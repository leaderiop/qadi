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
  warning: 1
  info: 2
  total: 3
  necessity: 0
status: issues_found
---

# Phase QD-112: Code Review Report

**Reviewed:** 2026-12-02
**Depth:** standard
**Files Reviewed:** 23
**Status:** issues_found

## Summary

The production change is correct. No blocker was found. I traced the four areas you listed.

1. `hydrateWith` (`HydrationEngine.ts:702-716`).
   - It plans, then maps `plan.seeds` through `seedFor(question).hold(seed)`. Each planned seed is held exactly once, in plan order, and the returned array lines up one-to-one with `plan.seeds`.
   - All holds finish before `emitHydrate`.
   - `emitHydrate`'s reporter is wrapped by `reporterFor` -> `contain` (`DeveloperSignals.ts:453`), and a throwing reporter is announced and ignored. So a reporter cannot leave a seed unheld or lose the returned pairs.
   - `planHydration(payload, subject)` takes no lookup. It does no `book.open`, no `hold`, no metric and no reporter call. `rebuild` only constructs `SeededAllow`/`SeededDeny` class instances, not atoms.
   - Refused payloads go through `refuse()` with `seeds: []`. The no-subject-and-no-entries payload returns `{ seeds: [], events: [] }`. Both plan zero seeds.
2. `QadiAtoms.hydrate` (`(question) => book.open(question).seed`).
   - `book.open` (`QuestionBook.ts:145`) rebuilds its own key as `{ policy: question.policy, resource: question.resource }`. The plan's question is `{ policy, resource: fields.success.resource }`, which is the record the old lookup rebuilt.
   - An absent resource and an `undefined` resource both give `resource: undefined`, so they cannot split one question.
   - Structural keying through the `MutableHashMap` is unchanged. The book stores the question object it is handed, but that object has the same shape as before, so `asked()` is unchanged.
3. House rules. No `as`, `!`, `any` or `switch` was added. Imports are `import type` and carry the `.ts` extension. No Node built-in was added.
4. §13 seam budget. A token count over `HydrationEngine.ts` gives planDehydration x2, planHydration x2, emitDehydrate x2 and emitHydrate x2 = 8. `SeededQuestion.ts` stays at 2 and `HydrationEvent.ts` at 3.
5. Spec claim that `hydrateWith`'s call is "the one call of a seed slot's `hold` in the package". `grep '\.hold('` over `packages/*/src` finds only `HydrationEngine.ts:709`, plus unrelated `DecisionStream.ts` (core) and `RegistryOwner`'s `owner.hold()`. The claim is true of the code.
6. Stale references. No reference to `recordingLookup`, `planHydration(seedFor`, "a plan is not a read" or the old two-argument lookup remains outside the ADR's own history text. The ADR-212 lines that still quote `(policy, resource) => SeedSlot` are dated history and each is followed by the amendment.

The findings below are test and spec quality, not behaviour.

## Warnings

### WR-01: The "planning opens no question and holds no seed" test cannot fail

**File:** `packages/react/test/HydrationPlanHasNoEffect.test.ts:27-28, 55-61`
**Issue:**
- `planOf(_book, payload)` ignores its book argument: `planHydration(payload, alice)`.
- The first test ("planning one payload twice opens no question and holds no seed") builds a `ledger()` book. It then asserts `{ asked: askedRecords(book), held }` equals `{ asked: [], held: [] }`.
- The planner is never handed the book, so those two lists are empty for any implementation of `planHydration`.
- The only live assertion is `deepStrictEqual(second, first)`, which checks plan equality and says nothing about effects.
- The file header and BEH-QD-864/INV-QD-457 present this as the test that pins "a real question book whose seed slot records each hold stays empty". The ADR also says it is "red on the phase base, green after". That held only because the adapter then passed the lookup in.
- Under the new signature the book assertion is a tautology, and the type pin is the only real guard.
- The spec text "Pinned by ... a real question book ... stays empty" overstates what the test now shows.

**Fix:** Either of the following.
- Reword the BEH-QD-864 and INV-QD-457 "Pinned by" and "Enforcement" lines and the test title. Say plainly that the signature (the positive type pin) is the guard and the test pins plan equality.
- Make the test able to fail. Plan against an atom set or book that is observable by the planner's module, for example by planning inside a call that also installs a spy on the module-scope metric registry. Failing that, drop the `asked`/`held` assertion and keep `second` equals `first` under an honest title ("planning one payload twice returns equal plans").

## Info

### IN-01: BEH-QD-865 and ADR-225 imply the hold-in-`hydrateWith` rule is gated; it is not

**File:** `spec/behaviors/19-hydration.md` (BEH-QD-865 prose and "Pinned by"); `spec/decisions/225-the-hydration-planner-returns-seeds-it-does-not-plant-them.md` (decision 4)
**Issue:**
- BEH-QD-865 says the opening and holding is written in `hydrateWith`'s own body, "so 'the one place' is one function body and `[hydration-seam-calls]` reads it". It also lists `[hydration-seam-calls]` under "Pinned by".
- The gate (`scripts/check-house-style.mjs:818-821, 2126-2142`) reads `hydrateWith`'s body only for `planHydration(` and `emitHydrate(`. It does not read `.hold(`.
- A refactor moving the hold into a helper, or a second `.hold(` elsewhere in `packages/react/src`, passes the gate.
- INV-QD-458's Enforcement paragraph is honest about this ("There is no rule on the text `.hold(`"). The BEH text is not, so the two documents disagree.

**Fix:** In BEH-QD-865, drop `[hydration-seam-calls]` from the hold claim's "Pinned by". Say it holds the planner and emitter calls only, and that "the one call of `hold`" is carried by the type and the closure scope plus `HydrationPlanHasNoEffect.test.ts`.

### IN-02: `lastSeedPerQuestion` in the conformance test keys on the policy tag only

**File:** `packages/react/test/HydrationConformance.test.ts:397-413`
**Issue:**
- `projected(question)` is `{ policyTag, resource }`.
- `lastSeedPerQuestion` collapses by `JSON.stringify(projected(...))`. Two distinct policies with the same `_tag` (for example `HasRole admin` and `HasRole editor`) share one key here, but the book keeps them as two questions.
- `JSON.stringify` is also key-order sensitive for a `resource`, while the book's structural equality is not.
- Every current row uses the single policy `HasRole admin`, so it passes today. The first row that varies the policy body will fail on `run.asked` versus `questions`.
- It fails rather than passes vacuously, but the failure would look like a library bug.

**Fix:** Key the map with the book's own equality. For example, keep an array of `{ question, evaluationId }` and look up with `Equal.equals({ policy, resource }, …)`. Or assert in the helper that no two planned questions share a `policyTag` and `resource` but differ in `policy`.

---

_Reviewed: 2026-12-02_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
