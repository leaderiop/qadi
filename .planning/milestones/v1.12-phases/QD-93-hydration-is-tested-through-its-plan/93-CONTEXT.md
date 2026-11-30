# Phase 93: Hydration is tested through its plan - Context

**Gathered:** 2026-11-27 (smart discuss, autonomous mode. Every decision below was decided autonomously on 2026-11-27
under the owner's standing instruction of 2026-11-22: "do not ask me, you are in the autonomous mode. always pick the
most complete and clean solutions not the simplest. we don't care about the complexity. Qadi should be very clean", and
under the wave's D6 in `.planning/phases/_WAVE17-CONTEXT.md`. Nothing here is Breaking: `dehydrateDecisions` and
`hydrateDecisions` keep their names, signatures, TSDoc contracts and output bytes, and every name this phase adds, splits
or deletes is package-private.)
**Status:** Ready for planning

<domain>
## Phase Boundary

Hydration has two pure planners. Each returns what a call produces and the events that call implies, and
`HydrationEvent.ts` turns those events into counts and reports. Today the planners are module-private, so no test reads
a plan. The tests instead read deltas of the default metric registry through the entry points, and a test cannot scope
that registry. Both planners and every hook are typed over one six-tag union with three optional hook slots, so an event
from the wrong side compiles, is counted and is never reported.

This phase does four things:
- It splits the events into one full closed union per side: dehydrate, hydrate and the re-check side that
  `SeededQuestion.ts` emits. Each side gets its own required hook slot, its own exhaustive projection and its own
  emitter, so an event from another side does not compile.
- It exports the two planners from `HydrationEngine.ts` as the package-private test surface. Tests assert a plan's
  events as values.
- It keeps the counter side in one conformance table per side, read as deltas of the default registry.
- It deletes the internal duplicate name `dehydrateWith`.

What a consumer sees does not change: the payload bytes, the seeds, the counts, the reports and their order.

Code read at HEAD `d4f9452b` (Phase 92 complete, on `arch-wave-17` off `main` at `866622ef`). Phase 92 touched no
`@qadi/react` file, so the line numbers below hold at the phase base. The phase base is the parent of the first Phase 93
commit.

- **The events.** `packages/react/src/HydrationEvent.ts` (225 lines).
  - Lines 52-74 import from `@qadi/core`, from `effect` and three types from `./DeveloperSignals.ts`
    (`HydrationDropReporter`, `HydrationMismatch`, `HydrationMismatchReporter`).
  - `DecisionEntry` is declared at 77-82. It is public, and the barrel names it at `index.ts:38`.
  - `PayloadRefusalReason` is at 94 and `EntryDropReason` at 104.
  - `HydrationEvent` (113-135) is one `Data.TaggedEnum` with six tags: `Dehydrated`, `LeftOut`, `PayloadRefused`,
    `EntriesDropped`, `Seeded` and `Rechecked`. Its constructor value is at 137.
  - `HydrationHooks` (148-152) is `{ leftOut?, dropped?, mismatch? }`, each slot `| undefined`.
  - The registry is `const registry = Context.empty()` (155), and `drop` is at 165-169.
  - `project` (183-222) is one hoisted `Match.type<HydrationEvent>().pipe(Match.tagsExhaustive(...))`. Each arm counts
    first and announces second:
    - `PayloadRefused` counts `Math.max(1, entries.length)`.
    - `Rechecked` moves `hydrationRechecksTotal`, returns early when `mismatch === undefined`, and otherwise moves
      `hydrationMismatchesTotal` and calls `hooks.mismatch?.(mismatch)`.
  - `emitHydration(event, hooks)` is at 225.
- **The engine.** `packages/react/src/HydrationEngine.ts` (776 lines).
  - The header (1-42) says at 4-7 "That is `dehydrateWith` and `hydrateWith`, then `dehydrateDecisions` and
    `hydrateDecisions` … Each direction is a module-private planner".
  - `emitAll(events, hooks)` (418-421) loops `emitHydration`.
  - The doc of `planDehydration` (423-436) holds the sentence this phase amends: "Private on purpose: were it exported, a
    second caller could build a payload that skipped the subject filter, its count or its report (ARCH-51, ADR-QD-078)".
  - `planDehydration(entries, includeTrace)` (437-475) returns an inline `{ readonly payload: DehydratedDecisions;
    readonly events: ReadonlyArray<HydrationEvent> }`.
  - `dehydrateWith` (477-501, exported, not in the barrel) plans, then `emitAll(plan.events, { leftOut:
    reporterFor(SIGNALS.DehydrationDropped, "dehydrateDecisions", options?.onDropped) })`.
  - `interface HydrationPlan { initialValues; events: ReadonlyArray<HydrationEvent> }` (587-591) is not exported.
  - `planHydration(seedFor, payload, subject)` (593-679) refuses through a local `refuse` (one `PayloadRefused`, reason
    from `PAYLOAD_REASONS`). It returns `{ initialValues: [], events: [] }` for an empty `subjectId: undefined` payload
    (627-631). Otherwise it buckets entry drops and appends `Seeded`.
  - `hydrateWith` (681-718, exported for `QadiAtoms.ts:335`) plans, then `emitAll(plan.events, { dropped: reporterFor(
    SIGNALS.HydrationDropped, "hydrateDecisions", options?.onDropped) })`.
  - `HydrationSeedLookup` (721) is exported.
  - `dehydrateDecisions` (727-740) is public. Its TSDoc is the consumer contract, and its body is
    `dehydrateWith(entries, options)`.
  - `hydrateDecisions` (742-776) is public and delegates to `atoms.hydrate`. `QadiAtoms.ts:333-340` closes over
    `hydrateWith` (ADR-QD-039/080, "earns its keep, do not reopen").
  - Still module-private: `dehydrateEntry` (411), the codec helpers, `VERDICTS`/`rowOf` and `PAYLOAD_PRODUCERS`/
    `PAYLOAD_REASONS`.
- **The re-check.** `packages/react/src/SeededQuestion.ts` (251 lines).
  - Line 37 imports the type `HydrationMismatchReporter`, and line 38 imports `{ HydrationEvent, emitHydration }`.
  - `report: HydrationMismatchReporter | undefined` is a field of the question's input (151).
  - Line 231 is `emitHydration(HydrationEvent.Rechecked({ mismatch }), { mismatch: report })`.
  - `AsyncResult` reads here are counted in `DECISION_READ_BUDGET` (2), and this phase adds none.
- **The buckets.** `packages/react/src/HydrationBuckets.ts` (63 lines). It holds `entryBuckets`, `dehydrationBuckets`
  and `dropEvents<R, T, E>`, which is generic in the event it builds. It is untouched, and its key order is INV-QD-386's
  emission order.
- **The resolver.** `DeveloperSignals.ts:503-507` `reporterFor(row, entry, supplied)` returns `contain(option,
  supplied)` or the row's default, or `undefined` for none. A thrown supplied reporter is therefore announced under the
  caller's option name, and a "required" slot is still `| undefined`.
- **Barrel and exports.** `packages/react/src/index.ts` names `dehydrateDecisions` and `hydrateDecisions` (and
  `DecisionEntry` from `./HydrationEvent.ts` at 38). It does not name `dehydrateWith`, `hydrateWith`, the planners,
  `HydrationEvent` or `HydrationHooks`. `packages/react/package.json` `exports` is `.` only (ADR-QD-099).
  `test/surface.test.ts:52` asserts the root's runtime keys exactly. `node scripts/check-api-surface.mjs` reads 943.
- **Tests.** There are 13 `Hydration*` files in `packages/react/test`: 10 `.test.ts(x)` and 3 `.tst.ts`, 4,445 lines.
  - Three import `dehydrateWith`:
    - `HydrationDropEvents.test.ts:37` (5 lines);
    - `HydrationEngine.test.ts:22` (11 lines);
    - `HydrationSeedFields.test.ts:29` (3 lines).
  - Two titles name it:
    - `HydrationDropEvents.test.ts:582` `describe("dehydrateWith reports each left-out entry once and in declared
      order")`;
    - `HydrationEngine.test.ts:60` `describe("dehydrateWith and hydrateWith: both directions through the engine
      (ARCH-51)")`.
  - `HydrationEvent.test.ts` (275 lines) is the per-arm table: it calls `emitHydration` directly and reads all five
    metrics through `valueUnsafe(Context.empty())`, including "counts before it announces" (254) and "an event with no
    hook still counts" (266). It is the main killer of `HydrationEvent.ts`'s mutants.
  - `HydrationCounts.test.ts` (566 lines) drives the public functions and reads deltas.
  - `HydrationDropEvents.test.ts` (596 lines) pins every drop event, its reporter calls, its count deltas and the
    in-reporter order ("its reason is already counted and what was seeded or written has not been yet") through
    `hydrateWith`/`dehydrateWith`. INV-QD-385 and INV-QD-386 quote its row titles.
  - `HydrationEngine.test.ts` holds the round trip, "a refused payload is always counted", "a throwing reporter changes
    nothing" (220-283, through `console.warn` and a literal `[qadi] the onDropped reporter you supplied threw …` line)
    and "dehydrate never throws".
  - `DeveloperSignalReporters.test.tsx:162` reads deltas too, and is untouched.
  - The BDD `features/features/hydration-counts/hydration-counts.steps.test.ts` imports only the public barrel. Its
    `hydrateWith` (187) is its own local `Effect.fn`, unrelated.
  - `METRIC_ID_LITERAL_BUDGET`'s hydration rows are in `packages/core/test/HydrationMetrics.test.ts` (5), and none are in
    react.
- **Stryker.** `stryker.react.mjs` mutates six files: `DecisionOutcome`, `QuestionBook`, `HydrationEvent`,
  `SweepScheduler`, `RegistryLease` and `RegistryOwner`. Its break threshold is 80, with `ignoreStatic: true` and
  `perTest`. `HydrationEngine.ts` and `SeededQuestion.ts` are unmeasured. Phase 42 (v1.4) measured both phase-locally
  (`42-mutation-after.json`): `HydrationEngine.ts` 1, and `SeededQuestion.ts` 57/62 with five base survivors in the seed
  precedence. `HydrationEngine.ts` has since grown, because `Hydration.ts` was folded into it in v1.11.
  `spec/process/definitions-of-done.md` row 22 and its paragraph at ≈241 still describe two files. They are stale.
- **Madge.** No file is created or deleted in `src`, and no import edge is added. `HydrationEvent.ts` keeps importing
  only types from `DeveloperSignals.ts`, which does not import it back. The research verdict is "acyclic by
  construction", and the phase still records `pnpm circular` after each code commit (WX-06).
- **Spec.**
  - `spec/decisions/078-*.md`: its 2026-11-08 amendment (ARCH-51) introduced `dehydrateWith` and "module-private"
    builders, and its 2026-11-26 note made the module part-public.
  - `spec/decisions/183-*.md` (the buckets) and `spec/decisions/052-*.md` (counted where both ends can see it; names
    `emitHydration`).
  - `spec/invariants.md`:
    - INV-QD-045 at 1929, whose Source names `dehydrateWith` and `emitHydration`;
    - INV-QD-385 at 4471, whose Enforcement quotes `HydrationDropEvents.test.ts` titles;
    - INV-QD-386 at 4483, the same;
    - also lines 804, 813 and 849.
  - `spec/behaviors/19-hydration.md`: BEH-QD-230, 231, 686 and 690, line 168 (`dehydrateWith`), and the ` ```ts `
    listing at 784 (`emitHydration`).
  - `spec/traceability.md` 371, 462 and 642.

</domain>

<decisions>
## Implementation Decisions

### Binding milestone decisions and run rules (carried from Waves 15-17 and Phase 92's lessons; not re-decided)
- **D-01: Branch, staging and hygiene.** Work only on `arch-wave-17`, on the main tree, one phase at a time.
  - No merge, push, tag, release, publish, `changeset version` or version-packages PR (WX-07).
  - Never run `git add -A` or `git add .`. Stage paths by name.
  - Never stage `.planning/config.json`, the root `README.md`, `.agents/`, `.codex/`, `.planning/state.json`, `assets/`,
    any `*.iter*.md`, or anything under `.planning/milestones/`.
  - Run every command from the repo root with `< /dev/null`.
  - Run vitest from the root with `--project react` (`--project devtools` only for the earlier checks' rows).
  - zsh's `grep` is aliased, so verify commands use `bash -c '…'` or `/usr/bin/grep`.
  - Variants and probes run only on scratch clones, never on the tree.
  - Leave no scratch file in the repository.
- **D-02: Reserved records only (WX-02).** Use ARCH-140, ADR-QD-206, CCR-QD-485, BEH-QD-801..805 and INV-QD-431..432.
  - Never run `node scripts/next-id.mjs`.
  - Name every unused reservation in the CCR-QD-485 row ("Unused: …"). If no new ADR were warranted the row would name
    ADR-QD-206 "Unused", but D-27 takes it.
  - Pass `--date <real edit date>` to `scripts/spec-revise.mjs`.
  - Make review-round spec fixes in place, within this phase's own unreleased revision, with no second bump.
- **D-03: Characterise first, see every check fail (WX-06).** Every behaviour or type change is preceded by a test written
  against the unchanged code: green there for preserved behaviour, RED for a change.
  - A test of a new seam that only fails to compile on the base is not RED evidence (PITFALLS X-1.2). Its evidence is a
    scratch variant that turns it red.
  - Every new test, pin, house-style rule and phase-check mode is seen failing once. The variant and the failing text are
    recorded in `93-RED-EVIDENCE.md`.
  - Every code commit records its `pnpm circular` verdict.
  - `pnpm check:pr < /dev/null` is green at the phase end (WX-01).
- **D-04: Commits and ids (WX-07).**
  - Every commit ends with exactly one trailer line, `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
    `gsd-tools query commit` writes none, so amend, then read `%(trailers)`.
  - No D-number, plan-local id, requirement id (`HPLAN-0\d`, `WX-0\d`), `93-\d{2}`, `QD-93` or "Phase 93" enters shipped
    source, a test title or a BDD scenario. A title names a property.
  - Existing record ids already in titles, such as "(ARCH-51)", are history and may stay.
- **D-05: Requirement marks.** Executors never mark a requirement complete. Requirements close at verification.
  - `phase.complete` also ticks the cross-cutting WX-01..07, which span Phases 92-99. The orchestrator resets them to
    Pending by hand in the same transition. Phase 92 needed this (79bffcd7).
  - Write requirement lines as explicit id lists, never ranges.
- **D-06: The earlier phases' checks (a ledger of tree-reading runs only).** v1.11 reached `main` as one squash commit
  (`bbd3a5c5`). So no `phase_base` of Phases 85-91 is an ancestor of this branch, and their history-reading modes cannot
  run. `93-earlier-checks.mjs` follows `92-earlier-checks.mjs`'s design: copied scripts in `<scratch>/earlier/pNN/`, the
  90/91 branch-pin rewrite in the copy only, and a ledger measured on a clone at Phase 93's `phase_base` with `fixed`,
  `reasons` and `computed` rows.
  - What it runs:
    - every run `92-earlier-checks.mjs` ledgers for Phases 85-91 (tree-reading modes, pinned checks, `--self-test`s);
    - Phase 92's own `92-check.mjs` modes that read only the tree, or Phase 92's base-to-tree diff restricted to its
      own paths. These are candidates to confirm on a clone: `golden-held`, `gatesfeed-body-held`, `shape`,
      `circular`, `barrel`, `pins`;
    - `92-check.mjs --self-test`, `92-mutation.mjs --self-test` and `92-earlier-checks.mjs --self-test`.
  - Phase 92's base `73dc1a62` is an ancestor, so its modes answer.
  - Dropped by name, with this reason: they would judge Phase 93's commits by Phase 92's rules, and `93-check.mjs`
    states those rules for this phase. The modes are `92-check.mjs`'s `base`, `commit`, `unchanged`, `trailers`,
    `scan-ids`, `scan-forbidden`, `changesets`, `rows`, `records --close` and `close`, plus every history mode
    `92-earlier-checks.mjs` already drops.
  - The planner greps every copied script for `HydrationEngine`, `HydrationEvent`, `SeededQuestion`,
    `packages/react/test`, `stryker.react`, `AGENTS.md` and `check-house-style`. 86's and 91's checks, pinned checks and
    mutation scripts read react hydration files. Every row a Phase 93 commit moves is a `computed` row keyed on that
    commit's exact subject, copied byte for byte from the subject table of `93-01-PLAN.md`. A prediction that fails when
    its commit lands is corrected by a reviewed edit, never widened.
  - Keep the local `arch-wave-16` branch. The pinned rows read objects only it reaches.
- **D-07: The record-note shapes, decided up front.**
  - An ADR gets a dated note that opens exactly `> **Note (YYYY-MM-DD, ADR-QD-206, CCR-QD-485).**`.
  - An INV or BEH restated in place gets a blockquote that opens exactly
    `> **Amended in CCR-QD-485 (ARCH-140, YYYY-MM-DD).**`.
  - These are Phase 92's two shapes. `93-check.mjs records` accepts only them, and the date must equal the `--date` that
    `spec-revise` was given.
  - Change history (old amendments, README CCR rows, the CHANGELOG mention of `dehydrateWith`) is never rewritten.
- **D-08: Records say where a rule is decided in the code (Phase 92 review WR-01).** Every Source, Enforcement or ADR
  sentence names the function, matcher or rule that decides the property, not the file where it is convenient to say it.
  - "A plan cannot be taken without its report" is decided by `dehydrateDecisions` and `hydrateWith`, each calling its
    planner and then its emitter. It is held by D-17's standing rule (in the package) and by ADR-QD-099's closed
    `exports` map plus the named barrel (outside it), not by the planners' visibility.
  - "An event of another side does not compile" is decided by each side's union and the type of its planner's and
    emitter's parameters.
- **D-09: Precise type claims (Phase 92 review WR-02).** Each claim states exactly what the type refuses.
  - The wrong-side refusals of D-12 are structural: the `_tag` literal or a required key differs, so they hold for every
    value of the type, not only for a fresh literal. The records say so.
  - No value of one side's union can carry another side's tag without `as`, and AGENTS.md §6 forbids `as` in source and
    tests. So no runtime row is owed for a forged event, and the ADR states that reasoning.
  - Any pin that compares an object literal with a type proves only that a fresh literal is refused, and is worded so.
- **D-10: Titles a later commit renames are tracked (Phase 92 review IN-01).** `93-ROWS.md` and `93-check.mjs rows` list
  every `describe`/`it`/`test` title at the phase base in every test file this phase edits or deletes. Each gets one fate:
  - `kept`;
  - `retargeted` (title identical, call changed);
  - `renamed` (old title to new);
  - `moved` (to `file :: title`);
  - `deleted`, with the reason and the test or type that now holds the property.

  The script compares title counts and fails on a base title with no fate. The two `dehydrateWith` titles are `renamed`
  rows in the commit that renames them, and every spec quote of a moved title is re-pointed in the records plan.

### Area 1: The three closed unions and their hooks (HPLAN-01)
- **D-11: One full closed union per side; the full union is their sum (HPLAN-01).** Decided autonomously. `HydrationEvent.ts`
  declares three `Data.TaggedEnum`s, each with its own constructor value of the same name:
  - `DehydrateEvent` = `Dehydrated | LeftOut`;
  - `HydrateEvent` = `PayloadRefused | EntriesDropped | Seeded`;
  - `RecheckEvent` = `Rechecked`.

  The fields of each tag are byte-identical to today's.
  - `HydrationEvent` becomes the type `DehydrateEvent | HydrateEvent | RecheckEvent`, the vocabulary name the spec
    speaks.
  - The all-tag constructor value `HydrationEvent` (137) is deleted, so an event can be built only through its own
    side's constructor.
  - Names follow the call that raises each side (`dehydrateDecisions`, `hydrateDecisions`, the re-check). The planner may
    rename only with a recorded reason.

  Rejected:
  - `Extract<HydrationEvent, { _tag: … }>` per side (ARCHITECTURE). It derives each side by narrowing the old union, the
    widening shape the owner's closed-union preference refuses (research disagreement 7, FEATURES anti-feature).
  - Keeping the all-tag constructor. It is a second way to build every event, and it lets a test build an event under
    no side.
  - Putting `Rechecked` in the hydrate side. `planHydration` would claim an event it never returns, and the counter
    would move at a different time (INV-QD-045 ordering).
- **D-12: Each side's emitter takes its own hooks, with one required slot (HPLAN-01).** Decided autonomously. `HydrationHooks` is
  deleted. Three interfaces replace it, each with exactly one required property (no `?:`), typed as today:
  - `DehydrateHooks { readonly leftOut: HydrationDropReporter<DecisionEntry, DehydrationDropReason> | undefined }`;
  - `HydrateHooks { readonly dropped: HydrationDropReporter<unknown> | undefined }`;
  - `RecheckHooks { readonly mismatch: HydrationMismatchReporter | undefined }`.

  A call that omits its slot does not compile. `| undefined` stays, because `reporterFor` answers `undefined` for "no
  reporter". That is why D-21's conformance rows pin that every announcing tag reaches its slot.

  Rejected:
  - One hooks type with all three slots required. The dehydrate side would have to pass a `dropped` and a `mismatch` it
    can never use.
  - A bare reporter argument. It loses the slot's name at the call site, where `leftOut`/`dropped`/`mismatch` reads as
    the side.
  - Keeping the optional slots (the status quo the phase removes).
- **D-13: One exhaustive projection and one emitter per side (HPLAN-01).** Decided autonomously. `project` becomes three module-scope
  `Match.type<Side>().pipe(Match.tagsExhaustive({...}))`, one per side. Each is exhaustive over its own union only, so no
  arm handles a foreign tag (AGENTS.md §5a's hoisted form; each arm returns a closure over the hooks, as today).
  - `drop` and the `registry` constant stay shared, module-scope and unchanged. Every arm's count rule and its
    count-then-announce order are byte-identical in substance to today's arm for that tag.
  - The emitters, exported from `HydrationEvent.ts` (not the barrel):
    - `emitDehydrate(events: ReadonlyArray<DehydrateEvent>, hooks: DehydrateHooks): void`;
    - `emitHydrate(events: ReadonlyArray<HydrateEvent>, hooks: HydrateHooks): void`;
    - `emitRecheck(event: RecheckEvent, hooks: RecheckHooks): void`.
  - The two plan-side emitters loop in order. So "a plan is emitted after it is built, in order" is stated once per side
    in the measured file. The engine's `emitAll` and `emitHydration` are deleted.
  - `SeededQuestion.ts:231` becomes `emitRecheck(RecheckEvent.Rechecked({ mismatch }), { mismatch: report })`. Its
    import line changes, and nothing else in that file does. No `AsyncResult` read is added (`DECISION_READ_BUDGET`
    stays 2).
  - The header doc of `HydrationEvent.ts` is rewritten to state the three sides and their emitters. Its
    `Context.empty()` paragraphs stay word for word.

  Rejected: one emitter generic over the side. It would need a type-level map from side to hooks to keep the
  wrong-side refusal, which is a second statement of what three plain signatures already say.
- **D-14: The type pins (HPLAN-01, both tstyche passes).** A new `packages/react/test/HydrationEvent.tst.ts` beside its
  subject. It uses only `toBe`, `toBeAssignableTo` and `not.toBeAssignableTo`, never a callable pin, so it adds no
  `NOT_CALLABLE_PIN_BUDGET` row. Every negative has a positive twin with the same subject form, the house discipline even
  where `[not-callable-control]` does not reach. The pins:
  - (1) Each side's tag set, written out: `expect<DehydrateEvent["_tag"]>().type.toBe<"Dehydrated" | "LeftOut">()`, and
    the same for the hydrate side (three tags) and the re-check side (one).
  - (2) `expect<HydrationEvent>().type.toBe<DehydrateEvent | HydrateEvent | RecheckEvent>()`.
  - (3) Every foreign member is refused by every side, each with a positive twin of an own member:
    - `LeftOut` and `Dehydrated` are not `HydrateEvent` or `RecheckEvent`;
    - each hydrate tag is not `DehydrateEvent` or `RecheckEvent`;
    - `Rechecked` is not `DehydrateEvent` or `HydrateEvent`.

    The last is the "a hydrate-side set must not claim `Rechecked`" constraint.
  - (4) The planners' event types:
    - `ReturnType<typeof planDehydration>["events"]` is `ReadonlyArray<DehydrateEvent>`;
    - `ReturnType<typeof planHydration>["events"]` is `ReadonlyArray<HydrateEvent>`;
    - `ReadonlyArray<RecheckEvent>` is not assignable to either emitter's first parameter, with its own side's array as
      the twin.
  - (5) Hooks:
    - `keyof DehydrateHooks` is `"leftOut"` (and likewise for the other two);
    - a type with no slot (`Record<never, never>`) is not assignable to each hooks type;
    - `{ readonly leftOut: undefined }` (and so on) is, as the twin.

  Each negative is seen failing once on a scratch variant: widen one side's union by a foreign tag, make one slot
  optional, or type a planner's events over the full union. Record it. `pnpm test:tstyche` runs the file under both
  passes, and `tstyche --listFiles` must select it.

### Area 2: The planners as the package-private test surface (HPLAN-02)
- **D-15: Export the planners in place, with named plan types (HPLAN-02).** Decided autonomously. `planDehydration` and
  `planHydration` gain `export` in `HydrationEngine.ts`, in place.
  - `planDehydration`'s inline return type becomes an exported `interface DehydrationPlan { readonly payload:
    DehydratedDecisions; readonly events: ReadonlyArray<DehydrateEvent> }`, declared beside `HydrationPlan`.
  - `HydrationPlan` is exported, with `events: ReadonlyArray<HydrateEvent>`.
  - `.d.ts` emission must be able to name both (TS4060). Neither is in the barrel.
  - The plan types are named for their planners (noun) and the events for their calls (verb). Both names are kept as
    the roadmap states the shapes.
  - Everything else stays module-private and unexported: `dehydrateEntry`, the codec, `VERDICTS`, `rowOf`,
    `PAYLOAD_PRODUCERS`/`PAYLOAD_REASONS` and the bucket calls. So "a payload cannot be built from unfiltered entries"
    still holds: the only exported builder, `planDehydration`, filters.

  Rejected:
  - A new `HydrationPlan.ts` module. It needs the engine-private `HydrationSeedLookup` and the codec, so it would export
    them.
  - Exporting through the barrel or adding an `exports` subpath. That weakens ADR-QD-099 and reopens ADR-QD-078's concern
    for consumers.
  - Testing only through the public functions. Events could not be asserted as values.
- **D-16: The first code commit is the export alone (HPLAN-02).** That commit changes `HydrationEngine.ts` by adding `export` on the
  two planner declarations, naming `DehydrationPlan` from the old inline type, and exporting `HydrationPlan`. Event types
  are still the full union there. `93-check.mjs export-only` checks that the diff of that commit is exactly those lines.
  The characterisation of D-19 lands on top of it, green against byte-identical planner bodies.
- **D-17: A standing house-style rule, not a phase-script scan: `HYDRATION_SEAM_BUDGET` (HPLAN-02, WX-04).** Decided autonomously.
  `scripts/check-house-style.mjs` gains a budget, checked in both directions like `UNTRUSTED_DECODE_BUDGET`.
  - **What it counts.** In `packages/*/src`, with comments and strings blanked, it counts the identifiers
    `planDehydration`, `planHydration`, `emitDehydrate`, `emitHydrate` and `emitRecheck` per file. Only the listed files
    may have any, at their exact counts.
  - **The listed files.** `HydrationEngine.ts` (the two planner declarations, their one call each in
    `dehydrateDecisions`/`hydrateWith`, and its emitter imports and calls), `HydrationEvent.ts` (the three emitter
    declarations) and `SeededQuestion.ts` (`emitRecheck`'s import and call). The planner computes the counts.
  - **The checks.** `[hydration-seam]` for the count, `[hydration-seam-names]` (each file's tokens belong to the named
    declarations or functions, with a `_NAMES` rename guard), and `[hydration-seam-table]` (an AGENTS.md table checked
    against the budget).
  - **AGENTS.md.** §13 (React) gains a bullet, "The hydration seam has one caller per side", and its table, beside
    `DECISION_READ_BUDGET`'s rule.
  - **Header.** The header comment of `check-house-style.mjs` that counts the budgets is updated.
  - **When it lands.** In the export commit's successor, before any later caller could appear, counting the planners
    and `emitHydration` as they then stand. The narrowing commit (D-13) swaps `emitHydration` for the three emitter
    names and updates the counts and the table in that same commit (WX-04). No commit leaves an exported planner
    unguarded past the next one.
  - **Scope.** Test scope is exempt, because tests call the planners on purpose.
  - **Seen failing.** A scratch clone gives `QadiAtoms.ts` a second planner call, and the failing text is recorded.

  Rejected: a scan in `93-check.mjs` only. It holds at the phase close and erodes after, which is the gap ADR-QD-078's
  "private on purpose" closed. A standing rule is the amendment that keeps that guarantee and does not weaken it.
- **D-18: The doc comments say where the guarantee lives (D-08) (HPLAN-02).**
  - The engine header (4-7) states that each direction is a package-private, exported, pure planner and that the entry
    points are its only callers.
  - `planDehydration`'s doc replaces "Private on purpose …" with three statements:
    - a plan is pure and writes nothing;
    - `dehydrateDecisions` is its one caller in the package (the house-style rule);
    - consumers cannot reach it (ADR-QD-099).
  - `planHydration`'s "Private, like …" gets the same treatment.

### Area 3: Tests through the plan, and the counter side kept (HPLAN-03)
- **D-19: `HydrationPlan.test.ts`: every planner exit as a value, a characterisation held byte for byte (HPLAN-03, WX-06).** Decided
  autonomously. A new `packages/react/test/HydrationPlan.test.ts` calls only `planDehydration` and `planHydration`. It
  uses no registry and no reporter, and it is green against the unchanged planner bodies (D-16).
  - **Coverage.** One table row per exit, each with a literal expected value (never re-derived; PITFALLS X-1.3).
    - Dehydrate side:
      - empty input (subject `undefined`, no left-out events, `Dehydrated 0`);
      - all written;
      - `ForeignSubject` alone;
      - `UnencodablePolicy` alone (the three unencodable policies of `HydrationEngine.test.ts`);
      - both reasons in both input orders;
      - foreign and unencodable together (`ForeignSubject`);
      - `includeTrace` on and off.
    - Hydrate side:
      - each payload refusal (not an envelope, too deep, an unsupported version, no version, another subject with and
        without entries, `subjectId: undefined` with entries);
      - the silent empty payload (`events: []`);
      - each entry reason alone;
      - every ordered pair in both input orders;
      - the triple beside a good entry;
      - the disagreeing disclosed trace (`MalformedEntry`);
      - seeded counts;
      - "each call collects into its own buckets".
  - **One serializer.** It reports what it sees and decides nothing:
    - the payload (the subject and, per entry, its index into the input) or the seeds (each held decision, captured
      by a recording `HydrationSeedLookup`);
    - each event as its tag and every field. Entries are listed by their index into the input and checked by identity
      (`toBe`), because a refused payload hands back the caller's own objects.
    - It also asserts each event's key set is exactly its tag's, so a field added to an event fails the row instead of
      going unseen.
  - **Byte-held.** The expected table is byte-identical from its birth commit to the close (`93-check.mjs
    plan-golden-held`). Only the serializer, the imports and the adapter lines may change, for example when the
    constructors become per side.
  - **Titles.** Rows carried over from `HydrationDropEvents.test.ts` keep their titles verbatim where they still
    describe a plan ("a malformed entry alone is one MalformedEntry event", …). INV-QD-385 and INV-QD-386 then re-point
    by file, not by wording.

  Rejected: asserting `toStrictEqual(SideEvent.Tag(...))` directly. The constructors change mid-phase, so the expected
  table could not be held byte for byte across D-13.
- **D-20: Each test property lives at one seam (HPLAN-03).** Decided autonomously. The rule the rows ledger (D-10) applies to every
  row of the touched files:
  - What a call implies (payload, seeds, events, their order) is asserted on the plan (D-19).
  - What one event counts and says is asserted per arm in `HydrationEvent.test.ts`. It keeps every row, title and
    expected delta; only its calls retarget to the per-side constructors and emitters. A hook-less call passes the slot
    as `undefined`. Its fate is `retargeted`, so it stays intact as the roadmap requires and keeps killing
    `HydrationEvent.ts`'s mutants.
  - How a side is wired is asserted in that side's conformance table (D-21): emitted after the whole plan, in order,
    counted before announced, a supplied reporter replacing the default, and a throwing reporter contained.
  - Public behaviour end to end stays where it is, untouched except for an import: `HydrationCounts.test.ts`,
    `Hydration.test.ts`, `HydrationPayload.test.ts`, `HydrationRender.test.tsx`, `Hydration.lifetime.test.ts`,
    `DeveloperSignalReporters.test.tsx` and the BDD feature.

  Applied:
  - `HydrationDropEvents.test.ts` is deleted once every row has its destination. Its event rows are `moved` to
    `HydrationPlan.test.ts`. Its count deltas and in-reporter order rows are `moved` to the conformance tables or
    `deleted` with the plan row plus the arm row that now jointly hold them. Its header's "a test cannot scope" cost is
    the one removed.
  - `HydrationEngine.test.ts` retargets to `dehydrateDecisions`:
    - its round-trip and `includeTrace` rows stay (`retargeted`, and the describe `renamed` to name `dehydrateDecisions`
      and `hydrateWith`);
    - its "refused payload is always counted" and "throwing reporter" rows are `moved` to the conformance tables;
    - its "never throws" rows stay, with any count part `moved`.
  - `HydrationSeedFields.test.ts` retargets its three `dehydrateWith` lines to the public `dehydrateDecisions`, because
    the byte pin is about the public output. Its fate is `retargeted`.
- **D-21: One conformance table per side, through the real entry point, reading default-registry deltas (HPLAN-03, WX-06).** Decided
  autonomously. A new `packages/react/test/HydrationConformance.test.ts` has three `describe` blocks, one per side.
  - **The tables.** Each table is a record typed over its side's tags (`{ readonly [T in DehydrateEvent["_tag"]]: … }`),
    so a new tag does not compile until it has a row. It is the test's own literal table, not the code's (PITFALLS
    93-B's warning is about iterating the code under test).
  - **What a row does.** It drives the side's real entry point: `dehydrateDecisions` for dehydrate; `hydrateWith` with a
    recording lookup for hydrate; a seeded question read through a real atom set with `onHydrationMismatch` for
    re-check. The row then:
    1. asserts, as a precondition, that the planner's events for that input are exactly the expected value (through
       D-19's serializer), which ties the row to its tag (the re-check side has no plan, and asserts its event through
       a recording hook instead);
    2. asserts the literal deltas of all five metrics;
    3. asserts the exact hook calls: every announcing tag (`LeftOut`, `PayloadRefused`, `EntriesDropped`, `Rechecked`
       with a mismatch) reaches its slot once with the exact argument, including `wholePayload`, and every silent one
       (`Dehydrated`, `Seeded`, an agreeing `Rechecked`) calls nothing.
  - **Count rules.** A tag whose arm has more than one count rule gets one row per rule: `PayloadRefused` with zero, one
    and many entries (`Math.max(1, …)`), and `Rechecked` agreeing, disagreeing and failed.
  - **Two more rows per side:**
    - **Emission order, "counted before announced".** A multi-event plan. Inside each reporter call, that call's
      reason and every earlier one are already counted, and `Seeded`/`Dehydrated` is not yet. For re-check: inside
      `mismatch`, both re-check counters have already moved.
    - **A throwing reporter.** The supplied reporter throws. The result, the seeds and every count are unchanged, and
      the containment line is announced under the caller's option name (the `console.warn` spy mechanism of
      `HydrationEngine.test.ts:233-245`).
  - **How counts are read.** Through the `@qadi/core` exports with `valueUnsafe(Context.empty())`, as
    `HydrationEvent.test.ts` does.
    - Never a fresh `MetricRegistry`. An off-fiber write ignores it.
    - Never a metric declaration or an id literal (`[metric-declaration]`, `METRIC_ID_LITERAL_BUDGET` unchanged).
    - No `it.concurrent`.
  - **Base first.** The tables land on top of D-16's export and are green there, before any narrowing.
  - **Seen failing.** Each row is seen failing once on a scratch variant, and the variant is recorded:
    - drop one `updateUnsafe` (in `Seeded`, and in `Rechecked`'s second counter);
    - swap `Math.max(1, entries.length)` for `entries.length`;
    - announce before counting, in one arm per side;
    - have one announcing arm call nothing (the "reaches its slot" rows);
    - reverse a plan-side emitter's loop (the order rows);
    - return the supplied reporter unwrapped from `reporterFor` (the throwing rows).

### Area 4: The duplicate name (HPLAN-04)
- **D-22: `dehydrateWith` is deleted and `dehydrateDecisions` takes its body and contract (HPLAN-04).** `dehydrateDecisions` becomes
  the planner call plus `emitDehydrate(plan.events, { leftOut: reporterFor(SIGNALS.DehydrationDropped,
  "dehydrateDecisions", options?.onDropped) })`. The `"dehydrateDecisions"` entry string stays.
  - Its TSDoc keeps the public contract word for word.
  - The contract sentences that lived only on `dehydrateWith` move into it: the subject filter and envelope ownership,
    and the counts going to the default registry and the default warning through `HydrationEvent.ts` after the payload
    is built.
  - `hydrateWith` stays distinct from `hydrateDecisions` (ADR-QD-039/080) and gets `emitHydrate`. Its doc's "the mirror
    of" link points at `dehydrateDecisions`.
  - Unchanged and pinned: the surface list (`surface.test.ts`), `Hydration.tst.ts`'s "dehydrateDecisions' signature and
    options are pinned", `DeveloperSignals.tst.ts`, `spec/overview.md`, api-surface 943, and
    `node scripts/surface-diff.mjs` snapshot at the base and compare at the close.
  - `packages/react/CHANGELOG.md`'s mention is history and stays.

  Rejected:
  - Keeping `dehydrateWith` with `dehydrateDecisions` as an alias. That is two names for one function.
  - Deleting the public name. That is Breaking, for nothing.

### Area 5: Stryker, coverage and records (HPLAN-05, WX-02, WX-03, WX-05)
- **D-23: `HydrationEngine.ts` joins `stryker.react.mjs`; `SeededQuestion.ts` does not (HPLAN-05, WX-05).** Decided autonomously.
  - Once the planners are the asserted surface, the engine is decision logic ("which entry is trusted"). That is what
    the config's own header says belongs in scope ("mutate what decides"). Leaving it unmeasured would make "no score
    fell" vacuous for the phase's main file.
  - The `mutate` list gains `packages/react/src/HydrationEngine.ts`. The header names it and why, and lists its covering
    tests (`HydrationPlan.test.ts`, `HydrationConformance.test.ts`, `HydrationEngine.test.ts`, `HydrationPayload.test.ts`).
  - `spec/process/definitions-of-done.md` row 22's description and its ≈241 paragraph are corrected through
    `spec-revise` to name the config's real file list. Both are stale since ADR-QD-195/199. The command and the 80% break
    are unchanged (gate 11).
  - Whatever survives in `HydrationEngine.ts` at the close is killed by a test. A mutant is left only when proven
    equivalent, with a reason recorded in `93-mutation.mjs`'s allowance list and reviewed. Module-scope tables
    (`VERDICTS`, `PAYLOAD_PRODUCERS`, `PAYLOAD_REASONS`) are hidden by `ignoreStatic` and stated as unmeasured.
  - One full `pnpm exec stryker run stryker.react.mjs` at the close shows the config still meets its 80 break, because
    mutation is not in `check:pr`.
  - `SeededQuestion.ts` stays out, for a stated reason. Its five base survivors are in the seed precedence (ADR-QD-155),
    outside this phase, and adding it would put known survivors into a standing gate. It is measured phase-locally at
    the base and the close, and must not fall.

  Rejected:
  - Leaving the engine unmeasured. The planners become the tested surface yet hold no score.
  - Adding both files. That widens the phase into the seed precedence.
- **D-24: Mutation, WX-05.** `93-mutation.mjs` is copied from `92-mutation.mjs` (base and close, the removed-mutant rule,
  the allowance lists, `--self-test`).
  - `93-mutation-base.json` is taken on the phase base, on a quiet host:
    `pnpm exec stryker run stryker.react.mjs --mutate packages/react/src/HydrationEngine.ts,packages/react/src/HydrationEvent.ts,packages/react/src/SeededQuestion.ts`.
  - The close re-takes `93-mutation-close.json` with the same invocation.
  - `HydrationEvent.ts` and `SeededQuestion.ts` must not fall. `HydrationEngine.ts` must not fall, and must close per
    D-23.
  - A drop is closed with a test, never re-baselined.
  - No `src` file is created or deleted, so there is no `RENAMED` map. `dehydrateWith`'s mutants vanish under the
    removed-mutant rule.
  - The three projections' arms run per call and are measured. Their module-scope `Match.type` construction is static
    and is hidden by `ignoreStatic`.
- **D-25: Coverage (WX-05).** `93-coverage-base.json` and `93-coverage-close.json` hold the react total (at least 90) and the
  per-file figures of `HydrationEngine.ts`, `HydrationEvent.ts` and `SeededQuestion.ts`. Nothing falls.
- **D-26: Surface and changeset (WX-03).** No public name is added, removed or retyped.
  - `spec/overview.md` is unchanged.
  - `packages/react/src/index.ts` is byte-identical to the base (`93-check.mjs unchanged`).
  - api-surface stays at 943, and `surface-diff` compare is clean.
  - Gate 14 is unchanged.
  - One `.changeset/*.md`: `"@qadi/react": patch`, reading "No export changes." (the wave policy and Phase 92's
    precedent).
- **D-27: ADR-QD-206 new; ADR-QD-078 amended; ADR-QD-183's buckets kept (HPLAN-05, WX-02).** Decided autonomously. ADR-QD-206 ("Hydration is
  tested through its plan"; Document ID 206, gate 10; an `index.yaml` row) records:
  - D-11 to D-13, with the rejected options;
  - the planners exported package-private (D-15), and why ADR-QD-078's "private so a second caller can't skip the
    report" is amended and not weakened (D-17's standing rule plus ADR-QD-099, per D-08);
  - D-09's reasoning on forged events;
  - the test seams of D-19 to D-21;
  - D-22;
  - the Stryker decision of D-23.

  The amendments and notes:
  - ADR-QD-078 gets a dated note (D-07 shape) where its 2026-11-08 amendment names `dehydrateWith` and the module-private
    builders, with its `index.yaml` status line appended.
  - ADR-QD-183 gets a note only if its text names the single event union the planners return. Its buckets, the
    `dropEvents` derivation and the `PAYLOAD_PRODUCERS`/`PAYLOAD_REASONS` rows are kept as they are.
  - ADR-QD-052 gets a note where it names `emitHydration`.
  - Any other record naming `emitHydration`, `HydrationHooks`, `dehydrateWith` or a six-tag `HydrationEvent` value gets
    a note (the planner greps `spec/`, for example `140-*.md`).

  Rejected: amending ADR-QD-078 alone. The three-side split and the test surface are a new decision a reader should find
  by its own number.
- **D-28: INV, BEH, traceability and fences (HPLAN-05, WX-02).**
  - **Restated in place (D-07 shape).**
    - INV-QD-045: its Source names the entry points, the planners, and the three emitters as the only writers.
    - INV-QD-385 and INV-QD-386: their Enforcement re-points the `HydrationDropEvents.test.ts` titles to
      `HydrationPlan.test.ts`, and their Source keeps the planners.
    - INV-QD-251 if it names `emitHydration`.
    - The other `dehydrateWith`/`emitHydration` mentions in `invariants.md` (804, 813, 849, 1938-1941).
    - BEH-QD-230, BEH-QD-231 (including the ` ```ts ` listing at 784), BEH-QD-686 and BEH-QD-690, and
      `19-hydration.md:168`, wherever they name a deleted symbol or file.
  - **Reserved ids, for new statements only.** Suggested allocation; the planner allocates, and every unused id is named
    in CCR-QD-485:
    - BEH-QD-801: each side's events form their own closed union, and an event of another side does not compile at that
      side's planner or emitter;
    - BEH-QD-802: each side's emitter takes its one reporter slot as a required field, and every announcing tag reaches
      it;
    - BEH-QD-803: a plan holds a call's whole outcome and writes nothing;
    - BEH-QD-804: `dehydrateDecisions` is the one dehydrate entry point;
    - BEH-QD-805: only if a side's conformance states something BEH-QD-230/231/686/690 do not;
    - INV-QD-431: no event is counted or announced on a side it does not belong to;
    - INV-QD-432: only the hydration engine calls the planners, and only each side's entry point calls its emitter,
      in package source (D-17), so no in-package caller takes a plan's payload or seeds without its events.
  - **Traceability.** `spec/traceability.md` maps:
    - `HydrationPlan.test.ts`, `HydrationConformance.test.ts` and `HydrationEvent.tst.ts` to their BEH and INV entries;
    - the house-style rule to INV-QD-432;
    - rows 371, 462 and 642 re-pointed off `dehydrateWith` and `HydrationDropEvents.test.ts`.
  - **README.** The `spec/README.md` CCR-QD-485 row says "changeset: patch, No export changes" and names the unused
    reservations.
  - **Fences.** Every ` ```typescript `/` ```tsx ` fence in `spec/` naming a deleted symbol is updated in the same plan,
    with `check-doc-examples.mjs` green.
  - One `spec-revise` pass per document.

### Area 6: The phase check
- **D-29: `93-check.mjs`, the Phase 92 pattern adapted; a `--self-test`; every kept mode seen failing once (WX-01, WX-06, WX-07).** The modes
  (the planner may trim; each kept one plants its defect class in the self-test):
  - `base`, `commit`, `unchanged`, `trailers`, `scratch`, `scratch-clean`, `variant` and `seen-failing` (vitest
    `--project react`; `.tst.ts` titles parsed);
  - `scan-ids` (D-04);
  - `scan-forbidden`: WX-04's list on the added lines, with every budget change paired with its AGENTS.md table in one
    commit;
  - `export-only` (D-16);
  - `plan-golden-held` (D-19);
  - `shape`, checked in `packages/react/src`:
    - no `dehydrateWith`, `emitHydration`, `emitAll` or `HydrationHooks`;
    - no value `HydrationEvent` (type only);
    - exactly three module-scope `Match.type<…Event>()` in `HydrationEvent.ts` and none over the full union;
    - no `?:` in the three hooks interfaces;
    - the two planners exported from `HydrationEngine.ts` and named nowhere in `index.ts`;
    - `SeededQuestion.ts` calls `emitRecheck` once and its diff touches only the import line and line 231;
    - `QadiAtoms.ts`'s `hydrateWith` call unchanged;
    - the BDD hydration-counts files import only `@qadi/react`'s root;
  - `seam`: the `HYDRATION_SEAM_BUDGET` rule present, with its AGENTS.md row, and passing;
  - `circular`;
  - `barrel`: `index.ts` byte-identical, `surface-diff` compare clean, and api-surface at 943;
  - `stryker`: `HydrationEngine.ts` in `stryker.react.mjs`'s `mutate` list, and `SeededQuestion.ts` not;
  - `rows` (D-10);
  - `changesets` (exactly D-26's since the base);
  - `records [--close]` (D-07's two shapes, D-27/D-28's ids, the unused ids named);
  - `close`.

  Line ranges are always taken from `git diff <phase_base>`, never from absolute numbers (PITFALLS X-8).

### Claude's Discretion
- The plan count and wave split, within this order:
  1. Baselines: phase_base, mutation and coverage bases, surface snapshot, and the title inventory of the touched test
     files.
  2. `93-check.mjs` with its self-test.
  3. `93-earlier-checks.mjs`, its ledger and the planted-clone rehearsal.
  4. The export-only commit (D-16) and `HydrationPlan.test.ts` (D-19), green.
  5. The house-style rule (D-17), seen failing.
  6. The conformance tables (D-21), green and each seen failing.
  7. The narrowing (D-11 to D-14, with the rule's update), its pins seen failing.
  8. Deleting `dehydrateWith` with the retargets and the `HydrationDropEvents.test.ts` retirement (D-20, D-22).
  9. The Stryker config (D-23).
  10. Records (D-27, D-28).
  11. The close: mutation, coverage, the full react Stryker run and `pnpm check:pr`.

  Each code commit leaves `--project react` tests and `pnpm circular` green.
- The serializer's and the recording lookup's names and their exact output form, within D-19's rule (every field
  reported; entries by input index and identity; key sets checked).
- Whether the shared serializer lives in a small test-only helper module under `packages/react/test/` or in each file.
  It must not be imported by `src`.
- BEH/INV allocation within D-28, and the exact title wording, within D-04.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Scope and requirements
- `.planning/ROADMAP.md`, "Phase 93": the goal, the five success criteria and the planning notes (the constraints that
  are findings).
- `.planning/REQUIREMENTS.md`: HPLAN-01..05 and WX-01..07.
- `.planning/phases/_WAVE17-CONTEXT.md`: the decisions D1-D6, the reserved numbering and the Phase 93 evidence. The
  evidence's `{ value, events }`, "≈493/≈714" and "four test files" are corrected by SUMMARY's corrections 3-8.
- `.planning/phases/_SHARED-CONTEXT.md`: the house rules, verify-command hygiene and the XC-05 mutation procedure.
- `.planning/phases/QD-92-the-gates-join-reads-the-feed-s-closed-unions/92-CONTEXT.md` and its `92-check.mjs`,
  `92-earlier-checks.mjs`, `92-mutation.mjs`, `92-ROWS.md`, `92-RED-EVIDENCE.md` and `92-REVIEW-DISPOSITION.md`: the
  pattern this phase copies, and the WR-01/WR-02/IN-01 lessons of D-08 to D-10.

### Research
- `.planning/research/SUMMARY.md`: "Phase 93", the "Madge verdicts" row for 93, "Stryker coverage per touched file",
  "Where the researchers disagree" rows 6-8, and "Corrections to _WAVE17-CONTEXT.md" items 3-8.
- `.planning/research/PITFALLS.md`: 93-A, 93-B, 93-C, X-1 (items 2-4), X-3 (`METRIC_ID_LITERAL_BUDGET`,
  `DECISION_READ_BUDGET`, named barrel), X-4, X-5 and X-8.
- `.planning/research/ARCHITECTURE.md`: "Phase 93" (build order, "do not move to a new `HydrationPlan.ts`").
- `.planning/research/FEATURES.md`: "Phase 93" (preserve list, anti-features).
- `.planning/research/STACK.md`: "Phase 93" (registry facts, tstyche on TS 6.0.3, unmeasured files).

### Spec
- `spec/decisions/078-a-seed-is-its-own-type-and-the-payload-is-versioned.md` (the 2026-11-08 ARCH-51 amendment, and
  the 2026-11-26 note).
- `spec/decisions/183-hydration-drop-events-are-derived-from-their-buckets.md`,
  `spec/decisions/052-hydration-is-counted-where-both-ends-can-see-it.md`, `spec/decisions/099-entry-points-are-a-closed-list.md`,
  `spec/decisions/039-a-seed-is-not-an-authority.md`, `spec/decisions/080-a-gate-registry-belongs-to-its-atom-set.md`
  and `spec/decisions/175-a-negative-type-pin-can-fail.md`.
- `spec/decisions/205-the-gates-join-reads-the-feeds-closed-unions.md`: the format of a new ADR in this wave.
- `spec/invariants.md`: INV-QD-045, INV-QD-251, INV-QD-385 and INV-QD-386 (and INV-QD-429/430 as the shape of a precise
  type claim).
- `spec/behaviors/19-hydration.md`: BEH-QD-230, 231, 686, 690 and 792.
- `spec/traceability.md` rows 371, 462 and 642, and `spec/process/definitions-of-done.md` row 22.
- `AGENTS.md`: §5a (hoisted `Match`), §6 (`NOT_CALLABLE_PIN_BUDGET`, `METRIC_ID_LITERAL_BUDGET`, test-scope budgets),
  §7a (`UNTRUSTED_DECODE_BUDGET`, the model for D-17), §9 (named barrels, ADR-QD-099), §11-§12 (spec is normative;
  compiled fences) and §13 (React; `DECISION_READ_BUDGET`, where D-17's bullet goes).

### Code
- `packages/react/src/HydrationEvent.ts`, `HydrationEngine.ts`, `SeededQuestion.ts`, `HydrationBuckets.ts` (read
  only), `DeveloperSignals.ts` (`reporterFor`, `contain`; read only), `QadiAtoms.ts:333-340` (read only) and
  `index.ts` (read only).
- `packages/react/test/HydrationEvent.test.ts`, `HydrationDropEvents.test.ts`, `HydrationEngine.test.ts`,
  `HydrationSeedFields.test.ts`, `HydrationCounts.test.ts`, `Hydration.tst.ts`, `HydrationBuckets.tst.ts`,
  `surface.test.ts` and `DeveloperSignalReporters.test.tsx`.
- `features/features/hydration-counts/`.
- `scripts/check-house-style.mjs` (`UNTRUSTED_DECODE_BUDGET` and its `_NAMES`/table checks at ≈657-690 and ≈1757-1815,
  `DECISION_READ_BUDGET`), `scripts/surface-diff.mjs`, `scripts/check-api-surface.mjs`, `scripts/run-tstyche.mjs` and
  `stryker.react.mjs`.
- `.planning/milestones/v1.4-phases/QD-42-a-seeded-question-builds-its-own-computing-atom/42-mutation-*.json`: the
  phase-local measurement of the engine and the seeded question.

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `HydrationEvent.test.ts`'s `snapshot`/`moved` delta harness over `valueUnsafe(Context.empty())`. The conformance tables
  reuse its reading, not a fresh registry.
- `HydrationEngine.test.ts:225-245`: `boom`, the `said` `console.warn` spy and the literal containment line. The
  throwing-reporter rows reuse that mechanism.
- `HydrationDropEvents.test.ts`'s payload builders (`good`, `malformed`, `undecodable`, `tooDeep`, `disagreeing`,
  `nested`, `deepPolicy`) and its pair/triple order rows. They are the source of `HydrationPlan.test.ts`'s rows.
- `dropEvents<R, T, E>` (`HydrationBuckets.ts:57`) is generic in the event. Per-side constructors slot in with no change
  there.
- `UNTRUSTED_DECODE_BUDGET` with its `_NAMES` rename guard and `[…-table]` check: the exact machinery D-17 copies.
- `92-check.mjs`, `92-earlier-checks.mjs` and `92-mutation.mjs`: copied and adapted, with their directories found by
  prefix.

### Established Patterns
- `Data.taggedEnum` unions with a same-named constructor value, and hoisted `Match.type(...).pipe(Match.tagsExhaustive)`
  projections returning closures (today's `project`).
- Hooks as already-resolved reporters, `reporterFor(...)` or `undefined`, so the emitter never resolves anything.
- Off-fiber metric writes through `updateUnsafe(x, Context.empty())`, confined to `HydrationEvent.ts`.
- Characterisation files beside their subject, held byte for byte by the phase script (Phase 92's golden).
- Type pins with `not.toBeAssignableTo` and positive twins, which need no budget row (`HydrationTarget.tst.ts`).

### Integration Points
- `HydrationEngine.ts`: the two planner declarations (export), `emitAll` (deleted), `dehydrateWith` (deleted, body into
  `dehydrateDecisions`), and `hydrateWith`'s emit line.
- `SeededQuestion.ts:37-38` (imports) and `:231` (the emit call).
- `stryker.react.mjs`'s `mutate` list and header.
- `scripts/check-house-style.mjs` and AGENTS.md §13 (the new rule and its table).
- `spec/` records listed in D-27 and D-28.

</code_context>

<specifics>
## Specific Ideas

- The owner's standing instruction is why:
  - D-11 takes three full unions over `Extract` narrowing (the "closed union over widening" memory);
  - D-17 takes a standing rule over a close-time scan;
  - D-23 puts the engine under mutation instead of recording it unmeasured;
  - D-21 drives the real entry points instead of the emitters alone.
- The roadmap's findings, binding and restated:
  - a "required" hook is still `| undefined`, so the rows pin that every tag reaches its slot (D-12, D-21);
  - a hydrate-side set must not claim `Rechecked` (D-11, D-14);
  - read deltas of the default registry only, never a fresh `MetricRegistry`, and no `it.concurrent` (D-21);
  - no metric re-declaration or id literal in tests (D-21);
  - `HydrationCounts.test.ts` and `HydrationEvent.test.ts` keep the counter side and stay intact (D-20);
  - the scratch variants include dropping one `updateUnsafe`, swapping `Math.max(1, entries.length)`, and announcing
    before counting (D-21);
  - `hydrateDecisions → atoms.hydrate → hydrateWith` is untouched (D-22);
  - the BDD feature imports only the public barrel (D-29 `shape`);
  - the planners do not move to a new `HydrationPlan.ts` (D-15).

</specifics>

<deferred>
## Deferred Ideas

- Moving the hydration vocabulary (`HydrationDrop`, `HydrationDropReporter`, `HydrationMismatch`,
  `HydrationMismatchReporter`) into `HydrationEvent.ts`, the home of `HydrationSeedLookup`, and the stale
  "DeveloperSignals.ts stays out of the barrel" comments. These are Phase 99 (ARCH-146, 99b), which depends on this
  phase's settled `HydrationEvent.ts`. Phase 93 must not pre-empt them.
- Adding `SeededQuestion.ts` to `stryker.react.mjs`. That needs its five seed-precedence survivors killed first (D-23).
- `QadiAtoms.ts` (unmeasured, 0.9 in v1.4) under mutation. Out of scope.

</deferred>
