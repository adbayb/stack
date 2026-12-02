import { styleText } from "node:util";
import { exec } from "termost";
import { getStackCommand, logger, toShellArgument } from "../helpers";
import { bumpStack, migrateTemplate } from "../template";
import type { TemplateChange } from "../template";
import type { CommandFactory } from "../types";

type CommandContext = {
	changes: TemplateChange[];
	from: string | undefined;
	previousVersion: string | undefined;
};

/**
 * Bump `@adbayb/stack` to its latest version and merge its template changes into the project.
 *
 * @param program - The termost program to register the command onto.
 */
export const createMigrateCommand: CommandFactory = (program) => {
	program
		.command<CommandContext>({
			name: "migrate",
			description: "Bump `@adbayb/stack` to latest and merge its template changes",
		})
		.option({
			key: "from",
			name: "from",
			description:
				"The `@adbayb/stack` version the project was last migrated with (default: the version before the bump, otherwise the remote default branch version)",
			defaultValue: undefined,
		})
		.task({
			key: "previousVersion",
			label: label("Bump `@adbayb/stack`"),
			async handler() {
				return bumpStack();
			},
		})
		.task({
			label: label("Merge template changes with the bumped version"),
			async handler({ from, previousVersion = "" }) {
				// The running binary still holds the previous template: hand over to the bumped one.
				await exec(
					getStackCommand(`migrate --from ${toShellArgument(from ?? previousVersion)}`),
					{ hasLiveOutput: true },
				);
			},
			skip({ previousVersion }) {
				return previousVersion === undefined;
			},
		})
		.task({
			key: "changes",
			label: label("Merge template changes"),
			async handler({ from }) {
				return migrateTemplate({ fromVersion: from, isDryRun: false });
			},
			skip({ previousVersion }) {
				return previousVersion !== undefined;
			},
		})
		.task({
			handler({ changes }) {
				if (changes.length === 0) {
					logger.success("The project is up to date with its template.");

					return;
				}

				const kept = changes.filter(({ type }) => {
					return type === "keep";
				});

				const conflicts = changes.filter(({ hasConflict }) => {
					return hasConflict;
				});

				const merged = changes.filter(({ hasConflict, type }) => {
					return !hasConflict && type !== "keep";
				});

				if (merged.length > 0) {
					logger.info(
						`Merged cleanly:\n${formatChanges(merged, (line) => {
							return styleText("green", line);
						})}`,
					);
				}

				if (conflicts.length > 0) {
					logger.warn(
						`Merged with conflicts to resolve:\n${formatChanges(conflicts, (line) => {
							return styleText(["bold", "red"], line);
						})}`,
					);
				}

				if (kept.length > 0) {
					logger.warn(
						`Kept with local edits since the template change cannot apply (dropped or binary file), to review manually:\n${formatChanges(
							kept,
							(line) => {
								return styleText("yellow", line);
							},
						)}`,
					);
				}
			},
			skip({ previousVersion }) {
				return previousVersion !== undefined;
			},
		});
};

const label = (message: string) => {
	return `${message} ⬆️`;
};

const formatChanges = (changes: TemplateChange[], style: (line: string) => string) => {
	return changes
		.map(({ content, path, previousPath }) => {
			return style(`   • ${path}${formatSuffix(content, previousPath)}`);
		})
		.join("\n");
};

const formatSuffix = (content: string | undefined, previousPath: string | undefined) => {
	if (content === undefined) {
		return " (removed)";
	}

	return previousPath === undefined ? "" : ` (renamed from ${previousPath})`;
};
