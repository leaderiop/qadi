---
phase: QD-121-model
plan: 02
subsystem: spec
tags: [spec, adr, benchmarks, pre-registration, bench-reader, definition-of-done]

requires:
  - phase: QD-121-model
    provides: "plan 01's id ledger: ADR-QD-241 (adr-model), CCR-QD-536 (ccr-adrs), CCR-QD-537 (ccr-dod)"
provides:
  - "ADR-QD-241: the dock model decision with B1 and B2 pre-registered before any model code"
  - "packages/devtools/bench/model.workloads and model.criteria.json, committed before any packages/*/src edit"
  - "scripts/bench/criteria.mjs, a single-arm reader of vitest bench JSON, its self-test as definition-of-done step 30"
  - "dated amendment notes and revision bumps on ADR-QD-099, 173, 185, 191, 193, 222 and 237"
affects: [QD-121 plans 03 to 20]

requirements-completed: [DVMOD-01, DVMOD-02, DVMOD-03, DVMOD-04, DVMOD-07, DVMOD-08, DVDATA-07]

actuals:
  tokens: 30000
  tasks: 3
  commits: 3

plan_head_before: 168319125bec29bc72126fc4a0864762f181f5ae
plan_head_after: d89c2e86bf04a334ed288299747ca5ec7885f499

tech-stack:
  added: []
  patterns:
    - "Benchmark workloads and criteria are committed data, decided by a reader from run files, before any code under test"
    - "A reader's self-test joins pnpm check as the last step so no step renumbers (the analyze.mjs precedent)"

key-files:
  created:
    - packages/devtools/bench/model.workloads
    - packages/devtools/bench/model.criteria.json
    - scripts/bench/criteria.mjs
    - spec/decisions/241-the-dock-model-is-public-incremental-batched-through-an-injected-frame-bounded-and-counts-its-drops-by-stage.md
    - .planning/phases/QD-121-model/121-02-base.sha
  modified:
    - packages/devtools/vitest.config.ts
    - scripts/bench/analyze.mjs
    - package.json
    - spec/process/definitions-of-done.md
    - spec/decisions/index.yaml
    - spec/decisions/099-entry-points-are-a-closed-list.md
    - spec/decisions/173-the-devtools-headless-interface-is-its-feeds.md
    - spec/decisions/185-the-dock-models-computed-stores-are-derived-stores.md
    - spec/decisions/191-a-timeline-store-owns-its-capacity.md
    - spec/decisions/193-the-highlight-lens-is-a-headless-session-the-dock-model-owns.md
    - spec/decisions/222-the-gates-feed-alone-owns-what-has-been-asked.md
    - spec/decisions/237-the-devtools-source-is-fetch-based-states-its-connection-and-counts-its-gaps.md
    - spec/traceability.md
    - spec/README.md
    - spec/roadmap.md
    - README.md

key-decisions:
  - "The two benchmarks are fixed as data and in the ADR before any model code: B1 ratio at most 1.5 from N = 500 to N = 5000, B2 under 100 ms, both by the median of per-run minima over at least 3 runs, a miss recorded as a miss"
  - "The reader takes its criteria from the committed JSON, never from arguments, and reads each workload from every run that holds it, since pairing and backlog are separate bench files"
  - "The interval bound constants are named MIN_INTERVAL_MILLIS and MAX_INTERVAL_MILLIS, and the ledger stages serverQueue, disconnectGap, clientRing and backgrounded (the names later plans use)"

duration: 20 min
completed: 2026-12-05
status: complete
---

# Phase QD-121 Plan 02: Spec first, benchmarks pre-registered Summary

**ADR-QD-241 records the dock model decision (incremental `PairIndex` pairing, `acceptMany`, injected-frame batching, `bounds`, a four-stage drop ledger, a public model, a bounded cadence) with B1 and B2 pre-registered, `model.workloads` and `model.criteria.json` committed before any `src` edit, and `scripts/bench/criteria.mjs` deciding them from bench JSON with its self-test as step 30 of `pnpm check`.**

## The pre-registration commit

`model.workloads` and `model.criteria.json` are committed in **`ddf7e0d8`**, the first commit of the phase's model work. No file under `packages/*/src` has changed since the plan's base `168319125bec`, so plan 14 can cite this hash to show the criteria predate the model code. Plan 14 may not edit either file.

- B1 (DVMOD-01): `one decision into a full store :: pair index, N = 5000` over `... N = 500`, at most 1.5.
- B2 (DVMOD-02): `a 5,000-record backlog :: acceptMany into an empty store`, strictly under 100 ms.
- The four `the oracle's pairing, before :: pairedEntries, N = ...` rows are the recorded "before" and gate nothing.

## Tasks and commits

| Task | Commit | What |
| ---- | ------ | ---- |
| 1 | `ddf7e0d8` | `bench/model.workloads`, `bench/model.criteria.json`, devtools `benchmark.include`, `scripts/bench/criteria.mjs` (11 self-test cases), `analyze.mjs` exports `readRun` and dispatches only as the entry point |
| 2 | `aa135f3d` | ADR-QD-241; dated notes and bumps on ADR-QD-099 (1.5), 173 (1.6), 185 (1.11), 191 (1.2), 193 (1.12), 222 (1.2), 237 (1.1); index, traceability row, CCR-QD-536 row extended |
| 3 | `d89c2e86` | `bench:criteria:self-test` as the last `check` step, DoD row 30 and paragraph, CCR-QD-537 row, README gate count, roadmap |

Revisions: `spec/traceability.md` 1.455, `spec/README.md` 1.562, `spec/process/definitions-of-done.md` 1.29, `spec/roadmap.md` 1.38.

## Expectation changes

None. This plan edits no test and no `packages/*/src`. `analyze.mjs`'s `--self-test` (25 cases) and CLI behaviour are unchanged; its bottom-of-file dispatch is now guarded by the entry-point check.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] The README and roadmap gate counts**
- **Found during:** Task 3
- **Issue:** `node scripts/check-dod-table.mjs` check 4 failed after row 30: README.md says "all twenty-nine gates" and `pnpm check` runs 30. `spec/roadmap.md` states the same count in prose and lists the steps its table omits.
- **Fix:** README.md reads "all thirty gates"; `spec/roadmap.md` says thirty and names step 30 beside steps 28 and 29, bumped with `scripts/spec-revise.mjs`. Both are listed in the CCR-QD-537 row.
- **Files modified:** `README.md`, `spec/roadmap.md`
- **Verification:** `node scripts/check-dod-table.mjs` prints "30 step(s) match pnpm check".
- **Committed in:** `d89c2e86`

**Judgement calls recorded for later plans:**

- **No decision ids in the ADR text** (as plan 01): each point cites what it decides. ADR-QD-241 cites BEH-QD-923 to BEH-QD-932 and INV-QD-475 as reserved and unwritten, which no gate checks for existence.
- **The reader decides every named workload's run count, oracle rows included.** A named key found in fewer than 3 runs is refused (exit 2), so plan 14's pairing bench files must produce all eight pairing keys (pair-index and oracle) in each run and its backlog file the one. `readRun` refuses a run of more than one bench file, so the two bench files are separate runs and the reader reads each key from every run that holds it.
- **Reader files.** `criteria.mjs` takes `<workloads> <criteria> <run.json>...`; plan 14 passes the three-plus pairing runs and the three-plus backlog runs together.
- **`121-02-base.sha` is a working file** for the plan's acceptance diffs, committed with this SUMMARY.
- **The model ADR's "Measured" heading is empty** by design ("Not yet measured"); plan 14 replaces its body only.

**Total deviations:** 1 auto-fixed (1 blocking). **Impact:** none on scope; two prose counts brought in step with the gate.

## Verification

All pass at `d89c2e86`: `node scripts/bench/criteria.mjs --self-test` (11), `node scripts/bench/analyze.mjs --self-test` (25), `node scripts/check-dod-table.mjs` (30 steps, 225 references), `node scripts/spec-revise.mjs --check`, `bash spec/scripts/verify-traceability.sh --strict` (21 pass, 0 fail, 0 skip), `node scripts/check-house-style.mjs` (756 files clean), `node scripts/check-doc-examples.mjs` (126 blocks), `node scripts/check-api-surface.mjs` (1064 exports), and `pnpm vitest run --project devtools`, which also proves the devtools config loads with `benchmark.include`. `git diff --name-only <base> -- 'packages/*/src' pnpm-lock.yaml` and `git status --porcelain -- 'packages/*/src'` print nothing. `pnpm check` and `pnpm check:pr` were not run (plan 20 runs `check:pr`); `check:pr` derives from `check`, and the new step is not the mutation step it removes.

## Known Stubs

None. The ADR's "Measured" heading reads "Not yet measured" on purpose; plan 14 fills it.

## Threat Flags

None. T-121-03 is mitigated by committing the criteria before any model code and copying the workload keys verbatim into the ADR; T-121-04 by the reader's refusals, each pinned by a self-test case; T-121-SC by installing nothing (no `pnpm-lock.yaml` or dependency change).

## Self-Check: PASSED

- `packages/devtools/bench/model.workloads` (9 lines), `model.criteria.json` (2 criteria), `scripts/bench/criteria.mjs` and the ADR-QD-241 file exist.
- Commits `ddf7e0d8`, `aa135f3d` and `d89c2e86` are ancestors of HEAD; `git rev-list --count` from the base is 3.
- Every line of `model.workloads` is in the ADR verbatim; each of the seven amended ADRs names ADR-QD-241; `package.json`'s `check` ends with `pnpm bench:criteria:self-test`; DoD row 30 matches.
