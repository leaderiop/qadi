---
phase: QD-95-the-configure-prologue-owns-the-held-input
plan: 07
subsystem: testing
tags: [phase-check, earlier-phase-ledger, computed-rows, scratch-copies]

requires:
  - phase: QD-95-the-configure-prologue-owns-the-held-input
    provides: the subject table of 95-01-PLAN.md, 95-mutation-base.json (phase_base), 95-check.mjs scratch modes (plans 03 to 06)
provides:
  - 95-earlier-checks.mjs, Phase 94's earlier-phase ledger extended to Phase 94's own runs and to ten computed rows keyed on this phase's exact commit subjects (90 runs, self-test 90 passed)
affects: [QD-95 plans 08, 20]

phase_base: e32704f0c6380aeeebbed7c64d544abfadeacce1
plan_head_before: 5c7f2eb94a0080e647f41a9581d4f75ed78ae90b
plan_head_after: ef4cfc3f1636f9af396240f8f9e38d4425d0f731
commits: 1
phase_check_commit: ef4cfc3f

actuals:
  tokens: 30400
  tasks: 2
  commits: 1

tech-stack:
  added: []
  patterns: ["a ledger measured on a clone at phase_base, each moved row computed from which exact commit subjects exist", "reason tokens <n>, <sha>, <date> and <text> with a multiset count check", "scratch copies of each earlier phase made and removed by the run"]

key-files:
  created:
    - .planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-earlier-checks.mjs
  modified: []

key-decisions:
  - "a ledger row is never widened to accept a moved run: the ten rows this phase moves are computed from the exact subjects of the plan 01 table, read byte for byte when the script starts"
  - "the reasons comparison counts each reason as well as matching it, so a reason printed twice that the row holds once is a finding"
  - "Phase 94's five tree-reading modes and three self-tests are kept (all exit 0 at the base); its history, clone and build modes are dropped with Phase 94's own reason"

requirements: [WX-01]
requirements-completed: []

duration: long, across one context compaction
completed: 2026-11-27
status: complete
---

# Phase 95 Plan 07: The earlier-phase checks Summary

**`95-earlier-checks.mjs` re-runs 90 earlier-phase runs (Phases 85 to 94) from scratch copies and judges each against a ledger measured at `phase_base`, with ten rows computed from which of this phase's exact commit subjects exist.**

## Accomplishments

- Ported `94-earlier-checks.mjs` and added Phase 94 as a repository-shaped copy (`P94_COPIED`, twelve files, prefix `QD-94-`): its five tree-reading modes (`foreign-held`, `shape`, `comments`, `stryker`, `records`) and its three `--self-test`s (596, 190, 86 passed). Each was confirmed on a clone of the base to exit 0 from its copy. 90 runs in all.
- Dropped runs, named in the header with Phase 94's reason: `94-check.mjs` `base`, `commit`, `unchanged`, `trailers`, `stray`, `scan-ids`, `scan-forbidden`, `changesets`, `rows`, `records --close`, `circular`, `fold`, `barrel`, `evidence`, `close`, plus every run `94-earlier-checks.mjs` already dropped.
- Computed rows, each keyed on the exact subject copied from the plan 01 table:
  - `87-check.mjs prologue-shape`: exit 0 at the base; exit 1 with the two `makeConfigure never calls held(` and `hold(` reasons once `refactor(95-12)` exists.
  - `87`, `88`, `90` (plain and `--all-applied`) and `91` (plain and `--all-applied`) pinned checks: the base set plus `ExternalStore.tst.ts: differs from its base text at line <n>` once `refactor(95-11)` exists, and, for all but 87, `ConfigurePrologue.test.ts` once `refactor(95-12)` exists.
  - `92-check.mjs gatesfeed-body-held`: the body reason at `refactor(95-12)`, the `./ExternalStore.ts` import reason at `refactor(95-14)`, the new `effect/Result` import reason at `refactor(95-15)`.
  - `93-check.mjs records`: already exit 1 at the base (three documents gained twice); gains this phase's entry for the index and the matrix at `docs(95-17): record the configure prologue decision` and for the invariants at `docs(95-18)`.
  - `94-check.mjs records`: exit 0 at the base; the moved lines for the decision, the six dated notes (`docs(95-17): note the decisions the prologue move amends`) and the behaviours commit (four behaviours, two invariants, nine amended banners).
  - `test(95-09)` moves no row (confirmed by probe) but stays a key so a duplicate commit is still found.
- Validated three ways: `--self-test` 90 passed; a real run on the repository exits 0 ("90 runs, all match their rows"); and on a scratch clone with planted commits carrying the exact subjects, the script exited 0 at the base and after each of the first six plan commits judged by that state's own ledger.
- Against Phase 94's ledger at its own base only three things differ: the two `ForeignRows` commit lines of the 91 rows now carry real hashes (`852d3e60a7`, `ec39a859f1`), the 85 line number, and Phase 94's eight new rows.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 2 - Missing critical functionality] Added `<date>` and `<text>` tokens and a multiset count to the judge**
- **Found during:** probing the planted commits
- **Issue:** the records rows print a note date and the first ninety characters of a line a later commit chooses; a set comparison also could not tell one reason printed twice from once.
- **Fix:** `sameReason` matches `<date>` (ten characters) and `<text>` (any tail); `judgeLedger` reports `expected N reasons, got M` when the sets match but the count does not. Both are covered by self-test cases in both directions.
- **Files modified:** `95-earlier-checks.mjs`
- **Commit:** ef4cfc3f

**2. [Rule 1 - Bug] Dropped a leftover `judgeReviewSubjects` call from the 94 script's `run`**
- **Found during:** the first clone run (ReferenceError)
- **Fix:** `run` calls only `judgeSubjects`.
- **Commit:** ef4cfc3f

## Risks and assumptions

- The probe run with all eight subjects planted made `87-check.mjs records` exit 1 ("BEH-QD-636 names no test file in a Pinned by paragraph"). The cause was the probe's own banner text standing in front of the real Pinned by paragraph, so it is not ledgered; the real behaviours commit must keep each record's Pinned by paragraph. Plan 08's rehearsal and plan 20's reconcile will confirm.
- Dates: the note and banner dates are read as `<date>`, so only their shape is checked here; the same-day rule is Phase 93's and 94's own.
- Moves that the real commits cause beyond the probes (for example the `feeds-supply-only-engine` count of `makeConfigure(` calls, or the pinned-by lists of 85, 87 and 88 `records`) are left to plan 08's rehearsal and plan 20's reconciliation, which add a subject key and a computed row by a reviewed edit; no row was widened.
- The pinned checks depend on the earlier bases staying in the repository (the local `arch-wave-16` branch).

## Known Stubs

None.

## Threat Flags

None.

## Self-Check: PASSED

- `95-earlier-checks.mjs` exists; commit `ef4cfc3f` is an ancestor of HEAD with exactly that one file and the single trailer; `95-check.mjs commit` accepted its subject and path.
- `scratch-clean --check` passes and no `.stryker-tmp` or stray file remains.
