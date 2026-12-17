---
phase: QD-125-policy-work
plan: 15
subsystem: devtools
tags: [devtools, policy-diff, change-classes, structural-diff, explanation-fold]
status: complete

requires:
  - phase: QD-125-policy-work
    provides: "policyDiff, DiffRow, DiffLimit, runChunked (plan 14); the timeline diff's change classes (phase 124)"
provides:
  - "model/OutcomeChange.ts (package-private): changesOf / changeOf, ClassChange, ChangeKind, DiffVerdict, sameObligations, canonical, diffVerdictOfOutcome"
  - "policyDiff classifies both-allow pairs by visible fields and duties, with direction; counts allowedWhereLoadedFailed; fills structural; adds CustomAnsweredByDefault"
  - "DiffRow.kind (ChangeKind) and Diffed.allowedWhereLoadedFailed"
affects: [125-16, 125-17, 125-18, 125-19, 125-32]

requirements-completed: [DVPOL-03]

actuals:
  tokens: 13700
  tasks: 3
  commits: 3
plan_head_before: 2f1cc6071d291b95350cf499d7c04f4d581e2222
plan_head_after: 99794fd0a1d8cb72e787d706a309ee3f4336d4d1

tech-stack:
  added: []
  patterns:
    - "One comparison, two callers: the timeline diff and the policy diff read OutcomeChange.ts, so the Changes tab and the Diff view cannot disagree about what a change is"
    - "A tree alignment through core's foldExplanationCases with relative addresses: each node returns its own words and a path relative to itself, a parent prefixes .i for child i, so no policy-walk identifier is counted"

key-files:
  created:
    - packages/devtools/src/model/OutcomeChange.ts
    - packages/devtools/test/model/OutcomeChange.test.ts
    - packages/devtools/test/model/PolicyDiff.classes.test.ts
    - packages/devtools/test/model/PolicyDiff.structural.test.ts
  modified:
    - packages/devtools/src/model/TimelineDiff.ts
    - packages/devtools/src/model/PolicyDiff.ts

key-decisions:
  - "ChangeKind and DiffVerdict now live in OutcomeChange.ts and TimelineDiff.ts re-exports them, so the barrel line for TimelineDiff.ts is unchanged and OutcomeChange.ts imports nothing from the timeline diff (no cycle)"
  - "changesOf returns every class that differs, in the timeline diff's own priority (verdict, visibleFields, obligations), each with widens/narrows; changeOf is its first kind, which is what TimelineDiff.ts calls"
  - "A row is one class and one branch: rows group by (kind, path), so a field widening and a duty widening through one branch are two rows"
  - "Fields direction is core's: widens when !sameVisibleFields(intersectFields(draft, loaded), draft), narrows when the same against loaded; two sets that differ with neither holding are listed both ways"
  - "Duties compare as a multiset of canonical texts; dropping one the loaded allow carried widens, adding one narrows; a duty with no canonical text is shown in both lists, never dropped"
  - "Row order is branch path as numbers ($.2 before $.10), then class, then the witness's origin (Simulator, Pin, Recorded, Weakening, Synthesised); a row's subjects and its witness follow the same origin order"
  - "structural lists a one-sided node as Added or Removed only when its parent is on both sides, so an added subtree is one entry at its root; a node on both sides with different words is Changed; a table row's effect is part of its condition's words"
  - "StructuralChange stays {path, change} with no words: plan 14's shape, which BEH-QD-1008 as decided (a TaggedEnum with before, after, label) differs from"

patterns-established:
  - "A failure never enters a class: either side failing alone, or both failing with different tags, is a DiffFailure; a loaded failure with a draft allow is also counted in allowedWhereLoadedFailed"

coverage:
  - id: D1
    description: "The timeline diff and the policy diff read one outcome comparison; every existing TimelineDiff test passes unmodified"
    requirement: DVPOL-03
    verification:
      - kind: unit
        ref: "packages/devtools/test/model/OutcomeChange.test.ts#changesOf"
        status: pass
      - kind: unit
        ref: "packages/devtools/test/model/TimelineDiff.test.ts"
        status: pass
    human_judgment: false
  - id: D2
    description: "Both-allow pairs are classified by fields and duties with direction; incomparable fields are in both lists; equal sets and duties in none"
    requirement: DVPOL-03
    verification:
      - kind: unit
        ref: "packages/devtools/test/model/PolicyDiff.classes.test.ts#policyDiff, the classes of a both-allow pair"
        status: pass
    human_judgment: false
  - id: D3
    description: "A one-sided failure is a DiffFailure and an allow over a failed loaded policy is counted in allowedWhereLoadedFailed, never read as a denial"
    requirement: DVPOL-03
    verification:
      - kind: unit
        ref: "packages/devtools/test/model/PolicyDiff.classes.test.ts#policyDiff, failures"
        status: pass
    human_judgment: false
  - id: D4
    description: "Rows group by class and branch and order by numeric path then origin, for widenings and narrowings"
    requirement: DVPOL-03
    verification:
      - kind: unit
        ref: "packages/devtools/test/model/PolicyDiff.classes.test.ts#policyDiff, grouping and order"
        status: pass
    human_judgment: false
  - id: D5
    description: "structural lists Added, Removed and Changed nodes aligned by path through core's explanation fold with no verdict; a HasCustom leaf adds CustomAnsweredByDefault"
    requirement: DVPOL-03
    verification:
      - kind: unit
        ref: "packages/devtools/test/model/PolicyDiff.structural.test.ts"
        status: pass
      - kind: command
        ref: "node scripts/check-house-style.mjs"
        status: pass
    human_judgment: false

duration: 25min
completed: 2026-12-09
---

# Phase 125 Plan 15: The diff's classification Summary

**The policy diff now classifies every pair by the timeline diff's own change classes (verdict, visible fields, duties, each with a direction) through one shared `OutcomeChange.ts`, keeps failures and `allowedWhereLoadedFailed` apart from every verdict, groups and orders both lists by branch, and lists structural changes through core's explanation fold with no verdict.**

## Performance

- **Duration:** 25 min
- **Completed:** 2026-12-09T02:58:00Z
- **Tasks:** 3
- **Files modified:** 6 (4 new, 2 changed)

## Accomplishments

- `OutcomeChange.ts` holds the comparison `TimelineDiff.ts` used to hold privately (verdict class, `sameObligations`, canonical text) and adds the direction per class. `TimelineDiff.ts` calls `changeOf` from it; `TimelineDiff.test.ts` and `TimelineDiffText.test.ts` pass untouched.
- `policyDiff` reports a both-allow pair's field and duty changes as widenings and narrowings with a `kind` on the row, incomparable field sets in both lists, and one row per class and branch.
- A pair where one side failed is a `DiffFailure`; `Diffed.allowedWhereLoadedFailed` counts the ones where the loaded policy failed and the draft allows. Both failing with one tag is no change.
- Rows are ordered by branch path as numbers, then class, then origin; a row's affected subjects and its witness follow origin order.
- `structural` is filled from `explain(loaded)` and `explain(draft)` read with `foldExplanationCases`, and a `HasCustom` leaf in either policy adds `CustomAnsweredByDefault`. `scripts/check-house-style.mjs` is clean and the policy-walk table in AGENTS.md is unchanged.

## Task Commits

1. **Task 1: The shared comparison end to end** - `31dc624a0` (feat). Also holds the classification, grouping, ordering, failure count and structural alignment in `PolicyDiff.ts`, because they are one function's body; see TDD Gate Compliance.
2. **Task 2: Every class, failures, incomparable fields, grouping** - `8f779df19` (test)
3. **Task 3: The structural changes and the custom-leaf limit** - `99794fd0a` (test)

**Plan metadata:** the docs commits that follow this file.

## TDD Gate Compliance

Tasks 2 and 3 are `tdd="true"`, but the tracer commit (Task 1) already carried the whole of `PolicyDiff.ts`'s classification, ordering and structural reading, so the Task 2 and 3 tests passed on their first run and no RED was observed. This is the same sequencing plan 14 recorded. The one first-run failure was in a test of mine (`OutcomeChange.test.ts`): core merges identical duties by identity, so "one duty owed twice" is not a state an evaluation can produce, and the test was rewritten to a second, different duty. The plan's own `type` is `execute`, so no `type: tdd` gate sequence applies.

## Files Created/Modified

- `packages/devtools/src/model/OutcomeChange.ts` - the shared classes and their direction (package-private).
- `packages/devtools/src/model/TimelineDiff.ts` - `changeOf` reads the shared comparison; `ChangeKind`, `DiffVerdict` re-exported.
- `packages/devtools/src/model/PolicyDiff.ts` - classification by class and direction, grouping, ordering, failures count, structural alignment, custom limit.
- `packages/devtools/test/model/OutcomeChange.test.ts` (12 tests), `PolicyDiff.classes.test.ts` (15), `PolicyDiff.structural.test.ts` (10).

## Decisions Made

See `key-decisions`. Two more worth the reader's eye:

- **A one-sided node is `Added` or `Removed` only when its parent is on both sides.** The plan says "one `Added` at its path" for a part added to an `anyOf`; an added composite would otherwise list every descendant, and the view would show a tree's worth of lines for one edit. Removing a part from the middle of an `anyOf` shifts the ones after it, which reads as `Changed` at their paths: the alignment is by path, as the plan says, and says only what the text does at each address.
- **An obligation with no canonical text reads as its id alone in the structural words** (a `shortcut:` comment marks it), while the verdict comparison treats such a duty as changed in both directions.

## Deviations from Plan

### Plan-directed departures

**1. The classification and structural code landed in Task 1's commit.** The plan splits `PolicyDiff.ts` across three tasks; `classify`, `rowsOf` and the structural read are one pipeline inside `policyDiff`, so splitting the file's diff by task would have meant committing a half-wired `policyDiff`. Tasks 2 and 3 are test commits for behaviour already in place (TDD Gate Compliance above).

**2. `PolicyDiff.test.ts` was not touched.** Plan 14's test file passes as it was, with `allowedWhereLoadedFailed` and `kind` added to the shapes it does not read.

No auto-fix rule (1 to 4) was triggered. **Total deviations:** 0 auto-fixed, 2 plan-directed departures. **Impact:** none on the plan's truths; each truth has a test.

## Owner-approved expectation changes

None. No existing test was changed. `TimelineDiff.test.ts` has no diff against the phase base (`git diff --name-only` over it prints nothing).

## Issues Encountered

None beyond the first-run failure described under TDD Gate Compliance.

## Known Stubs

None. `Diffed.structural` is no longer always `[]`: `.planning/WINDOWS.md` row 5 is closed by the docs commit. `DiffLimit.StrengtheningWithheld` and `Unsynthesisable` are still declared and not produced; plan 16 produces them.

## Notes for later plans

- **Plan 16:** `DiffRow` has a new `kind: ChangeKind`; `Diffed` a new `allowedWhereLoadedFailed: number`. The limits order is `QuestionsOnly`, `Omitted`, `NoBase`, `CustomAnsweredByDefault`, `ClockFixed`; insert `StrengtheningWithheld` and `Unsynthesisable` where the spec's declared order puts them if a test pins order.
- **Plan 17 (words):** `StructuralChange` is still `{ path: string; change: "Added" | "Removed" | "Changed" }`, with no node words, so a sentence can say "changed node $.1", "added node $.2", "removed node $.2" and no more. A `DiffRow` has `kind` ("verdict" | "visibleFields" | "obligations"): word the three differently; a duty row's witness carries both outcomes' obligations.
- **Plan 19 (surface):** `StructuralChange` is a type-only interface in `PolicyDiff.ts`, and `125-surface-expected.txt` lists it as `(both)`; add a value of that name (for example constants for the three changes) or move it to the type group and fix the expected file together. `ChangeKind` and `DiffVerdict` are still public only through `TimelineDiff.ts`'s barrel line; `ClassChange`, `changesOf`, `changeOf`, `canonical` and `sameObligations` are package-private (`OutcomeChange.ts` is not in the barrel).
- **Plan 32 (records):** BEH-QD-1008 as decided gives `StructuralChange` as a `Data.TaggedEnum` with `before`, `after` and `label`; as built it is `{ path, change }` with no words. BEH-QD-1004 to 1007 as built: a row is one class and one branch; `allowedWhereLoadedFailed` is on `Diffed`; failures are one-sided failure or two failures with different tags; row order is numeric path, class, origin; the structural alignment is by path with the parent rule above.
- **Test fixtures that fail under `fixtures`:** `hasRelationship("blocked")` with no resource fails with `MissingResourceId`; `hasResourceAttribute("owner", eq(literal("x")))` with no resource fails with `MissingResource`. Two identical obligations nested or side by side merge to one in core, so a duty count of two needs two different duties.
- **Agreement member `policyDiff` (plan 21 or its owner):** the diff's `classify` now yields one `Found` per direction per class, so a runner that re-evaluates every witness must read `kind` on the row and treat a row in both lists as one pair found twice.

## Threat Flags

None. No new endpoint, auth path or file access; the diff still runs only under fixtures and the deterministic clock.

## Self-Check: PASSED

Created files exist, the three task commits are ancestors of HEAD, `TimelineDiff.test.ts` has no diff against the phase base, the whole devtools project passes (148 files, 2711 tests), `tsc -b packages/devtools`, `check-house-style.mjs` and `check-api-surface.mjs` are clean.
