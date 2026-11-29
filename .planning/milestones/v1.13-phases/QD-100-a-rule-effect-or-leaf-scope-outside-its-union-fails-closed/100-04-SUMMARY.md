---
phase: QD-100-a-rule-effect-or-leaf-scope-outside-its-union-fails-closed
plan: 04
subsystem: devtools
tags: [fail-closed, closed-union, rule-effect, remedies, gate-14, effect-v4]

requires:
  - phase: QD-100 plan 02
    provides: effectiveEffect exported from @qadi/core
provides:
  - devtools Remedies reading a rule effect through effectiveEffect
  - gate 14 importing and calling effectiveEffect from the packed @qadi/core
affects: [100-05, 100-06]

phase_base: f97ff6cee1d2fc80df133f2ca5ffb7d14e91d083
plan_head_before: 1bded1a828f689f4a7c0b3c7f0b73c84a448f14f
plan_head_after: 5bd7bfa3

estimate:
  tokens: 60000
  tasks: 2
actuals:
  tokens: 2500
  tasks: 2
  commits: 2

tech-stack:
  added: []
  patterns:
    - "devtools reads a core fact through core's one normaliser instead of comparing the raw value"

key-files:
  created: []
  modified:
    - packages/devtools/src/model/Remedies.ts
    - scripts/check-package-install.mjs

key-decisions:
  - "PortReading.ts left unedited (CONTEXT D-09): it reads a span-derived scope that is closed by construction."
  - "The gate-14 expects feed a value outside the union through JSON.parse('\"Xor\"'), so the consumer needs no cast."

requirements-completed: [EFFX-03, AX-07]

duration: 5min
completed: 2026-11-27
status: complete
---

# Phase 100 Plan 04: devtools remedies read the evaluated effect Summary

**`Remedies.ts`'s `Rules` arm keeps the rows `effectiveEffect` reads as Permit, and gate 14's packed consumer imports and calls `effectiveEffect`, so a root that drops the export fails the gate.**

## Accomplishments

- `Remedies.ts`: `effectiveEffect` added to the existing named `@qadi/core` import (alphabetical); `requirementCases.Rules` filters on `effectiveEffect(rule.effect) === "Permit"`, comment extended by one sentence (ADR-QD-213). No raw effect comparison is left in `packages/devtools/src`'s remedies; `PortReading.ts` has no diff from the phase base.
- `check-package-install.mjs`: `RUNTIME_PROBES = ["PORT_NAMES", "effectiveEffect", "tabulatePorts"]`; the consumer imports `effectiveEffect` and expects `"Deny"` for an out-of-union value and `"Permit"` for `"Permit"`.
- Verification: the four devtools test files (165 tests) pass; `pnpm typecheck` and `pnpm spec:package` exit 0 (9 packages pack, resolve and authorize, 529 runtime exports).

## Task Commits

1. **Task 1 (tracer): devtools remedies read the evaluated effect** - `59854163` (refactor)
2. **Task 2: gate 14 probes effectiveEffect** - `5bd7bfa3` (test)

## Deviations from Plan

None - plan executed as written. The tracer's `<verify>` passed end to end before Task 2.

## Issues Encountered

None. `pnpm spec:verify` stays red until 100-05 adds the CCR-QD-492 row; not run or fixed here.

## Known Stubs

None.

## Threat Flags

None. T-100-11 and T-100-12 are mitigated as the plan's register specifies.

## Self-Check: PASSED

- Files exist: `packages/devtools/src/model/Remedies.ts`, `scripts/check-package-install.mjs`
- Commits exist: `59854163`, `5bd7bfa3`
- `PortReading.ts` has no diff from the phase base
