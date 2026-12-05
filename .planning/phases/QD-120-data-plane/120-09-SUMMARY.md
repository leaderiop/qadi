---
phase: QD-120-data-plane
plan: 09
subsystem: core
tags: [dropped-records, seq-gap, decision-log, decision-stream, devtools-source]

requires:
  - phase: QD-120-data-plane
    provides: "ADR-QD-237 and BEH-QD-911, INV-QD-470 ids (plan 02 ledger); the log's redaction and delivery (plans 07, 08)"
provides:
  - "GapCount (Exact | Unknown), DroppedRecords, NO_DROPS and addDropped, exported from core"
  - "DecisionLogRead.dropped and DecisionLogEntries.dropped: live-queue gaps and the resume gap, from cursor seq alone"
  - "ReceivedFrame.id and connection, decodeDecisionStream's after option, DecisionStreamRead.dropped and cursor"
  - "SourceRead.dropped in devtools; sourceFromRecords, sourceFromEventSource and mergeSources set it"
affects: [QD-120 plan 13 (sourceFromStream carries the same frame ids and dropped), plan 17 (overview rows, behaviour text), Phase 121 (stage ledger)]

requirements-completed: [DVDATA-08]

actuals:
  tokens: 11000
  tasks: 3
  commits: 4

plan_head_before: c504d826892f13c847c80ebc88da66f47e5c4454
plan_head_after: e753f6477d98a548d2efbd56f7f6c6d97ac370a7

tech-stack:
  added: []
  patterns:
    - "A loss count is computed once, in core, from cursor seq gaps; transports label frames, devtools carries and combines, nothing else infers it"
    - "Unknown absorbs: an epoch change, an unparsable cursor or an uncounted merge part is never reported as 0"

key-files:
  created: []
  modified:
    - packages/core/src/DecisionLog.ts
    - packages/core/src/DecisionStream.ts
    - packages/core/src/index.ts
    - packages/core/test/DecisionLog.test.ts
    - packages/core/test/DecisionStream.test.ts
    - packages/core/test/DecisionStream.tst.ts
    - packages/core/test/surface.test.ts
    - packages/devtools/src/model/Source.ts
    - packages/devtools/test/model/Source.test.ts
    - packages/http/test/DecisionLogHttp.test.ts
    - packages/http/test/decisionStream.test.ts

key-decisions:
  - "The resume gap is computed eagerly in readEntries from the lowest backlog seq (or highWater + 1 when the backlog is empty), so the queue count and the resume count never overlap"
  - "The live tap counts per batch (mapArrayEffect), not per element, so the subscription's chunking reaches the reader unchanged (an existing test pins that a stalled reader's next pull is the whole surviving chunk)"
  - "The decoder counts on arrival in its one collector, before any capacity bound can drop a frame"
  - "EventSource's connection label is the number of errors seen before the frame; the browser reconnects after each error"

patterns-established:
  - "Test fakes of DecisionLogEntries take Pick<..., backlog | live> and add dropped themselves, so a new read field does not ripple through every literal"

coverage:
  - id: D1
    description: "DecisionLog read and readEntries report serverQueue from live seq gaps and disconnectGap from the cursor"
    requirement: "DVDATA-08"
    verification:
      - kind: test
        ref: "packages/core/test/DecisionLog.test.ts#makeDecisionLog — dropped records (BEH-QD-911, INV-QD-470)"
        status: pass
    human_judgment: false
  - id: D2
    description: "decodeDecisionStream counts gaps from frame ids, connection labels and the after cursor; garbage, foreign epoch and idless frames behave as stated"
    requirement: "DVDATA-08"
    verification:
      - kind: test
        ref: "packages/core/test/DecisionStream.test.ts#decodeDecisionStream — dropped records from frame ids (BEH-QD-911, INV-QD-470)"
        status: pass
    human_judgment: false
  - id: D3
    description: "SourceRead.dropped is set by every source this package builds and combined with addDropped"
    requirement: "DVDATA-08"
    verification:
      - kind: test
        ref: "packages/devtools/test/model/Source.test.ts#mergeSources > dropped"
        status: pass
      - kind: command
        ref: "pnpm vitest run && pnpm test:tstyche && pnpm test:bdd && pnpm typecheck && pnpm lint"
        status: pass
    human_judgment: false

duration: 30min
completed: 2026-12-05
status: complete
---

# Phase QD-120 Plan 09: Dropped records Summary

**Lost records are counted once, in core, from cursor `seq` gaps: `DroppedRecords { serverQueue, disconnectGap: Exact | Unknown }` on `DecisionLog` reads, on `decodeDecisionStream` (frame ids, connection labels, an optional resume cursor) and on devtools' `SourceRead`, with `Unknown` never reported as 0.**

## Performance

- **Duration:** about 30 min
- **Completed:** 2026-12-05
- **Tasks:** 3
- **Files modified:** 11

## Accomplishments

- `GapCount`, `DroppedRecords`, `NO_DROPS` and `addDropped` live in `DecisionLog.ts` and are exported from core's barrel and `surface.test.ts`. `addDropped` sums queue drops and lets `Unknown` absorb.
- `readEntries` keeps a `Ref` per read: each live batch adds the `seq` gap above the next expected entry (starting at `highWater + 1`) to `serverQueue`. The disconnect gap is `Exact(0)` with no cursor, `Unknown` for another epoch's cursor, and `Exact(firstAvailable - after.seq - 1)` for a same-epoch cursor. Eviction or `clear` before an unresumed read counts nothing. `read` maps `dropped` through.
- `decodeDecisionStream` counts in its one collector, on arrival: a gap on one connection is `serverQueue`; a gap across a change of `connection`, or before the first record measured against `after`, is `disconnectGap`; an epoch change, a frame id that is not a cursor, or an `after` that is not a cursor is `Unknown`. Idless frames and `synced` count nothing. `cursor` is the last record frame's id.
- Devtools: `SourceRead.dropped` is optional (absent means a host-built source that counts nothing); `sourceFromRecords` reports `NO_DROPS`; `sourceFromEventSource` hands each event's `lastEventId` and a per-error connection label to the decoder and carries its `dropped`; `mergeSources` adds parts with `addDropped` and reads an absent one as an unknown gap.

## Task Commits

1. **Task 1: DecisionLog reads count lost records (tracer)** - `15499cc7` (feat)
2. **Task 2 RED: failing tests for the decoder's counts** - `e747cafe` (test)
3. **Task 2 GREEN: decodeDecisionStream counts dropped records** - `53133f34` (feat)
4. **Task 3: devtools SourceRead carries the count; test reader fakes** - `e753f647` (feat)

**Plan metadata:** committed with the final docs commit.

## Expectation changes

| File | Test | Old | New | Decision |
| ---- | ---- | --- | --- | -------- |
| `packages/core/test/DecisionStream.tst.ts` | "a read's backlog is optional: absent is not empty" | `DecisionStreamRead` is exactly `{ backlog?; live }` | the same plus `readonly dropped: Effect<DroppedRecords>` and `readonly cursor: Effect<string \| undefined>` | D-20 (the count is exposed on the read value) |

A type-level pin only; no runtime assertion changed. The plan carried no `## Expectation changes` table, so this is listed here under the standing rule.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] The live tap had to preserve chunking**
- **Found during:** Task 1
- **Issue:** `Stream.tap` per element split the subscription's chunks, so the existing test "the newest record wins on a full lag buffer" saw `["a","d"]` instead of `["a","d","e"]`.
- **Fix:** count per batch with `Stream.mapArrayEffect`; no existing assertion changed.
- **Files modified:** `packages/core/src/DecisionLog.ts`
- **Commit:** `15499cc7`

**2. [Rule 3 - Blocking] Type ripple into test fakes outside the plan's file list**
- **Found during:** Task 3 (`pnpm typecheck`)
- **Issue:** a required `dropped` on `DecisionLogEntries` and `DecisionLogRead` broke hand-built literals in `packages/core/test/DecisionStream.test.ts` as well as the two http files. The Task 1 and Task 2 commits therefore typecheck for `packages/core` src but not the root test graph; the Task 3 commit restores a green root `pnpm typecheck`.
- **Fix:** `fakeLog`, `framesOf`, `streamed` and `sseOf` take `Pick<DecisionLogEntries, "backlog" | "live">` and add `dropped: Effect.succeed(NO_DROPS)` themselves; `emptyReader` carries it. No assertion changed.
- **Files modified:** `packages/core/test/DecisionStream.test.ts`, `packages/http/test/DecisionLogHttp.test.ts`, `packages/http/test/decisionStream.test.ts`
- **Commit:** `e753f647`

**3. [Plan wording] Decoder counts in plain collector state, not `Ref`s**
- The plan says "Refs scoped to the decode". The counts are changed only by the decoder's single synchronous collector step, as its existing `state` is, so they are a closure object read through `Effect.sync`. `DecisionLog` uses a `Ref` as written.

**4. [TDD] The RED commit does not compile against the old source**
- The RED tests pass `id`, `connection` and `after`, which the old types refuse. No stub was added; the RED run failed 13 tests for the right reason and GREEN is the next commit.

**Total deviations:** 4 (2 blocking fixes, 1 wording, 1 TDD note). **Impact:** none on behaviour or scope.

## Issues Encountered

None beyond the deviations above.

## Known limits

- A count is made from what a reader has been handed. Entries a subscription dropped after the last one it pulled, and records the decoder's own bounded live queue drops after counting, are not seen until a later id exposes the gap. Phase 121's stage ledger owns the client-queue stage.
- A same-epoch cursor on an empty read with no frame that carries an id stays `Exact(0)`: with nothing to compare, nothing is proven lost.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

Plan 13's `sourceFromStream` should label frames with its attempt number and hand the frame `id` and `after` to `decodeDecisionStream`, and carry `dropped` onto `SourceRead`. `spec/overview.md` rows for `GapCount`, `NO_DROPS`, `addDropped` and `DroppedRecords` are plan 17's.

## Threat Flags

None. T-120-32 and T-120-17 are mitigated: gaps are `seq` counts with `Unknown` never 0 (foreign epoch, unparsable `after`, unparsable frame id, uncounted merge part all tested), and ids go through `parseLogCursor`, so a garbage id is `Unknown` and never a crash. No package was installed (T-120-SC).

## Known Stubs

None.

## Self-Check: PASSED

Commits `15499cc7`, `e747cafe`, `53133f34` and `e753f647` are on the branch. `pnpm vitest run` (373 files, 9337 tests), `pnpm test:tstyche`, `pnpm test:bdd` (605 tests), `pnpm typecheck` and `pnpm lint` exit 0 at the tip. The acceptance greps hold: `readonly dropped: Effect.Effect<DroppedRecords>` appears twice in `DecisionLog.ts`, `readonly id?: string | undefined` is in `ReceivedFrame`, `readonly dropped?: Effect.Effect<DroppedRecords>` once in `Source.ts`.

---
*Phase: QD-120-data-plane*
*Completed: 2026-12-05*
