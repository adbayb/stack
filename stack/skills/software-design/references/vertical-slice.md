# Vertical Slice Architecture

Code grouped by capability, each slice using the simplest inner design that fits, following the reference implementation at https://github.com/adbayb/vertical-slice-architecture (a TypeScript and React catalog: browse products, toggle bookmarks, list bookmarks) and Jimmy Bogard's description (https://www.jimmybogard.com/vertical-slice-architecture/). Goal: maximize cohesion inside a slice, minimize coupling between slices. Names and files below are TypeScript; apply the target language's conventions (`language-conventions.md`). This reference is exempt from the line budget: keep it exhaustive.

Vertical slicing decides where code lives, not how it is built inside. A slice can be flat, hexagonal, or Clean, and neighbors can differ. This reference owns the slice folder and flat slices; `architecture-styles.md` owns the choice, and `hexagonal.md` and `clean-architecture.md` own their inner structure.

## Structure

```text
src/
├── get-products/                    # query slice: verb phrase
│   ├── get-products.ts              # behavior: input type, output type, one function
│   ├── get-products-view.tsx        # UI of this capability, owns its local view state
│   ├── get-products.test.ts
│   └── index.ts                     # slice API: only what the outside consumes
├── toggle-bookmark/                 # command slice
│   ├── toggle-bookmark.ts           # pure state transition
│   ├── toggle-bookmark-button.tsx
│   ├── toggle-bookmark.test.ts
│   └── index.ts
├── get-bookmarks/
│   ├── get-bookmarks.ts
│   ├── get-bookmarks-view.tsx
│   ├── get-bookmarks.test.ts
│   └── index.ts
├── host/                            # composition root, never exported from the package
│   ├── app.tsx                      # composes slices, owns application-wide state
│   └── main.tsx                     # runtime entry
└── index.ts                         # package API: re-exports what the host consumes
```

There is no `features/` container, no horizontal `components/`, `services/`, or `repositories/` folder, and no `shared/` folder until the sharing threshold (`cohesion-coupling.md`) is met. A slice holds only the files its capability needs: a backend slice has a handler instead of a view, a pure command may have no UI.

## Naming

| Element       | Form                                    | Example                                   |
| ------------- | --------------------------------------- | ----------------------------------------- |
| Slice folder  | verb phrase `<verb>-<noun>`, kebab-case | `get-products/`, `toggle-bookmark/`       |
| Behavior file | slice name                              | `toggle-bookmark.ts`                      |
| Behavior      | slice name as a function                | `toggleBookmark`                          |
| Input         | function name + `Input`                 | `ToggleBookmarkInput`                     |
| View          | slice name + `View`, or its UI role     | `GetProductsView`, `ToggleBookmarkButton` |
| Slot prop     | `<purpose>Slot`                         | `actionSlot`                              |
| Test          | behavior file + `.test`                 | `toggle-bookmark.test.ts`                 |
| Host          | `host/`                                 | `host/app.tsx`, `host/main.tsx`           |

## Rules

### Slice boundary

- One slice per capability: a request, command, or query a user or caller can name. Keep its behavior, UI or handler, data access, mapping, and tests together, so a change to the capability has one home.
- Merge two slices when they always change together; split one when its parts change for different reasons.
- Expose the minimum through the slice `index.ts`. Keep query helpers, input types, and internal models unexported until a consumer exists. The package `index.ts` re-exports only what the host or published consumers use.
- Test internal behavior by importing its file directly inside the slice; test a public command through the slice entry point.

### Communication between slices

Prefer the first option that works:

1. **Host composition:** the host renders or calls both slices and passes data between them.
2. **Consumer-owned slot or callback:** the slice that needs foreign UI or behavior declares a prop (`actionSlot`), and the host fills it. Neither slice knows the other.
3. **Explicit contract:** import another slice's `index.ts` when the dependency is real, one-way, and stable. Vertical slicing does not ban this; it bans deep imports and cycles.
4. **Domain event:** only for independent reactions that accept eventual consistency (`cohesion-coupling.md`).

- Duplicate small contracts deliberately. `Bookmark` and `ToggleBookmarkItem` are both `{ id, title }`, yet each slice owns its own: they are separate contracts that may diverge, not one piece of knowledge. Duplicated business rules are different; give those one owner.
- State used by one slice stays in it (filters, open drawer). State used by several slices belongs to the host, which passes the current value in and applies the returned value.

### Inside a flat slice

- Use a transaction script by default, and move to another pattern only on its signal (Patterns inside a slice, below).
- Prefer pure functions for queries and transitions: explicit input, returned output, no mutation of the input. Keep I/O at the slice edge and pass it as a parameter when a test needs to replace it.
- Use functions by default. Use a class inside a slice only for stateful collaborators, lifecycle management, or invariants that need encapsulation.
- Add no repository, service, port, adapter, event bus, or dependency injection layer without a present boundary to protect: with no replaceable I/O or complex invariant they are indirection only.

### Host

- The host is the only place that knows several slices. It wires, owns application-wide state, and mounts the runtime.
- Keep business rules out of the host: it calls `toggleBookmark` and stores the result; it does not decide what toggling means.

## Patterns

| Pattern                         | Where                               | Use it for                                                   |
| ------------------------------- | ----------------------------------- | ------------------------------------------------------------ |
| Package by feature              | `<verb>-<noun>/`                    | One home per capability                                      |
| Composition root                | `host/app.tsx`                      | Wiring slices and owning shared state                        |
| **Transaction script**          | `<slice>.ts`                        | Default behavior pattern: one procedure per request          |
| Pure query and state transition | `getProducts`, `toggleBookmark`     | Deterministic results, tests without setup                   |
| Slot                            | `actionSlot` prop                   | Composing another slice's UI without importing it            |
| Immutable update                | `toggleBookmark` and the host state | Returning the next value instead of mutating the current one |
| Deliberate contract duplication | `Bookmark`, `ToggleBookmarkItem`    | Keeping small slice contracts independently changeable       |

## Patterns inside a slice

Pick the pattern per slice. The logic patterns are alternatives; MVVM concerns the UI and combines with either.

| Pattern                      | Organizes | Use when                                                                   | Move on when                                  |
| ---------------------------- | --------- | -------------------------------------------------------------------------- | --------------------------------------------- |
| Transaction script (default) | Behavior  | One request reads as one procedure                                         | The same rule recurs across procedures        |
| Domain model                 | Behavior  | Invariants must hold across several operations                             | Rules also need isolation from I/O: hexagonal |
| MVVM                         | UI state  | View state is the hard part: drafts, undo, cross-field or multi-step state | The complexity turns out to be business rules |

### Transaction script

The default for every slice (https://martinfowler.com/eaaCatalog/transactionScript.html): one procedure handles one request from start to end.

- Name the procedure after the slice. Validate the input, load data, calculate, store, and return, in that order and in one readable function.
- Call the database or API directly or through a thin wrapper. Pass that call as a parameter when a test must replace it; do not add a port or repository for it.
- Extract a shared subtask as a helper function in the same slice, not as a service layer.
- The pattern alone does not make a multi-step write atomic: open a database transaction when the steps must succeed together.
- A pure transition such as `toggleBookmark` is the smallest form: no I/O, so the caller stores the result.

```ts
// cancel-order/cancel-order.ts: one request, one procedure, explicit I/O
export type CancelOrderInput = Readonly<{ orderId: string }>;

export const cancelOrder = async (input: CancelOrderInput, database: Database): Promise<void> => {
	// Both writes succeed or fail together, and the row lock blocks a concurrent shipment.
	await database.transaction(async (transaction) => {
		const order = await transaction.findOrderForUpdate(input.orderId);

		if (!order) {
			throw new Error(`Order ${input.orderId} does not exist`);
		}

		if (order.status !== "pending") {
			throw new Error("Only a pending order can be cancelled");
		}

		await transaction.updateOrderStatus(order.id, "cancelled");
		await transaction.releaseStock(order.items);
	});
};
```

### MVVM

The reference repository has no MVVM slice; these rules are this skill's own.

- View: renders the viewmodel and forwards user actions. No decisions.
- Viewmodel: holds view state and its transitions. It does no I/O itself: data access arrives as parameters or callbacks. Test it without rendering.
- Model: the slice's behavior, such as its transaction script. Business rules stay there, not in the viewmodel.
- In React, a pure reducer with a thin hook around it is usually enough: `<slice>-view-model.ts` and `<slice>-view.tsx`. Skip it when a few `useState` calls stay readable.
- It also fits the views that drive a hexagon (`hexagonal.md`). In Clean, the presenter already produces a view model: do not add a second one for output formatting.

## Hexagonal or Clean inside slices

Vertical slicing stays in place when a slice needs more protection.

**Hexagon inside one slice**, while its neighbors stay flat:

```text
src/
├── get-products/                     # flat: transaction script
├── quote-price/                      # hexagonal: rules and two tax providers
│   ├── hexagon/                      # domain, ports, use cases, index.ts
│   ├── adapters/                     # one folder per technology
│   ├── quote-price-view.tsx          # driver: receives the driver port as a prop
│   └── index.ts                      # view, use case, driver port, and adapters for the host
└── host/                             # builds adapters, injects them, composes slices
```

- Apply the dependency rules of `hexagonal.md` inside the slice; the application's `host/` replaces its `hosts/`, and the view sits at the slice root, importing only driver port types from `hexagon/`.
- When several slices start sharing entities or driven ports, move them into one hexagon for the module or application, where each capability becomes a driver port and a use case.

**Clean layers inside slices:** `clean-architecture.md` is vertical slicing with layers. Modules contain feature slices, and each slice contains `use-cases/`, `adapters/`, and `frameworks/`. Apply it to a whole module, since its shared kernel and recipe pay off only when repeated; for a single slice, prefer a hexagon.

## Growing a slice

Change only the slice that hurts; its neighbors and the host keep using the same `index.ts`.

| Signal inside the slice                                    | Change                                              |
| ---------------------------------------------------------- | --------------------------------------------------- |
| One procedure is long but has one flow                     | Extract private helper functions in the same folder |
| The same rule recurs across operations                     | Give it one owner: a domain function or type        |
| Invariants must hold across several operations             | Introduce a domain model in the slice               |
| View state is the hard part                                | Apply MVVM to the slice's UI                        |
| I/O must be replaceable, or several drivers call the rules | Put a hexagon inside the slice (`hexagonal.md`)     |
| Several rule-heavy contexts need one enforced recipe       | Apply `clean-architecture.md` to those modules      |

A slice is a code boundary, not a deployment boundary. A separately deployed system would also own its data and UI and integrate through stable APIs or messages.

## Parallel work

Slices make good task boundaries for several people or agents when the requirements are independent. Give each writer one slice and its expected public contract. Keep `src/index.ts`, host wiring, package configuration, and cross-slice contracts with one integration owner, then run the whole suite after integration. Do not split one tightly coupled capability across writers.

## Boundary enforcement

The reference relies on review; a folder alone is only a convention. When boundaries matter, add lint rules (`architecture-styles.md`):

1. A slice imports another slice only through its `index.ts`, or not at all when the project chooses full independence.
2. No slice imports `host/`.
3. The host imports slices through public entry points only.
4. No import cycles between slices.

## Example

```ts
// toggle-bookmark/toggle-bookmark.ts: pure transition, owns its contract
export type ToggleBookmarkInput = Readonly<{
	bookmarks: readonly ToggleBookmarkItem[];
	item: ToggleBookmarkItem;
}>;

export type ToggleBookmarkItem = Readonly<{ id: string; title: string }>;

export const toggleBookmark = (input: ToggleBookmarkInput): readonly ToggleBookmarkItem[] => {
	const { bookmarks, item } = input;

	if (bookmarks.some(({ id }) => id === item.id)) {
		return bookmarks.filter(({ id }) => id !== item.id);
	}

	return [...bookmarks, item];
};

// toggle-bookmark/index.ts
export { toggleBookmark } from "./toggle-bookmark";
export { ToggleBookmarkButton } from "./toggle-bookmark-button";

// get-bookmarks/get-bookmarks.ts: same shape, separate contract
export type Bookmark = Readonly<{ id: string; title: string }>;
export type GetBookmarksInput = Readonly<{ bookmarks: readonly Bookmark[] }>;

export const getBookmarks = (input: GetBookmarksInput): readonly Bookmark[] => {
	return input.bookmarks.toReversed();
};

// get-products/index.ts: the query stays internal, only the view is public
export { GetProductsView } from "./get-products-view";
```

```tsx
// get-products/get-products-view.tsx: declares the slot it needs, knows no other slice
type GetProductsViewProps = {
	readonly actionSlot: (product: Pick<Product, "id" | "title">) => ReactElement;
};

export const GetProductsView = ({ actionSlot }: GetProductsViewProps) => {
	const [search, setSearch] = useState("");
	const products = getProducts({ search });

	return (
		<>
			<TextInput
				onChange={setSearch}
				value={search}
			/>
			{products.map((product) => (
				<Card
					key={product.id}
					title={product.title}
					footer={actionSlot(product)}
				/>
			))}
		</>
	);
};

// host/app.tsx: composition root, owns the shared state and fills the slots
export const App = () => {
	const [bookmarks, setBookmarks] = useState<readonly Bookmark[]>([]);

	const renderBookmarkAction = (item: Bookmark) => (
		<ToggleBookmarkButton
			id={item.id}
			title={item.title}
			isBookmarked={bookmarks.some(({ id }) => id === item.id)}
			onToggle={(toggled) => {
				setBookmarks((current) => toggleBookmark({ bookmarks: current, item: toggled }));
			}}
		/>
	);

	return (
		<>
			<GetBookmarksView
				actionSlot={renderBookmarkAction}
				bookmarks={bookmarks}
			/>
			<GetProductsView actionSlot={renderBookmarkAction} />
		</>
	);
};
```

```ts
// toggle-bookmark/toggle-bookmark.test.ts: no setup, no doubles
test("should add an unsaved item without changing the input", () => {
	const bookmarks = [{ id: "1", title: "First" }];

	expect(toggleBookmark({ bookmarks, item: { id: "2", title: "Second" } })).toStrictEqual([
		{ id: "1", title: "First" },
		{ id: "2", title: "Second" },
	]);
	expect(bookmarks).toStrictEqual([{ id: "1", title: "First" }]);
});
```
