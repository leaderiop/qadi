---
phase: QD-110-one-guarded-store-call-for-the-audit-sink
verified: 2026-12-02T01:30:00Z
status: passed
score: 4/4 must-haves verified
covered_files:
  - ".planning/phases/QD-110-one-guarded-store-call-for-the-audit-sink/110-01-PLAN.md"
  - ".planning/phases/QD-110-one-guarded-store-call-for-the-audit-sink/110-01-SUMMARY.md"
  - ".planning/phases/QD-110-one-guarded-store-call-for-the-audit-sink/110-02-PLAN.md"
  - ".planning/phases/QD-110-one-guarded-store-call-for-the-audit-sink/110-02-SUMMARY.md"
  - ".planning/phases/QD-110-one-guarded-store-call-for-the-audit-sink/110-03-PLAN.md"
  - ".planning/phases/QD-110-one-guarded-store-call-for-the-audit-sink/110-03-SUMMARY.md"
  - ".planning/phases/QD-110-one-guarded-store-call-for-the-audit-sink/110-04-PLAN.md"
  - ".planning/phases/QD-110-one-guarded-store-call-for-the-audit-sink/110-04-SUMMARY.md"
  - ".planning/phases/QD-110-one-guarded-store-call-for-the-audit-sink/110-05-PLAN.md"
  - ".planning/phases/QD-110-one-guarded-store-call-for-the-audit-sink/110-05-SUMMARY.md"
  - ".planning/phases/QD-110-one-guarded-store-call-for-the-audit-sink/110-06-PLAN.md"
  - ".planning/phases/QD-110-one-guarded-store-call-for-the-audit-sink/110-06-SUMMARY.md"
  - ".planning/phases/QD-110-one-guarded-store-call-for-the-audit-sink/110-07-PLAN.md"
  - ".planning/phases/QD-110-one-guarded-store-call-for-the-audit-sink/110-07-SUMMARY.md"
  - ".planning/phases/QD-110-one-guarded-store-call-for-the-audit-sink/110-08-PLAN.md"
  - ".planning/phases/QD-110-one-guarded-store-call-for-the-audit-sink/110-08-SUMMARY.md"
  - ".planning/phases/QD-110-one-guarded-store-call-for-the-audit-sink/110-09-PLAN.md"
  - ".planning/phases/QD-110-one-guarded-store-call-for-the-audit-sink/110-09-SUMMARY.md"
  - ".planning/phases/QD-110-one-guarded-store-call-for-the-audit-sink/110-10-PLAN.md"
  - ".planning/phases/QD-110-one-guarded-store-call-for-the-audit-sink/110-10-SUMMARY.md"
  - ".planning/phases/QD-110-one-guarded-store-call-for-the-audit-sink/110-11-PLAN.md"
  - ".planning/phases/QD-110-one-guarded-store-call-for-the-audit-sink/110-11-SUMMARY.md"
  - ".planning/phases/QD-110-one-guarded-store-call-for-the-audit-sink/110-12-PLAN.md"
  - ".planning/phases/QD-110-one-guarded-store-call-for-the-audit-sink/110-12-SUMMARY.md"
  - "packages/audit/src/AuditDecisionSinkLive.ts"
  - "packages/audit/src/CircuitBreaker.ts"
  - "packages/audit/src/GuardedStoreCall.ts"
  - "packages/audit/test/AuditSinkDeadline.test.ts"
  - "packages/audit/test/GuardedStoreCall.test.ts"
  - "packages/audit/test/GuardedStoreCall.tst.ts"
  - "packages/audit/test/StoreCallOutcomes.characterisation.test.ts"
  - "scripts/check-house-style.mjs"
  - "spec/decisions/223-one-guarded-store-call-for-the-audit-sink.md"
covered_digest: "v4:sha256:836bbd72904db2af2f0abe4a5d1cc9318b7ceba4a238f0665e7f44a3956444be"
behavior_unverified: 0
overrides_applied: 0
---

# Phase QD-110: One guarded store call for the audit sink — Verification Report

**Phase Goal:** A store call from the audit sink is guarded in exactly one place (permit, deadline placed inside the attempt, probe bound equal to its own deadline by construction, a closed `shed | failed | ok` result), and the sink keeps only the order stage → write → commit.
**Verified:** 2026-12-02
**Status:** passed
**Re-verification:** No, initial verification

## Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 (SCALL-01) | A characterisation written on the phase base pins outcome matrix and probe bound for commit, stage and write, green before and after | VERIFIED | `StoreCallOutcomes.characterisation.test.ts` has per-call describes for write, stage and commit (shed, deadline, store failure, defect, self-interrupt, success, caller interrupt) plus a "bound of a half-open probe, per store call" block (30 rows). RED-EVIDENCE records 30/30 green on the unchanged tree (`git diff <base> -- packages/audit/src` empty), and it is unchanged since its one commit. `110-characterisation-audit.mjs` (rerun) exits 0 and prints `unchanged StoreCallOutcomes.characterisation.test.ts`. `pnpm exec vitest run --project audit` rerun: 39 files, 898/898 pass. |
| 2 (SCALL-02) | One package-private module owns a guarded call: permit, deadline inside attempt, probe bound = deadline, closed `shed \| failed \| ok`; sink holds three instances and keeps only stage → write → commit | VERIFIED | `GuardedStoreCall.ts` (112 lines): `bounded` wraps the call in `Effect.timeoutOrElse` and is passed to `admitted.attempt(...)`; result is `Data.taggedEnum` `Shed \| Failed \| Ok`, mapped via `Match.tagsExhaustive`. Not exported from `packages/audit/src/index.ts` nor `package.json`. The sink builds `trail`, `staging.stage`, `staging.commit` through `makeGuardedStoreCall`. Its source holds no `makeCircuitBreaker`, no `withPermit`, no `attempt(`, no timeout call (only a doc-comment mention). Order in `record`: encode, `stageEntry`, `trail.run`, then commit only for a written entry (`writeOutcomeOf`). |
| 3 (SCALL-03) | The probe-bound convention cannot be broken: bound is not a separately supplied value; the permit no longer exposes `probe` or `generation`; ADR-158 `step` unchanged | VERIFIED | `GuardedStoreCallOptions` has no probe bound field; `probeBound: deadline` is the only such binding in audit src (grep). `Admitted` now carries only `attempt`; `probe` and `generation` moved to a private `Admission` record in `withPermit` (diff of `CircuitBreaker.ts`). The diff touches no `step`/`decide`/`Rules`. `GuardedStoreCall.tst.ts` pins that `probeBound` is refused through the parameter type, with a positive twin. `CircuitBreaker.tst.ts` was added. |
| 4 (SCALL-04) | Deadline matrix moves from the sink test to the guarded call's own test; sink test keeps ordering cases; ADR-223 recorded; ADR-219 cited; ADR-126's rejected "join core's port registry" stays rejected | VERIFIED | `AuditSinkDeadline.test.ts` now has 11 tests (never-settle stall, hung stage, healthy store, hung commit, Duration.zero refusal, stage/commit past deadline, three "does not wait on shed staging" cases); the 13 moved tests live in `GuardedStoreCall.test.ts` (668 lines, 28 rows), and the audit script reports `ok AuditSinkDeadline.test.ts (the 13 moved tests only (OA-2))`. ADR-223 exists, is indexed in `spec/decisions/index.yaml`, quotes OA-1 and OA-2, cites ADR-219 and ADR-126, and keeps "Joining core's port registry" rejected. ADR-126, 158 and 219 are amended. `pnpm spec:verify:strict` rerun: PASS 21, FAIL 0. |

**Score:** 4/4 truths verified, 0 behavior-unverified. The behavior-dependent truths (cancellation, deadline inside the attempt, probe window) are backed by passing named tests, and plan 06 recorded a scratch mutation (`probeBound` doubled) that turned 6 rows red.

## Required Artifacts

| Artifact | Status | Details |
|----------|--------|---------|
| `packages/audit/src/GuardedStoreCall.ts` | VERIFIED | Substantive and wired from the sink three times. |
| `packages/audit/src/CircuitBreaker.ts` | VERIFIED | Permit shrunk (OA-1); no consumer outside it reads `probe`/`generation`. |
| `packages/audit/src/AuditDecisionSinkLive.ts` | VERIFIED | 338 lines at base, 306 now; ordering only. |
| `packages/audit/test/GuardedStoreCall.test.ts`, `.tst.ts` | VERIFIED | Pass. |
| `scripts/check-house-style.mjs` `GUARDED_STORE_CALL_BUDGET` | VERIFIED | Token set widened to `timeout\|timeoutOption\|timeoutOrElse` (review WR-01); house-style rerun: 682 files clean. |
| ADR-QD-223 and spec updates (33-audit-pipeline, invariants, traceability) | VERIFIED | `spec:verify:strict` passes. |

## Key Links

| From | To | Status |
|------|----|--------|
| Sink (`trail`, `stage`, `commit`) | `makeGuardedStoreCall` | WIRED |
| `GuardedStoreCall` | `makeCircuitBreaker` with `probeBound: deadline` | WIRED |
| `GuardedStoreCall` | `checkStoreCallTimeout` (checked first) | WIRED |
| Sink call results | `committedOf` / `stagedOf` / `writeOutcomeOf` (`Match.tagsExhaustive`) | WIRED |

## Behavioral Spot-Checks (run by verifier)

| Check | Result |
|-------|--------|
| `pnpm exec vitest run --project audit` (no other vitest or Stryker process running) | 39 files, 898 passed, 0 failed |
| `node scripts/check-house-style.mjs` | 682 files clean, exit 0 |
| `pnpm spec:verify:strict` | PASS 21 / FAIL 0 |
| `tsc -p tsconfig.test.json --noEmit` | exit 0 |
| `node 110-characterisation-audit.mjs` | exit 0, no FAIL, all base characterisations unchanged or only the owner-approved edits |

Not re-run by me and taken from orchestrator evidence: `pnpm test` 8598/8598, `pnpm check:pr`, mutation scores, coverage and surface diff (954 equal). The RED-EVIDENCE document records them, and nothing I read contradicts them.

## Requirements Coverage

| Requirement | Plans | Status |
|-------------|-------|--------|
| SCALL-01 | claimed in 3 plans | SATISFIED |
| SCALL-02 | claimed in 3 plans | SATISFIED |
| SCALL-03 | claimed in 5 plans | SATISFIED |
| SCALL-04 | claimed in 4 plans | SATISFIED |
| WX-01..WX-07 | all claimed across plans | Verified for this phase (house-style, spec gates, budgets, characterisation-first, no phase ids in source). They stay Pending in REQUIREMENTS.md until the milestone closes. |

No orphaned requirements: REQUIREMENTS.md maps SCALL-01..04 to Phase 110 and every one appears in a plan. REQUIREMENTS.md still shows them `Pending`, which is expected until `phase.complete` runs.

## Anti-Patterns

No TBD/FIXME/XXX debt markers or stubs in the files this phase changed (sink, `GuardedStoreCall.ts`, `CircuitBreaker.ts`). The `?`-style hits are none. The only mention of `Effect.timeoutOrElse` outside `GuardedStoreCall.ts` is a doc-comment sentence in the sink, which the gate does not count.

## Human Verification Required

None.

## Open Findings (non-blocking)

- IN-01 (info): the changeset says "no span changes" but a new construction-time span `qadi.audit.makeGuardedStoreCall` exists (ADR-223 item 4 says no span name or attribute is added to the per-call path, so the claim is only imprecise for construction).
- IN-02 (info): one 155-column line in AGENTS.md and a ragged comment in the gate after the WR-01 fix.

Both are cosmetic and already recorded as `open` in `110-REVIEW-DISPOSITION.md`.

## Gaps Summary

None. The phase goal is observably true in the code: one module owns the permit, the in-attempt deadline, the deadline-derived probe bound and the closed result. The permit no longer exposes `probe` or `generation`. The sink keeps only the ordering, and the matrix lives in the guarded call's own test.

---

_Verified: 2026-12-02_
_Verifier: Claude (gsd-verifier)_
