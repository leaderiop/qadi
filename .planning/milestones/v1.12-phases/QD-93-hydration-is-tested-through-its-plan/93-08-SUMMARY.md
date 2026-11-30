---
phase: QD-93-hydration-is-tested-through-its-plan
plan: 08
subsystem: testing
tags: [hydration, conformance, metrics, reporters, red-evidence]

requires:
  - phase: QD-93 plan 07
    provides: "packages/react/test/support/hydrationPlan.ts (planRecord, recordingLookup, the builders) and the plan golden"
  - phase: QD-93 plan 06
    provides: "planDehydration and planHydration exported from HydrationEngine.ts"
provides:
  - "packages/react/test/HydrationConformance.test.ts: three describes, one literal table per side, each driven through that side's real entry point, plus an order row and a throwing row per side"
  - "93-RED-EVIDENCE.md Plan 08: the conformance commit's circular verdict and 15 variants, every one of the file's 20 titles seen failing"
affects: [QD-93 plan 09, QD-93 plan 11, QD-93 plan 12]

actuals:
  tokens: 8000
  tasks: 2
  commits: 2
plan_head_before: d45383d252a447323bd34b8daf4bbf09adcf1c81
plan_head_after: 69532ee75898a5486103a20c9e3ecd041a84f242

tech-stack:
  added: []
  patterns: ["a conformance table: a literal record keyed by a side's tags, each row asserting planner events, five metric deltas and exact hook calls through the real entry point"]

key-files:
  created:
    - packages/react/test/HydrationConformance.test.ts
    - .planning/phases/QD-93-hydration-is-tested-through-its-plan/93-08-SUMMARY.md
  modified:
    - .planning/phases/QD-93-hydration-is-tested-through-its-plan/93-RED-EVIDENCE.md

key-decisions:
  - "Re-check rows read the question synchronously through `AtomRegistry.get` and read the client's own answer through `outcomeOf`; the evaluation is synchronous for these services, so no await is needed and the row asserts the settled outcome (`Allowed`, `Denied`, `Failed`) so it cannot pass on a decision that never settled (decided autonomously)"
  - "A delta's drop reasons are a plain `{ [reason: string]: number }` holding only reasons that moved, built from a test-local list of all nine reasons written out, so a row that moves a reason of the other side fails its own delta (decided autonomously)"
  - "Variant labels are `conformance: <variant name>`; three variants were added to the plan's twelve (`conf-dehydrated-uncounted`, `conf-recheck-uncounted`, `conf-mismatch-on-agreement`) because the twelve left the `Dehydrated` row and the agreeing and failed re-check rows unfailed (decided autonomously)"

requirements-completed: []

duration: 8min
completed: 2026-11-27
status: complete
---

# Phase 93 Plan 08: Each hydration side's counts, reports and order Summary

**`HydrationConformance.test.ts` pins, per side and through the real entry point (`dehydrateDecisions`, `hydrateWith` with a recording lookup, a seeded question read from a real atom set), how a plan becomes counts and reports: 20 titles, green on the export commit's code, every one seen failing on a variant of an arm, the engine's loop or `reporterFor`.**

phase_base: a79258fa533ee4dbf8e249d06378d1b60444eb8b

## Commits

| Task | Commit | Subject |
| ---- | ------ | ------- |
| 1 | `c6ac9466` | test(93-08): pin each hydration side's counts, reports and order through its entry point |
| 2 | `69532ee7` | docs(93-08): record the conformance rows seen failing |

## Task 1: the three tables

The file has a test-local `SIDE_OF` record over `HydrationEvent["_tag"]` and a mapped `TagsOf<Side>` type; each side's table is a literal `{ readonly [T in TagsOf<side>]: ReadonlyArray<Row> }`, so a tag with no row does not compile. The narrowing commit retypes the three tables over the per-side unions and deletes `SIDE_OF`.

- **Dehydrate** (`dehydrateDecisions` with `onDropped`): `Dehydrated` one row (written entries counted, nothing announced); `LeftOut` two rows (`ForeignSubject`, `UnencodablePolicy`, each counted per entry and announced once with `wholePayload: false`).
- **Hydrate** (`hydrateWith` with a recording lookup): `PayloadRefused` four rows (a non-envelope `42`, another subject with no entries, with one entry, with many: counts 1, 1, 1, 3, `wholePayload: true`, the caller's entries handed back); `EntriesDropped` three rows (`MalformedEntry`, `UndecodablePolicy`, `EntryTooDeep`, each counted per entry, announced once, the good entry still seeded); `Seeded` one row (counted, nothing announced). Each hydrate row also checks the seeds the lookup held and that each returned pair carries that very decision.
- **Re-check** (`makeQadiAtoms(services, { onHydrationMismatch })`, seeded through `hydrateDecisions` of a `dehydrateDecisions` payload, read from an `AtomRegistry`): `Rechecked` three rows (agreeing: re-check counter only; disagreeing: both counters and one hook call with policy, resource, both decisions' tags and the shared evaluation id; failed against a down attribute store: re-check counter only, nothing told).
- **Every row** asserts, in order: the planner's events for its input through `planRecord` (the re-check side states the one hook call it implies instead), the delta of all five metrics, and the exact hook calls.
- **Order rows**: dehydrate (inside each report its reason and every earlier one are counted, the written entries are not), hydrate (the same with the seeded entries), re-check (inside the mismatch report both counters have moved).
- **Throwing rows**: each side runs a quiet and a throwing supplied reporter on the same input; the payload or seeds or answer and every delta are equal, and `console.warn` receives `threw("onDropped", "Error: host boom")` (re-check: `threw("onHydrationMismatch", ...)`) exactly once.

Counts are deltas of the default registry through the `@qadi/core` exports with `valueUnsafe(Context.empty())`. The file declares no metric, quotes no metric id, builds no registry and has no concurrent test (the acceptance grep prints `0`).

Checks run: `vitest --project react packages/react/test/HydrationConformance.test.ts` 20 of 20 green; the whole react project 47 files and 768 tests green; `tsc -p tsconfig.test.json --noEmit` clean; `oxlint` on the file clean; `node scripts/check-house-style.mjs` 653 files clean; `93-check.mjs scan-forbidden`, `scan-ids`, `commit`, `trailers` pass; `93-check.mjs circular --record` found no cycle and recorded its line.

## Task 2: seen failing

`## Plan 08` in `93-RED-EVIDENCE.md`: the conformance commit's `- circular:` line and 15 blocks labelled `conformance: <name>`, each from a fresh clone at the conformance commit with one arm edited, each `result: seen failing`. The twelve the plan names: `conf-seeded-uncounted`, `conf-mismatch-uncounted`, `conf-refusal-max`, `conf-announce-first-dehydrate`, `conf-announce-first-hydrate`, `conf-announce-first-recheck`, `conf-silent-left-out`, `conf-silent-refused`, `conf-silent-dropped`, `conf-silent-mismatch`, `conf-loop-reversed`, `conf-uncontained`. Three added: `conf-dehydrated-uncounted`, `conf-recheck-uncounted`, `conf-mismatch-on-agreement`. `93-check.mjs seen-failing packages/react/test/HydrationConformance.test.ts` reports 20 titles, each seen failing. `scratch-clean --check` passes; no scratch clone, `.vitest` or `.stryker-tmp` is left.

## Deviations from Plan

**1. [Rule 3 - Blocking] The variant runner's vitest kind names the wrong project**
- **Found during:** Task 2 (already recorded by plan 07)
- **Issue:** `runKind` in `93-check.mjs` runs `vitest --project devtools <files>`.
- **Fix:** not edited; each variant passes `--project react` in its own arguments, and the `run:` lines show both flags, as the plan 08 intro in the evidence says.
- **Files modified:** none
- **Commit:** n/a

**2. Evidence heading.** `circular --record` appends its line with no heading, so the `## Plan 08` heading and its intro were inserted before that line in the evidence commit, ahead of the variant blocks.

**Total deviations:** 1 workaround (Rule 3), 1 bookkeeping note. **Impact:** none on the tables or their evidence.

## Known Stubs

None.

## Threat Flags

None. T-93-12 (a throwing reporter aborting a hydration or dehydration) is pinned by one throwing row per side, seen failing under `conf-uncontained`; T-93-13 (a drop or mismatch counted without being announced, or the reverse) by every announcing row's count and hook call, seen failing under the silent and announce-first variants. No source file was edited.

## Self-Check: PASSED

- `packages/react/test/HydrationConformance.test.ts` and `93-RED-EVIDENCE.md` exist; commits `c6ac9466` and `69532ee7` are ancestors of HEAD.
- `seen-failing` (20 titles), `scan-forbidden`, `scan-ids`, `trailers`, `commit` (both subjects) and `scratch-clean --check` pass.
