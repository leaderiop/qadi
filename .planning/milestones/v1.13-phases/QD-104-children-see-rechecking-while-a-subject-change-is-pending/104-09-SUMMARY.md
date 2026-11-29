---
phase: QD-104-children-see-rechecking-while-a-subject-change-is-pending
plan: 09
subsystem: react
tags: [mutation, stryker, spec, ccr]

requires:
  - phase: QD-104 plan 05
    provides: the window rows and the pending mapping measured
  - phase: QD-104 plan 07
    provides: the spec chain
  - phase: QD-104 plan 08
    provides: the website page and the changeset
provides:
  - 104-mutation-close.json and 104-mutation-fresh.json
  - CCR-QD-497 completed
  - ADR-QD-218 at revision 1.2 with the scores in its consequences

affects: [104-10]

phase_base: d7a18d079b9385b144635070f75edcdc9cb3b7ec
ids: ADR-QD-218, CCR-QD-497, BEH-QD-846
mechanism: asked-subject-evaluation

base_score: 100
close_score: 100
fresh_mutants: {selected: 3, killed: 1, ignored: 2, survived: 0, no_coverage: 0}

key-files:
  created:
    - .planning/phases/QD-104-children-see-rechecking-while-a-subject-change-is-pending/104-mutation-close.json
    - .planning/phases/QD-104-children-see-rechecking-while-a-subject-change-is-pending/104-mutation-fresh.json
  modified:
    - spec/README.md
    - spec/decisions/218-a-pending-subject-change-reads-as-a-re-check.md

key-decisions:
  - "No test row was needed: the close held at the base score with nothing open, so no existing or new test changed."

requirements-completed: []

actuals:
  tokens: 6000
  tasks: 2
  commits: 2
plan_head_before: b6b5da8c16bca99646618f032bdd672d195718f0
plan_head_after: 1343d58a6980a60b483ea45263ffedec5c02062e
commits: 2

status: complete
duration: 15min
completed: 2026-11-28
---

# Phase QD-104 Plan 09: The Mutation Close Summary

**`DecisionOutcome.ts` scored 100 at the close against 100 at the base, none of the 3 mutants on the 46 lines the phase added survived, and CCR-QD-497 is complete.**

## Mutation

One invocation, verbatim from the base (`pnpm exec stryker run stryker.react.mjs --ignorePatterns .claude --mutate packages/react/src/DecisionOutcome.ts < /dev/null`), run alone; it exited 0.

| Record | Killed | Survived | No coverage | Ignored | Score |
| ------ | ------ | -------- | ----------- | ------- | ----- |
| base (`104-mutation-base.json`, untouched, committed once) | 8 | 0 | 0 | 11 | 100 |
| close (`104-mutation-close.json`, `close_head` `b6b5da8c`) | 9 | 0 | 0 | 13 | 100 |

- `104-mutation.mjs record close`: `score 100  open 0`, exit 0.
- `104-mutation.mjs compare`: `packages/react/src/DecisionOutcome.ts  base 100  close 100`, exit 0.
- `104-mutation.mjs fresh`: `added lines 46  mutants on them 3  open 0`, exit 0. The 3 mutants: line 152 Killed, lines 149 and 162 Ignored (static).
- `stryker.react.mjs` unchanged since the phase base; no `Stryker disable` in `packages/react/src`.

## CCR row

CCR-QD-497 in `spec/README.md` (Rev 1.441) names every document and revision the phase moved, the changeset and website page, the budget move 2 to 3 with AGENTS.md, the scores, the fresh-line result, the `mechanism: asked-subject-evaluation` with the note that the reader's code is in no mutated file, and that no owner checkpoint fired (104-04 and 104-06 both record none). ADR-QD-218 is at 1.2 with one consequences paragraph carrying the scores.

- `pnpm spec:verify:strict`: PASS 21, FAIL 0, SKIP 0. `node scripts/spec-revise.mjs --check`: exit 0.

## Commits

- `67781bf1` docs(104-09): record the mutation close and the fresh lines
- `1343d58a` docs(104-09): complete CCR-QD-497 with the close

## Deviations from Plan

**1. [Acceptance criterion cannot print 0 as written]** `grep -cE "(^|[^A-Z])D-[0-9]{2}...|SUBJ-0|AX-0|104-0|Phase 104" spec/README.md` reports 42 both before and after this plan: README's older history rows contain such tokens. The ADR reports 0, and the new CCR text adds none (the count did not move).

No test row was added; nothing was re-baselined; no owner checkpoint fired.

## Known Stubs

None.

## Self-Check: PASSED

- `104-mutation-close.json`, `104-mutation-fresh.json` exist; `67781bf1` and `1343d58a` are ancestors of HEAD.
- Base record has exactly one commit; `git status --porcelain -- packages` empty; Stryker's report directory is gitignored.
