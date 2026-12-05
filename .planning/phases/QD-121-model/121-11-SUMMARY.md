---
phase: QD-121-model
plan: 11
subsystem: devtools-model
tags: [devtools, pairing, pair-index, timeline-store, dock-session, hashmap]

requires:
  - phase: QD-121-model
    provides: "The differential oracle (plan 10) and ADR-QD-241 (plan 02)"
provides:
  - "packages/devtools/src/model/PairIndex.ts: package-private immutable index (HashMap of evaluationId to family in timeline order with disagrees), emptyPairIndex, pairIndexOf, addEntries, removeEntries, replaceEntries, reindex, familyRows, pairedRows, and the PairedEntry/PairRole types"
  - "TimelineStore.paired(): the rows of getSnapshot(), built in the same step as every accept, resize, clear and unpause, the same array until the next publish, the frozen view's rows while paused"
  - "DockSession reads the store's rows (init.paired, setTimeline(timeline, paired)) and no longer pairs"
  - "pairedEntries is one grouping pass over the one row rule"
  - "The oracle property extended to paired() after every operation"
affects: [QD-121 plans 12, 13, 14, 20]

requirements-completed: []

actuals:
  tokens: 9800
  tasks: 2
  commits: 2

plan_head_before: 29bdfd1044fcbaaf7e016837e74855f03061d388
plan_head_after: 9f64c7842abfb2c1eaa51992b6b70698e9d2de46

tech-stack:
  added: []
  patterns:
    - "A derived reading is built by the store in the step that changes its source and cached until the next publish, so a listener reads rows of the timeline it was told about"
    - "An index change is read off the two timelines by identity (reindex), so a fold that gains a way to add, evict or merge needs no change in the index"

key-files:
  created:
    - packages/devtools/src/model/PairIndex.ts
    - packages/devtools/test/model/PairIndex.test.ts
    - .planning/phases/QD-121-model/121-11-base.sha
    - .planning/phases/QD-121-model/121-11-session.diff
  modified:
    - packages/devtools/src/model/TimelineStore.ts
    - packages/devtools/src/model/TimelineFeed.ts
    - packages/devtools/src/model/Pairing.ts
    - packages/devtools/src/model/DockSession.ts
    - packages/devtools/src/model/DockModel.ts
    - packages/devtools/src/model/Timeline.ts
    - packages/devtools/test/model/DockSession.test.ts
    - packages/devtools/test/model/PairingOracle.property.test.ts

key-decisions:
  - "The family map is a persistent effect/HashMap, so add, remove and familyRows cost the changed family and not the size of the timeline (plan 14's B1 measures exactly these)"
  - "A merged obligation outcome replaces its decision IN PLACE (replaceEntries): a remove and an add would move it behind a row it ties with on `at`, and the oracle property and a pinned test fail on that mutant"
  - "The index is advanced by reindex(index, prev, next), which reads removed, added and replaced entries off the two timelines by identity, rather than by hooking the fold"
  - "PairedEntry and PairRole are declared in PairIndex.ts and re-exported by Pairing.ts: madge counts type-only imports, so PairIndex.ts cannot import Pairing.ts while Pairing.ts calls PairIndex.ts"
  - "pairedRows reads an entry the index lacks as Alone (a reachable, tested branch) instead of leaving an unreachable undefined case"

duration: 25 min
completed: 2026-12-05
status: complete
---

# Phase QD-121 Plan 11: The pair index Summary

**The timeline store now keeps a `HashMap` pair index keyed by evaluation id, updated in the same step as every accept, resize and clear, and hands out its rows through `paired()`; the dock session reads them and no longer pairs, and `pairedEntries` is one grouping pass. The oracle property agrees at every step: 1000 runs, 29,739 comparisons.**

## Run and comparison count (the numbers the plan asks for)

`PairingOracle property: 1000 runs, 29739 comparisons`, printed by the property's own report (shown with `--disableConsoleIntercept`; vitest swallows `console.info` otherwise). A comparison is one `assert.deepStrictEqual`: after every operation (a record fed or a resize) the store's `getSnapshot()` against the oracle's timeline, `pairedEntries(getSnapshot())` against `oraclePairedEntries(oracle)`, and now `store.paired()` against `oraclePairedEntries(oracle)`, three per operation. `numRuns` is 1000 (the floor is 500). The fixed-sequence case adds three comparisons (it gained one, on `paired()`). Plan 10's count was 19,224 for two per operation.

The tie case is generated, not just hand-written: replacing the in-place replace with a remove-and-add (a mutant I tried and reverted) fails the property after 87 runs and fails the pinned test "an outcome merged into one of two rows that tie keeps both in place".

## Tasks and commits

| Task | Commit | What |
| ---- | ------ | ---- |
| 1 (tracer) | `1e9f58ec4` | `PairIndex.ts`; `TimelineStore.paired()` with the index moving in the accept, clear, resize and pause steps; `idleTimeline.paired`; `DockSession` takes `paired` at construction and in `setTimeline`; `DockModel` passes `timeline.paired()`; `pairedEntries` reimplemented over the same row rule; tracer test (two records from two environments into a store wired to a dock session). |
| 2 | `9f64c7842` | `PairIndex.test.ts` edge cases (Origin handoff on eviction, `disagrees` clearing, clear and resize, pause, in-place merge on a tie, orphan joined, the index functions directly) and the oracle property extended to `paired()`. |

The tracer gate passed: the four plan files (`PairIndex`, `DockSession`, `TimelineStore`, `DockModel` tests) were green end to end before Task 2 started.

Task 2 is marked `tdd="true"`, but its reimplementation of `pairedEntries` and the index were needed by Task 1's tracer (the row rule is shared), so they landed in Task 1's commit. Task 2's tests passed on first run against that code; there is no separate RED commit. I checked they can fail with the mutant above.

## Expectation changes

None. No existing Pairing or Timeline expectation changed: `git diff 121-11-base.sha -- packages/devtools/test/model/Pairing.test.ts packages/devtools/test/model/Timeline.test.ts` is empty, and `pnpm-lock.yaml` is unchanged.

Call-shape adaptation (the plan's step 3), `packages/devtools/test/model/DockSession.test.ts`: `makeDockSession` and `setTimeline` gain the rows argument, every compared value is kept at the same strength. Diff saved at `.planning/phases/QD-121-model/121-11-session.diff`; it contains no changed `assert`/`expect` line, only these:

| Line | Old | New |
| ---- | --- | --- |
| `make` | `makeDockSession({ timeline: initial, simulation })` | adds `paired: pairedEntries(initial)` |
| "re-reads rows, counts, environments..." | `session.setTimeline(timeline)` | `session.setTimeline(timeline, pairedEntries(timeline))` |
| "the same timeline publishes nothing..." (two calls) | `setTimeline(timeline)`, `setTimeline(fold([allowRecord("pair", 100)]))` | `setTimeline(timeline, pairedEntries(timeline))`, `setTimeline(shorter, pairedEntries(shorter))` |
| "a key a later timeline dropped reads Evicted" | `setTimeline(fold([allowRecord("pair", 100)]))` | `setTimeline(shorter, pairedEntries(shorter))` |

`shorter` is a module constant, `fold([allowRecord("pair", 100)])`, the value both call sites built inline.

`PairingOracle.property.test.ts` (plan 10's file, extended as its header says plans 11 to 13 do): adds the `paired()` comparison and a same-reference check; no existing comparison changed.

## Acceptance criteria

- `grep -c "pairedEntries" packages/devtools/src/model/DockSession.ts` prints 0; `grep -c "PairIndex" packages/devtools/src/index.ts` prints 0.
- `121-11-session.diff` written, exit 0, contents above.
- `git diff 121-11-base.sha -- Pairing.test.ts Timeline.test.ts` is empty.
- `.filter(` in `Pairing.ts` outside comments: one, in `pairsOf` (`new Map([...grouped].filter(([, family]) => family.length > 1))`); zero inside `pairedEntries`.

## Verification

`pnpm vitest run --project devtools && pnpm test:tstyche && pnpm typecheck && pnpm lint && pnpm circular && pnpm spec:api` exits 0 (125 files, 2307 tests; house-style 771 files clean). `pnpm spec:package` also passes (10 packages, 624 runtime exports); the lint output carries only the pre-existing warnings from the untracked `.codex/` hooks and `packages/core/test/ResourceWire.test.ts`.

## Deviations from Plan

**1. [Rule 3 - Blocking] `isAfter` exported from `Timeline.ts`; `PairedEntry`/`PairRole` moved into `PairIndex.ts`**
- **Found during:** Task 1
- **Issue:** The index places an entry in its family by the rule the timeline placed it in the whole, which is `Timeline.ts`'s private `isAfter`. And `pnpm circular` counts type-only imports, so `Pairing.ts` (calls the index) and `PairIndex.ts` (needs the row types) formed a cycle.
- **Fix:** `Timeline.ts` exports `isAfter` (a one-word change, still out of every barrel). The two row types and their docs moved to `PairIndex.ts`, and `Pairing.ts` re-exports them, so `index.ts` and every importer are unchanged. `Timeline.ts` was not in the plan's `files_modified`.
- **Files modified:** `packages/devtools/src/model/Timeline.ts`, `PairIndex.ts`, `Pairing.ts`
- **Verification:** `pnpm circular`, `pnpm typecheck`, `pnpm spec:api` pass; `Timeline.test.ts` is untouched and green.
- **Committed in:** `1e9f58ec4`

**2. [Rule 1 - Bug avoided] Merged outcomes replace in place**
- **Found during:** Task 1 design
- **Issue:** `ingest` merges an obligation outcome into its decision with `entries.map`, keeping the decision's position. Diffing that as remove plus add would move it behind a row it ties with.
- **Fix:** `reindex` pairs a removed and an added entry with the same `entryKey` and calls `replaceEntries`. Pinned by a test and by the property.
- **Committed in:** `1e9f58ec4`

**Total deviations:** 2 (one blocking, one design correction); no scope creep.

## Decisions Made

See `key-decisions`. `pairsOf` is deliberately left as it was: it was already one grouping pass (`Arr.groupBy`), so reimplementing it would only risk changing its iteration order for integer-like evaluation ids.

## Issues Encountered

None.

## Known Stubs

None.

## Threat Flags

None. T-121-18: the index moves in the same function as the entries it describes (`accept`, `clear`, `resize`, `setPaused`) before the one publish, and the property checks `paired()` after every step. T-121-SC: nothing installed; `pnpm-lock.yaml` is unchanged.

## Next Phase Readiness

Plan 12 (bulk insert) can extend `reindex` unchanged: it reads a bulk change off the two timelines the same way. DVMOD-01 stays open in REQUIREMENTS.md because plans 14 and 20 still declare it (the flat benchmark is plan 14's). `PairIndex.ts` exports `addEntries`, `removeEntries` and `familyRows` as the three operations plan 14's B1 measures.

## Self-Check: PASSED

- `PairIndex.ts`, `PairIndex.test.ts`, `121-11-base.sha` and `121-11-session.diff` exist.
- Commits `1e9f58ec4` and `9f64c7842` are ancestors of HEAD; the plan's commit count measured from the ledger is 2.
