---
phase: QD-110-one-guarded-store-call-for-the-audit-sink
plan: 02
subsystem: testing
tags: [characterisation, audit, circuit-breaker, store-call, effect]

requires:
  - phase: QD-110-one-guarded-store-call-for-the-audit-sink
    provides: "plan 01: the base records and the phase base 49e3c804"
provides:
  - "StoreCallOutcomes.characterisation.test.ts: 30 sink-level rows (21 outcome matrix, 9 probe-bound) green on the unchanged sink"
  - "the discrimination record of three scratch sinks in 110-RED-EVIDENCE.md"
affects: [QD-110 plans 03-12]

phase_base: 49e3c804865485ed199321b06aba880ffc36fc5b
plan_head_before: cab0e590c4e47f43b438360e1722fedf2ce3ed7d
plan_head_after: 49f0ca9ec184f7593d16c7ae11f14c5ae16ac729

actuals:
  tokens: 22000
  tasks: 2
  commits: 2

tech-stack:
  added: []
  patterns:
    - "one adapter (`sceneOf`) returns `{ outcomes, opened, calls }` per row under `isolatedMetrics`; every row states its literal table"

key-files:
  created:
    - packages/audit/test/StoreCallOutcomes.characterisation.test.ts
  modified:
    - .planning/phases/QD-110-one-guarded-store-call-for-the-audit-sink/110-RED-EVIDENCE.md

key-decisions:
  - "Scratch (a) was run twice: the plain move of the write's bound outside `attempt` makes `record` fail with the timeout's `AuditWriteError`, which is not an assertion failure, so the counted variant folds that timeout into a failed exit and fails the write-deadline row on an `AssertionError`. Both are recorded."

requirements-completed: [SCALL-01, WX-06]

duration: 25min
completed: 2026-12-02
status: complete
---

# Phase 110 Plan 02: The store-call characterisation Summary

**A 30-row sink-level characterisation of what write, stage and commit answer (outcome, opened breaker, call counts) and of the half-open probe's bound, green on the unchanged sink and shown to fail against three scratch sinks.**

phase_base: 49e3c804865485ed199321b06aba880ffc36fc5b

## Accomplishments

- `StoreCallOutcomes.characterisation.test.ts` drives only `AuditDecisionSinkLive` through `AuditTrailPortTest` and `AuditStagingPortTest` scripted by `AuditPortReply`. Per call kind it holds seven matrix rows (shed, deadline, Fail, Die, self-Interrupt, ok, caller interruption), each a literal `{ outcomes, opened, calls }` read under `isolatedMetrics`: 21 rows. Nine probe-bound rows follow: kept one deadline, not aged out before one deadline, and no deadline, each per call kind.
- Base run on the unchanged sink: 30 passed, 0 failed. No forecast miss: every `outcomes`, `opened` and `calls` literal equals the plan's table, and no literal was edited after its first run.
- Discrimination, all `AssertionError`s inside the named rows (details in `110-RED-EVIDENCE.md`):
  - (a) the write's deadline wrapping the attempt: the write-deadline row and the write not-aged row fail (2);
  - (b) the bound doubled: exactly the three kept-one-deadline rows fail (3);
  - (c) a zero bound: the three not-aged rows and the three no-deadline rows fail (6).
- No file under `packages/audit/src` differs from the phase base; every scratch was undone with `git checkout --` of the one file.

## Task Commits

1. Task 1: `9c9512a0` test(110-02): pin every audit store call's outcomes and its probe's bound
2. Task 2: `49f0ca9e` docs(110-02): record the store-call characterisation's discrimination

## Deviations from Plan

None in the rules' sense. One execution note: the plan's scratch (a) as first made ("wrap the admitted attempt in the bound") failed three rows, but on an escaped `AuditWriteError`, not an assertion. Under the plan checker's note that failure does not count, so scratch (a) was redone with the timeout folded into a failed exit and now fails the write-deadline row on an `AssertionError`. Both tries are in the evidence.

The `ps` check printed vitest processes under `.../Perso/awthaq` only; these do not count.

## Known Stubs

None.

## Threat Flags

None.

## Self-Check: PASSED

- `packages/audit/test/StoreCallOutcomes.characterisation.test.ts` and `110-RED-EVIDENCE.md` (one `## Plan 02: the store-call characterisation` section) found.
- Commits 9c9512a0 and 49f0ca9e are ancestors of HEAD; each carries one Co-Authored-By trailer.
- `tsc -p tsconfig.test.json --noEmit` exit 0; `node scripts/check-house-style.mjs` exit 0; the new file has 0 hand-built audit port layers or errors and 0 plan, requirement or D-number tokens.
