---
phase: QD-92-the-gates-join-reads-the-feed-s-closed-unions
plan: 04
subsystem: testing
tags: [earlier-phase-checks, ledger, scratch-copies, squash-merge, pinned-checks]

requires:
  - phase: QD-92 plan 01
    provides: "phase_base 73dc1a6250883f4b7ab32d1842598f3e5f5ae3cc and the commit subject table the computed rows key on"
  - phase: QD-92 plan 02
    provides: "92-check.mjs (scratch, scratch-clean, commit) the ledger is measured and committed through"
provides:
  - "92-earlier-checks.mjs: 65 runs of Phase 85 to 91's tree-judging modes and self-tests from scratch copies, judged by a ledger measured at phase_base, with seven computed rows keyed on exact subjects"
affects: [QD-92 plan 05, QD-92 plan 16]

actuals:
  tokens: 18506
  tasks: 1
  commits: 1
plan_head_before: 7e4ca6dc5f1ba7161d39922bb3178096c5b34c1d
plan_head_after: 16d11169f00528220a868791e160490855116289

tech-stack:
  added: []
  patterns: ["a phase script that copies earlier scripts to scratch, runs them from the repository root and judges each against a base-measured ledger whose moved rows are keyed on exact commit subjects"]

key-files:
  created:
    - .planning/phases/QD-92-the-gates-join-reads-the-feed-s-closed-unions/92-earlier-checks.mjs
  modified: []

key-decisions:
  - "The modes that read an earlier phase's own history are not run: the squash merge of v1.11 (bbd3a5c5) left no earlier phase_base an ancestor of this branch, so each can only print the ancestry refusal (decided autonomously)"
  - "The one branch pin of 90-check.mjs and 91-check.mjs is rewritten to arch-wave-17 in their scratch copies, exactly once per script; no other line of any earlier script changes (decided autonomously)"
  - "SUBJECT keeps all ten subjects of the plan's interface, six of which move no row, so a commit carrying one twice is still found and plan 05's subject list is unchanged (decided autonomously)"

requirements-completed: []

duration: 35min
completed: 2026-11-27
status: complete
---

# Phase 92 Plan 04: The earlier-phase checks Summary

**`92-earlier-checks.mjs` re-runs 65 tree-judging modes and self-tests of the Phase 85 to 91 checks from scratch copies against a ledger measured on a clone at `phase_base`, with `three-predicates` and the six pinned rows keyed on exact subjects of this phase.**

phase_base: 73dc1a6250883f4b7ab32d1842598f3e5f5ae3cc
commit: 16d11169 (chore(92-04): add the earlier-phase checks)

## What was built

One file, `92-earlier-checks.mjs` (ported from Phase 91's), copies each earlier phase's scripts to `<S>/earlier/p85` to `p91` (Phases 90 and 91 as repository-shaped copies with `git init`, `node_modules` linked, `scripts/lib` and `bench/` or `spike/` copied), runs them from the repository root, and judges each against `LEDGER`. `--measure` prints the rows, `--self-test` drives every judge on planted text (63 cases), and `--base <rev>` names the commit the subjects count from for a clone where `92-mutation-base.json` does not exist yet. The run on the tree exits 0: `earlier-checks: 65 runs, all match their rows`.

## The run list (65)

| Phase | Modes run | Self-tests |
| ----- | --------- | ---------- |
| 85 | `no-react-in-model`, `three-predicates`, `panel-decides-nothing`, `frame-reads-status`, `records`, `records --close` | 4 |
| 86 | `owner-shape`, `provider-forwards-only`, `records`, `records --close`, `86-pinned-check.mjs` | 4 |
| 87 | `stated-run-shape`, `prologue-shape`, `feeds-supply-only-engine`, `session-stop`, `simulator-pre`, `onfailure-gone`, `built-feeds-once`, `records`, `87-pinned-check.mjs` | 4 |
| 88 | `box-keys-itself`, `ledger-module`, `records`, `88-pinned-check.mjs` | 4 |
| 89 | `entry-points-first`, `records`, `89-pinned-check.mjs` | 4 |
| 90 | `records`, `scoped-route derived`, `scoped-route route`, `90-pinned-check.mjs`, `90-pinned-check.mjs --all-applied` | 4 |
| 91 | `records`, `barrels --text`, `rule`, `91-pinned-check.mjs`, `91-pinned-check.mjs --all-applied` | 4 |

## Dropped modes and their reasons

**History modes (a finding the plan did not foresee).** Milestone v1.11 reached `main` as one squash commit (`bbd3a5c5`), so none of the earlier phases' `phase_base` or planning commits (`2741584f`, `41c53c65`, `56b9ae4d`, `892c4d36`, `8ee14f6f`, `46174873`, `69e5247d`, `cbe375bf`, `947bb0a3`, `b1d9043b`, `fb0b70d3`, `e89f89ce`) is an ancestor of `arch-wave-17`. Measured on the clone, every mode that reads `git log <phase_base>..HEAD` or checks that ancestry printed `phase_base is not an ancestor of HEAD`, so a row for it would record a refusal and judge nothing. Dropped: `base`, `scan-ids`, `scan-forbidden`, `trailers` (85 to 91), `records --close` (87 to 91), `admission-step` (89), `port-facts` (90), `homes` and `changesets` (91), and `85-pinned-check.mjs` (it asks `85-check.mjs base`). This phase's `92-check.mjs` states the same rules over its own commits.

**Plan-named reasons** (clone, `pnpm`, build, or commit paths against the script's own directory): `commit`, `unchanged`, `scratch`, `scratch-clean`, `variant`, `vitest`, `suite`, `circular`, `surface`, `escape`, `escape-scan`, `structural`, `folds`, `spike`, `seen-failing`, `close`, and 90's `sixth-port`, `routing-landed`, `bench` and mutation `landed` modes. The `*-earlier-checks.mjs` scripts compute the root from their location, so only their `--self-test` runs.

## Computed rows (written from what each earlier check reads)

Measured at `phase_base` on the clone, each is the line below until its subject exists.

| Row | Base line (measured) | Moves at | Moved line |
| --- | -------------------- | -------- | ---------- |
| `85-check.mjs three-predicates` | exit 0: `three-predicates: the questions guard, the one shared reader and the hydration key stay distinct` | `refactor(92-09): the join reads the feed's two reads through two matchers` | exit 1, two reasons: `…/DockModel.ts: the questions guard "supplied === undefined && isUnsampled(" appears 0 times, not once` and `…/DockModel.ts:<n> calls isUnsampled outside the guard and outside a module-scope function declaration` |
| `87-pinned-check.mjs` | exit 1, 5 reasons (`helpers.ts`, `HeldChoice.test.ts`, `DiagnosticsNotice.test.tsx`, `TimelineNotice.test.tsx`, `surface.tst.ts`, each `differs from its base text at line <n>`) | `move`, `quiet`, `join` | adds `ConfigureRule.test.ts`, `DockModel.test.ts`, `Gates.test.ts`, `Lens.adapter.test.tsx`, `Lens.questions.characterisation.test.tsx`; `pins` moves nothing (it already prints `surface.tst.ts`) |
| `88-pinned-check.mjs` | exit 1, 3 reasons (`HeldChoice.test.ts`, `src/index.ts`, `src/react/index.ts`) | `move`, `quiet`, `join`, `pins` | the same five files, and at `pins` `surface.tst.ts: differs from its base text before the region stop-ledger-refusals, at line <n>` |
| `90-pinned-check.mjs` and `--all-applied` | exit 1, 12 reasons (13 with `--all-applied`, which adds the missing `test(90-06)` bench commit) | `move`, `quiet`, `join`, `pins` | the same five files and `surface.tst.ts: differs from its base text at line <n>` |
| `91-pinned-check.mjs` and `--all-applied` | exit 1, 63 reasons (identical sets: the squash commit as the one that changed every held file) | `move`, `quiet`, `join`, `pins` | the same five files and `surface.tst.ts` |

`packages/devtools/src/index.ts` is held by 88 and 91 and already printed at the base, so `move` adds no line for it. `golden`, `decision`, `amendments`, `behaviours`, `overview` and `changeset` move no row, because the rows that read what they edit (`scan-forbidden`, `records --close`, `changesets`, `homes`) are history modes.

Unmoved by prediction (read, not rehearsed): `feeds-supply-only-engine` (the feed's body is held byte for byte), `barrels --text` (the four regrouped lines keep one value group before one type group per module, specifiers in ASCII order), `rule`, `onfailure-gone`, and every `records` row (the new pinned-by lists name tests that exist). Plan 16's run on the real tree settles these.

## Pre-rehearsal sanity check (informal, scratch only)

Before committing, in the measure clone only: replacing `supplied === undefined && isUnsampled(status)` with `isUnsampled(status)` in `DockModel.ts` made `three-predicates` print exactly the two predicted lines; appending a line to `ConfigureRule.test.ts`, `DockModel.test.ts`, `Gates.test.ts`, `Lens.adapter.test.tsx` and inserting one after the `joinQuestions` pin in `surface.tst.ts` made 87, 88, 90 and 91 print exactly the predicted `differs` lines, and 88 the `before the region stop-ledger-refusals` form. Plan 05 still owns the proper rehearsal with the planted commits.

## Task Commits

1. **Task 1: the earlier-phase checks, their ledger and their self-test** - `16d11169` (chore)

**Plan metadata:** the `docs(92-04): complete` commit that carries this file.

## Decisions Made

Decided autonomously (autonomous run):
- Dropped the history modes rather than recording their ancestry refusal as a ledger row, and said why in the script's header.
- Rewrote the branch pin of 90's and 91's check script in their copies (a script with none or two such lines is refused); the pin states where the earlier phase worked and judges nothing the check reads. Without it every mode of both prints `the branch is arch-wave-17, not arch-wave-16`.
- Kept `SUBJECT`'s ten keys although six move nothing, so plan 05's subject list and the table read stay as the plan fixes them.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] The earlier phases' history modes cannot run on this branch**
- **Found during:** Task 1 (the first `--measure` on the clone)
- **Issue:** the squash merge of v1.11 removed every earlier phase's base from this branch's history; every history mode prints `phase_base is not an ancestor of HEAD`. The plan's computed rows for `scan-forbidden`, `records --close` (87 to 91) and Phase 91's `changesets` are therefore unreachable, and so are `base`, `scan-ids`, `trailers`, `homes`, `admission-step`, `port-facts` and 85's pinned check.
- **Fix:** dropped those runs (named in the header and above); kept every mode that reads the tree and every pinned check that compares against a base object, which git answers for any commit the repository holds.
- **Files modified:** `92-earlier-checks.mjs`
- **Commit:** `16d11169`

**2. [Rule 3 - Blocking] The branch pin of 90's and 91's checks**
- **Found during:** Task 1
- **Issue:** both pin `arch-wave-16` and refuse every mode on another branch.
- **Fix:** rewritten in the copy only, once per script, asserted by `pinBranch` and its self-test cases.
- **Commit:** `16d11169`

### Departures from the plan's text

- No `trailers` rows, so no `pattern` row kind and none of the "trailers pattern rows" behaviour cases: the machinery would be dead code.
- The plan's list of computed rows for `scan-forbidden`, `records --close` and `changesets` is replaced by the measured and read rows above.
- `--base <rev>` was added so plan 05's rehearsal clone, which lacks `92-mutation-base.json`, can run the script judging.
- TDD gate: the plan names one commit for this task, so there is no separate RED commit; the script's failing behaviour on a moved line and on an unrowed run is the subject of plan 05's two variants.

**Total deviations:** 2 auto-fixed (both Rule 3). **Impact:** the ledger judges fewer rows than the plan listed, all of them rows that could only print a refusal.

## Issues Encountered

None beyond the deviations. The pre-existing untracked `*.iter*.md` files, `.review-diagnostics/` and `.gitkeep` under `.planning/milestones/` were there before this plan; this plan edited nothing under `.planning/milestones/`.

## Risk

The pinned rows (86 to 91) read the earlier phases' base commits through `git show` and `git diff`. Those commits are now reachable only from the local `arch-wave-16` branch; if that branch is deleted and the objects collected, these rows fail with git's own error and say nothing about this phase. Plan 16's `pnpm check:pr` does not run this script.

## Known Stubs

None.

## Threat Flags

None.

## Next Phase Readiness

Plan 05 rehearses the seven computed rows on a clone with the table's subjects planted (`node <D>92-earlier-checks.mjs --base <rev>` for a clone without the base record) and then sees the script fail on a moved line (`three-predicates` before `join`) and on an unrowed run. `git status --porcelain -- packages spec scripts` is empty and `<S>` was removed with `scratch-clean`.

## Self-Check: PASSED

- `node 92-earlier-checks.mjs --self-test`: `self-test: 63 passed`; `pnpm exec oxlint` on the file exits 0; the run on the tree exits 0 with `earlier-checks: 65 runs, all match their rows`.
- `node 92-check.mjs commit "chore(92-04): add the earlier-phase checks" 92-earlier-checks.mjs` exits 0; commit `16d11169` is an ancestor of HEAD with exactly the one trailer.

---
*Phase: QD-92-the-gates-join-reads-the-feed-s-closed-unions*
*Completed: 2026-11-27*
