---
phase: QD-93-hydration-is-tested-through-its-plan
plan: 09
subsystem: react
tags: [hydration, events, tagged-enum, match, seam-budget]

requires:
  - phase: QD-93 plan 08
    provides: "HydrationConformance.test.ts: the three per-side tables that hold counts, reports and order across the split"
  - phase: QD-93 plan 07
    provides: "the plan golden HydrationPlan.test.ts, held byte for byte"
  - phase: QD-93 plan 06
    provides: "planDehydration/planHydration exported and the hydration seam budget"
provides:
  - "DehydrateEvent, HydrateEvent, RecheckEvent: three closed Data.TaggedEnum unions, each a type and a constructor value; HydrationEvent is only their sum, a type"
  - "DehydrateHooks, HydrateHooks, RecheckHooks: one required slot each (leftOut, dropped, mismatch)"
  - "emitDehydrate, emitHydrate, emitRecheck over three module-scope Match.type projections; emitHydration, the HydrationEvent value, HydrationHooks, project and the engine's emitAll are gone"
  - "the seam budget, its token and the AGENTS.md section 13 table at the narrowed counts (8, 3, 2)"
affects: [QD-93 plan 10, QD-93 plan 11, QD-93 plan 12]

actuals:
  tokens: 14000
  tasks: 2
  commits: 1
plan_head_before: 692731e26f511c2d6b29220f8e6595335de460ab
plan_head_after: e0cd27b39309117d1341bcde4bfe356d0d90b577

tech-stack:
  added: []
  patterns: ["one closed union, one required hook slot, one hoisted exhaustive projection and one emitter per side"]

key-files:
  created:
    - .planning/phases/QD-93-hydration-is-tested-through-its-plan/93-09-SUMMARY.md
  modified:
    - packages/react/src/HydrationEvent.ts
    - packages/react/src/HydrationEngine.ts
    - packages/react/src/SeededQuestion.ts
    - packages/react/test/HydrationEvent.test.ts
    - packages/react/test/HydrationConformance.test.ts
    - scripts/check-house-style.mjs
    - AGENTS.md
    - .planning/phases/QD-93-hydration-is-tested-through-its-plan/93-ROWS.md
    - .planning/phases/QD-93-hydration-is-tested-through-its-plan/93-check.mjs

key-decisions:
  - "Each side's union is declared on its own, not narrowed from the sum, so a foreign tag is not in a side's union at all (decided autonomously, per the plan)"
  - "The `shape` mode's feature-import allow-list gained `@effect-cucumber/` and the `@qadi/devtools` root: the BDD hydration feature legitimately imports both (it reads counts through devtools), and the check had never run over it before this plan's `shape --stage narrowed` (decided autonomously)"

requirements-completed: []

duration: 25min
completed: 2026-11-27
status: complete
---

# Phase 93 Plan 09: Split the hydration events per side Summary

**The hydration events are three closed unions (`DehydrateEvent`, `HydrateEvent`, `RecheckEvent`), each with one required reporter slot, one hoisted exhaustive `Match.type` projection and one emitter, so a hydrate-side set can no longer claim `Rechecked` and a call can no longer omit its reporter; every count, report and order is unchanged and the plan golden is byte-held.**

phase_base: a79258fa533ee4dbf8e249d06378d1b60444eb8b

## Commits

| Task | Commit | Subject |
| ---- | ------ | ------- |
| 1-2 | `e0cd27b3` | refactor(93-09): split the hydration events into one closed union per side |

Task 1 edits only (no commit, as the plan says); Task 2 retargets the tests, moves the seam rule and commits once.

## What changed

- `HydrationEvent.ts`: three `Data.TaggedEnum` unions with same-named constructor values, field lists copied byte for byte; `HydrationEvent` is `DehydrateEvent | HydrateEvent | RecheckEvent` as a type only; `projectDehydrate`, `projectHydrate`, `projectRecheck` each `Match.type<Side>().pipe(Match.tagsExhaustive(...))` at module scope with the base arms (count first, announce second, payload refusal counts at least one, both re-check counters move together). `emitDehydrate`/`emitHydrate` loop in order; `emitRecheck` takes one event. Header rewritten to state the three sides; the two `Context.empty()` paragraphs are byte-identical to `phase_base` (diff empty).
- `HydrationEngine.ts`: events built with the side's constructors, `DehydrationPlan.events`/`HydrationPlan.events` typed per side, `emitAll` deleted, `dehydrateWith` calls `emitDehydrate`, `hydrateWith` calls `emitHydrate` after the whole plan.
- `SeededQuestion.ts`: only its import line and its one emit line changed (`emitRecheck(RecheckEvent.Rechecked({ mismatch }), { mismatch: report })`); decision reads stay two.
- `HydrationEvent.test.ts`: calls and import only; a `{}` hooks argument became the side's slot set to `undefined`; all 23 titles and every delta byte-identical, each row `retargeted` in `93-ROWS.md`.
- `HydrationConformance.test.ts`: tables retyped over `DehydrateEvent["_tag"]`, `HydrateEvent["_tag"]`, `RecheckEvent["_tag"]`; `SIDE_OF` and its mapped type removed.
- Seam rule: token is `planDehydration|planHydration|emitDehydrate|emitHydrate|emitRecheck`; measured counts equal the predicted ones: `HydrationEngine.ts` 8, `HydrationEvent.ts` 3, `SeededQuestion.ts` 2; names and the AGENTS.md section 13 table agree.

## Verification

- `pnpm exec vitest run --project react`: 47 files, 768 tests passed (golden and conformance tables included).
- `pnpm exec tsc -p packages/react/tsconfig.src.json --noEmit` and `pnpm exec tsc -p tsconfig.test.json`: clean. `oxlint` on the touched files: clean.
- `node scripts/check-house-style.mjs`: 653 files clean. `node scripts/check-api-surface.mjs`: 943 exports (root exports unchanged). `pnpm circular`: no circular dependency.
- `93-check.mjs`: `plan-golden-held`, `rows` (88 base titles), `seam`, `scan-forbidden`, `trailers`, `shape --stage narrowed` and `commit "<subject>" ...` pass; `93-earlier-checks.mjs`: 73 runs match their rows; `93-check.mjs --self-test`: 481 passed.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] `93-check.mjs shape` rejected the BDD feature's legitimate imports**
- **Found during:** Task 1 verify (`shape --stage narrowed`)
- **Issue:** `featureImportBad` allowed only `@qadi/react|core`, `effect/*`, `@effect/`, `vitest`, `@cucumber/`, `@amiceli/`, `node:`; the untouched `features/features/hydration-counts/hydration-counts.steps.test.ts` imports `@effect-cucumber/vitest` and `@qadi/devtools`, so the mode failed on three lines unrelated to this plan's edits (no other plan had run it over the feature).
- **Fix:** the allow-list now accepts `@effect-cucumber/` and the `@qadi/devtools` root; the rule still refuses any `src/` path and any package subpath. `--self-test` still passes (481).
- **Files modified:** `.planning/phases/QD-93-hydration-is-tested-through-its-plan/93-check.mjs` (committed with this plan's metadata, not the source commit)

**Total deviations:** 1 auto-fixed (blocking). **Impact:** none on shipped code.

## Decided autonomously

- The long retargeted call lines in `HydrationEvent.test.ts` were left as the mechanical rewrite produced them; formatting is hand-wrapped and not gated (AGENTS.md section 17).
- `93-ROWS.md` Detail for the container rows (`describe` titles) names the three emitters generically, since a describe holds no call of its own.

## Known Stubs

None.

## Threat Flags

None. T-93-14 (foreign tag or omitted slot) is now a compile error: `shape --stage narrowed` confirms three projections, none over the full union, no optional slot; plan 10 pins the refusals. T-93-15 (a count lost in the split) is held by the conformance tables and `HydrationEvent.test.ts` passing unchanged.

## Self-Check: PASSED

- Commit `e0cd27b3` is an ancestor of HEAD; `git rev-list --count` from the ledger base is 1.
- All files listed under key-files exist; no deletions in the commit.
