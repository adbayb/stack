# Architecture: Boundaries and Growth

How to enforce, grow, migrate, and share the units defined in `architecture-modules-and-slices.md`. Load it only for one of those tasks. Names and files below are TypeScript; apply the target language's conventions (`code-style.md`).

## Boundary enforcement

A folder alone is only a convention. Encode these rules in lint, package tooling (`package.json` `exports`), or an architecture test; elsewhere than TypeScript/JavaScript, use the ecosystem's equivalent:

1. A module imports no other module.
2. A feature slice imports only the entity slices of its module, through their entry point; an entity slice imports no slice.
3. A host imports only entry points: of modules, or of slices in a flattened project. A flattened Hexagonal Architecture module has no entry point of its own, so its host imports `hexagon/index.ts` and the adapter files. A Clean Architecture unit with server-only code, such as a route, has a second entry point, `server.ts`, for its HTTP host only.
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

In a flattened project, drop the `modules/<module>/` segment and let hosts import `!../../<slice>`. Register each new module, entity slice, and shared slice, extend the patterns before adding subfolders to a flat slice, and prove each new rule with an allowed and a forbidden sample (for a shared slice: an allowed shared import passes, cross-module and cross-feature imports still fail). Hexagonal Architecture and Clean Architecture add their own checks on top.

## Grow or shrink

| Signal                                               | Change                                                                                                                                   |
| ---------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| A second module is identified in a flattened project | Move the existing units into `modules/<first>/`, add its `index.ts`, then create `modules/<second>/`; update host imports and lint globs |
| Only one module remains, or was ever real            | Remove the `modules/` level and move its units under `src/`                                                                              |
| A second feature slice needs the same model          | Extract the entity slice                                                                                                                 |
| An entity slice has one consumer left                | Inline it                                                                                                                                |
| Two modules always change together                   | Merge them                                                                                                                               |
| Rules or I/O of one slice or module get harder       | Change its inner style only (`architecture-style-selection.md`)                                                                          |
| Several modules need the same stable primitive       | Add a narrow shared slice in `src/shared/<slice>/`; adapt the boundary checks (Shared code in `architecture-modules-and-slices.md`)      |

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

Slices and modules make good task boundaries for several people or agents when the requirements are independent. Give each writer one unit, explicit paths, and its expected public contract; use separate branches or worktrees for concurrent writers and run focused tests while working. Keep entry points, entity slices, host wiring, boundary and lint configuration, package configuration, and the lockfile with one integration owner, then run the style-specific contract tests (adapter contracts in a hexagon, layer tests in Clean Architecture) and the whole suite after integration. Folder boundaries do not prevent conflicting edits, and splitting dependent tasks can cost more coordination than it saves. Do not split one tightly coupled capability across writers.
