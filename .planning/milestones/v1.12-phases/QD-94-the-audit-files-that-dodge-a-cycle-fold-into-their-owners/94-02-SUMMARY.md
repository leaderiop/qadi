---
phase: QD-94-the-audit-files-that-dodge-a-cycle-fold-into-their-owners
plan: 02
subsystem: testing
tags: [coverage, public-surface, madge, baseline, audit]

requires:
  - phase: QD-94 plan 01
    provides: 94-mutation.mjs (coverage base, landed coverage-base and surface-base) and the mutation base
provides:
  - 94-coverage-base.json, the audit coverage totals and the nine touched files' counts at phase_base
  - 94-surface-base.json, the built public surface at phase_base
  - the api-surface (943) and madge (246 files, no cycle) counts at phase_base
affects: [QD-94 plans 03 to 22, the coverage close, the barrel check, each fold's madge judgement]

phase_base: 22967ce93438ee28a4192bb381691d62452d6be0
plan_head_before: 1c2b968bd3eda1c86a9ddc6e786bb52f70ee477c
plan_head_after: 59b638ca1dd46ed16d9d41ea39bc543070cbffd5
commits: 2
coverage_base: "audit 23 files, lines 100 functions 100 branches 100 statements 100; nine touched files in 94-coverage-base.json (b1115858)"
surface_base: "59b638ca1dd46ed16d9d41ea39bc543070cbffd5, @qadi/audit 72 names; api-surface: 943 export(s) documented across 9 package(s)"
madge_base: "Processed 246 files, No circular dependency found (246 files)"

actuals:
  tokens: 28000
  tasks: 2
  commits: 2

tech-stack:
  added: []
  patterns: ["base records measured on the tree equal to phase_base outside .planning, committed alone, judged by `landed`"]

key-files:
  created:
    - .planning/phases/QD-94-the-audit-files-that-dodge-a-cycle-fold-into-their-owners/94-coverage-base.json
    - .planning/phases/QD-94-the-audit-files-that-dodge-a-cycle-fold-into-their-owners/94-surface-base.json
  modified: []

key-decisions:
  - "`packages/audit/src/index.ts` is unmeasured by construction: the root vitest coverage excludes it (and the recorded command passes `--coverage.exclude=packages/audit/src/index.ts`) because it is a barrel of named re-exports with no logic; it is named here rather than edited into the record, which is the committed scorer's output"
  - "The surface snapshot's 948 exports over 10 entries and `check-api-surface`'s 943 over 9 packages are two different counts of two different things (the snapshot also counts the `@qadi/devtools/react` entry point and counts value/type/both names per entry); the 943 the plan requires is the api-surface figure"

requirements: [WX-05, WX-03]
requirements-completed: []

duration: 6 min
completed: 2026-11-27
status: complete
---

# Phase 94 Plan 02: The coverage, surface, api-surface and madge bases Summary

**The audit coverage base (23 files, 100 on all four totals), the built public surface at `phase_base` and the api-surface (943) and madge (246 files, no cycle) counts, each measured on the unchanged tree and the two records committed alone, coverage first.**

## Accomplishments

- With nothing outside `.planning/` changed since `phase_base` (`22967ce9`) and no vitest, build or Stryker process running, `94-mutation.mjs coverage base` ran the audit tests with path-filtered coverage from the root (37 test files, 734 tests passed) and wrote `94-coverage-base.json`. Committed alone as `b1115858` `docs(94-02): record the coverage base`; `landed coverage-base` prints `ok`.
- `pnpm build` (exit 0), then `surface-diff.mjs snapshot ... --phase-base 22967ce9` wrote `94-surface-base.json`, committed alone as `59b638ca` `docs(94-02): record the surface base` after the coverage commit; `landed surface-base` prints `ok`.
- `git status --porcelain -- packages spec scripts` prints nothing. No threshold, `vitest.config.ts` or `stryker.audit.mjs` was touched.

## coverage_base

Head and `phase_base` both `22967ce93438ee28a4192bb381691d62452d6be0`. Audit package: 23 files, lines 100, functions 100, branches 100, statements 100 (floor 90).

`packages/audit/src/index.ts` is unmeasured, with its reason: it is excluded from coverage by the root `vitest.config.ts` and by the measuring command, being a barrel of named re-exports with no executable logic of its own (D-28).

The nine touched files (covered/total, equal on both sides everywhere):

| File | lines | functions | branches | statements |
| ---- | ----: | --------: | -------: | ---------: |
| AuditEntry.ts | 20/20 | 3/3 | 4/4 | 21/21 |
| CodecMade.ts | 6/6 | 2/2 | 2/2 | 6/6 |
| HostBatch.ts | 27/27 | 4/4 | 12/12 | 29/29 |
| ArchiveFacts.ts | 28/28 | 7/7 | 19/19 | 29/29 |
| Retention.ts | 37/37 | 7/7 | 14/14 | 40/40 |
| AuditArchive.ts | 64/64 | 11/11 | 26/26 | 68/68 |
| AuditWriteOutcome.ts | 9/9 | 5/5 | 0/0 | 10/10 |
| UnwrittenRow.ts | 6/6 | 4/4 | 0/0 | 7/7 |
| AuditWriteReport.ts | 58/58 | 28/28 | 12/12 | 61/61 |

## surface_base

Commit `59b638ca1dd46ed16d9d41ea39bc543070cbffd5`, the snapshot of the built `lib/` at `phase_base`: 948 exports over 10 entries, the `@qadi/audit` entry holding 72 names (22 of them both value and type). It names `decodeAuditEntry`, `encodeAuditEntry`, `durabilityOf` and `UnwrittenStaging` and none of the package-private names (`landed surface-base` judges both).

api-surface line: `api-surface: 943 export(s) documented across 9 package(s)` (exit 0).

## madge_base

`pnpm circular` (`madge --circular --extensions ts,tsx packages/*/src`): `Processed 246 files (812ms) (68 warnings)` and `No circular dependency found!`. 246 is measured, matching the context's figure.

**Measured, not expected:** every number matches the context (943 and 246). The one figure that differs from a reader's first guess is the snapshot's 948, explained under key-decisions.

## Task Commits

1. Task 1 (tracer): `b1115858` `docs(94-02): record the coverage base`
2. Task 2: `59b638ca` `docs(94-02): record the surface base`

The tracer's verify (`landed coverage-base`) was re-run end to end before Task 2 started: it passed, so the phase expanded.

## Deviations from Plan

None - plan executed exactly as written.

Decided autonomously where the plan left a choice:

- `requirements-completed` is left empty: the plan only records bases, and the orchestrator's `phase.complete` marks requirements (it said not to mark any).
- The root `coverage/`, `packages/*/coverage/` and `reports/vitest-52/` directories already existed, are gitignored and predate this plan (timestamps before it started), so they were left alone; the scorer wrote its own coverage output under the system temp directory and no `.vitest/` was left.

## Known Stubs

None.

## Threat Flags

None. Two planning artifacts only; no endpoint, auth path, file access pattern or schema at a trust boundary was added.

## Self-Check: PASSED

- `94-coverage-base.json` and `94-surface-base.json` exist in the phase directory.
- Commits `b1115858` and `59b638ca` are ancestors of HEAD, each holds exactly its one file and ends with the one trailer, coverage before surface.
- `landed coverage-base: ok`; `landed surface-base: ok`; `git status --porcelain -- packages spec scripts` prints nothing.
