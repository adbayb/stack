# Design: Principles

Responsibilities (SOLID, GRASP, composition), cohesion, coupling, and resource ownership. High cohesion: things that change together live together. Low coupling: dependencies are narrow, explicit, and point toward stable code. Apply when defining classes, modules, interfaces, or dependency graphs. Use the inner style chosen in `architecture-style-selection.md`; apply these principles to functions and modules as well as classes. They do not require an interface, class, or layer for each role.

## SOLID

- **S: Single Responsibility.** One actor, one reason to change. Split unrelated policy, coordination, and I/O when they change independently; a cohesive flat transaction script may coordinate its own I/O. High cohesion and low coupling win over SRP: split only on an observed independent change (history, a different actor, or a present change the single unit made harder), never on size or distinct topic names alone, and never when the parts would import each other or keep changing together. Symptom of violation: Divergent Change (one unit edited for unrelated reasons).
- **O: Open/Closed.** Protect stable policy from recurring variant changes. A local, exhaustive switch over a closed union is fine; introduce a strategy or handler when repeated variation causes Shotgun Surgery. Apply the selection gate in `design-patterns.md`.
- **L: Liskov Substitution.** Any subtype must be usable through the parent contract without surprises. Do not strengthen preconditions or weaken postconditions; do not throw `NotImplemented` from an inherited method (Refused Bequest). Prefer composition if the is-a is fake.
- **I: Interface Segregation.** No fat interfaces. Split `Repository` into `Reader`/`Writer` if callers need only one side; split callbacks so clients implement only what they use. Violation smell: unused dependencies injected "just in case".
- **D: Dependency Inversion.** In layered styles, domain depends on inner-owned ports; adapters implement them and the composition root wires them. The chosen style's reference owns the import rules, and flat slices need no ports (`architecture-style-flat.md`); use `design-api-surface.md` for infrastructure type boundaries. A function parameter can supply a seam without a new interface.

## GRASP (responsibility assignment)

- **Information Expert:** put behavior where the data lives.
- **Creator:** B creates A if B aggregates, contains, or closely uses A.
- **Controller:** one non-UI coordinator per use case; thin, delegates to domain.
- **Low Coupling / High Cohesion:** prefer the assignment that reduces cross-module chatter.
- **Polymorphism / Protected Variations:** isolate demonstrated volatile points behind an interface; follow `design-patterns.md` before replacing conditionals.
- **Pure Fabrication / Indirection:** introduce a port/adapter or mediator only to protect the domain, not for ceremony.

## Composition over inheritance

- Prefer composition and keep true is-a hierarchies shallow. More than one inheritance level is a review signal, not an automatic violation; retain it only when each subtype honors its parent contract and the hierarchy expresses a stable domain relationship.
- Inheritance red flags: subclass ignores inherited methods, overrides to no-op/throw, needs parent internals (Inappropriate Intimacy).
- Refactors: Replace Inheritance with Delegation; Replace Conditional with Polymorphism; Extract Interface.

## Cohesion

- Functional cohesion per module: all elements serve the single stated purpose.
- Co-locate the handler, rules, tests, and mapping of one capability in its slice; for code shared across slices, promote only the cohesive unit that satisfies a real shared requirement (`architecture-modules-and-slices.md`).
- Sharing threshold (this reference owns the rule; other references cite it). Tolerate duplication and promote stepwise by unit type: an individual symbol at the second existing consumer; an entity slice at the second feature slice that shares the model (`architecture-modules-and-slices.md`); a shared module, package, or cross-module shared-slice primitive at the Rule of Three (third real consumer: one owner, versioned, free of slice-specific branches, identical semantics for every consumer); a cross-module Shared Kernel domain model only as a coordinated multi-owner decision when additional modules need the same semantics, with consumers tested when its contract changes. Planned consumers and same-package tests do not count; published-API consumers do.

## Coupling

- Inside a slice, or toward an entity slice, prefer a direct call through the existing public contract or an explicit parameter; `architecture-modules-and-slices.md` owns interaction between feature slices and modules. Inject a port when isolation or substitution needs it. Use events when consumers need independent reactions and eventual consistency is acceptable; account for delivery failures, duplicates, and ordering. Do not add messaging infrastructure just to reduce imports.
- Tell-Don't-Ask / Law of Demeter: pass intent (`refund(orderId)`), do not pull entrails (`order.getCustomer().getWallet().debit()`). Avoid global mutable state, deep relative imports across slices/modules, and cross-slice table joins.
- Depend in the direction of stability; hide volatile details behind ports. Keep dependencies between modules/slices/packages narrow, intentional, and pointing toward stable, lower-level code. No cycles.
- Measure informally: "If I change X, how many files must change?" One is ideal; more than three signals Shotgun Surgery or Inappropriate Intimacy.
- Prefer platform features and existing dependencies. Add a third-party dependency only when adopting it costs less than owning the code, weighing maintenance health, security exposure, size, and license; follow `code-security.md` for locking and upgrades.

## Resource and effect ownership

- Give subscriptions, file handles, connections, and background tasks an explicit owner and cleanup path, including failure and cancellation. Await asynchronous work or transfer ownership to a host that observes its failures.
- Give remote operations a timeout or explicit lifetime/cancellation contract; propagate cancellation where supported. Retry only transient failures within a bounded attempt/time budget; retry a side effect only when it is idempotent or protected by an idempotency key. Avoid stacked retry policies across layers.
- For idempotency keys, atomically claim the key with the effect or durable workflow state; bind it to the operation and input, and define duplicate-in-flight and conflicting-input behavior. A key checked only in memory does not prevent duplicate effects across workers or restarts.
- Load related data in one batched or joined query, not one query per item in a loop.
- Bound concurrency, queues, and input/result size at workload boundaries; stream or paginate when loading everything violates those bounds. Apply backpressure or reject overload explicitly. Measure a concrete bottleneck before adding caches, batching infrastructure, or parallelism; define cache invalidation and freshness when caching is required.

## Quick checks

1. Does this unit serve one cohesive purpose and actor, with no unrelated reasons to change?
2. Do variant changes force edits across otherwise stable units?
3. Can I test it with fakes for all I/O?
4. Does every injected dependency get used?

## Resources

Optional background: consult these only when in doubt about a rule above, which takes precedence.

- Principles: https://awesome-architecture.com/collections/software-architecture/principles
- SOLID: https://awesome-architecture.com/topics/software-architecture-principles-solid
- Cohesion: https://awesome-architecture.com/topics/software-architecture-principles-cohesion
- Coupling: https://awesome-architecture.com/topics/software-architecture-principles-coupling
