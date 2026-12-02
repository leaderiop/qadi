---
phase: QD-110-one-guarded-store-call-for-the-audit-sink
plan: 05
subsystem: audit
tags: [audit, circuit-breaker, guarded-store-call, effect, refactor]

requires:
  - phase: QD-110-one-guarded-store-call-for-the-audit-sink
    provides: "plan 04: GuardedStoreCall proven on the commit"
provides:
  - "the sink holds three guarded store calls (trail, stage, commit) and states only the order stage, write, commit"
affects: [QD-110 plans 06-12]

phase_base: 49e3c804865485ed199321b06aba880ffc36fc5b
plan_head_before: 4a807fb6056963f17f7b0b507014ea36314b4aa9
plan_head_after: b639720ec9ac15d3ad0fb50410971857878d2393

actuals:
  tokens: 25000
  tasks: 2
  commits: 2

tech-stack:
  added: []
  patterns:
    - "module-scope Match tables (stagedOf, writeOutcomeOf, committedOf) turn a guarded call's closed answer into the sink's own result"
    - "every port method is passed to run suspended, so a shed call never reaches the store"

key-files:
  created: []
  modified:
    - packages/audit/src/AuditDecisionSinkLive.ts
    - .planning/phases/QD-110-one-guarded-store-call-for-the-audit-sink/110-RED-EVIDENCE.md

key-decisions:
  - "The trail guarded call is built first, so the option refusal order (deadline, then threshold, then reset) is the base's."
  - "Handlers of the hoisted Match tables annotate their inner parameters: a closure returned from a Match arm gets no contextual type, so TS7006 otherwise."

requirements-completed: []

duration: 20min
completed: 2026-12-02
status: complete
---

# Phase 110 Plan 05: The sink keeps only the order Summary

**The audit sink now builds three `GuardedStoreCall`s and states only the order stage, write, commit; the option check, probe-bound binding, `bounded`, `attemptWrite`, the flatten and the four deadline comments are gone, with all 890 audit tests and the 30 characterisation rows green.**

## Accomplishments

- `AuditDecisionSinkLive.ts`: `trail` built first and always; `GuardedStaging` is `{ port, stage, commit }` with both `GuardedStoreCall<AuditStagingError>`, built under the unchanged `serviceOption` / `transposeOption` / `Effect.all`. Module-scope `stagedOf` and `writeOutcomeOf` (with `committedOf` from plan 04) map each guarded answer; `record` is encode, `stageEntry`, `trail.run`, `writeOutcomeOf`, then `Effect.tap(emit)` and the unchanged span annotations. No nested effect and no flatten, and the commit runs after `trail.run` answers, so after the trail permit is released.
- Imports from `./CircuitBreaker.ts` are the three transitions metrics only; `effect/Cause`, `effect/Exit`, the breaker constructor, the `CircuitBreaker`/`Permit` types and the option check are gone. The old-sequence grep over code lines is 0 (base 24). The `storeCallTimeout` doc changes its one clause.
- Sink length: 338 lines at the phase base, 340 after plan 04, 306 now.
- Whole audit project (`reports/110-05-audit.json`): 890 passed, 0 failed; characterisation 30, `AuditSinkDeadline` 24, `AuditDecisionSinkLive` 48, `GuardedStoreCall` 8. `pnpm typecheck`, house style (682 files), `pnpm circular` (no cycle) and the characterisation audit (no FAIL) pass.
- Scratch (a), write before stage: 4 failed, among them "a record stages, then writes, then commits" (`expected [ 'write', 'stage', 'commit' ] ...`). Scratch (b), commit inside the trail's call: 23 failed, among them "a record's commit takes its permit after the trail permit is released" (`expected 4 to equal 3`). All assertion failures; both undone, `git diff --quiet -- packages` exited 0. Scratch (b) also double-commits, so it fails more rows than the nesting alone.

## Task Commits

1. Task 1: `c4964e67` refactor(110-05): the audit sink keeps only the order of its store calls
2. Task 2: `b639720e` docs(110-05): record the order's discrimination and the cycle verdict

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] TS7006 on the closures a Match arm returns**
- **Found during:** Task 1, first typecheck
- **Issue:** the arms of `stagedOf` and `writeOutcomeOf` return closures; a hoisted `Match.type` pipe gives them no contextual parameter type.
- **Fix:** the closure parameters carry explicit types (`commitOf`, `entry: AuditEntry`, `staged: StageResult`).
- **Files modified:** `packages/audit/src/AuditDecisionSinkLive.ts`
- **Commit:** `c4964e67`

**2. [Carried from plan 04, Rule 1] Suspended port calls**
- The plan's wiring passed `port.stage(entry)` and `trailPort.write(entry)` unsuspended; per the orchestrator's note both are `Effect.suspend(() => ...)`, as the commit already was, so a shed call never reaches the store. The characterisation's call-count rows hold their literal values.

## Known Stubs

None.

## Threat Flags

None.

## Self-Check: PASSED

- `AuditDecisionSinkLive.ts` and the Plan 05 section of `110-RED-EVIDENCE.md` found.
- Commits c4964e67 and b639720e are ancestors of HEAD; each carries one `Co-Authored-By` trailer.
- `git diff --quiet -- packages` exits 0; `reports/` untracked and not staged.
