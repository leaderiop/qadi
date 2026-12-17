---
phase: QD-120-data-plane
plan: 04
subsystem: core
tags: [sink-wire, wire-version-4, erased, record-fields, goldens]

requires:
  - phase: QD-120-data-plane
    provides: ADR-QD-234 (wire version 4), ADR-QD-235 (redaction, erased), BEH-QD-905 (written by plan 03)
provides:
  - "WIRE_VERSION = 4 and WIRE_VERSIONS = [2, 3, 4]: version 4 is written, versions 2 to 4 are read, version 5 is UnsupportedVersion with supported [2, 3, 4]"
  - "ErasedSchema, the closed struct of counts, and the optional keys traceId, spanId, policyRef, erased on decision records and traceId, spanId, erased on obligation records"
  - "Version-4 goldens (fixtures/sinkWireV4.ts) and asV4, for tests that compare written bytes to an earlier fixture"
affects: [QD-120 plans 05 to 17]

requirements-completed: [DVDATA-02, DVDATA-05]

actuals:
  tokens: 12000
  tasks: 3
  commits: 3

plan_head_before: 38c0c3ebd6fa6bc74c7b77d0b37578904fee5cb5
plan_head_after: 1cf1d4bb53d540475dc21ad99f6f903612137512

tech-stack:
  added: []
  patterns:
    - "A test that compares written bytes to an earlier wire version's fixture goes through asV4(fixture), so the fixture stays a read fixture"

key-files:
  created:
    - packages/core/test/fixtures/sinkWireV4.ts
  modified:
    - packages/core/src/SinkRecordFields.ts
    - packages/core/src/SinkWire.ts
    - packages/core/src/SinkCodec.ts
    - packages/core/test/SinkCodec.test.ts
    - packages/core/test/SinkWire.tst.ts
    - packages/core/test/SinkRecord.tst.ts
    - packages/core/test/StoredEnvelope.test.ts
    - packages/core/test/DecisionSinkForwarding.test.ts
    - packages/core/test/DecodeRefusal.test.ts
    - packages/core/test/UntrustedSeams.test.ts
    - features/features/wire-versions/wire-versions.feature
    - features/features/wire-versions/wire-versions.steps.test.ts
    - packages/devtools/test/model/Source.test.ts
    - packages/http/test/StoredEnvelopeWire.test.ts
    - packages/http/test/decisionStream.test.ts
    - packages/audit/test/AuditDecisionSinkLive.test.ts
    - packages/audit/test/AuditEntry.test.ts
    - packages/audit/test/AuditEntryDifferential.test.ts
    - packages/audit/test/UntrustedSeams.test.ts

key-decisions:
  - "policyRef is Schema.String in SinkRecordFields.ts, with its doc naming PolicyRefWire as its form, because PolicyCatalog.ts cannot be imported from this leaf without a cycle"
  - "The new keys are Schema.optionalKey, so a record without them writes the same bytes as before apart from the version digit"
  - "Tests that compared written bytes to a version-3 fixture compare to asV4(fixture); the version-2 and version-3 fixtures are not edited"

patterns-established:
  - "asV4 in fixtures/sinkWireV4.ts: the version-4 bytes of an earlier fixture whose record has none of the new keys"

duration: 50min
completed: 2026-12-05
status: complete
---

# Phase QD-120 Plan 04: Wire version 4 Summary

**The sink wire writes version 4 and reads 2 to 4; records gain optional `traceId`, `spanId`, `policyRef` and a closed `erased` struct of counts, with every version pin moved and version-3 read coverage kept.**

## Accomplishments

- `SinkRecordFields.ts`: `ErasedSchema` (optional non-negative integer `resourceFields`, `resourceId`, `text`; `paths`; `total: true`; no other key admitted), and the four new keys after `cache` on decisions and the three after `resourceId` on obligations. The `resource` doc now says a sink with a redaction receives the projection.
- `SinkWire.ts`: `WIRE_VERSION = 4 as const`, `WIRE_VERSIONS = [2, 3, WIRE_VERSION]`, the only place the write version is stated. `SinkCodec.ts` needed no code edit (its wire struct spreads the field structs, ADR-QD-135); its stale version comments were updated.
- A version-4 record whose new keys are absent round-trips `Equal` and writes the old bytes plus the version digit. The new describe in `SinkCodec.test.ts` (BEH-QD-905) pins the key order, the closed `erased` struct (`extra`, `-1`, `1.5`, `total: false`, non-string `paths` refused), version 5 as `UnsupportedVersion` with `supported: [2, 3, 4]`, and that a version-3 record still decodes.

## Task Commits

1. **Task 1 (tracer): fields, `ErasedSchema`, version 4, core pins** - `ce4e32d2` (feat)
2. **Task 2: core seam, BDD, http envelope, devtools** - `ea76a3dd` (test)
3. **Task 3: audit and decision-stream** - `1cf1d4bb` (test)

## Expectation changes (D-24)

Owner approval: the plan's table, extended on 2026-12-05 by items A to E (120-CONTEXT.md D-24, commit 38c0c3eb). Version-2 and version-3 read fixtures are unchanged.

**Listed in the plan's table**

| File | Test or row | Old -> New |
|------|-------------|-----------|
| core/test/SinkWire.tst.ts | "WIRE_VERSION is the literal 3, not number" | `toBe<3>` -> "literal 4", `toBe<4>` |
| core/test/SinkWire.tst.ts | "WIRE_VERSIONS is the tuple" | `readonly [2, 3]` -> `readonly [2, 3, 4]` |
| core/test/SinkCodec.test.ts | the read-set describe (and "the supported versions are") | `[2, 3]`, accepted 2 and 3, refused 4 -> `[2, 3, 4]`, accepted 2, 3, 4, refused 5 |
| core/test/SinkCodec.test.ts | rows at about 2379 and 2671 | `version: 4` unsupported -> `version: 5` |
| core/test/SinkCodec.test.ts | written goldens at about 1188 and 2339 | `"version":3` -> `"version":4` |
| core/test/UntrustedSeams.test.ts | 5 rows (titles and `version: 4`, `"version":4`, `carrying 4`) | 4 -> 5 |
| features wire-versions.feature and steps | "This version writes wire version 3" scenario, its Then step | 3 -> 4 (new `SENT_V4`) |
| features wire-versions.feature and steps | "the sender marked it as wire version 4" | 4 -> 5 |
| devtools Source.test.ts | "a version-4 frame is dropped as UnsupportedVersion" (title, frame, expectation) and the row at about 1200 | 4 -> 5 |
| http StoredEnvelopeWire.test.ts | the three constants and the v2 derivation | `"version":3` -> `"version":4`; derivation `4 -> 2` |
| http decisionStream.test.ts | "a frame is written as wire version 3" and its constant | 3 -> 4 |
| audit AuditDecisionSinkLive.test.ts | `assert.include(text, '"version":3')` | 3 -> 4 |
| audit AuditEntry.test.ts | written `"version":3`; unknown `version: 4` | 3 -> 4; 4 -> 5 |
| audit AuditEntryDifferential.test.ts | the JSON golden at about 74; `version: 4` at 140 and 141 | 3 -> 4; 4 -> 5 |
| audit UntrustedSeams.test.ts | A8 (title, `version: 4`, `carrying 4`) | 4 -> 5 |

**Approved extension, items A to E**

| Item | File | Test or row | Old -> New |
|------|------|-------------|-----------|
| A | core SinkCodec.test.ts | describe "v3 bytes: the writer writes the version-3 goldens" (7 tests) | written output equals the V3/V2 fixture -> equals `asV4(fixture)`; describe retitled "v4 bytes: the writer writes the version-4 form of the earlier goldens" |
| A | core SinkCodec.test.ts | "a marked deny is written as version 3 …" | equals `V3_DECIDED_DENY_UNDETERMINED` -> `asV4(...)`, retitled version 4 |
| A | core SinkCodec.test.ts | "each retained version-2 golden … re-encodes as version 3", "a row written before the identity keys … version 3", "an obligation row's identity keys survive a round trip" | `V3.asV3(x)` -> `V4.asV4(x)`, retitled |
| A | core StoredEnvelope.test.ts | G1 to G9 | composed text used `asV3` -> `asV4` |
| A | core DecisionSinkForwarding.test.ts | "send receives wire-version-3 bytes" | `asV3(V2_OBLIGATIONS)` -> `asV4(...)`, retitled |
| A | audit AuditDecisionSinkLive.test.ts | "rows are written as wire version 3" | `record.version` 3 -> 4, retitled |
| A | devtools Source.test.ts | "a v3 frame, as this release writes it" | `version` 3 -> 4, retitled "a v4 frame" |
| B | core DecodeRefusal.test.ts | the version sentence ("it reads 2, 3"), "UnsupportedVersion names the version…", rows "a number" and "a numeric string", the `unsupported(4)` probes | `2, 3` -> `2, 3, 4`; probe 4 -> 5 (about 26 tests). The row with its own `supported: [2, 2]` is unchanged. |
| C | core SinkCodec.test.ts | "any other version, or none, is UnsupportedVersion" list | `4` -> `5` |
| D | core SinkWire.tst.ts | "WireVersion is 2 | 3", "a decision/obligation record carries version 2 or 3 on the wire" | `2 | 3` -> `2 | 3 | 4`, retitled |
| D | core SinkRecord.tst.ts | `DecisionRecordInput` and `ObligationRecordInput` key lists, `keyof DecisionJson` and `keyof ObligationsJson` key lists, the two `version` pins | gain the new optional keys; `2 | 3` -> `2 | 3 | 4`; per-key type pins added; `ErasedInput` written out by hand |
| E | features wire-versions | new scenario "A record of wire version 3 still reads back as the record that was sent", using `SENT_V3` | added (SENT_V3 stays, now used) |
| E | http StoredEnvelopeWire.test.ts | v3 decode row | added "a retained version-3 record" (decoded from version 3, written as version 4) beside the version-2 row |
| E | devtools Source.test.ts | new "a retained v3 frame still decodes to the same record" | added |

## Deviations from Plan

### Auto-fixed or approved

**1. [Owner-approved scope extension] Items A to E** - Found during: Tasks 1 and 2. The plan's table did not enumerate every pin that names version 3 or uses 4 as an unknown version (`DecodeRefusal.test.ts`, `StoredEnvelope.test.ts`, `DecisionSinkForwarding.test.ts`, `SinkRecord.tst.ts`, and V3-fixture comparisons in `SinkCodec.test.ts`, audit and devtools). The executor stopped, the owner approved items A to E, and they are applied as the table above states.

**2. [Rule 3 - Blocking] `SinkCodec.ts` comments** - the stale "version 3 is written" comments were updated; no code change. Commit `ce4e32d2`.

**Total deviations:** 1 owner-approved extension, 1 comment-only fix. **Impact:** none on behavior; the read fixtures are untouched.

## Verification

- Full `pnpm vitest run`: 369 files, 9206 tests pass.
- `pnpm test:tstyche` (both passes): 105 files pass. `pnpm test:bdd`: 605 tests pass. `pnpm typecheck`: clean. `pnpm lint` exits 0 (house style: 743 files clean; the warnings are pre-existing and out of scope).
- Acceptance: `WIRE_VERSION = 4 as const` count 1; `ErasedSchema` count 3; `sinkWireV4.ts` holds `"version":4`; the task-1 commit lists neither `sinkWireV2.ts` nor `sinkWireV3.ts`; `wire version 4` appears twice in the feature; `version: 4` count 0 in core `UntrustedSeams.test.ts`; `'"version":3'` count 0 in `AuditDecisionSinkLive.test.ts`.

## Issues Encountered

None after the approval. Intermediate commits `ce4e32d2` and `ea76a3dd` are not each green on their own across packages (the task split puts the core seam pins in task 2); the tip is green.

## User Setup Required

None.

## Next Phase Readiness

Plan 05 can stamp `traceId`, `spanId` and `policyRef`; plans 07 and 08 can write `erased`. No reader of version 3 will misread a version-4 record: it refuses it by version (T-120-27).

## Threat Flags

None beyond the plan's register. T-120-27 is mitigated by `WIRE_VERSION = 4` and pinned by `SinkWire.tst.ts` and the SinkCodec read-set describe.

## Known Stubs

None.

## Self-Check: PASSED

`packages/core/test/fixtures/sinkWireV4.ts` exists; commits `ce4e32d2`, `ea76a3dd`, `1cf1d4bb` are on the branch; every acceptance command above printed the expected count.

---
*Phase: QD-120-data-plane*
*Completed: 2026-12-05*
