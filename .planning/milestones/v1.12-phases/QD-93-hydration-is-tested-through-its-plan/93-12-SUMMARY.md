---
phase: QD-93-hydration-is-tested-through-its-plan
plan: 12
subsystem: react
tags: [hydration, fold, dehydrateDecisions, seam-budget, docs]
status: complete

requires:
  - phase: QD-93 plan 09
    provides: "the per-side emitters, so dehydrateDecisions calls emitDehydrate directly"
  - phase: QD-93 plan 11
    provides: "no test names the internal dehydrate name any more"
provides:
  - "dehydrateDecisions is the one dehydrate entry point: planner call, emitDehydrate with the leftOut reporter, payload"
  - "engine header and both planners' docs say where the guarantee lives (pure plan, one caller, closed exports map)"
  - "the seam rule's names and AGENTS.md section 13's table follow the fold, counts unchanged at 8/3/2"
  - "madge verdicts of the two plan 11 commits and the fold, and the surface compare, in 93-RED-EVIDENCE.md"
affects: [QD-93 plan 13, QD-93 plan 14, QD-93 plan 15]

actuals:
  tokens: 6000
  tasks: 2
  commits: 2
plan_head_before: 356daf5d1d70e2273eda59e8be565254810080e1
plan_head_after: 6093cd2847916547979891984fbcd04faa036ec0

tech-stack:
  added: []
  patterns: ["a pure planner is exported for tests and has exactly one caller in package source, held by a budget"]

key-files:
  created: []
  modified:
    - packages/react/src/HydrationEngine.ts
    - scripts/check-house-style.mjs
    - AGENTS.md
    - .planning/phases/QD-93-hydration-is-tested-through-its-plan/93-RED-EVIDENCE.md

key-decisions:
  - "The internal dehydrate name is deleted, not aliased; dehydrateDecisions' public contract text is kept word for word and gains the deleted function's sentences"
  - "Spec text naming retired seams (invariants, behaviors, traceability, ADR notes) is left to plans 14 and 15, which own those rows and the ids; this plan edits no spec file (decided autonomously)"

requirements-completed: []

duration: 15 min
completed: 2026-11-27
---

# Phase 93 Plan 12: Fold the internal dehydrate name into dehydrateDecisions Summary

One public function, `dehydrateDecisions`, now holds the dehydrate planner call, the `emitDehydrate` call and the whole contract; the surface is byte-for-byte unchanged (943 documented exports).

## Accomplishments

- Deleted the internal dehydrate function. `dehydrateDecisions` runs `planDehydration(entries, options?.includeTrace ?? false)`, `emitDehydrate(plan.events, { leftOut: reporterFor(SIGNALS.DehydrationDropped, "dehydrateDecisions", options?.onDropped) })`, returns `plan.payload`. Its TSDoc keeps the public contract and gains the subject-filter/envelope and counts-after-payload sentences, and names `hydrateWith` as its mirror; `hydrateWith`'s doc names `dehydrateDecisions` as its mirror.
- Rewrote the engine header and both planners' docs: a plan is pure, its entry point is its one caller in the package (held by `HYDRATION_SEAM_BUDGET`), and consumers cannot reach it because the exports map is closed. The "Private on purpose", "Private, like" and "module-private planner" sentences are gone.
- `HYDRATION_SEAM_BUDGET_NAMES` names `dehydrateDecisions`; AGENTS.md section 13's engine reason names both entry points. Counts did not move (engine 8, event 3, seeded question 2), as the rule measured.
- Madge verdicts for `bc413ce6`, `c377ec25` and the fold recorded; `barrel` shows `index.ts` is the base's, the built surface equals `93-surface-base.json`, gate 13 prints 943.

## Verification

tsc (react src), react vitest project (729 passed), `Hydration.tst.ts` tstyche (9 passed), house-style (652 files clean), `pnpm circular` (no cycle), `93-check.mjs` `shape`, `seam`, `scan-forbidden`, `unchanged index.ts package.json`, `plan-golden-held`, `barrel`, `trailers`, `commit` for both subjects, `93-earlier-checks.mjs` (73 runs match), `check-api-surface.mjs` (943).

## Task commits

- `cdfd8246` refactor(93-12): fold the internal dehydrate name into dehydrateDecisions
- `6093cd28` docs(93-12): record the fold's madge verdict and surface compare

## Deviations from Plan

None - plan executed exactly as written. One note: `93-check.mjs commit` is a read-only judge (it never commits), so the commits were made with plain `git commit` and then judged by it.

## Decided autonomously

- The spec/ mentions of the retired names (`invariants.md` INV-QD-022/045/251/385/386, `behaviors/19-hydration.md`, `traceability.md` rows, ADR-QD-052/078/183 notes, `spec/README.md` CCR rows) are not touched here: the plan's file list excludes `spec/`, and plans 14 and 15 restate those rows in place under the reserved ids. `packages/react/CHANGELOG.md` mentions the deleted name as history and stays. The root `README.md` was not read or edited.

## Known Stubs

None.

## Threat Flags

None. The fold moves the body unchanged (subject filter and `includeTrace` stay in the planner); the react suite, including the seed-field byte pin and the plan golden, is green.

## Self-Check: PASSED

Both commits are ancestors of HEAD; `HydrationEngine.ts`, `check-house-style.mjs`, `AGENTS.md` and `93-RED-EVIDENCE.md` exist and hold the changes.
