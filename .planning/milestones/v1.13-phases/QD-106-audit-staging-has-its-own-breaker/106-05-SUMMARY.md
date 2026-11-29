---
phase: QD-106-audit-staging-has-its-own-breaker
plan: 05
subsystem: audit
tags: [outcome-model, shed, staging-labels, counters]
requires: ["106-02", "106-03"]
provides:
  - "WrittenStaging = NotWired | StageFailed | StageShed | Committed | CommitFailed | CommitShed; UnwrittenStaging = NotWired | Staged | StageFailed | StageShed"
  - "LostWord shed, StagingLabel stage_shed and commit_shed, LOST_CLAUSE.shed, COMMIT_SHED, the matching counters"
affects: [106-06, 106-07, 106-08]
key-files:
  modified:
    - packages/audit/src/AuditWriteOutcome.ts
    - packages/audit/src/UnwrittenRow.ts
    - packages/audit/src/AuditWriteReport.ts
    - packages/audit/test/AuditWriteOutcome.test.ts
    - packages/audit/test/driveExit.ts
    - packages/audit/test/UnwrittenRow.test.ts
    - packages/audit/test/UnwrittenRow.tst.ts
    - packages/audit/test/AuditWriteExits.test.ts
key-decisions:
  - "Both staging unions are written in full, never widened by appending to an old one."
requirements-completed: [STAGE-03, AX-04]
status: complete
plan_head_before: 414750ba4164112227d918af6267cc8f81c7cefe
plan_head_after: 343e0f9bd4595f8c1dfebd4bb78be2d0ef26fd0e
commits: 2
duration: 12min
completed: 2026-11-28
actuals:
  tokens: 9000
  tasks: 2
  commits: 2
---

# Phase 106 Plan 05: The shed words Summary

The outcome model now has its shed variants and every word a host matches on (`stage_shed`, `commit_shed`, lost `shed`, the `staging breaker open` clause and the commit-shed warn line), each leaf pinned by a row; nothing produces them yet.

## Commits

- `07698c79` `feat(106-05): the staging unions gain their shed variants and words`: the full unions, `LostWord`, the `StageShed` row, `StagingLabel`, `LOST_CLAUSE.shed`, `COMMIT_SHED`, the three staging projections, `STAGING_COUNTERS` and `LOST_COUNTERS` rows, the four new `ROWS`, and `driveExit.ts`'s counters.
- `343e0f9b` `test(106-05): the row table and the exits list name the shed words`: the `StageShed` row test, the four-variant type pin, the lost-words pin, and the exits label loop.

## Moved assertions (all class (b), the union gained variants)

1. `packages/audit/test/AuditWriteOutcome.test.ts:31`, doc comment. Before: `the eleven rows`. After: `the fifteen rows`.
2. `AuditWriteOutcome.test.ts:229`, describe. Before: `AuditWriteOutcome — the eleven leaves`. After: `AuditWriteOutcome — the fifteen leaves`.
3. `AuditWriteOutcome.test.ts:230-232`, test. Before: `covers exactly eleven distinct leaves`, `ROWS.length` 11 and the path set size 11. After: `covers exactly fifteen distinct leaves`, both 15.
4. `packages/audit/test/UnwrittenRow.tst.ts:2,4,19`, doc lines and test. Before: `exactly the three staging variants`, `A fourth variant`, `a fourth variant is refused`. After: `four`, `A fifth variant`, `a fifth variant is refused`. The line carrying `ARCH-95, ADR-QD-161` is unchanged.

No other existing assertion moved. Additions (not moves): four `ROWS` entries, `StageShed: lost, named shed`, `the lost words are exactly not_wired, failed and shed`, a `StageShed` member of `UnwrittenRow.test.ts`'s `stagings` table (so the agreement loops cover it), the two words in `AuditWriteExits.test.ts`'s `STAGING_LABELS` (leaf count there stays 11 for plan 106-08).

## Verification

- `pnpm typecheck`, `pnpm lint` (house-style clean), `pnpm test:tstyche` pass.
- `AuditWriteOutcome.test.ts`: 12 shed-titled tests pass, none fail.
- `pnpm vitest run packages/audit`: 778 pass, exactly the two staging regressions red, none outside them, no unloaded file.
- Acceptance greps: union variants 3, `LostWord` 1, `LOST_CLAUSE.shed` 1, `COMMIT_SHED` 1; the only removed quoted line in `AuditWriteReport.ts` against the phase base is the `StagingLabel` union; no plan, phase or decision id in added lines.

## Deviations from Plan

None - plan executed exactly as written.

## Known Stubs

None.

## Self-Check: PASSED

Both commits exist on `audit-fixes`; all eight modified files are present.
