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
