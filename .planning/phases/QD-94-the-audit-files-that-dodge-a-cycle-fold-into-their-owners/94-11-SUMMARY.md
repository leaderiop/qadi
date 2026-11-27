---
phase: QD-94-the-audit-files-that-dodge-a-cycle-fold-into-their-owners
plan: 11
subsystem: testing
tags: [foreign-rows, codec-made, admitRows, structuredClone, evidence]
requires:
  - phase: QD-94 plan 04
    provides: 94-check.mjs foreign-held, rows and circular modes
  - phase: QD-94 plan 05
    provides: 94-ROWS.md, the base titles ledger
  - phase: QD-94 plan 10
    provides: the earlier-phase ledger rehearsed to move at this commit
provides:
  - one appended describe in ForeignRows.test.ts, 15 tests, pinning that a row's bare prototype, its imitation and its structured clone are refused by all five readers at their index, alone and after a row the codec made, and on a repeated question
  - the 47 base titles of ForeignRows.test.ts set to kept in 94-ROWS.md and the block's two titles listed under its added section
  - the new rows seen failing on variant A and variant C, and the madge verdict of the test commit (none, 246 files), under ## Plan 11 of 94-RED-EVIDENCE.md
affects: [QD-94 plan 12, QD-94 plan 14, QD-94 plan 19]

phase_base: 22967ce93438ee28a4192bb381691d62452d6be0
plan_head_before: 08eee9fbb47d5549a44be2b8184e138c4ed41f8f
plan_head_after: ba1248d626f5bb6a0786853ad415895bb4d0528c
commits: 2

actuals:
  tokens: 8500
  tasks: 2
  commits: 2

tech-stack:
  added: []
  patterns: ["a literal table of readers crossed with a literal table of foreign rows, one template-titled it per pair, each reader's answer pinned as a literal and the lone question asked twice for idempotency"]

key-files:
  created:
    - .planning/phases/QD-94-the-audit-files-that-dodge-a-cycle-fold-into-their-owners/94-11-SUMMARY.md
  modified:
    - packages/audit/test/ForeignRows.test.ts
    - .planning/phases/QD-94-the-audit-files-that-dodge-a-cycle-fold-into-their-owners/94-ROWS.md
    - .planning/phases/QD-94-the-audit-files-that-dodge-a-cycle-fold-into-their-owners/94-RED-EVIDENCE.md

key-decisions:
  - "The block restates retentionInvalid and rowRefused inside its own describe, as the retention describe states them, so no base line changes and foreign-held holds (decided autonomously)"
  - "The three foreign rows are typed AuditEntry through three typed consts, with no cast and no test-only export of the row class (decided autonomously)"

requirements-completed: []

duration: 15 min
completed: 2026-11-27
status: complete
---

# Phase 94 Plan 11: The foreign rows refused by every reader Summary

Fifteen tests, appended after the last line of `ForeignRows.test.ts`, pin that `admitRows`, `archiveAuditTrail`,
`verifySequenceIntegrity`, `planRetention` and `planPurge` each refuse a row's bare prototype, its imitation and its structured
clone at the right index, green on the unchanged phase base and seen failing on both guard variants.

## Accomplishments

- `a row's prototype or its structured clone is refused by every function that takes rows`: a literal table of three foreign rows
  (`Object.create(Object.getPrototypeOf(good))`, the same with `Object.getOwnPropertyDescriptors(good)`, `structuredClone(good)`)
  crossed with a literal table of five readers. Each reader pins its own literal answer: `EntryNotMadeByCodec` inside
  `ArchiveInputInvalid` for the writer and the integrity check, inside `RetentionInputInvalid` for the two retention functions, and
  the bare `{ _tag: "EntryNotMadeByCodec", index }` for `admitRows`. Each test asks at index 0 alone, at index 1 after `good`, and
  again alone (the idempotency claim). Plain `it`, no concurrency.
- `94-ROWS.md`: the 47 base titles of `ForeignRows.test.ts` are `kept`; the describe title and the template `it` title are listed
  under `### added`.
- `94-RED-EVIDENCE.md` `## Plan 11`: variant A and variant C both `seen failing`; `seen-failing … --under …` confirms all 15 titles.
- The earlier-phase checks still print all 82 runs matching after the test commit (the `91-pinned-check.mjs` rows move at this
  commit by design, and the rehearsal predicted them).

## Measurements

- `ForeignRows.test.ts` ran 54 tests, 39 base plus 15 new. The plan's "62 passing" counted the 8 base `describe` titles as tests
  (47 titles); vitest counts tests only. The ledger cross-check (47 base titles, 39 tests) is the one that holds.
- Variant A (the guard answers `Predicate.isObjectKeyword(entry)` alone): all 15 new titles red, plus 9 existing
  `ForeignRows.test.ts` titles and `RowListAdmission.test.ts` X3 and X4. The plan states only "every new row red"; the 9 existing
  are recorded as measured.
- Variant C (the guard checks `record` and `sequenceNumber`): the 10 imitation and clone titles red (the 5 bare-prototype titles
  stay green, as there is no `record` property to find), plus 5 existing `ForeignRows.test.ts` titles and X3 and X4. This matches
  the plan's count exactly.
- Madge on the test commit: no circular dependency in 246 files.

## Deviations from Plan

None - plan executed exactly as written. (The test count above is a correction of the plan's arithmetic, not a deviation of the work.)

## Known Stubs

None.

## Threat Flags

None. The plan's threat T-94-10 is mitigated as stated (the fifteen literal-answer tests, each seen failing before any fold), and
T-94-11 by `foreign-held` holding from this commit (it prints its pass line at HEAD).

## Self-Check: PASSED

- `packages/audit/test/ForeignRows.test.ts` found; `94-ROWS.md`, `94-RED-EVIDENCE.md` found.
- Commits 852d3e60 (test) and ba1248d6 (docs) are ancestors of HEAD; each holds exactly one trailer.
- `foreign-held`, `rows`, `scan-ids`, `scan-forbidden`, `evidence --plan 11 foreign-rows`, `seen-failing … --under …`, `circular`,
  `scratch-clean --check` and `94-earlier-checks.mjs` all exit 0; `tsc -p tsconfig.test.json` is clean.
