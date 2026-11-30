---
phase: QD-97-the-signature-answer-goes-into-the-one-verdict-row
plan: 03
subsystem: testing
tags: [phase-check, history-judges, scratch-clones, evidence, scan-ids, scan-forbidden, self-test]

requires:
  - phase: QD-97-the-signature-answer-goes-into-the-one-verdict-row
    provides: 97-mutation-base.json (phase_base), the subject table of 97-01-PLAN.md, the counts of 97-02-SUMMARY.md
provides:
  - "97-check.mjs: the shared modes base, commit, unchanged, trailers, stray, scratch (--clone, --variant-of), scratch-clean, variant, seen-failing, evidence, circular, scan-ids, scan-forbidden and a 481-case self-test"
  - "97-RED-EVIDENCE.md: the header, the Measurement block of the base counts and Plan 03 with the two probe counts"
affects: [97-04, 97-05, 97-06, 97-07, 97-09, 97-10, 97-11, 97-12, 97-13, 97-17, 97-18]

phase_base: cdb174c98b37620bcb9351b84a64e6c82e8a6446
plan_head_before: 4681b81cac8ed829a188f783c522bcf0da119f9b
plan_head_after: 08dce1df174bad57262a7fedf1a667e8c6be5827
commits: 1
check_commit: 08dce1df

actuals:
  tokens: 38400
  tasks: 2
  commits: 1

tech-stack:
  added: []
  patterns: ["one table read at start is the single list of subjects, paths and kinds", "a scratch clone carries the local refs the base check reads and a real packages/*/node_modules", "a judge's self-test plants a repository and runs the script itself in it"]

key-files:
  created:
    - .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-check.mjs
    - .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-RED-EVIDENCE.md
  modified: []

key-decisions:
  - "A bare file name after a path in the table's path cell takes that path's directory, and an optional path ending in a slash names any path under it: the move row and the kill row of the first plan's table are written that way and are not parseable otherwise"
  - "judgeStray takes its explained list as a parameter (default none) and the mode passes STRAY_EXPLAINED, so a planted case never reads the real list"
  - "trailers and stray refuse an empty range since phase_base, as scan-ids and scan-forbidden already did"

requirements-completed: []
requirements-addressed: [WX-01, WX-04, WX-06, WX-07]

duration: 15 min
completed: 2026-11-28
status: complete
---

# Phase 97 Plan 03: the shared half of the phase check Summary

**`97-check.mjs` reads the first plan's 33-row subject table at start and judges history (base, commit, unchanged, trailers, stray), scratch clones that carry the refs and node_modules a judge, vitest or Stryker run needs, evidence (variant, seen-failing, evidence, circular) and the added-line scans (scan-ids, scan-forbidden), with a 481-case self-test; `97-RED-EVIDENCE.md` is born with its header, the base measurement and the two probe counts.**

## Performance

- **Duration:** about 15 min
- **Tasks:** 2 (the tracer's spine and the remaining modes were written in one file and committed as the plan's one commit)
- **Files:** 2 created (`97-check.mjs`, 1991 lines; `97-RED-EVIDENCE.md`)

## Accomplishments

- Ported the shared half of the previous phase's check (its post-review form): the table reader, `judgeCommit`, `judgeStray`, `judgeBase`, the blanking and diff readers, `judgeIds`, `judgeForbidden`, the evidence parser, the madge lines and the scratch judges. Its react-specific constants and the early and late phase modes were not carried.
- The table: refuses a table that is not 33 rows with 26 required and 7 optional; a bare file name after a path inherits that path's directory; an optional directory (a trailing slash) names any path under it; `gate` rows are read beside `code` rows; the layout roots gain `apps/`.
- `base`, `commit`, `unchanged`, `trailers` and `stray` pass on the tree and on a planted repository; the commit subject is compared as an exact string (a trailing space, a case or a one-character difference is not the table's subject); the two grown files and the untouched list (every package's manifest and source but the move's ten source files, the two Stryker configurations, the root manifests, the features) are the ones of the run rules.
- `STRAY_EXPLAINED` holds the one commit outside the table, `da888c68` (the scorer's surface total), with exactly its path, pinned by self-test cases that pass it through its entry and refuse the same edit under another sha, with a path more, or unlisted. The optional judge-correction row is a table commit, so no judge edit after the review needs an entry.
- `scratch <name> --clone <sha>` and `--variant-of <dir>` make clones that hold `arch-wave-17` and `arch-wave-16` as local branches, link the root `node_modules` and hold a real directory (verbatim symlinks, so a workspace link stays relative) at every `packages/*/node_modules`. Seen working on the tree: `base` and `stray` pass inside a clone and a variant clone of the committed head, and a vitest run in a clone found its packages.
- `seen-failing` picks the vitest project by the files' package (core or devtools) and refuses an empty selection, a run that selected nothing, a title that stayed green and files of two packages; `variant` refuses a command that exits 0 and a missing plan heading, and writes the main tree's evidence file only.
- The self-test runs the script itself in a planted repository (accepts and refuses a message, refuses from below the root and from a directory that is not a phase directory of its own) and requires HEAD and the working tree unchanged afterwards.
- `97-RED-EVIDENCE.md` holds the Measurement block copied from `97-02-SUMMARY.md` and `## Plan 03` with the probe counts at `phase_base`: `signatureMatches` is read in two files of `packages/core/src` outside its declaration (`SignatureHistory.ts`, `SignatureMatch.ts`, three reads, two of them calls); `Remedies.ts` holds two hand comparisons of an outcome with `"Held"` or `"Acted"` and one `.matched` read.

## Task Commits

1. **Tasks 1 and 2 (one plan commit):** `08dce1df` `chore(97-03): add the phase check's shared modes`, holding exactly `97-check.mjs` and `97-RED-EVIDENCE.md`, with the one trailer (`node 97-check.mjs commit "chore(97-03): add the phase check's shared modes" ...` passes).

**Plan metadata:** the `docs(97-03): complete the shared modes of the phase check plan` commit that carries this summary, STATE.md and ROADMAP.md.

## Verification

- `node 97-check.mjs --self-test` ends `self-test: 481 passed`; `pnpm exec oxlint 97-check.mjs` is clean.
- On the tree at the plan's commit: `base`, `trailers` (7 commits), `stray` (7 commits, each explained), `unchanged` (374 files of 25 paths equal), `scan-ids`, `scan-forbidden` (zero added source or test lines, said so) and `circular` (zero code commits) pass; `commit` for the plan 01 and plan 02 table rows passes and refuses a trailing-space subject and an extra path.
- `variant` (against a scratch main-tree copy of the evidence file), `seen-failing` (a planted red title, a green title, an unknown title, no file, a file of another package) and `evidence` behave as stated; `scratch-clean` then `scratch-clean --check` pass.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] The first plan's table is not parseable by the previous phase's reader**
- **Found during:** Task 1 (reading the table)
- **Issue:** the move row lists `LeafNeeds.ts`, `SignatureHistory.ts` and the test files as bare names after the first path of their directory, the kill row names two directories as its optional paths, and a path under `apps/` is a row of its own; the ported reader read the bare names as paths outside the layout and matched a directory as a file.
- **Fix:** the table reader gives a bare name the directory of the previous path, an optional path ending in a slash names any path under it (`specNames`, used by `commit` and `stray`), and `apps/` is a layout root; self-test cases plant each.
- **Files modified:** `97-check.mjs`
- **Commit:** `08dce1df`

**2. [Rule 2 - Missing critical functionality] An empty range passed `trailers` and `stray`**
- **Found during:** Task 1 (WX-01 empty)
- **Issue:** both modes judged zero commits as a pass.
- **Fix:** both refuse an empty range through `judgeScanRange`, as the scans do; the proof mode (plan 04) takes the same judge.
- **Files modified:** `97-check.mjs`
- **Commit:** `08dce1df`

**3. [Rule 1 - Bug] The real explained list leaked into planted stray cases**
- **Found during:** the first self-test run
- **Issue:** `judgeStray` defaulted its explained list to the real `STRAY_EXPLAINED`, so each planted case that gave none reported the scorer-fix entry as matching no commit.
- **Fix:** the default is empty and the `stray` mode passes `STRAY_EXPLAINED`.
- **Files modified:** `97-check.mjs`
- **Commit:** `08dce1df`

**Total deviations:** 3 auto-fixed (1 blocking, 1 missing safety, 1 bug), all inside the one plan file.
**Impact on plan:** none on the plan's outputs; the table now parses to the 33 rows with 26 required and 7 optional that the plan states.

## Issues Encountered

- A `mktemp -d` directory left in the system temporary directory by a manual `variant` check (outside the repository, holding one copied evidence file) was not removed: a cleanup glob over the system temporary directory was refused, rightly, as too broad.
- The tracer's `<verify>` and the tracer gate were run end to end (self-test and `base`) before the second task's modes were written; nothing was expanded on a red foundation.

## Known Stubs

None.

## Next Phase Readiness

- Plan 04 adds `net-held`, `base-pins-held`, `rows`, `shape` and `proof` to the same file; its constants (`CODE_COMMITS`, `PROOF_COMMITS`, `EDITED_TESTS`, ...) are not here. The `proof` mode takes `judgeScanRange` for its empty-range refusal.
- Plan 05 sees each shared mode fail once, through `variant` and `seen-failing`, into `## Plan 05` of the evidence file.

## Self-Check: PASSED

- `97-check.mjs`, `97-RED-EVIDENCE.md` and `97-03-SUMMARY.md` exist.
- `08dce1df` is an ancestor of HEAD and carries the one trailer; `97-check.mjs commit` passes for it.
- The tree holds no scratch directory under the repository and `scratch-clean --check` passes.

---
*Phase: QD-97-the-signature-answer-goes-into-the-one-verdict-row*
*Completed: 2026-11-28*
