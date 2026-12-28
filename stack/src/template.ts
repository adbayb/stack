import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import {
	chmod,
	mkdir,
	mkdtemp,
	readFile,
	readdir,
	readlink,
	rm,
	stat,
	writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, dirname, join, relative } from "node:path";
import { exec } from "termost";
import { VERSION } from "./constants";
import {
	createError,
	resolveFromPackageDirectory,
	resolveFromWorkingDirectory,
	toShellArgument,
} from "./helpers";
import type { PackageJson } from "./types";

export type Template = "multi-projects" | "single-project";

/**
 * A pending template change: the merged content to write, or `undefined` to remove the file.
 *
 * `type` tells how the change was computed: `add` for a new template file, `remove` for a file
 * dropped by the template, `update` for a file without local edits, `merge` for a 3-way merge with
 * local edits, `rename` for a file the template moved from `previousPath` (its content updated or
 * merged like any other file), and `keep` for a local file left as is since the template change
 * cannot apply without losing local edits (a dropped or binary file): it holds the current content
 * and needs a manual review.
 *
 * `isExecutable`, when set, is the executable bit to apply to the written file (new files and
 * template mode changes).
 */
export type TemplateChange = {
	content: string | undefined;
	hasConflict: boolean;
	isExecutable?: boolean;
	path: string;
	previousPath?: string;
	type: "add" | "keep" | "merge" | "remove" | "rename" | "update";
};

/** The variables rendered into `{{key}}` template placeholders (contents and paths). */
export type TemplateModel = Record<
	| "licenseYear"
	| "nodeVersion"
	| "pnpmVersion"
	| "projectDescription"
	| "projectName"
	| "projectUrl"
	| "repoId",
	string
>;

type RootPackageJson = Partial<Pick<PackageJson, "devDependencies">> & {
	devEngines?: Partial<Record<"packageManager" | "runtime", { version?: string }>>;
};

/** Thrown when the template sources (git remote, npm registry) cannot be reached. */
export class TemplateSourceError extends Error {
	public override name = "TemplateSourceError";
}

const REPOSITORY_REGEXP =
	/^(?:[a-z][\w+.-]*:\/\/[^/]+\/(?:.+\/)?|(?:[\w.-]+@)?[\w.-]+:)(?<repoOwner>[^/:]+)\/(?<repoName>[^/]+?)(?:\.git)?\/?$/u;

const TEMPLATE_VARIABLE_MATCHER = /\{\{(.*?)\}\}/giu;
const VERSION_REGEXP = /^(?<major>\d+)\.(?<minor>\d+)\.(?<patch>\d+)(?:-(?<prerelease>[\w.]+))?$/u;
const PUBLISHED_SUFFIX_REGEXP = /\.tmpl$/u;
const LICENSE_YEAR_REGEXP = /^Copyright \(c\) (?<year>\d{4})/mu;

const ACTION_VERSION_REGEXP =
	/^(?<prefix>[ \t]*(?:-[ \t]+)?uses:[ \t]*["']?[\w.-]+\/[\w./-]+@)(?<version>v\d+(?:\.\d+){0,2}|\d+\.\d+(?:\.\d+)?)(?<suffix>["']?[ \t]*(?:#[^\r\n]*)?\r?)$/gmu;

const WORKFLOW_PATH_REGEXP = /^\.github\/workflows\/[^/]+\.ya?ml$/u;
const INDENT_REGEXP = /^[ \t]*/u;
const BLOCK_SCALAR_REGEXP = /:[ \t]*[|>](?:[+-][1-9]?|[1-9][+-]?)?[ \t]*(?:#.*)?\r?$/u;
const VERSION_PREFIX_REGEXP = /^v/u;
// Only match markers written by `mergeFile` to avoid flagging unrelated `>>>>>>>` lines.
const CONFLICT_MARKER_REGEXP = /^>{7} @adbayb\/stack@\S+ template$/mu;
// Minimum share of lines a dropped and an added template file must have in common to be a rename (Git's default).
const RENAME_SIMILARITY_THRESHOLD = 0.5;
// `git merge-file` exits with the conflict count (capped at 127) and with 255 on error.
const MERGE_FILE_MAX_CONFLICT_STATUS = 127;
const EXECUTABLE_MODE = 0o111;

/**
 * Replace `{{key}}` template variables with their model value, keeping unknown ones as is.
 *
 * @param content - The template content.
 * @param model - The variable values.
 * @returns The rendered content.
 */
export const renderTemplate = (content: string, model: Partial<TemplateModel>) => {
	return content.replaceAll(TEMPLATE_VARIABLE_MATCHER, (match, key: string) => {
		return model[key as keyof TemplateModel] ?? match;
	});
};

/**
 * Check whether the input contains a template variable.
 *
 * @param input - The content or path to inspect.
 * @returns `true` if a `{{key}}` variable is found.
 */
export const hasTemplateVariable = (input: string) => {
	/**
	 * TemplateVariableMatcher.test() is not used since the `RegExp` is stateful when the global is
	 * used leading to some unstable results (relying on latest `lastIndex` set (lastIndex specifies
	 * the index at which to start the next match)). String.search is stateless.
	 *
	 * @see {@link https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/RegExp/test MDN documentation}.
	 */
	return input.search(TEMPLATE_VARIABLE_MATCHER) >= 0;
};

/**
 * Map a published template path to its project path: `.tmpl` files are published under another name
 * since npm drops some files (such as `.gitignore`) from packages.
 *
 * @param path - The published template path.
 * @returns The project path.
 */
export const toProjectPath = (path: string) => {
	return path.replace(PUBLISHED_SUFFIX_REGEXP, "");
};

/**
 * Extract the `owner/name` repository identifier from a git remote URL.
 *
 * @param url - The git remote URL (SSH, SCP-like, or HTTP(S), with or without `.git`).
 * @returns The repository identifier, or `undefined` if the URL cannot be parsed.
 */
export const getRepositoryId = (url: string) => {
	const { repoName, repoOwner } = REPOSITORY_REGEXP.exec(url.trim())?.groups ?? {};

	return repoOwner && repoName ? `${repoOwner}/${repoName}` : undefined;
};

/**
 * Bump `@adbayb/stack` to its latest published version.
 *
 * @returns The version pinned before the bump, or `undefined` when already up to date (including
 *   newer prerelease pins) or when the project is not pinned to a published version.
 */
export const bumpStack = async () => {
	const pinnedVersion = getStackVersion(await readPackageJson());

	if (!isExactVersion(pinnedVersion)) {
		return undefined;
	}

	const latestVersion = await exec("pnpm view @adbayb/stack version");

	if (!isExactVersion(latestVersion) || compareVersions(latestVersion, pinnedVersion) <= 0) {
		return undefined;
	}

	await exec(
		`pnpm add ${toShellArgument(`@adbayb/stack@${latestVersion}`)} --save-dev --ignore-workspace-root-check`,
		{ hasLiveOutput: true },
	);

	return pinnedVersion;
};

/**
 * Bring the template changes released since the default branch's `@adbayb/stack` version into the
 * working directory with a 3-way merge: template changes apply, local edits stay, and overlapping
 * edits get conflict markers.
 *
 * @param options - The migration options.
 * @param options.fromVersion - The base version, read from the remote default branch by default.
 * @param options.isDryRun - Compute the changes without writing them.
 * @returns The pending (or applied) changes; empty when the project is up to date.
 * @throws {TemplateSourceError} When the git remote or the npm registry cannot be reached.
 */
export const migrateTemplate = async (options: {
	fromVersion?: string | undefined;
	isDryRun: boolean;
}) => {
	const { fromVersion, isDryRun } = options;
	const packageJson = await readPackageJson();
	const pinnedVersion = getStackVersion(packageJson);

	// Projects not pinned to a published version (such as this repository) have nothing to migrate.
	if (!isExactVersion(pinnedVersion)) {
		return [];
	}

	// The next template ships with the running binary: it must be the project's pinned one.
	if (pinnedVersion !== VERSION) {
		throw createError(
			"stack migrate",
			`The running \`@adbayb/stack@${VERSION}\` differs from the project's pinned \`${pinnedVersion}\`. Install dependencies and run the project's binary (\`pnpm stack\`).`,
		);
	}

	const baseVersion = fromVersion ?? (await getDefaultBranchStackVersion());

	if (!isExactVersion(baseVersion) || baseVersion === pinnedVersion) {
		return [];
	}

	const projectPath = await getProjectPath();
	// The multi-projects template nests the library in a folder (`libraries/`, even renamed).
	const template: Template = dirname(projectPath) === "." ? "single-project" : "multi-projects";
	const model = await getTemplateModel(packageJson, projectPath);
	const temporaryDirectory = await mkdtemp(join(tmpdir(), "stack-migrate-"));

	try {
		const changes = await getTemplateChanges(
			await downloadTemplate(baseVersion, template, temporaryDirectory),
			resolveFromPackageDirectory("templates", template),
			model,
		);

		if (!isDryRun) {
			await applyTemplateChanges(changes);
		}

		return changes;
	} finally {
		await rm(temporaryDirectory, { force: true, recursive: true });
	}
};

/**
 * List the template changes not migrated yet. Changes a migration leaves to the project are not
 * pending: merged files (including declined template hunks), new template files removed locally,
 * and dropped template files kept locally. Renames are pending while the previous file remains.
 *
 * @returns The pending changes: files still holding the base template that the template updates,
 *   and files with unresolved migration conflict markers.
 * @throws {TemplateSourceError} When the git remote or the npm registry cannot be reached.
 */
export const getPendingTemplateChanges = async () => {
	const changes = await migrateTemplate({ isDryRun: true });
	const pendingChanges: TemplateChange[] = [];

	for (const change of changes) {
		if (
			change.type === "update" ||
			change.type === "rename" ||
			(change.type === "merge" && (await hasConflictMarkers(change.path)))
		) {
			pendingChanges.push(change);
		}
	}

	return pendingChanges;
};

/**
 * Compute the changes moving the working directory from the base template to the next one.
 *
 * @param basePath - The template the project was last migrated with.
 * @param nextPath - The template to migrate to.
 * @param model - The variable values to render both templates with.
 * @returns The files whose content would change.
 */
export const getTemplateChanges = async (
	basePath: string,
	nextPath: string,
	model: Partial<TemplateModel>,
) => {
	const [
		{ executablePaths: baseExecutablePaths, files: baseFiles },
		{ executablePaths: nextExecutablePaths, files: nextFiles },
	] = await Promise.all([readTemplate(basePath, model), readTemplate(nextPath, model)]);

	const renames = detectRenames(baseFiles, nextFiles);

	// Move a renamed file only if the project still holds the previous one and has not created the next one.
	const movedPaths = new Set(
		[...renames].flatMap(([path, previousPath]) => {
			return !existsSync(resolveFromWorkingDirectory(path)) &&
				existsSync(resolveFromWorkingDirectory(previousPath))
				? [previousPath]
				: [];
		}),
	);

	const changes: TemplateChange[] = [];

	for (const path of [...new Set([...baseFiles.keys(), ...nextFiles.keys()])].toSorted()) {
		// A moved file is handled at its next path.
		if (movedPaths.has(path)) {
			continue;
		}

		const previousPath = renames.get(path);

		const currentPath =
			previousPath !== undefined && movedPaths.has(previousPath) ? previousPath : path;

		const next = nextFiles.get(path);

		const change = await getContentChange({
			base: baseFiles.get(previousPath ?? path),
			current: await readOptionalFile(resolveFromWorkingDirectory(currentPath)),
			currentPath,
			next,
			path,
		});

		const executableChange =
			next === undefined
				? change
				: await withExecutableBit(change, {
						isExecutable: nextExecutablePaths.has(path),
						path,
						wasExecutable: baseExecutablePaths.has(previousPath ?? path),
					});

		if (executableChange !== undefined) {
			changes.push(executableChange);
		}
	}

	return changes;
};

/**
 * Compute the content change of a project file.
 *
 * @param file - The file.
 * @param file.base - The base template content.
 * @param file.current - The project content, read from `currentPath`.
 * @param file.currentPath - The project path holding the file: the previous path of a moved file.
 * @param file.next - The next template content.
 * @param file.path - The project path the next template content belongs to.
 * @returns The change, or `undefined` if the project already holds the template changes.
 */
const getContentChange = async (file: {
	base: string | undefined;
	current: string | undefined;
	currentPath: string;
	next: string | undefined;
	path: string;
}): Promise<TemplateChange | undefined> => {
	const { base, current, currentPath, next, path } = file;
	const isMoved = currentPath !== path;

	const toChange = (change: Pick<TemplateChange, "content" | "hasConflict" | "type">) => {
		return isMoved
			? { ...change, path, previousPath: currentPath, type: "rename" as const }
			: { ...change, path };
	};

	if (current === undefined) {
		// A file present in the base template but missing locally was removed on purpose.
		return base === undefined && next !== undefined
			? { content: next, hasConflict: false, path, type: "add" }
			: undefined;
	}

	if (next === undefined) {
		// Only remove a file dropped by the template if it holds no local edits.
		return current === base
			? { content: undefined, hasConflict: false, path, type: "remove" }
			: { content: current, hasConflict: false, path, type: "keep" };
	}

	if (!isMoved && (base === next || current === next)) {
		return undefined;
	}

	if (current === base || current === next || base === next) {
		// A moved file without template changes keeps its local edits.
		return toChange({
			content: base === next ? current : next,
			hasConflict: false,
			type: "update",
		});
	}

	// Binary files cannot be merged: keep local edits.
	if (isBinary(current) || isBinary(next)) {
		return { content: current, hasConflict: false, path: currentPath, type: "keep" };
	}

	// Merge a new template file colliding with a local one against an empty base: Git narrows the conflict to the differing lines.
	const merge = await mergeFile(path, base ?? "", next, currentPath);

	// Skip template changes the project already holds.
	return isMoved || merge.content !== current ? toChange({ ...merge, type: "merge" }) : undefined;
};

/**
 * Carry the template executable bit over to a file kept by the next template: set on new files, and
 * on existing files whose bit the template changed, unless the project changed it too.
 *
 * @param change - The content change of the file, if any.
 * @param file - The file.
 * @param file.isExecutable - Whether the next template file is executable.
 * @param file.path - The project path.
 * @param file.wasExecutable - Whether the base template file is executable.
 * @returns The change with its executable bit, if any.
 */
const withExecutableBit = async (
	change: TemplateChange | undefined,
	file: { isExecutable: boolean; path: string; wasExecutable: boolean },
): Promise<TemplateChange | undefined> => {
	const { isExecutable, path, wasExecutable } = file;
	const absolutePath = resolveFromWorkingDirectory(path);

	if (change?.type === "keep") {
		return change;
	}

	// The file is created (added or renamed).
	if (!existsSync(absolutePath)) {
		return change && isExecutable ? { ...change, isExecutable } : change;
	}

	if (
		isExecutable === wasExecutable ||
		(await isExecutableFile(absolutePath)) !== wasExecutable
	) {
		return change;
	}

	return {
		...(change ?? {
			content: await readFile(absolutePath, "utf8"),
			hasConflict: false,
			path,
			type: "update",
		}),
		isExecutable,
	};
};

const isExecutableFile = async (path: string) => {
	const { mode } = await stat(path);

	return (mode & EXECUTABLE_MODE) !== 0;
};

/**
 * Pair files dropped by the template with the added files that hold most of their content.
 *
 * @param baseFiles - The base template files.
 * @param nextFiles - The next template files.
 * @returns The previous path of each renamed file, keyed by its next path.
 */
const detectRenames = (baseFiles: Map<string, string>, nextFiles: Map<string, string>) => {
	const removedPaths = [...baseFiles.keys()].filter((path) => {
		return !nextFiles.has(path);
	});

	const addedPaths = [...nextFiles.keys()].filter((path) => {
		return !baseFiles.has(path);
	});

	const candidates = removedPaths
		.flatMap((previousPath) => {
			return addedPaths.map((path) => {
				return {
					path,
					previousPath,
					similarity: getSimilarity(
						baseFiles.get(previousPath) ?? "",
						nextFiles.get(path) ?? "",
					),
				};
			});
		})
		.filter(({ similarity }) => {
			return similarity >= RENAME_SIMILARITY_THRESHOLD;
		})
		.toSorted((candidateA, candidateB) => {
			return candidateB.similarity - candidateA.similarity;
		});

	const renames = new Map<string, string>();
	const pairedPreviousPaths = new Set<string>();

	for (const { path, previousPath } of candidates) {
		if (!renames.has(path) && !pairedPreviousPaths.has(previousPath)) {
			renames.set(path, previousPath);
			pairedPreviousPaths.add(previousPath);
		}
	}

	return renames;
};

/**
 * Measure the share of lines two contents have in common.
 *
 * @param contentA - The first content.
 * @param contentB - The second content.
 * @returns A ratio from `0` (nothing in common) to `1` (same lines).
 */
const getSimilarity = (contentA: string, contentB: string) => {
	if (contentA === contentB) {
		return 1;
	}

	// Ignore blank lines: shared by most files, they would pair unrelated small files.
	const linesA = toSignificantLines(contentA);
	const linesB = toSignificantLines(contentB);
	const counts = new Map<string, number>();
	let commonCount = 0;

	for (const line of linesA) {
		counts.set(line, (counts.get(line) ?? 0) + 1);
	}

	for (const line of linesB) {
		const count = counts.get(line) ?? 0;

		if (count > 0) {
			counts.set(line, count - 1);
			commonCount += 1;
		}
	}

	return linesA.length + linesB.length === 0
		? 0
		: (2 * commonCount) / (linesA.length + linesB.length);
};

const toSignificantLines = (content: string) => {
	return content.split("\n").filter((line) => {
		return line.trim() !== "";
	});
};

const applyTemplateChanges = async (changes: TemplateChange[]) => {
	for (const { content, isExecutable, path, previousPath, type } of changes) {
		if (type === "keep") {
			continue;
		}

		if (previousPath !== undefined) {
			await removeFile(previousPath);
		}

		const absolutePath = resolveFromWorkingDirectory(path);

		if (content === undefined) {
			await removeFile(path);
		} else {
			await mkdir(dirname(absolutePath), { recursive: true });
			await writeFile(absolutePath, content);

			if (isExecutable !== undefined) {
				const { mode } = await stat(absolutePath);

				await chmod(
					absolutePath,
					isExecutable ? mode | EXECUTABLE_MODE : mode & ~EXECUTABLE_MODE,
				);
			}
		}
	}
};

/**
 * Remove a project file and the folders it leaves empty.
 *
 * @param path - The project path.
 */
const removeFile = async (path: string) => {
	await rm(resolveFromWorkingDirectory(path), { force: true });

	for (let folder = dirname(path); folder !== "."; folder = dirname(folder)) {
		const absoluteFolder = resolveFromWorkingDirectory(folder);

		if (!existsSync(absoluteFolder)) {
			return;
		}

		const entries = await readdir(absoluteFolder);

		if (entries.length > 0) {
			return;
		}

		await rm(absoluteFolder, { recursive: true });
	}
};

const isBinary = (content: string) => {
	return content.includes("\0");
};

const readTemplate = async (root: string, model: Partial<TemplateModel>) => {
	const entries = await readdir(root, { recursive: true, withFileTypes: true });
	const files = new Map<string, string>();
	const executablePaths = new Set<string>();

	for (const entry of entries) {
		if (!entry.isFile()) {
			continue;
		}

		const path = join(entry.parentPath, entry.name);
		const projectPath = toProjectPath(renderTemplate(relative(root, path), model));

		files.set(projectPath, renderTemplate(await readFile(path, "utf8"), model));

		if (await isExecutableFile(path)) {
			executablePaths.add(projectPath);
		}
	}

	return { executablePaths, files };
};

/**
 * Merge template changes into a project file with `git merge-file`.
 *
 * @param path - The project path the merge result is written to (used in conflict markers).
 * @param base - The base template content.
 * @param next - The next template content.
 * @param currentPath - The project file holding local edits, when it differs from `path` (renames).
 * @returns The merged content and whether it holds conflicts.
 */
const mergeFile = async (path: string, base: string, next: string, currentPath = path) => {
	const directory = await mkdtemp(join(tmpdir(), "stack-merge-"));

	try {
		const basePath = join(directory, "base");
		const nextPath = join(directory, "next");
		let projectPath = resolveFromWorkingDirectory(currentPath);
		let mergeBase = base;
		let mergeNext = next;

		if (WORKFLOW_PATH_REGEXP.test(path)) {
			const current = await readFile(projectPath, "utf8");
			const normalized = normalizeActionVersions(base, current, next);

			({ base: mergeBase, next: mergeNext } = normalized);
			projectPath = join(directory, "current");
			await writeFile(projectPath, normalized.current);
		}

		await Promise.all([writeFile(basePath, mergeBase), writeFile(nextPath, mergeNext)]);

		const { error, status, stderr, stdout } = spawnSync(
			"git",
			[
				"merge-file",
				"--stdout",
				"-L",
				path,
				"-L",
				"base template",
				"-L",
				`@adbayb/stack@${VERSION} template`,
				projectPath,
				basePath,
				nextPath,
			],
			{ encoding: "utf8" },
		);

		if (error !== undefined || status === null || status > MERGE_FILE_MAX_CONFLICT_STATUS) {
			throw createError(
				"git merge-file",
				error ?? (stderr.trim() || `Failed to merge \`${path}\`.`),
			);
		}

		return { content: stdout, hasConflict: status > 0 };
	} finally {
		await rm(directory, { force: true, recursive: true });
	}
};

// Align unambiguous action bumps before merging so adjacent edits do not conflict.
const normalizeActionVersions = (base: string, current: string, next: string) => {
	const baseVersions = getActionVersions(base);
	const currentVersions = getActionVersions(current);
	const nextVersions = getActionVersions(next);
	const resolved = new Map<string, string>();

	for (const [key, baseVersion] of baseVersions) {
		const currentVersion = currentVersions.get(key);
		const nextVersion = nextVersions.get(key);

		if (
			baseVersion === undefined ||
			currentVersion === undefined ||
			nextVersion === undefined
		) {
			continue;
		}

		const localOrder = compareActionVersions(currentVersion, baseVersion);
		const templateOrder = compareActionVersions(nextVersion, baseVersion);
		const combinedOrder = compareActionVersions(currentVersion, nextVersion);

		if (
			localOrder === 1 &&
			templateOrder !== undefined &&
			templateOrder >= 0 &&
			combinedOrder !== undefined
		) {
			resolved.set(key, combinedOrder >= 0 ? currentVersion : nextVersion);
		}
	}

	const normalize = (content: string) => {
		return mapActionVersions(content, (prefix, version, suffix) => {
			return resolved.get(JSON.stringify([prefix, suffix])) ?? version;
		});
	};

	return { base: normalize(base), current: normalize(current), next: normalize(next) };
};

const getActionVersions = (content: string) => {
	const versions = new Map<string, string | undefined>();

	mapActionVersions(content, (prefix, version, suffix) => {
		const key = JSON.stringify([prefix, suffix]);

		versions.set(key, versions.has(key) ? undefined : version);

		return version;
	});

	return versions;
};

const mapActionVersions = (
	content: string,
	map: (prefix: string, version: string, suffix: string) => string,
) => {
	let blockIndent: number | undefined;

	return content
		.split("\n")
		.map((line) => {
			const indent = INDENT_REGEXP.exec(line)?.[0].length ?? 0;

			if (blockIndent !== undefined) {
				if (line.trim() === "" || indent > blockIndent) {
					return line;
				}

				blockIndent = undefined;
			}

			if (BLOCK_SCALAR_REGEXP.test(line)) {
				blockIndent = indent;
			}

			return line.replaceAll(
				ACTION_VERSION_REGEXP,
				(_match, prefix: string, version: string, suffix: string) => {
					return `${prefix}${map(prefix, version, suffix)}${suffix}`;
				},
			);
		})
		.join("\n");
};

const compareActionVersions = (versionA: string, versionB: string) => {
	if (versionA.startsWith("v") !== versionB.startsWith("v")) {
		return undefined;
	}

	const partsA = versionA.replace(VERSION_PREFIX_REGEXP, "").split(".").map(BigInt);
	const partsB = versionB.replace(VERSION_PREFIX_REGEXP, "").split(".").map(BigInt);

	for (let index = 0; index < 3; index += 1) {
		const partA = partsA[index] ?? 0n;
		const partB = partsB[index] ?? 0n;

		if (partA !== partB) {
			return partA > partB ? 1 : -1;
		}
	}

	return versionA === versionB ? 0 : undefined;
};

const getDefaultBranchStackVersion = async () => {
	try {
		const isShallow = (await exec("git rev-parse --is-shallow-repository")) === "true";

		// Fetch only the remote default branch tip (`HEAD`), keeping shallow CI clones shallow.
		await exec(`git fetch --no-tags ${isShallow ? "--depth=1 " : ""}origin HEAD`);

		return getStackVersion(await exec("git show FETCH_HEAD:package.json"));
	} catch (error) {
		throw toTemplateSourceError("git", error);
	}
};

const downloadTemplate = async (version: string, template: Template, directory: string) => {
	try {
		// Run outside the project: npm rejects the project's pnpm `devEngines.packageManager`.
		await exec(`npm pack ${toShellArgument(`@adbayb/stack@${version}`)}`, { cwd: directory });
	} catch (error) {
		throw toTemplateSourceError("npm", error);
	}

	await exec(`tar -xzf adbayb-stack-${version}.tgz`, { cwd: directory });

	return join(directory, "package", "templates", template);
};

/**
 * Resolve the variables `stack create` rendered the project with, from the project itself so that
 * later local edits (such as a renamed library folder) are followed.
 *
 * @param packageJson - The root `package.json` content.
 * @param projectPath - The library folder path.
 * @returns The template model.
 */
const getTemplateModel = async (
	packageJson: string,
	projectPath: string,
): Promise<TemplateModel> => {
	let projectUrl: string;

	try {
		projectUrl = await exec("git remote get-url origin");
	} catch (error) {
		throw toTemplateSourceError("git", error);
	}

	const { devEngines } = JSON.parse(packageJson) as RootPackageJson;

	const { description } = JSON.parse(
		(await readOptionalFile(resolveFromWorkingDirectory(projectPath, "package.json"))) ?? "{}",
	) as { description?: string };

	const license = (await readOptionalFile(resolveFromWorkingDirectory("LICENSE"))) ?? "";

	const model: Record<keyof TemplateModel, string | undefined> = {
		licenseYear:
			LICENSE_YEAR_REGEXP.exec(license)?.groups?.year ?? new Date().getFullYear().toString(),
		nodeVersion: devEngines?.runtime?.version,
		pnpmVersion: devEngines?.packageManager?.version,
		projectDescription: description,
		projectName: basename(projectPath),
		projectUrl,
		repoId: getRepositoryId(projectUrl),
	};

	const missingKeys = Object.entries(model)
		.filter(([, value]) => {
			return !value;
		})
		.map(([key]) => {
			return key;
		});

	if (missingKeys.length > 0) {
		throw createError(
			"stack migrate",
			`The \`${missingKeys.join("`, `")}\` template variable(s) cannot be resolved from the project. Check the \`origin\` remote URL, the root \`package.json\` \`devEngines\`, and the \`description\` field of \`${projectPath}/package.json\`.`,
		);
	}

	return model as TemplateModel;
};

/**
 * Locate the library folder, named after the project, through the root `README.md` symlink that
 * `stack create` points at it.
 *
 * @returns The library folder path relative to the working directory.
 */
const getProjectPath = async () => {
	try {
		// Fails when `README.md` is missing or is not a symlink.
		return dirname(await readlink(resolveFromWorkingDirectory("README.md")));
	} catch {
		throw createError(
			"stack migrate",
			"The root `README.md` must be a symlink to the library `README.md` (as created by `stack create`) to locate the project folder.",
		);
	}
};

const toTemplateSourceError = (bin: string, error: unknown) => {
	const cause = error instanceof Error ? error : new Error(String(error));

	return new TemplateSourceError(createError(bin, cause).message);
};

const hasConflictMarkers = async (path: string) => {
	const content = await readOptionalFile(resolveFromWorkingDirectory(path));

	return CONFLICT_MARKER_REGEXP.test(content ?? "");
};

const getStackVersion = (packageJson: string) => {
	return (JSON.parse(packageJson) as RootPackageJson).devDependencies?.["@adbayb/stack"];
};

const isExactVersion = (version: string | undefined): version is string => {
	return version !== undefined && VERSION_REGEXP.test(version);
};

/**
 * Compare two exact semver versions; a release is greater than its prereleases.
 *
 * @param versionA - The first version.
 * @param versionB - The second version.
 * @returns A negative number, zero, or a positive number if `versionA` is lower, equal, or greater.
 */
const compareVersions = (versionA: string, versionB: string) => {
	const groupsA = VERSION_REGEXP.exec(versionA)?.groups ?? {};
	const groupsB = VERSION_REGEXP.exec(versionB)?.groups ?? {};

	for (const key of ["major", "minor", "patch"]) {
		const difference = Number(groupsA[key]) - Number(groupsB[key]);

		if (difference !== 0) {
			return difference;
		}
	}

	const { prerelease: prereleaseA } = groupsA;
	const { prerelease: prereleaseB } = groupsB;

	if (prereleaseA === undefined || prereleaseB === undefined) {
		return Number(prereleaseA === undefined) - Number(prereleaseB === undefined);
	}

	return prereleaseA.localeCompare(prereleaseB, "en", { numeric: true });
};

const readPackageJson = async () => {
	return readFile(resolveFromWorkingDirectory("package.json"), "utf8");
};

const readOptionalFile = async (path: string) => {
	return existsSync(path) ? readFile(path, "utf8") : undefined;
};
