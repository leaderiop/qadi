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
  warning: 0
  info: 2
  total: 2
  necessity: 0
status: issues_found
---

# Phase QD-110: Code Review Report

**Reviewed:** 2026-12-02
**Depth:** standard
**Files Reviewed:** 13
**Status:** issues_found

## Summary

This re-review covers the diff against `49e3c804`, after the WR-01 fix in `bc0135ce`. For `scripts/check-house-style.mjs` and `AGENTS.md` I read only the hunks this phase added.

**WR-01 is fixed, and the fix is complete.**

- **Token.** `GUARDED_STORE_CALL_TOKEN` is `/\bmakeCircuitBreaker\b|\btimeout(?:Option|OrElse)?\b/g` (`scripts/check-house-style.mjs`, the `GUARDED_STORE_CALL_TOKEN` const). The installed `effect/src/Effect.ts` exports exactly three timeout combinators (`timeout` at 8933, `timeoutOption` at 9053, `timeoutOrElse` at 9148), and the regex names all three.
- **Case.** The match is case-sensitive, so `storeCallTimeout` and `resetTimeoutMs` do not match.
- **Strings and comments.** `strip()` blanks them before counting. That keeps the `"qadi.audit.makeGuardedStoreCall"` span-name string and every doc comment out of the count.
- **Counts.** The budget counts are still right: `CircuitBreaker.ts` 1, and `GuardedStoreCall.ts` 3 (the import at line 23, the call at line 75, `timeoutOrElse` at line 83). No other file in `packages/audit/src` holds a code token.
- **Alias imports.** An import alias such as `import { timeoutOrElse as t }` still trips the gate, because the import line itself matches.
- **Table.** AGENTS.md section 6's table matches the budget, and `[guarded-store-call-table]` checks this in both directions.

**Checks run.**

- `node scripts/check-house-style.mjs < /dev/null` is green: "682 file(s) clean (3 declared switch(es), 92 type-test file(s))".
- `tsc --noEmit -p packages/audit/tsconfig.src.json` is clean.
- The five phase test files pass: 120 of 120 tests, run with `vitest --root packages/audit`.

**Source changes.**

- **`GuardedStoreCall.ts`.** `Match.tagsExhaustive` is used, with no `as`, `!` or `any`. The deadline is checked before the breaker is built, so validation order is preserved. A deadline counts as a failed attempt because the bound is inside `attempt`. The probe bound equals the deadline.
- **`AuditDecisionSinkLive.ts`.** Each port call is wrapped in `Effect.suspend`, so a synchronous throw from an adapter now lands in `Failed` and a shed call never reaches the store. Previously the call was built eagerly inside the permit's use callback. All three result matchers are module-scope `Match.type`.
- **`CircuitBreaker.ts`.** The `Admission` split keeps `probe` and `generation` off the permit without changing behaviour. The refused path now carries a `generation`, but `probe` is false there, so the release guard is a no-op.

I found no bugs, security issues or house-rule violations. Two Info items remain.

## Info

### IN-01: Changeset says "no span changes", but a new construction-time span exists

**File:** `.changeset/audit-one-guarded-store-call.md:5` (span declared at `packages/audit/src/GuardedStoreCall.ts:70`)
**Issue:** This is re-reported from the previous round because it still holds. `makeGuardedStoreCall` is `Effect.fn("qadi.audit.makeGuardedStoreCall")`. Building the sink layer now emits one such span for the trail and two more when staging is wired (stage and commit). Each is the parent of the existing `qadi.audit.makeCircuitBreaker` span. Per-record spans are unchanged. A consumer who snapshots layer-construction spans, for example a devtools or tracer test, will see three new span names while the changeset claims none.
**Fix:** Reword the changeset's last sentence, for example: "No option, export, type or metric changes; per-record spans are unchanged, and layer construction adds a `qadi.audit.makeGuardedStoreCall` span around each breaker's construction." Alternatively, make `makeGuardedStoreCall` `Effect.fnUntraced`. Be aware that this one needs a new `UNTRACED_BUDGET` entry and a benchmark first, so rewording is the cheaper option.

### IN-02: The WR-01 edit left a 155-column line in AGENTS.md and a ragged comment in the gate

**File:** `AGENTS.md:676` and `scripts/check-house-style.mjs` (the `GUARDED_STORE_CALL_BUDGET` doc comment, the line beginning "`timeoutOrElse`, which is every timeout combinator")
**Issue:** The surrounding paragraph is hand-wrapped at about 90 columns (§17). The WR-01 edit replaced words mid-line without re-flowing, leaving a 155-column line. The comment that begins "Checked in both directions, with a names guard and a check that AGENTS.md section 6's table" has the same problem. There is no behavioural effect, and `oxfmt` is not a gate.
**Fix:** Re-wrap both to about 90 columns.

---

_Reviewed: 2026-12-02_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
