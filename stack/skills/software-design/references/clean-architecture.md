# Clean Architecture

Layered slices inside business modules, following the reference implementation at https://github.com/adbayb/clean-architecture (a TypeScript and React modular monolith: a catalog module, a bookmark module, a web host, and a shared kernel in one package). Entities and use cases stay independent of views, data sources, and frameworks; source imports point inward only. Names and files below are TypeScript and follow the reference strictly; in another language keep the same roles, suffixes, and layout, and apply that language's casing and module conventions (`language-conventions.md`). This reference is exempt from the line budget: keep it exhaustive.

It combines with vertical slicing instead of replacing it: modules contain vertical slices, and the layers live inside each slice (`architecture-styles.md`).

## Structure

```text
src/
├── hosts/
│   └── web/
│       ├── index.tsx                                  # runtime entry (mounts Main)
│       └── main.tsx                                   # composition root: Main
├── modules/
│   ├── catalog/                                       # module = bounded context
│   │   ├── index.ts                                   # module API
│   │   ├── get-products/                              # feature slice: verb phrase
│   │   │   ├── index.ts                               # slice API (the view)
│   │   │   ├── use-cases/get-products-use-case.ts
│   │   │   ├── adapters/
│   │   │   │   ├── get-products-controller.ts
│   │   │   │   ├── get-products-presenter.ts
│   │   │   │   └── get-products-view-model.ts
│   │   │   └── frameworks/react/
│   │   │       ├── get-products-view.tsx
│   │   │       └── use-get-products.ts
│   │   └── product/                                   # entity slice: singular noun
│   │       ├── index.ts                               # outer API (provider, hook, types)
│   │       ├── entities/product-entity.ts             # inner API, imported directly
│   │       ├── adapters/product-entity-gateway.ts
│   │       └── frameworks/
│   │           ├── data-sources/dummy-json-data-source.ts
│   │           └── react/product-entity-gateway-provider.tsx
│   └── bookmark/
│       ├── index.ts
│       ├── toggle-bookmark/                           # feature slice
│       ├── view-bookmarks/                            # feature slice
│       └── bookmark/                                  # entity slice
├── shared/                                            # shared kernel, no root index.ts
│   ├── entities/index.ts                              # Entity, ValueObject, Guard, Result, ...
│   ├── use-cases/index.ts                             # UseCaseInteractor, boundaries, data types
│   ├── adapters/index.ts                              # Controller, Presenter, EntityGateway, ...
│   └── frameworks/
│       ├── data-sources/index.ts                      # NetworkDataSource
│       ├── design-system/index.tsx                    # UI component entry point
│       └── react/index.tsx                            # createDependencyInjection, Hook
└── architecture.test.ts                               # boundaries, recipe, import graph
```

Tests sit next to the file they exercise. Each host, module, and the shared kernel carries a `README.md` stating its purpose.

## Three nested scopes

| Scope  | Answers                             | Entry point                                               | Dependency rule                                                    |
| ------ | ----------------------------------- | --------------------------------------------------------- | ------------------------------------------------------------------ |
| Module | Which part of the business is this? | `modules/<module>/index.ts`                               | Modules never import each other; the host composes them            |
| Slice  | What does the application do?       | `index.ts` (outer), `entities/<entity>-entity.ts` (inner) | Feature slices never import each other; they share an entity slice |
| Layer  | How is this capability built?       | none                                                      | Imports point inward                                               |

The rules are independent: a sibling-slice import can respect layer direction and still break slice independence.

| Slice kind    | Name                         | Represents                         | Contains                                                                               |
| ------------- | ---------------------------- | ---------------------------------- | -------------------------------------------------------------------------------------- |
| Feature slice | verb phrase (`get-products`) | One capability                     | `use-cases/`, `adapters/`, `frameworks/react/`, `index.ts`; no entities                |
| Entity slice  | singular noun (`product`)    | One entity and the way to reach it | `entities/`, `adapters/`, `frameworks/{data-sources,react}/`, `index.ts`; no use cases |

## Layers

| Layer                     | May import                                                                          | Must not import                            |
| ------------------------- | ----------------------------------------------------------------------------------- | ------------------------------------------ |
| `entities`                | Own entities, `shared/entities`                                                     | Every outer layer, React, design system    |
| `use-cases`               | Entities, `shared/{entities,use-cases}`                                             | Adapters, frameworks, React, design system |
| `adapters`                | Use cases, entities, `shared/{entities,use-cases,adapters}`                         | Frameworks, React, design system           |
| `frameworks/data-sources` | Adapter contracts, entities, shared kernel layers, `shared/frameworks/data-sources` | React, design system                       |
| `frameworks/react`        | Every inner layer, every shared entry point                                         | Other feature slices, other modules        |

Same-layer imports are allowed. Runtime calls cross outward only through contracts the inner layer owns: the entity slice owns the gateway boundary, the use case owns its input and output boundaries, the gateway adapter owns the data source boundary.

## Naming

| Element                 | File                                                    | Symbol                                                        |
| ----------------------- | ------------------------------------------------------- | ------------------------------------------------------------- |
| Use case                | `use-cases/<feature>-use-case.ts`                       | `<Feature>Interactor`                                         |
| Input and output data   | in the use-case file                                    | `<Feature>InputData`, `<Feature>OutputData`                   |
| Controller              | `adapters/<feature>-controller.ts`                      | `<Feature>Controller`                                         |
| Presenter               | `adapters/<feature>-presenter.ts`                       | `<Feature>Presenter`                                          |
| View model              | `adapters/<feature>-view-model.ts`                      | `<Feature>ViewModel`                                          |
| Hook                    | `frameworks/react/use-<feature>.ts`                     | `use<Feature>`                                                |
| View                    | `frameworks/react/<name>.tsx`                           | `GetProductsView`, `BookmarkButton`                           |
| Entity                  | `entities/<entity>-entity.ts`                           | `<Entity>Entity`                                              |
| Entity input            | in the entity file                                      | `<Entity>EntityInput`; private `<Entity>EntityAttributes`     |
| Entity gateway boundary | in the entity file                                      | `<Entity>EntityGatewayBoundary`                               |
| Entity gateway          | `adapters/<entity>-entity-gateway.ts`                   | `<Entity>EntityGateway`                                       |
| Data source boundary    | in the gateway file                                     | `<Entity>DataSourceBoundary`, `<Entity>DataSourceBoundaryDto` |
| Data source             | `frameworks/data-sources/<tech>-...-data-source.ts`     | `ProductDummyJsonDataSource`, `InMemoryBookmarkDataSource`    |
| Gateway provider        | `frameworks/react/<entity>-entity-gateway-provider.tsx` | `<Entity>EntityGatewayProvider`, `use<Entity>EntityGateway`   |
| Value object            | `shared/entities/<name>-value-object.ts`                | `<Name>ValueObject`                                           |
| Host                    | `hosts/<driver>/main.tsx`                               | `Main`                                                        |

Contracts end in `Boundary`. Data crossing a boundary ends in `Data` (use cases), `Dto` (data sources), or `ViewModel` (presenters).

## Shared kernel contracts

Building blocks extend these base classes, which own the constructor: each block receives exactly the dependencies its type arguments fix.

```ts
// shared/entities
export { failure, match, success, unwrap } from "@open-vanilla/result"; // result.ts
export type { Result } from "@open-vanilla/result";
export type AnyInput = any; // escape hatch for generic constraints only
export type AnyRecord = object;
export type Mapper<Input, Output> = (input: Input) => Output;
export type EntityAttributes = { id: IdValueObject };

export type EntityGatewayBoundary<
	Contract extends EntityGatewayBoundaryContract = EntityGatewayBoundaryContract,
> = Contract;
type EntityGatewayBoundaryContract = {
	subscribe: (listener: () => void) => () => void; // returns the function removing the listener
	toEntity: Mapper<AnyInput, Result<Entity>>;
};

export abstract class Entity<Attributes extends EntityAttributes = EntityAttributes> {
	public get id() {
		return this.attributes.id;
	}

	protected readonly attributes: Readonly<Attributes>;

	protected constructor(attributes: Attributes) {
		this.attributes = Object.freeze({ ...attributes });
	}

	public isEqualTo(input: unknown): input is this {
		return this === input || (input instanceof Entity && this.id.isEqualTo(input.id));
	}
}

export abstract class ValueObject<Value = unknown> {
	public readonly value: Value;

	protected constructor(value: Value) {
		this.value = value;
		Object.freeze(this);
	}

	public isEqualTo(input: unknown): input is this; // structural equality
}

// Guard clauses return Result; Guard.against(...results) returns the first failure or undefined:
// mustBeDefinedAndNonNull, mustBeLessThanCharacters, mustBeNonEmptyString,
// mustBeNonNegativeNumber, mustBeRecord
// Value objects: IdValueObject.create(id?), CreatedAtValueObject.create(isoDate?),
// PriceValueObject.create(price): Result<PriceValueObject>

// shared/use-cases
export type DataTransferObject<SuccessInput, FailureInput> =
	| { payload: FailureInput; type: "failure" }
	| { payload: SuccessInput; type: "success" };
export type UseCaseInputData<Input extends AnyRecord = AnyRecord> = Input;
export type UseCaseOutputData<
	Success = unknown,
	Failure extends Error = Error,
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

// shared/adapters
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
}

export type DataSourceBoundary<Dto = unknown> = {
	create: (payload: Partial<Dto>) => Promise<Result<Dto>>;
	delete: (id: number | string) => Promise<Result<boolean>>;
	read: (id: number | string) => Promise<Result<Dto>>;
	readMany: () => Promise<Result<Dto[]>>;
	subscribe?: (listener: () => void) => () => void; // observable sources only
	toDto: Mapper<AnyInput, Dto>;
};

type DataSourceDtoOf<DataSource> = DataSource extends DataSourceBoundary<infer Dto> ? Dto : never;

export abstract class EntityGateway<DataSource extends DataSourceBoundary> {
	protected readonly dataSource: DataSource;

	public constructor(dataSource: DataSource) {
		this.dataSource = dataSource;
	}

	public subscribe(listener: () => void) {
		return this.dataSource.subscribe?.(listener) ?? unsubscribeNothing; // no-op function
	}

	public abstract toEntity(input: DataSourceDtoOf<DataSource>): Result<Entity>;
}

// shared/frameworks/data-sources
// abstract class NetworkDataSource<Dto, NetworkDto> implements DataSourceBoundary<Dto>
//   constructor(baseUrl), protected client { delete, get, post, put } returning Promise<Result<...>>;
//   non-2xx responses and rejected fetches become failure(Error)

// shared/frameworks/react
export type Hook<C extends Controller<AnyInput>, VM extends ViewModel | ViewModel[]> = () => {
	controller: C;
	viewModel: VM;
};
// createDependencyInjection<Gateway>() -> { DependencyInjection, useDependencyInjection }
//   one React context per call, so providers never shadow each other; the hook throws outside its provider
```

Create a primitive only when a slice uses it, and reuse one before writing a local type.

## Rules

### Modules and hosts

- One module per bounded context, owning its slices, data, and language. Extract a module when language diverges, change cadence splits, or ownership demands it; one team shipping one deploy in one language needs slices, not modules.
- Modules choose their own architecture. Only rule-heavy modules pay for these layers; a light module can use flat slices (`vertical-slice.md`).
- A module never imports another module, not even its `index.ts`. The host composes them through slots and providers and maps data between them, without business rules.
- `hosts/<driver>` is the outermost layer: one main component per driver (web, CLI, server), importing module `index.ts` files and shared entry points only. Nothing imports a host.
- Keep modules as folders in one package. Promote one to a workspace package only when separate builds, manifests, or ownership pay for the configuration; layer rules still need checks.

### Slices

- A feature slice never imports another feature slice. An entity slice never imports a feature slice.
- Inner layers reach a sibling slice only through `entities/<entity>-entity.ts`. `frameworks/react` may also use a sibling entity slice's `index.ts` for its provider and hook. A slice never imports its own `index.ts`.

| Need                                        | Pattern                                                           | Cost                                                           |
| ------------------------------------------- | ----------------------------------------------------------------- | -------------------------------------------------------------- |
| Share data or state inside a module         | Entity slice as the seam: gateway contract, provider, `subscribe` | A stable contract that must stay small                         |
| Place one slice's or module's UI in another | Slot prop owned by the consumer, filled by the host               | Wiring repeated per host                                       |
| Move data between modules                   | Mapping at the host                                               | The host knows a little of both                                |
| Reuse generic, domain-free blocks           | Shared kernel                                                     | Every change affects all consumers                             |
| None of these feels natural                 | Merge the slices: they are one capability                         | Wider input, looser CQS (`toggle-bookmark` checks and toggles) |

Rejected: importing a sibling feature slice, importing another module, and a global store or event bus (hidden coupling and ordering).

### Shared kernel

- Organize `shared/` by the same layers as a slice. Import each layer through its own entry point; there is no root `shared/index.ts`, so a use case cannot reach a presenter contract by accident.
- A kernel layer imports only the same or an inner layer. Only `frameworks/` and hosts import `shared/frameworks/*`. The kernel imports no module or host.
- Keep it small and mostly domain-free; `cohesion-coupling.md` owns when to promote code.

### Entities

- Extend `Entity<Attributes>` without a constructor. A static `create` running guards and value objects is the only way to build one; it returns a `Result`. Expose attributes through getters.
- Declare the gateway boundary in the entity file, with only the operations use cases need.
- Use value objects for identity and for values that carry rules (price). Equality is by identity for entities, by value for value objects.

### Use cases

- Extend `UseCaseInteractor` without a constructor. Take input data, call the gateway, push output data to the presenter with `display`; return nothing.
- Never put entities or formatted text in output data: map entities to plain values.
- Search, filter, and sort rules run here, not in the view.
- When the same use case can run again before it settles, present only the latest request.
- To keep a view in sync with changes made elsewhere, subscribe through the gateway in `execute` and release in `dispose`. Change notification is use case behavior, not a React helper.
- When the gateway read fails, present the failure; do not treat it as an empty list.

### Adapters

- The controller translates a view request into input data, awaits the use case, and returns nothing. Input pacing such as debounce belongs here. It never calls a gateway or presenter.
- The presenter maps output data to a view model: formatting and failures to strings. Keep it separate from the controller so another output format can plug in.
- The entity gateway extends `EntityGateway` and implements the entity's boundary, mapping DTOs with `toEntity`.

### Frameworks

- Only `react/` (anything importing React) and `data-sources/` (I/O) exist under `frameworks/`. Rename the UI folder for another UI technology; keep the grouping by role.
- A data source implements `<Entity>DataSourceBoundary`, usually by extending `NetworkDataSource`, and maps vendor payloads with `toDto`. Give network calls a timeout (`cohesion-coupling.md`); the reference client does not set one.
- The provider builds the gateway and data source once and shares them through `createDependencyInjection`. Swapping the data source changes only the provider.
- The hook only wires gateway, presenter, interactor, and controller, memoized, and returns `{ controller, viewModel }`. The view calls `controller.execute` in an effect and `controller.dispose` in its cleanup when the use case subscribes.

### Failures

Expected failures are values. Entities, gateways, and data sources return `Result`; use cases forward them in output data; presenters turn them into strings. Throw only for programming errors, such as a hook used outside its provider.

## Recipe for a module

1. Entity slice: entity with its gateway boundary, gateway, data source, provider, `index.ts`.
2. Feature slice: use case, controller, presenter, view model, hook, view, `index.ts`.
3. Export the views and providers from `modules/<module>/index.ts`.
4. Compose them in `hosts/<driver>/main.tsx` with providers and slots.
5. Test each layer without React or I/O where possible: entity, gateway, data source, interactor (success and failure), presenter, controller.

## Classes or functions

Clean Architecture requires neither. The reference uses classes because roles, dependencies, and invariants are then declared and checkable; React code stays functional.

| Concern      | Class                                              | Function                                          |
| ------------ | -------------------------------------------------- | ------------------------------------------------- |
| Dependencies | Fixed by the base class constructor                | `create<Name>` factory typed by a `*Factory` type |
| Invariants   | Protected constructor: `create` is the only way in | A literal of the same shape passes the type check |
| Identity     | Nominal (`instanceof`)                             | Structural                                        |
| State        | Private field                                      | Closure variable                                  |
| Cost         | Type arguments, `this` binding                     | Factory helpers per kind of block                 |

A functional style suits a React product codebase where blocks rarely hold state. Choose one style per codebase, keep the same slices, layers, and suffixes, and enforce it.

## Boundary enforcement

Encode the rules in tooling. The reference combines two checks.

**Lint:** `eslint-plugin-boundaries` through Oxlint, rule `boundaries/dependencies` with `default: "allow"` and `checkInternals: true`.

- Elements (`partialMatch: false`): `slice` = `src/modules/*/*` (captures `module`, `slice`), `module` = `src/modules/*`, `shared-framework` = `src/shared/frameworks/*`, `shared` = `src/shared/*`, `host` = `src/hosts/*`, in that order.
- File categories: `entities`, `use-cases`, `adapters`, `frameworks` = `src/{modules/*/*,shared}/<category>/**/*`, so the kernel follows the same layer rules.
- Forbidden: anything to a host; `shared` or `shared-framework` to modules and slices; module or slice to another module; host to a slice or to module internals; any non-`index` file of a shared entry point; inner layers and `shared` to `shared-framework`; a slice to sibling internals except `entities/*-entity.ts`; inner layers to any slice `index.ts`; every outward layer import.
- `no-restricted-imports` blocks `react` and `react-dom` in `entities`, `use-cases`, `adapters`, and `frameworks/data-sources`.

**Architecture test** (`src/architecture.test.ts`), covering what path rules cannot express:

1. Lint rules proven on probe files: each case writes an import in a fixture tree, runs `oxlint -f json`, and expects a violation or none.
2. Slice recipe: required files exist; blocks contain `extends UseCaseInteractor<`, `extends Controller<`, `extends Presenter<`, `extends Entity<`, or `extends EntityGateway<` and no `constructor(`; entities have `public static create(`; `frameworks/` holds only `react` and `data-sources`; feature slices never import each other.
3. Import graph rules over real sources, each with one valid and one invalid sample proving that the rule detects a violation.

| Probe                                             | Forbidden |
| ------------------------------------------------- | --------- |
| entity to adapter (type-only)                     | yes       |
| use case to framework                             | yes       |
| adapter to entity, framework to adapter           | no        |
| use case to sibling `entities/<entity>-entity.ts` | no        |
| use case to sibling `index.ts` or other internals | yes       |
| framework to sibling entity slice `index.ts`      | no        |
| file to its own slice `index.ts`                  | yes       |
| module to another module, API or internals        | yes       |
| host to module `index.ts`                         | no        |
| host to slice (dynamic import)                    | yes       |
| use case to `shared/use-cases`                    | no        |
| use case to `shared/adapters`                     | yes       |
| use case to `shared/use-cases/<private file>`     | yes       |
| entity or adapter to `shared/frameworks/*`        | yes       |
| framework or host to `shared/frameworks/*`        | no        |
| shared to module, module to host                  | yes       |

Limits: lint checks direct imports only. It does not follow barrels, computed dynamic paths, or other framework packages. Alternatives: Sheriff, dependency-cruiser, Fallow, ArchUnitTS, `no-restricted-imports`, `eslint-plugin-import-x`; any of them needs rules for aliases, type-only imports, and dynamic imports.

## Example

Entity slice:

```ts
// product/entities/product-entity.ts
import {
	Entity,
	Guard,
	IdValueObject,
	PriceValueObject,
	success,
} from "../../../../shared/entities";
import type { EntityGatewayBoundary, Result } from "../../../../shared/entities";

export type ProductEntityGatewayBoundary = EntityGatewayBoundary<{
	getMany: () => Promise<Result<ProductEntity>[]>;
	subscribe: (listener: () => void) => () => void;
	toEntity: (input: ProductEntityInput) => Result<ProductEntity>;
}>;

export type ProductEntityInput = { id: string; title: string; price: number };

type ProductEntityAttributes = { id: IdValueObject; title: string; price: PriceValueObject };

export class ProductEntity extends Entity<ProductEntityAttributes> {
	public get price() {
		return this.attributes.price;
	}

	public get title() {
		return this.attributes.title;
	}

	public static create({ id, title, price }: ProductEntityInput): Result<ProductEntity> {
		const failedGuard = Guard.against(Guard.mustBeLessThanCharacters(title, 280));

		if (failedGuard) {
			return failedGuard;
		}

		const priceValueObject = PriceValueObject.create(price);

		if (priceValueObject.type === "failure") {
			return priceValueObject;
		}

		return success(
			new ProductEntity({
				id: IdValueObject.create(id),
				title,
				price: priceValueObject.payload,
			}),
		);
	}
}

// product/adapters/product-entity-gateway.ts
export type ProductDataSourceBoundary = DataSourceBoundary<ProductDataSourceBoundaryDto>;
export type ProductDataSourceBoundaryDto = ProductEntityInput;

export class ProductEntityGateway
	extends EntityGateway<ProductDataSourceBoundary>
	implements ProductEntityGatewayBoundary
{
	public async getMany() {
		const output = await this.dataSource.readMany();

		return output.type === "failure"
			? [output]
			: output.payload.map((item) => this.toEntity(item));
	}

	public toEntity(input: ProductEntityInput) {
		return ProductEntity.create(input);
	}
}

// product/frameworks/data-sources/dummy-json-data-source.ts
export class ProductDummyJsonDataSource
	extends NetworkDataSource<ProductDataSourceBoundaryDto, ProductDummyJsonDataSourceDto>
	implements ProductDataSourceBoundary
{
	public constructor() {
		super("https://dummyjson.com/products/");
	}

	public async readMany() {
		const result = await this.client.get<{ products: ProductDummyJsonDataSourceDto[] }>("/");

		return result.type === "failure"
			? result
			: success(result.payload.products.map((item) => this.toDto(item)));
	}

	public toDto(input: ProductDummyJsonDataSourceDto): ProductDataSourceBoundaryDto {
		return { id: String(input.id), title: input.title, price: input.price };
	}

	// ...create, delete, read
}
```

```tsx
// product/frameworks/react/product-entity-gateway-provider.tsx
const { DependencyInjection, useDependencyInjection } =
	createDependencyInjection<ProductEntityGatewayBoundary>();

export const ProductEntityGatewayProvider = ({ children }: PropsWithChildren) => {
	const entityGateway = useMemo(
		() => new ProductEntityGateway(new ProductDummyJsonDataSource()),
		[],
	);

	return <DependencyInjection entityGateway={entityGateway}>{children}</DependencyInjection>;
};

export const useProductEntityGateway = useDependencyInjection;
```

Feature slice:

```ts
// get-products/use-cases/get-products-use-case.ts
import type { ProductEntityGatewayBoundary } from "../../product/entities/product-entity";

export type GetProductsInputData = UseCaseInputData<{ query: string }>;
export type GetProductsOutputData = UseCaseOutputData<{
	failures: Error[];
	products: { id: string; title: string; price: number }[];
}>;

export class GetProductsInteractor extends UseCaseInteractor<
	GetProductsInputData,
	GetProductsOutputData,
	ProductEntityGatewayBoundary
> {
	private latestRequest = 0;

	public async execute({ query }: GetProductsInputData) {
		this.latestRequest += 1;

		const request = this.latestRequest;
		const results = await this.entityGateway.getMany();

		// An older response must never overwrite a newer one.
		if (request !== this.latestRequest) {
			return;
		}

		const term = query.trim().toLowerCase();
		const failures: Error[] = [];
		const products: { id: string; title: string; price: number }[] = [];

		results.forEach(({ payload, type }) => {
			if (type === "failure") {
				failures.push(payload);
			} else if (payload.title.toLowerCase().includes(term)) {
				products.push({
					id: payload.id.value,
					title: payload.title,
					price: payload.price.value,
				});
			}
		});

		this.presenter.display({ payload: { failures, products }, type: "success" });
	}
}

// get-products/adapters/get-products-controller.ts
export class GetProductsController extends Controller<GetProductsInputData> {
	public async execute(input: GetProductsInputData) {
		await this.useCase.execute(input);
	}
}

// get-products/adapters/get-products-view-model.ts
export type GetProductsViewModel = ViewModel<{
	errors: string[];
	products: { id: string; title: string; formattedPrice: string }[];
}>;

// get-products/adapters/get-products-presenter.ts
const currency = new Intl.NumberFormat("en-US", { currency: "USD", style: "currency" });

export class GetProductsPresenter extends Presenter<GetProductsOutputData, GetProductsViewModel> {
	public display(input: GetProductsOutputData) {
		if (input.type === "failure") {
			this.onViewModelChange({ payload: String(input.payload), type: "failure" });

			return;
		}

		this.onViewModelChange({
			payload: {
				errors: input.payload.failures.map(String),
				products: input.payload.products.map(({ id, title, price }) => ({
					id,
					title,
					formattedPrice: currency.format(price),
				})),
			},
			type: "success",
		});
	}
}

// get-products/frameworks/react/use-get-products.ts: wiring only
export const useGetProducts: Hook<GetProductsController, GetProductsViewModel> = () => {
	const { entityGateway } = useProductEntityGateway(); // from "../../../product"
	const [viewModel, setViewModel] = useState<GetProductsViewModel>({
		payload: { errors: [], products: [] },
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
// get-products/frameworks/react/get-products-view.tsx
export const GetProductsView = ({ actionSlot }: GetProductsViewProps) => {
	const { controller, viewModel } = useGetProducts();
	const [query, setQuery] = useState("");

	useEffect(() => {
		void controller.execute({ query });
	}, [controller, query]);

	// render viewModel; each product card shows actionSlot({ id, title })
};
```

Use case that stays in sync with changes made by other slices:

```ts
// view-bookmarks/use-cases/view-bookmarks-use-case.ts
export class ViewBookmarksInteractor extends UseCaseInteractor<
	ViewBookmarksInputData,
	ViewBookmarksOutputData,
	BookmarkEntityGatewayBoundary
> {
	private unsubscribe: (() => void) | undefined;

	public override dispose() {
		this.unsubscribe?.();
		this.unsubscribe = undefined;
	}

	public async execute() {
		this.unsubscribe ??= this.entityGateway.subscribe(() => {
			void this.present();
		});

		await this.present();
	}

	private async present() {
		const results = await this.entityGateway.getMany();

		this.presenter.display(
			results.map(({ payload, type }) =>
				type === "failure"
					? { payload, type }
					: { payload: { id: payload.id.value, title: payload.title }, type },
			),
		);
	}
}
```

Entry points and host:

```tsx
// product/index.ts
export type { ProductEntity, ProductEntityGatewayBoundary } from "./entities/product-entity";
export {
	ProductEntityGatewayProvider,
	useProductEntityGateway,
} from "./frameworks/react/product-entity-gateway-provider";

// modules/catalog/index.ts
export { GetProductsView } from "./get-products";
export { ProductEntityGatewayProvider } from "./product";

// hosts/web/main.tsx: composes modules that do not know each other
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
