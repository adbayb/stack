# Architecture Style: Flat Examples

Worked code for the patterns in `architecture-style-flat.md`. Load this file only when building the first slice of a pattern or when a worked example is needed; the core reference rules suffice for edits inside an existing slice.

## Transaction script

```ts
// cancel-order/cancel-order.ts
export type CancelOrderInput = Readonly<{ customerId: string; orderId: string }>;

export const cancelOrder = async (input: CancelOrderInput, database: Database): Promise<void> => {
	// Both writes succeed or fail together, and the row lock blocks a concurrent shipment.
	await database.transaction(async (transaction) => {
		const order = await transaction.getOrderForUpdate(input.orderId);

		// Another customer's order looks missing, so callers cannot probe for identifiers.
		if (!order || order.customerId !== input.customerId) {
			throw new OrderNotFoundError(input.orderId);
		}

		if (order.status !== "pending") {
			throw new OrderNotPendingError(order.id);
		}

		await transaction.updateOrder(order.id, { status: "cancelled" });
		await transaction.releaseStock(order.items);
	});
};

// The handler maps each named failure to a status, such as 404 and 409.
export class OrderNotFoundError extends Error {
	public override readonly name = "OrderNotFoundError";

	public constructor(orderId: string) {
		super(`Order ${orderId} does not exist`);
	}
}

export class OrderNotPendingError extends Error {
	public override readonly name = "OrderNotPendingError";

	public constructor(orderId: string) {
		super(`Order ${orderId} is not pending`);
	}
}
```

```ts
// cancel-order/cancel-order-handler.ts: HTTP in and out, no rule
type CancelOrderDependencies = Readonly<{
	authenticate: (request: Request) => Promise<Readonly<{ customerId: string }> | undefined>;
	database: Database;
}>;

export const cancelOrderHandler = async (
	request: Request,
	orderId: string,
	{ authenticate, database }: CancelOrderDependencies,
): Promise<Response> => {
	const caller = await authenticate(request);

	if (!caller) {
		return Response.json({ code: "unauthenticated" }, { status: 401 });
	}

	try {
		await cancelOrder({ customerId: caller.customerId, orderId }, database);

		return new Response(undefined, { status: 204 });
	} catch (error: unknown) {
		if (error instanceof OrderNotFoundError) {
			return Response.json({ code: "order-not-found" }, { status: 404 });
		}

		if (error instanceof OrderNotPendingError) {
			return Response.json({ code: "order-not-pending" }, { status: 409 });
		}

		// Unexpected: the host logs it and answers 500.
		throw error;
	}
};

// hosts/http/config.ts: the only reader of the environment
export const getConfig = (environment: Readonly<Record<string, string | undefined>>) => {
	const { DATABASE_URL: databaseUrl } = environment;

	if (!databaseUrl) {
		throw new Error("DATABASE_URL is required");
	}

	return { databaseUrl };
};

// hosts/http/index.ts: composition root
const config = getConfig(process.env);
const database = createDatabase(config.databaseUrl);
const CANCEL_ORDER_PATH = /^\/orders\/([^/]+)\/cancel$/u;

const route = async (request: Request): Promise<Response> => {
	const [, orderId] = CANCEL_ORDER_PATH.exec(new URL(request.url).pathname) ?? [];

	return request.method === "POST" && orderId
		? cancelOrderHandler(request, orderId, { authenticate, database })
		: Response.json({ code: "not-found" }, { status: 404 });
};

export default {
	async fetch(request: Request): Promise<Response> {
		const correlationId = crypto.randomUUID();

		try {
			return await route(request);
		} catch (error: unknown) {
			logger.error({ correlationId, error, event: "request-failed" });

			return Response.json({ code: "internal", correlationId }, { status: 500 });
		}
	},
};
```

A query calling an external service directly: no repository, port, or service layer.

```ts
// get-products/get-products.ts: requests, validates, filters, sorts
export type GetProductsInput = Readonly<{
	query?: string;
	sort?: ProductSort;
}>;

export type ProductSort = "ascending" | "default" | "descending";

const PRODUCTS_URL = "https://dummyjson.com/products/";
const REQUEST_TIMEOUT_MS = 10_000;

type CatalogGet = (input: string, init?: RequestInit) => Promise<Response> | Response;

export class ProductCatalogUnavailableError extends Error {
	public constructor(message: string, options?: ErrorOptions) {
		super(message, options);
		this.name = "ProductCatalogUnavailableError";
	}
}

const toProduct = (input: unknown): Product => {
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

	return {
		id: String(input.id),
		title: input.title,
		brand: "brand" in input && typeof input.brand === "string" ? input.brand : undefined,
		price: input.price,
		thumbnail: input.thumbnail,
	};
};

/**
 * Finds products from the catalog and applies title, brand, and price criteria.
 *
 * @param input - Search and sort criteria.
 * @param get - Fetch implementation used to request the catalog.
 * @returns Matching products in the requested order.
 */
export const getProducts = async (
	input: GetProductsInput = {},
	get: CatalogGet = globalThis.fetch,
): Promise<readonly Product[]> => {
	const { query = "", sort = "default" } = input;

	try {
		const response = await get(PRODUCTS_URL, {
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

		const term = query.trim().toLocaleLowerCase("en-US");

		const matching = body.products.map(toProduct).filter((product) => {
			return (
				product.title.toLocaleLowerCase("en-US").includes(term) ||
				product.brand?.toLocaleLowerCase("en-US").includes(term) === true
			);
		});

		if (sort === "ascending") {
			return matching.toSorted((left, right) => {
				return left.price - right.price;
			});
		}

		if (sort === "descending") {
			return matching.toSorted((left, right) => {
				return right.price - left.price;
			});
		}

		return matching;
	} catch (error: unknown) {
		throw new ProductCatalogUnavailableError("The product catalog is unavailable", {
			cause: error,
		});
	}
};
```

```ts
// bookmark/bookmark-store.ts: entity slice, state shared by the bookmark slices
export type BookmarkStore = Readonly<{
	/** Returns the same reference until the next `set`. */
	get: () => readonly Bookmark[];
	set: (bookmarks: readonly Bookmark[]) => void;
	/** Calls the listener after each `set` and returns the function that stops it. */
	subscribe: (listener: () => void) => () => void;
}>;

export const createBookmarkStore = (): BookmarkStore => {
	const listeners = new Set<() => void>();
	let current: readonly Bookmark[] = [];

	return {
		get: () => current,
		set(bookmarks) {
			current = bookmarks;

			for (const listener of listeners) {
				listener();
			}
		},
		subscribe(listener) {
			listeners.add(listener);

			return () => {
				listeners.delete(listener);
			};
		},
	};
};

// toggle-bookmark/toggle-bookmark.ts: load, decide, store
type ToggleBookmarkInput = Readonly<{ item: Bookmark; store: BookmarkStore }>;

export const toggleBookmark = (input: ToggleBookmarkInput) => {
	const { item, store } = input;
	const bookmarks = store.get();

	if (isBookmarked(bookmarks, item.id)) {
		store.set(
			bookmarks.filter((bookmark) => {
				return bookmark.id !== item.id;
			}),
		);

		return;
	}

	store.set([...bookmarks, item]);
};

export const isBookmarked = (bookmarks: readonly Bookmark[], id: Bookmark["id"]) => {
	return bookmarks.some((bookmark) => {
		return bookmark.id === id;
	});
};

// get-bookmarks/get-bookmarks.ts: the query is a pure function, newest first
type GetBookmarksInput = Readonly<{ bookmarks: readonly Bookmark[] }>;

export const getBookmarks = (input: GetBookmarksInput): readonly Bookmark[] => {
	return input.bookmarks.toReversed();
};
```

```tsx
// toggle-bookmark/toggle-bookmark-button.tsx: renders and forwards
export const ToggleBookmarkButton = (props: ToggleBookmarkButtonProps) => {
	const { id, title, store } = props;
	const bookmarks = useSyncExternalStore(store.subscribe, store.get, store.get);
	const isSaved = isBookmarked(bookmarks, id);

	return (
		<Button
			onPress={() => {
				toggleBookmark({ item: { id, title }, store });
			}}
			variant={isSaved ? "secondary" : "primary"}
		>
			{isSaved ? "Remove" : "Bookmark"}
		</Button>
	);
};
```

```ts
// toggle-bookmark/toggle-bookmark.test.ts: a real store, no doubles
test("should remove an item that is already saved", () => {
	const store = createBookmarkStore();
	const item = { id: "1", title: "First" };

	toggleBookmark({ item, store });
	toggleBookmark({ item, store });

	expect(store.get()).toStrictEqual([]);
});
```

## Functional core

```ts
// refund-order/decide-refund.ts: every case, no I/O
type RefundableOrder = Readonly<{
	deliveredAt: Date | undefined;
	isFinalSale: boolean;
	/** Amount in cents, so refunds stay exact. */
	totalCents: number;
}>;
type RefundDecision =
	| Readonly<{ amountCents: number; type: "approved" }>
	| Readonly<{ reason: "final-sale" | "too-late"; type: "rejected" }>;

const REFUND_WINDOW_DAYS = 30;
const DAY_MS = 86_400_000;

export const decideRefund = (order: RefundableOrder, now: Date): RefundDecision => {
	if (!order.deliveredAt) {
		return { amountCents: order.totalCents, type: "approved" };
	}

	if (order.isFinalSale) {
		return { reason: "final-sale", type: "rejected" };
	}

	const daysSinceDelivery = (now.getTime() - order.deliveredAt.getTime()) / DAY_MS;

	return daysSinceDelivery > REFUND_WINDOW_DAYS
		? { reason: "too-late", type: "rejected" }
		: { amountCents: order.totalCents, type: "approved" };
};

// refund-order/refund-order.ts: load, decide, store
export const refundOrder = async (
	{ customerId, orderId, now }: RefundOrderInput,
	orders: Orders,
) => {
	const order = await orders.get(orderId);

	if (!order || order.customerId !== customerId) {
		throw new OrderNotFoundError(orderId);
	}

	const decision = decideRefund(order, now);

	if (decision.type === "approved") {
		// Unique per order in storage: a retry or a concurrent call cannot refund twice.
		await orders.createRefund(orderId, decision.amountCents);
	}

	return decision;
};
```

## Domain model

```ts
// order/order.ts: entity slice, the only place that knows the lifecycle
export type Order = Readonly<{
	id: string;
	customerId: string;
	items: readonly OrderItem[];
	status: "cancelled" | "pending" | "shipped";
}>;

export const cancel = (order: Order): Order => {
	assertPending(order);

	return { ...order, status: "cancelled" };
};

export const ship = (order: Order): Order => {
	assertPending(order);

	return { ...order, status: "shipped" };
};

// `OrderNotPendingError` moves here with the rule it reports.
const assertPending = ({ id, status }: Order) => {
	if (status !== "pending") {
		throw new OrderNotPendingError(id);
	}
};

// cancel-order/cancel-order.ts: the body of the database transaction
const order = await transaction.getOrderForUpdate(input.orderId);

if (!order || order.customerId !== input.customerId) {
	throw new OrderNotFoundError(input.orderId);
}

const cancelled = cancel(order);

await transaction.updateOrder(cancelled.id, { status: cancelled.status });
await transaction.releaseStock(cancelled.items);
```

## Pipeline

```ts
// import-products/import-products.ts
type ProductRow = Readonly<{ priceCents: number; sku: string }>;
type RejectedLine = Readonly<{ line: string; lineNumber: number }>;
type UpsertProducts = (rows: readonly ProductRow[]) => Promise<void>;

const BATCH_SIZE = 500;

type ImportProductsInput = Readonly<{
	lines: AsyncIterable<string>;
	/** Called once per invalid line, so rejected lines never accumulate in memory. */
	onRejectedLine: (rejected: RejectedLine) => void;
	/** Must upsert by `sku`: a failed import is run again from the start. */
	upsertProducts: UpsertProducts;
}>;

export const importProducts = async (input: ImportProductsInput) => {
	const { lines, onRejectedLine, upsertProducts } = input;
	let importedCount = 0;

	for await (const batch of toBatches(parseRows(lines, onRejectedLine), BATCH_SIZE)) {
		await upsertProducts(batch);
		importedCount += batch.length;
	}

	return { importedCount };
};

async function* parseRows(
	lines: AsyncIterable<string>,
	onRejectedLine: ImportProductsInput["onRejectedLine"],
): AsyncGenerator<ProductRow> {
	let lineNumber = 0;

	for await (const line of lines) {
		lineNumber += 1;

		const [sku, price = ""] = line.split(";");
		const priceCents = toCents(price);

		if (sku && priceCents !== undefined) {
			yield { priceCents, sku };
		} else {
			onRejectedLine({ line, lineNumber });
		}
	}
}

// Reads digits only, so "", "1e9", "-1", and "Infinity" are rejected and no rounding happens.
const toCents = (price: string) => {
	const [, units, decimals = ""] = /^(\d{1,9})(?:\.(\d{1,2}))?$/u.exec(price) ?? [];

	return units === undefined ? undefined : Number(units) * 100 + Number(decimals.padEnd(2, "0"));
};

async function* toBatches<Item>(items: AsyncIterable<Item>, size: number) {
	let batch: Item[] = [];

	for await (const item of items) {
		batch.push(item);

		if (batch.length === size) {
			yield batch;
			batch = [];
		}
	}

	if (batch.length > 0) {
		yield batch;
	}
}
```

## MVVM

```ts
// request-leave/request-leave.ts: model
export type RequestLeaveInput = Readonly<{ startDate: string; endDate: string }>;
export type CreateLeave = (input: RequestLeaveInput) => Promise<void>;

export const requestLeave = async (input: RequestLeaveInput, createLeave: CreateLeave) => {
	const problem = findLeaveProblem(input);

	if (problem) {
		throw new Error(`Invalid leave request: ${problem}`);
	}

	await createLeave(input);
};

export const findLeaveProblem = ({ startDate, endDate }: RequestLeaveInput) => {
	if (!startDate || !endDate) {
		return "missing-date";
	}

	// ISO dates sort as text.
	return endDate < startDate ? "end-before-start" : undefined;
};

// request-leave/request-leave-view-model.ts: view state, no React and no I/O
export type RequestLeaveState = Readonly<{
	draft: RequestLeaveInput;
	history: readonly RequestLeaveInput[];
	status: "editing" | "failed" | "saved" | "saving";
}>;

export type RequestLeaveAction =
	| Readonly<{ change: Partial<RequestLeaveInput>; type: "changed" }>
	| Readonly<{ status: "failed" | "saved"; type: "settled" }>
	| Readonly<{ type: "submitted" }>
	| Readonly<{ type: "undone" }>;

export const initialRequestLeaveState: RequestLeaveState = {
	draft: { startDate: "", endDate: "" },
	history: [],
	status: "editing",
};

export const reduceRequestLeave = (
	state: RequestLeaveState,
	action: RequestLeaveAction,
): RequestLeaveState => {
	if (action.type === "settled") {
		return { ...state, status: action.status };
	}

	// The draft being saved must stay the one displayed.
	if (state.status === "saving") {
		return state;
	}

	switch (action.type) {
		case "changed":
			return {
				draft: { ...state.draft, ...action.change },
				history: [...state.history, state.draft],
				status: "editing",
			};
		case "submitted":
			return { ...state, status: "saving" };
		case "undone":
			return {
				draft: state.history.at(-1) ?? state.draft,
				history: state.history.slice(0, -1),
				status: "editing",
			};
	}
};

export const toRequestLeaveViewModel = ({ draft, history, status }: RequestLeaveState) => {
	const problem = findLeaveProblem(draft);
	const isEditable = status === "editing" || status === "failed";

	return {
		...draft,
		canSubmit: isEditable && problem === undefined,
		canUndo: status !== "saving" && history.length > 0,
		message:
			problem === "end-before-start" ? "The end date cannot be before the start date." : "",
		status,
	};
};

// request-leave/use-request-leave.ts: binding, the only file that knows React and the I/O callback
export const useRequestLeave = (createLeave: CreateLeave) => {
	const [state, dispatch] = useReducer(reduceRequestLeave, initialRequestLeaveState);

	const submit = async () => {
		dispatch({ type: "submitted" });

		try {
			await requestLeave(state.draft, createLeave);
			dispatch({ status: "saved", type: "settled" });
		} catch {
			dispatch({ status: "failed", type: "settled" });
		}
	};

	return { dispatch, submit, viewModel: toRequestLeaveViewModel(state) };
};
```

```tsx
// request-leave/request-leave-view.tsx: the host passes createLeave
export const RequestLeaveView = ({ createLeave }: { readonly createLeave: CreateLeave }) => {
	const { dispatch, submit, viewModel } = useRequestLeave(createLeave);

	return (
		<form
			onSubmit={(event) => {
				event.preventDefault();
				void submit();
			}}
		>
			<DateInput
				label="Start"
				onChange={(startDate) => {
					dispatch({ change: { startDate }, type: "changed" });
				}}
				value={viewModel.startDate}
			/>
			{/* ...end date, undo button, and status */}
			<p role="alert">{viewModel.message}</p>
			<button
				disabled={!viewModel.canSubmit}
				type="submit"
			>
				Request
			</button>
		</form>
	);
};
```

```ts
// request-leave/request-leave-view-model.test.ts: no rendering
test("should restore the previous draft on undo", () => {
	const changed = reduceRequestLeave(initialRequestLeaveState, {
		change: { startDate: "2030-01-02" },
		type: "changed",
	});
	const undone = reduceRequestLeave(changed, { type: "undone" });

	expect(toRequestLeaveViewModel(undone)).toMatchObject({ canUndo: false, startDate: "" });
});
```
