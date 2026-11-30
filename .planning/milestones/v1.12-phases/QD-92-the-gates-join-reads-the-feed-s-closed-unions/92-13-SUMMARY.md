---
phase: QD-92-the-gates-join-reads-the-feed-s-closed-unions
plan: 13
subsystem: spec
tags: [spec, behaviours, invariants, traceability, gates-join]

requires:
  - phase: QD-92 plan 12
    provides: "ADR-QD-205, the CCR-QD-484 row and the ADR-QD-205 traceability row, whose BEH and INV ids were plain text"
  - phase: QD-92 plan 11
    provides: "Gates.tst.ts and its budget row, named as INV-QD-429's enforcement"
  - phase: QD-92 plan 07
    provides: "the questionsQuiet row the quiet-flip behaviour names"
  - phase: QD-92 plan 06
    provides: "the golden the behaviours and INV-QD-430 name"
provides:
  - "BEH-QD-796 to BEH-QD-800 in spec/behaviors/28-devtools-screens.md, each with a REQUIREMENT block, a Decision line naming ADR-QD-205 and a Pinned-by paragraph naming existing tests"
  - "INV-QD-429 and INV-QD-430 in spec/invariants.md, and INV-QD-343, INV-QD-357 and INV-QD-358 restated under a dated CCR-QD-484 note"
  - "the traceability section for the join, rows for the golden and Gates.tst.ts, and the ADR-QD-205 row's ids turned into links"
affects: [QD-92 plan 14, QD-92 plan 16]

actuals:
  tokens: 12000
  tasks: 1
  commits: 1
plan_head_before: 211a92ea41f91797be0ad8e6760cf43f6b8071d3
plan_head_after: b9c14fb4287db396ddff4436112fc5e795e9b834

tech-stack:
  added: []
  patterns: ["a dated Amended note on an invariant whose Source names a moved declaration, bumped once through spec-revise"]

key-files:
  created: []
  modified:
    - spec/behaviors/28-devtools-screens.md
    - spec/invariants.md
    - spec/traceability.md
    - spec/README.md

key-decisions:
  - "All seven reserved ids are used; the CCR-QD-484 row keeps `Unused: none` (decided autonomously)"
  - "The amendment notes read `> **Amended in CCR-QD-484 (ARCH-139, 2026-11-27).**`, which carries both the plan's literal `Amended in CCR-QD-484` and the date the phase script's records --close reads (decided autonomously)"

requirements-completed: [GJOIN-05, WX-02]

duration: 25min
completed: 2026-11-27
status: complete
---

# Phase QD-92 Plan 13: The join's rule and its impossible states Summary

**BEH-QD-796 to BEH-QD-800 and INV-QD-429 and INV-QD-430 state the join's two matchers, its precedence, the quiet status flip, the fold and the key by identity, and the two inputs the type refuses; INV-QD-343, INV-QD-357 and INV-QD-358 are restated where they named the old key, the precedence's home and the reads' module, and each record is traced to its tests.**

commits: b9c14fb4 (docs(92-13): state the join's rule and its impossible states)

## What was done

One commit, exactly the four planned spec paths.

- `spec/behaviors/28-devtools-screens.md`: five records after BEH-QD-780. BEH-QD-796 (the registry's read, `Unwatched`, `Read`, `Failed`, a failed registry makes no claim), BEH-QD-797 (the five-step precedence, the thunk consulted only with nothing supplied, the two views independent), BEH-QD-798 (a status flip with supplied questions publishes nothing; with nothing supplied it moves the store once), BEH-QD-799 (the fold and the key compared by identity, the compute the join, no key type of the dock model's own), BEH-QD-800 (the reads and snapshot declared in `model/Gates.ts`, the root unchanged). Each carries a Decision line naming ADR-QD-205 and a Pinned-by paragraph naming files that exist (`Gates.join.characterisation.test.ts`, `Gates.test.ts`, `DockModel.test.ts`, `surface.test.ts`, `surface.tst.ts`).
- `spec/invariants.md`: INV-QD-429 (enforced by `Gates.tst.ts`, its budget row and `pnpm test:tstyche`'s two passes) and INV-QD-430 (enforced by the golden and J1 to J8, with the shape check stated as kept with the planning and not a standing gate, the way INV-QD-357 states its source scan). INV-QD-343's Source no longer names `JoinKey`; INV-QD-357's Source adds `model/Gates.ts` as the reads' declaring module and the one call of the fold in `DockModel.ts`; INV-QD-358's Source names the precedence in `JoinSources`'s rule, `joinSourcesOf` and `fromAsked`, and its Enforcement gains the golden. The two new invariants join the related lists of 343 and 358.
- `spec/traceability.md` (no second bump): a section "The gates join reads the feed's closed unions (ARCH-139, ADR-QD-205), behaviour by behaviour:" before the ARCH-138 section, rows for INV-QD-429 and INV-QD-430, rows for `Gates.join.characterisation.test.ts` and `Gates.tst.ts`, BEH-QD-798 and BEH-QD-799 on the `DockModel.test.ts` row (with the quiet row and the moving row named), BEH-QD-796 and BEH-QD-797 on `Gates.test.ts`, BEH-QD-800 on the two surface test rows, and the ADR-QD-205 row's BEH and INV ids turned from plain text into links.
- `spec/README.md` (no second bump): the CCR-QD-484 row names the two documents at their new revisions with what each holds, and the traceability row with what it gained.

| Document | Base revision | New revision |
| -------- | ------------- | ------------ |
| `spec/behaviors/28-devtools-screens.md` | 1.83 | 1.84 |
| `spec/invariants.md` | 1.236 | 1.237 |
| `spec/traceability.md` | 1.337 (plan 12's bump) | 1.337 (edited in place) |
| `spec/README.md` | 1.418 (plan 12's bump) | 1.418 (edited in place) |

Against `phase_base` the behaviours and invariants documents are each one minor revision up, and the README and traceability stay at the one bump plan 12 made.

## Verification

| Check | Result |
| ----- | ------ |
| `pnpm spec:verify:strict` | PASS 21, FAIL 0 |
| `pnpm spec:gates` | 27 steps match `pnpm check`, 192 references resolve |
| `pnpm spec:examples` | 122 blocks compile |
| `92-check.mjs records` | the pinned-by lists name tests that exist |
| `92-check.mjs scan-ids` | no id or phase wording in added lines |
| `92-check.mjs commit` | exit 0 |
| `92-check.mjs trailers` | 33 commits since `phase_base`, each with the one trailer |
| `92-check.mjs records --close` | only plan 14's items remain: the three overview Source cells and `spec/overview.md` unchanged |
| acceptance greps | 5 BEH headings, 2 INV headings, 3 `Amended in CCR-QD-484`, `JoinKey` in INV-QD-343's Source 0 |

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] The amendment note carries the date**
- **Found during:** Task 1
- **Issue:** the plan's literal note `> **Amended in CCR-QD-484 (ARCH-139).**` has no date, and `92-check.mjs records --close` requires each of INV-QD-343, 357 and 358 to hold both `CCR-QD-484` and the written date.
- **Fix:** the notes read `> **Amended in CCR-QD-484 (ARCH-139, 2026-11-27).**`, which satisfies the plan's acceptance grep (`Amended in CCR-QD-484`, count 3) and the phase script.
- **Files modified:** `spec/invariants.md`
- **Commit:** b9c14fb4

**Total deviations:** 1 auto-fixed (Rule 1). **Impact:** none on content.

Beyond the plan's list, the traceability rows for `Gates.test.ts`, the two surface tests and INV-QD-343 and INV-QD-358 gained the new ids and the golden, so the matrix and the records name the same tests (decided autonomously).

## Known Stubs

None.

## Threat Flags

None. No source, dependency or lockfile changed (T-92-SC); the two bumped documents each carry one dated Change History entry from `spec-revise.mjs` and every Pinned-by and Enforcement paragraph of the new records names an existing test file (T-92-25).

## Next

Ready for 92-14.

## Self-Check: PASSED

- `spec/behaviors/28-devtools-screens.md`, `spec/invariants.md`, `spec/traceability.md`, `spec/README.md`: FOUND.
- commit `b9c14fb4` is an ancestor of HEAD: FOUND.
