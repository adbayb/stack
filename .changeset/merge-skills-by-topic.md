---
"@adbayb/stack": minor
---

Merge each design and audit skill pair into one topic-named skill with explicit write and review modes, and reset skill versions to `1.0.0`.

**Breaking for skill installs**: `software-design` and `software-audit` -> `software-design`; `skill-design` and `skill-audit` -> `context-engineering`; `document-design` and `document-audit` -> `technical-writing`. Reinstall with the new names, for example `pnpm dlx skills add adbayb/stack --skill context-engineering -g`, and remove the audit skills.

Each skill chooses its mode in workflow step 1 and asks when a request could mean writing or reviewing. Review procedure lives in `references/review.md` and `references/review-checklist.md`, loaded only in review mode. `context-engineering` owns the topic naming rule and the mode anatomy, and its review checklist links to the repository versioning rule instead of restating it.

After a non-trivial write, each skill offers a review-mode pass in a fresh context instead of running it unprompted.

`context-engineering` reference `anatomy.md` now owns the default skill versioning rule (one bump per release against the last published version; new, renamed, or merged skills start at `1.0.0`), and root `AGENTS.md` links to it instead of restating it.

`context-engineering` applies the applicable Anthropic skill authoring best practices: conciseness, specificity matched to fragility, defaults over option menus, consistent terminology, timeless instructions, feedback loops and plan-validate-execute, script and dependency guidance, descriptive file names, third-person descriptions, baseline-first evaluations, navigation observation, and multi-model testing.
