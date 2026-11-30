---
phase: QD-96-gate-kind-facts-live-beside-gatekind
plan: 03
subsystem: testing
tags: [phase-check, history-judges, evidence, scan-ids, scan-forbidden, self-test]

requires:
  - phase: QD-96-gate-kind-facts-live-beside-gatekind
    provides: the mutation base record (phase_base), the coverage and surface bases, and the counts the Measurement block copies
provides:
  - "96-check.mjs: the shared modes base, commit, unchanged, trailers, stray, scratch, scratch-clean, variant, seen-failing, evidence, circular, scan-ids, scan-forbidden and --self-test, reading the one subject table of the first plan"
  - "96-RED-EVIDENCE.md: born with its header, the Measurement block and Plan 03"
affects: [96-04, 96-05, 96-06, 96-08, 96-09, 96-10, 96-11, 96-13, 96-15, 96-19]

phase_base: 860c43e903db1b401bd0bff09c563bb536e088db
plan_head_before: 3ae7681d7e0bed59432c99151f138e709a2a5f02
plan_head_after: 3641fe56498fb7ebdb225332e49700c490e324d5
commits: 1
check_commit: 3641fe56498fb7ebdb225332e49700c490e324d5
self_test: 428 passed

actuals:
  tokens: 32981
  tasks: 2
  commits: 1

tech-stack:
  added: []
  patterns: ["a phase check that parses its own subject table at start and judges history on planted values and on a planted repository", "evidence read only from real result lines outside fences and below the first plan heading"]

key-files:
  created:
    - .planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/96-check.mjs
    - .planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/96-RED-EVIDENCE.md
  modified: []

key-decisions:
  - "The judges are the eight files of the plan's JUDGES constant (the three scripts, the plan 01 table, 96-ROWS.md and the three JSON base records); the plan's truth names two JSON records, its action names three, and the action's list is the safer superset."
  - "A madge record line is `- circular: <subject> <sha> <n> files, no cycle`, as the plan writes it, parsed by pattern with no pipe separators."
  - "An evidence token is letters, digits and hyphens, because later plans label blocks V1, P1, G1 and N3-reconcile."

requirements: [WX-01, WX-04, WX-06, WX-07]
requirements-completed: []

duration: about 60 min
completed: 2026-11-28
status: complete
---

# Phase 96 Plan 03: The phase check's shared modes Summary

**A 1746-line `96-check.mjs` that parses the first plan's 34-row subject table at start (28 required, 6 optional) and judges history, hygiene, evidence, madge records and added-line ids and forbidden forms, with a 428-case self-test over planted values and a planted git repository, plus the evidence file every later plan appends to.**

## Performance

- **Duration:** about 60 min
- **Completed:** 2026-11-28
- **Tasks:** 2
- **Files:** 2 created under `.planning/`, nothing outside it

## Accomplishments

- Spine (task 1): the script refuses unless run from the repository root from a directory whose name starts `QD-96-`, finds its own directory from `import.meta.url`, reads `phase_base` from the mutation base record (no override on any judge) and parses the table into `PHASE_COMMITS`. It refuses a table that is not 34 rows with 28 required and 6 optional, a subject that is no plan commit's, a repeated subject, a row that is both or neither of required and optional, and a path outside the tracked layout. The table's `Kind` column carries `required`, `optional` and `code`; the all-optional judge-correction row (`at least one of ...`) and the optional kill row are read.
- Modes: `base`, `commit`, `unchanged [--path <p>]...` (the package source but the two gate files, the manifest, overview, Stryker config, root manifests and features equal to `phase_base`; `AGENTS.md` and the house-style script grow by exactly what the `chore(96-11)` commit adds once it exists: one line, and added lines only), `trailers`, `stray` (table commit, metadata commit, review fix named in the disposition table, or a `STRAY_EXPLAINED` entry with exactly its paths), `scratch`, `scratch-clean [--check]` (fails while `<S>` exists), `variant`, `seen-failing --clone <dir> [-t <title>]... [-- <file>...]` (vitest `--project react` over the react tests by default, tstyche for `.tst.ts`; a green title is refused), `evidence`, `circular [--record "<subject>" [--clone]]`, `scan-ids [--commit <sha>]`, `scan-forbidden [--commit <sha>]`.
- `scan-forbidden` reads blanked text, attributes a form that spans lines to the first added line it covers (so a line that completes a statement is read with the statement), reports by file path then line whatever the order of the range, and refuses an empty range. The `any` form now also catches an alias target (`type T = any`) and an arrow's `any`.
- Self-test (428 cases, last line `self-test: 428 passed`): every table, trailer, commit, stray, base, unchanged, growth, evidence, variant, seen-failing, madge, scratch, scan-ids and scan-forbidden judge is driven with a planted pass and a planted failure, the four WX-04 edge cases (adjacency, empty, encoding, ordering), and a planted repository (`git init` under `<S>`, a base, a table commit, a commit with no trailer carrying a cast, a comment id and a module-scope `let`, and a commit on a judge) read through the real `commitsSince`, `unchangedFacts` and `entriesBetween` readers. The script's own source is checked: no git write, writes only the evidence file and scratch, no literal phase directory, no `--phase-base`.
- Evidence file: header, the `## Measurement:` block copying plan 02's counts (api-surface 943, madge 244 files, react vitest 46 files and 731 tests, house-style 655 files, tstyche 9 files and 61 tests in both passes), and `## Plan 03` with the wrapping-kinds sentence count at `phase_base` (3), checked against the two source files.

## Verification (run on the committed HEAD `3641fe56`)

| Check | Result |
| ----- | ------ |
| `96-check.mjs --self-test` | exit 0, `self-test: 428 passed` |
| `pnpm exec oxlint 96-check.mjs` | exit 0, no finding |
| `96-check.mjs commit "chore(96-03): add the phase check's shared modes" <the two files>` | exit 0; with one path only, exit 1 (the failing direction) |
| `base`, `trailers` (6 commits), `stray` (6 commits), `unchanged` (142 files), `scan-ids`, `scan-forbidden` (zero lines, reported as such), `circular` (0 code commits), `scratch-clean --check` | all exit 0 on the tree |
| `evidence --plan 03 base` | exit 1 (no block), the failing direction |
| `variant` with a command that exits 0 | refused, nothing written; with a failing command, the block is written under its plan heading and `evidence` reads it (exercised against a scratch copy of the evidence file) |
| `seen-failing` over a green title | refused; over a planted failing title in a scratch clone, exit 0 and the green sibling title refused |

## Deviations from Plan

### Auto-fixed Issues

None to code. Two plan-text inconsistencies were resolved toward the more restrictive reading:

**1. [Judge list] "two JSON base records" versus three**
- **Found during:** Task 1
- **Issue:** the plan's truth says the judges include two JSON base records, while the action's `JUDGES` constant lists `96-mutation-base.json`, `96-coverage-base.json` and `96-surface-base.json`.
- **Fix:** all three are judges (the superset); each already has a table row, so no commit is newly refused.
- **Files modified:** `96-check.mjs`

**2. [Madge line] `- circular:` separators**
- **Found during:** Task 2
- **Issue:** the previous phase's line used ` | ` separators; the plan writes the line without them.
- **Fix:** the plan's form `- circular: <subject> <sha> <n> files, no cycle`, parsed by pattern.
- **Files modified:** `96-check.mjs`

**Total deviations:** 2 plan-text readings, 0 code deviations. **Impact:** none on later plans; plan 04 onward reads the same constants.

## Measured, not expected

- The real table parses to 34 rows, 28 required and 6 optional, five `code` rows (plans 09, 11, 12, 14 and the optional 18), as the plan states.
- `scan-forbidden` on the current range reads zero source and test lines (no source has changed yet) and says so; it passes, as a range with commits is a legitimate empty scan, and the mode refuses only a range with no commit at all.
- `scratch-clean` removed `<S>` once while testing, which held the earlier plans' measurement scratch clones; those measurements are committed records and nothing reads the clones.

## Known Stubs

None. No placeholder, empty value or TODO flows into any rendered output; the file is a script and a record.

## Threat Flags

None. The script reads git and the tree and writes only the evidence file and `<S>`; it adds no network surface and no dependency.

## Issues Encountered

None blocking. A Stryker process from another checkout may be running on the machine; this plan ran no heavy runner beside it (one vitest invocation over a two-test scratch file only).

## Next Phase Readiness

- Ready for plan 04: the phase modes (`net-held`, `base-pins-held`, `literals`, `shape`, `comments`, `proof`, `rows`) extend the same file. Plan 05 sees each shared mode fail and records it under `## Plan 05` of the evidence file; it may touch `96-check.mjs` only when its cross-check finds a title-reader defect (an optional path in its row).
- Requirements WX-01, WX-04, WX-06 and WX-07 are not marked complete; they close at verification.

## Self-Check: PASSED

- `96-check.mjs` and `96-RED-EVIDENCE.md` exist; commit `3641fe56` is an ancestor of HEAD, holds exactly those two files and the one trailer, and is the only commit with its subject.
- The self-test passes (428), oxlint is clean, no `<S>`, `.vitest/` or `.stryker-tmp/` is left, and nothing outside `.planning/` changed.

---
*Phase: QD-96-gate-kind-facts-live-beside-gatekind*
*Completed: 2026-11-28*
