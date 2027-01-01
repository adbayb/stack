# Architecture Style: Flat Examples

Worked code for the patterns in `architecture-style-flat.md`, one example per pattern. Load this file only when building the first slice of a pattern or when a worked example is needed; the core reference rules suffice for edits inside an existing slice. Imports and obvious types are omitted.

## Transaction script

A command behind HTTP: the behavior, then its transport handler.

```ts
// cancel-order/cancel-order.ts
type CancelOrderInput = Readonly<{ customerId: string; orderId: string }>;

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

// One named error per failure the handler maps; `OrderNotPendingError` has the same shape.
export class OrderNotFoundError extends Error {
	public override readonly name = "OrderNotFoundError";

	public constructor(orderId: string) {
		super(`Order ${orderId} does not exist`);
	}
}

// cancel-order/cancel-order-handler.ts: HTTP in and out, no rule; mounted by hosts/http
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

// hosts/http/index.ts: composition root, the only reader of the environment
const { DATABASE_URL: databaseUrl } = process.env;

if (!databaseUrl) {
	throw new Error("DATABASE_URL is required");
}

const database = createDatabase(databaseUrl);
const CANCEL_ORDER_PATH = /^\/orders\/([^/]+)\/cancel$/u;

export const handleRequest = async (request: Request): Promise<Response> => {
	const [, orderId] = CANCEL_ORDER_PATH.exec(new URL(request.url).pathname) ?? [];

	if (request.method !== "POST" || !orderId) {
		return Response.json({ code: "not-found" }, { status: 404 });
	}

	try {
		return await cancelOrderHandler(request, orderId, { authenticate, database });
	} catch (error: unknown) {
		const correlationId = crypto.randomUUID();

		// The details go to the log, the caller only gets the id.
		logger.error({ correlationId, error, event: "request-failed" });

		return Response.json({ code: "internal", correlationId }, { status: 500 });
	}
};
```

A query calling an external service directly, without a repository, port, or service layer:

```ts
// get-products/get-products.ts
const PRODUCTS_URL = "https://dummyjson.com/products/";
const REQUEST_TIMEOUT_MS = 10_000;

export const getProducts = async (
	{ query = "", sort = "default" }: GetProductsInput = {},
	get: CatalogGet = globalThis.fetch, // tests inject a fake
): Promise<readonly Product[]> => {
	try {
		const response = await get(PRODUCTS_URL, {
			signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
		});

		if (!response.ok) {
			throw new Error(`The product service returned HTTP ${response.status}`);
		}

		const term = query.trim().toLowerCase();

		const matching = toProducts(await response.json()).filter(({ title, brand = "" }) =>
			[title, brand].some((text) => text.toLowerCase().includes(term)),
		);

		if (sort === "default") {
			return matching;
		}

		return matching.toSorted((left, right) =>
			sort === "ascending" ? left.price - right.price : right.price - left.price,
		);
	} catch (error: unknown) {
		// Never an empty list: a failure must not look like "no product".
		throw new ProductCatalogUnavailableError("The product catalog is unavailable", {
			cause: error,
		});
	}
};

// The payload is `unknown` until every field read here is checked.
const toProducts = (payload: unknown): readonly Product[] => {
	if (!isRecord(payload) || !Array.isArray(payload.products)) {
		throw new Error("The product service returned an invalid catalog");
	}

	return payload.products.map((item: unknown) => {
		if (
			!isRecord(item) ||
			typeof item.id !== "number" ||
			typeof item.title !== "string" ||
			typeof item.price !== "number" ||
			typeof item.thumbnail !== "string" ||
			(item.brand !== undefined && typeof item.brand !== "string")
		) {
			throw new Error("The product service returned an invalid product");
		}

		const { id, title, brand, price, thumbnail } = item;

		return { id: String(id), title, brand, price, thumbnail };
	});
};

const isRecord = (input: unknown): input is Record<string, unknown> =>
	typeof input === "object" && input !== null;
```

State shared by two slices: the store lives in the entity slice, the rule in the command, and the view only renders and forwards.

```tsx
// bookmark/bookmark-store.ts: entity slice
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
			listeners.forEach((listener) => {
				listener();
			});
		},
		subscribe(listener) {
			listeners.add(listener);

			return () => {
				listeners.delete(listener);
			};
		},
	};
};

// toggle-bookmark/toggle-bookmark.ts
export const toggleBookmark = ({ item, store }: ToggleBookmarkInput) => {
	const bookmarks = store.get();

	store.set(
		isBookmarked(bookmarks, item.id)
			? bookmarks.filter((bookmark) => bookmark.id !== item.id)
			: [...bookmarks, item],
	);
};

export const isBookmarked = (bookmarks: readonly Bookmark[], id: Bookmark["id"]) =>
	bookmarks.some((bookmark) => bookmark.id === id);

// get-bookmarks/get-bookmarks.ts: a pure query, newest first
export const getBookmarks = ({ bookmarks }: GetBookmarksInput) => bookmarks.toReversed();

// toggle-bookmark/toggle-bookmark-button.tsx
export const ToggleBookmarkButton = ({ id, title, store }: ToggleBookmarkButtonProps) => {
	const bookmarks = useSyncExternalStore(store.subscribe, store.get, store.get);

	return (
		<Button
			onPress={() => {
				toggleBookmark({ item: { id, title }, store });
			}}
		>
			{isBookmarked(bookmarks, id) ? "Remove" : "Bookmark"}
		</Button>
	);
};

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
// refund-order/decide-refund.ts: FUNCTIONAL CORE, pure: every case, no I/O, the time passed in
type RefundDecision =
	| Readonly<{ amountCents: number; type: "approved" }>
	| Readonly<{ reason: "final-sale" | "too-late"; type: "rejected" }>;

const REFUND_WINDOW_MS = 30 * 86_400_000;

export const decideRefund = (order: RefundableOrder, now: Date): RefundDecision => {
	const { deliveredAt, isFinalSale, totalCents } = order;

	if (deliveredAt && isFinalSale) {
		return { reason: "final-sale", type: "rejected" };
	}

	if (deliveredAt && now.getTime() - deliveredAt.getTime() > REFUND_WINDOW_MS) {
		return { reason: "too-late", type: "rejected" };
	}

	return { amountCents: totalCents, type: "approved" };
};

// refund-order/refund-order.ts: IMPERATIVE SHELL, not pure: does the I/O, decides nothing
export const refundOrder = async (
	{ customerId, orderId, now }: RefundOrderInput,
	orders: Orders,
) => {
	// Load (I/O).
	const order = await orders.get(orderId);

	if (!order || order.customerId !== customerId) {
		throw new OrderNotFoundError(orderId);
	}

	// Decide (pure).
	const decision = decideRefund(order, now);

	if (decision.type === "approved") {
		// Store (I/O). Unique per order in storage: a retry or a concurrent call cannot refund twice.
		await orders.createRefund(orderId, decision.amountCents);
	}

	return decision;
};
```

## Domain model

Once shipping needs the same status rule as `cancelOrder` above, the rule and its error move to the entity slice:

```ts
// order/order.ts: the only place that knows the lifecycle
export const cancel = (order: Order): Order => {
	assertPending(order);

	return { ...order, status: "cancelled" };
};

export const ship = (order: Order): Order => {
	assertPending(order);

	return { ...order, status: "shipped" };
};

const assertPending = ({ id, status }: Order) => {
	if (status !== "pending") {
		throw new OrderNotPendingError(id);
	}
};

// cancel-order/cancel-order.ts: after the same lock and ownership check
const cancelled = cancel(order);

await transaction.updateOrder(cancelled.id, { status: cancelled.status });
await transaction.releaseStock(cancelled.items);
```

## Pipeline

```ts
// import-products/import-products.ts
type ImportProductsInput = Readonly<{
	lines: AsyncIterable<string>;
	/** Called once per invalid line, so rejected lines never accumulate in memory. */
	onRejectedLine: (line: string, lineNumber: number) => void;
	/** Must upsert by `sku`: a failed import is run again from the start. */
	upsertProducts: (rows: readonly ProductRow[]) => Promise<void>;
}>;

const BATCH_SIZE = 500;

export const importProducts = async (input: ImportProductsInput) => {
	const { lines, onRejectedLine, upsertProducts } = input;
	let batch: ProductRow[] = [];
	let importedCount = 0;
	let lineNumber = 0;

	const storeBatch = async () => {
		if (batch.length > 0) {
			await upsertProducts(batch);
			importedCount += batch.length;
			batch = [];
		}
	};

	// One line at a time: reading waits while a batch is being stored.
	for await (const line of lines) {
		const row = toProductRow(line);

		lineNumber += 1;

		if (row) {
			batch.push(row);
		} else {
			onRejectedLine(line, lineNumber);
		}

		if (batch.length === BATCH_SIZE) {
			await storeBatch();
		}
	}

	await storeBatch();

	return { importedCount };
};

// A pure step. It reads digits only, so "", "1e9", and "-1" are rejected and nothing is rounded.
const toProductRow = (line: string): ProductRow | undefined => {
	const [, sku, units, decimals = ""] = /^([^;]+);(\d{1,9})(?:\.(\d{1,2}))?$/u.exec(line) ?? [];

	return sku && units
		? { priceCents: Number(units) * 100 + Number(decimals.padEnd(2, "0")), sku }
		: undefined;
};
```

## MVVM

```tsx
// request-leave/request-leave.ts: model, a transaction script with its rule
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
type RequestLeaveState = Readonly<{
	draft: RequestLeaveInput;
	history: readonly RequestLeaveInput[];
	status: "editing" | "failed" | "saved" | "saving";
}>;

type RequestLeaveAction =
	| Readonly<{ change: Partial<RequestLeaveInput>; type: "changed" }>
	| Readonly<{ status: "failed" | "saved" | "saving"; type: "progressed" }>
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
	if (action.type === "progressed") {
		return { ...state, status: action.status };
	}

	// The draft being saved must stay the one displayed.
	if (state.status === "saving") {
		return state;
	}

	return action.type === "changed"
		? {
				draft: { ...state.draft, ...action.change },
				history: [...state.history, state.draft],
				status: "editing",
			}
		: {
				draft: state.history.at(-1) ?? state.draft,
				history: state.history.slice(0, -1),
				status: "editing",
			};
};

export const toRequestLeaveViewModel = ({ draft, history, status }: RequestLeaveState) => {
	const problem = findLeaveProblem(draft); // the rule stays in the model
	const isEditable = status === "editing" || status === "failed";

	return {
		...draft,
		canSubmit: isEditable && problem === undefined,
		canUndo: status !== "saving" && history.length > 0,
		message: problem === "end-before-start" ? "The end date is before the start date." : "",
		status,
	};
};

// request-leave/use-request-leave.ts: binds the viewmodel to React and the I/O callback
export const useRequestLeave = (createLeave: CreateLeave) => {
	const [state, dispatch] = useReducer(reduceRequestLeave, initialRequestLeaveState);

	const submit = async () => {
		dispatch({ status: "saving", type: "progressed" });

		try {
			await requestLeave(state.draft, createLeave);
			dispatch({ status: "saved", type: "progressed" });
		} catch {
			dispatch({ status: "failed", type: "progressed" });
		}
	};

	return { dispatch, submit, viewModel: toRequestLeaveViewModel(state) };
};

// request-leave/request-leave-view.tsx: renders and forwards, no decision
export const RequestLeaveView = ({ createLeave }: RequestLeaveViewProps) => {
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
			{/* ...end date, and an undo button enabled by viewModel.canUndo */}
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
