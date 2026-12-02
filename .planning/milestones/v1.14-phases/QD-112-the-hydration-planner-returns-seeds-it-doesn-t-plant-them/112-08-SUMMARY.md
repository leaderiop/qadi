---
phase: QD-112-the-hydration-planner-returns-seeds-it-doesn-t-plant-them
plan: 08
subsystem: spec
tags: [adr, hydration, spec, ccr, traceability]

requires:
  - phase: QD-112 plan 07
    provides: the settled source and tests the decision record describes
provides:
  - ADR-QD-225, indexed and traced, with the owner's three answers quoted verbatim
  - the CCR-QD-505 row, opened and naming the five amended ADRs with their revisions
  - the INV-QD-457 and INV-QD-458 traceability rows (their invariants.md entries come with plan 09)
  - dated amendment sections on ADR-QD-206, 149, 212, 039 and 078
affects: [QD-112 plans 09 through 11]

phase_base: 2f4110485f49d0d5493d19a3f66889867a4a753a
plan_head_before: c1d340972f6b9fef8aee1581a5acf6fa4b6c1f1a
plan_head_after: 5f9d317cce65f6038aed0fc52b6220bc617d6af1

actuals:
  tokens: 11000
  tasks: 2
  commits: 2

key-files:
  created:
    - spec/decisions/225-the-hydration-planner-returns-seeds-it-does-not-plant-them.md
  modified:
    - spec/decisions/index.yaml
    - spec/README.md
    - spec/traceability.md
    - spec/decisions/206-hydration-is-tested-through-its-plan.md
    - spec/decisions/149-a-seed-is-held-by-its-question.md
    - spec/decisions/212-five-small-facts-each-stated-once-where-it-is-read.md
    - spec/decisions/039-a-seed-is-not-an-authority.md
    - spec/decisions/078-a-seed-is-its-own-type-and-the-payload-is-versioned.md

key-decisions:
  - "ADR-QD-225 numbers its decisions 1 to 11 and leaves out the phase's D-numbers, because a spec record cites ADR, CCR, BEH and INV ids"
  - "The ADR says hydrateWith is the one place hydration opens a question and the one call of a seed slot's hold in the package, and says outright that it is not the one place any question is opened (atoms.decision opens questions too); the grep for hold( in packages/react/src confirms one call"

requirements-completed: []

duration: 25min
completed: 2026-12-02
status: complete
---

# Phase QD-112 Plan 08: The decision records Summary

**ADR-QD-225 records why the hydration planner returns `[question, seed]` values and `hydrateWith` alone opens and holds them, with each rejected alternative and the owner's OA-1, OA-2 and OA-3 answers of 2026-12-02 quoted verbatim; five older ADRs carry a dated note of what it changed.**

## Accomplishments

- ADR-QD-225 (Rev 1.0, `QADI-ADR-225`, status naming the five ADRs it amends) holds eleven decisions (the plan's shape, one seed per entry, the order in `hydrateWith`, the lookup's parameter, no hold rule, no planner module, the test seams, no bench), sixteen rejected alternatives, the effect modules checked, and the consequences. It cites ADR-QD-206, 039, 080, 099, 149 and 212 as standing, and states that no planner module was added because the planner still needs the private codec. It says no fallback was taken. The mutation, coverage and surface close are left for Rev 1.1.
- `index.yaml` entry after ADR-QD-224's; the CCR-QD-505 row after CCR-QD-504's (README Rev 1.489), naming the five amended ADRs with Rev 1.1, 1.4, 1.1, 1.5 and 1.8; the ADR-QD-225 row after ADR-QD-224's and the INV-QD-457 and INV-QD-458 rows after INV-QD-456's (traceability Rev 1.389), with the headings plan 09 writes verbatim.
- Amendment sections `## Amendment (2026-12-02, ADR-QD-225, CCR-QD-505)` on ADR-QD-206 (1.1), 149 (1.4), 212 (1.1), 039 (1.5) and 078 (1.8), each revised through `scripts/spec-revise.mjs`, earlier text left as history.

## Verification

- `pnpm spec:verify:strict` passed at each commit (21 pass, 0 fail, 0 skip); `node scripts/spec-revise.mjs --check` and `node scripts/check-house-style.mjs` (683 files clean) passed before each commit.
- Acceptance: the amendment-section count is 5; `^| CCR-QD-505 |` appears once in `spec/README.md`; each commit carries one `Co-Authored-By` trailer.
- No id of the next phase's reservation appears; only ARCH-150, ADR-QD-225, CCR-QD-505, BEH-QD-863 to BEH-QD-867 and INV-QD-457 and INV-QD-458 are used. `pnpm-lock.yaml` is unchanged and no file under `packages/` was edited.

## Task Commits

1. Task 1, ADR-QD-225, index, CCR row and first traceability rows: `76a5de44`
2. Task 2, the five amendment notes and the CCR row's revisions: `5f9d317c`

## Deviations from Plan

None - plan executed exactly as written. Two things to carry forward:

- The CCR-QD-505 row ends "Unused: to be stated when the behaviours are written", as the plan says the final count is known only after plan 09. Plan 09 or 11 must replace it with "Unused: none" or the names.
- The traceability rows for INV-QD-457 and INV-QD-458 link to `invariants.md` anchors that do not exist until plan 09 writes them with the headings the rows use; the verifier checks link paths, not anchors.
- ADR-QD-225 cites BEH-QD-863 to BEH-QD-867 in plain text; those behaviours are written in plan 09.

## Known Stubs

None.

## Threat Flags

None.

## Self-Check: PASSED

- The ADR file, this summary and both commits (`76a5de44`, `5f9d317c`) exist and are ancestors of HEAD.
