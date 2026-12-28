---
"@adbayb/stack": minor
---

Restructure the `software-design` architecture references around two separate decisions: how code is organized, and how each module or slice is built inside.

- `architecture-styles.md` guides both decisions with signals, example situations, a cost comparison, and growth paths.
- `vertical-slice.md` owns modules, slices, hosts, and their interactions for every inner style. A project with one identified module is flattened, without a `modules/` folder.
- `flat-slice.md` owns flat slices and their patterns (transaction script, functional core, domain model, pipeline, MVVM), with code and when to use each.
- `hexagonal.md` and `clean-architecture.md` own the inside of a module or slice, aligned with the `adbayb/hexagonal-architecture` and `adbayb/clean-architecture` reference implementations.
