---
phase: QD-98-one-leaf-read-keyed-by-leaf-tag
plan: 07
subsystem: bench
tags: [bench, evaluate, toPredicate, hasCustom, acted, attribute-hit]
status: complete
requires:
  - 98-01 (the commit subject table, phase_base, the run rules)
  - 98-03/98-04 (98-check.mjs's bench --smoke, commit, proof and circular modes)
provides:
  - "Four guarded workloads in the evaluate group of packages/core/bench/Evaluate.bench.ts (37 -> 41 bench( calls): custom-heavy, acted-heavy, translate and attribute-hit"
  - "98-COMMITS.md born with the workloads commit's passing proof block (uncommitted, for plan 08's evidence commit)"
  - "The workloads commit's madge line appended to 98-RED-EVIDENCE.md (uncommitted, for plan 08's evidence commit)"
affects:
  - 98-08 (its evidence commit commits 98-COMMITS.md and the madge line, inserting the ## Plan 07 heading)
  - 98-10/98-11/98-13 (workloads.txt and both runs of record measure these 41 workloads)
  - every later judge (`unchanged` holds the bench file byte-equal to df2e5436 from here on)
tech-stack:
  added: []
  patterns:
    - "Each workload: a module-scope policy const, a ManagedRuntime made once at module scope, and a guard before bench.compare asserting it decides as measured"
key-files:
  created:
    - .planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-07-SUMMARY.md
    - .planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-COMMITS.md (left uncommitted)
  modified:
    - packages/core/bench/Evaluate.bench.ts
    - .planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-RED-EVIDENCE.md (left uncommitted)
key-decisions:
  - "The translate guard compares with vitest's assert.deepStrictEqual against a module-scope `admitsEveryRow: Predicate = { _tag: \"True\" }`, typed by Predicate.ts's exported `Predicate` type, because Predicate.ts exports no constructor and no equality for the constant-true predicate"
  - "acted-heavy's two extra Any-scoped leaves are hasNotActed(\"rejected\") and hasNotActed(\"archived\"), which alice's history satisfies by holding no such row"
requirements: [LREAD-01]
requirements-completed: []
estimate:
  tokens: 80000
actuals:
  tokens: 1400
  tasks: 2
  commits: 1
plan_head_before: a0266fc33d6e82d4d989881a4b13ccd0210f8e37
plan_head_after: df2e54363b265492d39c82adfc965bf3277a2498
coverage:
  - id: D1
    description: "Four new workloads in the evaluate group, 41 bench( calls, each guarded before timing"
    requirement: LREAD-01
    verification:
      - kind: other
        ref: "node .planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-check.mjs bench --smoke"
        status: pass
    human_judgment: false
  - id: D2
    description: "The workloads commit holds only the bench file with one trailer, and its proof block passes"
    requirement: LREAD-01
    verification:
      - kind: other
        ref: "98-check.mjs commit \"test(98-07): ...\" packages/core/bench/Evaluate.bench.ts"
        status: pass
      - kind: other
        ref: "98-check.mjs proof"
        status: pass
    human_judgment: false
duration: "about 15 minutes"
completed: 2026-11-29
---

# Phase 98 Plan 07: The four base bench workloads Summary

**Four new workloads in `Evaluate.bench.ts`'s `evaluate` group: `HasCustom` reads, acted reads in both polarities and both scopes, `toPredicate`'s attribute and `Any`-scoped acted reads, and spanless attribute hits. Each one is guarded before timing. They landed as one proven code commit on the base source before any bench number exists.**

## Commits

| Task | Commit | Subject |
| ---- | ------ | ------- |
| 1 | df2e5436 | `test(98-07): add the custom, acted, attribute-hit and translator bench workloads` |

The commit holds only `packages/core/bench/Evaluate.bench.ts`: 144 lines added, none removed, and one trailer.
`git diff phase_base..HEAD` on the file has no `-` line, so all 37 existing entries are unchanged.

## The four workloads

| Title (`evaluate :: …`) | Policy | Runtime | Guard |
| ----------------------- | ------ | ------- | ----- |
| `custom-heavy — allOf of 8 HasCustom leaves` | `customHeavy`: eight `hasCustom` leaves over distinct names | `customRuntime`: `fixturePortsLayer({ CustomPredicate: { answers } })` answering true for all eight names, plus `EvaluationIdLive` and `currentSubjectLayer(alice)` | `isAllowed`, "custom-heavy must decide Allow" |
| `acted-heavy — allOf of 8 acted leaves, both polarities, Resource and Any` | `actedHeavy`: `hasActed("raised")`, `hasActed("viewed")`, `hasNotActed("approved")` at `Resource`; the same three plus `hasNotActed("rejected")` and `hasNotActed("archived")` at `Any` | `scopedRuntime` with `scopedRequest` (the resource id is present) | `isAllowed`, "acted-heavy must decide Allow" |
| `translate — toPredicate of an attribute miss and 4 Any-scoped acted leaves` | `translated`: `hasAttribute("tier", gte(3))` (alice has no `tier`) plus four `Any`-scoped acted leaves | `translateRuntime`: `fixturePortsLayer` with `AttributeResolver: { tier: 5 }` and alice's two `DecisionHistory` rows, plus `EvaluationIdLive` and `currentSubjectLayer(alice)` | `assert.deepStrictEqual(…, admitsEveryRow)`: the translation equals `{ _tag: "True" }`, which it can only do if the attribute read answered 5 and every acted read held |
| `attribute-hit — allOf of 8 HasAttribute leaves the subject carries` | `attributeHit`: eight `hasAttribute` leaves over `department` and `clearance` | `runtime` (no port is asked) | `isAllowed`, "attribute-hit must decide Allow" |

- Every policy and runtime is a module-scope const, and no layer is built inside a benchmarked function.
- The only new imports are `hasCustom`, `toPredicate` and `import type { Predicate }`.

## Verification

- `grep -c "bench(" packages/core/bench/Evaluate.bench.ts` gives 41.
- `pnpm typecheck` passes.
- House style passes: `house-style: 659 file(s) clean (3 declared switch(es), 87 type-test file(s))`.
- `oxlint` on the bench file is clean.
- `98-check.mjs bench --smoke` passes: `bench --smoke: exit 0` and `bench --smoke: 41 bench( calls, the four titles present`. It printed no failure line. I read only its exit and its judgement lines, and no timing line was looked at, printed or stored.
- The tracer gate (end-of-phase, automated verify only) passed on this smoke run, which ran on the committed HEAD.
- The commit judge `98-check.mjs commit "<subject>" packages/core/bench/Evaluate.bench.ts` exits 0.
- `98-check.mjs proof --record "<subject>"` records 8 steps, all at exit 0:
  - typecheck, build
  - house-style: 659 files clean
  - vitest: `Test Files 107 passed (107); Tests 3195 passed (3195)`, with the red exclusion `-t ^(?!.*without a relation)`
  - tstyche: `481 passed, 2 skipped, 483 total`
  - api-surface: `946 export(s) documented across 9 package(s)`
  - surface: `surface-diff: equal, 951 exports over 10 entries`
- `98-check.mjs proof` then judges it: `proof: 1 code commits since phase_base, each with one passing block` (exit 0).
- The madge line, from a clone of the commit's own sha: `- circular: test(98-07): add the custom, acted, attribute-hit and translator bench workloads df2e54363b265492d39c82adfc965bf3277a2498 244 files, no cycle`. 244 is the base count.
- `scan-ids --commit df2e5436` passes, and `scan-forbidden --commit df2e5436` passes (144 lines judged).
- `scratch-clean` and `scratch-clean --check` pass. No `.vitest/` or `.stryker-tmp/` is left, and the tree is clean.

## Left pending for plan 08

`98-COMMITS.md` (untracked, born with this proof block) and `98-RED-EVIDENCE.md` (the madge line, appended with no heading) are
left uncommitted for `docs(98-08): record the base commits' proof`. That commit inserts the `## Plan 07` heading above the
appended line, as the run rules say.

## Deviations from Plan

1. **The translate guard's equality.** Predicate.ts exports no constructor or equality for the constant-true predicate: `TRUE`,
   `constant` and `and` are module-private, and only the `Predicate` type, `evaluatePredicate` and `toPredicate` are exported. The
   guard therefore builds `admitsEveryRow: Predicate = { _tag: "True" }` with the module's own exported type and compares it with
   vitest's `assert.deepStrictEqual`. This follows the orchestrator's note for this case.
2. **acted-heavy's "two more" Any-scoped leaves** were left open by the plan. I chose `hasNotActed("rejected")` and
   `hasNotActed("archived")`: alice's fixture holds neither row, so both hold. The guard confirms the whole policy decides Allow.

Neither deviation changes scope. No Effect-native module was needed: the code only composes existing builders, layers and
`ManagedRuntime`.

## Known Stubs

None.

## Self-Check: PASSED

- `packages/core/bench/Evaluate.bench.ts` holds the four titles, and commit df2e5436 is an ancestor of HEAD.
- `98-COMMITS.md` exists with the proof block, and the `98-RED-EVIDENCE.md` madge line is present.
