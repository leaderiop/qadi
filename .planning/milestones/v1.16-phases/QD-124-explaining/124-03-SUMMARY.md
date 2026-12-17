---
phase: QD-124-explaining
plan: 03
subsystem: devtools
tags: [diagnostics-wire, port-calls, spans, effect-exit, tdd]

requires:
  - phase: QD-124-explaining
    provides: "plan 02's PortReply.after, used here to pin exact durations under TestClock"
provides:
  - "PortCallOutcome (Answered | Failed { kind }) and FailureKind, read from a span's Exit with no text"
  - "EvaluationRow and PortCallLog.evaluations, bounded at DEFAULT_LOG_CAPACITY, replacing evaluationSpans"
  - "the diagnostics wire's outcome and evaluations keys, decoded by the existing strict seam"
  - "a remote reading whose callsOf answers Calls instead of NotRetained NotCollected"
affects: [124-04, 124-05, 124-11, 124-25, trace-view, sequence-view]

actuals:
  tokens: 10000
  tasks: 3
  commits: 5

plan_head_before: 1f5ced27fe43b118f7f1ad911831f1c4e6924316
plan_head_after: ea6d99f3ce08936b0965c7f1b77d8cce494a04cf

tech-stack:
  added: []
  patterns:
    - "an outcome is a closed tag and kind read from the Cause's shape (hasDies, hasFails), never its text"
    - "an optional wire key is written by a conditional spread, so an open span has no key rather than an undefined one"

key-files:
  created: []
  modified:
    - packages/devtools/src/model/PortCalls.ts
    - packages/devtools/src/model/DiagnosticsWire.ts
    - packages/devtools/src/model/RemoteDiagnostics.ts
    - packages/devtools/test/model/PortCalls.test.ts
    - packages/devtools/test/model/PortCalls.tst.ts
    - packages/devtools/test/model/DiagnosticsWire.test.ts
    - packages/devtools/test/model/RemoteDiagnostics.test.ts
    - scripts/check-package-install.mjs

key-decisions:
  - "A cause holding both a failure and a defect reads as Defect, the more severe; a cause with neither is Interrupted"
  - "A port that dies reaches its own span as the evaluator's typed failure, so the kind there is Error; Defect arises only when a defect escapes the span"
  - "FailureKind stays out of the barrel (reachable as PortCallOutcome's kind); PortCallOutcome, EvaluationRow join the barrel in plan 11"

requirements-completed: [DVEXP-03, DVEXP-04]

duration: 6min
completed: 2026-12-07
status: complete
---

# Phase 124 Plan 03: Port-call outcomes and evaluation rows on the wire Summary

**Each port-call row now carries a closed outcome read from its span's Exit, the collector keeps timed evaluation rows, and both cross the diagnostics wire, so a server record's calls read as `Calls` in a remote dock.**

## Performance

- **Duration:** 6 min
- **Started:** 2026-12-07T20:24:00Z
- **Completed:** 2026-12-07T20:30:00Z
- **Tasks:** 3
- **Files modified:** 8

## Accomplishments

- `PortCallOutcome` (`Answered | Failed { kind }`, kind `Error | Defect | Interrupted`) read from `Tracer.Span` status through `Exit` and `Cause.hasDies`/`hasFails`; absent while a call is in flight, together with `durationMillis`. No message, `pretty` output or defect value is read.
- `PortCallLog.evaluationSpans` is replaced by `evaluations?: ReadonlyArray<EvaluationRow>` (`spanId`, `at`, `durationMillis?`, `outcome?`), kept as the collector's `Tracer.Span` objects, bounded at `DEFAULT_LOG_CAPACITY`, oldest shed first; `callsOf` keeps its order of checks.
- The wire gains `outcome` on a call and `evaluations` on `PortCallsWire`, both optional keys, closed at every level; `readingOfWire` rebuilds them with the model's constructors. A remote record whose evaluation the server's collector saw now answers `Calls`.
- Generative no-planted-id test draws outcomes (including absent) and evaluation rows.

## TDD Gate Compliance

Plan type is `execute` with a `tdd="true"` tracer task, so the RED-evidence classifier gate for `type: tdd` plans was not required; the cycle was followed and recorded here.

- **RED** (`200eda3f0`): two `it.effect` tests in `RemoteDiagnostics.test.ts`. Both failed on the planned assertions: `call?.outcome?._tag` was `undefined` instead of `"Failed"` (the collector kept no outcome), and `callsOf(record, remoteLog)` answered `NotRetained` instead of `Calls` (the wire carried no evaluation rows). Semantic assessment: the target tests executed, no import, syntax or fixture fault, failure on the intended behaviour.
- **GREEN** (`3e9954fda`): `PortCalls.ts`, `DiagnosticsWire.ts`, `RemoteDiagnostics.ts` changes; both tests pass.
- **REFACTOR:** none.

## Task Commits

1. **Task 1: tracer, a failed call end to end** - `200eda3f0` (test), `3e9954fda` (feat), `e6298ca80` (fix, a doc comment that spelled a span key tripped `no-port-span-key-literals`)
2. **Task 2: outcome coverage in the collector** - `f9b6448ec` (test)
3. **Task 3: wire goldens and generative no-leak test** - `ea6d99f3c` (test)

## Files Created/Modified

- `packages/devtools/src/model/PortCalls.ts` - `FailureKind`, `PortCallOutcome`, `EvaluationRow`, `outcomeOf`, collector evaluation rows, `callsOf` over them
- `packages/devtools/src/model/DiagnosticsWire.ts` - `PortCallOutcomeWire`, `EvaluationRowWire`, `outcome` and `evaluations` optional keys, encoders
- `packages/devtools/src/model/RemoteDiagnostics.ts` - `outcomeOfWire`, outcome and `evaluations` carried into the reading's log
- `packages/devtools/test/model/PortCalls.test.ts` - outcome, in-flight, interrupted, exact-duration and bound tests
- `packages/devtools/test/model/PortCalls.tst.ts` - two pins for the new types
- `packages/devtools/test/model/DiagnosticsWire.test.ts` - goldens, malformed refusals, extended generative test
- `packages/devtools/test/model/RemoteDiagnostics.test.ts` - the tracer's two tests
- `scripts/check-package-install.mjs` - the packed consumer's `PortCallLog` fixture moved from `evaluationSpans` to `evaluations`

## Decisions Made

See `key-decisions`. One finding worth carrying: the evaluator converts a dying port into its typed failure before the port's span ends, so a dying scripted port yields `Error`, not `Defect`. The `Defect` and the failure-plus-defect cases are pinned by ending a collected span directly.

## Owner-approved expectation changes

The D-11 pin change was approved (124-CONTEXT.md, first Owner approval paragraph). Applied as follows:

- `PortCalls.test.ts`: the plan asked to rewrite every `evaluationSpans` assertion; there were none in the file (the field had no direct assertions), so nothing was rewritten and new tests cover the `evaluations` rows.
- `PortCalls.tst.ts`: no existing pin on `PortCallLog` named the old key; two new pins were added (`PortCallOutcome["_tag"]`, `evaluations` and `EvaluationRow["outcome"]`).
- `DiagnosticsWire.test.ts`: no existing golden pinned an exact body, so none changed; new goldens were added for `Answered`, each `Failed` kind, an in-flight row and the `evaluations` array.
- `scripts/check-package-install.mjs`: the gate-14 consumer's one `evaluationSpans: ["span-1"]` fixture became `evaluations: [{ spanId: "span-1", at: 1 }]`, the same meaning under the approved new shape. No expectation value changed.

No other existing expectation was changed.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Doc comment spelled a span key**
- **Found during:** Task 3 (house-style gate)
- **Issue:** a new doc comment contained `qadi.evaluate`, refused by `no-port-span-key-literals`
- **Fix:** reworded to "evaluate span"
- **Files modified:** `packages/devtools/src/model/PortCalls.ts`
- **Committed in:** `e6298ca80`

**2. [Rule 3 - Blocking] Packed-consumer fixture used the removed field**
- **Found during:** Task 1 (grep for `evaluationSpans`)
- **Issue:** `scripts/check-package-install.mjs` builds a `PortCallLog` with `evaluationSpans`, which would fail to compile in gate 14
- **Fix:** moved to `evaluations` (see above)
- **Committed in:** `3e9954fda`

**3. [Rule 1 - Bug] Acceptance grep matched a pre-existing comment**
- **Found during:** Task 1 acceptance (`Cause\.pretty` in `DiagnosticsWire.ts` line 15)
- **Fix:** reworded the comment to "the pretty-printed trace"; behaviour unchanged
- **Committed in:** `3e9954fda`

**Total deviations:** 3 auto-fixed (2 Rule 1, 1 Rule 3). **Impact:** none on scope.

## Issues Encountered

None beyond the deviations. `tsc -p tsconfig.test.json` caught one unused import in the RED test; removed before GREEN.

## Known Stubs

None.

## Threat Flags

None. T-124-10 is mitigated: outcomes are a tag plus a three-member kind with no text, rows still pass through `redactPortRow`, strict decode refuses an unknown kind, outcome text and an evaluation row's extra key, and the generative test covers outcomes and evaluation rows. `UNTRUSTED_DECODE_BUDGET` counts did not move (`node scripts/check-house-style.mjs` clean).

## Notes for later plans

- Plan 11 adds `PortCallOutcome`, `EvaluationRow` (and their sentences' consumers) to the `@qadi/devtools` named barrel, `spec/overview.md` and `surface.test.ts`; `FailureKind` stays out of the barrel.
- Plan 04 (`TraceView`) reads `PortCall.outcome` and `PortCallLog.evaluations` directly; a `Failed` record's duration comes from the matching `EvaluationRow`.
- Plan 25 records BEH/INV rows for this behaviour; ADR-QD-246 section c already states it.
- CCR-QD-558 row stays open; this plan adds no overview revision.

## Next Phase Readiness

Ready for the models plans: the trace needs only these rows and `callsOf`.

## Self-Check: PASSED

- Files exist: all eight listed above (`git diff --stat` confirmed).
- Commits exist: `200eda3f0`, `3e9954fda`, `e6298ca80`, `f9b6448ec`, `ea6d99f3c` (`git log`).
- `pnpm vitest run --project devtools --maxWorkers=6 packages/devtools/test` 2247 passed; `pnpm test:tstyche packages/devtools` 117 tests passed; `tsc -b tsconfig.json` and `tsc -p tsconfig.test.json` clean; `node scripts/check-house-style.mjs` clean.

---
*Phase: QD-124-explaining*
*Completed: 2026-12-07*
