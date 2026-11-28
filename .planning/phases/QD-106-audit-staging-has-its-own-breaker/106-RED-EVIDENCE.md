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

Plan 106-02 appends the RED text.
