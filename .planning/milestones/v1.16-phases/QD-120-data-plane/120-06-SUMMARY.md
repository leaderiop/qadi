---
phase: QD-120-data-plane
plan: 06
subsystem: core, devtools
tags: [withheld, decision-record-outcome, wire-version-4, devtools-readers]

requires:
  - phase: QD-120-data-plane
    provides: ADR-QD-234 and ADR-QD-235 (Withheld outcome, minimal record), BEH-QD-909 (written by plan 03), wire version 4 (plan 04)
provides:
  - "Withheld (Data.TaggedClass, carries only kept) and the closed DecisionRecordOutcome = Decided | Failed | Withheld; DecisionRecord.outcome is typed DecisionRecordOutcome, EvaluationOutcome is unchanged"
  - "The version-4 wire's Withheld tagged struct, closed: an extra key or a kept outside the verdicts and EvaluationError tags is Malformed"
  - "devtools readers that handle a withheld record explicitly: verdictOfOutcome, RecordOutcome.Withheld, the BaselineWithheld caveat and Baseline NotCompared, the log row and the inspector"
affects: [QD-120 plan 07 (minimal record), plan 17 (overview rows)]

requirements-completed: [DVDATA-05]

actuals:
  tokens: 14000
  tasks: 3
  commits: 5

plan_head_before: 4787a73db74f766824ce396f47e333095d627c5b
plan_head_after: e248d4fd2cddc9caa010bc9910366bcb0e832085

tech-stack:
  added: []
  patterns:
    - "A closed Record<Kept, true> table states the wire literals once, so a new EvaluationError tag is a compile error in the codec"

key-files:
  created: []
  modified:
    - packages/core/src/DecisionRecord.ts
    - packages/core/src/SinkCodec.ts
    - packages/core/src/index.ts
    - packages/core/test/surface.test.ts
    - packages/core/test/SinkCodec.test.ts
    - packages/core/test/fixtures/sinkWireV4.ts
    - packages/core/test/SinkRecord.tst.ts
    - packages/devtools/src/model/Verdict.ts
    - packages/devtools/src/model/Inspect.ts
    - packages/devtools/src/model/Replay.ts
    - packages/devtools/src/react/DecisionLog.tsx
    - packages/devtools/src/react/Inspector.tsx
    - packages/devtools/src/react/Simulator.tsx
    - packages/devtools/test/model/Inspect.test.ts
    - packages/devtools/test/model/Replay.test.ts
    - packages/devtools/test/react/DecisionLog.test.tsx
    - packages/devtools/test/react/Inspector.test.tsx

key-decisions:
  - "A withheld baseline is answered with a new Baseline arm NotCompared carrying the BaselineWithheld caveat, because Checked requires a comparison and none is run"
  - "The decision log shows the word withheld in the duration cell, where a withheld record has no value to show"

duration: 25min
completed: 2026-12-05
status: complete

coverage:
  - id: D1
    description: "A record outcome can be withheld: typed, on the version-4 wire, closed"
    requirement: "DVDATA-05"
    verification:
      - kind: test
        ref: "packages/core/test/SinkCodec.test.ts#the Withheld outcome is on the version-4 wire (BEH-QD-909)"
        status: pass
    human_judgment: false
  - id: D2
    description: "Every devtools reader shows a withheld record as withheld, never an empty trace or reason"
    requirement: "DVDATA-05"
    verification:
      - kind: test
        ref: "packages/devtools/test/react/DecisionLog.test.tsx#a withheld row"
        status: pass
      - kind: test
        ref: "packages/devtools/test/react/Inspector.test.tsx (a withheld record shows the word withheld)"
        status: pass
      - kind: test
        ref: "packages/devtools/test/model/Replay.test.ts (does not compare against a withheld baseline)"
        status: pass
    human_judgment: false
---

# Phase QD-120 Plan 06: Withheld outcome Summary

**A record outcome can be `Withheld { kept }`, a closed third member on the version-4 wire, and the decision log, inspector, replay and verdict readers all show "withheld" instead of an empty trace.**

## Accomplishments

- `DecisionRecord.ts`: `Withheld`, `WithheldKept` (`"Allow" | "Deny" | EvaluationError["_tag"]`) and `DecisionRecordOutcome`, written in full. `EvaluationOutcome = Decided | Failed` is unchanged, so WhatIf and Simulation never carry a withheld outcome.
- `SinkCodec.ts`: `OutcomeWire` gains `TaggedStruct("Withheld", { kept })` and `outcomeWireOf` / `rebuildOutcome` gain their arms. `kept`'s literals come from a `Record<WithheldKept, true>` table, because `Errors.ts` exports no tag list. The struct is closed, so an extra key such as `reason`, `trace` or `error` is Malformed.
- devtools: `verdictOfOutcome` maps `kept` to Allow, Deny or Error through `Match`. `RecordOutcome` gains `Withheld { kept; obligation }` with no tree. `baselineDiff` returns before `compareOutcomes` for a withheld baseline. The log row and inspector render the word `withheld`, with the sentence in one place (`withheldSentence`, `Verdict.ts`).
- Core barrel and `surface.test.ts` carry `Withheld`, `DecisionRecordOutcome` and `WithheldKept`.

## Task Commits

1. **Task 1 (tracer): Withheld, DecisionRecordOutcome, wire arm, round trip** - `e967b4f4` (feat)
2. **Task 2: every devtools reader handles Withheld** - `53bf2e78` (feat)
3. **Task 3: the withheld golden and the devtools readings** - `5c74d8ef` (test)
4. **The approved pin change** - `e248d4fd` (test)

`be283c3c` in the measured range is the orchestrator's docs commit (D-24), not this plan's. `commits: 5` is the measured `rev-list` count.

## Deviations from Plan

### Owner-approved pin change (D-24 and the standing rule)

**`packages/core/test/SinkRecord.tst.ts`**, test "DecisionRecord's constructor takes exactly the documented input": the hand-written `DecisionRecordInput.outcome` and `expect<DecisionInput["outcome"]>().type.toBe<...>()` moved from `EvaluationOutcome` to `DecisionRecordOutcome`, with the import fixed. This is the exact shape the locked decision states for `DecisionRecord.outcome`. Line 92's `EvaluationOutcome` stays, since it is assignable to the wider type. Commit `e248d4fd`.

### Auto-fixed Issues

**1. [Rule 3 - Blocking] A new `Baseline` arm, `NotCompared`**
- **Found during:** Task 2
- **Issue:** `Baseline`'s `Checked` arm requires a `Comparison`, and a withheld baseline must return before any comparison runs.
- **Fix:** `{ _tag: "NotCompared"; evaluationId; caveat: BaselineWithheld }`, with `BaselineWithheld` added to the closed `BaselineCaveat`.
- **Files modified:** `packages/devtools/src/model/Replay.ts`
- **Commit:** `53bf2e78`

**2. [Rule 3 - Blocking] `Simulator.tsx` outside the plan's file list**
- **Found during:** Task 2, compiler-named
- **Issue:** `RecordOutcome` gained `Withheld` and `Baseline` gained `NotCompared`, so `resultBody`, `resultGrant` and `BaselineCard` stopped compiling.
- **Fix:** `Withheld` arms (a simulation never withholds; they keep the union closed) and `BaselineCard` renders the `NotCompared` reason.
- **Files modified:** `packages/devtools/src/react/Simulator.tsx`
- **Commit:** `53bf2e78`

**3. [Rule 3 - Blocking] Type-only ripple in `Replay.test.ts`**
- **Found during:** Task 2
- **Issue:** the `checked()` helper's failure message read `self.reason`, which the new arm does not have.
- **Fix:** the message is `expected Checked, got ${self._tag}`. No assertion changed.
- **Files modified:** `packages/devtools/test/model/Replay.test.ts`
- **Commit:** `53bf2e78`

**Extra test file (not a deviation of behaviour):** `packages/devtools/test/react/Inspector.test.tsx` gained a withheld test, beyond the plan's file list.

### Not changed

`packages/core/test/RecordIds.test.ts` (plan 05) has no unused `AttributeResolver` import. Its only imports from that area are `attributeResolverPort`, used three times; `AttributeResolver:` appears only as an object key at lines 63 and 180. Nothing to remove, so no commit was made.

## Issues Encountered

`spec/overview.md` has no rows for `Withheld`, `DecisionRecordOutcome` or `WithheldKept` (nor for plan 05's `policyHashOf` and `DeclaredPolicies`). Gate 13 (`check-api-surface`) will flag them until plan 17 adds the rows. Gate 13 was not run here.

## Verification

`pnpm vitest run` (370 files, 9242 tests), `pnpm test:tstyche` (105 files), `pnpm test:bdd` (38 files, 605 tests), `pnpm typecheck` and `pnpm lint` all exit 0 at the tip. `node scripts/check-house-style.mjs` is clean.

## Threat Flags

None. T-120-09 is mitigated: the withheld wire struct carries only `kept` and refuses extra keys (tested), and every reader shows "withheld".

## Known Stubs

None.

## Self-Check: PASSED

Commits `e967b4f4`, `53bf2e78`, `5c74d8ef` and `e248d4fd` are on the branch, and all gates listed above are green at the tip.

---
*Phase: QD-120-data-plane*
*Completed: 2026-12-05*
