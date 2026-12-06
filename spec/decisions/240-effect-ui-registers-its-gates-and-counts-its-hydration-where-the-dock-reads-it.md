# ADR-QD-240 — Effect UI registers its gates and counts its hydration where the dock reads it

> **Document Control**
>
> | Property       | Value                                                              |
> | -------------- | ------------------------------------------------------------------ |
> | Document ID    | QADI-ADR-240                                                       |
> | Revision       | 1.4                                                                |
> | Effective Date | 2026-12-05                                                         |
> | Status         | Accepted — amends ADR-QD-230, ADR-QD-052, ADR-QD-152, ADR-QD-183; amended 2026-12-05 and 2026-12-06 (ADR-QD-243: a registered gate writes `decisionId`; the marker was not built, ADR-QD-243 revision 1.2, the owner's choice `unlocatable-effect-ui`) |
> | Author         | Qadi Engineering                                                   |
> | Classification | Architecture Decision Record                                       |
> | Change History | 1.4 (2026-12-06): Status and Note: the registered gate writes decisionId and renders no marker, as ADR-QD-243 revision 1.2 records (CCR-QD-549)<br>1.3 (2026-12-05): Note: amended by ADR-QD-243 (CCR-QD-544)<br>1.2 (2026-12-05): a mounted gate is listed as one instance at a time, and a changed state re-registers it under a fresh id<br>1.1 (2026-12-05): the registration mechanism, a keyed Subscription, recorded (CCR-QD-536)<br>1.0 (2026-12-05): accepted (CCR-QD-536)                            |

---

## Context

The dock reads two things from a page's bindings: which guards are mounted, and what hydration did with a page. `@qadi/react`
supplies both. `@qadi/effect-ui`
([ADR-QD-230](./230-the-effect-ui-binding-asks-for-decisions-as-queries.md)) supplies neither, so a page built on Effect UI
shows the dock an empty guard list, and the five hydration counters read zero for it, as though nothing had been dehydrated,
seeded, dropped or re-checked (DVMOD-06).

Three facts shape the fix.

- **The contract is core's now.** [ADR-QD-239](./239-the-gate-registry-contract-lives-in-core-keyed-by-the-policys-reference-identity.md)
  moves the gate registry contract to `@qadi/core`, with a `binding` field, a `GatePolicy` that can hold only a reference, and
  `gateWriterFor`. An Effect UI gate can register through it without importing React.
- **Its refusals are counted on a metric of its own.** `readPageState` counts a refused page on `pageStateRefusalsTotal`
  (`qadi_effect_ui_page_state_refusals_total`, keyed by the refusal's tag), and `DecisionLayer.ts` writes the re-check and
  mismatch counters with `Metric.update` on the running fiber. A metric written on a fiber lands in whatever registry that fiber
  carries, so a host that provides its own `MetricRegistry` would make the dock read zero.
  [ADR-QD-052](./052-hydration-is-counted-where-both-ends-can-see-it.md) exists because both ends of a counter must name the
  default registry.
- **One refusal, two counters.** A refused page state is a hydration drop in every sense `hydrationDroppedTotal` has, and
  counting it on a second metric keeps two numbers for one event.

## Decision

**Effect UI's `Can` and `Cannot` register their gates in a registry the host hands the layer, and Effect UI writes core's five
hydration counters to the default registry through one module.** Each point states the change and what it rejects.

### 1. The gates are opt-in, one registration per mounted gate, and off means absent

`decisionLayer` takes an optional `gates: GateRegistry`. The layer provides a package-private `Context.Service` holding
`gateWriterFor(gates)`. It provides nothing when no registry is handed, or when the registry has no writer (a hand-built one),
so with the option absent no gate registers and nothing else about a page changes
([ADR-QD-053](./053-a-gate-can-be-found.md)).

Each mounted `Can` or `Cannot` is listed as one instance at a time, with

- `binding: "effect-ui"`, and its `kind` (`Can` or `Cannot`);
- `GatePolicy.Ref({ ref: props.policy })`, the reference its prop names, and `props.resource`;
- its `state`, read from the same `outcomeOf(result, subjectKey)` that `gate` reads, so there is one read of a decision
  ([ADR-QD-228](./228-the-decision-readers-are-cores-and-a-waiting-seed-is-read-by-its-subject-key.md)) and a registration can
  never say something the gate did not render from;
- `element: undefined`. The instance is enumerable and not locatable; the lens marker that locates it is the island phase's.

A change of its state ends the registration and starts the next, under a fresh id (see the mechanism below), and it unregisters when its scope closes. The server role never registers: a server render has no
dock to feed and no mounted gate to enumerate.

An id is minted by a counter held in a closure inside the layer, under a fixed prefix that React's `useId` cannot produce, so
an Effect UI gate and a React guard in one shared registry cannot collide. There is no module-scope `let`, so
`MODULE_STATE_BUDGET` is unchanged. The registration module, `packages/effect-ui/src/GateRegistration.ts`, imports nothing from
React and only the `effect/ui` names the package's import rule allows (AGENTS.md section 13a); it is the third file of the
standing rule `react-free-write-side`. The mechanism that carries a registration through a component's life (a `Mount`, the
component's scope, or a query entry) is chosen by the executor of the registration plan against the installed `effect/ui`
declarations and recorded here by amendment.

Rejected: registering with a rendered marker now. The lens's locating marker is the island phase's, and an element held here
would be a second, unreviewed answer to where a gate is.

> **Note (2026-12-05, CCR-QD-536).** The mechanism is a keyed `Subscription`
> (`Subscription.make(name, deps, build)`, `effect/ui`'s `Subscription.d.ts`): a gate lists one in its `subscriptions`, whose deps are its
> kind, its policy reference, its resource's JSON text and its current state, and whose build reads the registration service with
> `Effect.serviceOption`, registers through the writer with `Effect.acquireRelease` and holds with `Stream.never`. The runtime closes a
> key's Scope before it starts the next and closes it when the component unmounts or is interrupted, so a gate unregisters at exactly
> those moments, and the build never runs on the server. A `Mount` needs a host element a headless gate does not have, and a query
> entry has no Scope of its own, so neither was chosen. Two consequences are accepted: a change of state is a close and a start, not an
> in-place `update`, so the entry takes a fresh id and moves to the end of the registry's order; and a Subscription is built from the
> Model, the props and the query results, not from `reads`, so the gate's Model holds the key of the subject it last saw (set on the
> start-up re-check's answer and on each change of the shared subject, by the `reads` entry's `onChange`) and the state is read as
> `readKeyed(result, key)`, the one read `gate` itself goes through. The key was already in the gate's query args and so in page state.
> The text above is history and stays as written.

### 2. One module writes the five counters, into the default registry

`packages/effect-ui/src/HydrationCounts.ts` is the only effect-ui module that names `hydrationDehydratedTotal`,
`hydrationSeededTotal`, `hydrationDroppedTotal`, `hydrationRechecksTotal` and `hydrationMismatchesTotal`. It writes them to the
default registry the way `@qadi/react`'s `HydrationEvent.ts` does: an off-fiber write with `Context.empty()`, because both ends
name the default registry and a host `MetricRegistry` on the fiber cannot then detach the dock's reader
([ADR-QD-052](./052-hydration-is-counted-where-both-ends-can-see-it.md)). `DecisionLayer.ts`'s two on-fiber `Metric.update`
calls move into it.

What each counter counts here:

| Counter | Effect UI counts |
| ------- | ---------------- |
| `hydrationDehydratedTotal` | once per server-role seed the layer answers for a page, each of which becomes a dehydrated entry |
| `hydrationSeededTotal` | the entries `readPageState` adopts, on an `Adopt` reading |
| `hydrationDroppedTotal` | once per `Fresh` reading, under the core reason its refusal maps to (point 3) |
| `hydrationRechecksTotal` | a seeded question the client has since answered for itself, as it counts today |
| `hydrationMismatchesTotal` | a re-check whose verdict differed from the seed, as it counts today |

A house-style allow-list rule, `effect-ui-hydration-counts`, holds "only `HydrationCounts.ts` names them" in
`packages/effect-ui/src`, checked in both directions with its own self-test lines. It is the parallel of react's
`HYDRATION_SEAM_BUDGET`, which counts the engine's calls and is react's alone.

### 3. A page-state refusal is a hydration drop, and `pageStateRefusalsTotal` is deleted

One event, one counter. `PageStateRefusal` maps to the reasons of `HYDRATION_DROP_TABLE` through one `Match.tagsExhaustive`
table, so a seventh refusal is a compile error there:

| `PageStateRefusal` | Drop reason |
| ------------------ | ----------- |
| `NotJson` | `MalformedPayload` |
| `Malformed` | `MalformedPayload` |
| `TooDeep` | `PayloadTooDeep` |
| `ForeignSubject` | `PayloadSubjectMismatch` |
| `Static` | `StaticPayload` (new) |
| `Failure` | `PayloadWithFailure` (new) |

The two new rows are of kind `payload` and are appended after `PayloadTooDeep`, in the table's own voice, with a `summary` and
a `remedy` each.

- **`StaticPayload`.** A payload from a `static: true` render, which hydrates with no window and is of unknown age. Nothing was
  seeded and the client asks each question itself. The remedy is to render the page without `static`, or to accept that every
  gate asks for itself.
- **`PayloadWithFailure`.** A payload whose decision entry holds a failure, which the server role never ships because it turns
  every failure into an interrupt. Nothing was seeded. A hand-built or tampered page state is the usual cause, and a deployment
  that mixes server and client builds is the other.

Rows of the closed table are an edit to [ADR-QD-152](./152-each-hydration-drop-reason-is-stated-once-with-its-kind.md): its
three kinds still partition the reasons, and a reason with no kind, or two, still does not compile. `pageStateRefusalsTotal` is
deleted from `BindingMetrics.ts`, and its row leaves the metric table in `spec/behaviors/25-inspection.md` in the same change,
so the metric-table check, which compares the table with the declarations in both directions, stays green. No literal
`qadi_effect_ui_page_state_refusals_total` remains in a budget row.

Rejected: keeping both counters. One refusal would be counted in two places, and the dock reads only the hydration one.

### 4. React's payload producers exclude the two reasons React cannot receive

[ADR-QD-183](./183-hydration-drop-events-are-derived-from-their-buckets.md) decision 4 requires `PAYLOAD_PRODUCERS` in react's
`HydrationEngine.ts` to name a producer for every payload row, typed over `HydrationDropReasonOf<"payload">`. Two new payload
rows would break it: React's payload decoder never receives a static page or a failed decision, because those are Effect UI's
page-state refusals and React's payload has no `static` flag and no failure entry. A producer named for either would be a
producer nothing can raise, which is the unconformable row ADR-QD-183 was written to remove.

So React's payload producer table is keyed by a React-owned type, stated once in `HydrationEvent.ts`:
`PayloadRefusalReason` becomes `Exclude<HydrationDropReasonOf<"payload">, "StaticPayload" | "PayloadWithFailure">`. ADR-QD-183's
rule holds unchanged over every payload reason React can receive: a producer named by two rows or by none still does not
compile, and a third payload reason added to core's table that React can receive is still a compile error in `PAYLOAD_PRODUCERS`
until its producer is named. The two excluded names are the only ones, and a pin lists them, so widening the exclusion is a
reviewed edit and not a quiet escape.

This amendment is outside the three records the change was first expected to touch (ADR-QD-230, ADR-QD-052 and ADR-QD-152),
and it is here because the two new rows would otherwise break ADR-QD-183's producer rule.

### 5. How this is proved

- A BDD scenario mounts a React guard and an Effect UI `Can` into one core registry and reads both from a `makeDockModel`
  `questions` store. It lands with the dock-model public-surface work, because the acceptance suite imports packages only through
  their `exports` maps and `makeDockModel` is not public until then.
- A second scenario reads the five counters through `@qadi/devtools`' public `hydrationActivity`, over the default registry.
- Unit tests pin the refusal table row by row, one write path (`HydrationCounts.ts`), and that a host `MetricRegistry` on the
  fiber does not move a counter.

## Consequences

- **A page built on Effect UI is visible to the dock.** Its gates appear in the guard list, joined by the key of
  [ADR-QD-239](./239-the-gate-registry-contract-lives-in-core-keyed-by-the-policys-reference-identity.md) to the questions asked,
  and its hydration shows in the five counters beside React's.
- **`decisionLayer({ gates })` is minor surface**, and the counters are written to the default registry instead of the fiber's.
  A host that read the Effect UI counters from its own `MetricRegistry` now reads them from the default one, which is where the
  dock reads them. The changeset says so.
- **`qadi_effect_ui_page_state_refusals_total` is removed.** A dashboard that read it reads `qadi_hydration_dropped_total` by
  reason instead. No release has shipped the metric.
- **Two rows join every pin that lists the drop reasons**: core's `HydrationMetrics` tests, React's hydration type and bucket
  tests and conformance snapshots, and the devtools hydration reading, which counts nine reasons and will count eleven.
- **The writer of the default registry is no longer React alone.** [ADR-QD-052](./052-hydration-is-counted-where-both-ends-can-see-it.md)'s
  "both ends name the default registry" now has a third writer, and the allow-list rule keeps it one module.

## Alternatives considered

- **Registering on the fiber's `MetricRegistry`.** Rejected in point 2: a host registry would make the dock read zero.
- **A counter of Effect UI's own beside the hydration ones.** Rejected in point 3: one event, two numbers.
- **Leaving `pageStateRefusalsTotal` and mapping it in the dock.** Rejected: the dock would carry an Effect UI metric name, and
  `@qadi/devtools` reads core's names only.
- **A `Static` and a `Failure` reason shared with `MalformedPayload`.** Rejected: a static render is a deliberate setting and a
  failed entry is a tampering signal, and each wants a different remedy; folding them in loses what the dock would tell a viewer.

## Related

[ADR-QD-052](./052-hydration-is-counted-where-both-ends-can-see-it.md), [ADR-QD-053](./053-a-gate-can-be-found.md),
[ADR-QD-099](./099-entry-points-are-a-closed-list.md), [ADR-QD-152](./152-each-hydration-drop-reason-is-stated-once-with-its-kind.md),
[ADR-QD-183](./183-hydration-drop-events-are-derived-from-their-buckets.md), [ADR-QD-228](./228-the-decision-readers-are-cores-and-a-waiting-seed-is-read-by-its-subject-key.md),
[ADR-QD-230](./230-the-effect-ui-binding-asks-for-decisions-as-queries.md),
[ADR-QD-239](./239-the-gate-registry-contract-lives-in-core-keyed-by-the-policys-reference-identity.md). BEH-QD-921 and
BEH-QD-922 state what it decides.

> **Note (2026-12-05, ADR-QD-243, CCR-QD-544; corrected 2026-12-06).** A registered `Can` or `Cannot` writes `decisionId` through the same `readKeyed` its render uses. It does **not** render a marker: ADR-QD-243 first proposed one, and its revision 1.2 records that the marker was not built (the owner's choice `unlocatable-effect-ui`), so a registered gate still hands the registry `element: undefined` and is enumerable and not locatable. Unregistered, it renders as before. The text above is history and stays as written. See [ADR-QD-243](./243-a-gate-instance-carries-the-id-of-the-decision-it-renders.md).
