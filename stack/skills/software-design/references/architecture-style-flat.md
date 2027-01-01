# Architecture Style: Flat

The default inner style: a slice is one folder of plain files, without layers or ports. It follows the reference implementation (Resources; a TypeScript and React catalog: browse products, toggle bookmarks, list bookmarks). Names and files below are TypeScript; apply the target language's conventions (`code-style.md`).

`architecture-modules-and-slices.md` owns where slices live and how they interact, with or without modules. This file owns what a flat slice contains and which pattern it uses.

Whether flat fits is decided in `architecture-style-selection.md` (its Compare table also names the trade-off: cross-cutting changes can span slices).

## Structure

`<unit>` is `src/modules/<module>/`, or `src/` when there is one module.

```text
<unit>/
├── get-products/                    # query with UI
│   ├── get-products.ts              # behavior: one function
│   ├── get-products-view.tsx        # UI, owns its local view state
│   ├── get-products.test.ts
│   └── index.ts                     # exports the view only
├── cancel-order/                    # backend command
│   ├── cancel-order.ts
│   ├── cancel-order-handler.ts      # HTTP translation, mounted by hosts/http
│   ├── cancel-order.test.ts
│   └── index.ts
├── refund-order/                    # functional core: one hard rule
│   ├── decide-refund.ts             # functional core: the rule, pure
│   ├── refund-order.ts              # imperative shell: loads, calls the core, stores
│   ├── decide-refund.test.ts
│   ├── refund-order.test.ts
│   └── index.ts
├── request-leave/                   # MVVM: hard view state
│   ├── request-leave.ts             # model: behavior and rules
│   ├── request-leave-view-model.ts  # view state and transitions, pure
│   ├── use-request-leave.ts         # binds the view model to React
│   ├── request-leave-view.tsx
│   ├── request-leave-view-model.test.ts
│   └── index.ts
└── bookmark/                        # entity slice
    ├── bookmark.ts                  # model
    ├── bookmark-store.ts            # state shared by the feature slices
    └── index.ts
```

A slice holds only the files its capability needs.

## Naming

| Element           | Form                                                                                                                             | Example                                               |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------- |
| Behavior          | Slice name, as file and function; this procedure is the handler in a UI slice, and the imperative shell around a functional core | `toggle-bookmark.ts`, `toggleBookmark`, `refundOrder` |
| Input             | function name + `Input`                                                                                                          | `ToggleBookmarkInput`                                 |
| View              | slice name + `View`, or its UI role                                                                                              | `GetProductsView`, `ToggleBookmarkButton`             |
| Transport handler | Slice name + `Handler`, only for a separate transport adapter                                                                    | `cancelOrderHandler`                                  |
| Functional core   | `<verb>-<noun>.ts`, the verb naming what it returns                                                                              | `decideRefund`, `calculateShippingCost`               |
| Pipeline step     | `is<Condition>` to select, `to<Result>` to convert                                                                               | `isSellable`, `toProduct`                             |
| View model        | slice name + `-view-model`                                                                                                       | `request-leave-view-model.ts`                         |
| View model hook   | `use-<slice>.ts`, `use<Slice>`                                                                                                   | `use-request-leave.ts`, `useRequestLeave`             |
| Store             | `<entity>-store.ts`, factory `create<Entity>Store`                                                                               | `createBookmarkStore`                                 |
| Model             | `<entity>.ts` in the entity slice                                                                                                | `Product`, `Bookmark`                                 |
| Failure           | In the behavior file, `<Condition>Error`                                                                                         | `ProductCatalogUnavailableError`                      |
| Test              | Colocated `<name>.test.ts(x)`                                                                                                    | `get-products.test.ts`                                |

## Rules

- Prefer pure functions for queries and rules: explicit input, returned output, no mutation of the input. Keep I/O at the slice edge and pass it as a parameter when a test needs to replace it.
- Use functions by default. Use a class only for stateful collaborators, lifecycle management, invariants that need encapsulation, or multiple interchangeable implementations behind a contract.
- Add no repository, service, port, adapter, event bus, or dependency injection layer: without a replaceable provider or a second driver they are indirection only. When one is really needed, the slice has outgrown the flat style.
- State used by one slice stays in it. State used by several feature slices lives in the store of their entity slice; the host creates the store and passes it in.
- The view renders and forwards; it contains no rule. In a UI slice, the handler is the behavior procedure itself (`getProducts`, `toggleBookmark`); a slice called through HTTP, a queue, or a command line also has a transport handler (`<slice>-handler.ts`), which translates the transport (request, status code) and calls the behavior. It maps every outcome the behavior can produce, including missing, refused, and failed, to its own status. Add it for every new route, even when existing routes mount the behavior directly and return its raw result.
- View, handler, model, and store are roles inside a slice, not mandatory layers. A slice `index.ts` is a public boundary, not a layer every request must cross.
- For an async query view without MVVM, the effect cleanup suppresses updates after supersession or unmount, loading resets when the query or sort changes, and a typed slice error maps to user copy with a generic fallback. Define the render precedence among error, loading, empty, and results instead of leaving it incidental; the reference catalog view shows a loading state while pending, then the error, then the empty state, then results. Tests either inject a handler fake or stub the platform call and restore it afterwards.

## Choose the pattern

Ask what is hard in the slice. The first four patterns organize behavior; MVVM organizes UI state and combines with any of them.

| What is hard                                | Pattern            | Typical slices                                                         | Move on when                                                                             |
| ------------------------------------------- | ------------------ | ---------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| Nothing, or the order of the steps          | Transaction script | CRUD, endpoints, jobs, commands, queries                               | One step becomes a hard rule: functional core                                            |
| One decision or calculation with many cases | Functional core    | Refund amount, eligibility, shipping cost                              | Other operations need the same rule: domain model                                        |
| Rules that several operations must respect  | Domain model       | Order lifecycle, booking conflicts, quotas                             | Rules also need isolation from I/O or several drivers: `architecture-style-hexagonal.md` |
| Volume, or a chain of transformations       | Pipeline           | File imports, exports, synchronizations                                | Steps need their own scaling or restart: a queue or job tool                             |
| View state                                  | MVVM               | Multi-step or cross-field forms, drafts, undo, editors, bulk selection | The complexity turns out to be business rules: domain model                              |

A project mixes them freely: each slice takes the pattern it needs. A view with a few `useState` calls, a filter, or an open drawer needs no MVVM.

Worked code for each pattern sits under its name in `architecture-style-flat-examples.md`. Load it only when building the first slice of that pattern or when a worked example is needed.

## Transaction script

One procedure handles one request from start to end.

- Name the procedure after the slice. Validate the input, load data, calculate, store, and return, in that order and in one readable function.
- Call the database or API directly or through a thin wrapper. Pass that call as a parameter when a test must replace it.
- Direct I/O still needs boundary validation: treat the response as `unknown`, validate and map it before use, bound the call with a timeout, and raise one named slice error with the original failure as `cause` instead of returning an empty result on failure. The reference catalog handler does this without a repository, port, or service layer, and takes the fetch-like call as an optional parameter defaulted to the platform implementation (`get = globalThis.fetch`) at the handler edge, so production callers pass nothing and tests inject a fake.
- Extract a shared subtask as a helper function in the same slice, not as a service layer.
- The pattern alone does not make a multi-step write atomic: open a database transaction when the steps must succeed together.

## Functional core

Purpose: isolate the hard rule of one procedure from its I/O, so every case is tested without doubles. It is the lightweight alternative to Hexagonal Architecture for a single procedure: the same protection of the rule, with a function call instead of ports and adapters. The trade-off is scope: it isolates one rule, while the procedure around it still depends on its I/O. Move to Hexagonal Architecture when the whole procedure must run without real I/O, or when several drivers or providers need it.

Two functions in the same slice: the **functional core** is a pure function that decides or calculates, and the **imperative shell** is the procedure around it that loads, calls the core, and stores. Only the core is pure; the shell calls it, never the reverse.

- The core receives everything it needs as plain values, the current time included, and returns its result as data: a decision, an amount, a ranking. It performs nothing.
- Name the core for what it returns (`decideRefund`, `calculateShippingCost`, `rankOffers`) and the shell for the capability (`refundOrder`), so the names show which one acts.
- The shell does the I/O and contains no branch of the rule; it only acts on the result it receives.
- Test each case on the core without doubles, then the shell once per outcome.

## Domain model

When cancelling, shipping, and editing an order all check its status, give the rule one owner: pure functions or a class in the entity slice. Each feature slice stays a short procedure that loads, asks the model, and stores.

The model knows no database, framework, or JSON shape. Test it without any setup.

## Pipeline

Data flows through small steps, each reading the output of the previous one. Use it when the data does not fit in memory, or when a script turns into a list of transformations. For a few in-memory items, chained array methods are enough.

- Keep each step a pure function with one input and one output; keep I/O at the two ends: the source reads, the sink writes.
- Connect the steps with array methods inside one loop over batches, so the chain reads as the pipeline. Do not use generators.
- Keep one batch in memory at a time. Prefer a source that already delivers batches (API pages, a database cursor); for a file or another continuous source, use platform streams (`pipeThrough` with a `TransformStream`) to group items.
- Decide what an invalid item does. Here it is reported and the others continue; when the import must be all or nothing, use one transaction instead.
- Make the write idempotent, such as an upsert by key, so a failed run can start again.

## MVVM

The reference repository has no MVVM slice; these rules are this skill's own.

- **Model:** the slice's behavior and rules, here a transaction script. It knows no view state.
- **View model:** the view state, its transitions, and the values the view displays. It is pure: data access arrives as a parameter of the binding, and rules come from the model. Test it without rendering.
- **View:** renders the view model and forwards user actions. No decisions.
- In React, one pure function per transition, one function deriving the displayed values, and a thin hook holding the state with `useState` are enough: no `useReducer`, observable library, or base class. The hook returns the view model and named operations (`update`, `undo`, `submit`).
- It also fits the web adapters that drive a hexagon (`architecture-style-hexagonal.md`). In Clean Architecture, the presenter already produces a view model: do not add a second one for output formatting.

## Other patterns

These come up often but need no pattern of their own in a flat slice:

| Pattern                 | Use instead                                                                                                                              |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| MVC                     | The handler or view with its behavior already splits these roles; keep a framework's own MVC conventions                                 |
| MVP                     | MVVM in a flat slice; Clean Architecture has presenters                                                                                  |
| Active Record           | Follow the framework when it is built on it, with rules shared by operations on the record; do not add it otherwise                      |
| State machine           | A union of statuses with guarded transitions, in the domain model or the view model; a library only when nested or parallel states exist |
| CQRS                    | Queries and commands are already separate slices; a separate read model needs a measured problem                                         |
| Saga or workflow engine | Idempotency and recovery rules of `design-principles.md` and `design-api-surface.md`; an engine only when steps must survive restarts    |

## Grow

Change only the slice that hurts; its neighbors and the host keep using the same `index.ts`.

| Signal inside the slice                                     | Change                                                                                                 |
| ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| One procedure is long but has one flow                      | Extract private helper functions in the same folder                                                    |
| One decision or calculation hides the flow of the procedure | Functional core in the same slice                                                                      |
| Input volume or transformations dominate                    | Pipeline                                                                                               |
| The same rule recurs across operations                      | Domain model in the entity slice                                                                       |
| View state is the hard part                                 | MVVM                                                                                                   |
| I/O must be replaceable, or several drivers call the rules  | Put a hexagon inside the slice, or the module when slices share it (`architecture-style-hexagonal.md`) |
| At least two Clean Architecture signals are present         | Apply `architecture-style-clean.md` to the module                                                      |

## Resources

Optional background: consult these only when in doubt about a rule above, which takes precedence.

- Reference implementation: https://github.com/adbayb/vertical-slice-architecture
- Transaction script: https://martinfowler.com/eaaCatalog/transactionScript.html
- Domain model: https://martinfowler.com/eaaCatalog/domainModel.html
- Functional core: https://www.destroyallsoftware.com/screencasts/catalog/functional-core-imperative-shell
- Pipes and filters: https://www.enterpriseintegrationpatterns.com/patterns/messaging/PipesAndFilters.html
- MVVM: https://learn.microsoft.com/en-us/dotnet/architecture/maui/mvvm
