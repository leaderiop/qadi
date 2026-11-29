---
phase: QD-106-audit-staging-has-its-own-breaker
plan: 13
subsystem: audit
tags: [gap-closure, red, regression, commit-breaker]
requires: ["106-12"]
provides:
  - "a default-threshold hung-commit regression that fails by assertion on the reviewed source"
  - "106-RED-EVIDENCE.md `## RED (the default failureThreshold)`"
affects: ["106-14"]
key-files:
  created: []
  modified:
    - packages/audit/test/AuditSinkDeadline.test.ts
    - .planning/phases/QD-106-audit-staging-has-its-own-breaker/106-RED-EVIDENCE.md
key-decisions:
  - "The regression uses default options (threshold 5, reset 30 s, deadline 5 s) and reads only outcomes, call counts and `settledWithoutTheClock`, so it needs no edit after the fix and names no new metric export."
status: complete
requirements-completed: [STAGE-01, AX-06]
plan_head_before: 2840be62aed7418c6d38071fc9dae27f17e4fb1c
plan_head_after: 921f3ed74607fe0c54dae6b1842b53d8279ab8e0
commits: 1
duration: 10min
completed: 2026-11-29
actuals:
  tokens: 3000
  tasks: 1
  commits: 1
---

# Phase 106 Plan 13: A hung commit at the default threshold, RED Summary

One regression added to `AuditSinkDeadline.test.ts` shows that at the default `failureThreshold` a hung staging `commit` holds every record for the deadline, and it fails by assertion on the unchanged source.

## Commit

- `921f3ed7` `test(106-13): a hung commit at the default threshold holds every record`: the test and the RED evidence section.

## Result

- Test: `a hung commit at the default failureThreshold: once the commit breaker is open, later records settle without waiting on commit`, in the describe `a record does not wait on a staging store its breaker has shed (ADR-QD-219)`, directly after the existing hung-commit test.
- Check line (verbatim): `red 1 outside 0 unloaded 0 by-assertion 1 passed 824`
- First failure line: `AssertionError: the record waited on the staging store: expected false to be true`
- `git status --porcelain -- packages/audit/src` was empty for the run; `git diff $GAP_BASE -- packages/audit/src` is empty after the commit; no line was removed from the test file; no forbidden id token in added lines under `packages/audit`.
- `pnpm typecheck` and `pnpm lint` (house-style: 656 files clean) pass.

## Deviations from Plan

None - plan executed exactly as written. One process slip: the pre-commit root-pin guard was mistyped (path error, exit 127) on the commit call, so the commit ran without it; the guard was run correctly right after (exit 0), HEAD and the tree were as expected, and nothing outside the two named paths was staged.

## Known Stubs

None.

## Self-Check: PASSED

- `packages/audit/test/AuditSinkDeadline.test.ts` and `106-RED-EVIDENCE.md` exist and contain the new test and section.
- Commit `921f3ed7` is an ancestor of HEAD.
