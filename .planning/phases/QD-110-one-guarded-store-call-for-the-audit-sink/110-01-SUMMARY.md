---
phase: QD-110-one-guarded-store-call-for-the-audit-sink
plan: 01
subsystem: testing
tags: [stryker, vitest-coverage, surface-diff, audit, baseline]

requires:
  - phase: QD-109-the-gates-feed-alone-owns-what-has-been-asked
    provides: the 109-mutation.mjs scorer this one is copied from
provides:
  - "110-mutation.mjs: record base|close, compare (RENAMED credit), fresh, coverage base|close|compare over the sink, the breaker and the new guarded call"
  - "the mutation, coverage and surface bases and the base suites, all at phase_base"
affects: [QD-110 plans 02-12]

phase_base: 49e3c804865485ed199321b06aba880ffc36fc5b
plan_head_before: 49e3c804865485ed199321b06aba880ffc36fc5b
plan_head_after: 22a4fb9ca8d9d745f7d430d999bff57936a40197

actuals:
  tokens: 26000
  tasks: 2
  commits: 2

tech-stack:
  added: []
  patterns:
    - "RENAMED map crediting a new module against its source's base score (from the 94 scorer)"

key-files:
  created:
    - .planning/phases/QD-110-one-guarded-store-call-for-the-audit-sink/110-mutation.mjs
    - .planning/phases/QD-110-one-guarded-store-call-for-the-audit-sink/110-mutation-base.json
    - .planning/phases/QD-110-one-guarded-store-call-for-the-audit-sink/110-coverage-base.json
    - .planning/phases/QD-110-one-guarded-store-call-for-the-audit-sink/110-surface-base.json
    - .planning/phases/QD-110-one-guarded-store-call-for-the-audit-sink/110-RED-EVIDENCE.md
  modified: []

key-decisions:
  - "The base and close Stryker runs use one invocation line naming all three files; Stryker 10.1.1 only warns for the not-yet-existing GuardedStoreCall.ts, so no glob fallback was needed."
  - "compare judges a RENAMED close file against the summed detected/valid of its sources, by the two-decimal score; a tie passes, only a strictly lower score fails."

requirements-completed: [WX-05, WX-06, WX-07]

duration: 12min
completed: 2026-12-02
status: complete
---

# Phase 110 Plan 01: Instruments Summary

**One-group mutation and coverage scorer with a RENAMED credit, and the mutation, coverage, surface and base-suite records fixed at phase_base before any packages/ change.**

phase_base: 49e3c804865485ed199321b06aba880ffc36fc5b

## Accomplishments

- `110-mutation.mjs` copies 109's `measure`, score formula, dirty-tree guard, `record`, `compare`, `fresh`, equivalent record and coverage pair. It adds `BASE_ABSENT` (GuardedStoreCall.ts is written `{ absent: true }` at the base, and refused if the base report has it), `RENAMED` (GuardedStoreCall.ts judged against the sink's base), `FRESH_REQUIRED` (all three), and a coverage floor of 90 on every measure of each file and of the total.
- Base scores, Stryker run alone on the unchanged tree (final 94.37, exit 0): `AuditDecisionSinkLive.ts` **100**, `CircuitBreaker.ts` **92.21** (12 open), `GuardedStoreCall.ts` absent. These equal the figures ADR-QD-219 closed with.
- Base coverage (37 files, 852 tests): the sink 100/100/100/100, the breaker 100/100/100/100, audit total 100/100/100/100 (lines/branches/functions/statements).
- Surface base: 954 exports over 10 entries.
- Base suites green: audit project 852 passed, `pnpm test:tstyche` 508 passed (2 skipped, pre-existing), `pnpm test:bdd` 570 passed, `pnpm typecheck` exit 0. The nine audit test files' counts and the 24 `AuditSinkDeadline.test.ts` titles (13 move under OA-2, 11 stay) are in `110-RED-EVIDENCE.md`.

## Task Commits

1. Task 1: `727c70d7` docs(110-01): record the mutation base
2. Task 2: `22a4fb9c` docs(110-01): record the coverage and surface bases and the base suites

## Deviations from Plan

None - the plan was executed as written. `git diff --stat 49e3c804..HEAD -- packages` is empty.

Notes: the `ps` check printed another project's vitest processes (under `.../Perso/awthaq`) during the surface and suite runs; these do not count per the owner rules. `110-mutation.mjs coverage base` was not given `110-mutation-equivalent.json` (optional, none exists yet).

## Known Stubs

None.

## Threat Flags

None.

## Self-Check: PASSED

- 110-mutation.mjs, 110-mutation-base.json, 110-coverage-base.json, 110-surface-base.json, 110-RED-EVIDENCE.md found.
- Commits 727c70d7 and 22a4fb9c are ancestors of HEAD; each carries one Co-Authored-By trailer.
