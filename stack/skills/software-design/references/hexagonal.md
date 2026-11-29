# Hexagonal Architecture

Ports and adapters inside one slice, following https://jmgarridopaz.github.io/content/hexagonalarchitecture-ig/intro.html (faithful to Cockburn) for ports, adapters, startup, and test strategy, and the common hexagon layout of Hombergs' BuckPal (https://reflectoring.io/spring-hexagonal/) and devonfw (https://devonfw.github.io/docs/java/current/architecture/hexagonal_architecture.html) for separating domain entities from use cases. Goal: drivers drive the hexagon in isolation from real devices; test cases are the first drivers, the hexagon is done when it passes with test doubles, and real adapters come after. Names and files below are TypeScript; apply the target language's conventions (`language-conventions.md`). This reference is exempt from the line budget: keep it exhaustive.

## Structure

```text
src/parking/
├── hexagon/                                  # depends on nothing outside itself
│   ├── index.ts                              # hexagon public API (re-exports only)
│   ├── domain/                               # what is true regardless of any use case
│   │   ├── permit.ts                         # entity (identity, invariants)
│   │   └── money.ts                          # value object
│   ├── ports/                                # the hexagon's public contracts
│   │   ├── driver/                           # actors ask the hexagon (use-case ports)
│   │   │   ├── park-car-port.ts              # ParkCarPort + input/output DTOs
│   │   │   └── check-car-port.ts             # CheckCarPort + DTOs
│   │   └── driven/                           # the hexagon asks the outside world
│   │       ├── rates-port.ts                 # RatesPort
│   │       ├── permit-storage-port.ts        # PermitStoragePort (exchanges entities)
│   │       ├── payment-port.ts               # PaymentPort
│   │       └── clock-port.ts                 # ClockPort
│   └── use-cases/                            # what the application does: implement driver ports
│       ├── park-car.ts                       # ParkCar implements ParkCarPort
│       ├── park-car.test.ts                  # first driver: use case + fake adapters
│       ├── check-car.ts                      # CheckCar implements CheckCarPort
│       └── check-car.test.ts
├── adapters/                                 # grouped by technology, then by port name
│   ├── http/park-car-port.ts                 # HttpParkCar (driver, real)
│   ├── cli/check-car-port.ts                 # CliCheckCar (driver, real)
│   ├── fake/{rates,permit-storage,payment,clock}-port.ts   # default driven doubles
│   ├── file/rates-port.ts                    # FileRates (driven, real)
│   ├── postgres/permit-storage-port.ts       # PostgresPermitStorage
│   ├── card-gateway/payment-port.ts          # CardGatewayPayment
│   └── system/clock-port.ts                  # SystemClock
└── startup/                                  # composition roots, one per driver technology
    ├── http.ts
    └── cli.ts
```

The three hexagon folders split by role, not by layer rank:

- `domain/` holds entities, value objects, invariants, and pure domain services. It imports nothing. The name stays `domain` (not `entities` or `model`): it is the DDD and hexagonal norm (BuckPal, devonfw, Hexagontk), covers more than entities, and does not blur the line with Clean's `entities/`.
- `ports/` holds the contracts, split by direction: `driver/` ports are implemented by `use-cases/`, `driven/` ports by `adapters/`. Ports are the hexagon's public interfaces, not a dependency layer outside it.
- `use-cases/` holds application rules: one unit per driver port, orchestrating domain objects and driven ports.

Adapters and startup enter the hexagon only through `hexagon/index.ts`. For a tiny slice (one or two use cases), a flat hexagon is fine (`park-car-port.ts`, `park-car.ts`, `permit.ts` side by side); adopt the folders once entities or invariants are shared (Gall's Law). Do not add `application/`, `core/`, or `services/` wrapper folders: the hexagon is already the boundary.

## Hexagonal versus Clean

Both keep source imports pointing inward, with the inner circle owning contracts that the outside implements. Choose by need (`architecture-styles.md`): hexagonal for swappable technologies and drivers around one use-case set, Clean for strict layers, presenter-based output, and enterprise rules shared across modules.

| Hexagonal                                | Clean                                             |
| ---------------------------------------- | ------------------------------------------------- |
| `domain` (entities, value objects)       | `entities/`                                       |
| `use-cases` (driver port implementers)   | `use-cases/` (interactors)                        |
| Driver port (`ParkCarPort`)              | Input boundary (`UseCaseInputBoundary`)           |
| Driven port (`PermitStoragePort`)        | Gateway boundary (`ProductEntityGatewayBoundary`) |
| Driver adapter (`HttpParkCar`)           | Controller plus view                              |
| Driven adapter (`PostgresPermitStorage`) | Gateway plus data source                          |
| `startup/<tech>`                         | `hosts/<driver>`                                  |

Remaining differences: Clean pushes output through an output boundary and presenter while a driver port returns an output DTO; Clean splits the outside into `adapters/` and `frameworks/` while hexagonal has one outside grouped by technology; Clean slices folders per feature with layers inside, hexagonal groups by role.

## Naming

| Element        | Form                                      | Example                                             |
| -------------- | ----------------------------------------- | --------------------------------------------------- |
| Driver port    | use-case verb phrase + `Port`             | `ParkCarPort`, `CheckCarPort`                       |
| Driver DTOs    | use-case verb phrase + `Input`/`Output`   | `ParkCarInput`, `ParkCarOutput`                     |
| Use case       | driver port name minus `Port`             | `ParkCar` implements `ParkCarPort`                  |
| Driven port    | role noun + `Port`                        | `PermitStoragePort`, `RatesPort`, `ClockPort`       |
| Adapter        | tech + port name minus `Port`             | `HttpParkCar`, `PostgresPermitStorage`, `FakeRates` |
| Adapter file   | `adapters/<tech>/<port-file-name>.ts`     | `adapters/postgres/permit-storage-port.ts`          |
| Entity         | domain noun inside `hexagon/domain/`      | `Permit`                                            |
| Value object   | domain noun inside `hexagon/domain/`      | `Money`                                             |
| Startup        | driver technology                         | `startup/http.ts`, `startup/cli.ts`                 |
| Driver adapter | extends `DriverAdapter<Port>` when shared | `HttpParkCar extends DriverAdapter<ParkCarPort>`    |

The adapter name does not encode driver or driven: the side comes from the port. Ports name a purpose, never a technology (`PostgresPort`) or a bare entity (`PermitPort`). No `Service`, `Impl`, or `Adapter` suffixes: the folder already says the role.

## Port interfaces

```ts
// hexagon/ports/driver/park-car-port.ts: driver ports exchange DTOs, never entities
export type ParkCarInput = {
	plate: string;
	zone: string;
	minutes: number;
	paymentCard: PaymentCardInput;
};
export type PaymentCardInput = { number: string; cvv: string; expirationDate: string };
export type ParkCarOutput = {
	permitId: string;
	plate: string;
	startsAt: Date;
	expiresAt: Date;
	price: MoneyOutput;
};
export type MoneyOutput = { amount: number; currency: string };
export type ParkCarPort = { parkCar(input: ParkCarInput): Promise<ParkCarOutput> };

// hexagon/ports/driver/check-car-port.ts
export type CheckCarInput = { plate: string; zone: string };
export type CheckCarOutput = { illegallyParked: boolean };
export type CheckCarPort = { checkCar(input: CheckCarInput): Promise<CheckCarOutput> };

// hexagon/ports/driven/rates-port.ts: named for the role the hexagon needs, not the tech
export type RatesPort = { findByZone(zone: string): Promise<Rate> };

// hexagon/ports/driven/permit-storage-port.ts: driven ports exchange domain entities
export type PermitStoragePort = {
	findActive(plate: string, zone: string): Promise<Permit | undefined>;
	save(permit: Permit): Promise<void>;
};

// hexagon/ports/driven/payment-port.ts
export type PaymentPort = { charge(card: PaymentCardInput, amount: Money): Promise<void> };

// hexagon/ports/driven/clock-port.ts
export type ClockPort = { now(): Date };
```

Each port file publishes its interface plus its data types and hides any implementation. Pass the clock as a parameter or through `ClockPort`, never `new Date()` inside the hexagon.

```ts
// shared helper (optional): base class for driver adapters
export abstract class DriverAdapter<Port> {
	protected constructor(private readonly port: Port) {}

	protected driverPort(): Port {
		return this.port;
	}

	abstract run(): void;
}
```

## Rules

- Hexagon = domain, use cases, and ports. It implements driver ports, receives driven ports by constructor, and imports nothing from `adapters/`, `startup/`, or frameworks. Inside the hexagon: `domain/` imports nothing; `use-cases/` import `domain/` and `ports/`; driven ports import `domain/` only for entity exchange. Driver ports never expose entities, so adapters never import `domain/`. Adapters and startup import only through `hexagon/index.ts`, and adapters use it for types only.
- Ports belong to the hexagon (not a dependency layer) and are grouped by side: driver (actors ask the hexagon) vs driven (the hexagon asks repositories, recipients, remote systems).
- Ports name a purpose, never a technology or a bare entity. One driver port per use case, implemented by one use-case unit of the same name; each port publishes its interface plus DTOs and hides its implementation. Keep use-case units small: orchestrate, and push invariants into `domain/`.
- Configurable Dependency (Cockburn): the one who triggers must know the dependency. Driver adapter -> driver port; hexagon -> driven port. The hexagon never knows concrete adapters.
- Keep a port in the slice that consumes it; promote a port, entity, or adapter used by other slices only past the sharing threshold (`cohesion-coupling.md`), never into a module-level `domain/`, `infrastructure/`, or `features/` tree.
- Adapters are grouped by tech, then port (`adapters/<tech>/<port-file-name>`); the side comes from the port. Provide at least two per port: a default adapter for isolated tests (driver: test harness; driven: stub, fake, or mock per xUnit test-double kinds) and a real one. Each depends on the hexagon at exactly one port (SRP), maps between tech and port data types at the boundary, and never imports another adapter.
- Startup: one entry per driver technology (`startup/<tech>`); tests wire their own doubles. Per entry: 1. instantiate one driven adapter per driven port, 2. instantiate the use cases injecting them, 3. instantiate driver adapters with their driver ports, 4. run them.
- Development sequence (test cases are the first driver):

| Stage | Driver side | Hexagon   | Driven side  |
| ----- | ----------- | --------- | ------------ |
| S1    | test cases  | hardcoded | none         |
| S2    | test cases  | real      | test doubles |
| S3    | real        | real      | test doubles |
| S4    | test cases  | real      | real         |
| S5    | real        | real      | real         |

S1 derives driver ports from acceptance scenarios against a hardcoded hexagon (it can stand in while real driver adapters are built in S3). S2 makes the business logic "done", tested in isolation with driven doubles; its acceptance tests become regression tests. S4-S5 add real driven then driver adapters. Name tests by what they exercise (which components, which doubles).

- Persistence Ignorance: entities do not extend ORM base classes, carry decorators, or know table names; adapters map entities to rows.
- Enforce the dependency rules in tooling (`architecture-styles.md`): `domain/` imports nothing outside itself; `use-cases/` import only `domain/` and `ports/`; the hexagon imports nothing from `adapters/` or `startup/`; adapters import only types from `hexagon/index.ts`; no adapter-to-adapter imports.

## Example

```ts
// hexagon/domain/money.ts
export type Money = { readonly amount: number; readonly currency: string };

// hexagon/domain/permit.ts: entity with identity and invariants
export class Permit {
	private constructor(
		readonly id: string,
		readonly plate: string,
		readonly zone: string,
		readonly startsAt: Date,
		readonly expiresAt: Date,
		readonly price: Money,
	) {}

	static issue(input: { plate: string; zone: string; minutes: number; rate: Rate; now: Date }) {
		const expiresAt = new Date(input.now.getTime() + input.minutes * 60_000);
		const price = {
			amount: input.rate.perHour * (input.minutes / 60),
			currency: input.rate.currency,
		};

		return new Permit(
			crypto.randomUUID(),
			input.plate,
			input.zone,
			input.now,
			expiresAt,
			price,
		);
	}

	isActiveAt(now: Date) {
		return this.startsAt <= now && now < this.expiresAt;
	}
}

// hexagon/use-cases/park-car.ts: application rule, implements the driver port
export class ParkCar implements ParkCarPort {
	constructor(
		private readonly rates: RatesPort,
		private readonly permits: PermitStoragePort,
		private readonly payment: PaymentPort,
		private readonly clock: ClockPort,
	) {}

	async parkCar(input: ParkCarInput): Promise<ParkCarOutput> {
		const now = this.clock.now();
		const active = await this.permits.findActive(input.plate, input.zone);

		if (active?.isActiveAt(now)) {
			throw new Error("An active permit already exists for this zone");
		}

		const rate = await this.rates.findByZone(input.zone);
		const permit = Permit.issue({ ...input, rate, now });

		await this.payment.charge(input.paymentCard, permit.price);
		await this.permits.save(permit);

		return {
			permitId: permit.id,
			plate: permit.plate,
			startsAt: permit.startsAt,
			expiresAt: permit.expiresAt,
			price: permit.price,
		};
	}
}

// adapters/postgres/permit-storage-port.ts: maps entity <-> row, depends on one port
export class PostgresPermitStorage implements PermitStoragePort {
	constructor(private readonly sql: Sql) {}

	async findActive(plate: string, zone: string) {
		const [row] =
			await this.sql`select * from permits where plate = ${plate} and zone = ${zone}`;

		return row ? toPermit(row) : undefined;
	}

	async save(permit: Permit) {
		await this.sql`insert into permits ${this.sql(toRow(permit))}`;
	}
}

// adapters/http/park-car-port.ts: driver adapter, knows only the driver port
export class HttpParkCar {
	constructor(private readonly parkCar: ParkCarPort) {}

	mount(server: Server) {
		server.post("/permits", async (request) =>
			this.parkCar.parkCar(parseParkCarInput(request.body)),
		);
	}
}

// startup/http.ts: composition root for the http driver
const permits = new PostgresPermitStorage(createSql(process.env.DATABASE_URL));
const parkCar = new ParkCar(
	new FileRates(process.env.RATES_PATH),
	permits,
	new CardGatewayPayment(process.env.PAYMENT_URL),
	new SystemClock(),
);
const server = createServer();

new HttpParkCar(parkCar).mount(server);
server.listen(3000);

// hexagon/use-cases/park-car.test.ts: use case in isolation with doubles (S2)
test("should refuse a second active permit for the same zone", async () => {
	const permits = new FakePermitStorage();
	const parkCar = new ParkCar(
		new FakeRates({ A: { perHour: 2, currency: "EUR" } }),
		permits,
		new FakePayment(),
		new FakeClock(new Date("2026-01-05T09:00:00Z")),
	);

	await parkCar.parkCar(input);

	await expect(parkCar.parkCar(input)).rejects.toThrow("active permit");
});
```
