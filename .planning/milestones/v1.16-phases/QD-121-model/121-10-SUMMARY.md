---
phase: QD-121-model
plan: 10
subsystem: devtools-tests
tags: [devtools, oracle, property-test, fast-check, pairing, timeline]

requires:
  - phase: QD-121-model
    provides: "ADR-QD-241 (plan 02) and the effect-ui counts (plan 09); the dock model's store as it stands before plans 11 to 13"
provides:
  - "packages/devtools/test/oracle/Pairing.oracle.ts: the pre-phase pairedEntries, pairsOf, groupByEvaluation and roleOf, verbatim, under an oracle prefix"
  - "packages/devtools/test/oracle/Timeline.oracle.ts: the pre-phase ingest, ingestAll, insert and bound with their private helpers, verbatim, under an oracle prefix"
  - "packages/devtools/test/oracle/records.arbitrary.ts: the generated scenario (record sequence, replayed prefix, optional resize) and operationsOf"
  - "packages/devtools/test/model/PairingOracle.property.test.ts: the fixed-sequence case and the generative property plans 11 to 13 extend"
affects: [QD-121 plans 11 to 13, 14, 20]

requirements-completed: []

actuals:
  tokens: 3900
  tasks: 2
  commits: 2

plan_head_before: dbc8c6ce8202be06b1babca4d92026257049886f
plan_head_after: 11978762d5d42af1f3172d5e4303353a91168ff3

tech-stack:
  added: []
  patterns:
    - "An oracle is the old code copied under a prefix into test scope, importing from src only types, the entry classes and helpers no later plan changes"

key-files:
  created:
    - packages/devtools/test/oracle/Pairing.oracle.ts
    - packages/devtools/test/oracle/Timeline.oracle.ts
    - packages/devtools/test/oracle/records.arbitrary.ts
    - packages/devtools/test/model/PairingOracle.property.test.ts
    - .planning/phases/QD-121-model/121-10-base.sha
  modified: []

key-decisions:
  - "The property compares after every operation, not once per run, so a divergence is reported at the record that caused it and the comparison count is 19,224 for 1000 runs"

duration: 14 min
completed: 2026-12-05
status: complete
---

# Phase QD-121 Plan 10: The differential oracle Summary

**Today's quadratic `pairedEntries` and `ingest`/`insert`/`bound` are copied verbatim into `packages/devtools/test/oracle/`, and a fast-check property proves a `TimelineStore` fed record by record deep-equals them: 1000 runs, 19,224 comparisons, all passing against the unchanged store.**

## Run and comparison count (the numbers the plan asks for)

`PairingOracle property: 1000 runs, 19224 comparisons`, printed once by the test's own report. A comparison is one `assert.deepStrictEqual`: after every operation (a record fed or a resize) the store's `getSnapshot()` is compared with the oracle's timeline, and `pairedEntries(getSnapshot())` with `oraclePairedEntries(oracle)`, which is two per operation. `numRuns` is 1000 (the plan's floor is 500). The fixed-sequence case adds two more comparisons.

Coverage of the generator, measured once with a throwaway counter over the same 1000 scenarios (not kept in the repo): evictions in 418 runs, an orphan obligation retained in 681, a decision with its obligations joined in 222, an evaluation paired across entries in 492, a disagreeing pair in 412, a duplicate slot rejected in 843 and a resize that changed the capacity in 755.

## Tasks and commits

| Task | Commit | What |
| ---- | ------ | ---- |
| 1 (tracer) | `6642bcec` | `Pairing.oracle.ts`, `Timeline.oracle.ts`, and one fixed sequence: ten records, an evaluation across two environments, one repeated slot, one orphan, capacity 6 with evictions. The case asserts it reaches an orphan and a disagreeing pair before it compares. |
| 2 | `11978762` | `records.arbitrary.ts` and the generative property: arrival order against time order, duplicate slots, a replayed prefix, capacities 1 to 12, orphan obligations (`o1`, `o2` never have a decision), three environments, and a `resize` part way. |

The tracer gate passed: the fixed sequence ran green end to end before Task 2 started.

## What the oracle imports from src

Only types (`PairedEntry`, `PairRole`, `Timeline`, `TimelineEntry`, `DecisionRecord` and the other record types), the two entry classes (`TimelineDecision`, `TimelineOrphan`), `verdictOf` and `sameElements`. It imports none of `pairedEntries`, `pairsOf`, `ingest`, `ingestAll`, `insert` or `bound`. The property test imports `emptyTimeline`, `makeTimelineStore` and the new-side `pairedEntries`, which is what it tests. If a later plan changes `verdictOf`, `sameElements` or an entry class, it copies the old one into the oracle first (the plan's flagged assumption).

## Expectation changes

None. No existing test was edited and no file under `packages/devtools/src` changed (`git diff` against `121-10-base.sha` and `git status` for that path print nothing; `pnpm-lock.yaml` is unchanged).

## Verification

- `pnpm vitest run --project devtools` exits 0; `pnpm typecheck` exits 0; `pnpm lint` exits 0 (house-style: 769 files clean). The lint output carries warnings from the untracked `.codex/` hooks and `packages/core/test/ResourceWire.test.ts`, none from files of this plan.
- Both acceptance greps for Task 1 print 0 and nothing; the Task 2 criteria hold (`numRuns` is 1000, counts above).
- No public export changed, so `pnpm spec:api` and `pnpm spec:package` were not run.

## Deviations from Plan

None - plan executed exactly as written.

## Known Stubs

None.

## Threat Flags

None. T-121-17: the oracle files import none of the changing functions and their header forbids editing them to match new code. T-121-SC: nothing installed.

## Next Phase Readiness

Plan 11 can proceed. DVMOD-01 stays open in REQUIREMENTS.md because plans 11, 14 and 20 still declare it; this property is one of its observable truths. Plans 11 to 13 extend `PairingOracle.property.test.ts` with `paired()` and `acceptMany` against the same oracle (`oracleIngestAll` is the per-record reduce a bulk insert is compared with).

## Self-Check: PASSED

- The four created files and `121-10-base.sha` exist.
- Commits `6642bcec` and `11978762` are ancestors of HEAD.
