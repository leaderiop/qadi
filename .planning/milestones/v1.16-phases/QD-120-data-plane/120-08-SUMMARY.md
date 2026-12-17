---
phase: QD-120-data-plane
plan: 08
subsystem: core
tags: [redaction, delivery, sink, decision-log, ingest, house-style]

requires:
  - phase: QD-120-data-plane
    provides: "Redaction.ts tryRedact, NO_REDACTION, unionErased (plan 07); ADR-QD-235 and BEH-QD-906 to 910 (plans 02, 03)"
provides:
  - "deliverRecord (package-private): the one function that hands a record to any sink, projecting by the sink's declared redaction"
  - "projectForSink and REDACTION_FAILED: the projection with its one fixed report, shared by delivery and DecisionLog.ingest"
  - "DecisionSinkShape.redaction; decisionSinkForwarding({ redaction }); decisionSinkAll(sinks, { redaction }); makeDecisionLog({ redaction }) and DecisionLog.redaction"
  - "[sink-deliver-once] house rule with SINK_DELIVER_BUDGET"
affects: [QD-120 plan 10 (devtools HTTP bodies serve the log's projections), plan 16 (port rows), plan 17 (overview rows)]

requirements-completed: [DVDATA-03, DVDATA-05]

actuals:
  tokens: 14000
  tasks: 3
  commits: 4

plan_head_before: 44819d38c09c3e7790a361f626329ca30bcadf8b
plan_head_after: dcc47fe226b06716a6088084b0c591a94cc8f34b

tech-stack:
  added: []
  patterns:
    - "A composite sink is a sink with its own redaction: the emitter projects by it, then the composite delivers to each member through the same function, so the stricter allowlist wins with no second code path"
    - "A failed projection is reported by a fixed line carrying no annotations, then the minimal record is delivered"

key-files:
  created:
    - packages/core/test/Delivery.test.ts
  modified:
    - packages/core/src/SinkEmit.ts
    - packages/core/src/DecisionSink.ts
    - packages/core/src/DecisionSinkForwarding.ts
    - packages/core/src/DecisionLog.ts
    - packages/core/test/DecisionLog.test.ts
    - scripts/check-house-style.mjs

key-decisions:
  - "The composite's own redaction is applied by the emitter's deliverRecord on the composite's shape, not inside decisionSinkAll: one projection per record, and a failure there hands every member the minimal record with one report"
  - "projectForSink is exported from SinkEmit.ts so DecisionLog.ingest reports a failed projection with the same fixed line; ingest calls no sink, so it adds no .record( call"
  - "The failed-projection report carries no annotations at all (not even the sink name), so it can name no record content"

patterns-established:
  - "One delivery function, one house rule counting .record( calls in package source"

duration: 9min
completed: 2026-12-05
status: complete

coverage:
  - id: D1
    description: "A record reaches a redacting forwarding sink projected; the caller's Decision keeps its trace; an undeclared sink receives the record unchanged"
    requirement: "DVDATA-03"
    verification:
      - kind: unit
        ref: "packages/core/test/Delivery.test.ts#a record reaches a redacting forwarding sink projected (BEH-QD-906, INV-QD-467)"
        status: pass
    human_judgment: false
  - id: D2
    description: "A failed projection delivers the minimal record with one report whose message equals the fixed line and holds no resource text; an unreadable redaction is contained"
    requirement: "DVDATA-05"
    verification:
      - kind: unit
        ref: "packages/core/test/Delivery.test.ts#a failed projection delivers the minimal record and says so once (BEH-QD-909, INV-QD-468)"
        status: pass
    human_judgment: false
  - id: D3
    description: "A composite projects first by its own redaction then per member, counting each erasure once; a failing member does not stop the rest; a composite projection failure reaches every member as the minimal record with one report; concurrent evaluations deliver their own projection"
    requirement: "DVDATA-03"
    verification:
      - kind: unit
        ref: "packages/core/test/Delivery.test.ts#a composite delivers per member, composite redaction first (BEH-QD-906, INV-QD-467)"
        status: pass
    human_judgment: false
  - id: D4
    description: "The log stores projections and exposes its redaction; ingest re-projects a peer's record and unions erased"
    requirement: "DVDATA-03"
    verification:
      - kind: unit
        ref: "packages/core/test/DecisionLog.test.ts#makeDecisionLog — ingest re-applies the log's redaction (BEH-QD-910, INV-QD-467)"
        status: pass
      - kind: unit
        ref: "packages/core/test/Delivery.test.ts#a decision log stores what its redaction allows (BEH-QD-906, BEH-QD-910)"
        status: pass
    human_judgment: false
  - id: D5
    description: "The evaluator and the decision cache read the real question: a policy reading an erased field decides on it, a cached second ask answers the same, a changed field changes the answer"
    requirement: "DVDATA-03"
    verification:
      - kind: unit
        ref: "packages/core/test/Delivery.test.ts#the evaluator and the cache read the real question (INV-QD-469)"
        status: pass
    human_judgment: false
  - id: D6
    description: "A second sink delivery path fails the lint gate, in both directions"
    requirement: "DVDATA-03"
    verification:
      - kind: other
        ref: "node scripts/check-house-style.mjs ([sink-deliver-once]; bite observed with a temporary call)"
        status: pass
    human_judgment: false
---

# Phase QD-120 Plan 08: Redaction at delivery Summary

**`deliverRecord` is now the only place a record reaches a sink: it projects by the sink's declared redaction, falls back to the minimal record with one fixed report, covers composites, the decision log and `ingest`, and `[sink-deliver-once]` fails the lint gate on a second path.**

## Performance

- **Duration:** about 9 min
- **Completed:** 2026-12-05
- **Tasks:** 3 (one tracer, one TDD, one rule)
- **Files modified:** 7 (1 created, 6 modified)

## Accomplishments

- `SinkEmit.ts`: `projectForSink(redaction, record)` runs `tryRedact`, and on failure logs `REDACTION_FAILED` (`qadi: a record's redaction failed; the sink received the minimal record`, no annotations, report itself contained) and answers with the minimal record. `deliverRecord(shape, record)` is that plus the sink's `record`; `sinkEmitter` calls it inside its existing `Effect.suspend` + `catchCause`, so a redaction getter that throws is an ordinary contained sink failure. `DeclaredPolicies` stamping still happens before delivery.
- `DecisionSinkShape.redaction` (optional, undeclared means `NO_REDACTION`), `decisionSinkForwarding({ redaction })`, `decisionSinkAll(sinks, { redaction })`, `makeDecisionLog({ redaction })` and a read-only `DecisionLog.redaction`.
- `decisionSinkAll` calls `deliverRecord` per member inside the existing `MEMBER_FAILED` containment. The composite's own redaction is applied by the emitter on the composite's shape, then each member projects what it is handed.
- `DecisionLog.ingest` projects through `projectForSink` with the log's redaction, so a peer's laxer record is cut and `erased` is unioned with what the peer already erased.
- `[sink-deliver-once]`: `SINK_DELIVER_BUDGET` counts `.record(` in `packages/*/src` (comments and strings blanked) and allows `SinkEmit.ts` (1) and `devtools/src/react/StoppedBox.tsx` (1), checked in both directions. `sink-read-once` is unchanged.
- The decision evaluated, and the cache keyed, on the real question: the test policy reads `resource.clearance`, which the log's redaction erases, and still allows; a cached second ask allows; a changed clearance denies.

## Task Commits

1. **Task 1 (tracer): deliverRecord end to end** - `69d5d3d0` (feat)
2. **Task 2 (TDD): composite, log, ingest, real question**
   - RED: `448c7219` (test), 7 tests failing on the planned assertions
   - GREEN: `2c379005` (feat)
3. **Task 3: [sink-deliver-once]** - `dcc47fe2` (chore), touches only `scripts/check-house-style.mjs`

**Plan metadata:** the docs commit that follows this file.

## TDD Gate Compliance

- RED `448c7219`: seven tests failed for the planned reasons (a composite and a log made with no redaction support, `ingest` storing the original, a log with no `redaction` property). `tsc` also refused the test file at that commit because `decisionSinkAll` took one argument and `makeDecisionLog` no `redaction`; the pre-commit hook did not block it. Semantic assessment: each failing assertion exercised the missing behaviour. `gsd_run check tdd-red-evidence` was not run (plan is `type: execute`, no `tdd_mode`).
- GREEN `2c379005`: the whole core project passes, `pnpm typecheck` clean.
- Task 1 is a tracer commit and Task 3 a rule, so only Task 2 carries the pair.

## The `[sink-deliver-once]` bite

With a temporary `export const sneaky = (s: DecisionSinkShape, r: SinkRecord) => s.record(r);` appended to `DecisionSinkForwarding.ts`, `node scripts/check-house-style.mjs` exited 1 with:

```
packages/core/src/DecisionSinkForwarding.ts:215  [sink-deliver-once] a `.record(` call outside deliverRecord.
    Hand a record to a sink through deliverRecord (packages/core/src/SinkEmit.ts) so its redaction applies (INV-QD-467).

1 house-style violation(s). See AGENTS.md.
```

The file was restored before commit; the gate is clean at the tip.

## Deviations from Plan

None - plan executed exactly as written.

Choices inside the plan's latitude: `projectForSink` is exported from `SinkEmit.ts` (beside `deliverRecord`, still not in the barrel) so `ingest` shares the one report line; and the plan's "tryRedact once per record for the composite" is realized by the emitter's `deliverRecord` on the composite's own shape rather than a second call inside `decisionSinkAll`, which gives the same one-projection, one-report behaviour with no extra code. No AGENTS.md table exists for this budget, so none was edited.

### Expectation changes (D-24)

None. No existing test, type pin or golden was changed. `Redaction` counts an erased id both as a field and as `resourceId` (plan 07); the new tests assert that convention.

## Issues Encountered

None.

## Verification

`pnpm vitest run` (373 files, 9306 tests), `pnpm test:tstyche` (105 files), `pnpm test:bdd` (38 files, 605 tests), `pnpm typecheck`, `pnpm lint` (house style 748 files clean) and `pnpm circular` exit 0 at the tip. `oxlint` still prints pre-existing warnings from the untracked `.codex/` hooks. Acceptance greps: `deliverRecord` in `SinkEmit.ts` 2, `readonly redaction` in `DecisionSink.ts` 1, `shape.record(record)` in `DecisionSinkForwarding.ts` 0, `SINK_DELIVER_BUDGET` 4.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

Plan 10 can serve the log's `read` and `snapshot` over HTTP knowing they hold projections only. `deliverRecord`, `projectForSink` and `REDACTION_FAILED` are package-private (not in the barrel), so no `surface.test.ts` or `spec/overview.md` line is due from this plan; `makeDecisionLog`'s and `decisionSinkAll`'s new options and `DecisionSinkShape.redaction` are on already-listed names.

## Threat Flags

None beyond the plan's register. T-120-30, T-120-05 (the log stores projections), T-120-31 and T-120-11 are mitigated and tested; T-120-SC: nothing installed.

## Known Stubs

None.

## Self-Check: PASSED

`Delivery.test.ts` exists; commits `69d5d3d0`, `448c7219`, `2c379005` and `dcc47fe2` are ancestors of HEAD (`git rev-list --count` from the ledger base is 4); the acceptance greps and the gates above all hold.

---
*Phase: QD-120-data-plane*
*Completed: 2026-12-05*
