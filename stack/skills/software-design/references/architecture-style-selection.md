# Architecture Style: Selection

Architecture answers three separate questions. Answer them in order:

1. **Which modules exist?** A module is a business area with its own language, data, or owner. With one identified module, there is no `modules/` folder.
2. **Which slices exist?** A slice is one capability, or one entity that several capabilities share. Every project has slices.
3. **How is each module or slice built inside?** Choose its inner style: flat, Hexagonal Architecture, or Clean Architecture.

Modules and slices organize code; inner styles protect rules from technology. They are not alternatives: the first two answers follow the same rules whatever the third one is, and each module or slice can pick its own style. `architecture-modules-and-slices.md` owns questions 1 and 2; this file owns question 3. Names below illustrate boundaries; apply the project's conventions (`code-style.md`).

## One skeleton for every style

`<unit>` is `src/modules/<module>/` with several modules, and `src/` with a single one. Hosts are always in `src/hosts/<driver>/`.

| Inner style            | Applies to     | Shape                                                      | Reference                         |
| ---------------------- | -------------- | ---------------------------------------------------------- | --------------------------------- |
| Flat                   | One slice      | `<unit>/<slice>/`                                          | `architecture-style-flat.md`      |
| Hexagonal Architecture | A whole module | `<unit>/{hexagon,adapters}/`; a slice is a driver port     | `architecture-style-hexagonal.md` |
| Hexagonal Architecture | One slice      | `<unit>/<slice>/{hexagon,adapters}/`; neighbors stay flat  | `architecture-style-hexagonal.md` |
| Clean Architecture     | A whole module | `<unit>/<slice>/{entities,use-cases,adapters,frameworks}/` | `architecture-style-clean.md`     |

Mixed styles are normal: a flat `catalog` module can sit next to a Hexagonal Architecture `pricing` module. The host sees only entry points, so a style change stays inside its unit. The one exception is a flattened Hexagonal Architecture module, whose host also imports the adapter files.

## Choose the inner style

Decide per slice or module, at the smallest scope that shows the signals. Existing code comes first: follow the current style unless the user asks for a change or it causes a present, named problem. For new code, start at the first row and move down only when its signals exist today, not because they might. A project whose modules mostly show the Hexagonal Architecture signals can declare Hexagonal Architecture as its default in its repo rules; units whose ports would only forward calls still stay flat.

| Style                  | Choose when                                                                                                                      | Do not choose when                                                                        |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| Flat                   | Default. CRUD, glue, scripts, queries, small transitions; each operation reads as one procedure                                  | The rules cannot be tested without real I/O, or several drivers or providers need them    |
| Hexagonal Architecture | Real application rules plus external technology to isolate: several drivers, a replaceable provider, or rules tested without I/O | Ports would only forward calls, with no rule in between                                   |
| Clean Architecture     | Rule-heavy module that also needs at least two of the signals below                                                              | One team and one output format: Hexagonal Architecture gives the same protection for less |

Clean Architecture signals (at least two, present now):

- Several use cases share entities with invariants and must stay in sync.
- Output needs its own layer: several formats, or presentation logic worth testing without the UI.
- Many contributors need one identical, tool-checked recipe for every capability.

The number of modules is not a signal for any style: it answers question 1 only.

### Decide

1. Does any rule go beyond validating, mapping, and storing one request? No: flat. Stop.
2. Can a pure function or a small domain model hold those rules, with I/O passed as parameters and no second driver or provider? Yes: flat. Stop.
3. Are at least two Clean Architecture signals present? No: Hexagonal Architecture. Yes: Clean Architecture.
4. Still torn between two styles? Take the lighter one; the growth path below keeps the upgrade local.

In a flat slice, then choose the pattern in `architecture-style-flat.md`: transaction script by default, functional core for one hard decision or calculation, domain model for shared rules, pipeline for volume, MVVM for hard view state.

State the result in one sentence with the deciding signal: "One module, so no `modules/`; Hexagonal Architecture, because pricing rules run from HTTP and a queue consumer."

| Situation                                                                     | Modules                          | Inner style                                                                                      |
| ----------------------------------------------------------------------------- | -------------------------------- | ------------------------------------------------------------------------------------------------ |
| Admin CRUD over one database                                                  | One: flattened                   | Flat, transaction scripts                                                                        |
| Shop with a catalog and bookmarks, each with its own data                     | `catalog`, `bookmark`            | Flat in both                                                                                     |
| Multi-step form with drafts and undo, saved by one API                        | One: flattened                   | Flat, MVVM                                                                                       |
| Mostly CRUD application where only `quote-price/` has rules and two providers | One: flattened                   | Hexagonal Architecture in that slice, flat elsewhere                                             |
| Pricing engine called by HTTP and a queue, with two tax providers             | One: flattened                   | Hexagonal Architecture                                                                           |
| Back office with several teams, web and exports                               | `billing`, `claims`, `contracts` | Clean Architecture for `claims` (rules, two outputs, many contributors), flat for the light ones |
| "We may change the database one day"                                          | No signal                        | No signal: stay flat, keep I/O at the edge                                                       |

## Compare

The three reference repositories implement a similar catalog with the same `catalog` and `bookmark` modules, so their inner structures compare directly. Counts exclude tests and entry points. Layered architecture answers which technical role owns code (controllers, services, repositories) and can still be combined with modules and slices; Onion Architecture organizes layers with dependencies pointing toward the domain. Hexagonal Architecture leaves the hexagon internal structure open where Clean Architecture prescribes its roles, although either can support domain-driven design without requiring it. A self-contained system (SCS) is a separately operated system owning its UI, logic, and data; a slice is not automatically one.

|                              | Flat                                                              | Hexagonal Architecture                       | Clean Architecture                                         |
| ---------------------------- | ----------------------------------------------------------------- | -------------------------------------------- | ---------------------------------------------------------- |
| Boundary added by the style  | None beyond the slice                                             | Inside versus outside                        | Layers inside each slice                                   |
| Files to add a query with UI | 2: function, view                                                 | 3: driver port, use case, view               | 6: use case, controller, presenter, view model, hook, view |
| Files to add a data provider | Usually 0: inline or thin wrapper                                 | 2: driven port, adapter                      | 4: entity, gateway, data source, provider                  |
| Output                       | Returned value                                                    | Returned plain data, formatted by the driver | Pushed to a presenter, consumed as a view model            |
| Test without I/O             | Functions with passed-in I/O                                      | Use cases with driven doubles                | Every inner layer                                          |
| Main risk                    | Rules duplicated across slices; cross-cutting changes span slices | Ports without a purpose                      | Ceremony without rules to protect                          |

## Grow or shrink

- Flat to Hexagonal Architecture: move rules into `domain/` and `use-cases/`, name a driven port for each I/O need, move the I/O code and views into adapters, and keep the public entry point.
- Hexagonal Architecture to Clean Architecture: split entities into entity slices and use cases into feature slices, then add presenters where output needs them.
- Upgrade one slice or module at a time, with its behavior covered by tests first.
- Before switching an inner style behind the same entry point, adapt the lint and architecture patterns that assumed the previous style; the reference checks expect one style everywhere until you do.
- Shrink too: when ports or layers only forward calls, inline them.

## What not to do

- Do not mix two inner styles inside one slice, or add layers to satisfy a diagram.
- Do not lump all infrastructure in one tree (`infra/` with web controllers next to database repositories) without import checks: outer code can then call other outer code around the domain (Périphérique antipattern). Group by adapter and keep every crossing behind a port.
- Do not share a database-shaped type across slices. Map at each boundary.
- Do not add an event bus, CQRS, or a microservice split until a slice outgrows in-process calls (Gall's Law: evolve from a working simple system).
- Do not present Clean Architecture layers as enterprise grade by themselves: operational and security requirements still need their own solutions.

## Resources

Optional background: consult these only when in doubt about a rule above, which takes precedence.

- Reference implementations of the same catalog: https://github.com/adbayb/vertical-slice-architecture (flat), https://github.com/adbayb/hexagonal-architecture, and https://github.com/adbayb/clean-architecture
- Onion architecture: https://jeffreypalermo.com/2008/07/the-onion-architecture-part-1/
- Self-contained systems: https://scs-architecture.org/
