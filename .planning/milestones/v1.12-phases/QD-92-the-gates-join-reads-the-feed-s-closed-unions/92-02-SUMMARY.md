---
phase: QD-92-the-gates-join-reads-the-feed-s-closed-unions
plan: 02
subsystem: testing
tags: [phase-check, self-test, evidence, madge-probe, scratch-clone]

requires:
  - phase: QD-92 plan 01
    provides: "phase_base 73dc1a6250883f4b7ab32d1842598f3e5f5ae3cc, the commit subject table and the base records the check reads"
provides:
  - "92-check.mjs: the phase check, 21 modes and a self-test over planted text"
  - "92-RED-EVIDENCE.md: the evidence file, born with its header and the Plan 02 heading"
affects: [QD-92 plans 03-16]

actuals:
  tokens: 47744
  tasks: 1
  commits: 1
plan_head_before: c604edc83b29537261f190737a3028c6cb05c75c
plan_head_after: 9a202d4e4a90d61c16974317e10170a7ae94d631

tech-stack:
  added: []
  patterns: ["pure judges over text plus thin git/tree readers, ported from the earlier phase check", "evidence blocks appended in run order under a heading per plan"]

key-files:
  created:
    - .planning/phases/QD-92-the-gates-join-reads-the-feed-s-closed-unions/92-check.mjs
    - .planning/phases/QD-92-the-gates-join-reads-the-feed-s-closed-unions/92-RED-EVIDENCE.md
  modified: []

key-decisions:
  - "A seen-failing evidence line names its file: `- seen failing: <file> :: <title>`; a line naming another file or none is no evidence for this one"
  - "The commit table carries optional rows and optional paths (plan 05 and 15 rows, the scorer on the mutation close), so a commit is judged against required paths plus any subset of the optional ones"
  - "The records judge accepts an `Unused:` list on the changelog row, so a reserved id the phase does not need is stated rather than left dangling"
  - "The `variant` script kind runs a mode of this script, a script of the phase directory or a `scripts/` file"
  - "Only NOT_CALLABLE_PIN_BUDGET may move in the house-style script, and the script and AGENTS.md must change in the same commit"
  - "The close also runs the no-release facts (versions, changelogs, tags, milestone paths)"
  - "The gates feed's `./Gates.ts` type imports may leave out GateInstanceLike: only the moved declarations read it, and the compiler's unused-binding check fails a feed that keeps it"

requirements-completed: []

duration: 16min
completed: 2026-11-27
status: complete
---

# Phase 92 Plan 02: The phase check Summary

**`92-check.mjs`, a port of the earlier phase check retargeted to the gates join: 21 modes, a 464-case self-test on planted text only, and the start-up check that its commit table equals the first plan's table byte for byte.**

commit: 9a202d4e (chore(92-02): add the phase check)
self_test: 464 cases pass; oxlint clean

## Modes

Every mode reads and judges; none commits, stages or edits a tracked file. Only `scratch`, `variant`, `madge-probe` and `scratch-clean` write, under `<S>` (the resolved temporary directory's `qd92`), and `variant`, `madge-probe` and `circular --record` append to `92-RED-EVIDENCE.md`.

| Mode | What it judges |
| ---- | -------------- |
| `base` | prints phase_base from the committed record after checking the branch, that the planning commit and phase_base are ancestors of HEAD, and that nothing outside `.planning/` differs between them |
| `commit "<subject>" <path>...` | exactly one commit since phase_base has the subject and exactly the paths; the subject is a row of the table, the paths are its required ones plus any subset of its optional ones, none is a path the run rules never stage, one trailer |
| `unchanged <path>...` | the tree matches phase_base on the paths and none is untracked |
| `trailers [--message <file>]` | every commit since phase_base (or the file) carries exactly one trailer, the owner's |
| `scratch <name> [--at <rev>]` | makes a clone under `<S>` with node_modules linked and prints its path |
| `scratch-clean [--check]` | removes `<S>` only when it is the `qd92` directory directly under the temporary directory; `--check` fails while it exists |
| `variant <name> <label> <kind> [args] --edit "<what>"` | runs one check (vitest, tstyche, typecheck, house-style, circular, api, surface, script) in the clone and appends a block; exits 0 only for a failing run, a passing one is written `passed, not evidence` and exits 1 |
| `madge-probe a\|b\|c` | applies the probe's edit by script in a clone at HEAD, runs `pnpm circular`, appends the verdict; exits 0 only when madge says what the probe expects (a: no cycle, b: Gates.ts and GatesFeed.ts, c: Gates.ts, DiagnosticsFeed.ts and Diagnostics.ts) |
| `seen-failing <file> [title...]` | each title (every title of the file by default) has a `- seen failing: <file> :: <title>` line |
| `scan-ids` | added lines name no decision, plan, requirement or phase id, no placeholder id, no phase-relative wording |
| `scan-forbidden` | added source and test lines use none of the forbidden forms; a commit edits the house-style script and AGENTS.md together or neither; no budget but the pin budget moved |
| `golden-held` | the golden's text outside its import block and its adapter equals its birth commit's, which has the planned subject |
| `gatesfeed-body-held` | the gates feed's header and everything from its inputs' doc line equal the base's; the import block differs only by dropping `effect/Data` and by its `./Gates.ts` imports; the three moved names are not declared there |
| `shape` | the join reads the feed's two reads through two hoisted matchers over a two-member input with a boolean fold; no projection names remain; `Gates.ts` imports neither feed |
| `circular [--record "<subject>"]` | `pnpm circular` finds no cycle; `--record` appends the subject, its commit and madge's summary |
| `barrel` | the devtools barrel holds the four lines in order, the built surface equals the base snapshot and gate 13 documents 943 |
| `pins` | the type-pin budget row and its AGENTS.md row landed in the one pin commit, and the type test holds the two negative pins they count |
| `rows` | the rows ledger names every base title of the join's describe with a fate that matches HEAD, and a split or removed row names its refusing pin |
| `changesets` | exactly the one devtools patch changeset, beginning `No export changes.`, and no other public package edited |
| `records [--close]` | the pinned-by lists name tests that exist; `--close` also needs every record of the phase written (changelog row, behaviors, invariants and their restatements, decision, amendments, overview, traceability, revisions) |
| `close` | runs every judge above once, every table commit, the scorer's two landed checks, the earlier-phase checks, and the no-release facts |
| `--self-test` | drives every judge with planted text, planted clones and planted repositories; never the real constants of the tree |

At start (any mode but `--self-test`) `PHASE_COMMITS` is read against the subject table of `92-01-PLAN.md`, so a paraphrased subject or path fails before any judge runs.

## Smoke run on the unchanged tree

`base`, `trailers`, `unchanged`, `scan-ids`, `scan-forbidden`, `circular` (246 files, no cycle), `records` and `commit` (for a plan 01 row) pass. `gatesfeed-body-held`, `golden-held`, `shape`, `pins`, `rows` and `changesets` fail on the base tree, as they must. The kept modes are seen failing on scratch variants in plan 03 onward, in `92-RED-EVIDENCE.md`.

## Deviations from Plan

None - plan executed exactly as written. Where the plan left a choice the key-decisions above record it, decided autonomously.

## Issues Encountered

- Self-test fixture slips found and fixed before the commit: a probe anchor that did not match the real doc line, a matcher built as an arrow body read as module scope, and an invariant restatement fixture that still carried the tokens it was meant to lack.

## Known Stubs

None.

## Threat Flags

None. The check writes only under the scratch directory and the phase's own evidence file, and refuses a scratch root that is not the `qd92` directory directly under the temporary directory.

## Risk for plan 08

The plan fixes the feed's `./Gates.ts` type import as four names including `GateInstanceLike`, but after the move nothing in the feed reads it and `noUnusedLocals` is on, so the compiler would reject it. `gatesfeed-body-held` accepts the three-name list as well as the four-name one; the barrel's four lines are unchanged.

## Self-Check: PASSED

- 92-check.mjs and 92-RED-EVIDENCE.md exist; commit 9a202d4e is an ancestor of HEAD, carries exactly those two paths and the one trailer (`commit` and `trailers` modes pass); the self-test prints 464 passed; oxlint reports nothing.
