---
phase: QD-92-the-gates-join-reads-the-feed-s-closed-unions
plan: 06
subsystem: testing
tags: [characterisation, golden, devtools, gates-join]

requires:
  - phase: QD-92 plan 02
    provides: "92-check.mjs golden-held and commit, the adapter marker lines"
provides:
  - "packages/devtools/test/model/Gates.join.characterisation.test.ts: the 96-cell golden of the join's inputs, green on the base, through a line-for-line copy of the dock model's composition"
affects: [QD-92 plan 07, QD-92 plan 09, QD-92 plan 15, QD-92 plan 16]

actuals:
  tokens: 9000
  tasks: 1
  commits: 1
plan_head_before: c9fcb85ffa112129afa20b37af4184f907e335d7
plan_head_after: 90421ebe6bc610f2db1391442dbcee289244ecc8

tech-stack:
  added: []
  patterns: ["a characterisation golden: a literal expected table held byte for byte from its birth commit, one adapter between two marker lines as the only part that follows the code"]

key-files:
  created:
    - packages/devtools/test/model/Gates.join.characterisation.test.ts
  modified: []

key-decisions:
  - "The 96 expected records were derived by a scratchpad script from the stated order (supplied, the thunk's read withheld while unsampled, the thunk's failure, unsampled, absent) and the registry arms, never from a call to the join; the committed file holds them only as literals, and the first run on the base agreed with all 96, so no cell was a finding (decided autonomously)"
  - "The registry lists the guards in the order a, c, b (the first and third ask one question, the second another), so one registry read shows both grouping and registry order; asked questions are a read-policy question (asked by a and b) and a write-policy question (asked by none); supplied questions are an admin-policy question (asked by c) and a delete-policy question (asked by none) (decided autonomously)"
  - "The table rows are written over two to five lines, each opening on its own line with its id, so the 96-row count is a line count and a diff names the cell (decided autonomously)"

requirements-completed: []

duration: 15min
completed: 2026-11-27
status: complete
---

# Phase 92 Plan 06: The 96-cell golden of the join's inputs Summary

**`Gates.join.characterisation.test.ts` pins every combination of registry read, asked read, supplied questions and the poll's raw flag on the base, through the dock model's own composition, with each expected record a literal.**

phase_base: 73dc1a6250883f4b7ab32d1842598f3e5f5ae3cc
commit: 90421ebe (test(92-06): pin every combination of the join's inputs on the base)

## What the golden holds

- Table: 96 rows (`bash -c '/usr/bin/grep -cE "^\s+\{ id: \"registry=" ...'` prints 96), ids of the form `registry=Listed asked=Failed supplied=absent poll=unsampled`, written registry outermost, then asked, supplied and the poll innermost. The first test asserts the table's ids equal the generated product's ids in order, are 96 and distinct, and that each cell's record (`recordOf`) deep-equals its literal.
- Fixtures by coordinate:
  - registry: `Unwatched`; `Read` of the module's own `emptyRegistry`; `Read` of `listed` (guards `a`, `c`, `b`: `a` and `b` ask the read policy, `c` the admin policy); `Failed` with `"registry threw"`.
  - asked: `Unhanded`; `Read []`; `Read` of `asked` (read-policy question, write-policy question); `Failed` with `"thunk threw"`.
  - supplied: absent; `[]`; `supplied` (admin-policy question, delete-policy question, different objects from the thunk's).
  - poll: `true` (unsampled) and `false`.
- Each record: the gates view's tag (`Failed: <reason>` when failed), the questions view's tag (likewise), the row count, per row the question named by identity (`supplied:<i>`, `asked:<i>`, else `foreign`) with its `asking` as `undefined` or the guard ids in order, and `instances` as `registry` (`===` the cell's `Read` array) or `none`.
- The adapter, between `// The adapter: the one part of this file that follows the join's input.` and `// End of the adapter.`: module-scope `Match.type` copies of `registryInput` and `askedInput`, then `cellSnapshot`, which reduces `supplied === undefined && pollUnsampled`, rebuilds `joinInputOf` and calls `joinQuestions`. A comment cites `DockModel.ts` lines 264-311 and the key reduction at `1f7af93d`. Nothing outside the markers (and the import block) names `JoinInput`, `Match` or the fold.
- Second test: all 48 `none` cells (registry `Unwatched` or `Failed`) hand one shared array that deep-equals `[]`; all 24 `Read []` cells hand `emptyRegistry` itself.

## Verification

- `pnpm exec vitest run --project devtools packages/devtools/test/model/Gates.join.characterisation.test.ts`: 2 tests passed on the base.
- `pnpm typecheck` and `pnpm lint` exit 0; the house-style gate reports 649 files clean.
- `92-check.mjs golden-held`, `commit "test(92-06): pin every combination of the join's inputs on the base" <the file>`, `scan-ids`, `scan-forbidden` and `trailers` all exit 0.
- `git status --porcelain -- packages/devtools/src` prints nothing: no source file moved.

## Deviations from Plan

None - plan executed exactly as written. Where the plan left a choice the key-decisions above record it, decided autonomously.

## Known Stubs

None.

## Threat Flags

None. The golden hands fixed strings and reads them back in-process.

## Next

Ready for plan 07 (the status-flip row of the questions store).

## Self-Check: PASSED

- FOUND: packages/devtools/test/model/Gates.join.characterisation.test.ts
- FOUND: 90421ebe (ancestor of HEAD)
