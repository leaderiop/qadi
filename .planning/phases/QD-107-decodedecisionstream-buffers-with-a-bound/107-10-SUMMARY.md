---
phase: QD-107-decodedecisionstream-buffers-with-a-bound
plan: 10
subsystem: testing
tags: [mutation, stryker, close, equivalent-mutants]
status: complete

requires:
  - phase: QD-107-decodedecisionstream-buffers-with-a-bound
    provides: plan 01's base record and scorer; the reader at HEAD 23de3d18 (collector fiber, makeHeld with release)
provides:
  - the close record of both files, at or above their base
  - the fresh-mutant record, no open mutant on an added line
  - three argued equivalents, each checked by the scorer
affects: [107-11]

actuals:
  tokens: 9000
  tasks: 2
  commits: 2

plan_head_before: 23de3d18b87a18aaffdde01be4160116aa8de288
plan_head_after: b6578815f9a65d187228157dacfa96bcaf0676bb

key-files:
  created:
    - .planning/phases/QD-107-decodedecisionstream-buffers-with-a-bound/107-mutation-close.json
    - .planning/phases/QD-107-decodedecisionstream-buffers-with-a-bound/107-mutation-fresh.json
    - .planning/phases/QD-107-decodedecisionstream-buffers-with-a-bound/107-mutation-equivalent.json
  modified:
    - packages/core/test/DecisionStream.test.ts
    - packages/devtools/test/model/Source.test.ts

key-decisions:
  - "Killable over argued: seven of ten first-pass survivors killed with tests, three argued equivalent"
  - "The release mutant is killed by a collection test, the way @qadi/react's collect helper does, rather than argued as memory-only"

requirements-completed: []

duration: 25 min
completed: 2026-11-29
---

# Phase 107 Plan 10: the mutation close Summary

Both files close at or above their base with the base's own invocations, one Stryker run at a time: `DecisionStream.ts` 97.22 to 98.10, `Source.ts` 100 to 100, and no mutant on a line the phase added is open except three argued equivalents.

## Scores

| File | Base | First close | Final close |
| ---- | ---- | ----------- | ----------- |
| `packages/core/src/DecisionStream.ts` | 97.22 (70 killed, 2 survived) | 94.94 (149 killed, 1 timeout, 8 survived) | 98.10 (154 killed, 1 timeout, 3 survived) |
| `packages/devtools/src/model/Source.ts` | 100 (80 killed) | 97.87 (92 killed, 2 survived) | 100 (94 killed) |

`compare` exit 0 and `fresh` exit 0 at the final close (`close_head` 1da601f5, the commit of the killing tests; the source is unchanged since 23de3d18). The base record, both Stryker configs and the sources were untouched; no `Stryker disable` exists.

## Killing tests

| Mutant (file:line, mutator, replacement) | Test (file, title) |
| ---------------------------------------- | ------------------ |
| `DecisionStream.ts:282` StringLiteral `""` and `:283` StringLiteral `""` (the refusal's reason) | `DecisionStream.test.ts`, "a refused capacity says why zero is refused" |
| `Source.ts:163` and `:164` StringLiteral `""` (the same reason) | `Source.test.ts`, "a refused capacity says why zero is refused" |
| `DecisionStream.ts:413` ObjectLiteral `{}` and BooleanLiteral `false` (`startImmediately`) | `DecisionStream.test.ts`, "a zero syncTimeout still reads the prelude the frames already hold" (checked by hand: with `startImmediately: false` it fails) |
| `DecisionStream.ts:423` CallExpression `;` (`held.release()` removed) | `DecisionStream.test.ts`, "a read lets the frames of its prelude go once it is read, while the frames upstream keep running" (the backlog frame stays reachable under the mutant, checked by hand) |

The release test reads the collector through a `WeakRef` and a forced collection (`v8.setFlagsFromString` plus `vm`, the same method as `packages/react/test/support/collect.ts`, a test-only use of node built-ins); it tracks the backlog and `synced` frames only, because the live half keeps a `message` frame on purpose. It passed three runs in a row.

## Equivalents (`107-mutation-equivalent.json`, each with its argument)

- `DecisionStream.ts:324` ConditionalExpression `false`: the ring write alone appends while the ring is under capacity, so `frames()` and `release` are the same for every `hold` sequence.
- `DecisionStream.ts:335` EqualityOperator `entry.at <= at`: `at` is a per-hold counter, so a message and a backlog entry never share one and infinity equals none.
- `DecisionStream.ts:370` ObjectLiteral `{}`: the state fields are only tested for truthiness or `!== undefined`, and `undefined` tests as `false` and `undefined` do.

## Test expectations

No existing test's expectation was changed. Three tests were added.

## Owner decision

No owner decision needed: both files close at or above their base.

## Deviations from Plan

None - plan executed exactly as written. (Task 2's killing tests were needed, so Task 2 ran; Task 3 did not.)

## Known Stubs

None.

## Threat Flags

None.

## Self-Check: PASSED

Commits 1da601f5 and b6578815 are on `audit-fixes`; the three records, both test files and this summary exist; `pnpm typecheck` and `scripts/check-house-style.mjs` were clean after the tests.
