---
phase: QD-121-model
plan: 15
subsystem: devtools-model
tags: [devtools, drop-ledger, gap-count, client-ring, backgrounded-batch, timeline-notice, dvdata-07]

requires:
  - phase: QD-121-model
    provides: "acceptMany and ingestMany (plan 12), the frame batch with its cumulative overflow (plan 13), the pre-registered measurements (plan 14)"
provides:
  - "DropLedger.ts: DropLedger { serverQueue, disconnectGap, clientRing, backgrounded }, each core's GapCount; DropTotal (Exact | AtLeast), dropTotal, describeDrops; package-private NO_LEDGER, fromSource, ledgerOf, sameLedger"
  - "TimelineFeed.drops and DockModel.drops: ReadableStore<DropLedger>, reset with each read, untouched by timeline.clear"
  - "TimelineStore.lost(): the cumulative count of batch records no snapshot ever held, kept by ingestMany's TimelineChange.lost"
  - "runSource's options { live?, counted? }: counted is told the source's dropped reading after the backlog and each live chunk"
  - "The dock's timeline notice renders describeDrops beside the stop, only when the total is not an exact zero"
affects: [QD-121 plans 16, 18, 19, 20]

requirements-completed: [DVDATA-07]

actuals:
  tokens: 42000
  tasks: 3
  commits: 3

plan_head_before: 90ebc4de1fe7ccf65be6e0b12c77bbd6f09e010f
plan_head_after: 507c35ac7d22e388ab844ff7f81081741d0e535f

tech-stack:
  added: []
  patterns:
    - "A cumulative counter owned by the thing that counts (the store's lost(), the batch's overflow()) is read by the feed as a difference across one read, so a restart, a clear or a host calling the store directly cannot corrupt a read's ledger"
    - "A fold counts records by weight: each entry a batch makes stands for the batch records it holds (an outcome merged in, an orphan taken over), an entry the timeline already held stands for none, and eviction adds the evicted entry's weight"

key-files:
  created:
    - packages/devtools/src/model/DropLedger.ts
    - packages/devtools/test/model/DropLedger.test.ts
    - packages/devtools/test/model/TimelineFeed.drops.test.ts
    - packages/devtools/test/react/TimelineNotice.drops.test.tsx
    - .planning/phases/QD-121-model/121-15-base.sha
  modified:
    - packages/devtools/src/model/Timeline.ts
    - packages/devtools/src/model/TimelineStore.ts
    - packages/devtools/src/model/TimelineFeed.ts
    - packages/devtools/src/model/DockModel.ts
    - packages/devtools/src/react/TimelineNotice.tsx
    - packages/devtools/src/react/DevtoolsDock.tsx
    - packages/devtools/src/index.ts
    - packages/devtools/test/model/DockModel.test.ts
    - packages/devtools/test/model/DockModel.listeners.test.ts
    - packages/devtools/test/surface.test.ts
    - packages/devtools/test/surface.tst.ts
    - scripts/check-package-install.mjs
    - spec/overview.md
    - spec/README.md

key-decisions:
  - "The ledger's backgrounded stage is read against a baseline taken at each read's start (the batch's cumulative overflow is not reset), and the client-ring stage against the store's cumulative lost() the same way: each read starts at zero without touching either counter"
  - "TimelineStore gains lost() rather than acceptMany answering a number, because a listener that throws on the publish loses an answer, and the feed must still fold the count; the feed takes the difference around its own acceptMany calls, so a host that calls the public store directly does not move a read's ledger"
  - "A record is counted by what it was folded into: a decision or an orphan the batch made is one record, an outcome merged into a batch-made decision adds one to that entry, an orphan a decision takes over hands its weight on, and an entry the timeline already held weighs none; so an outcome merged into a held decision is lost with it if the batch then evicts it (the decision itself is retention)"
  - "Every read start resets the ledger, restart included (a restart is a new source.read with its own dropped count), so a restart reads from zero even though the records of the first read stay lost"
  - "describeDrops leaves a stage that lost nothing out of its words, so no word of an AtLeast ledger can read as a zero; the unknown stages are named with 'unknown', or listed bare when nothing is known"
  - "The ledger's source stages are read after the backlog and after each live chunk (frame mode: after each chunk offered), never polled: a test counts the reads and runs the clock for an hour"
  - "The dock's loss line has no role and no polite region, like the stop notice beside it"

patterns-established:
  - "A model-side count that a plan cannot put in core's value goes beside it, not in it: core's DroppedRecords stays the two source stages"

duration: 17 min
completed: 2026-12-05
status: complete
---

# Phase QD-121 Plan 15: The drop ledger by stage Summary

**A viewer reads every lost record by stage (server queue, disconnect gap, client ring, backgrounded batch) as a count or an unknown, with a total that is exact only when no stage is unknown and words that never say zero for one; the feed and the model expose it as `drops`, retention eviction counts nothing, and the dock's timeline notice shows it.**

## Performance

- **Duration:** 17 min
- **Started:** 2026-12-05T11:28Z
- **Completed:** 2026-12-05T11:46Z
- **Tasks:** 3
- **Files modified:** 19 (5 created)

## Accomplishments

- The tracer: a source whose `dropped` answers `{ serverQueue: 3, disconnectGap: Unknown }` reads `AtLeast { 3 }` through the real feed, and `describeDrops` says "at least 3 records lost, and a gap of unknown size (server queue 3, disconnect gap unknown)" with no zero in it.
- All four stages counted where they happen: the source's two from its reading after the backlog and each live chunk; the client ring inside `ingestMany`'s single pass (a batch of 10 into a ring of 4 counts 6, a batch of 4 below a full ring's window counts 4 while the snapshot does not move); the backgrounded batch from the frame batch's overflow (never-firing frame, ring of 3, five live records: 2).
- Retention eviction and a duplicate slot count nothing: a 12-record fill of a ring of 4, record by record, leaves every stage `Exact { 0 }` at every step and announces nothing; a property over random distinct batches holds `lost + added = batch size`.
- The reset rules: a new source, a capacity change and a restart start the ledger at zero; `timeline.clear` does not.
- `describeDrops` over all 81 combinations of exact-zero, exact-two and unknown in the four stages: exact exactly when no stage is unknown, no standalone zero in any unknown ledger's words.
- The dock's notice renders the line on the four timeline tabs and no other, only when the total is not an exact zero; a lossless dock is unchanged.
- Public: `DropTotal`, `dropTotal`, `describeDrops` (values) and `DropLedger` (type) from the devtools barrel, with surface pins, overview rows (Rev 1.205) and gate 14 probes.

## Task Commits

1. **Task 1 (tracer): a source's slow-reader drop and unknown gap read "at least N"** - `3af41c022` (feat)
2. **Task 2: the client stages, retention eviction at zero, the reset rules, the model's `drops`** - `25b94df27` (feat)
3. **Task 3: the notice shows the words; export, overview, gate 14** - `507c35ac7` (feat)

Task 2 is `tdd="true"`, but the tests and the code were written together, and the working tree was split into the three commits afterwards (each verified green on its own: the devtools project passed at every commit). I checked the new counting has teeth by making the eviction count every eviction (`lost += 1`): six cases failed (DL10, DL11, DL12, DL16, DD8, DD11), and the file was restored.

## Tracer feedback gate

Re-ran the tracer's `<verify>` before expanding (the feed test, and the whole devtools project): green. `⚡ Tracer verified end-to-end — expanding`.

## Expectation changes (file, title, old, new)

| Row | File | Title | Old | New |
| --- | ---- | ----- | --- | --- |
| 7 (first step) | `packages/devtools/test/model/DockModel.test.ts` | a built model's members with subscribe and getSnapshot are exactly this list | `["timeline", "dock", "explorer", "roles", "simulation", "diagnostics", "timelineStatus", "questions", "services", "hydration", "lens"]` | the same list with `"drops"` after `"timelineStatus"` (12 stores). Plan 16 adds `"bounds"`, completing row 7's approved 13 |

### Shape adaptations to D-22's `drops` store (no value changed, every compared value kept at the same strength)

These are not rows of "Owner approvals": they are the same list as row 7 in a second file, found when the whole devtools project ran after `DockModel.drops` existed. A new store of the model must be a row of that file's coverage test, so the lists and one expected-count object gained the key. **Flagged for the owner**: if this is not read as row 7's mirror, it is the one item here that would have stopped the plan.

| File | Title | Old | New |
| ---- | ----- | --- | --- |
| `packages/devtools/test/model/DockModel.listeners.test.ts` | DL11 the rows above cover every store a built model exposes (`storeNames`, and `storesOf`) | eleven store names | twelve: `"drops"` after `"timelineStatus"`, and `storesOf` maps `drops: model.drops` |
| same | DL16 a configure that moves the capacity and the catalogue publishes the sightings once to the explorer and once to the simulation | the expected object has eleven keys | the same twelve-key object, `drops: 0` (a lossless source's ledger is unchanged, so nothing is heard); every other count unchanged |
| same | new DL23 with a throwing drops listener, a configure applies every input... | (none) | a new row, `throwingRow("drops", { heard: true })`, so DL11's coverage rule has a row for the new store |

Everything else is additions. No existing test expectation moved in value, and the whole repository suite (392 files, 9,563 tests) passed with only the edits above.

## Orchestrator note: `backgrounded` across a new read

Plan 13 left `FrameBatch`'s overflow cumulative, with no feed accessor. The feed holds the batch, so it reads `batch.overflow()` directly, and **takes a baseline**: `starting` records `overflowBase = batch.overflow()` after resetting the batch, and the ledger's `backgrounded` is `overflow() - overflowBase`. The batch's own counter is not reset (plan 13's contract and its tests are kept). Test DD14: five live records into a ring of 3 read 2; a new source with four live records reads 1, not 3.

## Verification

- `pnpm vitest run` (all projects): 392 files, 9,563 tests; `pnpm vitest run --project devtools`: 131 files, 2,376 tests.
- `pnpm test:tstyche` (107 files, both passes), `pnpm test:bdd` (38 files, 607 tests), `pnpm typecheck`, `pnpm lint` (house-style 781 files clean; only the pre-existing `.codex/` and `core/test` warnings), `pnpm circular`, `pnpm spec:api` (1,072 exports, four more), `pnpm spec:package` (10 packages, 627 runtime exports), `node scripts/spec-revise.mjs --check`, `bash spec/scripts/verify-traceability.sh --strict` (21 pass): all green.
- Acceptance greps: `export const dropTotal|describeDrops|DropTotal` in `DropLedger.ts` prints 3; `0 dropped` prints 0; `describeDrops` in `TimelineNotice.tsx` prints 3; the four names in `spec/overview.md` print 5; `pnpm-lock.yaml` is unchanged against `121-15-base.sha`.

## Deviations from Plan

**1. [Rule 3 - Blocking] `runSource`'s third parameter becomes an options object**
- The plan's feed needs two hooks (the frame mode's `live` and the source's reading), and the third positional parameter plan 13 added had no other caller. `runSource(store, source, { live?, counted? })`; package-private, no export changed.
- **Files:** `packages/devtools/src/model/TimelineStore.ts`, `TimelineFeed.ts`. **Commit:** `3af41c022`.

**2. [Design, within the plan's wording] The client-ring count is a `lost()` accessor on the store, with `acceptMany` still `void`**
- The plan says `acceptMany` "also answers" the count and "the store keeps it beside the snapshot". A listener that throws on the publish loses an answer but not the state, so the store's cumulative `lost()` is the one the feed reads (as a difference around its own calls). `TimelineStore` is a public type, so `lost` has an overview mention and the feed's `idleTimeline` answers `0`. **Commit:** `25b94df27`.

**3. [Rule 2 - Missing critical] A batch that loses records but changes no entry still reports them**
- `ingestMany`'s early return for "entries unchanged" would have dropped the count of a batch sorted entirely below a full ring's window (the DL9 case). `unchanged` carries `lost`.

**4. [Shape adaptation] The model-wide store lists in `DockModel.listeners.test.ts`** (see "Shape adaptations" above).

**Total deviations:** 4 (one blocking, one design, one correctness, one pin adaptation). **Impact:** none on a locked decision; the pin adaptation is the one to confirm.

## Issues Encountered

- `ConfigureRule.test.ts` and `DockModel.listeners.test.ts` both hold model-wide store tables; only the second enumerates every store and so needed the new one.
- The first `describeDrops` words plan said each stage "named"; the tracer's own failing condition (a zero for an unknown stage) and its "no zero count" wording made a stage that lost nothing absent from the words. DL3 pins each shape.

## Known Stubs

None.

## Threat Flags

None. T-121-23 (an unknown read as zero) is mitigated and pinned: DL2 walks all 81 stage combinations, DD2 reads a source with no `dropped`, and gate 14 expects "unknown" and not "no records lost" from the packed consumer. T-121-24 (retention eviction counted) is mitigated and pinned: DL10, DD8 and the property DL16. T-121-SC: nothing installed, `pnpm-lock.yaml` unchanged.

## Next Phase Readiness

- Plan 16's `bounds` store joins row 7's list as `"bounds"` (13 stores), in `DockModel.test.ts` and in the mirror in `DockModel.listeners.test.ts` (`storeNames`, `storesOf`, DL16's object and a throwing row). It reads `batch.pending()`, which the feed still does not expose.
- The model ADR's text for the ledger (D-22's BEH and INV, ADR-QD-237's amendment) is plan 20's; the overview rows and the README row are here.

## Self-Check: PASSED

- Created: `DropLedger.ts`, `DropLedger.test.ts`, `TimelineFeed.drops.test.ts`, `TimelineNotice.drops.test.tsx` and `121-15-base.sha` exist.
- Commits `3af41c022`, `25b94df27` and `507c35ac7` are ancestors of HEAD; `git rev-list --count 90ebc4de1..HEAD` printed 3 before this summary's commit.

## Orchestrator confirmation (2026-12-05)

- **`DockModel.listeners.test.ts` DL11 and DL16.** These enumerate the same store list as row 7, in a second file. Adding `"drops"` there is row 7's class: a member is added and no value moves. It is accepted under row 7. DL23 is a new test, not a changed one. Plan 16 repeats the change for `"bounds"` in both files.
- **A restart resets the ledger.** This was decided autonomously. A restart is a new `source.read`: its `dropped` reading starts over, and it replays the backlog into the same timeline. Keeping the earlier counts would count twice what the replay recovers. DD15 pins this, and the BEH text in plan 20 must say it.
