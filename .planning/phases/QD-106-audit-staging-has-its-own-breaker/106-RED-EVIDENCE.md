# Phase 106 RED evidence

phase_base: 23ed00a1242b2e55c1aa18e98a27114780242363

`git diff "$PHASE_BASE" -- packages` is empty: every run below is on the unchanged tree.

## Base suites

| Command | Result |
| ------- | ------ |
| `pnpm vitest run packages/audit < /dev/null` | exit 0; Test Files 37 passed (37); Tests 760 passed (760) |
| `pnpm typecheck < /dev/null` | exit 0 (`tsc -b tsconfig.json && tsc -p tsconfig.test.json`) |

The thirteen files this phase edits, passing tests per file as vitest reported them (verbose reporter):

| File | Passing tests |
| ---- | ------------- |
| `packages/audit/test/AuditSinkDeadline.test.ts` | 19 |
| `packages/audit/test/AuditDecisionSinkLive.test.ts` | 36 |
| `packages/audit/test/AuditPortReply.test.ts` | 9 |
| `packages/audit/test/CircuitBreaker.test.ts` | 28 |
| `packages/audit/test/CircuitBreakerTable.test.ts` | 21 |
| `packages/audit/test/CircuitBreakerOptions.test.ts` | 40 |
| `packages/audit/test/Metrics.test.ts` | 19 |
| `packages/audit/test/AuditWriteOutcome.test.ts` | 36 |
| `packages/audit/test/UnwrittenRow.test.ts` | 15 |
| `packages/audit/test/AuditWriteExits.test.ts` | 22 |
| `packages/audit/test/AuditWriteOutput.test.ts` | 12 |
| `packages/audit/test/AuditLostAgreement.test.ts` | 20 |
| `packages/audit/test/Agreement.test.ts` | 1 |

## RED

Commit of the regressions: `9685e3ec` (`test(106-02): a record waits on a hung staging store whatever its breakers say`). `git diff "$PHASE_BASE" -- packages/audit/src` is empty: the source is the unchanged base.

Describe: `a record does not wait on a staging store its breaker has shed (ADR-QD-219)`, in `packages/audit/test/AuditSinkDeadline.test.ts`:

- `a hung stage: once the staging breaker is open, a record with the trail breaker open settles without waiting`
- `a hung commit: once the staging breaker is open, a record settles without waiting on commit`

Command: `pnpm vitest run packages/audit --reporter=json --outputFile=reports/106-red.json < /dev/null` (exit 1, as expected).

Counts the check printed: `red 2 by-assertion 2 outside 0 unloaded 0 passed 760` (failed 2 in total: the two above; the 760 passed are the base's 760).

First line of each failure message, as vitest printed it (an assertion, not a timeout):

- stage leg: `AssertionError: the record waited on the staging store: expected false to be true`
- commit leg: `AssertionError: the record waited on the staging store: expected false to be true`

These two turn green in plan 106-07, and every other audit test stays green from here to there except that an assertion only plan 106-07's inventory may move.

## Moved assertions

Inventory of `pnpm vitest run packages/audit --reporter=json --outputFile=reports/106-07-inventory.json` after the source change (779 passed, 2 failed, no unloaded file). The two regressions pass and are not rows. No row is class (c): no owner checkpoint.

| file:line | title | before | after (the run) | class | regression mark / RED-evidence hit |
| --------- | ----- | ------ | --------------- | ----- | ---------------------------------- |
| `packages/audit/test/AuditSinkDeadline.test.ts:325` | `a stage past the deadline changes only the staging status and does not move the breaker` | `["Written/StageFailed", "Written/Committed"]` | `["Written/StageFailed", "Written/StageShed"]` | (b) design-forced: the staging breaker opened at the first staging timeout under the test's `failureThreshold: 1`, so the second record's stage is shed | no mark in the title, the describe (`AuditDecisionSinkLive — the deadline's boundaries`) or the lines above; no `*-RED-EVIDENCE.md` hit |
| `packages/audit/test/AuditSinkDeadline.test.ts:325` | `a commit past the deadline changes only the staging status and does not move the breaker` | `["Written/CommitFailed", "Written/Committed"]` | `["Written/CommitFailed", "Written/StageShed"]` | (b) design-forced: the commit timeout opened the staging breaker, so the second record's stage is shed | no mark; no `*-RED-EVIDENCE.md` hit |

Removed in Task 1, class (a) D-12, step A (forced by the deleted function): the row `the bound is the deadline times the store calls a probe makes before it settles` (`AuditSinkDeadline.test.ts`, was lines 513-526) and the `probeBoundOf` import, with `AuditStagingPort` from the import line.

Observed, not a row: `with staging wired, a claimed window is kept for two deadlines, the stage's and the write's` still passed in this run; D-12 step B replaces it in Task 3.

### Final edits (Task 3)

- Both (b) rows: the fixture kept `failureThreshold: 1` (the test is about the trail breaker not moving at a threshold of one, and `trail.written().length === 2` keeps that meaning); the assertion moved, second expected outcome `Written/Committed` to `Written/StageShed` for both legs, because the staging breaker opened at the first staging timeout. A fixture edit that kept the old value would have changed what the test is about (a staging store that never fails is not a test of a staging timeout), so the assertion moved. A one-line comment states why.
- D-12 step B (owner-approved, 2026-11-28; reason: the trail probe is now one store call, so its claimed window is kept for one deadline): `with staging wired, a claimed window is kept for two deadlines, the stage's and the write's` is replaced by `with staging wired, a claimed window is kept for one deadline, the write's`, same describe, scripted as the plan states (resetTimeoutMs 1000, storeCallTimeout 6 s; expected `["WriteFailed/Staged", "Skipped/Staged", "WriteFailed/Staged", "Skipped/Staged", "Written/Committed"]`).
- The live-probe regression `a probe still running when the reset timeout passes settles, and its success closes the breaker` was re-scripted in plan 106-04 and is untouched here; it passes.

## GREEN

After the source change, `pnpm vitest run packages/audit/test/AuditSinkDeadline.test.ts -t "a record does not wait on a staging store its breaker has shed" --reporter=json --outputFile=reports/106-07-green.json`: `regressions 2 passed 2`.

- `a hung stage: once the staging breaker is open, a record with the trail breaker open settles without waiting`: passes (`WriteFailed/StageFailed`, `Skipped/StageShed`)
- `a hung commit: once the staging breaker is open, a record settles without waiting on commit`: passes (`Written/CommitFailed`, `Written/StageShed`)

Whole audit suite after Task 3 (`pnpm vitest run packages/audit --reporter=json --outputFile=reports/106-07.json`): 37 files, 781 passed, 0 failed, 0 unloaded; `failed 0 one-deadline 1 two-deadline 0 unloaded 0`. `pnpm typecheck`, `pnpm lint` (house-style clean) and `pnpm circular` pass.

## RED (the default failureThreshold)

Regression: `a hung commit at the default failureThreshold: once the commit breaker is open, later records settle without waiting on commit`, in `packages/audit/test/AuditSinkDeadline.test.ts`, describe `a record does not wait on a staging store its breaker has shed (ADR-QD-219)`. `git status --porcelain -- packages/audit/src` was empty for the run: the source is the reviewed code, unedited.

Command: `pnpm vitest run packages/audit --reporter=json --outputFile=reports/106-13-red.json < /dev/null` (exit 1, as expected).

Check line, verbatim: `red 1 outside 0 unloaded 0 by-assertion 1 passed 824`

First line of the failure message, as vitest printed it (an assertion, not a timeout): `AssertionError: the record waited on the staging store: expected false to be true`

Clock arithmetic: five hung commits each started at 0, 6, 12, 18 and 24 s and timed out 5 s later, so with a breaker of its own for commit the fifth failure opens it at 29 s, and the sixth and seventh records at 30 s sit inside the 30 s reset and shed their commit without waiting; on today's code one breaker serves both staging calls, each stage's success resets the count the failed commit raised, and the sixth record waits.

The regression commit is recorded in `106-13-SUMMARY.md`.
