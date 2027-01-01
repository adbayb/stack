# Architecture Style: Hexagonal Architecture Boundaries

How to check the dependency table of `architecture-style-hexagonal.md` in tooling, on top of the module and slice checks of `architecture-boundaries-and-growth.md`. Load it when creating the first hexagon, or when adding a layer, driver folder, or entry point to one; add or update the checks in the same change. Names and files below are TypeScript; apply the target language's conventions (`code-style.md`). The reference combines two checks.

## Architecture test

`src/architecture.test.ts` parses production files, collects imports, re-exports, type-only imports, literal dynamic imports, and side-effect imports, and asserts:

1. A host imports only its own files and module entry points. With one flattened hexagon, it imports the hexagon entry point and adapter files instead.
2. A module entry point imports only the hexagon entry point and its adapters.
3. An adapter imports only the hexagon entry point and its own folder: no other adapter, no hexagon internals, no module entry point.
4. `domain/` imports `domain/`; each port side imports `domain/` and itself; `use-cases/` imports `domain/`, `ports/`, and itself.
5. The hexagon imports no package and contains no JSX or `import.meta`.
6. Nothing imports another module, and production code imports no test or contract file.
7. Module specifiers are string literals and `import.meta.glob` is absent, so nothing escapes the scan.
8. The scanned production set contains the expected hexagon entry point (for example `modules/catalog/hexagon/index.ts`), so an empty scan cannot pass.

The reference test proves the forbidden cases in every parser-accepted syntax form (side-effect import, `export * from`, dynamic `import()`, TS `import type`, and `require()`) and proves selected allowed cases, including the folder, `index`, `index.ts`, and `index.js` forms of the hexagon entry point. Adopters prove each rule with a forbidden and an allowed sample per `architecture-boundaries-and-growth.md`.

## Lint

`no-restricted-globals` on `**/src/modules/*/hexagon/**/*.{ts,tsx}` rejects `crypto`, `document`, `EventSource`, `fetch`, `globalThis`, `history`, `indexedDB`, `localStorage`, `location`, `navigator`, `process`, `sessionStorage`, `WebSocket`, `window`, and `XMLHttpRequest`. `Date` and `Math.random` need a review or an extra rule. The reference also disables `typescript/require-await` only for in-memory adapters (`**/adapters/memory/*.ts`) and test files, where the port signature forces `async` without an await.

For a flattened project or a single Hexagonal Architecture slice, change the path patterns in both checks: a lint glob that matches nothing stops applying silently. Only the host rule differs, as stated in rule 1. The checks cover paths, not behavior.

## Resources

Optional background: consult these only when in doubt about a rule above, which takes precedence.

- Reference implementation: https://github.com/adbayb/hexagonal-architecture
