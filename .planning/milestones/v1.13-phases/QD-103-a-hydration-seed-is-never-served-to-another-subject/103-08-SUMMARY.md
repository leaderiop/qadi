---
phase: QD-103-a-hydration-seed-is-never-served-to-another-subject
plan: 08
subsystem: testing
tags: [mutation, stryker, spec, react, hydration]

requires:
  - phase: QD-103
    provides: the mutation base of SeededQuestion.ts (103-01), SeedStanding.ts and its table (103-04, 103-05), the spec chain (103-06)
provides:
  - the mutation close of SeededQuestion.ts, not below its base
  - the floor of SeedStanding.ts, no open mutant
  - the CCR-QD-496 row, complete
  - ADR-QD-217 linked to BEH-QD-845, INV-QD-022 and INV-QD-317 with its measured close

affects: [103-09]

requirements-completed: [SEED-03, AX-02, AX-05]

estimate:
  tokens: 95000
  tasks: 2
actuals:
  tokens: 14000
  tasks: 2
  commits: 2
plan_head_before: 47ad5952d2d26cf9cdabef2fa4a2fa213c9b3da7
plan_head_after: e18a2f23d97c803e004cd69fc9053a7912b49d12
commits: 2

tech-stack:
  added: []
  patterns: ["one Stryker invocation at base and close, scored by the phase script"]

key-files:
  created:
    - .planning/phases/QD-103-a-hydration-seed-is-never-served-to-another-subject/103-mutation-close.json
    - .planning/phases/QD-103-a-hydration-seed-is-never-served-to-another-subject/103-mutation-floor.json
  modified:
    - spec/README.md
    - spec/decisions/217-a-seed-is-read-only-by-its-own-subject.md
    - spec/traceability.md

key-decisions:
  - "No killing test was needed: the close score rose from the base, and the floor had no open mutant."
  - "The CCR row keeps its requirement ids, as CCR-QD-495's row does; the plan's added-lines grep reads the whole changed line."

duration: 12min
completed: 2026-11-28
status: complete
---

# Phase 103 Plan 08: Close and records Summary

**The close of `SeededQuestion.ts` is 93.55 against a base of 91.94, `SeedStanding.ts` has no surviving or uncovered mutant (29 of 29 killed), and the CCR row and the ADR record the whole phase.**

## Mutation

| File | Base | Close | Killed | Survived | No coverage |
| ---- | ---- | ----- | ------ | -------- | ----------- |
| `SeededQuestion.ts` | 91.94 (57 killed, 5 survived) | 93.55 (58 killed, 4 survived) | 58 | 4 | 0 |
| `SeedStanding.ts` (floor, no base) | n/a | 100 | 29 | 0 | 0 |

Both runs used the header's invocation verbatim, one at a time, alone, with `packages/` clean before and after. `103-mutation.mjs compare` exits 0; `floor` exits 0. The floor record's `close_head` is the tree the close was taken on.

## Task Commits

1. Task 1: `8c799928` docs(103-08): close the mutation record and take the floor of the seed's standing
2. Task 2: `e18a2f23` docs(103-08): complete the record of a seed read only by its own subject

No `test(103-08)` commit: neither a drop nor a survivor had to be closed.

## What changed

- `103-mutation-close.json`, `103-mutation-floor.json`: the two records.
- `spec/README.md` Rev 1.432: the CCR-QD-496 row complete (files and revisions, every id, the amended expectation and the owner's approval of 2026-11-28, the mutation figures, none of the three reserved ids `Unused`, the owner checkpoint did not fire).
- `spec/decisions/217-...md` Rev 1.1: Related links BEH-QD-845, INV-QD-022 and INV-QD-317 at their anchors; a dated `Measured` note after the tests and mutation section.
- `spec/traceability.md` Rev 1.349: the ADR-QD-217 row lists INV-QD-022, INV-QD-317 and BEH-QD-845.
- `pnpm spec:verify:strict`: 21 pass, 0 fail. `spec-revise --check`: every Revision matches.

## Deviations from Plan

**1. [Plan arithmetic] The acceptance grep for added lines reads 2, not 0**
- **Found during:** Task 2
- **Issue:** the grep for `SEED-0|AX-0|...` over the added lines of the spec diff matches two lines of `spec/README.md`: the Change History cell and the CCR-QD-496 row. Both are single lines edited in place, so git reports the whole line as added, and each already carried the matched text before this plan (the row's requirement ids, which CCR-QD-495's row carries too, and older history entries). No match is in text this plan wrote.
- **Fix:** none; removing the row's requirement ids would break the row's established form. The ADR and `traceability.md` diffs have no match.

## Known Stubs

None.

## Threat Flags

None.

## Self-Check: PASSED

- `103-mutation-close.json`, `103-mutation-floor.json`: present; the base record has one commit; `compare` exits 0; the floor shows 0 Survived and 0 NoCoverage.
- `8c799928` and `e18a2f23` are ancestors of HEAD.
- `git status --porcelain -- packages` prints nothing.
