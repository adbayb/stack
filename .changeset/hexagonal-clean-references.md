---
"@adbayb/stack": minor
---

Restructure the `software-design` skill and extend its guidance:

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
