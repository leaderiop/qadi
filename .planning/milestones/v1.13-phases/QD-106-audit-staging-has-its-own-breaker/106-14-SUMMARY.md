---
phase: QD-106-audit-staging-has-its-own-breaker
plan: 14
subsystem: audit
tags: [gap-closure, circuit-breaker, staging, commit-breaker, metrics]
requires: ["106-13"]
provides:
  - "a stage breaker and a commit breaker beside the trail's, each with its own transitions metric"
  - "the commit runs after the trail permit is released; the outcome is emitted once, after the last step"
  - "106-RED-EVIDENCE.md `## Moved assertions (three breakers)`"
affects: ["106-15", "106-17", "106-18", "106-19", "106-20"]
tech-stack:
  added: []
  patterns: ["one breaker per kind of store call", "Effect.flatten of the trail permit's answer runs the rest of the record outside the permit"]
key-files:
  created: []
  modified:
    - packages/audit/src/CircuitBreaker.ts
    - packages/audit/src/AuditDecisionSinkLive.ts
    - packages/audit/src/AuditWriteReport.ts
    - packages/audit/test/AuditSinkDeadline.test.ts
    - packages/audit/test/Metrics.test.ts
    - packages/audit/test/CircuitBreakerTable.test.ts
    - packages/audit/test/AuditDecisionSinkLive.test.ts
    - spec/behaviors/25-inspection.md
    - .planning/phases/QD-106-audit-staging-has-its-own-breaker/106-RED-EVIDENCE.md
key-decisions:
  - "Staging gets two breakers built with `Effect.all`, only when the port is wired; `stage` and `commit` each take a permit from their own, so a stage's success cannot reset the commit's failure count."
  - "`attemptWrite` answers the rest of the record as an effect and `record` runs it with `Effect.flatten` once `trailBreaker.withPermit` has returned, so the commit never runs inside the trail permit."
  - "`LOST_CLAUSE.shed` is `stage breaker open`; the commit-shed line says `because the commit breaker is open`."
status: complete
requirements-completed: []
plan_head_before: 14c3e188c523b5293c80e2c0a4f953045ad0a207
plan_head_after: 80a29fb1f748a075cbe975c59560395fb844a447
commits: 2
duration: 20min
completed: 2026-11-29
actuals:
  tokens: 9300
  tasks: 3
  commits: 2
---

# Phase 106 Plan 14: Stage and commit each under a breaker of their own Summary

A hung staging commit now opens a commit breaker no stage can reset, and the commit runs after the trail permit is released, so later records shed it instead of waiting the deadline at any threshold.

## Commits

- `668ca1b3` `fix(106-14): stage and commit each run under a breaker of their own, the commit after the trail permit` (Task 1, the tracer).
- `80a29fb1` `test(106-14): every audit test loads against three breakers; the moved assertions listed` (Task 2).

## Result

- `CircuitBreaker.ts`: `stagingBreakerTransitionsTotal` is gone; `stageBreakerTransitionsTotal` (`qadi_audit_stage_circuit_breaker_transitions_total`) and `commitBreakerTransitionsTotal` (`qadi_audit_commit_circuit_breaker_transitions_total`) sit after `trailBreakerTransitionsTotal`, whose id and description are unchanged. Only declarations and doc lines moved; the transition function, `withPermit` and `admit` are untouched. `SinkOptionChecks.ts` and `index.ts` are unchanged.
- `AuditDecisionSinkLive.ts`: `GuardedStaging` is `{ port, stageBreaker, commitBreaker }`; `commitEntry` takes the commit breaker's permit and `stageEntry` the stage breaker's; `attemptWrite` returns `Effect<Effect<AuditWriteOutcome>>` and `record` runs it through `Effect.flatten` outside the trail permit, then emits once. One `probeBound = storeCallTimeout` binding serves all three breakers. Option docs name `AuditWriteError` for the trail breaker and `AuditStagingError` for the stage and commit breakers (IN-01); `probeBound`'s doc says the sink passes its checked `storeCallTimeout` (IN-02).
- `AuditWriteReport.ts`: `LOST_CLAUSE.shed` is `stage breaker open`; the commit-shed line names the commit breaker; `stagingTotal` has a doc comment (stage and commit outcomes, shed ones included) and its description string is unchanged.
- `spec/behaviors/25-inspection.md`: the staging metric row is replaced by the stage and commit rows; revision 1.43 to 1.44 through `scripts/spec-revise.mjs`.
- Verification: the three regressions of `a record does not wait on a staging store its breaker has shed (ADR-QD-219)` pass (`regressions 3 named-and-passed 3`). `tsc -b packages/audit/tsconfig.src.json`, `pnpm lint` (house-style clean), `pnpm circular`, `spec-revise --check` and `pnpm typecheck` pass. Task 1's acceptance greps all return the stated values.

## The owner-approved move (D-19, 2026-11-29)

In `AuditSinkDeadline.test.ts`, exactly as approved: `a hung commit: once the staging breaker is open, a record settles without waiting on commit` is retitled `a hung commit: once the commit breaker is open, a record settles without waiting on commit`; its outcomes `["Written/CommitFailed", "Written/StageShed"]` become `["Written/CommitFailed", "Written/CommitShed"]`; its stage-call count 1 becomes 2. Its settled assertion, `trail.written()` 2 and commit calls 1 are unchanged, and its two comment lines now name the commit breaker. The stage-leg regression keeps its title, assertions and outcomes; only its comment's breaker name changed.

## Inventory of moved assertions

Run: 825 tests, 814 passed, 11 failed, 0 unloaded files. All 11 are class (b) design-forced; none is (c). Full table with before/after and the regression check: `106-RED-EVIDENCE.md` `## Moved assertions (three breakers)`.

| file:line | title | before | after | class |
| --------- | ----- | ------ | ----- | ----- |
| `AuditSinkDeadline.test.ts:326` | a commit past the deadline changes only the staging status and does not move the breaker | `["Written/CommitFailed", "Written/StageShed"]` | `["Written/CommitFailed", "Written/CommitShed"]` | (b) a commit breaker opens where the staging breaker did |
| `AuditWriteExits.test.ts:181` | wired, staging breaker opens while the write runs | `Written.CommitShed` | `Written.Committed` | (b) harness opens only the stage breaker |
| `AuditLostAgreement.test.ts:100` | Written.CommitShed: warns, durability Trail, no lost counter | `["Warn"]` | `[]` | (b) same harness scene |
| `AuditLostAgreement.test.ts:239` | written x commit shed: Written.CommitShed | `Written.CommitShed` | `Written.Committed` | (b) same harness scene |
| `AuditWriteOutput.test.ts:226` | Written.CommitShed: one warning, durable in the trail, staged and commit_shed, no lost counter | `Written.CommitShed` | `Written.Committed` | (b) same harness scene; its word pin (:195) is next |
| `AuditWriteOutput.test.ts:228` | WriteFailed.StageShed: one warning, Lost, lost.write_failed.shed | `... and staging breaker open` | `... and stage breaker open` | (b) the breaker's name in a word |
| `AuditWriteOutput.test.ts:228` | Skipped.StageShed: one warning, Lost, lost.skipped_open.shed | `... and staging breaker open` | `... and stage breaker open` | (b) the breaker's name in a word |
| `AuditWriteOutcome.test.ts:237` | Written, commit shed: its projection is exactly the documented report | `because the staging breaker is open` | `because the commit breaker is open` | (b) the breaker's name in a word |
| `AuditWriteOutcome.test.ts:237` | WriteFailed, stage shed: its projection is exactly the documented report | `... and staging breaker open` | `... and stage breaker open` | (b) the breaker's name in a word |
| `AuditWriteOutcome.test.ts:237` | Skipped, stage shed: its projection is exactly the documented report | `... and staging breaker open` | `... and stage breaker open` | (b) the breaker's name in a word |
| `Metrics.test.ts:129` | the staging breaker's transitions metric is declared once, with its own id | `qadi_audit_staging_circuit_breaker_transitions_total` | `qadi_audit_stage_circuit_breaker_transitions_total` | (b) the renamed export reads the stage metric |

Task 2 itself only swapped the identifier `stagingBreakerTransitionsTotal` for `stageBreakerTransitionsTotal` in `Metrics.test.ts`, `CircuitBreakerTable.test.ts` and `AuditDecisionSinkLive.test.ts`; no assertion, value, title or comment was edited, and the diff of that commit contains no other changed line. Plan 106-15 settles the eleven rows.

owner checkpoint: not triggered (no (c) row).

## Deviations from Plan

None - plan executed exactly as written. One process slip: on the Task 2 commit call a mistyped guard path ran in place of the root-pin guard (its error was discarded); the guard was run correctly immediately after (exit 0), HEAD and the tree were as expected, and only the four named paths were staged.

## Left for later plans (not touched here, outside this plan's files)

- `packages/audit/src/AuditWriteOutcome.ts` doc comments (lines 33, 39, 63) still say "the staging breaker was open" for `StageShed` and `CommitShed`.
- `packages/audit/README.md:109` still names `qadi_audit_staging_circuit_breaker_transitions_total`.
- `spec/invariants.md` and `spec/traceability.md` still name the old metric until plan 106-20 (the plan says so).

## Known Stubs

None.

## Threat Flags

None. The two new series carry only the breaker status words, the same closed set as the trail's (T-106-31, accepted).

## Self-Check: PASSED

- `packages/audit/src/AuditDecisionSinkLive.ts` contains `commitBreakerTransitionsTotal`; `packages/audit/src/CircuitBreaker.ts` contains `qadi_audit_commit_circuit_breaker_transitions_total`; `106-RED-EVIDENCE.md` contains `## Moved assertions (three breakers)`.
- Commits `668ca1b3` and `80a29fb1` are ancestors of HEAD.
