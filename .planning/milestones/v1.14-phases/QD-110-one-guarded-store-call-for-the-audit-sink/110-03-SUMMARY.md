---
phase: QD-110-one-guarded-store-call-for-the-audit-sink
plan: 03
subsystem: testing
tags: [characterisation, audit, circuit-breaker, phase-script, effect]

requires:
  - phase: QD-110-one-guarded-store-call-for-the-audit-sink
    provides: "plans 01 and 02: the phase base 49e3c804 and the store-call characterisation"
provides:
  - "110-characterisation-audit.mjs: one per-file rule for every characterisation under packages/audit/test, seen failing twice"
  - "the BRKR-04 adapter and the breaker test's probe readers read the withPermit span and the transitions metric, every expected value unchanged"
affects: [QD-110 plans 04-12]

phase_base: 49e3c804865485ed199321b06aba880ffc36fc5b
plan_head_before: adf8104107fa0da0a33ad7d8f982f334007f2506
plan_head_after: 19d0a12db791f3a7333dbbc3dde7507108228f47

actuals:
  tokens: 26000
  tasks: 2
  commits: 2

tech-stack:
  added: []
  patterns:
    - "a permit's probe is read from the `qadi.audit.probe` attribute of its own `withPermit` span (`Effect.currentSpan`), and the generation as the total of the breaker's transitions metric"

key-files:
  created:
    - .planning/phases/QD-110-one-guarded-store-call-for-the-audit-sink/110-characterisation-audit.mjs
  modified:
    - packages/audit/test/CircuitBreakerTable.test.ts
    - packages/audit/test/CircuitBreaker.test.ts
    - .planning/phases/QD-110-one-guarded-store-call-for-the-audit-sink/110-RED-EVIDENCE.md

key-decisions:
  - "peek reads the span through Effect.currentSpan, so no collectingTracer was needed (the plan allowed one if currentSpan could not be read)."
  - "The audit allows a const declared one level inside an emptied describe (the helper heldStagingProbe), not only a top-level const: the plan's wording would have refused the real OA-2 move."

requirements-completed: [SCALL-01, SCALL-03, WX-06]

duration: 35min
completed: 2026-12-02
status: complete
---

# Phase 110 Plan 03: The characterisation audit and the BRKR-04 adapter Summary

**A per-file audit holding every audit characterisation to its rule (seen failing on a changed expected value and on an edit to the store-call characterisation), and the BRKR-04 adapter moved off the permit's `probe` and `generation` onto the permit's span and the transitions metric, on the unshrunk breaker with every expected value byte for byte.**

phase_base: 49e3c804865485ed199321b06aba880ffc36fc5b

## Accomplishments

- `110-characterisation-audit.mjs` prints one line per file (`unchanged`, `ok <rule>` or `FAIL <reason>`) and exits 1 on any FAIL. Clean output on the tree:

  ```
  unchanged AuditEntry.characterisation.test.ts
  unchanged AdmissionOrder.characterisation.test.ts
  unchanged StoreCallOutcomes.characterisation.test.ts
  unchanged CircuitBreakerTable.test.ts
  unchanged CircuitBreaker.test.ts
  unchanged AuditSinkDeadline.test.ts
  unchanged AuditDecisionSinkLive.test.ts
  unchanged CircuitBreakerTransition.test.ts
  unchanged CircuitBreakerOptions.test.ts
  unchanged Metrics.test.ts
  ```

  The plan says "eleven named files"; its rules name ten, and the audit prints those ten.
- Seen failing (D-03), each undone with `git checkout --`:
  - O3's `generation: 2` changed to `3`: `FAIL CircuitBreakerTable.test.ts :: changed lines outside header, imports and peek: base 149:… now 149:…`
  - one comment line appended to `StoreCallOutcomes.characterisation.test.ts`: `FAIL StoreCallOutcomes.characterisation.test.ts :: differs from its adding commit 9c9512a0`
- The OA-2 rule was also checked against a scratch of the real move (the 13 tests and the two emptied describes deleted: `ok`) and against an edited kept expected value (`FAIL`), so plans 110-06 and 110-08 can lean on it.
- Adapter (OA-1, approved 2026-12-01): passing counts before and after, `CircuitBreakerTable.test.ts` 22 and 22, `CircuitBreaker.test.ts` 28 and 28, 0 failed. The 13 `{ probe, generation }` cells pass with their literal values. Code lines reading `p.probe` or `p.generation`: 0 (base 3). The audit prints `ok` for both files.
- Discrimination: a scratch breaker annotating `qadi.audit.probe` as `false` fails 13 tests (the nine probe-true cells, the race row and three `permitOf` rows); a scratch skipping the `HalfOpen` announcement fails 19, including the generation cells F3, C1, C3 and the two probe-age rows on the generation itself. The generation reading is now derived from the announcement count (OA-1's stated cost); `CircuitBreakerTransition.test.ts` still pins `State.generation` through `step`.
- `tsc -p tsconfig.test.json --noEmit` and `node scripts/check-house-style.mjs` (680 files clean) exit 0. No file under `packages/audit/src` differs from the phase base.

## Task Commits

1. Task 1: `d3d8184b` docs(110-03): add the characterisation audit
2. Task 2: `19d0a12d` test(110-03): read a permit's probe and generation from its span and the transitions metric

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] The audit's "top-level const" allowance would have refused the real OA-2 move**
- **Found during:** Task 1, running the audit against a scratch of the move
- **Issue:** `heldStagingProbe` (with its doc comment) is declared one level inside the describe "the probe's bound comes from the sink (ADR-QD-158)", not at the top level, and only moved tests use it. A top-level-only rule fails when plan 110-08 deletes the emptied describe.
- **Fix:** the audit also allows a `const` declared one level inside an emptied describe when no line of the now file names it. Blank lines are never a change.
- **Files modified:** `110-characterisation-audit.mjs`
- **Commit:** `d3d8184b`

## Known Stubs

None.

## Threat Flags

None.

## Self-Check: PASSED

- `110-characterisation-audit.mjs`, `110-RED-EVIDENCE.md` (the Plan 03 section), `CircuitBreakerTable.test.ts` and `CircuitBreaker.test.ts` found.
- Commits d3d8184b and 19d0a12d are ancestors of HEAD; each carries one `Co-Authored-By` trailer.
- `git diff --quiet -- packages/audit/src` exits 0; `pnpm-lock.yaml` unchanged.
