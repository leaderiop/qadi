---
phase: QD-92-the-gates-join-reads-the-feed-s-closed-unions
plan: 07
subsystem: testing
tags: [quiet-row, seen-failing, devtools, gates-join]

requires:
  - phase: QD-92 plan 06
    provides: "the 96-cell golden of the join's inputs"
  - phase: QD-92 plan 02
    provides: "92-check.mjs variant, seen-failing, commit"
provides:
  - "the questionsQuiet row 'the poll's status while questions are supplied' in DockModel.test.ts, green on the base"
  - "the golden and the quiet row each seen failing on the regression they guard, recorded in 92-RED-EVIDENCE.md under Plan 07"
affects: [QD-92 plan 09, QD-92 plan 10, QD-92 plan 15]

actuals:
  tokens: 6000
  tasks: 2
  commits: 2
plan_head_before: 9ce852ea22f728a2f9daf67a814e2312860a2bf1
plan_head_after: 261707247775f9790fb4ad2517be43e6a45ceac8

tech-stack:
  added: []
  patterns: ["a quiet row in a key-field table: a status flip with supplied questions is heard 0 times and keeps the snapshot reference"]

key-files:
  created: []
  modified:
    - packages/devtools/test/model/DockModel.test.ts
    - .planning/phases/QD-92-the-gates-join-reads-the-feed-s-closed-unions/92-RED-EVIDENCE.md

key-decisions:
  - "A fourth variant, golden-shared-empty, was added to the three the plan names: the golden has two titles and 92-check.mjs seen-failing needs a line for each, and the three named variants only fail the first (decided autonomously)"
  - "The variant blocks quote only the first failing cell, because the golden's loop stops at the first failure; the full cell sets were found by a scratch-only run with the loop collecting every failing cell, and are recorded as prose under the Plan 07 heading, not as seen-failing lines (decided autonomously)"

requirements-completed: []

duration: 12min
completed: 2026-11-27
status: complete
---

# Phase 92 Plan 07: The status-flip quiet row, and the golden seen failing Summary

**A Starting to Live flip with a non-empty supplied question list is pinned quiet on the base (0 notifications, same snapshot reference), and the golden and that row are each seen failing on a scratch variant of the regression they guard.**

phase_base: 73dc1a6250883f4b7ab32d1842598f3e5f5ae3cc
commits: 479484f2 (test(92-07): pin that a status flip with supplied questions publishes nothing), 26170724 (docs(92-07): record the golden and the quiet row seen failing)

## What was done

- Task 1: a second row of `questionsQuiet`, "the poll's status while questions are supplied", built from `dockModelOf` with a sleeping diagnostics layer and `reading.questions: [{ policy: readPolicy }]`. It asserts the snapshot reference is unchanged after the flip and returns the heard count, which the loop's existing `assert.strictEqual(yield* row.heard, 0, row.field)` judges. No other row moved; "the unsampled flag" of `questionsMoves` still moves the store once. `DockModel.test.ts` passes whole on the base (69 tests).
- Task 2: four scratch variants, each in its own clone, run through `92-check.mjs variant`, all seen failing; `seen-failing` on the golden exits 0 (2 titles, each seen failing); the scratch root was removed and `scratch-clean --check` exits 0.

## Variants seen failing

| Variant | Edit | Failed | Cells / text |
| ------- | ---- | ------ | ------------ |
| `golden-precedence` | `questionsViewOf` tests `input.unsampled` before `input.questionsFailed` | golden, first test | 4 cells, one per registry state, all `asked=Failed supplied=absent poll=unsampled`: `Unsampled` received where `Failed: thunk threw` is expected |
| `golden-registry-claim` | `joinQuestions` computes `asking` with `instancesAsking` even when `input.failed` is set | golden, first test | 9 cells, all `registry=Failed`, every one with rows: `supplied=listed` with each of the four asked states and both poll states (8), plus `asked=Listed supplied=absent poll=sampled` |
| `golden-shared-empty` (added) | `joinQuestions` uses a fresh `[]` per call in place of `NO_INSTANCES` | golden, second test | `expected [] to equal []` (reference identity of the shared empty list) |
| `quiet-raw-flag` | the questions key sets `unsampled: isUnsampled(status)`, the `supplied === undefined` fold dropped | `DockModel.test.ts` "the questions store moves once per key field" (the new row) and M34 | `a status flip with supplied questions keeps the snapshot: expected … to equal …`; M34 fails too, as the plan expected |

The new row fails through its snapshot-reference assertion, which runs before its heard count is returned; the quiet variant publishes on the flip, so both are expected to be wrong, but only the reference was observed.

## Deviations from Plan

None - plan executed exactly as written, apart from the fourth variant, which the plan's own acceptance (each golden title has a seen-failing line) required and the key-decisions above record, decided autonomously.

## Known Stubs

None.

## Threat Flags

None. Every variant ran only in a scratch clone; `git status --porcelain -- packages` printed nothing afterwards.

## Next

Ready for plan 08 (the three declarations move beside the join).

## Self-Check: PASSED

- FOUND: packages/devtools/test/model/DockModel.test.ts
- FOUND: .planning/phases/QD-92-the-gates-join-reads-the-feed-s-closed-unions/92-RED-EVIDENCE.md
- FOUND: 479484f2 (ancestor of HEAD)
- FOUND: 26170724 (ancestor of HEAD)
