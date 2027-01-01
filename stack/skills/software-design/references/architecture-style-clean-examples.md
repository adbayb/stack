# Architecture Style: Clean Architecture Examples

Worked examples for `architecture-style-clean.md`. Load this file only when building the first slice of this style or when a worked example is needed; the core reference rules suffice for edits inside an existing slice. The capitalized label in each file comment names its role in the style.

## Shared kernel contracts

Building blocks extend these base classes, which own the constructor: each block receives exactly the dependencies its type arguments fix.

```ts
// shared/entities: SHARED KERNEL (entities): errors, results, and the entity and value object bases
export type AnyInput = any; // escape hatch for generic constraints only
export type AnyRecord = object;

// `invalid`: breaks a rule of an entity or value object.
// `unavailable`: cannot be reached, or cannot be read once reached.
type DomainErrorCode = "invalid" | "unavailable";

export class DomainError extends Error {
	public readonly code: DomainErrorCode; // stable contract, translated by presenters

	public override readonly name = "DomainError";

	// `message` is a technical detail for developers, never displayed.
	public constructor(code: DomainErrorCode, message: string, options?: ErrorOptions) {
		super(message, options);
		this.code = code;
	}
}

// shared/entities/result.ts: every failure carries a DomainError
export type Result<Success> = BaseResult<Success, DomainError>; // from "@open-vanilla/result"
export { failure, match, success, unwrap } from "@open-vanilla/result";

export type EntityAttributes = { id: IdValueObject };
export type EntityGatewayBoundary<Contract extends AnyRecord = AnyRecord> = Contract;

export abstract class Entity<Attributes extends EntityAttributes = EntityAttributes> {
	public get id() {
		return this.attributes.id;
	}

	protected readonly attributes: Readonly<Attributes>;

	protected constructor(attributes: Attributes) {
		this.attributes = Object.freeze({ ...attributes });
	}

	// Type first, then identity: a product never equals a bookmark with the same id.
	public isEqualTo(input: unknown): input is this {
		if (this === input) {
			return true;
		}

		if (!(input instanceof Entity) || input.constructor !== this.constructor) {
			return false;
		}

		return this.id.isEqualTo(input.id);
	}
}

export abstract class ValueObject<Value = unknown> {
	public readonly value: Value;

	protected constructor(value: Value) {
		this.value = value;
		Object.freeze(this); // freezes the wrapper, not nested values: subclasses protect nested values
	}

	public isEqualTo(input: unknown): input is this; // same type, then same JSON value
}

export type Mapper<Input, Output> = (input: Input) => Output;

// Guard clauses return Result; Guard.against(...results) returns the first failure or undefined:
// mustBeCurrency, mustBeDate, mustBeDefinedAndNonNull, mustBeLessThanCharacters,
// mustBeNonEmptyString, mustBeNonNegativeNumber, mustBeRecord
// Value objects, each returning a Result: IdValueObject.create(id),
// CreatedAtValueObject.create(isoDate), PriceValueObject.create(price)

// shared/use-cases: SHARED KERNEL (use cases): input and output boundaries, and the interactor base
export type DataTransferObject<SuccessInput, FailureInput> =
	| { payload: FailureInput; type: "failure" }
	| { payload: SuccessInput; type: "success" };
export type UseCaseInputData<Input extends AnyRecord = AnyRecord> = Input;
export type UseCaseOutputData<
	Success = unknown,
	Failure extends DomainError = DomainError,
> = DataTransferObject<Success, Failure>;
export type UseCaseInputBoundary<InputData extends UseCaseInputData> = {
	dispose?: () => void; // releases what execute keeps alive
	execute: (input: InputData) => Promise<void>;
};
export type UseCaseOutputBoundary<OutputData extends UseCaseOutputData | UseCaseOutputData[]> = {
	display: (input: OutputData) => void;
};

export abstract class UseCaseInteractor<
	InputData extends UseCaseInputData,
	OutputData extends UseCaseOutputData | UseCaseOutputData[],
	EntityGateway extends EntityGatewayBoundary,
> implements UseCaseInputBoundary<InputData> {
	protected readonly entityGateway: EntityGateway;

	protected readonly presenter: UseCaseOutputBoundary<OutputData>;

	public constructor(entityGateway: EntityGateway, presenter: UseCaseOutputBoundary<OutputData>) {
		this.entityGateway = entityGateway;
		this.presenter = presenter;
	}

	public dispose(): void {
		// Nothing to release by default.
	}

	public abstract execute(input: InputData): Promise<void>;
}

// shared/adapters: SHARED KERNEL (adapters): controller, presenter, and entity gateway bases
export type ViewModel<Success = unknown, Failure extends string = string> = DataTransferObject<
	Success,
	Failure
>;

export abstract class Controller<InputData extends UseCaseInputData> {
	protected readonly useCase: UseCaseInputBoundary<InputData>;

	public constructor(useCase: UseCaseInputBoundary<InputData>) {
		this.useCase = useCase;
	}

	public dispose(): void {
		this.useCase.dispose?.();
	}

	public abstract execute(input: InputData): Promise<void>;
}

export abstract class Presenter<
	OutputData extends UseCaseOutputData | UseCaseOutputData[],
	Model extends ViewModel | ViewModel[],
> implements UseCaseOutputBoundary<OutputData> {
	protected readonly onViewModelChange: (input: Model) => void;

	public constructor(onViewModelChange: (input: Model) => void) {
		this.onViewModelChange = onViewModelChange;
	}

	public abstract display(input: OutputData): void;

	protected formatFailure({ code }: DomainError) {
		return failureMessages[code]; // Record<DomainError["code"], string> in the user's words
	}
}

// Each data source declares only the operations its gateway calls.
export type DataSourceBoundary<Dto, Operation extends keyof DataSourceOperations<Dto>> = Pick<
	DataSourceOperations<Dto>,
	Operation
>;
type DataSourceOperations<Dto> = {
	create: (payload: Dto) => Promise<Result<Dto>>;
	remove: (id: string) => Promise<Result<boolean>>;
	get: (id: string) => Promise<Result<Dto | undefined>>;
	getMany: () => Promise<Result<Dto>[]>; // one unreadable item does not hide the others
	subscribe: (listener: () => void) => () => void; // returns the function removing the listener
};

export abstract class EntityGateway<DataSource extends AnyRecord, Dto> {
	protected readonly dataSource: DataSource;

	public constructor(dataSource: DataSource) {
		this.dataSource = dataSource;
	}

	protected abstract toEntity(input: Dto): Result<Entity>;
}

// shared/frameworks/data-sources: SHARED KERNEL (frameworks): the network data source base
// abstract class NetworkDataSource<Dto>
//   constructor(baseUrl), protected client { delete, get, post, put } returning
//   Promise<Result<unknown>>; payloads carry an optional token (sent as a Bearer
//   Authorization header) and, for post/put, a body serialized as JSON; status 204
//   and 205 succeed with undefined; each request has a timeout (AbortSignal.timeout);
//   non-2xx responses, malformed JSON, and rejected or timed-out fetches become
//   failure(new DomainError("unavailable", ..., { cause }))
//   protected abstract toDto(input: unknown): Result<Dto>: validates before mapping

// shared/frameworks/react: SHARED KERNEL (frameworks): the hook type and dependency injection
export type Hook<C extends Controller<AnyInput>, VM extends ViewModel | ViewModel[]> = () => {
	controller: C;
	viewModel: VM;
};
// createDependencyInjection<Gateway>() -> { DependencyInjection, useDependencyInjection }
//   one React context per call, so providers never shadow each other; the hook throws outside its provider
```

Create a primitive only when a slice uses it, and reuse one before writing a local type.

## Example

Entity slice:

```ts
// modules/catalog/product/entities/product-entity.ts: ENTITY: validated on creation, with the gateway boundary it is loaded through
import {
	CreatedAtValueObject,
	Entity,
	Guard,
	IdValueObject,
	PriceValueObject,
	success,
} from "../../../../shared/entities";
import type { EntityGatewayBoundary, Result } from "../../../../shared/entities";

// ENTITY GATEWAY BOUNDARY: what the use cases need, implemented by the entity gateway
export type ProductEntityGatewayBoundary = EntityGatewayBoundary<{
	getMany: () => Promise<Result<ProductEntity>[]>;
}>;

export type ProductEntityInput = {
	id: string;
	title: string;
	brand: string | undefined;
	category: string;
	createdAt: string;
	currency: string;
	price: number;
	thumbnail: string;
};

type ProductEntityAttributes = {
	id: IdValueObject;
	title: string;
	brand: string | undefined;
	category: string;
	createdAt: CreatedAtValueObject;
	currency: string;
	price: PriceValueObject;
	thumbnail: string;
};

export class ProductEntity extends Entity<ProductEntityAttributes> {
	// One getter per attribute, exposing it read-only; two shown, the rest follow the same shape.
	public get price() {
		return this.attributes.price;
	}

	public get title() {
		return this.attributes.title;
	}

	public static create({
		id,
		title,
		brand,
		category,
		createdAt,
		currency,
		price,
		thumbnail,
	}: ProductEntityInput): Result<ProductEntity> {
		const failedGuard = Guard.against(
			Guard.mustBeNonEmptyString(title),
			Guard.mustBeLessThanCharacters(title, 280),
			Guard.mustBeCurrency(currency),
		);

		if (failedGuard) {
			return failedGuard;
		}

		const idValueObject = IdValueObject.create(id);

		if (idValueObject.type === "failure") {
			return idValueObject;
		}

		const createdAtValueObject = CreatedAtValueObject.create(createdAt);

		if (createdAtValueObject.type === "failure") {
			return createdAtValueObject;
		}

		const priceValueObject = PriceValueObject.create(price);

		if (priceValueObject.type === "failure") {
			return priceValueObject;
		}

		return success(
			new ProductEntity({
				id: idValueObject.payload,
				title,
				brand,
				category,
				createdAt: createdAtValueObject.payload,
				currency,
				price: priceValueObject.payload,
				thumbnail,
			}),
		);
	}
}

// modules/catalog/product/adapters/product-entity-gateway.ts: ENTITY GATEWAY: turns data source records into entities
// DATA SOURCE BOUNDARY: what the gateway needs, implemented by the data source
export type ProductDataSourceBoundary = DataSourceBoundary<ProductDataSourceBoundaryDto, "getMany">;
export type ProductDataSourceBoundaryDto = ProductEntityInput;

export class ProductEntityGateway
	extends EntityGateway<ProductDataSourceBoundary, ProductDataSourceBoundaryDto>
	implements ProductEntityGatewayBoundary
{
	public async getMany() {
		const results = await this.dataSource.getMany();

		return results.map((result) =>
			result.type === "failure" ? result : this.toEntity(result.payload),
		);
	}

	protected toEntity(input: ProductDataSourceBoundaryDto) {
		return ProductEntity.create(input);
	}
}

// modules/catalog/product/frameworks/data-sources/dummy-json-product-data-source.ts: DATA SOURCE: does the I/O, validates the payload, knows no entity
export class DummyJsonProductDataSource
	extends NetworkDataSource<ProductDataSourceBoundaryDto>
	implements ProductDataSourceBoundary
{
	public constructor() {
		super("https://dummyjson.com/products/");
	}

	public async getMany() {
		// DummyJSON returns the first 30 products by default, and all of them with a limit of 0.
		const result = await this.client.get("/?limit=0");

		if (result.type === "failure") {
			return [result];
		}

		// isProductList and isProduct are private static type guards over `unknown`.
		if (!DummyJsonProductDataSource.isProductList(result.payload)) {
			return [failure(new DomainError("unavailable", "DummyJSON returned no product list."))];
		}

		return result.payload.products.map((item) => this.toDto(item));
	}

	protected toDto(input: unknown) {
		if (!DummyJsonProductDataSource.isProduct(input)) {
			return failure(new DomainError("invalid", "DummyJSON returned a malformed product."));
		}

		return success({
			id: String(input.id),
			title: input.title,
			brand: input.brand,
			category: input.category,
			createdAt: input.meta.createdAt,
			currency: "USD",
			price: input.price,
			thumbnail: input.thumbnail,
		});
	}
}
```

```tsx
// modules/catalog/product/frameworks/react/product-entity-gateway-provider.tsx: GATEWAY PROVIDER: builds the gateway and shares it with the hooks
const { DependencyInjection, useDependencyInjection } =
	createDependencyInjection<ProductEntityGatewayBoundary>();

export const ProductEntityGatewayProvider = ({ children }: PropsWithChildren) => {
	const entityGateway = useMemo(
		() => new ProductEntityGateway(new DummyJsonProductDataSource()),
		[],
	);

	return <DependencyInjection entityGateway={entityGateway}>{children}</DependencyInjection>;
};

export const useProductEntityGateway = useDependencyInjection;
```

Feature slice:

```ts
// modules/catalog/get-products/use-cases/get-products-use-case.ts: USE CASE: owns the search, the sort, and the request order; displays nothing itself
import type {
	ProductEntity,
	ProductEntityGatewayBoundary,
} from "../../product/entities/product-entity";

// INPUT AND OUTPUT DATA: plain data crossing the use case boundaries, never an entity
export type GetProductsInputData = UseCaseInputData<{
	query: string;
	sort: "ascending" | "default" | "descending";
}>;
export type GetProductsOutputData = UseCaseOutputData<
	| {
			failures: DomainError[];
			products: {
				id: string;
				title: string;
				brand: string | undefined;
				currency: string;
				price: number;
				thumbnail: string;
			}[];
			status: "settled";
	  }
	| { status: "pending" }
>;

// INTERACTOR: implements the use case
export class GetProductsInteractor extends UseCaseInteractor<
	GetProductsInputData,
	GetProductsOutputData,
	ProductEntityGatewayBoundary
> {
	private latestRequest = 0;

	public override dispose() {
		this.latestRequest += 1;
	}

	public async execute({ query, sort }: GetProductsInputData) {
		this.latestRequest += 1;

		const request = this.latestRequest;

		this.presenter.display({ payload: { status: "pending" }, type: "success" });

		const results = await this.entityGateway.getMany();

		// An older response must never overwrite a newer one, nor reach a disposed view.
		if (request !== this.latestRequest) {
			return;
		}

		const searchTerm = query.trim().toUpperCase();
		const matching: ProductEntity[] = [];
		const failures: DomainError[] = [];

		results.forEach(({ payload, type }) => {
			if (type === "failure") {
				failures.push(payload);
			} else if (this.matches(payload, searchTerm)) {
				matching.push(payload);
			}
		});

		this.presenter.display({
			payload: {
				failures,
				products: this.sort(matching, sort).map((product) => ({
					id: product.id.value,
					title: product.title,
					brand: product.brand,
					currency: product.currency,
					price: product.price.value,
					thumbnail: product.thumbnail,
				})),
				status: "settled",
			},
			type: "success",
		});
	}

	// Uppercase folds case more completely than lowercase: "strasse" also finds "Straße".
	private matches({ title, brand = "" }: ProductEntity, searchTerm: string) {
		return [title, brand].some((text) => {
			return text.toUpperCase().includes(searchTerm);
		});
	}

	private sort(products: ProductEntity[], sort: GetProductsInputData["sort"]) {
		if (sort === "default") {
			return products;
		}

		return products.toSorted((first, second) => {
			return sort === "ascending"
				? first.price.value - second.price.value
				: second.price.value - first.price.value;
		});
	}
}

// modules/catalog/get-products/adapters/get-products-controller.ts: CONTROLLER: forwards the input to the use case; the reference also debounces a changed query here
export class GetProductsController extends Controller<GetProductsInputData> {
	public async execute(input: GetProductsInputData) {
		await this.useCase.execute(input);
	}
}

// modules/catalog/get-products/adapters/get-products-view-model.ts: VIEW MODEL: what the view displays, already formatted
export type GetProductsViewModel = ViewModel<{
	errors: string[];
	isLoading: boolean; // the previous products stay displayed meanwhile
	products: {
		id: string;
		title: string;
		brand: string | undefined;
		formattedPrice: string;
		formattedTitle: string;
		price: number;
		thumbnail: string;
	}[];
}>;

// modules/catalog/get-products/adapters/get-products-presenter.ts: PRESENTER: turns output data into the view model, decides no business rule

type SettledViewModel = Omit<
	Extract<GetProductsViewModel, { type: "success" }>["payload"],
	"isLoading"
>;

export class GetProductsPresenter extends Presenter<GetProductsOutputData, GetProductsViewModel> {
	private settled: SettledViewModel = { errors: [], products: [] };

	public display(input: GetProductsOutputData) {
		if (input.type === "failure") {
			this.onViewModelChange({ payload: this.formatFailure(input.payload), type: "failure" });

			return;
		}

		const { payload } = input;

		if (payload.status === "settled") {
			this.settled = {
				// Several failures can share one message, which is worth displaying once.
				errors: [...new Set(payload.failures.map((error) => this.formatFailure(error)))],
				products: payload.products.map((product) => {
					return this.formatProduct(product);
				}),
			};
		}

		this.onViewModelChange({
			payload: { ...this.settled, isLoading: payload.status === "pending" },
			type: "success",
		});
	}

	// The presenter formats the currency supplied with each product in the output data.
	private formatProduct({
		id,
		title,
		brand,
		currency,
		price,
		thumbnail,
	}: SettledPayload["products"][number]) {
		return {
			id,
			title,
			brand,
			formattedPrice: new Intl.NumberFormat("en-US", {
				currency,
				style: "currency",
			}).format(price),
			formattedTitle: title.toLocaleUpperCase(),
			price,
			thumbnail,
		};
	}
}

type SettledPayload = Extract<
	Extract<GetProductsOutputData, { type: "success" }>["payload"],
	{ status: "settled" }
>;

// modules/catalog/get-products/frameworks/react/use-get-products.ts: HOOK: wiring only
export const useGetProducts: Hook<GetProductsController, GetProductsViewModel> = () => {
	const { entityGateway } = useProductEntityGateway(); // from "../../../product"
	const [viewModel, setViewModel] = useState<GetProductsViewModel>({
		payload: { errors: [], isLoading: true, products: [] },
		type: "success",
	});
	const presenter = useMemo(() => new GetProductsPresenter(setViewModel), []);
	const interactor = useMemo(
		() => new GetProductsInteractor(entityGateway, presenter),
		[entityGateway, presenter],
	);
	const controller = useMemo(() => new GetProductsController(interactor), [interactor]);

	return useMemo(() => ({ controller, viewModel }), [controller, viewModel]);
};
```

```tsx
// modules/catalog/get-products/frameworks/react/get-products-view.tsx: VIEW: calls the controller and renders the view model
export const GetProductsView = ({ actionSlot }: GetProductsViewProps) => {
	const { controller, viewModel } = useGetProducts();
	const [query, setQuery] = useState("");
	const [sort, setSort] = useState<"ascending" | "default" | "descending">("default");

	useEffect(() => {
		void controller.execute({ query, sort });
	}, [controller, query, sort]);

	useEffect(() => () => controller.dispose(), [controller]);

	// render the search field, sort select, and viewModel; each product card shows actionSlot({ id, title })
};
```

Use case that stays in sync with changes made by other slices:

```ts
// modules/bookmark/view-bookmarks/use-cases/view-bookmarks-use-case.ts: USE CASE: presents again on every change, until disposed
export class ViewBookmarksInteractor extends UseCaseInteractor<
	ViewBookmarksInputData,
	ViewBookmarksOutputData,
	BookmarkEntityGatewayBoundary
> {
	private latestRequest = 0;

	private unsubscribe: (() => void) | undefined;

	public override dispose() {
		this.unsubscribe?.();
		this.unsubscribe = undefined;
		this.latestRequest += 1;
	}

	public async execute() {
		this.unsubscribe ??= this.entityGateway.subscribe(() => {
			void this.present();
		});

		await this.present();
	}

	private async present() {
		this.latestRequest += 1;

		const request = this.latestRequest;
		const results = await this.entityGateway.getMany();

		if (request !== this.latestRequest) {
			return;
		}

		this.presenter.display(
			results.map((result) =>
				result.type === "failure"
					? result
					: {
							payload: { id: result.payload.id.value, title: result.payload.title },
							type: "success",
						},
			),
		);
	}
}
```

Entry points and host:

```tsx
// modules/catalog/product/index.ts: ENTRY POINT (entity slice)
export type { ProductEntity, ProductEntityGatewayBoundary } from "./entities/product-entity";
export {
	ProductEntityGatewayProvider,
	useProductEntityGateway,
} from "./frameworks/react/product-entity-gateway-provider";

// modules/catalog/index.ts: ENTRY POINT (module)
export { GetProductsView } from "./get-products";
export { ProductEntityGatewayProvider } from "./product";

// hosts/web/main.tsx: HOST: composes modules that do not know each other
export const Main = () => (
	<BookmarkEntityGatewayProvider>
		<BookmarksView actionSlot={renderBookmarkAction} />
		<ProductEntityGatewayProvider>
			<GetProductsView actionSlot={renderBookmarkAction} />
		</ProductEntityGatewayProvider>
	</BookmarkEntityGatewayProvider>
);

const renderBookmarkAction = ({ id, title }: { id: string; title: string }) => (
	<BookmarkButton
		id={id}
		title={title}
	/>
);
```

Runtime flow (not source dependencies): view, controller, interactor, gateway, data source; results return as `Result` to the interactor, which pushes output data to the presenter, which updates the view model.

## HTTP driver

The reference has no HTTP driver; this one extends it in the same class style. The entity, use case, controller, and presenter stay unchanged; `architecture-style-clean.md` (Frameworks) owns where the route and its entry point live.

```ts
// modules/catalog/get-products/frameworks/http/get-products-route.ts: ROUTE: replaces the hook and the view
const MAX_QUERY_LENGTH = 100; // longer than any search a person types, short enough to reject abuse

export class GetProductsRoute {
	private readonly entityGateway: ProductEntityGatewayBoundary;

	public constructor(entityGateway: ProductEntityGatewayBoundary) {
		this.entityGateway = entityGateway;
	}

	private static isSort(input: string): input is GetProductsInputData["sort"] {
		return ["ascending", "default", "descending"].includes(input);
	}

	public async execute(request: Request): Promise<Response> {
		const { searchParams } = new URL(request.url);
		const query = searchParams.get("query") ?? "";
		const sort = searchParams.get("sort") ?? "default";

		if (query.length > MAX_QUERY_LENGTH || !GetProductsRoute.isSort(sort)) {
			return Response.json({ code: "invalid-search" }, { status: 400 });
		}

		const viewModels: GetProductsViewModel[] = [];

		const presenter = new GetProductsPresenter((viewModel) => {
			viewModels.push(viewModel);
		});

		const interactor = new GetProductsInteractor(this.entityGateway, presenter);

		await new GetProductsController(interactor).execute({ query, sort });

		// The pending state comes first; only the last one is the answer.
		const viewModel = viewModels.at(-1);

		if (viewModel?.type !== "success") {
			return Response.json({ code: "catalog-unavailable" }, { status: 503 });
		}

		const { errors, products } = viewModel.payload;

		// With a failure and no product, an empty 200 would wrongly claim that nothing matches.
		return Response.json(
			{ errors, products },
			{ status: errors.length > 0 && products.length === 0 ? 503 : 200 },
		);
	}
}

// modules/catalog/product/index.ts: ENTRY POINT (entity slice): added to the provider and hook
export { ProductEntityGateway } from "./adapters/product-entity-gateway";
export { DummyJsonProductDataSource } from "./frameworks/data-sources/dummy-json-product-data-source";

// modules/catalog/get-products/index.ts: ENTRY POINT (feature slice): added to the view
export { GetProductsRoute } from "./frameworks/http/get-products-route";

// modules/catalog/index.ts: ENTRY POINT (module): added to the views and providers
export { GetProductsRoute } from "./get-products";
export { DummyJsonProductDataSource, ProductEntityGateway } from "./product";

// hosts/http/index.ts: HOST: one gateway per host, shared by every request
import {
	DummyJsonProductDataSource,
	GetProductsRoute,
	ProductEntityGateway,
} from "../../modules/catalog";

const productEntityGateway = new ProductEntityGateway(new DummyJsonProductDataSource());
const getProductsRoute = new GetProductsRoute(productEntityGateway);

// Mount a closure, not the bare method, which would lose `this`.
const routes = {
	"GET /products": (request: Request) => getProductsRoute.execute(request),
};
```

Authentication belongs in the route, and the caller travels in the input data so the interactor authorizes it.

## Classes or functions

Clean Architecture requires neither. The reference uses classes because roles, dependencies, and invariants are then declared and checkable; React code stays functional.

| Concern      | Class                                                                                         | Function                                          |
| ------------ | --------------------------------------------------------------------------------------------- | ------------------------------------------------- |
| Dependencies | Fixed by the base class constructor                                                           | `create<Name>` factory typed by a `*Factory` type |
| Invariants   | Protected constructor: `create` is the only way in                                            | A literal of the same shape passes the type check |
| Identity     | Nominal (`instanceof`)                                                                        | Structural                                        |
| State        | Private field                                                                                 | Closure variable                                  |
| Cost         | Type arguments, `this` binding                                                                | Factory helpers per kind of block                 |
| `this`       | Methods must not be detached from their instance; use an arrow property when handing one over | No `this` binding needed                          |

A functional style suits a React product codebase where blocks rarely hold state. Choose one style per codebase, keep the same slices, layers, and suffixes, and enforce it. Classes remain mandatory when a library requires one, such as a custom React error boundary; keep such a class in `frameworks/react`.
