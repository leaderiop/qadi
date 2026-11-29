---
phase: QD-106-audit-staging-has-its-own-breaker
plan: 06
subsystem: audit
tags: [circuit-breaker, metrics, transitions]
requires: ["106-03", "106-04", "106-05"]
provides:
  - "CircuitBreakerOptions.transitions (required Metric.Frequency); trailBreakerTransitionsTotal (renamed); stagingBreakerTransitionsTotal (id qadi_audit_staging_circuit_breaker_transitions_total)"
affects: [106-07, 106-12]
key-files:
  modified:
    - packages/audit/src/CircuitBreaker.ts
    - packages/audit/src/AuditDecisionSinkLive.ts
    - packages/audit/test/CircuitBreaker.test.ts
    - packages/audit/test/CircuitBreakerTable.test.ts
    - packages/audit/test/CircuitBreakerOptions.test.ts
    - packages/audit/test/Metrics.test.ts
    - spec/behaviors/25-inspection.md
    - scripts/check-house-style.mjs
    - .changeset/audit-options-refused-when-built.md
key-decisions:
  - "A breaker is told its transitions metric (required option); the module declares no implicit one, so the staging breaker of plan 106-07 reports to its own series."
status: complete
plan_head_before: 59cc987617c67a9f0eef0e5fa2ad1a8c632b5e3d
plan_head_after: 07ad07e93f5446b82c5a838efc0ebb3e0beabc0f
commits: 3
duration: 12min
completed: 2026-11-28
actuals:
  tokens: 6000
  tasks: 3
  commits: 3
---

# Phase 106 Plan 06: The staging breaker's own transitions metric Summary

`makeCircuitBreaker` takes its transitions metric as a required option; the trail's declaration keeps its id and description as `trailBreakerTransitionsTotal`, the staging one is declared once as `stagingBreakerTransitionsTotal`, listed in the inspection table and pinned.

## Commits

- `5e784c05` `refactor(106-06): a breaker is told its transitions metric`: the option, `announceTransition(transitions, to)`, the rename (with a one-commit `transitionsTotal` bridge, accepted by `pnpm lint`), the sink's pass-through, and every test breaker's `transitions: trailBreakerTransitionsTotal`.
- `57764ea6` `feat(106-06): the staging breaker's transitions metric, declared once and listed`: the staging declaration, the bridge deleted, `Metrics.test.ts` pin and renamed reads, the inspection table (Rev 1.43), `METRIC_ID_LITERAL_BUDGET` entry 4 to 5, and the changeset line that named `transitionsTotal`.
- `07ad07e9` `test(106-06): a breaker reports only to the metric it is given`: the invariant row, nothing removed.

## Moved assertions (all class (b), the renamed metric export; no assertion, expected value or title changed)

Import and read of `transitionsTotal` became `trailBreakerTransitionsTotal`:

- `packages/audit/test/CircuitBreaker.test.ts:13` (import), `:310`, `:372`, `:388`, `:519`, `:718` (reads).
- `packages/audit/test/CircuitBreakerTable.test.ts:8` (header comment), `:25` (import), `:103` (`announced`).
- `packages/audit/test/Metrics.test.ts:10` (import, now also `stagingBreakerTransitionsTotal`), `:44` (comment), `:60`, `:83`, `:108`, `:157`, `:173` (reads), `:112-115` (the id/type/description pin, same literals).

Non-moves: each `OPTIONS` const gained `transitions: trailBreakerTransitionsTotal` (CircuitBreaker.test.ts:16, CircuitBreakerTable.test.ts:28, CircuitBreakerOptions.test.ts:29) and a second import line in `CircuitBreakerOptions.test.ts` and for `stagingBreakerTransitionsTotal` in `CircuitBreakerTable.test.ts` (kept as separate lines so no import is removed). Added: `Metrics.test.ts:128` staging pin, and the invariant row at the end of `CircuitBreakerTable.test.ts`.

## Budget change

`scripts/check-house-style.mjs` `METRIC_ID_LITERAL_BUDGET["packages/audit/test/Metrics.test.ts"]`: 4 to 5, comment now names the five pins (AX-04: this budget has no AGENTS.md table).

## Verification

- `pnpm typecheck`, `pnpm lint` (house-style clean, `[metric-table]`/`[metric-declaration]` pass), `node scripts/spec-revise.mjs --check` pass.
- `pnpm vitest run packages/audit`: 780 pass, exactly the two staging regressions red, none outside them, no unloaded file.
- `git grep -nw transitionsTotal -- packages .changeset` prints nothing (history rows in `spec/` still name it, as change history).
- Task 1 check: no removed test line other than an import or read of the renamed export, an options const or an option object; Task 3 diff removes nothing.

## Deviations from Plan

None - plan executed as written. The Task 1 commit was amended once before moving on to keep `CircuitBreakerOptions.test.ts`'s `makeCircuitBreaker` import line intact (the plan's own removed-line check would otherwise have flagged it).

## Known Stubs

None.

## Threat Flags

None.
