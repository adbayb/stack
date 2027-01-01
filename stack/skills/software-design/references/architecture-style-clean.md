# Architecture Style: Clean Architecture

Layers inside each slice of a rule-heavy module, following the reference implementation (Resources; a TypeScript and React modular monolith: a catalog module, a bookmark module, a web host, and a shared kernel in one package). Entities and use cases stay independent of views, data sources, and frameworks; source imports point inward only. Names and files below are TypeScript and follow the reference, except for the deviations listed under Naming; in another language keep the same roles, suffixes, and layout, and apply that language's casing and module conventions (`code-style.md`). Worked entity and feature slices, entry points, and host composition: `architecture-style-clean-examples.md`. Load it only when building the first Clean Architecture slice or when a worked example is needed.

`architecture-modules-and-slices.md` owns modules, slices, hosts, and how they interact. This file owns the layers inside each slice, the recipe, and the shared kernel. The style applies to a whole module, so its slices share one recipe; other modules can stay flat.

## Structure

**Two modules or more:**

```text
src/
├── hosts/
│   └── web/
│       ├── index.tsx                                  # runtime entry (mounts Main)
│       └── main.tsx                                   # composition root: Main
├── modules/
│   ├── catalog/
│   │   ├── index.ts                                   # module API
│   │   ├── get-products/                              # feature slice: verb phrase
│   │   │   ├── index.ts                               # slice API (the view)
│   │   │   ├── use-cases/get-products-use-case.ts
│   │   │   ├── adapters/
│   │   │   │   ├── get-products-controller.ts
│   │   │   │   ├── get-products-presenter.ts
│   │   │   │   └── get-products-view-model.ts
│   │   │   └── frameworks/react/
│   │   │       ├── get-products-view.tsx
│   │   │       └── use-get-products.ts
│   │   └── product/                                   # entity slice: singular noun
│   │       ├── index.ts                               # outer API (provider, hook, types)
│   │       ├── entities/product-entity.ts             # inner API, imported directly
│   │       ├── adapters/product-entity-gateway.ts
│   │       └── frameworks/
│   │           ├── data-sources/dummy-json-data-source.ts
│   │           └── react/product-entity-gateway-provider.tsx
│   └── bookmark/
│       ├── index.ts
│       ├── toggle-bookmark/                           # feature slice
│       ├── view-bookmarks/                            # feature slice
│       └── bookmark/                                  # entity slice
├── shared/                                            # shared kernel, no root index.ts
│   ├── entities/index.ts                              # Entity, ValueObject, Guard, Result, ...
│   ├── use-cases/index.ts                             # UseCaseInteractor, boundaries, data types
│   ├── adapters/index.ts                              # Controller, Presenter, EntityGateway, ...
│   └── frameworks/
│       ├── data-sources/index.ts                      # NetworkDataSource
│       ├── design-system/index.tsx                    # UI component entry point
│       └── react/index.tsx                            # createDependencyInjection, Hook
└── architecture.test.ts                               # boundaries, recipe, import graph
```

**One module:** drop the `modules/<module>/` level and the module `index.ts`. The host imports slice entry points, relative imports to `shared/` lose one `../`, and lint and test globs lose the same segment while excluding `hosts/` and `shared/`. Update both checks and their fixtures, and assert that the scanned slices and import edges are non-empty: a pattern that matches nothing stops applying silently. The layered `shared/` stays because the recipe's base classes live there; add to it only what a slice uses.

```text
src/
├── get-products/{index.ts,use-cases/,adapters/,frameworks/react/}
├── product/{index.ts,entities/,adapters/,frameworks/{data-sources,react}/}
├── shared/{entities,use-cases,adapters,frameworks}/   # optional, see above
├── hosts/web/{index.tsx,main.tsx}
└── architecture.test.ts
```

Tests sit next to the file they exercise. The kernel serves the Clean Architecture modules: a flat or Hexagonal Architecture neighbor does not have to use it.

## Slice kinds

| Slice kind    | Contains                                                                                  | Entry points                                                                                                                                                                         |
| ------------- | ----------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Feature slice | `use-cases/`, `adapters/`, `frameworks/<driver>/`, `index.ts`; no entities                | `index.ts`: the view; `server.ts`: the route, when there is one                                                                                                                      |
| Entity slice  | `entities/`, `adapters/`, `frameworks/{data-sources,<driver>}/`, `index.ts`; no use cases | `index.ts` for outer code: provider, hook, and types, plus the gateway and data source classes when a host without React builds them; `entities/<entity>-entity.ts` for inner layers |

The entity file is the exception to the one-entry-point rule: `index.ts` exports outer-layer code, so a use case importing it would point outward. A unit with server-only code, such as a route, has a second outer entry point, `server.ts` (Frameworks, under Rules).

## Naming

| Element                 | File                                                      | Symbol                                                        |
| ----------------------- | --------------------------------------------------------- | ------------------------------------------------------------- |
| Use case                | `use-cases/<feature>-use-case.ts`                         | `<Feature>Interactor`                                         |
| Input and output data   | in the use-case file                                      | `<Feature>InputData`, `<Feature>OutputData`                   |
| Controller              | `adapters/<feature>-controller.ts`                        | `<Feature>Controller`                                         |
| Presenter               | `adapters/<feature>-presenter.ts`                         | `<Feature>Presenter`                                          |
| View model              | `adapters/<feature>-view-model.ts`                        | `<Feature>ViewModel`                                          |
| Hook                    | `frameworks/react/use-<feature>.ts`                       | `use<Feature>`                                                |
| View                    | `frameworks/react/<name>.tsx`                             | `GetProductsView`, `BookmarkButton`                           |
| Entity                  | `entities/<entity>-entity.ts`                             | `<Entity>Entity`                                              |
| Entity input            | in the entity file                                        | `<Entity>EntityInput`; private `<Entity>EntityAttributes`     |
| Entity gateway boundary | in the entity file                                        | `<Entity>EntityGatewayBoundary`                               |
| Entity gateway          | `adapters/<entity>-entity-gateway.ts`                     | `<Entity>EntityGateway`                                       |
| Data source boundary    | in the gateway file                                       | `<Entity>DataSourceBoundary`, `<Entity>DataSourceBoundaryDto` |
| Data source             | `frameworks/data-sources/<implementation>-data-source.ts` | `<Implementation>DataSource`                                  |
| Gateway provider        | `frameworks/react/<entity>-entity-gateway-provider.tsx`   | `<Entity>EntityGatewayProvider`, `use<Entity>EntityGateway`   |
| Value object            | `shared/entities/<name>-value-object.ts`                  | `<Name>ValueObject`                                           |
| Route                   | `frameworks/http/<feature>-route.ts`                      | `<Feature>Route`                                              |
| Host                    | `hosts/web/{index.tsx,main.tsx}`; `hosts/http/index.ts`   | `Main`; none                                                  |
| Test                    | Colocated `<name>.test.ts` or `<name>.test.tsx`           | `get-products-controller.test.ts`                             |

Contracts end in `Boundary`. Data crossing a boundary ends in `Data` (use cases), `Dto` (data sources), or `ViewModel` (presenters).

The reference has a web host only: the HTTP driver (`frameworks/http/`, `<Feature>Route`, `server.ts`, `hosts/http/`) extends it here with the same class style.

Deliberate deviations from the reference repository, so names follow `code-style.md`: data source operations are `get`, `getMany`, and `remove` (the reference uses `read`, `readMany`, and `delete`), matching the gateway above them. Data source classes mirror their file name, `DummyJsonDataSource` in `dummy-json-data-source.ts` (the reference adds the entity: `ProductDummyJsonDataSource`, `InMemoryBookmarkDataSource`); add the entity to both names only when one entry point would export two classes with the same name. The reference slice `view-bookmarks` keeps its name in the examples, but name a new query slice `get-<noun>`. In a codebase that already follows the reference names, keep them.

## Dependencies

| Layer                     | May import                                                                                                     | Must not import                                                    |
| ------------------------- | -------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| `entities`                | Own entities, `shared/entities`                                                                                | Every outer layer, packages, I/O globals                           |
| `use-cases`               | Entities, `shared/{entities,use-cases}`                                                                        | Adapters, frameworks, packages, I/O globals                        |
| `adapters`                | Use cases, entities, `shared/{entities,use-cases,adapters}`                                                    | Frameworks, packages, I/O globals                                  |
| `frameworks/data-sources` | Adapter contracts, entities, inner kernel layers, `shared/frameworks/data-sources`                             | React, design system                                               |
| `frameworks/http`         | Every inner layer, its own data sources, `entities/<entity>-entity.ts` of an entity slice in the module        | React, design system, feature slices                               |
| `frameworks/react`        | Every inner layer, its own data sources, every shared entry point, `index.ts` of an entity slice in the module | Data sources of another slice, feature slices, module entry points |

The I/O globals blocked in inner layers are `document`, `fetch`, `globalThis`, `localStorage`, `navigator`, `sessionStorage`, `window`, `WebSocket`, and `XMLHttpRequest`. The kernel follows the same rows; its only package is the `Result` library, wrapped in `shared/entities/result.ts`, and colocated inner-layer tests are exempt from the package ban so they can import the test runner.

Same-layer imports are allowed inside a slice. The reference also lets an entity import a sibling entity contract; here an entity slice imports no other slice (`architecture-modules-and-slices.md` labels that a deliberately stricter deviation). The gateway contract lives beside its entity rather than beside the use cases (as the book diagrams draw it), deliberately: feature slices never import each other, so a contract shared by several use cases needs one common inner owner, as with the repositories of domain-driven design. Runtime calls cross outward only through contracts the inner layer owns: the entity slice owns the gateway boundary, the use case owns its input and output boundaries, the gateway adapter owns the data source boundary.

## Rules

### Slices and hosts

The rules of `architecture-modules-and-slices.md` apply unchanged. Clean Architecture adds:

- An entity slice shares its gateway contract with inner layers and its provider and hook with `frameworks/react`. State changes travel through the gateway's `subscribe`, not between feature slices.
- A React host (`main.tsx`) nests the gateway providers and fills the slots; each provider, not the host, builds its gateway and data source. An HTTP host has no provider, so it builds each gateway over its data source once, and passes it to the routes it mounts.
- Merging two slices that are one capability can loosen CQS on purpose: `toggle-bookmark` checks and toggles.

### Shared kernel

- Organize `shared/` by the same layers as a slice. Import each layer through its own entry point; there is no root `shared/index.ts`, so a use case cannot reach a presenter contract by accident.
- A kernel layer imports only the same or an inner layer. Only `frameworks/` and hosts import `shared/frameworks/*`. The kernel imports no module or host.
- Keep it small and stable, because every change requires coordination with its consumers: when a shared contract changes, check its consumers and their integration. It holds stable shared domain concepts (value objects) plus technical contracts and helpers; this example calls the whole directory the shared kernel, although the shared kernel is a domain-driven design sharing pattern between bounded contexts, not a Clean Architecture concept, and not everything here is domain code. Prefer local code or some duplication until consumers need the same semantics, and do not share a business model across contexts that use it differently; `design-principles.md` owns when to promote code.

### Entities

- Extend `Entity<Attributes>` without a constructor. A static `create` running guards and value objects is the only way to build one; it returns a `Result`. Expose attributes through getters.
- Declare the gateway boundary in the entity file, with only the operations use cases call. `toEntity` is a detail of the gateway and stays out of it.
- Use value objects for identity and for values that carry rules (price). Equality is by identity for entities, by value for value objects.

### Use cases

- Extend `UseCaseInteractor` without a constructor. Take input data, call the gateway, push output data to the presenter with `display`; return nothing.
- Never put entities or formatted text in output data: map entities to plain values.
- Search, filter, and sort rules run here, not in the view. The reference search ignores case and surrounding whitespace and matches title or brand; the default sort preserves source order. Price sorting assumes a single currency in the catalog: the DummyJSON adapter assigns USD to its prices and the presenter formats the currency supplied with each product.
- When the same use case can run again before it settles, present only the latest request, and none after `dispose`.
- Report progress as output data (`{ status: "pending" }`, then `{ status: "settled", ... }`), so the presenter decides what stays displayed meanwhile.
- To keep a view in sync with changes made elsewhere, subscribe through the gateway in `execute` and release in `dispose`. Change notification is use case behavior, not a React helper. The reference in-memory data source invokes listeners synchronously after a change, and those listeners start asynchronous reads that can finish out of order, so the stale-request guard above applies to refreshes too; that synchrony belongs to this implementation, not to entity slices in general.
- When the gateway read fails, present the failure; do not treat it as an empty list.
- When a read-then-write must not interleave, put a `runExclusive(id, action)` operation in the gateway boundary and let the gateway serialize it.

### Adapters

- The controller translates a view request into input data, awaits the use case, and returns nothing. Input pacing such as debounce belongs here. It never calls a gateway or presenter.
- The presenter maps output data to a view model: formatting, and failures to messages with `formatFailure`. Keep it separate from the controller so another output format can plug in.
- The entity gateway extends `EntityGateway` and implements the entity's boundary, mapping DTOs with the protected `toEntity`.

### Frameworks

- `frameworks/` holds `data-sources/` (I/O) and one folder per driver technology: `react/` (anything importing React) and, when an API or command needs the slice, `http/` or `cli/`. Add the folder to the recipe and lint checks with it.
- A route is a class, `<Feature>Route` in `frameworks/http/<feature>-route.ts` of its feature slice, not in the host. Its constructor receives the entity gateway; `execute(request)` parses the request, creates the presenter, interactor, and controller per request because they hold state, and maps the view model to a status. Add a second presenter when the output format differs from the view.
- Export each symbol from the entry point matching who uses it. `index.ts` holds views, providers, and isomorphic code: gateways and data sources built on web standard APIs run in a browser and on a server. `server.ts`, beside it in the slice and in the module and containing re-exports only, holds server-only code: routes, and any data source using a database client or a secret, which must never reach a browser bundle. `hosts/http/` imports both; the server then loads React without using it. Only when the server cannot load React (not installed, or a runtime that rejects client React code), also re-export the gateway and data source from `server.ts` and import nothing else there.
- A data source implements `<Entity>DataSourceBoundary`, usually by extending `NetworkDataSource`, and treats vendor payloads as `unknown`: `toDto` validates, then maps. Validate a list first, then each item, so one malformed item is one failure. Give network calls a timeout (`design-principles.md`); the reference client does not set one.
- The provider builds the gateway and data source once and shares them through `createDependencyInjection`. Swapping the data source changes only the provider.
- The hook only wires gateway, presenter, interactor, and controller, memoized, and returns `{ controller, viewModel }`. The view calls `controller.execute` in an effect and `controller.dispose` in the cleanup of an effect that depends on the controller only.

### Failures

Expected failures are values. Entities, gateways, and data sources return a `Result` whose failure is a `DomainError` with code `invalid` or `unavailable`; use cases forward it in output data; presenters translate its `code` for the user. The technical `message` never reaches the view. Throw only for programming errors, such as a hook used outside its provider.

## Shared kernel contracts (summary)

Full signatures: `architecture-style-clean-examples.md` (Shared kernel contracts). For edits inside an existing slice, these summaries suffice:

- `Entity<Attributes>` and `ValueObject<Value>` own the protected constructors; a static `create` running guards is the only way in and returns a `Result`. Equality is same type, then identity for entities or JSON value for value objects. Freezing covers the wrapper only, so subclasses protect nested values. `Mapper<Input, Output>` is a plain function type.
- `UseCaseInteractor` owns the constructor (entity gateway plus presenter of the output data), an abstract `execute`, and a default `dispose`.
- `Controller` owns its constructor (the use case input boundary); `Presenter` owns its constructor (the view-model change handler) and provides `formatFailure`; `EntityGateway` owns its constructor (the data source boundary) and requires the protected `toEntity` mapper.
- `DataSourceBoundary<Dto, Operation>` picks only the operations a gateway calls (`create`, `remove`, `get`, `getMany`, `subscribe`). `NetworkDataSource` sends an optional Bearer token and a JSON body, treats 204 and 205 as empty success, and turns non-2xx responses, malformed JSON, and rejected fetches into an `unavailable` failure with the cause kept; subclasses implement `toDto` over `unknown`.
- `createDependencyInjection<Gateway>()` creates one React context per call and its hook throws outside the provider; `Hook` returns `{ controller, viewModel }`.

## Recipe

1. Entity slice: entity with its gateway boundary, gateway, data source, then the provider (React) and `index.ts`.
2. Feature slice: use case, controller, presenter, view model, then the hook, view, and `index.ts` (React), or the route and `server.ts` (HTTP).
3. With several modules, export the views, providers, gateways, and data sources that hosts use from `modules/<module>/index.ts`, and the routes from `modules/<module>/server.ts`.
4. Compose them in `hosts/web/main.tsx` with providers and slots, or in `hosts/http/index.ts`.
5. Encode the dependency rules in lint and an architecture test with the first slice (`architecture-style-clean-boundaries.md`), and extend them with each new driver folder or entry point.
6. Test each layer without React or I/O where possible: entity, gateway, data source, interactor (success, failure, out-of-order responses), presenter, controller.

## Classes or functions

The reference uses classes for the recipe's blocks and functions for React code only, so a new driver folder such as `http/` uses classes too. Choose one style per codebase, keep the same slices, layers, and suffixes, and enforce it; a class that a library requires, such as a React error boundary, stays in `frameworks/react`. The comparison is in `architecture-style-clean-examples.md`.

## Resources

Optional background: consult these only when in doubt about a rule above, which takes precedence.

- Reference implementation: https://github.com/adbayb/clean-architecture
- Original article by Robert C. Martin: https://blog.cleancoder.com/uncle-bob/2012/08/13/the-clean-architecture.html
