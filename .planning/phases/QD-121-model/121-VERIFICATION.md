---
phase: QD-121-model
verified: 2026-12-16T09:50:00Z
status: passed
score: 9/9 must-haves verified
covered_files:
  - ".planning/phases/QD-121-model/121-01-PLAN.md"
  - ".planning/phases/QD-121-model/121-01-SUMMARY.md"
  - ".planning/phases/QD-121-model/121-02-PLAN.md"
  - ".planning/phases/QD-121-model/121-02-SUMMARY.md"
  - ".planning/phases/QD-121-model/121-03-PLAN.md"
  - ".planning/phases/QD-121-model/121-03-SUMMARY.md"
  - ".planning/phases/QD-121-model/121-04-PLAN.md"
  - ".planning/phases/QD-121-model/121-04-SUMMARY.md"
  - ".planning/phases/QD-121-model/121-05-PLAN.md"
  - ".planning/phases/QD-121-model/121-05-SUMMARY.md"
  - ".planning/phases/QD-121-model/121-06-PLAN.md"
  - ".planning/phases/QD-121-model/121-06-SUMMARY.md"
  - ".planning/phases/QD-121-model/121-07-PLAN.md"
  - ".planning/phases/QD-121-model/121-07-SUMMARY.md"
  - ".planning/phases/QD-121-model/121-08-PLAN.md"
  - ".planning/phases/QD-121-model/121-08-SUMMARY.md"
  - ".planning/phases/QD-121-model/121-09-PLAN.md"
  - ".planning/phases/QD-121-model/121-09-SUMMARY.md"
  - ".planning/phases/QD-121-model/121-10-PLAN.md"
  - ".planning/phases/QD-121-model/121-10-SUMMARY.md"
  - ".planning/phases/QD-121-model/121-11-PLAN.md"
  - ".planning/phases/QD-121-model/121-11-SUMMARY.md"
  - ".planning/phases/QD-121-model/121-12-PLAN.md"
  - ".planning/phases/QD-121-model/121-12-SUMMARY.md"
  - ".planning/phases/QD-121-model/121-13-PLAN.md"
  - ".planning/phases/QD-121-model/121-13-SUMMARY.md"
  - ".planning/phases/QD-121-model/121-14-PLAN.md"
  - ".planning/phases/QD-121-model/121-14-SUMMARY.md"
  - ".planning/phases/QD-121-model/121-15-PLAN.md"
  - ".planning/phases/QD-121-model/121-15-SUMMARY.md"
  - ".planning/phases/QD-121-model/121-16-PLAN.md"
  - ".planning/phases/QD-121-model/121-16-SUMMARY.md"
  - ".planning/phases/QD-121-model/121-17-PLAN.md"
  - ".planning/phases/QD-121-model/121-17-SUMMARY.md"
  - ".planning/phases/QD-121-model/121-18-PLAN.md"
  - ".planning/phases/QD-121-model/121-18-SUMMARY.md"
  - ".planning/phases/QD-121-model/121-19-PLAN.md"
  - ".planning/phases/QD-121-model/121-19-SUMMARY.md"
  - ".planning/phases/QD-121-model/121-20-PLAN.md"
  - ".planning/phases/QD-121-model/121-20-SUMMARY.md"
  - "packages/core/src/GateRegistry.ts"
  - "packages/devtools/bench/model.criteria.json"
  - "packages/devtools/src/index.ts"
  - "packages/devtools/src/model/DockModel.ts"
  - "packages/devtools/src/model/DropLedger.ts"
  - "packages/devtools/src/model/FrameBatch.ts"
  - "packages/devtools/src/model/IntervalBound.ts"
  - "packages/devtools/src/model/ModelBounds.ts"
  - "packages/devtools/src/model/PairIndex.ts"
  - "packages/devtools/src/model/TimelineStore.ts"
  - "packages/devtools/test/agreement/Agreement.test.ts"
  - "packages/devtools/test/oracle/Pairing.oracle.ts"
  - "packages/effect-ui/src/GateRegistration.ts"
  - "packages/effect-ui/src/HydrationCounts.ts"
covered_digest: "v4:sha256:f4606ea850c56ef85889df24ef1684c900a830e275ea9968b01897c211bbddce"
behavior_unverified: 0
overrides_applied: 0
re_verification:
  previous_status: passed
  previous_score: 9/9 must-haves verified
  reason: "Report read `stale`: phases 122 to 128 changed eight covered files (GateRegistry.ts, devtools index.ts, DockModel.ts, ModelBounds.ts, PairIndex.ts, TimelineStore.ts, Agreement.test.ts, effect-ui GateRegistration.ts). Re-verified for phase 128 on 2026-12-16."
  triggered_by: "Phase 128 (QD-128-verification), 128-reverify.md, re-verification of 2026-12-16"
  gaps_closed: []
  gaps_remaining: []
  regressions: []
---

# Phase 121: Model Verification Report

**Phase Goal:** The dock's headless model is public, incremental and bounded, both bindings feed one gate registry contract in core, and every lost record is counted by stage.
**Verified:** 2026-12-16 (initial verification 2026-12-05)
**Status:** passed
**Re-verification:** Yes. The report read `stale` after later phases changed covered files; re-run for phase 128 on 2026-12-16. There were no prior gaps.

The SUMMARY claims were not taken as evidence. Each truth below was checked again against the code as it stands at `fe8db0945` (branch `devtools`), and every truth that hinges on runtime behavior against a named test run in this re-verification.

## What moved since the initial verification

| File | Commits since 2026-12-05 | Effect on a phase-121 truth |
| ---- | ------------------------ | --------------------------- |
| `packages/devtools/src/model/PairIndex.ts`, `TimelineStore.ts` | `af1f5f04f` (128-27): a fold rebuilds only the paired rows of the families it touched (`pairedRowsAfter`, `touchedBy`); a pause's end rebuilds every row | Strengthens truth 1b and advisory 1: the per-publish row array is no longer rebuilt for untouched families. `TimelineStore.test.ts` pins that an untouched row is the same object after a fold and a joined family's row is new (run here, green). Pairing semantics unchanged: the oracle property test passes. |
| `packages/devtools/src/model/DockModel.ts`, `ModelBounds.ts` | Phases 124 to 127 added stores (grants, matrix, who-can, faults, coverage, command index); `5d973c85b` (128) is a doc-comment change | Truth 2a still holds: every new store has a `ModelBounds` row (the mapped type over `StoreMembers<DockModel>` does not compile without one); `ModelBounds.test.ts` passes. Truth 2b: the new command-index cadence reads `held.questionsIntervalMillis`, which `completeDockInputs` checks (`DockModel.ts:257-270`). |
| `packages/devtools/src/index.ts` | Phases 124 to 127 added public names | `makeDockModel`, `DockModel`, `DockModelInputs`, `DockModelOptions` (`:77-78`), `LensSession`, `LensSnapshot`, `isPicking`, `pickedOf` (`:195-196`), `MIN/MAX_INTERVAL_MILLIS` (`:194`) still exported; `makeLensSession` still not exported. |
| `packages/devtools/test/agreement/Agreement.test.ts` | Members added by phases 124 to 127 (whyNot, pins, exportTest, policyDiff, impactReplay, matrix, whoCan, faults, sandbox, mcp) | Truth 4c strengthened: `AgreementFeature` is still a closed union and `runners` a `Record` over it (`runners.ts:785`); the reference still calls `evaluate` through `evaluationEnvironment`. |
| `packages/core/src/GateRegistry.ts`, `packages/effect-ui/src/GateRegistration.ts` | Phase 122: a gate instance carries its decision id (`760f7ca30`, `9cc81927f`, `d63a5d5bc`), the unkeyable-hash sentinel moved to `PolicyCatalog` (`0bba4f131`) | Truth 5a still holds: imports are still `effect/*`, `GateState`, `PolicyCatalog`, `PortKey` and types; `gate-registry-leaf` passes in `check-house-style.mjs`; `pnpm circular` finds no cycle; the two-binding BDD scenario passes. |
| Dock rendering (phase 122, not a covered file) | The React dock in `@qadi/devtools` (`DevtoolsDock.tsx`, `TimelineNotice.tsx`) moved to the `@qadi/devtools-ui` island | Truth 3a's rendering link now runs `Shell.tsx:360` `useStore(model.drops)` into `stripItems`, whose `dropsItem` (`StatusStrip.ts:175-179`) prints `describeDrops(ledger)` unchanged. The ported `TimelineNotice.drops.test.ts` passes. |

None of phase 128's owner approvals (128-CONTEXT `Owner approvals`, items 1 to 10) changes an expectation a phase-121 truth names.

## Goal Achievement

### Observable Truths (ROADMAP success criteria)

| # | Truth | Status | Evidence |
| - | ----- | ------ | -------- |
| 1a | A 5,000-record backlog opens in one bulk insert, in under 100 ms | VERIFIED | `TimelineStore.acceptMany` (`TimelineStore.ts:165`) folds a batch and publishes once; `accept` is `acceptMany([record])` (`:193`). The test "a 5,000-record backlog is one bulk insert and notifies a subscriber exactly once" passes (run here). B2 re-decided at HEAD by `scripts/bench/criteria.mjs` over three runs: 6.069 ms, bound < 100 ms, pass (the initial run read 5.852 ms over five). |
| 1b | `pnpm bench` shows pairing cost flat from 500 to 5,000 entries | VERIFIED (see advisory 1) | `PairIndex.ts` (`addEntries`, `removeEntries`, `familyRows`, `applyChange`) is used by `TimelineStore` (`:153`); rows are now built by `pairedRowsAfter` (`:156`, `:231`). B1 re-decided at HEAD over three runs: 1.107, bound <= 1.5, pass. `model.criteria.json` and `model.workloads` still have one commit each, `ddf7e0d8a`. |
| 1c | The old pairing is kept in tests as a differential oracle | VERIFIED | `packages/devtools/test/oracle/Pairing.oracle.ts` and `Pairing.test.ts` have no commit after `6642bcecf` (phase 121). `PairingOracle.property.test.ts`, `Pairing.test.ts`, `Timeline.test.ts` and `TimelineStore.test.ts` pass (run here). |
| 2a | Every model store is bounded and reports capacity and occupancy | VERIFIED (see advisory 2) | `ModelBounds.ts`: `StoreBound` is `Ring { capacity, occupancy } | Mirror { occupancy } | Fixed`; `DockModel`'s bounds compute returns `ModelBounds & Record<StoreMembers<DockModel>, StoreBound>`, so a store added without a row does not compile (the command index added in phase 127 has its `commands` row). `ModelBounds.test.ts` passes. |
| 2b | A `questionsIntervalMillis` outside its range is refused | VERIFIED | `checkedIntervalMillis` call sites: `DockModel.ts:259,265`, `GatesFeed.ts:84`, `DiagnosticsFeed.ts:165`, `Diagnostics.ts:247`. Every other `ntervalMillis` read in `packages/devtools/src` reads a value already normalised. `IntervalBound.test.ts` passes. |
| 3a | A viewer sees how many records were lost and at which stage (server queue, disconnect gap, client ring, backgrounded batch) | VERIFIED | `DropLedger.ts` holds the closed four-stage ledger; `DockModel.drops` is `timelineFeed.drops` (`DockModel.ts:635,656,929`). The island's strip reads it (`devtools-ui/src/dock/Shell.tsx:360`) and prints `describeDrops` (`StatusStrip.ts:178`). `DropLedger.test.ts`, `TimelineFeed.drops.test.ts` and `devtools-ui/test/ported/TimelineNotice.drops.test.ts` pass. |
| 3b | "Unknown" after an unrecoverable gap, never "0 dropped" | VERIFIED | `dropTotal` answers `AtLeast` whenever a stage is `Unknown`; `describeDrops` renders `AtLeast { 0 }` as "records lost: unknown (a gap of unknown size: ...)" (`DropLedger.ts:139`); `fromSource(undefined)` gives `Unknown` for both source stages (`:57-59`). The strip's `dropsItem` marks anything but `Exact { 0 }` as `Warn`. |
| 3c | Retention eviction is not counted as a drop | VERIFIED | `DropLedger.ts:10` states eviction is not a drop; DL14 and DD8 in `DropLedger.test.ts` and `TimelineFeed.drops.test.ts` pin it (run here, green). |
| 4a | A host calls `makeDockModel` from the public surface and drives it with no rendering | VERIFIED | `packages/devtools/src/index.ts:77-78`. `PublicModel.test.ts` passes. |
| 4b | ADR-QD-193's lens-session rule is respected or amended in the same change | VERIFIED | ADR-QD-241 amends it; `LensSession`, `LensSnapshot`, `pickedOf`, `isPicking` are public (`index.ts:195-196`) and `makeLensSession` is not exported. |
| 4c | An agreement corpus shows every devtools feature's verdict equals `evaluate`'s for the same question | VERIFIED | `test/agreement/AgreementFeature.ts:33` closed union, `runners.ts:785` `Record<AgreementFeature, Runner>`, reference through `evaluate` and `evaluationEnvironment` (`runners.ts:24-25`). `Agreement.test.ts` passes. |
| 5a | A React guard and an Effect UI `Can`/`Cannot` both appear in the dock's gate list through one registry contract in core keyed by `PolicyRef` | VERIFIED | `packages/core/src/GateRegistry.ts` (367 lines): `GatePolicy` (`Body | Ref` with `PolicyRefWire`), `gateKeyOf`, `gateWriterFor`, `makeGateRegistry`, exported through core's named barrel (`index.ts:259-268`); `@qadi/react`'s barrel exports none of `makeGateRegistry`, `GateInstance`, `GateKind`, `GateRenderState`. `decisionLayer({ gates })` registers `gateRegistrationLayer(gates)` in a client role (`DecisionLayer.ts:238`). Feature "A react guard and an Effect UI gate on one question are one question in the dock's model" passes (`features/features/gate-instances`, 13 of 13 scenarios). |
| 5b | `@qadi/effect-ui` writes hydration counters the dock reads | VERIFIED | `HydrationCounts.ts` is the only effect-ui module naming the core counters (the `effect-ui-hydration-counts` rule passes in `check-house-style.mjs`; `pageStateRefusalsTotal` appears in no `src` file). `HydrationCounts.test.ts` and `PageState.test.ts` pass. |

**Score:** 9/9 requirement-level truths verified (13/13 sub-truths above), 0 behavior-unverified.

### Required Artifacts

| Artifact | Expected | Status | Details |
| -------- | -------- | ------ | ------- |
| `packages/core/src/GateRegistry.ts` | The contract, store and writer slot | VERIFIED | 367 lines, exported through core's named barrel; `gate-registry-leaf` and `react-free-write-side` rules pass. |
| `packages/devtools/src/model/PairIndex.ts` | Incremental pairing | VERIFIED | Wired from `TimelineStore.ts` (`applyChange`, `pairedRowsAfter`, `touchedBy`, `indexedCount`). |
| `packages/devtools/src/model/TimelineStore.ts` | `acceptMany`, `paired()` | VERIFIED | One publish per batch; `accept` is `acceptMany([record])`. |
| `packages/devtools/src/model/FrameBatch.ts` | Injected-frame batching | VERIFIED | `FrameBatch.test.ts` and `TimelineFeed.frames.test.ts` pass. |
| `packages/devtools/src/model/DropLedger.ts` | Four-stage ledger | VERIFIED | Wired to `DockModel.drops` and the island's status strip. |
| `packages/devtools/src/model/ModelBounds.ts` | Bounds store | VERIFIED | Wired as the model's bounds; every store has a row. |
| `packages/devtools/src/model/IntervalBound.ts` | Interval validator | VERIFIED | Called at every entry point. |
| `packages/effect-ui/src/GateRegistration.ts`, `HydrationCounts.ts` | Registration and counters | VERIFIED | Wired from `DecisionLayer.ts` and `Gates.ts`. |
| `packages/devtools/bench/model.workloads`, `model.criteria.json`, `Pairing.bench.ts`, `Backlog.bench.ts` | Pre-registered benchmarks | VERIFIED | Criteria and workloads unchanged since `ddf7e0d8a`; benches unchanged since `8106342c5`. |
| `spec/decisions/239`, `240`, `241` | The three ADRs | VERIFIED | All three exist. |

### Key Link Verification

| From | To | Via | Status | Details |
| ---- | -- | --- | ------ | ------- |
| `TimelineStore` | `PairIndex` | `applyChange`, `pairedRowsAfter` in the fold | WIRED | `TimelineStore.ts:26,153,156,231`. |
| `DockModel` | `TimelineStore.paired()` | `dock.setTimeline(snapshot, timeline.paired())` | WIRED | `DockModel.ts:611`. |
| `runSource` | `acceptMany` | backlog and live chunk | WIRED | `TimelineStore.ts:251` onward. |
| `TimelineFeed` | `DockModel.drops` | `timelineFeed.drops` | WIRED | `DockModel.ts:635,656,929`. |
| `DockModel.drops` | the dock's drops line | `useStore(model.drops)` then `stripItems` | WIRED | `devtools-ui/src/dock/Shell.tsx:360,369`; `StatusStrip.ts:175-179,285`. |
| `decisionLayer({ gates })` | core registry writer | `gateRegistrationLayer(gates)` using `gateWriterFor` | WIRED | `DecisionLayer.ts:238`; `GateRegistration.ts:31`. |
| `Can`/`Cannot` | `GateRegistration` | `Effect.serviceOption` | WIRED | `Gates.ts`; `GateRegistration.test.ts` passes. |
| `Gates.ts` (devtools) | `gateKeyOf` | key-based grouping | WIRED | `GatesKey.test.ts` and `Gates.join.characterisation.test.ts` pass. |
| Every interval option | `checkedIntervalMillis` | normalisers | WIRED | Five call sites. |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
| -------- | ------------- | ------ | ------------------ | ------ |
| Status strip drops item | `drops` | `timelineFeed.drops`, fed by `SourceRead.dropped`, the feed's `timeline.lost()` and pending-batch counts | Yes | FLOWING |
| Model bounds | store counts | timeline entries, pair index count, pending count, rail rows, registry list, command index | Yes | FLOWING |
| `DockSession` rows | `paired` | `TimelineStore.paired()` | Yes | FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| -------- | ------- | ------ | ------ |
| Model, pairing, oracle, ledger, bounds, interval, frames, public model, agreement, gate join, DockModel (16 files) | `pnpm exec vitest run --maxWorkers=6 --project devtools <16 named files>` | 16 files, 376 tests passed | PASS |
| Core and React registry, effect-ui registration and counters, page state, island drops line (9 files) | `pnpm exec vitest run --maxWorkers=6 --project core --project effect-ui --project react --project devtools-ui <9 named files>` | 9 files, 157 tests passed | PASS |
| Two-binding BDD scenario | `pnpm exec vitest run features/gate-instances` (in `features/`) | 1 file, 13 tests passed | PASS |
| B1 and B2 decided at HEAD | three runs each of `vitest bench --run Pairing.bench` and `Backlog.bench` with `--reporter=json`, then `node scripts/bench/criteria.mjs packages/devtools/bench/model.workloads packages/devtools/bench/model.criteria.json <6 runs>` | B1 1.107 pass, B2 6.069 ms pass, exit 0 | PASS |
| House style, circular | `node scripts/check-house-style.mjs`; `pnpm circular` | 1352 files clean; no circular dependency | PASS |

Note: vitest 5.1.0 has no `--outputJson`; its `--reporter=json --outputFile` output carries the `benchmarks` the reader reads. Three runs per bench is the reader's `MIN_ROUNDS`; the initial verification used five.

Not run here, by the brief: Playwright, gate 14, Stryker, the full workspace suite (phase 128's final gate runs them).

### Probe Execution

SKIPPED. The phase declares no `probe-*.sh`; its probe-like check is gate 14's packed consumer, which phase 128's final gate runs.

### Requirements Coverage

| Requirement | Source Plans | Description | Status | Evidence |
| ----------- | ------------ | ----------- | ------ | -------- |
| DVMOD-01 | 02, 10, 11, 14, 20 | Incremental pairing, bench flat, oracle in tests | SATISFIED | Truths 1b, 1c. |
| DVMOD-02 | 02, 12, 13, 14, 20 | Per-frame batches via injected scheduler; 5,000 backlog in one bulk insert under 100 ms | SATISFIED | Truth 1a; `FrameBatch`, `TimelineFeed.frames` tests. |
| DVMOD-03 | 02, 16, 20 | Every store bounded, capacity and occupancy reported | SATISFIED | Truth 2a. |
| DVMOD-04 | 02, 18, 20 | `makeDockModel` public, ADR-QD-193 respected or amended | SATISFIED | Truths 4a, 4b. |
| DVMOD-05 | 01, 03-08, 18, 20 | Registry contract in core keyed by ref; writer reachable only from its registry; ADR; owner-approved expectation changes | SATISFIED | Truth 5a. |
| DVMOD-06 | 01, 08, 09, 18, 20 | Effect UI gates register; hydration counters written for the dock | SATISFIED | Truths 5a, 5b. |
| DVMOD-07 | 02, 17, 20 | Interval bounded and refused outside its range | SATISFIED | Truth 2b. |
| DVMOD-08 | 02, 19, 20 | Agreement corpus | SATISFIED | Truth 4c. |
| DVDATA-07 | 02, 15, 20 | Per-stage loss; unknown after an unrecoverable gap; eviction excluded | SATISFIED | Truths 3a-3c. |

No orphaned requirement.

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
| ---- | ---- | ------- | -------- | ------ |
| none | - | `TBD`, `FIXME` and `XXX` scan over the covered implementation files | none | No unreferenced debt marker. |

### Human Verification Required

None. The one user-visible surface this phase touches, the drops line in the current React dock, is covered by a rendered-markup test (`TimelineNotice.drops.test.tsx`); Phase 122 owns the final status strip.

## Advisories (not gaps)

1. **Benchmark B1 measures the incremental index, not the per-publish row array.** As pre-registered (ADR-QD-241, D-18), B1 times `PairIndex` insert, evict and the touched family's rows, and excludes the snapshot array. At the initial verification `pairedRows` mapped over every retained entry on each publish. Since `af1f5f04f` (128-27) a fold reuses the row of every untouched family (`pairedRowsAfter`), so the remaining per-publish cost is one lookup per entry, not a family lookup and a new row per entry. B2 (6.069 ms for 5,000 records, pairing included) stays far under 100 ms.
2. **`questions` and `roles` report `Mirror { occupancy }` with no capacity, and several stores report `Fixed`.** The owner-recorded design (CONTEXT D-17): those stores hold a host input and add no growth. "Reports its capacity" holds for the model-owned accumulators only. A decided interpretation, not a defect.
3. **Two review findings were skipped, one fix was deferred, all with a recorded reason** (`121-REVIEW-DISPOSITION.md`, `open: 0`): IN-02, IN-05 and the `update` alternative for WR-06. None touches a success criterion.

## Gaps Summary

No gaps. Every roadmap success criterion still holds at HEAD: the code exists, is wired and carries data, and the named tests, the two-binding BDD scenario and both pre-registered benchmarks pass. The later phases' changes to covered files either add stores and members the phase's compile-time rules force to be bounded and checked (DockModel, ModelBounds, the agreement corpus) or make pairing cheaper without changing its result (128-27).

---

_Verified: 2026-12-16 (re-verification for phase 128; initial 2026-12-05)_
_Verifier: Claude (gsd-verifier)_
