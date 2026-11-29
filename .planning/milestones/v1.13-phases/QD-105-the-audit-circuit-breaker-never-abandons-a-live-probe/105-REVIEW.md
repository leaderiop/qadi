---
phase: QD-105-the-audit-circuit-breaker-never-abandons-a-live-probe
reviewed: 2026-11-28T16:30:00Z
depth: standard
files_reviewed: 5
files_reviewed_list:
  - packages/audit/src/AuditDecisionSinkLive.ts
  - packages/audit/src/CircuitBreaker.ts
  - packages/audit/test/AuditSinkDeadline.test.ts
  - packages/audit/test/CircuitBreakerTransition.test.ts
  - spec/decisions/158-the-breakers-rules-are-one-transition-function.md
findings:
  critical: 0
  warning: 0
  info: 0
  total: 0
  necessity: 0
status: clean
---

# Phase QD-105: Code Review Report (iteration 2)

**Reviewed:** 2026-11-28T16:30:00Z
**Depth:** standard
**Files Reviewed:** 5
**Status:** clean

## Summary

I re-reviewed the four fix commits since 78153a43 (`git diff 78153a43..HEAD` on the five files). I found no new defects and all four iteration-1 findings are resolved. I re-ran `AuditSinkDeadline.test.ts` and `CircuitBreakerTransition.test.ts`, and all 56 tests pass.

- **WR-01 (documentation only, as decided).** The comment above `claimProbe` and the dated note in ADR-QD-158 decision item 6 are accurate against `admit` and `claimState`.
  - `admit` reads the clock once in `observe` and once in `run(new Claim())`.
  - `claimState` loses the claim when `now - halfOpenAt >= resetTimeoutMillis`, and the claim reopens the window.
  - `admit` then re-observes and answers `Refused`.
  - The note's remark that claiming against the observed instant would start a probe the age-out would already have released is also correct.
  - Behaviour is unchanged. The ADR revision bump to 1.7 and its change-history row are consistent.
- **IN-01.** The `probeBoundMillisOf` doc now says what holds: a safe integer, no `Infinity` in a sum, and a sum that may pass the safe integers but is only compared with an elapsed time.
- **IN-02.** The "won" count in the sequence property is now guarded by `t.next._tag === "HalfOpen"` and asserts the same generation, so a reopening claim is no longer counted as won. The property draws `probeBoundMillis` from 0 to 300. The property still passes with the bound varied, so there is no source defect behind it.
- **IN-03.** The three imports from `./AuditStagingPort.ts` are one value import. `probeBoundOf(storeCallTimeout, stagingWired: boolean)` is called with `stagingPort !== undefined`, which is the same condition the stage path uses at line 223.
  - `Option` is still used in the sink (line 181), so no import was left unused.
  - The test's `Option` import is still used, and its `AuditStagingPort` import was dropped.
  - The test is a plain `it` and pins `[5000, 10_000, false]`.
  - `probeBoundOf` is still not named in the package barrel.

I found no house-rule violations in the diff: no `as`, `!`, `any` or `switch`, and no planning ids.

---

_Reviewed: 2026-11-28T16:30:00Z_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
