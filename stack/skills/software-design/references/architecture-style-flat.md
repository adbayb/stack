# Architecture Style: Flat

The default inner style: a slice is one folder of plain files, without layers or ports. It follows the reference implementation at https://github.com/adbayb/vertical-slice-architecture (a TypeScript and React catalog: browse products, toggle bookmarks, list bookmarks). Names and files below are TypeScript; apply the target language's conventions (`code-language-conventions.md`). This reference is exempt from the line budget: keep it exhaustive.

`architecture-modules-and-slices.md` owns where slices live and how they interact, with or without modules. This file owns what a flat slice contains and which pattern it uses.

## Structure

`<unit>` is `src/modules/<module>/`, or `src/` when there is one module.

```text
<unit>/
├── get-products/                    # query with UI
│   ├── get-products.ts              # behavior: one function
│   ├── get-products-view.tsx        # UI, owns its local view state
│   ├── get-products.test.ts
│   └── index.ts                     # exports the view only
├── cancel-order/                    # backend command
│   ├── cancel-order.ts
│   ├── cancel-order-handler.ts      # HTTP translation, mounted by hosts/http
│   ├── cancel-order.test.ts
│   └── index.ts
├── refund-order/                    # functional core: one hard decision
│   ├── decide-refund.ts             # the decision, pure
│   ├── refund-order.ts              # loads, decides, stores
│   ├── decide-refund.test.ts
│   ├── refund-order.test.ts
│   └── index.ts
├── request-leave/                   # MVVM: hard view state
│   ├── request-leave.ts             # model: behavior and rules
│   ├── request-leave-view-model.ts  # view state and transitions, pure
│   ├── use-request-leave.ts         # binds the viewmodel to React
│   ├── request-leave-view.tsx
│   ├── request-leave-view-model.test.ts
│   └── index.ts
└── bookmark/                        # entity slice
    ├── bookmark.ts                  # model
    ├── bookmark-store.ts            # state shared by the feature slices
    └── index.ts
```

A slice holds only the files its capability needs.

## Naming

| Element        | Form                                     | Example                                   |
| -------------- | ---------------------------------------- | ----------------------------------------- |
| Behavior       | slice name, as file and function         | `toggle-bookmark.ts`, `toggleBookmark`    |
| Input          | function name + `Input`                  | `ToggleBookmarkInput`                     |
| View           | slice name + `View`, or its UI role      | `GetProductsView`, `ToggleBookmarkButton` |
| Handler        | slice name + `Handler`                   | `cancelOrderHandler`                      |
| Decision       | `decide-<noun>.ts`, as file and function | `decide-refund.ts`, `decideRefund`        |
| Viewmodel      | slice name + `-view-model`               | `request-leave-view-model.ts`             |
| Viewmodel hook | `use-<slice>.ts`, `use<Slice>`           | `use-request-leave.ts`, `useRequestLeave` |
| Store          | `create<Entity>Store`                    | `createBookmarkStore`                     |

## Rules

- Prefer pure functions for queries and rules: explicit input, returned output, no mutation of the input. Keep I/O at the slice edge and pass it as a parameter when a test needs to replace it.
- Use functions by default. Use a class only for stateful collaborators, lifecycle management, or invariants that need encapsulation.
- Add no repository, service, port, adapter, event bus, or dependency injection layer: without a replaceable provider or a second driver they are indirection only. When one is really needed, the slice has outgrown the flat style.
- State used by one slice stays in it. State used by several feature slices lives in the store of their entity slice; the host creates the store and passes it in.
- The view renders and forwards; it contains no rule. The handler translates the transport (request, status code) and calls the behavior.

## Choose the pattern

Ask what is hard in the slice. The first four patterns organize behavior; MVVM organizes UI state and combines with any of them.

| What is hard                               | Pattern            | Typical slices                                                         | Move on when                                                                             |
| ------------------------------------------ | ------------------ | ---------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| Nothing, or the order of the steps         | Transaction script | CRUD, endpoints, jobs, commands, queries                               | One step becomes a hard decision: functional core                                        |
| One decision with many cases               | Functional core    | Refund amount, eligibility, shipping cost                              | Other operations need the same rule: domain model                                        |
| Rules that several operations must respect | Domain model       | Order lifecycle, booking conflicts, quotas                             | Rules also need isolation from I/O or several drivers: `architecture-style-hexagonal.md` |
| Volume, or a chain of transformations      | Pipeline           | File imports, exports, synchronizations                                | Steps need their own scaling or restart: a queue or job tool                             |
| View state                                 | MVVM               | Multi-step or cross-field forms, drafts, undo, editors, bulk selection | The complexity turns out to be business rules: domain model                              |

A project mixes them freely: each slice takes the pattern it needs. A view with a few `useState` calls, a filter, or an open drawer needs no MVVM.

## Transaction script

One procedure handles one request from start to end (https://martinfowler.com/eaaCatalog/transactionScript.html).

- Name the procedure after the slice. Validate the input, load data, calculate, store, and return, in that order and in one readable function.
- Call the database or API directly or through a thin wrapper. Pass that call as a parameter when a test must replace it.
- Extract a shared subtask as a helper function in the same slice, not as a service layer.
- The pattern alone does not make a multi-step write atomic: open a database transaction when the steps must succeed together.

Backend command with explicit I/O:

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

UI command and query over a shared in-memory store, as in the reference:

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

// toggle-bookmark/toggle-bookmark.ts: load, decide, store
type ToggleBookmarkInput = Readonly<{ item: Bookmark; store: BookmarkStore }>;

export const toggleBookmark = ({ item, store }: ToggleBookmarkInput) => {
	const bookmarks = store.get();

	if (isBookmarked(bookmarks, item.id)) {
		store.set(bookmarks.filter(({ id }) => id !== item.id));

		return;
	}

	store.set([...bookmarks, item]);
};

export const isBookmarked = (bookmarks: readonly Bookmark[], id: Bookmark["id"]) => {
	return bookmarks.some((bookmark) => bookmark.id === id);
};

// get-bookmarks/get-bookmarks.ts: the query is a pure function, newest first
export const getBookmarks = ({ bookmarks }: GetBookmarksInput): readonly Bookmark[] => {
	return bookmarks.toReversed();
};
```

```tsx
// toggle-bookmark/toggle-bookmark-button.tsx: renders and forwards
export const ToggleBookmarkButton = ({ id, title, store }: ToggleBookmarkButtonProps) => {
	const bookmarks = useSyncExternalStore(store.subscribe, store.get, store.get);

	return (
		<Button
			onPress={() => {
				toggleBookmark({ item: { id, title }, store });
			}}
		>
			{isBookmarked(bookmarks, id) ? "Saved" : "Save for later"}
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

The procedure keeps its order, but its decision moves to a pure function in the same slice: load, decide, store (https://www.destroyallsoftware.com/screencasts/catalog/functional-core-imperative-shell).

- The core receives everything it needs as plain values, the current time included, and returns a decision as data. It performs nothing.
- The procedure around it does the I/O and contains no branch of the rule.
- Test each case on the core without doubles, then the procedure once per outcome.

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

When cancelling, shipping, and editing an order all check its status, give the rule one owner: pure functions or a class in the entity slice. Each feature slice stays a short procedure that loads, asks the model, and stores.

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

The model knows no database, framework, or JSON shape. Test it without any setup.

## Pipeline

Data flows through small steps, each reading the output of the previous one (https://www.enterpriseintegrationpatterns.com/patterns/messaging/PipesAndFilters.html). Use it when the data does not fit in memory, or when a script turns into a list of transformations. For a few in-memory items, chained array methods are enough.

- Keep each step a function with one input and one output; keep reading and writing at the two ends.
- Stream and write in batches, so memory use does not grow with the input.
- Decide what an invalid item does. Here it is reported and the others continue; when the import must be all or nothing, use one transaction instead.
- Make the write idempotent, such as an upsert by key, so a failed run can start again.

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

The reference repository has no MVVM slice; these rules are this skill's own.

- **Model:** the slice's behavior and rules, here a transaction script. It knows no view state.
- **Viewmodel:** the view state, its transitions, and the values the view displays. It is pure: data access arrives as a parameter of the binding, and rules come from the model. Test it without rendering.
- **View:** renders the viewmodel and forwards user actions. No decisions.
- In React, a pure reducer, a function deriving the displayed values, and a thin hook are enough: no observable library or base class.
- It also fits the web adapters that drive a hexagon (`architecture-style-hexagonal.md`). In Clean, the presenter already produces a view model: do not add a second one for output formatting.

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

## Other patterns

These come up often but need no pattern of their own in a flat slice:

| Pattern                 | Use instead                                                                                                                                  |
| ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| MVC                     | The handler or view with its behavior already splits these roles; keep a framework's own MVC conventions                                     |
| MVP                     | MVVM in a flat slice; Clean has presenters                                                                                                   |
| Active Record           | Follow the framework when it is built on it, with rules shared by operations on the record; do not add it otherwise                          |
| State machine           | A union of statuses with guarded transitions, in the domain model or the viewmodel; a library only when nested or parallel states exist      |
| CQRS                    | Queries and commands are already separate slices; a separate read model needs a measured problem                                             |
| Saga or workflow engine | Idempotency and recovery rules of `design-cohesion-coupling.md` and `design-api-surface.md`; an engine only when steps must survive restarts |

## Grow

Change only the slice that hurts; its neighbors and the host keep using the same `index.ts`.

| Signal inside the slice                                    | Change                                                                                                 |
| ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| One procedure is long but has one flow                     | Extract private helper functions in the same folder                                                    |
| One decision hides the flow of the procedure               | Functional core in the same slice                                                                      |
| Input volume or transformations dominate                   | Pipeline                                                                                               |
| The same rule recurs across operations                     | Domain model in the entity slice                                                                       |
| View state is the hard part                                | MVVM                                                                                                   |
| I/O must be replaceable, or several drivers call the rules | Put a hexagon inside the slice, or the module when slices share it (`architecture-style-hexagonal.md`) |
| At least two Clean signals are present                     | Apply `architecture-style-clean.md` to the module                                                      |
