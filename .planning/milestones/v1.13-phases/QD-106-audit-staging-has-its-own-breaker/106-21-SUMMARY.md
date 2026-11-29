---
phase: QD-106-audit-staging-has-its-own-breaker
plan: 21
subsystem: audit
tags: [mutation, stryker, spec, ccr, gap-closure]
requires: ["106-19", "106-20"]
provides:
  - "106-mutation-close.json and 106-mutation-fresh.json re-taken after the three-breaker fix"
  - "CCR-QD-499 completed again; ADR-QD-219 consequences carry the re-taken scores"
affects: []
key-files:
  created: []
  modified:
    - .planning/phases/QD-106-audit-staging-has-its-own-breaker/106-mutation-close.json
    - .planning/phases/QD-106-audit-staging-has-its-own-breaker/106-mutation-fresh.json
    - spec/README.md
    - spec/decisions/219-audit-staging-runs-under-its-own-breaker.md
key-decisions:
  - "Task 2 skipped: compare and fresh exited 0 on the first re-taken close, so no killing row was needed."
requirements-completed: []
status: complete
plan_head_before: 1a746e3bd0a4ea0c52f9efd60ec134805bffa05e
plan_head_after: d5c11c9b9640cf3723708d57eb3646640510c76d
commits: 2
duration: 15min
completed: 2026-11-29
actuals:
  tokens: 7000
  tasks: 3
  commits: 2
---

# Phase 106 Plan 21: Re-take the mutation close after three breakers Summary

The seven audit files were re-measured with the base's invocation after the three-breaker fix: no file closes below its base, no mutant survives on an added line, and CCR-QD-499 and ADR-QD-219 carry the re-taken scores.

## Tasks

- Task 1: `e9c17580` `docs(106-21): re-take the mutation close after three breakers` (`106-mutation-close.json`, `106-mutation-fresh.json`).
- Task 2: skipped. `compare` and `fresh` exited 0 on the first run, so no open mutant needed a killing row, and no `test(106-21)` commit exists.
- Task 3: `d5c11c9b` `docs(106-21): complete CCR-QD-499 again with the re-taken close` (`spec/README.md` 1.450 to 1.451, ADR-QD-219 1.2 to 1.3).

## Mutation (Stryker alone, the header's line verbatim, exit 0, overall 96.31)

Precondition checked right before the run: `pgrep -f "vitest|stryker"` printed nothing, `packages` clean. The invocation is the header's line of `106-mutation.mjs` (no difference).

| File | Base (killed/survived/ignored) | First close (plan 106-11) | Re-taken close |
| ---- | ------------------------------ | ------------------------- | -------------- |
| `CircuitBreaker.ts` | 91.56 (141/13/55) | 91.56 (141/13/58) | 92.21 (142/12/61) |
| `AuditDecisionSinkLive.ts` | 100 (49/0/7) | 100 (60/0/7) | 100 (59/0/7) |
| `AuditWriteOutcome.ts` | 100 (2/0/6) | 100 (2/0/6) | 100 (2/0/6) |
| `UnwrittenRow.ts` | 100 (4/0/7) | 100 (5/0/8) | 100 (5/0/8) |
| `AuditWriteReport.ts` | 100 (84/0/84) | 100 (97/0/101) | 100 (97/0/101) |
| `AuditPortReply.ts` | 100 over no mutant | 100 over no mutant | 100 over no mutant |
| `AuditPortReplyInterpreter.ts` | 100 (6/0/8) | 100 (7/0/9) | 100 (8/0/10) |

`compare` exit 0 (every close at or above its base). The 12 survivors in `CircuitBreaker.ts` (for example line 605, the probe-failure condition) start on lines the base already held; none is on an added line.

`fresh` exit 0: 258 lines added since the base, 86 mutants on them, 55 killed, 31 ignored as static, 0 Survived, 0 NoCoverage. Per file: `CircuitBreaker.ts` 12 (3 killed, 9 ignored), `AuditDecisionSinkLive.ts` 38 (36/2), `UnwrittenRow.ts` 2 (1/1), `AuditWriteReport.ts` 30 (13/17), `AuditPortReplyInterpreter.ts` 4 (2/2), `AuditWriteOutcome.ts` and `AuditPortReply.ts` none (allowed). Each `FRESH_REQUIRED` file has a mutant. `close_head` is `1a746e3b`, after the gap base.

Killed-mutant to row map: no row was added; the rows that kill them are the phase's earlier plans' (the stage and commit breakers describe in `AuditDecisionSinkLive.test.ts`, the transitions-metric row in `CircuitBreakerTable.test.ts`, `BY_LEAF` in `AuditWriteOutput.test.ts`, the `Held` rows in `AuditPortReply.test.ts`).

Other checks: `106-mutation-base.json` has one commit; `stryker.audit.mjs` unchanged since the phase base; 0 `stryker disable`/`restore` lines added in `packages`.

## CCR row

CCR-QD-499 in `spec/README.md` is completed again in place: the revisions of the documents the gap closure moved (ADR-QD-219 at 1.3, the five ADR notes, `25-inspection.md`, `33-audit-pipeline.md`, invariants, traceability, overview, this row at 1.451), the changeset restated, the seven re-taken scores with 55 killed and 31 ignored on added lines, the owner approvals of 2026-11-28 and 2026-11-29, and "No owner checkpoint fired" (plans 106-14 and 106-16 recorded none). ADR-QD-219's `## Consequences` gained a dated `(2026-11-29, CCR-QD-499)` paragraph, lines added only.

Verification: `pnpm spec:verify:strict` PASS 21, FAIL 0; `spec-revise --check` exit 0; the ADR commit removes no line other than Revision and Change History.

## Deviations from Plan

**1. [Acceptance note] The README's id-free check finds 1 line.** `git diff -U0 "$C^..$C" -- spec | grep -E '^\+[^+]' | grep -cE '...D-NN|AX-0...'` prints 1, not 0, for the README commit. The match is the pre-existing text of the one-line Change History cell (`ARCH-20 D-20-b superseded`, `D-01 approved`), which `spec-revise.mjs` rewrites as a whole line when it prepends an entry. None of the text this plan wrote carries a decision, requirement, plan or phase id. The same artefact shows in earlier commits (`abd1df13` 1, `c8bf84d7` 2). Not fixed: rewriting those history entries would corrupt the record.

Otherwise none, the plan ran as written.

## Known Stubs

None.

## Self-Check: PASSED

- `106-mutation-close.json`, `106-mutation-fresh.json`: present, modified by `e9c17580`.
- `e9c17580` and `d5c11c9b`: ancestors of HEAD.
