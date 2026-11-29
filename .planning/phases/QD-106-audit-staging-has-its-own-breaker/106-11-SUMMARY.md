---
phase: QD-106-audit-staging-has-its-own-breaker
plan: 11
subsystem: audit
tags: [mutation, stryker, spec, ccr]
requires: ["106-08", "106-09", "106-10"]
provides:
  - "106-mutation-close.json and 106-mutation-fresh.json"
  - "CCR-QD-499 completed with the close; ADR-QD-219 consequences carry the dated scores"
affects: [106-12]
key-files:
  created:
    - .planning/phases/QD-106-audit-staging-has-its-own-breaker/106-mutation-close.json
    - .planning/phases/QD-106-audit-staging-has-its-own-breaker/106-mutation-fresh.json
  modified:
    - spec/README.md
    - spec/decisions/219-audit-staging-runs-under-its-own-breaker.md
key-decisions:
  - "Task 2 skipped: compare and fresh exited 0 on the first close, so no killing row was needed."
requirements-completed: [AX-05, AX-02]
status: complete
phase_base: 23ed00a1242b2e55c1aa18e98a27114780242363
plan_head_before: 1433f9077cad6ad94b3dba0c10a22a9dc6bc7550
plan_head_after: abd1df1337c5fdd8cb5a78ef45813c8f0f63984d
commits: 2
duration: 20min
completed: 2026-11-29
actuals:
  tokens: 6000
  tasks: 2
  commits: 2
---

# Phase 106 Plan 11: Measure the close and complete the change record Summary

The seven audit files were re-measured with the base's invocation: no file's mutation score fell, all 71 mutants on the 191 added lines are killed or ignored as static, and CCR-QD-499 and ADR-QD-219 now carry the scores.

## Commits

- `ed29e857` `docs(106-11): record the mutation close and the added lines`: `106-mutation-close.json`, `106-mutation-fresh.json`.
- `abd1df13` `docs(106-11): complete CCR-QD-499 with the close`: the CCR row completed (README 1.449), ADR-QD-219 at 1.1 with a dated close paragraph in `## Consequences`.

## Mutation (one invocation at base and close, Stryker alone, header's line verbatim, exit 0, overall 96.00)

| File | Base (killed/survived/ignored) | Close |
| ---- | ------------------------------ | ----- |
| `CircuitBreaker.ts` | 91.56 (141/13/55) | 91.56 (141/13/58) |
| `AuditDecisionSinkLive.ts` | 100 (49/0/7) | 100 (60/0/7) |
| `AuditWriteOutcome.ts` | 100 (2/0/6) | 100 (2/0/6) |
| `UnwrittenRow.ts` | 100 (4/0/7) | 100 (5/0/8) |
| `AuditWriteReport.ts` | 100 (84/0/84) | 100 (97/0/101) |
| `AuditPortReply.ts` | 100 over no mutant | 100 over no mutant |
| `AuditPortReplyInterpreter.ts` | 100 (6/0/8) | 100 (7/0/9) |

`compare` exit 0 (every close at its base score; `CircuitBreaker.ts`'s 13 survivors are the base's own, no new open mutant).

`fresh` exit 0: 191 added lines, 71 mutants on them, 44 killed, 27 ignored as static, 0 Survived, 0 NoCoverage. Per file: `CircuitBreaker.ts` 9 (3 killed, 6 ignored), `AuditDecisionSinkLive.ts` 28 (26/2), `UnwrittenRow.ts` 2 (1/1), `AuditWriteReport.ts` 30 (13/17), `AuditPortReplyInterpreter.ts` 2 (1/1), `AuditWriteOutcome.ts` and `AuditPortReply.ts` none (allowed). Each `FRESH_REQUIRED` file has at least one mutant.

Killed-mutant to row map: no test row was added, so none maps to a new row; the rows that kill them are the phase's earlier plans' (staging breaker describe in `AuditDecisionSinkLive.test.ts`, the transitions-metric row in `CircuitBreakerTable.test.ts`, `BY_LEAF` in `AuditWriteOutput.test.ts`, the `Held` row in `AuditPortReply.test.ts`).

## Owner-approved test changes recorded (2026-11-28)

The live-probe regression re-scripted through the held trail write, the claimed-window test now one deadline, the `probeBoundOf` row deleted; recorded in the CCR row. No owner checkpoint fired.

## Deviations from Plan

**Task 2 skipped** as the plan allows (compare and fresh passed on the first close).

**Acceptance grep for forbidden ids in `spec` added lines matches 2 pre-existing strings.** The plan's regex counts `+` lines of `git diff -U0 -- spec`; `spec-revise` rewrites the `Change History` line of `spec/README.md`, so that whole line shows as added, and it already carried `ARCH-20 D-20-b` and `D-01 approved` in older history entries. My added text carries none; those two older history strings are unchanged and the rule exempts change history.

Total deviations: 0 auto-fixed.

## Verification

- `compare` 0, `fresh` 0, base record committed once (1), `stryker.audit.mjs` unchanged, 0 `stryker disable`/`restore` in added package lines, close records 7 files.
- `pnpm spec:verify:strict`: 21 pass, 0 fail, 0 skip; `node scripts/spec-revise.mjs --check` 0.
- ADR commit removed no line other than the Document Control Revision and Change History rows (0).
- CCR-QD-499 row contains "completed" once.

## Known Stubs

None.

## Threat Flags

None.

## Self-Check: PASSED
