# Architecture Styles: capability first, then the lightest fit

Architecture answers two separate questions. Answer both, in order:

1. **Where does the code live?** By capability, always. Global `controllers/`, `services/`, and `models/` layers are not an option.
2. **How are the rules protected from technology?** Choose the inner style: flat, hexagonal, or Clean.

Vertical slicing answers the first question; the inner styles answer the second. They are not alternatives to each other: a hexagonal or Clean codebase still has vertical slices. Names below illustrate boundaries; apply the project's conventions (`language-conventions.md`).

## Combine slices with an inner style

| Combination                 | Shape                                                                                           | Use when                                                                |
| --------------------------- | ----------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| Flat slices                 | `<slice>/` holds a transaction script, its UI, and tests                                        | Default                                                                 |
| Hexagon inside one slice    | `<slice>/{hexagon,adapters}/`, wired by the host; neighbors stay flat                           | One capability has real rules and I/O to isolate                        |
| Capabilities in one hexagon | One driver port and use case per capability in a shared `hexagon/`                              | Capabilities of an application or module share entities or driven ports |
| Clean layers in each slice  | `modules/<context>/<slice>/{use-cases,adapters,frameworks}/`, entities in sibling entity slices | A rule-heavy module needs one uniform recipe                            |

UI and logic patterns are a third, smaller choice made inside a slice or driver: transaction script, MVVM, or a domain model (`vertical-slice.md`). They never replace an inner style.

## Choose the inner style

Decide per slice, module, or application, at the smallest scope that shows the signals. Existing code comes first: follow the current style unless the user asks for a change or it causes a present, named problem. For new code, start at the first row and move down only when its signals exist today, not because they might.

| Style                | Choose when                                                                                                                      | Do not choose when                                                                     | Reference               |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- | ----------------------- |
| Flat vertical slices | Default. CRUD, glue, scripts, queries, small transitions; each operation reads as one procedure                                  | The same rule recurs across operations, or rules cannot be tested without real I/O     | `vertical-slice.md`     |
| Hexagonal            | Real application rules plus external technology to isolate: several drivers, a replaceable provider, or rules tested without I/O | Ports would only forward calls, with no rule in between                                | `hexagonal.md`          |
| Clean Architecture   | Rule-heavy module that also needs at least two of the signals below                                                              | One team, one context, one output format: hexagonal gives the same protection for less | `clean-architecture.md` |

Clean signals (at least two, present now):

- Several bounded contexts live in one application and need enforced isolation.
- Several use cases share entities with invariants and must stay in sync.
- Output needs its own layer: several formats, or presentation logic worth testing without the UI.
- Many contributors need one identical, tool-checked recipe for every capability.

### Decide

1. Does any rule go beyond validating, mapping, and storing one request? No: flat slices with transaction scripts, plus MVVM in the slice when view state is the hard part. Stop.
2. Can explicit parameters keep those rules testable, with no second driver or provider? Yes: flat slices with pure functions. Stop.
3. Are at least two Clean signals present? No: hexagonal. Yes: Clean.
4. Still torn between two styles? Take the lighter one; the growth path below keeps the upgrade local.

State the result in one sentence with the deciding signal: "Hexagonal, because pricing rules run from HTTP and a queue consumer."

| Situation                                                                       | Choice                                         |
| ------------------------------------------------------------------------------- | ---------------------------------------------- |
| Admin CRUD over one database                                                    | Flat slices                                    |
| Catalog page with in-memory search and bookmarks                                | Flat slices                                    |
| Multi-step form with drafts, undo, and cross-field state, saved by one API      | Flat slice with MVVM inside                    |
| Flat application where only `quote-price/` has rules and two providers          | Hexagon inside that slice; the rest stays flat |
| Pricing engine called by HTTP and a queue, with two tax providers               | Hexagonal                                      |
| CLI whose rules must run in tests without the file system                       | Hexagonal, or flat if one parameter is enough  |
| Back office with billing, claims, and contracts, several teams, web and exports | Clean modules; keep light modules flat         |
| "We may change the database one day"                                            | Not a signal: stay flat, keep I/O at the edge  |

## Compare

The three reference repositories implement a similar catalog, so their structures compare directly.

|                              | Flat vertical slices              | Hexagonal                                    | Clean Architecture                                                      |
| ---------------------------- | --------------------------------- | -------------------------------------------- | ----------------------------------------------------------------------- |
| Top-level folders            | `<verb>-<noun>/`, `host/`         | `hexagon/`, `adapters/`, `hosts/`            | `modules/<context>/<slice>/`, `shared/`, `hosts/`                       |
| Main boundary                | Between capabilities              | Inside versus outside                        | Between modules, slices, and layers                                     |
| Files to add a query with UI | 3: function, view, entry point    | 2 in the hexagon, plus the view              | 7: use case, controller, presenter, view model, hook, view, entry point |
| Files to add a data provider | Usually 0: inline or thin wrapper | 2: driven port and adapter                   | 5: entity, gateway, data source, provider, entry point                  |
| Output                       | Returned value                    | Returned plain data, formatted by the driver | Pushed to a presenter, consumed as a view model                         |
| Test without I/O             | Pure functions                    | Use cases with driven doubles                | Every inner layer                                                       |
| Main risk                    | Rules duplicated across slices    | Ports without a purpose                      | Ceremony without rules to protect                                       |

## Rules for every style

- Name feature slices with a verb phrase (`refund-order/`, `get-products/`), directly under `src/` or under their module. No `features/` container: it adds a level without meaning.
- Use modules only when bounded contexts differ in language, change cadence, or ownership. Modules may choose different styles. Inside a flat module one slice may become hexagonal alone; a Clean module applies its recipe to every slice.
- In layered styles, source imports point inward and outer code implements inner-owned contracts. Flat slices need no artificial layers; keep their I/O explicit.
- Reach a slice, hexagon, or module through its entry point, never its internals. Clean's inner layers have one exception, described in its reference.
- In TypeScript/JavaScript, an entry point is a barrel (`index.ts` or `index.js`) containing only re-exports, including type-only ones: no local declarations or executable code. Keep wiring in the composition root. In other languages, use the idiomatic module and export conventions.
- Compose slices and modules in one outer place (`host/` in flat slices, `hosts/<driver>/` in hexagonal and Clean); keep business rules out of it.
- Share late: duplicate small contracts until the sharing threshold (`cohesion-coupling.md`) is met.

## Grow or shrink

- Flat to hexagonal: move rules into `domain/` and `use-cases/`, name a driven port for each I/O need, move the I/O code into adapters, and keep the public entry point.
- Hexagonal to Clean: split contexts into modules first, then entities into entity slices, then add presenters where output needs them.
- Upgrade one slice or module at a time, with its behavior covered by tests first.
- Shrink too: when ports or layers only forward calls, inline them.

## What not to do

- Do not rely on convention alone for boundaries: encode them in lint, package tooling, or an architecture test. In TypeScript/JavaScript, use restricted-import rules and `package.json` `exports` where appropriate; elsewhere use the ecosystem's equivalent.
- Do not lump all infrastructure in one tree (`infra/` with web controllers next to database repositories) without import checks: outer code can then call other outer code around the domain (Périphérique antipattern). Group by adapter and keep every crossing behind a port.
- Do not share a database-shaped type across slices. Map at each boundary.
- Do not mix two inner styles inside one slice, or add layers to satisfy a diagram.
- Do not add an event bus, CQRS, or a microservice split until a slice outgrows in-process calls (Gall's Law: evolve from a working simple system).
