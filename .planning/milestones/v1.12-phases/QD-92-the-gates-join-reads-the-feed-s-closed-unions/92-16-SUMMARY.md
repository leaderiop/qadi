---
phase: QD-92-the-gates-join-reads-the-feed-s-closed-unions
plan: 16
subsystem: testing
tags: [close, merge-gate, earlier-checks, check-pr]

requires:
  - phase: QD-92
    provides: every earlier plan's commits, records and checks
provides:
  - "the earlier phases' checks green on the landed tree with no ledger row corrected"
  - "pnpm check:pr green (18 of 19 steps) and 92-check.mjs close green (43 checks) at the phase's last code and record commit"
affects: []

actuals:
  tokens: 6000
  tasks: 2
  commits: 0
plan_head_before: c4efc3e31f2da5d781f137bcb3b8b82b3966d275
plan_head_after: c4efc3e31f2da5d781f137bcb3b8b82b3966d275

tech-stack:
  added: []
  patterns: []

key-files:
  created:
    - .planning/phases/QD-92-the-gates-join-reads-the-feed-s-closed-unions/92-16-SUMMARY.md
  modified: []

key-decisions:
  - "Requirements WX-01 and WX-07 left unmarked: both are cross-cutting over phases 92-99 (traceability row 'every phase'), and the plan text asks for no marking; decided autonomously, consistent with the orchestrator's correction in 25541118"

requirements-completed: []

duration: 5min
completed: 2026-11-27
status: complete
---

# Phase 92 Plan 16: Reconcile, `pnpm check:pr`, close Summary

**The phase closes on a green merge gate: the earlier phases' 65 runs all equal their ledger rows, `pnpm check:pr` runs 18 of 19 steps green (mutation skipped, measured by plan 15), and `92-check.mjs close` passes 43 checks, with no ledger row corrected and no commit made by this plan.**

HEAD at the close: `c4efc3e31f2da5d781f137bcb3b8b82b3966d275` (`docs(92-15): complete the mutation and coverage close plan`). `phase_base` is `73dc1a6250883f4b7ab32d1842598f3e5f5ae3cc`, 42 commits behind HEAD.

## Task 1: earlier checks (no commit)

`node 92-earlier-checks.mjs < /dev/null` exits 0, last line `earlier-checks: 65 runs, all match their rows`. Its `--self-test` exits 0 with `self-test: 63 passed`. Nine runs exit non-zero, and each equals its ledger row (the row records the exit and the line), for instance:

- `85-check.mjs three-predicates: exit 1: packages/devtools/src/model/DockModel.ts: the questions guard "supplied === undefined && isUnsampled(" appears 0 times, not once` (the computed row that moves with this phase's rewrite of the questions store)
- `86-pinned-check.mjs: exit 1: packages/react/src/RegistryLease.ts is reported as M against its base, not unchanged`
- `87-pinned-check.mjs: exit 1: packages/devtools/test/helpers.ts: differs from its base text at line 14`
- `88-pinned-check.mjs: exit 1: packages/devtools/test/model/ConfigureRule.test.ts: differs from its base text at line 27`
- `89-pinned-check.mjs: exit 1: packages/audit/src/SequenceIntegrity.ts was deleted`
- `90-` and `91-pinned-check.mjs` (and `90-pinned-check.mjs --all-applied`, `91-pinned-check.mjs --all-applied`): `features/step-definitions/CustomPredicateGivenSteps.ts: differs from its base text at line 8`

**Reconcile commit needed: no.** The plan 05 rehearsal predicted every computed row and the real commits touched no file the planted ones did not (orchestrator note 2), so no prediction was falsified and no row was widened or edited. `chore(92-16): reconcile the earlier-phase ledger with the landed commits` was therefore not made.

The earlier phases' history-reading modes that plan 04 dropped (v1.11 was squash-merged as one commit, so their `phase_base`s are not ancestors) have no ledger rows and none was invented; they stay recorded by name with that reason in `92-04-SUMMARY.md`.

## Task 2: `pnpm check:pr`

`pnpm check:pr < /dev/null` exit 0. Steps, in `check`'s order: 1 typecheck, 2 lint, 3 circular, 4 test:tstyche, 5 coverage, 6 test:bdd, 7 spec:examples, 8 spec:verify:strict, 9 spec:gates, 10 spec:claims, 11 spec:api, 12 spec:package, 13 example, 14 spec:website-examples, 15 website, 16 spec:publish, 17 bench:self-test, 18 surface:self-test. Last lines:

```
publish-status: 9 package(s) and 6 document(s) agree on version (0.12.0)
self-test: 25 passed
surface-diff self-test: 25 passed
run-check: ran 18 of 19 steps; "pnpm mutation" was skipped (release PRs run it).
```

No `.stryker-tmp/` or root `.vitest/` existed before or after.

## Task 2: `92-check.mjs close`

Exit 0. Every line it printed (the earlier checks are the last of them):

```
base: exit 0: 73dc1a6250883f4b7ab32d1842598f3e5f5ae3cc
unchanged pnpm-lock.yaml package.json packages/devtools/package.json: exit 0
trailers: 42 commits since phase_base, each with the one trailer
scan-ids: no id or phase wording in added lines
scan-forbidden: no forbidden form in added lines
golden-held: the golden outside its import block and its adapter is its birth commit's text
gatesfeed-body-held: the gates feed below its import block is the base's
shape: the join reads the feed's two reads through two matchers, over 74 source files
circular: 246 files, no circular dependency found
barrel: the four lines are in place, the built surface equals the base and gate 13 documents 943
pins: the Gates.tst.ts budget row and its AGENTS.md row landed together, and the pins they count are there
rows: 12 base titles each with its fate, 12 at HEAD
changesets: the one devtools patch changeset, No export changes
records --close: the pinned-by lists name tests that exist, and every record of the phase is written
commit <subject>: exit 0 (x26, one per plan commit in the subject table, 92-01 through 92-15)
92-mutation.mjs landed close: ok
92-mutation.mjs landed coverage-close: ok
92-earlier-checks.mjs: earlier-checks: 65 runs, all match their rows
close: 43 checks and the no-release facts pass
```

`git status --porcelain` shows only the never-staged paths of the run rules dirty: `.planning/config.json`, `README.md`, `.agents/`, `.codex/`, `.planning/state.json`, `assets/` and the untracked `*.iter*.md` files under `.planning/milestones/`. None is in any phase commit (`trailers` and the `commit` checks passed). Each commit since `phase_base` carries exactly one `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>` trailer.

## Orchestrator correction outside the subject table

Commit `25541118` (`docs(92-14): leave the requirements unmarked until the phase closes`) reverted plan 14's metadata commit marking GJOIN-05, WX-02 and WX-03 against run rule 116. It touches only `.planning/REQUIREMENTS.md`, carries one trailer, and is counted by `trailers` (42 commits) but is not a row of the subject table; history was not rewritten. This plan marks no requirement either: WX-01 and WX-07 span phases 92 to 99, and the GJOIN rows close with the phase verification (decided autonomously).

## Deviations from Plan

None - plan executed exactly as written. No fix was needed anywhere, so no commit subject outside the plan table was chosen by this plan.

## Release facts

No push, merge, tag, release, publish, `changeset version` or version-packages PR ran in this plan or, by `close`'s no-release facts, in the phase. `node scripts/next-id.mjs` was not run. The branch is `arch-wave-17`; `arch-wave-16` was not touched.

## Known Stubs

None.

## Threat Flags

None.

## Self-Check: PASSED

- `92-earlier-checks.mjs` and `92-earlier-checks.mjs --self-test` exit 0.
- `pnpm check:pr` exit 0; `92-check.mjs close` exit 0.
- `git rev-list --count 73dc1a6250883f4b7ab32d1842598f3e5f5ae3cc..c4efc3e3` is 42, matching `trailers`.
