# Clean Architecture

Layered modules for business-heavy bounded contexts, mirroring the reference implementation at https://github.com/adbayb/clean-architecture (a TypeScript modular monolith: one package holding hosts, business modules, and a shared kernel). Enterprise rules (entities) and application rules (use cases) stay independent of views, data sources, and frameworks; source imports point inward only. Names and files below are TypeScript and follow the reference strictly; in another language keep the same roles, suffixes, and layout, and apply that language's casing and module conventions (`language-conventions.md`). This reference is exempt from the line budget: keep it exhaustive.

## Structure

```text
src/
├── hosts/
│   └── web/
│       ├── README.md
│       ├── index.tsx                              # runtime entry (mounts Main)
│       └── main.tsx                               # composition root: Main
├── modules/
│   ├── bookmark/                                  # placeholder module (.gitkeep)
│   └── catalog/                                   # module = bounded context
│       ├── README.md
│       ├── index.ts                               # module API
│       ├── get-products/                          # feature slice: use-case verb
│       │   ├── index.ts                           # slice API (outer: the view)
│       │   ├── use-cases/get-products-use-case.ts
│       │   ├── adapters/
│       │   │   ├── get-products-controller.ts
│       │   │   ├── get-products-presenter.ts
│       │   │   └── get-products-view-model.ts
│       │   └── frameworks/get-products-view.tsx
│       └── product/                               # shared entity slice: noun, no use-cases/
│           ├── index.ts                           # slice API (outer)
│           ├── entities/
│           │   ├── index.ts                       # slice inner API (types only)
│           │   └── product-entity.ts
│           ├── adapters/product-entity-gateway.ts
│           └── frameworks/
│               ├── dummy-json-data-source.ts
│               └── product-entity-gateway-provider.tsx
└── shared/                                        # Shared Kernel
    ├── README.md
    ├── index.ts                                   # only entry point into shared
    ├── design-system/index.tsx
    ├── entities/
    │   ├── created-at-value-object.ts
    │   ├── id-value-object.ts
    │   └── price-value-object.ts
    └── primitives/
        ├── index.ts                               # barrel grouped by concern
        ├── any-input.ts                           # AnyInput
        ├── any-record.ts                          # AnyRecord
        ├── controller.ts                          # Controller, ControllerFactory
        ├── data-source.ts                         # createNetworkDataSourceFactory
        ├── data-transfer-object.ts                # DataTransferObject
        ├── dependency-injection.tsx               # DependencyInjection, useDependencyInjection
        ├── entity.ts                              # Entity, EntityGatewayBoundary, createEntityFactory
        ├── entity-gateway.ts                      # DataSourceBoundary, EntityGatewayFactory
        ├── guard.ts                               # Guard
        ├── hook.ts                                # Hook
        ├── mapper.ts                              # Mapper
        ├── presenter.ts                           # Presenter, PresenterFactory
        ├── result.ts                              # Result, success, failure, match, unwrap
        ├── use-case-input-boundary.ts             # UseCaseInputBoundary
        ├── use-case-input-data.ts                 # UseCaseInputData
        ├── use-case-interactor.ts                 # UseCaseInteractor, UseCaseInteractorFactory
        ├── use-case-output-boundary.ts            # UseCaseOutputBoundary
        ├── use-case-output-data.ts                # UseCaseOutputData
        ├── value-object.ts                        # ValueObject, createValueObjectFactory
        └── view-model.ts                          # ViewModel
```

A slice is `modules/<module>/<slice>`. A feature slice (verb, `use-cases/` + `adapters/` + `frameworks/`) and a shared entity slice (noun, `entities/` + `adapters/` + `frameworks/`, never `use-cases/`) are siblings. A module is a folder in one package; promote it to a workspace package only when separate builds, manifests, or ownership pay off (then use `exports` and package-name imports).

## Naming

| Element                 | File                                   | Symbol                                                            |
| ----------------------- | -------------------------------------- | ----------------------------------------------------------------- |
| Feature slice           | `get-products/`                        | use-case verb phrase, kebab-case                                  |
| Entity slice            | `product/`                             | domain noun, kebab-case                                           |
| Use case                | `<feature>-use-case.ts`                | `<Feature>Interactor`, `create<Feature>Interactor`                |
| Use-case input data     | in the use-case file                   | `<Feature>InputData`                                              |
| Use-case output data    | in the use-case file                   | `<Feature>OutputData`                                             |
| Controller              | `<feature>-controller.ts`              | `<Feature>Controller`, `create<Feature>Controller`                |
| Presenter               | `<feature>-presenter.ts`               | `<Feature>Presenter`, `create<Feature>Presenter`                  |
| View model              | `<feature>-view-model.ts`              | `<Feature>ViewModel`                                              |
| View                    | `<feature>-view.tsx`                   | `<Feature>View`, `use<Feature>` hook                              |
| Entity                  | `<entity>-entity.ts`                   | `<Entity>Entity`, `create<Entity>Entity`                          |
| Entity factory input    | in the entity file                     | `<Entity>EntityFactoryInput`                                      |
| Entity gateway boundary | in the entity file                     | `<Entity>EntityGatewayBoundary` (owned by entities)               |
| Entity gateway          | `<entity>-entity-gateway.ts`           | `create<Entity>EntityGateway`                                     |
| Data source boundary    | in the gateway file                    | `<Entity>DataSourceBoundary`, `<Entity>DataSourceBoundaryDto`     |
| Data source (tech)      | `<tech>-data-source.ts`                | `create<Entities><Tech>DataSource`, `<Entity><Tech>DataSourceDto` |
| Gateway provider        | `<entity>-entity-gateway-provider.tsx` | `<Entity>EntityGatewayProvider`, `use<Entity>EntityGateway`       |
| Value object (shared)   | `<name>-value-object.ts`               | `<Name>ValueObject`, `create<Name>ValueObject`                    |
| Host                    | `hosts/<driver>/main.tsx`              | `Main`                                                            |

Conventions: factories are `create<Name>`; boundaries (ports) end in `Boundary`; data crossing a boundary ends in `Data` (use cases), `Dto` (data sources), or `ViewModel` (presenters); abstract shared building blocks are `<Name>Factory` types (`ControllerFactory`, `PresenterFactory`, `UseCaseInteractorFactory`, `EntityGatewayFactory`). Barrels re-export only and group exports with a comment per concern.

## Shared primitives (interfaces)

Reproduce these contracts; features and entities build on them.

```ts
// result.ts: re-export of a Result library (success | failure)
export { failure, match, success, unwrap } from "@open-vanilla/result";
export type { Result } from "@open-vanilla/result";

// data-transfer-object.ts
export type DataTransferObject<SuccessInput, FailureInput> =
	| { payload: FailureInput; type: "failure" }
	| { payload: SuccessInput; type: "success" };

// use-case-input-data.ts / use-case-output-data.ts / view-model.ts
export type UseCaseInputData<Input extends AnyRecord = AnyRecord> = Input;
export type UseCaseOutputData<
	SuccessInput = unknown,
	FailureInput extends Error = Error,
> = DataTransferObject<SuccessInput, FailureInput>;
export type ViewModel<
	SuccessInput = unknown,
	FailureInput extends string = string,
> = DataTransferObject<SuccessInput, FailureInput>;

// use-case-input-boundary.ts / use-case-output-boundary.ts
export type UseCaseInputBoundary<InputData extends UseCaseInputData> = {
	execute: (input: InputData) => Promise<void>;
};
export type UseCaseOutputBoundary<OutputData extends UseCaseOutputData | UseCaseOutputData[]> = {
	display: (input: OutputData) => void;
};

// use-case-interactor.ts
export type UseCaseInteractor<InputData extends UseCaseInputData> = UseCaseInputBoundary<InputData>;
export type UseCaseInteractorFactory<
	Output extends UseCaseInteractor<InputData>,
	InputData extends UseCaseInputData,
	OutputData extends UseCaseOutputData | UseCaseOutputData[],
	EntityGateway extends EntityGatewayBoundary,
> = (entityGateway: EntityGateway, presenter: UseCaseOutputBoundary<OutputData>) => Output;

// controller.ts
export type Controller<InputData extends UseCaseInputData = UseCaseInputData> = {
	execute: (input: InputData) => Promise<void>;
};
export type ControllerFactory<
	Output extends Controller<InputData>,
	InputData extends UseCaseInputData,
> = (useCase: UseCaseInputBoundary<InputData>) => Output;

// presenter.ts: the presenter implements the use case output boundary
export type Presenter<OutputData extends UseCaseOutputData | UseCaseOutputData[]> =
	UseCaseOutputBoundary<OutputData>;
export type PresenterFactory<
	Output extends Presenter<OutputData>,
	OutputData extends UseCaseOutputData | UseCaseOutputData[],
	Model extends ViewModel | ViewModel[],
> = (onViewModelChange: (input: Model) => void) => Output;

// hook.ts
export type Hook<C extends Controller<AnyInput>, VM extends ViewModel | ViewModel[]> = () => {
	controller: C;
	viewModel: VM;
};

// entity.ts: identity + identity-based equality; gateways must map raw input to entities
export type Entity<Input = AnyRecord> = Input & {
	id: IdValueObject;
	isEqualTo: (input: unknown) => input is Entity<Input>;
};
export type EntityGatewayBoundary<
	Input extends { toEntity: Mapper<AnyInput, Result<Entity>> } = {
		toEntity: Mapper<AnyInput, Result<Entity>>;
	},
> = Input;
// createEntityFactory(factory: (helpers: { isEqualTo, isInstanceOf }, input) => Result<Entity>) -> (input) => Result<Entity>

// value-object.ts: no identity, immutable (Object.freeze), self-validating, structural equality
export type ValueObject<Value = unknown> = {
	isEqualTo: (input: unknown) => input is ValueObject<Value>;
	value: Value;
};
// createValueObjectFactory(factory: (helpers: { isEqualTo, isInstanceOf }, input) => ValueObject | Result<ValueObject>) -> (input) => same

// entity-gateway.ts: gateway-owned data source contract + gateway factory
export type DataSourceBoundary<DataSourceDto = unknown> = {
	create: (payload: Partial<DataSourceDto>) => Promise<Result<DataSourceDto>>;
	delete: (id: number | string) => Promise<Result<boolean>>;
	read: (id: number | string) => Promise<Result<DataSourceDto>>;
	readMany: () => Promise<Result<DataSourceDto[]>>;
	toDto: Mapper<AnyInput, DataSourceDto>;
};
export type EntityGatewayFactory<
	Output extends EntityGatewayBoundary,
	Input extends DataSourceBoundary = DataSourceBoundary,
> = (input: Input) => Output;

// data-source.ts: createNetworkDataSourceFactory(baseUrl, (client) => boundary) -> () => boundary & { client }
// client = { delete, get, post, put }(endpoint, payload?) -> Promise<Result<...>>; non-2xx and rejected fetches become `failure(Error)`

// mapper.ts / any-input.ts / any-record.ts
export type Mapper<Input, Output> = (input: Input) => Output;
export type AnyInput = any; // lint-disabled escape hatch for generic constraints
export type AnyRecord = object;

// guard.ts: guard clauses returning Result (pre-condition checks at entity/value-object creation)
// Guard.against(...results) returns the first failure; mustBeDefinedAndNonNull, mustBeLessThanCharacters,
// mustBeNonEmptyString, mustBePositiveInteger, mustBeRecord

// dependency-injection.tsx: React context carrying the entity gateway
// <DependencyInjection entityGateway={...}>; useDependencyInjection<Gateway>() -> { entityGateway } (throws outside the provider)
```

`shared/index.ts` re-exports design-system components, shared value objects, and `primitives/index.ts`, grouped with a comment per concern (design system, shared entities, shared primitives). `primitives/index.ts` groups its exports by concern: domain, application, infrastructure, framework/driver, uncategorized. Shared value objects: `IdValueObject` (string; generated with `crypto.randomUUID()` when absent; prevents primitive obsession), `CreatedAtValueObject` (ISO string set at creation), `PriceValueObject` (guarded by `Guard.mustBePositiveInteger`, returns `Result`).

## Rules

- One module per bounded context (`modules/<context>/`), owning everything from presentation to data. Modules are decision-autonomous: only business-heavy modules pay for these layers; a light module may use MVC or transaction scripts. A bounded context may span several modules, never the reverse. Extract a module when language diverges, change cadence splits, or team ownership demands it; never for one team shipping one deploy in one language (that is slices).
- Top-level directories inside a module are feature slices and entity slices; second-level directories are the layers, so the dependency rule shows in the folder tree (screaming architecture).
- Layers, inward only: `frameworks/` (views, data sources, providers) -> `adapters/` (controllers, presenters, view models, gateways) -> `use-cases/` -> `entities/`. Runtime calls cross outward only through inner-owned boundaries; source imports never do.
- Boundary ownership: entities own `<Entity>EntityGatewayBoundary`; the gateway adapter owns `<Entity>DataSourceBoundary` and its DTO; use cases own input/output data; shared primitives own the generic input/output boundaries and the `Entity`/`ValueObject` contracts.
- Entry points: a module exposes `index.ts` (re-exports slice APIs); each slice exposes `index.ts` (outer API: view, gateway factory, provider, hook, types); each entity slice also exposes `entities/index.ts` (inner API: entity and gateway boundary types only). Inner layers (`entities/`, `use-cases/`, `adapters/`) reach another slice of the same module only through its `entities/index.ts`; `frameworks/` may use its outer `index.ts`. Never import another slice's internals or a slice's own barrel from inside it.
- Cross-module access goes through the other module's `index.ts` only. The host imports module APIs only (never slices). Shared code is reached only through `shared/index.ts` and never imports modules or hosts. Modules, slices, and shared never import hosts.
- Never bypass layers: a controller must not call a gateway or data source directly; every call crosses a use case. Entities import no use-case, adapter, or framework file; use cases import no adapter or framework file; adapters import no framework file.
- Push-based presenters: the use case hands output data to the presenter (`display`), never returns view-shaped data to the controller. Never mix controller and presenter in one unit, so new output formats (web, CLI, JSON) plug in later. The presenter maps output data to a view model (formatting, failures to strings); the view consumes only the view model.
- Failures are values: entity factories, gateways, and data sources return `Result` (`success`/`failure`); use cases map each result into `UseCaseOutputData` (success or failure with an `Error`); presenters map failures to view-model strings.
- Entities use guard clauses and value objects at creation (`Guard.mustBeLessThanCharacters`, `createPriceValueObject`), expose `isEqualTo` by identity, and are built by `createEntityFactory`. A gateway maps data-source DTOs to entities through `toEntity`, and a data source maps vendor payloads to the gateway DTO through `toDto`.
- A view builds the chain in a `use<Feature>` hook: presenter (bound to view state) -> interactor (entity gateway from `use<Entity>EntityGateway` + presenter) -> controller (interactor), memoized, and triggers `controller.execute` from an effect.
- A provider in `frameworks/` constructs gateway + data source and injects them through `DependencyInjection`; swapping the data source (or a test double) changes only the provider.
- `hosts/` is the outermost layer: one main component per driver (web UI, CLI, back-end server), the Clean Architecture "main component" and the Hexagonal configurator. It mounts inner layers via module APIs and serves as system entry point. Placeholder modules hold a `.gitkeep`.
- The Shared Kernel (`src/shared/`) is a DDD sharing pattern, not part of Clean Architecture: cross-module value objects, primitives, design system, kept as small as possible since every change needs sync with all consumers. Promote code stepwise (`cohesion-coupling.md` owns when), never into a `shared/` folder inside a module.
- Prefer a functional style: `create<Name>` factories closing over dependencies, pure rules, explicit I/O. Classes only when a framework requires them (e.g. React error boundary).
- Each host, module, and the shared kernel carries a `README.md` stating its purpose.

## Boundary enforcement

Encode the rules in tooling, not convention. The reference uses `eslint-plugin-boundaries` through Oxlint with `boundaries/dependencies` (`default: "allow"`, `checkInternals: true`).

Elements (`boundaries/elements`, `partialMatch: false`): `slice` = `src/modules/*/*` (captures `module`, `slice`); `module` = `src/modules/*` (captures `module`); `shared` = `src/shared`; `host` = `src/hosts/*`. File categories (`boundaries/files`): `entities`, `use-cases`, `adapters`, `frameworks` = `src/modules/*/*/<category>/**/*`. Include `src/**/*`; resolve imports with the TypeScript resolver.

Disallow policies:

1. `module`, `slice`, `shared` -> `host`.
2. `shared` -> `module`, `slice`.
3. `host` -> `slice`.
4. `host` -> `module` file other than `index.ts`.
5. `host`, `module`, `slice` -> `shared` file other than `index.ts`.
6. `module`/`slice` -> a slice of another module.
7. `module`/`slice` -> another module's file other than `index.ts`.
8. `slice` -> other slice file of the same module other than `index.ts`; then allow `entities/index.ts` of a same-module slice.
9. `entities` files -> `use-cases`, `adapters`, `frameworks`.
10. `entities`, `use-cases`, `adapters` files -> another slice's `index.ts` (outer API).
11. `use-cases` -> `adapters`, `frameworks`.
12. `adapters` -> `frameworks`.

Architecture test (`src/architecture.test.ts`): `test.each` over `[name, from, to, kind, forbidden]` writes a probe file in a temp fixture tree, runs the `oxlint` binary with `-f json` and `ESLINT_PLUGIN_BOUNDARIES_ROOT_PATH` pointing at the fixture, and asserts `"code": "boundaries(dependencies)"` appears exactly when `forbidden`. Import kinds: `value`, `type`, `dynamic`. Cases to cover:

| Case                                  | Forbidden |
| ------------------------------------- | --------- |
| entity -> adapter (type)              | yes       |
| use case -> framework                 | yes       |
| adapter -> entity                     | no        |
| framework -> adapter                  | no        |
| use case -> slice `entities/index.ts` | no        |
| framework -> slice outer `index.ts`   | no        |
| use case -> slice outer `index.ts`    | yes       |
| use case -> slice internals           | yes       |
| slice -> own barrel                   | yes       |
| slice -> other module API             | no        |
| slice -> other module internals       | yes       |
| module entry -> other module slice    | yes       |
| other module -> module root internals | yes       |
| host -> module API                    | no        |
| host -> slice (dynamic import)        | yes       |
| slice -> shared API                   | no        |
| slice -> shared internals             | yes       |
| shared -> module                      | yes       |
| module/slice -> host                  | yes       |

Limits to state: checks cover direct imports only; they do not follow dependencies through barrels, check external framework imports, or analyze computed dynamic paths. Alternatives: Sheriff, dependency-cruiser, Fallow, ArchUnitTS, `no-restricted-imports`, `eslint-plugin-import-x` `no-restricted-paths`. Any option needs rules for aliases, relative paths, type-only imports, and dynamic imports. Packages (`exports`) make entry points explicit but still need layer-direction checks.

## Example

```ts
// product/entities/product-entity.ts
export type ProductEntity = Entity<{
	id: IdValueObject;
	title: string;
	brand: string;
	category: string;
	createdAt: CreatedAtValueObject;
	price: PriceValueObject;
	thumbnail: string;
}>;

export type ProductEntityFactoryInput = {
	id: string;
	title: string;
	brand: string;
	category: string;
	createdAt: string;
	price: number;
	thumbnail: string;
};

export type ProductEntityGatewayBoundary = EntityGatewayBoundary<{
	getMany: () => Promise<Result<ProductEntity>[]>;
	getOne: (id: string) => Promise<Result<ProductEntity>>;
	toEntity: (input: ProductEntityFactoryInput) => Result<ProductEntity>;
}>;

export const createProductEntity = createEntityFactory<ProductEntity, ProductEntityFactoryInput>(
	(helpers, { id, title, brand, category, createdAt, price, thumbnail }) => {
		const guardTitleResult = Guard.mustBeLessThanCharacters(title, 280);

		if (guardTitleResult.type === "failure") {
			return guardTitleResult;
		}

		const priceValueObject = createPriceValueObject(price);

		if (priceValueObject.type === "failure") {
			return priceValueObject;
		}

		const entity: ProductEntity = {
			id: createIdValueObject(id),
			title: guardTitleResult.payload,
			brand,
			category,
			createdAt: createCreatedAtValueObject(createdAt),
			isEqualTo(input) {
				return helpers.isEqualTo(entity, input);
			},
			price: priceValueObject.payload,
			thumbnail,
		};

		return success(entity);
	},
);

// product/entities/index.ts: inner API
export type { ProductEntity, ProductEntityGatewayBoundary } from "./product-entity";

// get-products/use-cases/get-products-use-case.ts
import type { ProductEntityGatewayBoundary } from "../../product/entities";

export type GetProductsInputData = UseCaseInputData;
export type GetProductsInteractor = UseCaseInteractor<GetProductsInputData>;
export type GetProductsOutputData = UseCaseOutputData<{
	title: string;
	brand: string;
	price: number;
	thumbnail: string;
}>[];

export const createGetProductsInteractor: UseCaseInteractorFactory<
	GetProductsInteractor,
	GetProductsInputData,
	GetProductsOutputData,
	ProductEntityGatewayBoundary
> = (entityGateway, presenter) => {
	return {
		async execute() {
			const results = await entityGateway.getMany();
			const presenterInput: GetProductsOutputData = [];

			results.forEach(({ payload, type }) => {
				if (type === "failure") {
					presenterInput.push({ payload, type: "failure" });
				} else {
					presenterInput.push({
						payload: {
							title: payload.title,
							brand: payload.brand,
							price: payload.price.value,
							thumbnail: payload.thumbnail,
						},
						type: "success",
					});
				}
			});

			presenter.display(presenterInput);
		},
	};
};

// get-products/adapters/get-products-controller.ts
export type GetProductsController = Controller;

export const createGetProductsController: ControllerFactory<
	GetProductsController,
	GetProductsInputData
> = (useCase) => {
	return {
		async execute() {
			return useCase.execute({});
		},
	};
};

// get-products/adapters/get-products-view-model.ts
export type GetProductsViewModel = ViewModel<{
	title: string;
	brand: string;
	price: string;
	thumbnail: string;
}>[];

// get-products/adapters/get-products-presenter.ts
export type GetProductsPresenter = Presenter<GetProductsOutputData>;

export const createGetProductsPresenter: PresenterFactory<
	GetProductsPresenter,
	GetProductsOutputData,
	GetProductsViewModel
> = (onViewModelChange) => {
	return {
		display(input) {
			onViewModelChange(
				input.map(({ payload, type }) => {
					return type === "failure"
						? { payload: String(payload), type: "failure" }
						: { payload: formatProduct(payload), type: "success" };
				}),
			);
		},
	};
};

// get-products/frameworks/get-products-view.tsx
export const GetProductsView = ({ actionSlot }: GetProductsViewProps) => {
	const { controller, viewModel } = useGetProducts();

	useEffect(() => {
		void controller.execute({});
	}, [controller]);

	return <Box>{/* render viewModel: failure -> <Text>, success -> <Card> */}</Box>;
};

const useGetProducts: Hook<GetProductsController, GetProductsViewModel> = () => {
	const { entityGateway } = useProductEntityGateway();
	const [viewModel, setViewModel] = useState<GetProductsViewModel>([]);
	const presenter = useMemo(() => createGetProductsPresenter(setViewModel), []);
	const interactor = useMemo(
		() => createGetProductsInteractor(entityGateway, presenter),
		[entityGateway, presenter],
	);
	const controller = useMemo(() => createGetProductsController(interactor), [interactor]);

	return useMemo(() => ({ controller, viewModel }), [controller, viewModel]);
};

// get-products/index.ts
export { GetProductsView } from "./frameworks/get-products-view";

// product/adapters/product-entity-gateway.ts
export type ProductDataSourceBoundary = DataSourceBoundary<ProductDataSourceBoundaryDto>;
export type ProductDataSourceBoundaryDto = ProductEntityFactoryInput;

export const createProductEntityGateway: EntityGatewayFactory<
	ProductEntityGatewayBoundary,
	ProductDataSourceBoundary
> = (dataSource) => {
	return {
		async getMany() {
			const output = await dataSource.readMany();

			if (output.type === "failure") {
				return [output];
			}

			return output.payload.map((item) => this.toEntity(item));
		},
		async getOne(id) {
			const output = await dataSource.read(id);

			return output.type === "failure" ? output : this.toEntity(output.payload);
		},
		toEntity(input) {
			return createProductEntity(input);
		},
	};
};

// product/frameworks/dummy-json-data-source.ts
export const createProductsDummyJsonDataSource = createNetworkDataSourceFactory<
	ProductDataSourceBoundary,
	ProductDummyJsonDataSourceDto
>("https://dummyjson.com/products/", (client) => {
	return {
		async create(payload) { /* client.post("/add", { body: payload }) -> success(this.toDto(...)) */ },
		async delete(id) { /* client.delete(`/${id}`) -> success(true | false) */ },
		async read(id) { /* client.get(`/${id}`) -> success(this.toDto(...)) */ },
		async readMany() { /* client.get<{ products }>("/") -> success(products.map(this.toDto)) */ },
		toDto(input: ProductDummyJsonDataSourceDto) {
			return {
				id: String(input.id),
				title: input.title,
				brand: input.brand,
				category: input.category,
				createdAt: input.meta.createdAt,
				price: input.price,
				thumbnail: input.thumbnail,
			};
		},
	};
});

// product/frameworks/product-entity-gateway-provider.tsx
export const ProductEntityGatewayProvider = ({ children }: PropsWithChildren) => {
	return (
		<DependencyInjection
			entityGateway={createProductEntityGateway(createProductsDummyJsonDataSource())}
		>
			{children}
		</DependencyInjection>
	);
};

export const useProductEntityGateway = useDependencyInjection<ProductEntityGatewayBoundary>;

// product/index.ts: outer API
export { createProductEntityGateway } from "./adapters/product-entity-gateway";
export type { ProductEntity, ProductEntityGatewayBoundary } from "./entities";
export {
	ProductEntityGatewayProvider,
	useProductEntityGateway,
} from "./frameworks/product-entity-gateway-provider";

// catalog/index.ts: module API
export { GetProductsView } from "./get-products";
export { ProductEntityGatewayProvider } from "./product";

// hosts/web/main.tsx: composition root
import { GetProductsView, ProductEntityGatewayProvider } from "../../modules/catalog";

export const Main = () => {
	return (
		<ChakraProvider value={chakraDefaultSystem}>
			<ProductEntityGatewayProvider>
				<GetProductsView actionSlot={<Button>Bookmark</Button>} />
			</ProductEntityGatewayProvider>
		</ChakraProvider>
	);
};
```

Runtime flow on load (not source dependencies): view -> controller `execute` -> interactor `execute` -> gateway `getMany` -> data source `readMany` -> HTTP API; results return as `Result` up to the interactor, which pushes output data to the presenter, which updates the view model, which re-renders the view.
