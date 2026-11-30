---
phase: QD-104-children-see-rechecking-while-a-subject-change-is-pending
plan: 07
subsystem: spec
tags: [spec, react, subject-change, behaviours, invariants]

requires:
  - phase: QD-104 plan 03
    provides: the pending test file's traceability row
  - phase: QD-104 plan 06
    provides: mechanism asked-subject-evaluation and the measured suspense rows
provides:
  - BEH-QD-067 and BEH-QD-068 restated, BEH-QD-846 added
  - the guide's account-switch paragraph and section 9 rewritten
  - INV-QD-094, INV-QD-046 and INV-QD-028 restated with dated notes
  - ADR-QD-218 at revision 1.1 with the measured rows

affects: [104-09, 104-10]

phase_base: d7a18d079b9385b144635070f75edcdc9cb3b7ec
ids: ADR-QD-218, CCR-QD-497, BEH-QD-846
mechanism: asked-subject-evaluation

actuals:
  tokens: 9000
  tasks: 2
  commits: 2
plan_head_before: 67497649196f6e799e5473f4dc4cf2ad2c8dbff7
plan_head_after: a3db0b4b0218ff4142c63f857663c324e3c41d6c
commits: 2

key-files:
  created: []
  modified:
    - spec/behaviors/09-react.md
    - spec/appendices/react-integration.md
    - spec/invariants.md
    - spec/traceability.md
    - spec/decisions/218-a-pending-subject-change-reads-as-a-re-check.md

key-decisions:
  - "The seeding requirement's 'for one frame' (the cost of writing the first subject after construction) is reworded to 'until that effect has run', with the change quoted in BEH-QD-067's dated note, because the plan's scan counts any such line outside a note. The meaning is unchanged."
  - "BEH-QD-846 also gets its own row in the behaviour table of the traceability matrix, beside the pending test file's row, so the id is traced from both sides."

requirements-completed: [SUBJ-04]

status: complete
duration: 25min
completed: 2026-11-28
---

# Phase 104 Plan 07: The Spec Chain Summary

**The behaviour spec, the guide and three invariants now state that a pending subject change reads as a re-check on every surface; the accepted one-frame window survives only in dated notes and history cells.**

## Accomplishments

- `09-react.md` (Revision 3.29): BEH-QD-067's later-change requirement replaces the accepted-cost sentences with the re-check rule, with a dated `> **Amended**` note quoting the replaced text; BEH-QD-068 gains the suspense requirement for the asked-subject read (suspends until that subject's own decision settles; resolves once the registry holds the subject where React commits, with the subject's own decision where it cannot; a change to no subject stays suspended) with its note; the reveal paragraph of BEH-QD-749 says that frame reads `Rechecking`; new `BEH-QD-846` states the window rule, its cases and the equal-subject and first-render exceptions, and is pinned by the pending test file.
- `react-integration.md` (Revision 1.5): section 8's account-switch paragraph rewritten, section 9 gains the suspense sentence.
- `invariants.md` (Revision 1.245): INV-QD-094, INV-QD-046 and INV-QD-028 restated in place, each with a dated note, the three linked to BEH-QD-846 and ADR-QD-218.
- `traceability.md` (Revision 1.356): the pending file's row names BEH-QD-846, INV-QD-046 and INV-QD-028; a BEH-QD-846 row added.
- ADR-QD-218 revision 1.1: section (f) records s1 to s4, the sign-out row and the newsroom e2e (pass, 30 tests), and that no owner decision was asked.

## Verification

- `pnpm spec:examples`: exit 0, 125 blocks compile.
- `pnpm spec:verify:strict`: 21 PASS, 0 FAIL, 0 SKIP.
- `node scripts/spec-revise.mjs --check`: exit 0.
- `node scripts/check-house-style.mjs`: exit 0, 656 files clean.
- Window scan outside `>` lines and Change History cells: 0 in `09-react.md`, `react-integration.md` and `invariants.md`.
- Identifier scan (decision, requirement, plan and phase ids) over the changed lines: 0.
- `git status packages/`: clean.

## Deviations from Plan

None to the work. Two acceptance criteria read differently from their stated numbers: `grep "QadiProvider.pending.test.tsx" spec/traceability.md | grep -c "BEH-QD-846"` prints 2, not 1, because the new BEH-QD-846 row also names the test file (the pending file's own row names the id once). The identifier scan over whole `invariants.md` and `traceability.md` finds 4 and 4 matches that predate this plan (older ids in other sections); none is on a changed line.

## Known Stubs

None.

## Threat Flags

None. Specification only.

## Requirements

SUBJ-04 marked complete: BEH-QD-067, BEH-QD-068, BEH-QD-846 and the three invariants are rewritten, and the window scan passes. AX-02 is not re-marked here.

## Self-Check: PASSED

- Commits 9f530328 and a3db0b4b are on `audit-fixes` (`git merge-base --is-ancestor` checked).
- The five spec files and this summary exist.
