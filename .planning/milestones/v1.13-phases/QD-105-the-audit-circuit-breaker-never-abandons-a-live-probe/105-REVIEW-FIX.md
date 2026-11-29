---
phase: QD-105-the-audit-circuit-breaker-never-abandons-a-live-probe
fixed_at: 2026-11-28T16:00:00Z
review_path: .planning/phases/QD-105-the-audit-circuit-breaker-never-abandons-a-live-probe/105-REVIEW.md
iteration: 1
findings_in_scope: 4
fixed: 4
skipped: 0
status: all_fixed
---

# Phase QD-105: Code Review Fix Report

**Fixed at:** 2026-11-28T16:00:00Z
**Source review:** 105-REVIEW.md
**Iteration:** 1

**Summary:**
- Findings in scope: 4
- Fixed: 4
- Skipped: 0

Verification ran in the main checkout of this worktree (no extra worktree was created): `pnpm vitest run packages/audit` (37 files, 760 tests passed), `pnpm typecheck` (clean), `pnpm lint` (oxlint and house-style clean), `pnpm spec:verify:strict` (21 pass, 0 fail) and `node scripts/spec-revise.mjs --check` (green). Stryker was not run.

## Fixed Issues

### WR-01: A claim can lose to ordinary clock movement when `resetTimeoutMs` is small

**Files modified:** `packages/audit/src/CircuitBreaker.ts`, `spec/decisions/158-the-breakers-rules-are-one-transition-function.md`
**Commit:** f458b076
**Applied fix:** Fixed by documentation, as decided by the orchestrator, with no change to `admit` or `claimState`. The comment above `claimProbe` and a dated note in ADR-QD-158 decision item 6 (revision 1.6 to 1.7 through `spec-revise.mjs`) state that a claim can be lost when the clock reaches the unclaimed limit between `admit`'s two reads, that `admit` then answers `Refused` and the next record finds a fresh window, and that only a `resetTimeoutMs` of a few milliseconds makes that likely. Classified as a logic finding: requires human verification.

### IN-01: `probeBoundMillisOf`'s doc overstated the cap

**Files modified:** `packages/audit/src/CircuitBreaker.ts`
**Commit:** 347f6b84
**Applied fix:** The doc now says the answer is a safe integer, that no `Infinity` reaches a sum of limits, and that the sum of two such terms may pass the safe integers, which is harmless because it is only compared with an elapsed time.

### IN-02: The sequence property counted a lost claim as won and never ran with a bound

**Files modified:** `packages/audit/test/CircuitBreakerTransition.test.ts`
**Commit:** 6141676a
**Applied fix:** A claim is counted as won only when it produced a `HalfOpen` of the same generation, which the property now also asserts. The sequence property draws `probeBoundMillis` from 0 to 300. It still passes, so there is no source finding. No other assertion changed. Classified as a logic finding in a test: requires human verification.

### IN-03: Three imports from `./AuditStagingPort.ts`, and `probeBoundOf` took an `Option`

**Files modified:** `packages/audit/src/AuditDecisionSinkLive.ts`, `packages/audit/test/AuditSinkDeadline.test.ts`
**Commit:** b5e3c791
**Applied fix:** The three imports are now one value import (`AuditStagingError`, `AuditStagingPort`). `AuditStagingPortShape` is no longer imported. `probeBoundOf(storeCallTimeout, stagingWired: boolean)` is called with `stagingPort !== undefined`. The test passes booleans and is now a plain `it`, with its unused `AuditStagingPort` import dropped. `probeBoundOf` is still not in `packages/audit/src/index.ts`. The merged import is a single value import because `AuditStagingError` is used as a value and as a type.

---

_Fixed: 2026-11-28T16:00:00Z_
_Fixer: Claude (gsd-code-fixer)_
_Iteration: 1_

## Iteration 2

The re-review of the fix commits since `78153a43` (`105-REVIEW.md`, iteration 2) is clean: 0 critical, 0 warning, 0 info. Each iteration-1 finding is confirmed resolved, WR-01 by documentation as decided, and no new defect was found. Nothing to fix in this iteration.

After iteration 2 the mutation close was re-taken. IN-03's boolean `probeBoundOf` had left one survivor on the layer's call site (`AuditDecisionSinkLive.ts` 98.08 below its base 100); `e4c72a96` moves the staging check back inside `probeBoundOf` (the `Option` parameter again, the value imports still merged), and the re-measure is 91.56 and 100 with `compare` and `fresh` exit 0.
