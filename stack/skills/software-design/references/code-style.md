# Code: Style and Naming

## Language conventions

The design principles in this skill apply across languages; code examples and ecosystem-specific practices do not.

- Identify the language and conventions from the files, manifests, toolchain, and existing code before designing a change.
- Treat example paths and identifiers as illustrations; render them using the target language's and project's module and naming conventions.
- Let the target language's and project's established naming conventions take precedence over literal examples and naming rules elsewhere in this skill. Preserve their intent, such as clear names and consistent verb semantics, but do not require specific English verbs, casing, signatures, or type syntax when they conflict with idiomatic conventions.
- Apply TypeScript/JavaScript-specific guidance in this skill only when the target project or touched code uses TypeScript or JavaScript. This includes file extensions and barrels, test filenames and runner APIs, type-checker syntax, optional-value semantics, and TSDoc/JSDoc according to the language and project convention.
- For other languages, follow the target project's established module/export, test, naming, and documentation conventions. If the project has no established convention, use idiomatic conventions for that language and ecosystem; do not translate TypeScript/JavaScript constructs literally.
- In a mixed-language project, apply conventions per language boundary and keep cross-language contracts explicit.

## Laws that shape code

- **KISS:** simplest design that meets the requirement. Delete cleverness.
- **YAGNI / Hyrum's Law:** apply the public-surface gate in `design-api-surface.md`.
- **DRY:** one authoritative representation per piece of knowledge. Deduplicate rules, not coincidental text; use `design-principles.md` for extraction thresholds.
- **Law of Demeter:** use the collaborator rules in `design-principles.md`.
- **POLA:** behave as a reasonable reader expects.
- **Boy Scout Rule / Broken Windows:** leave code cleaner than found; repair small decay immediately.
- **Gall's Law:** working complex systems evolve from working simple ones. Ship simple, iterate.
- **Conway-aware:** module boundaries should match how the team works; unclear ownership creates coupling.
- **Kernighan's Law:** debugging is twice as hard as writing. Keep writing simple enough to debug.

## Code rules

- Prefer modern, idiomatic syntax when it improves clarity or reduces code, and only when supported by the project's declared targets and toolchain. Preserve readability and behavior; don't assume newer syntax is faster, and avoid syntax that requires unsupported compiler transforms or runtime shims.
- Names reveal intent: `refundOverdueOrders(orders, clock)` beats `process(data, 1)`. No abbreviations, no `tmp`/`data2`, no misleading names (`getAll` that is actually a map).
- Functions are small, single-level, single-purpose. Prefer guard clauses and shallow nesting; deeper nesting is a signal to check for mixed responsibilities or hard-to-follow control flow. For new or substantially edited functions approaching 20 lines, check whether extraction improves cohesion and readability; line count alone is not a reason to add indirection. Leave unrelated existing functions for a scoped refactor.
- Use the language's idiomatic mechanism to sequence asynchronous work; use `async`/`await` where supported. Do not write generators: use array methods for in-memory data, a `for...of` or `for await...of` loop calling small functions for incremental work, and platform streams (`TransformStream`) when steps must be composed or reused. Keep a generator only where a library or the existing code requires one.
- Use `design-api-surface.md` for command/query separation. No output args. Name literals that encode domain policy or recur with the same meaning; leave self-explanatory structural literals inline.
- Match the surrounding annotation style: skip annotations that only repeat an inferred type, but keep explicit types where the file or exported contract already uses them; annotate when a stricter type than inferred is wanted (e.g. an enum instead of `string`).
- Order production files top-down when supported by the language: put the primary public API first, followed by supporting types and implementation details. In test files, describe scenarios before test helpers. Avoid initialization-order dependencies; in TypeScript/JavaScript modules, do not call a `const` helper at module load before it is initialized.
- Prefer immutable data and pure functions: return new values instead of mutating inputs, and keep necessary mutation local to one function or one owning object, so a value read in two places cannot change underneath either.
- Comments explain why, never what. Delete commented-out code and obvious narration. Code should read without them.
- Error handling is explicit: use the project's established convention. In Result-based code, represent expected failures as Results and map foreign exceptions at adapters; do not introduce a Result library or migrate throw-based code for this rule. Distinguish expected absence from failed I/O; never turn a failed lookup into an empty result. Preserve error causes for boundary reporting, without leaking infrastructure or secrets. Hosts map failures to responses and logs; do not swallow errors or mix error codes with successful values.
- Silent domain: no logging or metrics in entities or use cases. Observability lives in adapters/hosts (middleware/decorators); the domain signals through typed errors and return values. At that edge, record each failure once with its cause, a correlation ID carried across calls, and the duration and outcome of remote calls, as structured fields.
- Name the middle steps: break complex expressions into explanatory variables and encapsulate boolean conditions (`if (isEligibleForRefund)` beats an inline predicate). Prefer positive conditionals; no double negatives (`isEnabled`, not `isNotDisabled`).
- Every name must earn its place: a single-use binding is justified only if it adds meaning, holds an awaited result where applicable, narrows a type where supported, or centralizes a literal; pure pass-through aliases get inlined.
- No hidden temporal coupling: never require callers to invoke methods in a specific order. Make the sequence unrepresentable (single entry point, builder, or explicit state) or pass the prerequisite as a parameter.
- In TypeScript, use `import type` and `export type` for type-only dependencies, and match the filename's casing in import paths, so builds behave the same on case-sensitive systems.
- Make logical dependencies physical: if one unit needs another, say so with an import, parameter, or injection. No action at a distance, no reliance on ambient execution or initialization order.
- Don't be arbitrary: every default, limit, timeout, and retry count is a named constant with a stated reason, at the top of its module or the composition root. Never a bare literal buried in logic.
- Don't silence the type checker to make an error go away. In TypeScript/JavaScript, avoid `as any`, `@ts-ignore`/`@ts-expect-error`, and non-null `!`; in other languages, follow equivalent type-safety guidance for that language. If an exception is unavoidable, narrow it to the smallest scope and explain why.
- Scope-sized names: long descriptive names for wide scopes, short ones only for tiny scopes (loop counters). No type prefixes or encodings (`strName`, `iCount`); no `Manager`/`Helper`/`Util` grab-bag classes or functions. File/module names may describe shared infrastructure (for example `helpers.ts`); the ban applies to class and function identifiers.
- In TypeScript/JavaScript, prefer `undefined` for optional internal values in new code and preserve `null` where a platform, schema, protocol, or established public contract assigns it meaning. In other languages, use the language's idiomatic optional and nullable representations. In either case, distinguish missing, empty, and explicit clearing when the contract needs them; never accept both `null` and `undefined` for the same meaning.
- Public/exported production APIs carry contract documentation in the target language's standard form. In TypeScript/JavaScript, use TSDoc or JSDoc (`/** */`) according to the project convention to state the contract (what it promises, including edge behavior; `@param`/`@returns` only when the description adds info beyond the types; `@throws`, `@remarks`, or `@example` when they clarify errors, constraints, or usage). Internal production helpers may omit it; non-obvious test helpers may keep a short contract comment.
- Document what the API does and returns from the caller's perspective. Preserve contract details needed for correct use. Include implementation details only when they meaningfully clarify observable behavior.
- Formatting is automated and non-negotiable; diffs stay focused.
- Generated text stays neutral: never emit em dashes (`—`, U+2014), decorative en-dashes/double-hyphens, or invisible unicode (U+00A0, U+200B-U+200D, stray U+FEFF). Restructure the sentence or use plain ASCII equivalents (hyphen, regular space) instead.
- Curly quotes and the ellipsis glyph (`…`, U+2026) are fine in prose but forbidden in code, comments, and copy-pasteable samples. Avoid other decorative non-ASCII punctuation.

## Naming convention: one verb, one meaning

Pick one verb per contract and use it everywhere. Same verb must always mean the same thing (POLA); synonyms force readers to guess whether `fetch` differs from `get`.

- **Queries (no mutation):** `get` (lookup by identity, or a whole collection), `find` (search by criteria/filter), `exists` / `count`. Missing values use the absence convention above; failures use the project's error convention. Use `getOrThrow` only for an explicit missing-value exception contract; an I/O failure alone does not require renaming a query. Collections use a plural noun (`getOrders`, `findOverdueOrders`); add `All` only to tell the complete collection from a subset or page that also exists.
- **Commands (side effects):** `create`, `update` (partial change of an existing record), `remove` for plain lifecycle; `set` assigns or replaces one value with no domain rule attached (`setPackageManager`, `setTheme`, builder/DTO fields, framework state setters such as React's). Domain state changes use intention verbs naming the business event (`refundOrder`, `activateAccount`), never `setStatus` / `updateFlag`: if the change enforces an invariant, a state transition, or side effects beyond storing the value, name the intention.
- **Banned synonyms:** `fetch` / `retrieve` / `load` / `read` / `list` -> `get`, `query` (as verb) -> `find` / `exists`, `delete` / `clear` -> `remove`, `add` / `insert` / `save` -> `create` / `update`, `modify` / `edit` / `patch` / `change` -> `update`, `assign` / `put` / `store` -> `set`, `set` / `update` on domain state (`setStatus`, `updateFlag`) -> an intention verb (`refundOrder`), `process` / `handle` / `manage` / `do` -> the specific intention verb, `data` / `info` / `util` -> a domain noun (`Order`, `RefundPolicy`). Third-party and platform APIs (e.g. `fetch`) keep their own names.
- **Distinct behavior keeps a distinct verb:** the ban covers synonyms only. `addItem` (attach an existing item), `clearCache` (remove everything), and `readFile` (file I/O) say something `create`, `remove`, and `get` do not.
- **Casing (TypeScript/JavaScript):** `UPPER_SNAKE_CASE` for module-level fixed values that encode a policy or configuration (limits, defaults, lookup tables), `camelCase` for functions, variables, properties, and other module-level objects such as an initial state or an instance, `PascalCase` for types, classes, components, and enum members. No `_` prefix on private members, because it restricts nothing: use `private` or `#`.
- **Booleans:** `is*`, `has*`, `can*`, `should*` (`isOverdue`, `hasAccess`, `canRefund`).
- **Generic utilities:** parameters with no domain meaning use `input` (`...inputs` for rest) and results use `output`, instead of `data`/`arg`/`val`/`x`. A parameter with domain meaning always takes the domain name (`userId`, not `input`); destructured properties and task keys keep distinct domain names.
- **Boundary contracts:** when a function's input/output shape exists nowhere else (bespoke aggregation at a boundary, also serving as the Parameter Object), name it `<FunctionName>Input` / `<FunctionName>Output` (PascalCase of the verb-first function: `createMessage` takes `CreateMessageInput`). Reuse domain types directly otherwise: never alias a domain entity per function, never wrap a single existing value.
- **Events/handlers:** `on<Event>` for callbacks and subscriptions (`onOrderPlaced`); a local UI handler takes the action's name, or `handle<Event>` where that is the local convention.
- **Shape:** functions are verb-first (`findOverdueOrders`), classes/types are nouns (`OrderRefunder`), no stutter (`orderRepo.getOrder` -> `orders.get(id)` or `getOrderById`: pick once per codebase and stay consistent).
- **Consistency rule:** when touching a file, align new names with the verbs already used in that slice; never introduce a second synonym for an existing contract. Apply to new and edited code; don't rename existing exported symbols just for this rule.

## Resources

Optional background: consult these only when in doubt about a rule above, which takes precedence.

- Clean code summary: https://gist.github.com/cedrickchee/55ecfbaac643bf0c24da6874bf4feb08
- Laws: https://lawsofsoftwareengineering.com/
