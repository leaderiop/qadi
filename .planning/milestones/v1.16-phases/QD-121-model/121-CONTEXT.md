# Phase 121: Model - Context

**Gathered:** 2026-12-05
**Status:** Ready for planning
**Mode:** smart discuss. Every grey area was decided autonomously (`/gsd-autonomous`; the owner's standing rule: decide,
prefer the complete and clean option, breaking changes are fine because nothing is released, closed unions over widening,
no `Record<string, unknown>` widening, Effect-native modules from the installed `effect@4.2.0` first, no `node:*` in
`packages/*/src`). Each decision records what was rejected and why. Expectation changes are listed under "Owner approvals
needed" and are NOT approved by this file: the orchestrator asks the owner once, before execution.

<domain>
## Phase Boundary

The dock's headless model becomes public, incremental, batched and bounded; one gate registry contract in `@qadi/core`
serves `@qadi/react` and `@qadi/effect-ui`; every lost record is counted by stage. Requirements: DVMOD-01..08 and
DVDATA-07.

In the phase:
- The gate registry contract moves to core and is keyed by the policy's reference identity; react re-points to it,
  effect-ui's `Can`/`Cannot` register through it, devtools reads it directly (DVMOD-05, DVMOD-06).
- `@qadi/effect-ui` writes core's five hydration counters where the dock reads them (DVMOD-06).
- Incremental pairing behind the timeline store, a bulk insert, per-frame batching through an injected frame effect,
  bounded stores reporting capacity and occupancy, and two benchmarks pre-registered before any model code
  (DVMOD-01, 02, 03).
- The drop ledger by stage, with "at least N" after an unrecoverable gap and retention eviction excluded (DVDATA-07).
- `makeDockModel` and its member types public (ADR-QD-099 amendment), ADR-QD-193 amended in the same change (DVMOD-04).
- `questionsIntervalMillis` (and the diagnostics poll's `intervalMillis`) bounded and refused outside the range (DVMOD-07).
- An agreement corpus that later features join (DVMOD-08).

Not in this phase:
- the island, the renderer spike, the requestAnimationFrame adapter, the status strip's final view, and the lens's
  Effect UI marker element (Phase 122)
- `devtoolsServer` and the client preset (123)
- why-not, trace, timeline diff (124); pins, export, policy diff, impact replay, coverage (125); matrix, who-can,
  view-as (126); CLI and MCP (127)

Phase 120 supplied: `GapCount`, `NO_DROPS`, `addDropped`, `DroppedRecords` (server queue and disconnect gap, counted in
core); `SourceRead.dropped` and `SourceState`; `PolicyCatalog.refOf`/`refsOf`; `policyHashOf`; `DeclaredPolicies`;
`Redaction`; `callsOf`; `DiagnosticsWire`.

</domain>

<decisions>
## Implementation Decisions

All decisions below were made autonomously on 2026-12-05 under the owner's standing instruction (see the Mode line).

### Area 1: The gate registry contract in core (DVMOD-05)
- **D-01 — One new core module, `packages/core/src/GateRegistry.ts`, holds the contract, the store and the writer slot.**
  Moved from `packages/react/src/GateWriter.ts`: `GateKind`, `GateInstance`, `GateHandle`, `GateWriter`, `GateRegistry`,
  `GateRegistryOptions`, the `OwnedGateRegistry` class with its ES-private `#writer` slot, `buildGateRegistry`,
  `gateWriterFor` and `makeGateRegistry`. `GateRenderState` is deleted: it was an alias of core's `GateState`, and the
  contract names `GateState` directly. React keeps `KIND_FACTS`, `KindFacts`, `GateIdentity`, `sameIdentity`,
  `Registered`, `GateWanted` and `reconcile` in `GateWriter.ts`, typed over core's `GateKind` (they are React's rendering
  facts, not the contract). New contract members:
  - `GateBinding = "react" | "effect-ui"`, a closed union, on every instance as `binding`.
  - `GateKind` stays the closed union of the eight surfaces (`Can`, `Cannot`, `useCan`, `useDecision`,
    `useDecisionSuspense`, `usePolicies`, `useProjected`, `useQuestions`); effect-ui uses `Can` and `Cannot`.
  - `GatePolicy`, a closed `Data.taggedEnum`: `Body { policy: Policy }` (react holds the body) and
    `Ref { ref: PolicyRefWire }` (effect-ui holds only the reference its prop names).
  - `GateInstance = { id, binding, kind, policy: GatePolicy, resource: Resource | undefined, state: GateState,
    element: object | undefined }`. `element` is `object`, not `Element`: core compiles with `lib: ["ESNext"]` and no DOM.
    `Resource` covers both react's `Resource` and effect-ui's `ResourceWire` (a JSON object is a `Resource`).
  - `gateKeyOf(policy: GatePolicy, resource: Resource | undefined): Option<string>`, the one join key (D-03).
- **D-02 — The writer is reachable only from the registry a binding is handed.** Core exports `gateWriterFor(registry)`,
  which answers the private slot's writer for a registry `makeGateRegistry` built and `undefined` for anything else
  (a hand-built `{ instances, subscribe }` registers nothing, as today). There is no module-scope table and no other path
  to a writer. The new ADR states the reversal of ADR-QD-080's "the writer is package-private": a consumer holding a
  registry can now write a fake guard into it. That is accepted because the registry feeds only a development panel
  (ADR-QD-053), is opt-in twice (instrument + handing the registry), and never decides anything. The alternative that
  keeps the writer private needs core to import a binding, which is the cycle ADR-QD-140 exists to avoid.
- **D-03 — The join is keyed by the policy's reference identity plus the resource's canonical key.** `gateKeyOf` answers:
  - `Body { policy }`: `policyHashOf(policy)`, the `#hash` a declared catalog's `name#hash` ref ends in.
  - `Ref { ref }`: the eight hex digits after the ref's last `#`; `#00000000` (a catalog's unkeyable ref) has no key,
    as `PolicyCatalog.resolve` refuses it.
  - joined with `canonicalKey(resource)` (absent resource: a fixed empty part), so a body and a reference to the same
    policy, on the same resource, are one key, and a structurally equal policy built twice is one key.
  - `none` when the policy or the resource is unkeyable: such an instance is listed in its own group, flagged
    `Unkeyable`, and joins no asked row.
  The key is the policy's identity, not its name: a react guard with no declared name and an effect-ui gate naming
  `canRead#3fa2…` for the same policy join. The name is display only (D-06).
  - A 32-bit hash can collide. A group whose `Body` members are not `Equal.equals` is flagged `collided` and the view
    says so; a collision is never merged silently. A `Ref` member cannot be checked against a body and the BEH states it.
  - Subject keys are not in the key: an atom set and an Effect UI page each ask for one subject, and `asked()` rows carry
    none. Deferred to Phase 126 (view-as).
  - Rejected: (a) keeping `Equal.equals` grouping, which cannot join an effect-ui gate (no body); (b) keying by the full
    `name#hash` text, which splits a named effect-ui gate from an unnamed react guard on one policy and makes a react host
    with no declared catalog lose every join; (c) resource id only (research's wording), which merges two questions the
    evaluator sees as different (BEH-QD-217's rule, kept).
- **D-04 — Reporters.** Core's `makeGateRegistry(options?: GateRegistryOptions)` keeps `onIdCollision` and
  `onListenerThrew`; absent, core reports nothing (core has no console, ADR-QD-041). React's atom set builds its registry
  with core's `buildGateRegistry` and hands it the `DeveloperSignals.ts` reporters resolved under `makeQadiAtoms`'s own
  option names, exactly as today. React's public `makeGateRegistry` is removed, with no wrapper (one constructor, one
  name); the upgrade note says a host-built shared registry passes its reporters explicitly. The
  `UnwritableGateRegistry` warning text is unchanged (it still names `makeGateRegistry()`, now core's).
- **D-05 — Leaf and layering rules, enforced.**
  - `GateRegistry.ts` imports only `effect/*`, `./GateState.ts`, `./PolicyCatalog.ts` (`PolicyRefWire`,
    `policyHashOf`), `./PortKey.ts` (`canonicalKey`) and the types of `./Policy.ts` and `./Resource.ts`; no core module
    imports it except the barrel. A new house-style allow-list rule `gate-registry-leaf`, built like `signature-row-leaf`
    with its self-test lines, holds the list (`pnpm circular` alone does not).
  - `react-free-write-side` is repointed to three files: `packages/core/src/GateRegistry.ts`,
    `packages/react/src/GateWriter.ts` and effect-ui's registration module (D-09). Its self-test lines move with it.
  - Core's named barrel gets one value group and one type group for `GateRegistry.ts`; react's loses its `GateWriter.ts`
    groups' moved names; devtools' loses `GateInstanceLike` and `GateRegistryLike`.
- **D-06 — Devtools reads core's types; the structural restatements go.** `GateInstanceLike` and `GateRegistryLike` are
  deleted; `Gates.ts`, `GatesFeed.ts` and `DockModel.ts` take core's `GateInstance` and `GateRegistry`.
  `AskedQuestionLike` stays (it mirrors react's `atoms.asked()`, not the registry). `gateGroups` groups by `gateKeyOf`
  through a `Map` (linear, replacing the `Equal.equals` scan); an asked row's key is
  `gateKeyOf(GatePolicy.Body({ policy }), resource)`. `instancesAsking(groups, key)` takes the key. Labels: a `Ref` group
  shows the ref's name; a `Body` group shows the declared name when the dock's `catalogue.policies` names exactly one
  (`definePolicies(catalogue.policies).refOf`), else `policyLabel(policy)`. `displayOfGateState` keeps its
  `Unrecognised` arm for a skewed core. Breaking for `@qadi/devtools` and `@qadi/react`.
- **D-07 — Records.** One new ADR, "The gate registry contract lives in core, keyed by the policy's reference identity",
  amending ADR-QD-080 (writer reachable from the registry), ADR-QD-140 (the write side's leaf is core's; react's
  `GateWriter.ts` keeps `reconcile`), ADR-QD-053 (two bindings, `binding` field, key-based grouping replaces BEH-QD-217's
  `Equal.equals` grouping) and ADR-QD-209 (`KIND_FACTS` is typed over core's `GateKind`, no longer beside it); plus
  ADR-QD-204 (named-barrel lists) and the `react-free-write-side` rule's comment. BEH-QD-217 and BEH-QD-233's keying
  sentences are restated; an INV states "one key, `gateKeyOf`, for every join of a guard".
- **D-08 — `surface-diff.mjs` lists exactly the moved names.** The first code plan of this area takes
  `node scripts/surface-diff.mjs snapshot <before.json> --phase-base <sha>` before its first edit; the phase's last plan
  compares and the output must equal the list the ADR pre-states:
  - removed from `@qadi/react`: `makeGateRegistry`, `GateRegistryOptions`, `GateInstance`, `GateKind`, `GateRegistry`,
    `GateRenderState`
  - added to `@qadi/core`: `makeGateRegistry`, `gateWriterFor`, `gateKeyOf`, `GatePolicy` (value and type),
    `GateBinding`, `GateHandle`, `GateInstance`, `GateKind`, `GateRegistry`, `GateRegistryOptions`, `GateWriter`
  - removed from `@qadi/devtools`: `GateInstanceLike`, `GateRegistryLike`
  - the area 3 to 5 additions to `@qadi/devtools` (D-24), listed the same way
  Every added name gets a named-barrel line, a `spec/overview.md` row, a `surface.test.ts` value line where it is a
  value, and a packed probe in gate 14.

Rejected in this area, in short: a separate binding-SPI subpath `@qadi/core/binding` (an `exports` row and gate 14 work
for no safety the private slot does not already give); keeping a react `makeGateRegistry` wrapper with development
defaults (two constructors of one value under one name in two packages); a `GateInstance` union per binding (every
reader would match on the binding for fields they share).

### Area 2: Effect UI gates and hydration counters (DVMOD-06)
- **D-09 — `Can`/`Cannot` register through the contract, opt-in, off means absent.** `decisionLayer` gains an optional
  `gates: GateRegistry`; the layer provides a package-private `Context.Service` holding the registry's writer
  (`gateWriterFor`), and nothing when no registry is handed or the registry has no writer. Each gate registers once per
  mounted component, `binding: "effect-ui"`, its `kind`, `GatePolicy.Ref({ ref: props.policy })`, `props.resource`, and
  the `GateState` read from the same `outcomeOf(result, subjectKey)` that `gate` reads (one read, ADR-QD-228); it
  updates on a result change and unregisters when the component's scope closes. The server role never registers.
  `element` is `undefined` this phase (enumerable, not locatable; the lens marker is Phase 122). Ids are minted by a
  closure-held counter inside the layer, prefixed so they cannot collide with react's `useId` in a shared registry; no
  module-scope `let` (`MODULE_STATE_BUDGET` unchanged). The registration module imports nothing from react (D-05) and
  only the `effect/ui` names §13a allows. The mechanism (Mount, the component's scope, or a query entry) is the
  planner's to choose against the installed `effect/ui` declarations.
- **D-10 — Effect UI writes core's five hydration counters, through one module, into the default registry.** A new
  `packages/effect-ui/src/HydrationCounts.ts` is the only effect-ui module that names `hydrationDehydratedTotal`,
  `hydrationSeededTotal`, `hydrationDroppedTotal`, `hydrationRechecksTotal` and `hydrationMismatchesTotal`, and writes
  them to the default registry as react's `HydrationEvent.ts` does (ADR-QD-052: both ends name the default registry, so
  a host `MetricRegistry` on the fiber cannot detach the dock's reader). `DecisionLayer.ts`'s two on-fiber
  `Metric.update` calls move into it. What moves:
  - `dehydrated`: once per server-role seed the layer answers for a page (each becomes a dehydrated entry)
  - `seeded`: the entries `readPageState` adopts (`Adopt`)
  - `dropped`: once per `Fresh` reading, under the core reason its refusal maps to (below)
  - `rechecks` and `mismatches`: as today
  A house-style allow-list rule `effect-ui-hydration-counts` holds "only `HydrationCounts.ts` names them" in
  `packages/effect-ui/src` (the parallel of `HYDRATION_SEAM_BUDGET`, which is react's).
- **D-11 — Page-state refusals become hydration drops; `pageStateRefusalsTotal` is deleted.** One event, one counter.
  `PageStateRefusal` maps to `HYDRATION_DROP_TABLE` reasons by a `Match.tagsExhaustive` table: `NotJson` and `Malformed`
  to `MalformedPayload`, `TooDeep` to `PayloadTooDeep`, `ForeignSubject` to `PayloadSubjectMismatch`; `Static` and
  `Failure` get two new rows of kind `payload` (names at Claude's discretion), a full closed-table edit with their
  meanings (ADR-QD-152 amended). The metric table in `spec/behaviors/25-inspection.md` loses the effect-ui row and the
  `[metric-table]` gate follows; any `qadi_effect_ui_page_state_refusals_total` literal budget row goes.
- **D-12 — Records.** One new ADR, "Effect UI registers its gates and counts its hydration where the dock reads it",
  amending ADR-QD-230 (the layer's `gates` option and the two gates' registration), ADR-QD-052 (a second writer of the
  default registry) and ADR-QD-152 (two drop rows). Proof of success criterion 5: a BDD scenario under
  `features/features/gate-instances/` mounts a react guard and an effect-ui `Can` into one core registry and reads both
  from a `makeDockModel`'s `questions` store (fallback, if the acceptance suite cannot host an effect-ui mount: an
  `examples/effect-ui-newsroom` test); an effect-ui hydration test reads the five counters through devtools'
  `hydrationActivity` reading of the default registry.

Rejected in this area: keeping `pageStateRefusalsTotal` beside `hydrationDroppedTotal` (one refusal counted in two
places); registering effect-ui gates with a rendered marker now (Phase 122's lens owns locatability); on-fiber metric
writes (a host registry would make the dock read zero).

### Area 3: Incremental pairing, batching, bounded stores, benchmarks (DVMOD-01, 02, 03)
- **D-13 — Pairing is keyed by the decision id, `evaluationId`, maintained incrementally by the timeline store.** The
  requirement's "keyed by question" is the decision's identity (Phase 120 made `evaluationId` the decision id): pairing
  is "one decision told in two places", and a key over policy, resource and subject would pair repeats that the old
  pairing correctly keeps apart, so the differential oracle could not hold. A package-private `PairIndex`
  (`Map<evaluationId, entries in timeline order>` plus each family's `disagrees`) is updated by the store on every insert
  and on every eviction, in the same step (pitfall M2). `TimelineStore` gains `paired(): ReadonlyArray<PairedEntry>`,
  the same reference until the next publish; `DockSession` reads it and stops calling `pairedEntries`. The public
  `pairedEntries` and `pairsOf` keep their signatures and outputs, reimplemented as one grouping pass (linear).
- **D-14 — The old pairing stays in tests as the differential oracle.** Today's quadratic `pairedEntries` and today's
  `ingest`-by-reduce are copied verbatim into `packages/devtools/test/oracle/` (test scope only). A fast-check property
  over random arrival orders, duplicates, backlog/live overlap, small capacities (evictions), orphan obligations and
  several environments asserts the store's `paired()` and `getSnapshot()` deep-equal the oracle's, run count and
  comparison count recorded in the SUMMARY (the v1.13 question-key precedent). The bulk insert (D-15) is checked against
  the per-record oracle the same way.
- **D-15 — A bulk insert.** `TimelineStore.acceptMany(records)` folds a batch in one pass: dedupe by slot through a key
  index, sort the batch with `sinkRecordOrder`, merge into the retained entries, join orphans, bound once, update the
  `PairIndex`, publish once. `ingestAll` becomes the same bulk path (same result as reducing `ingest`, checked by the
  oracle). `runSource` hands the backlog to `acceptMany` in one call. `accept(record)` stays for one record.
- **D-16 — Per-frame batching through an injected frame effect; synchronous chunks by default.**
  `makeTimelineFeed(options?)` and `makeDockModel(options?)` take `{ nextFrame?: Effect.Effect<void> }` at construction
  (not an input: a scheduler does not change across `configure`).
  - Absent (headless hosts, the CLI, tests): every chunk the source's live stream yields is one `acceptMany`
    (`Stream.runForEachChunk`), so delivery stays synchronous with the pull.
  - Present (Phase 122's island passes requestAnimationFrame wrapped in `Effect.callback` with its cancel): live records
    go to a bounded pending batch; one flusher fiber in the feed's scope waits for a non-empty batch, then for
    `nextFrame`, then calls `acceptMany` once. No busy loop while idle. The pending batch's bound is the timeline's
    capacity (nothing older could be shown); overflow drops the oldest pending records and counts them as `Backgrounded`
    (D-20).
  Runtime-neutral and deterministic under `TestClock`: no `setTimeout`, no `requestAnimationFrame` in the model. Rejected:
  a `Context.Reference` scheduler (AGENTS.md §2 forbids it); `Stream.groupedWithin` (clock-paced, not frame-aligned);
  per-frame batching on by default (it changes every headless host's timing for no gain).
- **D-17 — Every model store is bounded and reports it, through one new derived store, `bounds`.** `DockModel.bounds` is a
  `ReadableStore<ModelBounds>`: one row per store, keyed by a closed union of the model's store names, each row a closed
  `StoreBound`:
  - `Ring { capacity, occupancy }` for a model-owned accumulator: `timeline` (entries / capacity), the pending batch
    (pending / capacity), the pair index (indexed entries / capacity), the sightings rail (rows / timeline capacity plus
    declared policies) and the port-call log (rows / `DEFAULT_PORT_CALL_CAPACITY`, when diagnostics sample it).
  - `Mirror { occupancy }` for a store that holds one host input and nothing beyond it: `questions` (the registry's own
    array and the asked list) and `roles` (the catalogue's list). The host's input is the bound; the model adds no growth.
  - `Fixed {}` for a store with no collection: `dock`, `explorer`, `simulation`, `lens`, `diagnostics`,
    `timelineStatus`, `services`, `hydration`, `drops`.
  Recomputed once per publish of its parents (once per batch, never per pending record). A store added to the model
  without a row is a compile error (`Record` over the closed name union, no default row). Rejected: a cap on the
  questions store (it would break "instances is the registry's own array", pinned by the join characterisation, for
  lists a host already bounds; react's `maxTrackedQuestions` bounds `asked()`).
- **D-18 — The two benchmarks are pre-registered before any model code.** The first plan of the phase (the spec plan)
  writes them into the model ADR's "Pre-registered measurements" section and commits
  `packages/devtools/bench/model.workloads` (one `<test title> :: <bench name>` key per line, `scripts/bench/analyze.mjs`'s
  format) before any `src/model` edit. `packages/devtools/vitest.config.ts` gains `benchmark.include:
  ["bench/**/*.bench.ts"]` as core's has.
  - **B1, pairing flat (DVMOD-01).** `bench/Pairing.bench.ts`: one decision record accepted into a store at steady state
    holding N entries with capacity N (so each accept evicts one), N in {500, 1000, 2000, 5000}, 10% of records sharing an
    `evaluationId` across two environments. Measured cost: the `PairIndex` insert and evict plus recomputing the touched
    family's rows (not the snapshot array copy, which is per publish). **Criterion:** the median of per-run minima at
    N = 5000 is at most 1.5 times that at N = 500, over at least 3 runs. The oracle's `pairedEntries` is measured at the
    same N as the recorded "before" (not gating).
  - **B2, backlog under 100 ms (DVMOD-02).** `bench/Backlog.bench.ts`: 5,000 records (decisions on
    `allOf(hasRole, hasPermission)` with a trace, 10% paired across two environments, 2% obligation records, arrival
    shuffled against time order) into an empty store of capacity 5,000 with one subscriber, through `acceptMany` (sort,
    merge, pair index, one publish). **Criterion:** the median of per-run minima is under 100 ms, over at least 3 runs.
  - Run on the dev host (macOS) with the Node version `pnpm` resolves; host, Node version, raw numbers and the verdict go
    in the ADR's "Measured" addendum. A miss is recorded as a miss; the criteria are not retuned after a measurement
    (the v1.3 and v1.12 rule). `pnpm bench` is not in `pnpm check` (unchanged); the gate-run guard is the oracle property
    (D-14) and a unit test that a 5,000-record backlog publishes exactly once.
- **D-19 — Records.** The model ADR (D-26) carries D-13 to D-18. ADR-QD-191 (the store's bulk insert and its bound) and
  ADR-QD-185 (the derived-store list grows by `bounds`) are amended; BEH-QD-700's list grows by `drops` and `bounds`;
  BEH text for the bulk insert, the frame batching and the bounds.

### Area 4: The drop ledger by stage (DVDATA-07)
- **D-20 — One closed ledger, four stages, each a core `GapCount`.** A new `packages/devtools/src/model/DropLedger.ts`:
  `DropLedger = { serverQueue, disconnectGap, clientRing, backgrounded }`, each `GapCount` (`Exact { count } | Unknown`).
  - `serverQueue` and `disconnectGap`: carried from `SourceRead.dropped` (core's `DroppedRecords`, never recomputed,
    ADR-QD-237); a source with no `dropped` reads `Unknown` for both stages' certainty as `Source.ts`'s `UNCOUNTED` does.
    Read after each `acceptMany`, never polled on its own.
  - `clientRing`: records handed to the model that no published snapshot ever held: evicted inside the batch that
    delivered them, or sorted below the retained window of a full ring. Always `Exact`.
  - `backgrounded`: records dropped from the pending batch while it waited for a frame (D-16). Always `Exact`.
  - Not counted anywhere: **retention eviction** (an entry a published snapshot held and a newer one pushed out) and a
    duplicate slot.
- **D-21 — A total that never says "0 dropped" when it does not know.** `dropTotal(ledger): DropTotal`, a closed
  `Data.taggedEnum`: `Exact { count }` when every stage is exact, else `AtLeast { count }` with the sum of the exact
  stages. The words are a model function (`describeDrops`): `AtLeast { 0 }` reads "unknown", never "0 dropped";
  `AtLeast { n }` reads "at least n, and a gap of unknown size", with each stage named. The ledger belongs to the current
  read: a new source or a capacity change resets it, `clear` (the view) does not, because emptying the view recovers
  nothing.
- **D-22 — Exposed as the model's store `drops`, shown in today's dock.** `DockModel.drops: ReadableStore<DropLedger>`
  (fed by the timeline feed, like `timelineStatus`), and `TimelineFeed` exposes the same store. The current React dock's
  timeline status line renders `describeDrops` so a viewer sees it this phase; Phase 122's status strip renders the same
  value. Tests seed each stage (a slow reader, a reconnect gap with a known and an unknown size, a batch over capacity, a
  pending batch with no frame) and assert the words, and one test proves a retention eviction leaves the ledger at zero.
  ADR-QD-237 is amended (its two stages complete into four); a BEH and an INV ("a drop total is exact or at least, never
  an unknown zero") are added.

Rejected in this area: putting `clientRing` and `backgrounded` in core's `DroppedRecords` (they are the model's buffers,
which core cannot see); a plain number total (the core value forbids "0 dropped" after an unrecoverable gap); counting
retention eviction (it is the bound working, and the requirement excludes it).

### Area 5: The public model, the interval bound, the agreement corpus, process (DVMOD-04, 07, 08)
- **D-23 — `makeDockModel` is public, with its options.** `makeDockModel(options?: DockModelOptions)` is exported from
  the devtools root; `DockModelOptions = { nextFrame?: Effect.Effect<void> }`. A host builds it in a `Scope`, drives it
  with `configure`, and reads its stores, with no rendering. Success criterion 4 is proved by a test that imports only
  from `../../src/index.ts` and by gate 14's packed consumer, which builds a model, configures it with
  `sourceFromRecords` and reads `timeline`, `drops` and `bounds`.
- **D-24 — Every type a `DockModel` member names becomes a public type**, so `.d.ts` emission names nothing private
  (TS2883): `DockModel`, `DockModelInputs`, `DockModelOptions`, `TimelineStore`, `DockSession`, `ExplorerSession`,
  `HeldChoiceStore`, `LensSession`, `LensSnapshot`, `ReadableStore`, `QuestionsSnapshot`, `QuestionRow`, `GatesView`,
  `QuestionsView`, `GateGroup`, `ServicesView`, `HydrationView`, `TimelineStatusReadout`, `DropLedger`, `DropTotal`,
  `ModelBounds`, `StoreBound`, and whatever else the build names (the surface diff is the list of record). Values:
  `makeDockModel`, `LensSnapshot`, `pickedOf`, `isPicking`, `GatesView`, `QuestionsView`, `DropTotal`, `StoreBound`,
  `dropTotal`, `describeDrops`, and the interval bounds (D-27). ADR-QD-099 is amended (the devtools root's named list
  carries the model; the entry-points table is unchanged), and ADR-QD-173 (the headless interface is the feeds and the
  model).
- **D-25 — ADR-QD-193 is amended, not broken.** The lens session stays owned by the model: `makeLensSession` stays
  package-private and only `makeDockModel` builds one, so "the dock model owns it" holds. What changes is reach:
  `model.lens` is public through `DockModel`, with `LensSession`, `LensSnapshot`, `pickedOf` and `isPicking`, so Phase
  122's island and a host's own adapter drive it. Its transition table, the reveal and the unmount exit are unchanged.
- **D-26 — One model ADR**, "The dock model is public, incremental, batched through an injected frame, bounded, and
  counts its drops by stage", carrying D-13 to D-25 and D-27, with the pre-registered measurements (D-18) written before
  code and the "Measured" addendum after. It amends ADR-QD-099, ADR-QD-173, ADR-QD-185, ADR-QD-191, ADR-QD-193,
  ADR-QD-222 and ADR-QD-237.
- **D-27 — `questionsIntervalMillis` is bounded, and so is the diagnostics poll's `intervalMillis`.** One validator, an
  integer number of milliseconds in `[1, 600_000]`; anything else (0, a negative, a fraction, `NaN`, `Infinity`, over ten
  minutes) throws at `configure` before anything moves, with a message naming the option, the value and the range, the
  `effectiveCapacity` precedent (ADR-QD-191) and `checkedReadBounds`'s. Applied in `completeDockInputs`,
  `makeGatesFeed`'s `configure` and `makeDiagnosticsFeed`'s `configure` (and `pollDiagnostics`). The two bounds are
  exported constants (names at Claude's discretion). `syncTimeout` is already bounded (Phase 120). The floor is 1, not a
  frame: existing tests pace the feeds at 5 to 20 ms under `TestClock`, and the danger being closed is a hot loop or a
  poll that never fires, not a fast one. Rejected: a typed `Result` refusal (configure is a synchronous `void` command
  and its capacity already throws); a 16 ms floor (test churn, no safety).
- **D-28 — The agreement corpus.** `packages/devtools/test/agreement/`: a corpus of questions (every leaf kind, composite
  nodes, obligations, a failing port, an unkeyable value) over subjects, resources and `fixturePortsLayer` fixtures,
  reusing `simulationFixtures.ts` and `remedyAgreement.ts`. `AgreementFeature` is a closed union of the devtools features
  that produce a verdict today: `simulation` (a fixture run), `whatIf` (the baseline row and each edited row against
  `evaluate` of the edited question), `replay` (a replayed record re-evaluated) and `remedies` (the existing two
  conformance tests registered as rows). The test is a `Record<AgreementFeature, runner>`, so a feature added to the
  union without a runner does not compile, and asserts each runner's verdict (decision tag, failure tag, obligations)
  equals core's `evaluate` through the sealed `evaluationEnvironment`. Later phases add members (why-not, matrix,
  who-can, impact replay, view-as) and the BEH says a new verdict-producing feature joins the union.
- **D-29 — Plan order.**
  1. Spec first: reserve every ADR, BEH, INV and CCR id once with `scripts/next-id.mjs`; write the three ADRs (registry,
     effect-ui, model) with the pre-registered measurements; commit `bench/model.workloads` and the bench config. No
     `src` edit.
  2. Surface snapshot (`surface-diff.mjs snapshot --phase-base`), then the core contract, the leaf rule and the
     repointed `react-free-write-side`.
  3. React re-pointed to core (atom set, provider, `useGate.ts`, `InstrumentationPlan.ts`, tests).
  4. Devtools join by key (`Gates.ts`, `GatesFeed.ts`, `DockModel.ts`, fixtures).
  5. Effect UI registration and `HydrationCounts.ts`, the drop-table rows, the BDD scenario.
  6. The oracle copy and the differential property (before the store changes), then `PairIndex`, `acceptMany`,
     `ingestAll`, the frame batching; then the benchmarks run and the "Measured" addendum.
  7. The drop ledger and `bounds`, and the dock's status line.
  8. The interval bound, the public model and its types, the lens reach (ADR-QD-193).
  9. The agreement corpus.
  10. Records last: BEH/INV/CCR, `spec/overview.md` rows, `index.yaml`, traceability, AGENTS.md (§13's registry
      bullet, the budgets' tables), changesets with upgrade notes, gate 13/14 probes, the surface compare (D-08), a
      re-verify of Phase 120 for any file it touched (`Source.ts`, `StreamSource.ts`, `TimelineFeed.ts`), and
      `pnpm check:pr` green.
- **D-30 — Breaking changes ship as changesets with upgrade notes; no release.**
  - `@qadi/react`: the registry names move to `@qadi/core`; `makeGateRegistry` is core's; `GateRenderState` removed.
  - `@qadi/devtools`: `GateInstanceLike`/`GateRegistryLike` removed (pass core's registry); guards are grouped by
    `gateKeyOf`; a backlog or a live chunk publishes once; `questionsIntervalMillis` and `intervalMillis` outside
    `[1, 600_000]` throw; `makeDockModel` and the model types public (minor).
  - `@qadi/effect-ui`: `decisionLayer({ gates })` (minor); hydration counters written to the default registry.
  - `@qadi/core`: the registry contract (minor).

### Owner approvals

**Approved by the owner on 2026-12-05** (AskUserQuestion, "Approve all"): rows 1 to 13 below, as written,
including row 10 as one rule (a multi-record backlog or live chunk now publishes once). Each executor lists every
changed expectation in its SUMMARY (file, title, old, new). Row 12 is approved only if no value moves; a value that
moves there, or a change of any other kind anywhere, still stops the executor and is asked. The standing rule from
phase 120 (D-24 there) still holds: a type, shape or version pin may change only to the exact shape a decision in this
file states.


Each row is an existing test expectation, characterisation cell or pin that the decisions above would change. All are
approved, as stated above. Values not listed (the 48 join-table rows, react's registration snapshots, every Pairing and
Timeline expectation) are kept byte for byte.

1. `packages/devtools/test/model/Gates.join.characterisation.test.ts` — the file header allows only the adapter and the
   import block to change. Outside those: the fixture `guard` (lines 34-40, `GateInstanceLike` with `{ id, kind: "Can",
   policy, state: "Allowed" }`) becomes core's `GateInstance` (`binding: "react"`, `policy: GatePolicy.Body({ policy })`,
   `resource: undefined`, `element: undefined`); the `GateInstanceLike` annotations on `listed` (42), `emptyRegistry`
   (47), `Cell.registryInstances` (58) and `registries[].instances` (68) become `GateInstance`. Why: D-01, D-06 delete
   `GateInstanceLike`. The `TABLE` (48 rows), `recordOf` and both `it` titles and assertions are unchanged: every cell's
   policies are keyable, so key grouping decides the same rows as `Equal.equals` grouping.
2. `packages/devtools/test/model/Gates.test.ts`, "GROUPS A POLICY BUILT TWICE, because equality is structural"
   (line 57) — title and comment change to the key rule (proposed: "GROUPS A POLICY BUILT TWICE, because the key is the
   policy's reference identity"); assertion `groups.length === 1` unchanged. Why: D-03. Also in that file: the
   `instance` fixture (lines 42-47) changes shape as in row 1, and the three `instancesAsking` tests (lines 208-225:
   "finds the guards asking one question", "distinguishes the resource-scoped question", "is empty for a question
   nothing is mounted for") call `instancesAsking(groups, gateKeyOf(...))` instead of `(groups, policy, resource)`; their
   expected ids are unchanged.
3. `packages/react/test/GateWriter.reconcile.test.ts`, "registers the policy and resource its identity carries"
   (line 116) — expected `[{ policy, resource }]` becomes `[{ policy: GatePolicy.Body({ policy }), resource }]`. Why:
   D-01, the registered instance carries a `GatePolicy`. The recording writer double in that file gains the `binding`
   field in what it records only if a row reads it (none today).
4. `packages/react/test/DecisionOutcome.tst.ts` (lines 12-15) — the pin `expect<GateRenderState>().type.toBe<GateState>()`
   is deleted with the alias. Why: D-01. Core's `GateState` pins stay.
5. `packages/react/test/DeveloperSignals.test.ts` — the rows for the `makeGateRegistry` entry are removed: the two
   reporter rows (`row: "GateIdCollision", entry: "makeGateRegistry", option: "onIdCollision"`, lines ~83-88, and
   `row: "GateListenerThrew", entry: "makeGateRegistry", option: "onListenerThrew"`, lines ~95-101), the two
   `makeGateRegistry: { option: … }` entries in the signal table (lines 173 and 181), the default-speaks test's
   `reporterFor(SIGNALS.GateListenerThrew, "makeGateRegistry", undefined)` (line ~238) re-pointed to the
   `makeQadiAtoms` entry with the same expected text, and the production assertion
   `reporterFor(SIGNALS.GateIdCollision, "makeGateRegistry", undefined)` toBeUndefined (line 344) removed. Plus
   `packages/react/test/DeveloperSignals.tst.ts` line 87's pin naming `"makeGateRegistry"`. Why: D-04, react no longer
   has a `makeGateRegistry` entry. The `UnwritableGateRegistry` text is unchanged.
6. Surface pins — `packages/react/test/surface.test.ts` loses `"makeGateRegistry"` (line 26);
   `packages/devtools/test/surface.tst.ts` loses `GateInstanceLike`/`GateRegistryLike` (lines 27-28, 76-77) and the
   test "GateRegistryLike is the two methods react's registry has, and no more" (line 362), replaced by a pin that the
   model reads core's `GateRegistry`; `packages/devtools/test/model/Gates.tst.ts` re-pointed from `GateInstanceLike` to
   `GateInstance` (lines 17, 21). Additions (core, devtools value lists and type pins) are new lines, not changes. Why:
   D-01, D-06, D-24.
7. `packages/devtools/test/model/DockModel.test.ts`, "a built model's members with subscribe and getSnapshot are exactly
   this list" (line ~1944) — the list `["timeline", "dock", "explorer", "roles", "simulation", "diagnostics",
   "timelineStatus", "questions", "services", "hydration", "lens"]` gains `"drops"` and `"bounds"` (13 stores). Why:
   D-17, D-22; BEH-QD-700 changes with it.
8. `packages/devtools/test/model/TimelineFeed.listeners.test.ts`, "LF1 a timeline listener that throws on a backlog
   record ends the read, and the status says it stopped" — `idsOf(feed)` `["r1"]` becomes `["r1", "r2"]` (the backlog is
   one bulk insert, so the one publish the listener throws on already holds both). Status `Stopped` with the reason is
   unchanged. Why: D-15.
9. Same file, "LF2 a timeline listener that throws on a live record ends the read, and the status says it stopped" —
   `idsOf(feed)` `["r1"]` becomes `["r1", "r2"]` (`Stream.make(r1, r2)` is one chunk, one `acceptMany`). Why: D-16.
10. **A class, to approve as one rule:** any other existing assertion whose only change is that a multi-record backlog or
    a multi-record live chunk now publishes once (one snapshot holding all its records) instead of once per record:
    a notification count dropping from N to 1, or an intermediate snapshot that no longer exists. Why: D-15, D-16. The
    executor lists each such test in the SUMMARY (file, title, old, new); a change of any other kind still stops it.
11. `packages/effect-ui/test/PageState.test.ts`, "each Fresh reading counts one under its refusal's tag, and an adopted
    one counts none" (line 329) — it reads `pageStateRefusalsTotal` occurrences keyed by the six refusal tags; it becomes
    `hydrationDroppedTotal` occurrences keyed by the mapped core reasons (`NotJson` and `Malformed` under
    `MalformedPayload`, `TooDeep` under `PayloadTooDeep`, `ForeignSubject` under `PayloadSubjectMismatch`, `Static` and
    `Failure` under the two new rows), read from the default registry; "one more under its reason, one more in total,
    none for an adopted page" is unchanged. The test's import of `pageStateRefusalsTotal` from `BindingMetrics.ts`
    goes. Why: D-10, D-11.
12. Effect UI's on-fiber hydration readings — `packages/effect-ui/test/Recheck.test.ts` (line ~152-163) and
    `packages/effect-ui/test/hydration/StartupRecheck.test.ts` (lines ~164-210) read `hydrationRechecksTotal` and
    `hydrationMismatchesTotal` with `Metric.value` on the fiber. No test provides its own `MetricRegistry`, so the values
    should not move when the writes go to the default registry (D-10); if any does move, it is listed here by the
    executor and stops for approval.
13. Characterisation and helper files whose gate fixtures change shape only, with every pinned value kept:
    `packages/devtools/test/gateRegistryDouble.ts`, `test/helpers.ts`, `test/react/gatesProp.ts`,
    `test/react/questionsPanelInput.ts`, `test/react/QuestionsPanel.characterisation.test.tsx`,
    `test/react/QuestionsPanel.feed.characterisation.test.tsx`, `test/react/Lens.dock.characterisation.test.tsx`,
    `test/react/Lens.questions.characterisation.test.tsx`, `test/react/ConfigureFirstRender.characterisation.test.tsx`,
    `test/react/DockRegistryReads.test.tsx`, `test/model/ConfigureInputs.tst.ts`,
    `examples/nextjs-newsroom/test/dock-wiring.test.tsx` and
    `features/features/gate-instances/gate-instances.steps.test.ts` (a guard literal gains `binding` and a
    `GatePolicy`; a `GateInstanceLike`/`GateRegistryLike` import becomes core's). Why: D-06. Approval asked because
    several are characterisation files; a value change in any of them still stops the executor.

**Rows 14 to 17, approved by the owner on 2026-12-05** (AskUserQuestion, "Approve all four"), found while planning; the
same rules apply (the SUMMARY lists each change; any other change stops the executor):

14. react's reporter-default and reporter-naming tests for the removed react `makeGateRegistry`
    (`packages/react/test/GateRegistry.store.test.ts`, `packages/react/test/DeveloperSignalReporters.test.tsx`): each is
    removed where a `makeQadiAtoms` test already pins the same behaviour, otherwise re-pointed at
    `makeQadiAtoms(...).gates` with its message text unchanged. Why: D-04.
15. react fixture literals (`packages/react/test/support/gates.ts` and the recording writer doubles) gain
    `binding: "react"` and `GatePolicy.Body({ policy })`, every value unchanged. Why: D-01, D-06.
16. The two new hydration drop rows `StaticPayload` and `PayloadWithFailure` (D-11) join every pin that lists the
    reasons: core `HydrationMetrics.test.ts` and `.tst.ts`; react `Hydration.tst.ts`, `HydrationBuckets.test.ts` and
    `.tst.ts`, and `HydrationConformance.test.ts`'s reason set and snapshots; devtools `Hydration.test.ts` (9 reasons
    become 11). Why: D-10, D-11.
17. The skewed-state tests (`packages/devtools/test/model/Gates.test.ts` around lines 150 and 328,
    `VerdictTreatment.test.tsx` around line 251) keep their assertions through a `skewedState(instance, state)` helper
    built with `Object.assign` (no `as`); gate 14's consumer literal `kind: "Guard"` becomes `"Can"`. Why: D-01.

**Row 18, approved by the owner on 2026-12-05** (AskUserQuestion, "Approve"), found by plan 09's executor; the same
rules apply:

18. The count of watched hydration drop reasons moves from 9 to 11 in two more pins, the same ripple as row 16:
    `packages/devtools/test/react/QuestionsPanel.feed.characterisation.test.tsx`, whose 15 `GOLDEN` markup strings read
    "All 9 reasons are watched" and read "All 11" (nothing else in any string moves; this is a dated exception to the
    file's "never edited" header), and `features/features/hydration-counts/hydration-counts.feature` line 121, "Then all
    9 drop reasons appear", which reads 11. Why: D-11.

**Row 19, approved by the owner on 2026-12-05** (AskUserQuestion, "Approve"), found by plan 12's executor after it
had committed them under row 10; the same rules apply:

19. Two final-value changes that follow from a backlog being one bulk insert (D-15), beyond row 10's class:
    `packages/devtools/test/model/DockModel.listeners.test.ts` DL20, timeline ids `["r1"]` become `["r1", "r2"]` (the
    same reason as row 8's LF1; status unchanged); `packages/devtools/test/model/TimelineFeed.test.ts` TF9, "a read
    replaced while it is delivering its backlog writes nothing more", `["a1", "b"]` becomes `["a1", "a2", "a3", "b"]`
    (a backlog lands in one step, so a replacement cannot cut it partway; nothing is written after the replacement).
    The cut during delivery is pinned for live chunks by plan 13. Why: D-15, D-16.

### Claude's Discretion
- Names: the `Unkeyable` and `collided` flags' spelling on `GateGroup`; the two new hydration drop rows (D-11); the
  interval-bound constants (D-27); the effect-ui gate id prefix (D-09); `describeDrops`' exact words within D-21's rules;
  `ModelBounds`' row names.
- How `DockSession` receives the paired rows (a `setTimeline` argument or a store reference), within D-13.
- The flusher's wake signal (a `Deferred`, a latch or a `Queue`) within D-16's "no busy loop".
- The effect-ui registration mechanism (D-09), against the installed `effect/ui` declarations.
- The corpus's exact questions (D-28), as long as every leaf kind and a failing port are covered.

</decisions>

<code_context>
## Existing Code Insights

### Reusable Assets
- `packages/react/src/GateWriter.ts`: the contract, `OwnedGateRegistry` with the `#writer` brand check, `buildGateRegistry`
  (synchronous, listener-isolating store with collision disambiguation `~n` and a cached snapshot), `gateWriterFor`,
  `reconcile`, `KIND_FACTS`. Most of it moves to core verbatim (D-01).
- `packages/core/src/PolicyCatalog.ts`: `policyHashOf` (memoized `WeakMap`), `PolicyRefWire` (schema parsing at the last
  `#`), `definePolicies(...).refOf/refsOf`, `UNKEYABLE_HASH = "00000000"`; `packages/core/src/PortKey.ts`:
  `canonicalKey`; `packages/core/src/GateState.ts`: `GateState`, `gateStates`, `isGateState`.
- `packages/devtools/src/model/Gates.ts`: `gateGroups`, `instancesAsking`, `joinQuestions`, the `RegistryRead`/`AskedRead`/
  `GatesView`/`QuestionsView` enums; `GatesFeed.ts`: the guarded registry and thunk reads, the cadence
  (`DEFAULT_QUESTIONS_INTERVAL_MILLIS = 2_000`, `Effect.sleep` + `Schedule.spaced`).
- `packages/devtools/src/model/TimelineStore.ts` (`makeExternalStore`, `accept`, `resize`, pause), `Timeline.ts`
  (`ingest`, `ingestAll`, `entryKey`, slot identity `(environment, evaluationId, at)`, `insert` by `sinkRecordOrder`,
  `bound`), `Pairing.ts` (`pairedEntries` quadratic, `pairsOf`), `DockSession.ts` (calls `pairedEntries` on every
  timeline, lines ~71 and ~101), `TimelineFeed.ts` (`runSource`, `effectiveCapacity`).
- `packages/devtools/src/model/DockModel.ts`: `makeDockModel` (`Effect.fn`, scoped, configure-only inputs,
  `completeDockInputs`, `feedInputsOf`, five derived stores via `makeDerivedStore`), `LensSession.ts`, `ExternalStore.ts`
  (`makeDerivedStore`, `callAll`, `ReadableStore`).
- `packages/core/src/DecisionLog.ts`: `GapCount`, `DroppedRecords`, `NO_DROPS`, `addDropped`; `packages/devtools/src/model/Source.ts`:
  `SourceRead.dropped`, `UNCOUNTED`, `checkedReadBounds` (the throw-at-construction pattern for bounds).
- `packages/core/src/HydrationMetrics.ts`: the five counters and `HYDRATION_DROP_TABLE`; `packages/react/src/HydrationEvent.ts`:
  the default-registry write pattern; `packages/devtools/src/model/Hydration.ts`: the reader of the default registry.
- `packages/effect-ui/src/Gates.ts` (`Can`/`Cannot`, `gateProps` with `policy: PolicyRefWire`), `DecisionLayer.ts`
  (on-fiber `Metric.update` of rechecks/mismatches), `PageState.ts` (`PageStateRefusal`, `readPageState`),
  `BindingMetrics.ts` (`pageStateRefusalsTotal`, `subjectMismatchesTotal`).
- `packages/devtools/test/remedyAgreement.ts`, `simulationFixtures.ts`, the `Remedy*Conformance` tests: the agreement
  corpus's starting material. `fast-check` is a dev dependency (core uses it).
- `packages/react/src/RegistryLease.ts`'s injected `LeaseDefer`: precedent for an injected scheduler.
- `scripts/surface-diff.mjs` (snapshot/compare), `scripts/bench/analyze.mjs` (workloads-file format),
  `packages/core/vitest.config.ts`'s `benchmark.include`.

### Established Patterns
- Constructors and `configure` throw for an input that can never be right, before anything moves (ADR-QD-191,
  `checkedReadBounds`).
- Off means absent (ADR-QD-053); a registry holds who is asking, never a verdict (ADR-QD-017, AGENTS.md §13).
- Closed unions via `Data.taggedEnum`, read with `Match.tagsExhaustive`; `Record` over a closed union with no default
  row for tables written by own code (§5a).
- Both ends of a metric name the default registry (ADR-QD-052); a metric is declared once and read through its export.
- Every listener is called, throws rethrown after (ADR-QD-177, ADR-QD-194); a store publishes only on a new reference.
- Budgets and allow-list rules checked in both directions with self-test lines (`signature-row-leaf`,
  `react-free-write-side`, `HYDRATION_SEAM_BUDGET`, `MODULE_STATE_BUDGET`).
- Pre-registered measurement criteria, a miss recorded as a miss (v1.3, v1.12; ADR-QD-073's addendum form).

### Integration Points
- `packages/core/src/index.ts` (named barrel), `spec/overview.md`, gate 13 (`check-api-surface.mjs`), gate 14
  (`check-package-install.mjs` consumer probes), `test/surface.test.ts` in core, react, devtools, effect-ui.
- `packages/react/src/QadiAtoms.ts`, `QadiProvider.tsx`, `useGate.ts`, `InstrumentationPlan.ts`, `DevtoolsFeed.ts`
  (re-point to core's registry).
- `packages/effect-ui/src/DecisionLayer.ts` (the `gates` option, the counters), `Gates.ts` (registration).
- `packages/devtools/src/react/DevtoolsDock.tsx` / its status line (render `describeDrops`), `QuestionsPanel.tsx`
  (group labels and flags).
- `scripts/check-house-style.mjs`: `react-free-write-side` repoint, new `gate-registry-leaf` and
  `effect-ui-hydration-counts` rules, `NAMED_BARRELS`, the metric table rule.
- `features/features/gate-instances/` (the two-binding scenario), `packages/devtools/bench/` (new),
  `packages/devtools/vitest.config.ts`.

</code_context>

<specifics>
## Specific Ideas

- Research: `.planning/research/SUMMARY.md` ("Phase 121: Model", "Disagreements and Open Decisions": gate registry
  writer, dropped count), `ARCHITECTURE.md` (§7 incremental pairing and batching; the component table rows for
  `GateRegistry.ts`, `Gates.ts`, `TimelineStore.ts`, `DockModel.ts`, `effect-ui/Gates.ts`), `PITFALLS.md` (C8, M2, M10,
  m3). Departures from research, with reasons above: the join key is the policy's reference identity (hash) plus the
  resource's canonical key, not "ref plus resource id plus subject key" (D-03); pairing stays keyed by `evaluationId`
  (D-13); per-frame batching is off unless a frame is injected (D-16); `syncTimeout` needed no work (bounded in 120).
- The installed `effect@4.2.0` source is the reference (`node_modules/effect/dist`), including `effect/ui`'s `Mount` and
  `Component` declarations for D-09.

</specifics>

<deferred>
## Deferred Ideas

- **Subject keys in the gate join and on `GateInstance`** — Phase 126 (view-as re-decides guards per subject).
- **An effect-ui `asked()` list** (questions asked through `decision`/`decisions` that no gate is rendering) — not
  required by DVMOD-06; a later idea.
- **A rendered effect-ui gate marker for the lens** — Phase 122 (DVISL-07).
- **A house-style rule that no devtools model function dispatches on policy tags to compute a verdict** (research C5) —
  Phase 124, when the first new evaluating feature lands; the corpus's closed union holds the line until then.
- **A cap on host-mirrored stores** (`questions`, `roles`) — not needed while the host's input is the bound (D-17).
- In later phases of this milestone, not deferred out of it: the requestAnimationFrame adapter and status strip (122),
  presets (123), the corpus's new members (124 to 126).

</deferred>
