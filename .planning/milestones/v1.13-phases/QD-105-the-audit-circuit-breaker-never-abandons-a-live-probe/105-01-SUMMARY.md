---
phase: QD-105-the-audit-circuit-breaker-never-abandons-a-live-probe
plan: 01
subsystem: testing
tags: [mutation, stryker, vitest, audit, circuit-breaker]

requires: []
provides:
  - the phase's one reserved id (CCR)
  - the mutation base of CircuitBreaker.ts and AuditDecisionSinkLive.ts, taken on the untouched tree
  - the fresh command that holds the lines the phase adds to either file to no survivor
  - the audit suite and the typecheck recorded green on the base

affects: [105-02, 105-03, 105-04, 105-05, 105-06, 105-07, 105-08]

phase_base: 0cda2bd87fc55e4d95af4c13586f77f6644fce14
ids: CCR-QD-498

actuals:
  tokens: 9000
  tasks: 2
  commits: 2
plan_head_before: 0cda2bd87fc55e4d95af4c13586f77f6644fce14
plan_head_after: 2f575cb6df1be2f61aa5751e5720af7210cf87b9
commits: 2

tech-stack:
  added: []
  patterns: ["phase mutation scorer copied from the previous phase, with a fresh command that walks several files"]

key-files:
  created:
    - .planning/phases/QD-105-the-audit-circuit-breaker-never-abandons-a-live-probe/105-mutation.mjs
    - .planning/phases/QD-105-the-audit-circuit-breaker-never-abandons-a-live-probe/105-mutation-base.json
    - .planning/phases/QD-105-the-audit-circuit-breaker-never-abandons-a-live-probe/105-RED-EVIDENCE.md
  modified: []

key-decisions:
  - "One id reserved, CCR only (C = CCR-QD-498); no ADR (ADR-QD-158 is amended), no BEH or INV (the claimed-window rule is a requirement of BEH-QD-251 and a source sentence of INV-QD-052)."
  - "The scorer keeps measure, the score formula, the dirty-tree guard and compare verbatim from 104; fresh now loops over both files and fails on a file with no mutant on an added line."

requirements-completed: [AX-02, AX-05]

duration: 10min
completed: 2026-11-28
status: complete
---

# Phase 105 Plan 01: Instruments Summary

The phase's instruments are fixed before any `packages/*` edit: CCR-QD-498 is reserved, the mutation base of both touched audit files is recorded on the unchanged tree, and the audit suite and typecheck are recorded green on that base.

## Base mutation scores

Invocation: `pnpm exec stryker run stryker.audit.mjs --ignorePatterns .claude --mutate packages/audit/src/CircuitBreaker.ts,packages/audit/src/AuditDecisionSinkLive.ts < /dev/null`, alone, with `git status --porcelain -- packages` empty (exit 0, overall 89.19).

| File | Score | Open mutants |
| ---- | ----- | ------------ |
| `packages/audit/src/CircuitBreaker.ts` | 85.29 | 20 (116 killed, 20 survived) |
| `packages/audit/src/AuditDecisionSinkLive.ts` | 100 | 0 (49 killed) |

## Base suites

`pnpm vitest run packages/audit`: 37 files, 736 tests passed. `pnpm typecheck`: exit 0. Per-file counts are in `105-RED-EVIDENCE.md`.

## Commits

- 73dc3ea0 `docs(105-01): record the mutation base`
- 2f575cb6 `docs(105-01): the audit suite passes on the base`

## Deviations from Plan

None - plan executed exactly as written.

## Known Stubs

None.

## Self-Check: PASSED

Both commits are ancestors of HEAD; the three created files exist; `git diff 0cda2bd8..HEAD -- packages` is empty.
