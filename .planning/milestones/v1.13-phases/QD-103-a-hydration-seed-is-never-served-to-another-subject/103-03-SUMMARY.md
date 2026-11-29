---
phase: QD-103-a-hydration-seed-is-never-served-to-another-subject
plan: 03
subsystem: spec
tags: [adr, spec, hydration, react, decision-record]

requires:
  - phase: QD-103
    provides: "plan 01's reserved ids (ADR-QD-217, CCR-QD-496, BEH-QD-845)"
provides:
  - "ADR-QD-217, A seed is read only by its own subject, indexed and traced"
  - "the CCR-QD-496 row, opened"
  - "dated amendments in ADR-QD-039 and ADR-QD-149"
  - "the one owner-approved test amendment recorded before the code that needs it"

affects: [103-04, 103-05, 103-06, 103-08, 103-09]

ids: ADR-QD-217, CCR-QD-496, BEH-QD-845
adr_used: ADR-QD-217 (spec/decisions/217-a-seed-is-read-only-by-its-own-subject.md)

actuals:
  tokens: 14000
  tasks: 2
  commits: 2
plan_head_before: 9c57df1f203e07e2d7d73d5c8cb4febf6c35d6cc
plan_head_after: 04a59c14140fc37583e6bd9e949f8326934d3c52
commits: 2

tech-stack:
  added: []
  patterns: ["ADR in ADR-QD-216's shape; dated amendment notes beside, never over, the text they qualify"]

key-files:
  created:
    - spec/decisions/217-a-seed-is-read-only-by-its-own-subject.md
  modified:
    - spec/decisions/index.yaml
    - spec/traceability.md
    - spec/README.md
    - spec/decisions/039-a-seed-is-not-an-authority.md
    - spec/decisions/149-a-seed-is-held-by-its-question.md

key-decisions:
  - "ADR-QD-217 records the enforcement point (read), the id comparison, the closed standing Unclaimed/Held/Spent with its six-row table, the subscribed read and its one extra rebuild, subject-before-answer, per-registry state and recycle, silent spend, hydrate unchanged, tests/mutation/no bench, and the Effect-native check."
  - "BEH-QD-845 is named only in the CCR row's reserved-id list; the ADR does not link it. Plan 103-08 links it once the behaviour exists."

requirements-completed: [AX-02, AX-03]

duration: 12min
completed: 2026-11-28
status: complete
---

# Phase 103 Plan 03: The Decision Record Summary

**ADR-QD-217 ("A seed is read only by its own subject") is written, indexed, traced and born under the opened CCR-QD-496 row, and ADR-QD-039 and ADR-QD-149 carry dated amendments, all before any source edit.**

ADR number used: **ADR-QD-217**, file `spec/decisions/217-a-seed-is-read-only-by-its-own-subject.md`. CCR row: **CCR-QD-496**. BEH-QD-845 is reserved and not yet written.

## Accomplishments

- ADR-QD-217 at Revision 1.0 in ADR-QD-216's shape, sections (a) to (j), with the six-row standing table, the six-row effect-native table (`Hydration.ts:94`, `:166`, `Atom.ts:183`, `AtomRegistry.ts:727-738`, `:1058-1063`, `Match`) and the `Record`-table form stated as the choice.
- The owner's approval of 2026-11-28 ("Amend the test") is recorded in (d): `SeededQuestion.test.ts`'s liveness-order expectation `["live", "release", "live after subject"]` becomes `["live", "release", "live after subject", "release", "live after subject"]`. The reason: with a subscribed subject read, `read` depends on the subject directly and through the computation, and the registry rebuilds a valid child once per changed parent (`affectedBy`). The count stays balanced, no render sequence moves, and the non-subscribing variant that keeps the old expectation leaves "another subject while pending" open.
- `index.yaml` entry, `traceability.md` row (Rev 1.347) and `README.md` CCR-QD-496 row (Rev 1.431), opened with the wording CCR-QD-495 used.
- ADR-QD-039 (Rev 1.4) gains a dated `> **Amended …**` note after its 2026-11-12 amendment; ADR-QD-149 (Rev 1.3) gains a dated `## Amendment` section after its last one. No original line was removed: the only removed lines in the diff are the two header rows.

## Task Commits

1. Task 1: `3b5cd8a7` docs(103-03): record that a seed is read only by its own subject
2. Task 2: `04a59c14` docs(103-03): amend ADR-QD-039 and ADR-QD-149 for the seed's standing

## Verification

- `pnpm spec:verify:strict`: 21 pass, 0 fail, 0 skip (after each task); `node scripts/spec-revise.mjs --check` clean.
- Acceptance greps: all ten required strings present in the ADR; 0 matches of decision, requirement, plan or phase ids in the ADR and the two amended ADRs; the two `…-NEXT` hits in `spec/README.md` are older change-history rows already on the base (CCR-QD-403, CCR-QD-192), unchanged.
- `git diff --stat 9c57df1f..HEAD -- packages` is empty.

## Deviations from Plan

None - plan executed as written. One reading made explicit: the ADR does not link BEH-QD-845 (the plan says plan 103-08 links it once it exists), so the id appears only in the CCR row's reserved-id list, as CCR-QD-495's opening did for its unborn ids.

## Known Stubs

None.

## Threat Flags

None.

## Self-Check: PASSED

- `spec/decisions/217-a-seed-is-read-only-by-its-own-subject.md`: present.
- `3b5cd8a7` and `04a59c14` are ancestors of HEAD.
