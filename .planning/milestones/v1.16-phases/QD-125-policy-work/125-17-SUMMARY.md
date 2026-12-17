---
phase: QD-125-policy-work
plan: 17
subsystem: devtools
tags: [devtools, policy-diff, property-tests, fast-check, agreement]
status: complete

requires:
  - phase: QD-125-policy-work
    provides: "policyDiff, DiffQuestion, DiffLimit (plans 14 and 15); diffQuestions (plan 16); the agreement corpus (phase 121)"
provides:
  - "test/agreement/arbitraries.ts: policyArb, inputArb, WEAKENINGS (nine named kinds answering Option), weakeningsOf, weakeningOf, replaceLeaf, negateLeaf, FIELD_QUESTIONS, ARBITRARY_SEED"
  - "test/model/PolicyDiff.property.test.ts: P1 (completeness over the Edits sweep, nothing invented) and P2 (every single-step widening weakening found, with the grant)"
  - "the policyDiff member of AgreementFeature, its runner and its pinned count (34)"
affects: [125-24, 125-27, 125-32]

requirements-completed: []

actuals:
  tokens: 9500
  tasks: 3
  commits: 3
plan_head_before: 652b4ee3c515231b83a135068d752377b783ca4a
plan_head_after: 713e31d8d4b2b5b7dc1d9872a9bd17e9ed7387c8

tech-stack:
  added: []
  patterns:
    - "A weakening is a named function answering Option, acting at the first node that fits; the seven that let a subject in act only at positive polarity (not beneath a Not, not in a deny row's condition)"
    - "A property over Effects is a FastCheck.sample with a seed run inside one it.effect, not an async property: the counterexample is named in the assertion message"

key-files:
  created:
    - packages/devtools/test/agreement/arbitraries.ts
    - packages/devtools/test/agreement/arbitraries.test.ts
    - packages/devtools/test/model/PolicyDiff.property.test.ts
  modified:
    - packages/devtools/test/agreement/AgreementFeature.ts
    - packages/devtools/test/agreement/runners.ts
    - packages/devtools/test/agreement/Agreement.test.ts

key-decisions:
  - "The nine weakening kinds are DropAllOfPart, AddAnyOfPart, RenameGrant, WidenFields, DropObligation, RemoveNot, PermitAhead (the seven widening ones, WIDENING_KINDS) and ReplaceLeaf, NegateLeaf (which claim no direction and act anywhere); the stand-in everywhere is the role contractor, which no corpus policy grants"
  - "P2 runs over CORPUS plus FIELD_QUESTIONS (one extra corpus-shaped question with a fields restriction, kept in arbitraries.ts because no corpus policy restricts fields and CORPUS' pinned counts must not move); it skips a question on replaced ports or with an unkeyable subject, which a diff under fixtures cannot ask"
  - "P1's oracle is verdict widenings (loaded Deny, draft Allow) over the questions diffQuestions builds without the grant, and it also checks the converse: each verdict widening the diff reports is a Deny turned Allow by evaluate; fields and duty widenings are P2's, through WidenFields and DropObligation"
  - "The policyDiff agreement draft is anyOf([policy, hasRole(contractor)]) over the question as asked and a copy whose subject also holds contractor (given as a pin so the sweep weakens it); each reported witness and failure gives two rows, the loaded outcome under the loaded policy and the draft outcome under the draft"

patterns-established:
  - "An agreement member whose question differs from the corpus one names its rows' question with the witness's input and the policy of its side"

coverage:
  - id: D1
    description: "The corpus arbitraries decode through the Policy codec, evaluate without a defect and reach both verdicts; each of the nine weakening kinds applies to a corpus policy and changes it"
    requirement: DVPOL-03
    verification:
      - kind: unit
        ref: "packages/devtools/test/agreement/arbitraries.test.ts"
        status: pass
    human_judgment: false
  - id: D2
    description: "P1: over 200 seeded triples (1,110 questions, 181 verdict widenings by evaluate) every such widening is reported naming its subject, and no reported verdict widening is one evaluate does not find"
    requirement: DVPOL-03
    verification:
      - kind: unit
        ref: "packages/devtools/test/model/PolicyDiff.property.test.ts#P1"
        status: pass
    human_judgment: false
  - id: D3
    description: "P2: each of the seven widening kinds applied to a corpus policy (12 applications, every kind at least once) shows a widening of the expected class with the grant, each confirmed by evaluate; none excluded"
    requirement: DVPOL-03
    verification:
      - kind: unit
        ref: "packages/devtools/test/model/PolicyDiff.property.test.ts#P2"
        status: pass
    human_judgment: false
  - id: D4
    description: "The policyDiff agreement member: every reported question's loaded and draft outcome agrees with evaluate, 34 comparisons"
    requirement: DVPOL-03
    verification:
      - kind: unit
        ref: "packages/devtools/test/agreement/Agreement.test.ts#DVMOD-08 policyDiff agrees with evaluate on every corpus question"
        status: pass
    human_judgment: false

duration: 25min
completed: 2026-12-09
---

# Phase 125 Plan 17: The diff's proofs Summary

**Corpus arbitraries with a closed generator of nine weakening kinds, two properties (P1: nothing the sweep finds is missed; P2: every single-step widening weakening is found with the grant) and a `policyDiff` agreement member of 34 comparisons.**

## What was built

- `arbitraries.ts`: `policyArb` (corpus leaves, with optional `fields`, under `allOf`, `anyOf`, `not`, `rules` with every combining and permit and deny rows, and obligations; depth at most 4), `inputArb` (alice with some of four roles and the permission, a clearance, `doc-1` open, closed or absent, an action or none, and the relationship, history and signature rows the leaves read), and the weakenings. `WEAKENINGS` is a `Record` over the nine kinds, so a kind without a function is a compile error. The seven widening kinds act only at positive polarity, so a role added to an `anyOf` beneath a `Not` is not offered (the test pins that).
- `arbitraries.test.ts`: seeded samples decode through the codec, evaluate, reach Allow and Deny, and draw the composites; one test per kind names it and checks it applies to a corpus policy and changes it (`!Equal.equals`); `None` is answered where no place exists.
- `PolicyDiff.property.test.ts`: P1 and P2 as described in its header (ADR-QD-247, INV-QD-494). Both were run against a deliberately broken diff (`widenings` minus its first row) and both fail with a named counterexample; the diff was restored untouched.
- `policyDiff` in `AgreementFeature`, its runner in `runners.ts`, 34 comparisons pinned in `Agreement.test.ts`.

## Measured

- P1: 200 seeded triples (9 of them identical policies), 1,110 questions asked, 181 verdict widenings found by `evaluate`, every one reported.
- P2: 12 applications of the seven kinds over 19 usable questions (18 corpus ones plus `FIELD_QUESTIONS`), each of the seven kinds at least once, **0 excluded** (no `Unsynthesisable` exclusion was needed, so no limit had to name one; the test still fails with a named title if a widening is missing and no `Unsynthesisable` limit says why).
- The `policyDiff` agreement count is **34**: 17 of the 19 corpus questions on fixtures each give one widening witness, two rows each (the other two, the resource attribute and the unkeyable subject, have no asked pair on which the two policies differ). Every witness is a weakened copy of the contractor-holding subject that the loaded policy denies and the draft allows.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] `FIELD_QUESTIONS` added so each of the nine kinds applies to a corpus policy**
- **Found during:** Task 1
- **Issue:** no corpus policy carries a `fields` restriction, so `WidenFields` could not apply to "at least one corpus policy" and the plan's acceptance would fail.
- **Fix:** one corpus-shaped question with a restricted role lives in `arbitraries.ts` and joins `CORPUS` in the two test files that need it; `CORPUS` itself is untouched, so every other feature's pinned count is unchanged.
- **Files modified:** `packages/devtools/test/agreement/arbitraries.ts`
- **Commit:** 8ea826a63

**2. [Rule 3 - Blocking] The agreement draft needed a subject holding the stand-in role**
- **Found during:** Task 3
- **Issue:** the plan's draft `anyOf([q.policy, hasRole("contractor")])` over `q.input` and its weakenings never has a witness (no input holds `contractor`; weakenings only remove grants), so the member would compare nothing.
- **Fix:** the question set also carries a copy of the question whose subject holds `contractor` (passed as a pin, so its weakenings are asked too).
- **Files modified:** `packages/devtools/test/agreement/runners.ts`
- **Commit:** 713e31d8d

**3. [Rule 1 - Bug in the plan's wording] P1 and P2 are driven by `FastCheck.sample` inside `it.effect`**
- **Issue:** the diff is an Effect; an async property needs `Effect.runPromise` per run. The suite's other Effect properties sample a seeded run and loop inside the Effect, so this does too. A counterexample is named in the assertion message and is not shrunk.

### Owner-approved expectation changes

- The `policyDiff` agreement member joins `AGREEMENT` (group 2 of the first-round owner approval in 125-CONTEXT.md). No other existing expectation changed.

## Authentication gates

None.

## Known Stubs

None.

## Threat Flags

None. No file added here is reachable from `src`; the tests only read the diff.

## Notes for later plans

- 125-24 (the replay spike) and 125-27 (the replay agreement member): `arbitraries.ts` exports `policyArb`, `inputArb`, `weakeningOf(policy, input)` (an arbitrary of `Weakened | undefined`), `weakeningsOf`, `WEAKENINGS`, `WIDENING_KINDS`, `replaceLeaf`, `negateLeaf` and `ARBITRARY_SEED` (12517). `weakeningOf` takes the input too, because `RenameGrant` reads it. A replay weakening that must change the policy is checked with `weakeningsOf`, which drops any that leave it as it was.
- A property over an Effect is sampled and run in one `it.effect` (`FastCheck.sample(arb, { numRuns, seed })`), as `PolicyDiff.property.test.ts` does.
- 125-32 (spec): the `policyDiff` agreement member makes **34** comparisons (17 corpus questions, one widening witness each, two rows per witness); a new corpus question moves it, like the other members' counts. P1 is 200 runs at seed 12517 over verdict widenings; P2 covers the seven widening kinds over the corpus and `FIELD_QUESTIONS`. Traceability for INV-QD-494 can cite `packages/devtools/test/model/PolicyDiff.property.test.ts` and `packages/devtools/test/agreement/Agreement.test.ts`.
- P1 checks verdict widenings only (loaded Deny, draft Allow). Widenings of the visible fields and of the duties are exercised by P2's `WidenFields` and `DropObligation`, and by `PolicyDiff.classes.test.ts`.
- `RenameGrant` is a widening only for the input it reads: renaming `admin` to `editor` inside `anyOf([editor, admin])` would narrow. No corpus policy has that shape, and P2 confirms each corpus application, so the generator is not claimed to widen on every policy.

## Self-Check: PASSED

- `packages/devtools/test/agreement/arbitraries.ts`, `arbitraries.test.ts`, `packages/devtools/test/model/PolicyDiff.property.test.ts`: found.
- Commits 8ea826a63, 41c85eb36, 713e31d8d: found in history.
- `pnpm vitest run --project devtools` over `packages/devtools/test/agreement` and the property file: 38 passed; `tsc -b packages/devtools`, `tsc -p tsconfig.test.json --noEmit` and `node scripts/check-house-style.mjs`: clean.
