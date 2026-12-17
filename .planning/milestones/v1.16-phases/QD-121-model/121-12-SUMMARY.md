---
phase: QD-121-model
plan: 12
subsystem: devtools-model
tags: [devtools, timeline, bulk-insert, accept-many, pair-index, oracle]

requires:
  - phase: QD-121-model
    provides: "The differential oracle (plan 10) and the pair index with TimelineStore.paired() (plan 11)"
provides:
  - "Timeline.ts: ingestMany(timeline, records) -> TimelineChange { timeline, removed, added, replaced }, one pass over a batch; ingestAll and ingest are batches over it"
  - "TimelineStore.acceptMany(records): one fold, the pair index moved in the same step, one publish only when the snapshot reference changed; accept(record) is acceptMany([record])"
  - "runSource takes Pick<TimelineStore, 'acceptMany'> and hands the backlog over in one call; the live half hands a record at a time, unchanged"
  - "PairIndex.applyChange(index, change) replaces reindex: the fold's own report of what it removed, added and replaced in place"
affects: [QD-121 plans 13, 14, 15, 20]

requirements-completed: []

actuals:
  tokens: 6700
  tasks: 2
  commits: 2

plan_head_before: 7cee4e9dd8f7c60558966828cd9c279f857ae8c3
plan_head_after: a207645c5f234e5ae140576719f029ccbdf0abb0

tech-stack:
  added: []
  patterns:
    - "A bulk fold is exactly the per-record fold: arrival order walked once against indexes of the evaluations the batch names, a binary-search placement into a working list and an eviction cursor, so a record that depends on what an earlier record of the batch left (or what the bound already evicted) answers as it would one at a time"
    - "The fold reports its own change (removed, added, replaced) instead of the index diffing two timelines, because a slot evicted and re-sent in one batch looks like an in-place replacement in a diff"

key-files:
  created:
    - packages/devtools/test/model/TimelineStore.acceptMany.test.ts
    - .planning/phases/QD-121-model/121-12-base.sha
  modified:
    - packages/devtools/src/model/Timeline.ts
    - packages/devtools/src/model/TimelineStore.ts
    - packages/devtools/src/model/PairIndex.ts
    - packages/devtools/src/model/TimelineFeed.ts
    - packages/devtools/test/model/PairingOracle.property.test.ts
    - packages/devtools/test/model/TimelineFeed.listeners.test.ts
    - packages/devtools/test/model/TimelineFeed.test.ts
    - packages/devtools/test/model/DockModel.listeners.test.ts

key-decisions:
  - "The batch is NOT sorted ahead of its fold, against the plan's wording ('sort the batch with sinkRecordOrder, merge'): whether a record joins an orphan, merges into a decision or repeats a slot depends on what earlier records of the batch left and on what the bound had already evicted, so a sorted batch answers a different timeline from the per-record oracle. The oracle property kills the bound-once variant after 3 runs. Each record lands by binary search on a working list and eviction moves a cursor, which is the same one pass and one publish and costs the same order of work"
  - "ingest, ingestAll and the store share ingestMany; the old per-record ingestDecision/ingestObligations/insert/bound are deleted from src (the oracle files keep them verbatim), so Timeline.test.ts now exercises the new path through ingest"
  - "PairIndex.reindex (diff of two timelines) is deleted for applyChange; nothing else called it and no test named it"
  - "The backlog is handed over as one acceptMany call; the live half calls acceptMany([record]) per record, so per-chunk delivery stays plan 13's and LF2 keeps its expectation"

duration: 40 min
completed: 2026-12-05
status: complete
---

# Phase QD-121 Plan 12: The bulk insert Summary

**`TimelineStore.acceptMany` folds a batch in one pass and publishes once, `ingestAll`/`ingest` are that same fold, and `runSource` hands the backlog over in one call: a 5,000-record backlog notifies a subscriber exactly once. The fold equals the per-record oracle after every generated batch (1,000 runs, 1,954 batches, 8,298 comparisons).**

## Property run and comparison counts

Printed by the properties' own reports (`--disableConsoleIntercept`); the sequences are random, so the batch and comparison totals move a little per run. A comparison is one `assert.deepStrictEqual` against the oracle.

| Property | numRuns | Counts of the last run |
| -------- | ------- | ---------------------- |
| plan 10/11's per-record property (unedited) | 1000 | 28,746 comparisons |
| batches: random splits of each generated sequence plus a resize, snapshot, `pairedEntries(snapshot)` and `paired()` against the oracle's per-record reduce after every batch, and the publish count (1 when the snapshot reference moved, 0 when it did not) | 1000 | 1,954 batches, 8,298 comparisons |
| `ingestAll` of the whole sequence onto an empty timeline and the second half onto a timeline already holding the first | 1000 | 2,000 comparisons |

The batch property has teeth: replacing the in-pass eviction with one bound at the end of the batch (the plan's "bound once", read literally) fails both new properties within 3 runs (`capacity 1`, two records of one `at`), which is why the fold evicts as it goes.

## Tasks and commits

| Task | Commit | What |
| ---- | ------ | ---- |
| 1 (tracer) | `b976df4e2` | `ingestMany` and `TimelineChange`; `acceptMany` on the store, `accept` as a batch of one, `idleTimeline.acceptMany`, `runSource` and the feed's engine on `acceptMany` (guarded as `accept` was); `applyChange` for the index; the tracer test (5,000 records through `runSource` notify once, and over capacity keep the newest `capacity`); the LF1 and TF9 expectation changes below, which the source change forces. |
| 2 | `a207645c5` | The edge cases (one slot twice, re-sent held slots, empty batch, over-capacity with the index holding no evicted entry, outcome before its decision in one batch, orphan that stays, `NaN` instants, a slot evicted and re-sent in one batch, `accept` equals `acceptMany([r])`); the two oracle properties over random batches and `ingestAll`; the DL20 expectation below. |

Task 2 is `tdd="true"`, but the code it tests landed in Task 1's commit (a tracer builds the whole path), so there is no separate RED commit. I checked the new properties can fail with the bound-once mutant above, and restored the file from a saved copy.

The LF1 change is the plan's Task 2 row 8; it sits in Task 1's commit because Task 1's source change turns it red, and a commit that leaves a test red is worse than one that carries its approved change early.

## Expectation changes (file, title, old, new)

All are the one approved cause, "a multi-record backlog now publishes once": no other kind of assertion changed. `PairingOracle.property.test.ts`'s two original cases are untouched (two new `it` blocks and an updated header comment were added), and every Pairing and Timeline expectation is as it was (`git diff 121-12-base.sha -- packages/devtools/test/model/Timeline.test.ts packages/devtools/test/model/Pairing.test.ts` is empty).

| Row | File | Title | Old | New |
| --- | ---- | ----- | --- | --- |
| 8 | `packages/devtools/test/model/TimelineFeed.listeners.test.ts` | LF1 a timeline listener that throws on a backlog record ends the read, and the status says it stopped | `idsOf(feed)` `["r1"]` | `["r1", "r2"]` (status `Stopped` with the reason unchanged; title unchanged) |
| 10 | `packages/devtools/test/model/TimelineFeed.test.ts` | TF9 a read replaced while it is delivering its backlog writes nothing more | `idsOf(feed)` `["a1", "b"]` | `["a1", "a2", "a3", "b"]`: the swap the listener makes runs on the one publish that already holds the three-record backlog, and `b` follows |
| 10 | `packages/devtools/test/model/DockModel.listeners.test.ts` | DL20 a source whose records reach an always-throwing explorer listener is read until the first of them and the status says it stopped | timeline ids `["r1"]` | `["r1", "r2"]` (status `Stopped` unchanged) |

LF2 (`["r1"]`, a two-record live stream) is **not** changed here: the live half still delivers a record at a time (plan 13).

Weaker coverage to note: TF9 no longer demonstrates a replaced read cut off partway through its own backlog, because a backlog is no longer delivered in pieces. What it still pins is that the replaced read's own publish completes and the new source's record lands after it; the cut during delivery is the live half's, and plan 13's per-chunk delivery is where a test of it belongs.

## Verification

- `pnpm vitest run` (all projects): 387 files, 9,507 tests; the one failure it found (DL20) is the row-10 change above, after which `pnpm vitest run --project devtools` passes (2,320 tests).
- `pnpm test:tstyche` (107 files, 564 tests), `pnpm test:bdd` (38 files, 607 tests), `pnpm typecheck`, `pnpm lint` (house-style 772 files clean; only the pre-existing `.codex/` warnings), `pnpm circular`, `pnpm spec:api` (1,067 exports), `pnpm spec:package` (10 packages, 624 runtime exports), and `pnpm example` (22 e2e checks) all pass.
- `/usr/bin/grep -c "acceptMany" packages/devtools/src/model/TimelineStore.ts` prints 8; `git diff 121-12-base.sha -- packages/devtools/test/model/Timeline.test.ts` is empty; `pnpm-lock.yaml` is unchanged; `LF1` names the same title.
- No public export was added or removed (`TimelineStore` is a type and gains the `acceptMany` member), so `spec/overview.md` needs no row; the BEH text for the bulk insert is plan 20's.

## Deviations from Plan

**1. [Rule 1 - Bug in the plan's algorithm] The batch is folded in arrival order against a working list, not sorted and merged**
- **Found during:** Task 1, designing against the oracle
- **Issue:** "Sort the batch with `sinkRecordOrder`, merge it with the retained entries in one linear merge, bound once" does not equal the per-record reduce the plan also requires. Whether a record joins an orphan, merges its outcome into a decision, or repeats a slot depends on what earlier records of the batch left and on what the bound had already evicted (an orphan evicted mid-batch is not joined by its decision, and the bound-once mutant fails the oracle property in 3 runs).
- **Fix:** One walk over the batch in arrival order against indexes of the evaluations it names (built in one pass over the retained entries), each newcomer placed by a binary search on a working list and each eviction a moved cursor; one publish after the walk. It is one pass and one publish, and the total order of work is the sort's.
- **Files modified:** `packages/devtools/src/model/Timeline.ts`
- **Verification:** the three oracle properties, the edge cases, `Timeline.test.ts` (now running through the new path)
- **Commit:** `b976df4e2`

**2. [Rule 3 - Blocking] The fold reports its change; `reindex` removed**
- **Found during:** Task 1
- **Issue:** `reindex(prev, next)` reads removed/added/replaced off two timelines by `entryKey`. In a batch, a slot can be evicted and then re-sent and retained (when equal-instant entries precede it), which two timelines show as an in-place replacement and which can seat the entry before ties it belongs behind.
- **Fix:** `ingestMany` returns `TimelineChange` (removed, added in timeline order, replaced in place), and `PairIndex.applyChange` applies it. `reindex` had no other caller and no test named it, so it is deleted rather than left unused. `Timeline.ts` and `PairIndex.ts` were already in the plan's file list.
- **Commit:** `b976df4e2`

**Total deviations:** 2 auto-fixed (1 plan-algorithm correction, 1 blocking). **Impact:** none on the contract the plan states (one pass, one publish, equals the per-record oracle).

## Known Stubs

None.

## Threat Flags

None. T-121-19 (backlog denial of service) is mitigated as planned: a 5,000-record backlog is one fold and one publish, pinned by a test that counts notifications; `pnpm-lock.yaml` is unchanged (T-121-SC).

## Self-Check: PASSED

- Created: `packages/devtools/test/model/TimelineStore.acceptMany.test.ts` and `.planning/phases/QD-121-model/121-12-base.sha` exist.
- Commits `b976df4e2` and `a207645c5` are ancestors of HEAD.
- `git rev-list --count 7cee4e9dd..HEAD` printed 2 before this summary's commit.
