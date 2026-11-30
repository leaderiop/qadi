---
phase: QD-95-the-configure-prologue-owns-the-held-input
plan: 03
subsystem: testing
tags: [phase-check, commit-judges, stray-rule, evidence, madge, scan-ids, scan-forbidden]

requires:
  - phase: QD-95-the-configure-prologue-owns-the-held-input
    provides: phase_base in 95-mutation-base.json, the 95-01 subject table, the plan 02 cost measurement
provides:
  - 95-check.mjs, the phase check's shared modes (base, commit, unchanged, trailers, stray, scratch, scratch-clean, variant, seen-failing, evidence, circular, scan-ids, scan-forbidden) and a 356-case planted self-test
  - 95-RED-EVIDENCE.md, born with its header, the D-24 measurement block and the Plan 03 heading
affects: [QD-95 plans 04, 05, 06, 07, 08, 10, 13, 15, 19, 20, 21]

phase_base: e32704f0c6380aeeebbed7c64d544abfadeacce1
plan_head_before: a6829e1960f97fcb3ee2c383a7a3416c2be89d52
plan_head_after: c9488aea3706a3344b2a18cedb21407c3da735c5
commits: 1
shared_modes_commit: c9488aea3706a3344b2a18cedb21407c3da735c5

actuals:
  tokens: 70000
  tasks: 2
  commits: 1

tech-stack:
  added: []
  patterns: ["pure judge per mode over planted inputs, a thin reader beside it", "stray rule reads the explanation of a commit before its paths", "evidence reader skips fences, the text above the first plan heading and measurement blocks"]

key-files:
  created:
    - .planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-check.mjs
    - .planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-RED-EVIDENCE.md
  modified: []

key-decisions:
  - "A review fix explained by the disposition table is read from a table with a Source column (`| Iter | Finding | Severity | Disposition | Source |`), as D-41 states; Phase 94's YAML front matter form is not read"
  - "scratch <name> makes an empty fresh directory under the scratch root, as the plan words it; a clone is made by hand beside it (`git clone --shared . <S>/<name>/repo`), as plans 05 and 10 do"
  - "variant and seen-failing refuse a command that exits 0 and write nothing, so a refusal that did not happen is recorded by hand under its heading, as plan 05 says"
  - "base reads the earlier-wave branch in the main tree (the QD95_MAIN_TREE root), so a shared clone, which has no local arch-wave-16 of its own, is not refused for that reason"

requirements: [WX-04, WX-06, WX-07]
requirements-completed: []

duration: 11 min
completed: 2026-11-27
status: complete
---

# Phase 95 Plan 03: The phase check's shared modes Summary

**`95-check.mjs` judges commits, trailers, strays, evidence, madge lines, ids and forbidden forms; every judge is planted both ways in a 356-case self-test, and the evidence file is born with the D-24 measurement block above its first plan heading.**

## Performance

- **Duration:** about 11 min
- **Completed:** 2026-11-27T21:40Z
- **Tasks:** 2 (one commit, as the phase table has one subject for plan 03)
- **Files modified:** 2 created under `.planning/`, nothing outside it

## Accomplishments

- The subject table of `95-01-PLAN.md` is read when the script starts (`PHASE_COMMITS`, 32 rows) and the script refuses to run on fewer than 32 rows, a subject outside `^[a-z]+[(]95-[0-9]{2}[)]!?: `, a subject naming another plan or a repeated subject. It also refuses to run outside the repository root or outside a `QD-95-` directory.
- `base` (phase_base 40 hex, descendant of `e3baa5d3` with nothing outside `.planning/` changed, ancestor of HEAD, branch `arch-wave-17`, local `arch-wave-16` kept), `commit "<subject>" <paths>` (exactly one commit, exactly the row's required paths plus its optional ones, at-least-one rows, never-staged paths, the one trailer), `trailers`, and `unchanged [<path>...]` (every `UNTOUCHED` path with none given, a directory file by file) all pass on the tree.
- `stray` reads each commit's explanation first: a table commit, a metadata commit (only `.planning/` documents that are no judge or ledger), a review fix a row of `95-REVIEW-DISPOSITION.md`'s table names by a short sha in its Source cell (no judge or ledger), or a `STRAY_EXPLAINED` entry `{ sha, paths, why }` with exactly its paths. A commit touching a judge or ledger passes only as a table commit or an entry; a never-staged path is refused whoever explains it; an entry no commit has, two commits share or whose paths differ is a reason of its own. `STRAY_EXPLAINED` is empty.
- `evidence --plan NN <token>...` reads only `### <token>: <what>` headings under `## Plan NN` and their first `- result:` line outside any code fence; a result in a fence, above the first plan heading or after a `## Measurement:` heading counts for nothing.
- `variant --plan NN --label <token> --what ... --clone <dir> --edit ... -- <command>` runs the command in the clone with stdin closed, requires a non-zero exit, refuses a command that could not start or whose script is missing, and inserts the block at the end of the plan's own section. `seen-failing --clone <dir> -- <files> -t <title>...` runs vitest (devtools project) or tstyche and passes only when the run exited non-zero and every title named failed.
- `circular --record "<subject>" --clone` takes the madge verdict from a scratch clone of the commit's own sha (`git clone --shared`, `arch-wave-17`, linked `node_modules`) and appends `- circular: <subject> | <sha> | <n> files, no cycle`; `circular` alone requires exactly one such line per code commit with 244 files and no cycle. Run end to end on a scratch clone with a planted code commit: 244 files, no cycle.
- `scan-ids` (decision numbers, plan ids 85 to 95, `CPRO-0N`, `WX-0N`, `QD-95`, `Phase 95`, `-NEXT`, the banned phrases except in `.changeset/`, a spec Change History row read by its newest entry) and `scan-forbidden` (` as ` but not `as const`, a postfix `!` but not `!==` or a prefix `!`, `any` in a type position, `switch`, `Effect.fnUntraced`, `async`/`await`, `console.`, `process.env`, ambient clock, `Record<string, unknown>`, `it.concurrent`, `// Stryker disable` on the raw comment, a module-scope `let`/`var` through `scripts/lib/module-state-scan.mjs`), on text with comments and string contents blanked, over added lines of `packages/*/src` and `packages/*/test`. On a range that adds none, `scan-forbidden` prints `judged zero added source and test lines`.
- The self-test plants every case the plan names (a 30-row table, a subject without the scope, two rows with one subject, an extra and an optional path, two trailers, another model's trailer, none, a base off the ancestry, an edited path, a ledger edit with and without an entry, a review fix with and without a table row, a review fix touching `95-check.mjs`, a staged `README.md`, fenced and measurement results, a 243-file and a cyclic madge line, a missing and a doubled line, each id form, each forbidden form, a moved line). It reads no real tree state.
- `95-RED-EVIDENCE.md` holds the header, the `## Measurement:` block with the three measured runs of both forms copied from `95-02-SUMMARY.md` (parts compare 1.28 / 1.00 / 4.03 ns, `sameFields` 165.60 / 163.64 / 160.58 ns, measured in plan 02, not the 2-5 ns and 180-190 ns D-24 expected), and `## Plan 03`.

## Failing direction

Twelve single-edit mutations of the script, each run on a scratch clone, each turned the self-test red: the review-fix guard on judges, the fence skip, the madge count, the row minimum, the trailer count, the exact-paths check of an entry, the `as const` exclusion, the comma in the non-null lookahead, the measurement block's plan reset, the never-staged guard, the changeset phrase exemption and the Change History `<br>` split. The measurement mutation first survived (the planted measurement block sat above every plan heading), so a case with a measurement block after a plan heading was added and killed it.

## Task Commits

1. **Task 1 (tracer) and Task 2: the shared modes and the born evidence file** - `c9488aea` `chore(95-03): add the phase check's shared modes` (holds exactly `95-check.mjs` and `95-RED-EVIDENCE.md`, one trailer; `commit` passes on it)

**Plan metadata:** the plan's docs commit (summary, state, roadmap).

## Files Created/Modified

- `.planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-check.mjs` - the phase check's shared modes and self-test (1502 lines)
- `.planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-RED-EVIDENCE.md` - the seen-failing ledger, born with the D-24 measurement block

## Decisions Made

See `key-decisions` above. No decision of the context was re-decided.

## Deviations from Plan

None - plan executed exactly as written. Two choices the plan left open are listed under `key-decisions` (the form of the disposition table read by `stray`, and what `scratch` makes).

## Issues Encountered

- `scratch-clean --check` fails on the tree now: `<S>` still holds `coverage-base-devtools`, `phase_base` and `stryker-base.log` from plans 01 and 02. They are outside the repository and are removed by the `scratch-clean` plan 05 runs; nothing in this plan wrote them, and this plan removed its own probes (`mut`, `foo`, `circ-6c7c0289`).
- A shared clone has no local `arch-wave-16`, which would have made every `base` variant of plan 05 fail for that reason alone; `base` reads that branch in the `QD95_MAIN_TREE` root (the cwd when unset), so the clone's `base` refusal is the one its edit causes.

## Known Stubs

None.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- Ready for plan 04 (the net, rows, shape and proof modes of `95-check.mjs`). Requirements WX-04, WX-06 and WX-07 are not marked complete; they close at verification.

## Self-Check: PASSED

- `95-check.mjs` and `95-RED-EVIDENCE.md` exist; commit `c9488aea` is an ancestor of HEAD, holds exactly those two paths and the one trailer.
- `95-check.mjs --self-test` ends `self-test: 356 passed`; `base`, `commit`, `trailers`, `stray`, `unchanged`, `scan-ids`, `scan-forbidden` and `circular` pass on the tree; `pnpm exec oxlint` on the script is clean; the script names no literal phase directory; no `.vitest/`, `.stryker-tmp/` or scratch probe is left; nothing outside `.planning/` changed.

---
*Phase: QD-95-the-configure-prologue-owns-the-held-input*
*Completed: 2026-11-27*
