---
"@adbayb/stack": minor
---

Add `software-design` references `hexagonal.md` and `clean-architecture.md`, exhaustive and exempt from the 100-line budget, each with structure, naming, rules, and worked example sections. Hexagonal follows Garrido/Cockburn for ports and adapters (`<UseCase>Port` driver ports, `<Role>Port` driven ports, `adapters/<tech>/<port-name>`, one `startup/<tech>` entry per driver technology, S1-S5 development sequence) the BuckPal/devonfw hexagon split (`hexagon/domain`, `hexagon/ports/{driver,driven}`, `hexagon/use-cases`), and a Hexagonal versus Clean mapping. Clean architecture mirrors `adbayb/clean-architecture`: `src/{hosts,modules,shared}` modular monolith, slice `index.ts` and `entities/index.ts` entry points, the full shared primitives contracts, strict file and symbol naming, `Result`-based failures, and `eslint-plugin-boundaries` policies with an architecture test.
