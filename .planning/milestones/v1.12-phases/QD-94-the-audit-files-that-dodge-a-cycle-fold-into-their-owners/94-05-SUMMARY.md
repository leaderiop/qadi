---
phase: QD-94-the-audit-files-that-dodge-a-cycle-fold-into-their-owners
plan: 05
subsystem: testing
tags: [phase-check, rows-ledger, red-evidence, scratch-clone, variant]

requires:
  - phase: QD-94 plan 03
    provides: the shared modes of 94-check.mjs and the variant runner
  - phase: QD-94 plan 04
    provides: the rows mode and its inventory
provides:
  - 94-ROWS.md, the 71 base titles of the five touched test files, each with the fate open
  - the shared modes of the phase check seen failing once each under ## Plan 05 of 94-RED-EVIDENCE.md
affects: [QD-94 plans 06 to 22]

phase_base: 22967ce93438ee28a4192bb381691d62452d6be0
plan_head_before: 6e2a06d9405f583aafc8d08fff2c8e37614388ba
plan_head_after: ee1cb3184732cd8ab096b0e6d4d71728e0c5f421
commits: 2

actuals:
  tokens: 14500
  tasks: 2
  commits: 2

tech-stack:
  added: []
  patterns: ["a variant runs one mode in a scratch clone with the one edit made, and the same mode passes on the tree without it", "a ledger line per base title with a fate, cross-checked against the test runner's own count"]

key-files:
  created:
    - .planning/phases/QD-94-the-audit-files-that-dodge-a-cycle-fold-into-their-owners/94-ROWS.md
  modified:
    - .planning/phases/QD-94-the-audit-files-that-dodge-a-cycle-fold-into-their-owners/94-RED-EVIDENCE.md

key-decisions:
  - "The evidence mode is shown failing by an empty evidence file and by a seen failing block under another plan; a clone evidence file holding a block that reads the not-evidence phrase cannot be recorded, because the judge's own message repeats the phrase and the recorded text would then fail the final evidence check (decided autonomously)"
  - "The scratch-clean variant is run when the scratch root holds only its own clone, so its recorded text names the left .stryker-tmp and the clone, not ten earlier clones (decided autonomously)"

requirements: [WX-01, WX-06]
requirements-completed: []

duration: 30 min
completed: 2026-11-27
status: complete
---

# Phase 94 Plan 05: Base titles ledger and the shared modes seen failing Summary

**The 71 base titles of the five touched test files are recorded with the fate open, cross-checked against vitest and tstyche, and every shared mode of the phase check (base, commit, unchanged, trailers, scan-ids, scan-forbidden, circular, seen-failing, scratch-clean, evidence) is seen failing on a scratch clone under ## Plan 05.**

## Accomplishments

- `94-ROWS.md` is `rows --inventory`'s own output under a header stating the fates, the ledger rule and the `### added` subsection: `ForeignRows.test.ts` 47 titles, `HostBatch.tst.ts` 5, `UnwrittenRow.test.ts` 8, `UnwrittenRow.tst.ts` 4, `AuditEntry.tst.ts` 7; all 71 open. `rows` passes on it.
- Cross-check (measured, no title-reader defect): vitest ran 39 tests in `ForeignRows.test.ts` (47 titles = 39 tests + 8 `describe`) and 15 in `UnwrittenRow.test.ts` (8 titles = 3 `describe` + 3 plain + 2 table-driven titles that vitest expands into 12); tstyche ran 16 tests across the three `.tst.ts` files (5 + 4 + 7). Every inventory `it` title was found in vitest's full names. The reports were deleted.
- `## Plan 05` holds twelve blocks, each a real failing run of the committed check on its own clone with its edit, command and diff hash: `base` (a phase base below the planning anchor), `commit` (a fold-verdicts commit holding one file beyond its table path), `unchanged` (a line added to `packages/audit/src/index.ts`), `trailers` (a commit with no trailer), `scan-ids` (`// per AFOLD-02` in `HostBatch.ts`), `scan-forbidden` (an `instanceof Array` line), `circular` (a code commit with no madge line), `circular: --record` (an untracked `packages/audit/src/x.ts`), `seen-failing` (the 15 `UnwrittenRow.test.ts` titles no line lists), `scratch-clean` (a left `.stryker-tmp/x`), and two `evidence` blocks (`an empty file`, `a seen failing block under another plan`).
- WX-06 adjacency: on the tree, `base`, `unchanged`, `trailers`, `scan-ids`, `scan-forbidden`, `circular`, `commit` (for the ROWS commit) and `scratch-clean --check` pass. The two modes that cannot pass on the tree for that reason were checked on their clones: the `circular --record` clone passes (246 files, no cycle) once `x.ts` is removed from the index and the tree, and the `seen-failing` clone passes once the 15 titles have their `seen failing` lines.
- `evidence --plan 05 base commit unchanged trailers scan-ids scan-forbidden circular seen-failing scratch-clean evidence` passes; `scratch-clean --check` passes; `git status --porcelain -- packages spec scripts` prints nothing.

## Task Commits

1. Task 1: `403367c6` `docs(94-05): record the base titles of the touched test files`, exactly `94-ROWS.md`, the one trailer; the `94-check.mjs` part was not needed.
2. Task 2: `ee1cb318` `docs(94-05): record the phase check's shared modes seen failing`, exactly `94-RED-EVIDENCE.md`, the one trailer.

## Deviations from Plan

None - plan executed exactly as written, except the one variant below that the plan asks for and cannot be recorded.

Decided autonomously where the plan left a choice or could not be followed to the letter:

- **The `evidence` variant over a block reading the not-evidence phrase is not recorded.** The plan's verify fails on any line of the file that reads that phrase, and the judge's own failure message repeats it, so the recorded failing text (and the block's own result line) would make the final `evidence --plan 05 ...` fail. Its judge is planted in the check's self-test (`a run that passed below the first plan heading fails`) and an unrecorded probe in a scratch clone printed `a run that passed is not evidence`. The two `evidence` blocks recorded show the mode failing on an empty file (the required block, so it does not pass vacuously) and on a block under another plan. A later fix is to have the judge skip fenced text when it counts those lines, as the parser already does for headings; it is not made here, because the plan's commits may not touch `94-check.mjs`.
- The first `base` block was removed and redone: it was seen failing, but the edit had been made with a JSON rewrite that changed the whole file (+1991 -1991 in its diff hash); the redone block's edit is one line (+1 -1). The `commit` and `trailers` blocks were redone too, because the edit text had a mistyped path.
- The `scratch-clean` block names the clone as well as the `.stryker-tmp`: a clone is always a child of the scratch root it runs under. The control, `scratch-clean --check` on the tree with an empty scratch root, passes.
- `requirements-completed` is left empty although the plan lists WX-01 and WX-06: the orchestrator marks requirements at verification.

## Known Stubs

None.

## Threat Flags

None. Two planning artifacts only; every run was on a scratch clone under the scratch root, now removed.

## Self-Check: PASSED

- `94-ROWS.md` and `94-RED-EVIDENCE.md` exist; `## Plan 05` holds the twelve blocks.
- Commits `403367c6` and `ee1cb318` are ancestors of HEAD, each holds exactly its table path and ends with the one trailer; `node 94-check.mjs commit "<subject>" <path>` passes for both, `trailers` passes over 11 commits, `rows` and `evidence --plan 05 ...` pass.
- `scratch-clean --check` passes and no `.stryker-tmp/` or `.vitest/` is left in the repository.
