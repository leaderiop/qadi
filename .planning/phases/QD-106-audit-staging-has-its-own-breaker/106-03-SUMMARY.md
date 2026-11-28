---
phase: QD-106-audit-staging-has-its-own-breaker
plan: 03
subsystem: spec
tags: [adr, spec, staging, breaker]
requires: ["106-01"]
provides:
  - "ADR-QD-219, audit staging runs under its own breaker, written before any source change"
  - "ADR-QD-056, 126, 158 and 161 amended; CCR-QD-499 opened"
affects: [106-04, 106-05, 106-06, 106-07, 106-08, 106-09, 106-11]
key-files:
  created:
    - spec/decisions/219-audit-staging-runs-under-its-own-breaker.md
  modified:
    - spec/decisions/index.yaml
    - spec/traceability.md
    - spec/README.md
    - spec/decisions/158-the-breakers-rules-are-one-transition-function.md
    - spec/decisions/056-audit-companion-package.md
    - spec/decisions/126-an-audit-store-call-has-a-deadline.md
    - spec/decisions/161-audit-reports-cores-refusal-and-decides-lost-once.md
key-decisions:
  - "The ADR states thirteen numbered decisions; the two owner-approved sink-test amendments and the deleted probeBoundOf row are item 13, each its own bullet with its reason."
requirements-completed: [STAGE-04, AX-02, AX-03]
status: complete
phase_base: 23ed00a1242b2e55c1aa18e98a27114780242363
plan_head_before: 04a47940f2df2ad84bba2d5fd0ffd49231cee901
plan_head_after: ff125d4d8b3335f2affecff89df7bae7a937f636
commits: 2
duration: 12min
completed: 2026-11-28
actuals:
  tokens: 12000
  tasks: 2
  commits: 2
---

# Phase 106 Plan 03: The staging breaker's design Summary

ADR-QD-219 written before any code: staging runs under a second instance of the one breaker, outside the trail permit, each permit one store call, with its own transitions metric and closed shed variants; four ADRs amended by appended sections, and CCR-QD-499 opened.

## Commits

- `a0f11ae6` `docs(106-03): ADR-QD-219, audit staging runs under its own breaker`: the ADR (Context, Decision items 1 to 13, Alternatives rejected, Effect modules checked, Consequences, Related), its `index.yaml` entry, its `traceability.md` row (after ADR-QD-217's, in the ADR block) and the `spec/README.md` row `CCR-QD-499`, opened.
- `ff125d4d` `docs(106-03): amend ADR-QD-158, 056, 126 and 161 for the staging breaker`: one appended `## Amendment (2026-11-28, ADR-QD-219, CCR-QD-499)` each and a Status suffix `; amended 2026-11-28 (ADR-QD-219)`; the only removed lines in the diff are the Revision, Change History and Status rows.

## Ids

A is ADR-QD-219, C is CCR-QD-499 (from `106-01-SUMMARY.md`); the file number is the expected 219.

## Revisions reached

| Document | Revision |
| -------- | -------- |
| `spec/decisions/219-audit-staging-runs-under-its-own-breaker.md` | 1.0 |
| `spec/traceability.md` | 1.358 -> 1.359 |
| `spec/README.md` | 1.445 -> 1.446 |
| `spec/decisions/158-the-breakers-rules-are-one-transition-function.md` | 1.7 -> 1.8 |
| `spec/decisions/056-audit-companion-package.md` | 1.19 -> 1.20 |
| `spec/decisions/126-an-audit-store-call-has-a-deadline.md` | 1.1 -> 1.2 |
| `spec/decisions/161-audit-reports-cores-refusal-and-decides-lost-once.md` | 1.6 -> 1.7 |

The CCR row lists README 1.446, ADR 1.0, `index.yaml` and traceability 1.359. Plan 106-09 adds the four amended ADRs' revisions above (158 at 1.8, 056 at 1.20, 126 at 1.2, 161 at 1.7) to the row's document list, as the plan says.

## Effect citations, as grep printed them (`node_modules/effect/src`)

`Effect.ts:2789` transposeOption, `Effect.ts:12714` serviceOption, `Effect.ts:9148` timeoutOrElse, `Effect.ts:13740` acquireUseRelease, `Effect.ts:3916` exit, `Option.ts:418` match, `Exit.ts:435` isFailure, `Metric.ts:2592` frequency, `Metric.ts:328` Frequency, `Metric.ts:3117` update, `Latch.ts:200` make, `Latch.ts:54` the `Latch` interface. Not used: `Semaphore.ts:120` `withPermitsIfAvailable` (no Open state, the bulkhead alternative) and `Deferred.ts:178` `Deferred.make` (carries a value nobody needs; `Latch` is the gate a test both awaits and opens).

## Verification

`pnpm spec:verify:strict` PASS 21 FAIL 0 SKIP 0, `node scripts/spec-revise.mjs --check` exit 0, `pnpm spec:examples` 125 blocks compile; the ADR's required-name check printed no `missing:` line; the removed-lines diff gate on the amendment commit counts 0; no id of the planning layer (decision, requirement, plan or phase number) is in any added spec line other than the carried-over history of the existing header rows.

## Owner-approved test amendments, recorded in the ADR (item 13)

The live-probe regression keeps its title and claim and uses `AuditPortReply.Held` on the trail write; the two-deadline test becomes a one-deadline test; the `probeBoundOf` table row is deleted with the function. Plan 106-07's SUMMARY repeats them.

## Deviations from Plan

None - plan executed exactly as written.

The ADR's Effect table cites `Semaphore.ts:120`, the interface member the plan names, though grep also finds the exported function at `Semaphore.ts:655`.

No test expectation moved. No source file changed. No requirement ticked (left for the orchestrator). The ADR's Related list adds ADR-QD-099, INV-QD-052 and INV-QD-335, which the plan did not name.

## Known Stubs

None.

## Threat Flags

None.

## Self-Check: PASSED

`spec/decisions/219-audit-staging-runs-under-its-own-breaker.md` exists; commits `a0f11ae6` and `ff125d4d` are ancestors of HEAD.
