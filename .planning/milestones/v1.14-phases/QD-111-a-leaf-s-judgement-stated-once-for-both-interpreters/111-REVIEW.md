---
phase: QD-111-a-leaf-s-judgement-stated-once-for-both-interpreters
reviewed: 2026-12-02T00:00:00Z
depth: standard
iteration: 2
files_reviewed: 10
files_reviewed_list:
  - .changeset/core-leaf-judgement-stated-once.md
  - packages/core/src/Compare.ts
  - packages/core/src/LeafNeeds.ts
  - packages/core/src/Predicate.ts
  - packages/core/src/Walk.ts
  - packages/core/test/LeafJudgement.characterisation.test.ts
  - packages/core/test/LeafNeeds.test.ts
  - packages/core/test/LeafNeeds.tst.ts
  - packages/core/test/LeafRowAgreement.test.ts
  - packages/core/test/UndeterminedDeny.test.ts
findings:
  critical: 0
  warning: 0
  info: 2
  total: 2
  necessity: 0
status: clean
---

# Phase QD-111: Code Review Report (iteration 2)

**Reviewed:** 2026-12-02
**Depth:** standard
**Files Reviewed:** 10
**Status:** clean

## Summary

I re-reviewed the fixes in `git diff 2a365f62..HEAD`, which are comments and spec text only. No statement in `packages/*/src` changed and no test expectation changed. I checked each new claim against the source.

**Fix verification**

- **WR-01 (`isHeld` doc), resolved and truthful.** `git grep isHeld packages/*/src` finds the declaration (`LeafNeeds.ts:300`), the barrel line (`index.ts:273`) and four reads in `devtools/src/model/Remedies.ts` (`:184`, `:614`, `:644`, and a comment at `:88`). `Walk.ts` and `Predicate.ts` never call it. They read `judgementOf`: `LEAF_TRACE[judgement._tag]` (`Walk.ts:193`) and `LEAF_JUDGED[judgement._tag]` (`Predicate.ts:175`). The header clause about `judgementOf` is also accurate.
- **IN-03 (`LeafRowAgreement.test.ts` header), resolved.** The `LEAF_VERDICTS` sentence is gone. The remaining claim that the readers use `signatureOutcomeOf` and `ACTED_ROWS` matches the file.
- **IN-05 (BEH-QD-841), resolved and truthful.**
  - `OpenVerdict = "ReferenceAbsent" | "Incomparable"` is at `Compare.ts:56`.
  - `VERDICT_UNDETERMINED` is annotated by it (`:77`).
  - `UndeterminedOutcome = OpenVerdict | "Unknown"` is at `LeafNeeds.ts:310`.
  - `LeafJudgement<O>` keys its `Undetermined` arm on `UndeterminedOutcome`, and `LeafJudgements` is a closed mapped type. A hand-written `LEAF_JUDGEMENTS` row therefore cannot disagree with `OpenVerdict`.
  - The statement that `Matcher.ts`'s composite arms are the one reader of `VERDICT_UNDETERMINED` holds: it is read only at `Matcher.ts:24` and `:641`.
  - `LEAF_UNDETERMINED` is gone from the source. The test list entry that remains is the out-of-scope test half.
- **IN-04 (the `HasResourceAttribute` exception), resolved, with two over-statements recorded below.**
  - **Verified:** "nine of the ten in `toPredicate`" is right. `HasResourceAttribute` is the only leaf whose `Plan` arm is built from `columnJudged` (`Predicate.ts:530`). `HasRole`, `HasPermission` and `HasAction` use `judged(...)`, `HasAttribute` and the history leaves go through `judged(LEAF_VERDICTS...)` at `:743` and `:747`, and `refused` covers the rest.
  - **Verified:** the three named golden rows exist (`LeafJudgement.characterisation.test.ts:414`, `:426`, `:407`) and each pins one `columnJudged` branch. `ReferenceAbsent` pins the `value === undefined` branch, `Incomparable` pins the range branch, and `ValueAbsent` pins the established branch.
  - **Not verified:** the word "only" in the new text. See IN-01.

**New defects.** The fixes introduced no code change, so none in source or tests.

**Missed items.** I re-scanned the phase diff for the ten files and found nothing the first iteration missed that is not already recorded as out of scope (IN-01, IN-02 and the test half of IN-05 from iteration 1 are not re-raised). Both findings below are about the wording of the IN-04 fix.

## Info

### IN-01: The IN-04 text says "only" the golden rows hold the column fold in step, and that is not so

**File:** `spec/invariants.md` (INV-QD-455, the sentence beginning "The one leaf outside this is `HasResourceAttribute`"); `spec/behaviors/16-predicates.md` (BEH-QD-860's exception paragraph); ADR-QD-224's 2026-12-02 note ("the golden rows ... do")
**Issue:** INV-QD-455 says "only the golden rows `HasResourceAttribute/ReferenceAbsent`, `/Incomparable` and `/ValueAbsent` hold it in step with `evaluate`". BEH-QD-860 and the ADR note word it the same way ("are what keep it there", "do"). Other tests pin the same agreement with `evaluate`, and `UndeterminedDeny.test.ts:232` is one of them:

- It builds `P.denyWhen(P.hasResourceAttribute("level", M.gte(3)))`.
- It compares `evaluatePredicate` over the translation against `decide` for levels 4, 1, `null`, `"3"` and a missing key.
- `UndeterminedDeny.test.ts:1157` does the same under `Not`.
- `Predicate.test.ts:1092` and `:1389` are the BEH-QD-127 row-by-row agreement properties.

Failure scenario: a maintainer reading INV-QD-455 concludes the column fold has three guards and that those three rows are the whole safety net. If one of those rows is loosened, they would not know that other agreement tests would still catch a drift, or that the wording undersells the coverage. The claim is a normative statement that the repo's own tests contradict.
**Fix:** Replace "only the golden rows ... hold it in step" with "the golden rows ... and the agreement tests (`UndeterminedDeny.test.ts`, BEH-QD-127) hold it in step". Make the matching edit in BEH-QD-860 and the ADR note. Revise `spec/invariants.md`, `spec/behaviors/16-predicates.md` and the ADR with `scripts/spec-revise.mjs`.

### IN-02: `Predicate.ts`'s own comments still describe `LEAF_JUDGED` as the only source of a fold

**File:** `packages/core/src/Predicate.ts:135` (the `Judged` doc), `:146-148` (the `established` doc), `:338-349` (the `columnJudged` doc)
**Issue:** IN-04 was fixed in `spec/`, the changeset and the ADR. The code comments stayed unqualified:

- The `Judged` doc says "A leaf's judgement tag decides which pair it is, through `LEAF_JUDGED`".
- The `established` doc says "What `LEAF_JUDGED` gives a held or a refused leaf".
- `columnJudged` calls `established(leaf)` (`:350` and `:365`) and builds its own open pair at `:354`, and it never reads `judgementOf`.

Iteration 1's IN-04 offered "add a comment on `columnJudged` saying it is the one fold outside `LEAF_JUDGED`" as the code-side fix. A reader of `Predicate.ts` alone gets the unqualified claim. Failure scenario: a maintainer adds a column-comparison variant, trusts the `Judged` doc, and expects the compiler to reject an open answer folded as established `False`. For `columnJudged` it will not, because `{ holds: FALSE, cannot: presentWith(...) }` is written by hand.
**Fix:** One sentence on `columnJudged`'s doc: "The one fold outside `LEAF_JUDGED`: a column is a per-row formula, so this mirrors `Compare.ts` by hand and the compiler does not hold it in step; the `HasResourceAttribute/*` golden rows and `UndeterminedDeny.test.ts` do (BEH-QD-860)". Say "which `LEAF_JUDGED` gives every other leaf" in the `established` doc. This is a comment-only edit, but any change in `packages/*/src` invalidates the mutation close, as the fix report noted for IN-02. Take it only if that cost is acceptable, or leave it with the spec text as the record.

---

_Reviewed: 2026-12-02_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
