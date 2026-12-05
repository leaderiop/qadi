---
phase: QD-121-model
plan: 14
subsystem: devtools-model
tags: [benchmarks, pre-registration, pair-index, accept-many, adr-measured-addendum, vitest-bench]

requires:
  - phase: QD-121-model
    provides: "plan 02's pre-registered workloads, criteria and reader (ddf7e0d8); plans 10 to 13's oracle, PairIndex, acceptMany and frame batching"
provides:
  - "packages/devtools/bench/Pairing.bench.ts and Backlog.bench.ts, producing exactly the nine pre-registered keys"
  - "five runs of each bench file with the host's load kept per run, and the reader's verdict (criteria.tsv)"
  - "ADR-QD-241's Measured addendum: B1 passes at 1.034 and B2 at 5.852 ms"
affects: [QD-121 plans 15 to 20, DVMOD-01 and DVMOD-02 verification]

requirements-completed: [DVMOD-01, DVMOD-02]

actuals:
  tokens: 14000
  tasks: 2
  commits: 2

plan_head_before: 8205c0913868d1df6bde6dbadae4afe541cbad45
plan_head_after: e6157edfd5e13a92ec9921f7d01f13bae5916776

tech-stack:
  added: []
  patterns:
    - "A bench file's setup states what it measures with an assert (the pool's size, the backlog's folded entries and its single publish), so a bench that measures the wrong thing fails instead of reporting a number"
    - "Run files are committed beside the load average taken before and after each run, so a verdict can be read against the host's condition"

key-files:
  created:
    - packages/devtools/bench/Pairing.bench.ts
    - packages/devtools/bench/Backlog.bench.ts
    - .planning/phases/QD-121-model/bench/ (pairing-1..5.json, backlog-1..5.json, their load files, criteria.tsv)
    - .planning/phases/QD-121-model/121-14-base.sha
  modified:
    - spec/decisions/241-the-dock-model-is-public-incremental-batched-through-an-injected-frame-bounded-and-counts-its-drops-by-stage.md
    - spec/README.md

key-decisions:
  - "Both pre-registered criteria are decided from five runs each, and both pass: B1 1.034 (at most 1.5), B2 5.852 ms (under 100 ms); the criteria and workloads are unedited since ddf7e0d8"
  - "The host was not quiet (one-minute load 26 to 70 from unrelated processes) and could not be made so; the load is recorded per run and the addendum says so, rather than waiting for a condition that did not arrive"

duration: 70 min
completed: 2026-12-05
status: complete
---

# Phase QD-121 Plan 14: Measured against the pre-registered criteria Summary

**B1 and B2 both pass: the `PairIndex` costs 1.250 us at N = 500 and 1.292 us at N = 5,000 (ratio 1.034, bound 1.5), and a 5,000-record backlog folds through `acceptMany` in 5.852 ms (bound 100 ms), decided by `scripts/bench/criteria.mjs` over five runs of each bench file and recorded in ADR-QD-241.**

## Performance

- **Duration:** about 70 min, most of it waiting out another working tree's mutation run and then taking the runs
- **Tasks:** 2
- **Files modified:** 2 spec documents, 2 new bench files, 28 run and verdict files

## The verdict

`node scripts/bench/criteria.mjs packages/devtools/bench/model.workloads packages/devtools/bench/model.criteria.json .planning/phases/QD-121-model/bench/*.json` exits 0:

| Criterion | Requirement | Statistic | Bound | Runs | Verdict |
| --------- | ----------- | --------- | ----- | ---- | ------- |
| B1 | DVMOD-01 | 1.034 | at most 1.5 | 5 | pass |
| B2 | DVMOD-02 | 5.852 ms | under 100 ms | 5 | pass |

Median of per-run minima: pair index 1.250 us (N = 500), 1.250 us (1000), 1.292 us (2000), 1.292 us (5000). The oracle's `pairedEntries`, recorded as the before: 646.9 us, 2.605 ms, 8.934 ms, 67.53 ms. Backlog: 5.852 ms. There is **no unmet DVMOD criterion** for the verifier.

Pre-registration held: `git diff 8205c0913 HEAD -- packages/devtools/bench/model.workloads packages/devtools/bench/model.criteria.json scripts/bench/criteria.mjs pnpm-lock.yaml` is empty, and so is the same diff against `ddf7e0d8` (the commit of plan 02, which predates every `packages/*/src` edit of the phase; the first one is `006027a2f`).

## Accomplishments

- `Pairing.bench.ts`: a ring of 2N entries, 10% of them the second environment's copy of the record before, built through the real `ingestMany`; the timed function adds one entry, evicts the oldest and reads the two touched families' rows. A throwaway probe confirmed the index holds exactly N entries across 3,000 steps, wrap included.
- The oracle's `pairedEntries` is measured over the same timelines at the same N as the recorded before.
- `Backlog.bench.ts`: 5,000 records (4,900 decisions on `allOf(hasRole, hasPermission)` with a trace, one in ten a Client copy, 100 obligation records each meeting its decision), shuffled by a seeded generator so every run folds the same input; setup asserts the fold keeps all 4,900 decisions with no orphan and publishes once.
- ADR-QD-241 Rev 1.1 holds the Measured addendum; `spec/README.md` Rev 1.569 extends CCR-QD-536's row.

## Task Commits

1. **Task 1: both bench files, run 1 through the reader** - `8106342c5` (feat)
2. **Task 2: runs 2 to 5, the verdict, the Measured addendum** - `e6157edfd` (docs)

**Plan metadata:** the docs commit that carries this SUMMARY, `STATE.md` and `ROADMAP.md`.

## Files Created/Modified

- `packages/devtools/bench/Pairing.bench.ts` - B1 and the oracle's before
- `packages/devtools/bench/Backlog.bench.ts` - B2
- `.planning/phases/QD-121-model/bench/` - ten run files, their `.load-before` and `.load-after` files and `criteria.tsv` (the `.log` files are gitignored)
- `spec/decisions/241-...md` - the Measured addendum, Rev 1.1
- `spec/README.md` - CCR-QD-536 row, Rev 1.569

## Decisions Made

- Five runs per file, above the minimum of three, interleaved pairing and backlog.
- The addendum states that the host was loaded instead of claiming a quiet machine, in the form ADR-QD-073's addendum uses ("a quiet-machine measurement ... which this addendum could not obtain"). The statistic is the median of per-run minima, which the pre-registration chose to absorb that, and both margins are wide (B2 is 17 times under its bound; B1 is 0.47 under its bound).

## Deviations from Plan

**1. [Rule 3 - Blocking] The tracer's verify greps a message the reader does not print**
- **Found during:** Task 1
- **Issue:** the plan's `<verify>` looks for `need at least 3` in the reader's output, but the reader's refusal reads `... is in 1 runs; at least 3 are required`. The refusal is the right one (exit 2, run count); only the grep text was wrong.
- **Fix:** checked the refusal by reading it (exit 2, run count), and left the reader unchanged. No file was edited for this.

**2. [Rule 1 - Bug] The first backlog bench targeted decisions it did not hold**
- **Found during:** Task 1, when the bench's own setup assert failed on its first run
- **Issue:** obligation records were addressed to every 50th decision up to index 4,950, two past the 4,900 decisions, so two stayed orphans and the fold held 4,902 entries.
- **Fix:** obligations address every 49th decision (0 to 4,851), each on that decision's own evaluation and environment; the setup asserts every entry is a `TimelineDecision`.
- **Files modified:** `packages/devtools/bench/Backlog.bench.ts`
- **Committed in:** `8106342c5`

**3. [Condition] A run set aside and a pass redone, both before any verdict**
- A first pairing run overlapped a mutation run in the sibling website working tree (load above 40) and was moved aside unread; the executor then waited for that run to end. An aborted first pass, whose backlog run failed the setup assert of deviation 2, was deleted unread and redone with the corrected bench. No run was dropped after it was read, and all ten runs now counted are in the ADR's list.

**Total deviations:** 2 auto-fixed (1 blocking, 1 bug), 1 recorded condition. **Impact:** none on scope or on the pre-registration.

## Issues Encountered

The host stayed busy for the whole measurement: other processes, not started here, kept the one-minute load average between 26 and 70 (12 cores). Waiting did not help, so the five runs were taken as they were and the load is kept beside each run. A quiet-machine re-measurement would need a host the executor does not control; nothing in the numbers suggests it would move a verdict.

## User Setup Required

None - no external service configuration required.

## Known Stubs

None.

## Threat Flags

None. T-121-22 is mitigated: every run taken is passed to the reader, and the workloads, criteria and reader are unedited. T-121-SC: nothing installed, `pnpm-lock.yaml` unchanged.

## Verification

`pnpm typecheck` and `pnpm lint` (777 files clean in house style) pass; `node scripts/bench/criteria.mjs --self-test` (11 cases), `node scripts/spec-revise.mjs --check` and `bash spec/scripts/verify-traceability.sh --strict` (21 pass, 0 fail, 0 skip) pass. No bench run was added to `pnpm check`.

## Next Phase Readiness

Ready for plan 15. DVMOD-01 and DVMOD-02 carry their measured evidence; the verifier needs no miss raised.

## Self-Check: PASSED

- `packages/devtools/bench/Pairing.bench.ts`, `Backlog.bench.ts`, ten run files and `criteria.tsv` exist.
- Commits `8106342c5` and `e6157edfd` are ancestors of HEAD; `git rev-list --count` from the plan's base is 2.
- The ADR's Measured section names both verdicts and `node v26.13.0`.
