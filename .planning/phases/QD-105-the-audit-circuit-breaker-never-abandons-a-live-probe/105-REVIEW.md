---
phase: QD-105-the-audit-circuit-breaker-never-abandons-a-live-probe
reviewed: 2026-11-28T15:30:00Z
depth: standard
files_reviewed: 11
files_reviewed_list:
  - packages/audit/src/CircuitBreaker.ts
  - packages/audit/src/AuditDecisionSinkLive.ts
  - packages/audit/test/AuditSinkDeadline.test.ts
  - packages/audit/test/CircuitBreaker.test.ts
  - packages/audit/test/CircuitBreakerOptions.test.ts
  - packages/audit/test/CircuitBreakerTable.test.ts
  - packages/audit/test/CircuitBreakerTransition.test.ts
  - .changeset/audit-live-probe-not-abandoned.md
  - spec/behaviors/33-audit-pipeline.md
  - spec/invariants.md
  - spec/decisions/158-the-breakers-rules-are-one-transition-function.md
findings:
  critical: 0
  warning: 1
  info: 3
  total: 4
  necessity: 1
status: issues_found
---

# Phase QD-105: Code Review Report

**Reviewed:** 2026-11-28T15:30:00Z
**Depth:** standard
**Files Reviewed:** 11
**Status:** issues_found

## Summary

I found no blockers. I traced the state machine, `admit`, `claimProbe` and `withPermit` against every interleaving I could construct. I also ran the five breaker and sink-deadline test files, and all 145 tests pass.

- **Claim limit.** A claim is always made strictly before `halfOpenAt + resetTimeoutMillis`, because `claimState` reopens the window otherwise. The claimed limit therefore lies more than `probeBoundMillis` past the claim. The spec's "no claim time on the state" argument holds.
- **Won/lost test.** `claimProbe`'s test (`next._tag === "HalfOpen" && !Equal.equals(before, next)`) is correct. `claimState` is the only arm that can change a non-`HalfOpen` state into `HalfOpen`, and it returns the same state for `Closed` and `Open`. A claim on an aged-out window gives `Open`, so it is lost. A claim on an already-claimed window is reference-equal, so it is lost. After a lost claim, `admit`'s re-read sees `Open` or `HalfOpen`, so the caller is `Refused`.
- **Wedging and dropped successes.** I found no interleaving of `admit`'s observe-then-claim with `Success`, `Failure` or `Release` that wedges the breaker half-open or drops a live probe's success.
  - A `Release` or `Success` carrying a stale generation is ignored.
  - A `Release` after a settled `attempt` is a no-op.
  - A success is dropped only after the claimed limit, by design.
  - A hung probe is released at that limit, and a `use` that never calls `attempt` ages out at the same limit.
- **Overflow.** `probeBoundMillisOf` caps a finite bound at `MAX_SAFE_INTEGER`, and an infinite one never reaches the sum. `Duration.times` on a finite value that overflows to an infinite duration falls into the infinity branch, which is harmless. The sum can exceed `MAX_SAFE_INTEGER` (see IN-01), but it is only compared against an elapsed time of roughly 1e12, so it is not a correctness issue.
- **Commit and probe bound.** Commit is outside the probe. `writtenStaging` runs after `admitted.attempt` returns, and the bound counts the stage and the write only. `Option.isSome(staging)` matches `stagingPort !== undefined`.
- **Public surface.** `probeBoundOf` is exported from `AuditDecisionSinkLive.ts` only for the tests. `packages/audit/src/index.ts` names only `AuditDecisionSinkLive` and `AuditDecisionSinkOptions` from that module, so it does not leak. The same holds for `probeBoundMillisOf` and `step`.
- **Option-check order.** Moving `checkStoreCallTimeout` ahead of `makeCircuitBreaker` changes which option is reported first when several are invalid. The change is disclosed in the changeset, the ADR and the sink's option doc, and a test pins it.
- **House rules.** I found no `as`, `!`, `any` or `switch`. Dispatch uses `Match`, and Effect imports are submodule namespaces. No planning ids (D-NN, plan or phase numbers) appear in shipped source or test titles. The ADR and CCR ids that do appear follow the existing convention.

## Warnings

### WR-01: A claim can lose to ordinary clock movement when `resetTimeoutMs` is small, so a probe may never be claimed

**File:** `packages/audit/src/CircuitBreaker.ts:300-309` (with `admit`, 518-541)
**Category:** necessity — a new failure mode introduced by the added guard, not a guard against an impossible state
**Issue:** `claimState` now rejects a claim when `now - halfOpenAt >= resetTimeoutMillis`. `admit` observes and claims in two separate `run` calls, each with its own `Clock.currentTimeMillis` read. The observe that opens the window sets `halfOpenAt` to its own `now`.

- If `resetTimeoutMs` is within a few milliseconds of the scheduling or clock gap between those two reads, the claim lands at or past the limit and is lost.
- The window is reopened (`Open`, `openedAt = now`) and every caller is `Refused`.
- The next cycle can repeat this.

Before this change the claim always won and the age-out dropped the probe's success. Now such a breaker can probe-starve with no probe running. `resetTimeoutMs: 1` is accepted by `checkResetTimeoutMs` (positive whole milliseconds), and the tests exercise this boundary only with a scripted clock.

Realistic resets (seconds) are unaffected. The spec states the lost claim as intended, but it does not say that a reset shorter than the observe-to-claim gap can starve probes.
**Fix:** Pick one.

- Document the lower practical bound next to the `resetTimeoutMs` option: a reset shorter than one store round trip or scheduler tick can lose its claim to the clock.
- Or take the claim's limit from the observe's `now`, for example by having `admit` carry the observed instant into `Claim`, so the check is not against a second clock read.

## Info

### IN-01: `probeBoundMillisOf`'s doc claims the cap keeps every sum inside the safe integers; it does not

**File:** `packages/audit/src/CircuitBreaker.ts:367-372`
**Issue:** The comment says the answer is "capped so no sum of a limit leaves the safe integers' precision". `observeState` computes `resetTimeoutMillis + probeBoundMillis`, and each is capped separately at `MAX_SAFE_INTEGER`, so the sum can reach about 2^54, which is past safe-integer precision. The ADR's weaker statement, "No `Infinity` reaches a sum", is the true one. Behavior is fine because the sum is compared with a small elapsed time.
**Fix:** Reword to "capped so a sum of limits stays finite", or cap the bound at `MAX_SAFE_INTEGER - resetTimeoutMillis`.

### IN-02: The sequence property now counts a lost claim as a "won" claim, and never runs with a non-zero bound

**File:** `packages/audit/test/CircuitBreakerTransition.test.ts:215-241`
**Issue:** The "one win per window" check was written when any state change on a `Claim` meant a win.

- In the property, `unclaimed` and `t.next !== state` now also hold for an aged-out claim that reopens the window. That claim is then counted under the new `Open` generation. The `isAtMost(won, 1)` check passes trivially, but it no longer states "a claim is won at most once per window".
- The property uses `...RULES` with `probeBoundMillis: 0`, so no sequence exercises a claimed window with a positive bound. The dedicated single-state property at line 330 does not cover multi-event interleavings (Observe, Claim, Success, Release) under a bound.

**Fix:** Count a win only when `t.next._tag === "HalfOpen"`. Draw `probeBoundMillis` from `FastCheck.integer({ min: 0, max: 300 })` in the sequence property.

### IN-03: Three separate imports from `./AuditStagingPort.ts`, and `probeBoundOf` takes a whole `Option` to test `isSome`

**File:** `packages/audit/src/AuditDecisionSinkLive.ts:36-38, 127-130`
**Category:** necessity — judgment, not provable from the repo
**Issue:** The change adds a third import statement from the same module: a value import, a type import and the error import. `probeBoundOf` takes `Option.Option<AuditStagingPortShape>` and uses only `isSome`, while the same function body already holds `stagingPort`. The type import exists only to type that parameter.
**Fix:** Merge the imports. Consider `probeBoundOf(storeCallTimeout, stagingWired: boolean)`, which drops the `AuditStagingPortShape` import and the `Option` dependency from this helper. The test then passes a boolean instead of building a wired staging layer.

---

_Reviewed: 2026-11-28T15:30:00Z_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
