---
phase: QD-101-a-deny-rule-that-cannot-get-an-answer-refuses
plan: 05
subsystem: core
tags: [effect, authorization, sink-wire, schema, wire-versioning]
requires:
  - phase: QD-101
    provides: "101-03 TraceSchema with the optional undetermined mark"
provides:
  - "WIRE_VERSION 3 and WIRE_VERSIONS [2, 3]: the sink writes version 3 and reads 2 and 3"
  - "a marked trace round-trips through encodeSinkRecord and decodeSinkRecord; a version-2 record reads as established"
  - "hand-written version-3 fixtures (sinkWireV3.ts) and the asV3 helper for retained version-2 goldens"
  - "wire-versions.feature scenarios for the retained version 2 and the marked version 3"
affects: [101-08, 101-11, 101-13]
actuals:
  tokens: 14000
  tasks: 2
  commits: 2
plan_head_before: c6afb2c0a34f367181f9f1a334d2c57c46694f8d
plan_head_after: 2433416e3a3bb1cb35f55ed2fa0ac5e7d2d1ee0b
tech-stack:
  added: []
  patterns: ["one wire struct whose version is Schema.Literals(WIRE_VERSIONS), no per-version struct", "retained older fixtures are re-tagged with asV3 for the writer's goldens"]
key-files:
  created:
    - packages/core/test/fixtures/sinkWireV3.ts
  modified:
    - packages/core/src/SinkWire.ts
    - packages/core/src/SinkCodec.ts
    - packages/core/test/SinkCodec.test.ts
    - packages/core/test/DecodeRefusal.test.ts
    - packages/core/test/DecisionSinkForwarding.test.ts
    - packages/core/test/StoredEnvelope.test.ts
    - packages/core/test/UntrustedSeams.test.ts
    - packages/core/test/SinkWire.tst.ts
    - packages/core/test/SinkRecord.tst.ts
    - packages/core/test/fixtures/sinkWireV2.ts
    - features/features/wire-versions/wire-versions.feature
    - features/features/wire-versions/wire-versions.steps.test.ts
key-decisions:
  - "One wire struct reads version as Schema.Literals(WIRE_VERSIONS); no per-version struct and no per-version mark check"
  - "Retained version-2 goldens are checked against the writer through asV3 (version replaced), and four version-3 fixtures are hand-written"
requirements-completed: [DENY-01, AX-07]
duration: 25min
completed: 2026-11-27
status: complete
---

# Phase 101 Plan 05: The sink wire writes version 3 and reads 2 and 3 Summary

**`WIRE_VERSION` is 3 and `WIRE_VERSIONS` is `[2, 3]`: a marked deny crosses the wire as version 3 and back with its mark, an established record's version-3 bytes equal its version-2 bytes with only `"version":3` changed, and every retained version-2 fixture still decodes, unmarked.**

## Accomplishments

- `SinkWire.ts`: `WIRE_VERSION = 3 as const`, `WIRE_VERSIONS = [2, WIRE_VERSION] as const`; the docs name ADR-QD-214 and say why (a trace content change needs a new version, ADR-QD-096's rule), and that version 2 is kept so no retained audit row is stranded.
- `SinkCodec.ts`: both decode structs read `version: Schema.Literals(WIRE_VERSIONS)`, the encoder writes `WIRE_VERSION`, and `checkVersion` needed no change (it already read the set). The `…V2Fields` consts became `decisionWireFields` / `obligationsWireFields`, because the old names claimed one version. No `Schema.decode*`, `JSON.parse` or `onExcessProperty` token was added: `check-house-style` reports no `[untrusted-decode]` line.
- `fixtures/sinkWireV3.ts`: `V3_DECIDED_ALLOW`, `V3_DECIDED_DENY`, `V3_DECIDED_DENY_UNDETERMINED` (a `Rules` Deny whose root and first child carry `"undetermined":true`, reason `rules[0] could not be established`), `V3_FAILED_MISSING_RESOURCE`, written by hand from ADR-QD-214, plus `asV3`. The encoder's output is asserted equal to them.
- Tests: a describe `wire version 3 carries the undetermined mark` (written bytes, decode with the mark, no key on an established trace, `"undetermined":false` is Malformed, every retained v2 golden decodes with no mark and re-encodes as `asV3(v2)`), the writer goldens now check version 3, every unknown-version case uses 4 and names `supported: [2, 3]`, the read set is written out as `[2, 3]`.
- Type pins: `WIRE_VERSION` is `3`, `WireVersion` is `2 | 3`, `WIRE_VERSIONS` is `readonly [2, 3]`, the record JSON `version` is `2 | 3`. Positive pins only, so `NOT_CALLABLE_PIN_BUDGET` did not move.
- `wire-versions.feature`: retitled to versions 2 and 3; new scenarios "A record of version 2 still reads, as established" and "A record whose trace could not be established reads back with its mark"; the unknown-version scenario marks version 4; "This version writes wire version 3". `@REQ-QD-032` is unchanged (one feature-level tag) and no scenario title names an id.

## Task Commits

1. **Task 1 (tracer): version 3 written, versions 2 and 3 read** - `be8a864e` (feat)
2. **Task 2: every core wire test, the type pins and the BDD scenarios** - `2433416e` (test)

Tracer gate: the tracer verify (`SinkCodec.test.ts`, 179 passed) passed end-to-end before the expansion task.

## Decisions Made (autonomous)

- **No per-version check for a mark inside a version-2 record.** A version-2 record whose trace carried the mark (no released writer produced one) is read as written; the trace schema is one, and a per-version check would need a second `TraceSchema` or a post-decode walk to refuse a field the schema already reads. Rejected: a version-2 trace schema without the field (a second statement of `Trace`, the drift ADR-QD-002 warns about, and it would strand nothing but also protect nothing real).
- **One struct with `Schema.Literals(WIRE_VERSIONS)`, not a union of a v2 and a v3 struct.** ADR-QD-214 states this exactly; a union would have doubled the field lists ADR-QD-135 collapsed.
- **Retained version-2 goldens are re-tagged, not duplicated.** `asV3` turns each `V2_*` text into the version-3 bytes of the same record; only four version-3 fixtures are hand-written (the ones the plan names). Rejected: copying all eight V2 literals into the v3 file (eight more strings to keep in step for no new fact).
- **`SinkRecord.tst.ts` moved with the pins** (not in the plan's file list): its two `version` pins read `2`.

## ax03 (Effect-native modules checked)

- `Schema.Literals` (already imported and used by `isReadVersion`) states the read set once; no hand-written union of literals. `Match` does not apply (no `_tag` dispatch was added). No new code path was written outside the two struct fields, so no module replaced new code.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] `SinkRecord.tst.ts` pinned the record JSON `version` as `2`**
- **Found during:** Task 2 (`pnpm test:tstyche`)
- **Issue:** two pins read `toBe<2>()` and failed against `2 | 3`.
- **Fix:** both read `2 | 3`.
- **Files modified:** `packages/core/test/SinkRecord.tst.ts`
- **Commit:** `2433416e`

**2. [Rule 1 - Test pin] the union message for a record with no `_tag` changed**
- **Found during:** Task 2 (`UntrustedSeams.test.ts` R11)
- **Issue:** with `version` a union of literals, the strict decode reports the wire union itself for an untagged record instead of `Missing key at ["_tag"]` plus an excess-property line. Still `Malformed`, still no sender value in the sentence. `WIRE_UNION_MESSAGE` also lost its `"version": 2` fragments for the same reason (the message prints only the first literal of a struct, which is `_tag`).
- **Fix:** the two pins now state the shorter literal and R11 asserts `Malformed` plus the union message. This is a message text change, not a behavior change.
- **Files modified:** `packages/core/test/UntrustedSeams.test.ts`
- **Commit:** `2433416e`

**3. [Plan acceptance count] `grep -c "Schema.Literals(WIRE_VERSIONS)" SinkCodec.ts` is 3, the plan says 2**
- The two structs account for two and the pre-existing `isReadVersion = Schema.is(Schema.Literals(WIRE_VERSIONS))` for the third. `Schema.Literal(WIRE_VERSION)` is 0 as required. The intent (both structs read the set) holds.

**Total deviations:** 3 (1 blocking, 1 test pin, 1 count note). **Impact:** none on scope or behavior.

## Findings (outside this plan's keys)

- **Failing tests that belong to 101-08, in packages this plan does not own:** `packages/audit` (`AuditDecisionSinkLive` "rows are written as wire version 2", `AuditEntry` unknown-version case, `AuditEntryDifferential` x2, `UntrustedSeams` A8/A12, `AuditEntry.characterisation` undefined-record), `packages/http` (`decisionStream` "a frame is written as wire version 2", `StoredEnvelopeWire` W1/W2), `packages/devtools` (`Source.test.ts` "a version-3 frame ..." and "a version-3 record: UnsupportedVersion", which now read as supported). All 12 are version-2 / "3 is unknown" expectations: `101-08-PLAN.md` lists exactly those files, so they were not edited. The red-window script only knows the core keys, so it will report them as OUTSIDE until 101-08 lands. `packages/audit/src/AuditEntry.ts` and `AuditArchive.ts` docs still say "writes version 2" (101-08/101-14).
- **Core:** with `--open toPredicate,explain,predicate-agreement` the red-window script passes for `packages/core` (9 failing, all in those keys). No other core failure.
- **The BDD suite reads `@qadi/core` from the built `lib/`** (gitignored): it needs `pnpm build` after a core source change; after the build all 34 files (570 tests) pass.
- `spec/` and `AuditEntry` docs still state the old read set; the spec update is 101-11's and the changesets 101-13's.

## Verification

- `pnpm vitest run` for the six core wire tests: 351 passed. `pnpm test:tstyche`: 83 files passed. `pnpm --filter @qadi/features test`: 570 passed. `pnpm typecheck`, `pnpm lint` (oxlint and `check-house-style`): clean.
- Acceptance criteria: `WIRE_VERSION =[[:space:]]3 as const` 1; `WIRE_VERSIONS = [2, WIRE_VERSION] as const` 1; `Schema.Literal(WIRE_VERSION)` 0; `"undetermined":true` in `sinkWireV3.ts` 2; `toBe<readonly [2, 3]>` 1 (base 0); `wire version 4` in the feature 1; `@REQ-QD-032` 1 (base 1); scenario titles naming an id 0.

## Known Stubs

None.

## Threat Flags

None. T-101-08 and T-101-09 mitigations hold: `Schema.Literals(WIRE_VERSIONS)` under the strict decoder, versions outside `[2, 3]` refused as `UnsupportedVersion`, hand-written v3 fixtures check the encoder, every `V2_*` fixture decoded and asserted unmarked.

## TDD note

Task 2 is a test migration (`tdd="true"`): its red state was the set of version-2 expectations failing after Task 1's source change (40 failures across four files, listed before the edits); it needed no separate RED commit because the plan commits source then tests.

## Self-Check: PASSED

- `packages/core/test/fixtures/sinkWireV3.ts` found; commits `be8a864e` and `2433416e` are ancestors of HEAD.
