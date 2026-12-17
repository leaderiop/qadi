# ADR-QD-206 — Hydration is tested through its plan

> **Document Control**
>
> | Property       | Value                                          |
> | -------------- | ---------------------------------------------- |
> | Document ID    | QADI-ADR-206                                   |
> | Revision       | 1.3                                            |
> | Effective Date | 2026-11-27                                     |
> | Status         | Accepted — amends ADR-QD-078, ADR-QD-052 and ADR-QD-183; keeps ADR-QD-099, ADR-QD-039 and ADR-QD-080 |
> | Author         | Qadi Engineering                               |
> | Classification | Architecture Decision Record                   |
> | Change History | 1.3 (2026-12-06): The react mutation run is step 24 (CCR-QD-549)<br>1.2 (2026-12-04): The react mutation run is step 23, after the Effect UI example became step 16 (CCR-QD-514)<br>1.1 (2026-12-02): a dated note: the plan is free of side effects as well as of counts and reports, and the recording lookup of the hydrate side is superseded (OA-1, 2026-12-02); no planner module still stands (ADR-QD-225, CCR-QD-505)<br>1.0 (2026-11-27): new (ARCH-140, CCR-QD-485)   |

---

## Context

Hydration's outcome is one value, a `HydrationEvent`, planned by the engine and counted and reported once
([ADR-QD-052](./052-hydration-is-counted-where-both-ends-can-see-it.md), 2026-11-10 amendment). The engine plans each
direction in a pure function, and `HydrationEvent.ts` turns the plan into the five counters and the reporters. Four things
about that arrangement were wrong.

- **One union served three sides, and each side could say what is not its own.** `HydrationEvent` held six tags and one
  constructor for all of them. A dehydrate call could have been handed a `Rechecked`, a hydrate plan could have claimed
  one, and the hooks type had three optional slots, so a call that left its reporter out compiled. The only thing that kept
  an event with its side was the engine's own care.
- **The planners were private, so a test could see a plan only through its effects.** The dehydrate and hydrate planners
  were module-private on purpose ([ADR-QD-078](./078-a-seed-is-its-own-type-and-the-payload-is-versioned.md), 2026-11-08
  amendment: a second caller could not skip the report). The consequence was that every assertion about what a call implies
  (its payload, its seeds, its events and their order) went through the entry point and read a counter delta from the
  default registry, which a test cannot scope: an off-fiber write ignores a fresh registry
  ([ADR-QD-052](./052-hydration-is-counted-where-both-ends-can-see-it.md), 2026-10-08 amendment). One file asserted event
  rows that way and said so in its header.
- **The dehydrate side had two names for one function.** An internal function held the planner call, the emitter call and
  the contract, and `dehydrateDecisions` forwarded to it with nothing of its own, the layer
  [ADR-QD-204](./204-named-barrels-and-visibility-only-files-folded-away.md) folds away elsewhere.
- **The engine decided which entry is trusted and sat outside the react mutation run.** The run's own header says to mutate
  what decides. Without the engine in it, "no score fell" was vacuous for the file this change leans on.

## Decision

Hydration has three sides, and each has its own closed union, its own required hook slot, its own projection and its own
emitter. The planners are exported for tests and held by a standing rule. A test states each property once, at one seam.

### The three unions

`HydrationEvent.ts` declares three `Data.TaggedEnum`s, each a type and a constructor value of the same name, each declared on
its own:

- `DehydrateEvent` is `Dehydrated | LeftOut`.
- `HydrateEvent` is `PayloadRefused | EntriesDropped | Seeded`.
- `RecheckEvent` is `Rechecked`.

The fields of every tag are those it had. `HydrationEvent` is a type only: `DehydrateEvent | HydrateEvent | RecheckEvent`,
the name the spec speaks, with no constructor. An event is built through its own side's constructor or not at all, and a
foreign tag is not in a side's union to begin with.

### One required hook slot per side

`HydrationHooks` is replaced by three interfaces with exactly one required property each, typed as the slot was:

- `DehydrateHooks { readonly leftOut: HydrationDropReporter<DecisionEntry, DehydrationDropReason> | undefined }`;
- `HydrateHooks { readonly dropped: HydrationDropReporter<unknown> | undefined }`;
- `RecheckHooks { readonly mismatch: HydrationMismatchReporter | undefined }`.

A call that omits its slot does not compile. `| undefined` stays because `reporterFor` answers `undefined` for "no reporter"
([ADR-QD-184](./184-developer-signal-reporters-are-resolved-through-one-table.md)); what the type cannot say, that an
announcing tag reaches a supplied reporter, a conformance row says.

### One projection and one emitter per side

`project` becomes three module-scope `Match.type<Side>().pipe(Match.tagsExhaustive({ … }))`, each exhaustive over its own
union only, so no arm handles a foreign tag. Each arm keeps its count rule and its count-then-announce order. The counter
write and the registry constant stay shared. Three emitters are exported from the module and kept out of the barrel:

- `emitDehydrate(events: ReadonlyArray<DehydrateEvent>, hooks: DehydrateHooks): void`;
- `emitHydrate(events: ReadonlyArray<HydrateEvent>, hooks: HydrateHooks): void`;
- `emitRecheck(event: RecheckEvent, hooks: RecheckHooks): void`.

The two plan-side emitters loop over the events in order, so "a plan is emitted after it is built, in order" is stated once
per side in the measured module, and the engine's own loop and the all-side `emitHydration` are deleted. The seeded
question's re-check calls `emitRecheck`; it reads no `AsyncResult` and changes nothing else.

### The planners as the package-private test surface

`planDehydration` and `planHydration` are exported in place from `HydrationEngine.ts`, with `DehydrationPlan` (`payload` and
`events`) declared beside `HydrationPlan` and both named so declaration emission can name them. Neither the planners nor the
plan types are in the barrel, and the package's `exports` map has no entry for them. Everything else in the engine stays
module-private (`dehydrateEntry`, the codec, `VERDICTS`, `rowOf`, `PAYLOAD_PRODUCERS`, `PAYLOAD_REASONS`, the bucket calls),
so a payload still cannot be built from unfiltered entries: the one exported builder, `planDehydration`, filters.

[ADR-QD-078](./078-a-seed-is-its-own-type-and-the-payload-is-versioned.md)'s concern was that a second caller could build a
payload that skipped the subject filter, its count or its report. That guarantee is amended, not weakened: it is held by a
rule rather than by a missing `export` (the rule below, in package source, and
[ADR-QD-099](./099-entry-points-are-a-closed-list.md)'s closed `exports` map outside it), and the dehydrate side, where the
filter's guarantee was stated on an internal function that the public one forwarded to, has one entry point to state it on.

### The seam rule

`scripts/check-house-style.mjs` carries `HYDRATION_SEAM_BUDGET`, checked in both directions like the other budgets. In
`packages/*/src`, with comments and strings blanked, it counts the identifiers `planDehydration`, `planHydration`,
`emitDehydrate`, `emitHydrate` and `emitRecheck` per file, and only the files below may hold any, at their exact counts.
AGENTS.md §13 carries the table. A count is per file, so a call moved from an entry point to another function of the engine
would keep it; `[hydration-seam-calls]` therefore also reads the body of `dehydrateDecisions` and of `hydrateWith`, with
comments blanked, for its planner call and its emitter call.

| File | Count | What the tokens are |
| ---- | ----- | ------------------- |
| `packages/react/src/HydrationEngine.ts` | 8 | The two planner declarations, each planner's one call in its entry point, the two emitters' names on the import line and each emitter's one call. |
| `packages/react/src/HydrationEvent.ts` | 3 | The three emitters' declarations. |
| `packages/react/src/SeededQuestion.ts` | 2 | The re-check's import of its emitter and its one call. |

Test scope is exempt, because a test calls the planners on purpose.

### Each property has one seam

- **What a call implies** (its payload, its seeds, its events and their order) is asserted on the plan.
  `HydrationPlan.test.ts` calls only the two planners, with no registry and no reporter: 43 tests, a table row for each exit with a
  literal expected value and two that each plan collects into its own buckets, run through one serializer that checks each listed entry by identity and each event's key set
  exactly. It was written green against the unchanged planner bodies and its expected table is held byte for byte.
- **What one event counts and says** is asserted per arm. `HydrationEvent.test.ts` keeps every row and expected delta; its
  calls go through the per-side constructors and emitters, and a call with no reporter passes its slot as `undefined`.
- **How a side is wired** is asserted in that side's conformance table. `HydrationConformance.test.ts` has one table per
  side, typed over the side's tags so that a tag with no row does not compile, each row driving the side's real entry point
  (`dehydrateDecisions`; `hydrateWith` with a recording lookup; a seeded question read from a real atom set with
  `onHydrationMismatch`): 21 tests, 15 table rows for the counts and the reports and six for the order (counted before announced,
  emitted after the whole plan) and a throwing reporter contained.
- **Public behaviour end to end** stays where it was.

`HydrationDropEvents.test.ts` is retired once each of its rows has its seam: its event rows are the plan's, its count rows
and order rows are the conformance tables' or are held jointly by a plan row and an arm row. Its stated cost, a count a test
cannot scope, is gone with it.

### One dehydrate entry point

The internal dehydrate function is deleted, not aliased. `dehydrateDecisions` holds the planner call, `emitDehydrate` with
its `leftOut` reporter and the payload, and its doc comment keeps the public contract word for word and gains the two
sentences that lived only on the deleted function (the subject filter and the envelope are its own; counts and the default
warning go through `HydrationEvent.ts` after the payload is built). `hydrateWith` stays distinct from `hydrateDecisions`
([ADR-QD-039](./039-a-seed-is-not-an-authority.md), [ADR-QD-080](./080-a-gate-registry-belongs-to-its-atom-set.md)) and
calls `emitHydrate`. Nothing public moves.

### The engine in the react mutation run

`stryker.react.mjs` mutates `HydrationEngine.ts`, with its reason and its covering tests (`HydrationPlan.test.ts`,
`HydrationConformance.test.ts`, `HydrationEngine.test.ts`, `HydrationPayload.test.ts`) in its header, and the Definition of
Done's step 24 (`stryker.react.mjs`) names the config's real list. The module-scope tables (`VERDICTS`, `PAYLOAD_PRODUCERS`, `PAYLOAD_REASONS`)
and the `Match.type` and `Data.taggedEnum` constructions are hidden by `ignoreStatic` and are unmeasured. `SeededQuestion.ts`
stays out: its survivors are in the seed precedence
([ADR-QD-155](./155-a-seeded-question-owns-its-computing-atom.md)), outside this change, and listing it would put known
survivors into a standing gate.

## What enforces it

These run in `pnpm check`:

- **A plan cannot be taken without its report** is decided by `dehydrateDecisions` and `hydrateWith`, each calling its
  planner and then its emitter. It is held by `HYDRATION_SEAM_BUDGET` in package source (the checks `[hydration-seam]`,
  `[hydration-seam-names]`, `[hydration-seam-calls]` and `[hydration-seam-table]` in `scripts/check-house-style.mjs`, with AGENTS.md §13's table) and,
  outside the package, by [ADR-QD-099](./099-entry-points-are-a-closed-list.md)'s closed `exports` map and the named barrel
  (the `named-barrel` rule, `scripts/check-api-surface.mjs` and `scripts/check-package-install.mjs`). It is not held by the planners' visibility: they are exported.
- **An event of another side does not compile** is decided by each side's union and the types of its planner's return and
  its emitter's parameters. `packages/react/test/HydrationEvent.tst.ts` pins it under both tstyche passes: each side's tag set
  written out, the full union as exactly the sum, each member of one side refused by each other side, the planners' events
  and each emitter's first parameter typed over their own side, each hooks type's one required slot, and a type with no slot
  refused. It has 21 negative pins, each beside a positive twin, and no callable pin, so `NOT_CALLABLE_PIN_BUDGET` did not move.
- **A tag with no arm, and a tag with no conformance row, do not compile.** `Match.tagsExhaustive` in each projection is the
  first, and the conformance tables typed over each union's tags are the second.
- **What a call implies, and how a side counts and reports it,** is held by the plan golden and the three conformance
  tables, each seen failing on a variant of an arm, a planner body or `reporterFor` before it was kept.
- **Mutation** is `pnpm mutation`'s react run, which now includes the engine and breaks at 80.

What the type claims is precise. The wrong-side refusals are structural: the `_tag` literal, or a required key, differs, so
they hold for every value of the type and not only for a fresh literal. No value of one side's union can carry another side's
tag without `as`, and AGENTS.md §6 forbids `as` in source and in tests, so a forged event cannot be written and no runtime row
is owed for one. A pin that compares an object literal with a type proves only that a fresh literal is refused, and is worded
so.

These are kept with the change's planning and are not part of `pnpm check`: the madge probe of each code commit, each variant
of a planner, an arm and a pin seen failing on a scratch clone, the ledger that accounts for every title of the four touched
test files, and the mutation and coverage records taken at the base and the close.

## Consequences

- **A new tag is one compile error in one place.** It breaks its side's projection and its side's conformance table, and the
  plan golden gains a row; no other side is touched.
- **A new in-package caller of a planner or an emitter fails the house-style gate.** The budget names each file and its exact
  count, so the count moving fails too, and the table in AGENTS.md changes with it.
- **A hydrate-side plan cannot claim `Rechecked`, and no call can leave its reporter out.** Both were writable and neither
  could be produced by the engine; both are refused now by the type.
- **The dehydrate side has one entry point.** Its contract is stated where a consumer reads it, and a test reaches it only
  through `dehydrateDecisions`.
- **The engine has a mutation score that a standing gate holds.** A mutant that survives in it is killed by a test, or is
  proven equivalent with a reason recorded and reviewed.
- **No export changed.** The names, their kinds and the import path from the package root are unchanged, the exported
  planners, plan types, emitters and constructors are package-private, and `@qadi/react` ships a patch changeset that says so.
- **No behaviour moved.** Every count, every report and every order is the one the previous arms produced, as the plan
  golden, written before the split and held byte for byte, shows.

## Alternatives considered

- **`Extract<HydrationEvent, { _tag: … }>` for each side.** Rejected: it derives each side by narrowing the full union, the
  widening shape the closed-union preference refuses, and a tag added to the full union would reach a side by default.
- **Keeping the all-tag constructor.** Rejected: it is a second way to build every event and lets a test build an event under
  no side.
- **`Rechecked` on the hydrate side.** Rejected: the hydrate planner would claim an event it never returns, and the counter
  would move at a different time than INV-QD-045 orders it.
- **One hooks type with all three slots required.** Rejected: the dehydrate side would have to pass a `dropped` and a
  `mismatch` it can never use.
- **A bare reporter argument.** Rejected: it loses the slot's name at the call site, where `leftOut`, `dropped` and `mismatch`
  read as the side.
- **Optional slots.** Rejected: that is the arrangement this decision removes.
- **One emitter generic over the side.** Rejected: it would need a type-level map from side to hooks to keep the wrong-side
  refusal, a second statement of what three plain signatures say.
- **A new module for the planners.** Rejected: they need the engine's private seed lookup and codec, so the module would
  export them.
- **Exporting the planners through the barrel, or adding an `exports` subpath.** Rejected: it weakens
  [ADR-QD-099](./099-entry-points-are-a-closed-list.md) and reopens ADR-QD-078's concern for consumers.
- **Testing only through the public functions.** Rejected: an event cannot be asserted as a value, which is the cost this
  decision removes.
- **A scan in a one-off check script only.** Rejected: it would hold at the close and erode after, which is the gap
  "private on purpose" closed. A standing house-style rule keeps the guarantee.
- **Asserting each plan row with `toStrictEqual(Side.Tag(…))`.** Rejected: the constructors change with the split, so the
  expected table could not be held byte for byte across it.
- **Keeping the internal dehydrate function with `dehydrateDecisions` as an alias.** Rejected: two names for one function.
- **Deleting the public name.** Rejected: a breaking change for nothing.
- **Leaving the engine unmeasured.** Rejected: the planners become the tested surface and would hold no score.
- **Listing `SeededQuestion.ts` as well.** Rejected: it widens the change into the seed precedence and puts known survivors
  into a standing gate.

## Amendment (2026-12-02, ADR-QD-225, CCR-QD-505)

**The plan is free of side effects as well as of counts and reports.** `planHydration(payload, subject)` takes no lookup and returns
the verified seeds as `[question, seed]` values beside its events; `hydrateWith` is where each planned seed is opened and held, in
plan order, before it emits ([ADR-QD-225](./225-the-hydration-planner-returns-seeds-it-does-not-plant-them.md)). The recording lookup that "Each property has one seam" names for the hydrate side
(`hydrateWith` with a recording lookup) is superseded, by the owner's answer to OA-1 of 2026-12-02: a seed's content is read from
the plan, and `hydrateWith` is driven through a real atom set. The recording double in the test support is deleted. The rejection
of a planner module in "Alternatives considered" stands, for the codec's sake: the planner still needs the module-private codec, so
a new module would have to export it. The seam rule, its budget and the plan golden's expected table are unchanged.

---

_Related: [ADR-QD-039](./039-a-seed-is-not-an-authority.md) · [ADR-QD-052](./052-hydration-is-counted-where-both-ends-can-see-it.md) · [ADR-QD-078](./078-a-seed-is-its-own-type-and-the-payload-is-versioned.md) · [ADR-QD-080](./080-a-gate-registry-belongs-to-its-atom-set.md) · [ADR-QD-099](./099-entry-points-are-a-closed-list.md) · [ADR-QD-155](./155-a-seeded-question-owns-its-computing-atom.md) · [ADR-QD-183](./183-hydration-drop-events-are-derived-from-their-buckets.md) · [ADR-QD-184](./184-developer-signal-reporters-are-resolved-through-one-table.md) · [ADR-QD-204](./204-named-barrels-and-visibility-only-files-folded-away.md) · BEH-QD-801 to BEH-QD-804 · INV-QD-431 and INV-QD-432_
