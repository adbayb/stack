# Architecture Style: Hexagonal

Ports and adapters around an application core, following the reference implementation at https://github.com/adbayb/hexagonal-architecture (a TypeScript and React catalog: browse products, toggle bookmarks, list bookmarks). It applies Cockburn's pattern (https://alistair.cockburn.us/hexagonal-architecture/) with Garrido de Paz's development sequence (https://jmgarridopaz.github.io/content/hexagonalarchitecture-ig/intro.html). Goal: drivers use the application without real devices, so test cases are the first drivers and the hexagon is done when it passes with test doubles. Names and files below are TypeScript; apply the target language's conventions (`code-language-conventions.md`). This reference is exempt from the line budget: keep it exhaustive.

`architecture-modules-and-slices.md` owns modules, slices, hosts, and how they interact. This file owns the inside of one hexagon.

## Structure

One hexagon has the same shape wherever it sits: `hexagon/`, `adapters/`, and an entry point.

**Two modules or more:** one hexagon per module that needs it.

```text
src/
├── modules/
│   ├── bookmark/
│   │   ├── index.ts                                  # module API: use cases, adapters, views
│   │   ├── hexagon/                                  # imports nothing outside itself
│   │   │   ├── index.ts                              # hexagon API: ports, use cases, entities
│   │   │   ├── domain/bookmark.ts                    # entities, invariants, domain errors
│   │   │   ├── ports/
│   │   │   │   ├── driver/                           # what drivers can ask
│   │   │   │   │   ├── get-bookmarks.ts
│   │   │   │   │   └── toggle-bookmark.ts
│   │   │   │   └── driven/                           # what the application needs
│   │   │   │       ├── bookmark-store.ts
│   │   │   │       └── bookmark-store.contract.ts    # tests shared by every implementation
│   │   │   └── use-cases/                            # one implementation per driver port
│   │   │       ├── get-bookmarks.ts
│   │   │       ├── toggle-bookmark.ts
│   │   │       └── toggle-bookmark.test.ts           # first driver: test + doubles
│   │   └── adapters/                                 # one folder per implementation
│   │       ├── memory/                               # driven
│   │       │   ├── memory-bookmark-store.ts
│   │       │   └── memory-bookmark-store.test.ts
│   │       └── web/                                  # driver: React views
│   │           ├── bookmark-button.tsx
│   │           ├── bookmarks-provider.tsx            # keeps the bookmark views in sync
│   │           └── bookmarks-view.tsx
│   └── catalog/
│       ├── index.ts
│       ├── hexagon/                                  # product, get-products, product-directory
│       └── adapters/{dummy-json,web}/
├── hosts/
│   └── web/index.tsx                                 # composition root: builds, injects, mounts
└── architecture.test.ts                              # checks source dependencies
```

**One module:** the same hexagon directly under `src/`, without `modules/` or a module `index.ts`. The host imports `hexagon/index.ts` and the adapter files.

```text
src/
├── hexagon/{index.ts,domain/,ports/,use-cases/}
├── adapters/{dummy-json,memory,web}/
├── shared/                            # optional, see architecture-modules-and-slices.md
├── hosts/web/index.tsx
└── architecture.test.ts
```

**One slice among flat ones:** the hexagon stays in the slice folder, whose `index.ts` plays the role of the module API.

```text
<unit>/                                               # src/ or src/modules/<module>/
├── get-products/                                     # flat: transaction script
└── quote-price/                                      # hexagonal: rules and two tax providers
    ├── index.ts
    ├── hexagon/
    └── adapters/
```

- **Scope:** choose the smallest unit holding the rules. When several slices share entities or driven ports, use one hexagon for the module; the module is the larger business boundary and the hexagon inside it is the smaller boundary protecting application behavior from technology. Ports and adapters can also be organized per capability, with a hexagon inside one slice; the reference instead uses one hexagon per module and has no feature-slice folders. The hexagon shape provides room for multiple ports, not a requirement to have six. Do not wrap a capability without rules. Driver port, port method, and use case share one verb phrase and intent (`GetProductsPort`, `getProducts`, `GetProducts`); several driver ports can share a provider plus views or buttons named for their purpose, as the bookmark ports share `BookmarksProvider`, `BookmarksView`, and `BookmarkButton`.
- **Inside versus outside** is the only boundary the pattern defines. The `domain`, `ports`, and `use-cases` split is an internal choice shared with BuckPal and devonfw; keep it, but do not add `application/`, `core/`, or `services/` wrappers. Keep the `hexagon/` folder when flattening: the import checks rely on it.
- **Driver versus driven** states who starts the conversation, not which side matters more, and not the direction data flows. Driver ports are inbound ports (API) and driven ports are outbound ports (SPI: service provider interface). Both are adapters: views, HTTP routes, and CLI commands go in `adapters/<implementation>/`, next to databases and API clients. An implementation folder names a technology, a data source, or a mechanism such as in-memory storage.

## Naming

Paths are relative to the folder containing the hexagon. Files carry no `-port` or `-adapter` suffix because the folder already says it; symbols do, because imports lose the folder.

| Element            | File                                                   | Symbol                                                           |
| ------------------ | ------------------------------------------------------ | ---------------------------------------------------------------- |
| Entity             | `hexagon/domain/<entity>.ts`                           | `Product`, `Bookmark`                                            |
| Domain error       | `hexagon/domain/<condition>-error.ts`                  | `ProductCatalogUnavailableError`                                 |
| Driver port        | `hexagon/ports/driver/<verb>-<noun>.ts`                | `GetProductsPort`                                                |
| Driver port method | in the port                                            | `getProducts` (use-case name)                                    |
| Use case           | `hexagon/use-cases/<verb>-<noun>.ts`                   | `GetProducts` (port minus `Port`)                                |
| Driven port        | `hexagon/ports/driven/<role>.ts`                       | `ProductDirectoryPort`, `BookmarkStorePort`                      |
| Port contract test | `hexagon/ports/driven/<role>.contract.ts`              | `testBookmarkStoreContract`                                      |
| Driven adapter     | `adapters/<implementation>/<implementation>-<role>.ts` | `DummyJsonProductDirectoryAdapter`, `MemoryBookmarkStoreAdapter` |
| View               | `adapters/web/<name>-view.tsx`                         | `GetProductsView`, `BookmarksView`                               |
| Provider           | `adapters/web/<name>-provider.tsx`                     | `BookmarksProvider` (supplies shared presentation state)         |
| Other driver UI    | `adapters/web/<name>.tsx`                              | `BookmarkButton`                                                 |
| Test               | Colocated `<name>.test.ts(x)`                          | `get-products.test.ts`                                           |
| Test double        | in the use-case test                                   | `BookmarkStoreDouble`                                            |
| Composition root   | `hosts/<driver>/index.ts(x)`                           | none                                                             |

Ports name a purpose in the application's language, never a technology (`HttpPort`) or a bare entity (`ProductPort`). Do not claim more than the contract gives: `ProductDirectoryPort` is not a general repository. Avoid `Service`, `Manager`, and `Impl`.

## Dependencies

| Part              | May import                                                                                          | Runtime role                                     |
| ----------------- | --------------------------------------------------------------------------------------------------- | ------------------------------------------------ |
| `domain/`         | Other `domain/` files                                                                               | Hold data, validate invariants, name failures    |
| `ports/driver/`   | `domain/` and other driver ports; expose no entity                                                  | Declare an operation a driver can call           |
| `ports/driven/`   | `domain/` and other driven ports                                                                    | Declare a capability the application needs       |
| `use-cases/`      | `domain/`, `ports/`, other use cases                                                                | Implement one driver port, call driven ports     |
| Driven adapters   | The hexagon entry point, their own folder and implementation                                        | Implement a driven port, translate external data |
| Driver adapters   | The hexagon entry point (driver port types, domain errors), own folder, UI code                     | Drive the application, format output             |
| Module `index.ts` | The hexagon entry point, `adapters/`                                                                | Expose use cases, adapters, and views            |
| `hosts/`          | Module or slice entry points; with one flattened hexagon, the hexagon entry point and adapter files | Compose and run                                  |

Import the hexagon through its entry point: the folder, `index`, `index.ts`, and `index.js` forms resolve to the same entry point under the reference architecture test. The hexagon also reads no global that performs I/O or varies between runs: `fetch`, `document`, `localStorage`, `process`, `crypto`.

Dependency direction is a source property. At runtime `GetProducts` calls out to an adapter, but it imports only the port.

## Rules

### Domain

- Entities validate in the constructor and reject invalid values, so an instance is always valid. They keep rules that need no I/O (`product.matches(term)`) and return plain data for drivers (`summarize()`).
- Entities know no framework, storage, table, or JSON shape. TypeScript `readonly` and `private` are compile-time checks, not runtime guarantees; use a private constructor or brand when bypassing validation would cause harm.
- Use an explicit precision and rounding policy for money once the application calculates with it.
- Pass time and randomness in as parameters or driven ports; never read them inside the hexagon.
- Name a failure that drivers must recognize with a domain error (`ProductCatalogUnavailableError`), whatever technology caused it.

### Ports

- One driver port per operation, with one method named after the use case. A driver depends on exactly what it calls.
- Driver ports exchange plain data. Declare the input and output types in the port file and keep them private; consumers derive them with `Parameters` and `ReturnType`. Export one only when derivation hurts readability.
- Driven ports state what the use cases need, not what the provider offers. They exchange domain entities and stay as small as current use cases require.
- Document semantics a type cannot show: ordering, duplicates, unknown identifiers, atomicity, and the domain error a method rejects with.
- Two implementations of one type can still behave differently. Write those semantics once as a contract test beside the driven port, and run it against each real adapter and each double.

### Use cases

- One class or factory per driver port, receiving driven ports by constructor. It coordinates entities and driven ports; invariants stay in `domain/`.
- Application behavior such as search, sort, and the toggle decision lives here, never in the view or the store.
- Validate before the first read or write: `ToggleBookmark` builds the `Bookmark` first, so invalid input changes nothing.
- A read-then-write use case is not safe for concurrent clients. With shared storage, give the driven port an atomic operation or another concurrency strategy.

### Driven adapters

- One adapter implements one driven port for one technology and never imports another adapter.
- Validate external data at the boundary, then construct entities. Treat responses as `unknown`; HTTP errors, timeouts, and malformed payloads reject instead of passing for an empty result.
- Wrap every technology failure in the domain error of the port, keeping the original as `cause`.
- Bound remote calls with a timeout. Inject the technology client (`fetch`, SQL client) so tests control responses without a network.

### Driver adapters

- Views receive driver ports as props and derive their types from them (`Awaited<ReturnType<...>>`). They own presentation state (loading, errors, drawer), format values, and ignore stale responses. They never call a driven port or a driven adapter.
- When several views show the same data, synchronize them in one driver adapter, such as a React context taking the driver ports as props. Synchronization is presentation; the rule stays in the use case.
- A route or command does the same for its transport: parse the request, call the driver port, map the result and domain errors to a status or exit code.

### Hosts

- A host (`startup` in Garrido's guide) is the only code that knows both sides. Per host: 1. build one driven adapter per driven port, 2. inject them into the use cases, 3. pass the use cases to the driver adapters as driver ports, 4. run.
- Use cases that share state must share one adapter instance: two `MemoryBookmarkStoreAdapter` instances would be two bookmark lists.
- Wire by hand; add no dependency injection container or service locator without a present need.

### Failures

Failures are thrown errors or rejected promises: entities throw, adapters reject with a domain error, use cases let them pass, and the driver adapter catches them and shows its own words, never the internal message. If the project already returns result values, use them in every port instead of mixing both.

## Recipe

Build a capability in Garrido de Paz's order:

| Stage | Driver     | Hexagon   | Driven side  | Purpose                                     |
| ----- | ---------- | --------- | ------------ | ------------------------------------------- |
| S1    | test cases | hardcoded | none         | Establish the driver port and test harness  |
| S2    | test cases | real      | test doubles | Finish application behavior without devices |
| S3    | real       | real      | test doubles | Exercise the real driver alone              |
| S4    | test cases | real      | real         | Exercise the driven integration             |
| S5    | real       | real      | real         | Run the assembled application               |

These are stages, not variants to keep in the repository. S2 scenarios stay as regression tests.

| Test scope               | Drives                            | Verifies                                          |
| ------------------------ | --------------------------------- | ------------------------------------------------- |
| `hexagon/use-cases/`     | Real use case, in-memory doubles  | Rules, ordering, empty results, propagated errors |
| `ports/driven/` contract | Every implementation of the port  | Semantics shared by real adapters and doubles     |
| Driven adapters          | Real adapter, controlled response | Mapping, invalid payloads, domain errors          |
| Driver adapters          | Real view, controlled use cases   | Loading, errors, out-of-order responses           |
| `hosts/<driver>/`        | Real composition, stubbed network | Wiring and shared instances                       |
| `architecture.test.ts`   | Source imports                    | Dependency rules                                  |

A contract file imports the test runner, so production code must not import it.

## Grow

- **New driven technology:** implement the existing port in `adapters/<tech>/`, map at that boundary, run the port contract test, test failures, wire it in the host. Use-case tests stay unchanged.
- **New driver:** call the existing driver ports from `adapters/<tech>/` and compose them in `hosts/<driver>/`. Never call a driven port from a driver: that bypasses the use cases.
- **New behavior:** define the driver port, write scenarios with doubles, implement the use case and domain, then connect real adapters.

## Hexagonal versus Clean

Both keep source imports pointing inward, with the inside owning contracts that the outside implements. `architecture-style-selection.md` owns the choice.

| Hexagonal                                           | Clean (`architecture-style-clean.md`)                |
| --------------------------------------------------- | ---------------------------------------------------- |
| `domain/`                                           | `entities/` in an entity slice                       |
| Use case (`GetProducts`)                            | Interactor (`GetProductsInteractor`)                 |
| Driver port (`GetProductsPort`)                     | Input boundary (`UseCaseInputBoundary`)              |
| Returned plain data, formatted by the view          | Output boundary and presenter producing a view model |
| Driven port (`ProductDirectoryPort`)                | Gateway boundary (`ProductEntityGatewayBoundary`)    |
| Driven adapter (`DummyJsonProductDirectoryAdapter`) | Entity gateway plus data source                      |
| `hosts/<driver>`                                    | `hosts/<driver>` plus providers and hooks            |
| Thrown domain errors                                | `Result` values carrying a `DomainError`             |
| Slices are driver ports in one core                 | Slices are folders, each with its layers             |

## Classes or functions

The pattern requires neither. The reference uses classes for entities, use cases, and adapters so that roles, implemented ports, and dependencies are visible; React components stay functions. Choose one style per codebase.

| Concern          | Class                                                                                    | Function                                                                         |
| ---------------- | ---------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| Port conformance | `implements GetProductsPort`                                                             | Factory with return type `GetProductsPort`                                       |
| Dependencies     | Constructor arguments in fields                                                          | Factory arguments in a closure                                                   |
| State            | Private field                                                                            | Closure variable, one store per factory call                                     |
| Validation       | Constructor throws                                                                       | Factory validates; callers must use the factory                                  |
| Substitution     | Inject an instance implementing the port                                                 | Inject an object implementing the same port                                      |
| Trade-off        | Named instances and explicit roles; care with method `this` when a method is handed over | Less class syntax and no `this`; closure state and factory use must remain clear |

```ts
const createGetBookmarks = (bookmarkStore: BookmarkStorePort): GetBookmarksPort => ({
	async getBookmarks() {
		const bookmarks = await bookmarkStore.getBookmarks();

		return bookmarks.map((bookmark) => bookmark.summarize());
	},
});

// Each call creates a separate store; the host calls this once and shares the port.
const createMemoryBookmarkStore = (): BookmarkStorePort => {
	let bookmarks: readonly Bookmark[] = [];

	return {
		async create(bookmark) {
			bookmarks = [...bookmarks.filter((current) => current.id !== bookmark.id), bookmark];
		},
		async getBookmarks() {
			return [...bookmarks];
		},
		async remove(id) {
			bookmarks = bookmarks.filter((bookmark) => bookmark.id !== id);
		},
	};
};
```

## Boundary enforcement

Encode the dependency table in tooling, on top of the module and slice rules of `architecture-modules-and-slices.md`. The reference combines two checks.

**Architecture test** (`src/architecture.test.ts`): it parses production files, collects imports, re-exports, type-only imports, literal dynamic imports, and side-effect imports, and asserts:

1. A host imports only its own files and module entry points. With one flattened hexagon, it imports the hexagon entry point and adapter files instead.
2. A module entry point imports only the hexagon entry point and its adapters.
3. An adapter imports only the hexagon entry point and its own folder: no other adapter, no hexagon internals, no module entry point.
4. `domain/` imports `domain/`; each port side imports `domain/` and itself; `use-cases/` imports `domain/`, `ports/`, and itself.
5. The hexagon imports no package and contains no JSX or `import.meta`.
6. Nothing imports another module, and production code imports no test or contract file.
7. Module specifiers are string literals and `import.meta.glob` is absent, so nothing escapes the scan.
8. The scanned production set contains the expected hexagon entry point (for example `modules/catalog/hexagon/index.ts`), so an empty scan cannot pass.

The reference test proves the forbidden cases in every parser-accepted syntax form (side-effect import, `export * from`, dynamic `import()`, TS `import type`, and `require()`) and proves selected allowed cases, including the folder, `index`, `index.ts`, and `index.js` forms of the hexagon entry point. Adopters prove each rule with a forbidden and an allowed sample per `architecture-modules-and-slices.md`.

**Lint:** `no-restricted-globals` on `**/src/modules/*/hexagon/**/*.{ts,tsx}` rejects `crypto`, `document`, `EventSource`, `fetch`, `globalThis`, `history`, `indexedDB`, `localStorage`, `location`, `navigator`, `process`, `sessionStorage`, `WebSocket`, `window`, and `XMLHttpRequest`. `Date` and `Math.random` need a review or an extra rule. The reference also disables `typescript/require-await` only for in-memory adapters (`**/adapters/memory/*.ts`) and test files, where the port signature forces `async` without an await.

For a flattened project or a single hexagonal slice, change the path patterns in both checks: a lint glob that matches nothing stops applying silently. Only the host rule differs, as stated in rule 1. The checks cover paths, not behavior.

Worked bookmark and catalog modules, contract tests, and host composition: `architecture-style-hexagonal-examples.md`. Load it only when building the first hexagonal module or slice or when a worked example is needed.
