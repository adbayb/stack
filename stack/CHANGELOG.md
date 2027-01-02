# @adbayb/stack

## 3.13.0

### Minor Changes

- [#237](https://github.com/adbayb/stack/pull/237) [`502affb`](https://github.com/adbayb/stack/commit/502affb89b6b26068be5fed0f8afc5f5d6528182) Thanks [@adbayb](https://github.com/adbayb)! - Templates now include the reserved `configs/` and `docs/` folders at the root, and `configs/`, `docs/`, and `scripts/` in the library. Fix the `homepage` URL of the `multi-projects` library.

### Patch Changes

- [#236](https://github.com/adbayb/stack/pull/236) [`75e1784`](https://github.com/adbayb/stack/commit/75e17841821d3e6e175c5a164bb7d351ea1da0ae) Thanks [@adbayb](https://github.com/adbayb)! - Share one review report format across `software-design`, `context-engineering`, and `technical-writing`: the report is the whole message, uses full paths, records coverage per evidence bullet, and lists scope, verification, open questions, fix order, and scores. High cohesion and low coupling now win over Single Responsibility in `software-design`: splitting needs an observed independent change. Each host driver keeps its own folder, even for a single file.

## 3.12.0

### Minor Changes

- [`f4a0094`](https://github.com/adbayb/stack/commit/f4a0094464679a7c203ac75c6bce8fe5bcca04a3) Thanks [@adbayb](https://github.com/adbayb)! - Update dependencies including oxlint, oxfmt, eslint-plugin-perfectionist, and turbo.

## 3.11.1

### Patch Changes

- [#232](https://github.com/adbayb/stack/pull/232) [`214377f`](https://github.com/adbayb/stack/commit/214377f1a806ab37f3ed40ef9bbefff9c45a35d8) Thanks [@adbayb](https://github.com/adbayb)! - Address Snyk warnings on the published agent skills: treat reviewed content as untrusted data, and name prerequisite sources instead of embedding install commands.

## 3.11.0

### Minor Changes

- [#213](https://github.com/adbayb/stack/pull/213) [`c607e54`](https://github.com/adbayb/stack/commit/c607e542b55e78a6d04ad18f3d1be483894da1eb) Thanks [@adbayb](https://github.com/adbayb)! - Restructure the `software-design` skill and extend its guidance:

    - Architecture: choose the code organization (modules and slices) separately from the inner style (flat, Hexagonal Architecture, or Clean Architecture). Each style has its own rules and examples, aligned with the `adbayb` reference repositories; boundary checks, growth, and examples load only when needed.
    - Security: cover every OWASP Top 10:2025 category.
    - Code style: add TypeScript casing, type-only import, and private member rules.
    - Reviews: "review and fix" requests report all findings before the first edit, and open findings still count in the updated score. Missing authorization on a traced path is a Blocker.
    - Triggers: the description covers more everyday coding requests, and design questions get a recommendation without edits.
    - Resources: external links move to a closing `## Resources` section in each reference, a layout `context-engineering` now allows.

    Reference files are renamed by category. Update any instruction that names one:

    | Before                                     | After                             |
    | ------------------------------------------ | --------------------------------- |
    | `api-surface.md`                           | `design-api-surface.md`           |
    | `architecture-styles.md`                   | `architecture-style-selection.md` |
    | `clean-code.md`, `language-conventions.md` | `code-style.md`                   |
    | `cohesion-coupling.md`, `solid-grasp.md`   | `design-principles.md`            |
    | `patterns.md`                              | `design-patterns.md`              |
    | `security.md`                              | `code-security.md`                |
    | `smells-antipatterns.md`                   | `code-smells.md`                  |
    | `sources.md`                               | Removed, see `## Resources`       |
    | `testing-refactoring.md`                   | `code-testing-refactoring.md`     |

    The `AGENTS.md` templates no longer name these files.

## 3.10.3

### Patch Changes

- [#230](https://github.com/adbayb/stack/pull/230) [`4cd1484`](https://github.com/adbayb/stack/commit/4cd14844de3ff0963a60f51eb01b5bb0b5cab17e) Thanks [@adbayb](https://github.com/adbayb)! - Clarify that the technical-writing skill's Makespec version requirement applies to the skill version, not the CLI version.

## 3.10.2

### Patch Changes

- [#227](https://github.com/adbayb/stack/pull/227) [`0cdd9ce`](https://github.com/adbayb/stack/commit/0cdd9cecfd55623fcda91c7f44377e7bb7529282) Thanks [@adbayb](https://github.com/adbayb)! - Avoid migration conflicts when GitHub Actions versions are bumped independently.

## 3.10.1

### Patch Changes

- [`c00295f`](https://github.com/adbayb/stack/commit/c00295f5a14d70bafde426e83bca4e5a28e7ebdb) Thanks [@adbayb](https://github.com/adbayb)! - Update formatting, linting, TypeScript, and other toolchain dependencies.

- [`ce01d5d`](https://github.com/adbayb/stack/commit/ce01d5d65c82702a690bf7fc2b71346ee839905d) Thanks [@adbayb](https://github.com/adbayb)! - Remove the unsupported project-level `skills.dirs` setting from workspace templates.

- [`9c15803`](https://github.com/adbayb/stack/commit/9c15803a80b753b6b6245491454d0d05565f4c2c) Thanks [@adbayb](https://github.com/adbayb)! - Use major-version semver ranges for Node.js and pnpm in new projects.

## 3.10.0

### Minor Changes

- [#222](https://github.com/adbayb/stack/pull/222) [`4ec8890`](https://github.com/adbayb/stack/commit/4ec8890023bbc8081fb8b25026641126b2bc42f4) Thanks [@adbayb](https://github.com/adbayb)! - Improve `stack migrate` template merging:

    - Apply template file renames (such as `.github/workflows/conventional_commit.yml` to `conventional-commit.yml`): the file is moved, with its local edits merged, instead of keeping both files.
    - Report files the template change cannot apply to without losing local edits (dropped or binary files) as kept, to review manually, instead of skipping them silently or failing.
    - Remove folders left empty by removed or renamed files.
    - Detect the multi-projects template from the root `README.md` symlink, so a renamed `libraries` folder is followed.
    - Carry template executable bits over to new files and to files whose bit the template changed, unless changed locally.

- [#223](https://github.com/adbayb/stack/pull/223) [`db2f1fd`](https://github.com/adbayb/stack/commit/db2f1fd0bf4faa4975ff6fcb493b08db866f36e4) Thanks [@adbayb](https://github.com/adbayb)! - Add a whole-diff simplification step to the `software-design` skill write workflow: fold parallel code paths, redundant special cases, and dead code into the existing general path before finishing.

### Patch Changes

- [`be88f4a`](https://github.com/adbayb/stack/commit/be88f4a238aa669bfa4e0397b8da4e74766e2de6) Thanks [@adbayb](https://github.com/adbayb)! - Update oxc dependencies.

## 3.9.2

### Patch Changes

- [#220](https://github.com/adbayb/stack/pull/220) [`a6f50d2`](https://github.com/adbayb/stack/commit/a6f50d28ec16e32596fefcd55979815d5a6c150d) Thanks [@adbayb](https://github.com/adbayb)! - Rename template GitHub workflow and issue template files to kebab-case (e.g. `continuous_delivery.yml` to `continuous-delivery.yml`, `bug_report.md` to `bug-report.md`).

    Add a kebab-case file and folder naming rule to template `AGENTS.md`.

- [`08a29f8`](https://github.com/adbayb/stack/commit/08a29f856220c061190b8ebab6e29177481edb58) Thanks [@adbayb](https://github.com/adbayb)! - Update template dependencies.

## 3.9.1

### Patch Changes

- [#215](https://github.com/adbayb/stack/pull/215) [`fd3df7f`](https://github.com/adbayb/stack/commit/fd3df7ffc4aa38b38c9fc07e02756c480eec99fc) Thanks [@adbayb](https://github.com/adbayb)! - Split the `stack migrate` summary into a green "Merged cleanly" section and a red "Merged with conflicts to resolve" section so files needing manual resolution stand out.

- [`9d4d021`](https://github.com/adbayb/stack/commit/9d4d021a4e2b5fdf2b856bfa3f9b08125c50df28) Thanks [@adbayb](https://github.com/adbayb)! - Update commitlint to v21.3.0.

## 3.9.0

### Minor Changes

- [#207](https://github.com/adbayb/stack/pull/207) [`3f0c959`](https://github.com/adbayb/stack/commit/3f0c95960aa4a15a24e35dceac6a7dbf8d5a2d47) Thanks [@adbayb](https://github.com/adbayb)! - Link Agent Skills into `.claude/skills` in addition to `.agents/skills` in scaffolded projects so Claude Code discovers them.

- [#212](https://github.com/adbayb/stack/pull/212) [`d826f3e`](https://github.com/adbayb/stack/commit/d826f3e0cd56b4cb40789b3f1ec2edd944baf39c) Thanks [@adbayb](https://github.com/adbayb)! - Merge each design and audit skill pair into one topic-named skill with explicit write and review modes, and reset skill versions to `1.0.0`.

    **Breaking for skill installs**: `software-design` and `software-audit` -> `software-design`; `skill-design` and `skill-audit` -> `context-engineering`; `document-design` and `document-audit` -> `technical-writing`. Reinstall with the new names, for example `pnpm dlx skills add adbayb/stack --skill context-engineering -g`, and remove the audit skills.

    Each skill chooses its mode in workflow step 1 and asks when a request could mean writing or reviewing. Review procedure lives in `references/review.md` and `references/review-checklist.md`, loaded only in review mode. `context-engineering` owns the topic naming rule and the mode anatomy, and its review checklist links to the repository versioning rule instead of restating it.

    After a non-trivial write, each skill offers a review-mode pass in a fresh context instead of running it unprompted.

    `context-engineering` reference `anatomy.md` now owns the default skill versioning rule (one bump per release against the last published version; new, renamed, or merged skills start at `1.0.0`), and root `AGENTS.md` links to it instead of restating it.

    `context-engineering` applies the applicable Anthropic skill authoring best practices: conciseness, specificity matched to fragility, defaults over option menus, consistent terminology, timeless instructions, feedback loops and plan-validate-execute, script and dependency guidance, descriptive file names, third-person descriptions, baseline-first evaluations, navigation observation, and multi-model testing.

- [#209](https://github.com/adbayb/stack/pull/209) [`bcd825f`](https://github.com/adbayb/stack/commit/bcd825fec9dda3065ec8f3d9ea360a40c2add30d) Thanks [@adbayb](https://github.com/adbayb)! - Add `stack migrate` to bump `@adbayb/stack` to its latest version and 3-way merge its template changes into the project, and a `template` check (part of `stack check`) that fails while those changes are pending.

### Patch Changes

- [#211](https://github.com/adbayb/stack/pull/211) [`76a23b0`](https://github.com/adbayb/stack/commit/76a23b0189ce169c345e71961070c9e0620ade90) Thanks [@adbayb](https://github.com/adbayb)! - Fix the conventional commit workflow in repositories whose default workflow token is read-only: declare the `pull-requests: read` permission the title check needs, and drop the error comment steps, since the failed check already reports the error in its log.

- [`1b800dd`](https://github.com/adbayb/stack/commit/1b800dd8392a566ef3526e41ab2ea5d92880d4da) Thanks [@adbayb](https://github.com/adbayb)! - Update dependencies including changeset and oxc ecosystem.

- [#210](https://github.com/adbayb/stack/pull/210) [`f4b0003`](https://github.com/adbayb/stack/commit/f4b0003e89ad92dc47c7d2ab0f9fc09ad7eeea53) Thanks [@adbayb](https://github.com/adbayb)! - Allow `set` in the `software-design` naming convention for plain value assignment, while domain state changes keep intention verbs (`refundOrder`, not `setStatus`).

## 3.8.2

### Patch Changes

- [`01c0c37`](https://github.com/adbayb/stack/commit/01c0c3767539ab4ce294adba477f1dc8d903d8bf) Thanks [@adbayb](https://github.com/adbayb)! - Disable react/only-export-components oxlint rule.

## 3.8.1

### Patch Changes

- [`1499ab2`](https://github.com/adbayb/stack/commit/1499ab2d65b2bf407306f1a674851cc418d10087) Thanks [@adbayb](https://github.com/adbayb)! - Update makespec skill and turbo dependencies.

- [`4dd79cc`](https://github.com/adbayb/stack/commit/4dd79cc9c41c21d1f87bb2aecb89848165b02bca) Thanks [@adbayb](https://github.com/adbayb)! - Preserve resolved Node.js and pnpm versions when scaffolding projects.

- [`e7e35d9`](https://github.com/adbayb/stack/commit/e7e35d9197f4a52b8c2a68340f13613e46f699a0) Thanks [@adbayb](https://github.com/adbayb)! - Update dependencies including oxc, turborepo, and eslint plugins.

## 3.8.0

### Minor Changes

- [`b87bc2d`](https://github.com/adbayb/stack/commit/b87bc2d4ca6c0eeadfce218a83fe6b8660c6eb43) Thanks [@adbayb](https://github.com/adbayb)! - Add documentation design and audit skills.

### Patch Changes

- [`bbe19c8`](https://github.com/adbayb/stack/commit/bbe19c8867df18b604cd3609c237d14a3be826ab) Thanks [@adbayb](https://github.com/adbayb)! - Update oxc dependencies.

## 3.7.0

### Minor Changes

- [`7792041`](https://github.com/adbayb/stack/commit/7792041342b5c947e995f7e47d73fc2826411df9) Thanks [@adbayb](https://github.com/adbayb)! - Remove confidence grading and categorical evidence-status fields from audit reports; describe verification limits in prose and bump both audit skill contracts.
  Require skill-design verification notes to report only checks actually performed.

- [`7792041`](https://github.com/adbayb/stack/commit/7792041342b5c947e995f7e47d73fc2826411df9) Thanks [@adbayb](https://github.com/adbayb)! - Make software design and audit guidance language-agnostic, retaining TypeScript/JavaScript specifics only for those projects and honoring each language's naming conventions.

- [#202](https://github.com/adbayb/stack/pull/202) [`f444a4a`](https://github.com/adbayb/stack/commit/f444a4a53d5885fc2a378c826fae38d786bd5cb5) Thanks [@adbayb](https://github.com/adbayb)! - Update the `software-design` skill to prefer modern, idiomatic ECMAScript syntax when it improves clarity or reduces code while preserving compatibility and readability, and clarify top-down source/test file ordering.

### Patch Changes

- [`53f80f7`](https://github.com/adbayb/stack/commit/53f80f7b86fc63430c5cba7a9dde829bb3f33ce2) Thanks [@adbayb](https://github.com/adbayb)! - Update dependencies including oxlint, oxfmt.

## 3.6.0

### Minor Changes

- [#198](https://github.com/adbayb/stack/pull/198) [`40ee21e`](https://github.com/adbayb/stack/commit/40ee21e973fd865511ce4a0e3038bebe3c595ade) Thanks [@adbayb](https://github.com/adbayb)! - Add a parameter-order rule to the `software-design` skill: required inputs come first and a single options object of optional settings comes last, so a newly required input becomes positional instead of being appended after options. `software-audit` now checks it.

- [#200](https://github.com/adbayb/stack/pull/200) [`130a4fc`](https://github.com/adbayb/stack/commit/130a4fce9a0ffe2f07d0c5be66355c129ab7a7df) Thanks [@adbayb](https://github.com/adbayb)! - Clarify when to use async/await versus generators in the `software-design` clean-code guidance.

### Patch Changes

- [#201](https://github.com/adbayb/stack/pull/201) [`235a220`](https://github.com/adbayb/stack/commit/235a22050e1ba78e3fb496d7528e69226bea4e0e) Thanks [@adbayb](https://github.com/adbayb)! - Guide API documentation toward caller-facing purpose and results, preserving contract details and including implementation details only when they clarify observable behavior.

- [`ca27ad0`](https://github.com/adbayb/stack/commit/ca27ad0b681cb7cfa0712f708eb3911c9eb79c05) Thanks [@adbayb](https://github.com/adbayb)! - Fix the Oxlint `vitest/valid-title` configuration to enforce the `should ` prefix for test titles.

## 3.5.3

### Patch Changes

- [`a98eef8`](https://github.com/adbayb/stack/commit/a98eef8c2fdbb63b1f613016c2f393a21ebd2ec7) Thanks [@adbayb](https://github.com/adbayb)! - Make `software-audit` and `skill-audit` exhaustive: require full in-scope coverage, expand their checklists to every owning design rule, and drop the 3-fix cap in reports.

## 3.5.2

### Patch Changes

- [`699dcad`](https://github.com/adbayb/stack/commit/699dcade4ddab702f79e12a38bfdbeb5d30ea74b) Thanks [@adbayb](https://github.com/adbayb)! - Configure pnpm skills in templates.

## 3.5.1

### Patch Changes

- [`9a5b1a1`](https://github.com/adbayb/stack/commit/9a5b1a1d85a0467c4eb50dc6ca8ffa546824ce6e) Thanks [@adbayb](https://github.com/adbayb)! - Improve skill audit evaluation and reporting:

    - Require Anthropic's `skill-creator` alongside `skill-design` for `skill-audit`, document both installers, and stop without partial findings when prerequisites are unavailable.
    - Evaluate skill behavior during audits and require authorization before applying fixes.
    - Represent skill prerequisites as a `metadata.requires` array with optional version bounds.
    - Require evidence of missing changed-behavior coverage before `software-audit` reports a test gap.
    - End both audit scoring reports with a total score out of 10, marking provisional scores when applicable.

## 3.5.0

### Minor Changes

- [`2111ed5`](https://github.com/adbayb/stack/commit/2111ed51450b52809763b58df7df5a1fcd84e348) Thanks [@adbayb](https://github.com/adbayb)! - Enforce kebab-case filenames in the shared Oxlint preset. Consumers must rename nonconforming files and update imports, or override `unicorn/filename-case` for framework-required names.

- [`51792f1`](https://github.com/adbayb/stack/commit/51792f1ac066abf599c68dd7abe1b444682481e9) Thanks [@adbayb](https://github.com/adbayb)! - Ship all four agent skills and their references in the package's `skills/` directory for installation with pnpm 12.11.0 or later. Keep repository-local discovery through a `.agents/skills` symlink and document approval and installation.

- [`7678709`](https://github.com/adbayb/stack/commit/767870984e2eacb02eac925e1766a7730c0a1df7) Thanks [@adbayb](https://github.com/adbayb)! - Add `skill-design` and `skill-audit`, rename `code-audit` to `software-audit`, and consolidate skill rules, `AGENTS.md` guidance, documentation, and validation. Replace existing `code-audit` installs with `software-audit`.

### Patch Changes

- [`55a57c2`](https://github.com/adbayb/stack/commit/55a57c20c6915ddf45ac83b726189b7dbd854b14) Thanks [@adbayb](https://github.com/adbayb)! - Update `oxc` and `eslint-plugin-perfectionist` dependencies.

- [`e030480`](https://github.com/adbayb/stack/commit/e030480393994c8ea794d30210e087f0855934e6) Thanks [@adbayb](https://github.com/adbayb)! - Fixes on `clean` and `install` commands including:

    - Preserve `.env*` and refuse out-of-root paths in `stack clean`; document exactly what cleanup removes.
    - Build pre-commit hooks with argument arrays instead of interpolating file names into a shell command.

## 3.4.0

### Minor Changes

- [`ca6b14a`](https://github.com/adbayb/stack/commit/ca6b14a4ef1401da1be31b8c0d3910adb861bcd4) Thanks [@adbayb](https://github.com/adbayb)! - Make templates agent ready with `AGENTS.md` addition.

- [`e47e9f8`](https://github.com/adbayb/stack/commit/e47e9f89755006b3f94ad991286205cac65ba062) Thanks [@adbayb](https://github.com/adbayb)! - Migrate to TypeScript v7.

### Patch Changes

- [`5b5c39e`](https://github.com/adbayb/stack/commit/5b5c39e783ebdb4315889a62c4217030d90ad483) Thanks [@adbayb](https://github.com/adbayb)! - Skip the pre-commit fix run on a clean tree instead of falling back to a whole-project fix. Quote shell arguments so spaced filenames resolve correctly, and fail fast with actionable errors on invalid input. The initializer now exits non-zero on failure.

- [`aa40819`](https://github.com/adbayb/stack/commit/aa408194c825a6010cb1f5e25c9af58f037339fa) Thanks [@adbayb](https://github.com/adbayb)! - Update dependencies including oxfmt, oxlint, e18e, and perfectionist.

## 3.3.0

### Minor Changes

- [`b4cfe7a`](https://github.com/adbayb/stack/commit/b4cfe7adf20619bf4b2b731d055bccd4b8472aa7) Thanks [@adbayb](https://github.com/adbayb)! - Refresh the UI and update dependencies.

## 3.2.1

### Patch Changes

- [`0a4961e`](https://github.com/adbayb/stack/commit/0a4961ee31e902eacba9eaed47cb70070cedc863) Thanks [@adbayb](https://github.com/adbayb)! - Fix snapshot release with no changelog.

## 3.2.0

### Minor Changes

- [`acb316a`](https://github.com/adbayb/stack/commit/acb316ac268549e7a374e718b86a8d4922bb0738) Thanks [@adbayb](https://github.com/adbayb)! - The release command flags have been updated:

    - Add a `snapshot` flag.
    - Rename `log` flag to `changelog`.
    - Rename `empty-log` flag to `empty-changelog`.
    - Rename `increment` flag to `bump`.

- [`70d4843`](https://github.com/adbayb/stack/commit/70d4843dc9d892666cabb667e997b3835375e23e) Thanks [@adbayb](https://github.com/adbayb)! - Set caret version `devEngines.packageManager`.

- [`3fddc64`](https://github.com/adbayb/stack/commit/3fddc64301b88035da9bf06f76b537887fc707da) Thanks [@adbayb](https://github.com/adbayb)! - Update snapshot versions to use Unix timestamps for chronological SemVer ordering and the commit SHA as a secondary prerelease identifier for traceability (e.g. 1.0.0-next.1787559720.70d4843). SemVer build metadata is not used since npm [strips](https://github.com/npm/cli/issues/1479) `+xxxx` build metadata on publication.

### Patch Changes

- [`acb316a`](https://github.com/adbayb/stack/commit/acb316ac268549e7a374e718b86a8d4922bb0738) Thanks [@adbayb](https://github.com/adbayb)! - Update dependencies including `oxc`, `turbo`, and `changeset`.
  Replace `packageManager` by `devEngines.packageManager`.

## 3.1.0

### Minor Changes

- [`ed5b4c5`](https://github.com/adbayb/stack/commit/ed5b4c59cf89a93f91c7e277f1f8e20a54776ded) Thanks [@adbayb](https://github.com/adbayb)! - Rename `release --tag` to `release --increment`.

### Patch Changes

- [`edd9021`](https://github.com/adbayb/stack/commit/edd902128fdc4dfaa0358a733347a2671f2b73b7) Thanks [@adbayb](https://github.com/adbayb)! - Approve `esbuild` builds (used in vitest and tsx) to prevent project creation errors.

## 3.0.3

### Patch Changes

- [`c73ef81`](https://github.com/adbayb/stack/commit/c73ef815f99f5599240ae1c8421c2418d0b98f56) Thanks [@adbayb](https://github.com/adbayb)! - Revert changesets v3 update since it introduces github action regression.

## 3.0.2

### Patch Changes

- [`f6e2dc1`](https://github.com/adbayb/stack/commit/f6e2dc12d2aa1bf9b252ab1d04de0d5afdeb7d1d) Thanks [@adbayb](https://github.com/adbayb)! - Update dependencies including changesets to v3 (next version) to support `devEngines` setup.

## 3.0.1

### Patch Changes

- [`492a290`](https://github.com/adbayb/stack/commit/492a2909395415f9cb1f3846027825494cccf3dd) Thanks [@adbayb](https://github.com/adbayb)! - Disable `no-plusplus` and `unicorn/prefer-math-trunc` rules.

## 3.0.0

### Major Changes

- [`995fa31`](https://github.com/adbayb/stack/commit/995fa310da56fecfcf722819e03db49687c85a14) Thanks [@adbayb](https://github.com/adbayb)! - Migrate from Prettier to Oxfmt (OXC).

- [`7baa8ed`](https://github.com/adbayb/stack/commit/7baa8ed751818720825d174c56f8750cdbb5d4c3) Thanks [@adbayb](https://github.com/adbayb)! - Migrate from ESLint to Oxlint (OXC).

### Minor Changes

- [`123ec23`](https://github.com/adbayb/stack/commit/123ec23fa9c50e813184aa511707800a702bde77) Thanks [@adbayb](https://github.com/adbayb)! - Use caret to resolve devEngines.runtime version.

- [`f223d10`](https://github.com/adbayb/stack/commit/f223d10922ec88cc968c7e88eb983b1bf05c3ffb) Thanks [@adbayb](https://github.com/adbayb)! - Update templates to:

    - Remove `.nvmrc` file to rely on `devEngines` package.json field.
    - Enable `update.githubActions` PNPM feature.

### Patch Changes

- [`b5dafe3`](https://github.com/adbayb/stack/commit/b5dafe302644e69fdf668d437b1723e19af8c4a3) Thanks [@adbayb](https://github.com/adbayb)! - Update commitlint and turbo dependencies.

- [`14cf131`](https://github.com/adbayb/stack/commit/14cf13189abf294fa582d6aefcf787a5e35dcdf8) Thanks [@adbayb](https://github.com/adbayb)! - Update dependencies.

## 2.40.0

### Minor Changes

- [`84d6a79`](https://github.com/adbayb/stack/commit/84d6a79966b24f9fd3bdee097a6bfb8d7c382f49) Thanks [@adbayb](https://github.com/adbayb)! - Update templates to enable automatic detection of variabilized template files.

### Patch Changes

- [`634411b`](https://github.com/adbayb/stack/commit/634411b062cece9fd46c5711141b0c2cf5124797) Thanks [@adbayb](https://github.com/adbayb)! - Enable back save-exact config following pnpm 11 migration (`.npmrc` is no longer needed). Templates are updated as well.

## 2.39.0

### Minor Changes

- [`8fb6f23`](https://github.com/adbayb/stack/commit/8fb6f230256ca34b7524f8f8ca1a272cbd191d18) Thanks [@adbayb](https://github.com/adbayb)! - Add new Unicorn ESLint rules and update templates to exclude `@adbayb` packages from pnpm releage age checks.

### Patch Changes

- [`dc05217`](https://github.com/adbayb/stack/commit/dc0521708f41097dc217578aee7a7f7801ff1a0f) Thanks [@adbayb](https://github.com/adbayb)! - Update dependencies.

## 2.38.1

### Patch Changes

- [`e94e3af`](https://github.com/adbayb/stack/commit/e94e3af4de583e09cccc7121f66c8b74c11285ae) Thanks [@adbayb](https://github.com/adbayb)! - Remove some irrelevant unicorn eslint rules.

## 2.38.0

### Minor Changes

- [`7d1c5c9`](https://github.com/adbayb/stack/commit/7d1c5c9e430c4abc65764363c42bfd26fa5901c3) Thanks [@adbayb](https://github.com/adbayb)! - Add new unicorn and eslint rules.

### Patch Changes

- [`7d1c5c9`](https://github.com/adbayb/stack/commit/7d1c5c9e430c4abc65764363c42bfd26fa5901c3) Thanks [@adbayb](https://github.com/adbayb)! - Update exports contract in templates.

- [`7d1c5c9`](https://github.com/adbayb/stack/commit/7d1c5c9e430c4abc65764363c42bfd26fa5901c3) Thanks [@adbayb](https://github.com/adbayb)! - Update dependencies.

- [`7d1c5c9`](https://github.com/adbayb/stack/commit/7d1c5c9e430c4abc65764363c42bfd26fa5901c3) Thanks [@adbayb](https://github.com/adbayb)! - Disable sort-imports eslint rules to avoid conflicts with perfectionist one.

## 2.37.0

### Minor Changes

- [`185924d`](https://github.com/adbayb/stack/commit/185924da79a5fcfbeb9371a8499513c942922d62) Thanks [@adbayb](https://github.com/adbayb)! - Update gitignore template files.

- [`3989934`](https://github.com/adbayb/stack/commit/3989934733b1c6b902e5facd6ac76a73ffe8c4d6) Thanks [@adbayb](https://github.com/adbayb)! - Update templates to define `publicHoistPattern` config at pnpm workspace config level.

### Patch Changes

- [`2d037ee`](https://github.com/adbayb/stack/commit/2d037eefce1d874820d4e99cbaad99a8a6e5cf14) Thanks [@adbayb](https://github.com/adbayb)! - Update dependencies including eslint, turbo, and commitlint.

## 2.36.1

### Patch Changes

- [`fa6b2f1`](https://github.com/adbayb/stack/commit/fa6b2f18a7cb12a5693bd9d6283cdb163b5307f7) Thanks [@adbayb](https://github.com/adbayb)! - Update quickbundle to rely on rolldown bundler.

## 2.36.0

### Minor Changes

- [`c14b4b7`](https://github.com/adbayb/stack/commit/c14b4b7b18180b093649749e373c4d95c72a24e4) Thanks [@adbayb](https://github.com/adbayb)! - Remove changelog check.

### Patch Changes

- [`4048dfb`](https://github.com/adbayb/stack/commit/4048dfbf97bb74cda5fc8031ad6e0c4f2a02000e) Thanks [@adbayb](https://github.com/adbayb)! - Update templates to fix vscode config setup.

- [`700302e`](https://github.com/adbayb/stack/commit/700302e37c3dd63d5c03f9557fc5e5bac18b8ccc) Thanks [@adbayb](https://github.com/adbayb)! - Update dependencies.

## 2.35.0

### Minor Changes

- [`3f9769a`](https://github.com/adbayb/stack/commit/3f9769a690f188076c6f7ca24da1861735f63f11) Thanks [@adbayb](https://github.com/adbayb)! - Add empty log generation support.

## 2.34.0

### Minor Changes

- [`dfe9143`](https://github.com/adbayb/stack/commit/dfe9143fa3cde2d8db09be56e0e59a6e950e4c65) Thanks [@adbayb](https://github.com/adbayb)! - Update dependencies, node, pnpm, GitHub actions, and enable new unicorn eslint rules.

- [`dfe9143`](https://github.com/adbayb/stack/commit/dfe9143fa3cde2d8db09be56e0e59a6e950e4c65) Thanks [@adbayb](https://github.com/adbayb)! - Update dependencies, node, pnpm, and github actions. Templates were updated as well.

- [`b0cee6c`](https://github.com/adbayb/stack/commit/b0cee6c4d5414a5e56dd98d9115953a911992ba5) Thanks [@adbayb](https://github.com/adbayb)! - Use [devEngines](https://github.com/openjs-foundation/package-metadata-interoperability-working-group/blob/main/devengines-field-proposal.md) instead of engines to define development runtime requirements.
  The `packageManager` field is still kept for tooling interoperability (Turborepo still needs this field), it will be removed later.
  The install command has been updated to remove `only-allow` check since it's now deprecated in favor of `devEngines`.
  Templates are updated as well.

- [`45b31d9`](https://github.com/adbayb/stack/commit/45b31d93913f4bebf5293bc5b2d4708596c5678d) Thanks [@adbayb](https://github.com/adbayb)! - Update templates to disable renovate automerge.

- [`006cd5f`](https://github.com/adbayb/stack/commit/006cd5fccfb6a721250a301a024f6aa1787330c7) Thanks [@adbayb](https://github.com/adbayb)! - Update check command to include changelog compliance.

### Patch Changes

- [`a3c3f5d`](https://github.com/adbayb/stack/commit/a3c3f5d0bc56cbbfcf68a05b3a6f95395fb91121) Thanks [@adbayb](https://github.com/adbayb)! - Update templates to fix pre-release workflow following PNPM v11 update.

## 2.33.0

### Minor Changes

- [`1601ea5`](https://github.com/adbayb/stack/commit/1601ea52227fd77b7137e3a64c683942eb36b869) Thanks [@adbayb](https://github.com/adbayb)! - Update template to allow trusted publishing for npm packages following the long-lived tokens npm deprecation.

- [`932c4d7`](https://github.com/adbayb/stack/commit/932c4d7ca24e09b287ac8f8b451aaad74f21c504) Thanks [@adbayb](https://github.com/adbayb)! - Update ESLint configurations including:
    - [x] Remove `eslint-plugin-jest-formatting` plugin (replaced by `@vitest/eslint-plugin` new rules)
    - [x] Remove `eslint-plugin-react-hooks` plugin (replaced by `@eslint-react/eslint-plugin` new rules)
    - [x] Replace `eslint-plugin-sort-keys-custom-order` plugin by `eslint-plugin-perfectionist`
    - [x] Add new `eslint-plugin-n` rules
    - [x] Add new `@vitest/eslint-plugin` rules
    - [x] Add new `@eslint-react/eslint-plugin` rules

### Patch Changes

- [`35de536`](https://github.com/adbayb/stack/commit/35de536bc7f4dd02552cbc5bb39eccc1f8eef711) Thanks [@adbayb](https://github.com/adbayb)! - Update dependencies.

## 2.32.1

### Patch Changes

- [`3b09b5f`](https://github.com/adbayb/stack/commit/3b09b5ff14a4ff95b00070089f27a63a6e00e8e1) Thanks [@adbayb](https://github.com/adbayb)! - Update `quickbundle` and `termost` to fix Node v24 deprecation warning (child process executed with shell flag).

## 2.32.0

### Minor Changes

- [`36b2628`](https://github.com/adbayb/stack/commit/36b262807a6201f25a9b76e0f4cf75ac5fb09ebe) Thanks [@adbayb](https://github.com/adbayb)! - Update dependencies.

- [`08ab88b`](https://github.com/adbayb/stack/commit/08ab88bb43c2795e7b9a440fc29997e1439168ab) Thanks [@adbayb](https://github.com/adbayb)! - Update template CI setup to simplify node version resolution.

- [`36b2628`](https://github.com/adbayb/stack/commit/36b262807a6201f25a9b76e0f4cf75ac5fb09ebe) Thanks [@adbayb](https://github.com/adbayb)! - Update templates to use the latest Node.js LTS version (v24).

- [#144](https://github.com/adbayb/stack/pull/144) [`f0241d6`](https://github.com/adbayb/stack/commit/f0241d6c6f436eb311b862ee49b16027fcad31dd) Thanks [@renovate](https://github.com/apps/renovate)! - Updated dependency `quickbundle` to `2.15.0`.
  Updated dependency `@eslint-react/eslint-plugin` to `^2.2.4`.
  Updated dependency `@eslint/compat` to `^1.4.1`.
  Updated dependency `@stylistic/eslint-plugin` to `^5.5.0`.
  Updated dependency `@vitest/eslint-plugin` to `^1.4.0`.
  Updated dependency `eslint` to `^9.38.0`.
  Updated dependency `eslint-plugin-jsdoc` to `^60.8.3`.
  Updated dependency `typescript-eslint` to `^8.46.2`.

- [#143](https://github.com/adbayb/stack/pull/143) [`8b94d94`](https://github.com/adbayb/stack/commit/8b94d9478dec5cbbfa31110431924ab77b6dc6c1) Thanks [@renovate](https://github.com/apps/renovate)! - Updated dependency `@types/node` to `22.19.0`.

- [`a2409ef`](https://github.com/adbayb/stack/commit/a2409ef498353e1624d61ddd2f3acd9bd0fdf0fe) Thanks [@adbayb](https://github.com/adbayb)! - Add new React Hooks and Unicorn ESLint rules.

## 2.31.0

### Minor Changes

- [`da224b8`](https://github.com/adbayb/stack/commit/da224b8c48eea6471552309626c7a671ed751b06) Thanks [@adbayb](https://github.com/adbayb)! - Update dependencies, fix deprecated/removed rules and add new rules (including unicorn, react, and sonarjs).

## 2.30.0

### Minor Changes

- [`1725f4f`](https://github.com/adbayb/stack/commit/1725f4f773985c3ec45529e207a21ab636d59c4b) Thanks [@adbayb](https://github.com/adbayb)! - Update dependencies.

### Patch Changes

- [`683ec6c`](https://github.com/adbayb/stack/commit/683ec6c0db0f42fb67be4b901e42a775ae7822a6) Thanks [@adbayb](https://github.com/adbayb)! - Disable `sonarjs/file-name-differ-from-class` ESLint rule for config-like files.

## 2.29.0

### Minor Changes

- [`ba8cc87`](https://github.com/adbayb/stack/commit/ba8cc87e83b05dad1039233afc708b83eae2acb9) Thanks [@adbayb](https://github.com/adbayb)! - Update dependencies.

- [`a1f348e`](https://github.com/adbayb/stack/commit/a1f348ea4130b403320ad4725545f9f90b94f9ba) Thanks [@adbayb](https://github.com/adbayb)! - Update gitignore to include expo artifacts.

## 2.28.1

### Patch Changes

- [`8cc57a0`](https://github.com/adbayb/stack/commit/8cc57a0d2803ad78a0e359ff494f7267610c4826) Thanks [@adbayb](https://github.com/adbayb)! - Add missing ignore cases to allow props and ref abbreviations (eslint unicorn settings).

## 2.28.0

### Minor Changes

- [`9628f95`](https://github.com/adbayb/stack/commit/9628f95560dd01324668cbd5fb9157ab3db86100) Thanks [@adbayb](https://github.com/adbayb)! - Add new unicorn eslint rules.

- [`17951ca`](https://github.com/adbayb/stack/commit/17951caa265df6c45b4795e2342d1e5556c14a43) Thanks [@adbayb](https://github.com/adbayb)! - Update react eslint rules.

- [`d8214c9`](https://github.com/adbayb/stack/commit/d8214c9a95a590e580495040ba5790c33d29114f) Thanks [@adbayb](https://github.com/adbayb)! - Update dependencies.

- [`7935416`](https://github.com/adbayb/stack/commit/793541692b9e52c2bef539b4b6ba07a631c99700) Thanks [@adbayb](https://github.com/adbayb)! - Use flat configuration for mdx eslint plugin.

- [`6f29ae2`](https://github.com/adbayb/stack/commit/6f29ae2bbc9fd026df3785cc070bef3d92abd952) Thanks [@adbayb](https://github.com/adbayb)! - Import and Node Eslint plugin updates including:

    - Remove `import-x/no-deprecated` rule (already handled by TypeScript Eslint rule).
    - Update `n/prefer-global` rule to always enforce no import (enable cross-platform compatibility).
    - Add `n/hashbang` check.

- [`b4358fb`](https://github.com/adbayb/stack/commit/b4358fb2b34fd0eb4fa8a82c32e3794af2943c44) Thanks [@adbayb](https://github.com/adbayb)! - Update eslint rule to ignore abbreviation for props and ref (relaxed checks).

## 2.27.0

### Minor Changes

- [`9a3da2e`](https://github.com/adbayb/stack/commit/9a3da2e05328d4dc97bd4d5b12cf5a0d6c8d7770) Thanks [@adbayb](https://github.com/adbayb)! - Exclude version based on npm protocol from the dependency checks.

- [`cec6814`](https://github.com/adbayb/stack/commit/cec681431417cd45ec450c6f9a1adbd76fd9d1c8) Thanks [@adbayb](https://github.com/adbayb)! - Update the `check` command option (only rename to filter with renamed accepted values).

- [#135](https://github.com/adbayb/stack/pull/135) [`53713e8`](https://github.com/adbayb/stack/commit/53713e89a90bb2107148c21633254cdbf3b4d13c) Thanks [@renovate](https://github.com/apps/renovate)! - Updated dependency `@types/node` to `22.15.34`.

- [#136](https://github.com/adbayb/stack/pull/136) [`b846d7b`](https://github.com/adbayb/stack/commit/b846d7b42f72a775660d58de4e3d7bb7d7394e30) Thanks [@renovate](https://github.com/apps/renovate)! - Updated dependency `@changesets/cli` to `^2.29.5`.
  Updated dependency `@eslint/compat` to `^1.3.1`.
  Updated dependency `@vitest/eslint-plugin` to `^1.3.3`.
  Updated dependency `eslint` to `^9.30.0`.
  Updated dependency `eslint-import-resolver-typescript` to `^4.4.4`.
  Updated dependency `eslint-plugin-import-x` to `^4.16.1`.
  Updated dependency `eslint-plugin-jsdoc` to `^51.3.1`.
  Updated dependency `eslint-plugin-prettier` to `^5.5.1`.
  Updated dependency `eslint-plugin-sonarjs` to `^3.0.4`.
  Updated dependency `prettier` to `^3.6.2`.
  Updated dependency `prettier-plugin-packagejson` to `^2.5.17`.
  Updated dependency `typescript-eslint` to `^8.35.1`.

- [`bd70187`](https://github.com/adbayb/stack/commit/bd7018778aee82c88db7519f05c4f1098e919d53) Thanks [@adbayb](https://github.com/adbayb)! - Remove `unicorn/string-content` rule.

## 2.26.0

### Minor Changes

- [`3160f04`](https://github.com/adbayb/stack/commit/3160f04b7ee91f3ed2a2b9deaf5127c99eb534dc) Thanks [@adbayb](https://github.com/adbayb)! - Update React ESLint rules to remove read-only-props enforcement (since it checks also library types on which we cannot have control) and spread key rule.

## 2.25.0

### Minor Changes

- [`4fa05f0`](https://github.com/adbayb/stack/commit/4fa05f0a8f5b4fa5e544a47f19809be84d7aca16) Thanks [@adbayb](https://github.com/adbayb)! - Update unicorn eslint rules.

## 2.24.0

### Minor Changes

- [`92accc5`](https://github.com/adbayb/stack/commit/92accc5d596ad7ed8bd6c251af4ad0d7c565a926) Thanks [@adbayb](https://github.com/adbayb)! - Update dependencies.

- [`1446f0b`](https://github.com/adbayb/stack/commit/1446f0b7cb724763f1cc049ec9519e9728ffb2bf) Thanks [@adbayb](https://github.com/adbayb)! - Use exclusively `@eslint-react/eslint-plugin` rules instead of `eslint-plugin-react` and review React rules.

## 2.23.0

### Minor Changes

- [`ca3103e`](https://github.com/adbayb/stack/commit/ca3103e7ef5fdc4c76175906a321fdc65e33e419) Thanks [@adbayb](https://github.com/adbayb)! - Update templates to better filter workspaces for pre-release CI workflows.

- [`51dd413`](https://github.com/adbayb/stack/commit/51dd41355dfdf06cf72c9a2b2e3721caf64695ab) Thanks [@adbayb](https://github.com/adbayb)! - Update dependencies.

## 2.22.0

### Minor Changes

- [`9833c9d`](https://github.com/adbayb/stack/commit/9833c9d160915e3cbb69fbb15b5474995ebe2257) Thanks [@adbayb](https://github.com/adbayb)! - Update dependencies and fix `import-x` plugin redefinition.

## 2.21.0

### Minor Changes

- [`95e93ca`](https://github.com/adbayb/stack/commit/95e93cab764326bf45e1d7cba4894882439bbf8c) Thanks [@adbayb](https://github.com/adbayb)! - Update dependencies.

### Patch Changes

- [`f4f2fe7`](https://github.com/adbayb/stack/commit/f4f2fe7ac725e2fecf4144ce2a0e9f5d0419959c) Thanks [@adbayb](https://github.com/adbayb)! - Make the CLI runnable for winOS users.

## 2.20.0

### Minor Changes

- [`b978ac8`](https://github.com/adbayb/stack/commit/b978ac84f4486e33bd4a3f3909e8ca1a8c10fb11) Thanks [@renovate[bot]](https://github.com/renovate%5Bbot%5D)! - Update dependencies.

- [`b978ac8`](https://github.com/adbayb/stack/commit/b978ac84f4486e33bd4a3f3909e8ca1a8c10fb11) Thanks [@renovate[bot]](https://github.com/renovate%5Bbot%5D)! - Updated dependency `@stylistic/eslint-plugin` to `^4.1.0`.
  Updated dependency `@vitest/eslint-plugin` to `1.1.36`.
  Updated dependency `eslint-config-prettier` to `^10.0.2`.
  Updated dependency `eslint-plugin-react-hooks-extra` to `^1.28.0`.
  Updated dependency `eslint-plugin-react-web-api` to `^1.28.0`.
  Updated dependency `turbo` to `^2.4.4`.
  Updated dependency `typescript-eslint` to `^8.25.0`.

## 2.19.0

### Minor Changes

- [`4da7c72`](https://github.com/adbayb/stack/commit/4da7c72ddd06b0991e63df2cbb18e36326c33b37) Thanks [@adbayb](https://github.com/adbayb)! - Update template to allow private package tag and version management by Changesets.

- [`86186df`](https://github.com/adbayb/stack/commit/86186df81e2aaf9cff022b82427e5aef0437205f) Thanks [@adbayb](https://github.com/adbayb)! - Update dependencies including eslint and prettier.

- [`9ab8a09`](https://github.com/adbayb/stack/commit/9ab8a0998236ee4523fcb4afd9eac8bfee51f4a5) Thanks [@adbayb](https://github.com/adbayb)! - `@adbayb/stack/eslint`: disable `@typescript-eslint/no-unnecessary-type-arguments`rule.

## 2.18.0

### Minor Changes

- [`b4182bc`](https://github.com/adbayb/stack/commit/b4182bc1ea62a0e7f601e357e3ec55471c7640f6) Thanks [@adbayb](https://github.com/adbayb)! - Update dependencies.

- [`861fcae`](https://github.com/adbayb/stack/commit/861fcaef8f0bb02fd5eaae9b0f7d1fe8cafbfa35) Thanks [@adbayb](https://github.com/adbayb)! - Update template to disable unused code editor autofix.

## 2.17.1

### Patch Changes

- [`6c844b5`](https://github.com/adbayb/stack/commit/6c844b5288a948843166967efbe83656d5a6bb5b) Thanks [@adbayb](https://github.com/adbayb)! - Fix corepack error while creating a new project.

## 2.17.0

### Minor Changes

- [`f366c38`](https://github.com/adbayb/stack/commit/f366c387540b49901b2a897a50cc972d8b2d87ea) Thanks [@adbayb](https://github.com/adbayb)! - Update dependencies.

## 2.16.0

### Minor Changes

- [`89c138a`](https://github.com/adbayb/stack/commit/89c138a71b420a483da7c8810e17b59bb6b72b92) Thanks [@adbayb](https://github.com/adbayb)! - Stash automatically files after fix.

## 2.15.0

### Minor Changes

- [`bb12fc2`](https://github.com/adbayb/stack/commit/bb12fc2990fcb1d60f4766b26b9622023b581f98) Thanks [@adbayb](https://github.com/adbayb)! - Update template to include new editor code actions (including removing unused imports).

- [`b1bf753`](https://github.com/adbayb/stack/commit/b1bf75351c9d52be8b927f2530c6a557b8a26ebf) Thanks [@adbayb](https://github.com/adbayb)! - Update dependencies.

- [`f1346b3`](https://github.com/adbayb/stack/commit/f1346b3a72b9581ac0c1069738c6691bccfae58c) Thanks [@adbayb](https://github.com/adbayb)! - Improve the way the package manager is enforced to avoid external contributor errors with uncompliant engine definition (e.g. proto users).

### Patch Changes

- [`06abf09`](https://github.com/adbayb/stack/commit/06abf09f2b56aa7a88eda341dd5ec9ce43997496) Thanks [@adbayb](https://github.com/adbayb)! - Use proper lifecycle step to apply stack install.

- [`c066f8e`](https://github.com/adbayb/stack/commit/c066f8e1a17650be76b25fb91cea14c95c82eb3e) Thanks [@adbayb](https://github.com/adbayb)! - Do not add unstaged files automatically on pre-commit git hook.

## 2.14.0

### Minor Changes

- [`7c8d608`](https://github.com/adbayb/stack/commit/7c8d608acfdbea2eabd0ebe48777cc7f64441c18) Thanks [@adbayb](https://github.com/adbayb)! - Update dependencies.

### Patch Changes

- [`400d90f`](https://github.com/adbayb/stack/commit/400d90fe672463ae4484994e631219bf69109598) Thanks [@adbayb](https://github.com/adbayb)! - Enable React ESLint check for js and ts extensions (for hooks checks).

## 2.13.0

### Minor Changes

- [`2e5f625`](https://github.com/adbayb/stack/commit/2e5f625a537632bf25f50870f4feb248c60b36d8) Thanks [@adbayb](https://github.com/adbayb)! - Update template to not make test fails if no test file.

### Patch Changes

- [`184fcc6`](https://github.com/adbayb/stack/commit/184fcc664e19825f0e935606087c2aceac2ec724) Thanks [@adbayb](https://github.com/adbayb)! - Include missing type test file for ESLint vitest check.

## 2.12.0

### Minor Changes

- [`ef282d9`](https://github.com/adbayb/stack/commit/ef282d92638f77effa57d7bf6c60746c0bcc7214) Thanks [@adbayb](https://github.com/adbayb)! - Review sonar and typescript ESLint rules.

### Patch Changes

- [`f8bba1c`](https://github.com/adbayb/stack/commit/f8bba1ce0b479324ade8c43d19e70037071d84e9) Thanks [@adbayb](https://github.com/adbayb)! - Fix prettier formatting on template files.

## 2.11.0

### Minor Changes

- [`343e0e5`](https://github.com/adbayb/stack/commit/343e0e5d36581a8d0bb64a281705222fa67c3d37) Thanks [@adbayb](https://github.com/adbayb)! - Configure typescript-eslint no-unused-vars to follow TypeScript noUnusedLocals behavior.

- [`949e218`](https://github.com/adbayb/stack/commit/949e2186bd659ac727087352ee95caec16f10fec) Thanks [@adbayb](https://github.com/adbayb)! - Update template to Git ignore Vitest type check artifact.

## 2.10.0

### Minor Changes

- [`4df72a5`](https://github.com/adbayb/stack/commit/4df72a55bdc654220d19c74943621fe2c8c4b199) Thanks [@adbayb](https://github.com/adbayb)! - Enable type testing feature.

## 2.9.0

### Minor Changes

- [`f5db4d8`](https://github.com/adbayb/stack/commit/f5db4d8a98a23244cc160808eaad043a628514d4) Thanks [@adbayb](https://github.com/adbayb)! - Minor updates including:

    - Review rules after testing the new stack on a project.
    - Update template (package.json changes).
    - Add `package.json` prettier plugin.

- [`b5c484b`](https://github.com/adbayb/stack/commit/b5c484b20be9ec19ce67c4076009f0074dfd785f) Thanks [@adbayb](https://github.com/adbayb)! - Update dependencies.

## 2.8.0

### Minor Changes

- [`6d1495c`](https://github.com/adbayb/stack/commit/6d1495cc88c85699e6211b598c3f59c28f98281d) Thanks [@adbayb](https://github.com/adbayb)! - Accept `CHANGELOG.md` files to be fixed by Prettier.

## 2.7.0

### Minor Changes

- [`387517b`](https://github.com/adbayb/stack/commit/387517b4de7cc947cf5060d471cbb2cbb989b95e) Thanks [@adbayb](https://github.com/adbayb)! - To ease indentation readability, update `tabWidth` Prettier and Editorconfig setting from 2 spaces to 4.

## 2.6.2

### Patch Changes

- [`c00acf0`](https://github.com/adbayb/stack/commit/c00acf08ea9c880e39df8111b23639068d99853f) Thanks [@adbayb](https://github.com/adbayb)! - Remove beginning line break for check and fix logs.

## 2.6.1

### Patch Changes

- [`fa0735e`](https://github.com/adbayb/stack/commit/fa0735e291de1fa63e9f966b0a35b5c93aef8725) Thanks [@adbayb](https://github.com/adbayb)! - Disable Unicorn ESLint rule prefer-export-from if the export variable is already used.

## 2.6.0

### Minor Changes

- [`389cf5e`](https://github.com/adbayb/stack/commit/389cf5e2520f0ecdfba27f19e19c02f776857f0b) Thanks [@adbayb](https://github.com/adbayb)! - Do not build examples while preparing the project.

- [`f1ca685`](https://github.com/adbayb/stack/commit/f1ca68522a842a84a0862ef2d93c95c89e62372b) Thanks [@adbayb](https://github.com/adbayb)! - Make git hooks installation cross platform and add feedback for currently checked files.

## 2.5.0

### Minor Changes

- [`a66d467`](https://github.com/adbayb/stack/commit/a66d4673dc259549dc379b1f9e5cb8a5f53c8f6b) Thanks [@adbayb](https://github.com/adbayb)! - Add ESLint rule to forbid unecessary backticks.

- [`fd6185e`](https://github.com/adbayb/stack/commit/fd6185eadd577c73ff950c414337f611cc823fe6) Thanks [@adbayb](https://github.com/adbayb)! - Add `eslint-plugin-unicorn` rules.

- [`4a1a044`](https://github.com/adbayb/stack/commit/4a1a044950d8e826b951364d22005147ca50aa34) Thanks [@adbayb](https://github.com/adbayb)! - Make `clean` command cross platform.

- [`0f6c3a3`](https://github.com/adbayb/stack/commit/0f6c3a3be8a8ed0a67f32d790c1a195a4f3adf14) Thanks [@adbayb](https://github.com/adbayb)! - Add react-x eslint rules and update dependencies.

### Patch Changes

- [`711fb0a`](https://github.com/adbayb/stack/commit/711fb0a932b052d869267324076f5de1d6cf6c7f) Thanks [@adbayb](https://github.com/adbayb)! - Fix ESLint React version warning by removing sonar-react-related rules.

## 2.4.0

### Minor Changes

- [`c6840d7`](https://github.com/adbayb/stack/commit/c6840d70aeb3e0c8438dc921fa7beff2cb0e529d) Thanks [@adbayb](https://github.com/adbayb)! - Update dependencies.

- [`03de63d`](https://github.com/adbayb/stack/commit/03de63d1aaa2bd01ede3c06b10fac45b03560d91) Thanks [@adbayb](https://github.com/adbayb)! - Add `eslint-plugin-depend` to foster modern alternatives based on https://github.com/es-tooling/module-replacements.

## 2.3.1

### Patch Changes

- [`c6727b1`](https://github.com/adbayb/stack/commit/c6727b1ab8c6a31ea01791e01afaa0e57689f2bd) Thanks [@adbayb](https://github.com/adbayb)! - Fix flaky builds due after cleaning a project by removing turbo cached files.

## 2.3.0

### Minor Changes

- [`2465bfc`](https://github.com/adbayb/stack/commit/2465bfc1b93ab17c923ea54073da8e410040739f) Thanks [@adbayb](https://github.com/adbayb)! - Update eslint-plugin-n version and remove n/hashbang rule.

## 2.2.0

### Minor Changes

- [`ab05550`](https://github.com/adbayb/stack/commit/ab0555037eaee90e01e8716b34a77fe9d8dd14f2) Thanks [@adbayb](https://github.com/adbayb)! - Reverse `create` command order to set Node package manager first before installing dependencies.

## 2.1.0

### Minor Changes

- [`b487c31`](https://github.com/adbayb/stack/commit/b487c3198a91f8dcfb6de40126d1309ed0542051) Thanks [@adbayb](https://github.com/adbayb)! - Improve `create` command output to give more visibility on each granular steps and allow better error reporting.
  The installation step has been fixed as well.

### Patch Changes

- [`81b54cb`](https://github.com/adbayb/stack/commit/81b54cb19bb31f81628b1624b18347d864683549) Thanks [@adbayb](https://github.com/adbayb)! - Invalid created symlink for `multi-projects` template.

## 2.0.0

### Major Changes

- [#95](https://github.com/adbayb/stack/pull/95) [`513249d`](https://github.com/adbayb/stack/commit/513249df1b76d1d9832b34fdc13a81569ecce9eb) Thanks [@adbayb](https://github.com/adbayb)! - Encapsulate `@adbayb/eslint-config`, `@adbayb/prettier-config`, and `@adbayb/ts-config` configurations inside `@adbayb/stack`.

### Minor Changes

- [#95](https://github.com/adbayb/stack/pull/95) [`513249d`](https://github.com/adbayb/stack/commit/513249df1b76d1d9832b34fdc13a81569ecce9eb) Thanks [@adbayb](https://github.com/adbayb)! - Update TypeScript config.

    - `moduleResolution` is now set to `Bundler` to allow `exports` package.json field resolution.
    - `target` and `module` are now set to `ESNext` to support, for example, syntaxes that can be used exclusively with `ESNext` module target (for example, import attributes). It should be fine since:
        - Down leveling the bundled code for wider browser compatibility is a bundler responsibility, not a TS one.
        - For server-side code, interpreting the code is a runtime responsibility (teams must use API compatible with their Node runtime).

- [`ece28ab`](https://github.com/adbayb/stack/commit/ece28ab39053f222f46f5c9f8969533a5696448b) Thanks [@adbayb](https://github.com/adbayb)! - Add `package.json` files check.

- [`2ad39fd`](https://github.com/adbayb/stack/commit/2ad39fd99ac5a10b3c2f2cfae8791864cd211095) Thanks [@adbayb](https://github.com/adbayb)! - Review all TSConfig rules.

- [`74da2e5`](https://github.com/adbayb/stack/commit/74da2e5633927414595da997d0989751ed4d06b0) Thanks [@adbayb](https://github.com/adbayb)! - Review all Prettier rules.

- [`a1aa6ca`](https://github.com/adbayb/stack/commit/a1aa6ca07e81832444621bc12998f5270291c790) Thanks [@adbayb](https://github.com/adbayb)! - Update template to add pre-release workflow and hoist type-like package by default (to prevent such [issue](https://github.com/pnpm/pnpm/issues/5068) with, for example, `tsc` runs from where the recursive command has been initiated leading to omission of recursive packages dependencies).

- [`9c647dc`](https://github.com/adbayb/stack/commit/9c647dc1b493c97ea973ee81600ae15f49567ca3) Thanks [@adbayb](https://github.com/adbayb)! - Update ESLint rules.

- [`4a5e303`](https://github.com/adbayb/stack/commit/4a5e303bf72dbbf6b0770df47be5d823984e06ef) Thanks [@adbayb](https://github.com/adbayb)! - Update `@adbayb/stack/eslint` to configure Node ESLint plugin.

- [`2a0b6a2`](https://github.com/adbayb/stack/commit/2a0b6a29b07f646d1aaebd7232672a215d13e368) Thanks [@adbayb](https://github.com/adbayb)! - Allow multiple template flavors by introducing `single-project` and `multi-projects` templates.

- [`9478e34`](https://github.com/adbayb/stack/commit/9478e34fbfa85dae6dec220067638e1f66689f2f) Thanks [@adbayb](https://github.com/adbayb)! - Update `@adbayb/stack/eslint` config to use `eslint-plugin-import-x` and review import configs.

- [`023d8d0`](https://github.com/adbayb/stack/commit/023d8d05dee78cdc9e80128142994e8897570ab7) Thanks [@adbayb](https://github.com/adbayb)! - Update template to use new stack modules.

- [`912a585`](https://github.com/adbayb/stack/commit/912a58561388c3555b4691f9522623a49d9160cc) Thanks [@adbayb](https://github.com/adbayb)! - Add and configure ESLint Stylistic.

### Patch Changes

- [#95](https://github.com/adbayb/stack/pull/95) [`513249d`](https://github.com/adbayb/stack/commit/513249df1b76d1d9832b34fdc13a81569ecce9eb) Thanks [@adbayb](https://github.com/adbayb)! - Fix `check` command not being able to resolve each package dependency locally (`@types/*` packages must be installed globally at the monorepo root level as a quick-and-dirty fix) by running `tsc` command locally on each package with proper current working directory resolution.

## 1.16.1

### Patch Changes

- [`98b9e4e`](https://github.com/adbayb/stack/commit/98b9e4ececfdaa41d6d21717a4d7dc6f5f9203bb) Thanks [@adbayb](https://github.com/adbayb)! - Update template to force include ignored files

## 1.16.0

### Minor Changes

- [`0e50477`](https://github.com/adbayb/stack/commit/0e50477d747c8ca824560c3ae6bfac5bdbc4781c) Thanks [@adbayb](https://github.com/adbayb)! - Update default template to unify GitHub Action job names

- [#77](https://github.com/adbayb/stack/pull/77) [`3c65174`](https://github.com/adbayb/stack/commit/3c651743989a5e26307c4df3889f94a0c100a66b) Thanks [@renovate](https://github.com/apps/renovate)! - Updated dependency `@typescript-eslint/eslint-plugin` to `^6.21.0`.
  Updated dependency `@typescript-eslint/parser` to `^6.21.0`.
  Updated dependency `eslint-plugin-astro` to `^0.31.4`.
  Updated dependency `prettier-plugin-astro` to `^0.13.0`.
  Updated dependency `prettier` to `^3.2.5`.
  Updated dependency `@commitlint/cli` to `^18.6.0`.
  Updated dependency `@commitlint/config-conventional` to `^18.6.0`.
  Updated dependency `turbo` to `^1.12.2`.

- [`dc8d29b`](https://github.com/adbayb/stack/commit/dc8d29bafe735739848dd2ceb042cea0f6728646) Thanks [@adbayb](https://github.com/adbayb)! - Update template and dependencies

- [`b779292`](https://github.com/adbayb/stack/commit/b779292604a5d70cd72658fd4903325792ecaf67) Thanks [@adbayb](https://github.com/adbayb)! - Update GitHub Action template to sync Renovate change correctly

### Patch Changes

- [#73](https://github.com/adbayb/stack/pull/73) [`89beae6`](https://github.com/adbayb/stack/commit/89beae64788e861351136f3dffcc832cd4be7918) Thanks [@renovate](https://github.com/apps/renovate)! -

## 1.15.0

### Minor Changes

- [`24f67e9`](https://github.com/adbayb/stack/commit/24f67e9b781ceedc33f02738beb5073cd24df181) Thanks [@adbayb](https://github.com/adbayb)! - Update template to comply with new VSCode setting

## 1.14.0

### Minor Changes

- [#70](https://github.com/adbayb/stack/pull/70) [`4e5d56d`](https://github.com/adbayb/stack/commit/4e5d56d0f91aaf9b8ccf9d3ae0e4d22dfd4f0a06) Thanks [@adbayb](https://github.com/adbayb)! - Externalize tool configuration outside the package.json for better compatibility with all editors (including Vim plugins). The default template has been updated consequently

- [`f3d385f`](https://github.com/adbayb/stack/commit/f3d385f30d44ac42bd32f0944a2837c15407baf7) Thanks [@adbayb](https://github.com/adbayb)! - Update dependencies

- [#70](https://github.com/adbayb/stack/pull/70) [`4e5d56d`](https://github.com/adbayb/stack/commit/4e5d56d0f91aaf9b8ccf9d3ae0e4d22dfd4f0a06) Thanks [@adbayb](https://github.com/adbayb)! - Update template to include new GitHub actions workflows (including Renovate/Changesets synchronization and better continous integration/delivery synergies)

## 1.13.0

### Minor Changes

- [`ff3f156`](https://github.com/adbayb/stack/commit/ff3f1567342c4c1687ca9658cbca323ff12fa3e3) Thanks [@adbayb](https://github.com/adbayb)! - Update gitignore template and avoid including version prefix into nvmrc file

## 1.12.0

### Minor Changes

- [`a3e9a22`](https://github.com/adbayb/stack/commit/a3e9a2206d02548c450aefe529b6756e33affe6b) Thanks [@adbayb](https://github.com/adbayb)! - Update dependencies

## 1.11.0

### Minor Changes

- [`75dfcd1`](https://github.com/adbayb/stack/commit/75dfcd1594a2671f32e6bc4ff2930aaf201ef13b) Thanks [@adbayb](https://github.com/adbayb)! - Update dependencies

## 1.10.0

### Minor Changes

- [`3c7775c`](https://github.com/adbayb/stack/commit/3c7775c6322d51c2007380705d711c8847122c6f) Thanks [@adbayb](https://github.com/adbayb)! - Update the template to apply the needed permissions for the release GitHub action release workflow

- [`bf08f19`](https://github.com/adbayb/stack/commit/bf08f192cfb37abf56e1232655f2146d78d4a811) Thanks [@adbayb](https://github.com/adbayb)! - Clean root cache folder if exists

- [`2c8d09f`](https://github.com/adbayb/stack/commit/2c8d09fa37476e1b1c162b682e52948440a4fdcd) Thanks [@adbayb](https://github.com/adbayb)! - Run TypeScript check at a package-level to take into account local tsconfigs

## 1.9.0

### Minor Changes

- [`a418624`](https://github.com/adbayb/stack/commit/a4186246b0e5b8c92d1dfc5de43fd6b1e0de0711) Thanks [@adbayb](https://github.com/adbayb)! - Update dependencies

## 1.8.1

### Patch Changes

- [`51fd637`](https://github.com/adbayb/stack/commit/51fd6372f09aeba4c13c5ecdee78e3ca89627e1d) Thanks [@adbayb](https://github.com/adbayb)! - Update the default template with the right template variable for the `projectName` folder

## 1.8.0

### Minor Changes

- [`378ff64`](https://github.com/adbayb/stack/commit/378ff64bdd8c534566471456d4b87c1787f540fa) Thanks [@adbayb](https://github.com/adbayb)! - Update dependencies

- [`74ab3fd`](https://github.com/adbayb/stack/commit/74ab3fdae447589b7902f27efd065ccf29d44ca6) Thanks [@adbayb](https://github.com/adbayb)! - Skip project preparation during `check` command for commit-only lint

## 1.7.0

### Minor Changes

- [`a8b0aab`](https://github.com/adbayb/stack/commit/a8b0aab485ce8ddd65320e4ec1d1d99a61d3a2a2) Thanks [@adbayb](https://github.com/adbayb)! - Add a default changelog and Update the GitHub action to include a test job

- [`d2f684f`](https://github.com/adbayb/stack/commit/d2f684f4e0740cd2dab6a96ddeeeef088e33d3b2) Thanks [@adbayb](https://github.com/adbayb)! - Log stack version in create command

## 1.6.0

### Minor Changes

- [`88e6316`](https://github.com/adbayb/stack/commit/88e631682b20b84bf7b43f57cbb419ec7cc7bc79) Thanks [@adbayb](https://github.com/adbayb)! - Hide dependency internal and add new commands (start, build, watch, test, release)

## 1.5.1

### Patch Changes

- [`d0365d4`](https://github.com/adbayb/stack/commit/d0365d42eefa234ce727230a430412b6aed2faea) Thanks [@adbayb](https://github.com/adbayb)! - Update template to fix failed check/fix commands if build is not run before

## 1.5.0

### Minor Changes

- [`7c79b87`](https://github.com/adbayb/stack/commit/7c79b87ce79c1f7858e78feb1ce97936a129ce2a) Thanks [@adbayb](https://github.com/adbayb)! - Update default template to include:
    - Redundant CI jobs on pull requests
    - Renovate config file updates to enable automerge
    - `@examples` workspace with a default example

## 1.4.0

### Minor Changes

- [`f9322cf`](https://github.com/adbayb/stack/commit/f9322cfae1b4d85f25e95b117062e33bd0b0dd81) Thanks [@adbayb](https://github.com/adbayb)! - Update the default template to:
    - Include missing examples workspaces
    - Fix the unparsable package.json private field

### Patch Changes

- [`f9322cf`](https://github.com/adbayb/stack/commit/f9322cfae1b4d85f25e95b117062e33bd0b0dd81) Thanks [@adbayb](https://github.com/adbayb)! - Generate symlink relatively to the project folder

## 1.3.0

### Minor Changes

- [`73c5c75`](https://github.com/adbayb/stack/commit/73c5c759d0f54e28d177fd28511c4d794723f904) Thanks [@adbayb](https://github.com/adbayb)! - Reduce scaffolding time by installing dependencies at once when possible

## 1.2.0

### Minor Changes

- [`a2a085d`](https://github.com/adbayb/stack/commit/a2a085d15287af5fd169232a3e2b6d68de97b333) Thanks [@adbayb](https://github.com/adbayb)! - Update the default template to force lockfile updates by Changesets during versioning

## 1.1.0

### Minor Changes

- [`fd0211c`](https://github.com/adbayb/stack/commit/fd0211cc90077339f6eb46be9fa77fb345a34a3d) Thanks [@adbayb](https://github.com/adbayb)! - Enforce string transformation for project name and description
  Add pre-requisites verification step

## 1.0.0

### Major Changes

- [`db07ce3`](https://github.com/adbayb/stack/commit/db07ce3f05cd36b7fc53597c542e3c53823fc05b) Thanks [@adbayb](https://github.com/adbayb)! - v1 release 🚀
