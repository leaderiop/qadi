---
phase: QD-112-the-hydration-planner-returns-seeds-it-doesn-t-plant-them
plan: 05
subsystem: react
tags: [hydration, conformance, characterisation, oa-1, hseed-02, hseed-03, wx-06]

requires:
  - phase: QD-112 plan 04
    provides: planHydration returning PlannedSeed pairs; hydrateWith holding each planned seed
provides:
  - HydrationConformance hydrate side driven through hydrateDecisions on a real atom set
  - the seeds column read from planHydration(...).seeds
  - the questions asked and the seed a registry serves checked per row (replaces the pair identity check)
affects: [QD-112 plan 06]

plan_head_before: 76a8b16433e09327a6a6f5de922219c85838898c
plan_head_after: ff4e568fb933fcfb083c8c4fd74e43cd40c511eb

actuals:
  tokens: 5000
  tasks: 2
  commits: 2

key-files:
  modified:
    - packages/react/test/HydrationConformance.test.ts
    - .planning/phases/QD-112-the-hydration-planner-returns-seeds-it-doesn-t-plant-them/112-RED-EVIDENCE.md

key-decisions:
  - "OA-1 taken as approved: no file-local recording lookup; recordingLookup is left for plan 06"
  - "Questions are compared by the projection { policyTag, resource }, as the plan states; every row's entries share one question, so the projection loses nothing here"

requirements-completed: []

duration: 15min
completed: 2026-12-02
status: complete
---

# Phase QD-112 Plan 05: The conformance hydrate side Summary

**`HydrationConformance.test.ts` now reads each row's seeds from `planHydration(...).seeds` and drives `hydrateWith` through `hydrateDecisions` on a real atom set, checking pair count, questions asked and the seed a registry serves; the `pair[1] === held[at]` identity check is gone and every count, report, event and seed literal is unchanged.**

## What changed

- `hydrated(payload, onDropped)` builds a fresh `makeQadiAtoms(EvaluationServicesNone)`, runs `hydrateDecisions` on a JSON round trip of the payload inside `measured`, then builds a registry from `[atoms.subject, undefined]` (typed `InitialValues`) and the pairs, and reads each asked question's served `evaluationId` through `currentDecision`.
- The row test asserts, in order: the plan's events, the moved counts, the calls, the plan's seed ids against `row.seeds`, `pairs.length`, `asked` against the plan's distinct questions in first-seen order, and the served seeds against the last planned seed per question. A small local helper, `lastSeedPerQuestion`, computes the distinct questions.
- The throwing-reporter row also compares `asked` of the loud and quiet runs; `["x1"]` and the single `threw("onDropped", "Error: host boom")` line stay.
- Header and the `seeds` doc line say the hydrate side goes through a real atom set and the column is what the plan returns. Imports dropped `hydrateWith` and `recordingLookup`; no new `as`.
- Scratch (b) recorded in `112-RED-EVIDENCE.md` under `## Plan 05`, then reverted.

## Verification

- Conformance file: 21 / 21 (the base count). Whole react project: 51 files, 925 tests.
- `pnpm typecheck` and `node scripts/check-house-style.mjs` clean; the characterisation audit exits 0 (`ok HydrationConformance.test.ts (header, imports, the seeds doc line, the hydrated helper and two test bodies only (OA-1))`); `112-structure.mjs --check tokens` exits 0 (`.as` 1, the base's own `as const`).
- `test.recordingLookup 4` (below 9: the engine tests and the support file still name it).
- Scratch (b) (`plan.seeds.slice(0, -1)` in `hydrateWith`) failed the "entries seeded" row (`expected 1 to equal 2`) and the RED test's "holds each planned seed once" (`held` lacking `e2`); the revert left `git status --porcelain -- packages` empty.

## Deviations from Plan

None. One observation: the scratch failed more rows than the plan predicted (the one-entry `EntriesDropped` rows, the throwing-reporter row, five re-check rows), because the slice also drops a lone planned seed. The plan's two named failures are among them. In the "entries seeded" row the pair count is asserted before the served seed, so the `s1` versus `s2` comparison is not reached when the count already differs.

## Known Stubs

None.

## Threat Flags

None. `pnpm-lock.yaml` unchanged; no package installed.

## Commits

- `fc034653` test(112-05): conformance reads seeds from the plan and hydrates a real atom set
- `ff4e568f` docs(112-05): show a skipped hold failing the conformance and the planning test

## Self-Check: PASSED
