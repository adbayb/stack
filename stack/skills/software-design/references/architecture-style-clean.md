# Architecture Style: Clean

Layers inside each slice of a rule-heavy module, following the reference implementation at https://github.com/adbayb/clean-architecture (a TypeScript and React modular monolith: a catalog module, a bookmark module, a web host, and a shared kernel in one package). Entities and use cases stay independent of views, data sources, and frameworks; source imports point inward only. Names and files below are TypeScript and follow the reference strictly; in another language keep the same roles, suffixes, and layout, and apply that language's casing and module conventions (`code-language-conventions.md`). This reference is exempt from the line budget: keep it exhaustive.

`architecture-modules-and-slices.md` owns modules, slices, hosts, and how they interact. This file owns the layers inside each slice, the recipe, and the shared kernel. The style applies to a whole module, so its slices share one recipe; other modules can stay flat.

## Structure

**Two modules or more:**

```text
src/
├── hosts/
│   └── web/
│       ├── index.tsx                                  # runtime entry (mounts Main)
│       └── main.tsx                                   # composition root: Main
├── modules/
│   ├── catalog/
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

**One module:** drop the `modules/<module>/` level and the module `index.ts`. The host imports slice entry points, relative imports to `shared/` lose one `../`, and lint and test globs lose the same segment while excluding `hosts/` and `shared/`.

```text
src/
├── get-products/{index.ts,use-cases/,adapters/,frameworks/react/}
├── product/{index.ts,entities/,adapters/,frameworks/{data-sources,react}/}
├── shared/{entities,use-cases,adapters,frameworks}/
├── hosts/web/{index.tsx,main.tsx}
└── architecture.test.ts
```

Tests sit next to the file they exercise. The kernel serves the Clean modules: a flat or hexagonal neighbor does not have to use it.

## Slice kinds

| Slice kind    | Contains                                                                               | Entry points                                                              |
| ------------- | -------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| Feature slice | `use-cases/`, `adapters/`, `frameworks/react/`, `index.ts`; no entities                | `index.ts`: the view                                                      |
| Entity slice  | `entities/`, `adapters/`, `frameworks/{data-sources,react}/`, `index.ts`; no use cases | `index.ts` for React code, `entities/<entity>-entity.ts` for inner layers |

The second entry point of an entity slice is the one exception to the entry point rule: `index.ts` exports a React provider, so a use case importing it would depend on React.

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

## Dependencies

| Layer                     | May import                                                                                                     | Must not import                                                    |
| ------------------------- | -------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| `entities`                | Own entities, `shared/entities`                                                                                | Every outer layer, packages, I/O globals                           |
| `use-cases`               | Entities, `shared/{entities,use-cases}`                                                                        | Adapters, frameworks, packages, I/O globals                        |
| `adapters`                | Use cases, entities, `shared/{entities,use-cases,adapters}`                                                    | Frameworks, packages, I/O globals                                  |
| `frameworks/data-sources` | Adapter contracts, entities, inner kernel layers, `shared/frameworks/data-sources`                             | React, design system                                               |
| `frameworks/react`        | Every inner layer, its own data sources, every shared entry point, `index.ts` of an entity slice in the module | Data sources of another slice, feature slices, module entry points |

I/O globals are `fetch`, `document`, `window`, `localStorage`, `navigator`, and similar. The kernel follows the same rows; its only package is the `Result` library, wrapped in `shared/entities/result.ts`.

Same-layer imports are allowed inside a slice. The reference also lets an entity import a sibling entity contract; here an entity slice imports no other slice (`architecture-modules-and-slices.md`). Runtime calls cross outward only through contracts the inner layer owns: the entity slice owns the gateway boundary, the use case owns its input and output boundaries, the gateway adapter owns the data source boundary.

## Rules

### Slices and hosts

The rules of `architecture-modules-and-slices.md` apply unchanged. Clean adds:

- An entity slice shares its gateway contract with inner layers and its provider and hook with `frameworks/react`. State changes travel through the gateway's `subscribe`, not between feature slices.
- `hosts/<driver>/main.tsx` nests the gateway providers and fills the slots.
- Merging two slices that are one capability can loosen CQS on purpose: `toggle-bookmark` checks and toggles.

### Shared kernel

- Organize `shared/` by the same layers as a slice. Import each layer through its own entry point; there is no root `shared/index.ts`, so a use case cannot reach a presenter contract by accident.
- A kernel layer imports only the same or an inner layer. Only `frameworks/` and hosts import `shared/frameworks/*`. The kernel imports no module or host.
- Keep it small and mostly domain-free; `design-cohesion-coupling.md` owns when to promote code.

### Entities

- Extend `Entity<Attributes>` without a constructor. A static `create` running guards and value objects is the only way to build one; it returns a `Result`. Expose attributes through getters.
- Declare the gateway boundary in the entity file, with only the operations use cases call. `toEntity` is a detail of the gateway and stays out of it.
- Use value objects for identity and for values that carry rules (price). Equality is by identity for entities, by value for value objects.

### Use cases

- Extend `UseCaseInteractor` without a constructor. Take input data, call the gateway, push output data to the presenter with `display`; return nothing.
- Never put entities or formatted text in output data: map entities to plain values.
- Search, filter, and sort rules run here, not in the view.
- When the same use case can run again before it settles, present only the latest request, and none after `dispose`.
- Report progress as output data (`{ status: "pending" }`, then `{ status: "settled", ... }`), so the presenter decides what stays displayed meanwhile.
- To keep a view in sync with changes made elsewhere, subscribe through the gateway in `execute` and release in `dispose`. Change notification is use case behavior, not a React helper.
- When the gateway read fails, present the failure; do not treat it as an empty list.
- When a read-then-write must not interleave, put a `runExclusive(id, action)` operation in the gateway boundary and let the gateway serialize it.

### Adapters

- The controller translates a view request into input data, awaits the use case, and returns nothing. Input pacing such as debounce belongs here. It never calls a gateway or presenter.
- The presenter maps output data to a view model: formatting, and failures to messages with `formatFailure`. Keep it separate from the controller so another output format can plug in.
- The entity gateway extends `EntityGateway` and implements the entity's boundary, mapping DTOs with the protected `toEntity`.

### Frameworks

- Only `react/` (anything importing React) and `data-sources/` (I/O) exist under `frameworks/`. Rename the UI folder for another UI technology; keep the grouping by role.
- A data source implements `<Entity>DataSourceBoundary`, usually by extending `NetworkDataSource`, and treats vendor payloads as `unknown`: `toDto` validates, then maps. Validate a list first, then each item, so one malformed item is one failure. Give network calls a timeout (`design-cohesion-coupling.md`); the reference client does not set one.
- The provider builds the gateway and data source once and shares them through `createDependencyInjection`. Swapping the data source changes only the provider.
- The hook only wires gateway, presenter, interactor, and controller, memoized, and returns `{ controller, viewModel }`. The view calls `controller.execute` in an effect and `controller.dispose` in the cleanup of an effect that depends on the controller only.

### Failures

Expected failures are values. Entities, gateways, and data sources return a `Result` whose failure is a `DomainError`; use cases forward it in output data; presenters translate its `code` for the user. The technical `message` never reaches the view. Throw only for programming errors, such as a hook used outside its provider.

## Shared kernel contracts

Building blocks extend these base classes, which own the constructor: each block receives exactly the dependencies its type arguments fix.

```ts
// shared/entities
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

// result.ts: every failure carries a DomainError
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
		Object.freeze(this);
	}

	public isEqualTo(input: unknown): input is this; // same type, then same JSON value
}

// Guard clauses return Result; Guard.against(...results) returns the first failure or undefined:
// mustBeCurrency, mustBeDate, mustBeDefinedAndNonNull, mustBeLessThanCharacters,
// mustBeNonEmptyString, mustBeNonNegativeNumber, mustBeRecord
// Value objects, each returning a Result: IdValueObject.create(id),
// CreatedAtValueObject.create(isoDate), PriceValueObject.create(price)

// shared/use-cases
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
	delete: (id: string) => Promise<Result<boolean>>;
	read: (id: string) => Promise<Result<Dto | undefined>>;
	readMany: () => Promise<Result<Dto>[]>; // one unreadable item does not hide the others
	subscribe: (listener: () => void) => () => void; // returns the function removing the listener
};

export abstract class EntityGateway<DataSource extends AnyRecord, Dto> {
	protected readonly dataSource: DataSource;

	public constructor(dataSource: DataSource) {
		this.dataSource = dataSource;
	}

	protected abstract toEntity(input: Dto): Result<Entity>;
}

// shared/frameworks/data-sources
// abstract class NetworkDataSource<Dto>
//   constructor(baseUrl), protected client { delete, get, post, put } returning
//   Promise<Result<unknown>>; non-2xx responses and rejected fetches become
//   failure(new DomainError("unavailable", ..., { cause }))
//   protected abstract toDto(input: unknown): Result<Dto>: validates before mapping

// shared/frameworks/react
export type Hook<C extends Controller<AnyInput>, VM extends ViewModel | ViewModel[]> = () => {
	controller: C;
	viewModel: VM;
};
// createDependencyInjection<Gateway>() -> { DependencyInjection, useDependencyInjection }
//   one React context per call, so providers never shadow each other; the hook throws outside its provider
```

Create a primitive only when a slice uses it, and reuse one before writing a local type.

## Recipe

1. Entity slice: entity with its gateway boundary, gateway, data source, provider, `index.ts`.
2. Feature slice: use case, controller, presenter, view model, hook, view, `index.ts`.
3. With several modules, export the views and providers from `modules/<module>/index.ts`.
4. Compose them in `hosts/<driver>/main.tsx` with providers and slots.
5. Test each layer without React or I/O where possible: entity, gateway, data source, interactor (success, failure, out-of-order responses), presenter, controller.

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

Encode the rules in tooling, on top of the module and slice rules of `architecture-modules-and-slices.md`. The reference combines two checks.

**Lint:** `eslint-plugin-boundaries` through Oxlint, rule `boundaries/dependencies` with `default: "allow"` and `checkInternals: true`.

- Elements (`partialMatch: false`): `slice` = `src/modules/*/*` (captures `module`, `slice`), `module` = `src/modules/*`, `shared-framework` = `src/shared/frameworks/*`, `shared` = `src/shared/*`, `host` = `src/hosts/*`, in that order.
- File categories: `entities`, `use-cases`, `adapters`, `frameworks` = `src/{modules/*/*,shared}/<category>/**/*`, so the kernel follows the same layer rules, plus `data-sources` and `react` inside `frameworks`.
- Forbidden: anything to a host; `shared` or `shared-framework` to modules and slices; module or slice to another module; host to a slice or to module internals; any non-`index` file of a shared entry point; inner layers and `shared` to `shared-framework`; a slice to sibling internals except `entities/*-entity.ts`; inner layers to any slice `index.ts`; `frameworks/react` to sibling data sources and module entry points; data sources to the design system; every outward layer import.
- `no-restricted-imports` blocks every package in `entities`, `use-cases`, and `adapters`, kernel included (except the wrapped `Result`), and React in `frameworks/data-sources`. `no-restricted-globals` blocks I/O globals in the same inner layers.

**Architecture test** (`src/architecture.test.ts`), covering what path rules cannot express:

1. Lint rules proven on probe files: each case writes an import in a fixture tree, runs `oxlint -f json`, and expects a violation or none.
2. Slice recipe: required files exist; blocks contain `extends UseCaseInteractor<`, `extends Controller<`, `extends Presenter<`, `extends Entity<`, or `extends EntityGateway<` and no `constructor(`; entities have `public static create(`; gateways and data sources implement their boundary; a slice holds only the four layer folders; `frameworks/` holds only `react` and `data-sources`; feature slices never import each other.
3. Import graph rules over real sources, each with one valid and one invalid sample proving that the rule detects a violation.

| Probe                                             | Forbidden |
| ------------------------------------------------- | --------- |
| entity to adapter (type-only)                     | yes       |
| use case to framework                             | yes       |
| adapter to entity, framework to adapter           | no        |
| use case to sibling `entities/<entity>-entity.ts` | no        |
| use case to sibling `index.ts` or other internals | yes       |
| React file to sibling entity slice `index.ts`     | no        |
| React file to sibling data source                 | yes       |
| React file to its own data source                 | no        |
| React file to a module `index.ts`                 | yes       |
| data source to design system                      | yes       |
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
		const failedGuard = Guard.against(
			Guard.mustBeNonEmptyString(title),
			Guard.mustBeLessThanCharacters(title, 280),
		);

		if (failedGuard) {
			return failedGuard;
		}

		const idValueObject = IdValueObject.create(id);

		if (idValueObject.type === "failure") {
			return idValueObject;
		}

		const priceValueObject = PriceValueObject.create(price);

		if (priceValueObject.type === "failure") {
			return priceValueObject;
		}

		return success(
			new ProductEntity({
				id: idValueObject.payload,
				title,
				price: priceValueObject.payload,
			}),
		);
	}
}

// product/adapters/product-entity-gateway.ts
export type ProductDataSourceBoundary = DataSourceBoundary<
	ProductDataSourceBoundaryDto,
	"readMany"
>;
export type ProductDataSourceBoundaryDto = ProductEntityInput;

export class ProductEntityGateway
	extends EntityGateway<ProductDataSourceBoundary, ProductDataSourceBoundaryDto>
	implements ProductEntityGatewayBoundary
{
	public async getMany() {
		const results = await this.dataSource.readMany();

		return results.map((result) =>
			result.type === "failure" ? result : this.toEntity(result.payload),
		);
	}

	protected toEntity(input: ProductDataSourceBoundaryDto) {
		return ProductEntity.create(input);
	}
}

// product/frameworks/data-sources/dummy-json-data-source.ts
export class ProductDummyJsonDataSource
	extends NetworkDataSource<ProductDataSourceBoundaryDto>
	implements ProductDataSourceBoundary
{
	public constructor() {
		super("https://dummyjson.com/products/");
	}

	public async readMany() {
		const result = await this.client.get("/");

		if (result.type === "failure") {
			return [result];
		}

		// isProductList and isProduct are type guards over `unknown`.
		if (!isProductList(result.payload)) {
			return [failure(new DomainError("unavailable", "DummyJSON returned no product list."))];
		}

		return result.payload.products.map((item) => this.toDto(item));
	}

	protected toDto(input: unknown) {
		if (!isProduct(input)) {
			return failure(new DomainError("invalid", "DummyJSON returned a malformed product."));
		}

		return success({ id: String(input.id), title: input.title, price: input.price });
	}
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
export type GetProductsOutputData = UseCaseOutputData<
	| {
			failures: DomainError[];
			products: { id: string; title: string; price: number }[];
			status: "settled";
	  }
	| { status: "pending" }
>;

export class GetProductsInteractor extends UseCaseInteractor<
	GetProductsInputData,
	GetProductsOutputData,
	ProductEntityGatewayBoundary
> {
	private latestRequest = 0;

	public override dispose() {
		this.latestRequest += 1;
	}

	public async execute({ query }: GetProductsInputData) {
		this.latestRequest += 1;

		const request = this.latestRequest;

		this.presenter.display({ payload: { status: "pending" }, type: "success" });

		const results = await this.entityGateway.getMany();

		// An older response must never overwrite a newer one, nor reach a disposed view.
		if (request !== this.latestRequest) {
			return;
		}

		const term = query.trim().toLowerCase();
		const failures: DomainError[] = [];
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

		this.presenter.display({
			payload: { failures, products, status: "settled" },
			type: "success",
		});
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
	isLoading: boolean; // the previous products stay displayed meanwhile
	products: { id: string; title: string; formattedPrice: string }[];
}>;

// get-products/adapters/get-products-presenter.ts
const currency = new Intl.NumberFormat("en-US", { currency: "USD", style: "currency" });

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
				products: payload.products.map(({ id, title, price }) => ({
					id,
					title,
					formattedPrice: currency.format(price),
				})),
			};
		}

		this.onViewModelChange({
			payload: { ...this.settled, isLoading: payload.status === "pending" },
			type: "success",
		});
	}
}

// get-products/frameworks/react/use-get-products.ts: wiring only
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
// get-products/frameworks/react/get-products-view.tsx
export const GetProductsView = ({ actionSlot }: GetProductsViewProps) => {
	const { controller, viewModel } = useGetProducts();
	const [query, setQuery] = useState("");

	useEffect(() => {
		void controller.execute({ query });
	}, [controller, query]);

	useEffect(() => () => controller.dispose(), [controller]);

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
