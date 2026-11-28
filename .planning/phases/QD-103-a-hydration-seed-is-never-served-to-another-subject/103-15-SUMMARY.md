---
phase: QD-103-a-hydration-seed-is-never-served-to-another-subject
plan: 15
subsystem: spec
tags: [gap-closure, docs, spec, scans, merge-gate, seed]
status: complete

requires:
  - phase: QD-103
    provides: plans 103-10 to 103-14 (the gap base, the literal rule, SubjectAtom.ts, the mutation close, the spec and docs)
provides:
  - the CCR-QD-496 row complete for the gap, ADR-QD-217 at 1.4 with the gap's measured note, the ADR's trace row naming SubjectAtom.ts and its test
  - 103-GAP-CLOSE.md: the gap's scans, 16-row edge tally and merge gate run
  - pnpm check:pr exits 0 at the gap close

affects: []

requirements-completed: [SEED-02, AX-01, AX-04, AX-05, AX-08]

estimate:
  tokens: 90000
  raw_tokens: 90000
  tasks: 3
  confidence: low
actuals:
  tokens: 14000
  tasks: 3
  commits: 3
plan_head_before: 966ed12f
plan_head_after: 8ee7e8bed92ab5ab33198decd31475a9e39c007c
commits: 3

key-files:
  created:
    - .planning/phases/QD-103-a-hydration-seed-is-never-served-to-another-subject/103-GAP-CLOSE.md
  modified:
    - spec/README.md
    - spec/decisions/217-a-seed-is-read-only-by-its-own-subject.md
    - spec/traceability.md

key-decisions:
  - "The first check:pr run failed on a 30 s timeout in an untouched pglite test under a load average of 68; it passes alone in 3.7 s, nothing was edited, and the rerun is green."

duration: 25min
completed: 2026-11-28
---

# Phase 103 Plan 15: The gap's close Summary

**The CCR row, ADR-QD-217 and its trace record the literal rule and the gap's scores; the gap's scans are clean; `pnpm check:pr` exits 0 at the gap close.**

## Accomplishments

- `spec/README.md` (Rev 1.435), CCR-QD-496 row: nothing dropped; it now names the owner's decision "Make it literal" (2026-11-28) withdrawing the narrowing,
  the one flipped row (title and last assertion, from `strictEqual(... seedForX)` to `isUndefined(...)`), every revision moved
  (ADR-QD-217 1.4, ADR-QD-199 1.1, `19-hydration.md` 1.35, `09-react.md` 3.26, `invariants.md` 1.244, `traceability.md` 1.351, README 1.435), the new
  `SubjectAtom.ts` and `SubjectAtom.test.ts`, `QadiAtoms.ts` and `RegistryOwner.ts` (comments), `stryker.react.mjs`, the changeset and the website restated, the
  checkpoint outcome (not triggered: no other expectation moved), and the gap's mutation scores. The row names no plan id.
- ADR-QD-217 (1.3 to 1.4): a measured note, "Measured 2026-11-28, the gap (CCR-QD-496)": `SeededQuestion.ts` 93.55 (a tie with the phase close), `QadiAtoms.ts` 100 against 89.47,
  and the floor of `SeedStanding.ts` and `SubjectAtom.ts` together (74 killed, 0 timeout, 0 survived, 0 no coverage, 25 ignored), the invocation named, and that `SubjectAtom.ts` joined
  `stryker.react.mjs`. No removed line other than the Revision and Change History rows.
- `traceability.md` (1.350 to 1.351): the ADR-QD-217 row names `packages/react/src/SubjectAtom.ts` and `packages/react/test/SubjectAtom.test.ts`.
- `103-GAP-CLOSE.md`: the structural scan (191 added source lines; 14 constructs; 8 `\bas\b` hits all namespace imports or comments, 2 `any` hits both comments), the expectation scan
  (12 removed test lines, each read against the approved list: nothing outside it), the budget, lockfile and surface `--stat` (empty), the five changed source paths, the AX-08 scan
  (661 added lines, no hit), commit order, no remote contains HEAD, the 16-row edge tally (15 answered, 1 flagged: the residual in plan 103-12), the mutation table, and the gate.
- Gate: `pnpm check:pr < /dev/null`, `GATE_EXIT=0`, 18 of 19 steps (`pnpm mutation` skipped), 312 files and 7722 tests, coverage 99.69% statements, `react/src` 99.57%, `core/src` 99.66%,
  BDD 570, example 43, tstyche 83 files in both passes.

## Owner-approved expectation flip (recorded from plan 103-11)

The owner's words, 2026-11-28: **"Make it literal"**. In `SeededQuestion.test.ts` the row "a subject change made and undone while nothing reads the question ... spends the seed" now asserts
`assert.isUndefined(decisionIn(registry, q))` where it asserted the seed. This plan moved no test expectation; the expectation scan found only that flip, the helper and import lines of
plans 103-12 and 103-13, and comment lines.

## Deviations from Plan

**1. [Process] The first `check:pr` run failed on an unrelated timeout and was rerun unchanged.** At step 5 (`pnpm coverage`), `packages/predicate-sql/test/EngineAgreement.test.ts`
"policies with a deny row that cannot be established agree with evaluate" hit its 30 s limit, with a load average of 68 on the machine (an unrelated `rustc` build, the Spotlight indexer).
The gap does not touch `packages/predicate-sql`; the file passed alone in 3.7 s; no test, budget or gate was edited; the second run is green. Both runs are in `103-GAP-CLOSE.md`.

**2. [Plan criterion unsatisfiable as written] Task 1's third acceptance grep.** `git diff <commit>^..<commit> -- spec | grep '^+' | grep -cE "...SEED-0|AX-0..."` prints 2, not 0. The CCR-QD-496
row is one line whose requirements column already reads `SEED-01, ... AX-02, AX-03`, and the README's Change History cell is one line carrying older ids, so each edit re-adds them
as unchanged text on a changed line. Dropping them would drop what the row records, which the plan forbids. A word diff (`git diff --word-diff=porcelain -- spec`, added words only) finds
no decision, requirement, plan or phase id. No new id was written.

## Task Commits

1. Task 1: `873620fb` docs(103-15): the CCR row and the ADR record the gap's close
2. Task 2: `ee317a11` docs(103-15): the gap close scans
3. Task 3: `8ee7e8be` docs(103-15): the merge gate passes at the gap close

## Auth gates

None.

## Known Stubs

None.

## Threat Flags

None. Records and verification only; nothing pushed, released, published or merged.

## Self-Check: PASSED

- `103-GAP-CLOSE.md` exists with 16 `| GAP-` rows; `873620fb`, `ee317a11` and `8ee7e8be` are ancestors of HEAD.
- `git status --porcelain -- packages spec scripts .changeset apps` is empty; only `.planning/config.json` and `.planning/state.json` remain dirty, never staged.
