# Architecture: Modules and Slices Examples

Worked example for `architecture-modules-and-slices.md`. Load it only when adding a second module, calling behavior across modules, or when a worked example is needed.

## Example

Two modules that do not know each other, composed by the host. The slices are flat; their code is in `architecture-style-flat-examples.md` (Transaction script).

```ts
// modules/bookmark/bookmark/index.ts: entity slice shared by the two feature slices
export type { Bookmark } from "./bookmark";
export { createBookmarkStore } from "./bookmark-store";
export type { BookmarkStore } from "./bookmark-store";

// modules/bookmark/toggle-bookmark/index.ts: only the view is public
export { ToggleBookmarkButton } from "./toggle-bookmark-button";

// modules/bookmark/index.ts
export { createBookmarkStore } from "./bookmark";
export type { Bookmark, BookmarkStore } from "./bookmark";
export { GetBookmarksView } from "./get-bookmarks";
export { ToggleBookmarkButton } from "./toggle-bookmark";

// modules/catalog/index.ts
export { GetProductsView } from "./get-products";
```

The catalog view declares the `actionSlot` prop and knows no bookmark. The host creates the bookmark store once and fills the slots:

```tsx
// hosts/web/main.tsx: composes modules that do not know each other
export const Main = ({ bookmarkStore }: { readonly bookmarkStore: BookmarkStore }) => {
	const renderBookmarkAction = ({ id, title }: Bookmark) => (
		<ToggleBookmarkButton
			id={id}
			title={title}
			store={bookmarkStore}
		/>
	);

	return (
		<>
			<GetBookmarksView
				actionSlot={renderBookmarkAction}
				store={bookmarkStore}
			/>
			<GetProductsView actionSlot={renderBookmarkAction} />
		</>
	);
};

// hosts/web/index.tsx: runtime entry, creates the state and mounts
const root = document.querySelector("#root");

if (!root) {
	throw new Error("The application root element is missing.");
}

createRoot(root).render(
	<StrictMode>
		<Main bookmarkStore={createBookmarkStore()} />
	</StrictMode>,
);
```

The host of Hexagonal Architecture modules is in `architecture-style-hexagonal-examples.md`.

When a module needs behavior from another, the consumer declares what it needs in its own words, and the host connects both. In a Hexagonal Architecture or Clean Architecture module, the function type becomes a driven port or a gateway boundary; the rest is the same.

```ts
// modules/checkout/place-order/place-order.ts: knows nothing about pricing
export type GetUnitPrice = (productId: string) => Promise<{ amountCents: number }>;

export const placeOrder = async (input: PlaceOrderInput, getUnitPrice: GetUnitPrice) => {
	const { amountCents } = await getUnitPrice(input.productId);
	// ...total and store
};

// hosts/http/get-unit-price.ts: the only file that knows both modules; maps, decides nothing
import type { GetUnitPrice } from "../../modules/checkout";
import { quotePrice } from "../../modules/pricing";

export const getUnitPrice: GetUnitPrice = async (productId) => {
	const quote = await quotePrice({ quantity: 1, sku: productId });

	return { amountCents: quote.totalCents };
};
```

`checkout` exports `GetUnitPrice` from its `index.ts` for the host. Test `placeOrder` with a fake, and the adapter against the real `quotePrice`, so a change in `pricing` fails there.

If `catalog` later becomes a Hexagonal Architecture module, its `index.ts` also exports a use case and an adapter, `hosts/web/index.tsx` builds them, and `bookmark` does not change.
