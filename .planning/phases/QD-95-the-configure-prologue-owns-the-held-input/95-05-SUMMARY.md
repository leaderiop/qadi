---
phase: QD-95-the-configure-prologue-owns-the-held-input
plan: 05
subsystem: testing
tags: [phase-check, rows-ledger, red-evidence, scratch-clone]

requires:
  - phase: QD-95-the-configure-prologue-owns-the-held-input
    provides: 95-check.mjs shared modes and rows/proof modes (plans 03 and 04), phase_base
provides:
  - 95-ROWS.md, the fate ledger of the 13 base titles of ConfigurePrologue.test.ts and ExternalStore.tst.ts, all open
  - a Plan 05 section of 95-RED-EVIDENCE.md with the twelve shared modes each seen failing once
affects: [QD-95 plans 06, 09, 11, 12, 14, 15, 19, 20, 21]

phase_base: e32704f0c6380aeeebbed7c64d544abfadeacce1
plan_head_before: 391c98eb333f095bf9c59a4ef1ddfcefc7f9efb4
plan_head_after: 7f04b903b9d51562e4ac1f91253a99ad448b1b2e
commits: 2

actuals:
  tokens: 14000
  tasks: 2
  commits: 2

tech-stack:
  added: []
  patterns: ["a rows ledger born all open and cross-checked against the runners' own counts", "each shared mode refused once on a scratch clone, recorded by `variant` with its failing text"]

key-files:
  created:
    - .planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-ROWS.md
  modified:
    - .planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-RED-EVIDENCE.md

key-decisions:
  - "The ledger is the table form `| File | Base title | Fate | Target or reason |` that `95-check.mjs rows` reads, under two per-file headings; the header repeats the fate vocabulary and the rule that the editing commit sets the fates."

requirements: [WX-06]
requirements-completed: []

duration: not timed
completed: 2026-11-27
status: complete
---

# Phase 95 Plan 05: The base titles of the edited test files and the shared modes seen failing Summary

**`95-ROWS.md` ledgers all 13 base titles of the two edited test files (every fate `open`) against vitest's and tstyche's own counts, and every shared mode of `95-check.mjs` has now refused once on a scratch clone, recorded under `## Plan 05` of the evidence file.**

## Accomplishments

- `95-ROWS.md`: 9 rows for `ConfigurePrologue.test.ts` (the describe and CP1 to CP8) and 4 for `ExternalStore.tst.ts`, each `open`. `rows` passes: "13 base titles of 2 files, each with its fate".
- Runner cross-check, both agreeing with the inventory (no title-reader defect, so `95-check.mjs` was not touched): vitest ran 8 tests in the one describe `the configure prologue` (8 passed, 1 file); tstyche ran 4 tests in 1 file (4 passed, 4 assertions).
- Twelve evidence blocks under `## Plan 05`, each with the first failing lines of its mode: `base` (phase_base set to `arch-wave-16`'s tip: not an ancestor, 70-odd files differ), `commit` (no commit has the subject), `unchanged` (`Gates.ts` edited in the clone), `trailers` (a clone commit with no trailer), `stray` (an unknown subject touching the ledger), `scan-ids` (`D-12` in a comment), `scan-forbidden` (an `as` cast), `circular` (code commits with no madge line), `evidence` (a token with no block), `scratch-clean` (`--check` while the scratch root exists), and, by hand under their headings, `variant` (a command that exits 0 is refused, nothing recorded) and `seen-failing` (`-t CP3` passes on the clone, so no named title failed).
- `evidence --plan 05` of all twelve tokens passes; `scratch-clean` removed the scratch root (including the plan 01 and 02 leftovers), and `scratch-clean --check` then passes.
- WX-06 adjacency, empty, encoding and ordering truths (a heading with no result line, a result inside a code fence, a result above the first `## Plan` heading or inside the `## Measurement:` block) are held by `95-check.mjs --self-test` (566 passed), where each is a planted case; the evidence file's real blocks were not mutated to show them.

## Task Commits

1. **Task 1 (tracer): the rows ledger** - `c0e9cad9` `docs(95-05): record the base titles of the edited test files` (holds exactly `95-ROWS.md`; `commit` and `rows` pass)
2. **Task 2: the shared modes seen failing** - `7f04b903` `docs(95-05): record the phase check's shared modes seen failing` (holds exactly `95-RED-EVIDENCE.md`; `commit` passes)

**Plan metadata:** the plan's docs commit (summary, state, roadmap).

## Files Created/Modified

- `.planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-ROWS.md` - created, 45 lines
- `.planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-RED-EVIDENCE.md` - gained `## Plan 05`, 108 lines

## Decisions Made

See `key-decisions` above. No context decision was re-decided.

## Deviations from Plan

None - plan executed exactly as written. Two small notes on how a mode was driven, neither a change of the plan:

- `scan-ids` first passed on a clone line naming `ADR-QD-200`: the mode lets an id the base already holds pass and flags only decision, plan, requirement and phase ids, so the plant became `D-12` and the clone commit was amended before recording.
- `unchanged` was recorded with a comment line added to `Gates.ts` rather than one character edited; the mode compares the whole file.

## Issues Encountered

- The first vitest cross-check run (`--reporter=json` to stdout) left an untracked root `.vitest/` directory; it was removed at once and the count was re-read with `--outputFile` into the scratchpad. `scratch-clean --check` passes and the tree holds no left run directory.

## Self-Check: PASSED

- `95-ROWS.md` exists; `95-check.mjs rows` passes; `commit` passes for both subjects (one commit each, the one trailer, only the named path).
- `evidence --plan 05` with all twelve tokens passes; `scratch-clean --check` passes; `--self-test` 566 passed.
