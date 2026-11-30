---
phase: QD-94-the-audit-files-that-dodge-a-cycle-fold-into-their-owners
plan: 06
subsystem: testing
tags: [phase-check, red-evidence, scratch-clone, variant, fold, rows, records, close]
requires:
  - phase: QD-94 plan 03
    provides: the phase modes of 94-check.mjs
  - phase: QD-94 plan 05
    provides: the variant runner's conventions and the rows ledger
provides:
  - every phase mode of 94-check.mjs seen failing once on a scratch clone, under ## Plan 06 of 94-RED-EVIDENCE.md
affects: [QD-94 plans 07 to 22]

phase_base: 22967ce93438ee28a4192bb381691d62452d6be0
plan_head_before: 1dcf6942e1cc5fb291510b8588caa90d6ebbfaec
plan_head_after: ebaefa73d384c15c55b85877ec2e9c1c0fc685a7
commits: 1

actuals:
  tokens: 9000
  tasks: 2
  commits: 1

tech-stack:
  added: []
  patterns: ["a variant runs one phase mode in a scratch clone with the one edit made; a mode that fails on the base itself is recorded with the edit 'none; the base itself'"]

key-files:
  created: []
  modified:
    - .planning/phases/QD-94-the-audit-files-that-dodge-a-cycle-fold-into-their-owners/94-RED-EVIDENCE.md

key-decisions:
  - "Task 1 and Task 2 share the plan's one commit, because both name the evidence file as their only file and the plan's output is a single commit holding exactly it (decided autonomously)"
  - "The changesets block's edit is a file named x.md with a minor bump, as the plan says; the check's own reason shown is the wrong file name, so the minor bump is not separately evidenced (decided autonomously)"

requirements: [WX-01, WX-06]
requirements-completed: []

duration: 25 min
completed: 2026-11-27
status: complete
---

# Phase 94 Plan 06: The phase modes seen failing Summary

**All ten phase modes of the phase check (foreign-held, shape, comments, fold, rows, barrel, stryker, changesets, records, close) are seen failing on their own scratch clone, twelve blocks under `## Plan 06`, and `evidence --plan 06` over the ten tokens passes.**

## Accomplishments

- Twelve `seen failing` blocks, each a real failing run on its own clone with its edit, command and diff hash:
  - `shape` and `comments` on the unchanged base (`shape --stage rows` names `RowsRefusalCases` still declared in `CodecMade.ts` and imported from it by `ArchiveFacts.ts`, `HostBatch.ts`, `Retention.ts` and `HostBatch.tst.ts`; `comments --stage rows` names the `CodecMade.ts` mentions in `ArchiveFacts.ts`, `Retention.ts` and `HostBatch.tst.ts`).
  - `foreign-held` (a clone commit inserting a blank line at line 2 of `ForeignRows.test.ts`: it removes or moves a line of the base).
  - `fold`, twice: a pre-verdict mark row reading 246 files, and a `## Base` line reading 245 files.
  - `rows`, twice: a base title removed from the clone's ledger, and an empty ledger (the WX-06 empty case).
  - `barrel` (a committed export line in the clone's audit barrel: index differs, surface diff 4 differences, gate 13 74 drifts), `stryker` (the mutate glob narrowed to `HostBatch.ts`), `changesets` (a `.changeset/x.md` that is not the table's file), `records` (a dated note in `spec/README.md` that is neither record shape).
  - `close` on the base, which holds no fold commit: each missing table commit and the phase modes exit 1 (the WX-06 empty case for `close`).
- WX-06 adjacency, measured: on the tree without the edit `stryker`, `records`, `rows`, `unchanged` pass; `barrel` passes in an unedited clone (built surface equals the base snapshot); `fold` passes on each of its two clones once its one wrong cell is corrected (0 landed fold blocks, so no block is missing). `foreign-held`, `fold`, `changesets` and `close` cannot pass on the tree before their own plans land, so only the clone-corrected passes are recorded for `fold`.
- The tree is unchanged outside `.planning/` (`git status --porcelain -- packages spec scripts` prints nothing), `scratch-clean` ran, no `.vitest/` or `.stryker-tmp/` is left, and `scratch-clean --check` passes.

## Task Commits

1. Tasks 1 and 2: `ebaefa73` `docs(94-06): record the phase check's fold, rows and records modes seen failing`, exactly `94-RED-EVIDENCE.md`, the one trailer; `94-check.mjs commit` passes for it.

## Deviations from Plan

None - plan executed exactly as written.

Decided autonomously where the plan left a choice:

- The `## Plan 06` heading was inserted above the first block the plan's runs appended, as plan 05 did.
- Clone commits (the `foreign-held`, `barrel`, `stryker`, `changesets`, `records` edits) carry the one trailer; the `fold` and `rows` edits are working-tree edits in their clones, which the runner's diff hash records.
- The `close` and `barrel` variants ran alone in the background and were waited for, one at a time, so the appends to the evidence file did not interleave.

## Known Stubs

None.

## Threat Flags

None. One planning artifact only; every run was on a scratch clone, now removed.

## Self-Check: PASSED

- `94-RED-EVIDENCE.md` holds the `## Plan 06` heading and twelve blocks; `evidence --plan 06 foreign-held shape comments fold barrel stryker rows changesets records close` passes; the only `passed, not evidence` line is the file header's.
- Commit `ebaefa73` is an ancestor of HEAD and ends with the one trailer.
- `scratch-clean --check` passes; the tree holds no left run directory.
