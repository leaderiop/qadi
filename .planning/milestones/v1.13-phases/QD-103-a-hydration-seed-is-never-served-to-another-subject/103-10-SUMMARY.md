---
phase: QD-103-a-hydration-seed-is-never-served-to-another-subject
plan: 10
subsystem: testing
tags: [gap-closure, mutation, spec, adr, react, hydration]
status: complete

requires:
  - phase: QD-103
    provides: plans 103-01 to 103-09 (the phase's mutation records and ADR-QD-217 at 1.2)
provides:
  - the gap's mutation commands (`record gap-base`, `record gap-close <file>`, `compare gap`, `floor gap`)
  - QadiAtoms.ts's score on the untouched tree, with the gap base commit
  - ADR-QD-217 1.3 restoring the literal rule, ADR-QD-199 1.1, the CCR-QD-496 row reopened

affects: [103-11, 103-12, 103-13, 103-14, 103-15]

requirements-completed: [SEED-02, AX-02, AX-03, AX-05]

estimate:
  tokens: 90000
  tasks: 2
actuals:
  tokens: 14000
  tasks: 2
  commits: 2
plan_head_before: 9f8c6ad03f39ac4e620a2c48812a73b37946d45f
plan_head_after: 216cffe659e637d66215d3daaefe3f61127c2604
commits: 2

tech-stack:
  added: []
  patterns: ["the gap writes its own record files so the phase's committed records stay as measured"]

key-files:
  created:
    - .planning/phases/QD-103-a-hydration-seed-is-never-served-to-another-subject/103-mutation-gap-base.json
  modified:
    - .planning/phases/QD-103-a-hydration-seed-is-never-served-to-another-subject/103-mutation.mjs
    - spec/decisions/217-a-seed-is-read-only-by-its-own-subject.md
    - spec/decisions/199-a-providers-registry-lifetime-has-a-react-free-owner.md
    - spec/README.md

key-decisions:
  - "The gap base measures QadiAtoms.ts only; SeededQuestion.ts is held to its committed phase close (93.55), SeedStanding.ts and SubjectAtom.ts to a floor of zero open mutants."
  - "The CCR-QD-496 row is reopened here and completed by the gap close."

duration: 25min
completed: 2026-11-28
---

# Phase 103 Plan 10: The gap's mutation base and the literal rule Summary

**The gap's mutation commands sit beside the phase's unchanged ones, `QadiAtoms.ts` is measured at 89.47 on the untouched tree, and ADR-QD-217 1.3 states the literal rule (a per-registry `SubjectsHeld` record) before any code changes.**

## Performance

- Two tasks, two commits; one Stryker run (about 34 seconds), one `pnpm spec:verify:strict`.

## Accomplishments

- `103-mutation.mjs` gains `record gap-base`, `record gap-close <file>`, `compare gap` and `floor gap`, with their own record files
  (`103-mutation-gap-base.json`, `-gap-close.json`, `-floor-gap.json`). The only removed line in the diff is the usage message; the
  phase's own `compare` still exits 0 and its three committed records are untouched.
- Gap base: `packages/react/src/QadiAtoms.ts`, mutated alone with the phase's invocation on a clean `packages/` tree.
  **Score 89.47**: 34 killed, 0 timeout, 4 survived, 0 no coverage, 1 ignored (39 mutants). Stryker exited 0 (above the break
  threshold of 80). The four open mutants are all on line 211, the `subjectsEqual` guard
  (`a === b || (a !== undefined && b !== undefined && subjectEquivalence(a, b))`): three `ConditionalExpression` to `true` and one
  `LogicalOperator` (`a !== undefined || b !== undefined`). They are the hand-written `undefined` guards the ADR says were
  equivalent mutants, which the `Option`-lifted equality removes.
- Gap base commit: `gap_base` = `9f8c6ad03f39ac4e620a2c48812a73b37946d45f` (the commit before the record's own, `d97f08c2`).
- ADR-QD-217 Revision 1.2 to 1.3: a new dated note below the kept 1.2 note withdraws the narrowing. It states the rule, the
  `SubjectsHeld` record (`None`, `One`, `Changed`), where it is written (the subject atom's write and build, `SubjectAtom.ts`),
  where it is kept (a `WeakMap` per atom set keyed by the registry, outliving `reset`), the fold, that `read` consults it after
  the subject read and before the standing's table, that a refresh keeps the subject, the stated residual (`initialValues` never
  read or written before a `reset`), the two rejected designs, the effect modules checked with file and line, the moved
  expectation, and the owner's words "Make it literal".
- ADR-QD-199 Revision 1.0 to 1.1: a dated note that the refresh consequence changed and that the subject atom lives in
  `SubjectAtom.ts`; RO16 still pins the kept subject.
- `spec/README.md` Revision 1.433 to 1.434: the CCR-QD-496 row names both new revisions and is reopened for the gap closure.

## Task Commits

1. Task 1: `d97f08c2` test(103-10): the gap's mutation commands and the base of QadiAtoms.ts
2. Task 2: `216cffe6` docs(103-10): the seed rule is literal again; a refresh keeps the subject

## Verification

- `103-mutation-gap-base.json`: 40-hex `gap_base`, one file, `QadiAtoms.ts`, score 89.47, 38 detected-or-open mutants.
- `node 103-mutation.mjs compare` exits 0 (`SeededQuestion.ts` base 91.94, close 93.55).
- `record gap-close packages/react/src/Nope.ts` exits 1 with a `103-mutation:` message; `compare gap` before any gap close exits 1
  with a named message.
- `pnpm spec:verify:strict`: 21 PASS, 0 FAIL, 0 SKIP. `node scripts/spec-revise.mjs --check`: every Revision matches.
- ADR-QD-217 holds two `Amended 2026-11-28` notes (the 1.2 note kept); no removed line outside Revision and Change History; no
  plan, decision or requirement id added to either ADR.

## Owner-approved expectation flip (not applied here)

The owner's words on 2026-11-28, "Make it literal", approve flipping the first row of the describe "a seed's standing is stepped
when its question is read, not when its subject changes (ADR-QD-217)" in `packages/react/test/SeededQuestion.test.ts` (the row
"a subject change made and undone while nothing reads the question is not seen: its own seed covers again") to assert the seed is
spent, with the row and describe retitled to the literal rule. This plan names it in ADR-QD-217's "What moves"; the test edit
belongs to the plans that follow (103-11, 103-12). The liveness array approved earlier is untouched.

## Deviations from Plan

None - plan executed exactly as written.

## Auth gates

None.

## Known Stubs

None.

## Threat Flags

None. No network, auth, file-access or schema surface was added; `103-mutation.mjs` is a phase script under `.planning/`.

## Self-Check: PASSED

- `103-mutation-gap-base.json`, `103-mutation.mjs`, the two ADRs and `spec/README.md` exist and are committed.
- Commits `d97f08c2` and `216cffe6` are ancestors of HEAD.
