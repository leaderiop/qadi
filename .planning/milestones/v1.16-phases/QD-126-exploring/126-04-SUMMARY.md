---
phase: QD-126-exploring
plan: 04
subsystem: testing
tags: [seal, goldens, agreement, span-count, spec]
status: complete

requires:
  - phase: QD-126-exploring
    provides: "plan 03: the sealed member and the seal that turns tracing off"
provides:
  - "The 19 export goldens, the agreement reference runner, SimulationSource.test.ts and the newsroom's PinExport.test.ts spell sealed"
  - "The four span-count tests count evaluations at simulate (test/evaluationRuns.ts), so an assertion that none ran can fail again"
  - "The spec text that describes the simulator's seal names sealed and what it covers"
affects: [126-05 onward, devtools suite]

actuals:
  tokens: 21000
  tasks: 3
  commits: 3
plan_head_before: 03fff4a641217e75ddc6254753ff9850987affe7
plan_head_after: dc2bcd6049a9548043caf537ec567edf4758431c

tech-stack:
  added: []
  patterns:
    - "A test that must count evaluations under the seal counts them at simulate through a vi.mock wrapper (evaluationRuns.ts), never through a span or metric the seal hides"

key-files:
  created:
    - packages/devtools/test/evaluationRuns.ts
  modified:
    - packages/devtools/test/agreement/runners.ts
    - packages/devtools/test/model/SimulationSource.test.ts
    - packages/devtools/test/exported/*.test.ts
    - examples/effect-ui-newsroom/test/PinExport.test.ts
    - packages/devtools/test/model/ImpactReplay.test.ts
    - packages/devtools/test/model/ImpactReplaySession.test.ts
    - packages/devtools/test/model/PolicyDiff.test.ts
    - packages/devtools/test/model/ReplaySeed.test.ts
    - spec/behaviors/28-devtools-screens.md
    - spec/behaviors/29-devtools-simulator.md
    - spec/behaviors/39-devtools-policy-work.md
    - spec/overview.md
    - spec/traceability.md
    - spec/README.md

key-decisions:
  - "Evaluations are counted at simulate, not read from the answers: ImpactReplaySession's run exposes no per-evaluation record, ReplaySeed discards its calibration run, and a Failed outcome carries no evaluation id, so a count from the answers could not fail for 'no draft ran'"

requirements-completed: [DVEXR-01, DVEXR-02, DVEXR-03, DVEXR-04]

duration: 12min
completed: 2026-12-09
---

# Phase QD-126 Plan 04: The goldens, agreement runners and span-count tests on the new seal Summary

**The 19 export goldens, the reference runner, the source test and the newsroom's export test spell `"sealed"`, and the four span-count tests count evaluations at `simulate` so they stay falsifiable now that the seal hides `qadi.evaluate`.**

## Counts

- Before (carry note, after plan 03): 23 failing devtools files, 61 failing tests; ReplaySeed passed vacuously.
- After: whole `@qadi/devtools` project (`--maxWorkers=6`) 169 files passed, 3 skipped; 2950 tests passed, 3 skipped; 0 failing. The newsroom's `PinExport.test.ts` passes (1 test).
- `git grep -n sinkAndCache -- packages examples features` finds nothing outside CHANGELOG files.
- `pnpm spec:examples` (170 blocks compile), `node scripts/spec-revise.mjs --check`, `bash spec/scripts/verify-traceability.sh --strict` (21 pass, 0 fail), `node scripts/check-house-style.mjs` and `tsc -p tsconfig.test.json` all pass.

## Owner-approved expectation changes

- Item 1 (the seal member is `"sealed"`): the 19 goldens (`packages/devtools/test/exported/*.test.ts`), `test/agreement/runners.ts`, `test/model/SimulationSource.test.ts` (doc comment) and `examples/effect-ui-newsroom/test/PinExport.test.ts`. Only the member's spelling changed in each; the golden comparison (`ExportTest.golden.test.ts`) passes against `exportTest`'s text.
- Item 5 (the four span-count expectations): per file below. Every asserted number is unchanged.

| File | Old probe | New probe | Numbers kept |
| ---- | --------- | --------- | ------------ |
| `PolicyDiff.test.ts` | `qadi.evaluate` spans | `evaluationRuns.count - before` (at `simulate`) | 0 (identical policies), 2 (one question under both) |
| `ImpactReplay.test.ts` | `qadi.evaluate` spans | the same, read inside `progress` for the tuples | 50/100/120/170/220/240 per chunk, and 50 after an interrupt |
| `ImpactReplaySession.test.ts` | `qadi.evaluate` spans | the same | 25 after a stop in pass one; "no evaluation after an edited draft" (count equal to `at`, above `before`) |
| `ReplaySeed.test.ts` | `qadi.evaluate` spans (vacuous under the seal) | the same | 0 |

`PolicyDiff.test.ts` still asserts the `qadi.devtools.policyDiff` span (opened outside the seal). Verified against the phase base: the diff's `0` and `2` appear unchanged on both sides.

## Why not count from the answers

The plan suggested the evaluation ids of the decisions a run returns, or the `progress` done count. Neither can fail for the assertions that matter: the session exposes no per-evaluation record, `replaySeed` discards its calibration run, a `Failed` outcome has no id, and a `progress` count derived from `done` is the run's own claim. A probe at `simulate` (the one function every devtools run evaluates through) counts the same event the span counted, and does not depend on what the seal hides. `test/evaluationRuns.ts` holds the wrapper; each file's `vi.mock` of `Simulation.ts` follows the pattern `WhyNotSession.test.ts` already uses.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Task 2's verify greps `spec/behaviors` for the old name and finds 40-devtools-exploring.md**
- **Found during:** Task 2
- **Issue:** `git grep -e sinkAndCache --and --not -e "^>"` over `spec/behaviors` also matches three lines of `40-devtools-exploring.md` (plan 02's text: the `was "none" | "sinkAndCache"` fence comment, "as `sinkAndCache` did", and the prohibition that the name MUST NOT remain). They state the rename itself, so they stay.
- **Fix:** left as written; the other remaining hits are Change History, CCR rows, the ADR-QD-050 and ADR-QD-146 amendment text, and the rename's own prose in ADR-QD-248.
- **Commit:** n/a

### Plan-directed update of a test written in this phase
None.

**Total deviations:** 1 (a verify-command gap, no code change). **Impact:** none on behavior.

## Known Stubs

None.

## Next Phase Readiness

Plans after 04 can count evaluations under the seal with `evaluationRuns.ts` (wrap `Simulation.ts`'s `simulate` in a `vi.mock` factory). The devtools suite is green on the complete seal.

## Self-Check: PASSED

- `packages/devtools/test/evaluationRuns.ts` exists; commits b24c76a77, 01f3ee0b1, dc2bcd604 are ancestors of HEAD.
