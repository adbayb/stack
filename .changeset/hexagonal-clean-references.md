---
"@adbayb/stack": minor
---

Restructure the `software-design` architecture references around two separate decisions: how code is organized, and how each module or slice is built inside.

- `architecture-style-selection.md` guides both decisions with signals, example situations, a cost comparison, and growth paths.
- `architecture-modules-and-slices.md` owns modules, slices, hosts, and their interactions for every inner style. A project with one identified module is flattened, without a `modules/` folder. It also covers levels of organization, bounded contexts versus modules, narrow cross-module shared slices, the add-a-feature-slice recipe, test placement, and parallel-work coordination, aligned with the January 2027 reference updates.
- `architecture-style-flat.md` owns flat slices and their patterns (transaction script, functional core, domain model, pipeline, MVVM), with code and when to use each.
- `architecture-style-hexagonal.md` and `architecture-style-clean.md` own the inside of a module or slice, aligned with the `adbayb/hexagonal-architecture` and `adbayb/clean-architecture` reference implementations.
- Every reference filename starts with its category, and the style references share one section order. Instructions that name a published file need the new name: `architecture-styles.md` is now `architecture-style-selection.md`, `api-surface.md` `design-api-surface.md`, `solid-grasp.md` and `cohesion-coupling.md` are merged into `design-principles.md`, `patterns.md` `design-patterns.md`, `clean-code.md` and `language-conventions.md` are merged into `code-style.md`, `smells-antipatterns.md` `code-smells.md`, `testing-refactoring.md` `code-testing-refactoring.md`, and `security.md` `code-security.md`.
- The skill description names more everyday coding requests, and design questions such as "where should this live?" get a recommendation without edits.
- External links moved from `sources.md` and inline text to a closing `## Resources` section in each reference; `context-engineering` now allows that layout.
- `code-security.md` covers every OWASP Top 10:2025 category. New guidance covers authorization placement, host configuration, observability, schema changes, library entry points, calls between modules, and moving from global technical folders to slices; each style has an HTTP example.
- The `AGENTS.md` templates point at the skill's testing and security rules without naming a file.
- `architecture-boundaries-and-growth.md` owns boundary checks, growth, migration, and parallel work, loaded only for those tasks. Clean Architecture gains HTTP driver rules: routes in `frameworks/http/` exported from a `server.ts` entry point for server-only code.
- `code-style.md` adds TypeScript casing, type-only imports, and private member rules, and allows `All` in a name when a subset or page also exists.
- "Review and fix" requests now send the full report before the first edit, and every finding left open stays in the table and counts in the updated score. Missing authorization on a traced path is a Blocker.
- `architecture-style-hexagonal-boundaries.md`, `architecture-style-clean-boundaries.md`, and `architecture-modules-and-slices-examples.md` load on demand, so changes inside an existing unit read less.
