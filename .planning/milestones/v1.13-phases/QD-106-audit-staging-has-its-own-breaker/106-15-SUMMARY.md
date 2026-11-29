---
phase: QD-106-audit-staging-has-its-own-breaker
plan: 15
subsystem: audit
tags: [gap-closure, circuit-breaker, staging, test-harness, metrics]
requires: ["106-14"]
provides:
  - "the stage and commit breaker metrics pinned through their exports, with the id-literal budget moved alongside"
  - "a test row showing the three breakers move independently, each on its own metric"
  - "a harness whose commit-shed scene opens the commit breaker with a failing commit"
  - "every moved assertion of the three-breaker inventory settled and recorded"
affects: ["106-17", "106-18", "106-19", "106-20"]
tech-stack:
  added: []
  patterns: ["one scripted reply function per port call (trail, stage, commit), shared by both harnesses"]
key-files:
  created: []
  modified:
    - packages/audit/test/Metrics.test.ts
    - scripts/check-house-style.mjs
    - packages/audit/test/CircuitBreakerTable.test.ts
    - packages/audit/test/AuditDecisionSinkLive.test.ts
    - packages/audit/test/driveExit.ts
    - packages/audit/test/observeLeaf.ts
    - packages/audit/test/AuditLostAgreement.test.ts
    - packages/audit/test/AuditWriteExits.test.ts
    - packages/audit/test/AuditSinkDeadline.test.ts
    - packages/audit/test/AuditWriteOutput.test.ts
    - packages/audit/test/AuditWriteOutcome.test.ts
    - packages/audit/src/AuditWriteOutcome.ts
    - .planning/phases/QD-106-audit-staging-has-its-own-breaker/106-RED-EVIDENCE.md
key-decisions:
  - "The harness's commit-shed scene opens the commit breaker with a record whose commit fails, sent before the target, so nothing is held and no field of a spec is overridden for the target."
  - "The deadline loop keeps failureThreshold 1 and its trail-row count; its assertion moves to the second outcome each leg now ends on."
status: complete
requirements-completed: []
plan_head_before: c3f3bb09d4da5140b75753326d54ad33b6f000d2
plan_head_after: 91dc3ff53496f6b259b129807f4900a849d3c06f
commits: 3
duration: 25min
completed: 2026-11-29
actuals:
  tokens: 14000
  tasks: 3
  commits: 3
---

# Phase 106 Plan 15: Settle the suite after three breakers Summary

Both new breaker metrics are pinned through their exports, the three breakers are shown to move independently, and the shared harness reaches its commit-shed leaf through a real open commit breaker instead of a held write; the whole audit suite is green (826 of 826).

## Commits

- `c1b76d2f` `test(106-15): the stage and commit metrics pinned, and three breakers shown independent` (Task 1).
- `d1b0dafe` `test(106-15): the harness opens the commit breaker with a failing commit, and the matrix's commit-shed column is real` (Task 2).
- `91dc3ff5` `test(106-15): the shed words and the deadline loop name the breaker that opened` (Task 3).

## Result

- `Metrics.test.ts` pins `stageBreakerTransitionsTotal` and `commitBreakerTransitionsTotal` (id, `Frequency`, description); `METRIC_ID_LITERAL_BUDGET` for the file is 6 with its comment, in the same commit. `PORT_DOUBLE_BUDGET` and `AUDIT_HAND_LAYER_BUDGET` are not touched.
- `CircuitBreakerTable.test.ts`: the announce-to-its-own-metric row also reads the commit metric.
- `AuditDecisionSinkLive.test.ts`: describe renamed; `the three breakers move independently, each on its own metric` covers stage-only `{0,1,0}`, write-only `{1,0,0}`, stage-and-write `{1,1,0}` and commit-only `{0,0,1}` (paths `["Written/CommitFailed", "Written/CommitShed"]`, 2 rows); the unwired row reads both new metrics and asserts neither moved.
- IN-03 closed: `driveExit.ts` no longer has `HeldLatches` or the held-write branch; `trailReplyFor` no longer overrides the target's write; `commitReplyFor` is new; `sendTarget` loses its `held` parameter; `observeLeaf.ts` loses the latches and the span special case (the span is always the last `qadi.audit.record` after the snapshot).
- IN-04 closed: `specOf`'s arms are typed `(): ExitSpec => …` with no `as const`, and the commit-shed column is `shed: "commit"` under every trail outcome; the eighteen expected rows are unchanged and all pass.
- `AuditWriteOutcome.ts` doc lines (33, 39, 63) now name the stage or the commit breaker.

## Settled rows of `## Moved assertions (three breakers)`

All eleven were class (b); none was (c).

| file:line | title | what moved | before | after |
| --------- | ----- | ---------- | ------ | ----- |
| `AuditSinkDeadline.test.ts:311-325` | a ${label} past the deadline changes only the staging status and does not move the breaker | assertion (fixture kept) | `[outcome, "Written/StageShed"]` for both legs | `[outcome, shed]`: `Written/StageShed` for the stage leg, `Written/CommitShed` for the commit leg |
| `AuditWriteExits.test.ts:151` | wired, commit breaker open, write ok | fixture (harness) and title | the scene held the target's write | the shed record's failing commit opens the commit breaker; expected `Written.CommitShed` is the original value |
| `AuditLostAgreement.test.ts:97` | Written.CommitShed: warns, durability Trail, no lost counter | fixture (harness) | none; the harness change brings the expected `["Warn"]` back | unchanged expectation |
| `AuditLostAgreement.test.ts` matrix `written x commit shed` | written × commit shed: Written.CommitShed | fixture (harness) | none; expected `Written.CommitShed` | unchanged expectation |
| `AuditWriteOutput.test.ts:195` | Written.CommitShed: one warning, … | fixture (harness) and assertion (word) | `…, because the staging breaker is open` | `…, because the commit breaker is open` |
| `AuditWriteOutput.test.ts:206` | WriteFailed.StageShed: one warning, Lost, lost.write_failed.shed | assertion (word) | `… and staging breaker open` | `… and stage breaker open` |
| `AuditWriteOutput.test.ts:215` | Skipped.StageShed: one warning, Lost, lost.skipped_open.shed | assertion (word) | `… and staging breaker open` | `… and stage breaker open` |
| `AuditWriteOutcome.test.ts:102` | Written, commit shed: its projection is exactly the documented report | assertion (word) | `…because the staging breaker is open` | `…because the commit breaker is open` |
| `AuditWriteOutcome.test.ts:162` | WriteFailed, stage shed: … | assertion (word) | `… and staging breaker open` | `… and stage breaker open` |
| `AuditWriteOutcome.test.ts:222` | Skipped, stage shed: … | assertion (word) | `… and staging breaker open` | `… and stage breaker open` |
| `Metrics.test.ts` | the stage breaker's transitions metric is declared once, with its own id | assertion, test split | staging id and description | stage id and description, plus a sibling commit test |

The harness's scene change moved no expected value: every leaf, the matrix and the exits table keep the values they had on the phase base. The words were copied from `AuditWriteReport.ts` (`COMMIT_SHED`, `LOST_CLAUSE.shed`). Final edits with their reasons: `106-RED-EVIDENCE.md` `### Final edits (three breakers)`; the GREEN record: `## GREEN (three breakers)`.

## Retitles

- `AuditDecisionSinkLive.test.ts`: describe `the stage and commit breakers (ADR-QD-219)`; `…while its stage is the stage probe…` (two tests); `the stage breaker opens at failureThreshold stage failures, not one before`; `a record at the stage breaker's reset is its probe; one a millisecond before is shed`; `with no staging port, neither the stage nor the commit breaker exists`; `the three breakers move independently, each on its own metric`.
- `AuditWriteExits.test.ts`: `wired, stage breaker open, write ok`; `wired, commit breaker open, write ok`; `wired, stage breaker open, write fails`; `wired, stage breaker open, trail breaker open`.
- `Metrics.test.ts`: two tests, the stage's and the commit's, in place of the staging one.
- Kept: `a hung stage: once the staging breaker is open, a record with the trail breaker open settles without waiting`, the only line left naming `staging breaker` in `packages/audit/src` and `packages/audit/test`.

## Verification

- `pnpm vitest run packages/audit`: 37 files, 826 tests, 826 passed, 0 failed, 0 unloaded; the three regressions of `a record does not wait on a staging store its breaker has shed (ADR-QD-219)` pass.
- `pnpm typecheck`, `pnpm lint` (house-style: 656 files clean) and `pnpm test:tstyche` (83 files; 454 passed, 2 skipped by design) pass.

## Deviations from Plan

None - plan executed exactly as written. No RED regression and no owner-approved test was edited.

## Left for later plans

- `packages/audit/README.md:109` still names the old staging metric (plan 106-19); the spec's old metric name in `spec/invariants.md` and `spec/traceability.md` (plan 106-20).

## Known Stubs

None.

## Threat Flags

None.

## Self-Check: PASSED

- Commits `c1b76d2f`, `d1b0dafe`, `91dc3ff5` are ancestors of HEAD; `106-RED-EVIDENCE.md` contains `## GREEN (three breakers)` and `### Final edits (three breakers)`.
- `grep -c 'Metrics.test.ts": 6' scripts/check-house-style.mjs` is 1; `HeldLatches` and `as const` no longer appear in the harness files or `AuditLostAgreement.test.ts`.
