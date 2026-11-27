# Architecture Research: v1.12 Arch Wave 17 (Phases 92-99, ARCH-139..146)

**Domain:** eight internal architecture deepenings of an existing Effect v4 authorization monorepo (Qadi)
**Researched:** 2026-11-27 (base `main` at `866622ef`, branch `arch-wave-17`; every line number re-read at that commit)
**Confidence:** HIGH for integration points, file lists, importer lists and every madge verdict (each acyclicity or cycle claim below was run, see "Madge verdicts"). MEDIUM for the exact interface shape of Phases 93, 95, 97 and 98 (several valid shapes, one recommended; the planner's discuss step decides). Phase 98's go/no-go is open by design (D5).

No source was edited. Scratch experiments ran on copies of `packages/*/src` under the session scratchpad; `git status` shows no source change from this research.

## How to read this

Each phase section answers, in order: the new interface shape (described, not final code), what moves where, which callers and tests change, the import graph before and after with the madge verdict, what stays behind the seam, and the build order inside the phase (characterise, move, delete). The cross-phase file-overlap table and the D3 verdict come after the eight sections.

## Wave-wide integration facts (apply to every phase)

- **Baseline:** `pnpm circular` is clean on `866622ef` (246 files, 68 resolver warnings, "No circular dependency found").
- **madge counts `import type` edges.** Run and confirmed on a two-file scratch pair: a type-only A-to-B-to-A pair is reported as a cycle. So "it is only a type import" never clears a move. This is the same fact ADR-QD-037 records and the reason `SignatureMatch.ts`, `ScopedLeaf.ts`, `UnwrittenRow.ts` and `CodecMade.ts` exist at all (each is a cycle-dodge leaf, see Phases 94 and 97).
- **Package-private is enforced by the closed `exports` map (ADR-QD-099).** Exporting a new name from a part-public module (`HydrationEngine.ts`, `AuditEntry.ts`, `Gates.ts`) does not make it public unless the root barrel names it. The named-barrel rule governs the barrels of `@qadi/core`, `@qadi/react`, `@qadi/audit` and `@qadi/devtools`; a move of a *public* name between modules re-groups the barrel line (one value group, then one type group, per module, in module-path then name order, ASCII) and must update the `Source` cell of its `spec/overview.md` row (gate 13, INV-QD-427).
- **Mutation scope decides how much a test change can hurt (XC-05).** `stryker.devtools.mjs` mutates `packages/devtools/src/model/**` (so Phases 92, 95 and the model half of 99 are measured; `src/react/**` is not). `stryker.react.mjs` mutates only six react files, of which `HydrationEvent.ts` is the only one these phases touch (`HydrationEngine.ts`, `GateWriter.ts`, `useGate.ts` are NOT mutated). `stryker.audit.mjs` and `stryker.config.mjs` mutate all of `packages/audit/src` and `packages/core/src`.
- **Budgets to touch in the same task as the change** (`scripts/check-house-style.mjs` + the AGENTS.md table, exact counts both ways): `NOT_CALLABLE_PIN_BUDGET` if a `.tst.ts` negative callable pin is added or removed (Phase 98's `PortAccess.tst.ts` row is 6, Phase 94's `AuditWriteOutcome.tst.ts` row is 3); `UNTRACED_BUDGET` is untouched unless a phase wrongly reaches for `Effect.fnUntraced` (none should); `SWITCH_BUDGET` is untouched (every new dispatch below is `Match`); `MODULE_STATE_BUDGET` counts `let`/`var` at module scope only, so a `const WeakSet` folded into `AuditEntry.ts` costs nothing.
- **Reserved numbering** (never run `scripts/next-id.mjs`): 92 = ARCH-139/ADR-205/CCR-484/BEH-796..800/INV-429..430, through 99 = ARCH-146/ADR-212/CCR-491/BEH-831..835/INV-443..444, as in `_WAVE17-CONTEXT.md`.

## Madge verdicts (all run, scratch copies, this session)

| # | Experiment (scratch copy of `packages/<p>/src`) | Result | Meaning |
|---|---|---|---|
| 0 | `pnpm circular` on the real tree | clean, 246 files | baseline |
| 1 | two-file type-only pair | cycle reported | `import type` counts |
| 2 | Phase 92: `Gates.ts` imports `type GatesSnapshot` from `GatesFeed.ts` | **2 cycles**: `Gates.ts > GatesFeed.ts` and `Diagnostics.ts > Gates.ts > GatesFeed.ts` | the join cannot read the feed's unions by importing them from the feed |
| 3 | Phase 92: the three types declared in `Gates.ts`, `GatesFeed.ts` imports them from `Gates.ts` | clean | the move that works |
| 4 | Phase 94: `CodecMade.ts` and `UnwrittenRow.ts` deleted, their importers re-pointed at `AuditEntry.ts`, `HostBatch.ts`, `AuditWriteOutcome.ts` | clean (22 files) | both folds are acyclic; no new edge is added, only edges removed |
| 5 | Phase 97: `SignatureHistory.ts` imports `LEAF_VERDICTS` from `LeafNeeds.ts` | **cycle** `LeafNeeds.ts > SignatureHistory.ts` | a port module cannot compute a leaf outcome through `LeafNeeds` |
| 6 | Phase 97: outcome type and row in leaf `SignatureMatch.ts`; `LeafNeeds.ts` imports it and stops importing `SignatureHistory.ts` | clean | the shape that works for the signature row |
| 7 | Phase 97 acted twin: new leaf `ActedMatch.ts` holding `ActedResult`, `ActedOutcome`, `actedRow`; `LeafNeeds.ts` and `DecisionHistory.ts` import it | clean | the acted row can follow, if it is in scope |
| 8 | Phase 99: `HydrationEvent.ts` stops importing `DeveloperSignals.ts`; `DeveloperSignals.ts` imports the moved hydration vocabulary types from `HydrationEvent.ts`; `HydrationSeedLookup` declared in `SeededQuestion.ts` | clean (20 files) | the vocabulary consolidation is acyclic in the direction `DeveloperSignals -> HydrationEvent` only |

Phases 93, 95, 96 add no import edge (93 exports in place, 95 moves state between functions, 96 moves a const within an existing edge `useGate.ts -> GateWriter.ts`), so no experiment was needed; the planner still runs `pnpm circular` as each phase's last verify.

---

## Phase 92 (ARCH-139, devtools): the gates join reads the feed's closed unions

### Today
`GatesFeed.ts` owns `RegistryRead` (Unwatched | Read | Failed), `AskedRead` (Unhanded | Read | Failed) and `GatesSnapshot { registry, asked }`. `DockModel.ts` (lines 264-310) flattens them with two `Match.type` projections (`registryInput`, `askedInput`) into the optional-field `JoinInput` that `Gates.ts` (305-372) defines: `gates?`, `failed?` ("when set it wins, and `gates` is ignored"), `questions`, `questionsFailed`, `unsampled`. `joinQuestions` re-checks `input.failed === undefined` twice. The invalid state "both `gates` and `failed`" is representable and documented rather than excluded.

### New interface shape
- `joinQuestions` takes the feed's snapshot, not a flattened record: one argument naming `{ feed: GatesSnapshot, supplied, unsampled }` (names are the planner's). Inside, `gatesViewOf` and the instances/`asking` decision are one `Match.type<RegistryRead>()` (`tagsExhaustive`, module scope, three arms), `questionsViewOf` one `Match.type<AskedRead>()` plus the supplied/unsampled precedence it already has (read, then failed, then unsampled, then absent). The "failed registry means no instances and `asking: undefined`" fact is then the `Failed` arm's, written once.
- `JoinInput`, `registryInput`, `askedInput`, `joinInputOf` are deleted. `JoinKey` stays in `DockModel.ts` (it is the derived store's identity key).
- **Keep `unsampled` folded in the key.** `makeDerivedStore` compares key fields by identity and `joinQuestions` returns a fresh object, so an unfolded flag would recompute and republish a new snapshot on every status flip while supplied questions exist. The rule "unsampled only matters with no supplied questions" is computed once (`DockModel.ts` ~409) and consumed by the join; to make it genuinely one statement, export the fold from `Gates.ts` (a one-line pure function the key calls) rather than restating it. The planner confirms with a characterisation test that a status flip with supplied questions publishes nothing.

### What moves where
- `RegistryRead`, `AskedRead`, `GatesSnapshot` move from `GatesFeed.ts` into **`Gates.ts`** (type-level move; `Data.taggedEnum` constructors move with them). `GatesFeed.ts` then imports them from `Gates.ts`, which it already does for `AskedQuestionLike`, `GateInstanceLike`, `GateRegistryLike`. `GatesFeedInputs`, `completeGatesInputs`, `GatesFeed`, `makeGatesFeed` stay.
- Alternative considered and not recommended: a new leaf `GatesRead.ts`. Equally acyclic, but `Gates.ts` already owns the vocabulary types these unions mention and is their only consumer besides the feed. Choose it only if `Gates.ts` is judged too large (372 lines today).
- `packages/devtools/src/index.ts` lines 52-53: `AskedRead`, `RegistryRead` (value group) and `GatesSnapshot` (type group) are re-grouped under `./model/Gates.ts`; `makeGatesFeed`, `GatesFeed`, `GatesFeedInputs` stay under `./model/GatesFeed.ts`. `spec/overview.md` rows 923-924 change their `Source` module (gate 13).

### Callers and tests that change
- Src: `Gates.ts`, `GatesFeed.ts`, `DockModel.ts`, `index.ts`. `PortCards.ts` only mentions `joinQuestions` in a comment.
- Tests: `test/model/Gates.test.ts` (21 `joinQuestions` references: build inputs through one helper that makes a `GatesSnapshot`), `test/react/Lens.adapter.test.tsx` (2), `test/react/Lens.questions.characterisation.test.tsx` (2). `test/react/questionsPanelInput.ts` deliberately does not call the join (unchanged). `test/surface.tst.ts` line 176 pins `joinQuestions` as NOT exported (unchanged and still true). `GatesFeed.test.ts`, `ConfigureRule.test.ts`, `DockModel.test.ts` import `RegistryRead`/`AskedRead` through the index or `GatesFeed.ts`; re-point any `../../src/model/GatesFeed.ts` type import.
- Spec: ADR-QD-162 and ADR-QD-169 D6-7 are amended by ADR-QD-205 (neither decided the record's shape).

### Import graph
Before: `Gates.ts` -> {Catalogue, Verdict}; `GatesFeed.ts` -> {ConfigurePrologue, Diagnostics, ExternalStore, Gates (types), SupersedingRun}; `Diagnostics.ts` -> `Gates.ts` (type); `DockModel.ts` -> {Gates, GatesFeed, ...}. After: `Gates.ts` gains nothing (the unions need only `Data`, already imported, and `GateInstanceLike` etc. declared in the same file); `GatesFeed.ts` keeps its edge to `Gates.ts`. **Verdict: acyclic (experiment 3). The tempting variant, `Gates.ts` importing `GatesSnapshot` from the feed, is a cycle (experiment 2, two of them, one through `Diagnostics.ts`).**

### What stays behind the seam
Host-code guarding, `stated`/`UNREADABLE_KEY`, the cadence and the registry watch stay in `GatesFeed.ts`. `QuestionsSnapshot`, `GatesView`, `QuestionsView`, `QuestionRow`, `gateGroups`, `instancesAsking` stay in `Gates.ts`. `joinQuestions` remains package-private.

### Build order
1. **Characterise:** a table test over the DockModel `questions` store covering registry read (3) x asked read (3) x supplied (2) x unsampled (2) = 36 cells, asserting the current `QuestionsSnapshot` (views, `instances` identity, each row's `asking`). Written and green on the old code.
2. **Move:** the three types into `Gates.ts`, re-point `GatesFeed.ts`, `DockModel.ts`, `index.ts`, overview rows. Typecheck, `pnpm circular`.
3. **Change:** new `joinQuestions` signature with the two `Match.type`s; `DockModel.ts` key calls it; delete `JoinInput`, `registryInput`, `askedInput`, `joinInputOf`. Re-point the 25 test call sites; the 36-cell table stays green unchanged.
4. **Delete:** the "failed wins, `gates` ignored" doc and the two `failed === undefined` re-checks fall away with the old shape.

---

## Phase 93 (ARCH-140, react): hydration is tested through its plan

### Today
`planDehydration` (HydrationEngine.ts 437) and `planHydration` (603) are pure and module-private; `dehydrateWith` (493) and `hydrateWith` (714) run a plan, then `emitAll(plan.events, hooks)`. `dehydrateDecisions` (737) is `dehydrateWith` under another name. Both planners return `ReadonlyArray<HydrationEvent>` (the full six-tag union), and `HydrationHooks` (`HydrationEvent.ts` 148) is `{ leftOut?, dropped?, mismatch? }`, so a wrong-side event compiles, is counted by `project`, and is never reported. Twelve `Hydration*` test files (4445 lines in `Hydration*.test*`) assert through metric deltas of the default registry.

### New interface shape
- `planDehydration` and `planHydration` are exported from `HydrationEngine.ts` (not from the barrel; unreachable from outside the package by ADR-QD-099), returning `{ value, events }` with per-side event types: the dehydrate side `Dehydrated | LeftOut`, the hydrate side `PayloadRefused | EntriesDropped | Seeded`, the re-check side `Rechecked`. Derive them from the existing enum (`Extract<HydrationEvent, { _tag: ... }>`) so `HydrationEvent` stays the closed union and `project` stays one exhaustive `Match.type` (ADR-QD-183 buckets and ARCH-60's projection table are kept).
- `HydrationHooks` splits by side so the hook for an event is a required (possibly `undefined`) slot of that side's hooks, and emit is per side (`emitDehydration`, `emitHydrate`, `emitRecheck`) over the one `project`. A wrong-side event, or a side called without its reporter slot, no longer compiles (closed-union preference, no widening).
- `dehydrateWith` is deleted; `dehydrateDecisions` is the one entry point (three test files use the private name; the `features/` step file's `hydrateWith` is its own local `Effect.fn`, unrelated). `hydrateWith` stays: it is the atom set's closure-fed runner and `QadiAtoms.hydrate` calls it.

### What moves where
Nothing changes module. `HydrationEvent.ts` gains the narrowed types and per-side emitters; `HydrationEngine.ts` gains `export` on two consts and loses `dehydrateWith`; `SeededQuestion.ts` (line 231, `emitHydration(HydrationEvent.Rechecked(...), { mismatch })`) calls `emitRecheck`. `HydrationBuckets.ts` is untouched (it types buckets with `DecisionEntry`, `EntryDropReason`).

### Callers and tests that change
- Src: `HydrationEvent.ts`, `HydrationEngine.ts`, `SeededQuestion.ts`.
- Tests: new `HydrationPlan.test.ts` asserting `events` and `value` directly (no registry, no reporter); `HydrationEngine.test.ts` (17 refs to the private names), `HydrationDropEvents.test.ts` (8), `HydrationSeedFields.test.ts` (4) move to the plan or to `dehydrateDecisions`; a compile pin (`Hydration.tst.ts` or a new `.tst`) that a wrong-side event is refused. Keep one thin metric-delta layer (`HydrationCounts.test.ts`, `HydrationEvent.test.ts`) that proves count-then-report per tag, because `stryker.react.mjs` mutates `HydrationEvent.ts` and its mutants are killed there, not by plan tests. Delete the delta assertions the plan test now covers (the `HydrationDropEvents.test.ts` header "a test cannot scope" is the cost being removed).
- Spec: ADR-QD-206 reopens ADR-QD-078 / ARCH-51 ("private so a second caller cannot skip the report"); the answer is ADR-QD-099 plus, optionally, a one-line house-style rule that only `HydrationEngine.ts` may call the planners in `packages/*/src` (the repo's pattern for "exempt files only" rules). The planner decides whether that rule earns a budget.

### Import graph
No edge added or removed. `HydrationEngine.ts` -> {DeveloperSignals, HydrationBuckets, HydrationEvent, SeededDecision, SeededQuestion}; `HydrationEvent.ts` -> {DeveloperSignals}; unchanged. **Verdict: acyclic by construction.** Do not move the planners to a new `HydrationPlan.ts`: they need `HydrationSeedLookup` and the codec helpers declared in the engine, and the engine's header records that it imports nothing from `QadiAtoms.ts` or `QadiProvider.tsx` to stay cycle-free. Exporting in place is the zero-risk shape.

### What stays behind the seam
The codec (`decodeEnvelope`, `decodeEntry`, `decodePolicy`), the bucket derivation, `reporterFor` resolution inside `dehydrateDecisions`/`hydrateWith`, the seed slot, and `hydrateDecisions -> atoms.hydrate -> hydrateWith` (listed "earns its keep, do not reopen"). The planners stay un-barreled, so the public surface (`spec/overview.md`) does not change.

### Build order
1. **Characterise:** export the two planners (additive); write `HydrationPlan.test.ts` mirroring each existing delta assertion as a plan assertion, green against the unchanged planners.
2. **Narrow:** per-side event types and hooks; compile pins; migrate `SeededQuestion.ts` to `emitRecheck`.
3. **Collapse:** delete `dehydrateWith`, move the three test files, delete the delta assertions now duplicated.
4. **Verify:** react Stryker score for `HydrationEvent.ts` does not drop (XC-05); `pnpm circular`.

---

## Phase 94 (ARCH-141, audit): fold the cycle-dodge files

### Today
`CodecMade.ts` (59 lines) exports `markCodecMade`, `RowsRefusalCases` (type) and `isCodecMade(entry: unknown): boolean`, because it cannot name `AuditEntry` (`AuditEntry.ts` imports it to fill the record). `HostBatch.ts` therefore adds a second guard `isCodecMadeRow(entry): entry is AuditEntry` and builds the `RowsRefusalCases` values beside `NowRefusalCases`. `UnwrittenRow.ts` (40 lines) restates `UnwrittenStaging`'s three tags structurally as `UnwrittenTag` because `AuditWriteOutcome.ts` imports `UnwrittenRow.ts`.

### New interface shape
- `AuditEntry.ts` owns the `WeakSet` (module-private `const`), `markCodecMade` becomes private (only the two codec builders call it), and exports `isCodecMade(entry: unknown): entry is AuditEntry`, the one guard. `HostBatch.ts` loses `isCodecMadeRow`.
- `RowsRefusalCases` moves to `HostBatch.ts` beside `NowRefusalCases` (the file that builds its values). `ArchiveFacts.ts`, `Retention.ts` and `test/HostBatch.tst.ts` import it from `HostBatch.ts` (the first two already import `HostBatch.ts`).
- `UnwrittenRow`, `LostWord` and `unwrittenRow` move into `AuditWriteOutcome.ts` beside `UnwrittenStaging`, and `unwrittenRow` is typed by `UnwrittenStaging` directly; `UnwrittenTag` is deleted. `AuditWriteReport.ts` imports them from `AuditWriteOutcome.ts` (it already imports `AuditWriteOutcome`, `UnwrittenStaging`).

### What moves where
`CodecMade.ts` and `UnwrittenRow.ts` are deleted. Public barrel: `AuditEntry.ts` is part-public (`decodeAuditEntry`, `encodeAuditEntry`, type `AuditEntry` only), so `isCodecMade` stays unimportable; `AuditWriteOutcome.ts` likewise names its public exports, so `unwrittenRow`, `UnwrittenRow`, `LostWord` need no barrel line and no overview row (they are not currently listed).

### Callers and tests that change
- Src: `AuditEntry.ts`, `HostBatch.ts`, `ArchiveFacts.ts`, `Retention.ts`, `AuditWriteOutcome.ts`, `AuditWriteReport.ts`; two deletions.
- Tests: `test/HostBatch.tst.ts` (import line), `test/UnwrittenRow.test.ts` (import), `test/UnwrittenRow.tst.ts` (imports; its structural "Reader" pin becomes "the parameter is exactly `UnwrittenStaging`"; it has no negative callable pin, so `NOT_CALLABLE_PIN_BUDGET` is unaffected; `AuditWriteOutcome.tst.ts` keeps its 3). No test imports `CodecMade.ts` directly.
- Docs naming the deleted files: `spec/behaviors/33-audit-pipeline.md` (3 places), `spec/invariants.md` (4629/4641 neighbourhood), ADR-QD-161 D3, ADR-QD-190, ADR-QD-202 D1 ("CodecMade stays a leaf", amended by ADR-QD-207), ADR-QD-204's fold table. Comments in `AuditArchive.ts` (154), `ArchiveFacts.ts` (27, 137, 144), `Retention.ts` (47, 51), `AuditEntry.ts` (68), `AuditWriteOutcome.ts` (106) name the old files.

### Import graph
Before: `AuditEntry -> CodecMade`; `HostBatch -> {AuditEntry, CodecMade}`; `ArchiveFacts -> {AuditEntry, CodecMade, HostBatch}`; `Retention -> {AuditArchive, AuditEntry, CodecMade, HostBatch}`; `AuditWriteOutcome -> {AuditEntry, AuditStagingPort, UnwrittenRow}`; `AuditWriteReport -> {AuditStagingPort, AuditWriteOutcome, UnwrittenRow}`. After: the same graph minus every edge to the two deleted files; no edge is added (all re-pointed imports already exist). **Verdict: acyclic (experiment 4).**

### What stays behind the seam
The WeakSet's identity semantics (one record per loaded copy of the module, ADR-QD-190's stated limit) and the freeze-on-make behaviour are unchanged, only their home changes. `admitRows`/`admitBatch`, `AdmittedRows`, the admission order, `AuditWriteReport`, `durabilityOf` and `CircuitBreaker` are listed "earns its keep".

### Build order
1. **Characterise:** keep `HostBatch.test.ts` and `AuditEntry*.test.ts` green; add a `.tst` pin that `isCodecMade` narrows to `AuditEntry` (it is `boolean` today) and a test that a prototype-forged or `Object.create` row is refused (membership is identity, not `instanceof`), so the mutants of `Predicate.isObjectKeyword(entry) && codecMade.has(entry)` stay killed once the module is audited under the same Stryker config.
2. **Move:** `RowsRefusalCases` to `HostBatch.ts`; fold the WeakSet into `AuditEntry.ts`; delete `isCodecMadeRow` and `CodecMade.ts`.
3. **Move and delete:** `UnwrittenRow` into `AuditWriteOutcome.ts`; delete `UnwrittenTag` and `UnwrittenRow.ts`; re-point the two tests.
4. `pnpm circular`, audit Stryker score non-decreasing, spec Source lines updated.

---

## Phase 95 (ARCH-142, devtools): the configure prologue owns the held input

### Today
`ConfigurePrologue.ts` (49 lines): `makeConfigure(rule, steps)` with `rule = { closed, complete, held, same, hold }`. Each feed keeps its own `let held` and passes the two cell callbacks (`held: () => held`, `hold: (w) => { held = w }`) plus `closed: runs.closed`: `TimelineFeed.ts` 190-199, `DiagnosticsFeed.ts` 208-218, `GatesFeed.ts` 281-291. "An unchanged two-field snapshot publishes nothing" is hand-written in `DiagnosticsFeed.show` (179-183) and `GatesFeed.publish` (223-227) although `ExternalStore.ts` `sameFields` states it and `makeExternalStore.set` compares by reference only. `GatesFeed.readRegistry`/`readAsked` (180-221) repeat "keep the previous value when the failure key is unchanged" with two key variables.

### New interface shape
- The prologue owns the held cell: `makeConfigure(rule, steps)` returns the `configure` function **and** a `held()` reader (or a small `{ configure, held }` record), with the rule reduced to `{ initial, closed, complete, same }`. `hold` disappears (the prologue writes the cell between `same` and the steps, the order it already documents). Steps and the feed's other code read `held()` when they run, preserving ADR-QD-192's nested-configure rule (a configure inside a listener decides). The diagnostics feed's `Held` is `Required<DiagnosticsOptions> | undefined` and its `same` stays `sameFieldsOrAbsent`; the gates feed's `same` still closes over `watchFailure` (the rule's stated exception) and `registryNow` stays the feed's own variable (it is the registry actually watched, which differs from `held.gates` after a failed watch).
- `ExternalStore.ts` gains one helper for "set only if the fields moved" (a function `setIfFieldsMoved(store, next)` or a store option); `DiagnosticsFeed.show` and `GatesFeed.publish` call it. Perf note: `sameFields` allocates (`Object.entries`, a `Map`) while the hand-written compare does not, but both feeds publish at poll/tick cadence (seconds), so this is not a hot path; state it in the ADR.
- `GatesFeed.ts` gets one local helper for "previous value kept when the failure key is the same" used by both reads; do not generalise it beyond that file.

### What moves where
State, not code: the three `let held` declarations and their `held`/`hold` closures disappear into the prologue. `ConfigurePrologue.ts` and `ExternalStore.ts` (model) are the only shared files edited; the three feeds shrink.

### Callers and tests that change
- Src: `ConfigurePrologue.ts`, `ExternalStore.ts`, `TimelineFeed.ts`, `DiagnosticsFeed.ts`, `GatesFeed.ts`. `DockModel.ts` does not use the prologue (ADR-QD-200 D4: "one prologue, not this interface") and is untouched.
- Tests: `test/model/ConfigurePrologue.test.ts` (161 lines, currently pins the call order of `held`/`same`/`hold`; re-pin as: complete, then closed-guard first, then `same(before, wanted)`, then the cell is written before steps run, then steps), `test/model/ConfigureRule.test.ts` and `ConfigureInputs.tst.ts` (rule shape), `TimelineFeed.test.ts`, `DiagnosticsFeed.test.ts`, `GatesFeed.test.ts` (behaviour pins stay; they are the characterisation).
- Mutation: `ConfigurePrologue.ts`, `ExternalStore.ts` and all three feeds are under the devtools Stryker scope; the cell logic must be covered before the old callbacks are deleted.
- Spec: ADR-QD-208 amends ADR-QD-192 D2 and builds on ADR-QD-200 D4; BEH-QD-636 (closed-first) and INV-QD-384/403/404/408 name `ConfigurePrologue.ts` and need their Source/Enforcement lines checked.

### Import graph
No new edge: all three feeds already import `ConfigurePrologue.ts` and `ExternalStore.ts`. **Verdict: acyclic by construction.**

### What stays behind the seam
Each feed's steps, its `complete` normaliser, its `same` meaning, `makeStatedRun`/`makeSupersedingRun`, `StopLedger`, `callAll`, `makeDerivedStore` (all "earn their keep").

### Build order
1. **Characterise:** existing feed tests plus two new pins: a nested configure from a listener reads the newer held value, and a `configure` after close neither reads nor holds (BEH-QD-636).
2. **Add** the `ExternalStore` helper; migrate `show` and `publish`; delete the two hand-written compares.
3. **Change** the prologue interface; migrate the three feeds one at a time (Timeline, Diagnostics, Gates); delete `held`/`hold` from `ConfigureRule` and the rule tests' use of them.
4. **Extract** the failure-key helper in `GatesFeed.ts`. Order inside the phase puts `GatesFeed.ts` last because Phase 92 has already reshaped its head (see overlap table).

---

## Phase 96 (ARCH-143, react): gate-kind facts beside `GateKind`

### Today
`GateWriter.ts`: `GateKind` (32), `GateIdentity.wraps` (308), `sameIdentity` compares `kind`, `atom`, `wraps`, `marker` (323), `reconcile` reads `identity.wraps` (388). `useGate.ts`: `KIND_FACTS` (51-61, `wraps` and `grouped` per kind, a `Record<GateKind, ...>` so a ninth kind fails to compile), and `useGates` passes `wraps` into the identity in two places (245, 251). `wraps` is a pure function of `kind`, so comparing both is redundant and the test "re-registers when only wraps changed" (`GateWriter.reconcile.test.ts` ~337) pins a state production cannot reach.

### New interface shape
- `KIND_FACTS` moves into `GateWriter.ts` next to `GateKind`, exported package-private (named for what it is, e.g. a per-kind facts record). Its one writer-side reader is `reconcile` (`element: facts[identity.kind].wraps ? marker.current ?? undefined : undefined`); its one hook-side reader is `useGates` (`grouped`, `wraps` for the ref).
- `GateIdentity.wraps` is deleted and `sameIdentity` compares `kind`, `atom`, `marker`. The `GateInstance.element` doc's third statement of the "only `Can`/`Cannot`" rule is replaced by a link to the facts record.
- Keep it React-free: the record imports nothing, so ADR-QD-140 (React-free below the atom set) holds and `reconcile` stays testable against a fake writer.

### What moves where
One const (with its doc) from `useGate.ts` to `GateWriter.ts`; one field deleted from one interface; one comparison term deleted.

### Callers and tests that change
- Src: `GateWriter.ts`, `useGate.ts`. Nothing else reads `wraps` (grep over `packages/*/src` and `features/`).
- Tests: `test/GateWriter.reconcile.test.ts` (default identity `{ kind: "useCan", wraps: false }` at ~52 loses `wraps`; the three `identity({ wraps: true, ... })` cases at 135/142/150 become `kind: "Can"` / `kind: "useCan"`; delete the `["wraps", { wraps: true }]` row at 337 and rename the 344 title), `test/GateWriter.reconcile.tst.ts` (the `Pick<..., "kind" | "atom" | "wraps" | ...>` key list at 87, plus `wraps: true` literals at 63 and 75), `test/GateWriter.test.tsx` (27). `GateWriter.kinds.test.tsx` is the characterisation of per-kind `element` and `grouped` behaviour and should stay green untouched.
- Spec: ADR-QD-209 amends ADR-QD-186 D3 (compared fields) and records that it moves ADR-QD-111's `KIND_FACTS`; the `GateInstance.element` doc.

### Import graph
`useGate.ts -> GateWriter.ts` exists already; `GateWriter.ts -> DeveloperSignals.ts` only. **Verdict: acyclic by construction.** (`useGate.ts` is `"use client"` and `GateWriter.ts` is not; the value import already exists via `reconcile`.)

### What stays behind the seam
`reconcile`'s keyed algorithm, the handle's `update` equality, `buildGateRegistry`, `RegistryLease`/`RegistryOwner`.

### Build order
1. **Characterise:** run `GateWriter.kinds.test.tsx`, `GateRegistration.characterisation.test.tsx` and the reconcile tests as the net; add one reconcile test "a kept `Can` identity attaches the marker element, a kept `useCan` identity does not" driven by `kind` alone.
2. **Move** the record, re-point `useGate.ts`.
3. **Delete** `wraps` from the identity and the comparison, then fix the three test files.

---

## Phase 97 (ARCH-144, core + devtools): the signature answer goes into the one verdict row

### Today
`askSignature` (`PortAccess.ts` 594-606) reads the signature list and turns it into the public-typed `SignatureAnswer { matched, onFile }` with `signatureAnswerOf`; the span's `disclose` (`SignatureHistory.ts`) separately calls `signatureMatches`. `LEAF_VERDICTS.HasSignature` (`LeafNeeds.ts` 386) maps that to `Held | NoneOnFile | NoneMatching`. The public fixture judgement `signatureAnswerFromSignatures` (`SignatureHistory.ts` ~484) returns the same `{ matched, onFile }`, and `Remedies.ts` (~605 for acted, ~635 for signature) re-decides "held" from it (`answer === "Acted"`, `answer.matched`), a third reader outside INV-QD-353's "one row both interpreters read". `SignatureAnswer` and `signatureAnswerFromSignatures` are public (`index.ts` 563/571; `spec/overview.md` rows ~279 and ~292), and ADR-QD-189 states they are what Remedies asks core.

### New interface shape (recommended)
- **The outcome and the row live in the leaf `SignatureMatch.ts`** (it already imports only `Signature.ts`): `SignatureOutcome` (`Held | NoneOnFile | NoneMatching`) and one function from `(signatures, leaf)` to that outcome, built on the existing `signatureMatches`. `LEAF_VERDICTS.HasSignature` becomes a reference to it (precedent: `HasAttribute` references `judgeMatcher` from `Matcher.ts`), so the table is still the one statement INV-QD-353 names and still `satisfies LeafVerdicts`. `LeafNeeds.ts` re-exports or imports the outcome type from the leaf, and drops its `SignatureAnswer` import from `SignatureHistory.ts`.
- `askSignature` returns the port's own answer, the signature list (as `askActed` returns `ActedResult` and `askRelationship` a `RelatedResult`), and `evaluateHasSignature` (`Walk.ts` 278) applies the row to it. That is also the uniform shape Phase 98 wants. `signatureAnswerOf` and the `SignatureAnswer` interface are deleted.
- The fixture judgement returns the **outcome**, not the answer (rename to match, e.g. `signatureOutcomeFromSignatures`), and Remedies asks one core-exported test of an outcome (`isHeld` or a purpose-named equivalent; `isHeld` is not on the barrel today) instead of reading `.matched`. This is **Breaking** for `@qadi/core` (public `SignatureAnswer`, public judgement's return type and name) and a patch for `@qadi/devtools`: a Breaking changeset, an upgrade-guide entry, and the `surface.test.ts` value list plus overview rows updated.
- **Acted twin (scope decision for discuss; recommended in, per "prefer complete"):** Remedies' `Acted` arm re-decides the same way (`answer === "Acted"`). The same cycle blocks it (`LeafNeeds -> DecisionHistory` for `ActedResult`), solved the same way: a leaf `ActedMatch.ts` holding `ActedResult`, `ActedOutcome` and `actedRow` (experiment 7, acyclic); `DecisionHistory.ts` re-points its `ActedResult` and its judgement `actedAnswerFromEvents` returns the outcome. If the planner records a rejection for acted instead, the ADR must say why one third reader is fixed and the other left.

### What moves where
`signatureAnswerOf`, `SignatureAnswer` out; the outcome type and the row into `SignatureMatch.ts`; `SignatureMatch.ts` keeps `signatureMatches` for the span's `disclose`. The doc paragraph in `SignatureMatch.ts` that says it exists because of a cycle stays true and gains the row.

### Callers and tests that change
- Src: `SignatureMatch.ts`, `SignatureHistory.ts` (judgement, `disclose` unchanged), `LeafNeeds.ts`, `PortAccess.ts` (`askSignature`), `Walk.ts` (`evaluateHasSignature`), `index.ts` (drop `SignatureAnswer`, rename the judgement), `Remedies.ts` (both arms), and with the acted twin `DecisionHistory.ts` plus the new leaf.
- Tests: `LeafNeeds.test.ts` and `LeafNeeds.tst.ts` (row signature), `LeafVerdict.test.ts` (end-to-end, the net), `SignatureHistory.test.ts` (agreement with `askSignature` over the fixture layer), `PortAccess.test.ts`/`PortAccess.tst.ts` (return type of `askSignature`), `DecisionHistory.test.ts` if acted, devtools `Remedies*.test.ts`, `packages/core/test/surface.test.ts`, `features/` port-call steps if they read the answer.
- Spec: ADR-QD-210 amends ADR-QD-167 (row inputs) and ADR-QD-189 (judgement return types); INV-QD-353's Source line and the overview rows.

### Import graph
Before: `LeafNeeds -> {DecisionHistory, RelationshipResolver, SignatureHistory, ...}`; `PortAccess -> {LeafNeeds, SignatureHistory, SignatureMatch, ...}`; `SignatureHistory -> {SignatureMatch, ScopedLeaf, ...}`. After: `LeafNeeds -> SignatureMatch` replaces `LeafNeeds -> SignatureHistory`; `PortAccess -> SignatureMatch` stays only if it still needs it (it would not). **Verdict: acyclic (experiment 6; with the acted leaf, experiment 7).** The obvious shortcut, the judgement importing `LEAF_VERDICTS` from `LeafNeeds.ts`, is a cycle (experiment 5), which is exactly why the row must live in the leaf.

### What stays behind the seam
`signatureMatches` and the span's `disclose` (the `qadi.matched` attribute is unchanged, and `onFile` stays off the span, ADR-QD-109), `ScopedLeaf.ts`'s `requireResourceId`, `signatureLookup`/key refusal, fail-closed `NO_SIGNATURES`, the `LeafNeeds` tables, and `Predicate.ts` (it never reads the signature row: `toPredicate` refuses `HasSignature`).

### Build order
1. **Characterise:** an agreement property over (signature list x leaf with and without `signerRole`): `evaluate`'s verdict, the judgement's outcome and Remedies' met/unmet decision agree for every case, including the empty list (`NoneOnFile`) and the refusal paths. Written on the old code through the old answer.
2. **Move:** the outcome and the row into `SignatureMatch.ts`; `LEAF_VERDICTS.HasSignature` references it (additive; `SignatureAnswer` still exists). Madge.
3. **Change:** `askSignature` and the judgement return the new shapes; `Walk.ts`, `Remedies.ts` and the barrel follow. Acted twin as a second sub-plan.
4. **Delete:** `signatureAnswerOf`, `SignatureAnswer`, `LeafNeeds -> SignatureHistory`, the "return type written out because of madge" comment.

---

## Phase 98 (ARCH-145, core): one leaf read keyed by leaf tag (spike first, D5)

### Today
Five reads in `PortAccess.ts`, each its own `Effect.fn(port.span)`: `resolveAttribute`/`readAttribute` (439-467), `readActed` + `askActed` (two overloads, 497-540), `askRelationship` (552), `askCustom` (568), `askSignature` (594). Each builds `port.asks[tag](leaf, { subject, resource })` and hands it to `readScoped` or `readUnscoped`. The name `MissingResourceId` carries (`leaf.event` / `leaf.relation` / `leaf.meaning`) is passed by hand at three sites here and again in the fixture judgements (`DecisionHistory.ts` ~397, `SignatureHistory.ts` ~491). `Walk.ts` has four port arms (`evaluateActed` 185, `evaluateHasRelationship` 242, `evaluateHasCustom` 260, `evaluateHasSignature` 278) plus the attribute arms; `Predicate.ts` calls only `readAttribute("toPredicate", ...)` and `askActed("toPredicate", ..., AnyActedLeaf, ...)`.

### New interface shape (if the spike says go)
A module-scope table keyed by the port-reading leaf tag, `{ HasAttribute, HasActed, HasNotActed, HasRelationship, HasCustom, HasSignature }`, each entry a pre-built traced `Effect.fn(port.span)` (built once at module load, so no per-call construction), plus one accessor the walk arms call. Hard constraints the shape must keep, all already enforced:
- AGENTS.md section 5: port reads stay traced `Effect.fn`, not `fnUntraced`, and not in `UNTRACED_BUDGET`; `Effect.withSpan(d.span)` (what `servePortRead` uses) is a different mechanism and needs the spike to show it is equivalent in span content and cost.
- Interpreter typing: relationship, custom and signature never accept `"toPredicate"`. A single uniform signature that takes `Interpreter` would widen that and is the main type-level risk; the table's entries must keep per-tag parameter types.
- ADR-QD-203's bench gate stands.
- The `MissingResourceId` name should come from a per-port description fact, not from `serving.asked`: `serving.asked` is what a port *declares as served* and signature's is deliberately `() => undefined` (`SignatureHistory.ts` 202), so reusing it would change signature's meaning or its disclosure.

### The spike (first plan; D5)
Use the repo's A/B harness exactly as ADR-QD-203's bench gate of record did: `scripts/bench/ab.sh <patch> <out> 4 base candidate packages/core/bench/Evaluate.bench.ts .` then `node scripts/bench/analyze.mjs <out> base candidate <workloads>`. The two workloads that exercise these reads are the `resolver miss` workload (the attribute port path) and the two `scoped-heavy` workloads (`allOf` of 8 history/relationship/signature leaves). The candidate is a patch, not a landed change. Gate: no workload outside noise slower; run-to-run noise is about 30% in absolute throughput, so use the harness's paired analysis, not a single `pnpm bench`. Outcomes: (a) go, landing as below; (b) a recorded rejection (ADR-QD-211 + CCR-QD-490, no code change), an accepted outcome per D5.

### What moves where (go case)
The five reads collapse into the table in `PortAccess.ts` (or a sibling the table lives in if the file is judged too large at 632 lines); `readScoped`/`readUnscoped`/`scopedCall` stay (ADR-QD-203, benchmark-gated, "do not reopen"). `askActed`'s overloads and `AnyActedLeaf` stay in some form because `Predicate.ts` depends on the `Any`-scoped-cannot-miss-an-id type. `requireResourceId`'s `relation` argument at the two fixture judgements reads the new description fact.

### Callers and tests that change
- Src: `PortAccess.ts`, `Walk.ts` (four arms), `Predicate.ts` (two call sites), `DecisionHistory.ts` and `SignatureHistory.ts` (the judgements' name argument), and the port descriptions if the name becomes a description fact (`DecisionHistory.ts`, `SignatureHistory.ts`, `RelationshipResolver.ts`, `PortDescription.ts`; a new description member is a compile error in every description until stated, which is the point).
- Tests: `PortAccess.test.ts` (25 per-read cases a leaf-tag table can drive), `PortAccess.tst.ts` (**6 negative callable pins counted in `NOT_CALLABLE_PIN_BUDGET`; any change to them edits the budget and the AGENTS.md table together**), `Evaluate.test.ts`, `PortFacts.characterisation.test.ts`, `PortRemote.test.ts`, `features/features/port-calls/port-calls.steps.test.ts`.
- Spec: ADR-QD-211 (decision or rejection) cites ADR-QD-109, 134, 203; BEH/INV only in the go case.

### Import graph
No new edge expected: `PortAccess.ts` already imports every port module, `LeafNeeds.ts`, `ScopedLeaf.ts`, `SignatureMatch.ts`. A description-side fact adds none (the descriptions already import `PortDescription.ts`). Phase 97 removes `PortAccess -> SignatureMatch` and `LeafNeeds -> SignatureHistory`, which only helps. **Verdict: acyclic expected; run `pnpm circular` after any table placed in a new file** (a sibling that `PortAccess.ts` imports and that imports back `readScoped` would be the one way to make a cycle).

### What stays behind the seam
`readPort`, `readScoped`, `readUnscoped`, `scopedCall`, `servePortRead`, `PortDerivation`, the `LeafNeeds` tables, `AnyActedLeaf`/`isAnyActedLeaf` semantics.

### Build order
1. **Characterise and measure first:** capture the baseline A/B on the two workloads; write the leaf-tag table test (every port leaf x scope x resource presence x interpreter) against the current five reads so the equivalence is a test, not a belief.
2. **Spike:** candidate patch, 4-run A/B, `analyze.mjs`, record numbers in the phase evidence file.
3. **Decide:** ADR-QD-211. If rejected, stop (docs, ADR, CCR, no code). If go, **Move:** introduce the table beside the old reads, route one arm at a time through it (Walk arms, then Predicate), keeping both green.
4. **Delete:** the five bespoke reads and the hand-passed name arguments; fix the tstyche pins and the budget in the same task.

---

## Phase 99 (ARCH-146, devtools + react): the review's small finds

Four independent sub-items; plan them as four sub-plans, each with its own characterisation.

### 99a Pre-build placeholders (devtools)
**Today:** `DiagnosticsFeed.ts` 122-137 `idleDiagnostics(options)` restates "options present means `Starting`" (the coupling that produced the `Starting, Off, Starting` bug ADR-QD-192 records); `TimelineFeed.ts` 142-157 `idleTimeline` (a seven-member inert `TimelineStore` copy) and `idleTimelineStatus`; `QuestionsPanel.tsx` 94 `NO_HYDRATION`; `useSimulationSession.ts` 39-45 (`noSubscription` plus a wrapper store). **New shape:** each feed publishes the one constant its bare state shows, and the idle readout is derived from the feed's own initial snapshot, not restated (ADR-QD-173 D5 keeps placeholders private, so nothing is exported to hosts); a shared inert-store builder in `ExternalStore.ts` (or the feeds) replaces the hand-copied member lists. **Edits** model files that Phase 95 also edits (`DiagnosticsFeed.ts`, `TimelineFeed.ts`, possibly `ExternalStore.ts`), hence the order. Tests: `DiagnosticsFeed.test.ts` 518-521, `TimelineFeed.test.ts` 204-218 and 840-849; `surface.tst.ts` 258-264 pins the three as not exported. Model files are under devtools Stryker scope.

### 99b Hydration vocabulary (react)
**Today:** `HydrationDrop`, `HydrationDropReporter`, `HydrationMismatch`, `HydrationMismatchReporter` are declared in `DeveloperSignals.ts`; `DecisionEntry` in `HydrationEvent.ts`; `HydrationSeedLookup` in the engine (721) though it returns `SeedSlot` from `SeededQuestion.ts`; names reach the barrel through a re-export chain (Engine 79-80 to `QadiAtoms.ts` 40 to `index.ts` 20, 38, 42-43); two comments still say "`DeveloperSignals.ts` stays out of the barrel" (Engine ~77, QadiAtoms ~38). **New shape:** the four reporter/drop/mismatch types move into `HydrationEvent.ts` (the one hydration vocabulary module, after Phase 93 has narrowed its hooks), `DeveloperSignals.ts` imports them as types, and `HydrationSeedLookup` moves into `SeededQuestion.ts` beside `SeedSlot`; the re-export chain is deleted and `index.ts` names each export once at its home module. **Direction matters:** `DeveloperSignals -> HydrationEvent` is acyclic only because `HydrationEvent.ts` then imports nothing from `DeveloperSignals.ts` (experiment 8); the reverse is the cycle the file's own header warns about. `SeededQuestion.ts` already imports both. **Edits** `HydrationEvent.ts` and `HydrationEngine.ts` (Phase 93's files) and `index.ts`/`spec/overview.md` Source cells (INV-QD-427). Mutation: `HydrationEvent.ts` is Stryker-measured; moving types adds no mutants.

### 99c `EntryFacts.resolved` (react)
**Today:** `DeveloperSignals.ts` 293-299 `EntryFacts { option, resolved }` with `Resolution` is filled on all `SIGNALS` rows (406-451) and never read (only `.often` ~490 and `.entries[entry].option` ~508 are); `test/DeveloperSignals.test.ts` ~137 admits it. **New shape:** delete `resolved` and `Resolution`, and the `satisfies SignalTable` rows lose the field; ADR-QD-184 D1 is amended. A pure deletion, the cheapest item of the wave. Tests: `DeveloperSignals.test.ts`, `DeveloperSignals.tst.ts`, `DeveloperSignalReporters.test.tsx`.

### 99d `StoppedBox` (devtools react)
**Today:** `StoppedBox.tsx` takes eight props; its `FEEDS` table (55-60) keys only the test-id prefix and focus target while `lead`, `body`, labels come from `TimelineNotice.tsx` (47 lines) and `DiagnosticsNotice.tsx` (108 lines); the header comment (~7) is half wrong. **New shape (for discuss):** one per-feed facts row owns prefix, focus target and the copy, so a notice supplies the stop, its restart and the ledger, and the box looks the rest up by the closed `StoppedFeed` key. **Edits** `StoppedBox.tsx`, both notices, `useStopNotice.ts`; tests `useStopNotice.test.tsx`, `TimelineNotice.test.tsx`, `Simulator.broke.test.tsx`. These files are in `src/react/`, outside the devtools Stryker scope, so lean on the existing behaviour tests (ADR-QD-197, ADR-QD-201: alert rule, announce-once). **No earlier phase edits these four files** (see D3 verdict).

### Import graph (Phase 99)
99a and 99d add no edge. 99b changes edges as in experiment 8. **Verdict: acyclic only in the stated direction; run `pnpm circular` after the move and before deleting the old declarations.**

### Build order
Do 99c first (pure deletion, shrinks `DeveloperSignals.ts` before 99b touches the same file), then 99b, then 99a (after confirming Phase 95's feed bodies settled), then 99d. Each sub-plan: characterise, move, delete.

---

## File-overlap table and the D3 order

Files each phase edits (src, plus the shared edited-by-both set in bold):

| Phase | Src files edited (devtools = `packages/devtools/src`, react = `packages/react/src`, core, audit) |
|---|---|
| 92 | devtools `model/Gates.ts`, **`model/GatesFeed.ts`**, `model/DockModel.ts`, `index.ts` |
| 93 | react **`HydrationEvent.ts`**, **`HydrationEngine.ts`**, `SeededQuestion.ts` |
| 94 | audit `CodecMade.ts` (del), `UnwrittenRow.ts` (del), `AuditEntry.ts`, `HostBatch.ts`, `ArchiveFacts.ts`, `Retention.ts`, `AuditWriteOutcome.ts`, `AuditWriteReport.ts` |
| 95 | devtools `model/ConfigurePrologue.ts`, `model/ExternalStore.ts`, **`model/TimelineFeed.ts`**, **`model/DiagnosticsFeed.ts`**, **`model/GatesFeed.ts`** |
| 96 | react `GateWriter.ts`, `useGate.ts` |
| 97 | core **`PortAccess.ts`**, `SignatureMatch.ts`, **`SignatureHistory.ts`**, `LeafNeeds.ts`, **`Walk.ts`**, `index.ts`, (acted twin: `DecisionHistory.ts`, new `ActedMatch.ts`); devtools `model/Remedies.ts` |
| 98 | core **`PortAccess.ts`**, **`Walk.ts`**, `Predicate.ts`, **`SignatureHistory.ts`**, `DecisionHistory.ts`, port descriptions if the name fact lands |
| 99 | devtools `model/DiagnosticsFeed.ts`, `model/TimelineFeed.ts`, (`model/ExternalStore.ts`), `react/QuestionsPanel.tsx`, `react/useSimulationSession.ts`, `react/StoppedBox.tsx`, `react/TimelineNotice.tsx`, `react/DiagnosticsNotice.tsx`, `react/useStopNotice.ts`; react `HydrationEvent.ts`, `HydrationEngine.ts`, `DeveloperSignals.ts`, `QadiAtoms.ts`, `SeededQuestion.ts`, `index.ts` |

Overlaps (real, by file):
1. **92 and 95: `GatesFeed.ts`.** 92 edits the head (the two unions and `GatesSnapshot` leave; one import line changes), 95 edits the body (`readRegistry`/`readAsked`, `publish`, `configure`). Different regions but the same file: **92 before 95 confirmed.**
2. **93 and 99: `HydrationEvent.ts`, `HydrationEngine.ts`, `SeededQuestion.ts`.** 93 narrows the event and hook types; 99b moves the vocabulary those types are built from and re-points imports. 99 must see 93's final types: **93 before 99 confirmed.**
3. **95 and 99: `DiagnosticsFeed.ts`, `TimelineFeed.ts`** (and `ExternalStore.ts` if both add a helper). 95 rewrites their configure wiring and publish; 99a rewrites the idle placeholders beside the same declarations. **95 before 99 confirmed.**
4. **97 and 98: `PortAccess.ts` (`askSignature`), `SignatureHistory.ts` (the judgement, one line apart: 97 changes the `return` line, 98 changes the `requireResourceId(..., leaf.meaning)` line directly above it), `Walk.ts` (`evaluateHasSignature` vs the four port arms).** 98's uniform read wants the post-97 `askSignature` shape (the raw port answer). **97 before 98 confirmed**, and it is stronger than the context file states: it is three files, not one function.
5. No file overlap involves 94 or 96 with any other phase. 94 (audit) and 96 (react gates) are independent of everything else and could run anywhere; the D3 rank order costs nothing for them. Their only shared surface is `spec/` registers, which is the stated reason for strict serial order.

**Challenge to D3's stated justification for "99 last".** The context says 99 edits files 93 and 95 settle: `DiagnosticsFeed.ts`, `TimelineFeed.ts`, `HydrationEvent.ts`, `DeveloperSignals.ts`, `StoppedBox.tsx`. Checked against the edit sets above: the first three are right (95, 95, 93). **`DeveloperSignals.ts` is not edited by 92-98** (Phase 93's changes are in `HydrationEvent.ts`; `GateWriter.ts` in 96 only imports `reporterFor`/`SIGNALS`), and **`StoppedBox.tsx` is not edited by any earlier phase.** So "99 last" is fully justified by 93 and 95, and those two items do not add constraints; 99c (`EntryFacts.resolved`) and 99d (`StoppedBox`) could be done at any time. The order stands; the planner should not cite those two files as dependencies.

**Order verdict: 92 -> 93 -> 94 -> 95 -> 96 -> 97 -> 98 -> 99 is valid.** One non-binding refinement: 94 and 96 are independent, so if a phase slips or a human decision blocks (Phase 98's spike is the likeliest), they are the natural phases to run ahead. Phase 98 should stay after 97 whatever else moves.

## Cross-phase integration risks worth a planning note

| Risk | Where | Mitigation |
|---|---|---|
| A type-only import closes a cycle that `pnpm circular` reports | 92 (`Gates.ts` reading the feed), 97 (a port module reading `LeafNeeds`), 99b (hydration vocabulary direction) | Each phase's verify runs `pnpm circular` after the move and before the delete; the three safe shapes above were each run |
| The derived-store key folding `unsampled` is load-bearing | 92 | Characterise "a status flip with supplied questions publishes nothing" before changing the join |
| A public break hidden as a "package-private fold" | 97 (`SignatureAnswer`, judgement name/return), possibly the acted twin | Breaking changeset for `@qadi/core`, patch for `@qadi/devtools`, upgrade-guide entry; every other phase is package-private (no changeset under the wave policy) |
| Mutation score regression after test consolidation | 93 (react `HydrationEvent.ts`), 94 (audit, all src), 95 and 92 (devtools model), 97/98 (core) | XC-05: record per-file scores at the phase base, move tests to the new seam before deleting old ones |
| A negative type pin changes a counted budget | 98 (`PortAccess.tst.ts` = 6), 94 (`AuditWriteOutcome.tst.ts` = 3, untouched if the fold keeps it) | Edit `NOT_CALLABLE_PIN_BUDGET` and the AGENTS.md table in the same task |
| Spec cites a deleted file or moved export | 92 (overview rows 923-924), 94 (6 spec files name `CodecMade.ts`, 5 name `UnwrittenRow.ts`), 99b (Source cells) | Gates 10-13 and `spec:verify:strict` catch it; update Source cells and ADR text in the records plan of the same phase |
| A benchmark-gated surface moves without a measurement | 98 | The spike is plan 1; no code lands before ADR-QD-211 |

## Sources (all read at `866622ef`; confidence HIGH unless stated)

- Files read for this document: `.planning/phases/_WAVE17-CONTEXT.md`, `.planning/phases/_SHARED-CONTEXT.md`, `AGENTS.md`; devtools `model/{GatesFeed,Gates,DockModel,ConfigurePrologue,TimelineFeed,DiagnosticsFeed,ExternalStore,SupersedingRun}.ts`, `react/{StoppedBox,QuestionsPanel,useDiagnostics,useTimeline,useSimulationSession}.ts*`, `index.ts`; react `{HydrationEngine,HydrationEvent,DeveloperSignals,GateWriter,useGate,index}.ts`; core `{PortAccess,LeafNeeds,SignatureMatch,SignatureHistory,DecisionHistory,ScopedLeaf,Walk,PortDescription}.ts`; audit `{CodecMade,HostBatch,UnwrittenRow,AuditEntry,AuditWriteOutcome,AuditWriteReport}.ts`; `stryker.*.mjs`; `spec/decisions/{189,203}-*.md`, `spec/invariants.md` INV-QD-353/354, `spec/overview.md` rows for the touched exports.
- Madge runs: `pnpm circular` and `npx madge --circular --extensions ts,tsx <scratch copy>` as tabulated above (madge 8, the repo's own invocation).
- MEDIUM-confidence items: the exact names and argument shapes of every "new interface" (the planner decides at discuss), the acted-twin scope in Phase 97, whether `isHeld` or a purpose-named function is exported, and Phase 98's outcome (open by design).
