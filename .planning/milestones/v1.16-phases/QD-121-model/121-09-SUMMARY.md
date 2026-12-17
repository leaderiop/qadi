---
phase: QD-121-model
plan: 09
subsystem: effect-ui
tags: [effect-ui, hydration, metrics, drop-reasons, house-style]

requires:
  - phase: QD-121-model
    provides: "ADR-QD-240 and the gate registration (plans 01 to 08)"
provides:
  - "packages/effect-ui/src/HydrationCounts.ts: the one effect-ui writer of core's five hydration counters, off-fiber into the default registry"
  - "StaticPayload and PayloadWithFailure: the tenth and eleventh rows of HYDRATION_DROP_TABLE (kind payload), with react's PayloadRefusalReason excluding exactly those two"
  - "readPageState counts a refusal as one drop under a mapped reason and an adoption as seeded entries; pageStateRefusalsTotal is deleted"
  - "house-style rule effect-ui-hydration-counts with planted self-tests"
  - "a BDD scenario reading the counts through devtools' hydrationActivity"
affects: [QD-121 plans 10 to 20, the dock's hydration block for Effect UI pages]

requirements-completed: [DVMOD-06]

actuals:
  tokens: 30000
  tasks: 3
  commits: 5

plan_head_before: af97bf2c5c5a9a9ee27a7878ba84da9a68e1d750
plan_head_after: 75f7cddf0fdd3a5a06005f127d571e0ccca7bec0

tech-stack:
  added: []
  patterns:
    - "An off-fiber updateUnsafe with Context.empty() writes the default registry, so a host MetricRegistry cannot detach the dock's reader"

key-files:
  created:
    - packages/effect-ui/src/HydrationCounts.ts
    - packages/effect-ui/test/HydrationCounts.test.ts
  modified:
    - packages/core/src/HydrationMetrics.ts
    - packages/react/src/HydrationEvent.ts
    - packages/effect-ui/src/PageState.ts
    - packages/effect-ui/src/DecisionLayer.ts
    - packages/effect-ui/src/BindingMetrics.ts
    - scripts/check-house-style.mjs
    - features/features/effect-ui-page-state/effect-ui-page-state.feature
    - features/features/effect-ui-page-state/effect-ui-page-state.steps.test.ts

key-decisions:
  - "dropReasonOf (the Match.tagsExhaustive refusal-to-reason table) lives in PageState.ts beside PageStateRefusal, not in HydrationCounts.ts, because PageState imports the counters and the other direction is an import cycle"
  - "readingOf returns the adopted entry count beside the reading, so PageStateReading's public shape is unchanged"

duration: 35 min
completed: 2026-12-05
status: complete
---

# Phase QD-121 Plan 09: Effect UI hydration counts Summary

**One effect-ui module writes core's five hydration counters into the default registry; a refused page state is a hydration drop under a closed mapping, the separate refusal counter is gone, and a scenario reads it all through `hydrationActivity`.**

## Accomplishments

- `HydrationCounts.ts`: `countDehydrated`, `countSeeded`, `countDropped`, `countRecheck`, `countMismatch`, each an off-fiber `updateUnsafe(..., Context.empty())`. `DecisionLayer` counts a re-check, a mismatch and one dehydrated entry per server-role seed through it; `readPageState` counts `Fresh` as one drop and `Adopt` as its decision entry count.
- Core's drop table gains `StaticPayload` and `PayloadWithFailure` (kind `payload`, appended after `PayloadTooDeep`); react's `PayloadRefusalReason` is `Exclude<HydrationDropReasonOf<"payload">, "StaticPayload" | "PayloadWithFailure">`, so `PAYLOAD_PRODUCERS` is unchanged.
- `pageStateRefusalsTotal` and its metric-table row are deleted; `[metric-table]` passes.
- Rule `effect-ui-hydration-counts`: only `HydrationCounts.ts` may name the five counters in `packages/effect-ui/src`, with self-test plants in both directions.
- Scenario "Every page-state refusal is counted as a hydration drop the dock reads": six refusals and one adoption, read through `hydrationActivity` (`dropped` +6 under the mapped reasons, `seeded` +2).
- Specs: 19-hydration amendment (eleven reasons), 35-effect-ui BEH-QD-896 counting sentence, overview drop-reason row, traceability, CCR-QD-536 README row, website effect-ui page; each bumped with `spec-revise.mjs`.

## Task Commits

1. Task 1 (tracer): `a20ad02c`
2. Task 2: `6ba1f910`
3. Task 3: `278b3263`
4. Row 18 pin ripple: `75f7cddf` (the orchestrator's approval record `28d36da6` sits between)

## Expectation changes

Row 11 (`packages/effect-ui/test/PageState.test.ts`): title "each Fresh reading counts one under its refusal's tag, and an adopted one counts none" became "... under its refusal's mapped reason, ..."; the reading moved from `pageStateRefusalsTotal` keyed by tag to `hydrationDroppedTotal` keyed by reason (NotJson and Malformed to `MalformedPayload`, TooDeep to `PayloadTooDeep`, ForeignSubject to `PayloadSubjectMismatch`, Static to `StaticPayload`, Failure to `PayloadWithFailure`); "one more under its reason, one more in total, none for an adopted page" is unchanged; the `BindingMetrics` import is gone.

Row 12: `Recheck.test.ts` and `hydration/StartupRecheck.test.ts` are unedited (empty diff against the base) and pass. No `hydrationRechecksTotal` or `hydrationMismatchesTotal` value moved.

Row 16:
- core `HydrationMetrics.test.ts`: REASONS and the `NINE` list (renamed `ELEVEN`) gain the two reasons, `pinned` gains two meaning rows, count 9 to 11, "NINE preregistered" titles say eleven.
- core `HydrationMetrics.tst.ts`: the three written-out unions gain the two reasons.
- react `Hydration.tst.ts`: the partition pin is `PayloadRefusalReason | EntryDropReason | "StaticPayload" | "PayloadWithFailure"` equal to `ClientHydrationDropReason`; two new pins state the exclusion is exactly those two.
- react `HydrationBuckets.test.ts`: the expected reasons exclude the two by name; title now "holds every reason core states that this package can receive, exactly once".
- react `HydrationConformance.test.ts`: `REASON_SET` gains the two (no snapshot files exist).
- devtools `Hydration.test.ts`: `hydrationDropReasons.length` 9 to 11, comment updated.
- react `HydrationBuckets.tst.ts`: no change needed.

Row 18 (approved 2026-12-05, commit `28d36da6`):
- `packages/devtools/test/react/QuestionsPanel.feed.characterisation.test.tsx`: in the 15 GOLDEN strings "All 9 reasons are watched" became "All 11 reasons are watched", nothing else in any string; a dated exception line was added to the header.
- `features/features/hydration-counts/hydration-counts.feature` line 121: "all 9 drop reasons appear" became "all 11 drop reasons appear" (the step file needed no change).

## Deviations from Plan

**1. [Rule 3 - Blocking] `dropReasonOf` lives in `PageState.ts`, not `HydrationCounts.ts`**
- **Found during:** Task 3 (`pnpm circular`). `HydrationCounts.ts` importing `PageStateRefusal` while `PageState.ts` imports the counters is a cycle.
- **Fix:** the table moved beside `PageStateRefusal`; `HydrationCounts.ts` imports only core. Pinned row by row in `HydrationCounts.test.ts`.
- **Commit:** `278b3263`.

**2. [Plan note] Row 18 raised during execution**
- The count of drop reasons appeared in two pins outside rows 1 to 17 (one a never-edit characterisation file). Execution stopped, the owner approved row 18, and the two edits were made as approved.

**Total deviations:** 2. **Impact:** none on scope.

## Issues Encountered

None beyond the above.

## Verification

At `75f7cddf`: `pnpm vitest run` (384 files, 9480 tests), `pnpm test:bdd` (38 files), `pnpm test:tstyche` (107 files), `pnpm typecheck`, `pnpm lint` (765 files clean), `pnpm circular`, `pnpm spec:api` (1067 exports), `pnpm spec:package`, `pnpm spec:examples`, `pnpm spec:website-examples`, `node scripts/spec-revise.mjs --check` all exit 0; `verify-traceability.sh --strict` passed (21) at `278b3263`, with no spec change since. `pnpm-lock.yaml` diff against the base is empty. Mutation and coverage were not run.

## Known Stubs

None.

## Threat Flags

None.

## Self-Check: PASSED
