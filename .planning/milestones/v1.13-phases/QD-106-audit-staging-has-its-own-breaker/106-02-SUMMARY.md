---
phase: QD-106-audit-staging-has-its-own-breaker
plan: 02
subsystem: audit
tags: [regression, red, staging, breaker]
requires: ["106-01"]
provides:
  - "two RED regressions (stage leg, commit leg) in AuditSinkDeadline.test.ts"
  - "106-RED-EVIDENCE.md ## RED"
affects: [106-07]
key-files:
  created: []
  modified:
    - packages/audit/test/AuditSinkDeadline.test.ts
    - .planning/phases/QD-106-audit-staging-has-its-own-breaker/106-RED-EVIDENCE.md
key-decisions:
  - "The regressions settle-check through fiber.pollUnsafe() after ten yields with the clock still, so a hung store fails by assertion and never by a vitest timeout."
requirements-completed: [STAGE-01, AX-06, AX-08]
status: complete
phase_base: 23ed00a1242b2e55c1aa18e98a27114780242363
plan_head_before: 674f3b914a8275d6f6b53a84f6b86d02b0fe929e
plan_head_after: 0baaee65d865f51a9d39cd652af19afa338745cb
commits: 2
duration: 8min
completed: 2026-11-28
actuals:
  tokens: 3500
  tasks: 2
  commits: 2
---

# Phase 106 Plan 02: The staging regressions Summary

Two RED regressions on the unchanged source: a record with the trail breaker open waits on a hung `stage`, and a record after a healthy write waits on a hung `commit`; both fail by the assertion `the record waited on the staging store`.

## Commits

- `9685e3ec` `test(106-02): a record waits on a hung staging store whatever its breakers say`: the describe `a record does not wait on a staging store its breaker has shed (ADR-QD-219)` with the file-local `settledWithoutTheClock` and two `it.effect` rows; 53 lines added, none removed, no source file touched.
- `0baaee65` `docs(106-02): record the staging regressions red on the base`: `## RED` in `106-RED-EVIDENCE.md`.

## RED check (Task 2)

`pnpm vitest run packages/audit --reporter=json --outputFile=reports/106-red.json < /dev/null` (exit 1), then the plan's check printed:

`red 2 by-assertion 2 outside 0 unloaded 0 passed 760`

Both failures are `AssertionError: the record waited on the staging store: expected false to be true`, in the new describe. `pnpm typecheck` exits 0 with the new tests.

## Deviations from Plan

None - plan executed exactly as written. No existing test expectation moved; no line of the file was removed. `reports/106-red.json` is an untracked scratch report and was not staged.

## Known Stubs

None.

## Threat Flags

None.

## Self-Check: PASSED

- Acceptance criteria re-run: title count 1, assertion message count 2 in the test file, `pollUnsafe()` count 1, removed lines 0, no id leak (decision, requirement, plan or phase) in added lines, `git diff 23ed00a1 -- packages/audit/src` empty; `## RED` count 1 and the assertion message appears twice in the evidence file.
- Commits 9685e3ec and 0baaee65 are ancestors of HEAD.
