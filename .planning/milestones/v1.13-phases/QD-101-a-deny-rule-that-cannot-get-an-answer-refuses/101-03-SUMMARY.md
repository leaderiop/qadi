---
phase: QD-101-a-deny-rule-that-cannot-get-an-answer-refuses
plan: 03
subsystem: core
tags: [effect, authorization, trace, deny-rules]
requires:
  - phase: QD-101
    provides: "101-01 RED regressions and red-window script; 101-02 ADR-QD-214"
provides:
  - "isUndetermined: the closed per-outcome table beside LEAF_VERDICTS (package-private)"
  - "Trace.undetermined and its TraceSchema field, omitted when absent"
  - "private denyMarked/denyFor in Walk.ts, read at the five outcome-keyed leaf arms"
affects: [101-04, 101-05, 101-09, 101-10]
actuals:
  tokens: 9000
  tasks: 2
  commits: 3
plan_head_before: 6d3a6fca8b937c867ca18e89a9b7b439533eeee2
plan_head_after: 2ce8a81d88d2649b8e50be1cdc5cf401fdbe5c47
tech-stack:
  added: []
  patterns: ["closed Record over a union beside LEAF_VERDICTS", "optional wire field via Schema.optional, key omitted when absent"]
key-files:
  created: []
  modified:
    - packages/core/src/LeafNeeds.ts
    - packages/core/src/Decision.ts
    - packages/core/src/Walk.ts
    - packages/core/test/LeafNeeds.test.ts
    - packages/core/test/UndeterminedDeny.test.ts
key-decisions:
  - "denyMarked spreads deny's shape and adds the key, so an established trace keeps today's exact shape and the marked path pays the extra allocation only when a question is open"
  - "The tracer ran the relationship arm first (feat commit), the four other arms are a Walk.ts-only refactor commit (D-17)"
requirements-completed: [DENY-01, AX-03, AX-04]
duration: 20min
completed: 2026-11-27
status: complete
---

# Phase 101 Plan 03: The undetermined mark on Trace and at the leaves Summary

**A closed `isUndetermined` table, an optional `Trace.undetermined` field with its strict schema, and five leaf arms that set the mark through one `denyFor`, with no verdict changed.**

## Performance

- **Duration:** about 20 min
- **Completed:** 2026-11-27T10:06Z
- **Tasks:** 2 (a tracer, then the mechanical commit and tests)
- **Files modified:** 5

## Accomplishments

- `isUndetermined: Record<LeafOutcome, boolean>` sits after `LEAF_VERDICTS`: true for `ReferenceAbsent`, `Incomparable`, `Unknown`; false for the other eight (`ValueAbsent` and `NoneOnFile` are answers, the owner rule). Not in the barrel.
- `Trace.undetermined?: true | undefined` and `undetermined: Schema.optional(Schema.Literal(true))` in `TraceSchema`: an unmarked trace encodes as before, a decoded `false`, `"yes"` or `null` is refused by the strict decoder.
- The relationship, acted (both polarities), signature, subject attribute and resource attribute arms call `denyFor(tag, outcome, reason)`; the role, permission, action and custom arms keep `deny`. Reasons are unchanged.
- The leaf tests pin each adjacent outcome (`ValueAbsent` unmarked, `ReferenceAbsent`/`Incomparable` marked, `null`, `"3"`, `NaN` incomparable), empty `allOf`/`anyOf`/`rules([])`, encode-decode-encode idempotency for a marked and an unmarked trace.

## Task Commits

1. **Task 1 (tracer): table, field, schema, relationship arm** - `6d732037` (feat)
2. **Task 2a: the other four leaf arms, Walk.ts only** - `61ab1d63` (refactor)
3. **Task 2b: the table's own tests and the leaf cases** - `2ce8a81d` (test)

## Decisions Made

- `denyMarked` is `{ ...deny(...), undetermined: true }`. Rejected: a second object literal restating `deny`'s eight keys (two statements of one shape that could drift). The spread only runs on a marked denial.
- No `undetermined: undefined` anywhere: `denyFor` picks between two constructors, so an established node has no own key (`Object.hasOwn` is pinned false).

## ax03

- Schema.optional: `node_modules/effect/src/Schema.ts:2471` (`export const optional`) is what omits the key from the encoded struct when the value is absent, with no hand-written projection; `Schema.Literal` at `Schema.ts:2743` makes the strict decoder refuse any value but `true`.
- Schema.is: `node_modules/effect/src/Schema.ts:1461` (`export const is`) was the closest module for "is this outcome one of the open three" over a literal union. Not used: it builds and runs a schema check per call, and `denyFor` runs on every leaf denial on the hottest path, where a closed `Record` read is one property access that also gives TS2741 for a missing outcome (CONTEXT D-02).

## changed_tests

None. No existing test needed the mark added to its expected value: the core suite and the BDD suite passed unchanged, because only the five leaf kinds above gain a key and only on an undetermined denial no existing golden asserts byte-for-byte.

## Deviations from Plan

**1. [Acceptance count form] `grep -c "denyFor("` is 5, not 6**
- **Found during:** Task 2 acceptance
- **Issue:** the plan counts "one definition, five arms" at 6, but the definition is `const denyFor = (` which the pattern `denyFor(` does not match.
- **Fix:** none needed; the definition and all five arms exist (`grep -c "denyFor"` over word occurrences shows them). The criterion's intent holds.

Total deviations: 1 documentation-only. **Impact:** none.

## Verification

- `pnpm vitest run ... -t "travels on the trace|is kept"`: 11 passed.
- `101-red-window.mjs --open evaluate,toPredicate,explain packages/core`: exit 0; 18 failing, all in the three opened RED describes (12 evaluate, 3 toPredicate, 3 explain), no `OUTSIDE ::` line, no `closed:` line; 3143 passed.
- `pnpm --filter @qadi/features test`: 568 passed. `pnpm typecheck` and `pnpm lint` (house-style: 650 files clean, 3 switches) exit 0.
- Acceptance: `fnUntraced` count in `Walk.ts` is 8 and `switch (` is 2 (base counts); `index.ts` and `PortAccess.ts` unchanged since the phase base; the refactor commit lists only `packages/core/src/Walk.ts`; no `undetermined: undefined|false` in `Walk.ts` or `Decision.ts`.

## Known Stubs

None.

## Threat Flags

None. `TraceSchema` gains the field the plan's T-101-05 covers; the wire version bump is 101-05's.

## Issues Encountered

- An older strict reader now refuses a trace carrying the mark until 101-05 bumps `WIRE_VERSION`; nothing is released in between (plan note).
- This worktree's git dir is inside the other checkout, so the commit ledger was kept in the session scratchpad.

## Next Phase Readiness

101-04 reads `isUndetermined` through the mark on `Trace` in `step`/`evaluateRules`; 101-05 owns the wire versions. The three RED describes stay red until 101-04, 101-09 and 101-10.

## Self-Check: PASSED

Commits `6d732037`, `61ab1d63`, `2ce8a81d` are on `audit-fixes`; the five modified files exist.
