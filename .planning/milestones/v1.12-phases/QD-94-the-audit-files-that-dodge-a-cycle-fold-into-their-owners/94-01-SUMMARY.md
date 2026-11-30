---
phase: QD-94-the-audit-files-that-dodge-a-cycle-fold-into-their-owners
plan: 01
subsystem: testing
tags: [stryker, mutation-testing, audit, scorer, baseline]

requires:
  - phase: QD-93-hydration-is-tested-through-its-plan
    provides: the 93-mutation.mjs scorer and its base record, ported here
  - phase: QD-91-named-barrels-and-visibility-only-files-folded-away
    provides: the RENAMED fold map, baseSide and the line-weighted coverage comparison
provides:
  - 94-mutation.mjs, the phase scorer (record base|close, check base, compare, examined, coverage base|close, landed x5, self-test)
  - 94-mutation-base.json, the measured mutation base of the nine touched audit files on the unchanged tree
affects: [QD-94 plans 02, 20, 21, 22]

phase_base: 22967ce93438ee28a4192bb381691d62452d6be0
base_record: 214f000907d7cda5b38d1146b2a9404983162183
plan_head_before: 22967ce93438ee28a4192bb381691d62452d6be0
plan_head_after: 214f000907d7cda5b38d1146b2a9404983162183
commits: 1

actuals:
  tokens: 40800
  tasks: 2
  commits: 1

tech-stack:
  added: []
  patterns: ["planted-record self-test that reads no real constant", "fold map RENAMED summed into the base side, target first"]

key-files:
  created:
    - .planning/phases/QD-94-the-audit-files-that-dodge-a-cycle-fold-into-their-owners/94-mutation.mjs
    - .planning/phases/QD-94-the-audit-files-that-dodge-a-cycle-fold-into-their-owners/94-mutation-base.json
  modified: []

key-decisions:
  - "Plan commits are located by exact subject (plus order) for coverage-base, surface-base, close and coverage-close, not by position: plan 01's own metadata commit also matches the plan-subject pattern and sits between plan 01's and plan 02's commits"
  - "A beyond-count Ignored mutant needs a STATIC_PROVEN entry and, independently, an Ignored mutant of AuditEntry.ts or AuditWriteOutcome.ts on an added line needs an EXAMINED entry; the two rules do not substitute for each other"
  - "EXAMINED entries are copied from `examined <report.json>`, which resolves a reported test name to the existing it/test title it ends in, so killedBy is checkable against packages/audit/test"

requirements: [WX-05]
requirements-completed: []

duration: 10 min
completed: 2026-11-27
status: complete
---

# Phase 94 Plan 01: The mutation base of the nine touched audit files Summary

**The phase scorer (fold map `RENAMED`, close-clean rule, examined record, coverage and landed judges, 190-case planted self-test) and the mutation base of the nine audit files, measured on the unchanged tree and committed first.**

## Accomplishments

- `phase_base` is `22967ce93438ee28a4192bb381691d62452d6be0`, on `arch-wave-17`. The planning anchor `5faf4706` is its ancestor and nothing outside `.planning/` differs between them.
- The base was measured on the unchanged tree with exactly `EXACT.base`; the run took 38 seconds, stdin closed, nothing else running. `check base` judged the record before its commit, and `landed base` judges it again with its commit.
- `94-mutation.mjs` carries the whole scorer. `--self-test` ends `self-test: 190 passed`, drives every judge on planted records and reads no real constant; oxlint is clean; the script names no literal phase directory.
- The base is committed alone and first: `214f0009` `docs(94-01): record the mutation base`, a child of `phase_base`, holding exactly the scorer and its record, with the one trailer. No test, script, spec or source file outside `.planning/` has moved.

## base_record

Commit `214f000907d7cda5b38d1146b2a9404983162183`. Invocation (`EXACT.base`):
`pnpm exec stryker run stryker.audit.mjs --mutate packages/audit/src/AuditEntry.ts,packages/audit/src/CodecMade.ts,packages/audit/src/HostBatch.ts,packages/audit/src/ArchiveFacts.ts,packages/audit/src/Retention.ts,packages/audit/src/AuditArchive.ts,packages/audit/src/AuditWriteOutcome.ts,packages/audit/src/UnwrittenRow.ts,packages/audit/src/AuditWriteReport.ts`

| File | killed | survived | noCoverage | timeout | ignored | valid |
| ---- | -----: | -------: | ---------: | ------: | ------: | ----: |
| AuditEntry.ts | 13 | 0 | 0 | 0 | 6 | 13 |
| CodecMade.ts | 5 | 0 | 0 | 0 | 1 | 5 |
| HostBatch.ts | 38 | 0 | 0 | 0 | 1 | 38 |
| ArchiveFacts.ts | 54 | 0 | 0 | 0 | 4 | 54 |
| Retention.ts | 61 | 0 | 0 | 0 | 1 | 61 |
| AuditArchive.ts | 78 | 0 | 0 | 0 | 14 | 78 |
| AuditWriteOutcome.ts | 2 | 0 | 0 | 0 | 6 | 2 |
| UnwrittenRow.ts | 4 | 0 | 0 | 0 | 7 | 4 |
| AuditWriteReport.ts | 84 | 0 | 0 | 0 | 84 | 84 |

All 339 valid mutants are killed (100.00).

**Open mutants of the three `CLOSE_CLEAN` files (`AuditEntry.ts`, `AuditWriteOutcome.ts`, `HostBatch.ts`):** none. Survived 0 and NoCoverage 0 in all nine files, so plan 20 has nothing inherited to kill; the close must simply not introduce one.

**Cross-check prints (printed beside each record, judged none):**

| File | re-taken | record |
| ---- | -------- | ------ |
| CodecMade.ts | 5/5 | 89-mutation-close.json 5/5 |
| HostBatch.ts | 38/38 | 89-mutation-close.json 38/38 |
| ArchiveFacts.ts | 54/54 | 91-mutation-close.json 54/54 |

**Ignored mutants of the two files that fold away** (their kills move to the fold targets, D-27):

- `CodecMade.ts` line `export const isCodecMade = (entry: unknown): boolean =>`: `ArrowFunction () => undefined` (the guard's expression arrow; its kill moves to `AuditEntry.ts`).
- `UnwrittenRow.ts`:
  - `const lostRow = (lost: LostWord): UnwrittenRow => ({ durability: "Lost", lost });`: `ArrowFunction () => undefined`
  - `const STAGING_ONLY: UnwrittenRow = { durability: "StagingOnly" };`: `ObjectLiteral {}` and `StringLiteral ""`
  - `Match.tagsExhaustive({`: `ObjectLiteral {}`
  - `NotWired: () => lostRow("not_wired"),`, `Staged: () => STAGING_ONLY,`, `StageFailed: () => lostRow("failed"),`: `ArrowFunction () => undefined` each

Also recorded for the fold targets' own sides: `HostBatch.ts` holds one Ignored arrow, `const isCodecMadeRow = (entry: unknown): entry is AuditEntry => isCodecMade(entry);` (it vanishes under the removed-mutant rule when the fold deletes the line); `AuditEntry.ts` holds six (the `encodeAuditEntry` span name string, the wire struct's object literal, and the decoder options' object, string and array literals); `AuditWriteOutcome.ts` holds six (`durability`'s arrow, the `durabilityOf` `Match.tagsExhaustive({` object literal and its four arm arrows).

**Measured, not expected:** the context's three figures (`CodecMade.ts` 5/5, `HostBatch.ts` 38/38, `ArchiveFacts.ts` 54/54) were reproduced exactly. `AuditEntry.ts` (13) and `AuditWriteOutcome.ts` (2) hold few valid mutants because most of their lines are static; `AuditWriteOutcome.ts` at 2 valid mutants means its close score is only weakly constrained by the score and is held by the `CLOSE_CLEAN` rule and by `EXAMINED`. `AuditWriteReport.ts` has as many Ignored mutants (84) as valid ones.

## Task Commits

1. Task 1 (tracer) and Task 2: `214f0009` `docs(94-01): record the mutation base` (the plan commits its scorer and record together, as the plan's subject table fixes: one commit for both tasks)

## Deviations from Plan

None - plan executed exactly as written.

Decided autonomously where the plan left a choice:

- `requirements-completed` is left empty although the plan lists `WX-05`: the plan records only the base, and the orchestrator's `phase.complete` marks requirements.
- `landed coverage-base|surface-base|close|coverage-close` find their commit by exact subject and check order, because the workflow's `docs(94-01): complete ...` commit also matches the plan-subject pattern and sits between plan 01's and plan 02's commits (a position-based check, as phase 93's, would read it as plan 02's).
- `titlesOf` is a textual reading of `it`/`test` calls (documented shortcut in the file): a title built from a template substitution or passed through `it.layer(...)(...)` is not read; plan 20 names a killing title it can find, and `compare` fails any `killedBy` the reader cannot find.
- The pre-existing empty root `.vitest/` directory was removed with a plain command at the end of the plan.

## Known Stubs

None.

## Threat Flags

None. The two files are planning artifacts; no endpoint, auth path, file access pattern or schema at a trust boundary was added.

## Self-Check: PASSED

- `94-mutation.mjs` and `94-mutation-base.json` exist in the phase directory.
- Commit `214f0009` is an ancestor of HEAD, a child of `phase_base`, holds exactly those two files and ends with the one trailer.
- `node 94-mutation.mjs landed base` prints `landed base: ok`; `--self-test` ends `self-test: 190 passed`; oxlint is clean.
- `git status --porcelain -- packages spec scripts` prints nothing; no `.stryker-tmp/` or `.vitest/` remains.
