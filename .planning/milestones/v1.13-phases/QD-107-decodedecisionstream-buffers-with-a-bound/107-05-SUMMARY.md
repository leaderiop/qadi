---
phase: QD-107-decodedecisionstream-buffers-with-a-bound
plan: 05
subsystem: streaming
tags: [decision-stream, sliding-queue, capacity, devtools, tracer]

requires:
  - phase: QD-107-decodedecisionstream-buffers-with-a-bound
    provides: plans 02 and 04's sixteen red regressions, plan 03's ADR-QD-220
provides:
  - a bounded decodeDecisionStream (pulled prelude, sliding live queue)
  - capacity on decodeDecisionStream and sourceFromEventSource
  - the moved-assertion inventory and the GREEN record
affects: [107-06]

actuals:
  tokens: 9000
  tasks: 3
  commits: 2

plan_head_before: 68bea5a266c17af00f614e51c96a3df7d149c969
plan_head_after: 2c873a4afa36f25e6c6c25105be0c777bf6ebe7a

tech-stack:
  added: []
  patterns: ["plain checking function returning a private Effect.fn", "Stream.toPull for the prelude, Stream.toQueue sliding for the live half"]

key-files:
  created: []
  modified:
    - packages/core/src/DecisionStream.ts
    - packages/devtools/src/model/Source.ts
    - packages/devtools/test/model/Source.tst.ts
    - packages/core/test/DecisionStream.tst.ts
    - .planning/phases/QD-107-decodedecisionstream-buffers-with-a-bound/107-RED-EVIDENCE.md

key-decisions:
  - "Task 2 (owner decision on moved assertions) was not reached: the inventory has no class b or class c row"

requirements-completed: []

duration: 15min
completed: 2026-11-29
status: complete
---

# Phase 107 Plan 05: The bounded reader Summary

**`decodeDecisionStream` now pulls the prelude whole and offers the live half through a sliding queue of `capacity`; `sourceFromEventSource` takes, checks and passes the same option, and the sixteen regressions are green.**

## Commits

- `1ac6d09a` fix(107-05): a decision stream reader bounds its live half by capacity, never its prelude
- `2c873a4a` test(107-05): the devtools options pin names capacity, and core's pins accept it

## What changed

- Core: `decodeDecisionStream` is a plain checking function (written-out return type `Effect.Effect<DecisionStreamRead, never, Scope.Scope>`) over `readFrames`, still `Effect.fn("qadi.decisionStream.decode")`. The prelude is read with `Stream.toPull` under `Effect.uninterruptibleMask` with only the pull restored; `holdEarly` (exported from the module, not the barrel) caps held message frames at `capacity`; the live half is `Stream.toQueue(..., { capacity, strategy: "sliding" })`. Doc comment gains the bound, the silent drop, the refusal at the call and the condition sentence; the `synced`'s-count paragraph is untouched.
- Devtools: `capacity?: number` on `sourceFromEventSource`, checked at construction, passed through; the handoff stays `Queue.unbounded`, with the reason in a comment.
- Message form of the refusal follows `makeDecisionLog`: function name, the value, and the reason zero is refused.

## Task 2

Not reached. The moved-assertion inventory has no class b or class c row, so no owner decision was needed. The line "No owner decision needed: the only moved assertion is the design-forced options pin" is recorded under `## Moved assertions` in `107-RED-EVIDENCE.md`.

## Moved assertions

| Test or pin | File:line | Class | Before | After |
| ----------- | --------- | ----- | ------ | ----- |
| `sourceFromEventSource's options and result: onMalformed receives core's DecodeRefusal` | `packages/devtools/test/model/Source.tst.ts:28` | a (design-forced) | options pin without `capacity` | `readonly capacity?: number;` after `readonly syncTimeout?: Duration.Input;`; comment above it updated |

The only failing test or pin in core, devtools, the type pins and the BDD suite after the fix. No other existing expectation moved.

## Verification

- 21 tests under the two capacity describes: 21 passed (the sixteen regressions, three prelude pins, two acceptance tests); `pnpm vitest run packages/core packages/devtools`: 5595 passed.
- `pnpm test:tstyche` exit 0 after the pin move (83 files); `pnpm test:bdd` 570 passed; `pnpm typecheck`, `pnpm lint`, `pnpm circular` exit 0.
- Added `packages/*/src` lines carry no decision, requirement, plan or phase id; `holdEarly` and `readFrames` are not in `packages/core/src/index.ts`; no negative pin added.

## Deviations from Plan

None - plan executed as written. One small difference from RESEARCH's reference body, as the plan itself prescribes: the ended state is carried as `wait.after = Stream.empty` rather than a third phase.

## Known Stubs

None.

## Threat Flags

None.

## Self-Check: PASSED

- `packages/core/src/DecisionStream.ts`, `packages/devtools/src/model/Source.ts`, both `.tst.ts` files and `107-RED-EVIDENCE.md` exist and are committed.
- `1ac6d09a` and `2c873a4a` are ancestors of HEAD.
