---
phase: QD-110-one-guarded-store-call-for-the-audit-sink
plan: 07
subsystem: audit
tags: [audit, circuit-breaker, guarded-store-call, house-style, type-pin]

requires:
  - phase: QD-110-one-guarded-store-call-for-the-audit-sink
    provides: "plan 06: the deadline matrix lives in GuardedStoreCall.test.ts and a doubled bound fails its rows"
provides:
  - "a type pin that refuses a probe bound passed to makeGuardedStoreCall, through Params<...> with its positive twin"
  - "GUARDED_STORE_CALL_BUDGET and its three checks: the breaker's constructor and the store-call timeout are counted per file in packages/audit/src"
affects: [QD-110 plans 08-12]

phase_base: 49e3c804865485ed199321b06aba880ffc36fc5b
plan_head_before: dacae3a09629053e1ef3cedc9be6ebf10bec7073
plan_head_after: 61066e41109557e7736f81b0a37ffc58f7435937

actuals:
  tokens: 9000
  tasks: 2
  commits: 3

tech-stack:
  added: []
  patterns:
    - "a negative pin on a function that returns an Effect goes through a local Params<F>, one positive and one negative call on the same subject in one test"
    - "an exact-count token budget over packages/audit/src with a names guard and an AGENTS.md table check, modelled on HYDRATION_SEAM_BUDGET"

key-files:
  created:
    - packages/audit/test/GuardedStoreCall.tst.ts
  modified:
    - scripts/check-house-style.mjs
    - AGENTS.md
    - .planning/phases/QD-110-one-guarded-store-call-for-the-audit-sink/110-RED-EVIDENCE.md

key-decisions:
  - "The new rule scans code lines with comments and strings blanked (the per-line scan's own strip), so the sink's doc comment that names Effect.timeoutOrElse does not count and the budget is 1 and 3."
  - "The bound in the pin is a declared Duration value, not Duration.zero, because a type test needs only the type."

requirements-completed: []

duration: 20min
completed: 2026-12-02
status: complete
---

# Phase 110 Plan 07: The type pin and the gate Summary

**A probe bound passed to `makeGuardedStoreCall` no longer compiles (pin through `Params<...>` with its twin), and a second production caller of `makeCircuitBreaker` or `timeoutOrElse` in `packages/audit/src` fails the merge gate in both directions.**

## Accomplishments

- `packages/audit/test/GuardedStoreCall.tst.ts`: one test holding the positive call (the valid options) and the negative call (the same options plus `probeBound`), both on `Params<typeof makeGuardedStoreCall>`. `NOT_CALLABLE_PIN_BUDGET` and AGENTS.md section 6's type-pin table gained the row `1 | 0`, in alphabetical place, in the same commit. `pnpm test:tstyche` passes both passes (91 files) and house style prints 682 files clean.
- `GUARDED_STORE_CALL_BUDGET` (`CircuitBreaker.ts`: 1, `GuardedStoreCall.ts`: 3, read from the files on blanked code: the constructor's declaration; the import, the one call and the one `Effect.timeoutOrElse`), its names map, `GUARDED_STORE_CALL_TOKEN`, `GUARDED_STORE_CALL_LINES`, the checks `[guarded-store-call]`, `[guarded-store-call-names]` and `[guarded-store-call-table]`, the sixteenth entry in the header's list, and AGENTS.md section 6's paragraph and `| Guarded store call | Count | Why |` table. Test scope is not scanned.
- `pnpm lint` exits 0; no other budget's count or row changed.

## The five recorded failures (`110-RED-EVIDENCE.md`, Plan 07)

1. `[not-callable-pin]` for the new `.tst.ts` before its budget row: `1 negative callable and 0 negative constructable pin(s); NOT_CALLABLE_PIN_BUDGET says none.`
2. `pnpm test:tstyche` under a scratch `probeBound?: Duration.Duration` on `GuardedStoreCallOptions`: exit 1 in both passes, `Type is callable with the given argument.` at `GuardedStoreCall.tst.ts:28:58`, test "a guarded store call takes no probe bound: its deadline is the bound". Undone.
3. `[guarded-store-call]` with a scratch token in the sink (`AuditDecisionSinkLive.ts:307`), and with a fourth token in the guarded module (`declares 3 ..., found 4 at line(s) 23, 75, 83, 114`), and with the count moving down (`found 2 at line(s) 23, 75`).
4. `[guarded-store-call-names]` with `makeGuardedStoreCall` renamed in the names map.
5. `[guarded-store-call-table]` with the `GuardedStoreCall.ts` row's count moved to 4 in AGENTS.md.

Every scratch was undone with `git checkout -- <that file>`; `git diff --quiet -- packages scripts AGENTS.md` exits 0 and house style is clean.

## Task Commits

1. Task 1: `ead54e36` test(110-07): refuse a probe bound passed to a guarded store call
2. Task 2: `cb3dabe9` chore(110-07): gate the audit breaker's construction to the guarded store call
3. Task 2 evidence: `61066e41` docs(110-07): record the guarded-store-call gate failing once per check

## Deviations from Plan

None - plan executed as written. Adjustments that change no expected value: the pin's bound is a `declare`d `Duration.Duration` rather than the value `Duration.zero`, and the gate's extra scratches (count 4, count down) were run in addition to the plan's three, because the plan names both directions.

## Known Stubs

None.

## Threat Flags

None.

## Self-Check: PASSED

- `packages/audit/test/GuardedStoreCall.tst.ts`, the `GUARDED_STORE_CALL_BUDGET` declaration and AGENTS.md's `| Guarded store call | Count | Why |` table found.
- Commits ead54e36, cb3dabe9 and 61066e41 are ancestors of HEAD; each carries one `Co-Authored-By` trailer.
- `git diff --quiet -- packages/audit/src` exits 0.
