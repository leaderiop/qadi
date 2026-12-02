---
phase: QD-112-the-hydration-planner-returns-seeds-it-doesn-t-plant-them
plan: 06
subsystem: react
tags: [hydration, tests, characterisation, oa-2, oa-3, hseed-02, hseed-03]

requires:
  - phase: QD-112 plan 05
    provides: the real-atom-set pattern (`makeQadiAtoms(EvaluationServicesNone)` through `hydrateDecisions`)
provides:
  - HydrationEngine.test.ts and HydrationSeedFields.test.ts reading seeds from planHydration(...).seeds
  - the recording lookup and SeedCall deleted from test/support/hydrationPlan.ts
  - the golden's resource row retitled (OA-3)
affects: [QD-112 plan 07]

plan_head_before: 839b8eab2e86d682c9b55905dcff1bd0cf36ae1d
plan_head_after: 82039a0d56075161696ac9e0122a451bc9000012

actuals:
  tokens: 6000
  tasks: 2
  commits: 2

key-files:
  modified:
    - packages/react/test/HydrationEngine.test.ts
    - packages/react/test/HydrationSeedFields.test.ts
    - packages/react/test/support/hydrationPlan.ts
    - packages/react/test/HydrationPlan.test.ts

key-decisions:
  - "OA-2 and OA-3 taken as approved on 2026-12-02; neither fallback was used"
  - "The mark describe's `hydrated` helper returns the plan's `seeds` plus the `pairs` and `drops` of a hydrateDecisions run on a fresh real atom set"

requirements-completed: []

duration: 15min
completed: 2026-12-02
status: complete
---

# Phase QD-112 Plan 06: Engine tests read the plan, the recording double goes Summary

**The six OA-2 engine tests and `seedsOf` now read a seed's content from `planHydration(payload, alice).seeds` and drive `hydrateWith` only through `hydrateDecisions` on a real atom set; `recordingLookup` and `SeedCall` are deleted and the golden's resource row is retitled.**

## What changed

- `HydrationEngine.test.ts`: "keeps the first subject's entries, counts and reports the rest, and round-trips" asserts tags, evaluation ids, disclosures, question policy tags, resources and the absent `"e3"` on the plan's seeds, then asserts seeded +2, no drop and two pairs from a real atom set, and `atoms.asked()` as `HasPermission` then `HasRole` with `{ id: "doc-1" }`. The two pair-atom identity assertions are gone. The disclose test, the nameless-payload test and the ADR-QD-214 describe (no `seedLookup`; `hydrated` reads seeds from the plan and drops from `hydrateDecisions`) keep every literal and title.
- `HydrationSeedFields.test.ts`: `seedsOf` returns `planHydration(payload, alice).seeds.map(([, seed]) => seed)`; the pair-count line is removed; the property and the golden are untouched.
- `test/support/hydrationPlan.ts`: the recording-lookup section, `SeedCall` and `recordingLookup` are deleted, the header now says a hydration is reported as the seeds its plan returns, and the unused imports are dropped.
- `HydrationPlan.test.ts`: the row is titled "an entry's resource is planned with its policy" (OA-3); its expected value is untouched.

## Verification

- Task 1 files: 19 passed. Whole react project: 925 passed (the golden's 43 included).
- `pnpm typecheck` and `pnpm lint` exit 0 (no unused import); `node scripts/check-house-style.mjs` prints its one clean line (683 files); the characterisation audit exits 0 after each commit; `112-structure.mjs --check tokens` exits 0, and `HydrationEngine.test.ts` `async`/`await` stay at 4.
- `112-structure.mjs --check test`: `test.recordingLookup 0`, `test.seedCall 0`, `test.supportInitialValues 0`. The one key off its head value is `test.lookupFiles` = `HydrationPlanHasNoEffect.test.ts`; the head value adds `HydrationEvent.tst.ts` once plan 07 lands the type pin (expected before 07).
- `/usr/bin/grep -rn "recordingLookup\|SeedCall" packages features` finds nothing outside build output. `git diff HEAD -- AGENTS.md scripts/check-house-style.mjs` is empty; the seam budget is unchanged.

## Deviations from Plan

None - plan executed exactly as written.

## Known Stubs

None.

## Threat Flags

None.

## Self-Check: PASSED
