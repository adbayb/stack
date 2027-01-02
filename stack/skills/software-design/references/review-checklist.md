# Review Checklist: evidence and deltas

Per-dimension evidence prompts, then severity, evidence, and scoring. Load the mapped rule references for the rules themselves; this file only prompts where to look.

Depth: each dimension is exhaustive within scope. Walk every evidence item against every in-scope file; an item without a finding must be explicitly cleared with the evidence examined, not silently skipped.

## A. API surface / blast radius

Rules: `design-api-surface.md`.

- Evidence: YAGNI per resource, field, flag, option, export, route, and default relation; one purpose per unit and CQS; shallow units that add interface without hiding complexity; parameter count, order, and boolean traps; observable behavior becoming an accidental contract; wide inputs; leaked infrastructure types and hidden mechanisms; lowest sufficient scope and importers; invariant ownership on every entry path and invalid state combinations; money, quantity, and time-zone units, precision, and rounding; transaction boundary, unit-of-work ownership, partial-failure recovery, transactions held across network calls; read-check-write races; typed stable errors; versioning and source, wire, storage, and behavioral compatibility; callers and slices touched.
- Deltas: trace each finding to a current consumer or contract; distinguish an internal signature change from an incompatible published contract. Apply reference exceptions; generated code and test doubles exempt.

## B. Structure

Rules: `architecture-style-selection.md`, `architecture-modules-and-slices.md`, and the language conventions in `code-style.md`, plus the core reference of each style present in scope: `architecture-style-flat.md`, `architecture-style-hexagonal.md`, or `architecture-style-clean.md`. Load the rest only on its condition:

- `architecture-boundaries-and-growth.md`, with `architecture-style-hexagonal-boundaries.md` or `architecture-style-clean-boundaries.md` for that style, when boundary checks, growth, or migration are in scope.
- `architecture-modules-and-slices-examples.md`, `architecture-style-flat-examples.md`, `architecture-style-hexagonal-examples.md`, or `architecture-style-clean-examples.md` when the expected shape is unclear from the rules.

- Evidence, organization: modules by language, data, cadence, or owner, in singular-noun folders; `modules/` only with at least two, flattened otherwise; grouping by capability, no global technical folders and no `features/` container; verb-phrase feature slices, singular-noun entity slices (entity slice at the second sharing feature, model-only exception aside, never grown into a service); shared slices singular-noun kebab with own index, no catch-all, mutable shared state, or differing-meaning models, checks adapted; no module or feature-slice imports, host entry points only (plus flattened-hexagon adapters), one folder per driver under `hosts/`, no host business rules, shared state created once; foreign UI through host slots; deep imports and cycles; barrels re-export only in TypeScript/JavaScript, idiomatic boundaries elsewhere.
- Evidence, inner style: style justified by present signals per selection; one style per slice, uniform across a Clean Architecture module; dependency direction; database-shaped types and cross-slice joins; sharing by unit type and shared-kernel size, ownership, and consumer tests; unchecked `infra/` tree (Périphérique); premature event bus, CQRS, or service split; enforcement that actually matches files (non-empty scan), noting relative imports bypass package `exports`.
- Evidence, flat slices: cohesion of UI, behavior, and tests; pattern fit (transaction script, functional core, domain model, pipeline, MVVM); one-procedure scripts and atomic multi-step writes; rules repeated across scripts without a domain model; core and model free of I/O; pipeline bounds, invalid-item outcome, safe reruns; view model pure and only for hard view state; needless repository, port, or event layers; handler-edge validation of `unknown` payloads with timeout, named error, and platform-defaulted fetch parameter; async view cleanup, stale suppression, loading reset, typed-error copy, and defined render precedence.
- Evidence, Hexagonal Architecture: hexagon imports only itself, `domain/` only itself, no packages or I/O globals; purpose-named ports with documented semantics, driver ports plain data, driven ports entities; one use case per driver port; adapters import only the hexagon entry point (any resolving form) and never each other; driver adapters call driver ports only; boundary validation and domain-error wrapping, no internal messages shown; shared state on one adapter instance; isolated doubles and one contract test per implementation; clock and randomness injected; no technology-specific shared helper inside the hexagon.
- Evidence, Clean Architecture: outward layer imports, packages or I/O globals in inner layers; sibling access only through `entities/<entity>-entity.ts` (React may use the sibling entity outer API); kernel via own entry points only, no root barrel, private files, or module imports; UI libraries only in `frameworks/react`, `shared/frameworks`, hosts; controller and presenter separate; use cases present output, never return data or expose entities; entities only via guarded `create`; vendor payloads validated; failures as `Result` with `DomainError`, technical message never displayed; stale or disposed requests presented, subscriptions released in `dispose`; class recipe in `adapters/` and `use-cases/` (view-model types excepted), methods not detached, library-required classes confined to `frameworks/react`.
- Deltas: establish the chosen style before reporting layer bypasses; direct repository calls are valid in flat transaction scripts. Check whether tooling can enforce a claimed boundary; do not invent layers to satisfy the checklist.

## C. SOLID / GRASP

Rules: `design-principles.md`.

- Evidence: SRP by actor and change reason; OCP by recurring variant edits; LSP by broken substitution; ISP by fat interfaces and unused dependencies; DIP by direction, inner-owned ports, and composition root; GRASP (Information Expert, Creator, thin Controller per use case, Low Coupling and High Cohesion, Protected Variations only at demonstrated volatility, Pure Fabrication without ceremony); composition over inheritance; the four quick checks.
- Deltas: report an observed change reason, substitution failure, unused dependency, or test obstacle, not a missing pattern. Inheritance and local exhaustive switches alone are not findings.

## D. Smells / anti-patterns

Rules: `code-smells.md` and `design-patterns.md`.

- Evidence: check each catalog smell by name and record clean or finding. Bloaters (Long Method, Large Class, Primitive Obsession, Long Parameter List, Data Clumps); OO abusers (Switch Statements and type codes, Refused Bequest, Temporary Field, Alternative Classes with Different Interfaces); Change preventers (Divergent Change, Shotgun Surgery, Parallel Inheritance Hierarchies); Dispensables (dead or commented-out code, obvious comments, speculative generality, duplicate knowledge, Data Class with invariant behavior elsewhere); Couplers (Feature Envy, Inappropriate Intimacy, Message Chains, Middle Man, Incomplete Library Class); architecture anti-patterns (Leaky Abstraction, God Object, Spaghetti and Lava Flow, Golden Hammer, accidental Vendor Lock-in, Premature distribution).
- Patterns: each named pattern needs present concrete pain; flag speculative or stacked patterns, Singletons instead of injection, patterns not removable without touching callers, and framework-native features reimplemented by hand. Flag a missing pattern only when the repeated-pain gate is met.
- Deltas: group by root cause and establish harm; legitimate data contracts and deliberate duplication are not automatic findings. Separate touched-code remedies from larger cleanups.

## E. Clean code

Rules: `code-style.md`.

- Evidence: laws (KISS, DRY as knowledge ownership, POLA, Gall and YAGNI, Kernighan, Conway, Boy Scout in touched code); naming intent, verbs, stutter, banned synonyms and identifiers, boolean prefixes, boundary-contract suffixes, scope-sized and slice-consistent names; discouraged `Manager`, `Helper`, and `Util` identifiers; function size, nesting, guards, and abstraction levels; explanatory variables, positive conditionals, mutated inputs or shared mutable values, pass-through aliases; idiomatic modern syntax within supported targets, no assumed performance gains; named constants for policy and arbitrary defaults; implicit temporal coupling; comments why not what; type-safety escapes (`as any`, suppressions, non-null `!`); redundant annotations; APIs before supporting types where permitted, scenarios before helpers, no use-before-define; error handling with preserved causes, no swallowed errors or driver leakage; no silent domain logging; nullability semantics; neutral text; standard API documentation forms.
- Deltas: scope naming and style to new or edited code, neutral-text checks to introduced text.

## F. Tests / cohesion / coupling / errors

Rules: `design-principles.md`, `code-testing-refactoring.md`, and `code-style.md`.

- Evidence: cohesion and coupling (cycles, globals, hidden I/O, Demeter violations, direct call versus port versus event, events needing delivery, duplicate, and ordering handling, files changed per change); sharing by unit type (symbol at second consumer, entity slice at second feature, Rule of Three for shared modules with identical semantics, coordinated decision for shared-kernel models); dependencies versus platform features; testability by explicit injection; tests at four levels (handler, view, module scenario, host), public interface, one behavior per test, boundaries and failures, determinism, cleanup and restoration, contract tests, none weakened; runner specifics (`test.each`, Vitest async assertions, `vi` cleanup); refactor hygiene (green baseline, characterization tests, behavior fixes separate); error convention; resource ownership, timeouts, bounded idempotent retries, bounded concurrency and payloads, one query per item in a loop, backpressure, cache invalidation.
- Deltas: omitting test files alone proves no coverage gap. Report one only for a behavior contract changed by the diff, after inspecting its suite; if evidence is unavailable, record an investigation gap, not a deduction. With no changed contract in scope, do not report or deduct for absent coverage. Trace success, rejection, timeout or cancellation, duplicate or concurrent execution, and partial failure; check final state, effect count, cleanup, and errors.

## G. Security

Rules: `code-security.md` plus repo security rules.

- Evidence, one pass per A01-A10 section: resource or tenant authorization on every entry path, CSRF, SSRF, redirects, and path containment; insecure defaults, CORS, and headers; lockfile, pinning, and unreviewed upgrades; secrets, hashing, and randomness; untrusted input reaching query, shell, HTML, or object merges; abuse cases, rate limits, and uploads; sessions and token verification; unsafe deserialization and unsigned webhooks; missing or leaking security logs; checks that fail open and errors exposing internals.
- Deltas: establish input trust and path reachability; redact secret evidence.

## Severity

Assign by demonstrated impact, after applying the owning reference's style and scope exceptions. A smell or principle name alone does not determine severity. Record the affected caller or execution path; label uncertain impact as a hypothesis to investigate.

- Blocker: a concrete path to data loss or corruption (including a race that stores an invalid state, such as cancelling a shipped order), an irreversible duplicate effect, exposed secrets, a reachable security breach, an unusable core flow, or an unapproved incompatible published contract. Architectural discomfort or a minor wrong result alone is insufficient.
- Major: reproducible incorrect behavior below the Blocker threshold, or evidenced maintainability or verification harm such as cross-slice change propagation, a violated chosen dependency boundary, an untestable changed business rule, or missing changed-behavior boundary or failure coverage.
- Minor: local clarity, naming, documentation, or duplicated ownership without demonstrated behavioral impact.

## Evidence

- Cite the concrete source location, scenario, test, or other observation supporting each finding. State whether the consequence was reproduced or traced without execution, and describe missing verification plainly; do not add categorical verification labels or table columns.
- Treat suspicions without a complete path as investigation questions, not confirmed findings or score deductions. Deduplicate findings by root cause; record both the expected contract and the observed contradiction. Do not claim repository-wide absence from a scoped search.
- A missing control is confirmed once the path is traced from the entry point to the effect and no step applies it. For a state change or private data reachable without authorization, report a Blocker under G, even when authentication might exist upstream: that is the assumption to confirm, stated in the row, not a reason to leave the finding out of the table or the score.
- List findings outside the audited scope under the table with their severity. They do not change the score, so name any Blocker or Major among them beside it.

## Scoring

Always score every audit report, including no-findings reports and requests that do not ask for scoring. Use the in-scope A-G dimensions as criteria unless the user names others, and label the score a qualitative judgment. Score each criterion from the findings that name it: 2 without a confirmed finding, 0 with a Blocker or at least three Majors, and 1 otherwise; the total is out of twice the criterion count. Tie deductions to confirmed findings and keep criteria unchanged for before/after scoring. Exclude inapplicable dimensions from the denominator; if nothing can be assessed, report **Score: not assessed** with the blocker instead of inventing a numerical score.

An unresolved confirmed finding prevents full marks in its affected criterion. Materially incomplete verification in relevant areas makes the score provisional; a full score means no identified gap within the stated scope, not universal perfection or proof from lint alone.

End the scoring report with **Total score: ?/10**, replacing `?` with the criterion total divided by the maximum possible total and multiplied by 10; mark it provisional when applicable.
