---
phase: QD-110-one-guarded-store-call-for-the-audit-sink
plan: 04
subsystem: audit
tags: [audit, circuit-breaker, guarded-store-call, tracer, effect]

requires:
  - phase: QD-110-one-guarded-store-call-for-the-audit-sink
    provides: "plans 01 to 03: the phase base 49e3c804, the store-call characterisation, the characterisation audit and the breaker adapter"
provides:
  - "packages/audit/src/GuardedStoreCall.ts: makeGuardedStoreCall, GuardedStoreCall, GuardedStoreCallOptions, StoreCallResult (package-private)"
  - "the sink's commit runs sink -> guarded store call -> breaker end to end; stage and write keep the old path"
affects: [QD-110 plans 05-12]

phase_base: 49e3c804865485ed199321b06aba880ffc36fc5b
plan_head_before: 7d25cba107f91610790f134d5a740f475c55e499
plan_head_after: 7acf3175b500e86752e4febe518a9052cb8d41dc

actuals:
  tokens: 30000
  tasks: 2
  commits: 2

tech-stack:
  added: []
  patterns:
    - "a guarded store call answers a closed Shed | Failed | Ok; the deadline bounds the call inside attempt, the probe bound is the instance's own checked deadline"
    - "the port's method is called inside Effect.suspend, so a shed call never reaches the store"

key-files:
  created:
    - packages/audit/src/GuardedStoreCall.ts
    - packages/audit/test/GuardedStoreCall.test.ts
  modified:
    - packages/audit/src/AuditDecisionSinkLive.ts
    - .planning/phases/QD-110-one-guarded-store-call-for-the-audit-sink/110-RED-EVIDENCE.md

key-decisions:
  - "StoreCallResult is a generic Data.TaggedEnum through Data.TaggedEnum.WithGenerics<2> and Data.taggedEnum (installed effect 4.1.2, Data.d.ts: WithGenerics<Count>, Kind, taggedEnum<Z extends WithGenerics<number>>). It reads cleanly (the sink's StageResult is the non-generic twin), so the three-generic-TaggedClass fallback of D-09 was not needed."
  - "GuardedStoreCall has no status member: the sink never reads a breaker's status (for ADR in plan 110-09)."
  - "GuardedStoreCallOptions extends Pick<CircuitBreakerOptions, failureThreshold | resetTimeoutMs | transitions>, so those three fields keep the breaker's own types and docs and cannot drift; it adds storeCallTimeout and storeError and no probe bound."

requirements-completed: []

duration: 25min
completed: 2026-12-02
status: complete
---

# Phase 110 Plan 04: One guarded store call, proven on the commit Summary

**A package-private `GuardedStoreCall` (breaker permit, deadline inside the attempt, probe bound equal to the checked deadline, closed `Shed | Failed | Ok` answer) now guards the sink's commit end to end, with 8 matrix rows of its own, every characterisation, deadline and sink row unchanged and green, and the deadline's placement shown to discriminate.**

phase_base: 49e3c804865485ed199321b06aba880ffc36fc5b

## Accomplishments

- `GuardedStoreCall.ts` exports `makeGuardedStoreCall` (`Effect.fn("qadi.audit.makeGuardedStoreCall")`: `checkStoreCallTimeout` first, then `makeCircuitBreaker` with `probeBound` set to that deadline, so the threshold and reset are checked after it), `GuardedStoreCall<E>` (`{ run }` only), `GuardedStoreCallOptions<E>` and `StoreCallResult<A, E>`. `run` opens no span; the timeout message is byte for byte `audit store call did not settle within ${Duration.format(deadline)}`. It is not in `index.ts`, the `exports` map or `spec/overview.md`.
- The sink: `GuardedStaging.commit` is a `GuardedStoreCall<AuditStagingError>` in place of the commit breaker; `commitEntry` is deleted; a module-scope `committedOf` (`Match.type(...).pipe(Match.tagsExhaustive(...))`) maps `Shed | Failed | Ok` to `CommitShed | CommitFailed | Committed`. Stage, the trail breaker, `bounded`, `attemptWrite` and `record` are unchanged.
- Tagged-enum form: confirmed in `node_modules/effect/dist/Data.d.ts` (effect 4.1.2) that `Data.TaggedEnum.WithGenerics<2>` plus `Data.taggedEnum<Def>()` is offered; the generic constructors infer (`Failed({ cause })`, `Ok({ value })`, `Shed()`) with the return type stated on each arm. Chosen over three generic `Data.TaggedClass`es.
- Test counts (`reports/110-04-tracer.json`, 0 failed): `GuardedStoreCall.test.ts` 8, `StoreCallOutcomes.characterisation.test.ts` 30, `AuditSinkDeadline.test.ts` 24, `AuditDecisionSinkLive.test.ts` 48. The three `withPermit` spans stay direct children of `qadi.audit.record` (the sink row for it is among the 48).
- RED: `GuardedStoreCall.test.ts` alone before the module: `Cannot find module '../src/GuardedStoreCall.ts'` (suite load failure, a missing module).
- Scratch (deadline bounds the admitted attempt, not the call inside it): 4 failed, among them the guarded "a call past its deadline is Failed and counts, so the next run is Shed" (`second: 'Ok'`), the characterisation's "a commit past its deadline is a failed attempt, and only the commit breaker opened" and the commit "not aged out before one deadline" row, all assertion failures. Undone; `git diff --quiet -- packages` exited 0. One of the four (the instance's own error row) failed only because the scratch used a placeholder message, so it does not count as evidence for the placement.
- `pnpm typecheck`, `node scripts/check-house-style.mjs` (682 files clean), `pnpm circular` (no cycle) and `110-characterisation-audit.mjs` (no FAIL) pass.

## Task Commits

1. Task 1: `4b0c3e0a` feat(110-04): guard the audit commit through one store call
2. Task 2: `7acf3175` docs(110-04): record the tracer's RED run, its discrimination and the cycle verdict

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] A shed commit reached the staging store**
- **Found during:** Task 1, first green run (11 rows failed: commit-call counts too high, for example `expected 7 to equal 5`)
- **Issue:** the plan's wiring passes `guarded.port.commit(handle)` as the call. That calls the port's method when the argument is built, before the permit is taken, so a refused permit still logged a store call. The old `commitEntry` called it only inside the `Admitted` arm.
- **Fix:** the sink passes `Effect.suspend(() => guarded.port.commit(staged.value))`, so the method is called only under an admitted permit. A comment says why.
- **Files modified:** `packages/audit/src/AuditDecisionSinkLive.ts`
- **Commit:** `4b0c3e0a`

**Note for plan 110-05:** the stage and write moves need the same `Effect.suspend` around `port.stage(entry)` and `trailPort.write(entry)`.

## Known Stubs

None.

## Threat Flags

None.

## Self-Check: PASSED

- `GuardedStoreCall.ts`, `GuardedStoreCall.test.ts`, the Plan 04 section of `110-RED-EVIDENCE.md` found.
- Commits 4b0c3e0a and 7acf3175 are ancestors of HEAD; each carries one `Co-Authored-By` trailer.
- `git diff --quiet -- packages` exits 0; `pnpm-lock.yaml` unchanged; `reports/` untracked and not staged.
