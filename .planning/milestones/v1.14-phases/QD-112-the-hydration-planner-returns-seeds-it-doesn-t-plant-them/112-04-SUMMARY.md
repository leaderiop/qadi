---
phase: QD-112-the-hydration-planner-returns-seeds-it-doesn-t-plant-them
plan: 04
subsystem: react
tags: [hydration, tracer, planner, seed-lookup, hseed-01, hseed-02]

requires:
  - phase: QD-112 plan 03
    provides: the characterisation audit and the RED test
provides:
  - planHydration(payload, subject) returning PlannedSeed pairs and no lookup
  - hydrateWith as the one place a planned seed is opened and held, before it emits
  - HydrationSeedLookup taking the AskedQuestion; the atom set's closure over the book
affects: [QD-112 plans 05 through 11]

phase_base: 2f4110485f49d0d5493d19a3f66889867a4a753a
plan_head_before: 6a2ca9a9022e1c597a51f530d581b361b5baef62
plan_head_after: 9d66e80f19efb11904ed17b19d6d3660301bfda6

actuals:
  tokens: 9000
  tasks: 2
  commits: 2

key-files:
  modified:
    - packages/react/src/HydrationEngine.ts
    - packages/react/src/SeededQuestion.ts
    - packages/react/src/QadiAtoms.ts
    - packages/react/test/support/hydrationPlan.ts
    - packages/react/test/HydrationPlan.test.ts
    - packages/react/test/HydrationPlanHasNoEffect.test.ts
    - packages/react/test/HydrationConformance.test.ts
    - .planning/phases/QD-112-the-hydration-planner-returns-seeds-it-doesn-t-plant-them/112-RED-EVIDENCE.md

key-decisions:
  - "No pinned literal moved: the golden's 43 rows, the conformance rows and the engine tests are unchanged; only adapters and the plan record changed"
  - "planRecord.hydration lost its recording-lookup argument and its two consistency checks (OA-3), because their subject, a lookup the planner called, no longer exists"

requirements-completed: []

duration: 20min
completed: 2026-12-02
status: complete
---

# Phase QD-112 Plan 04: The tracer Summary

**`planHydration` now takes no lookup and returns its verified seeds as `[question, seed]` values; `hydrateWith` maps them through `seedFor(question).hold(seed)` in plan order, then emits, and the RED test is green with every pinned literal unchanged.**

## Accomplishments

- `PlannedSeed` and the seeds-valued `HydrationPlan` are exported in place from `HydrationEngine.ts` (an `import type` of `AskedQuestion` from `QuestionBook.ts`, no cycle) and named by neither the barrel nor the `exports` map. The planner's decode, subject check, agreement and rebuild are untouched; `Seeded.count` is `seeds.length`.
- `HydrationSeedLookup` is `(question: AskedQuestion) => SeedSlot`, directly after `SeedSlot`; `QadiAtoms.hydrate` passes `(question) => book.open(question).seed`.
- Verification: the react project is 51 files / 925 tests green; the RED test 4 of 4, the golden 43 of 43; `pnpm typecheck`, `pnpm lint` (exit 0, no `packages/` finding), house-style (`683 file(s) clean`, budget 8/3/2), `pnpm circular` (no cycle), `112-structure.mjs --check src` and `--check tokens`, and `112-characterisation-audit.mjs` all exit 0. `git diff <phase_base> -- packages/react/src/index.ts packages/react/package.json` is empty and `packages/react/src` holds 22 files, as at the base. `pnpm-lock.yaml` is unchanged.
- Scratches (a) emit before hold, (c) count from `entries.length` and (d) planner call in a helper were each seen failing (RED test 3; 8 or more golden rows; `[hydration-seam-calls]`) and reverted. Evidence is in `112-RED-EVIDENCE.md` under `## Plan 04: the tracer`.

## Task Commits

1. Task 1, the slice: `80182a0e`
2. Task 2, the evidence: `9d66e80f`

## Deviations from Plan

None - plan executed exactly as written. Seven files changed in one commit, over the five-file sizing rule, as the plan's flagged assumption states: splitting would leave a commit that does not compile.

## Notes for later plans

- `recordingLookup` and `SeedCall` keep their exports and now take the question; `HydrationEngine.test.ts`, `HydrationSeedFields.test.ts` and the conformance `hydrated` helper still use them until plan 06.
- `planOf(_book, payload)` in the RED test keeps its unused `book` parameter so only its adapter lines changed (R8).

## Known Stubs

None.

## Threat Flags

None. No package was installed and `pnpm-lock.yaml` is unchanged.

## Self-Check: PASSED

Both commits are ancestors of HEAD, `112-04-SUMMARY.md` and the evidence section exist, and `git status --porcelain -- packages` is empty.
