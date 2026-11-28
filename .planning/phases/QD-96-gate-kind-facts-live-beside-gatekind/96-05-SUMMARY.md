---
phase: QD-96-gate-kind-facts-live-beside-gatekind
plan: 05
subsystem: testing
tags: [phase-check, rows-ledger, evidence, seen-failing, scratch-clone]

requires:
  - phase: QD-96-gate-kind-facts-live-beside-gatekind
    provides: the shared modes and the rows mode of 96-check.mjs, the evidence file, the title reader
provides:
  - "96-ROWS.md: one row per base title of the three edited test files (36), each fate open, and an empty added-titles table"
  - "96-RED-EVIDENCE.md ## Plan 05: the twelve shared modes seen failing, each with its failing text"
affects: [96-06, 96-09, 96-14, 96-19]

phase_base: 860c43e903db1b401bd0bff09c563bb536e088db
plan_head_before: c0dd6f46c08571ecd3b07d5ae03e00fd99803d9e
plan_head_after: 216928658d66ea8f4e3810711856c49ed5e4596d
commits: 2
check_commit: 216928658d66ea8f4e3810711856c49ed5e4596d

actuals:
  tokens: 14500
  tasks: 2
  commits: 2

tech-stack:
  added: []
  patterns: ["a mode is trusted only after a scratch clone of the commit shows it refusing, with the evidence written to the main tree through the variant mode"]

key-files:
  created:
    - .planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/96-ROWS.md
  modified:
    - .planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/96-RED-EVIDENCE.md

key-decisions:
  - "The ledger's counts are written as measured: 36 rows is 31 runner tests plus 5 describe titles, so the context's 31 counts only it and test titles."
  - "The two refusals of the check itself (variant, seen-failing) are recorded by hand under their own headings, with the refusal text as the failing text, because variant writes nothing for a command that passes."

requirements: [GKIND-04, WX-06]
requirements-completed: []

duration: about 30 min
completed: 2026-11-28
status: complete
---

# Phase 96 Plan 05: The base titles and the shared modes seen failing Summary

**`96-ROWS.md` records the 36 base titles of the three edited test files, cross-checked against vitest's and tstyche's own counts, and every one of the twelve shared modes of `96-check.mjs` is seen failing once on a scratch clone and written under `## Plan 05` of the evidence file.**

## Accomplishments

- Rows ledger (commit `3e6ade9f`): table one lists `GateWriter.reconcile.test.ts` 21 titles (4 describe, 17 it), `GateWriter.reconcile.tst.ts` 5 (all test) and `GateWriter.test.tsx` 10 (1 describe, 9 it), each fate `open`; table two (added titles) is empty. The header states that the expected fates are the four renames, the three retargets and the nine kept titles, to be set by the commit that edits each file. `96-check.mjs rows` passes (`36 base titles of 3 files`); with the row of `registers on mount` deleted it fails (`has 0 rows for the base title of GateWriter.test.tsx: registers on mount`).
- Cross-check against the runners, as measured on the unchanged files: vitest ran 26 tests (17 in `GateWriter.reconcile.test.ts` under 4 describes of 4, 3, 5 and 5 tests; 9 in `GateWriter.test.tsx` under 1 describe), all passed; tstyche ran 5 tests of `GateWriter.reconcile.tst.ts` in both passes, all passed. 17 + 9 + 5 = 31 runner tests, plus 5 describe titles, equals the 36 inventory rows. No title-reader defect, so `96-check.mjs` is not in the commit.
- Shared modes seen failing (commit `21692865`), on a `git clone --shared` of `3e6ade9f` under the scratch root, with `QD96_MAIN_TREE` so `variant` wrote to the main tree: `base` (phase_base moved to the tip of `arch-wave-16`), `commit` (a subject no commit holds), `unchanged` (a comment character in `QadiAtoms.ts`, committed in the clone), `trailers` (a commit with no trailer), `stray` (an unlisted subject touching the ledger), `scan-ids` (a decision number in an added comment), `scan-forbidden` (an `as` cast), `circular` (a `packages/` commit with no madge line), `evidence` (`nosuchtoken`) and `scratch-clean` (`--check` while the scratch directory exists), each by `variant`. `variant` (a command that exits 0, refused and written nowhere) and `seen-failing` (a green title, `registers on mount`, refused with `the run exited 0: nothing failed`) are refusals of the check itself and are recorded by hand, saying so in their headings.
- The evidence file reads all twelve tokens (`evidence --plan 05 base commit unchanged trailers stray scan-ids scan-forbidden circular variant seen-failing evidence scratch-clean` exits 0). `scratch-clean` removed the scratch root and `scratch-clean --check` passes; no `.vitest/` or `.stryker-tmp/` is left.

## Verification

| Check | Result |
| ----- | ------ |
| `96-check.mjs rows` | exit 0, 36 base titles of 3 files; exit 1 with one row removed |
| `96-check.mjs commit "docs(96-05): record the base titles of the edited test files" <ledger>` | exit 0 |
| `96-check.mjs evidence --plan 05` over the twelve tokens | exit 0 |
| `96-check.mjs scratch-clean --check` | exit 0 after the cleanup |
| `96-check.mjs commit "docs(96-05): record the phase check's shared modes seen failing" <evidence>` | exit 0 |
| `base`, `trailers` (11 commits), `stray` (11), `unchanged` (142 files), `rows` on the main tree | exit 0 |

## Deviations from Plan

None - plan executed exactly as written.

One working note, not a deviation: the helper that reset the scratch clone between variants was first written as a zsh function named `reset`, which hung the shell; it was killed (nothing had run in the main tree) and replaced by a bash script. No variant was run on the main tree and no clone edit reached the repository.

## Measured, not expected

- The ledger's total is 36, as the orchestrator's inventory states, not the context's 31: the 31 counts it and test titles only. The runners' own counts (26 vitest, 5 tstyche) agree with the inventory once the 5 describe titles are added.

## Known Stubs

None. The only empty table is the added-titles table, which is empty by design until a commit adds a title.

## Threat Flags

None. No file outside `.planning/` was edited, no network surface, no dependency.

## Issues Encountered

None blocking.

## Next Phase Readiness

- Ready for plan 06: the late phase modes (`barrel`, `stryker`, `changesets`, `rule`, `records`, `close`) extend `96-check.mjs` and are seen failing under `## Plan 06`.
- Plan 09 edits `GateWriter.reconcile.test.ts` and must set the fates of the base titles it changes in `96-ROWS.md` in the same commit.
- Requirements GKIND-04 and WX-06 are not marked complete; they close at verification.

## Self-Check: PASSED

- `96-ROWS.md` exists and is the only file of commit `3e6ade9f`; `96-RED-EVIDENCE.md` is the only file of commit `21692865`; both are ancestors of HEAD, each is the only commit with its subject and ends with the one trailer.
- `rows`, `evidence --plan 05` (twelve tokens), `scratch-clean --check`, `base`, `trailers`, `stray` and `unchanged` pass on the tree; nothing outside `.planning/` changed.

---
*Phase: QD-96-gate-kind-facts-live-beside-gatekind*
*Completed: 2026-11-28*
