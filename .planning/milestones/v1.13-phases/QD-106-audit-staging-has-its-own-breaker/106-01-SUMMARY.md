---
phase: QD-106-audit-staging-has-its-own-breaker
plan: 01
subsystem: audit
tags: [mutation, instruments, ids]
requires: []
provides:
  - "ids: ADR-QD-219, CCR-QD-499"
  - "106-mutation.mjs (record base|close, compare, fresh over the seven audit files)"
  - "106-mutation-base.json"
  - "106-RED-EVIDENCE.md (base suites)"
affects: [106-02, 106-03, 106-11, 106-12]
key-files:
  created:
    - .planning/phases/QD-106-audit-staging-has-its-own-breaker/106-mutation.mjs
    - .planning/phases/QD-106-audit-staging-has-its-own-breaker/106-mutation-base.json
    - .planning/phases/QD-106-audit-staging-has-its-own-breaker/106-RED-EVIDENCE.md
  modified: []
key-decisions:
  - "A file Stryker omits from its report because it has no mutant (AuditPortReply.ts) scores 100 over zero mutants, by an explicit NO_MUTANT_OK list; every other absent file still refuses the report."
status: complete
phase_base: 23ed00a1242b2e55c1aa18e98a27114780242363
plan_head_before: 23ed00a1242b2e55c1aa18e98a27114780242363
plan_head_after: 52b3600d23948d7cba6c4d1ec709839a47cee009
commits: 2
duration: 10min
completed: 2026-11-28
actuals:
  tokens: 9000
  tasks: 2
  commits: 2
---

# Phase 106 Plan 01: The instruments Summary

Ids reserved, the seven-file mutation scorer written and its base recorded on the unchanged tree, and the audit suite and typecheck recorded green on the base.

ids: ADR-QD-219, CCR-QD-499

The ADR number is the expected 219, so later plans use `spec/decisions/219-audit-staging-runs-under-its-own-breaker.md` unchanged. A is ADR-QD-219, C is CCR-QD-499. No BEH or INV id is reserved: the staging breaker restates BEH-QD-251, 252, 380, 578 to 580 and INV-QD-051, 052, 106, 335, 341, so no behaviour or invariant is born.

phase_base: 23ed00a1242b2e55c1aa18e98a27114780242363

## Mutation base (seven files, `git diff phase_base -- packages` empty)

| File | Base score |
| ---- | ---------- |
| `packages/audit/src/CircuitBreaker.ts` | 91.56 (13 open) |
| `packages/audit/src/AuditDecisionSinkLive.ts` | 100 |
| `packages/audit/src/AuditWriteOutcome.ts` | 100 |
| `packages/audit/src/UnwrittenRow.ts` | 100 |
| `packages/audit/src/AuditWriteReport.ts` | 100 |
| `packages/audit/src/AuditPortReply.ts` | 100 (no mutant: see deviation) |
| `packages/audit/src/AuditPortReplyInterpreter.ts` | 100 |

Stryker: 466 mutants over the seven files, exit 0, 41 seconds, run alone with stdin closed.

## Base suites

`pnpm vitest run packages/audit`: 37 files, 760 tests passed. `pnpm typecheck`: exit 0. Per-file counts of the thirteen edited test files are in `106-RED-EVIDENCE.md`.

## Deviations from Plan

**1. [Rule 3 - Blocking] `AuditPortReply.ts` has no mutant**
- **Found during:** Task 1, `record base`
- **Issue:** the file holds only types and a module-scope `Data.taggedEnum` that `ignoreStatic` skips, so Stryker leaves it out of `mutation.json` and `measure` refused the report as "missing" the file. The plan requires the file in the base record with a numeric score.
- **Fix:** `106-mutation.mjs` gained `NO_MUTANT_OK = ["packages/audit/src/AuditPortReply.ts"]`: that one file may be absent from the report and scores 100 over zero mutants (`measure`'s existing `total === 0` formula); `fresh` accepts its absence the same way (it is not in `FRESH_REQUIRED`). Every other absent or extra file still fails.
- **Files modified:** `.planning/phases/QD-106-audit-staging-has-its-own-breaker/106-mutation.mjs`
- **Commit:** 95c1f62a

No test expectation moved. No production file changed.

## Known Stubs

None.

## Threat Flags

None.

## Self-Check: PASSED

- 106-mutation.mjs, 106-mutation-base.json, 106-RED-EVIDENCE.md exist; commits 95c1f62a and 52b3600d are ancestors of HEAD; `git diff 23ed00a1 -- packages` is empty.
