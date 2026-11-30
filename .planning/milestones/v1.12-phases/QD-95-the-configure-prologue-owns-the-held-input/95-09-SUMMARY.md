---
phase: QD-95-the-configure-prologue-owns-the-held-input
plan: 09
subsystem: testing
tags: [base-pins, characterisation, configure, gates-feed, failure-memo]

requires:
  - phase: QD-95-the-configure-prologue-owns-the-held-input
    provides: the phase checks and the earlier-phase ledger (plans 01 to 08)
provides:
  - ConfigureHeld.characterisation.test.ts, CH1 to CH6, green on the unchanged source
  - GatesFeed.failures.test.ts, GF1 to GF8 over a literal Record of two sources and one of four cases, green on the unchanged source
  - the base-pins commit's proof block (9 steps at exit 0) and its madge verdict (244 files, no cycle)
affects: [QD-95 plans 10 to 20]

phase_base: e32704f0c6380aeeebbed7c64d544abfadeacce1
plan_head_before: 28d8aaa34a22301cbd538a89403ecd0beeffb693
plan_head_after: ac1ad10d4ef62bf682189c62e71d26efc943b010
commits: 2

actuals:
  tokens: 15000
  tasks: 3
  commits: 2

tech-stack:
  added: []
  patterns: ["a base pin drives a feed only through its public builder and configure, so it holds across any move of the prologue", "a failure-memo table as a literal Record over sources and cases, one runner, one it.effect per row"]

key-files:
  created:
    - packages/devtools/test/model/ConfigureHeld.characterisation.test.ts
    - packages/devtools/test/model/GatesFeed.failures.test.ts
    - .planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-COMMITS.md
  modified:
    - .planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-RED-EVIDENCE.md

key-decisions:
  - "each first read of a failing source is the build's configure (the source fails before the feed is built), the second read is the other call site, so no row needs a silent-fail switch the registry double does not have"
  - "the sameTwice case asserts the two thrown values' stacks differ, so a memo that compared reasons instead of keys would turn the row red"

requirements: [CPRO-01, CPRO-04, WX-06]
requirements-completed: []

duration: 25 min
completed: 2026-11-28
status: complete
---

# Phase 95 Plan 09: The base pins Summary

**Fourteen rows pin, through the feeds' public builders and on the unchanged source, what a nested or a closed configure leaves each feed holding and when the gates feed keeps a source's previous failure; both files are committed alone and held byte-identical from that commit on.**

## Accomplishments

### Task 1 (tracer): `ConfigureHeld.characterisation.test.ts`, six rows, green on the first run

Titles (each opens with its id):

1. `CH1 a configure nested in the diagnostics feed's Starting notification leaves the feed holding the inner options`
2. `CH2 a configure nested in the gates feed's published snapshot leaves the cadence reading the inner thunk and the inner inputs reading nothing`
3. `CH3 a configure nested in the timeline's capacity change leaves a restart replaying the inner source and the inner inputs starting no read`
4. `CH4 a configure after the timeline feed's scope closed does not throw, reads nothing and publishes nothing, a refused capacity included`
5. `CH5 a configure after the diagnostics feed's scope closed does not throw, polls nothing and publishes nothing, options and undefined alike`
6. `CH6 a configure after the gates feed's scope closed does not throw, reads nothing and publishes nothing, a registry that throws included`

Each after-close row configures with input that would reach host code if the closed guard were gone: CH4 a capacity of -1 (the normaliser throws) and then a source of its own; CH6 a registry whose `instances()` throws and a new thunk (the publish would read both and state `Failed`); CH5 options with a throwing collector and then `undefined`, after a poll that reached `Live`, so the guard-less `undefined` would publish `Off`. The nested rows read the held inputs back through what a host can see: the collector, thunk and source call counts, a restart, and an equal configure that must read nothing.

### Task 2: `GatesFeed.failures.test.ts`, eight rows over `SOURCES: Record<Source, SourceFixture>` and `CASES: Record<Case, CaseSteps>`

1. `GF1 a registry that throws one failure from two call sites keeps its first Failed and notifies nothing`
2. `GF2 a registry that throws a different message builds a new Failed and notifies once`
3. `GF3 a registry that fails, answers, then fails the same way again builds a new Failed and notifies`
4. `GF4 a registry whose thrown error cannot say its name does not throw and keeps its first Failed`
5. `GF5` to `GF8`: the same four for the questions thunk (`a questions thunk that ...`).

The first read of each source is the build's configure (the source fails before the feed exists); the second is the registry's own notification (`failReads`) or a cadence tick. `Failed` identity is asserted with `assert.strictEqual`/`notStrictEqual`, the new reason with `assert.include`, notifications through `heardOn`. CPRO-04's "empty" and "encoding" edges are covered by the cases that start from a working source (`clearedBetween`) and by `unreadableKey`.

### Task 3: the commit, its proof and the evidence

- `97d00cbb` `test(95-09): pin what each feed holds after a nested or a closed configure, and each gates source's kept failure`, exactly the two files, one trailer.
- `ac1ad10d` `docs(95-09): record the base pins' proof`, exactly `95-COMMITS.md` (born) and `95-RED-EVIDENCE.md` (`## Plan 09` above the madge line).

Proof block for `97d00cbb` (all nine steps exit 0): typecheck, build, house-style (653 files clean), vitest (2106 passed), tstyche (65 passed), api-surface (943 exports), surface-snapshot and surface-compare (equal, 948 exports over 10 entries), circular (244 files, no cycle, from a clone of its own sha).

Checks after both commits: `commit` (both subjects, exact paths), `net-held` (136 files byte-identical), `base-pins-held`, `scan-ids`, `scan-forbidden` (456 lines), `rows` (13 base titles), `proof`, `circular`, `trailers` (22), `stray` (22). The earlier-phase ledger (`95-earlier-checks.mjs`) reports 90 runs, all matching their rows, as the plan 08 table predicted for this subject ("no row moves"). `comments` and `shape` fail on the unchanged source for later stages' symbols (`rule.held`, `askedKey`, the missing pair writer), none in the new files; those are the stages the later plans land.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] A field doc in `GatesFeed.failures.test.ts` read as phase-relative wording**
- **Found during:** Task 3, `scan-ids` after the first commit
- **Issue:** the phrase "from now on" in a doc line failed `scan-ids`.
- **Fix:** reworded to "on each read" and amended the unpushed base-pins commit before its proof was recorded (`base-pins-held` reads the file as committed, so a later edit would have broken it).
- **Files modified:** `packages/devtools/test/model/GatesFeed.failures.test.ts`
- **Commit:** 97d00cbb (the amended commit)

**Total deviations:** 1 auto-fixed (1 wording). **Impact:** none on behaviour.

## Risks and assumptions

- The rows are green on the base but not yet seen failing; plan 10 does that with its write-after, closed-guard and memo variants, and the evidence labels for it are in the ledger.
- CH2 and CH3 observe the held inputs through call counts and a restart, so they hold only if the feeds' observable behaviour for a nested configure stays as pinned; a change there is plan 10's expected failure, not a flake.
- The harness reminder named another model in the trailer; the bound trailer `Claude Opus 5.5` was used on every commit.

## Known Stubs

None.

## Threat Flags

None.

## Self-Check: PASSED

- `packages/devtools/test/model/ConfigureHeld.characterisation.test.ts`, `packages/devtools/test/model/GatesFeed.failures.test.ts` and `95-COMMITS.md` exist; `97d00cbb` and `ac1ad10d` are ancestors of HEAD.
