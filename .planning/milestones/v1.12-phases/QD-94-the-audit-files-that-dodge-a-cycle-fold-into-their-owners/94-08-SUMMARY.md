---
phase: QD-94-the-audit-files-that-dodge-a-cycle-fold-into-their-owners
plan: 08
subsystem: testing
tags: [earlier-phase-checks, ledger, scratch-copies, pinned-checks, computed-rows]
requires:
  - phase: QD-94 plan 01
    provides: phase_base and the 31-row commit subject table the computed rows key on
  - phase: QD-94 plan 03
    provides: 94-check.mjs scratch, scratch-clean and commit, through which the ledger is measured and judged
provides:
  - 94-earlier-checks.mjs, 73 runs of Phases 85 to 92's tree-judging modes and self-tests from scratch copies, judged by a ledger measured on a clone at phase_base, with three computed rows keyed on exact subjects
affects: [QD-94 plan 09, QD-94 plan 10, QD-94 plan 21]

phase_base: 22967ce93438ee28a4192bb381691d62452d6be0
plan_head_before: 543ad61b4a361d2f4a95c489eb8cad70de267856
plan_head_after: a71212e5d893578f2e5054fe0dbe56f1a1e615ac
commits: 1

actuals:
  tokens: 23600
  tasks: 2
  commits: 1

tech-stack:
  added: []
  patterns: ["a phase script that copies earlier scripts to scratch, runs them from the repository root and judges each against a base-measured ledger whose moved rows are keyed on exact commit subjects, with the predictions checked on planted commits that carry the exact subjects"]

key-files:
  created:
    - .planning/phases/QD-94-the-audit-files-that-dodge-a-cycle-fold-into-their-owners/94-earlier-checks.mjs
    - .planning/phases/QD-94-the-audit-files-that-dodge-a-cycle-fold-into-their-owners/94-08-SUMMARY.md
  modified: []

key-decisions:
  - "Tasks 1 and 2 share the plan's one commit, because both name 94-earlier-checks.mjs as their only file and the plan's output is a single commit holding exactly it (decided autonomously)"
  - "The tracer was folded into the port: the script was derived from 93-earlier-checks.mjs in one step and its first run was the full measure on a clone at phase_base, which exercised the Phase 89 copy (created under the scratch root, removed when the run ended) with every other run (decided autonomously)"
  - "A hash of a commit that does not exist yet is stated as <sha> in a reason, matching ten lowercase hex digits, because 91-pinned-check.mjs prints the hash of every commit that touches ForeignRows.test.ts outside its allowed subject; the exact subject stays in the line (decided autonomously)"
  - "The copies are also removed by an exit handler, so a refusal that ends a run before the copies are all made leaves nothing for scratch-clean --check (decided autonomously)"

requirements-completed: []
status: complete
---

# Phase 94 Plan 08: The earlier-phase checks Summary

**`94-earlier-checks.mjs` re-runs 73 tree-judging modes and self-tests of the Phase 85 to 92 checks from scratch copies against a ledger measured on a clone at `phase_base`, with the three pinned rows that hold the audit tests keyed on the exact subjects of the foreign-rows commit and the three fold commits.**

phase_base: 22967ce93438ee28a4192bb381691d62452d6be0
commit: a71212e5 (chore(94-08): add the earlier-phase checks)

## What was built

One file, ported from `93-earlier-checks.mjs`: it copies each earlier phase's scripts to `<S>/earlier/p85` to `p92` (Phases 90, 91 and 92 as repository-shaped copies with `git init` and `node_modules` linked; the branch pin of 90's and 91's check rewritten once each), runs them from the repository root, and judges each against `LEDGER`. `--measure` prints the rows, `--self-test` drives every judge on planted text (72 cases), and `--base <rev>` names the commit the subjects are counted from. The run on the tree exits 0: `earlier-checks: 73 runs, all match their rows`. Phase 93's own runs are plan 09's.

## Measured at phase_base

Run on `94-check.mjs scratch earlier-base --at phase_base`, the script copied in uncommitted, `--measure`. Every row of Phases 85 to 92 equals the row `93-earlier-checks.mjs` states, compared by label and by set (no line differs), except the three pinned rows that hold the react tests (`86-pinned-check.mjs`, `91-pinned-check.mjs`, `91-pinned-check.mjs --all-applied`): Phase 93's `narrow`, `retarget` and `retire` commits are in this phase's base, so those rows now print `HydrationEvent.test.ts`, `HydrationEngine.test.ts`, `HydrationSeedFields.test.ts` and `HydrationDropEvents.test.ts` as measured (25 lines for 86, 73 for 91) and are fixed rows here. Nothing was widened.

## The grep of the eight names

Over every `.mjs` of Phases 85 to 92: hits only in `89-check.mjs` (88), `89-mutation.mjs` (29), `89-pinned-check.mjs` (30), `90-earlier-checks.mjs` (1), `91-check.mjs` (13), `91-earlier-checks.mjs` (11), `91-mutation.mjs` (12), `91-pinned-check.mjs` (7) and `92-earlier-checks.mjs` (24). Each group is listed in the script's header with the commit of the subject table predicted to move it, or "none" with the reason (a mode this script does not run, text a self-test plants, or a ledger row's own wording).

## Computed rows (predicted from what each check reads, then measured)

Each predicted line was produced by planting commits with the exact subjects and effects on the measure clone and running `--measure`, then the script itself at each state (base, then after each of the four commits in order: all exit 0, all 73 runs match).

| Row | Moves at | Moved line |
| --- | -------- | ---------- |
| `89-pinned-check.mjs` | `refactor(94-12): state the rows refusal fragment beside the now fragment` | `packages/audit/src/CodecMade.ts: the text between regions differs from its base text at line <n> (between dataImport and rowsRefusal)` |
| | `refactor(94-13): keep the codec-made record and its one guard in the row's module` | `packages/audit/src/CodecMade.ts was deleted` (replacing the line above) and `AuditEntry.tst.ts: differs from its base text at line <n>` |
| | `refactor(94-15): read the unwritten row over the staging union it answers` | `UnwrittenRow.test.ts` and `UnwrittenRow.tst.ts` differ from their base |
| `91-pinned-check.mjs`, `--all-applied` | `test(94-11): pin that a row's prototype or its structured clone is refused by every reader of rows` | `ForeignRows.test.ts: changed by <sha> "<subject>", and phase 89's pinned check holds it (only "refactor(91-12)..." may)` |
| | the three folds | `HostBatch.tst.ts`, `AuditEntry.tst.ts`, `UnwrittenRow.test.ts` and `.tst.ts` differ from their base |

Not moved, and why (written in the header): the foreign-rows commit leaves 89's row alone (`ForeignRows.test.ts` already prints the text between its first two regions differing, which hides any later edit), and `HostBatch.tst.ts` prints an anchor its born text lacks whatever its current text. `89-check.mjs entry-points-first` and `records`, and every `records` row, are fixed; plan 10's rehearsal tests that against the real edits.

`SUBJECT` holds eight subjects: the four above plus `changeset`, `decision`, `amendments` and `behaviours`, which move no row but stay so a commit carrying one twice is found. The optional kill commit has no key (the header says why, and that plan 21 keys it if it moves a row).

## Deviations from Plan

### Auto-fixed Issues

None - plan executed as written.

### Departures from the plan's text (decided autonomously)

- Tasks 1 and 2 were committed together as the plan's one commit.
- The tracer was folded into the port (see key-decisions); the Phase 89 copy's creation and removal is exercised by the full runs and pinned by a self-test case.
- `sameReason` gained a `<sha>` token (ten lowercase hex digits) beside `<n>`; the self-test plants each of its refusals (nine digits, eleven, uppercase, non-hex, another subject).
- The self-test also reads the real subject table beside the script when present and checks every `SUBJECT` value is one of its 31 rows.

## Issues Encountered

`pnpm exec oxlint` over the file printed nothing and exited 0, as it does for the earlier phases' scripts under `.planning/`; the repository's oxlint configuration may ignore that directory. No finding either way.

## Risk

- The rowsFold line for `CodecMade.ts` names the region pair (`between dataImport and rowsRefusal`) the planted removal of `RowsRefusalCases` produced; if the real fold edits more of that held stretch, the region or line may differ, and plan 10's rehearsal or plan 21's reconcile corrects it with a reviewed edit.
- The pinned rows read the earlier phases' base commits through `git show` and `git diff`, reachable only from the local `arch-wave-16` branch; if that branch goes, they fail with git's own error and say nothing about this phase.

## Known Stubs

None.

## Self-Check: PASSED

- `94-earlier-checks.mjs` exists; `a71212e5` is an ancestor of HEAD, holds exactly that file, ends with the one trailer, and `94-check.mjs commit` accepts it.
- `node 94-earlier-checks.mjs --self-test`: 72 passed; the plain run on the tree: 73 runs, all match; `94-check.mjs scratch-clean --check` passes after it; no earlier phase file is modified.
