---
phase: QD-94-the-audit-files-that-dodge-a-cycle-fold-into-their-owners
plan: 09
subsystem: testing
tags: [earlier-phase-checks, ledger, scratch-copies, phase-93, computed-rows]
requires:
  - phase: QD-94 plan 08
    provides: 94-earlier-checks.mjs with 73 runs, the SUBJECT keys, computed rows and the exit handler this plan extends
provides:
  - 94-earlier-checks.mjs now holds Phase 93's checks: a QD-93- repository copy, six tree-reading modes and three self-tests, 82 runs in all, with 93-check.mjs records a computed row keyed on the decision and behaviours commits
affects: [QD-94 plan 10, QD-94 plan 18, QD-94 plan 19, QD-94 plan 21]

phase_base: 22967ce93438ee28a4192bb381691d62452d6be0
plan_head_before: a3949f005514fbddbf90887be9de0043d3615edd
plan_head_after: bad02e9ca1bf6bec9d8a01443deaea967d152835
commits: 1

actuals:
  tokens: 9500
  tasks: 2
  commits: 1

tech-stack:
  added: []
  patterns: ["a computed ledger row that exits 0 at the base and flips to exit 1 with a set of moved lines once a keyed commit exists, in place of the pinned rows' exit-1-to-more-lines shape", "a copy is judged complete as it is made, before any run, naming the missing file"]

key-files:
  created:
    - .planning/phases/QD-94-the-audit-files-that-dodge-a-cycle-fold-into-their-owners/94-09-SUMMARY.md
  modified:
    - .planning/phases/QD-94-the-audit-files-that-dodge-a-cycle-fold-into-their-owners/94-earlier-checks.mjs

key-decisions:
  - "Tasks 1 and 2 share the plan's one commit, as in plan 08, because both name 94-earlier-checks.mjs as their only file and the plan's output is one commit holding exactly it; the tracer's end-to-end proof was the first full --measure on a clone at phase_base (decided autonomously)"
  - "No new SUBJECT key was added: the plan asks for two new keys, but plan 08 already holds decision and behaviours with the exact subjects of the table, so the computed row keys on those two (decided autonomously)"
  - "The completeness judge (judgeCopy, missingIn) applies to every copy, not only p93, so a missing source file is a named refusal instead of a raw ENOENT for all nine (decided autonomously)"
  - "The moved lines state the new version exactly (1.420, 1.339, 1.239) rather than through a token, because spec-revise.mjs bumps the minor version deterministically and an exact line also pins that the bump is the one bump (decided autonomously)"

requirements-completed: []
status: complete
---

# Phase 94 Plan 09: Phase 93's checks in the earlier-phase checks Summary

**`94-earlier-checks.mjs` now re-runs Phase 93's plan-golden, shape, seam, stryker, records and export-only modes and its three self-tests from a `QD-93-` repository copy, each judged against a row measured on a clone at `phase_base`, with `93-check.mjs records` computed on the two commits that revise a spec document Phase 93 revised.**

## What was built

One file edited (135 insertions, 28 deletions), committed as `bad02e9c`:

- `P93_COPIED` (12 files: the three scripts, `93-01-PLAN.md`, the three mutation records, the two coverage records, the surface base, the rows ledger, the evidence) and `p93` in `COPIED`, `PHASE_PREFIX`, `SUBDIRECTORY` (`.planning/phases/QD-93-earlier`), `REPOSITORY`; `LIBRARY.p93` and `DIRECTORIES.p93` empty (the three scripts import only `node:` modules, by grep); no branch rewrite (`93-check.mjs` states `arch-wave-17` and reads it only in `base`, which is not run).
- `judgeCopy` and `missingIn`: each copy is judged as it is made, before any run, and a missing file is refused naming the copy and the file. Planted in the self-test for each of the twelve files.
- Nine runs: `plan-golden-held`, `shape`, `seam`, `stryker`, `records` (plain), `export-only`, and the `--self-test` of `93-check.mjs` (487), `93-mutation.mjs` (140), `93-earlier-checks.mjs` (62, run from its copy). 82 runs in all.
- The header names every dropped Phase 93 mode with its reason (`base`, `commit`, `unchanged`, `trailers`, `scan-ids`, `scan-forbidden`, `changesets`, `records --close`, `close`, `rows`, `circular`, `barrel`, `scratch`, `scratch-clean`, `variant`, `seen-failing`); `pins` is not a mode of Phase 93's check. `plan-golden-held` and `export-only` are kept on Phase 92's `pins` precedent: Phase 93's base `a79258fa` is an ancestor of this branch and no commit of this phase touches what they read.
- The grep of the eight names over Phase 93's scripts: `93-check.mjs` 0, `93-mutation.mjs` 0, `93-earlier-checks.mjs` 24 (the wording of its own pinned ledger rows and text its self-test plants; predicted commit: none). The header lists them.

## Measured at phase_base

`94-check.mjs scratch earlier-base --at phase_base`, the script copied in uncommitted, `--measure --base phase_base`: 82 rows, 25 seconds. The 73 rows of Phases 85 to 92 equal plan 08's ledger; all nine Phase 93 rows exit 0 (`shape` over 20 source files, `seam`, `stryker`, `records`, `plan-golden-held`, `export-only` each print their success line; self-tests 487, 140, 62 passed). Each kept mode answers from its copy; none refuses.

## The computed row

`93-check.mjs records` reads every `spec` document that differs from Phase 93's base and refuses one that gained two Change History entries. Predicted from that, then measured on planted commits with the exact subjects (`spec-revise.mjs`, minor bump):

| Commit | Moved line |
| ------ | ---------- |
| `docs(94-18): record the cycle-dodge fold decision` | `spec/README.md gained 2 Change History entries since phase_base, not one: 1.420, 1.419` and `spec/traceability.md gained 2 ... : 1.339, 1.338` |
| `docs(94-19): state where the codec-made record and the unwritten row live` | `spec/invariants.md gained 2 ... : 1.239, 1.238` |

Not moved, planted to confirm: the amendments commit (ADR 161, 190, 202, 204 each gain one entry, a born ADR gains one), `spec/behaviors/33-audit-pipeline.md` (one entry), `index.yaml` (none). The script was run on the clone at base, after the decision commit, and after both: 82 runs match in all three states. A moved row flips from exit 0 to exit 1, so it is a new `records93` computation rather than the existing `rowWith` (which assumes exit 1 at the base).

## Deviations from Plan

### Auto-fixed Issues

None - plan executed as written.

### Departures from the plan's text (decided autonomously)

- Tasks 1 and 2 were committed together as the plan's one commit (see key-decisions).
- No new `SUBJECT` keys: plan 08 already carries `decision` and `behaviours`; `MOVES_BY_SUBJECT` now maps both to `93-check.mjs records`, and the self-test's "the four that explain none move none" became "the two" (`changeset`, `amendments`).
- `judgeCopy` applies to all copies (see key-decisions).

## Issues Encountered

`pnpm exec oxlint` over the file prints nothing and exits 0, as in plan 08; the repository's oxlint configuration probably ignores `.planning/`. No finding either way.

## Risk

- The moved lines state versions 1.420, 1.339 and 1.239: they hold only if plans 18 and 19 each bump those documents once through `spec-revise.mjs` from Phase 93's versions. A second bump, or another commit that bumps one of them first, falsifies the row; plan 10's rehearsal or plan 21's reconcile corrects it by a reviewed edit, never by widening.
- `seam` runs the house-style script over the whole tree, so any violation a later commit of this phase introduces fails that row as a finding about that commit; it is fixed here, not keyed.
- The pinned rows still depend on the earlier bases staying in the local `arch-wave-16` branch (plan 08's risk, unchanged).

## Known Stubs

None.

## Self-Check: PASSED

- `94-earlier-checks.mjs` exists; `bad02e9c` is an ancestor of HEAD, holds exactly that file, ends with the one trailer, and `94-check.mjs commit` accepts it.
- `--self-test`: 81 passed; the plain run on the tree: 82 runs, all match their rows; oxlint clean; `scratch-clean --check` passes; `git status --porcelain` over Phase 93's directory prints nothing.
