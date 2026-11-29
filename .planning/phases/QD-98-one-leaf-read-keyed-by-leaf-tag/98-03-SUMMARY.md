---
phase: QD-98-one-leaf-read-keyed-by-leaf-tag
plan: 03
subsystem: phase-check
tags: [phase-check, self-test, evidence, commit-table]
status: complete
requires:
  - 98-01 (the commit table in 98-01-PLAN.md, phase_base, the scorer)
  - 98-02 (the measured base counts)
provides:
  - "98-check.mjs: the shared modes base, commit, unchanged, trailers, stray, scratch, scratch-clean, variant, seen-failing, evidence, circular, scan-ids, scan-forbidden, net-held and --self-test"
  - "98-RED-EVIDENCE.md: the header, the Measurement block holding plan 02's counts, and Plan 03 holding the three probe counts"
affects:
  - 98-04 (adds the bench, landed, typing, names, rows modes to 98-check.mjs)
  - 98-05 (sees each shared mode fail on a scratch variant)
tech-stack:
  added: []
  patterns:
    - "A table row's list reference (`the paths <D>spike/X.files lists`) admits exactly the list's paths, read at the spike's record commit, and admits nothing before that commit exists"
    - "The verdict is read once, at the verdict commit, from 98-BENCH.md: lands, rejected (typing|bench|typing and bench), none, or malformed. A malformed verdict is a refusal in every mode that reads it"
key-files:
  created:
    - .planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-check.mjs
    - .planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-RED-EVIDENCE.md
  modified: []
decisions:
  - "unchanged judges each file with an allowance by the commits that change it. A commit is allowed when it is one of the allowance's subjects or, except for the bench file, a review fix the disposition names, and every review fix that changes such a file is printed. The working tree must also equal HEAD"
  - "seen-failing runs type-test titles through scripts/run-tstyche.mjs and vitest titles or patterns through `vitest --project core --project http` with a JSON report. A skipped, pending or todo row is no selected test, and a call that names both kinds of file is refused"
  - "scan-ids refuses a record id that phase_base does not hold (git grep outside .planning) and the phase did not reserve"
metrics:
  duration: "about 20 minutes of wall clock after 98-02's last commit (the session spanned a context compaction)"
  completed: 2026-11-29
  tasks: 2
  files: 2
requirements-completed: []
estimate:
  tokens: 135000
  tasks: 2
actuals:
  tokens: 52000
  tasks: 2
  commits: 1
plan_head_before: e4b87ee020608bf2b2b459a111c8e30e3b7a76ad
plan_head_after: 23ab0e11d220a5c26a8e46fca11dfb0b036f6528
commits: 1
---

# Phase 98 Plan 03: The Phase Check's Shared Modes Summary

This plan adds `98-check.mjs`, a port of 97-check.mjs in its post-review form. It reads the 36-row commit table, with its list references, from 98-01-PLAN.md when it starts. It has fifteen modes, and a self-test of 606 planted cases drives each judge both ways. The plan also creates `98-RED-EVIDENCE.md`, born with its header, plan 02's counts and the three probe counts.

## What was built

- **The spine (Task 1, tracer).** The table reader has both 776474cb fixes:
  - a bare root layout file stays at the root;
  - a bare name takes the directory of the path before it.

  It also reads `the (other) paths <D>spike/X.files lists` clauses as list references rather than paths, and checks the table's shape (36 rows, 28 required, 8 optional) when the script starts.
  - `historyOf` gathers the commits since phase_base and the review shas.
  - `listPathsOf` reads a list at the spike's record commit, and only once that commit exists.
  - `verdictOf` reads the committed verdict.
  - `base`, `commit`, `trailers` and `stray` (with `JUDGES`, the disposition-subject rule and the list allowance) are complete.
  - **Tracer gate:** the `--self-test` and `base` verifies were re-run on the finished script. Both pass.
- **The remaining modes (Task 2):**
  - `unchanged` holds the `UNTOUCHED` paths and every root Stryker config. Its allowances:
    - `AGENTS.md` and the house-style script: the base pins' commit, plus the keyed landing when the verdict lands, plus printed review fixes.
    - The bench file: the workloads commit only.
    - The edited source files: the slice's rows.
  - `net-held` holds the three net directories, `EDITED_TESTS_STATIC` and the spike lists, with `keyed-read.files` counted only on `lands`. It also holds the characterisation files of the two 98-08 commits as their last commit left them.
  - `seen-failing` takes `-t` titles, or `--pattern` with `--count`. It can record a block with `--plan/--label/--what`.
  - `variant`, `evidence`, `circular [--record [--clone]]`, `scratch`, `scratch-clean`, `scan-ids` and `scan-forbidden` were ported. `scan-ids` uses the phase's id forms and the reserved ids, and `scan-forbidden` also scans `packages/*/bench`.
- **The probe counts at phase_base** (comments and strings blanked). All three match the expected counts:
  - `readScoped`: three calls, all in PortAccess.ts. The last arguments are `leaf.event`, `leaf.relation` and `leaf.meaning`.
  - `requireResourceId`: three calls. The third arguments are `relation` in PortAccess.ts, `leaf.event` in DecisionHistory.ts and `leaf.meaning` in SignatureHistory.ts.
  - `isEvent(leaf.event)`: read once, in DecisionHistory.ts.

## Verification

- `node <D>98-check.mjs --self-test` printed `self-test: 606 passed` as its last line.
- `node <D>98-check.mjs base` passes.
- `pnpm exec oxlint <D>98-check.mjs` exits 0 with no warning.
- `node <D>98-check.mjs commit "chore(98-03): add the phase check's shared modes" <D>98-check.mjs <D>98-RED-EVIDENCE.md` passes.
- On the real tree, `trailers` (6 commits), `stray`, `unchanged` (268 files of 32 paths, 10 with an allowance), `net-held` (276 files), `scan-ids`, `scan-forbidden` and `circular` all pass.
- `seen-failing` was run once on a real scratch clone of HEAD:
  - `--pattern "M[12]: " --count 2` on PortDefault.test.ts selected exactly the 2 tests, with the rest filtered out as skipped. Both passed, so it refused with `exited 0` and `a selected test passed`, as it should.
  - A `-t` title found its file by itself.
  - The clone was then removed. The scratch root holds only the earlier plans' runs.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] A ported self-test case planted a record id that the new scan-ids rule refuses**
- **Found during:** Task 2
- **Issue:** 97's Change History case planted `CCR-QD-487`, which phase_base does not hold. The phase's new rule against unknown record ids correctly refused it.
- **Fix:** The case now plants the reserved `CCR-QD-490`, so it still tests only the newest-entry reading.
- **Files modified:** 98-check.mjs
- **Commit:** 23ab0e11

**2. [Rule 1 - Bug] The planted net repository lost its only http net file once the keyed list named it**
- **Fix:** A second http test file was planted, so the `lands` case judges a real net rather than an empty directory.
- **Commit:** 23ab0e11

### Notes

- The self-test plants its own table, history and repository for every judge. Its last block also pins the script's real constants: the reserved ids, 946, 244, the RED phrase, the table's shape and its code and list rows. It also checks that the script's own source makes no git write, writes only the evidence file and its scratch, names no literal phase directory and takes no `--phase-base`. 97-check.mjs ended the same way. These checks are pins on the constants, not inputs to any judge.
- `parseFlags` gained an `optional` list, so `seen-failing` can take its optional flags beside the required `--clone`.
- A `seen-failing` block carries a `- selected:` line in place of `- edit:`, and the evidence header says so.
- Effect-native modules: not applicable. This is a planning script under `.planning/`, not package source.
- Requirements WX-01, WX-04 and WX-07 are served by this plan but are not marked complete, as the run rules require.

## Known Stubs

None.

## Self-Check: PASSED

- FOUND: .planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-check.mjs
- FOUND: .planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-RED-EVIDENCE.md
- FOUND: 23ab0e11 (an ancestor of HEAD, with the one trailer)
