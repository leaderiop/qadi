# ADR-QD-241 — The dock model is public, incremental, batched through an injected frame, bounded, and counts its drops by stage

> **Document Control**
>
> | Property       | Value                                                              |
> | -------------- | ------------------------------------------------------------------ |
> | Document ID    | QADI-ADR-241                                                       |
> | Revision       | 1.10                                                                |
> | Effective Date | 2026-12-05                                                         |
> | Status         | Accepted — amends ADR-QD-099, ADR-QD-173, ADR-QD-185, ADR-QD-191, ADR-QD-193, ADR-QD-222, ADR-QD-237; amended 2026-12-05 (ADR-QD-242: the model gains the `connection` and `explanation` stores); amended 2026-12-08 (ADR-QD-247: the pin, diff, replay and coverage stores); amended 2026-12-10 (ADR-QD-248: the matrix store, the who-can store, the faults store, the sandbox lane store, the candidates accumulator and the subjects input) |
> | Author         | Qadi Engineering                                                   |
> | Classification | Architecture Decision Record                                       |
> | Change History | 1.10 (2026-12-15): Note: the model as built, twenty-six stores, thirty-three ModelBounds rows, fifteen configure steps, DockModelOptions with pinStorage, runForEachArray (CCR-QD-622)<br>1.9 (2026-12-10): Note: amended by ADR-QD-248, the sandbox lane store and its bounds row (CCR-QD-568)<br>1.8 (2026-12-10): Note: amended by ADR-QD-248, the faults store and its bounds row (CCR-QD-568)<br>1.7 (2026-12-10): Note: amended by ADR-QD-248, the who-can store and its bounds row (CCR-QD-568)<br>1.6 (2026-12-10): Note: amended by ADR-QD-248, the matrix store, the candidates accumulator and the subjects input (CCR-QD-568)<br>1.5 (2026-12-08): Note: amended by ADR-QD-247, the pin, diff, replay and coverage stores and their bounds (CCR-QD-561)<br>1.4 (2026-12-05): Note: amended by ADR-QD-242 (CCR-QD-544)<br>1.3 (2026-12-05): point 4: the status is Reading or Stopped either way, and no state is named Ended<br>1.2 (2026-12-05): an as-built amendment: eight places the code is more exact than the first wording (CCR-QD-539)<br>1.1 (2026-12-05): the Measured addendum: B1 passes at 1.034 and B2 at 5.852 ms over 5 runs each, criteria unedited (CCR-QD-536)<br>1.0 (2026-12-05): accepted, with the two benchmarks pre-registered before any model code (CCR-QD-536) |

---

## Context

The dock's headless model (`makeDockModel`, [ADR-QD-047](./047-a-headless-devtools-model.md)) was built for a panel that
renders a few hundred records. Four things stop it serving a host that wants the model without the panel, or a timeline of
thousands of records.

- **Pairing is quadratic.** `DockSession` calls `pairedEntries` on every timeline publish, and `pairedEntries` rescans the
  whole retained window to join the two halves of one decision told in two places. The cost per accepted record grows with the
  window (DVMOD-01).
- **A backlog is one record at a time.** `ingestAll` reduces `ingest`, so a 5,000-record backlog publishes 5,000 snapshots, and
  a live chunk publishes once per record (DVMOD-02).
- **Nothing says what a store holds or how much it may.** The model has eleven stores and no reading of their capacity or
  occupancy (DVMOD-03), and a record that is lost between the wire and a published snapshot is counted by core's
  `DroppedRecords` for the server's two stages and by nothing for the model's own (DVDATA-07).
- **The model is private.** `makeDockModel` is not exported, so a host that is not the React dock cannot build it, and the
  lens it owns ([ADR-QD-193](./193-the-highlight-lens-is-a-headless-session-the-dock-model-owns.md)) cannot be driven by
  anything but the dock (DVMOD-04). The questions cadence takes any number a host passes, including one that is a hot loop or a
  poll that never fires (DVMOD-07).

Phase 120 supplied the pieces this record builds on: `GapCount`, `DroppedRecords` and `SourceRead.dropped`
([ADR-QD-237](./237-the-devtools-source-is-fetch-based-states-its-connection-and-counts-its-gaps.md)), `evaluationId` as the
decision's identity, and a capacity that is refused before anything moves
([ADR-QD-191](./191-a-timeline-store-owns-its-capacity.md)).

The gate registry contract and the join by key that the questions store reads are
[ADR-QD-239](./239-the-gate-registry-contract-lives-in-core-keyed-by-the-policys-reference-identity.md)'s and
[ADR-QD-240](./240-effect-ui-registers-its-gates-and-counts-its-hydration-where-the-dock-reads-it.md)'s, not this record's.

## Decision

**The timeline store maintains pairing incrementally, accepts a batch in one pass, and is fed per frame when a host injects
one. Every store reports its bound, every lost record is counted by the stage that lost it, and the model, its options and
every type its members name are public.** Nine points follow, each with what it rejects. Point 6 is the measurement the
first three are judged by, and it is written before any model code.

### 1. Pairing is keyed by the decision's identity and maintained by the store

"Keyed by question" in the requirement means the decision's identity. Phase 120 made `evaluationId` the decision id, and
pairing is one decision told in two places. A key over policy, resource and subject would pair repeats of the same question
that the old pairing correctly keeps apart, so the differential oracle (point 2) could not hold.

- A package-private `PairIndex` holds a `Map` from `evaluationId` to its entries in timeline order, and each family's
  `disagrees`. The store updates it on every insert and on every eviction, in the same step as the entries themselves, so the
  two cannot disagree between publishes.
- `TimelineStore` gains `paired(): ReadonlyArray<PairedEntry>`, the same reference until the next publish. `DockSession` reads
  it and stops calling `pairedEntries`.
- The public `pairedEntries` and `pairsOf` keep their signatures and their outputs, reimplemented as one linear grouping
  pass.

Rejected: a key over policy, resource and subject (it changes what is paired); recomputing pairs per publish with a faster
scan (the cost stays linear in the window per record).

### 2. The old pairing stays in tests as the differential oracle

Today's quadratic `pairedEntries` and today's `ingest`-by-reduce are copied verbatim into `packages/devtools/test/oracle/`,
test scope only. A fast-check property over random arrival orders, duplicates, backlog and live overlap, small capacities (so
evictions happen), orphan obligations and several environments asserts that the store's `paired()` and `getSnapshot()` equal
the oracle's. The run count and the number of comparisons are recorded in the plan's summary. The bulk insert (point 3) is
checked against the per-record oracle the same way. This is the rule that a rewrite of a function whose output must not move
keeps the old function as the thing it is tested against.

### 3. A bulk insert, and the backlog in one call

`TimelineStore.acceptMany(records)` folds a batch in one pass: dedupe by slot through a key index, sort the batch with
`sinkRecordOrder`, merge into the retained entries, join orphans, bound once, update the `PairIndex`, publish once.
`ingestAll` becomes the same bulk path, with the result reducing `ingest` would give, which the oracle checks. `runSource`
hands the backlog to `acceptMany` in one call. `accept(record)` stays for one record.

The consequence a reader will meet is that a multi-record backlog or live chunk publishes once, so a listener sees one snapshot
holding the whole batch and no intermediate snapshot. A listener that throws on a batch ends the read with the whole batch
already in the snapshot, where it used to end it after the first record.

### 4. Per-frame batching through an injected frame effect, synchronous chunks by default

`makeTimelineFeed(options?)` and `makeDockModel(options?)` take `{ nextFrame?: Effect.Effect<void> }` at construction. It is
a construction option and not an input, because a scheduler does not change across `configure`.

- **Absent** (headless hosts, the CLI, tests): every chunk the source's live stream yields is one `acceptMany`
  (`Stream.runForEachChunk`), so delivery stays synchronous with the pull.
- **Present** (the island passes `requestAnimationFrame` wrapped in `Effect.callback` with its cancel): live records go to a
  pending batch bounded by the timeline's capacity, because nothing older could be shown. One flusher fiber in the feed's scope
  waits for a non-empty batch, then for `nextFrame`, then calls `acceptMany` once. It never loops while idle. Overflow drops the
  oldest pending records and counts them as `backgrounded` (point 7).

The model is runtime-neutral and deterministic under `TestClock`: it calls no `setTimeout` and no `requestAnimationFrame`.

Rejected, each for its own reason:

- **A `Context.Reference` scheduler.** AGENTS.md section 2 forbids `Context.Reference`.
- **`Stream.groupedWithin`.** It paces by the clock and is not aligned to a frame.
- **Batching on by default.** It would change every headless host's timing for no gain.

### 5. Every store is bounded and reports it, through one derived store, `bounds`

`DockModel.bounds` is a `ReadableStore<ModelBounds>`: one row per store, keyed by a closed union of the model's store names,
each row a closed `StoreBound`.

- `Ring { capacity, occupancy }` for a model-owned accumulator: `timeline` (entries over capacity), the pending batch
  (pending over capacity), the `PairIndex` (indexed entries over capacity), the sightings rail (rows over the timeline
  capacity plus declared policies) and the port-call log (rows over `DEFAULT_PORT_CALL_CAPACITY`, when diagnostics sample it).
- `Mirror { occupancy }` for a store that holds one host input and nothing beyond it: `questions` (the registry's own array
  and the asked list) and `roles` (the catalogue's list). The host's input is the bound and the model adds no growth.
- `Fixed {}` for a store with no collection: `dock`, `explorer`, `simulation`, `lens`, `diagnostics`, `timelineStatus`,
  `services`, `hydration` and `drops`.

`bounds` is recomputed once per publish of its parents, once per batch and never per pending record. A store added to the model
without a row is a compile error: the table is a `Record` over the closed name union with no default row.

Rejected: a cap on the questions store. It would break "`instances` is the registry's own array", which the join
characterisation pins, for lists a host already bounds; `@qadi/react`'s `maxTrackedQuestions` bounds `asked()`.

### 6. Pre-registered measurements

These are fixed here, and committed as data in `packages/devtools/bench/model.workloads` and
`packages/devtools/bench/model.criteria.json`, before any `packages/*/src` edit of the phase. A criterion fixed after a
measurement proves nothing (the rule of v1.3 and v1.12, and the form of
[ADR-QD-073](./073-the-fnuntraced-exception-is-measured.md)'s addendum). The bench files that will produce the keys are
`packages/devtools/bench/Pairing.bench.ts` and `packages/devtools/bench/Backlog.bench.ts`, and their test titles and bench
names are exactly the keys below, one `<test title> :: <bench name>` per line, in `scripts/bench/analyze.mjs`'s format.

```
one decision into a full store :: pair index, N = 500
one decision into a full store :: pair index, N = 1000
one decision into a full store :: pair index, N = 2000
one decision into a full store :: pair index, N = 5000
the oracle's pairing, before :: pairedEntries, N = 500
the oracle's pairing, before :: pairedEntries, N = 1000
the oracle's pairing, before :: pairedEntries, N = 2000
the oracle's pairing, before :: pairedEntries, N = 5000
a 5,000-record backlog :: acceptMany into an empty store
```

The four `oracle` rows are the recorded "before" and gate nothing.

**B1, pairing is flat in the window (DVMOD-01).** One decision record is accepted into a store at steady state holding N
entries with capacity N, so each accept evicts one, for N in {500, 1000, 2000, 5000}, with 10% of the records sharing an
`evaluationId` across two environments. What is timed is the `PairIndex` insert and evict plus recomputing the touched
family's rows, and not the snapshot array copy, which is per publish. **Criterion:** the median of per-run minima at N = 5000
is at most 1.5 times the median of per-run minima at N = 500, over at least 3 runs.

**B2, a backlog publishes in under 100 ms (DVMOD-02).** 5,000 records go through `acceptMany` into an empty store of capacity
5,000 with one subscriber: decisions on `allOf(hasRole, hasPermission)` with a trace, 10% paired across two environments, 2%
obligation records, arrival shuffled against time order. What is timed is the whole call: sort, merge, `PairIndex`, one
publish. **Criterion:** the median of per-run minima is under 100 ms, over at least 3 runs.

**The statistic is the median of per-run minima** (`latency.min` of each run), the statistic `analyze.mjs` already decides by,
because one stalled run swings a mean or a median of means. The reader is `node scripts/bench/criteria.mjs
packages/devtools/bench/model.workloads packages/devtools/bench/model.criteria.json <run.json>...`. It reads the criteria from
the committed file and not from its arguments, refuses fewer than 3 runs of a named workload or a workload the file does not
name (exit 2), and exits 1 on a miss and 0 on a pass. Its `--self-test` runs in `pnpm check`. `pnpm bench` does not.

The runs are made on the development host (macOS) with the Node version `pnpm` resolves, and the host, the Node version, the
raw numbers, the run count and the verdict are recorded in the addendum below. **A miss is recorded as a miss, and the
criteria are not retuned after a measurement.** The guard that does run in `pnpm check` is the oracle property of point 2 and
a unit test that a 5,000-record backlog publishes exactly once.

#### Measured

Measured 2026-12-05 by `packages/devtools/bench/Pairing.bench.ts` and `packages/devtools/bench/Backlog.bench.ts`, whose test
titles and bench names are the keys above, unchanged. `model.workloads` and `model.criteria.json` are the files committed in
`ddf7e0d8`, before any `packages/*/src` edit of the phase, and are unedited here. Both criteria **pass**.

**Conditions.** Apple M3 Pro (12 cores), macOS 26.6.2, `node v26.13.0`, `vitest/5.1.0` (`vitest bench --run`, tinybench
`time` 1000 ms, `warmupTime` 300 ms), **5 runs of each bench file**, taken one after the other and alternating between the two
files, with no other bench or Stryker run of this repository started (each run refused to start beside one). The host was **not
quiet**: other, unrelated processes held its one-minute load average between 26 and 70 for the whole of the measurement
(`bench/*.load-before` and `*.load-after` keep it for every run), which is the condition `analyze.mjs`'s median of per-run
minima is chosen to absorb. A first pairing run taken while a mutation run of another working tree was still going (load above
40) was set aside unread, and so was an aborted first pass whose backlog bench failed its own setup check (its obligation
records targeted decisions the backlog did not hold) and was corrected and redone; both happened before any verdict existed,
and no run was dropped after one was read. Every run taken since is counted here. The run files are `.planning/phases/QD-121-model/bench/{pairing,backlog}-{1..5}.json` and the reader's
output is `criteria.tsv` there.

**Statistic: the median of per-run minima, over 5 runs.**

| Workload | Median of per-run minima |
| -------- | ------------------------ |
| one decision into a full store :: pair index, N = 500 | 1.250 us |
| one decision into a full store :: pair index, N = 1000 | 1.250 us |
| one decision into a full store :: pair index, N = 2000 | 1.292 us |
| one decision into a full store :: pair index, N = 5000 | 1.292 us |
| the oracle's pairing, before :: pairedEntries, N = 500 | 646.916 us |
| the oracle's pairing, before :: pairedEntries, N = 1000 | 2604.500 us |
| the oracle's pairing, before :: pairedEntries, N = 2000 | 8933.625 us |
| the oracle's pairing, before :: pairedEntries, N = 5000 | 67532.250 us |
| a 5,000-record backlog :: acceptMany into an empty store | 5.852 ms |

**Verdicts** (`node scripts/bench/criteria.mjs packages/devtools/bench/model.workloads packages/devtools/bench/model.criteria.json
.planning/phases/QD-121-model/bench/*.json`, exit code 0):

| Criterion | Requirement | Statistic | Bound | Runs | Verdict |
| --------- | ----------- | --------- | ----- | ---- | ------- |
| B1 | DVMOD-01 | 1.034 | at most 1.5 | 5 | **pass** |
| B2 | DVMOD-02 | 5.852 ms | under 100 ms | 5 | **pass** |

**What the numbers say, and what they do not.** The index's cost per decision did not move from 500 to 5,000 entries (the
ratio is 1.034, against a bound of 1.5), where the oracle's whole-timeline pairing it replaces grew about 104-fold over the same
range (a quadratic: roughly 4x per doubling), and at N = 5,000 the index costs about 1/52,000 of the oracle. The backlog folds
and publishes in 5.9 ms, about 17 times under the bound. Both are measured on the `PairIndex` functions and on `acceptMany`
directly, so neither says what a React render of the result costs: the criteria never claimed it. A pass leaves the
pre-registered section above as written.

### 7. The drop ledger counts every lost record by the stage that lost it

A new `DropLedger` in `packages/devtools/src/model/DropLedger.ts` holds four stages, each a core `GapCount`
(`Exact { count } | Unknown`).

| Stage | What it counts | Certainty |
| ----- | -------------- | --------- |
| `serverQueue` | records the server's per-connection queue dropped | carried from `SourceRead.dropped`, core's `DroppedRecords`, never recomputed ([ADR-QD-237](./237-the-devtools-source-is-fetch-based-states-its-connection-and-counts-its-gaps.md)); a source with no `dropped` reads `Unknown`, as `Source.ts`'s `UNCOUNTED` does |
| `disconnectGap` | records lost in a reconnect gap | the same carrying; `Unknown` when the gap is unrecoverable |
| `clientRing` | records handed to the model that no published snapshot ever held: evicted inside the batch that delivered them, or sorted below the retained window of a full ring | always `Exact` |
| `backgrounded` | records dropped from the pending batch while it waited for a frame (point 4) | always `Exact` |

The two server stages are read after each `acceptMany` and never polled on their own.

**Never counted anywhere:** retention eviction (an entry a published snapshot held and a newer one pushed out), which is the
bound working and which the requirement excludes, and a duplicate slot.

`dropTotal(ledger): DropTotal` answers a closed `Data.taggedEnum`: `Exact { count }` when every stage is exact, else
`AtLeast { count }` with the sum of the exact stages. The words are a model function, `describeDrops`: `AtLeast { 0 }` reads
"unknown" and never "0 dropped", and `AtLeast { n }` reads "at least n, and a gap of unknown size", with each stage named. A
total never says "0 dropped" when it does not know (INV-QD-475).

The ledger belongs to the current read: a new source or a capacity change resets it. `clear`, the view's own command, does
not, because emptying the view recovers nothing.

It is exposed as the model's store `drops`, a `ReadableStore<DropLedger>` fed by the timeline feed as `timelineStatus` is, and
`TimelineFeed` exposes the same store. The current React dock's timeline status line renders `describeDrops`, so a viewer sees
it in this release; the status strip of a later phase renders the same value.

Rejected: putting `clientRing` and `backgrounded` in core's `DroppedRecords` (they are the model's buffers, which core cannot
see); a plain number total (a number cannot say "at least" after an unrecoverable gap); counting retention eviction.

### 8. The model is public, with its options, and the lens keeps its owner

`makeDockModel(options?: DockModelOptions)` is exported from the devtools root, with
`DockModelOptions = { nextFrame?: Effect.Effect<void> }`. A host builds it in a `Scope`, drives it with `configure` and reads
its stores, with no rendering.

Every type a `DockModel` member names becomes public, so declaration emission names nothing private (TS2883). The list of
record is the surface comparison (`scripts/surface-diff.mjs`); it starts with `DockModel`, `DockModelInputs`,
`DockModelOptions`, `TimelineStore`, `DockSession`, `ExplorerSession`, `HeldChoiceStore`, `LensSession`, `LensSnapshot`,
`ReadableStore`, `QuestionsSnapshot`, `QuestionRow`, `GatesView`, `QuestionsView`, `GateGroup`, `ServicesView`,
`HydrationView`, `TimelineStatusReadout`, `DropLedger`, `DropTotal`, `ModelBounds` and `StoreBound`, and adds whatever the build
names. The values are `makeDockModel`, `LensSnapshot`, `pickedOf`, `isPicking`, `GatesView`, `QuestionsView`, `DropTotal`,
`StoreBound`, `dropTotal`, `describeDrops` and the interval bounds of point 9.

**The lens is amended, not broken** ([ADR-QD-193](./193-the-highlight-lens-is-a-headless-session-the-dock-model-owns.md)).
`makeLensSession` stays package-private and only `makeDockModel` builds one, so "the dock model owns it" holds. What changes is
reach: `model.lens` is public through `DockModel`, with `LensSession`, `LensSnapshot`, `pickedOf` and `isPicking`, so the
island and a host's own adapter drive it. Its transition table, the reveal and the unmount exit are unchanged.

### 9. The questions cadence is bounded, and so is the diagnostics poll

One validator, an integer number of milliseconds in `[1, 600_000]`. Anything else (`0`, a negative, a fraction, `NaN`,
`Infinity`, or more than ten minutes) throws at `configure` before anything moves, with a message naming the option, the value
and the range, as `effectiveCapacity` does ([ADR-QD-191](./191-a-timeline-store-owns-its-capacity.md)) and
`checkedReadBounds` does. It applies to `questionsIntervalMillis` in `completeDockInputs` and in `makeGatesFeed`'s
`configure`, and to the diagnostics poll's `intervalMillis` in `makeDiagnosticsFeed`'s `configure` and in `pollDiagnostics`.
The two bounds are exported constants, `MIN_INTERVAL_MILLIS` (1) and `MAX_INTERVAL_MILLIS` (600_000). `syncTimeout` is already
bounded, by Phase 120.

The floor is 1 and not a frame, because existing tests pace the feeds at 5 to 20 ms under `TestClock`, and the danger being
closed is a hot loop or a poll that never fires, not a fast one. Rejected: a typed `Result` refusal, because `configure` is a
synchronous `void` command and its capacity already throws; a 16 ms floor, which is test churn for no safety.

## Consequences

**Breaking for `@qadi/devtools`**, with no shim, and the changeset says so: a backlog or a live chunk publishes once;
`questionsIntervalMillis` and `intervalMillis` outside `[1, 600_000]` throw at `configure`; `makeDockModel` and its member
types are public (minor). The ordering changes in point 3 are the only existing expectations that move because of this record.

**The model is a published contract.** A name added to a `DockModel` member is a name in the public surface, and a store added
without a `bounds` row does not compile.

**The model's cost is measured before it is written.** Point 6 is fixed, and a miss is a finding, not a retune.

**Records amended.** [ADR-QD-099](./099-entry-points-are-a-closed-list.md) (the devtools root's named list carries the model;
the entry-points table is unchanged), [ADR-QD-173](./173-the-devtools-headless-interface-is-its-feeds.md) (the headless
interface is the feeds and the model), [ADR-QD-185](./185-the-dock-models-computed-stores-are-derived-stores.md) (the derived
stores gain `bounds`), [ADR-QD-191](./191-a-timeline-store-owns-its-capacity.md) (the bulk insert and its bound),
[ADR-QD-193](./193-the-highlight-lens-is-a-headless-session-the-dock-model-owns.md) (the lens's reach),
[ADR-QD-222](./222-the-gates-feed-alone-owns-what-has-been-asked.md) (the cadence is bounded, and the join keys by `gateKeyOf`)
and [ADR-QD-237](./237-the-devtools-source-is-fetch-based-states-its-connection-and-counts-its-gaps.md) (two stages complete
into four). BEH-QD-700's list of stores grows by `drops` and `bounds`.

## Amendment, as built (2026-12-05, CCR-QD-539)

Eight points differ from the wording above, each found by building it and each pinned by a test. None reverses a decision; each
states what the record said less exactly than the code does. The behaviours are BEH-QD-923 to BEH-QD-932.

- **The batch is not sorted ahead of its fold (point 3).** "Sort the batch with `sinkRecordOrder`, merge into the retained
  entries, bound once" answers a different timeline for a batch where one record's fate depends on an earlier one's, and fails
  the oracle property within three runs (a capacity of one, two records of one instant). The bulk insert walks the batch once, in
  arrival order, against indexes of the evaluations it names, and each newcomer lands by a binary search on a working list with
  an eviction cursor: one pass of the same order of work, and the same timeline the per-record fold gives (BEH-QD-923).
- **The flusher is per read, and a read in frame mode never ends by itself (point 4).** One flusher is forked inside each read, with
  the source's run, and not once into the feed's scope: a flusher outside the read cannot end it when a listener throws on a
  flush, and a read that outlived its source's scope would hold a connection open. The flusher keeps the read alive after the
  source's stream ends so records still pending are flushed, so the read itself never ends on its own in frame mode; the status is
  `Reading` or `Stopped` either way, and a source that ends by itself with no frame leaves it at `Reading` too
  (BEH-QD-925).
- **`ModelBounds` has seventeen rows, and its name union is written out (point 5).** The thirteen stores and the four accumulators
  `pendingBatch`, `pairIndex`, `sightings` and `portCalls`. `ModelStoreName` is not derived from `DockModel`, because a type
  import back is a cycle `madge` counts; a store without a row is a compile error at the `bounds` compute, whose return type is a
  row for every store member, and a test pins the union against the model's members in both directions. The pending batch is
  stated against its own bound, and `configure` has nine steps and ends with `bounds.refresh()` (BEH-QD-926).
- **The ledger is read as a difference (point 7).** The feed keeps a baseline of the store's cumulative `lost()` and the batch's
  `overflow()` at each read's start and states the difference, so a restart, a `clear` or a host calling the public store cannot
  corrupt a read's ledger. `ingestMany` reports `lost` even when no entry changed (BEH-QD-927).
- **The public types are twenty-nine names, not the starting list (point 8).** The list was found by walking the members' types
  with the compiler API until no package-private name was left; thirteen names beyond the starting list are public, two of them
  needing an `export` in their own modules (BEH-QD-930).
- **The interval check runs at five sites (point 9).** `completeDockInputs` (the questions interval, then the diagnostics one,
  before any step runs), `makeGatesFeed`'s configure, `makeDiagnosticsFeed`'s configure and `runDiagnostics`, the poll itself;
  there is no `pollDiagnostics`. The poll's refusal is a defect of the run, raised ahead of the layer's build, and every path the
  dock takes is refused earlier (BEH-QD-929).
- **Agreement with `evaluate` is a test-scope corpus (BEH-QD-932).** A closed `AgreementFeature` union with a `Record` of runners
  over it, so a new verdict-producing feature without a runner does not compile.
- **A guard's key is held by INV-QD-474, a drop total by INV-QD-475.**

## Alternatives considered

- **Per-frame batching on by default.** Rejected in point 4: every headless host's timing changes for no gain.
- **A cap on host-mirrored stores.** Rejected in point 5: the host's input is the bound.
- **Counting retention eviction as a drop.** Rejected in point 7: it is the bound working, and it would make a healthy
  full ring read as loss.
- **Deciding the benchmarks after the model.** Rejected in point 6: a criterion fixed after a measurement proves nothing.

## What enforces it

The oracle property (point 2) holds pairing and the bulk insert to the old outputs. `scripts/bench/criteria.mjs --self-test`
holds the reader that decides point 6, in `pnpm check`. A store without a `bounds` row, a stage added to the ledger without a
reader and a member type left private are compile errors. The packed consumer in the package-install check builds a model,
configures it with `sourceFromRecords` and reads `timeline`, `drops` and `bounds`.

## Related

[ADR-QD-047](./047-a-headless-devtools-model.md), [ADR-QD-073](./073-the-fnuntraced-exception-is-measured.md),
[ADR-QD-099](./099-entry-points-are-a-closed-list.md), [ADR-QD-173](./173-the-devtools-headless-interface-is-its-feeds.md),
[ADR-QD-185](./185-the-dock-models-computed-stores-are-derived-stores.md), [ADR-QD-191](./191-a-timeline-store-owns-its-capacity.md),
[ADR-QD-193](./193-the-highlight-lens-is-a-headless-session-the-dock-model-owns.md),
[ADR-QD-222](./222-the-gates-feed-alone-owns-what-has-been-asked.md),
[ADR-QD-237](./237-the-devtools-source-is-fetch-based-states-its-connection-and-counts-its-gaps.md),
[ADR-QD-239](./239-the-gate-registry-contract-lives-in-core-keyed-by-the-policys-reference-identity.md),
[ADR-QD-240](./240-effect-ui-registers-its-gates-and-counts-its-hydration-where-the-dock-reads-it.md). BEH-QD-923 to
BEH-QD-932 and INV-QD-475 state what it decides.

> **Note (2026-12-05, ADR-QD-242, CCR-QD-544).** The model gains two stores, `connection` (a closed view of the source's state) and `explanation` (a closed explanation of an empty or failed dock), so its stores grow from thirteen to fifteen, each with a `ModelBounds` row, and BEH-QD-700's list grows with them. The names the island reads from the model are made public. The text above is history and stays as written. See [ADR-QD-242](./242-the-dock-island-a-renderer-chosen-by-a-pre-registered-spike-in-its-own-package.md).

> **Note (2026-12-08, ADR-QD-247, CCR-QD-561).** The model gains four stores, `pins`, `policyDiff`, `impactReplay` and `coverage`, and two
> accumulators that are not members of it, `storedPins` and `coverageNodes`, each a `Ring` row of `ModelBounds` with its bound: `pins`
> `PIN_BOUND` (200), `storedPins` `PIN_TEXT_BOUND` (1,000,000 characters of stored text), `policyDiff` `DIFF_QUESTION_BOUND` (500
> candidate questions), `impactReplay` `REPLAY_FLIP_BOUND` (200 listed flips), `coverage` `COVERAGE_REVISION_BOUND` (50 revisions) and
> `coverageNodes` `COVERAGE_NODE_BOUND` (2,000 nodes per revision). `ModelStoreName` and `ModelAccumulatorName` grow with them (a store
> without a row is still a compile error), and BEH-QD-700's and BEH-QD-926's lists are restated when the stores are built. The text
> above is history and stays as written. See [ADR-QD-247](./247-policy-work-pins-export-as-a-test-a-diff-witnessed-by-evaluation-impact-replay-and-session-coverage.md).

> **Note (2026-12-10, ADR-QD-248, CCR-QD-568).** The model gains one store, `matrix` (a `MatrixSession`), and one accumulator that is not a
> member of it, `candidates`, each a `Ring` row of `ModelBounds`: `matrix` `MATRIX_CELL_BOUND` (2,000 cells) and `candidates`
> `CANDIDATE_BOUND` (200 subjects). `DockModelInputs` gains `subjects`, the host's `SubjectDirectory`, read only under the who-can grant, and
> `configure` re-reads it with the catalogue and the ports. `ModelStoreName` and `ModelAccumulatorName` grow with them, so a store without a
> row is still a compile error, and BEH-QD-700's list is restated. The text above is history and stays as written. See
> [ADR-QD-248](./248-exploring-a-matrix-and-who-can-in-the-sealed-environment-port-faults-as-scripted-doubles-and-a-development-only-sandbox.md).

> **Note (2026-12-10, ADR-QD-248, CCR-QD-568).** The model gains a second store, `whoCan` (a `WhoCanSession`), a `Ring` row of
> `ModelBounds` of `CANDIDATE_BOUND` (200 rows) over the rows its held answer holds, so the model holds twenty-three stores and
> `ModelBounds` thirty rows, `whoCan` after `matrix`. `ModelStoreName` grows with it, so a store without a row is still a compile error,
> and BEH-QD-700's list is restated. The text above is history and stays as written. See
> [ADR-QD-248](./248-exploring-a-matrix-and-who-can-in-the-sealed-environment-port-faults-as-scripted-doubles-and-a-development-only-sandbox.md).

> **Note (2026-12-10, ADR-QD-248, CCR-QD-568).** The model gains a third store, `faults` (a `FaultsSession`), a `Fixed` row of
> `ModelBounds`, because it holds at most one fault per port and so cannot grow, so the model holds twenty-four stores and
> `ModelBounds` thirty-one rows, `faults` after `whoCan`. The store persists nothing and empties when the model's scope closes.
> `ModelStoreName` grows with it, so a store without a row is still a compile error, and BEH-QD-700's list is restated. The text above is
> history and stays as written. See
> [ADR-QD-248](./248-exploring-a-matrix-and-who-can-in-the-sealed-environment-port-faults-as-scripted-doubles-and-a-development-only-sandbox.md).

> **Note (2026-12-10, ADR-QD-248, CCR-QD-568).** The model gains a fourth store, `sandboxLane` (a `SandboxLane`), a `Ring` row of
> `ModelBounds` of `SANDBOX_LANE_BOUND` (500 entries) over the decisions the sandbox made, oldest evicted first, so the model holds
> twenty-five stores and `ModelBounds` thirty-two rows, `sandboxLane` after `faults`. It is the one store a sandbox record reaches, and no
> traffic consumer reads it. `ModelStoreName` grows with it, so a store without a row is still a compile error, and BEH-QD-700's list is
> restated. The text above is history and stays as written. See
> [ADR-QD-248](./248-exploring-a-matrix-and-who-can-in-the-sealed-environment-port-faults-as-scripted-doubles-and-a-development-only-sandbox.md).

> **Note (2026-12-15, CCR-QD-622): the model as built, read against the code.** The notes above stop at twenty-five stores and thirty-two
> `ModelBounds` rows. The model holds twenty-six stores: those the notes name, `grants` and `whyNot`
> ([ADR-QD-246](./246-explaining-a-decision-why-not-verified-remedies-a-trace-a-diff-and-a-page-pause.md), the latter a `Ring` row of
> `WHY_NOT_BRANCH_BOUND`), and `commands`
> ([ADR-QD-249](./249-beyond-the-browser-a-cli-a-loopback-proxy-and-a-read-only-mcp-server-over-the-same-models.md), BEH-QD-1075, a `Ring`
> row of `COMMAND_INDEX_BOUND`), with seven accumulators (`pendingBatch`, `pairIndex`, `sightings`, `portCalls`, `storedPins`,
> `coverageNodes`, `candidates`), so `ModelBounds` holds thirty-three rows (`ModelStoreName` and `ModelAccumulatorName` in
> `packages/devtools/src/model/ModelBounds.ts`). `configure` has fifteen steps, not the amendment's nine, and still ends with
> `bounds.refresh()` (`DockModel.ts`). `DockModelOptions` is `{ nextFrame?, pinStorage? }` (point 8 names `nextFrame` alone;
> `pinStorage` is [ADR-QD-247](./247-policy-work-pins-export-as-a-test-a-diff-witnessed-by-evaluation-impact-replay-and-session-coverage.md)'s).
> Point 4's `Stream.runForEachChunk` is `Stream.runForEachArray` in `effect` 4.2.0 (`TimelineStore.ts` `runSource`). The text and the
> notes above are history and stay as written.
