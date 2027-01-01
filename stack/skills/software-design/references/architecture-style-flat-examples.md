# Architecture Style: Flat Examples

Worked code for the patterns in `architecture-style-flat.md`. Load this file only when building the first slice of a pattern or when a worked example is needed; the core reference rules suffice for edits inside an existing slice.

## Transaction script

```ts
// cancel-order/cancel-order.ts
export type CancelOrderInput = Readonly<{ orderId: string }>;

export const cancelOrder = async (input: CancelOrderInput, database: Database): Promise<void> => {
	// Both writes succeed or fail together, and the row lock blocks a concurrent shipment.
	await database.transaction(async (transaction) => {
		const order = await transaction.getOrderForUpdate(input.orderId);

		if (!order) {
			throw new Error(`Order ${input.orderId} does not exist`);
		}

		if (order.status !== "pending") {
			throw new Error("Only a pending order can be cancelled");
		}

		await transaction.updateOrder(order.id, { status: "cancelled" });
		await transaction.releaseStock(order.items);
	});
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
	total: number;
}>;
type RefundDecision =
	| Readonly<{ amount: number; type: "approved" }>
	| Readonly<{ reason: "final-sale" | "too-late"; type: "rejected" }>;

const REFUND_WINDOW_DAYS = 30;
const DAY_MS = 86_400_000;

export const decideRefund = (order: RefundableOrder, now: Date): RefundDecision => {
	if (!order.deliveredAt) {
		return { amount: order.total, type: "approved" };
	}

	if (order.isFinalSale) {
		return { reason: "final-sale", type: "rejected" };
	}

	const daysSinceDelivery = (now.getTime() - order.deliveredAt.getTime()) / DAY_MS;

	return daysSinceDelivery > REFUND_WINDOW_DAYS
		? { reason: "too-late", type: "rejected" }
		: { amount: order.total, type: "approved" };
};

// refund-order/refund-order.ts: load, decide, store
export const refundOrder = async ({ orderId, now }: RefundOrderInput, orders: Orders) => {
	const decision = decideRefund(await orders.get(orderId), now);

	if (decision.type === "approved") {
		await orders.createRefund(orderId, decision.amount);
	}

	return decision;
};
```

## Domain model

```ts
// order/order.ts: entity slice, the only place that knows the lifecycle
export type Order = Readonly<{
	id: string;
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

const assertPending = ({ id, status }: Order) => {
	if (status !== "pending") {
		throw new Error(`Order ${id} is ${status}, not pending`);
	}
};

// cancel-order/cancel-order.ts: the body of the database transaction
const order = await transaction.getOrderForUpdate(input.orderId);

if (!order) {
	throw new Error(`Order ${input.orderId} does not exist`);
}

const cancelled = cancel(order);

await transaction.updateOrder(cancelled.id, { status: cancelled.status });
await transaction.releaseStock(cancelled.items);
```

## Pipeline

```ts
// import-products/import-products.ts
type ProductRow = Readonly<{ price: number; sku: string }>;
type UpsertProducts = (rows: readonly ProductRow[]) => Promise<void>;

const BATCH_SIZE = 500;

/** `upsertProducts` must upsert by `sku`: a failed import is run again from the start. */
export const importProducts = async (
	lines: AsyncIterable<string>,
	upsertProducts: UpsertProducts,
) => {
	const rejectedLines: string[] = [];
	let importedCount = 0;

	const rows = parseRows(lines, (line) => {
		rejectedLines.push(line);
	});

	for await (const batch of toBatches(rows, BATCH_SIZE)) {
		await upsertProducts(batch);
		importedCount += batch.length;
	}

	return { rejectedLines, importedCount };
};

async function* parseRows(lines: AsyncIterable<string>, onRejected: (line: string) => void) {
	for await (const line of lines) {
		const [sku, price] = line.split(";");

		if (sku && price && Number(price) >= 0) {
			yield { price: Number(price), sku };
		} else {
			onRejected(line);
		}
	}
}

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
