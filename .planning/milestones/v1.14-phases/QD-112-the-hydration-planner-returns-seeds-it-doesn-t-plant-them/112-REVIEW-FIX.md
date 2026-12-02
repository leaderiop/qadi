---
phase: QD-112-the-hydration-planner-returns-seeds-it-doesn-t-plant-them
fixed_at: 2026-12-02T00:00:00Z
review_path: .planning/phases/QD-112-the-hydration-planner-returns-seeds-it-doesn-t-plant-them/112-REVIEW.md
iteration: 1
findings_in_scope: 3
fixed: 3
skipped: 0
status: all_fixed
---

# Phase QD-112: Code Review Fix Report

**Fixed at:** 2026-12-02
**Source review:** .planning/phases/QD-112-the-hydration-planner-returns-seeds-it-doesn-t-plant-them/112-REVIEW.md
**Iteration:** 1

**Summary:**
- Findings in scope: 3 (WR-01, plus IN-01 and IN-02 chosen by the orchestrator)
- Fixed: 3
- Skipped: 0

Verification ran in the main checkout, not a worktree. `workflow.use_worktrees` is `false` in `.planning/config.json`, so no worktree, temp branch or recovery sentinel was created.

## Fixed Issues

### WR-01: The "planning opens no question and holds no seed" test cannot fail

**Files modified:** `spec/behaviors/19-hydration.md` (Rev 1.42), `spec/invariants.md` (Rev 1.274), `spec/decisions/225-the-hydration-planner-returns-seeds-it-does-not-plant-them.md` (Rev 1.2), `spec/traceability.md` (Rev 1.392), `spec/README.md` (Rev 1.493)
**Commit:** c56143ad
**Status:** fixed: requires human verification (spec wording)
**Applied fix:** Fixed in the spec, as the orchestrator decided. `HydrationPlanHasNoEffect.test.ts` was not touched.
- BEH-QD-864 "Pinned by" now leads with the positive type pin on `Parameters<typeof planHydration>` (`HydrationEvent.tst.ts`) and the compile error any lookup-passing caller would hit, which is what stops a lookup from returning. It then says the RED test was red on the phase base (evidence the effect existed and is gone), that its runtime check pins plan equality, and that its open-nothing and hold-nothing check holds by construction.
- INV-QD-457 Enforcement says the same in one sentence.
- ADR-QD-225 got a dated note (Rev 1.2, the way ADR-QD-224 Rev 1.2 was done), and its "Where each property is now asserted" paragraph no longer calls the test the guard.
- The `spec/traceability.md` row for the test no longer says it checks a recording book; it says what it holds.
- The CCR-QD-505 row in `spec/README.md` names ADR-QD-225 Rev 1.2, invariants Rev 1.274 and behaviours Rev 1.42 (later 1.43, see IN-01).
- The test's title ("planning one payload twice opens no question and holds no seed") is unchanged because it is pinned by the audit. The spec now says it holds less than its title.

### IN-01: BEH-QD-865 overstates what `[hydration-seam-calls]` pins

**Files modified:** `spec/behaviors/19-hydration.md` (Rev 1.43), `spec/README.md` (Rev 1.494)
**Commit:** 2ad84ae5
**Applied fix:** BEH-QD-865 now says the gate reads `hydrateWith`'s body for the `planHydration(` and `emitHydrate(` calls only, that there is no rule on `.hold(`, and that the hold-in-`hydrateWith` rule is pinned by the tests INV-QD-458 names and the RED test's hold-before-report and held-once tests. "Pinned by" no longer lists the gate as pinning the hold. The traceability row for BEH-QD-865 was left as it is, since the gate still pins the planner and emitter calls.

### IN-02: `lastSeedPerQuestion` keys on the policy tag only

**Files modified:** `packages/react/test/HydrationConformance.test.ts`
**Commit:** 6db876f6
**Applied fix:** The helper now keys a `MutableHashMap` (`effect/MutableHashMap`) on `{ policy, resource }`, the same key `QuestionBook.ts` uses, instead of a `Map` on the policy tag plus `JSON.stringify(resource)`. First-seen order and last-seed-wins are kept (the map iterates its backing `Map`, which keeps a key's first position on update). No pinned literal, title, row or expected value changed.

## Verification

Run after the last commit, in the main checkout:
- `112-characterisation-audit.mjs`: exit 0, all files ok, including the conformance file after IN-02.
- `pnpm exec vitest run --project react` on `HydrationConformance.test.ts` and `HydrationPlanHasNoEffect.test.ts`: 2 files, 25 tests, green. No other vitest or Stryker process was running.
- `node scripts/spec-revise.mjs --check`: every Revision matches its newest history entry.
- `pnpm spec:verify:strict`: PASS 21, FAIL 0, SKIP 0 (run after WR-01 and after IN-01).
- `node scripts/check-house-style.mjs`: 683 files clean.
- `pnpm typecheck`: exit 0.

---

_Fixed: 2026-12-02_
_Fixer: Claude (gsd-code-fixer)_
_Iteration: 1_

## Iteration 2 (2026-12-02)

The re-review found 0 critical, 0 warning and 1 info finding, so the `--auto` loop stops.

The orchestrator fixed the info finding (IN-01) autonomously in `c90d62da`, because it was a one-sentence spec wording. BEH-QD-865 now says the tests pin what can be observed: each planned seed is held once, in plan order, before any report. It also says that where the hold is written rests on review and on the planner's lookup-free signature, which agrees with INV-QD-458. `spec/behaviors/19-hydration.md` is now at Rev 1.44.

Checks run: `spec-revise --check` passed, and `pnpm spec:verify:strict` passed 21 with 0 failures.
