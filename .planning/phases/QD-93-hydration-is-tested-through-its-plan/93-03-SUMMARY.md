---
phase: QD-93-hydration-is-tested-through-its-plan
plan: 03
subsystem: testing
tags: [rows-ledger, red-evidence, phase-check, hydration, react]

requires:
  - phase: QD-93 plan 02
    provides: 93-check.mjs (rows, variant, scratch, scratch-clean and every judged mode) and the evidence file with its Plan 02 heading
provides:
  - "93-ROWS.md: the 88 base titles of the four touched test files, each with fate open"
  - "93-RED-EVIDENCE.md Plan 03: 20 blocks, one per kept mode of the phase check plus a second block for circular, each seen failing on a scratch clone"
affects: [QD-93 plans 04-18]

actuals:
  tokens: 6400
  tasks: 2
  commits: 2
plan_head_before: fdfdbf6071990d3c63bbfc983c83e95f1ddacc04
plan_head_after: bcc9ed504a578d5cdd65046d841f5faec663f6a5

tech-stack:
  added: []
  patterns: ["a ledger row is | File | Base title | Fate | Detail |, the shape rows --inventory prints and the judge reads", "a variant block's label starts with its mode's name, as the close's evidence judge reads it"]

key-files:
  created:
    - .planning/phases/QD-93-hydration-is-tested-through-its-plan/93-ROWS.md
    - .planning/phases/QD-93-hydration-is-tested-through-its-plan/93-03-SUMMARY.md
  modified:
    - .planning/phases/QD-93-hydration-is-tested-through-its-plan/93-RED-EVIDENCE.md

key-decisions:
  - "The ledger table carries a File column (| File | Base title | Fate | Detail |) because the rows judge reads the file from the first cell; the plan's three-column header would be read as no rows (decided autonomously)"
  - "Variant labels are <mode>: <what>, not mode-<mode>, because the close's judgeEvidence reads the first token of a label as the mode and would report no block seen failing for any mode labelled mode-<mode> (decided autonomously)"
  - "93-check.mjs was not touched: the reader is right, the vitest and ledger counts differ only by design (decided autonomously)"

requirements-completed: []

duration: one session
completed: 2026-11-27
status: complete
---

# Phase 93 Plan 03: The rows ledger and the phase check seen failing Summary

**The 88 base titles of the four touched hydration test files are ledgered with fate `open`, cross-checked against vitest's own report at `phase_base`, and every kept mode of `93-check.mjs` is seen failing once on a scratch clone, with the scratch root removed afterwards.**

## Performance

- **Tasks:** 2 (one commit each)
- **Files created:** 1 (the ledger); 1 appended (the evidence file)
- **Commits:** `0250c481 docs(93-03): record the base titles of the touched test files`, `bcc9ed50 docs(93-03): record the phase check seen failing`

## Accomplishments

- `node 93-check.mjs rows` passes (88 base titles of 4 files); `rows --close` fails on every row (all `open`), as expected until plan 11.
- Base title counts, from vitest's JSON report at `phase_base` (a scratch clone made with `scratch rows-base --at phase_base`) against the ledger:

| File | vitest titles (leaf tests) | ledger rows | of which describe rows | leaf rows | template rows |
| ---- | -------------------------- | ----------- | ---------------------- | --------- | ------------- |
| `HydrationEvent.test.ts` | 15 | 23 | 8 | 15 | 0 |
| `HydrationDropEvents.test.ts` | 35 | 39 | 4 | 35 | 0 |
| `HydrationEngine.test.ts` | 12 | 14 | 4 | 9 | 1 (expands to 3 titles) |
| `HydrationSeedFields.test.ts` | 8 | 12 | 4 | 8 | 0 |
| total | 70 | 88 | 20 | 67 | 1 |

  The two counts differ by design, not by a reader defect: vitest reports only leaf tests, and the ledger also holds each `describe` (20 rows); and the one template title of the engine file (`${name} is left out as UnencodablePolicy, ...`) is one row for three titles. Reconciled by a scratch script, every vitest title matches exactly one leaf row (the `HydrationDropEvents` row-table titles by their `title:` text, which the table declares outside its describe), every leaf row matches a vitest title, and the three template expansions match the template row: 0 unmatched either way. So `93-check.mjs` was not changed.
- 19 modes seen failing, 20 blocks (`circular` has two: the script kind, and the circular kind that quotes the cycle `react/src/HydrationEvent.ts > react/src/SeededQuestion.ts`). Every block records `result: seen failing`; none records a passed run. Modes and what each failed on:
  - `base`: branch `arch-wave-17-x`, not `arch-wave-17`. `commit`: the ledger commit with a stray `packages/react/stray.txt`. `unchanged`: a blank line in the react barrel. `trailers`: a planted commit with 0 `Co-Authored-By` lines.
  - `scan-ids`: `// D-17 reads the plan` in the engine. `scan-forbidden`: `project(event as never)` in the event module.
  - `export-only`: a planted `refactor(93-06)` carrying the export lines and also a comment on `written` inside `planDehydration` (at token 2965, expected `for (const entry of entries) {`, found `// changed for (const entry of`).
  - `plan-golden-held`: a stub `HydrationPlan.test.ts` with the two adapter markers, then one expected row changed (`planned: 1` to `planned: 2`).
  - `shape` (still holds `emitHydration`, `emitAll`, `HydrationHooks`), `seam` (no `HYDRATION_SEAM_BUDGET`), `stryker` (the mutate list lacks `HydrationEngine.ts`), `changesets` (0 added), `records --close` (no CCR-QD-485 row, no BEH-QD-801; the full output also names the missing ADR-QD-206), `rows --close` (every row still open).
  - `barrel`: the barrel differs from `phase_base` (the cheap first check of the mode; the build and surface compare were not reached). `circular`: the planted import of `SeededQuestion.ts` closes a cycle. `seen-failing`: a title with no evidence line. `scratch-clean --check`: failed while the scratch root existed.
  - `close`: exit 1, its first three reasons are the later plans' commits not existing yet.
- At the end `scratch-clean` removed the scratch root (this also removed plan 01's leftover files there, as plan 02 noted it must be) and `scratch-clean --check` passes; `git status --porcelain -- packages spec scripts` prints nothing; no `.stryker-tmp/` or `.vitest/` was left.

## Task Commits

1. Task 1 (the rows ledger): `0250c481` - docs(93-03): record the base titles of the touched test files
2. Task 2 (the modes seen failing): `bcc9ed50` - docs(93-03): record the phase check seen failing

## Deviations from Plan

### Plan text that does not match the phase check (decided autonomously)

**1. [Rule 1 - Bug] The ledger header is `| File | Base title | Fate | Detail |`, not `| Base title | Fate | Detail |`**
- **Found during:** Task 1
- **Issue:** `rows` reads a row only when its first cell is a `.ts` file name, and `rows --inventory` prints that four-cell shape. A table without the File column holds no rows to the judge. The plan's `contains: "| Base title | Fate | Detail |"` is still a substring of the header written.
- **Fix:** one table per file under its own heading, each row `| <file> | <title> | open | |`.
- **Files modified:** `93-ROWS.md`. **Commit:** `0250c481`

**2. [Rule 1 - Bug] Variant labels are `<mode>: <what>`, not `mode-<mode>`, and the Task 2 grep verify cannot pass**
- **Found during:** Task 2
- **Issue:** the close's `judgeEvidence` takes the first token of a block's label (split at whitespace, `:` or `(`) as the mode it shows failing; a block labelled `mode-base` would leave the close reporting no block seen failing for `base`. The plan's grep `label: mode-<m>$` matches no line the evidence writer produces (a block's heading is `### <label>`), and its `! grep "passed, not evidence"` is false on the evidence header plan 02 wrote, which quotes that phrase.
- **Fix:** labels start with the mode's name. The corrected check, run: every one of the 19 modes has a `### <mode>: ` heading, 20 lines read `- result: seen failing`, 0 lines read `- result: passed, not evidence`. The plan's literal grep was run and fails by this mismatch.
- **Files modified:** `93-RED-EVIDENCE.md`. **Commit:** `bcc9ed50`

**Total deviations:** 2 (both Rule 1, plan text against the script it drives). **Impact:** none on the check or the tree; a later plan that runs the plan's literal grep gets the same mismatch and should use the corrected check above.

Also decided autonomously: a second `circular` block (the circular kind) so the evidence quotes the cycle, which the script kind's first three lines do not; the commit trailer is the Opus line the run rules and the check's `TRAILER` require.

## Known Stubs

None.

## Notes for later plans

- `<tmp>/qd93` is gone; plans that make scratch clones recreate it, and `close` needs it removed again at the end.
- The ledger's `HydrationDropEvents.test.ts` row-table titles carry no describe prefix (the tables are declared outside the describes); plan 11's fates for that file address them by that unprefixed text, as `rows` reads them.

## Self-Check: PASSED

- `93-ROWS.md` and `93-RED-EVIDENCE.md` exist; `0250c481` and `bcc9ed50` are ancestors of HEAD, each carries the one trailer, and `93-check.mjs commit` exits 0 for both.
