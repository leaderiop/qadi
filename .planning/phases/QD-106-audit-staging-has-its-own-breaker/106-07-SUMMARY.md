---
phase: QD-106-audit-staging-has-its-own-breaker
plan: 07
subsystem: audit
tags: [circuit-breaker, staging, tracer, shed]
requires: ["106-04", "106-05", "106-06"]
provides:
  - "AuditDecisionSinkLive: a staging breaker (built only when staging is wired) with a permit per store call, outside the trail permit; StageResult.StageShed; one probe bound, storeCallTimeout"
  - "the two staging regressions green"
affects: [106-08, 106-09, 106-11, 106-12]
key-files:
  modified:
    - packages/audit/src/AuditDecisionSinkLive.ts
    - packages/audit/test/AuditSinkDeadline.test.ts
    - .planning/phases/QD-106-audit-staging-has-its-own-breaker/106-RED-EVIDENCE.md
key-decisions:
  - "A (b) design-forced row moved the assertion, not the fixture: a staging store that never fails would stop testing a staging timeout."
status: complete
phase_base: 23ed00a1242b2e55c1aa18e98a27114780242363
plan_head_before: 0b7916cc1857ad22b1222ebc3b8f7c5825af8ab8
plan_head_after: be32e22a0f290c5f9470ed9586adeb885e68ff8d
commits: 2
duration: 25min
completed: 2026-11-28
actuals:
  tokens: 14000
  tasks: 3
  commits: 2
---

# Phase 106 Plan 07: Staging has its own breaker Summary

`stage` and `commit` each run under a permit from a second `makeCircuitBreaker` instance (told `stagingBreakerTransitionsTotal`), the stage before and outside the trail permit, so a record settles without waiting on a staging store whose breaker is open.

## Commits

- `76da7d23` `fix(106-07): staging runs under its own breaker, outside the trail permit`: the source change, deletion of `probeBoundOf` and its table row (D-12 step A), the inventory and `## GREEN` in `106-RED-EVIDENCE.md`.
- `be32e22a` `test(106-07): the one-deadline window and the shed words the staging breaker forces`: D-12 step B and the two design-forced edits.

## What changed in `AuditDecisionSinkLive.ts`

- `probeBoundOf` deleted; one `probeBound = storeCallTimeout` binding read by both breakers through a shared `rules` record, with the comment that each permit covers one store call. `SinkOptionChecks.ts` and `index.ts` are unchanged; the option docs say each option applies to each breaker.
- Staging is `Option<GuardedStaging>` (`{ port, breaker }`) from `Effect.transposeOption(Option.map(serviceOption, …))`; the trail breaker is built first, so an invalid option is refused as before.
- `stageEntry` runs under the staging permit (`Refused` is `StageShed`, `Admitted` runs `attempt(bounded(stage))`); `commitEntry` does the same for the commit (`CommitShed`, `CommitFailed { cause }`, `Committed`). `StageResult.Staged.commit` answers a `WrittenStaging`. `record` stages first, then takes the trail permit for the write alone; `attemptWrite` no longer stages.
- No bulkhead: `git grep -e withPermitsIfAvailable -e Semaphore -- packages/audit/src` prints nothing.

## Moved assertions (inventory of the whole audit suite, no row of class (c))

| file:line | title | before | after | class and edit |
| --------- | ----- | ------ | ----- | -------------- |
| `AuditSinkDeadline.test.ts:325` | `a stage past the deadline changes only the staging status and does not move the breaker` | `["Written/StageFailed", "Written/Committed"]` | `["Written/StageFailed", "Written/StageShed"]` | (b) design-forced: the staging breaker opened at the first timeout under `failureThreshold: 1`. Assertion moved, fixture kept (the test is about the trail breaker not moving at a threshold of one; `trail.written().length === 2` keeps that meaning). No regression mark, no RED-evidence hit. |
| `AuditSinkDeadline.test.ts:325` | `a commit past the deadline changes only the staging status and does not move the breaker` | `["Written/CommitFailed", "Written/Committed"]` | `["Written/CommitFailed", "Written/StageShed"]` | (b) as above, for the commit leg: the commit timeout opened the staging breaker. No regression mark, no RED-evidence hit. |

## D-12 steps (owner-approved 2026-11-28)

- **Step A** (reason: `probeBoundOf` is deleted, the probe bound is one binding): the row `the bound is the deadline times the store calls a probe makes before it settles` and the `probeBoundOf` / `AuditStagingPort` imports went in `76da7d23`.
- **Step B** (reason: the trail probe is now one store call, so its claimed window is kept for one deadline): `with staging wired, a claimed window is kept for two deadlines, the stage's and the write's` replaced by `with staging wired, a claimed window is kept for one deadline, the write's` (resetTimeoutMs 1000, storeCallTimeout 6 s, expected `["WriteFailed/Staged", "Skipped/Staged", "WriteFailed/Staged", "Skipped/Staged", "Written/Committed"]`), in `be32e22a`.
- The live-probe regression `a probe still running when the reset timeout passes settles, and its success closes the breaker` was re-scripted in plan 106-04; untouched here and passing.

owner checkpoint: not triggered (no row of class (c)).

## Verification

- The two regressions: `regressions 2 passed 2`.
- `pnpm vitest run packages/audit`: 37 files, 781 passed, 0 failed, 0 unloaded. `pnpm typecheck`, `pnpm lint` (house-style clean) and `pnpm circular` pass.
- Acceptance greps: `probeBoundOf` 0 hits in `packages`; `const probeBound = storeCallTimeout;` 1; `transitions: stagingBreakerTransitionsTotal` 1; shed constructors 2; no diff in `SinkOptionChecks.ts`/`index.ts` or in `PORT_DOUBLE_BUDGET`/`AUDIT_HAND_LAYER_BUDGET`; no forbidden construct or plan/decision id in added lines under `packages/audit`.

## Deviations from Plan

None - plan executed exactly as written. One typing choice: the `GuardedStaging` interface at module scope keeps the `AuditStagingPortShape` import (the plan deleted it "once unused"; it is used), and `commitEntry` takes the handle as `AuditStagingHandle`.

## Known Stubs

None.

## Threat Flags

None.

## Self-Check: PASSED

Commits `76da7d23` and `be32e22a` are ancestors of HEAD; `AuditDecisionSinkLive.ts`, `AuditSinkDeadline.test.ts` and `106-RED-EVIDENCE.md` exist with the changes above.
