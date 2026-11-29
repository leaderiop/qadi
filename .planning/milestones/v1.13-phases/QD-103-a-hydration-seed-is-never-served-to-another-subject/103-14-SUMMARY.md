---
phase: QD-103-a-hydration-seed-is-never-served-to-another-subject
plan: 14
subsystem: spec
tags: [gap-closure, docs, spec, changeset, website, seed]
status: complete

requires:
  - phase: QD-103
    provides: plans 103-12 and 103-13 (SubjectAtom.ts, SubjectsHeld, holdSubject, spendsSeed, stepSeedIn, SubjectAtom.test.ts)
provides:
  - BEH-QD-845 and BEH-QD-517 stating the literal rule and the record of the subjects a registry has held
  - BEH-QD-067 refresh note, BEH-QD-750 recycle clause, INV-QD-022 and INV-QD-317 naming the record
  - traceability rows naming SubjectAtom.ts, and a new SubjectAtom.test.ts row
  - the changeset and the website hydration paragraph in the literal rule's words

affects: [103-15]

requirements-completed: [SEED-02, SEED-04, AX-02, AX-07, AX-08]

estimate:
  tokens: 90000
  raw_tokens: 90000
  tasks: 2
  confidence: low
actuals:
  tokens: 9000
  tasks: 2
  commits: 2
plan_head_before: 95a6f231874a2a8dcb3f53f415378e4650d69e20
plan_head_after: 7089e0386e44588ea129b1610b00ee1f55d1e803
commits: 2

key-files:
  modified:
    - spec/behaviors/19-hydration.md
    - spec/behaviors/09-react.md
    - spec/invariants.md
    - spec/traceability.md
    - .changeset/react-seed-read-only-by-its-own-subject.md
    - apps/website/src/content/docs/docs/packages/react/hydration.md

key-decisions:
  - "The narrowed paragraph of BEH-QD-845 was replaced, not annotated: the spec says only the literal rule, with the record's three-row table."
  - "spec/README.md was not touched: no gate reported the CCR-QD-496 row out of step, so it is left for plan 103-15."

duration: 10min
completed: 2026-11-28
---

# Phase 103 Plan 14: The spec and docs back to the literal rule Summary

**BEH-QD-845/517, BEH-QD-067/750, INV-QD-022/317, the trace, the changeset and the website each say what the code does: a seed is spent by every subject its registry has held, whether or not its question was read at the time, and a refresh keeps the subject.**

## Accomplishments

- `19-hydration.md`: BEH-QD-845's two requirements are literal (a registry that has held a defined subject with another id, or from which one has left, spends the seed whether or not a read saw the change; a spent seed is never read again, a recycle or a refresh included). The "X to Y to X ... is not seen" paragraph is replaced by the rule, the `None` / `One` / `Changed` table, who writes the record (`makeSubjectAtom`, at every write and build), where `read` consults it (after the subject, before the standing's table), and that a recycle keeps it and a refresh keeps the subject. The out-of-scope paragraph states the residual. Source and Tests name `SubjectAtom.ts`, `holdSubject`, `spendsSeed`, `stepSeedIn`, `SubjectAtom.test.ts`, the fold rows and the two new describes. BEH-QD-517's requirement and Tests line match. Headings and anchors unchanged.
- `09-react.md`: a dated note under BEH-QD-067's CCR-QD-478 note (a refresh keeps the subject whether or not anything read it); one clause in BEH-QD-750 (a recycle keeps the record of the subjects held).
- `invariants.md`: INV-QD-022's read half, Source and Enforcement; INV-QD-317's statement, Source and Enforcement.
- `traceability.md`: BEH-QD-845, INV-QD-022 and INV-QD-317 rows name `SubjectAtom.ts`; the `SeedStanding.test.ts`, `SeededQuestion.test.ts` and `QadiProvider.seed.test.tsx` rows name what they pin; new `packages/react/test/SubjectAtom.test.ts` row after `SeedStanding.test.ts`.
- Changeset: still one `"@qadi/react": patch` file; the narrowed sentences are replaced with the literal rule and the refresh sentence. Website hydration paragraph: the same rule in the page's voice, ADR link kept.

## New Revisions (`spec-revise`)

| Document | Revision |
| -------- | -------- |
| `spec/behaviors/19-hydration.md` | 1.34 -> 1.35 |
| `spec/behaviors/09-react.md` | 3.25 -> 3.26 |
| `spec/invariants.md` | 1.243 -> 1.244 |
| `spec/traceability.md` | 1.349 -> 1.350 |

`spec/README.md` was not touched. No gate reported the CCR-QD-496 row out of step with a document revision, so the row stays for plan 103-15.

## Verification

`pnpm spec:verify:strict` (21 pass, 0 fail), `spec-revise --check`, `pnpm spec:examples` (125 blocks), `pnpm spec:gates`, `pnpm spec:claims`, `pnpm spec:api`, `pnpm spec:publish`, `pnpm spec:website-examples` (83 blocks), `pnpm website` (45 pages) all pass. Outside Change History, `not seen` and `read of its question sees` occur 0 times in `19-hydration.md`; no removed line carries an `Amended 2026-11-2` note; no added spec line carries a decision, requirement, plan or phase id; no changeset was added in the gap.

## Deviations from Plan

None. No existing test expectation was touched (documents only); history and dated notes that record the narrowed reading were left as they are.

## Task Commits

1. Task 1: `6d12ed71` docs(103-14): the seed behaviours and invariants are literal again
2. Task 2: `7089e038` docs(103-14): the changeset and the website state the literal rule

## Auth gates

None.

## Known Stubs

None.

## Threat Flags

None. Documents only.

## Self-Check: PASSED

- The six modified files exist; `6d12ed71` and `7089e038` are ancestors of HEAD; `git rev-list --count 95a6f231..HEAD` is 2.
