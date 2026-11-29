---
phase: QD-107-decodedecisionstream-buffers-with-a-bound
plan: 11
subsystem: docs
tags: [close, adr, ccr, scans, merge-gate]
status: complete

requires:
  - phase: QD-107-decodedecisionstream-buffers-with-a-bound
    provides: plan 10's mutation close records (both files at or above their base)
provides:
  - ADR-QD-220's close paragraph with both files' base and close scores, the killing tests and the argued equivalents
  - the CCR-QD-500 row completed (spec/README.md 1.455)
  - 107-CLOSE.md: six measured scans, eleven requirement rows, the thirteen-edge tally, the equivalents and the review's dispositions
  - pnpm check:pr green at the end of the phase
affects: []

actuals:
  tokens: 9000
  tasks: 3
  commits: 2

plan_head_before: 466c39e17fbb70f5cee5d872f418aa5f1915d6c2
plan_head_after: 0cafb0e13726025234c37276059500afdf312af8

key-files:
  created:
    - .planning/phases/QD-107-decodedecisionstream-buffers-with-a-bound/107-CLOSE.md
  modified:
    - spec/decisions/220-a-decision-stream-reader-bounds-its-live-half-never-its-prelude.md
    - spec/README.md

key-decisions:
  - "The close paragraph in the ADR is a paragraph beginning `**The close (2026-11-29).**` (the plan's acceptance grep), not a bullet as ADR-QD-219's closes are"
  - "A1 stays in the edge tally as flagged, with a note that the review's forked collector removed its condition"

requirements-completed: []

duration: 45 min
completed: 2026-11-29
---

# Phase 107 Plan 11: the phase close Summary

The decision and the CCR row carry the close's mutation scores, `107-CLOSE.md` shows by six measured scans that the house rules held, and `pnpm check:pr < /dev/null` exits 0 as the last command.

## Commits

- `6245efa3` docs(107-11): the decision stream reader's close, in its decision (ADR-QD-220 1.1 to 1.2, `spec/README.md` 1.454 to 1.455)
- `0cafb0e1` docs(107-11): the phase's close record

## The merge gate

`pnpm check:pr < /dev/null`, run from the repository root with stdin closed, no vitest or Stryker process running before it, the tree clean over `packages spec scripts apps .changeset`: **exit 0**, 191 s, 18 of 19 steps (`pnpm mutation` skipped, as `check:pr` does). Last lines:

```
surface-diff self-test: 25 passed

run-check: ran 18 of 19 steps; "pnpm mutation" was skipped (release PRs run it).
exit=0
```

Along the way: `pnpm coverage` 313 test files and 7931 tests passed; `pnpm test:tstyche` 83 files in both passes; `pnpm test:bdd` 34 files; every step typecheck through surface:self-test passed. `git branch -a --contains HEAD` lists only `audit-fixes`.

## Scans (details in 107-CLOSE.md)

1. AX-04: 206 added lines, 140 code lines, in `DecisionStream.ts` and `Source.ts`; every construct 0, the three `as`, one `await` and three `let` hits read and none a violation.
2. Budgets: `scripts/check-house-style.mjs` and `AGENTS.md` unchanged.
3. Unchanged files: the lockfile, both barrels, both Stryker configs and the three surface pins empty over the phase.
4. AX-08: 20 files in the diff; two (the README and ADR-QD-097 Change History cells) carry old tokens that `spec-revise.mjs` re-rendered, one added for one removed each; exit 0.
5. No Node built-in import added under `packages/*/src`.
6. Hygiene: 38 commits (39 now), each `(107…)`-scoped with the trailer once, nothing under `.planning/milestones`, config or state, one changeset added and none consumed.

## Test expectations

No existing test's expectation was changed.

## Deviations from Plan

None - plan executed exactly as written. Two small notes: `107-10-SUMMARY.md` says three tests were added in the mutation close; commit `1da601f5` adds four (three in `DecisionStream.test.ts`, one in `Source.test.ts`), and the ADR says four. Running `107-mutation.mjs fresh` rewrote `107-mutation-fresh.json` (one line) and I restored it with `git checkout --` on that one file.

## Known Stubs

None.

## Threat Flags

None.

## Self-Check: PASSED

`107-CLOSE.md`, this summary, and commits 6245efa3 and 0cafb0e1 exist on `audit-fixes`; the CLOSE has its five sections, the eleven requirement rows and the tally line; `pnpm spec:verify:strict` and `spec-revise.mjs --check` exit 0; `pnpm check:pr` exit 0.
