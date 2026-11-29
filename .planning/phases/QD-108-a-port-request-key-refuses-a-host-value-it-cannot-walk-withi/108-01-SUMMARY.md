---
phase: QD-108-a-port-request-key-refuses-a-host-value-it-cannot-walk-withi
plan: 01
subsystem: testing
tags: [mutation, stryker, base-record, spec-ids]
requires: []
provides:
  - "ids reserved: ADR-QD-221, BEH-QD-847, INV-QD-450, CCR-QD-501"
  - "108-mutation.mjs: two-group scorer (record, compare, fresh) over six files"
  - "108-mutation-base.json: base scores of the six files at phase_base"
  - "108-RED-EVIDENCE.md: base suites green with counts"
affects: [108-02, 108-03, 108-04, 108-05, 108-11]
key-files:
  created:
    - .planning/phases/QD-108-a-port-request-key-refuses-a-host-value-it-cannot-walk-withi/108-mutation.mjs
    - .planning/phases/QD-108-a-port-request-key-refuses-a-host-value-it-cannot-walk-withi/108-mutation-base.json
    - .planning/phases/QD-108-a-port-request-key-refuses-a-host-value-it-cannot-walk-withi/108-RED-EVIDENCE.md
  modified: []
key-decisions:
  - "Ids taken exactly as scripts/next-id.mjs printed them; the new ADR file is spec/decisions/221-a-port-request-key-walks-under-a-budget.md"
requirements-completed: [AX-02, AX-05]
duration: 25 min
completed: 2026-11-29
status: complete
phase_base: f630e3a0aa935c66c837cbab521f73607286ea28
ids: ADR-QD-221, BEH-QD-847, INV-QD-450, CCR-QD-501
commits: 2
plan_head_before: f630e3a0aa935c66c837cbab521f73607286ea28
plan_head_after: 4b26c24ade3e81254d0b18661e3f11e449f826fb
actuals:
  tokens: 3100
  tasks: 2
  commits: 2
---

# Phase 108 Plan 01: Instruments Summary

The phase's ids are reserved, a two-group Stryker scorer exists, and the mutation base of the six touched files and the green base suites are recorded before any `packages/` edit.

phase_base: f630e3a0aa935c66c837cbab521f73607286ea28

ids: ADR-QD-221, BEH-QD-847, INV-QD-450, CCR-QD-501

Later plans call them A = 221, B = 847, I = 450, C = 501. The ADR number is 221, as the plan expected, so the new ADR's file is `spec/decisions/221-a-port-request-key-walks-under-a-budget.md`. `next-id.mjs` printed the bare numbers 221, 847, 450 and 501, one call per kind.

## Accomplishments

- Reserved the four ids (D-11), each called once.
- `108-mutation.mjs`: a copy of `107-mutation.mjs` with `measure`, the score formula, the dirty-tree guard, `compare`, `fresh` and the equivalent record unchanged. It has two groups, `core` (PortKey, PortDerivation, CustomPredicate, PortDescription, Question) and `devtools` (Capture). `FRESH_REQUIRED` is PortKey and PortDescription, `NO_MUTANT_OK` is empty, it reads `108-mutation-equivalent.json`, and its header carries both invocations and the note that the child-process abort tests report no coverage.
- Base measured on the unchanged tree, tree clean (`git status --porcelain -- packages` empty), no vitest or Stryker running, the two Stryker runs one after the other, both exit 0 with the report written.
- Base suites on the unchanged tree: vitest core and devtools 200 files, 5623 tests passed; tstyche 83 files, 454 passed, 2 skipped; BDD 34 files, 570 passed; typecheck exit 0.

## Base scores (phase_base f630e3a0)

| File | Killed | Timeout | Survived | NoCoverage | Score |
| ---- | ------ | ------- | -------- | ---------- | ----- |
| `packages/core/src/PortKey.ts` | 217 | 12 | 0 | 0 | 100 |
| `packages/core/src/PortDerivation.ts` | 47 | 0 | 0 | 0 | 100 |
| `packages/core/src/CustomPredicate.ts` | 33 | 0 | 0 | 0 | 100 |
| `packages/core/src/PortDescription.ts` | 16 | 0 | 0 | 0 | 100 |
| `packages/core/src/Question.ts` | 217 | 0 | 0 | 0 | 100 |
| `packages/devtools/src/model/Capture.ts` | 52 | 0 | 0 | 0 | 100 |

Passing counts of the seven suites the fix runs against: PortKey 63, PortConformance 111, Question 117, PortDescription 32, DecisionHistory 22, SignatureHistory 33, Capture 55 (in `108-RED-EVIDENCE.md`).

## Task Commits

1. Task 1: `8193ac65` docs(108-01): record the mutation base
2. Task 2: `4b26c24a` docs(108-01): the core and devtools suites pass on the base

## Deviations from Plan

None - plan executed exactly as written.

The same `--ignorePatterns .claude` flag as phase 107 is in both invocations, as the plan's commands carry it.

## Known Stubs

None.

## Threat Flags

None.

## Self-Check: PASSED

- `108-mutation.mjs`, `108-mutation-base.json` and `108-RED-EVIDENCE.md` exist.
- Commits `8193ac65` and `4b26c24a` are ancestors of HEAD.
- `git diff --stat f630e3a0..HEAD -- packages` is empty; the script exits 1 with the usage line when run with no command; `git show --stat` of the first commit names only the script and the record.
