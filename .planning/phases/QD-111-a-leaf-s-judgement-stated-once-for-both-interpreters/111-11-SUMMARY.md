---
phase: QD-111-a-leaf-s-judgement-stated-once-for-both-interpreters
plan: 11
subsystem: testing
tags: [stryker, mutation, coverage, surface, close]
requires:
  - phase: QD-111
    provides: "plan 01: the five-file scorer and the mutation, coverage and surface bases; plans 02 to 10: the phase's source, tests and spec"
provides:
  - "111-mutation-close.json and 111-mutation-fresh.json: the mutation close, no file below its base, no open mutant on an added line"
  - "111-coverage-close.json and 111-surface-close.json: coverage no lower by uncovered count and core at least 95; surface equal"
  - "111-RED-EVIDENCE.md `## Plan 11: the close`: the numbers plan 12 writes into ADR-QD-224 Rev 1.1"
  - "111-mutation.mjs coverage compare judged on uncovered counts, with covered/total counts in both coverage records"
affects: [QD-111 plans 12 and 13]
actuals:
  tokens: 9000
  tasks: 2
  commits: 3
commits: 3
plan_head_before: 9b6112c3f5e0ab4b918e490cbc1178fe828dbdd5
plan_head_after: a36d97d1d71a22b37b4a4b135414c9253161c1f6
tech-stack:
  added: []
  patterns:
    - "a coverage gate judges a file on its uncovered count, because a moved-out covered branch shrinks a percentage's denominator"
key-files:
  created:
    - .planning/phases/QD-111-a-leaf-s-judgement-stated-once-for-both-interpreters/111-mutation-close.json
    - .planning/phases/QD-111-a-leaf-s-judgement-stated-once-for-both-interpreters/111-mutation-fresh.json
    - .planning/phases/QD-111-a-leaf-s-judgement-stated-once-for-both-interpreters/111-coverage-close.json
    - .planning/phases/QD-111-a-leaf-s-judgement-stated-once-for-both-interpreters/111-surface-close.json
  modified:
    - .planning/phases/QD-111-a-leaf-s-judgement-stated-once-for-both-interpreters/111-mutation.mjs
    - .planning/phases/QD-111-a-leaf-s-judgement-stated-once-for-both-interpreters/111-coverage-base.json
    - .planning/phases/QD-111-a-leaf-s-judgement-stated-once-for-both-interpreters/111-RED-EVIDENCE.md
key-decisions:
  - "Coverage compare judges each file on its uncovered count per measure (at most the base's) and still prints both percentages and applies the 95 floor; decided autonomously by the orchestrator, 2026-12-02"
requirements-completed: []
duration: 25min
completed: 2026-12-02
status: complete
---

# Phase QD-111 Plan 11: The Close Summary

**The close is measured with the base's instruments: no mutation score fell (so no static credit was needed), every fresh mutant is killed, coverage lost no covered line or branch with core at 98.68 branches, and the public surface reads `surface-diff: equal, 954 exports over 10 entries`.**

## Mutation (base invocation, alone, exit 0, overall 98.36)

| File | Base | Close | Open | Ignored (base, close) | Killed (base, close) |
| ---- | ---- | ----- | ---- | --------------------- | -------------------- |
| `Walk.ts` | 95.73 | 95.83 | 15 (the same 15 survivors) | 30, 43 | 336, 345 |
| `Predicate.ts` | 100 | 100 | 0 | 26, 26 | 361, 361 |
| `LeafNeeds.ts` | 100 | 100 | 0 | 23, 55 | 58, 58 |
| `PortAccess.ts` | 100 | 100 | 0 | 31, 31 | 44, 44 |
| `Compare.ts` | 100 | 100 | 0 | 16, 16 | 92, 92 |

`compare` passes with no static credit, so no evidence run was made and `111-stryker-static.config.mjs`, `111-mutation-static.json` and
`111-mutation-equivalent.json` do not exist. `fresh` passes: 0 open mutants on added lines (`Walk.ts` 173 added lines / 50 mutants,
`Predicate.ts` 48 / 18, `LeafNeeds.ts` 113 / 50, `Compare.ts` 14 / 1, `PortAccess.ts` 0 / 0). No gap test was needed, so `LeafNeeds.test.ts` is
unchanged by this plan; `stryker.config.mjs` and `vitest.config.ts` are unchanged and the characterisation audit exits 0.

## Coverage (core, 98 files, 4048 tests)

`Walk.ts` lines 100, branches 97.5 (117/120; base 97.82, 135/138). `Predicate.ts`, `LeafNeeds.ts`, `PortAccess.ts`, `Compare.ts` 100 / 100.
Core total: lines 99.9, branches 98.68, functions 99.79, statements 99.68 (floor 95).

## Surface and adjacency

`surface-diff: equal, 954 exports over 10 entries` after `pnpm build`. `Remedies.ts` unchanged since the base; `Remedies.test.ts` 80 passed.

## Commits

- `8b543bf8` docs(111-11): record the mutation close
- `6ccc1efe` docs(111-11): judge coverage on uncovered counts, not per-file percentage
- `a36d97d1` docs(111-11): record the coverage and surface closes

## Deviations from Plan

**1. [Scorer, decided autonomously by the orchestrator, 2026-12-02] Coverage compare judges uncovered counts, not the per-file percentage.**
- **Found during:** Task 2 (`coverage compare` first exited 1 on `Walk.ts` branches 97.82 to 97.5)
- **Issue:** the same 3 `??` fallbacks are uncovered before and after (`Walk.ts` 496, 578, 635; 379, 460, 517 at the base); 18 covered branches left
  `Walk.ts` for `LeafNeeds.ts`, so 135/138 became 117/120. No test can reach the three (a denied trace always has a `reason`; `absenceOf` rules the
  absent resource out; `Walk.ts` exports only `evaluateNode` and `walk`), and dropping them is a source change outside the phase.
- **Fix:** `111-mutation.mjs` coverage records store covered/total per measure; `compare` passes a file when each measure's uncovered count is at most
  the base's, prints both percentages, and still applies the 95 floor. Base counts were read from the original base run's raw summary
  (`reports/111-coverage-base/`), not re-taken; no base percentage changed. Seen failing: a scratch with one more uncovered `Walk.ts` branch exits 1.
- **Commit:** `6ccc1efe`

No Rule 1 to 4 deviation otherwise.

## Known Stubs

None.

## Threat Flags

None.

## Self-Check: PASSED

The four records and the evidence section exist; the three commits are ancestors of HEAD, each carrying exactly one `Co-Authored-By` trailer;
`compare`, `fresh`, `coverage compare` and the surface comparison exit 0.
