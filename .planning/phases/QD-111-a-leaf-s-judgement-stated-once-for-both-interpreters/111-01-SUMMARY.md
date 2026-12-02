---
phase: QD-111-a-leaf-s-judgement-stated-once-for-both-interpreters
plan: 01
subsystem: testing
tags: [stryker, mutation, coverage, bench, vitest, instruments]

requires: []
provides:
  - "111-mutation.mjs: five-file core scorer (record, compare with the static credit, static, fresh, coverage pair)"
  - "mutation, coverage and surface bases at phase_base fbfd6b9c, before any packages/ edit"
  - "111-ab.sh and 111-analyze.mjs with the bench gate written down before any timing, and the A/A base"
  - "111-RED-EVIDENCE.md: base suites, the 15 LeafVerdict titles, the gate and the A/A"
affects: [QD-111 plans 02 to 13]

actuals:
  tokens: 38610
  tasks: 3
  commits: 4

plan_head_before: fbfd6b9c6dfebe159bbb679bec1acacdd2ce891f
plan_head_after: 3de324ff332a29d97343d5679f51e2be771c0e6a

tech-stack:
  added: []
  patterns:
    - "prove-then-credit static credit in the scorer's compare (ADR-QD-167), limited to Walk.ts and Predicate.ts"
    - "bench gate fixed in writing and committed before the first timing"

key-files:
  created:
    - .planning/phases/QD-111-a-leaf-s-judgement-stated-once-for-both-interpreters/111-mutation.mjs
    - .planning/phases/QD-111-a-leaf-s-judgement-stated-once-for-both-interpreters/111-mutation-base.json
    - .planning/phases/QD-111-a-leaf-s-judgement-stated-once-for-both-interpreters/111-coverage-base.json
    - .planning/phases/QD-111-a-leaf-s-judgement-stated-once-for-both-interpreters/111-surface-base.json
    - .planning/phases/QD-111-a-leaf-s-judgement-stated-once-for-both-interpreters/111-ab.sh
    - .planning/phases/QD-111-a-leaf-s-judgement-stated-once-for-both-interpreters/111-analyze.mjs
    - .planning/phases/QD-111-a-leaf-s-judgement-stated-once-for-both-interpreters/111-bench-noop.patch
    - .planning/phases/QD-111-a-leaf-s-judgement-stated-once-for-both-interpreters/111-RED-EVIDENCE.md
  modified: []

key-decisions:
  - "The bench gate and scripts were committed (docs(111-01): fix the bench gate before any timing) before the A/A timing, as the orchestrator required; the plan's own subject closes with the A/A commit, so the plan has four commits, not three"
  - "At close the unpatched arm of 111-ab.sh is the phase head and the patched arm the base (reverse patch); the analyzer's reference label is base"

requirements-completed: [WX-05, WX-06, WX-07]

duration: 14min
completed: 2026-12-02
status: complete
---

# Phase QD-111 Plan 01: Instruments Summary

**The mutation, coverage, surface and bench bases of the five leaf-path core files are fixed at phase_base `fbfd6b9c`, with ADR-QD-167's static credit already in the scorer and the bench gate committed before the first timing.**

phase_base: fbfd6b9c6dfebe159bbb679bec1acacdd2ce891f

## Performance

- **Duration:** 14 min (03:48 to 04:02 local; Stryker 2 min 26 s)
- **Tasks:** 3, **Files created:** 8 (nothing under `packages/` touched)

## Base scores (Stryker, `stryker.config.mjs`, identical `--mutate` list at close)

| File | Score | Open | Ignored |
| ---- | ----- | ---- | ------- |
| `Walk.ts` | 95.73 | 15 | 30 |
| `Predicate.ts` | 100 | 0 | 26 |
| `LeafNeeds.ts` | 100 | 0 | 23 |
| `PortAccess.ts` | 100 | 0 | 31 |
| `Compare.ts` | 100 | 0 | 16 |

Overall 98.34, exit 0. `Walk.ts`'s 15 open mutants are the pre-existing survivors; the base record keys them by mutator, replacement
and mutated text so the close can tell a survivor from a shifted line.

## Base coverage (lines / branches)

`Walk.ts` 100 / 97.82, `Predicate.ts`, `LeafNeeds.ts`, `PortAccess.ts`, `Compare.ts` 100 / 100. Core total: lines 99.9, branches 98.69,
functions 99.79, statements 99.67 (floor 95).

## Base suites (all green at the base)

core 98 files / 3994 tests; devtools `Remedies` 80; `pnpm test:tstyche` 510 passed (2 skipped by design); `pnpm test:bdd` 570;
`pnpm typecheck` exit 0. Surface: 954 exports over 10 entry points of 9 packages. `LeafVerdict.test.ts` holds exactly 15 tests; counts of
the other six files read: LeafNeeds 25, UndeterminedDeny 146, LeafMatrix 5, LeafRowAgreement 7, FixtureJudgementLeaf 4, Predicate 123.

## A/A bench base

`111-ab.sh ... reports/111-bench-base 3 base noop` then `111-analyze.mjs reports/111-bench-base base noop`: 44 workloads, 0 slower,
geomean -1.73%, worst +8.2% (`wide`), last line **`# gate: pass`**. The analyzer's self-test prints `self-test: 4 passed`.

## Commits

- `c05b6916` docs(111-01): record the mutation base
- `45538c84` docs(111-01): record the coverage and surface bases and the base suites
- `3be80ccb` docs(111-01): fix the bench gate before any timing
- `3de324ff` docs(111-01): fix the bench gate and record the A/A base

## Deviations from Plan

**1. [Ordering] The bench gate has its own commit before the A/A run.** The orchestrator's note requires the gate to be committed
before any timing, A/A included, while the plan commits gate and A/A together. The scripts, the patch and the gate section were
committed first; the A/A section followed in the commit the plan names. Files and content are as the plan states.

**2. [Evidence text] The `111-ab.sh` invocation for plan 111-12 is written into the evidence** with its arm labels (unpatched arm = phase
head, patched arm = base by reverse patch, analyzer reference `base`), which the plan left to plan 111-12.

No code, package, config or bench file was edited. No Rule 1 to 4 deviations.

## Known Stubs

None.

## Threat Flags

None.

## Self-Check: PASSED

All eight files exist; the four commits are ancestors of HEAD; `git diff --stat fbfd6b9c..HEAD -- packages` is empty; every task's
automated verify and acceptance command passed; each commit carries exactly one `Co-Authored-By` trailer.
