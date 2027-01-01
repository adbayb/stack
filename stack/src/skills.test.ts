import { existsSync, readFileSync, readdirSync } from "node:fs";
import { basename, dirname, relative, resolve } from "node:path";
import { describe, expect, test } from "vitest";

const SKILLS_DIRECTORY = resolve(import.meta.dirname, "../skills");

const LINT_INSTRUCTION =
	"Remove the glyph, or quote it inside inline code spans when documenting the rule itself.";

const FRONTMATTER = /^---\n([\s\S]*?)\n---\n?/u;
const INLINE_CODE_SPAN = /`[^`\n]+`/gu;
const FENCED_CODE_BLOCK = /```[\s\S]*?```/gu;
const SKILL_REFERENCE = /references\/[A-Za-z0-9-]+\.md/gu;
const SHORTHAND_REFERENCE = /`([a-z0-9-]+\.md)`/gu;
const CROSS_SKILL_REFERENCE = /`([a-z0-9]+(?:-[a-z0-9]+)*)`\s+reference\s+`([A-Za-z0-9-]+\.md)`/gu;
const SKILL_NAME = /^[a-z0-9]+(?:-[a-z0-9]+)*$/u;
const SEMANTIC_VERSION = /^\d+\.\d+\.\d+$/u;
const QUOTED_DESCRIPTION = /^description:\s*"(?:[^"\\]|\\.)*"$/mu;
const MAX_DESCRIPTION_LENGTH = 1024;
const MAX_SKILL_NAME_LENGTH = 64;
const MAX_MARKDOWN_LINES = 100;
// Character budgets stop the line budget being met with ever-longer lines, and bound what one mode loads.
const MAX_NON_EXEMPT_REFERENCE_CHARS = 15_000;
const MAX_EXEMPT_REFERENCE_CHARS = 34_000;
const MAX_WRITE_LOAD_CHARS = 100_000;
const MAX_REVIEW_LOAD_CHARS = 32_000;

// Architecture references carry full layouts and worked code: exhaustive by design.
const BUDGET_EXEMPT_REFERENCES = new Set([
	"architecture-modules-and-slices.md",
	"architecture-style-clean-examples.md",
	"architecture-style-clean.md",
	"architecture-style-flat-examples.md",
	"architecture-style-flat.md",
	"architecture-style-hexagonal-examples.md",
	"architecture-style-hexagonal.md",
]);

const SOFTWARE_DESIGN_RULE_REFERENCE = /^(?:architecture|code|design)-[a-z0-9-]+\.md$/u;
const NON_RULE_REFERENCES = new Set(["sources.md"]);
const REVIEW_REFERENCE = /^review(?:-[a-z0-9-]+)?\.md$/u;
const PREREQUISITE = /^([a-z0-9]+(?:-[a-z0-9]+)*)(?: >=(\d+\.\d+\.\d+))?$/u;
const LEVEL_TWO_HEADING = /^## (.+)$/gmu;
const WORKFLOW_SECTION = /(?:^|\n)## Workflow\n([\s\S]*?)(?=\n## |$)/u;
const WORKFLOW_STEP = /^### (\d+)\. \S/gmu;

type BannedGlyph = readonly [label: string, glyph: string];

/**
 * Glyphs banned as generated output by the neutral-artifacts rules, written with escape sequences
 * so this file stays free of them. The neutral-rules text quotes the banned characters inside
 * inline-code spans, which the scan strips before checking.
 */
const BANNED_GLYPHS: BannedGlyph[] = [
	["em-dash (U+2014)", "\u2014"],
	["decorative en-dash (U+2013)", "\u2013"],
	["no-break space (U+00A0)", "\u00A0"],
	["zero-width space (U+200B)", "\u200B"],
	["zero-width non-joiner (U+200C)", "\u200C"],
	["zero-width joiner (U+200D)", "\u200D"],
	["stray byte-order mark (U+FEFF)", "\uFEFF"],
];

/** Level-two SKILL.md sections, in the order `context-engineering` reference `anatomy.md` defines. */
const SKILL_SECTIONS = [
	"Prerequisite",
	"Acronym glossary",
	"Workflow",
	"Output",
	"Example",
	"Missing rule?",
] as const;

const REQUIRED_SKILL_SECTIONS = ["Workflow", "Output", "Example"] as const;

/** Skills with a review mode and their review checklist dimension count. */
const REVIEW_SKILLS = [
	{ name: "software-design", dimensions: 7 },
	{ name: "context-engineering", dimensions: 6 },
	{ name: "technical-writing", dimensions: 6 },
] as const;

const EXTERNAL_SKILLS = new Map<string, { repository: string; version: string }>([
	["makespec", { repository: "adbayb/makespec", version: "1.1.2" }],
]);

type FrontmatterField = "description" | "license" | "name";

describe("skills", () => {
	test("should satisfy Agent Skills field constraints in the SKILL.md frontmatter", () => {
		for (const path of getSkillPaths()) {
			const frontmatter = getFrontmatter(readFileSync(path, "utf8"));
			const skillName = basename(dirname(path));
			const name = getFrontmatterField(frontmatter, "name");
			const description = getFrontmatterField(frontmatter, "description");
			const version = getMetadataField(frontmatter, "version");

			expect(
				name,
				`${path}: frontmatter \`name\` must equal its folder name (${skillName}).`,
			).toBe(skillName);

			expect(
				description,
				`${path}: frontmatter \`description\` must include an explicit "Use when" or "Use whenever" trigger.`,
			).toMatch(/Use (?:when|whenever)/u);

			expect(
				name,
				`${path}: frontmatter \`name\` must use lowercase letters, numbers, and single hyphens.`,
			).toMatch(SKILL_NAME);

			expect(
				name.length,
				`${path}: frontmatter \`name\` must be at most ${MAX_SKILL_NAME_LENGTH} characters.`,
			).toBeLessThanOrEqual(MAX_SKILL_NAME_LENGTH);

			expect(
				description.length,
				`${path}: frontmatter \`description\` must be at most ${MAX_DESCRIPTION_LENGTH} characters.`,
			).toBeLessThanOrEqual(MAX_DESCRIPTION_LENGTH);

			expect(
				frontmatter,
				`${path}: frontmatter \`description\` must be a double-quoted YAML scalar so colons stay safe.`,
			).toMatch(QUOTED_DESCRIPTION);

			expect(
				version,
				`${path}: frontmatter \`metadata.version\` must be a semantic version.`,
			).toMatch(SEMANTIC_VERSION);
		}
	});

	test("should link existing skill references from their SKILL.md", () => {
		for (const directory of getSkillDirectories()) {
			const skillPath = resolve(directory, "SKILL.md");
			const skill = readFileSync(skillPath, "utf8");

			for (const reference of getReferenceFiles(directory)) {
				expect(skill, `${skillPath} must link to \`references/${reference}\`.`).toContain(
					`references/${reference}`,
				);
			}
		}

		for (const path of getMarkdownPaths()) {
			const content = readFileSync(path, "utf8");

			for (const reference of new Set(content.match(SKILL_REFERENCE))) {
				const referencePath = resolve(dirname(path), reference);

				expect(
					existsSync(referencePath),
					`${path} points to missing reference \`${reference}\`.`,
				).toBe(true);
			}

			const localContent = content.replaceAll(CROSS_SKILL_REFERENCE, "");

			for (const match of localContent.matchAll(SHORTHAND_REFERENCE)) {
				const [, reference = ""] = match;
				const referencePath = resolve(dirname(path), reference);

				expect(
					existsSync(referencePath),
					`${path} points to missing shorthand reference \`${reference}\`.`,
				).toBe(true);
			}

			for (const match of content.matchAll(CROSS_SKILL_REFERENCE)) {
				const [, skill = "", reference = ""] = match;
				const referencePath = resolve(SKILLS_DIRECTORY, skill, "references", reference);

				expect(
					existsSync(referencePath),
					`${path} points to missing cross-skill reference \`${skill}/${reference}\`.`,
				).toBe(true);
			}
		}
	});

	test("should prefix every software-design rule reference with its category", () => {
		for (const reference of getRuleReferences("software-design")) {
			expect(
				reference,
				`${reference}: start the filename with \`architecture-\`, \`design-\`, or \`code-\`.`,
			).toMatch(SOFTWARE_DESIGN_RULE_REFERENCE);
		}
	});

	test("should mention only the skill itself and its declared prerequisites", () => {
		const skills = getSkillDirectories().map((directory) => {
			return basename(directory);
		});

		for (const path of getMarkdownPaths()) {
			const content = readFileSync(path, "utf8");
			const [owner = ""] = relative(SKILLS_DIRECTORY, path).split("/");
			const allowedSkills = new Set([owner, ...getRequiredSkills(owner)]);

			const undeclaredSkills = skills.filter((skill) => {
				return !allowedSkills.has(skill);
			});

			for (const skill of undeclaredSkills) {
				expect(
					content,
					`${path} names \`${skill}\` without declaring it as a prerequisite. State the boundary by artifact so each skill installs and runs alone.`,
				).not.toMatch(new RegExp(`(?<![a-z0-9-])${skill}(?![a-z0-9-])`, "u"));
			}
		}
	});

	test("should follow the shared context-engineering anatomy in every SKILL.md", () => {
		for (const path of getSkillPaths()) {
			const { body, frontmatter, sections, steps } = getSkillAnatomy(path);
			const title = getSkillTitle(basename(dirname(path)));

			expect(
				body,
				`${path}: start the body with "# ${title}" and an intro paragraph.`,
			).toMatch(new RegExp(`^\\s*# ${title}\\n\\n[^#\\s]`, "u"));

			expect(
				getFrontmatterField(frontmatter, "license"),
				`${path}: set the frontmatter \`license\`.`,
			).not.toBe("");

			for (const field of ["author", "repository"]) {
				expect(
					getMetadataField(frontmatter, field),
					`${path}: set the frontmatter \`metadata.${field}\`.`,
				).not.toBe("");
			}

			expect(
				sections,
				`${path}: use only the anatomy sections, in this order: ${SKILL_SECTIONS.join(", ")}.`,
			).toStrictEqual(
				SKILL_SECTIONS.filter((section) => {
					return sections.includes(section);
				}),
			);

			for (const section of REQUIRED_SKILL_SECTIONS) {
				expect(sections, `${path}: add the \`## ${section}\` section.`).toContain(section);
			}

			expect(
				sections.includes("Prerequisite"),
				`${path}: add \`## Prerequisite\` exactly when \`metadata.requires\` is set.`,
			).toBe(hasPrerequisites(frontmatter));

			expect(
				steps.length,
				`${path}: write workflow steps as \`### 1. <Step>\`.`,
			).toBeGreaterThan(0);

			expect(steps, `${path}: number workflow steps from 1 without gaps.`).toStrictEqual(
				steps.map((_, index) => {
					return index + 1;
				}),
			);
		}
	});

	test("should gate prerequisites and document their installers in every dependent skill", () => {
		for (const dependent of getDependentSkills()) {
			const {
				description,
				body,
				path,
				prerequisite,
				prerequisites,
				requiredVersion,
				requires,
			} = dependent;

			expect(
				requires,
				`${path}: each prerequisite must read "<skill>" or "<skill> >=X.Y.Z".`,
			).toMatch(PREREQUISITE);

			const requiresSentence = getPrerequisiteSentence(prerequisites);

			expect(
				description.endsWith(requiresSentence),
				`${path}: end with "${requiresSentence}"`,
			).toBe(true);

			expect(body, `${path}: document the \`${prerequisite}\` install command.`).toMatch(
				new RegExp(
					`pnpm dlx skills add [a-zA-Z0-9_.-]+/[a-zA-Z0-9_.-]+ --skill ${prerequisite} -g`,
					"u",
				),
			);

			expect(body, `${path}: stop when the prerequisite is missing.`).toMatch(/stop before/u);

			expect(body, `${path}: install only with explicit approval.`).toMatch(
				/explicit approval/u,
			);

			expect(body, `${path}: point at \`metadata.requires\`.`).toMatch(/metadata\.requires/u);

			for (const minimumVersion of [requiredVersion].filter(Boolean)) {
				const { repository, version: prerequisiteVersion } =
					getPrerequisiteMetadata(prerequisite);

				expect(body, `${path}: use the shipped prerequisite's installer.`).toContain(
					`pnpm dlx skills add ${repository} --skill ${prerequisite} -g`,
				);

				expect(
					isVersionAtLeast(prerequisiteVersion, minimumVersion),
					`${path} requires ${prerequisite} ${minimumVersion}, but the repo ships ${prerequisiteVersion}.`,
				).toBe(true);

				expect(
					minimumVersion.split(".")[0],
					`Raise the ${path} prerequisite after a ${prerequisite} major change.`,
				).toBe(prerequisiteVersion.split(".")[0]);
			}
		}
	});

	test("should route review mode to review references mapped to the skill's rule references", () => {
		for (const { name, dimensions } of REVIEW_SKILLS) {
			const skill = getSkillContent(name);
			const review = getReferenceContent(name, "review.md");
			const checklist = getReferenceContent(name, "review-checklist.md");
			const ruleReferences = getRuleReferences(name);

			expect(skill, `${name} must choose the mode in workflow step 1.`).toContain(
				"### 1. Choose the mode",
			);

			expect(skill, `${name} must route review mode to \`references/review.md\`.`).toContain(
				"references/review.md",
			);

			expect(review, `${name} review steps must load \`review-checklist.md\`.`).toContain(
				"`review-checklist.md`",
			);

			for (const reference of ruleReferences) {
				expect(
					checklist,
					`${name} review checklist must map rule reference \`${reference}\`.`,
				).toContain(`\`${reference}\``);
			}

			const sections = checklist.split(/^## /mu).filter((section) => {
				return /^[A-Z]\./u.test(section);
			});

			expect(sections).toHaveLength(dimensions);

			for (const section of sections) {
				const reference = getDimensionRuleReference(section);

				expect(
					ruleReferences,
					`${name} checklist dimension ${section.slice(0, 1)} must point at a rule reference.`,
				).toContain(reference);
			}
		}
	});

	test("should document every installable skill and its prerequisite in the package README", () => {
		const readme = readFileSync(resolve(SKILLS_DIRECTORY, "../README.md"), "utf8");

		for (const directory of getSkillDirectories()) {
			const skill = basename(directory);

			const entry = readme.split("\n").find((line) => {
				return line.startsWith(`- [${skill}]`);
			});

			expect(
				readme,
				`stack/README.md must document the \`${skill}\` install command.`,
			).toContain(`--skill ${skill}`);

			for (const prerequisite of getRequiredSkills(skill)) {
				expect(entry, `stack/README.md must document the ${skill} prerequisite.`).toMatch(
					new RegExp(`(?:requires|depends on) [^\\n]*\`${prerequisite}\``, "u"),
				);
			}
		}
	});

	test("should keep skill markdown free of banned glyphs outside inline code spans", () => {
		const violations = getMarkdownPaths().flatMap((path) => {
			const prose = readFileSync(path, "utf8").replaceAll(INLINE_CODE_SPAN, "");

			return prose.split("\n").flatMap((line, lineIndex) => {
				return BANNED_GLYPHS.filter((glyph) => {
					return line.includes(glyph[1]);
				}).map((glyph) => {
					return `${relative(SKILLS_DIRECTORY, path)}:${lineIndex + 1} ${glyph[0]}`;
				});
			});
		});

		expect(
			violations,
			`Banned glyphs found in skill markdown:\n   ${violations.join("\n   ")}\n${LINT_INSTRUCTION}`,
		).toHaveLength(0);
	});

	test("should keep skill bodies and references within the progressive-disclosure budget", () => {
		for (const path of getSkillPaths()) {
			expect(
				readFileSync(path, "utf8").replace(FRONTMATTER, "").split("\n").length,
				`${path}: exceeds the ${MAX_MARKDOWN_LINES}-line load budget. Split detail by concern.`,
			).toBeLessThanOrEqual(MAX_MARKDOWN_LINES);
		}

		for (const directory of getSkillDirectories()) {
			const references = getReferenceFiles(directory).filter((reference) => {
				return !BUDGET_EXEMPT_REFERENCES.has(reference);
			});

			for (const reference of references) {
				const path = resolve(directory, "references", reference);

				expect(
					readFileSync(path, "utf8").split("\n").length,
					`${path}: exceeds the ${MAX_MARKDOWN_LINES}-line load budget. Split detail by concern.`,
				).toBeLessThanOrEqual(MAX_MARKDOWN_LINES);
			}
		}
	});

	test("should keep software-design load paths within the character budget", () => {
		const skillDirectory = resolve(SKILLS_DIRECTORY, "software-design");

		const referenceChars = (reference: string) => {
			return readFileSync(resolve(skillDirectory, "references", reference), "utf8").length;
		};

		const skillChars = readFileSync(resolve(skillDirectory, "SKILL.md"), "utf8").replace(
			FRONTMATTER,
			"",
		).length;

		for (const reference of getReferenceFiles(skillDirectory)) {
			const budget = getReferenceCharBudget(reference);

			expect(
				referenceChars(reference),
				`software-design/references/${reference}: exceeds the ${budget}-character load budget. Shorten it or move worked examples to an exempt appendix.`,
			).toBeLessThanOrEqual(budget);
		}

		// The references every write-mode run loads before its conditional steps, per inner style, examples excluded.
		const alwaysLoaded = [
			"code-security.md",
			"code-smells.md",
			"code-style.md",
			"code-testing-refactoring.md",
			"code-language-conventions.md",
			"architecture-modules-and-slices.md",
			"architecture-style-selection.md",
		];

		for (const style of [
			"architecture-style-clean.md",
			"architecture-style-flat.md",
			"architecture-style-hexagonal.md",
		]) {
			const loadChars =
				skillChars +
				alwaysLoaded.reduce((total, reference) => {
					return total + referenceChars(reference);
				}, 0) +
				referenceChars(style);

			expect(
				loadChars,
				`software-design write load with ${style}: exceeds the ${MAX_WRITE_LOAD_CHARS}-character budget. Move detail to an appendix or shorten a core reference.`,
			).toBeLessThanOrEqual(MAX_WRITE_LOAD_CHARS);
		}

		const reviewLoadChars =
			skillChars + referenceChars("review.md") + referenceChars("review-checklist.md");

		expect(
			reviewLoadChars,
			`software-design review load: exceeds the ${MAX_REVIEW_LOAD_CHARS}-character budget. Shorten the checklist prompts; the rule references own the rules.`,
		).toBeLessThanOrEqual(MAX_REVIEW_LOAD_CHARS);
	});
});

const getReferenceCharBudget = (reference: string) => {
	return BUDGET_EXEMPT_REFERENCES.has(reference)
		? MAX_EXEMPT_REFERENCE_CHARS
		: MAX_NON_EXEMPT_REFERENCE_CHARS;
};

const getSkillPaths = () => {
	return getSkillDirectories().map((directory) => {
		return resolve(directory, "SKILL.md");
	});
};

const getSkillDirectories = () => {
	return readdirSync(SKILLS_DIRECTORY, { withFileTypes: true })
		.filter((entry) => {
			return entry.isDirectory();
		})
		.map((entry) => {
			return resolve(SKILLS_DIRECTORY, entry.name);
		});
};

const getMarkdownPaths = () => {
	return readdirSync(SKILLS_DIRECTORY, { encoding: "utf8", recursive: true })
		.filter((file) => {
			return file.endsWith(".md");
		})
		.map((file) => {
			return resolve(SKILLS_DIRECTORY, file);
		});
};

const getReferenceFiles = (directory: string) => {
	const referencesDirectory = resolve(directory, "references");

	if (!existsSync(referencesDirectory)) {
		return [];
	}

	return readdirSync(referencesDirectory, { encoding: "utf8", recursive: true }).filter(
		(file) => {
			return file.endsWith(".md");
		},
	);
};

// Review references and non-normative sources are not review dimensions.
const getRuleReferences = (skill: string) => {
	return getReferenceFiles(resolve(SKILLS_DIRECTORY, skill)).filter((reference) => {
		return !NON_RULE_REFERENCES.has(reference) && !REVIEW_REFERENCE.test(reference);
	});
};

// Ignore example headings inside fenced code when checking the anatomy.
const getSkillAnatomy = (path: string) => {
	const content = readFileSync(path, "utf8");
	const body = content.replace(FRONTMATTER, "").replaceAll(FENCED_CODE_BLOCK, "");
	const [, workflow = ""] = WORKFLOW_SECTION.exec(body) ?? [];

	return {
		body,
		frontmatter: getFrontmatter(content),
		sections: Array.from(body.matchAll(LEVEL_TWO_HEADING), ([, section = ""]) => {
			return section;
		}),
		steps: Array.from(workflow.matchAll(WORKFLOW_STEP), ([, step = ""]) => {
			return Number(step);
		}),
	};
};

const getDependentSkills = () => {
	return getSkillPaths().flatMap((path) => {
		const content = readFileSync(path, "utf8");
		const frontmatter = getFrontmatter(content);
		const requirements = getRequirements(frontmatter);
		const prerequisites = getRequiredSkills(basename(dirname(path)));

		return requirements.map((requires) => {
			const [, prerequisite = "", requiredVersion = ""] = PREREQUISITE.exec(requires) ?? [];

			return {
				description: getFrontmatterField(frontmatter, "description"),
				body: content.replace(FRONTMATTER, ""),
				path,
				prerequisite,
				prerequisites,
				requiredVersion,
				requires,
			};
		});
	});
};

const getSkillContent = (skill: string) => {
	return readFileSync(resolve(SKILLS_DIRECTORY, skill, "SKILL.md"), "utf8");
};

const getPrerequisiteMetadata = (skill: string) => {
	const skillPath = resolve(SKILLS_DIRECTORY, skill, "SKILL.md");

	if (existsSync(skillPath)) {
		return {
			repository: "adbayb/stack",
			version: getMetadataField(getFrontmatter(readFileSync(skillPath, "utf8")), "version"),
		};
	}

	const externalSkill = EXTERNAL_SKILLS.get(skill);

	if (!externalSkill) {
		throw new Error(`No metadata is registered for external prerequisite "${skill}".`);
	}

	return externalSkill;
};

const getDimensionRuleReference = (section: string) => {
	return /^Rules: `([A-Za-z0-9-]+\.md)`/mu.exec(section)?.[1] ?? "";
};

const getReferenceContent = (skill: string, reference: string) => {
	return readFileSync(resolve(SKILLS_DIRECTORY, skill, "references", reference), "utf8");
};

const getSkillTitle = (skill: string) => {
	return skill
		.split("-")
		.map((word) => {
			return `${word.charAt(0).toUpperCase()}${word.slice(1)}`;
		})
		.join(" ");
};

const getFrontmatter = (content: string) => {
	const frontmatter = FRONTMATTER.exec(content)?.[1];

	if (!frontmatter) {
		throw new Error("SKILL.md must start with `---` frontmatter delimiters.");
	}

	return frontmatter;
};

const getFrontmatterField = (frontmatter: string, field: FrontmatterField) => {
	return unquote(new RegExp(`^${field}:\\s*(.*)$`, "mu").exec(frontmatter)?.[1]?.trim() ?? "");
};

const getMetadataField = (frontmatter: string, field: string) => {
	return unquote(
		new RegExp(`^\\s{2,}${field}:\\s*(.*)$`, "mu").exec(frontmatter)?.[1]?.trim() ?? "",
	);
};

const getRequiredSkills = (skill: string) => {
	return getRequirements(getFrontmatter(getSkillContent(skill))).map((requires) => {
		const prerequisite = PREREQUISITE.exec(requires)?.[1];

		if (!prerequisite) {
			throw new Error(`${skill}: invalid prerequisite "${requires}".`);
		}

		return prerequisite;
	});
};

const getRequirements = (frontmatter: string) => {
	if (!/^[ \t]{4}requires:/mu.test(frontmatter)) {
		return [];
	}

	const list = /^[ \t]{4}requires:\n((?:[ \t]{8}-[ \t]+[^\n]+\n?)+)/mu.exec(frontmatter)?.[1];

	if (!list) {
		throw new Error("metadata.requires must be a nonempty array of prerequisite strings.");
	}

	return Array.from(list.matchAll(/^[ \t]{8}-[ \t]+(.+)$/gmu), ([, item = ""]) => {
		return unquote(item.trim());
	});
};

const hasPrerequisites = (frontmatter: string) => {
	return getRequirements(frontmatter).length > 0;
};

const getPrerequisiteSentence = (prerequisites: string[]) => {
	const names = prerequisites.map((name) => {
		return `\`${name}\``;
	});

	if (names.length === 1) {
		return `Requires the ${names[0]} skill.`;
	}

	return `Requires the ${names.slice(0, -1).join(", ")} and ${names.at(-1)} skills.`;
};

const unquote = (value: string) => {
	return value.replace(/^"(.*)"$/u, "$1").replace(/^'(.*)'$/u, "$1");
};

const isVersionAtLeast = (actual: string, minimum: string) => {
	const [actualMajor = 0, actualMinor = 0, actualPatch = 0] = actual.split(".").map(Number);
	const [minimumMajor = 0, minimumMinor = 0, minimumPatch = 0] = minimum.split(".").map(Number);

	if (actualMajor !== minimumMajor) {
		return actualMajor > minimumMajor;
	}

	if (actualMinor !== minimumMinor) {
		return actualMinor > minimumMinor;
	}

	return actualPatch >= minimumPatch;
};
