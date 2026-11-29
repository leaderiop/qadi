---
phase: QD-106-audit-staging-has-its-own-breaker
plan: 08
subsystem: audit
tags: [tests, matrix, property, circuit-breaker, staging]
requires: ["106-07"]
provides:
  - "ExitSpec.shed, sendTarget, ExitObservation.stageCalls/commitCalls (packages/audit/test/driveExit.ts)"
  - "four shed leaves in both harnesses, their exits rows and literal outputs"
  - "the eighteen-row breaker-state matrix, the never-silent property, seven staging-breaker edge rows"
affects: [106-09, 106-11, 106-12]
key-files:
  modified:
    - packages/audit/test/driveExit.ts
    - packages/audit/test/observeLeaf.ts
    - packages/audit/test/Metrics.test.ts
    - packages/audit/test/AuditWriteExits.test.ts
    - packages/audit/test/AuditWriteOutput.test.ts
    - packages/audit/test/AuditLostAgreement.test.ts
    - packages/audit/test/Agreement.test.ts
    - packages/audit/test/AuditDecisionSinkLive.test.ts
key-decisions:
  - "The design-forced edits to AuditLostAgreement.test.ts (the LEAVES entries, the 11 to 15 and 6 to 8 counts, the lostMoved sum, the two retitles) landed in the Task 1 commit, not Task 2's: LEAVES is a record keyed by LeafPath, so the typecheck and the Task 1 verify cannot pass without them."
status: complete
phase_base: 23ed00a1242b2e55c1aa18e98a27114780242363
plan_head_before: 77414b9dbfc41899f41784b5565ff8f4bf83d0ee
plan_head_after: 6892dbd62163462c68bf712cd9b2d4355f207528
commits: 3
duration: 25min
completed: 2026-11-29
actuals:
  tokens: 16000
  tasks: 3
  commits: 3
---

# Phase 106 Plan 08: The staging breaker through the real sink Summary

Both leaf harnesses drive the four shed leaves; every trail outcome is tabulated against every staging outcome (eighteen rows), a seeded property shows no record is silently dropped, and seven edge rows pin the staging breaker's probe, threshold, reset, independence, ordering and unwired cases.

## Commits

- `6d59d314` `test(106-08): the harnesses drive the shed leaves`: `ExitSpec.shed`, exported `sendTarget` (plus `trailReplyFor`, `stageReplyFor`, `HeldLatches`, which both harnesses' scripts share), `ExitObservation.stageCalls`/`commitCalls`; the four leaves and four series in `observeLeaf.ts`; exits rows and literal outputs; the lost-agreement lists.
- `6f6db1ec` `test(106-08): every trail outcome against every staging outcome`: describe `every trail outcome against every staging outcome (ADR-QD-219)`, `MATRIX` of eighteen rows over fourteen distinct paths.
- `6892dbd6` `test(106-08): the never-silent property and the staging breaker's edges`.

## Harness notes

- `sendTarget` sends `shed` (stage fails, staging opens at `failureThreshold: 1`) before any `trip` record and before the snapshot; for `shed: "commit"` it forks the target with its trail write `Held`, awaits `started`, sends `shed`, snapshots, opens `release` and joins. Both harnesses call it, with their own snapshot.
- `observeLeaf` picks the target's span differently for `Written.CommitShed`: that span is created when the target is forked, before the `shed` record's, so it is the first record span of the run rather than the last one after the snapshot. Every other leaf is unchanged.

## Moved assertions (all class (b), design-forced; no other assertion moved)

| file:line | before | after |
| --------- | ------ | ----- |
| `AuditWriteExits.test.ts:172` | `new Set(EXITS.map((r) => r.path)).size, 11` | `…size, 15` |
| `AuditLostAgreement.test.ts:42-44` | `the lists cover the eleven leaves, six of them unwritten`; `size, 11`; `UNWRITTEN.length, 6` | `the lists cover the fifteen leaves, eight of them unwritten`; `15`; `8` |
| `AuditLostAgreement.test.ts:52-58` | `lostMoved` summed four lost series | adds `lost.write_failed.shed` and `lost.skipped_open.shed` |
| `AuditLostAgreement.test.ts:67` | `over the six unwritten leaves, a warning is exactly a lost entry (D-06a)` | `over the eight unwritten leaves, a warning is exactly a lost entry` (legacy id dropped) |
| `AuditLostAgreement.test.ts:79` | `two leaves warn without losing the entry (D-06a)` | `three leaves warn without losing the entry` (legacy id dropped; row `Written.CommitShed` added, zero checks over all six lost series on it and on the two siblings) |
| `AuditWriteExits.test.ts:43`, `Metrics.test.ts:238` | `ExitSpec` literal without `shed` | gains `shed: "none"` (required field) |

`AuditWriteOutput.test.ts` gained `ZERO`'s four series, its "seventeen-series" comment, and four new `BY_LEAF` rows: additions, not moves. The describe line carrying `(ARCH-95, D-11)` was left as it was. No RED regression moved; no row of class (c).

## Property

Describe `PROPERTY: a record is never silently dropped (ADR-QD-219)`: `FastCheck.sample`, seed `2026`, 40 runs, zero to twelve records, random Ok/Fail stage/write/commit replies per evaluation id (ids 0 to 4, so repeats), staging wired or not, `failureThreshold` 1 or 2. Asserts one `onOutcome` per record in order with its entry, the writes total once per record, the trail holds exactly the `Written` outcomes, the lost total equals the `Lost` outcomes, and each `Lost` outcome has an `audit entry dropped` Warn line with its `evaluationId`. A probe over the 40 runs saw 13 of the 14 non-refused paths; `Written.CommitShed` needs a trail write that is slow while another record sheds staging, which an Ok/Fail reply cannot express, and the matrix covers it.

## Verification

- `pnpm vitest run packages/audit`: 37 files, 824 tests passed. The matrix describe has 19 passing tests (18 rows plus the table shape), the property describe 2, the staging-breaker describe 7.
- `pnpm typecheck` and `pnpm lint` (house-style 656 files clean) pass.
- `PORT_DOUBLE_BUDGET` and `AUDIT_HAND_LAYER_BUDGET` untouched (`git diff` of `scripts/check-house-style.mjs` against the phase base shows no line for either). No plan id, decision id or requirement id in an added line under `packages/audit/test`.

## Deviations from Plan

**1. [Rule 3 - Blocking] Task 2's class (b) edits to `AuditLostAgreement.test.ts` landed in Task 1's commit**
- **Found during:** Task 1
- **Issue:** `LEAVES` is a record typed by `LeafPath`, so once `LeafPath` gained four members the typecheck failed; Task 1's verify also runs that file, whose count and `lostMoved` sum the new leaves falsify.
- **Fix:** made the same edits Task 2 names (entries, counts, sum, retitles, `Written.CommitShed` row, header sentence) in Task 1's commit; Task 2's commit holds the matrix alone.
- **Files modified:** `packages/audit/test/AuditLostAgreement.test.ts`
- **Commit:** `6d59d314`

Otherwise none: the plan was executed as written.

## Known Stubs

None.

## Threat Flags

None.

## Self-Check: PASSED

Commits `6d59d314`, `6f6db1ec` and `6892dbd6` are ancestors of HEAD; the eight test files above exist with the changes described.
