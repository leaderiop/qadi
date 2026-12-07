---
phase: QD-124-explaining
plan: 08
subsystem: devtools
tags: [trace, waterfall, sequence, port-calls, testclock, tdd]

requires:
  - phase: QD-124-explaining
    provides: "plan 02's PortReply.after (exact delays under TestClock) and plan 03's PortCallOutcome and evaluation rows"
provides:
  - "traceView(entry, log): TraceView = Timed | NotRetained | NoEvaluation, built once from callsOf and the collector's evaluation rows"
  - "sequenceOf(timed): { lanes, messages } with Call, Return and InFlight messages, reading only the Timed value"
  - "traceText: every sentence of UI-SPEC's Trace table (summary, clock note, cache words, rows, messages, five state sentences)"
affects: [124-11, 124-16, 124-18, 124-25, 124-27]

actuals:
  tokens: 10800
  tasks: 3
  commits: 7

plan_head_before: 9ab58fc95080c76267b1be101956bbfcd14f589a
plan_head_after: 64e7e717a3ca33e5cbabdbd8a68e9a4a07becdad

tech-stack:
  added: []
  patterns:
    - "one closed value per record, two projections that read only it (waterfall rows and sequenceOf)"
    - "an absent duration or outcome is an in-flight call, never a zero: the row, the message and the words all keep it absent"
    - "a hoisted Match over DecisionRecordOutcome and direct-indexed Record tables for words, so a new tag is a compile error"

key-files:
  created:
    - packages/devtools/src/model/TraceView.ts
    - packages/devtools/src/model/TraceText.ts
    - packages/devtools/test/model/TraceView.test.ts
    - packages/devtools/test/model/TraceText.test.ts
  modified: []

key-decisions:
  - "A port is named as the model names it (AttributeResolver), in lanes, messages and steps; the plan's short words (attribute, relationship) were examples"
  - "Sequence ties: time, then the order calls started in, then a call before its own return, so a return landing as the next call starts is drawn first"
  - "A call with a duration but no outcome (or the reverse) is InFlight: a Return needs both numbers, and neither is invented"
  - "A withheld record is Decided when it kept Allow or Deny and Failed when it kept an error tag; its time comes from the collector's evaluation row"
  - "An evaluation no span measured has a blank takes cell and a summary that reads evaluate with no time"

requirements-completed: [DVEXP-03, DVEXP-04]

duration: 14min
completed: 2026-12-07
status: complete
---

# Phase 124 Plan 08: The trace, as one value and its sentences Summary

**A record's trace is one closed value (`Timed | NotRetained | NoEvaluation`) built from the spans that served it, a sequence projection that carries the same numbers, and the UI-SPEC sentences beside both, with exact offsets 0 and 20 and durations 20 and 5 pinned under `TestClock`.**

## Performance

- **Duration:** 14 min
- **Started:** 2026-12-07T21:14:00Z
- **Completed:** 2026-12-07T21:28:00Z
- **Tasks:** 3
- **Files created:** 4

## Accomplishments

- `traceView(entry, log)` reads `callsOf` once. An orphan is `NoEvaluation`; a record whose calls are not retained is `NotRetained { reason, cache }` for `CacheHit`, `Coalesced`, `Evicted` and `NotCollected`; otherwise `Timed { environment, evaluate, calls }`. A `Timed` value with an empty list means the evaluation asked no port, never a lost list.
- A call's offset is its start minus the record's `at`, both on the clock of the process that wrote them; no page time is subtracted from a remote time. Calls order by offset, then span id. A call's `fields` are the port's own question fields read from its description (`PORTS`), without who asked.
- The evaluate row's duration is a `Decided` record's own, else the collector's evaluation row's, else absent. A relationship port failing reads `Failed` with 25 ms from the row.
- `sequenceOf(timed)` gives lanes `evaluate` then each port in first-touched order, and `Call`, `Return` and `InFlight` messages; it reads only the `Timed` value. A property over generated values shows the offsets, durations and return times it carries equal the ones the value carries, time never runs backwards and every in-flight message is last.
- `traceText` holds the summary (`evaluate 25 ms · cache miss · 2 port calls · 1 failed`, `1 port call`), clock note, cache words, evaluate and call rows (`failed: error`, `failed: defect`, `interrupted`, `· 3 attempts` only above 1), message sentences, the four not-retained sentences and the no-evaluation sentence, each tested verbatim against UI-SPEC.
- Coverage of the two new files: 97.8% statements, 96.6% branches on `TraceView.ts`, 100% on `TraceText.ts`.

## TDD Gate Compliance

Plan type is `tdd`; each task ran RED, GREEN and the RED evidence passed `gsd_run check tdd-red-evidence` (`RED_EVIDENCE_OK`, reason `target_test_failed`) for a target test whose failure message is a single line.

- **Task 1 RED** (`ea8cde5bc`): `two delayed ports read the exact offsets, durations and outcomes of their spans` against a stub whose `traceView` answers `NoEvaluation`. Semantic assessment: the target executed over a real two-port evaluation (the sink handed it a record), and failed on `expected Timed, read NoEvaluation`, the planned assertion; no import, syntax or fixture fault. **GREEN** (`86933d8cd`).
- **Task 2 RED** (`69a9ae07c`): five tests failed against a `sequenceOf` stub that answers nothing (the in-flight case, the two-port sequence, the instant-return order, the overlap order, the equal-numbers property); the target was `a call that returns the instant it was made keeps its call before its return`, which failed on `Call then Return` against an empty list. Semantic assessment: executed over a hand-built `Timed` value, failed on the planned assertion. The state tests (`CacheHit`, `Coalesced`, `NotCollected`, `NoEvaluation`) passed in the same commit because `traceView` already handled them from Task 1; they are characterisations of that behaviour, not RED. **GREEN** (`71676e627`).
- **Task 3 RED** (`8eda06476`): 18 of 19 sentence tests failed against a stub returning empty strings; target `names the evaluation's time, the cache, the port calls and how many failed`, failing on the summary sentence. Semantic assessment: executed, failed on the planned sentence, not on import. **GREEN** (`61f11542f`).
- **REFACTOR** (`64e7e717a`): the per-port field map and its unreachable fallback replaced by a direct read of `PORTS[call._tag]`, plus a withheld-record test; tests unchanged and green.

The stubs that make a RED test fail on its assertion (rather than on a missing module) are part of the RED commits.

## Task Commits

1. **Task 1: tracer, one evaluation end to end under TestClock** - `ea8cde5bc` (test), `86933d8cd` (feat)
2. **Task 2: the other states and the sequence projection** - `69a9ae07c` (test), `71676e627` (feat)
3. **Task 3: the trace's sentences** - `8eda06476` (test), `61f11542f` (feat), `64e7e717a` (refactor)

Tracer gate: the tracer's `<verify>` is automated only (`HUMAN_VERIFY_MODE` end-of-phase), so it was re-run (`vitest` and `tsc -b packages/devtools`) before expansion: verified end to end, expanded.

## Files Created/Modified

- `packages/devtools/src/model/TraceView.ts` - `TraceView`, `TraceCall`, `TraceCache`, `EvaluateOutcome`, `TimedTrace`, `traceView`, `SequenceMessage`, `sequenceOf`
- `packages/devtools/src/model/TraceText.ts` - `TraceText`, `TraceRow`, `traceText`
- `packages/devtools/test/model/TraceView.test.ts` - 15 tests: exact numbers over two delayed ports, every trace state over real evaluations, the sequence order and two properties
- `packages/devtools/test/model/TraceText.test.ts` - 19 tests: every UI-SPEC Trace sentence verbatim

## Decisions Made

See `key-decisions`. Neither module is in a barrel yet; plan 11 owns the public names.

## Owner-approved expectation changes

None. No existing test, pin or golden was changed; the four files are new.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Sequence tie rule restated to fit the plan's own expected sequence**
- **Found during:** Task 2 (design of `sequenceOf`)
- **Issue:** the plan says "a `Call` before a `Return` at the same time", but its behaviour line expects `Call 0, Return 20, Call 20, Return 25`, where the first call's return and the second call's call share time 20 and the return comes first. The two cannot both hold read literally.
- **Fix:** order by time, then by the order the calls started in, then call before return within one call. This gives the expected sequence and still puts an instantly-answered call's call before its return (pinned by its own test).
- **Files modified:** `packages/devtools/src/model/TraceView.ts`
- **Commit:** `71676e627`

**2. [Rule 1 - Bug] An unused import was committed in the Task 1 GREEN commit**
- **Found during:** Task 1 (a `sed -i` without a BSD backup argument failed silently in a command chain, so the `tsc -p tsconfig.test.json` error was not acted on)
- **Fix:** removed in `69a9ae07c`; no history rewrite.
- **Files modified:** `packages/devtools/test/model/TraceView.test.ts`

**3. [Rule 2 - Missing critical] Withheld records are a third outcome the plan did not mention**
- **Found during:** Task 1 (`DecisionRecord.outcome` is `Decided | Failed | Withheld`)
- **Fix:** a withheld record reads `Decided` when it kept `Allow` or `Deny` and `Failed` when it kept an error tag, with its time from the collector's evaluation row, so a redacted record's trace is still drawn. Pinned by a test.
- **Commit:** `86933d8cd`, `64e7e717a`

**Total deviations:** 3 (2 Rule 1, 1 Rule 2). **Impact:** none on scope.

## Issues Encountered

Under `--reporter=tap` a failure whose `expected` value is a multi-line array is "non-TAP data" to the RED classifier, so each RED target was chosen with single-line assertion values (and one test's assertion was changed to a joined string before its RED commit).

## Known Stubs

None. The RED stubs were replaced in the GREEN commits.

## Threat Flags

None. T-124-23 is mitigated: a `TraceCall` carries only the closed outcome, the row's own question fields (already past a sink's redaction) and numbers; no error message exists on the row, and the answer fields are not copied.

## Notes for later plans

- **124-11:** new public names to decide for the `@qadi/devtools` barrel, `spec/overview.md` (cite CCR-QD-558), `surface.test.ts` and ADR-QD-246's Surface list with both `124-surface-expected*.txt`: `traceView`, `TraceView`, `TraceCall`, `TraceCache`, `EvaluateOutcome`, `TimedTrace`, `sequenceOf`, `SequenceMessage`, `traceText`, `TraceText`, `TraceRow`. `TimedTrace` is an exported alias of `Extract<TraceView, { _tag: "Timed" }>`, which `sequenceOf`'s public type names, so the d.ts needs it.
- **124-16/18 (views):** lanes and message ports are the port tags (`AttributeResolver`, ...), not short words; a bar's percentage is the view state's, over the larger of the evaluate duration and the last call's end (`offsetMillis + durationMillis`); `takes` is `in flight` for a call and blank for an unmeasured evaluate row; the summary's `{f} failed` counts calls whose outcome is `Failed`, interrupted included.
- **124-25:** BEH/INV rows can cite: calls ordered by offset then span id; offsets on the record's own clock; `NotRetained` is never an empty list; the sequence carries the waterfall's numbers (the property); the tie rule above.
- **124-27:** `stryker.devtools.mjs` mutates `packages/devtools/src/model/**/*.ts`, so both new files are already in scope.

## Next Phase Readiness

Ready for the views plans: the trace needs only `traceView`, `sequenceOf` and `traceText`.

## Self-Check: PASSED

- Files exist: `TraceView.ts`, `TraceText.ts`, `TraceView.test.ts`, `TraceText.test.ts` (checked with `[ -f ]`).
- Commits exist and descend from HEAD: `ea8cde5bc`, `86933d8cd`, `69a9ae07c`, `71676e627`, `8eda06476`, `61f11542f`, `64e7e717a`; `git rev-list --count 9ab58fc95..HEAD` is 7.
- `pnpm vitest run --project devtools --maxWorkers=6 packages/devtools/test` 110 files, 2374 tests passed (before the withheld test; the two plan files then ran 34 passed); `pnpm exec tsc -b packages/devtools` and `tsc -p tsconfig.test.json --noEmit` clean; `node scripts/check-house-style.mjs` clean (910 files); the plan's `<verification>` command exits 0.
- Acceptance greps: no `Date.now` or `performance.now` in either source file; the test asserts offsets 0 and 20 and durations 20 and 5 with `strictEqual`; the TraceText test holds the cache-hit sentence; the TraceView test names `CacheHit`, `Coalesced`, `NotCollected`, `NoEvaluation` and `InFlight`.

---
*Phase: QD-124-explaining*
*Completed: 2026-12-07*
