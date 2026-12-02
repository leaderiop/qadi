---
phase: QD-112-the-hydration-planner-returns-seeds-it-doesn-t-plant-them
plan: 07
subsystem: react
tags: [hydration, type-pins, tstyche, stryker, hseed-02, wx-04, wx-06]

requires:
  - phase: QD-112 plan 06
    provides: the engine tests read the plan; `test.lookupFiles` waiting for `HydrationEvent.tst.ts`
provides:
  - three positive type pins in HydrationEvent.tst.ts (planner parameters, plan seeds, lookup parameter)
  - HydrationPlanHasNoEffect.test.ts named as a covering test in stryker.react.mjs's header
  - scratch (e1)-(e3) evidence that each pin fails against the shape it replaced
affects: [QD-112 plan 08]

plan_head_before: 81bc35e402bfc339dfb71061c15cc7267964abbf
plan_head_after: 96c34dca0f729ce0786fd4a4936877ec65d03674

actuals:
  tokens: 3000
  tasks: 2
  commits: 2

key-files:
  modified:
    - packages/react/test/HydrationEvent.tst.ts
    - stryker.react.mjs
    - .planning/phases/QD-112-the-hydration-planner-returns-seeds-it-doesn-t-plant-them/112-RED-EVIDENCE.md

key-decisions:
  - "Only positive pins were added, so NOT_CALLABLE_PIN_BUDGET and its AGENTS.md table are unchanged"
  - "stryker.react.mjs changed in its header comment only; mutate list and thresholds untouched"

requirements-completed: []

duration: 10min
completed: 2026-12-02
status: complete
---

# Phase QD-112 Plan 07: The type pins Summary

**`HydrationEvent.tst.ts` now pins, positively, that `planHydration` takes only `[payload, subject]`, that `HydrationPlan["seeds"]` is `ReadonlyArray<PlannedSeed>` and that the seed lookup takes `[question: AskedQuestion]`; each pin was shown failing against its old shape.**

## Accomplishments

- One new `test(` block in `packages/react/test/HydrationEvent.tst.ts` with the three `toBe` pins and the `import type` lines they need; no existing line changed.
- `stryker.react.mjs`: `HydrationPlanHasNoEffect.test.ts` added to the header's covering-test list (re-wrapped lines are all header comment lines).
- `112-RED-EVIDENCE.md` gained `## Plan 07: the type pins` with scratch (e1), (e2), (e3), each quoting tstyche's failing line; every scratch was reverted (`git status --porcelain -- packages` empty).

## Verification

- `pnpm test:tstyche`: exit 0, both passes (floatingEffect off, then on); 92 files.
- `node scripts/check-house-style.mjs`: `683 file(s) clean (3 declared switch(es), 92 type-test file(s))`.
- `pnpm typecheck` clean; `pnpm lint` shows only warnings in untracked `.codex/` files.
- `112-characterisation-audit.mjs` exit 0 (`HydrationEvent.tst.ts: added lines only, none negative`); `112-structure.mjs --check test` and `--check all` exit 0, `test.lookupFiles HydrationEvent.tst.ts,HydrationPlanHasNoEffect.test.ts`.

## Deviations from Plan

None in the code. The e2 and e3 scratches first failed on an unused-import diagnostic instead of the pin (the edit left the original import unused); they were re-run with an exported alias keeping the import used, and the evidence records the pins' own failing lines.

## Known Stubs

None.

## Self-Check: PASSED

- `6b515e63` (test) and `96c34dca` (docs) are on `arch-wave-18`; both messages carry one trailer.
- No package installed; `pnpm-lock.yaml` unchanged.
