---
phase: QD-107-decodedecisionstream-buffers-with-a-bound
plan: 01
subsystem: testing
tags: [mutation, stryker, spec-ids, baseline]

requires:
  - phase: QD-106-audit-staging-has-its-own-breaker
    provides: the 106-mutation.mjs scorer this one is copied from
provides:
  - reserved spec ids for the phase (ADR, INV, CCR)
  - two-group mutation scorer with an argued equivalent-mutant record
  - mutation base of DecisionStream.ts and Source.ts at phase_base
  - green base suites recorded in 107-RED-EVIDENCE.md
affects: [107-02, 107-03, 107-04, 107-10, 107-11]

actuals:
  tokens: 6000
  tasks: 2
  commits: 2

plan_head_before: 329d3a4245e6a60024f23e71485387810485706b
plan_head_after: 380684de9a86b5f82312bebfb8bd7a27cbcb2fdb
phase_base: 329d3a4245e6a60024f23e71485387810485706b
ids: ADR-QD-220, INV-QD-449, CCR-QD-500

tech-stack:
  added: []
  patterns: ["one scorer group per Stryker config, each group reading its own report"]

key-files:
  created:
    - .planning/phases/QD-107-decodedecisionstream-buffers-with-a-bound/107-mutation.mjs
    - .planning/phases/QD-107-decodedecisionstream-buffers-with-a-bound/107-mutation-base.json
    - .planning/phases/QD-107-decodedecisionstream-buffers-with-a-bound/107-RED-EVIDENCE.md
  modified: []

key-decisions:
  - "Ids were reserved once each with scripts/next-id.mjs: ADR-QD-220, INV-QD-449, CCR-QD-500 (the ADR file is spec/decisions/220-a-decision-stream-reader-bounds-its-live-half-never-its-prelude.md, as expected)"
  - "Mutation base: DecisionStream.ts 97.22 (2 open mutants), Source.ts 100 (0 open)"

requirements-completed: []

duration: 15min
completed: 2026-11-29
status: complete
---

# Phase 107 Plan 01: Instruments Summary

**The phase's ids, two-group mutation base and green base suites are fixed before any packages/* edit.**

phase_base: 329d3a4245e6a60024f23e71485387810485706b
ids: ADR-QD-220, INV-QD-449, CCR-QD-500

## Mutation base

| File | Score | Open mutants |
| ---- | ----- | ------------ |
| `packages/core/src/DecisionStream.ts` | 97.22 | 2 (70 killed) |
| `packages/devtools/src/model/Source.ts` | 100 | 0 (80 killed) |

Both Stryker runs used the invocations in `107-mutation.mjs`'s header, one after the other, on a clean `packages` tree with no other vitest or Stryker process. Both exited 0.

## Base suites (details in 107-RED-EVIDENCE.md)

- `pnpm vitest run packages/core packages/devtools`: 200 files, 5574 tests, 0 failed. `DecisionStream.test.ts` 22 passing, `Source.test.ts` 45 passing.
- `pnpm test:tstyche`, `pnpm test:bdd`, `pnpm typecheck`: exit 0.

## Scorer

`107-mutation.mjs` keeps `measure`, the score formula, the dirty-tree guard and `compare` from the audit-phase scorer. It adds two groups (core and devtools, each reading its own report), `FRESH_REQUIRED` as both files, and `fresh` reading an optional `107-mutation-equivalent.json`. An entry with an empty argument or one matching no open mutant fails `fresh`.

## Deviations from Plan

None - plan executed exactly as written.

## Known Stubs

None.

## Self-Check: PASSED

- Created files exist: `107-mutation.mjs`, `107-mutation-base.json`, `107-RED-EVIDENCE.md`.
- Commits exist: record-base commit and the base-suites commit, both ancestors of HEAD; `git diff 329d3a42 -- packages` is empty.
