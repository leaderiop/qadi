---
phase: QD-103-a-hydration-seed-is-never-served-to-another-subject
plan: 06
subsystem: spec
tags: [spec, hydration, invariants, traceability]

requires:
  - phase: QD-103
    provides: "SeedStanding.ts and the read rule (103-03, 103-04), the standing tests (103-05), the reserved ids (103-01)"
provides:
  - "INV-QD-022 restated with the read half and an Enforcement line; INV-QD-317 names the seed's standing"
  - "BEH-QD-845 born; BEH-QD-151, BEH-QD-517 and BEH-QD-152 restated; BEH-QD-750 covers a spent seed through a recycle"
  - "traceability rows, the SeedStanding.test.ts row and every link to the two renamed anchors"

affects: [103-08, 103-09]

phase_base: b84c3febbbf3abfb6b2c86b7caaf085faab9185e
ids: ADR-QD-217, CCR-QD-496, BEH-QD-845

actuals:
  tokens: 14000
  tasks: 2
  commits: 2
plan_head_before: c80db707603e537cafc238e7e4d31dbdcfc96180
plan_head_after: 10d0bc1de1ecf86dfea03cc7aff8d96aeacefc77
commits: 2

key-files:
  created: []
  modified:
    - spec/behaviors/19-hydration.md
    - spec/behaviors/09-react.md
    - spec/invariants.md
    - spec/traceability.md
    - spec/urs.md
    - spec/decisions/031-decision-cache.md

key-decisions:
  - "INV-QD-022 already had an Enforcement paragraph, so the read half's tests went in a second paragraph, `Enforcement of the read half`, and the existing one stays untouched."
  - "BEH-QD-152's reporting rule is a second REQUIREMENT block plus a dated note, not an edit of the first block."

requirements-completed: [SEED-04, AX-02]

status: complete
---

# Phase QD-103 Plan 06: the spec chain for a seed read only by its own subject

**The spec now states that a registry reads a seed only while its subject is the seed's or has never been defined: INV-QD-022's read half, BEH-QD-845 with the standing table, three behaviours restated, and every row and link traced.**

## Accomplishments

- `spec/behaviors/19-hydration.md`: BEH-QD-151 gained a fourth requirement and a dated note (2026-11-28, CCR-QD-496) beside the two earlier notes, which are kept; BEH-QD-517's heading and first requirement carry the subject's two ways of spending a seed; BEH-QD-152 gained the rule that a disagreement is reported only against the seed's own subject; BEH-QD-845 `A seed is spent when its registry's subject is another, or leaves` sits between BEH-QD-517 and BEH-QD-518 with the three standings, the six-row table, the subject-before-answer reason, the X, then Y, then X case and the stated out-of-scope.
- `spec/behaviors/09-react.md`: BEH-QD-750 says a recycle keeps a spent seed spent and removes the grant anyway.
- `spec/invariants.md`: INV-QD-022 (new heading, read half in the statement, Source and Implication, Enforcement of the read half); INV-QD-317 names the seed's standing in the per-registry `SeedState` where it named the announcement flag. INV-QD-028 needed no edit: its Source names no announcement flag, and its rule did not move.
- `spec/traceability.md`: INV-QD-022 and INV-QD-317 rows, a BEH-QD-845 row, both document rows, the `SeededQuestion.test.ts` and `QadiProvider.seed.test.tsx` rows, and a new §4 row for `SeedStanding.test.ts`.
- Links to INV-QD-022's old anchor (17 at base, in `invariants.md`, `traceability.md`, `urs.md`, ADR-QD-031 and `19-hydration.md`) and to BEH-QD-517's old anchor now name the new ones; `git grep` of both old anchors under `spec` finds nothing.

## New Revisions

| Document | Revision |
| -------- | -------- |
| `spec/behaviors/19-hydration.md` | 1.33 |
| `spec/behaviors/09-react.md` | 3.25 |
| `spec/invariants.md` | 1.243 |
| `spec/traceability.md` | 1.348 |
| `spec/urs.md` | 1.25 |
| `spec/decisions/031-decision-cache.md` | 1.5 |

## Verification

`pnpm spec:verify:strict` 21 pass, 0 fail, 0 skip (204 invariants traced, 391 §4 test files exist, 6410 links resolve); `node scripts/spec-revise.mjs --check` and `pnpm spec:examples` (125 blocks) pass. No decision, requirement, plan or phase id appears in added spec text.

## Commits

- bab2d75f: `docs(103-06): a seed is spent when its registry's subject is another, or leaves`
- 10d0bc1d: `docs(103-06): INV-QD-022 states that a seed is read only by its own subject`

## Deviations from Plan

None - plan executed as written. One reading call: INV-QD-022 already carried an Enforcement paragraph, so the plan's "add an Enforcement line" became a second paragraph beside it.

## Known Stubs

None.

## Threat Flags

None.

## Self-Check: PASSED

Both commits are ancestors of HEAD; the six edited files exist; `spec:verify:strict`, `spec-revise --check` and `spec:examples` pass.
