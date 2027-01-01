---
name: software-design
description: "Design, write, and review readable, maintainable, testable clean code. Use whenever creating or changing code, APIs, classes, modules, features, or project structure, even when the user never mentions architecture, SOLID, design patterns, hexagonal, vertical slice, or clean code, and whenever asked to review, audit, assess, or score code, a slice, module, repo, or pull request for design quality: tech debt, code smells, SOLID violations, bloated APIs, tight coupling, or hexagonal/clean/vertical-slice compliance. Enforces minimal API surface, SOLID/GRASP, cohesion/coupling, justified patterns, and one owner per piece of knowledge; reviews report findings before any fix."
license: MIT
metadata:
    author: adbayb
    repository: adbayb/stack
    version: "1.2.0"
---

# Software Design

Own the code design rules and apply them in two modes: write (create or change code) and review (assess existing code or a diff, report findings, then fix only on request). Write mode covers every non-trivial code change, not only architecture requests: a behavior, API, structure, dependency, security, or business-rule change; mechanical edits, formatting, and config-only changes without behavior impact are exempt. Agent instructions are out of scope: in mixed changes, check instruction files only as consumers of a changed code contract. Repo rules override this skill; rule references win over this file and the review references on rule conflicts.

## Acronym glossary

Bare acronyms are expanded once here; references rely on this glossary.

- **SOLID**: Single Responsibility, Open/Closed, Liskov Substitution, Interface Segregation, Dependency Inversion.
- **GRASP**: General Responsibility Assignment Software Patterns. **GoF**: Gang of Four.
- **SRP / OCP / LSP / ISP / DIP**: the five SOLID principles, in order.
- **YAGNI**: You Aren't Gonna Need It. **KISS**: Keep It Simple, Stupid. **DRY**: Don't Repeat Yourself.
- **POLA**: Principle of Least Astonishment. **CQS**: Command Query Separation. **CQRS**: Command Query Responsibility Segregation.
- **FIRST**: Fast, Independent, Repeatable, Self-validating, Timely. **REST**: Representational State Transfer. **RPC**: Remote Procedure Call. **MVC**: Model-View-Controller. **MVP**: Model-View-Presenter. **MVVM**: Model-View-ViewModel.
- **API**: Application Programming Interface. **SPI**: Service Provider Interface. **I/O**: Input/Output. **DB**: database. **DTO**: Data Transfer Object. **ORM**: Object-Relational Mapper. **SDK**: Software Development Kit. **HTTP**: Hypertext Transfer Protocol. **CLI**: Command-Line Interface. **FS**: file system.
- **DI**: Dependency Injection. **ID**: identifier. **OO**: object-oriented. **SQL**: Structured Query Language. **UI**: user interface. **JSON**: JavaScript Object Notation. **ASCII**: American Standard Code for Information Interchange. **PR**: pull request. **CRUD**: Create, Read, Update, Delete.

## Workflow

Ask when a wrong guess is costly; otherwise choose the sensible default and state it. Skip a step only with a reason. Reference names start with their category: `architecture-` (organization and `architecture-style-` for inner styles), `design-` (interfaces, responsibilities, coupling, patterns), `code-` (writing, testing, securing), and `review`.

### 1. Choose the mode

- Write: the user asks to build, add, change, fix, or refactor code. Run steps 2 to 7 in order and never load the `review` references.
- Review: the user asks to review, audit, assess, or score existing code or a pull request. Run step 8 only; it loads the rule references each check needs.
- Unclear (for example "look at `src/refund/`" or "what about this module?"): ask one question before loading any reference, such as "Should I review it and report findings first, or change the code directly?" Never edit code in review mode before the report.

### 2. Shape the module and slice

- Load `references/code-language-conventions.md`; decide the target language's module, test, naming, and documentation conventions. For changes that add no unit to an existing structure, skip the rest of this step and continue with step 3.
- Load `references/architecture-style-selection.md` and `references/architecture-modules-and-slices.md`; identify the modules (with only one, no `modules/` folder) and the slice before writing code. These rules are the same for every inner style. Choose the inner style per module or slice, then load only its core reference: `references/architecture-style-flat.md` for flat slices and their patterns (transaction script by default), `references/architecture-style-hexagonal.md` for a hexagon in a module or one slice, or `references/architecture-style-clean.md` for a Clean module. Load the matching examples appendix (`references/architecture-style-flat-examples.md`, `references/architecture-style-hexagonal-examples.md`, or `references/architecture-style-clean-examples.md`) only when building the first slice of that style or pattern or when a worked example is needed.
- State the modules, the style, and the deciding signal in one sentence.

### 3. Design the public surface

- Load `references/design-api-surface.md` before adding or changing a public API, domain invariant, value representation, persistence contract, or transaction boundary.
- Load the naming convention in `references/code-style.md` before naming new functions, types, or modules, public or internal.

### 4. Assign responsibilities

- Load `references/design-solid-grasp.md` before defining classes, modules, interfaces, or dependencies.

### 5. Keep it simple and decoupled

- Load `references/design-cohesion-coupling.md` for sharing, collaboration, resource ownership, and retry safety.
- Keep larger cleanups separate from the current change.

### 6. Use patterns only for present pain

- Load `references/design-patterns.md` before introducing a named pattern.

### 7. Make it clean, tested, secure

- Load `references/code-style.md`, `references/code-testing-refactoring.md`, and `references/code-security.md` before finishing, and scan `references/code-smells.md` against touched code.
- Re-read the whole diff for parallel code paths, special cases an existing general path already handles, and dead code; fold them into the general path before finishing.
- Run relevant tests and record verification.
- For a non-trivial contract change (public API, cross-slice dependency, or security), offer a review-mode pass, run in a fresh context when available; do not run it unprompted.

### 8. Review

- Load `references/review.md` and follow its steps: scope, detect with `references/review-checklist.md`, report, fix only when asked, and verify.

## Output

Write mode: for a non-trivial implementation, close with a short design note covering the relevant items below; omit unchanged or inapplicable items.

- Module and slice: capability, location, and whether the project is flattened or split into modules.
- API surface: what is newly public and why nothing more was added.
- Inner style: chosen style, pattern in a flat slice, and dependency direction.
- Principles/patterns: only those that changed a decision.
- Testability and verification: how the domain is tested without I/O; what ran.

Do not repeat the change summary or dump theory. When the final write step calls for it, end with one line offering a review-mode pass (fresh context when available); run it only if the user accepts.

Review mode: the findings report defined in `references/review.md`, which replaces the design note.

## Example

Write request: "Add a refund endpoint."

- Module and slice: `src/refund-order/` owns the use case end to end; the project has one module, so no `modules/` folder.
- API surface: `refundOrder(input: RefundOrderInput): Result<Refund>`; no speculative flags or routes.
- Inner style: flat slice with a transaction script, because the refund is one procedure; the payment call is an explicit parameter.
- Principles/patterns: SRP at the use-case boundary; no named pattern needed.
- Testability and verification: fakes replace the payment call and clock; approval, rejection, and missing-order tests and type checks pass.
- Last line: "The new endpoint is a public contract; want a review-mode pass in a fresh context?"

Review request: "Review PR #42 for design quality." Response: `## Review findings` with one Major SRP finding, coverage per dimension, verification limits, criterion scores, and **Total score: 9/10**; no fix applied.

## Missing rule?

If a rule is missing or ambiguous, report the gap and follow `references/sources.md`.
