---
phase: QD-111-a-leaf-s-judgement-stated-once-for-both-interpreters
plan: 02
subsystem: testing
tags: [characterisation, golden, toPredicate, evaluate, undetermined-mark, vitest]

requires:
  - phase: QD-111
    provides: "plan 01's bases (mutation, coverage, surface, bench gate) at phase_base fbfd6b9c"
provides:
  - "packages/core/test/LeafJudgement.characterisation.test.ts: 65 rows, one per leaf tag and outcome, green on the base"
  - "five scratch variants of packages/core/src shown failing the golden, each reverted"
  - "the OA-1 mapping of every LeafVerdict.test.ts cell to a golden row"
affects: [QD-111 plans 03 to 13]

actuals:
  tokens: 11908
  tasks: 2
  commits: 3

plan_head_before: bc81cccd
plan_head_after: c4bfa57336715e5641ac2b8a34aecdcf226af6f9

tech-stack:
  added: []
  patterns:
    - "row tables of literals with a thin adapter that reads a decision and a fold back as the same literals (StoreCallOutcomes analog)"
    - "the undetermined mark read as Object.hasOwn(trace, \"undetermined\") plus the value true, never as a boolean the code computes"

key-files:
  created:
    - packages/core/test/LeafJudgement.characterisation.test.ts
  modified:
    - .planning/phases/QD-111-a-leaf-s-judgement-stated-once-for-both-interpreters/111-RED-EVIDENCE.md

key-decisions:
  - "Each row expects the leaf's fold and the fold of not(leaf): the pair is what separates an established denial (False, True) from an undetermined one (False, False)."
  - "A port failure under a refused leaf is pinned as the refusal, which is the marker that the port was never asked."
  - "A failure is read as its enumerable fields plus its cause, which an error keeps off its enumerable fields; CustomPredicateError carries its text in reason and exposes no cause."

requirements-completed: []

duration: 12min
completed: 2026-12-02
status: complete
---

# Phase QD-111 Plan 02: The Golden Summary

**A 65-row characterisation of every leaf's decision, trace mark, reason and toPredicate fold (leaf and negation), written and green on the phase base, with five source scratches shown failing it.**

phase_base: fbfd6b9c6dfebe159bbb679bec1acacdd2ce891f. `git diff fbfd6b9c -- packages/core/src` was empty at every commit and after every scratch.

## What the golden pins

`packages/core/test/LeafJudgement.characterisation.test.ts` imports only `@effect/vitest`, `effect/Effect`, `effect/Result`, `../src/index.ts` and `./helpers.ts`. Each row is `{cell, policy, subject, request, options, ports, cells, evaluate, translate}` with literal expectations:

- `evaluate`: `Allows`, `Denies` (decision, `trace.policyTag`, reason and trace reason, mark `absent` or `true`) or `Fails` (the failure's tag and fields).
- `translate`: `Folds` (the leaf's fold, the fold of `not(leaf)`, and for column leaves the fold applied to the row's cells), `Refused` (policy tag and reason, for both the leaf and its negation) or `Failed`.

Coverage: HasRole, HasPermission, HasAction (held, not held, no action), HasAttribute (Held, Neq Held, NotHeld, Neq NotHeld, ValueAbsent, ReferenceAbsent, Incomparable, a composite carrying its inner open answer, the resolver's failure, a matcher reading the action with none), HasResourceAttribute (the same plus an open, a closed and an empty row, no resource, and the composite refused with "has no predicate form"), HasRelationship (Related, Unrelated, Unknown, failure, no resource id), HasActed and HasNotActed at both scopes (Acted, NotActed, Unknown, history failure, and no resource id at scope Resource), HasCustom (true, false, registry failure), HasSignature (matched with and without a signer role, scope Any, none on file, none matching, history failure, no resource id).

Every failure row is `scriptedPort(<port>, () => PortReply.fail("down"))`; no port error is built with `new`, and no house-style budget moved.

## Scratches (each reverted, `git status --porcelain -- packages` empty after)

| # | Edit | Failing rows |
| - | ---- | ------------ |
| i | `Walk.ts` `evaluateHasRelationship`: `denyFor` replaced by `deny` (mark dropped) | `HasRelationship/Unknown` |
| ii | `Predicate.ts` `answered` always established | `HasAttribute/ReferenceAbsent`, `HasAttribute/Incomparable`, `HasAttribute/a composite matcher ...`, `HasActed/Any/Unknown`, `HasNotActed/Any/Unknown` (negation's fold) |
| iii | `Walk.ts` `ACTED_DENIAL.Unknown` sentence changed | `HasActed/Resource/Unknown`, `HasNotActed/Resource/Unknown`, `HasActed/Any/Unknown`, `HasNotActed/Any/Unknown` |
| iv | `Walk.ts` `HasAction` absence guard removed | `HasAction/no action` |
| v | `Walk.ts` `evaluateHasCustom` catches `CustomPredicateError` as a denial | `HasCustom/the registry fails` |

All five were assertion failures. The golden is green again on the restored tree (65 passed, 0 failed). Full text in `111-RED-EVIDENCE.md` under `## Plan 02: the golden`.

## OA-1

The 63 cell labels and 33 reason strings of `LeafVerdict.test.ts` (96 in all) occur verbatim in the golden, and `### OA-1 mapping` in the evidence maps each of its 15 tests to the golden rows holding the same cells. `LeafVerdict.test.ts` is untouched and still green; plan 08 deletes it.

## Commits

- `6a5bce1a` test(111-02): pin every leaf's decision, mark and fold on the base
- `323d4d8f` test(111-02): pin the open and the empty row of a resource attribute's fold
- `c4bfa573` docs(111-02): record the golden's discrimination and the OA-1 mapping

## Deviations from Plan

**1. [Rule 2 - completeness] A second test commit added three rows.** Test 15 of `LeafVerdict.test.ts` filters the rows `{state:"open"}`, `{state:"closed"}` and `{}` through one `state = open` fold, and the first commit held only the `{id}` row for that matcher. Three rows (an open row, a closed row, an empty row) were added in `323d4d8f` before the scratches, as the plan allows while the tables are still open, so the mapping is one for one. The golden has 65 rows against the plan's floor of 60.

**2. [Observation] A failure's `cause` is read explicitly.** The failure error classes keep `cause` off their enumerable fields, so the adapter reads it with `Reflect.get`; `CustomPredicateError` has `reason` and no `cause`. Expected literals state both as the base gives them.

No requirement was marked complete (the orchestrator's instruction); `requirements-completed` is empty.

## Known Stubs

None.

## Threat Flags

None.

## Self-Check: PASSED

The golden file and the evidence file exist; `6a5bce1a`, `323d4d8f` and `c4bfa573` are ancestors of HEAD; `git diff --quiet fbfd6b9c -- packages/core/src` exits 0; `git status --porcelain -- packages` prints nothing; each commit carries one `Co-Authored-By` trailer; the three automated checks of Task 1 and the two of Task 2 pass; `pnpm typecheck` and `node scripts/check-house-style.mjs` pass with the golden in place.
