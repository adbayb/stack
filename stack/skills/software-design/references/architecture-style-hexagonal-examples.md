# Architecture Style: Hexagonal Architecture Examples

Worked examples for `architecture-style-hexagonal.md`. Load this file only when building the first slice of this style or when a worked example is needed; the core reference rules suffice for edits inside an existing slice. The capitalized label in each file comment names its role in the style.

## Example

The `bookmark` module:

```ts
// modules/bookmark/hexagon/domain/bookmark.ts: ENTITY: always valid, holds the rules of one bookmark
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

// modules/bookmark/hexagon/ports/driver/toggle-bookmark.ts: DRIVER PORT: what a driver can ask, plain data only
/** Adds an absent bookmark or removes an existing one. */
export type ToggleBookmarkPort = {
	toggleBookmark: (input: ToggleBookmarkInput) => Promise<void>;
};

type ToggleBookmarkInput = { id: string; title: string };

// modules/bookmark/hexagon/ports/driven/bookmark-store.ts: DRIVEN PORT: what the hexagon needs, exchanges entities, documents semantics
/** Stores at most one bookmark per product. */
export type BookmarkStorePort = {
	/** Adds a bookmark, replacing any bookmark with the same id. */
	create: (bookmark: Bookmark) => Promise<void>;
	/** Lists bookmarks from the least to the most recently created. */
	getBookmarks: () => Promise<readonly Bookmark[]>;
	/** Removes a bookmark; an unknown id has no effect. */
	remove: (id: string) => Promise<void>;
};

// modules/bookmark/hexagon/use-cases/toggle-bookmark.ts: USE CASE: implements the driver port, calls the driven port
export class ToggleBookmark implements ToggleBookmarkPort {
	private readonly bookmarkStore: BookmarkStorePort;

	public constructor(bookmarkStore: BookmarkStorePort) {
		this.bookmarkStore = bookmarkStore;
	}

	public async toggleBookmark(
		input: Parameters<ToggleBookmarkPort["toggleBookmark"]>[0],
	): Promise<void> {
		const bookmark = new Bookmark(input);
		const bookmarks = await this.bookmarkStore.getBookmarks();

		if (bookmarks.some((current) => current.id === bookmark.id)) {
			await this.bookmarkStore.remove(bookmark.id);

			return;
		}

		await this.bookmarkStore.create(bookmark);
	}
}

// modules/bookmark/hexagon/index.ts: ENTRY POINT (hexagon): what adapters and the module entry point can use
export type { Bookmark } from "./domain/bookmark";
export type { BookmarkStorePort } from "./ports/driven/bookmark-store";
export type { GetBookmarksPort } from "./ports/driver/get-bookmarks";
export type { ToggleBookmarkPort } from "./ports/driver/toggle-bookmark";
export { GetBookmarks } from "./use-cases/get-bookmarks";
export { ToggleBookmark } from "./use-cases/toggle-bookmark";

// modules/bookmark/index.ts: ENTRY POINT (module): what hosts can use, no port or entity
export { MemoryBookmarkStoreAdapter } from "./adapters/memory/memory-bookmark-store";
export { BookmarkButton } from "./adapters/web/bookmark-button";
export { BookmarksProvider } from "./adapters/web/bookmarks-provider";
export { BookmarksView } from "./adapters/web/bookmarks-view";
export { GetBookmarks, ToggleBookmark } from "./hexagon";
```

Its tests: one contract for every store, then the isolated hexagon (S2).

```ts
// modules/bookmark/hexagon/ports/driven/bookmark-store.contract.ts: PORT CONTRACT TEST: the semantics every implementation shares
const summarizeAll = async (store: BookmarkStorePort) =>
	(await store.getBookmarks()).map((bookmark) => bookmark.summarize());

export const testBookmarkStoreContract = async (store: BookmarkStorePort) => {
	await store.create(new Bookmark({ id: "1", title: "Phone" }));
	await store.create(new Bookmark({ id: "2", title: "Lamp" }));
	await store.create(new Bookmark({ id: "1", title: "Smartphone" }));

	await expect(summarizeAll(store)).resolves.toStrictEqual([
		{ id: "2", title: "Lamp" },
		{ id: "1", title: "Smartphone" },
	]);

	await store.remove("1");
	await store.remove("unknown");
	await expect(summarizeAll(store)).resolves.toStrictEqual([{ id: "2", title: "Lamp" }]);
};

// modules/bookmark/adapters/memory/memory-bookmark-store.test.ts: TEST (driven adapter): runs the contract on the real adapter
test("should satisfy the bookmark store contract", async () => {
	await expect(
		testBookmarkStoreContract(new MemoryBookmarkStoreAdapter()),
	).resolves.toBeUndefined();
});

// modules/bookmark/hexagon/use-cases/toggle-bookmark.test.ts: TEST (use case): BookmarkStoreDouble, the TEST DOUBLE, implements BookmarkStorePort
test("should use a double that satisfies the bookmark store contract", async () => {
	await expect(testBookmarkStoreContract(new BookmarkStoreDouble())).resolves.toBeUndefined();
});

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

The `catalog` module, with an external service that can fail:

```ts
// modules/catalog/hexagon/domain/product-catalog-unavailable-error.ts: DOMAIN ERROR: names a failure in the words of the domain
export class ProductCatalogUnavailableError extends Error {
	public override readonly name = "ProductCatalogUnavailableError";

	public constructor(options?: ErrorOptions) {
		super("Products are unavailable", options);
	}
}

// modules/catalog/hexagon/ports/driven/product-directory.ts: DRIVEN PORT: promises the domain error, hides the service
export type ProductDirectoryPort = {
	/** Rejects with `ProductCatalogUnavailableError` when products cannot be provided. */
	getProducts: () => Promise<readonly Product[]>;
};

// modules/catalog/hexagon/ports/driver/get-products.ts: DRIVER PORT: plain data in and out
/** Searches products and optionally sorts them by price. */
export type GetProductsPort = {
	/** Rejects with `ProductCatalogUnavailableError` when the catalog cannot be read. */
	getProducts: (input: GetProductsInput) => Promise<GetProductsOutput>;
};

type GetProductsInput = {
	query: string;
	sort: "ascending" | "default" | "descending";
};

type GetProductsOutput = readonly {
	id: string;
	title: string;
	brand: string | undefined;
	/** Price in US dollars. */
	price: number;
	thumbnail: string;
}[];

// modules/catalog/hexagon/use-cases/get-products.ts: USE CASE: search and sort live here, `matches` in the entity
export class GetProducts implements GetProductsPort {
	private readonly productDirectory: ProductDirectoryPort;

	public constructor(productDirectory: ProductDirectoryPort) {
		this.productDirectory = productDirectory;
	}

	public async getProducts({
		query,
		sort,
	}: Parameters<GetProductsPort["getProducts"]>[0]): ReturnType<GetProductsPort["getProducts"]> {
		const products = await this.productDirectory.getProducts();
		const matching = products.filter((product) => product.matches(query));

		const ordered =
			sort === "default"
				? matching
				: matching.toSorted((left, right) =>
						sort === "ascending" ? left.price - right.price : right.price - left.price,
					);

		return ordered.map((product) => product.summarize());
	}
}

// modules/catalog/adapters/dummy-json/dummy-json-product-directory.ts: DRIVEN ADAPTER: does the I/O, validates the payload, translates failures
import { Product, ProductCatalogUnavailableError } from "../../hexagon";
import type { ProductDirectoryPort } from "../../hexagon";

const PRODUCTS_URL = "https://dummyjson.com/products/";
const REQUEST_TIMEOUT_MS = 10_000;

export class DummyJsonProductDirectoryAdapter implements ProductDirectoryPort {
	private readonly get: typeof fetch;

	public constructor(get: typeof fetch) {
		this.get = get;
	}

	// Validates the unknown payload field by field, then builds the entity.
	private static toProduct(input: unknown): Product {
		if (
			typeof input !== "object" ||
			input === null ||
			!("id" in input) ||
			!("title" in input) ||
			!("price" in input) ||
			!("thumbnail" in input) ||
			typeof input.id !== "number" ||
			typeof input.title !== "string" ||
			typeof input.price !== "number" ||
			typeof input.thumbnail !== "string" ||
			("brand" in input && input.brand !== undefined && typeof input.brand !== "string")
		) {
			throw new Error("The product service returned an invalid product");
		}

		return new Product({
			id: String(input.id),
			title: input.title,
			brand: "brand" in input && typeof input.brand === "string" ? input.brand : undefined,
			price: input.price,
			thumbnail: input.thumbnail,
		});
	}

	public async getProducts(): Promise<readonly Product[]> {
		try {
			return await this.requestProducts();
		} catch (error: unknown) {
			throw new ProductCatalogUnavailableError({ cause: error });
		}
	}

	private async requestProducts(): Promise<readonly Product[]> {
		const response = await this.get(PRODUCTS_URL, {
			signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
		});

		if (!response.ok) {
			throw new Error(`The product service returned HTTP ${response.status}`);
		}

		const body: unknown = await response.json();

		if (
			typeof body !== "object" ||
			body === null ||
			!("products" in body) ||
			!Array.isArray(body.products)
		) {
			throw new Error("The product service returned an invalid catalog");
		}

		return body.products.map((item: unknown) => {
			return DummyJsonProductDirectoryAdapter.toProduct(item);
		});
	}
}
```

```tsx
// modules/catalog/adapters/web/get-products-view.tsx: VIEW (driver adapter): typed by the driver port only
type GetProductsViewProps = {
	readonly actionSlot: (product: Pick<Product, "id" | "title">) => ReactNode;
	readonly getProducts: GetProductsPort;
};

type Product = Awaited<ReturnType<GetProductsPort["getProducts"]>>[number];

type Sort = Parameters<GetProductsPort["getProducts"]>[0]["sort"];

export const GetProductsView = ({ actionSlot, getProducts }: GetProductsViewProps) => {
	const [query, setQuery] = useState("");
	const [sort, setSort] = useState<Sort>("default");
	const [items, setItems] = useState<readonly Product[]>([]);
	const [isLoading, setIsLoading] = useState(true);
	const [productError, setProductError] = useState("");

	useEffect(() => {
		let active = true;

		const updateProducts = async () => {
			try {
				const result = await getProducts.getProducts({ query, sort });

				// A stale response must never overwrite a newer one.
				if (active) {
					setItems(result);
					setProductError("");
					setIsLoading(false);
				}
			} catch (error: unknown) {
				if (active) {
					setItems([]);
					setProductError(
						error instanceof ProductCatalogUnavailableError
							? "The catalog is currently unavailable. Try again later."
							: "Unable to load products",
					);
					setIsLoading(false);
				}
			}
		};

		void updateProducts();

		return () => {
			active = false;
		};
	}, [getProducts, query, sort]);

	// Changing the query or sort also calls setIsLoading(true), which hides the previous products.
	// render the search field, sort select, loading state, productError or an empty state, and items;
	// each card shows actionSlot({ id, title })
};

// hosts/web/index.tsx: COMPOSITION ROOT: the only file that knows both modules
const productDirectory = new DummyJsonProductDirectoryAdapter(globalThis.fetch.bind(globalThis));
const bookmarkStore = new MemoryBookmarkStoreAdapter(); // shared by both bookmark use cases

createRoot(root).render(
	<BookmarksProvider
		getBookmarks={new GetBookmarks(bookmarkStore)}
		toggleBookmark={new ToggleBookmark(bookmarkStore)}
	>
		<BookmarksView />
		<GetProductsView
			actionSlot={({ id, title }) => (
				<BookmarkButton
					id={id}
					title={title}
				/>
			)}
			getProducts={new GetProducts(productDirectory)}
		/>
	</BookmarksProvider>,
);
```

## HTTP driver

A second driver calls the same port; the hexagon does not change.

```ts
// modules/catalog/adapters/http/get-products-route.ts: ROUTE (driver adapter): parses, calls the driver port, maps to a status
type Sort = Parameters<GetProductsPort["getProducts"]>[0]["sort"];

const MAX_QUERY_LENGTH = 100; // longer than any product title, short enough to reject abuse

export class GetProductsRoute {
	private readonly getProducts: GetProductsPort;

	public constructor(getProducts: GetProductsPort) {
		this.getProducts = getProducts;
	}

	private static isSort(input: string): input is Sort {
		return ["ascending", "default", "descending"].includes(input);
	}

	public async execute(request: Request): Promise<Response> {
		const { searchParams } = new URL(request.url);
		const query = searchParams.get("query") ?? "";
		const sort = searchParams.get("sort") ?? "default";

		if (query.length > MAX_QUERY_LENGTH || !GetProductsRoute.isSort(sort)) {
			return Response.json({ code: "invalid-search" }, { status: 400 });
		}

		try {
			return Response.json(await this.getProducts.getProducts({ query, sort }));
		} catch (error: unknown) {
			if (error instanceof ProductCatalogUnavailableError) {
				return Response.json({ code: "catalog-unavailable" }, { status: 503 });
			}

			throw error;
		}
	}
}

// hosts/http/index.ts: COMPOSITION ROOT: same wiring as the web host, another driver
const productDirectory = new DummyJsonProductDirectoryAdapter(globalThis.fetch.bind(globalThis));
const getProductsRoute = new GetProductsRoute(new GetProducts(productDirectory));

// Mount a closure, not the bare method, which would lose `this`.
const routes = {
	"GET /products": (request: Request) => getProductsRoute.execute(request),
};
```

Test the route with a controlled `GetProductsPort`: valid search, rejected sort, and unavailable catalog. Authentication belongs in the route, which passes the caller to the port as plain data; the use case decides what that caller may access.

## Classes or functions

The pattern requires neither. The reference uses classes for entities, use cases, and adapters so that roles, implemented ports, and dependencies are visible; React components stay functions. Choose one style per codebase.

| Concern          | Class                                                                                    | Function                                                                         |
| ---------------- | ---------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| Port conformance | `implements GetProductsPort`                                                             | Factory with return type `GetProductsPort`                                       |
| Dependencies     | Constructor arguments in fields                                                          | Factory arguments in a closure                                                   |
| State            | Private field                                                                            | Closure variable, one store per factory call                                     |
| Validation       | Constructor throws                                                                       | Factory validates; callers must use the factory                                  |
| Substitution     | Inject an instance implementing the port                                                 | Inject an object implementing the same port                                      |
| Trade-off        | Named instances and explicit roles; care with method `this` when a method is handed over | Less class syntax and no `this`; closure state and factory use must remain clear |

## Hexagonal Architecture versus Clean Architecture

Both keep source imports pointing inward, with the inside owning contracts that the outside implements. `architecture-style-selection.md` owns the choice.

| Hexagonal Architecture                              | Clean Architecture (`architecture-style-clean.md`)   |
| --------------------------------------------------- | ---------------------------------------------------- |
| `domain/`                                           | `entities/` in an entity slice                       |
| Use case (`GetProducts`)                            | Interactor (`GetProductsInteractor`)                 |
| Driver port (`GetProductsPort`)                     | Input boundary (`UseCaseInputBoundary`)              |
| Returned plain data, formatted by the view          | Output boundary and presenter producing a view model |
| Driven port (`ProductDirectoryPort`)                | Gateway boundary (`ProductEntityGatewayBoundary`)    |
| Driven adapter (`DummyJsonProductDirectoryAdapter`) | Entity gateway plus data source                      |
| `hosts/<driver>`                                    | `hosts/<driver>` plus providers and hooks            |
| Thrown domain errors                                | `Result` values carrying a `DomainError`             |
| Slices are driver ports in one core                 | Slices are folders, each with its layers             |

## Functional alternative

The same ports with factories instead of classes:

```ts
// USE CASE: the factory receives the driven port and returns the driver port
const createGetBookmarks = (bookmarkStore: BookmarkStorePort): GetBookmarksPort => ({
	async getBookmarks() {
		const bookmarks = await bookmarkStore.getBookmarks();

		return bookmarks.map((bookmark) => bookmark.summarize());
	},
});

// DRIVEN ADAPTER: each call creates a separate store; the host calls this once and shares the port.
const createMemoryBookmarkStore = (): BookmarkStorePort => {
	let bookmarks: readonly Bookmark[] = [];

	return {
		async create(bookmark) {
			bookmarks = [...bookmarks.filter((current) => current.id !== bookmark.id), bookmark];
		},
		async getBookmarks() {
			return [...bookmarks];
		},
		async remove(id) {
			bookmarks = bookmarks.filter((bookmark) => bookmark.id !== id);
		},
	};
};
```
