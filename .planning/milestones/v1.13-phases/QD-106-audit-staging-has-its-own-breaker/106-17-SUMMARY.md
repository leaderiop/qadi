---
phase: QD-106-audit-staging-has-its-own-breaker
plan: 17
subsystem: audit
tags: [gap-closure, circuit-breaker, tests, tracing]
requires: ["106-16"]
provides:
  - "the commit breaker held to the stage breaker's rules: count across stage successes, reset boundary, probe claim under interruption and concurrency"
  - "review finding WR-01 pinned: the three permit spans are siblings under the record span"
affects: ["106-18", "106-19", "106-20"]
tech-stack:
  added: []
  patterns: ["a commit probe script (commitProbeScript) mirrors the stage's probeScript"]
key-files:
  created: []
  modified:
    - packages/audit/test/AuditDecisionSinkLive.test.ts
key-decisions:
  - "Rows only: no existing test changed, no source touched, no budget moved."
status: complete
requirements-completed: []
plan_head_before: 687db4c7158faf3a33ddee56c9e236fd28eccd99
plan_head_after: ae38486b75298481bdbd9e58de7ff2ed953b7e34
commits: 3
duration: 10min
completed: 2026-11-29
actuals:
  tokens: 5000
  tasks: 3
  commits: 3
---

# Phase 106 Plan 17: The commit breaker's edges and the permit nesting Summary

Five rows in `packages/audit/test/AuditDecisionSinkLive.test.ts` hold the commit breaker to the stage breaker's rules at their boundaries and make WR-01's permit nesting an assertion.

## Tasks

| Task | Commit | What |
| ---- | ------ | ---- |
| 1 | d16f53ac | `the commit breaker opens at failureThreshold commit failures, a stage success between them resetting nothing`; `a record at the commit breaker's reset is its probe; one a millisecond before is shed` |
| 2 | 697cd02c | `commitProbeScript`; `interrupting a record while its commit is the commit probe releases the claim, and the next window's record is the probe`; `while one record's commit is the commit probe, a concurrent record's commit is shed` |
| 3 | ae38486b | `a record's commit takes its permit after the trail permit is released` (WR-01 pinned: three `qadi.audit.circuitBreaker.withPermit` spans, each a child of `qadi.audit.record`, via `collectingTracer`) |

## Verification

- `pnpm vitest run packages/audit`: 833 passed, 0 failed; the five new rows pass.
- `pnpm typecheck` and `pnpm lint` (house-style: 656 files clean) pass after each task.
- Acceptance greps: no hand-built port layer or port error added; no plan, decision or requirement id in the added lines.

## Deviations from Plan

None. `commitFails` already existed in the describe (added by an earlier plan), so Task 1 did not re-declare it.

## Not checked

The nesting row was not run against a source edit that puts the commit back inside the trail permit (the plan did not call for a discrimination run; this plan edits no source).

## Known Stubs

None.

## Self-Check: PASSED

Commits d16f53ac, 697cd02c, ae38486b exist; the one modified file exists.
