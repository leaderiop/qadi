---
phase: QD-120-data-plane
plan: 15
subsystem: devtools
tags: [port-calls, span-join, not-retained, collector, tracer]

requires:
  - phase: QD-120-data-plane
    provides: records carry traceId and spanId under a non-native tracer (plan 05), the devtools source tests (plan 13)
provides:
  - "core exports EVALUATE_SPAN_NAME, the name of the qadi.evaluate span"
  - "PortCall rows carry traceId, spanId and parentSpanId; PortCallLog carries evictedThrough and the evaluate spans the collector saw"
  - "callsOf(record, log): RecordCalls, the closed answer Calls | NotRetained{ CacheHit | Coalesced | Evicted | NotCollected }"
affects: [QD-120 plan 17, 122-inspector]

requirements-completed: [DVDATA-11]

actuals:
  tokens: 8400
  tasks: 3
  commits: 3

plan_head_before: acb8e77731d426ba1f6031d0e7e570a722a2723f
plan_head_after: d5cc1fe9ade844e5902cbe5bcdb39f467186b00e

tech-stack:
  added: []
  patterns:
    - "A collecting tracer keeps the parent span id of each port span and a bounded ring of the evaluate spans it created, so a join answers a lost record as a value and never as an empty list"

key-files:
  created: []
  modified:
    - packages/core/src/EvaluationSpan.ts
    - packages/core/src/index.ts
    - packages/core/test/surface.test.ts
    - packages/devtools/src/model/PortCalls.ts
    - packages/devtools/src/index.ts
    - packages/devtools/test/model/PortCalls.test.ts
    - packages/devtools/test/model/PortCalls.tst.ts
    - packages/devtools/test/model/PortCards.test.ts
    - packages/devtools/test/dockModelFixtures.ts
    - packages/devtools/test/react/DevtoolsDock.test.tsx
    - packages/devtools/test/react/ServicesPanel.characterisation.test.tsx
    - packages/devtools/test/surface.test.ts
    - packages/devtools/test/surface.tst.ts

key-decisions:
  - "evaluationSpans is an optional readonly field of PortCallLog, not a package-private sawEvaluation: a log a collector did not make (a fixture or a double) vouches for no evaluation and reads NotCollected"
  - "A row's parentSpanId is read from spanOptions.parent in the collector's span callback and carried beside the held span"
  - "callsOf implements the full check order in the tracer commit; the second task pins it, with the pins proven by mutation"

patterns-established:
  - "Not retained is a value: a join over a bounded ring answers with a reason, never an empty list"

duration: 35min
completed: 2026-12-05
status: complete

coverage:
  - id: D1
    description: "Port rows carry traceId, spanId and parentSpanId; a record's calls are joined by its spanId"
    requirement: "DVDATA-11"
    verification:
      - kind: unit
        ref: "packages/devtools/test/model/PortCalls.test.ts#a record's calls, joined by span (BEH-QD-917)"
        status: pass
    human_judgment: false
  - id: D2
    description: "Every NotRetained reason, the at === evictedThrough adjacency and the empty Calls case are pinned"
    requirement: "DVDATA-11"
    verification:
      - kind: unit
        ref: "packages/devtools/test/model/PortCalls.test.ts (Evicted, CacheHit, Coalesced, NotCollected tests; five mutations each fail a test)"
        status: pass
    human_judgment: false
  - id: D3
    description: "A coalesced waiter's compute runs under the claimant's span on both arrival orders"
    requirement: "DVDATA-11"
    verification:
      - kind: unit
        ref: "packages/devtools/test/model/PortCalls.test.ts#a coalesced waiter's calls are the claimant's"
        status: pass
    human_judgment: false
  - id: D4
    description: "callsOf, RecordCalls and NotRetainedReason are exported and pinned; EVALUATE_SPAN_NAME is in core's surface"
    verification:
      - kind: integration
        ref: "pnpm typecheck && pnpm vitest run && pnpm test:tstyche && pnpm test:bdd && pnpm lint"
        status: pass
    human_judgment: false
---

# Phase QD-120 Plan 15: The port-call join Summary

**A record's port calls are joined by span: `callsOf` answers `Calls` or `NotRetained{ CacheHit | Coalesced | Evicted | NotCollected }`, so "no calls" means the evaluation made none.**

## Performance

- **Duration:** about 35 min
- **Completed:** 2026-12-05
- **Tasks:** 3
- **Files modified:** 13

## Accomplishments

- `@qadi/core` exports `EVALUATE_SPAN_NAME` (read from `evaluateSpan.name`, spelled once; a span name, so `[span-key-source]` needed no change). Core's barrel and `surface.test.ts` carry it.
- `PortCalls.ts`: each row has `traceId`, `spanId` and an optional `parentSpanId` taken from `spanOptions.parent`. `PortCallLog` gains `evictedThrough` (the start time of the newest evicted call, absent while nothing was evicted) and `evaluationSpans` (a ring of the `qadi.evaluate` span ids the collector created, bounded at `DEFAULT_LOG_CAPACITY`). The module doc states the bound: 200 calls against 500 records.
- `callsOf(record, log)` checks in the plan's order: no `spanId` is `NotCollected`; `record.at <= evictedThrough` is `Evicted` (so a record at exactly `evictedThrough` reads `Evicted`); an unseen `spanId` is `NotCollected`; rows parented to the record's span are `Calls` in start order; else `hit` is `CacheHit` and `coalesced` is `Coalesced`; else `Calls([])`.
- Verified the research's LOW item: a coalesced waiter's compute runs under the claimant's span on both arrival orders (below).
- `callsOf`, `RecordCalls` and `NotRetainedReason` are in the devtools barrel, `surface.test.ts`, `surface.tst.ts` and a positive pin in `PortCalls.tst.ts`.

## Coalesced-path observation (D-21's LOW item)

Two concurrent identical evaluations under one `decisionCacheLayer()`, the resolver parked on a gate:

- **Waiter forked before the claimant's first port read:** the claimant's record (`cache: "miss"`) read `Calls` with rows whose `parentSpanId` is its `spanId`; no row was parented to the waiter's span; the waiter's record (`cache: "coalesced"`) read `NotRetained{ Coalesced }`.
- **Waiter forked after the claimant's first read** (a two-attribute policy, the second read parked): the same three observations.

No path showed a waiter's compute under its own span, so `callsOf` needed no change for it. The claimant's compute is `forkDetach`ed from its own fiber, which carries its span; the waiter only awaits the claim. Which fiber claims is the scheduler's, so the test tells the two records by their `cache` field.

## Task Commits

1. **Task 1 (tracer): row ids, evaluate-span ring, callsOf** - `0980fc02` (feat)
2. **Task 2: every NotRetained reason, the adjacency rule, the coalesced path** - `2cf2e111` (test)
3. **Task 3: fixtures, barrel and surface pins** - `d5cc1fe9` (feat)

**Plan metadata:** committed with the final docs commit.

## Expectation changes (D-24)

None. The plan has no table. The four fixture files gained `traceId` and `spanId` on literal rows (scaffolding for the widened row type); no asserted value or rendered text changed, and `ServicesPanel.characterisation.test.tsx` passed unchanged apart from its shared `row` constant.

## Decisions Made

- `evaluationSpans` is an optional public field of `PortCallLog` rather than a package-private `sawEvaluation`. The plan allowed either; an optional field keeps the other `PortCallLog` literals (`collectorDouble.ts`, `DiagnosticsFeed.characterisation.test.ts`) valid, and a log without it reads `NotCollected`, which is the honest answer for a log no collector made.
- The parent id is read from `spanOptions.parent` and stored beside the held span, as the plan said, so `baseOf` takes it as an argument.

## Deviations from Plan

**1. [Process] Task 1's commit holds the whole `callsOf`**
- **Found during:** Task 1.
- **Issue:** the plan has Task 1 make the `Calls` and not-seen paths and Task 2 complete the order. The function is one short sequence, so it was written whole, and Task 2's RED step would have been an unexpected green.
- **Fix:** Task 2's tests were proven to bite by mutation instead: `<=` to `<`, dropping the `CacheHit` check, dropping the `Coalesced` check, `NotCollected` to `Calls([])` for a missing `spanId`, and removing the seen-span check each fail at least one test; the file was restored after each. No `test(...)` commit precedes a `feat(...)` commit for the order itself.
- **Commits:** `0980fc02`, `2cf2e111`.

**2. [Plan-prescribed] The tip of the first two commits does not typecheck the test project**
- Widening `PortCallBase` breaks the literal rows in the four fixture files until Task 3. `pnpm exec tsc -b tsconfig.json` (src) is clean at every commit; `pnpm typecheck` is clean from `d5cc1fe9`.

**Total deviations:** 1 process note, 1 plan-prescribed ordering effect. **Impact:** none on behaviour.

## Issues Encountered

None.

## Known limits

- A record whose evaluate span id has aged out of the 500-id ring, with no call evicted over its time, reads `NotCollected` rather than `Evicted`. Both are `NotRetained`; neither is an empty list.
- Spec rows for the new exports (`spec/overview.md`) and traceability paths are plan 17's.

## Verification

Full `pnpm vitest run` 377 files, 9413 tests pass; `pnpm test:tstyche` both passes, 105 files; `pnpm test:bdd` 605 pass; `pnpm typecheck` clean; `pnpm lint` exits 0 (house style 756 files clean). Acceptance: `export const EVALUATE_SPAN_NAME` 1, `export const callsOf` 1, a test joining a row to its record by `parentSpanId`, one test per `NotRetainedReason` and the `at === evictedThrough` test.

## User Setup Required

None.

## Next Phase Readiness

Phase 122's inspector can call `callsOf(record, log)` and render each `RecordCalls` case. Plan 17 adds the overview rows and traceability paths.

## Threat Flags

None beyond the plan's register. T-120-22 is mitigated by `NotRetained{ reason }` for hit, coalesced, evicted and not collected, each with a test.

## Known Stubs

None.

## Self-Check: PASSED

Commits `0980fc02`, `2cf2e111` and `d5cc1fe9` are on the branch (`git rev-list --count` over the plan's range is 3); `PortCalls.ts`, `PortCalls.test.ts` and the surface files exist and the suite above passes.

---
*Phase: QD-120-data-plane*
*Completed: 2026-12-05*
