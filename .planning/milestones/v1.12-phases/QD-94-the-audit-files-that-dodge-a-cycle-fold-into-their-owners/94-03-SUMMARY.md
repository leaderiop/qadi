---
phase: QD-94-the-audit-files-that-dodge-a-cycle-fold-into-their-owners
plan: 03
subsystem: testing
tags: [phase-check, self-test, evidence, scan-forbidden, scan-ids, madge, scratch-clone]

requires:
  - phase: QD-94 plan 01
    provides: phase_base, the mutation base record and the subject table the check reads
  - phase: QD-93-hydration-is-tested-through-its-plan
    provides: the 93-check.mjs design the shared modes are ported from
provides:
  - 94-check.mjs, the phase check's shared modes (base, commit, unchanged, trailers, scratch, scratch-clean, variant, seen-failing, evidence, circular, scan-ids, scan-forbidden, --self-test)
  - 94-RED-EVIDENCE.md, born with its header and `## Plan 03`, the file every later plan appends to
affects: [QD-94 plans 04 to 22]

phase_base: 22967ce93438ee28a4192bb381691d62452d6be0
plan_head_before: 12798add5f8a6bf66534b0a8614c708d56eb327f
plan_head_after: b55b41922dbbd1fff9aec2a45f718b0172a465c9
commits: 1

actuals:
  tokens: 24900
  tasks: 2
  commits: 1

tech-stack:
  added: []
  patterns: ["pure judge plus thin reader per mode, planted self-test that reads no real phase record", "added lines read from the diff phase_base..HEAD, never an absolute line number", "evidence read from `### <token>:` headings only, never a madge line"]

key-files:
  created:
    - .planning/phases/QD-94-the-audit-files-that-dodge-a-cycle-fold-into-their-owners/94-check.mjs
    - .planning/phases/QD-94-the-audit-files-that-dodge-a-cycle-fold-into-their-owners/94-RED-EVIDENCE.md
  modified: []

key-decisions:
  - "`seen-failing` lines are file-qualified (`- seen failing: <file> :: <title>`), as 93's were, so a title seen failing in one file cannot satisfy another file's check"
  - "A line scan-ids finds in the base already (the same file, or for a test file any test file of its package) is not an addition; a doc comment moved between source files is, because the exemption stops at test titles"
  - "`variant ... script <mode>` refuses a clone that holds no copy of the script, because a missing module exits non-zero and would read as a failing check (found by the smoke run on a clone at HEAD before the script was committed)"
  - "Each form of scan-forbidden is matched over the whole blanked file and counted for the line it starts on, so a `!` before a `.` on the next line and an `as` split from its `const` are read as the forms they are; the scan reads HEAD's text, so a form added and removed by later commits passes"
  - "scan-ids stays strict in spec documents (no change-history exemption), as the run rules state: only `.changeset/` may carry the phrases"

requirements: [WX-01, WX-04, WX-06, WX-07]
requirements-completed: []

duration: 35 min
completed: 2026-11-27
status: complete
---

# Phase 94 Plan 03: The phase check's shared modes Summary

**94-check.mjs with the shared modes of the phase check (the subject table read from the first plan at start, commit, base, evidence, circular, scan-ids and scan-forbidden judges) and a 327-case planted self-test, plus the evidence file every later plan appends to.**

## Accomplishments

- `94-check.mjs` starts by refusing a wrong working directory or a directory not named `QD-94-...`, reads the 31-row subject table of `94-01-PLAN.md` and refuses to start below 31 rows, then dispatches the shared modes. `PHASE_COMMITS` is the one statement of every commit subject: no subject is spelled in the script outside its self-test fixtures.
- `commit` judges exactly one commit with a table subject, its required paths plus a subset of its optional ones (at least one when the row's paths cell says so), no never-staged path and the one trailer. `trailers` covers every commit since `phase_base`, plan or metadata, and refuses a doubled trailer, a second trailer kind and a trailer that is not the last line.
- `evidence [--plan NN] <token>...` reads only `### <token>: <what>` headings under a `## Plan NN` heading and their `- result:` lines, ignores fenced text, counts no `- circular:` line and refuses any `passed, not evidence` line below the first plan heading. `variant` writes the `### <label>` block with a label checked against `EVIDENCE_LABELS`, exits 0 only when the run failed, and takes `--project <p>` as an argument; `seen-failing` takes it too, with `--under <describe title>`.
- `circular --record` refuses a tree that is not clean outside `.planning/` (the owner's `README.md`, `.agents/`, `.codex/` and `assets/` are treated as the owner's, not as dirt) and a left `.vitest/` or `.stryker-tmp/`; plain `circular` judges every code commit's madge line: sha, `none`, and 246, 245 or 244 files by the fold commits read from the table.
- `scan-ids` and `scan-forbidden` read added lines from `git diff -U0 --no-renames phase_base HEAD`. The blanking keeps each line's length and its breaks, blanks template text but not `${...}` code, and passes a comment that names `instanceof` as `CodecMade.ts`'s header does. With no line added the scan prints that it judged zero lines and passes, while the whole-file checks (`instanceof`, `globalThis`, `Symbol.for` in the blanked audit source; the house-style script and AGENTS.md equal to `phase_base`) still run. Both pass on the tree today (24 audit source files read whole, none holds a forbidden token at `phase_base`).
- Smoke run on real scratch clones (not committed): a `variant` that failed was recorded `seen failing`, one that passed was recorded `passed, not evidence` and exited 1 (`evidence` then failed on it), vitest and tstyche title readers produced the expected titles for the real `HostBatch.tst.ts` and `surface.test.ts`. The evidence file was restored to its born content before the commit, `scratch-clean --check` passes and no `.vitest/` or `.stryker-tmp/` remains.
- `--self-test` ends `self-test: 327 passed`; oxlint is clean; `base`, `unchanged` (15 paths), `trailers`, `scan-ids`, `scan-forbidden` and `commit "chore(94-03): add the phase check's shared modes" ...` all pass on the committed tree.

## Task Commits

The plan's subject table fixes one commit for both tasks (the tracer's verify, `--self-test` and `base`, was re-run end to end before the expansion):

1. Task 1 (tracer) and Task 2: `b55b4192` `chore(94-03): add the phase check's shared modes`, holding exactly `94-check.mjs` and `94-RED-EVIDENCE.md`, with the one trailer.

## Deviations from Plan

None - plan executed exactly as written.

Decided autonomously where the plan left a choice:

- `requirements-completed` is left empty although the plan lists WX-01, WX-04, WX-06 and WX-07: the orchestrator marks requirements at verification.
- `STRAY_EXPLAINED = []` and `judgeStrayCommits` are ported now (the plan lists the constant), for plan 04's `close`.
- `scan-forbidden` also carries the ambient console and clock forms of the run rules (`console.`, `process.env`, `Date.now`, `new Date`, `performance.now`) beside the plan's list, and `scan-ids` also refuses a `-NEXT` placeholder, because the run rules forbid both.
- A clone made by `scratch` also keeps the earlier wave's branch as a local branch, so `base` passes inside a clone.
- A leftover `<S>/coverage-base-audit` from plan 02's coverage run was removed with `scratch-clean` (it was a child of the scratch root, not repository content).
- The regex-literal limitation of the blanking and the pattern-level title reader are stated as shortcuts in the script's header, as 93's were.

## Known Stubs

None.

## Threat Flags

None. Two planning artifacts only; the check reads and judges and writes only under the scratch root and the evidence file.

## Self-Check: PASSED

- `94-check.mjs` and `94-RED-EVIDENCE.md` exist in the phase directory; `94-RED-EVIDENCE.md` holds its header and `## Plan 03`.
- Commit `b55b4192` is an ancestor of HEAD, holds exactly those two files and ends with the one trailer; `node 94-check.mjs commit "chore(94-03): add the phase check's shared modes" ...` passes.
- `--self-test` ends `self-test: 327 passed`; `base` prints `phase_base`; `git status --porcelain -- packages spec scripts` prints nothing; `scratch-clean --check` passes.
