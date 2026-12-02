---
phase: QD-110-one-guarded-store-call-for-the-audit-sink
reviewed: 2026-12-02T00:00:00Z
depth: standard
files_reviewed: 13
files_reviewed_list:
  - .changeset/audit-one-guarded-store-call.md
  - AGENTS.md
  - packages/audit/src/AuditDecisionSinkLive.ts
  - packages/audit/src/CircuitBreaker.ts
  - packages/audit/src/GuardedStoreCall.ts
  - packages/audit/test/AuditSinkDeadline.test.ts
  - packages/audit/test/CircuitBreaker.test.ts
  - packages/audit/test/CircuitBreaker.tst.ts
  - packages/audit/test/CircuitBreakerTable.test.ts
  - packages/audit/test/GuardedStoreCall.test.ts
  - packages/audit/test/GuardedStoreCall.tst.ts
  - packages/audit/test/StoreCallOutcomes.characterisation.test.ts
  - scripts/check-house-style.mjs
findings:
  critical: 0
  warning: 1
  info: 1
  total: 2
  necessity: 0
status: issues_found
---

# Phase QD-110: Code Review Report

**Reviewed:** 2026-12-02T00:00:00Z
**Depth:** standard
**Files Reviewed:** 13
**Status:** issues_found

## Summary

I reviewed the diff against `49e3c804`. For `scripts/check-house-style.mjs` and `AGENTS.md` I covered only the hunks this phase added.

I found no correctness bug in the source. These checks all came out clean:

- **Behaviour.** The refactor preserves the stage, then write, then commit ordering. The commit runs after the trail permit is released, because `trail.run` answers only after `withPermit` returns. Probe release still keys on the module-private `Admission`.
- **Deadline.** The deadline sits inside `attempt`, so a timeout is counted as a failed attempt. A caller's interruption is not counted.
- **Option order.** The deadline is checked first, then the breaker options. The trail's instance is built first, so the refusal order is unchanged.
- **Permit shape.** `Admitted` carries only `attempt`. No other file in `packages/*` reads `.probe` or `.generation` on a permit.
- **House rules.** In the new source there is no `as`, `!` or `any`, no `switch`, no Node built-in, and the namespace imports are correct. `Match.tagsExhaustive` is used for both the permit and the result.
- **Automated checks.** `node scripts/check-house-style.mjs` reports clean. `vitest run --project audit` passes 898 of 898 tests. `tsc -p packages/audit/tsconfig.json --noEmit` and `oxlint packages/audit` report nothing.
- **Gate counts.** The `[guarded-store-call]` counts (1 and 3) match the code. Comments and strings are blanked before counting, so the `"qadi.audit.makeCircuitBreaker"` span-name string is not counted.
- **`NOT_CALLABLE_PIN_BUDGET` row.** The new `GuardedStoreCall.tst.ts` row matches the file: one negative pin, with a positive twin of the same form and subject.

**Known nit.** The doc comment at `AuditDecisionSinkLive.ts:88` ("The limit is `Effect.timeoutOrElse`'s, shared with core's `…TimingOut` ports") is not a finding.

- It is public option documentation describing the semantics the user gets: the call is interrupted at the deadline and waited for.
- The comment is accurate, since `GuardedStoreCall.ts` still calls `timeoutOrElse`.
- The budget gate blanks comments, so the comment cannot trip or satisfy `[guarded-store-call]`.
- Rewording it would add churn without removing a defect.

## Warnings

### WR-01: `GUARDED_STORE_CALL_BUDGET` does not catch a second bound built from `Effect.timeout` or `Effect.timeoutOption`

**File:** `scripts/check-house-style.mjs:860`
**Issue:** `GUARDED_STORE_CALL_TOKEN` is `/\bmakeCircuitBreaker\b|\btimeoutOrElse\b/g`. The rule's stated purpose is that "no caller ... puts its deadline outside the attempt" and that no second bound is placed on an audit store call. That purpose appears in the doc comment at line 833, in the AGENTS.md section 6 paragraph, and in INV-QD-453. `effect` also exports `Effect.timeout` and `Effect.timeoutOption` (`node_modules/effect/src/Effect.ts` lines 8933 and 9053), and neither matches the regex.

Failure scenario:
1. Someone adds `Effect.timeout(trailPort.write(entry), "5 seconds")` in `AuditDecisionSinkLive.ts`, or in a new `packages/audit/src` module.
2. The gate stays green, because no budgeted token appears.
3. That deadline sits outside `admitted.attempt` and carries its own probe bound.
4. The deadline is not counted as a failed attempt by the breaker. This is the exact defect ADR-QD-126 and ADR-QD-223 exist to prevent.

Today `packages/audit/src` has no such call, so nothing is broken yet. The rule is weaker than the invariant it claims to enforce.

**Fix:** Widen the token so the whole timeout family is counted. Update the `GuardedStoreCall.ts` count to match, and adjust the AGENTS.md table, the budget comment and INV-QD-453's wording together.
```js
const GUARDED_STORE_CALL_TOKEN = /\bmakeCircuitBreaker\b|\btimeout(?:OrElse|Option|To|FailCause)?\b/g;
```
`GuardedStoreCall.ts` still counts 3 (the import, the call and `timeoutOrElse`), assuming nothing else in `packages/audit/src` uses a bare `timeout` word in code. Check that against the audit sources before landing, because `\btimeout\b` also matches an identifier named `timeout`. If it does, match `Effect.timeout*` explicitly instead.

## Info

### IN-01: The changeset says "no span changes", but a new construction-time span is introduced

**File:** `.changeset/audit-one-guarded-store-call.md:5` (span declared at `packages/audit/src/GuardedStoreCall.ts:70`)
**Issue:** `makeGuardedStoreCall` is `Effect.fn("qadi.audit.makeGuardedStoreCall")`. Building the sink layer now emits three new `qadi.audit.makeGuardedStoreCall` spans, one for the trail and two when staging is wired. Each is the parent of the existing `qadi.audit.makeCircuitBreaker` span. Per-record spans are unchanged: `run` opens none, and `withPermit` stays the one span per store call. The statement "No ... span changes" is therefore slightly inaccurate for a tracer that records layer construction.

Nothing in `spec`, `packages` or `features` pins the construction-time span set, so no test is affected.

**Fix:** Either reword the changeset to "no per-record span changes", or keep the name and accept the inaccuracy. Do not drop the name just to satisfy the changeset: AGENTS.md section 5 says every effectful function is `Effect.fn` and named when a span is wanted.

---

_Reviewed: 2026-12-02T00:00:00Z_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
