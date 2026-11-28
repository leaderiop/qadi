# Phase 105 RED evidence

phase_base: 0cda2bd87fc55e4d95af4c13586f77f6644fce14

`git diff "$PHASE_BASE" -- packages` is empty: every run below is on the unchanged tree.

## Base suites

| Command | Result |
| ------- | ------ |
| `pnpm vitest run packages/audit < /dev/null` | exit 0; Test Files 37 passed (37); Tests 736 passed (736) |
| `pnpm typecheck < /dev/null` | exit 0 (`tsc -b tsconfig.json && tsc -p tsconfig.test.json`) |

The six files this phase edits, passing tests per file as vitest reported them:

| File | Passing tests |
| ---- | ------------- |
| `packages/audit/test/CircuitBreaker.test.ts` | 28 |
| `packages/audit/test/CircuitBreakerTable.test.ts` | 16 |
| `packages/audit/test/CircuitBreakerTransition.test.ts` | 23 |
| `packages/audit/test/CircuitBreakerOptions.test.ts` | 39 |
| `packages/audit/test/AuditSinkDeadline.test.ts` | 15 |
| `packages/audit/test/AuditDecisionSinkLive.test.ts` | 36 |

Plan 105-02 appends the fixture run and the RED text.
