---
phase: QD-101-a-deny-rule-that-cannot-get-an-answer-refuses
plan: 07
subsystem: core
tags: [trace, undetermined-mark, trace-diff, what-if, agreement-rule, effect]
requires:
  - phase: QD-101
    provides: "101-03 Trace.undetermined, the optional mark on a denying node"
provides:
  - "UndeterminedChanged, a TraceDifference member: a mark-only change between two traces, with boolean before/after, exported as a type from @qadi/core"
  - "renderTrace says ' (could not be established)' after the named part of a marked denying node"
  - "decisionDisagreement refuses an Allow claim over a marked root as Verdict, for both adapters (record codec, hydration)"
  - "the What-If table words a mark-only change as 'whether the answer could be established'"
  - "the frozen trace oracle moved on purpose, with a dated header line"
affects: [101-08, 101-11, 101-12]
actuals:
  tokens: 16000
  tasks: 2
  commits: 2
plan_head_before: ad7edddb
plan_head_after: 9fd2b143ccc95e1ab771a2ad016dac634705326d
tech-stack:
  added: []
  patterns: ["a reader of the trace reads the mark from the field, never the reason text", "a frozen oracle changes in the same commit as the walker, with a dated reason"]
key-files:
  created: []
  modified:
    - packages/core/src/TraceDiff.ts
    - packages/core/src/Decision.ts
    - packages/core/src/index.ts
    - packages/core/test/TraceOracle.ts
    - packages/core/test/TraceDiff.test.ts
    - packages/core/test/RenderTrace.test.ts
    - packages/core/test/Decision.test.ts
    - packages/core/test/DecisionAgreement.test.ts
    - packages/devtools/src/react/WhatIfTable.tsx
    - packages/devtools/test/react/WhatIfTable.test.tsx
    - spec/overview.md
key-decisions:
  - "UndeterminedChanged is pushed only when the verdict held (a.allowed === b.allowed) and the mark alone differs; a verdict change already reports the node. It sits beside ReasonChanged, not in its else branch, so a change of both reason and mark reports both"
  - "decisionDisagreement tests `!trace.allowed || trace.undetermined === true` in the Allow arm, ahead of the field comparison, so the fixed order (verdict, fields, obligations, reason) holds. Rejected: a new DecisionDisagreement member, since a marked root is a contradiction of the verdict, and a closed union growing would touch both adapters' vocabularies"
  - "The oracle's render change landed in the Task 2 commit with Decision.ts, not Task 1, so no commit leaves a walker and its oracle disagreeing; the dated header line lands in Task 1 and covers both walkers"
  - "foldTrace needed no source change: its cases already receive the node, so the mark rides along; pinned by a Decision.test.ts case"
requirements-completed: [DENY-05, AX-07]
duration: 6min
completed: 2026-11-27
status: complete
---

# Phase 101 Plan 07: The trace readers read the undetermined mark Summary

A mark-only change between two evaluations is now a `TraceDifference` (`UndeterminedChanged`), the rendered trace says "could not be established", an allow claimed over a marked root is a `Verdict` disagreement, and the What-If table words the change, all from the `undetermined` field and never from `reason` text.

## What changed

- `TraceDiff.ts`: `UndeterminedChanged { path, policyTag, before, after }` joins the `TraceDifference` union; `diffTraces` reports it when the verdict held and only the mark differs. `TraceKey.ts` is untouched.
- `index.ts` and `spec/overview.md`: the type is named in the `TraceDiff.ts` type group and the overview row; `spec-revise` bumped the overview to 1.150. `pnpm spec:api` passes (945 exports).
- `WhatIfTable.tsx`: the `wording` record row `UndeterminedChanged: "whether the answer could be established"`; the record's exhaustive type made the row a compile error until it existed.
- `Decision.ts`: `renderTrace` appends ` (could not be established)` after a denying marked node's name (label included, before the reason); `claimDisagreement`'s Allow arm yields `"Verdict"` for a marked root. `foldTrace` unchanged.
- `TraceOracle.ts`: `oracleDiffTraces` and `oracleRenderTrace` changed the same way under the dated header line "Changed on 2026-11-27 on purpose (ADR-QD-214)"; `traceArbitrary` draws the mark on denying nodes by a mapped conditional spread, and `tracePairArbitrary`'s perturbation can toggle it.
- Tests: `TraceDiff.test.ts` (mark-only, identical, nested, verdict-plus-mark), `RenderTrace.test.ts` (marked, labelled, unmarked unchanged), `DecisionAgreement.test.ts` (three rows), `Decision.test.ts` (fold receives the mark), `WhatIfTable.test.tsx` (a mark-only pair through `compareOutcomes`). The existing oracle agreement properties now run on marked samples.

## Verification

- `pnpm vitest run packages/core/test/TraceDiff.test.ts packages/devtools/test/react/WhatIfTable.test.tsx`: 55 pass.
- `pnpm vitest run` on RenderTrace, Decision, DecisionAgreement and TraceDiff tests: 102 pass.
- `pnpm typecheck` and `pnpm spec:api` exit 0.
- Core and devtools suites: 11 failures, all in the owned set (`Predicate.test.ts` x3 and `UndeterminedDeny.test.ts` x6 for 101-09/101-10, devtools `Source.test.ts` x2 for 101-08). Nothing else fails.
- RED for Task 2: the two new behaviours failed on the planned assertions (render text, Allow over a marked allowed root) before the source change; the three agreeing rows passed already, as they should.

## Acceptance criteria

- `grep -c '_tag: "UndeterminedChanged"' TraceDiff.ts` is 2; `index.ts` reports 1; `spec/overview.md` reports 2 (the row plus the revision's change-history entry the plan itself asked for).
- Oracle dated line count 1; `(could not be established)` in `Decision.ts` and `TraceOracle.ts` 1 each; `TraceKey.ts` has no diff; no `reason.includes/startsWith/match` added.

## Deviations from Plan

None - plan executed exactly as written. Task 1's TraceDiff and What-If changes shipped in one commit, as the plan allowed, since the exhaustive `wording` record cannot compile apart from the union member. The Task 2 commit is one `feat` commit as the plan's output names; the RED run was observed but not committed separately.

## Known Stubs

None.

## Threat Flags

None. T-101-12 (an Allow claim over a marked root) is mitigated in `claimDisagreement` and pinned in `DecisionAgreement.test.ts`; both adapters inherit it through the one rule.

## Self-Check: PASSED

Both commits (862e9fdd, 9fd2b143) are ancestors of HEAD; all listed files exist and are modified as described.
