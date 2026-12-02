---
phase: QD-111-a-leaf-s-judgement-stated-once-for-both-interpreters
reviewed: 2026-12-02T00:00:00Z
depth: standard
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
  warning: 1
  info: 5
  total: 6
  necessity: 1
status: issues_found
---

# Phase QD-111: Code Review Report

**Reviewed:** 2026-12-02
**Depth:** standard
**Files Reviewed:** 10
**Status:** issues_found

## Summary

I reviewed the diff against `fbfd6b9c` for the ten listed files. I read the characterisation golden in full. I read `LeafNeeds.ts`, `Compare.ts`, `Predicate.ts` and `Walk.ts` by their hunks plus the surrounding code.

I also ran the following checks, all clean:

- The four affected test files pass: 247 tests.
- `tsc -p packages/core/tsconfig.json --noEmit` is clean.
- `node scripts/check-house-style.mjs` is clean: 682 files, 3 declared switches.

I found no behavioural defect. I confirmed the following:

- **Open set unchanged.** `LEAF_JUDGEMENTS` has the same three open outcomes as the old `LEAF_UNDETERMINED`: `ReferenceAbsent`, `Incomparable` and `Unknown`. `ValueAbsent` and `NoneOnFile` stay refused. The `LeafJudgement<O>` type ties a hand-written entry to `OpenVerdict`, so a mismatched kind does not compile.
- **Trace shape unchanged.** `LEAF_TRACE.Refused` builds the same shape as `deny`, with no `undetermined` key. `Undetermined` adds `undetermined: true`, as `denyMarked` did.
- **Leaf denial path closed.** `deny`, `denyMarked` and `denyOver` take `CompositeTag` only, and no leaf-tag call site remains.
- **No cast, `!` or `any`** in the changed source. `judgementOf` indexes the closed table with no cast.
- **Shared constants are safe.** `Predicate.ts` now returns the shared `LEAF_JUDGED` constants where it used to allocate. Every consumer reads `.holds` and `.cannot` only, and nothing mutates or compares them by identity.
- **No stale references to removed names** (`denyFor`, `LEAF_UNDETERMINED`, `answered`, `constant`, `UNDETERMINED`) in code or tests. `LEAF_UNDETERMINED` survives only as a string in one test, noted as IN-05.
- **Three uncovered `??` fallbacks** (`Walk.ts:496`, `578`, `635`): not new and not a defect. See IN-01 for the judgement.

The findings below are one stale doc claim on a public export and five low-severity items.

## Warnings

### WR-01: `isHeld`'s doc and the module header still say `evaluate` and `toPredicate` share it

**File:** `packages/core/src/LeafNeeds.ts:288-296` (also the header at `:10-11`)
**Issue:** The doc says `isHeld` is "the one test of a row's outcome that `evaluate` and `toPredicate` share, so no other outcome ... can read as an allow in one and a denial in the other". After this phase neither interpreter calls it. `git grep isHeld packages/*/src` finds only the declaration, the barrel line `index.ts:273` and `devtools/src/model/Remedies.ts`. `Walk.ts` and `Predicate.ts` now go through `leafTrace` and `judged`, which read the judgement's tag.

The sentence is on a public export, so it is the text a consumer reads. It now states an invariant that no longer holds: the shared test is the judgement tag, not `isHeld`. It would also lead a maintainer to think a change to `isHeld` affects the interpreters. It does not.

**Fix:** Rewrite the doc to what the function is now: the public test of a single outcome, used by `@qadi/devtools`. Point at `judgementOf` and `LEAF_JUDGEMENTS` as the step both interpreters read. Make the matching edit to the "Package-private except `isHeld` and `LeafOutcome`, which the barrel names" sentence in the header only if its reason has changed.

## Info

### IN-01: Necessity: the three `??` fallbacks in `Walk.ts`

**File:** `packages/core/src/Walk.ts:496`, `:578`, `:635`
**Category:** necessity
**Issue:** The reviewer was asked to judge these three fallbacks. They are impossible-state guards that rest on judgement, so this is Info.

- **`:496`, `resource ?? NO_RESOURCE`.** `absenceOf` has already failed with `MissingResource` when `!supplied.resource` for an `own === "Resource"` leaf (`LeafNeeds.ts:232-234`). That makes the `undefined` arm unreachable at runtime.
- **`:578` and `:635`, `child.reason ?? ...` and `trace.reason ?? ...`.** `evaluateNode` builds every denying trace through `deny`, `denyMarked` or `LEAF_TRACE.Refused`/`Undetermined`, and all of them require a `reason: string`. So the fallback sentence cannot occur on an evaluated trace.

All three exist to satisfy a type. `Trace.reason` is `string | undefined` (`Decision.ts:48`) because a trace decoded from the wire may lack one, and `resource` is `Resource | undefined`. Removing a fallback needs a type change, and the house rules forbid the `!` and `as` that would otherwise be the shortcut.

They are not new and not wrong, and the phase did not touch them. Keep them.
**Fix:** No change. If someone wants them gone, make the walk's internal trace type carry `reason: string` for a denial and take `resource: Resource` after the absence check.

### IN-02: `Plan` has two arms that are now identical

**File:** `packages/core/src/Predicate.ts:406-407` and `:739-740`
**Issue:** This phase changed `Constant` from `{ value: boolean }` to `{ judged: Judged }`. It now has the same shape as `Column`, and the two `run` arms are the same expression, `Effect.succeed(p.judged)`. `compileTree` builds `Constant` for a settled leaf and `Column` for a column leaf. After this change the distinction is a name only: nothing reads the tag differently, and `run` is the only consumer of either.

That is a duplicate arm and a duplicate union member. The comment added above `Constant` ("A leaf the subject and the request settle") describes a distinction `run` no longer makes.
**Fix:** Merge them into one arm, for example `Settled`, built by the `HasRole`, `HasPermission`, `HasAction` and `HasResourceAttribute` cases and run as `Effect.succeed(p.judged)`. This is optional: both names are cheap, and the split documents where each fold came from.

### IN-03: The `LeafRowAgreement.test.ts` header edit adds a claim the file does not satisfy

**File:** `packages/core/test/LeafRowAgreement.test.ts:5-8`
**Issue:** The phase rewrote the sentence to say "`LEAF_VERDICTS` is only how a reader turns the answer it got into a judgement (its outcome and its kind)". The file does not import `LEAF_VERDICTS`. A search for it finds only these header lines, and it was equally absent at the base. Its readers use `signatureOutcomeOf`, `ACTED_ROWS` and the port reads, which still return bare outcomes, not judgements. So the edited sentence is now false in a more specific way than before. The edit also pushed one comment line well past the hand-wrap width.
**Fix:** Either delete the `LEAF_VERDICTS` sentence, or rewrite it to say what the readers actually use (`signatureOutcomeOf` and `ACTED_ROWS`, which answer an outcome). Revert the hunk if neither is wanted.

### IN-04: `toPredicate` does not pass a column leaf through the one judgement step

**File:** `packages/core/src/Predicate.ts:344-366` (`columnJudged`), with the claim in `.changeset/core-leaf-judgement-stated-once.md`
**Issue:** The changeset says a leaf's answer "is now judged in one step that both `evaluate` and `toPredicate` translate", and "no leaf can drop it". That holds for nine of the ten leaves. `HasResourceAttribute` in `toPredicate` still derives its established/open split by hand in `columnJudged`. That function builds `{ holds: FALSE, cannot: presentWith(column, null) }` and the range formulas, mirroring `Compare.ts`'s verdicts in prose. It never reads `judgementOf` and bypasses `LEAF_JUDGED`. The compiler therefore does not enforce agreement between the two interpreters for this leaf.

This is inherent: a column fold is a formula over rows, not a judgement on one value. It is not a defect of this phase. Only the golden rows and the row-agreement tests keep the two in step: `HasResourceAttribute/ReferenceAbsent`, `/Incomparable` and `/ValueAbsent` in `LeafJudgement.characterisation.test.ts`.
**Fix:** No code change. Reword the changeset and ADR-QD-224 to "every leaf but a resource-attribute column", or add a comment on `columnJudged` saying it is the one fold outside `LEAF_JUDGED` and which golden rows pin it.

### IN-05: The barrel test still lists a name that no longer exists, and the spec still describes the removed table

**File:** `packages/core/test/LeafNeeds.test.ts:574`; `spec/behaviors/04-matchers.md:404`
**Issue:** Two stale references to the removed table.

- **Test.** `"LEAF_UNDETERMINED"` is in the list of names the barrel must not export. The name was deleted, so the entry checks nothing. It is harmless but misleading.
- **Spec.** BEH-QD-841 says `VERDICT_UNDETERMINED` is "the one place" for which verdicts are open, "and the leaf's undetermined table spreads it". `LeafNeeds.ts` no longer spreads it: `LEAF_JUDGEMENTS` is hand-written and tied to `OpenVerdict` by type. `spec/` is normative (AGENTS.md section 11). The rest of the spec was updated in this phase (Rev 1.11), but this line was missed.

**Fix:** Drop the `LEAF_UNDETERMINED` entry from the test list. Edit the spec sentence to: "`core`'s internal `Compare.ts` states which verdicts are open once, as `OpenVerdict`; `VERDICT_UNDETERMINED` and `LEAF_JUDGEMENTS` are both typed by it."

---

_Reviewed: 2026-12-02_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
