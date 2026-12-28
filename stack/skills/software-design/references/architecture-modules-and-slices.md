# Architecture: Modules and Slices

How code is organized, whatever the inner style: modules split the business, slices split a module by capability, and hosts compose them. It follows the layout shared by the reference implementations (https://github.com/adbayb/vertical-slice-architecture, https://github.com/adbayb/hexagonal-architecture, https://github.com/adbayb/clean-architecture) and Jimmy Bogard's description of vertical slices (https://www.jimmybogard.com/vertical-slice-architecture/). Goal: maximize cohesion inside a module and a slice, minimize coupling between them. Names and files below are TypeScript; apply the target language's conventions (`code-language-conventions.md`). This reference is exempt from the line budget: keep it exhaustive.

This file decides where code lives. What a module or slice contains inside depends on its inner style: `architecture-style-selection.md` owns the choice, and `architecture-style-flat.md`, `architecture-style-hexagonal.md`, and `architecture-style-clean.md` own the structure.

## Vocabulary

| Unit          | Answers                             | Name                          | Shares through                  |
| ------------- | ----------------------------------- | ----------------------------- | ------------------------------- |
| Module        | Which part of the business is this? | noun (`catalog`)              | The host                        |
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

There is no `features/` container and no global `controllers/`, `components/`, `services/`, `models/`, or `repositories/` folder in any layout. Outside Clean, there is no `shared/` folder until the sharing threshold (`design-cohesion-coupling.md`) is met.

## Rules

### Modules

- Split into modules only when at least two are identified today. Two areas are separate modules when their language, data, change cadence, or owner differ: `catalog` describes products, `bookmark` remembers what a reader saved.
- One area with many capabilities is one module with many slices, not several modules. A planned second module does not count.
- A module owns its slices, its data, and its vocabulary. It exposes the minimum through its `index.ts`.
- A module never imports another module, not even its `index.ts`, and never reads its tables.
- Every module chooses its own inner style. Every slice lives in a module once modules exist, even when the module has a single slice.
- Keep modules as folders in one package. Promote one to a workspace package only when separate builds, manifests, or ownership pay for the configuration.

### Slices

- One feature slice per capability: a request, command, or query a user or caller can name. Keep its behavior, UI or handler, data access, mapping, and tests together, so a change to the capability has one home.
- Name it with a verb phrase. `get` slices are queries and never change state; other verbs are commands.
- Merge two slices when they always change together; split one when its parts change for different reasons.
- Add an entity slice when at least two feature slices share a model or state. Until then, the model stays in its only feature slice.
- An entity slice holds the model, its rules, and the way to reach its data. It must not grow into a service with every operation on the entity: operations are feature slices.
- A feature slice never imports another feature slice. An entity slice imports no other slice.

### Entry points

- Reach a slice or module through its entry point, never its internals. Clean's inner layers have one exception, described in `architecture-style-clean.md`.
- In TypeScript/JavaScript, an entry point is a barrel (`index.ts` or `index.js`) containing only re-exports, including type-only ones: no local declarations or executable code. In other languages, use the idiomatic module and export conventions.
- Export only what a consumer uses today. Keep handlers, input types, and query helpers internal, and test them by importing their file from inside the unit.
- A package `src/index.ts` exists only when the package is published or imported by another one.

### Hosts

- `hosts/<driver>/` is the only place that knows several modules. It creates state and adapters, injects them, composes views or routes, and runs. One folder per driver.
- With several modules, it imports module entry points only; with one module, slice entry points (or the hexagon and its adapters).
- Keep business rules out of it: it passes a store to `ToggleBookmarkButton`; it does not decide what toggling means.
- Create shared state and adapters once per host and pass the same instance to every consumer.

## Interaction

Prefer the first pattern that works. The patterns are the same for every inner style.

| Need                                        | Pattern                                                                                          | Cost                               |
| ------------------------------------------- | ------------------------------------------------------------------------------------------------ | ---------------------------------- |
| Share a model or state inside a module      | Entity slice (the `domain/` and driven ports in a hexagonal module)                              | A contract that must stay small    |
| Place one unit's UI in another              | Slot prop (`actionSlot`) declared by the consumer, filled by the host                            | Wiring repeated per host           |
| Call behavior of another module             | Function parameter, or driven port in a hexagon, declared by the consumer and filled by the host | One more contract to map           |
| Move data between modules                   | Mapping at the host                                                                              | The host knows a little of both    |
| React to a fact without blocking its source | Domain event, only when eventual consistency is acceptable (`design-cohesion-coupling.md`)       | Delivery, duplicates, and ordering |
| None of these feels natural                 | Merge the slices or modules: they are one capability                                             | Wider unit                         |

- Duplicate small contracts between modules deliberately: `{ id, title }` in a slot is not shared knowledge. Duplicated business rules are different; give those one owner.
- Rejected: importing a sibling feature slice, importing another module, and a global store or event bus used only to avoid an import.
- Bogard's description lets slices call each other; the stricter rule here keeps them removable. Relax it in a project only when it costs more than it protects, and say so in the project's documentation.

## Grow or shrink

| Signal                                               | Change                                                                                                                                   |
| ---------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| A second module is identified in a flattened project | Move the existing units into `modules/<first>/`, add its `index.ts`, then create `modules/<second>/`; update host imports and lint globs |
| Only one module remains, or was ever real            | Remove the `modules/` level and move its units under `src/`                                                                              |
| A second feature slice needs the same model          | Extract the entity slice                                                                                                                 |
| An entity slice has one consumer left                | Inline it                                                                                                                                |
| Two modules always change together                   | Merge them                                                                                                                               |
| Rules or I/O of one slice or module get harder       | Change its inner style only (`architecture-style-selection.md`)                                                                          |

Move code in its own change, without behavior edits. A module or slice is a code boundary, not a deployment boundary: a separately deployed system would also own its data and UI and integrate through stable APIs or messages.

## Parallel work

Slices and modules make good task boundaries for several people or agents when the requirements are independent. Give each writer one unit and its expected public contract. Keep entry points, entity slices, host wiring, and package configuration with one integration owner, then run the whole suite after integration. Do not split one tightly coupled capability across writers.

## Boundary enforcement

A folder alone is only a convention. Encode these rules in lint, package tooling (`package.json` `exports`), or an architecture test; elsewhere than TypeScript/JavaScript, use the ecosystem's equivalent:

1. A module imports no other module.
2. A feature slice imports only the entity slices of its module, through their entry point; an entity slice imports no slice.
3. A host imports only entry points: of modules, or of slices in a flattened project. A flattened hexagonal module has no entry point of its own, so its host imports `hexagon/index.ts` and the adapter files.
4. Nothing imports `hosts/`.

The vertical slice repository uses `no-restricted-imports` with one override per zone and a registry of entity slices, because a path pattern cannot tell a feature slice from an entity slice:

```ts
// oxlint.config.ts (excerpt): restrictImports(files, group) returns one override
const ENTITY_SLICES = { bookmark: ["bookmark"], catalog: ["product"] };
const PARENT_IMPORTS = ["..", "../**", "./..", "./../**"];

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

In a flattened project, drop the `modules/<module>/` segment and let hosts import `!../../<slice>`. Register each new module and entity slice, and extend the patterns before adding subfolders to a flat slice. Hexagonal and Clean add their own checks on top.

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

```tsx
// modules/catalog/get-products/get-products-view.tsx: declares the slot, knows no bookmark
type GetProductsViewProps = {
	readonly actionSlot: (product: Pick<Product, "id" | "title">) => ReactElement;
};

// hosts/web/main.tsx: fills the slots
export const Main = ({ bookmarkStore }: { readonly bookmarkStore: BookmarkStore }) => {
	const renderBookmarkAction = ({ id, title }: Bookmark) => (
		<ToggleBookmarkButton
			id={id}
			title={title}
			store={bookmarkStore}
		/>
	);

	return (
		<>
			<GetBookmarksView
				actionSlot={renderBookmarkAction}
				store={bookmarkStore}
			/>
			<GetProductsView actionSlot={renderBookmarkAction} />
		</>
	);
};

// hosts/web/index.tsx: creates the shared state once
createRoot(root).render(<Main bookmarkStore={createBookmarkStore()} />);
```

If `catalog` later becomes hexagonal, its `index.ts` also exports a use case and an adapter, `hosts/web/index.tsx` builds them, and `bookmark` does not change.
