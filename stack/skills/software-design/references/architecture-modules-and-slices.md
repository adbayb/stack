# Architecture: Modules and Slices

How code is organized, whatever the inner style: modules split the business, slices split a module by capability, and hosts compose them. It follows the layout shared by the reference implementations and Jimmy Bogard's description of vertical slices (Resources). Goal: maximize cohesion inside a module and a slice, minimize coupling between them. Names and files below are TypeScript; apply the target language's conventions (`code-style.md`). This reference is exempt from the line budget: keep it exhaustive.

This file decides where code lives. What a module or slice contains inside depends on its inner style: `architecture-style-selection.md` owns the choice, and `architecture-style-flat.md`, `architecture-style-hexagonal.md`, and `architecture-style-clean.md` own the structure.

## Vocabulary

| Unit          | Answers                             | Name                          | Shares through                  |
| ------------- | ----------------------------------- | ----------------------------- | ------------------------------- |
| Module        | Which part of the business is this? | singular noun (`catalog`)     | The host                        |
| Feature slice | What does the application do there? | verb phrase (`get-products`)  | An entity slice, or the host    |
| Entity slice  | What do several features share?     | singular noun (`product`)     | Its entry point                 |
| Host          | How does it run?                    | driver (`web`, `http`, `cli`) | Nothing: no unit imports a host |

## Structure

Slices below are flat to keep the tree short; the folders above the slice are the same for every inner style.

**One module: flatten.** There is no `modules/` folder and no module `index.ts`; slices sit directly under `src/`.

```text
src/
├── get-products/                    # feature slice
│   ├── get-products.ts
│   ├── get-products-view.tsx
│   ├── get-products.test.ts
│   └── index.ts                     # slice entry point
├── archive-product/                 # feature slice
├── product/                         # entity slice, because both features share it
├── shared/                          # optional, see Shared code below
└── hosts/
    └── web/                         # composition root: imports slice entry points
        ├── index.tsx                # runtime entry: creates state and adapters, mounts
        └── main.tsx                 # composes the views
```

**Two modules or more: add one level.** Each module owns its slices and its entry point.

```text
src/
├── modules/
│   ├── catalog/
│   │   ├── index.ts                 # module entry point: what hosts can use
│   │   ├── get-products/            # feature slice
│   │   └── product/                 # entity slice
│   └── bookmark/
│       ├── index.ts
│       ├── bookmark.test.ts         # scenario across the module's slices
│       ├── get-bookmarks/           # feature slice
│       ├── toggle-bookmark/         # feature slice
│       └── bookmark/                # entity slice: model and store
└── hosts/
    └── web/                         # composition root: imports module entry points
```

The same two layouts for each inner style:

| Inner style      | One module                                              | Two modules or more                                                      |
| ---------------- | ------------------------------------------------------- | ------------------------------------------------------------------------ |
| Flat             | `src/<slice>/`                                          | `src/modules/<module>/<slice>/`                                          |
| Hexagonal module | `src/{hexagon,adapters}/`                               | `src/modules/<module>/{hexagon,adapters}/`                               |
| Hexagonal slice  | `src/<slice>/{hexagon,adapters}/`                       | `src/modules/<module>/<slice>/{hexagon,adapters}/`                       |
| Clean module     | `src/<slice>/{entities,use-cases,adapters,frameworks}/` | `src/modules/<module>/<slice>/{entities,use-cases,adapters,frameworks}/` |

In a hexagonal module, slices are not folders: a feature slice is a driver port, its use case, and its view, which share one verb phrase, and the module's `domain/` plays the role of the entity slice. Clean adds its shared kernel in `src/shared/`.

Modules, slices, and layers (or components, or a hexagon) are levels of organization, not interchangeable names. Each level groups code differently, answers a different question, and has its own dependency rule. The rules do not substitute for each other: a slice can respect Clean layer direction while importing a sibling slice, and an independent slice can break layer direction. Give each level one composition mechanism: modules through the host, slices through entity slices, and layers through inner-owned contracts.

There is no `features/` container and no global `controllers/`, `components/`, `services/`, `models/`, or `repositories/` folder in any layout. Shared code below owns when `src/shared/` may exist.

## Rules

### Modules

- Split into modules only when at least two are identified today. Two areas are separate modules when their language, data, change cadence, or owner differ: `catalog` describes products, `bookmark` remembers what a reader saved.
- One area with many capabilities is one module with many slices, not several modules. A planned second module does not count.
- A module owns its slices, its data, and its vocabulary. It exposes the minimum through its `index.ts`. In code, a module usually implements one bounded context or part of one; the terms are not interchangeable in general, because a bounded context is a business-oriented cohesive domain area while a module is the technical boundary in code, and one bounded context can need several modules.
- A module never imports another module, not even its `index.ts`, and never reads its tables.
- Every module chooses its own inner style. Every slice lives in a module once modules exist, even when the module has a single slice.
- Keep modules as folders in one package. Promote one to a workspace package only when separate builds, manifests, or ownership pay for the configuration. Package `exports` restrict package-name imports only; relative imports can still bypass them, so keep lint or architecture checks for the layer and entry-point rules.

### Slices

- One feature slice per capability: a request, command, or query a user or caller can name. Keep its behavior, UI or handler, data access, mapping, and tests together, so a change to the capability has one home.
- Name it with a verb phrase. `get` slices are queries and never change state; other verbs are commands.
- Merge two slices when they always change together; split one when its parts change for different reasons.
- Add an entity slice when at least two feature slices share a model or state. Until then, the model stays in its only feature slice. One deliberate exception: the reference catalogs keep a model-only `product` entity slice with a single feature slice so the layouts compare module by module; treat that as a documentation and comparison choice, not as a reason to extract an entity slice in a project of your own.
- An entity slice holds the model and its rules, and the way to reach its data when feature slices need shared access. It must not grow into a service with every operation on the entity: operations are feature slices. In the reference catalog, fetching stays in the `get-products` handler and the `product` entity slice holds only the model type.
- A feature slice never imports another feature slice. An entity slice imports no other slice. That blanket ban is deliberately stricter than the Clean reference, whose inner layers may reach a sibling entity contract and whose React code may use a sibling entity slice outer API (`architecture-style-clean.md`).

### Entry points

- Reach a slice or module through its entry point, never its internals. Clean's inner layers have one exception, described in `architecture-style-clean.md`.
- In TypeScript/JavaScript, an entry point is a barrel (`index.ts` or `index.js`) containing only re-exports, including type-only ones: no local declarations or executable code. In other languages, use the idiomatic module and export conventions.
- Export only what a consumer uses today. Keep handlers, input types, and query helpers internal, and test them by importing their file from inside the unit.
- Inside a unit, import the file directly, never through the unit's own entry point: that creates cycles.
- A host entry, configuration file, or tool-required `index.ts` is executable, not a barrel, and may contain logic.
- A package `src/index.ts` exists only when the package is published or imported by another one. A library has no host: declare its entry points in `package.json` `exports`, `src/index.ts` for one module or one subpath per module for several. Consumers outside the repository count: check them before removing or narrowing an entry point, and test the packed artifact when `exports` changes.

### Adding a feature slice

Existing slices should not change by default. First check whether the new behavior belongs in an existing slice, or whether a rule must move to the entity slice. To add a use case:

1. Create a feature slice named with a verb phrase in its module (or under `src/` when flattened), with its view or handler, tests, and `index.ts`.
2. Export only its public surface (usually the view) from the module `index.ts` when modules exist.
3. Compose it in the host main entry.
4. Update the project README when the module slices, public surface, or rules change.

Place tests at the level they exercise (`code-testing-refactoring.md` owns the four levels: handler, view, module scenario, host composition).

### Hosts

- `hosts/<driver>/` is the only place that knows several modules. It creates state and adapters, injects them, composes views or routes, and runs; in a Clean module it mounts the provider that creates them. One folder per driver.
- With several modules, it imports module entry points only; with one module, slice entry points (or the hexagon and its adapters).
- Keep business rules out of it: it passes a store to `ToggleBookmarkButton`; it does not decide what toggling means.
- Read configuration once, at startup: the host validates environment variables into one typed value, stops on a missing or invalid one, and passes each unit only the values it needs. No other code reads the environment.
- Create shared state and adapters once per host and pass the same instance to every consumer.

## Interaction

Prefer the first pattern that works. The patterns are the same for every inner style.

| Need                                        | Pattern                                                                                                                                         | Cost                                              |
| ------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------- |
| Share a model or state inside a module      | Entity slice (the `domain/` and driven ports in a hexagonal module)                                                                             | A contract that must stay small                   |
| Place one unit's UI in another              | Slot prop (`actionSlot`) declared by the consumer, filled by the host                                                                           | Wiring repeated per host                          |
| Call behavior of another module             | Consumer-owned driven port (or function parameter), implemented by a host-owned adapter wired to the provider public API and filled by the host | One more contract to map                          |
| Move data between modules                   | Mapping at the host                                                                                                                             | The host knows a little of both                   |
| Share a generic primitive between modules   | Narrow shared slice in `src/shared/<slice>/` (see Shared code)                                                                                  | Coordination on contract changes                  |
| React to a fact without blocking its source | Domain event, only when eventual consistency is acceptable (`design-principles.md`)                                                             | Delivery, duplicates, and ordering                |
| Depend on another module directly           | Direct import of its stable public contract, only as a documented exception when it beats host-mediated wiring                                  | Relaxation of the boundary rules, made deliberate |
| None of these feels natural                 | Merge the slices or modules: they are one capability                                                                                            | Wider unit                                        |

- Duplicate small contracts between modules deliberately: `{ id, title }` in a slot is not shared knowledge. Duplicated business rules are different; give those one owner.
- Rejected: importing a sibling feature slice, importing another module (outside the documented direct-contract exception above), and a global store or event bus used only to avoid an import.
- Enforcement varies by pattern and is worth naming in a review: import bans are lint or architecture-test enforced, the slot contract, trivial host mapping, and shared-kernel size are convention only, merging slices is a design decision, and a global store or event bus is not detectable by import checks. Host slot wiring repeated per host can drift and wrong wiring fails late, so cover the composition with a host test.
- Bogard's description lets slices call each other; the stricter rule here keeps them removable. Relax it in a project only when it costs more than it protects, and say so in the project's documentation. The same applies to a direct dependency on another module's stable public contract: it can be simpler than a consumer-owned port, but treat it as an explicit exception that relaxes the boundary checks, not as the default.

## Shared code

- Outside Clean's layered kernel, there is no cross-module `shared/` folder by default. Keep code in its owning slice or module until the sharing threshold (`design-principles.md`) is met; some duplication is cheaper than coordinating a premature abstraction. Inside a module, share a model or state through the entity slice (flat), the `domain/` and ports (hexagonal module), or the entity slice contract (Clean).
- Cross-module sharing is only for a stable, domain-independent primitive with identical semantics for every consumer, such as a small pure formatting or validation function. Low update frequency reduces coordination; it does not remove coupling. Agree on one owner and test the consumers when its contract changes.
- Avoid a catch-all utility module or a single shared barrel, shared mutable state, and a business model whose meaning differs between modules. An intentionally shared domain model is a separate shared-kernel decision that requires coordination between its owners.
- Place a cross-module primitive in `src/shared/<slice>/`, alongside `modules/` and `hosts/`. Name the slice with a singular noun or noun phrase in kebab-case (for example `text-normalization`), expose its supported API through its own `index.ts`, and keep unrelated primitives in separate shared slices. A shared slice is a grouping of shared code, not another hexagon, feature slice, or Clean layer stack.
- Create a shared slice only for a present need, not in advance. Before adding one, adapt the boundary checks and verify that allowed shared imports pass while cross-module and cross-feature imports still fail. Keep a hexagon independent of technology-specific helpers: only adapters and hosts may use them.
- The same rules apply in a single-module application, where `src/shared/` is optional.

## Grow or shrink

| Signal                                               | Change                                                                                                                                   |
| ---------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| A second module is identified in a flattened project | Move the existing units into `modules/<first>/`, add its `index.ts`, then create `modules/<second>/`; update host imports and lint globs |
| Only one module remains, or was ever real            | Remove the `modules/` level and move its units under `src/`                                                                              |
| A second feature slice needs the same model          | Extract the entity slice                                                                                                                 |
| An entity slice has one consumer left                | Inline it                                                                                                                                |
| Two modules always change together                   | Merge them                                                                                                                               |
| Rules or I/O of one slice or module get harder       | Change its inner style only (`architecture-style-selection.md`)                                                                          |
| Several modules need the same stable primitive       | Add a narrow shared slice in `src/shared/<slice>/`; adapt the boundary checks (see Shared code)                                          |

Move code in its own change, without behavior edits. A module or slice is a code boundary, not a deployment boundary, and not automatically a self-contained system (SCS): a separately deployed system would also own its data and UI and integrate through stable APIs or messages.

### From global technical folders

To move a codebase organized by `controllers/`, `services/`, and `repositories/`, go one capability at a time and release between steps:

1. Pick a capability that changes often and has few callers. Lock its behavior with characterization tests at its entry point, such as the route.
2. Create its slice and move only its code there: handler, rule, query, and tests. Copy the part of a shared service it uses rather than importing the whole service, then give a rule used by several slices one owner in an entity slice.
3. Point the route at the slice and delete the old code path in the same change, so there are never two owners.
4. Add the import rules for the new slice, and forbid new files in the old folders.
5. Repeat. Delete each technical folder once empty; introduce modules only when two are identified.

Leave stable code that nobody changes where it is. Stop when the remaining code costs less to keep than to move.

## Parallel work

Slices and modules make good task boundaries for several people or agents when the requirements are independent. Give each writer one unit, explicit paths, and its expected public contract; use separate branches or worktrees for concurrent writers and run focused tests while working. Keep entry points, entity slices, host wiring, boundary and lint configuration, package configuration, and the lockfile with one integration owner, then run the style-specific contract tests (adapter contracts in a hexagon, layer tests in Clean) and the whole suite after integration. Folder boundaries do not prevent conflicting edits, and splitting dependent tasks can cost more coordination than it saves. Do not split one tightly coupled capability across writers.

## Boundary enforcement

A folder alone is only a convention. Encode these rules in lint, package tooling (`package.json` `exports`), or an architecture test; elsewhere than TypeScript/JavaScript, use the ecosystem's equivalent:

1. A module imports no other module.
2. A feature slice imports only the entity slices of its module, through their entry point; an entity slice imports no slice.
3. A host imports only entry points: of modules, or of slices in a flattened project. A flattened hexagonal module has no entry point of its own, so its host imports `hexagon/index.ts` and the adapter files.
4. Nothing imports `hosts/`.
5. A shared slice is imported only through its own `index.ts`. A module imports no other module except through an allowed shared slice, and a hexagon imports no shared technology helper.

The vertical slice repository uses `no-restricted-imports` with one override per zone and a registry of entity slices, because a path pattern cannot tell a feature slice from an entity slice:

```ts
// oxlint.config.ts (excerpt): restrictImports(files, group) returns one override
const PACKAGE_NAME = "vertical-slice-architecture";
const ENTITY_SLICES = { bookmark: ["bookmark"], catalog: ["product"] };
// Parent imports include self-package absolute imports, so they cannot bypass the relative bans.
const PARENT_IMPORTS = ["..", "../**", "./..", "./../**", PACKAGE_NAME, `${PACKAGE_NAME}/**`];
const CHILD_IMPORTS = ["./*/**"];

// Files outside slices and at a module root only use slice or module entry points.
const entryPointOverrides = [
	restrictImports(["src/**"], PARENT_IMPORTS),
	restrictImports(["src/*"], [...PARENT_IMPORTS, "./modules/*/**"]),
	restrictImports(["src/modules/*/*"], [...PARENT_IMPORTS, ...CHILD_IMPORTS]),
	// A module scenario test may import internal slice handlers; parent bans still apply.
	restrictImports(["src/modules/*/*.test.ts"], PARENT_IMPORTS),
];

const moduleOverrides = Object.entries(ENTITY_SLICES).flatMap(([module, entitySlices]) => [
	// Feature slices can only import the entity slices of their module, through their index.
	restrictImports(
		[`src/modules/${module}/*/**`],
		[...PARENT_IMPORTS, ...entitySlices.map((entitySlice) => `!../${entitySlice}`)],
	),
	// Entity slices import no other slice.
	restrictImports(
		entitySlices.map((entitySlice) => `src/modules/${module}/${entitySlice}/**`),
		PARENT_IMPORTS,
	),
]);

const hostOverride = restrictImports(
	["src/hosts/**"],
	[...PARENT_IMPORTS, ...Object.keys(ENTITY_SLICES).map((module) => `!../../modules/${module}`)],
);
```

In a flattened project, drop the `modules/<module>/` segment and let hosts import `!../../<slice>`. Register each new module, entity slice, and shared slice, extend the patterns before adding subfolders to a flat slice, and prove each new rule with an allowed and a forbidden sample (for a shared slice: an allowed shared import passes, cross-module and cross-feature imports still fail). Hexagonal and Clean add their own checks on top.

## Example

Two modules that do not know each other, composed by the host. The slices are flat; their code is in `architecture-style-flat.md`.

```ts
// modules/bookmark/bookmark/index.ts: entity slice shared by the two feature slices
export type { Bookmark } from "./bookmark";
export { createBookmarkStore } from "./bookmark-store";
export type { BookmarkStore } from "./bookmark-store";

// modules/bookmark/toggle-bookmark/index.ts: only the view is public
export { ToggleBookmarkButton } from "./toggle-bookmark-button";

// modules/bookmark/index.ts
export { createBookmarkStore } from "./bookmark";
export type { Bookmark, BookmarkStore } from "./bookmark";
export { GetBookmarksView } from "./get-bookmarks";
export { ToggleBookmarkButton } from "./toggle-bookmark";

// modules/catalog/index.ts
export { GetProductsView } from "./get-products";
```

The catalog view declares the `actionSlot` prop and knows no bookmark. The host creates the bookmark store once, fills the slots with `ToggleBookmarkButton`, and mounts `Main` under `StrictMode` behind a root-element guard; the full host code is in `architecture-style-flat-examples.md` (Transaction script) and `architecture-style-hexagonal-examples.md`.

When a module needs behavior from another, the consumer declares what it needs in its own words, and the host connects both. In a hexagonal or Clean module, the function type becomes a driven port or a gateway boundary; the rest is the same.

```ts
// modules/checkout/place-order/place-order.ts: knows nothing about pricing
export type GetUnitPrice = (productId: string) => Promise<{ amountCents: number }>;

export const placeOrder = async (input: PlaceOrderInput, getUnitPrice: GetUnitPrice) => {
	const { amountCents } = await getUnitPrice(input.productId);
	// ...total and store
};

// hosts/http/get-unit-price.ts: the only file that knows both modules; maps, decides nothing
import type { GetUnitPrice } from "../../modules/checkout";
import { quotePrice } from "../../modules/pricing";

export const getUnitPrice: GetUnitPrice = async (productId) => {
	const quote = await quotePrice({ quantity: 1, sku: productId });

	return { amountCents: quote.totalCents };
};
```

`checkout` exports `GetUnitPrice` from its `index.ts` for the host. Test `placeOrder` with a fake, and the adapter against the real `quotePrice`, so a change in `pricing` fails there.

If `catalog` later becomes hexagonal, its `index.ts` also exports a use case and an adapter, `hosts/web/index.tsx` builds them, and `bookmark` does not change.

## Resources

Optional background: consult these only when in doubt about a rule above, which takes precedence.

- Reference implementations: https://github.com/adbayb/vertical-slice-architecture, https://github.com/adbayb/hexagonal-architecture, and https://github.com/adbayb/clean-architecture
- Vertical slices by Jimmy Bogard: https://www.jimmybogard.com/vertical-slice-architecture/
- Modular monolith: https://www.kamilgrzybek.com/blog/posts/modular-monolith-primer
- Bounded context: https://martinfowler.com/bliki/BoundedContext.html
