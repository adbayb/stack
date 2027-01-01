# Architecture Style: Clean

Layers inside each slice of a rule-heavy module, following the reference implementation (Resources; a TypeScript and React modular monolith: a catalog module, a bookmark module, a web host, and a shared kernel in one package). Entities and use cases stay independent of views, data sources, and frameworks; source imports point inward only. Names and files below are TypeScript and follow the reference, except for the deviations listed under Naming; in another language keep the same roles, suffixes, and layout, and apply that language's casing and module conventions (`code-style.md`). Worked entity and feature slices, entry points, and host composition: `architecture-style-clean-examples.md`. Load it only when building the first Clean slice or when a worked example is needed. This reference is exempt from the line budget: keep it exhaustive.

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

Tests sit next to the file they exercise. The kernel serves the Clean modules: a flat or hexagonal neighbor does not have to use it.

## Slice kinds

| Slice kind    | Contains                                                                               | Entry points                                                              |
| ------------- | -------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| Feature slice | `use-cases/`, `adapters/`, `frameworks/react/`, `index.ts`; no entities                | `index.ts`: the view                                                      |
| Entity slice  | `entities/`, `adapters/`, `frameworks/{data-sources,react}/`, `index.ts`; no use cases | `index.ts` for React code, `entities/<entity>-entity.ts` for inner layers |

The second entry point of an entity slice is the one exception to the entry point rule: `index.ts` exports a React provider, so a use case importing it would depend on React.

## Naming

| Element                 | File                                                    | Symbol                                                        |
| ----------------------- | ------------------------------------------------------- | ------------------------------------------------------------- |
| Use case                | `use-cases/<feature>-use-case.ts`                       | `<Feature>Interactor`                                         |
| Input and output data   | in the use-case file                                    | `<Feature>InputData`, `<Feature>OutputData`                   |
| Controller              | `adapters/<feature>-controller.ts`                      | `<Feature>Controller`                                         |
| Presenter               | `adapters/<feature>-presenter.ts`                       | `<Feature>Presenter`                                          |
| View model              | `adapters/<feature>-view-model.ts`                      | `<Feature>ViewModel`                                          |
| Hook                    | `frameworks/react/use-<feature>.ts`                     | `use<Feature>`                                                |
| View                    | `frameworks/react/<name>.tsx`                           | `GetProductsView`, `BookmarkButton`                           |
| Entity                  | `entities/<entity>-entity.ts`                           | `<Entity>Entity`                                              |
| Entity input            | in the entity file                                      | `<Entity>EntityInput`; private `<Entity>EntityAttributes`     |
| Entity gateway boundary | in the entity file                                      | `<Entity>EntityGatewayBoundary`                               |
| Entity gateway          | `adapters/<entity>-entity-gateway.ts`                   | `<Entity>EntityGateway`                                       |
| Data source boundary    | in the gateway file                                     | `<Entity>DataSourceBoundary`, `<Entity>DataSourceBoundaryDto` |
| Data source             | `frameworks/data-sources/<tech>-...-data-source.ts`     | `ProductDummyJsonDataSource`, `InMemoryBookmarkDataSource`    |
| Gateway provider        | `frameworks/react/<entity>-entity-gateway-provider.tsx` | `<Entity>EntityGatewayProvider`, `use<Entity>EntityGateway`   |
| Value object            | `shared/entities/<name>-value-object.ts`                | `<Name>ValueObject`                                           |
| Host                    | `hosts/<driver>/main.tsx`                               | `Main`                                                        |
| Test                    | Colocated `<name>.test.ts` or `<name>.test.tsx`         | `get-products-controller.test.ts`                             |

Contracts end in `Boundary`. Data crossing a boundary ends in `Data` (use cases), `Dto` (data sources), or `ViewModel` (presenters).

Deliberate deviations from the reference repository, so names follow `code-style.md`: data source operations are `get`, `getMany`, and `remove` (the reference uses `read`, `readMany`, and `delete`), matching the gateway above them. The reference slice `view-bookmarks` keeps its name in the examples, but name a new query slice `get-<noun>`. In a codebase that already follows the reference names, keep them.

## Dependencies

| Layer                     | May import                                                                                                     | Must not import                                                    |
| ------------------------- | -------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| `entities`                | Own entities, `shared/entities`                                                                                | Every outer layer, packages, I/O globals                           |
| `use-cases`               | Entities, `shared/{entities,use-cases}`                                                                        | Adapters, frameworks, packages, I/O globals                        |
| `adapters`                | Use cases, entities, `shared/{entities,use-cases,adapters}`                                                    | Frameworks, packages, I/O globals                                  |
| `frameworks/data-sources` | Adapter contracts, entities, inner kernel layers, `shared/frameworks/data-sources`                             | React, design system                                               |
| `frameworks/react`        | Every inner layer, its own data sources, every shared entry point, `index.ts` of an entity slice in the module | Data sources of another slice, feature slices, module entry points |

The I/O globals blocked in inner layers are `document`, `fetch`, `globalThis`, `localStorage`, `navigator`, `sessionStorage`, `window`, `WebSocket`, and `XMLHttpRequest`. The kernel follows the same rows; its only package is the `Result` library, wrapped in `shared/entities/result.ts`, and colocated inner-layer tests are exempt from the package ban so they can import the test runner.

Same-layer imports are allowed inside a slice. The reference also lets an entity import a sibling entity contract; here an entity slice imports no other slice (`architecture-modules-and-slices.md` labels that a deliberately stricter deviation). The gateway contract lives beside its entity rather than beside the use cases (as the book diagrams draw it), deliberately: feature slices never import each other, so a contract shared by several use cases needs one common inner owner, as with the repositories of domain-driven design. Runtime calls cross outward only through contracts the inner layer owns: the entity slice owns the gateway boundary, the use case owns its input and output boundaries, the gateway adapter owns the data source boundary.

## Rules

### Slices and hosts

The rules of `architecture-modules-and-slices.md` apply unchanged. Clean adds:

- An entity slice shares its gateway contract with inner layers and its provider and hook with `frameworks/react`. State changes travel through the gateway's `subscribe`, not between feature slices.
- `hosts/<driver>/main.tsx` nests the gateway providers and fills the slots. Each provider, not the host, builds its gateway and data source, so this style's adapters are created inside the module that owns them.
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

- Only `react/` (anything importing React) and `data-sources/` (I/O) exist under `frameworks/`. Rename the UI folder for another UI technology; keep the grouping by role.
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

1. Entity slice: entity with its gateway boundary, gateway, data source, provider, `index.ts`.
2. Feature slice: use case, controller, presenter, view model, hook, view, `index.ts`.
3. With several modules, export the views and providers from `modules/<module>/index.ts`.
4. Compose them in `hosts/<driver>/main.tsx` with providers and slots.
5. Test each layer without React or I/O where possible: entity, gateway, data source, interactor (success, failure, out-of-order responses), presenter, controller.

## Classes or functions

Clean Architecture requires neither. The reference uses classes because roles, dependencies, and invariants are then declared and checkable; React code stays functional.

| Concern      | Class                                                                                         | Function                                          |
| ------------ | --------------------------------------------------------------------------------------------- | ------------------------------------------------- |
| Dependencies | Fixed by the base class constructor                                                           | `create<Name>` factory typed by a `*Factory` type |
| Invariants   | Protected constructor: `create` is the only way in                                            | A literal of the same shape passes the type check |
| Identity     | Nominal (`instanceof`)                                                                        | Structural                                        |
| State        | Private field                                                                                 | Closure variable                                  |
| Cost         | Type arguments, `this` binding                                                                | Factory helpers per kind of block                 |
| `this`       | Methods must not be detached from their instance; use an arrow property when handing one over | No `this` binding needed                          |

A functional style suits a React product codebase where blocks rarely hold state. Choose one style per codebase, keep the same slices, layers, and suffixes, and enforce it. Classes remain mandatory when a library requires one, such as a custom React error boundary; keep such a class in `frameworks/react`.

## Boundary enforcement

Encode the rules in tooling, on top of the module and slice rules of `architecture-modules-and-slices.md`. The reference combines two checks.

**Lint:** `eslint-plugin-boundaries` through Oxlint, rule `boundaries/dependencies` with `default: "allow"` and `checkInternals: true`.

- Elements (`partialMatch: false`): `slice` = `src/modules/*/*` (captures `module`, `slice`), `module` = `src/modules/*`, `shared-framework` = `src/shared/frameworks/*`, `shared` = `src/shared/*`, `host` = `src/hosts/*`, in that order.
- File categories: `entities`, `use-cases`, `adapters`, `frameworks` = `src/{modules/*/*,shared}/<category>/**/*`, so the kernel follows the same layer rules, plus `data-sources` and `react` inside `frameworks`.
- Forbidden: anything to a host; `shared` or `shared-framework` to modules and slices; module or slice to another module; host to a slice or to module internals; any non-`index` file of a shared entry point; inner layers and `shared` to `shared-framework`; a slice to sibling internals except `entities/*-entity.ts`; inner layers to any slice `index.ts`; `frameworks/react` to sibling data sources and module entry points; data sources to the design system; every outward layer import.
- `no-restricted-imports` blocks every package in `entities`, `use-cases`, and `adapters`, kernel included (except the wrapped `Result` in `shared/entities/result.ts` and colocated inner-layer tests, which import the runner), and React in `frameworks/data-sources`. `no-restricted-globals` blocks the I/O globals listed under Dependencies in the same inner layers.

**Architecture test** (`src/architecture.test.ts`), covering what path rules cannot express:

1. Lint rules proven on probe files: each case writes an import in a fixture tree, runs `oxlint -f json`, and expects a violation or none.
2. Slice recipe: required files exist; lint labels both slice kinds `slice` and cannot tell a feature slice from an entity slice by path, so the test classifies a feature slice by the presence of its `use-cases/` folder; blocks contain `extends UseCaseInteractor<`, `extends Controller<`, `extends Presenter<`, `extends Entity<`, or `extends EntityGateway<` and no `constructor(`, and non-test files in `adapters/` and `use-cases/` without a class are rejected (view-model type files excepted); entities have `public static create(`; gateways and data sources implement their boundary; a slice holds only the four layer folders; `frameworks/` holds only `react` and `data-sources`; feature slices never import each other.
3. Import graph rules over real sources, each with one valid and one invalid sample proving that the rule detects a violation.

| Probe                                             | Forbidden |
| ------------------------------------------------- | --------- |
| entity to adapter (type-only)                     | yes       |
| use case to framework                             | yes       |
| adapter to entity, framework to adapter           | no        |
| use case to sibling `entities/<entity>-entity.ts` | no        |
| use case to sibling `index.ts` or other internals | yes       |
| React file to sibling entity slice `index.ts`     | no        |
| React file to sibling data source                 | yes       |
| React file to its own data source                 | no        |
| React file to a module `index.ts`                 | yes       |
| data source to design system                      | yes       |
| file to its own slice `index.ts`                  | yes       |
| module to another module, API or internals        | yes       |
| host to module `index.ts`                         | no        |
| host to slice (dynamic import)                    | yes       |
| use case to `shared/use-cases`                    | no        |
| use case to `shared/adapters`                     | yes       |
| use case to `shared/use-cases/<private file>`     | yes       |
| entity or adapter to `shared/frameworks/*`        | yes       |
| framework or host to `shared/frameworks/*`        | no        |
| shared to module, module to host                  | yes       |

Limits: lint checks direct imports only. It does not follow barrels, computed dynamic paths, or other framework packages. Alternatives: Sheriff, dependency-cruiser, Fallow, ArchUnitTS, `no-restricted-imports`, `eslint-plugin-import-x`, differing in whether they check exports and barrels, dependency graphs and cycles, zones, test-defined rules, or path restrictions. When choosing one, record which of those it checks, and tailor it for aliases, relative paths, type-only imports, and dynamic imports.

## Resources

Optional background: consult these only when in doubt about a rule above, which takes precedence.

- Reference implementation: https://github.com/adbayb/clean-architecture
- Original article by Robert C. Martin: https://blog.cleancoder.com/uncle-bob/2012/08/13/the-clean-architecture.html
- Lint plugin: https://github.com/javierbrea/eslint-plugin-boundaries
