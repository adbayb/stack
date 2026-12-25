# Hexagonal Architecture

Ports and adapters around one application core, following the reference implementation at https://github.com/adbayb/hexagonal-architecture (a TypeScript and React catalog: browse products, toggle bookmarks, list bookmarks). It applies Cockburn's pattern (https://alistair.cockburn.us/hexagonal-architecture/) with Garrido de Paz's development sequence (https://jmgarridopaz.github.io/content/hexagonalarchitecture-ig/intro.html). Goal: drivers use the application without real devices, so test cases are the first drivers and the hexagon is done when it passes with test doubles. Names and files below are TypeScript; apply the target language's conventions (`language-conventions.md`). This reference is exempt from the line budget: keep it exhaustive.

## Structure

```text
src/
├── hexagon/                                          # imports nothing outside itself
│   ├── index.ts                                      # only entry point (re-exports)
│   ├── domain/                                       # entities and their invariants
│   │   ├── bookmark.ts
│   │   └── product.ts
│   ├── ports/
│   │   ├── driver/                                   # what drivers can ask
│   │   │   ├── get-bookmarks-port.ts
│   │   │   ├── get-products-port.ts
│   │   │   └── toggle-bookmark-port.ts
│   │   └── driven/                                   # what the application needs
│   │       ├── bookmark-store-port.ts
│   │       └── product-directory-port.ts
│   └── use-cases/                                    # one implementation per driver port
│       ├── get-bookmarks.ts
│       ├── get-products.ts
│       ├── get-products.test.ts                      # first driver: test + doubles
│       ├── toggle-bookmark.ts
│       └── toggle-bookmark.test.ts
├── adapters/                                         # driven adapters, by technology
│   ├── dummy-json/
│   │   ├── dummy-json-product-directory-adapter.ts
│   │   └── dummy-json-product-directory-adapter.test.ts
│   └── memory/
│       ├── memory-bookmark-store-adapter.ts
│       └── memory-bookmark-store-adapter.test.ts
├── hosts/                                            # one composition root per driver
│   └── web/
│       ├── index.tsx                                 # builds adapters and use cases, mounts
│       ├── index.test.tsx
│       └── views/                                    # the web driver
│           ├── catalog-view.tsx
│           └── catalog-view.test.tsx
└── architecture.test.ts                              # checks source dependencies
```

- **Scope:** one hexagon per application, per module, or inside one vertical slice that alone needs it. The reference uses one per application, where each capability is a driver port and a use case. Prefer a shared hexagon when capabilities share entities or driven ports, and do not wrap a capability without rules. `vertical-slice.md` shows the single-slice layout.
- **Inside versus outside** is the only boundary the pattern defines. The `domain`, `ports`, and `use-cases` split is an internal choice shared with BuckPal and devonfw; keep it, but do not add `application/`, `core/`, or `services/` wrappers.
- **Driver versus driven** states who starts the conversation, not which side matters more.
- **Other drivers:** the reference ships a web driver, whose views live in `hosts/web/views/`. For HTTP or CLI, put the translation in `adapters/<tech>/` and its composition in `hosts/<driver>/`.

## Naming

| Element            | File                                         | Symbol                                      |
| ------------------ | -------------------------------------------- | ------------------------------------------- |
| Entity             | `hexagon/domain/<entity>.ts`                 | `Product`, `Bookmark`                       |
| Driver port        | `hexagon/ports/driver/<verb>-<noun>-port.ts` | `GetProductsPort`                           |
| Driver port method | in the port                                  | `getProducts` (use-case name)               |
| Use case           | `hexagon/use-cases/<verb>-<noun>.ts`         | `GetProducts` (port minus `Port`)           |
| Driven port        | `hexagon/ports/driven/<role>-port.ts`        | `ProductDirectoryPort`, `BookmarkStorePort` |
| Driven adapter     | `adapters/<tech>/<tech>-<role>-adapter.ts`   | `DummyJsonProductDirectoryAdapter`          |
| Test double        | in the use-case test                         | `BookmarkStoreDouble`                       |
| Composition root   | `hosts/<driver>/index.ts(x)`                 | none                                        |
| View               | `hosts/<driver>/views/<name>-view.tsx`       | `CatalogView`                               |

Ports name a purpose in the application's language, never a technology (`HttpPort`) or a bare entity (`ProductPort`). Do not claim more than the contract gives: `ProductDirectoryPort` is not a general repository. Avoid `Service`, `Manager`, and `Impl`.

## Dependencies

| Part            | May import                                         | Runtime role                                     |
| --------------- | -------------------------------------------------- | ------------------------------------------------ |
| `domain/`       | Other `domain/` files                              | Hold data and validate invariants                |
| `ports/driver/` | Hexagon-owned types; expose no entity              | Declare an operation a driver can call           |
| `ports/driven/` | `domain/` types                                    | Declare a capability the application needs       |
| `use-cases/`    | `domain/`, `ports/`                                | Implement one driver port, call driven ports     |
| `adapters/`     | `hexagon/index.ts` and their own technology        | Implement a driven port, translate external data |
| `hosts/` views  | Driver port types from `hexagon/index.ts`, UI code | Drive the application, format output             |
| `hosts/` entry  | `hexagon/index.ts`, adapters, views                | Compose and run                                  |

Dependency direction is a source property. At runtime `GetProducts` calls out to an adapter, but it imports only the port.

## Rules

### Domain

- Entities validate in the constructor and reject invalid values, so an instance is always valid. They keep rules that need no I/O (`product.matches(term)`) and return plain data for drivers (`summarize()`).
- Entities know no framework, storage, table, or JSON shape. TypeScript `readonly` and `private` are compile-time checks, not runtime guarantees; use a private constructor or brand when bypassing validation would cause harm.
- Use an explicit precision and rounding policy for money once the application calculates with it.
- Pass time and randomness in as parameters or driven ports; never read them inside the hexagon.

### Ports

- One driver port per operation, with one method named after the use case. A driver depends on exactly what it calls.
- Driver ports exchange plain data. Declare the input and output types in the port file and keep them private; consumers derive them with `Parameters` and `ReturnType`. Export one only when derivation hurts readability.
- Driven ports state what the use cases need, not what the provider offers. They exchange domain entities and stay as small as current use cases require.
- Document semantics a type cannot show, such as ordering, partial results, or atomicity. Two implementations of one type can still behave differently.

### Use cases

- One class or factory per driver port, receiving driven ports by constructor. It coordinates entities and driven ports; invariants stay in `domain/`.
- Application behavior such as search, sort, and the toggle decision lives here, never in the view or the store.
- Validate before the first read or write: `ToggleBookmark` builds the `Bookmark` first, so invalid input changes nothing.
- A read-then-write use case is not safe for concurrent clients. With shared storage, give the driven port an atomic operation or another concurrency strategy.

### Driven adapters

- One adapter implements one driven port for one technology and never imports another adapter.
- Validate external data at the boundary, then construct entities. Treat responses as `unknown`; HTTP errors, timeouts, and malformed payloads reject instead of passing for an empty result.
- Bound remote calls with a timeout. Inject the technology client (`fetch`, SQL client) so tests control responses without a network.

### Hosts and drivers

- A host (`startup` in Garrido's guide) is the only code that knows both sides. Per host: 1. build one driven adapter per driven port, 2. inject them into the use cases, 3. pass the use cases to the driver as driver ports, 4. run.
- Use cases that share state must share one adapter instance: two `MemoryBookmarkStoreAdapter` instances would be two bookmark lists.
- Wire by hand; add no dependency injection container or service locator without a present need.
- Views receive driver ports as props. They own presentation state (loading, errors, drawer), format values, and ignore stale responses. They never call a driven port or an adapter.

### Failures

Failures are thrown errors or rejected promises: entities throw, adapters reject, use cases let them pass, and the driver catches and presents them. If the project already returns result values, use them in every port instead of mixing both.

## Development sequence

| Stage | Driver     | Hexagon   | Driven side  | Purpose                                     |
| ----- | ---------- | --------- | ------------ | ------------------------------------------- |
| S1    | test cases | hardcoded | none         | Establish the driver port and test harness  |
| S2    | test cases | real      | test doubles | Finish application behavior without devices |
| S3    | real       | real      | test doubles | Exercise the real driver alone              |
| S4    | test cases | real      | real         | Exercise the driven integration             |
| S5    | real       | real      | real         | Run the assembled application               |

These are stages, not variants to keep in the repository. S2 scenarios stay as regression tests.

| Test scope              | Drives                            | Verifies                                          |
| ----------------------- | --------------------------------- | ------------------------------------------------- |
| `hexagon/use-cases/`    | Real use case, in-memory doubles  | Rules, ordering, empty results, propagated errors |
| `adapters/`             | Real adapter, controlled response | Mapping, invalid payloads, failures               |
| `hosts/<driver>/views/` | Real view, controlled use cases   | Loading, errors, out-of-order responses           |
| `hosts/<driver>/`       | Real composition, stubbed network | Wiring and shared instances                       |
| `architecture.test.ts`  | Source imports                    | Dependency rules                                  |

Doubles do not prove that a real adapter honors the port: test each adapter too.

## Extending

- **New driven technology:** implement the existing port in `adapters/<tech>/`, map at that boundary, test success and failure, wire it in the host. Use-case tests stay unchanged.
- **New driver:** call the existing driver ports and add a host in `hosts/<driver>/`. Never call a driven port from a driver: that bypasses the use cases.
- **New behavior:** define the driver port, write scenarios with doubles, implement the use case and domain, then connect real adapters.

## Classes or functions

The pattern requires neither. The reference uses classes for entities, use cases, and adapters so that roles, implemented ports, and dependencies are visible; React components stay functions. Choose one style per codebase.

| Concern          | Class                           | Function                                        |
| ---------------- | ------------------------------- | ----------------------------------------------- |
| Port conformance | `implements GetProductsPort`    | Factory with return type `GetProductsPort`      |
| Dependencies     | Constructor arguments in fields | Factory arguments in a closure                  |
| State            | Private field                   | Closure variable, one store per factory call    |
| Validation       | Constructor throws              | Factory validates; callers must use the factory |

```ts
const createGetBookmarks = (bookmarkStore: BookmarkStorePort): GetBookmarksPort => ({
	async getBookmarks() {
		const bookmarks = await bookmarkStore.findAll();

		return bookmarks.map((bookmark) => bookmark.summarize());
	},
});
```

## Hexagonal versus Clean

Both keep source imports pointing inward, with the inside owning contracts that the outside implements. `architecture-styles.md` owns the choice.

| Hexagonal                                           | Clean (`clean-architecture.md`)                      |
| --------------------------------------------------- | ---------------------------------------------------- |
| `domain/`                                           | `entities/` in an entity slice                       |
| Use case (`GetProducts`)                            | Interactor (`GetProductsInteractor`)                 |
| Driver port (`GetProductsPort`)                     | Input boundary (`UseCaseInputBoundary`)              |
| Returned plain data, formatted by the view          | Output boundary and presenter producing a view model |
| Driven port (`ProductDirectoryPort`)                | Gateway boundary (`ProductEntityGatewayBoundary`)    |
| Driven adapter (`DummyJsonProductDirectoryAdapter`) | Entity gateway plus data source                      |
| `hosts/<driver>`                                    | `hosts/<driver>` plus providers and hooks            |
| Thrown errors                                       | `Result` values                                      |
| Grouped by role around one core                     | Grouped by module, then slice, then layer            |

## Boundary enforcement

Encode the dependency table in tooling. The reference uses `architecture.test.ts`, which parses production `.ts` and `.tsx` files with the TypeScript compiler, collects imports, re-exports, literal dynamic imports, and `require` calls, and asserts:

1. Hexagon files use relative imports only: no package, no framework.
2. Hexagon imports resolve inside `hexagon/`.
3. `domain/` imports resolve inside `domain/`.
4. Relative imports in `adapters/` resolve exactly to the `hexagon/` entry point, which also rules out adapter-to-adapter imports.
5. Module specifiers are string literals, so nothing escapes the scan.

Hosts are exempt because they compose both sides; test files are excluded. The check covers paths, not behavior. Extend it when the layout changes, for example to stop views from importing adapters.

## Example

```ts
// hexagon/domain/bookmark.ts
export class Bookmark {
	public readonly id: string;

	public readonly title: string;

	public constructor(properties: Pick<Bookmark, "id" | "title">) {
		if (!properties.id.trim() || !properties.title.trim()) {
			throw new Error("A bookmark requires an id and title");
		}

		this.id = properties.id;
		this.title = properties.title;
	}

	public summarize() {
		return { id: this.id, title: this.title };
	}
}

// hexagon/ports/driver/toggle-bookmark-port.ts: plain data only
export type ToggleBookmarkPort = {
	toggleBookmark: (input: { id: string; title: string }) => Promise<void>;
};

// hexagon/ports/driver/get-products-port.ts: supporting types stay private
export type GetProductsPort = {
	getProducts: (input: GetProductsInput) => Promise<GetProductsOutput>;
};

type GetProductsInput = { query: string; sort: "ascending" | "default" | "descending" };

type GetProductsOutput = readonly {
	id: string;
	title: string;
	brand: string | undefined;
	price: number;
	thumbnail: string;
}[];

// hexagon/ports/driven/bookmark-store-port.ts: exchanges entities
export type BookmarkStorePort = {
	create: (bookmark: Bookmark) => Promise<void>;
	findAll: () => Promise<readonly Bookmark[]>;
	remove: (id: string) => Promise<void>;
};

// hexagon/ports/driven/product-directory-port.ts
export type ProductDirectoryPort = { findAll: () => Promise<readonly Product[]> };

// hexagon/use-cases/toggle-bookmark.ts
export class ToggleBookmark implements ToggleBookmarkPort {
	private readonly bookmarkStore: BookmarkStorePort;

	public constructor(bookmarkStore: BookmarkStorePort) {
		this.bookmarkStore = bookmarkStore;
	}

	public async toggleBookmark(
		input: Parameters<ToggleBookmarkPort["toggleBookmark"]>[0],
	): Promise<void> {
		const bookmark = new Bookmark(input);
		const bookmarks = await this.bookmarkStore.findAll();

		if (bookmarks.some((current) => current.id === bookmark.id)) {
			await this.bookmarkStore.remove(bookmark.id);

			return;
		}

		await this.bookmarkStore.create(bookmark);
	}
}

// hexagon/index.ts: only entry point
export { Bookmark } from "./domain/bookmark";
export { Product } from "./domain/product";
export type { BookmarkStorePort } from "./ports/driven/bookmark-store-port";
export type { ProductDirectoryPort } from "./ports/driven/product-directory-port";
export type { GetProductsPort } from "./ports/driver/get-products-port";
export type { ToggleBookmarkPort } from "./ports/driver/toggle-bookmark-port";
export { GetProducts } from "./use-cases/get-products";
export { ToggleBookmark } from "./use-cases/toggle-bookmark";
// ...GetBookmarks and GetBookmarksPort

// adapters/dummy-json/dummy-json-product-directory-adapter.ts
import { Product } from "../../hexagon";
import type { ProductDirectoryPort } from "../../hexagon";

export class DummyJsonProductDirectoryAdapter implements ProductDirectoryPort {
	private readonly get: typeof fetch;

	public constructor(get: typeof fetch) {
		this.get = get;
	}

	public async findAll(): Promise<readonly Product[]> {
		const response = await this.get("https://dummyjson.com/products/", {
			signal: AbortSignal.timeout(10_000),
		});

		if (!response.ok) {
			throw new Error(`The product service returned HTTP ${response.status}`);
		}

		// parseCatalog and toProduct reject any unexpected shape before building entities.
		return parseCatalog(await response.json()).map((item: unknown) => toProduct(item));
	}
}

// hexagon/use-cases/toggle-bookmark.test.ts: isolated hexagon (S2)
class BookmarkStoreDouble implements BookmarkStorePort {
	private bookmarks: Bookmark[] = [];

	public async create(bookmark: Bookmark) {
		this.bookmarks.push(bookmark);
	}

	public async findAll() {
		return [...this.bookmarks];
	}

	public async remove(id: string) {
		this.bookmarks = this.bookmarks.filter((bookmark) => bookmark.id !== id);
	}
}

test("should add and remove a bookmark visible through the other driver port", async () => {
	const store = new BookmarkStoreDouble();
	const toggle = new ToggleBookmark(store);
	const list = new GetBookmarks(store);

	await toggle.toggleBookmark({ id: "1", title: "Keyboard" });
	await expect(list.getBookmarks()).resolves.toStrictEqual([{ id: "1", title: "Keyboard" }]);
	await toggle.toggleBookmark({ id: "1", title: "Keyboard" });
	await expect(list.getBookmarks()).resolves.toStrictEqual([]);
});
```

```tsx
// hosts/web/index.tsx: composition root
const productDirectory = new DummyJsonProductDirectoryAdapter(globalThis.fetch.bind(globalThis));
const bookmarkStore = new MemoryBookmarkStoreAdapter(); // shared by both bookmark use cases

const root = document.querySelector("#root");

if (root) {
	createRoot(root).render(
		<CatalogView
			getBookmarks={new GetBookmarks(bookmarkStore)}
			getProducts={new GetProducts(productDirectory)}
			toggleBookmark={new ToggleBookmark(bookmarkStore)}
		/>,
	);
}

// hosts/web/views/catalog-view.tsx: driver, typed by driver ports only
type CatalogViewProps = {
	readonly getBookmarks: GetBookmarksPort;
	readonly getProducts: GetProductsPort;
	readonly toggleBookmark: ToggleBookmarkPort;
};
```
