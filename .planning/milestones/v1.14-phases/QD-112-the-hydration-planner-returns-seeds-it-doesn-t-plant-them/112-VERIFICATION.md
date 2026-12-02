---
phase: QD-112-the-hydration-planner-returns-seeds-it-doesn-t-plant-them
verified: 2026-12-02T19:10:00Z
status: passed
score: 4/4 must-haves verified
covered_files:
  - ".planning/phases/QD-112-the-hydration-planner-returns-seeds-it-doesn-t-plant-them/112-01-PLAN.md"
  - ".planning/phases/QD-112-the-hydration-planner-returns-seeds-it-doesn-t-plant-them/112-01-SUMMARY.md"
  - ".planning/phases/QD-112-the-hydration-planner-returns-seeds-it-doesn-t-plant-them/112-02-PLAN.md"
  - ".planning/phases/QD-112-the-hydration-planner-returns-seeds-it-doesn-t-plant-them/112-02-SUMMARY.md"
  - ".planning/phases/QD-112-the-hydration-planner-returns-seeds-it-doesn-t-plant-them/112-03-PLAN.md"
  - ".planning/phases/QD-112-the-hydration-planner-returns-seeds-it-doesn-t-plant-them/112-03-SUMMARY.md"
  - ".planning/phases/QD-112-the-hydration-planner-returns-seeds-it-doesn-t-plant-them/112-04-PLAN.md"
  - ".planning/phases/QD-112-the-hydration-planner-returns-seeds-it-doesn-t-plant-them/112-04-SUMMARY.md"
  - ".planning/phases/QD-112-the-hydration-planner-returns-seeds-it-doesn-t-plant-them/112-05-PLAN.md"
  - ".planning/phases/QD-112-the-hydration-planner-returns-seeds-it-doesn-t-plant-them/112-05-SUMMARY.md"
  - ".planning/phases/QD-112-the-hydration-planner-returns-seeds-it-doesn-t-plant-them/112-06-PLAN.md"
  - ".planning/phases/QD-112-the-hydration-planner-returns-seeds-it-doesn-t-plant-them/112-06-SUMMARY.md"
  - ".planning/phases/QD-112-the-hydration-planner-returns-seeds-it-doesn-t-plant-them/112-07-PLAN.md"
  - ".planning/phases/QD-112-the-hydration-planner-returns-seeds-it-doesn-t-plant-them/112-07-SUMMARY.md"
  - ".planning/phases/QD-112-the-hydration-planner-returns-seeds-it-doesn-t-plant-them/112-08-PLAN.md"
  - ".planning/phases/QD-112-the-hydration-planner-returns-seeds-it-doesn-t-plant-them/112-08-SUMMARY.md"
  - ".planning/phases/QD-112-the-hydration-planner-returns-seeds-it-doesn-t-plant-them/112-09-PLAN.md"
  - ".planning/phases/QD-112-the-hydration-planner-returns-seeds-it-doesn-t-plant-them/112-09-SUMMARY.md"
  - ".planning/phases/QD-112-the-hydration-planner-returns-seeds-it-doesn-t-plant-them/112-10-PLAN.md"
  - ".planning/phases/QD-112-the-hydration-planner-returns-seeds-it-doesn-t-plant-them/112-10-SUMMARY.md"
  - ".planning/phases/QD-112-the-hydration-planner-returns-seeds-it-doesn-t-plant-them/112-11-PLAN.md"
  - ".planning/phases/QD-112-the-hydration-planner-returns-seeds-it-doesn-t-plant-them/112-11-SUMMARY.md"
  - "packages/react/src/HydrationEngine.ts"
  - "packages/react/src/QadiAtoms.ts"
  - "packages/react/src/SeededQuestion.ts"
  - "packages/react/test/HydrationConformance.test.ts"
  - "packages/react/test/HydrationEngine.test.ts"
  - "packages/react/test/HydrationEvent.tst.ts"
  - "packages/react/test/HydrationPlan.test.ts"
  - "packages/react/test/HydrationPlanHasNoEffect.test.ts"
  - "packages/react/test/HydrationSeedFields.test.ts"
  - "packages/react/test/support/hydrationPlan.ts"
covered_digest: "v4:sha256:f6eac71fff52af6448af3c0b4fe87872943eed2f19185eb131bddea0699c819c"
behavior_unverified: 0
overrides_applied: 0
---

# Phase 112: The hydration planner returns seeds; it doesn't plant them: Verification Report

**Phase Goal:** `planHydration` takes no lookup and returns the verified seeds as values (`[question, seed]` pairs) beside its events; `hydrateWith` is the one place hydration opens questions, holds seeds and emits; the recording lookup double is gone.
**Verified:** 2026-12-02
**Status:** passed
**Re-verification:** No, initial verification

## Goal Achievement

### Observable Truths (ROADMAP Success Criteria)

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | A test written on the phase base is RED there and green after: planning one payload twice opens no book entry and holds no seed; only `hydrateWith` does (HSEED-01) | VERIFIED | `packages/react/test/HydrationPlanHasNoEffect.test.ts` exists (commit `bbc9fcf9`, before the change commit `80182a0e`). It builds a real `makeQuestionBook` whose handle records each `hold`, plans the same payload twice, and asserts `{asked: [], held: []}` plus `second` deep-equals `first`. Further tests assert `hydrateWith` opens each question and holds each seed once, holds all seeds before the first drop report, and that `hydrateDecisions` opens questions in payload order. `112-RED-EVIDENCE.md` line 140 records the red run on the base (four tests, exactly one failing: the planning-twice test) and line 305 the green run (4/4). I re-ran the 13 hydration test files plus `SeededQuestion.test.ts`: 271/271 pass. I did not re-derive the base red run myself. |
| 2 | `planHydration` takes no lookup and returns verified seeds as `[question, seed]` values beside its events; `hydrateWith` is the one place that opens book entries, holds seeds and emits (HSEED-02) | VERIFIED | `HydrationEngine.ts:592` `planHydration = (payload: unknown, subject: AuthSubject): HydrationPlan`. `PlannedSeed = readonly [question: AskedQuestion, seed: SeededDecision]`. `HydrationPlan = {seeds, events}`. The plan loop does `seeds.push([{policy, resource}, rebuild(...)])` with no `hold` and no `seedFor`. `hydrateWith` (l.700-715) plans, then `plan.seeds.map(([question, seed]) => seedFor(question).hold(seed))`, then `emitHydrate`. `QadiAtoms.ts` hands `(question) => book.open(question).seed`. `HydrationSeedLookup` is now `(question: AskedQuestion) => SeedSlot`. The only `planHydration` caller in `packages/*/src` is `hydrateWith`. The signature is pinned by a positive tstyche pin (`HydrationEvent.tst.ts`: `Parameters<typeof planHydration>` is `[payload: unknown, subject: AuthSubject]`, `HydrationPlan["seeds"]` is `ReadonlyArray<PlannedSeed>`, the lookup takes `[question: AskedQuestion]`). `pnpm test:tstyche`: 92 files, 512 passed, 2 skipped. |
| 3 | `test/support/hydrationPlan.ts`'s recording lookup double is deleted and plan tests assert seeds as values; `HYDRATION_SEAM_BUDGET` and its AGENTS.md table are unchanged (HSEED-03) | VERIFIED | A repo-wide grep for `recordingLookup` and `SeedCall` over packages, features, scripts and spec returns nothing. The helper's `hydration()` record now maps `plan.seeds` directly. `HYDRATION_SEAM_BUDGET` is still 8 / 3 / 2 (`scripts/check-house-style.mjs:789-796`), and neither `scripts/` nor `AGENTS.md` appears in the phase diff. `node scripts/check-house-style.mjs` is clean (683 files). |
| 4 | ADR-QD-225 records the phase and no new planner module is added (HSEED-04) | VERIFIED | `spec/decisions/225-the-hydration-planner-returns-seeds-it-does-not-plant-them.md` (Rev 1.2) is in `index.yaml` and carries dated amendments to ADRs 039, 149, 206, 212 and 078. CCR-QD-505 has a row in `spec/README.md`. BEH-QD-863..867 are in `spec/behaviors/19-hydration.md`, INV-QD-457..458 in `spec/invariants.md`, and traceability is updated. A patch changeset for `@qadi/react` is present. The `packages` diff touches only existing files (`HydrationEngine.ts`, `QadiAtoms.ts`, `SeededQuestion.ts` and tests, plus the new RED test file), so no planner module was added. |

**Score:** 4/4 truths verified.

### Required Artifacts

| Artifact | Status | Details |
|----------|--------|---------|
| `packages/react/src/HydrationEngine.ts` | VERIFIED | The planner is pure: no `hold` or `seedFor` call inside it. `hydrateWith` does the opening and holding. |
| `packages/react/src/QadiAtoms.ts` | VERIFIED | The closure lookup takes the question. |
| `packages/react/src/SeededQuestion.ts` | VERIFIED | `HydrationSeedLookup` takes `AskedQuestion`. |
| `packages/react/test/HydrationPlanHasNoEffect.test.ts` | VERIFIED | Substantive; real book and real atom set; literal expectations. |
| `packages/react/test/support/hydrationPlan.ts` | VERIFIED | The recording lookup is gone and the helper reads `plan.seeds`. |
| `packages/react/test/HydrationEvent.tst.ts` | VERIFIED | Positive pins added; no negative pin, so the not-callable budget is unaffected. |

### Key Link Verification

| From | To | Via | Status |
|------|----|-----|--------|
| `QadiAtoms.hydrate` | `hydrateWith` | `(question) => book.open(question).seed` | WIRED |
| `hydrateWith` | `planHydration` | `planHydration(payload, subject)` | WIRED |
| `hydrateWith` | seed slot | `seedFor(question).hold(seed)` in plan order, before `emitHydrate` | WIRED |
| `hydrateDecisions` | `atoms.hydrate` | unchanged | WIRED (BEH-QD-865 and the atom-set test) |

### Data-Flow Trace (Level 4)

The seeds come from `rebuild(fields.success, subject.id)` over the decoded entry. They are returned as values by the plan and held once by `hydrateWith`; `initialValues` is built from the real `hold` results. The hydrate conformance test (`HydrationConformance.test.ts`) now drives a real atom set. Data flow: FLOWING.

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| Hydration and seeded-question tests | `pnpm exec vitest run --project react packages/react/test/Hydration packages/react/test/SeededQuestion.test.ts` | 13 files, 271/271 | PASS |
| Type pins | `pnpm test:tstyche` | 92 files, 512 passed, 2 skipped | PASS |
| House style (all budgets) | `node scripts/check-house-style.mjs` | 683 files clean | PASS |
| Cycles | `pnpm circular` | no circular dependency | PASS |
| Characterisation audit | `node .planning/phases/QD-112-*/112-characterisation-audit.mjs` | all rules ok | PASS |

No vitest or Stryker process was running before my runs. I did not re-run the full `pnpm test` or `pnpm check:pr`. I relied on the orchestrator's evidence for those (8656/8656 at `ac47d58c`; `check:pr` exit 0 at `6d69c099`; react project 925/925 at `fc9f2734`).

### Probe Execution

SKIPPED. The phase declares no `probe-*.sh`.

### Requirements Coverage

| Requirement | Source Plans | Status | Evidence |
|-------------|--------------|--------|----------|
| HSEED-01 | 02, 04, 09, 11 | SATISFIED | Truth 1. |
| HSEED-02 | 04, 05, 06, 07, 09, 11 | SATISFIED | Truth 2. |
| HSEED-03 | 03, 04, 05, 06, 09, 11 | SATISFIED | Truth 3. |
| HSEED-04 | 04, 08, 11 | SATISFIED | Truth 4. |
| WX-01 | 01, 11 | SATISFIED per orchestrator evidence | `check:pr` exit 0 at the phase close (`6d69c099`). The pieces I re-ran (house style, circular, tstyche, hydration tests) are green at head. WX-01..07 stay Pending at milestone level. |
| WX-02 | 08, 09 | SATISFIED | ADR-QD-225, CCR-QD-505, BEH-QD-863..867, INV-QD-457..458. All in the reserved ranges. |
| WX-03 | 09, 10 | SATISFIED | Patch changeset; no export changed (the surface is 954 before and after, per the recorded files). |
| WX-04 | 04, 07, 11 | SATISFIED | The added-lines grep over `packages/react/src` finds no `as`, `!`, `any`, `switch`, `Stryker`, `console` or `let`; house style is clean. |
| WX-05 | 01, 10 | SATISFIED per recorded files | Mutation close: `HydrationEngine.ts` 100, `QadiAtoms.ts` 100, `SeededQuestion.ts` 88.16 (equal to base, same 9 open mutants). Coverage counts are equal to base. I did not re-run Stryker. |
| WX-06 | 01-07, 11 | SATISFIED | The RED test was committed before the change. Each new check has recorded failing text (the commits "show ... failing once"). The `pnpm circular` verdict is clean. Owner approvals OA-1..OA-3 are recorded. |
| WX-07 | 01, 02, 03, 06, 11 | SATISFIED | The phase's `packages` diff holds no D-numbers or plan ids (spot grep). |

Orphaned requirements: none. REQUIREMENTS.md maps HSEED-01..04 to Phase 112, and every ID appears in at least one PLAN. The checkboxes still read Pending, which is expected until `phase.complete`.

### Anti-Patterns Found

None. The added source lines hold no TBD, FIXME or XXX, and no stubs. The planner has no empty returns beyond the legitimate `seeds: []` refusal arms.

### Human Verification Required

None. This is an internal, non-UI refactor with no visual or external-service behavior.

### Gaps Summary

No gaps. The one thing to know: the "opens nothing" half of the RED test holds by construction at the head, because the planner no longer receives a lookup. The guard against a lookup coming back is the positive type pin on `Parameters<typeof planHydration>`. This is recorded in the spec (BEH-QD-864) and I accept it as a decided scope point, not a gap.

Not independently re-done: the base-red run (taken from `112-RED-EVIDENCE.md`), the Stryker and coverage closes, and the full `pnpm test` and `pnpm check:pr`.

---

_Verified: 2026-12-02_
_Verifier: Claude (gsd-verifier)_
