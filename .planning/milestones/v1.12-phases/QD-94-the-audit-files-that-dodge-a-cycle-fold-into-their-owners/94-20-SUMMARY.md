---
phase: QD-94-the-audit-files-that-dodge-a-cycle-fold-into-their-owners
plan: 20
subsystem: mutation
tags: [stryker, mutation-close, ignore-static, examined, records]
requires:
  - phase: QD-94 plan 01
    provides: the mutation base, the scorer (`94-mutation.mjs`), RENAMED, CLOSE_CLEAN, EXAMINED
  - phase: QD-94 plans 12, 13, 15
    provides: the folds the close is measured on (codec-made record into AuditEntry.ts, unwritten row into AuditWriteOutcome.ts)
provides:
  - 94-mutation-close.json, the close of the seven touched audit files
  - EXAMINED, the eight Ignored mutants of the folded lines each recorded Killed by a named test
affects: [QD-94 plan 21, QD-94 plan 22]

phase_base: 22967ce93438ee28a4192bb381691d62452d6be0
plan_head_before: 5c6096d9e27ceeb4b0a4d39f112eff90ff81dd0e
plan_head_after: 8756aa310942bf71615060b03b9cf7721487b79e
commits: 1

actuals:
  tokens: 9300
  tasks: 2
  commits: 1

tech-stack:
  added: []
  patterns: ["a static mutant whose first recorded killer has a templated test title is cited by the plain-titled test that was seen to fail on the hand-applied mutant"]

key-files:
  created:
    - .planning/phases/QD-94-the-audit-files-that-dodge-a-cycle-fold-into-their-owners/94-mutation-close.json
  modified:
    - .planning/phases/QD-94-the-audit-files-that-dodge-a-cycle-fold-into-their-owners/94-mutation.mjs

key-decisions:
  - "No kill commit: the close found no Survived or NoCoverage mutant and no fallen score, and every static mutant of an added line was Killed, so the optional `test(94-20): kill the open mutants of the folded audit modules` commit and its madge line do not exist (the plan's own condition)"
  - "The two Ignored mutants of `STAGING_ONLY`'s object literal were first killed, in the hand run, by a test whose title is a template (`${row.leaf}: ${row.emits}`), which no title list can name; they are cited by the existing plain test `Staged: staging only, with no word`, after seeing that test alone fail on each hand-applied mutant on a scratch clone (decided autonomously)"

requirements-completed: []

duration: 12 min
completed: 2026-11-27
status: complete
---

# Phase 94 Plan 20: The mutation close Summary

Stryker on the folded tree scores 100% over the seven touched audit files with nothing open, every score at or above its base side through the fold map, and the eight static mutants the folds moved or added all Killed by named tests.

## Accomplishments

- Normal close, `EXACT.close` run alone, background, stdin closed, exit 0, final score 100.00: `AuditEntry.ts` 17/17, `HostBatch.ts` 38/38, `ArchiveFacts.ts` 54/54, `Retention.ts` 61/61, `AuditArchive.ts` 78/78, `AuditWriteOutcome.ts` 6/6, `AuditWriteReport.ts` 84/84. No Survived, no NoCoverage, no Timeout.
- `compare` against the base through RENAMED: `AuditEntry.ts` 18/18 (itself plus `CodecMade.ts`) to 17/17 (the guard's own mutant moved into the file and its source's killed mutants were deleted with it), `AuditWriteOutcome.ts` 6/6 against 6/6 (itself plus `UnwrittenRow.ts`), every other file equal to itself. `CLOSE_CLEAN` files (`AuditEntry.ts`, `AuditWriteOutcome.ts`, `HostBatch.ts`) hold no open mutant; `HostBatch.ts` lost its one Ignored mutant (1 to 0), no file gained one.
- Static hand run with a scratch config in the scratchpad spreading `stryker.audit.mjs` with `ignoreStatic: false`, over `AuditEntry.ts` and `AuditWriteOutcome.ts`, on the main tree: 8 Ignored mutants of the close on added lines, all Killed.
- `EXAMINED` filled with those eight (file, line text, mutator, replacement, status `Killed`, an existing test title), `--self-test` 190 passed, `compare` passes, `landed close` ok.

### The eight examined mutants

| File:line | Mutant | Killed by |
| --------- | ------ | --------- |
| `AuditEntry.ts:164` | `isCodecMade`'s arrow to `() => undefined` | `sequenced, unsequenced and mixed entries, in any order, with or without keyMaterial` |
| `AuditWriteOutcome.ts:73` | `lostRow`'s arrow to `() => undefined` | `DecisionSink.record never fails, even when the trail port write fails` |
| `AuditWriteOutcome.ts:74` | `STAGING_ONLY` object literal to `{}` | `Staged: staging only, with no word` |
| `AuditWriteOutcome.ts:74` | `STAGING_ONLY` string literal to `""` | `Staged: staging only, with no word` |
| `AuditWriteOutcome.ts:86` | `unwrittenRow`'s `tagsExhaustive` object literal to `{}` | `DecisionSink.record never fails, even when the trail port write fails` |
| `AuditWriteOutcome.ts:87` | `NotWired` arm to `() => undefined` | `DecisionSink.record never fails, even when the trail port write fails` |
| `AuditWriteOutcome.ts:88` | `Staged` arm to `() => undefined` | `with staging wired, a write failure leaves the staged entry un-discarded` |
| `AuditWriteOutcome.ts:89` | `StageFailed` arm to `() => undefined` | `while open, a staging failure is a genuine, unrecoverable loss too` |

This makes ADR-QD-207's "four static mutants killed by a named test" true: `isCodecMade`'s arrow, `lostRow`'s arrow, `STAGING_ONLY`'s object literal and `unwrittenRow`'s `tagsExhaustive` object literal are rows 1, 2, 3 and 5 above, each Killed.

## Task Commits

1. Tasks 1 and 2 (the measurement, the hand run, EXAMINED, the record): `8756aa31` `docs(94-20): record the mutation close` (`94-mutation-close.json`, `94-mutation.mjs`; one trailer; its `head` is the parent `5c6096d9`).

No `test(94-20)` commit exists, by the plan's own condition.

## Deviations from Plan

None - plan executed exactly as written. Two points the plan leaves to judgment:

- The hand run attributed the two `STAGING_ONLY` mutants to a parameterised test whose title is a template, so the first killer cannot be a cited title. Instead of adding a test (the existing `Staged: staging only, with no word` already pins the row exactly), the mutants were applied by hand on a scratch clone (`{}` and `""`) and `packages/audit/test/UnwrittenRow.test.ts` was run: exactly that one test failed in each case, and the unmutated clone passed 15 of 15. The scratch clone was removed with `scratch-clean`; nothing from it was written to `94-RED-EVIDENCE.md` (the file stays untouched, as the plan says when no kill test is written).
- The hand run also reports one Survived mutant that is not on a line the phase added: `AuditEntry.ts:183`, `Effect.fn("qadi.audit.encodeAuditEntry")` with its span name replaced by `""`. It is the base's own Ignored mutant (the base's `AuditEntry.ts:144`, carried through the fold, same count of its kind), hidden by `ignoreStatic` before and after, so it is outside D-27's added-line scope and the scorer counts it as zero new. Recorded here, not fixed.

## Issues Encountered

None. Two other static results are in the hand-run report and are not survivors: `AuditEntry.ts:199` `ObjectLiteral -> {}` and `StringLiteral -> ""` end as `RuntimeError` (the decoder refuses an `unknownKeys` it does not recognise at import, so the mutated module never loads); they sit on a line the phase did not add.

## Known Stubs

None.

## Threat Flags

None.

## Self-Check: PASSED

- `94-mutation-close.json` exists and `landed close` printed `landed close: ok`; the close commit `8756aa31` is an ancestor of HEAD and carries exactly one trailer.
- `compare` and `--self-test` (190 passed) pass; `circular` reports 4 code commits each with its madge line (unchanged by this plan).
- `git status --porcelain -- packages stryker.audit.mjs` is empty; no `.stryker-tmp/`, root `.vitest/` or scratch child remains (`scratch-clean --check` ok); the scratch static config lives only in the session scratchpad.
