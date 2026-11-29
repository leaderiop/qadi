---
phase: QD-101-a-deny-rule-that-cannot-get-an-answer-refuses
plan: 15
subsystem: core
tags: [mutation, benchmark, merge-gate, deny-rules, close]
requires:
  - phase: QD-101
    provides: "101-01 mutation base (phase_base 9a3743ce); 101-04 walk; 101-10 toPredicate; 101-12 to 101-14 spec, changesets, docs"
provides:
  - "101-mutation-close.json: the eleven touched files re-measured with the base's three invocations, every one at or above its base"
  - "bench/ workloads, determined-path patch with its SHA-256, meta and analysis, and 101-BENCH.md: gate pass on 37 workloads"
  - "pnpm check:pr and pnpm spec:package green on the final tree"
affects: []
actuals:
  tokens: 90000
  tasks: 3
  commits: 9
plan_head_before: 4fda8170ac069fff84e5456f31930e0cef3abdb5
plan_head_after: f3cadb3bedd3dbb76eec24cbdfcd8b8badfc8b98
tech-stack:
  added: []
  patterns: ["a differential over every cell assignment of a small table, run through both readers", "a nested-table differential for a formula only its parent reads"]
key-files:
  created:
    - .planning/phases/QD-101-a-deny-rule-that-cannot-get-an-answer-refuses/101-mutation-close.json
    - .planning/phases/QD-101-a-deny-rule-that-cannot-get-an-answer-refuses/101-BENCH.md
    - .planning/phases/QD-101-a-deny-rule-that-cannot-get-an-answer-refuses/bench/workloads.txt
    - .planning/phases/QD-101-a-deny-rule-that-cannot-get-an-answer-refuses/bench/determined-path.patch
    - .planning/phases/QD-101-a-deny-rule-that-cannot-get-an-answer-refuses/bench/determined-path.patch.sha256
    - .planning/phases/QD-101-a-deny-rule-that-cannot-get-an-answer-refuses/bench/determined-path.meta.txt
    - .planning/phases/QD-101-a-deny-rule-that-cannot-get-an-answer-refuses/bench/analysis.txt
  modified:
    - packages/core/src/Walk.ts
    - packages/core/src/Predicate.ts
    - packages/core/test/Predicate.test.ts
    - packages/core/test/UndeterminedDeny.test.ts
    - packages/core/test/Simplify.test.ts
key-decisions:
  - "Two behaviour-preserving cleanups of the phase's own code instead of two unkillable-mutant waivers: a shared denial helper in Walk.ts and a removed redundant filter in Predicate.ts"
  - "A rerun of the whole mutation close on the final source tree, not a patch of the report, after each source edit"
requirements-completed: [DENY-04, AX-01, AX-04, AX-05, AX-08]
duration: 80min
completed: 2026-11-27
status: complete
mutation: held
gate: pass
check_pr: green
scans:
  switch_walk_matcher_predicate: "2/2/0, equal to the base"
  fnUntraced_core_src: "7, equal to the base"
  as_const_core_src: "31, equal to the base"
  forbidden_constructs_added: "none (3 prose comments)"
  port_access_agents_diff: "empty"
  milestones_in_phase_commits: "none"
  co_authored_by_trailers: "62 of 62 commits carry exactly one"
  sealed_rows_unchanged: "describe byte-identical, PredicateWhenSteps.ts and predicates.feature empty diff"
  nothing_filtered: "101-04, 101-09, 101-10 SUMMARYs exist; no skip, only or todo added"
---

# Phase 101 Plan 15: The close, mutation held, determined path free, every gate green Summary

**The phase closes with every touched file's mutation score at or above its base, the determined path no slower than the phase base on 37 workloads (geometric mean -3.26%, none slower), the budgets and structural rules unchanged, and `pnpm check:pr` and `pnpm spec:package` green.**

## Accomplishments

- **Mutation.** The base's three Stryker invocations (with its `--ignorePatterns .claude`) were run one at a time on the final source tree and recorded as `101-mutation-close.json`; `101-mutation.mjs compare` exits 0. Eleven files, close against base: `Walk.ts` 95.59 (95.24), `LeafNeeds.ts` 100 (100), `Decision.ts` 97.09 (96.77), `Explanation.ts` 99.16 (99.13), `Simplify.ts` 98.04 (98.04), `Predicate.ts` 100 (100), `TraceDiff.ts` 94.96 (93.55), `SinkCodec.ts` 96.77 (96.77), `SinkWire.ts` 100 (100), `Inspect.ts` 100 (100), `HydrationEngine.ts` 100 (100). Stryker configs and the base file are unchanged.
- **Bench.** `bench/workloads.txt` (37 keys, each a bench in `Evaluate.bench.ts` today) and the reverse patch (SHA-256 `5cf014b4...a20`) were committed before any timing; one 4-round A/B against the phase base: `# slower: 0`, `# geomean_d_min_pct: -3.26`, worst delta +0.9% (`rules FirstApplicable — 8, last applies`). `gate: pass` in `101-BENCH.md`. `ab.sh` left `packages/` clean.
- **Merge gate.** `pnpm check:pr` ran 18 of 19 steps (all but `pnpm mutation`, as designed) and exits 0: 310 vitest files and 7387 tests, 570 BDD tests, coverage thresholds met (all files 99.68/98.8/99.61/99.84), tstyche both passes, strict traceability, api surface, package install (gate 14, 9 packages, 529 runtime exports). `pnpm spec:package` also exits 0 on its own, with no `consumer:` line.

## Mutation drops found and how they were closed

The first close measured two drops: `Walk.ts` 94.00 (base 95.24) and `Predicate.ts` 94.52 (base 100). Neither was re-baselined.

- **`Predicate.ts`.** The formula's `cannot` is read only by what a table is nested in, so a root-table test never reads it, and the 101-10 agreement properties live in the predicate-package suites that this Stryker group does not run. Added to `Predicate.test.ts`: a four-row table of every effect order, under every combining, over three cell answers (held, not held, not comparable), asserted equal to `evaluate` row by row (3888 rows); the same tables nested in a deny row, alone and under an `allOf` beside a fourth cell; a deny row over `anyOf` and `allOf` of two cells; and a check that a non-finite range bound never reaches the formula. Each of those was checked against a hand-made mutant first.
- **`Walk.ts`.** Added to `UndeterminedDeny.test.ts`: a marked `Obliged`, `AllOf` and `Rules` refusal keeps its node tag and repeats its child's sentence.
- **Two surviving mutants were equivalent**, so no test could kill them, and are removed with the code that held them rather than waived (no `Stryker disable`): (1) `Predicate.ts` filtered the earlier rows to Permit rows before reading their `cannot`; a Deny row's `cannot` implies its `applies`, which the formula already negates above it, so the filter changed nothing, and the mutants that removed or inverted it passed the whole suite (confirmed by hand). (2) `Walk.ts` stated each fallback sentence twice, once per branch of the mark; a shared `denyOver` helper states it once, which also removed two `NoCoverage` string mutants.
- Two `Walk.ts` mutants on `firstUndeterminedPermit < decidingRule.index` (`<=` and `true`) stay open: under `FirstApplicable` the walk stops at the first applying row, so an unasked Permit row it recorded always has a lower index than the deciding Deny row. They were open in kind at the base (`depth - 1` and the `{ concurrency }` literal are the same class). `Walk.ts` closes at 95.59, above its base.

## Decisions Made (autonomous)

- **A cleanup of the phase's own code, not a waiver, for the two equivalent-mutant groups.** Rejected: a `// Stryker disable` (forbidden by AX-04) and a lower close score (forbidden by the plan). Both edits are behaviour-preserving: the typecheck, lint, the 123 `Predicate.test.ts` tests, the predicate-sql and predicate-prisma suites and the whole `check:pr` pass on them.
- **The `Labeled` node builds its trace as a `Trace`.** The scan "`as const` equals the base's count" found one `true as const` that 101-04 added in `Walk.ts`; contextual typing through a `: Trace` annotation removes it, and the count is 31, equal to the base's. Rejected: leaving it and recording a +1.
- **The whole mutation close was re-run after every source edit**, so the close record is of the final source tree (its `close_head` is `9dec31bd`, the last commit that touched `packages/*/src`).
- **One bench run, kept, though the host was shared.** See below.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] A decision id in a describe title**
- **Found during:** Task 3 scan (AX-08).
- **Issue:** `Simplify.test.ts` carried `describe("INV-QD-024 over (allowed, undetermined) (ADR-QD-214, D-22)", ...)`, a CONTEXT decision id in a test title.
- **Fix:** dropped `, D-22` from the title. Nothing else references it (a title, not a window key). Three other added title lines carry `D-20`, `D-04`, `D-01`, but those are Phase 100's own ids on titles that already existed at the base and changed only `3` to `4` (version 3 became 4); they are not entered by this phase.
- **Files modified:** `packages/core/test/Simplify.test.ts`. **Commit:** `e636cb49`.

**2. [Rule 1 - Bug] An added `as const`**
- **Found during:** Task 3 scan. **Fix:** see Decisions Made. **Commit:** `08d7ee88`.

**3. [Rule 1 - Bug] Two mutation drops** (above). **Commits:** `08d7ee88`, `cdedb8f6`, `a9e8ad29`, `9dec31bd`.

**4. [Plan wording] `git diff "$PHASE_BASE"..HEAD -- stryker.*.mjs 101-mutation-base.json` is not empty for the base file**, because 101-01 committed `101-mutation-base.json` after `phase_base`. It was read instead as "unchanged since its own commit" (`4e0882b6` is its only commit); the three Stryker configs have an empty diff against `phase_base`.

**Total deviations:** 4, all within the phase's own files. **Impact:** `Walk.ts` and `Predicate.ts` changed after 101-04 and 101-10 closed (behaviour-preserving, mutation and bench re-measured on them); no budget, table or RED expectation moved.

## The bench run and the host

A first start was refused by `ab.sh` (exit 6, load 105 on 12 cpus, a build from another session). It was retried until `ab.sh` judged the host quiet (load 10.68 on 12), and the run then overlapped two loaded runs (`base-4` and `head-4`, loads 84 to 90). The gate's statistic is the median of per-run minima and the reference spread (5 to 14%) is recorded beside each delta; every delta is within `-8.9%` to `+0.9%`. The run was not repeated, as in the earlier bench records. The uniformly negative deltas are not read as a speedup.

## scans

- `switch (`: `Walk.ts` 2 -> 2, `Matcher.ts` 2 -> 2, `Predicate.ts` 0 -> 0, all `packages/*/src` 4 -> 4.
- `Effect.fnUntraced` in `packages/core/src`: 7 -> 7. `as const` in `packages/core/src`: 31 -> 31 (`SinkWire.ts` replaces two with two).
- Added `packages/*/src` lines matching `as [A-Z{(]`, `: any`, `<any>`, `^+let `, `Record<string, unknown>`, `Stryker disable`: 3 hits, all prose in comments ("as Deny", "any applying"); no non-null assertion; no module-scope `let`.
- `git diff --stat 9a3743ce..HEAD -- packages/core/src/PortAccess.ts packages/devtools/src/model/PortReading.ts AGENTS.md`: empty. `git log` of `.planning/milestones` since the base: empty.
- Added test titles, BDD scenarios and changeset text scanned for `D-NN`, `101-NN`, `Phase 101`: none from this phase (see Deviation 1 for the three inherited ids). `packages/*/src`: none.
- Trailers: all 62 `<type>(101-NN):` commits since the base carry exactly one `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>` line.
- Sealed-row describe of `Predicate.test.ts` (108 lines at the base): byte-identical. `PredicateWhenSteps.ts` and `predicates.feature`: empty diff against the base.
- Nothing filtered: the SUMMARYs of 101-04, 101-09 and 101-10 exist; `check:pr` ran every vitest project and the whole BDD suite unfiltered; no `.skip`, `.only` or `.todo` was added anywhere under `packages/*/test` or `features`.
- Budgets: `node scripts/check-house-style.mjs` clean (651 files, 3 declared switches, 83 type-test files); `AGENTS.md` unchanged.

## Known Stubs

None.

## Threat Flags

None. T-101-21 mitigated: the same three invocations at both ends, the patch's SHA-256 committed before the A/B, the analysis copied verbatim, and `compare` fails on any drop. T-101-22 mitigated: `check:pr` (derived from `check`) and gate 14 green on the final tree, with the scans above and `PortAccess.ts` untouched.

## Issues Encountered

- `.planning/config.json` (modified) and `.planning/state.json` (untracked) are the orchestrator's working changes and were neither committed nor reverted; `check:pr` did not refuse because of them.
- `pnpm mutation` itself (the one step `check:pr` skips) is the three invocations recorded above, run by hand with the base's flags.

## Self-Check: PASSED

All nine plan commits are ancestors of `HEAD` (`08d7ee88`, `cdedb8f6`, `e636cb49`, `a9e8ad29`, `9dec31bd`, `59185523`, `3669f831`, `e8510ee7`, `f3cadb3b`); `101-mutation-close.json`, `101-BENCH.md` and the five `bench/` files exist.
