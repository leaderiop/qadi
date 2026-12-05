---
phase: QD-121-model
verified: 2026-12-05T15:45:00Z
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
covered_digest: "v4:sha256:fa34405539c894578c3a7a8242256a239b76f349df625ec7e8b33e2ed74c452e"
behavior_unverified: 0
overrides_applied: 0
---

# Phase 121: Model Verification Report

**Phase Goal:** The dock's headless model is public, incremental and bounded, both bindings feed one gate registry contract in core, and every lost record is counted by stage.
**Verified:** 2026-12-05
**Status:** passed
**Re-verification:** No, initial verification

The SUMMARY claims were not taken as evidence. Each truth below was checked against the code and, where it hinges on runtime behavior, against a named test that was run in this verification.

## Goal Achievement

### Observable Truths (ROADMAP success criteria)

| # | Truth | Status | Evidence |
| - | ----- | ------ | -------- |
| 1a | A 5,000-record backlog opens in one bulk insert, in under 100 ms | VERIFIED | `TimelineStore.acceptMany` (`TimelineStore.ts:125`) folds a batch with `ingestMany`, updates the pair index and publishes once; `runSource` hands the backlog to it in one call (`:230`). The test "a 5,000-record backlog is one bulk insert and notifies a subscriber exactly once" passes (run here). B2 re-decided over the five kept runs by `scripts/bench/criteria.mjs`: 5.852 ms, bound < 100 ms, pass. |
| 1b | `pnpm bench` shows pairing cost flat from 500 to 5,000 entries | VERIFIED (see advisory 1) | `PairIndex.ts` (`addEntries`, `removeEntries`, `familyRows`) is used by `TimelineStore` through `applyChange`; `DockSession` reads `timeline.paired()` and no `src` module calls `pairedEntries` but the public export. B1 re-decided over the five kept runs: 1.034, bound <= 1.5, pass. The criteria file and workloads file have one commit each, `ddf7e0d8a`, which precedes every model change. |
| 1c | The old pairing is kept in tests as a differential oracle | VERIFIED | `packages/devtools/test/oracle/Pairing.oracle.ts` holds the pre-phase `pairedEntries` body; compared against `git show 8b66ac38a:.../Pairing.ts` it is the same code with an `oracle` prefix. `PairingOracle.property.test.ts` runs 1000 runs per property and asserts both the run count and a non-vacuous comparison count. The original `Pairing.test.ts`, `Timeline.test.ts` and `TimelineStore.test.ts` have no diff against the phase base. |
| 2a | Every model store is bounded and reports capacity and occupancy | VERIFIED (see advisory 2) | `ModelBounds.ts`: `ModelBounds` is a mapped type over the closed `ModelStoreName` union, so a store without a row does not compile; `boundsOf` writes a `Ring { capacity, occupancy }` for the timeline, pending batch, pair index, sightings rail and port-call log, `Mirror { occupancy }` for `questions` and `roles`, `Fixed` for the rest. `DockModel.bounds` is a member. `ModelBounds.test.ts` passes. |
| 2b | A `questionsIntervalMillis` outside its range is refused | VERIFIED | `IntervalBound.ts` `checkedIntervalMillis` throws unless an integer in `[1, 600000]`. Call sites: `DockModel.ts:204,210` (`questionsIntervalMillis` and `diagnostics.intervalMillis`), `GatesFeed.ts:84`, `DiagnosticsFeed.ts:165`, `Diagnostics.ts:240`. A grep of every `ntervalMillis` use in `packages/devtools/src` finds no unchecked consumer. `IntervalBound.test.ts` passes. `MIN_INTERVAL_MILLIS` and `MAX_INTERVAL_MILLIS` are exported from the root. |
| 3a | A viewer sees how many records were lost and at which stage (server queue, disconnect gap, client ring, backgrounded batch) | VERIFIED | `DropLedger.ts` defines the closed four-stage ledger, each a core `GapCount`; `serverQueue` and `disconnectGap` come from `SourceRead.dropped` through `fromSource`, `clientRing` from `timeline.lost()` deltas in `TimelineFeed.ts:262-267`, `backgrounded` from the pending batch. `DockModel.drops` is fed by `timelineFeed.drops`; `DevtoolsDock.tsx:114,181` passes it to `TimelineNotice.tsx`, which renders `describeDrops`. `DropLedger.test.ts`, `TimelineFeed.drops.test.ts` and `TimelineNotice.drops.test.tsx` pass. |
| 3b | "Unknown" after an unrecoverable gap, never "0 dropped" | VERIFIED | `dropTotal` answers `AtLeast` whenever any stage is `Unknown`; `describeDrops` renders `AtLeast { 0 }` as "records lost: unknown (a gap of unknown size: ...)" and never as a zero. A source that gives no `dropped` reads `Unknown` for both source stages (`fromSource`). |
| 3c | Retention eviction is not counted as a drop | VERIFIED | Only `lost` (an entry no published snapshot held) feeds `clientRing`; the header of `DropLedger.ts` states eviction and duplicates are not counted, and the tests DL14 and DD8 in `DropLedger.test.ts` and `TimelineFeed.drops.test.ts` pin it (run here, green). |
| 4a | A host calls `makeDockModel` from the public surface and drives it with no rendering | VERIFIED | `packages/devtools/src/index.ts:48-49` exports `makeDockModel` and `DockModel`, `DockModelInputs`, `DockModelOptions`. `PublicModel.test.ts` passes. Gate 14's packed consumer (`scripts/check-package-install.mjs:812,1079`) builds a model and reads from it. The surface compare (`121-surface-compare.txt`) lists exactly the pre-stated names. |
| 4b | ADR-QD-193's lens-session rule is respected or amended in the same change | VERIFIED | ADR-QD-241 amends it: the lens session stays model-owned (`makeLensSession` stays package-private) and `model.lens`, `LensSession`, `LensSnapshot`, `pickedOf` and `isPicking` become public. The surface compare shows those names added and `makeLensSession` not added. |
| 4c | An agreement corpus shows every devtools feature's verdict equals `evaluate`'s for the same question | VERIFIED | `test/agreement/`: `AgreementFeature` is the closed union `simulation | whatIf | replay | remedies`; `runners.ts` is a `Record` over it, so a feature without a runner does not compile; `reference` calls core's `evaluate` through the sealed `evaluationEnvironment`. Verdicts are compared on decision tag, failure tag and obligations in order. Control tests prove a wrong runner and a silent runner fail. `Agreement.test.ts` passes. |
| 5a | A React guard and an Effect UI `Can`/`Cannot` both appear in the dock's gate list through one registry contract in core keyed by `PolicyRef` | VERIFIED | `packages/core/src/GateRegistry.ts` (358 lines) holds the contract, `GatePolicy` (`Body | Ref`), `gateKeyOf`, the `#writer` private slot and `gateWriterFor`. `GateRegistry` imports only `effect/*`, `GateState`, `PolicyCatalog`, `PortKey` and types; `gate-registry-leaf` is in `check-house-style.mjs` and `pnpm circular` reports no cycle. `packages/react` no longer exports `makeGateRegistry`, `GateInstance`, `GateKind`, `GateRegistry`, `GateRegistryOptions` or `GateRenderState` (surface compare). `GateRegistration.ts` registers `Can`/`Cannot` through `decisionLayer({ gates })`. The BDD scenario "A react guard and an Effect UI gate on one question are one question in the dock's model" mounts both bindings into one registry and reads 1 question asked by 2 guards through the public `makeDockModel`; `pnpm test:bdd` passes (38 files, 608 tests). |
| 5b | `@qadi/effect-ui` writes hydration counters the dock reads | VERIFIED | `HydrationCounts.ts` is the only effect-ui module naming the five core counters (grep: no other `src` file names them, and `pageStateRefusalsTotal` is gone from `src`); it writes to the default registry with `updateUnsafe(..., registry)`. `HydrationCounts.test.ts` and `PageState.test.ts` pass. |

**Score:** 9/9 requirement-level truths verified (13/13 sub-truths above), 0 behavior-unverified.

### Required Artifacts

| Artifact | Expected | Status | Details |
| -------- | -------- | ------ | ------- |
| `packages/core/src/GateRegistry.ts` | The contract, store and writer slot | VERIFIED | Exists, 358 lines, exported through core's named barrel (surface compare), leaf rule and `react-free-write-side` rule present in `scripts/check-house-style.mjs`. |
| `packages/devtools/src/model/PairIndex.ts` | Incremental pairing | VERIFIED | Wired from `TimelineStore.ts` (`applyChange`, `pairedRows`, `indexedCount`). |
| `packages/devtools/src/model/TimelineStore.ts` | `acceptMany`, `paired()` | VERIFIED | One publish per batch; `accept` is `acceptMany([record])`. |
| `packages/devtools/src/model/FrameBatch.ts` | Injected-frame batching | VERIFIED | `FrameBatch.test.ts` and `TimelineFeed.frames.test.ts` pass; no `setTimeout` or `requestAnimationFrame` in the model. |
| `packages/devtools/src/model/DropLedger.ts` | Four-stage ledger | VERIFIED | Wired to `DockModel.drops` and the React notice. |
| `packages/devtools/src/model/ModelBounds.ts` | Bounds store | VERIFIED | Wired as `DockModel.bounds`. |
| `packages/devtools/src/model/IntervalBound.ts` | Interval validator | VERIFIED | Called at every entry point. |
| `packages/effect-ui/src/GateRegistration.ts`, `HydrationCounts.ts` | Registration and counters | VERIFIED | Wired from `DecisionLayer.ts` and `Gates.ts`. |
| `packages/devtools/bench/model.workloads`, `model.criteria.json`, `Pairing.bench.ts`, `Backlog.bench.ts` | Pre-registered benchmarks | VERIFIED | Criteria committed in `ddf7e0d8a` before the benches (`8106342c5`); never edited since. |
| `spec/decisions/239`, `240`, `241` | The three ADRs | VERIFIED | All three exist. |

### Key Link Verification

| From | To | Via | Status | Details |
| ---- | -- | --- | ------ | ------- |
| `TimelineStore` | `PairIndex` | `applyChange`, `pairedRows` in `acceptMany` | WIRED | `TimelineStore.ts:25,132-134`. |
| `DockModel` | `TimelineStore.paired()` | `dock.setTimeline(snapshot, timeline.paired())` | WIRED | `DockModel.ts:397,404`. |
| `runSource` | `acceptMany` | backlog and live chunk | WIRED | `TimelineStore.ts:219,230`. |
| `TimelineFeed` | `DockModel.drops` | `timelineFeed.drops` | WIRED | `DockModel.ts:461,528`. |
| `DockModel.drops` | dock timeline notice | `useStoreSnapshot(model.drops)` then `TimelineNotice` | WIRED | `DevtoolsDock.tsx:114,181`; `TimelineNotice.tsx:44-53`. |
| `decisionLayer({ gates })` | core registry writer | `gateRegistrationLayer(gates)` using `gateWriterFor` | WIRED | `DecisionLayer.ts:194`; `GateRegistration.ts`. |
| `Can`/`Cannot` | `GateRegistration` | `Effect.serviceOption` | WIRED | `Gates.ts:38,93`. |
| `Gates.ts` (devtools) | `gateKeyOf` | key-based grouping | WIRED | `GatesKey.test.ts` and the 48-row characterisation pass. |
| Every interval option | `checkedIntervalMillis` | normalisers | WIRED | Five call sites. |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
| -------- | ------------- | ------ | ------------------ | ------ |
| `TimelineNotice` drops line | `drops` | `timelineFeed.drops`, fed by `SourceRead.dropped` and the feed's own `timeline.lost()` and pending-batch counts | Yes | FLOWING |
| `DockModel.bounds` | `BoundsKey` counts | timeline entries, pair index count, pending count, rail rows, registry list | Yes | FLOWING |
| `DockSession` rows | `paired` | `TimelineStore.paired()` | Yes | FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| -------- | ------- | ------ | ------ |
| B1 and B2 decided over kept runs | `node scripts/bench/criteria.mjs packages/devtools/bench/model.workloads packages/devtools/bench/model.criteria.json <5 pairing runs> <5 backlog runs>` | B1 1.034 pass, B2 5.852 ms pass, exit 0 | PASS |
| Model, ledger, bounds, interval, agreement, registry, effect-ui (15 files) | `pnpm vitest run <15 named files>` | 15 files, 253 tests passed | PASS |
| React, join characterisation, DockModel, surface, pair index, drops notice (9 files) | `pnpm vitest run <named files>` | 9 files, 146 tests passed | PASS |
| BDD including the two-binding scenario | `pnpm test:bdd` | 38 files, 608 tests passed | PASS |
| House style, API surface, circular | `node scripts/check-house-style.mjs`; `node scripts/check-api-surface.mjs`; `pnpm circular` | 790 files clean; 1108 exports documented; no circular dependency | PASS |

The full workspace suite and `pnpm check:pr` were not re-run; the orchestrator recorded `pnpm spec:verify:strict && pnpm check:pr` exiting 0 after the review fixes.

### Probe Execution

Step 7b/7c: SKIPPED. The phase declares no `probe-*.sh`; its probe-like check is gate 14's packed consumer, which `pnpm check:pr` runs and the orchestrator reports green.

### Requirements Coverage

Every ID in the phase's plan frontmatter is accounted for, and every ID `REQUIREMENTS.md` maps to Phase 121 is claimed by a plan (no orphans).

| Requirement | Source Plans | Description | Status | Evidence |
| ----------- | ------------ | ----------- | ------ | -------- |
| DVMOD-01 | 02, 10, 11, 14, 20 | Incremental pairing, bench flat, oracle in tests | SATISFIED | Truths 1b, 1c. |
| DVMOD-02 | 02, 12, 13, 14, 20 | Per-frame batches via injected scheduler; 5,000 backlog in one bulk insert under 100 ms | SATISFIED | Truth 1a; `FrameBatch`, `TimelineFeed.frames` tests. |
| DVMOD-03 | 02, 16, 20 | Every store bounded, capacity and occupancy reported | SATISFIED | Truth 2a. |
| DVMOD-04 | 02, 18, 20 | `makeDockModel` public, ADR-QD-193 respected or amended | SATISFIED | Truths 4a, 4b. |
| DVMOD-05 | 01, 03-08, 18, 20 | Registry contract in core keyed by ref; writer reachable only from its registry; ADR; owner-approved expectation changes | SATISFIED | Truth 5a. `Gates.join.characterisation.test.ts` diff against the phase base is exactly the shape change owner row 1 allows; the 48-row table is untouched. |
| DVMOD-06 | 01, 08, 09, 18, 20 | Effect UI gates register; hydration counters written for the dock | SATISFIED | Truths 5a, 5b. |
| DVMOD-07 | 02, 17, 20 | Interval bounded and refused outside its range | SATISFIED | Truth 2b. |
| DVMOD-08 | 02, 19, 20 | Agreement corpus | SATISFIED | Truth 4c. |
| DVDATA-07 | 02, 15, 20 | Per-stage loss; unknown after an unrecoverable gap; eviction excluded | SATISFIED | Truths 3a-3c. |

`REQUIREMENTS.md` lists all nine as `[x]` and "Complete" in the traceability table.

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
| ---- | ---- | ------- | -------- | ------ |
| none | - | `TBD`, `FIXME` and `XXX` scan over the 56 `src`, `scripts` and `bench` files the phase changed | none | No unreferenced debt marker. |

No stub, hollow prop or static-return pattern was found in the phase's artifacts.

### Human Verification Required

None. The one user-visible surface this phase touches, the drops line in the current React dock, is covered by a rendered-markup test (`TimelineNotice.drops.test.tsx`); Phase 122 owns the final status strip.

## Advisories (not gaps)

1. **Benchmark B1 measures the incremental index, not the per-publish row array.** As pre-registered (ADR-QD-241, D-18), B1 times `PairIndex` insert, evict and the touched family's rows, and excludes the snapshot array. `pairedRows` (`PairIndex.ts:218`) still maps over every retained entry on each publish, so end-to-end cost per publish is linear in the window (the old pairing was quadratic). Batching publishes once per backlog or chunk bounds the effect, and B2 (5.852 ms for 5,000 records, pairing included) shows it is nowhere near the 100 ms bound. The criterion was met as written and the ADR discloses the exclusion, so this is not a gap against DVMOD-01. A future phase that renders a very large live feed per record should revisit it.
2. **`questions` and `roles` report `Mirror { occupancy }` with no capacity, and nine stores report `Fixed`.** This is the owner-recorded design (CONTEXT D-17): those stores hold a host input and add no growth, and capping them would break "instances is the registry's own array". Strictly read, "reports its capacity" holds for the model-owned accumulators only. Recorded as a decided interpretation, not a defect.
3. **Two review findings were skipped, one fix was deferred, all with a recorded reason** (`121-REVIEW-DISPOSITION.md`, `open: 0`): IN-02 (the registry constructor is reachable by design, ADR-QD-239), IN-05 (`countDehydrated` counts at evaluation), and the `update` alternative for WR-06, which reverses ADR-QD-240 Rev 1.1 and needs an owner decision. None touches a success criterion.

## Gaps Summary

No gaps. Every roadmap success criterion is backed by code that exists, is wired and carries data, and by a test that was run in this verification. The two pre-registered benchmarks were decided by the committed reader over the kept runs and pass. The owner-approved expectation changes that were spot-checked (row 1's characterisation file; the untouched Pairing, Timeline and TimelineStore tests) match what the approvals allow.

---

_Verified: 2026-12-05_
_Verifier: Claude (gsd-verifier)_
