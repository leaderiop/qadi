---
phase: QD-112-the-hydration-planner-returns-seeds-it-doesn-t-plant-them
plan: 09
subsystem: spec
tags: [spec, behaviours, invariants, traceability, changeset, hydration]

requires:
  - phase: QD-112 plan 08
    provides: ADR-QD-225, the CCR-QD-505 row, and the INV-QD-457 and INV-QD-458 traceability rows whose anchors this plan writes
provides:
  - BEH-QD-863 to BEH-QD-867 in spec/behaviors/19-hydration.md, with BEH-QD-803 and BEH-QD-832 restated
  - INV-QD-457 and INV-QD-458 under the headings the traceability rows link, with INV-QD-432 restated
  - traceability rows for the five behaviours, HydrationPlanHasNoEffect.test.ts and the five changed hydration test files
  - the @qadi/react patch changeset
affects: [QD-112 plans 10 and 11]

phase_base: 2f4110485f49d0d5493d19a3f66889867a4a753a
plan_head_before: 2815de1386e394bd057cb0bdc3605aeaf1e7846d
plan_head_after: c641acdd0b23a362bb3bdca72d57ea1e66ba7793

actuals:
  tokens: 14000
  tasks: 3
  commits: 3

key-files:
  created:
    - .changeset/react-hydration-plan-returns-seeds.md
  modified:
    - spec/behaviors/19-hydration.md
    - spec/invariants.md
    - spec/traceability.md
    - spec/README.md

key-decisions:
  - "BEH-QD-865 and INV-QD-458 scope 'the one place' to hydration and to a seed slot's hold in package source, and say outright that atom.decision also opens questions and that SeededQuestion.test.ts and RegistryOwner's own hold() are other things"
  - "The CCR-QD-505 row ends 'Unused: none': all five behaviour ids and both invariant ids are written"

requirements-completed: []

duration: 25min
completed: 2026-12-02
status: complete
---

# Phase QD-112 Plan 09: Behaviours, invariants and the changeset Summary

**BEH-QD-863 to 867 and INV-QD-457 and 458 now state that `planHydration` returns its seeds as values, that planning has no effect and that `hydrateWith` alone opens and holds them; BEH-QD-803, BEH-QD-832 and INV-QD-432 are restated, and a `@qadi/react` patch changeset says nothing observable changed.**

## Accomplishments

- `19-hydration.md` Rev 1.41: five behaviours after BEH-QD-832 (plan shape, no effect, the one place hydration opens a question and holds a seed, the lookup's parameter, where a seed's content is asserted), each with decision and invariant links and a "Pinned by" list naming the test titles. BEH-QD-803's "plants" is "plans" and its lookup paragraph points to BEH-QD-864; BEH-QD-832 carries a dated note that the lookup takes the question. BEH-QD-867 quotes the owner's OA-1 and OA-2 answers of 2026-12-02.
- `invariants.md` Rev 1.273: INV-QD-457 and INV-QD-458 under exactly the headings plan 08's traceability rows link (anchors checked against both files); INV-QD-432's Implication reads "embed" with a dated note, and a sentence says seeding is `hydrateWith`'s alone.
- `traceability.md` Rev 1.391: rows for BEH-QD-863 to 867, the BEH-QD-803 row, both 19-hydration range rows, a row for `HydrationPlanHasNoEffect.test.ts`, and the rows of `HydrationEngine.test.ts`, `HydrationPlan.test.ts`, `HydrationConformance.test.ts`, `HydrationEvent.tst.ts` and `HydrationSeedFields.test.ts` naming the new ids and what each asserts now. `README.md` Rev 1.491: the CCR-QD-505 row names the new revisions and ends "Unused: none".
- `.changeset/react-hydration-plan-returns-seeds.md`: one `"@qadi/react": patch`, no id or phase number, no upgrade-guide entry.

## Verification

- `pnpm spec:verify:strict` passed after each spec commit (21 pass, 0 fail, 0 skip), run alone; `node scripts/spec-revise.mjs --check`, `node scripts/check-house-style.mjs` (683 files clean) and `pnpm spec:examples` (126 blocks compile; no TypeScript fence was added) pass.
- `git diff 2f411048 -- packages/react/src/index.ts packages/react/package.json spec/overview.md packages/react/test/surface.test.ts` is empty and `pnpm spec:api` passes, so the export set did not move. The changeset holds no `D-`, `HSEED`, `WX-`, `ARCH-150` or `112` text.
- Acceptance: five `## BEH-QD-86[3-7]:` headings; `the seeds a call plans` once; `HydrationPlanHasNoEffect.test.ts` six times in traceability; two `## INV-QD-45[78]:` headings; each commit carries one `Co-Authored-By` trailer.
- No file under `packages/` edited; `pnpm-lock.yaml` unchanged; `changeset version` not run.

## Task Commits

1. Task 1, behaviours and traceability: `f223bddc`
2. Task 2, invariants: `ed82acb5`
3. Task 3, changeset: `c641acdd`

## Deviations from Plan

None - plan executed exactly as written. Notes:

- The CCR-QD-505 row's "Unused" clause was set in Task 1, where the README is first revised, as the plan 08 carry-over asked; Task 2 only added the invariants revision to the row.
- INV-QD-457's traceability enforcement cell gained `[hydration-seam-calls]` in Task 1 and INV-QD-458's in Task 2.
- `19-hydration.md`, `traceability.md` and `README.md` each carry two or three revision bumps through `spec-revise.mjs` (one per commit that touched them).

## Known Stubs

None.

## Threat Flags

None.

## Self-Check: PASSED

- The changeset file, this summary and the three commits (`f223bddc`, `ed82acb5`, `c641acdd`) exist and are ancestors of HEAD.
