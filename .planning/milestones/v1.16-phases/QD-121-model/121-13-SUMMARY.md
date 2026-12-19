---
phase: QD-121-model
plan: 13
subsystem: devtools-model
tags: [devtools, timeline, frame-batching, run-for-each-array, latch, time-free]

requires:
  - phase: QD-121-model
    provides: "TimelineStore.acceptMany and runSource handing the backlog over in one call (plan 12)"
provides:
  - "runSource's live half is Stream.runForEachArray: every chunk the live stream yields is one acceptMany and one publish, synchronous with the pull"
  - "FrameBatch.ts (package-private): makeFrameBatchUnsafe(capacity) -> { offer, take, overflow, pending, reset, ready }; bounded at the timeline's capacity, oldest dropped and counted, an Effect Latch as the wake signal"
  - "makeTimelineFeed(options?: TimelineFeedOptions) and makeDockModel(options?: DockModelOptions), both { nextFrame?: Effect.Effect<void> | undefined } fixed at construction; with nextFrame each read forks one flusher beside its live stream"
  - "TimelineFeedOptions, public from the devtools barrel, with overview rows, packed-artifact probes and the moved parameter pins"
affects: [QD-121 plans 15, 16, 18, 20]

requirements-completed: []

actuals:
  tokens: 6500
  tasks: 3
  commits: 3

plan_head_before: 22701b06a6704db80f5ca61aa9d9da50c2bc8e24
plan_head_after: bac426c20ce4f23db0354aa61372fc1fe8252442

tech-stack:
  added: []
  patterns:
    - "A frame-paced feed forks its flusher into the read's own fiber group (Effect.all of the source's run and the flusher), so a failure of the flush ends the read and states Stopped through the stated run, and a newer read, a restart or the scope closing interrupts it"
    - "The flusher checks the read is still current after the frame and before it takes, so a read replaced during its frame never takes the new read's records"
    - "The wake signal is Latch.makeUnsafe: opened by the offer that makes the batch non-empty, closed by take and reset, so an empty batch suspends the flusher with no timer"

key-files:
  created:
    - packages/devtools/src/model/FrameBatch.ts
    - packages/devtools/test/model/FrameBatch.test.ts
    - packages/devtools/test/model/TimelineFeed.frames.test.ts
    - .planning/phases/QD-121-model/121-13-base.sha
  modified:
    - packages/devtools/src/model/TimelineStore.ts
    - packages/devtools/src/model/TimelineFeed.ts
    - packages/devtools/src/model/DockModel.ts
    - packages/devtools/src/index.ts
    - packages/devtools/test/model/TimelineFeed.listeners.test.ts
    - packages/devtools/test/surface.tst.ts
    - scripts/check-package-install.mjs
    - spec/overview.md
    - spec/README.md

key-decisions:
  - "The flusher is forked inside each read (Effect.all of runSource and the flusher, concurrency 2), not once into the feed's scope. A flusher outside the read cannot end the read when a listener throws on a flush, and a read that outlived its source's scope would hold an SSE connection open. Closing the feed's scope still interrupts it, because the read is in that scope. The one batch is the feed's, reset at each read start, so plan 15 and 16 read its overflow and pending count from the feed"
  - "The overflow count survives reset: a record the batch dropped stays dropped, and plan 15's ledger reads it cumulatively"
  - "Backlogs are not frame-paced: a backlog is one fold already, so with a frame the backlog still lands at once and only live chunks wait"
  - "In frame mode a read never ends by itself: the flusher keeps the engine alive after a source's live stream ends, so records still pending at that moment are flushed. The source's own scope still closes when its stream ends"
  - "makeFrameBatchUnsafe, not makeFrameBatch: the offer is called from inside a stream's Effect.sync and from a flusher, so the latch is the unsafe constructor, named for it (v4 naming rule)"

duration: 28 min
completed: 2026-12-05
status: complete
---

# Phase QD-121 Plan 13: Per-frame batching Summary

**Live delivery is one `acceptMany` per chunk by default, and one per frame when a host injects `nextFrame`: a pending batch bounded at the timeline's capacity counts what it drops, and one flusher per read sleeps on a latch while the batch is empty. No timer, no `requestAnimationFrame`, no `Date.now` in the model.**

## Performance

- **Duration:** 28 min
- **Started:** 2026-12-05T10:08Z
- **Completed:** 2026-12-05T10:36Z
- **Tasks:** 3
- **Files modified:** 13 (4 created)

## Accomplishments

- A two-record live chunk with no frame is one notification holding both records (the tracer), through the real feed.
- With `nextFrame`: three live chunks that arrive before a frame are one `acceptMany` when the frame completes; nothing pending means no `nextFrame` call and no `acceptMany` however long `TestClock` runs; a frame that never fires leaves the batch pending and is awaited once; a batch over capacity keeps the newest records; a new source empties the batch the old read left; a listener that throws on a flush ends the read and the status says `Stopped`; closing the feed's scope with a batch waiting publishes nothing afterwards.
- `TimelineFeedOptions` is public, with overview rows, the moved parameter pins and gate 14's check.

## Task Commits

1. **Task 1 (tracer): a live chunk is one `acceptMany` and one publish** - `74a23487e` (feat)
2. **Task 2: an injected frame, a bounded pending batch, one flusher per read** - `db58b34b5` (feat)
3. **Task 3: `TimelineFeedOptions` public, pins moved, gate 14, overview** - `bac426c20` (docs)

Task 2 is `tdd="true"`, but the tests and the code were written together in one commit; I checked the new cases have teeth by removing the batch reset at read start (the "a new source empties the batch" case fails) and restoring the file.

## Tracer feedback gate

Re-ran the tracer's `<verify>` before expanding (the two devtools files and then the whole devtools project): green. `⚡ Tracer verified end-to-end — expanding`.

## Expectation changes (file, title, old, new)

| Row | File | Title | Old | New |
| --- | ---- | ----- | --- | --- |
| 9 | `packages/devtools/test/model/TimelineFeed.listeners.test.ts` | LF2 a timeline listener that throws on a live record ends the read, and the status says it stopped | `idsOf(feed)` `["r1"]` | `["r1", "r2"]` (status `Stopped` with the reason unchanged; title unchanged) |
| 10 | none | | | The whole devtools suite (and the repository's) passed after the source change with no other edit: no other existing test depends on a multi-record live chunk publishing per record |

## Parameter-pin changes (shape pins, D-16's exact shape)

| File | Title | Old | New |
| ---- | ----- | --- | --- |
| `packages/devtools/test/surface.tst.ts` | each feed is built in a scope and fails with nothing | `expect<Parameters<typeof makeTimelineFeed>>().type.toBe<[]>()` | `toBe<[options?: TimelineFeedOptions]>()`; the diagnostics and gates feeds stay `[]` |
| `scripts/check-package-install.mjs` | gate 14's `expect(...)` on the feeds' parameters | title "devtools feeds take no parameter", `TimelineFeedIsBare` (the timeline feed's parameters extend `[]`) | title "the diagnostics and gates feeds take no parameter, and the timeline feed takes only its options"; `TimelineFeedTakesOnlyOptions` holds when the parameters are exactly `[options?: TimelineFeedOptions]` (both directions); the other two aliases are unchanged; a new probe names `TimelineFeedOptions` in the consumer's imports and builds `{ nextFrame: Effect.void }` |

Additions that are not changes to an existing expectation: a surface pin that `TimelineFeedOptions` holds `nextFrame` as `Effect<void> | undefined` and that `TimelineFeedInputs` does not.

## Orchestrator item: a replaced read is cut off during live delivery

New test, in `packages/devtools/test/model/TimelineFeed.frames.test.ts`: **"DVMOD-02 a read replaced while it is delivering live chunks writes nothing after the replacement"**. The first live chunk holds `a1` and `a2`; a listener on its publish configures a new source (backlog `b`); a later chunk (`a3`) is yielded by the replaced read's stream after the swap. The timeline holds `["a1", "a2", "b"]`: the chunk already handed over stays, nothing from the later chunk lands, and the new source's record follows.

## Verification

- `pnpm vitest run` (all projects): 389 files, 9,523 tests; `pnpm vitest run --project devtools`: 128 files, 2,336 tests.
- `pnpm test:tstyche` (107 files, 565 tests, both passes), `pnpm test:bdd`, `pnpm typecheck`, `pnpm lint` (house-style 775 files clean; only the pre-existing `.codex/` warnings), `pnpm circular`, `pnpm spec:api` (1,068 exports), `pnpm spec:package` (10 packages, 624 runtime exports), `node scripts/spec-revise.mjs --check`, `bash spec/scripts/verify-traceability.sh --strict` (21 pass), `pnpm example` (22 e2e): all green.
- `/usr/bin/grep -rn "setTimeout\|requestAnimationFrame\|Date.now\|performance.now" packages/devtools/src/model` prints nothing; `nextFrame` appears 7 times in `TimelineFeed.ts`; `runForEachArray` appears twice in `TimelineStore.ts`; `TimelineFeedOptions` is in the barrel (1), the overview (3) and gate 14 (4); `pnpm-lock.yaml` is unchanged.

## Deviations from Plan

**1. [Naming] `Stream.runForEachChunk` is `Stream.runForEachArray`**
- D-16 names `runForEachChunk`; effect@4.2.0 exports `runForEachArray` with the meaning D-16 states, and it is used. The `runSource` doc comment says so.

**2. [Design, within Claude's discretion] The flusher is per read, not one fiber in the feed's scope**
- **Issue:** the plan words the flusher as "one flusher fiber in the feed's scope". A flusher outside the read cannot end the read when a listener throws on a flush, which the plan also requires ("a throwing listener ends the read with `Stopped` as today"), and the batch's reset with each read needs the flusher to know which read it serves.
- **Fix:** the engine is `Effect.all([runSource(…, offer), flusher], { concurrency: 2, discard: true })`. A flush that throws is a defect of the read's own fiber group, so `makeStatedRun` states it as `Stopped`; the flusher re-checks `current()` after the frame and before taking. The batch is still the feed's one, and the scope closing still interrupts the flusher (the read lives in that scope).
- **Files:** `packages/devtools/src/model/TimelineFeed.ts`. **Commit:** `db58b34b5`.

**3. [Rule 3 - Blocking] `runSource` takes an optional third argument**
- With a frame the live half hands chunks to the batch's offer while the backlog still goes to `acceptMany`; `runSource(store, source, live = store.acceptMany)` carries that without a second run loop. Package-private; no export changed.

**Total deviations:** 3 (one naming, one design within discretion, one blocking); none changes an approved expectation or a locked decision.

## Issues Encountered

- A spy on `acceptMany` counted the empty backlog's own call (`backlog: []` is a call, a no-op fold). The spied cases use a source with no `backlog` so that only a flush is counted.

## Known Stubs

None.

## Threat Flags

None. T-121-20 (the pending batch grows past capacity) is mitigated and pinned (FrameBatch's capacity cases, and the feed's "keeps only the newest records up to the timeline's capacity"); T-121-21 (the flusher polls) is mitigated and pinned (idle `TestClock` case counts no `nextFrame` and no `acceptMany`); T-121-SC: no package installed, the lockfile is unchanged.

## Next Phase Readiness

- Plan 15 reads `batch.overflow()` for the `backgrounded` stage and plan 16 reads `batch.pending()` for the `pendingBatch` row; both live on the batch the feed builds, which the feed does not expose yet. Plan 15/16 add the accessor on the feed (the batch is created in `makeTimelineFeed` when `nextFrame` is given).
- `makeDockModel(options?: DockModelOptions)` passes `nextFrame` to its feed; `DockModelOptions` is not exported yet, which is plan 18's.

## Self-Check: PASSED

- Files exist: `FrameBatch.ts`, `FrameBatch.test.ts`, `TimelineFeed.frames.test.ts`, `121-13-base.sha`.
- Commits `74a23487e`, `db58b34b5`, `bac426c20` are ancestors of HEAD; `git rev-list --count 22701b06a..HEAD` is 3 at the time of writing.
