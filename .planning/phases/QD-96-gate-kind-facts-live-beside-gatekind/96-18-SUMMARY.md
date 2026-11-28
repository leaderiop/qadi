---
phase: QD-96-gate-kind-facts-live-beside-gatekind
plan: 18
subsystem: testing
tags: [mutation, stryker, close, per-kind-record, gate-writer, use-gate]

requires:
  - phase: QD-96-gate-kind-facts-live-beside-gatekind
    provides: "the mutation base (plan 01), the per-kind record and its derived comparison (plans 09 to 16), the records (plan 17)"
provides:
  - "96-mutation-close.json: both Stryker groups over GateWriter.ts and useGate.ts, measured at 856e7537"
affects: [96-19]

phase_base: 860c43e903db1b401bd0bff09c563bb536e088db
plan_head_before: 856e75377bff23ca21bcd5d87eefb39173bd8934
plan_head_after: 8c0215e72301d5df6bb8851718b6585cc8c2c164
commits: 1
date: 2026-11-28

actuals:
  tokens: 9000
  tasks: 3
  commits: 1

key-files:
  created:
    - .planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/96-mutation-close.json
  modified: []

key-decisions:
  - "The close found no open mutant, so the kill commit and the equivalent-entry edit were not made and no test file was written."

requirements: [WX-05, WX-01, WX-06]
requirements-completed: []

duration: about 12 min
completed: 2026-11-28
status: complete
---

# Phase 96 Plan 18: The mutation close of the two gate files Summary

**Both Stryker groups, run alone with the base's own invocations from a scratch clone of the last code commit's tree, leave no open mutant in either gate file: `compare` exits 0 and the ten per-kind record survivors of the base are all Killed.**

## Accomplishments

- Task 1 (tracer): `run close normal`, then `run close static`, each alone and in the foreground wait, no Timeout mutant (nothing to re-run). `record close` wrote `96-mutation-close.json` (both groups `head` 856e7537); `compare` exited 0.
- Task 2: no open mutant, no kill commit. `compare` listed no Survived, NoCoverage or Timeout outside `EQUIVALENT`, and every `MUST_KILL_AT_CLOSE` mutant is present and Killed.
- Task 3: committed alone as `docs(96-18): record the mutation close` (8c0215e7, the one trailer); `landed close` ok; `trailers`, `unchanged`, `proof`, `stray`, `net-held`, `circular` all exit 0; scratch cleaned (`scratch-clean --check` exit 0).

## The close against the base

| File, group | Killed / valid (base) | Killed / valid (close) | Survived | NoCoverage | Timeout | Ignored (base -> close) |
| ----------- | --------------------- | ---------------------- | -------- | ---------- | ------- | ----------------------- |
| `GateWriter.ts`, normal | 85 / 85 | 81 / 81 | 0 -> 0 | 0 -> 0 | 0 -> 0 | 3 -> 28 |
| `useGate.ts`, normal | 44 / 45 | 44 / 45 | 1 -> 1 | 0 -> 0 | 0 -> 0 | 25 -> 0 |
| `GateWriter.ts`, static | 88 / 88 | 109 / 109 | 0 -> 0 | 0 -> 0 | 0 -> 0 | 0 -> 0 |
| `useGate.ts`, static | 59 / 70 | 44 / 45 | 1 -> 1 | 0 -> 0 | 0 -> 0 | 0 -> 0 |
| static pooled | 147 / 158 | 153 / 154 | | | | |

The one survivor in both groups is the base's equivalent entry, `useGate.ts` `if (writer === undefined) return;` to `if (false) return;` (it moved from line 98 to line 75; a mutant is matched by mutator and replacement text, never by line). The reason in `EQUIVALENT` is unchanged: with no writer `registered.current` is empty, so the cleanup the statement would otherwise register unregisters nothing.

The `normal` `GateWriter.ts` valid count fell from 85 to 81 and `useGate.ts` ignored from 25 to 0 because the per-kind record's rows (28 mutants on added lines) are `Ignored` by `ignoreStatic` in the normal group and the record moved out of `useGate.ts`; `compare` accepted both falls as only killed mutants removed, and the pooled static score rose from 147/158 to 153/154 (cross-product compared).

## The record's ten survivors of the base

The six `wraps` booleans flipped to true and the four `{}` rows that survived in `useGate.ts` at the base are now rows of `GateWriter.ts` and every one is Killed in the static close:

| Row mutant | Killed by |
| ---------- | --------- |
| `useCan` `wraps` to true | `GateWriter.reconcile.test.ts`, `GateWriter.kinds.test.tsx` |
| `useDecision` `wraps` to true | `GateWriter.reconcile.test.ts`, `GateWriter.kinds.test.tsx` |
| `useDecisionSuspense` `wraps` to true | `GateWriter.reconcile.test.ts`, `GateWriter.kinds.test.tsx` |
| `usePolicies` `wraps` to true | `GateWriter.reconcile.test.ts` |
| `useProjected` `wraps` to true | `GateWriter.reconcile.test.ts`, `GateWriter.kinds.test.tsx` |
| `useQuestions` `wraps` to true | `GateWriter.reconcile.test.ts` |
| `useCan`, `useDecision`, `useDecisionSuspense`, `useProjected` rows to `{}` | `GateKindFacts.test.ts` (all four) |

Every `Ignored` normal mutant on an added line (28 in `GateWriter.ts`: the `Can`, `Cannot`, `useCan`, `useDecision`, `useDecisionSuspense`, `usePolicies`, `useProjected`, `useQuestions` rows, both `ObjectLiteral` and `BooleanLiteral`) is Killed in the static close, by `GateWriter.useGates.test.tsx`, `GateRegistry.test.tsx`, `GateWriter.kinds.test.tsx`, `GateWriter.reconcile.test.ts` or `GateKindFacts.test.ts`.

## Open mutants

None. No test was added and `EQUIVALENT` was not touched.

## Deviations from Plan

None - plan executed exactly as written.

## Known Stubs

None.

## Threat Flags

None. No source, test or configuration file changed; `stryker.react.mjs` is byte-identical to `phase_base`, no scratch config is tracked and no `.stryker-tmp/` or scratch clone remains.

## Self-Check: PASSED

- `96-mutation-close.json` exists; commit 8c0215e7 is an ancestor of HEAD with the one trailer.
- `compare` exit 0, `landed close` ok, `scratch-clean --check` exit 0.
