---
phase: QD-106-audit-staging-has-its-own-breaker
plan: 19
subsystem: docs
tags: [gap-closure, documentation, circuit-breaker, changeset]
requires: ["106-16"]
provides:
  - "the changeset, upgrade guide, audit README and capabilities page describe two staging breakers (stage, commit), their two metrics, `stage breaker open`, `CommitShed` and `HeldUninterruptibly`"
affects: ["106-20"]
tech-stack:
  added: []
  patterns: []
key-files:
  created: []
  modified:
    - .changeset/audit-staging-has-its-own-breaker.md
    - apps/website/src/content/docs/docs/reference/upgrading.md
    - packages/audit/README.md
    - apps/website/src/content/docs/docs/packages/audit/capabilities.md
key-decisions:
  - "The upgrade section heading and the changeset file name are kept, so no link moves."
status: complete
requirements-completed: []
plan_head_before: 0fcf9721
plan_head_after: ae39c39bcfbf62a5f393d92ee5a12b115bbe9959
commits: 2
duration: 8min
completed: 2026-11-29
actuals:
  tokens: 4000
  tasks: 2
  commits: 2
---

# Phase 106 Plan 19: Consumers are told two staging breakers Summary

The four consumer documents now name the stage and commit breakers, `qadi_audit_stage_circuit_breaker_transitions_total` and `qadi_audit_commit_circuit_breaker_transitions_total`, the `and stage breaker open` lost-entry clause, and `AuditPortReply.HeldUninterruptibly`, and no longer name the single staging breaker's metric.

## Tasks

| Task | Commit | What |
| ---- | ------ | ---- |
| 1 | 26469c01 | Changeset and the upgrade guide's 0.13 section: two breakers, a stage that succeeds never hides a failing commit, the two metrics, both held replies. |
| 2 | ae39c39b | README (including the line-109 metric) and capabilities page: the two warn lines end `and stage breaker open`, the breaker section names both breakers and metrics, the deadline paragraph says which breaker a late stage or commit counts toward, the doubles' reply list names `HeldUninterruptibly`. |

## Verification

- `pnpm spec:website-examples` (84 blocks) and `pnpm spec:examples` (125 blocks) compile.
- Task 1 node check: missing `0,0`, old id 0, plan/decision/requirement ids 0. Task 2 node check: `[0,2,1,0]` for both files.
- The old metric id remains only in ADR-QD-219 (spec history, already amended by plan 106-18).

## Deviations from Plan

None - the plan executed as written. No source, test or budget touched; no stubs.

## Self-Check: PASSED

Commits 26469c01 and ae39c39b are ancestors of HEAD; the four edited files exist.
