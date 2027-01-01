# Architecture Style: Clean Architecture Boundaries

How to check the dependency rules of `architecture-style-clean.md` in tooling, on top of the module and slice checks of `architecture-boundaries-and-growth.md`. Load it when creating the first Clean Architecture slice, or when adding a layer, driver folder, or entry point to one; add or update the checks in the same change. Names and files below are TypeScript; apply the target language's conventions (`code-style.md`). The reference combines two checks.

## Lint

Use `eslint-plugin-boundaries` through Oxlint, rule `boundaries/dependencies` with `default: "allow"` and `checkInternals: true`.

- Elements (`partialMatch: false`): `slice` = `src/modules/*/*` (captures `module`, `slice`), `module` = `src/modules/*`, `shared-framework` = `src/shared/frameworks/*`, `shared` = `src/shared/*`, `host` = `src/hosts/*`, in that order.
- File categories: `entities`, `use-cases`, `adapters`, `frameworks` = `src/{modules/*/*,shared}/<category>/**/*`, so the kernel follows the same layer rules, plus `data-sources` and each driver folder (`react`, `http`) inside `frameworks`.
- Forbidden: anything to a host; `shared` or `shared-framework` to modules and slices; module or slice to another module; host to a slice or to module internals; any non-`index` file of a shared entry point; inner layers and `shared` to `shared-framework`; a slice to sibling internals except `entities/*-entity.ts`; inner layers to any slice `index.ts`; `frameworks/react` to sibling data sources and module entry points; `frameworks/http` to React and the design system; data sources to the design system; every outward layer import. `server.ts` is an entry point for HTTP hosts only: forbid it to `frameworks/react` and web hosts.
- `no-restricted-imports` blocks every package in `entities`, `use-cases`, and `adapters`, kernel included (except the wrapped `Result` in `shared/entities/result.ts` and colocated inner-layer tests, which import the runner), and React and the design system in `frameworks/data-sources`, `frameworks/http`, and `hosts/http`. `no-restricted-globals` blocks the I/O globals listed under Dependencies in the same inner layers.

## Architecture test

`src/architecture.test.ts` covers what path rules cannot express:

1. Lint rules proven on probe files: each case writes an import, runs `oxlint -f json`, and expects a violation or none. Import-direction probes live in a temporary fixture tree; package and global probes live in the source tree and are deleted after each case, because lint override globs are relative to the real configuration.
2. Slice recipe: required files exist (the slice entry point; the hook `frameworks/react/use-<feature>.ts` only when the slice has a `react/` folder, a `frameworks/http/<feature>-route.ts` when it has an `http/` one); lint labels both slice kinds `slice` and cannot tell a feature slice from an entity slice by path, so the test classifies a feature slice by the presence of its `use-cases/` folder; blocks contain `extends UseCaseInteractor<`, `extends Controller<`, `extends Presenter<`, `extends Entity<`, or `extends EntityGateway<` and no `constructor(`, and non-test files in `adapters/`, `use-cases/`, and `frameworks/http/` without a class are rejected (view-model type files excepted); entities have `public static create(`; gateways and data sources implement their boundary; a slice holds only the four layer folders; `frameworks/` holds only `data-sources` and the registered driver folders; feature slices never import each other.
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
| inner layer to its own slice or module `index.ts` | yes       |
| module to another module, API or internals        | yes       |
| host to module `index.ts`                         | no        |
| HTTP host to module `server.ts`                   | no        |
| web host or React file to any `server.ts`         | yes       |
| HTTP route to React or the design system          | yes       |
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
- Lint plugin: https://github.com/javierbrea/eslint-plugin-boundaries
