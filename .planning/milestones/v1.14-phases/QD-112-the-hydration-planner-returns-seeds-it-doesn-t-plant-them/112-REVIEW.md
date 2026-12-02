---
phase: QD-112-the-hydration-planner-returns-seeds-it-doesn-t-plant-them
reviewed: 2026-12-02T00:00:00Z
depth: standard
files_reviewed: 23
files_reviewed_list:
  - .changeset/react-hydration-plan-returns-seeds.md
  - packages/react/src/HydrationEngine.ts
  - packages/react/src/QadiAtoms.ts
  - packages/react/src/SeededQuestion.ts
  - packages/react/test/HydrationConformance.test.ts
  - packages/react/test/HydrationEngine.test.ts
  - packages/react/test/HydrationEvent.tst.ts
  - packages/react/test/HydrationPlan.test.ts
  - packages/react/test/HydrationPlanHasNoEffect.test.ts
  - packages/react/test/HydrationSeedFields.test.ts
  - packages/react/test/support/hydrationPlan.ts
  - spec/README.md
  - spec/behaviors/19-hydration.md
  - spec/decisions/039-a-seed-is-not-an-authority.md
  - spec/decisions/078-a-seed-is-its-own-type-and-the-payload-is-versioned.md
  - spec/decisions/149-a-seed-is-held-by-its-question.md
  - spec/decisions/206-hydration-is-tested-through-its-plan.md
  - spec/decisions/212-five-small-facts-each-stated-once-where-it-is-read.md
  - spec/decisions/225-the-hydration-planner-returns-seeds-it-does-not-plant-them.md
  - spec/decisions/index.yaml
  - spec/invariants.md
  - spec/traceability.md
  - stryker.react.mjs
findings:
  critical: 0
  warning: 0
  info: 1
  total: 1
  necessity: 0
status: issues_found
---

# Phase QD-112: Code Review Report (iteration 2)

**Reviewed:** 2026-12-02
**Depth:** standard
**Files Reviewed:** 23
**Status:** issues_found

## Summary

Re-review over `2f411048..HEAD`. The three iteration-1 findings are resolved. One new Info item comes from the IN-01 fix. No blocker or warning.

**1. Iteration-1 fixes.**

- **WR-01 (c56143ad) is resolved, and the spec is now truthful.**
  - `HydrationPlanHasNoEffect.test.ts` is unedited, as decided.
  - `planOf(_book, payload)` still ignores its book (lines 29-30). Its first test therefore holds by construction, and the spec now says exactly that.
  - BEH-QD-864 "Pinned by", the INV-QD-457 Enforcement paragraph, the ADR-QD-225 dated note and its "Where each property is now asserted" paragraph, and the traceability row at `spec/traceability.md:800` agree with each other.
  - Each names the positive type pin on `Parameters<typeof planHydration>` as the guard, and calls the test evidence that the effect was red on the phase base.
  - I grepped for leftover claims that the test is the guard (`planning one payload twice`, `a plan is not a read`, `recording`). ADR-QD-206, ADR-QD-149, ADR-QD-039, ADR-QD-078 and ADR-QD-212 carry no such claim.
  - ADR-QD-225 decision 10 and BEH-QD-867 still call the hand-written lookup in this file "book-backed, mirroring the library's own line". That is true of `lookupOf` (lines 26-27).
- **IN-01 (2ad84ae5) is resolved with one residue, see IN-01 below.**
  - BEH-QD-865 no longer lists `[hydration-seam-calls]` as pinning the hold.
  - Its "Pinned by" paragraph now says the gate pins the planner and emitter calls only, which matches INV-QD-458's Enforcement paragraph and `scripts/check-house-style.mjs`.
- **IN-02 (6db876f6) is resolved, and the helper's semantics are preserved.**
  - `MutableHashMap.set` (`effect/dist/MutableHashMap.js:351-369`) writes `self.backing.set(refKey, value)`, where `refKey` is the first-inserted equal key.
  - A `Map` keeps a key's first position when the key is overwritten, so first-seen order and last-seed-wins both hold.
  - `[...MutableHashMap.values(last)]` iterates the backing `Map`.
  - The key `{ policy, resource }` is the same record `QuestionBook.ts` uses.
  - The comparison in the caller (`run.asked` against `questions.map(projected)`) is unchanged. `projected` is still used at lines 441 and 464, so there is no dead code.
  - Imports follow the house style (`import * as MutableHashMap from "effect/MutableHashMap"`).

**2. Regressions from the fixes.**

- Revisions are consistent.
  - `node scripts/spec-revise.mjs --check` reports every Revision matches its newest Change History entry.
  - The bumps are: BEH 1.41 to 1.43, invariants 1.273 to 1.274, ADR-QD-225 1.1 to 1.2, traceability 1.391 to 1.392, README 1.492 to 1.494.
  - The README row names ADR-QD-225 Rev 1.2.
- The ADR-QD-225 dated note matches how ADR-QD-224 Rev 1.2 was done.
- Nothing disagrees with BEH-QD-803, ADR-QD-206 or the traceability rows for INV-QD-457/458 and BEH-QD-864/865.

**3. Production source** (`HydrationEngine.ts`, `QadiAtoms.ts`, `SeededQuestion.ts`), re-read.

- No new defect.
- `hydrateWith` holds every seed in plan order before `emitHydrate`.
- `seedFor(question)` receives the same `{ policy, resource }` record `book.open` received before.
- No `as`, `!`, `any`, `switch` or Node built-in was added.
- The imports `Policy` and `Resource` in `SeededQuestion.ts` are still used (lines 163-164, 310-311).

## Info

### IN-01: BEH-QD-865's repaired sentence still says tests pin the hold's placement

**File:** `spec/behaviors/19-hydration.md:1707-1710`
**Issue:**
- The IN-01 rewrite reads: "a hold moved into a helper passes the gate, and the hold-in-`hydrateWith` rule is pinned by the tests below".
- The tests cannot catch that move. `HydrationPlanHasNoEffect.test.ts` and the conformance table observe behaviour: each seed held once, in plan order, before any report.
- A refactor that moves `plan.seeds.map(...hold(seed))` into a module-scope helper called from `hydrateWith` passes the gate, as the sentence admits, and also passes every named test.
- The same is true of a second `.hold(` caller elsewhere in `packages/react/src` that holds nothing observable.
- So "written in `hydrateWith`'s own body, in no helper" and "the one call of a seed slot's `hold` in the package" (the REQUIREMENT block, ADR-QD-225 decision 4, INV-QD-458) are pinned by nothing but review and the planner's lookup-free signature.
- INV-QD-458's Enforcement paragraph says this correctly: "There is no rule on the text `.hold(`: the type and the closure hold what it would restate". BEH-QD-865 still implies more.

**Fix:** In `spec/behaviors/19-hydration.md` (through `scripts/spec-revise.mjs`), change the sentence to say the tests pin that each planned seed is held once, in plan order, before any report. The "one body, in no helper" placement is held by review, the planner's lookup-free signature, and the closure scope. Alternatively keep the wording and accept the overstatement, since it is Info only.

---

_Reviewed: 2026-12-02_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
