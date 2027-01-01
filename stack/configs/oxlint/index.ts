import e18ePlugin from "@e18e/eslint-plugin";
import { configs as perfectionistPlugin } from "eslint-plugin-perfectionist";
import type { OxlintConfig } from "oxlint";
import { defineConfig } from "oxlint";

const JAVASCRIPT_EXTENSIONS = ["js", "jsx", "cjs", "mjs", "mjsx"];
const JAVASCRIPT_EXTENSIONS_AS_STRING = JAVASCRIPT_EXTENSIONS.join(",");
const JAVASCRIPT_FILES = [`**/*.{${JAVASCRIPT_EXTENSIONS_AS_STRING}}`];
const TYPESCRIPT_EXTENSIONS = ["ts", "tsx", "cts", "mts", "mtsx"];
const JAVASCRIPT_LIKE_EXTENSIONS = [...JAVASCRIPT_EXTENSIONS, ...TYPESCRIPT_EXTENSIONS];
const JAVASCRIPT_LIKE_EXTENSIONS_AS_STRING = JAVASCRIPT_LIKE_EXTENSIONS.join(",");

const TEST_LIKE_FILES = [
	`**/{test,test-d}.{${JAVASCRIPT_LIKE_EXTENSIONS_AS_STRING}}`,
	`**/*.{test,test-d}.{${JAVASCRIPT_LIKE_EXTENSIONS_AS_STRING}}`,
];

// Both plugins type their presets with `eslint`, an optional peer that is not installed.
type Preset = Pick<OxlintConfig, "rules">;

const E18E_PRESET = e18ePlugin.configs.recommended as Preset;
const PERFECTIONIST_PRESET = perfectionistPlugin["recommended-natural"] as Preset;

const config = defineConfig({
	categories: {
		correctness: "error",
		nursery: "error",
		pedantic: "error",
		perf: "error",
		restriction: "error",
		style: "error",
		suspicious: "error",
	},
	jsPlugins: ["@e18e/eslint-plugin", "@stylistic/eslint-plugin", "eslint-plugin-perfectionist"],
	options: {
		denyWarnings: true,
		reportUnusedDisableDirectives: "error",
		respectEslintDisableDirectives: false,
		typeAware: true,
		typeCheck: true,
	},
	overrides: [
		{
			files: ["**/*.d.ts"],
			rules: {
				"unicorn/require-module-specifiers": "off",
			},
		},
		{
			files: JAVASCRIPT_FILES,
			rules: {
				// Following disabled rules are required until this issue is resolved https://github.com/oxc-project/oxc/issues/20073
				"typescript/no-unsafe-assignment": "off",
				"typescript/no-unsafe-call": "off",
				"typescript/no-unsafe-member-access": "off",
				"typescript/no-unsafe-return": "off",
			},
		},
		{
			files: TEST_LIKE_FILES,
			plugins: ["vitest"],
			rules: {
				"vitest/consistent-test-it": ["error", { fn: "test", withinDescribe: "test" }],
				"vitest/max-expects": "off",
				"vitest/no-hooks": "off",
				"vitest/no-importing-vitest-globals": "off",
				// Conflict with `@stylistic/padding-line-between-statements` (single-line expressions kept together).
				"vitest/padding-around-all": "off",
				"vitest/padding-around-expect-groups": "off",
				"vitest/prefer-expect-assertions": "off",
				"vitest/prefer-to-be-falsy": "off",
				"vitest/prefer-to-be-truthy": "off",
				"vitest/require-mock-type-parameters": "off",
				"vitest/require-test-timeout": "off",
				"vitest/valid-title": [
					"error",
					{ allowArguments: true, mustMatch: { test: "^should " } },
				],
			},
		},
		{
			files: [
				...TEST_LIKE_FILES,
				"**/.config/**",
				"**/.configs/**",
				"**/config/**",
				"**/configs/**",
				"**/examples/**",
				"**/scripts/**",
				"**/tools/**",
				`**/config.{${JAVASCRIPT_LIKE_EXTENSIONS_AS_STRING}}`,
				`**/configs.{${JAVASCRIPT_LIKE_EXTENSIONS_AS_STRING}}`,
				`**/*.config.{${JAVASCRIPT_LIKE_EXTENSIONS_AS_STRING}}`,
				`**/*.configs.{${JAVASCRIPT_LIKE_EXTENSIONS_AS_STRING}}`,
				`**/stories.{${JAVASCRIPT_LIKE_EXTENSIONS_AS_STRING}}`,
				`**/*.stories.{${JAVASCRIPT_LIKE_EXTENSIONS_AS_STRING}}`,
			],
			rules: {
				"e18e/prefer-static-regex": "off",
				"import/no-anonymous-default-export": "off",
				"import/no-default-export": "off",
				"react/forbid-component-props": "off",
			},
		},
	],
	plugins: [
		"eslint",
		"import",
		"jsdoc",
		"jsx-a11y",
		"node",
		"oxc",
		"promise",
		"react",
		// "react-perf", // is disabled because it flags patterns that are often harmless, its optimization rules don't align well with modern React performance guidance, it generates more noise than value, and we prefer profiling-driven optimizations over enforced manual optimizations.
		"typescript",
		"unicorn",
	],
	rules: {
		...E18E_PRESET.rules,
		...PERFECTIONIST_PRESET.rules,
		...Object.fromEntries(
			[
				"sort-export-attributes",
				"sort-import-attributes",
				"sort-interfaces",
				"sort-jsx-props",
				"sort-maps",
				"sort-object-types",
				"sort-objects",
				"sort-union-types",
				"sort-variable-declarations",
			].map((ruleName) => {
				return [
					`perfectionist/${ruleName}`,
					[
						"error",
						{
							customGroups: [
								{
									elementNamePattern:
										"^(as|children|id|identifier|htmlFor|key|ref)$",
									groupName: "id-like",
								},
								{
									elementNamePattern: "^(label|name|title)$",
									groupName: "name-like",
								},
								{
									elementNamePattern: "^(description|metadata)$",
									groupName: "metadata-like",
								},
							],
							groups: ["id-like", "name-like", "metadata-like", "unknown"],
							type: "natural",
						},
					],
				];
			}),
		),
		"@stylistic/jsx-pascal-case": "error",
		"@stylistic/jsx-self-closing-comp": "error",
		"@stylistic/lines-between-class-members": "error",
		"@stylistic/multiline-comment-style": "error",
		"@stylistic/padded-blocks": ["error", "never"],
		"@stylistic/padding-line-between-statements": [
			"error",
			// Default: separate everything.
			{
				blankLine: "always",
				next: "*",
				prev: "*",
			},
			// Keep single-line variable declarations together
			{
				blankLine: "never",
				next: ["singleline-const", "singleline-let", "singleline-var"],
				prev: ["singleline-const", "singleline-let", "singleline-var"],
			},
			// Keep single-line exports together
			{
				blankLine: "never",
				next: ["singleline-export"],
				prev: ["singleline-export"],
			},
			{
				blankLine: "never",
				next: ["cjs-export"],
				prev: ["cjs-export"],
			},
			// Keep statements together
			{
				blankLine: "never",
				next: ["singleline-expression"],
				prev: ["singleline-expression"],
			},
			// Keep imports together.
			{
				blankLine: "never",
				next: ["import"],
				prev: ["import"],
			},
			{
				blankLine: "never",
				next: ["cjs-import"],
				prev: ["cjs-import"],
			},
			// Keep directives together
			{
				blankLine: "never",
				next: "directive",
				prev: "directive",
			},
			// Keep switch labels together
			{
				blankLine: "never",
				next: ["case", "default"],
				prev: ["case", "default"],
			},
			{
				blankLine: "never",
				next: "*",
				prev: ["case", "default"],
			},
		],
		"@stylistic/quotes": [
			"error",
			"double",
			{ allowTemplateLiterals: "avoidEscape", avoidEscape: true },
		],
		"@stylistic/spaced-comment": "error",
		"arrow-body-style": ["error", "always"],
		"class-methods-use-this": "off",
		"id-length": "off",
		"import/exports-last": "off",
		"import/group-exports": "off",
		"import/max-dependencies": "off",
		"import/no-dynamic-require": "off",
		"import/no-named-export": "off",
		"import/no-nodejs-modules": "off",
		"import/no-relative-parent-imports": "off",
		"import/prefer-default-export": "off",
		"import/unambiguous": "off",
		"init-declarations": "off",
		"jsdoc/require-param-type": "off",
		"jsdoc/require-property-type": "off",
		"jsdoc/require-returns-type": "off",
		"max-classes-per-file": "off",
		"max-lines": "off",
		"max-lines-per-function": "off",
		"max-params": "off",
		"max-statements": "off",
		"nextjs/google-font-display": "error",
		"nextjs/google-font-preconnect": "error",
		"nextjs/no-sync-scripts": "error",
		"nextjs/no-unwanted-polyfillio": "error",
		"no-async-await": "off",
		"no-await-in-loop": "off",
		"no-bitwise": "off",
		"no-console": "off",
		"no-continue": "off",
		"no-duplicate-imports": ["error", { allowSeparateTypeImports: true }],
		"no-inline-comments": "off",
		"no-magic-numbers": "off",
		"no-optional-chaining": "off",
		"no-param-reassign": "off",
		"no-plusplus": "off",
		"no-rest-spread-properties": "off",
		"no-ternary": "off",
		"no-undef": "off",
		"no-undefined": "off",
		"no-underscore-dangle": "off",
		"no-use-before-define": "off",
		"no-useless-return": "off",
		"no-void": "off",
		"no-warning-comments": "off",
		"node/no-process-env": "off",
		"node/no-sync": "off",
		"node/no-top-level-await": ["error", { ignoreBin: true }],
		"one-var": "off",
		"oxc/no-async-endpoint-handlers": "off",
		"perfectionist/sort-imports": "off", // Already supported by Oxfmt
		"perfectionist/sort-named-imports": "off", // Already supported by eslint/sort-imports
		"prefer-named-capture-group": "off",
		"prefer-readonly-parameter-types": "off",
		"promise/avoid-new": "off",
		"react/function-component-definition": "off",
		"react/jsx-filename-extension": ["error", { extensions: ["jsx", "tsx"] }],
		"react/jsx-max-depth": "off",
		"react/jsx-no-literals": "off",
		"react/jsx-props-no-spreading": "off",
		"react/no-multi-comp": "off",
		"react/only-export-components": "off",
		"react/prefer-function-component": [
			"error",
			{ allowErrorBoundary: true, allowJsxUtilityClass: true },
		],
		"react/react-in-jsx-scope": "off",
		"require-await": "off", // Already better covered by "typescript/require-await"
		"sort-imports": "off", // Already supported by ESLint Perfectionist
		"sort-keys": "off", // Already supported by ESLint Perfectionist
		"sort-vars": "off", // Already supported by ESLint Perfectionist
		"strict-boolean-expressions": "off",
		"typescript/ban-types": "off", // Deprecated
		"typescript/consistent-return": "off",
		"typescript/consistent-type-definitions": ["error", "type"],
		"typescript/explicit-function-return-type": "off",
		"typescript/explicit-module-boundary-types": "off",
		"typescript/no-unsafe-type-assertion": "off",
		"typescript/non-nullable-type-assertion-style": "off",
		"unicorn/filename-case": ["error", { case: "kebabCase" }],
		"unicorn/import-style": "off",
		"unicorn/no-array-for-each": "off",
		"unicorn/no-array-reduce": "off",
		"unicorn/no-useless-switch-case": "off",
		"unicorn/no-useless-undefined": "off",
		"unicorn/prefer-math-trunc": "off", // No really identical replacement especially for `hash >>> 0` ensuring a positive integer
	},
});

export const createConfig = ({
	ignorePatterns,
}: Required<Pick<OxlintConfig, "ignorePatterns">>): OxlintConfig => {
	return {
		...config,
		ignorePatterns,
	};
};

export default config;
