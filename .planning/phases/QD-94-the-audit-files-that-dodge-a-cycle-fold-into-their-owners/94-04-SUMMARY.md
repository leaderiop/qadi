---
phase: QD-94-the-audit-files-that-dodge-a-cycle-fold-into-their-owners
plan: 04
subsystem: testing
tags: [phase-check, self-test, rows-ledger, fold-record, records, close, madge, stryker]

requires:
  - phase: QD-94 plan 03
    provides: 94-check.mjs shared modes (commit, evidence, circular, scan-ids, scan-forbidden) and the planted self-test
  - phase: QD-94 plan 01
    provides: the 31-row subject table, the mutation base record and phase_base
provides:
  - 94-check.mjs phase modes: foreign-held, shape [--stage rows|mark], comments [--stage rows|mark|code], rows [--inventory|--close], fold [--record], barrel, stryker, changesets, records [--close], close
affects: [QD-94 plans 05 to 22]

phase_base: 22967ce93438ee28a4192bb381691d62452d6be0
plan_head_before: 3ef10c29bb0ec79bad91d4e9a83f1b4eda47ef21
plan_head_after: 3f14735f5de838c35aba649652afcff394911f84
commits: 1

actuals:
  tokens: 27500
  tasks: 2
  commits: 1

tech-stack:
  added: []
  patterns: ["one pure judge per mode plus a thin git reader, each failing direction planted in the self-test", "added lines read from the diff phase_base..HEAD, never an absolute line number", "the rows ledger judged from the base titles, with a fate per title and an `### added` subsection", "close runs every other mode as a child and the evidence mode once per plan"]

key-files:
  created: []
  modified:
    - .planning/phases/QD-94-the-audit-files-that-dodge-a-cycle-fold-into-their-owners/94-check.mjs

key-decisions:
  - "`shape` judges `RowsRefusalCases` by its members at phase_base (collapsed text), its place directly after `NowRefusalCases`, its import sites and the absence of a re-export; `--stage` limits it to the rows fragment, the mark, or the whole tree"
  - "`rows --inventory` prints the ledger from the base titles (71 titles over the five touched test files, ForeignRows.test.ts 47) so plan 06 begins from the tool's own text, not a hand copy"
  - "`close` runs `evidence --plan NN` once per plan with the action's lists; only plan 05's list names `circular`, because its blocks are variants, not madge records"
  - "the phase modes write nothing except the folds file, a surface snapshot and the run directories they themselves made; a self-test case reads the modes' own source and refuses any other write target"
  - "the commit trailer is the Opus 5.5 line the check's own `trailers` mode and the run rules demand, kept over the harness-suggested Sonnet attribution line, because `trailers`/`close` would fail on any other trailer"

requirements: [WX-01, WX-02, WX-03, WX-04]
requirements-completed: []

duration: 3 sessions
completed: 2026-11-27
status: complete
---

# Phase 94 Plan 04: The phase check's fold, rows and records modes Summary

**94-check.mjs gains the ten phase modes (foreign-held, shape, comments, rows, fold, barrel, stryker, changesets, records, close), each a pure judge with a thin reader, and the self-test grows from 327 to 567 planted cases that exercise every failing direction.**

## Accomplishments

- `foreign-held` requires the foreign-rows block to be the one commit that appends after the last line of `ForeignRows.test.ts`: no removed or moved base line, at least one added line, a describe titled as the plan states, and HEAD equal to the commit.
- `shape` reads the audit source by statements: `RowsRefusalCases` declared once in `HostBatch.ts` right after `NowRefusalCases` with its base members, `CodecMade.ts` and `UnwrittenRow.ts` gone, `markCodecMade`, `isCodecMadeRow`, `UnwrittenTag` gone, the one `new WeakSet<object>()` and its three references in `AuditEntry.ts`, `isCodecMade` declared as the one `entry is AuditEntry` guard and called once inside `admitRows`, `unwrittenRow` annotated `(self: UnwrittenStaging) => UnwrittenRow` over `Match.type<UnwrittenStaging>()` with `Match.tagsExhaustive`, no module-scope `let` or `var` in the two files. Run on today's tree it reports every fold still to do, which is the expected state.
- `comments` finds the five deleted names (and the two `UnwrittenRow` test file names, which are allowed to remain) in source, tests and, for the full check, in spec lines outside a blockquote or a change-history row.
- `rows` judges the ledger `94-ROWS.md` against the base titles of the five touched test files: a fate per title (open, kept, retargeted, renamed, moved, deleted with a reason), the `### added` subsection against HEAD, and `--close` refuses any open fate. `rows --inventory` prints the ledger of today's tree.
- `fold` judges `94-FOLDS.md`: the base line (madge 246 files at `phase_base`), the pre-verdict table (madge, `tsc -b` and vitest cells in order, vitest count shared), and one all-ok block of nine steps per landed fold with 246, 245 and 244 files; `fold --record "<subject>"` appends a block only for a clean tree at a fold commit that is HEAD.
- `barrel`, `stryker`, `changesets`, `records` (shapes of the two note kinds, one revision bump per document, only reserved ids defined) and `records --close` (ADR-207 file, index entries, README row, headings, traceability rows, amendment blockquotes) are each a pure judge.
- `close` runs `base`, `trailers` and `unchanged`, a `commit` check for each required row and each optional row that exists, the stray commit rule, the scans, the phase modes, `evidence --plan NN` once per plan over the action's lists, and the scratch and mutation landed checks.
- `--self-test` ends `self-test: 567 passed`; oxlint is clean; `base`, `unchanged`, `trailers`, `scan-ids`, `scan-forbidden`, `stryker`, `barrel` and `records` pass on the tree; `foreign-held`, `shape`, `comments`, `fold`, `changesets` and `rows` report the work later plans do; `scratch-clean --check` passes and no run directory is left.

## Task Commits

The plan's subject table fixes one commit for both tasks (the tracer was verified end to end with the self-test and `rows --inventory` before the expansion):

1. Task 1 (tracer) and Task 2: `3f14735f` `chore(94-04): add the phase check's fold, rows and records modes`, holding exactly `94-check.mjs`, with the one trailer.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Splice corrupted by `$` replacement patterns**
- **Found during:** Task 1 (first insertion of the new modes)
- **Issue:** inserting the new code with `String.replace` interpreted `$&` and `${` in the text, giving a syntax error
- **Fix:** restored the file from HEAD and re-inserted with a function replacer; the glob helper no longer relies on a replacement string
- **Files modified:** 94-check.mjs (never committed in the broken state)

**2. [Rule 1 - Bug] Four planted cases named the wrong text**
- **Found during:** Task 2 (first self-test run)
- **Issue:** three expected-message parts differed from the judges' wording and one swap hit `NowRefusalCases` instead of `RowsRefusalCases`
- **Fix:** corrected the planted expectations and the swap target; no judge changed
- **Files modified:** 94-check.mjs

Decided autonomously where the plan left a choice:

- `requirements-completed` is left empty although the plan lists WX-01 to WX-04: the orchestrator marks requirements at verification.
- A fold record is not created: `94-FOLDS.md` is born by the plan that lands the first fold, so `fold` reports its absence today.
- A `# Stryker disable` comment is never written; the stryker mode only reads the configuration.

## Known Stubs

None.

## Threat Flags

None. One planning artifact; the modes read the tree and write only the folds file, a surface snapshot and the run directories their own runs make.

## Self-Check: PASSED

- `94-check.mjs` exists; commit `3f14735f` is an ancestor of HEAD, holds exactly that file and ends with the one trailer; `node 94-check.mjs commit "chore(94-04): add the phase check's fold, rows and records modes" ...` and `trailers` pass.
- `--self-test` ends `self-test: 567 passed`; `git status --porcelain -- packages spec scripts .changeset` prints nothing; `scratch-clean --check` passes.
