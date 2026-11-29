---
phase: QD-101-a-deny-rule-that-cannot-get-an-answer-refuses
plan: 11
subsystem: spec
tags: [spec, sink-wire, hydration, versioning, adr-qd-214]
requires:
  - phase: QD-101
    provides: "101-05 sink wire v3 (reads 2 and 3), 101-06 hydration payload v3 (reads 3 only)"
provides:
  - "every present-tense sink-wire version statement in the spec says version 3 written, versions 2 and 3 read"
  - "BEH-QD-268 at version 3 with its anchor renamed and its one link updated"
affects: [101-12]
actuals:
  tokens: 9000
  tasks: 2
  commits: 2
plan_head_before: 6b4c8b78ca519eca90502db8d0eb9c91a8b91899
plan_head_after: b1fcbce583a3b2cc4b03d8d8ad18ae28210377b1
tech-stack:
  added: []
  patterns: ["a changed requirement keeps its old wording in a `> Amended in CCR-QD-493` note rather than rewriting history"]
key-files:
  created: []
  modified:
    - spec/behaviors/19-hydration.md
    - spec/behaviors/24-decision-sink.md
    - spec/behaviors/25-inspection.md
    - spec/behaviors/26-decision-stream.md
    - spec/behaviors/27-devtools-timeline.md
    - spec/behaviors/33-audit-pipeline.md
    - spec/overview.md
key-decisions:
  - "Each reworded requirement keeps its previous text in an Amended-in-CCR-QD-493 blockquote (25, 27, 33, 19), the form those documents already use for CCR-QD-182/431"
requirements-completed: [DENY-07]
duration: 12min
completed: 2026-11-27
status: complete
---

# Phase 101 Plan 11: The spec names wire version 3 and payload version 3 Summary

**The sink-wire documents say version 3 is written and versions 2 and 3 are read (a version-2 trace carries no mark and reads as established); BEH-QD-268 says the hydration payload is version 3 and read alone.**

## Revised documents (new Revision, for the 101-12 CCR row)

| Document | Revision |
| -------- | -------- |
| `spec/behaviors/19-hydration.md` | 1.32 |
| `spec/behaviors/24-decision-sink.md` | 1.20 |
| `spec/behaviors/25-inspection.md` | 1.41 |
| `spec/behaviors/26-decision-stream.md` | 1.19 |
| `spec/behaviors/27-devtools-timeline.md` | 1.16 |
| `spec/behaviors/33-audit-pipeline.md` | 1.35 |
| `spec/overview.md` | 1.152 (1.151 wire rows, 1.152 hydration row) |

## Accomplishments

- `25-inspection.md` BEH-QD-199: signature block lists `WIRE_VERSION: 3`, `WIRE_VERSIONS: readonly [2, 3]`, `WireVersion = 2 | 3`; requirements say `decodeSinkRecord` MUST read 2 and 3 (a version-2 trace carries no mark) and `encodeSinkRecord` MUST write 3; an amendment note keeps the old wording; the prose, the `Inconsistent` sentence, the shared-struct requirement and the outcome-exclusivity sentence name both versions.
- `24-decision-sink.md` (`send` receives version 3), `26-decision-stream.md` (frames are version 3), `27-devtools-timeline.md` (frames of version 2 or 3 decode, amendment note), `33-audit-pipeline.md` (`decodeAuditEntry` reads 2 or 3, `encodeAuditEntry` writes 3, amendment note).
- `spec/overview.md`: `SinkRecordJson`, `encodeSinkRecord`, `decodeSinkRecord`, the `WIRE_VERSION`/`WIRE_VERSIONS` paragraph, `DecisionWire`, `encodeAuditEntry`, `AuditEntry`, `decodeAuditEntry` and the hydration types row.
- `19-hydration.md` BEH-QD-268: heading `A payload is versioned, and only version 3 is read`, `readonly version: 3`, requirement writes 3 and reads 3 only, amendment note; the one link to the anchor updated (`git grep "only-version-2-is-read" -- spec` finds nothing).

## Task Commits

1. **Task 1: the sink wire documents name versions 2 and 3** - `0e56d7ae` (docs)
2. **Task 2: the hydration payload is version 3** - `b1fcbce5` (docs)

## Decisions Made (autonomous)

- Left unchanged on purpose: Change History cells, the CCR-QD-182 and CCR-QD-431 amendment quotes, `25-inspection.md`'s "no version moved" sentence about ADR-QD-135 (a statement of that moment), the 0.10.x migration prose, and `33-audit-pipeline.md`'s `{ record: { version: 2 } ... }` malformed-row example (its point is the `extra` key).
- `spec/overview.md` was revised twice (once per task) so each commit's edit has its own history entry, rather than the plan's "once is enough". Rejected: one revision in Task 1 with the Task 2 row edit unrecorded.

## Deviations from Plan

None - plan executed exactly as written (beyond the second overview revision above).

## Verification

`pnpm spec:verify:strict` (21 pass, 0 fail), `pnpm spec:examples` (122 blocks compile), `pnpm spec:api` (945 exports documented) and `node scripts/spec-revise.mjs --check` all pass. Acceptance: `readonly [2, 3]` count in `25-inspection.md` is 1; no `the one version a receiver reads` or `readonly [2];` in 24/25; the BEH-QD-268 heading count is 1; no `only-version-2-is-read` anywhere in `spec`.

## Known leftovers (not in this plan's file list)

- `spec/behaviors/18-explanation.md:156-157` quotes the old combining sentence: owner 101-12.
- `spec/decisions/214-…md:139-141` already reads that `AccessDeniedPublic` carries no trace (already corrected; no action).
- `packages/audit/src/AuditArchive.ts:132` says `version: 2`: expected owner 101-14.

## Known Stubs

None.

## Threat Flags

None.

## Self-Check: PASSED

- FOUND commits: 0e56d7ae, b1fcbce5 (`git merge-base --is-ancestor` both on HEAD)
- FOUND modified files: the seven spec documents above.
