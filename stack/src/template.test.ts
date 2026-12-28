import { existsSync } from "node:fs";
import { chmod, cp, mkdir, mkdtemp, rm, stat, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { exec } from "termost";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { VERSION } from "./constants";
import { resolveFromPackageDirectory } from "./helpers";
import {
	TemplateSourceError,
	bumpStack,
	getPendingTemplateChanges,
	getRepositoryId,
	getTemplateChanges,
	migrateTemplate,
} from "./template";
import type { Template } from "./template";

vi.mock(import("termost"), async (importOriginal) => {
	const original = await importOriginal();

	return { ...original, exec: vi.fn() };
});

const originalWorkingDirectory = process.cwd();
let directory: string;

const actionWorkflow = (version: string, command: string) => {
	return `steps:\n  - uses: actions/checkout@${version}\n  - run: ${command}\n`;
};

const repeatedActions = (version: string) => {
	return `  - uses: actions/checkout@${version}\n  - uses: actions/checkout@${version}\n`;
};

const actionInBlock = (version: string) => {
	return `  - run: |\n      - uses: actions/checkout@${version}\n`;
};

describe("template", () => {
	beforeEach(async () => {
		directory = await mkdtemp(join(tmpdir(), "stack-template-"));
		process.chdir(await createDirectory("project"));
		vi.mocked(exec).mockReset().mockResolvedValue("");
	});

	afterEach(async () => {
		process.chdir(originalWorkingDirectory);
		await rm(directory, { force: true, recursive: true });
	});

	describe(getTemplateChanges, () => {
		test("should apply template changes to files without local edits", async () => {
			const changes = await getChanges({
				base: { "turbo.json": "a\n" },
				next: { "turbo.json": "b\n" },
				project: { "turbo.json": "a\n" },
			});

			expect(changes).toStrictEqual([
				{ content: "b\n", hasConflict: false, path: "turbo.json", type: "update" },
			]);
		});

		test("should keep local edits while merging non-overlapping template changes", async () => {
			const changes = await getChanges({
				base: { "AGENTS.md": "intro\n\nshared\n\nrules\n" },
				next: { "AGENTS.md": "intro\n\nshared\n\nnew rules\n" },
				project: { "AGENTS.md": "local intro\n\nshared\n\nrules\n" },
			});

			expect(changes).toStrictEqual([
				{
					content: "local intro\n\nshared\n\nnew rules\n",
					hasConflict: false,
					path: "AGENTS.md",
					type: "merge",
				},
			]);
		});

		test("should skip template changes the project already holds", async () => {
			const changes = await getChanges({
				base: { "pnpm-workspace.yaml": "a\n\nb\n" },
				next: { "pnpm-workspace.yaml": "a\n\nb\nc\n" },
				project: { "pnpm-workspace.yaml": "local a\n\nb\nc\n" },
			});

			expect(changes).toStrictEqual([]);
		});

		test("should flag overlapping edits with conflict markers", async () => {
			const [change] = await getChanges({
				base: { "turbo.json": "a\n" },
				next: { "turbo.json": "b\n" },
				project: { "turbo.json": "c\n" },
			});

			expect(change?.hasConflict).toBe(true);
			expect(change?.content).toMatch(/^<{7} turbo\.json\nc\n={7}\nb\n>{7} /u);
		});

		test.each([
			{ expected: "v5", local: "v5", template: "v4" },
			{ expected: "v6", local: "v5", template: "v6" },
			{ expected: "v4.10.0", local: "v4.10.0", template: "v4.9.0" },
		])(
			"should retain the newer action version when merging adjacent changes: $local and $template",
			async ({ expected, local, template }) => {
				const path = ".github/workflows/ci.yml";

				const changes = await getChanges({
					base: { [path]: actionWorkflow("v4", "old") },
					next: { [path]: actionWorkflow(template, "new") },
					project: { [path]: actionWorkflow(local, "old") },
				});

				expect(changes).toStrictEqual([
					{
						content: actionWorkflow(expected, "new"),
						hasConflict: false,
						path,
						type: "merge",
					},
				]);
			},
		);

		test("should leave an already newer project action unchanged", async () => {
			const path = ".github/workflows/ci.yml";

			const changes = await getChanges({
				base: { [path]: "  - uses: 'actions/checkout@v4' # checkout\n" },
				next: { [path]: "  - uses: 'actions/checkout@v5' # checkout\n" },
				project: { [path]: "  - uses: 'actions/checkout@v6' # checkout\n" },
			});

			expect(changes).toStrictEqual([]);
		});

		test.each([
			"main",
			"v4-beta",
			"0123456789abcdef",
			"1234567890123456789012345678901234567890",
			"v3",
		])("should keep conflicts for action refs that cannot be ordered: %s", async (local) => {
			const path = ".github/workflows/ci.yml";

			const changes = await getChanges({
				base: { [path]: "  - uses: actions/checkout@v4\n" },
				next: { [path]: "  - uses: actions/checkout@v5\n" },
				project: { [path]: `  - uses: actions/checkout@${local}\n` },
			});

			expect(changes[0]?.hasConflict).toBe(true);
		});

		test("should keep conflicts when the action itself changes", async () => {
			const path = ".github/workflows/ci.yml";

			const changes = await getChanges({
				base: { [path]: "  - uses: actions/checkout@v4\n" },
				next: { [path]: "  - uses: actions/checkout@v5\n" },
				project: { [path]: "  - uses: other/checkout@v6\n" },
			});

			expect(changes[0]?.hasConflict).toBe(true);
		});

		test("should not resolve ambiguous repeated actions", async () => {
			const path = ".github/workflows/ci.yml";

			const changes = await getChanges({
				base: { [path]: repeatedActions("v4") },
				next: { [path]: repeatedActions("v5") },
				project: { [path]: repeatedActions("v6") },
			});

			expect(changes[0]?.hasConflict).toBe(true);
		});

		test("should not treat text in a YAML block scalar as an action", async () => {
			const path = ".github/workflows/ci.yml";

			const changes = await getChanges({
				base: { [path]: actionInBlock("v4") },
				next: { [path]: actionInBlock("v5") },
				project: { [path]: actionInBlock("v6") },
			});

			expect(changes[0]?.hasConflict).toBe(true);
		});

		test("should retain conflicts for other overlapping changes", async () => {
			const path = ".github/workflows/ci.yml";

			const changes = await getChanges({
				base: { [path]: actionWorkflow("v4", "old") },
				next: { [path]: actionWorkflow("v5", "template") },
				project: { [path]: actionWorkflow("v6", "local") },
			});

			expect(changes[0]?.hasConflict).toBe(true);
			expect(changes[0]?.content).toContain("  - uses: actions/checkout@v6\n");
		});

		test("should narrow the conflict of a new template file colliding with a local one", async () => {
			const [change] = await getChanges({
				base: {},
				next: { "settings.json": "{\n\ta,\n\tnext,\n\tc\n}\n" },
				project: { "settings.json": "{\n\ta,\n\tlocal,\n\tc\n}\n" },
			});

			expect(change?.hasConflict).toBe(true);
			expect(change?.content).toMatch(/^\{\n\ta,\n<{7} settings\.json\n\tlocal,\n={7}\n/u);
		});

		test("should keep binary files with local edits instead of merging them", async () => {
			const changes = await getChanges({
				base: { "image.bin": "a\n" },
				next: { "image.bin": "b\n" },
				project: { "image.bin": "\0binary" },
			});

			expect(changes).toStrictEqual([
				{ content: "\0binary", hasConflict: false, path: "image.bin", type: "keep" },
			]);
		});

		test("should add new template files but not restore locally removed ones", async () => {
			const changes = await getChanges({
				base: { "examples/index.ts": "a\n" },
				next: { "examples/index.ts": "b\n", "tools/README.md": "tools\n" },
				project: {},
			});

			expect(changes).toStrictEqual([
				{ content: "tools\n", hasConflict: false, path: "tools/README.md", type: "add" },
			]);
		});

		test("should remove files dropped by the template only without local edits", async () => {
			const changes = await getChanges({
				base: { "a.yml": "a\n", "b.yml": "b\n" },
				next: {},
				project: { "a.yml": "a\n", "b.yml": "local b\n" },
			});

			expect(changes).toStrictEqual([
				{ content: undefined, hasConflict: false, path: "a.yml", type: "remove" },
				{ content: "local b\n", hasConflict: false, path: "b.yml", type: "keep" },
			]);
		});

		test("should keep the previous file with local edits when the renamed one exists", async () => {
			const changes = await getChanges({
				base: { "old.yml": "a\nb\nc\n" },
				next: { "new.yml": "a\nb\nc\n" },
				project: { "new.yml": "a\nb\nc\n", "old.yml": "local\nb\nc\n" },
			});

			expect(changes).toStrictEqual([
				{ content: "local\nb\nc\n", hasConflict: false, path: "old.yml", type: "keep" },
			]);
		});

		test("should rename files moved by the template without local edits", async () => {
			const changes = await getChanges({
				base: { ".github/workflows/conventional_commit.yml": "a\nb\nc\n" },
				next: { ".github/workflows/conventional-commit.yml": "a\nb\nd\n" },
				project: { ".github/workflows/conventional_commit.yml": "a\nb\nc\n" },
			});

			expect(changes).toStrictEqual([
				{
					content: "a\nb\nd\n",
					hasConflict: false,
					path: ".github/workflows/conventional-commit.yml",
					previousPath: ".github/workflows/conventional_commit.yml",
					type: "rename",
				},
			]);
		});

		test("should keep local edits while renaming files moved by the template", async () => {
			const changes = await getChanges({
				base: { "old.yml": "a\n\nb\n\nc\n" },
				next: { "new.yml": "a\n\nb\n\nnew c\n" },
				project: { "old.yml": "local a\n\nb\n\nc\n" },
			});

			expect(changes).toStrictEqual([
				{
					content: "local a\n\nb\n\nnew c\n",
					hasConflict: false,
					path: "new.yml",
					previousPath: "old.yml",
					type: "rename",
				},
			]);
		});

		test("should not restore renamed files removed locally", async () => {
			const changes = await getChanges({
				base: { "old.yml": "a\n" },
				next: { "new.yml": "a\n" },
				project: {},
			});

			expect(changes).toStrictEqual([]);
		});

		test("should not pair unrelated dropped and added files as a rename", async () => {
			const changes = await getChanges({
				base: { "old.yml": "a\n" },
				next: { "new.yml": "c\n" },
				project: { "old.yml": "a\n" },
			});

			expect(changes).toStrictEqual([
				{ content: "c\n", hasConflict: false, path: "new.yml", type: "add" },
				{ content: undefined, hasConflict: false, path: "old.yml", type: "remove" },
			]);
		});

		test("should carry template executable bits over", async () => {
			await writeFiles(await createDirectory("next"), {
				"bin/new.sh": "new\n",
				"bin/run.sh": "run\n",
			});

			await chmod(join(directory, "next", "bin", "new.sh"), 0o755);
			await chmod(join(directory, "next", "bin", "run.sh"), 0o755);

			const changes = await getChanges({
				base: { "bin/run.sh": "run\n" },
				next: {},
				project: { "bin/run.sh": "run\n" },
			});

			expect(changes).toStrictEqual([
				{
					content: "new\n",
					hasConflict: false,
					isExecutable: true,
					path: "bin/new.sh",
					type: "add",
				},
				{
					content: "run\n",
					hasConflict: false,
					isExecutable: true,
					path: "bin/run.sh",
					type: "update",
				},
			]);
		});

		test("should keep executable bits changed locally", async () => {
			await writeFiles(await createDirectory("next"), { "run.sh": "run\n" });
			await chmod(join(directory, "next", "run.sh"), 0o755);
			await writeFiles(process.cwd(), { "run.sh": "run\n" });
			await chmod("run.sh", 0o700);

			const changes = await getChanges({
				base: { "run.sh": "run\n" },
				next: {},
				project: {},
			});

			expect(changes).toStrictEqual([]);
		});

		test.each([
			{
				description: "move a file without local edits",
				expected: [
					{
						content: "a\nb\nd\n",
						hasConflict: false,
						path: ".github/workflows/conventional-commit.yml",
						previousPath: ".github/workflows/conventional_commit.yml",
						type: "rename",
					},
				],
				files: {
					base: { ".github/workflows/conventional_commit.yml": "a\nb\nc\n" },
					next: { ".github/workflows/conventional-commit.yml": "a\nb\nd\n" },
					project: { ".github/workflows/conventional_commit.yml": "a\nb\nc\n" },
				},
			},
			{
				description: "merge local edits into the moved file",
				expected: [
					{
						content: "local a\n\nb\n\nnew c\n",
						hasConflict: false,
						path: "new.yml",
						previousPath: "old.yml",
						type: "rename",
					},
				],
				files: {
					base: { "old.yml": "a\n\nb\n\nc\n" },
					next: { "new.yml": "a\n\nb\n\nnew c\n" },
					project: { "old.yml": "local a\n\nb\n\nc\n" },
				},
			},
			{
				description: "not restore a file removed locally",
				expected: [],
				files: { base: { "old.yml": "a\n" }, next: { "new.yml": "a\n" }, project: {} },
			},
			{
				description: "keep the previous file with local edits when the next one exists",
				expected: [
					{ content: "local\nb\nc\n", hasConflict: false, path: "old.yml", type: "keep" },
				],
				files: {
					base: { "old.yml": "a\nb\nc\n" },
					next: { "new.yml": "a\nb\nc\n" },
					project: { "new.yml": "a\nb\nc\n", "old.yml": "local\nb\nc\n" },
				},
			},
			{
				description: "not pair unrelated files",
				expected: [
					{ content: "c\n", hasConflict: false, path: "new.yml", type: "add" },
					{ content: undefined, hasConflict: false, path: "old.yml", type: "remove" },
				],
				files: {
					base: { "old.yml": "a\n" },
					next: { "new.yml": "c\n" },
					project: { "old.yml": "a\n" },
				},
			},
		])("should handle template renames: $description", async ({ expected, files }) => {
			await expect(getChanges(files)).resolves.toStrictEqual(expected);
		});

		test("should carry template executable bits over unless changed locally", async () => {
			const changes = await getChanges(
				{
					base: { "local.sh": "local\n", "run.sh": "run\n" },
					next: { "local.sh": "local\n", "new.sh": "new\n", "run.sh": "run\n" },
					project: { "local.sh": "local\n", "run.sh": "run\n" },
				},
				{ next: ["local.sh", "new.sh", "run.sh"], project: ["local.sh"] },
			);

			expect(changes).toStrictEqual([
				{
					content: "new\n",
					hasConflict: false,
					isExecutable: true,
					path: "new.sh",
					type: "add",
				},
				{
					content: "run\n",
					hasConflict: false,
					isExecutable: true,
					path: "run.sh",
					type: "update",
				},
			]);
		});

		test("should render template variables and published file names", async () => {
			const changes = await getChanges({
				base: { ".gitignore.tmpl": "a\n", "{{projectName}}/package.json": "{{repoId}}\n" },
				next: {
					".gitignore.tmpl": "b\n",
					"{{projectName}}/package.json": "{{repoId}} v2\n",
				},
				project: { ".gitignore": "a\n", "lib/package.json": "owner/lib\n" },
			});

			expect(changes).toStrictEqual([
				{ content: "b\n", hasConflict: false, path: ".gitignore", type: "update" },
				{
					content: "owner/lib v2\n",
					hasConflict: false,
					path: "lib/package.json",
					type: "update",
				},
			]);
		});
	});

	describe(getRepositoryId, () => {
		test.each([
			["git@github.com:owner/repo.git", "owner/repo"],
			["git@github.com:owner/repo", "owner/repo"],
			["github-work:owner/repo.git", "owner/repo"],
			["ssh://git@github.com/owner/repo.git", "owner/repo"],
			["https://github.com/owner/repo.git", "owner/repo"],
			["https://github.com/owner/repo", "owner/repo"],
			["https://gitlab.com/group/owner/repo/", "owner/repo"],
			["https://github.com/repo", undefined],
			["repo", undefined],
		])("should parse %s", (url, repoId) => {
			expect(getRepositoryId(url)).toBe(repoId);
		});
	});

	describe(bumpStack, () => {
		test("should not bump when the latest version is already installed", async () => {
			await writeProjectPackage(VERSION);
			vi.mocked(exec).mockResolvedValueOnce(VERSION);
			await expect(bumpStack()).resolves.toBeUndefined();
			expect(exec).toHaveBeenCalledExactlyOnceWith("pnpm view @adbayb/stack version");
		});

		test("should bump to the latest version and return the pinned one", async () => {
			await writeProjectPackage("1.0.0");
			vi.mocked(exec).mockResolvedValueOnce("99.0.0");
			await expect(bumpStack()).resolves.toBe("1.0.0");

			expect(exec).toHaveBeenLastCalledWith(
				"pnpm add '@adbayb/stack@99.0.0' --save-dev --ignore-workspace-root-check",
				{ hasLiveOutput: true },
			);
		});

		test("should bump a prerelease to its release", async () => {
			await writeProjectPackage("99.0.0-next.1");
			vi.mocked(exec).mockResolvedValueOnce("99.0.0");
			await expect(bumpStack()).resolves.toBe("99.0.0-next.1");
		});

		test("should not downgrade a prerelease newer than the latest version", async () => {
			await writeProjectPackage("99.1.0-next.0");
			vi.mocked(exec).mockResolvedValueOnce("99.0.0");
			await expect(bumpStack()).resolves.toBeUndefined();
			expect(exec).toHaveBeenCalledExactlyOnceWith("pnpm view @adbayb/stack version");
		});
	});

	describe(migrateTemplate, () => {
		test("should skip without network access when the stack version is not pinned", async () => {
			await writeProjectPackage("workspace:*");
			await expect(migrateTemplate({ isDryRun: true })).resolves.toStrictEqual([]);
			expect(exec).not.toHaveBeenCalled();
		});

		test("should refuse to run from another version than the pinned one", async () => {
			await writeProjectPackage("0.0.1");

			await expect(migrateTemplate({ isDryRun: true })).rejects.toThrow(
				`The running \`@adbayb/stack@${VERSION}\` differs from the project's pinned \`0.0.1\``,
			);
		});

		test("should skip when the default branch already uses the installed version", async () => {
			await writeProjectPackage(VERSION);

			vi.mocked(exec)
				.mockResolvedValueOnce("true")
				.mockResolvedValueOnce("")
				.mockResolvedValueOnce(
					JSON.stringify({ devDependencies: { "@adbayb/stack": VERSION } }),
				);

			await expect(migrateTemplate({ isDryRun: true })).resolves.toStrictEqual([]);
			expect(exec).toHaveBeenCalledWith("git fetch --no-tags --depth=1 origin HEAD");
		});

		test("should report unreachable template sources", async () => {
			await writeProjectPackage(VERSION);
			vi.mocked(exec).mockRejectedValueOnce(new Error("no origin"));

			await expect(migrateTemplate({ isDryRun: true })).rejects.toBeInstanceOf(
				TemplateSourceError,
			);
		});

		test("should render templates with the variables the project was created with", async () => {
			await writeProject({
				"LICENSE": "Copyright (c) 2024 old\n",
				"my-lib/README.md": "my-lib: My lib\n",
			});

			mockTemplateSources({
				"LICENSE": "Copyright (c) {{licenseYear}} old\n",
				"{{projectName}}/README.md": "{{projectName}}: {{projectDescription}}\n",
			});

			const changes = await migrateTemplate({ fromVersion: "0.0.1", isDryRun: true });

			expect(
				changes.map(({ path, type }) => {
					return { path, type };
				}),
			).toStrictEqual([
				{ path: "LICENSE", type: "update" },
				{ path: "my-lib/README.md", type: "update" },
			]);

			expect(changes[0]?.content).toContain("Copyright (c) 2024 ");
			expect(changes[1]?.content).toContain("My lib");
			expect(changes[1]?.content).toContain("owner/repo");
			expect(changes[1]?.content).not.toMatch(/\{\{\w+\}\}/u);
		});

		test("should remove the folders left empty by removed files", async () => {
			await writeProject({ "tools/old/README.md": "old\n" });
			mockTemplateSources({ "tools/old/README.md": "old\n" });

			const changes = await migrateTemplate({ fromVersion: "0.0.1", isDryRun: false });

			expect(changes).toContainEqual({
				content: undefined,
				hasConflict: false,
				path: "tools/old/README.md",
				type: "remove",
			});

			expect(existsSync("tools")).toBe(false);
		});

		test("should apply template executable bits", async () => {
			await writeProject({ "AGENTS.md": "agents\n" });
			await chmod("AGENTS.md", 0o755);
			mockTemplateSources({ "AGENTS.md": "agents\n" }, "single-project", ["AGENTS.md"]);

			const changes = await migrateTemplate({ fromVersion: "0.0.1", isDryRun: false });

			expect(changes).toContainEqual(
				expect.objectContaining({ isExecutable: false, path: "AGENTS.md", type: "update" }),
			);

			const { mode } = await stat("AGENTS.md");

			expect(mode & 0o111).toBe(0);
		});

		test("should apply changes, removing emptied folders and updating executable bits", async () => {
			await writeProject({ "AGENTS.md": "agents\n", "tools/old/README.md": "old\n" });
			await chmod("AGENTS.md", 0o755);

			mockTemplateSources(
				{ "AGENTS.md": "agents\n", "tools/old/README.md": "old\n" },
				"single-project",
				["AGENTS.md"],
			);

			await migrateTemplate({ fromVersion: "0.0.1", isDryRun: false });

			const { mode } = await stat("AGENTS.md");

			expect(existsSync("tools")).toBe(false);
			expect(mode & 0o111).toBe(0);
		});

		test("should detect the multi-projects template from a renamed libraries folder", async () => {
			await writeProject({ "applications/README.md": "old\n" }, "packages/my-lib");
			mockTemplateSources({ "applications/README.md": "old\n" }, "multi-projects");

			const changes = await migrateTemplate({ fromVersion: "0.0.1", isDryRun: true });

			// Only the multi-projects template ships `applications/`.
			expect(
				changes.map(({ path, type }) => {
					return { path, type };
				}),
			).toContainEqual({ path: "applications/README.md", type: "update" });
		});

		test("should require the root README symlink to locate the project folder", async () => {
			await writeProjectPackage(VERSION);
			await writeFile("README.md", "not a symlink");
			mockTemplateSources({});

			await expect(migrateTemplate({ fromVersion: "0.0.1", isDryRun: true })).rejects.toThrow(
				"The root `README.md` must be a symlink",
			);
		});
	});

	describe(getPendingTemplateChanges, () => {
		test("should only report unmigrated and conflicted files", async () => {
			await writeProject({
				"AGENTS.md": "declined template change\n",
				"CONTRIBUTING.md": `<<<<<<< CONTRIBUTING.md\nlocal\n=======\nnext\n>>>>>>> @adbayb/stack@${VERSION} template\n`,
				"LICENSE": "Copyright (c) 2024 old\n",
				"my-lib/README.md": "readme\n",
			});

			mockTemplateSources({
				"AGENTS.md": "old agents\n",
				"CONTRIBUTING.md": "old contributing\n",
				"LICENSE": "Copyright (c) {{licenseYear}} old\n",
			});

			const changes = await getPendingTemplateChanges();

			expect(
				changes.map(({ path }) => {
					return path;
				}),
			).toStrictEqual(["CONTRIBUTING.md", "LICENSE"]);
		});
	});
});

type Files = Record<string, string>;

type Root = "base" | "next" | "project";

const getChanges = async (
	files: Record<Root, Files>,
	executablePaths: Partial<Record<Root, string[]>> = {},
) => {
	const roots: Record<Root, string> = {
		base: await createDirectory("base"),
		next: await createDirectory("next"),
		project: process.cwd(),
	};

	for (const root of ["base", "next", "project"] as const) {
		await writeFiles(roots[root], files[root]);

		for (const path of executablePaths[root] ?? []) {
			await chmod(join(roots[root], path), 0o755);
		}
	}

	return getTemplateChanges(roots.base, roots.next, { projectName: "lib", repoId: "owner/lib" });
};

/**
 * Mock the git remote and the npm registry: the base template is the shipped single-project
 * template with the given files overridden, at version `0.0.1` on the default branch.
 *
 * @param baseOverrides - The base template files differing from the shipped template.
 * @param template - The shipped template the base one derives from.
 * @param executablePaths - The base template files to make executable.
 */
const mockTemplateSources = (
	baseOverrides: Files,
	template: Template = "single-project",
	executablePaths: string[] = [],
) => {
	vi.mocked(exec).mockImplementation(async (command, options) => {
		if (command === "git remote get-url origin") {
			return "git@github.com:owner/repo.git";
		}

		if (command === "git show FETCH_HEAD:package.json") {
			return JSON.stringify({ devDependencies: { "@adbayb/stack": "0.0.1" } });
		}

		if (command.startsWith("tar ") && options?.cwd) {
			const basePath = join(options.cwd, "package", "templates", template);

			await cp(resolveFromPackageDirectory("templates", template), basePath, {
				recursive: true,
			});

			await writeFiles(basePath, baseOverrides);

			for (const path of executablePaths) {
				await chmod(join(basePath, path), 0o755);
			}
		}

		return "";
	});
};

const writeProject = async (files: Files, projectPath = "my-lib") => {
	await writeFile(
		"package.json",
		JSON.stringify({
			devDependencies: { "@adbayb/stack": VERSION },
			devEngines: { packageManager: { version: "12.0.0" }, runtime: { version: "26.0.0" } },
		}),
	);

	await writeFiles(process.cwd(), {
		[`${projectPath}/package.json`]: JSON.stringify({ description: "My lib" }),
		...files,
	});

	await symlink(join(projectPath, "README.md"), "README.md");
};

const createDirectory = async (name: string) => {
	const path = join(directory, name);

	if (!existsSync(path)) {
		await mkdir(path);
	}

	return path;
};

const writeFiles = async (root: string, files: Files) => {
	for (const [path, content] of Object.entries(files)) {
		await mkdir(dirname(join(root, path)), { recursive: true });
		await writeFile(join(root, path), content);
	}

	return root;
};

const writeProjectPackage = async (version: string) => {
	await writeFile(
		"package.json",
		JSON.stringify({ devDependencies: { "@adbayb/stack": version } }),
	);
};
