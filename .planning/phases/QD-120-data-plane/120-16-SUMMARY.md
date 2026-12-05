---
phase: QD-120-data-plane
plan: 16
subsystem: devtools
tags: [diagnostics, wire, redaction, untrusted-decode, sentinel, tracer]

requires:
  - phase: QD-120-data-plane
    provides: "redactPortRow and NO_REDACTION (plan 07), diagnosticsRoute and devtoolsRoutes({ diagnostics }) (plan 10), port rows with span ids (plan 15)"
provides:
  - "DiagnosticsWire: the closed wire schema of the wiring read, the port activity and the optional port-call rows"
  - "makeDiagnosticsRead(options?): Effect<Effect<Schema.Json>, never, Scope>, building the host layer once and projecting every port row by the audience's redaction"
  - "decodeDiagnostics(text), a Result over core's closed UntrustedRefusal, with no new decode site"
  - "DiagnosticsReadOptions, the options type"
affects: [QD-120 plan 17, 123-diagnostics-probe]

requirements-completed: [DVDATA-10, DVDATA-04]

actuals:
  tokens: 9500
  tasks: 3
  commits: 3

plan_head_before: 652b3aa68b946c503d4f71e1d7c981267d6491b7
plan_head_after: c7f8c0db59c7da35c79188e37840dd2af83326e8

tech-stack:
  added: []
  patterns:
    - "A wire mirror of a domain record is checked for key drift by a SameKeys parameter intersection: a drifted pair makes the mapper uncallable"
    - "A forged body is judged by planted sentinels on the encoded text, with an inverse control that the same rows carry them under IdOnly"

key-files:
  created:
    - packages/devtools/src/model/DiagnosticsWire.ts
    - packages/devtools/test/model/DiagnosticsWire.test.ts
  modified:
    - packages/devtools/src/model/Diagnostics.ts
    - packages/devtools/src/index.ts
    - packages/devtools/test/surface.test.ts
    - packages/devtools/test/surface.tst.ts
    - features/features/decision-log/decision-log.feature
    - features/features/decision-log/decision-log.steps.test.ts

key-decisions:
  - "wiringReader is exported from Diagnostics.ts (module-only, not the barrel) instead of copied, so the poll and the wire build the layer the same way"
  - "The wire's Failed carries no field at all (a closed TaggedStruct with no members), so a body that adds reason is Malformed on decode"
  - "A row's port-specific values travel as fields, kept only when a string, a finite number or a boolean; the base keys are the struct's own members"
  - "A failed encode is Effect.die inside the read, so diagnosticsRoute's catchCause answers an empty 500; no orDie"
  - "DiagnosticsReadOptions extends Pick<DiagnosticsOptions, layer | collector> and adds redaction, so the poll's two host-supplied reads are stated once"

patterns-established:
  - "A body served for a remote reader is encoded from a wire value built from projected rows only; nothing reads the unprojected row after the projection"

duration: 25min
completed: 2026-12-05
status: complete

coverage:
  - id: D1
    description: "A reading with a built layer, a collected call and no redaction round-trips through makeDiagnosticsRead and decodeDiagnostics; no layer reads NotHanded and no collector omits portCalls; the layer is built once across three reads"
    requirement: "DVDATA-10"
    verification:
      - kind: unit
        ref: "packages/devtools/test/model/DiagnosticsWire.test.ts#a reading crosses the wire and decodes back (BEH-QD-915)"
        status: pass
    human_judgment: false
  - id: D2
    description: "A resource id the redaction erases is not in the body and one it keeps is; a failing or dying layer reads as Failed with no text"
    requirement: "DVDATA-04"
    verification:
      - kind: unit
        ref: "packages/devtools/test/model/DiagnosticsWire.test.ts#a port-call row is projected before it is encoded (BEH-QD-915, BEH-QD-908, INV-QD-467)"
        status: pass
      - kind: unit
        ref: "packages/devtools/test/model/DiagnosticsWire.test.ts#a failed wiring build crosses with no words (BEH-QD-915)"
        status: pass
    human_judgment: false
  - id: D3
    description: "decodeDiagnostics refuses NotJson, TooDeep and Malformed (an extra key, a Failed with reason, a non-span field) without throwing"
    requirement: "DVDATA-10"
    verification:
      - kind: unit
        ref: "packages/devtools/test/model/DiagnosticsWire.test.ts#a body the wire does not state is refused, never thrown (BEH-QD-915)"
        status: pass
    human_judgment: false
  - id: D4
    description: "For 100 generated rows no planted resource id is in the body and every relation name is; the same rows under IdOnly carry every id"
    requirement: "DVDATA-04"
    verification:
      - kind: unit
        ref: "packages/devtools/test/model/DiagnosticsWire.test.ts#the body holds no planted id, for generated rows (BEH-QD-915, INV-QD-467)"
        status: pass
    human_judgment: false
  - id: D5
    description: "Served through devtoolsRoutes({ diagnostics }), a permitted reader decodes the body naming the five ports, and a reader without the permission gets 403"
    requirement: "DVDATA-10"
    verification:
      - kind: integration
        ref: "features/features/decision-log/decision-log.feature (two diagnostics scenarios)"
        status: pass
    human_judgment: false
---

# Phase QD-120 Plan 16: The diagnostics wire Summary

**A diagnostics reading crosses the guarded route as a closed JSON wire: `Failed` carries no words, every port-call row is projected by the audience's redaction before it is encoded, and a client decodes through core's untrusted decoder.**

## Performance

- **Duration:** about 25 min
- **Completed:** 2026-12-05
- **Tasks:** 3
- **Files modified:** 8 (2 created, 6 modified)

## Accomplishments

- `DiagnosticsWire.ts`: closed `Schema` structs for `wiring` (`NotHanded | Failed | Read{ report }`), `activity` and optional `portCalls` (`calls`, `dropped`, `capacity`, optional `evictedThrough`). A call is `_tag` (a port name from `PORT_NAMES`), `span`, `at`, optional `durationMillis`, `traceId`, `spanId`, optional `parentSpanId` and `fields`, whose values are a string, a finite number or a boolean.
- `makeDiagnosticsRead(options?)` reads through `wiringReader`, now exported from `Diagnostics.ts` and shared with `runDiagnostics`. It maps `Failed` to the reason-free wire value, projects each row with `redactPortRow(redaction, row)` (default `NO_REDACTION`), and encodes with `Schema.encodeResult`. A failed encode is `Effect.die`.
- `decodeDiagnostics` is `untrustedDecoder(DiagnosticsWire, { unknownKeys: "refuse" }).decodeText`. No `Schema.decode*` or `JSON.parse` token is in devtools src, so `UNTRUSTED_DECODE_BUDGET` and its AGENTS.md table are unchanged.
- Mapper parameters carry a `SameKeys` intersection, so a field added to `PortReport`, `CacheReport` or `PortActivity` without a wire member makes the mapper uncallable (compile error).
- Two BDD scenarios in `decision-log.feature`: a permitted reader decodes the body and finds the five ports named; a reader without the devtools permission gets 403.

## Task Commits

1. **Task 1 (tracer): wire, read and decode round trip** - `394508bf` (feat)
2. **Task 2: redaction, reason-free Failed, refusals, sentinel judge** - `b94cdb02` (test)
3. **Task 3: serve and decode through the real guarded route** - `c7f8c0db` (test)

**Plan metadata:** committed with the final docs commit.

## Expectation changes (D-24)

None. The plan has no table. No existing assertion, type pin or version pin changed; the diff to existing test files is additions (surface value and type pins, the steps file's `serve` gained optional parameters with the old call sites unchanged).

## Decisions Made

- `wiringReader` is exported rather than extracted into a new helper file: it already was the once-per-scope build both reads need, and exporting it from its module (not the barrel, ADR-QD-099) leaves one definition.
- `Failed` has no members on the wire, so the host's reason text cannot cross by construction, and a forged `Failed` that carries `reason` is `Malformed`.
- `fields` is built from the row's own keys minus the seven base keys, keeping only span values; an `undefined` or non-finite value is dropped, which matches how a row reads an unrecorded field.
- `DiagnosticsReadOptions extends Pick<DiagnosticsOptions, ...>`: the poll's host-supplied reads are stated once, and the type pin checks each field against `DiagnosticsOptions`.

## Deviations from Plan

**1. [Process] Task 2's tests were green on arrival**
- **Found during:** Task 2 (marked `tdd="true"`).
- **Issue:** the plan's Task 1 action already says each read projects rows and maps `Failed`, so the redaction and reason-free behaviour were written in the tracer commit and Task 2's RED step would have been an unexpected green, as in plan 15.
- **Fix:** the tests were proven to bite by mutation instead. Removing `redactPortRow` failed three tests (erased id, erased row, generated rows); giving `Failed` a `reason` failed three (layer failure, layer death, forged reason); `unknownKeys: "ignore"` failed the extra-key refusal. The source was restored after each and the suite re-run. No `test(...)` commit precedes the `feat(...)` commit for these behaviours.
- **Commits:** `394508bf`, `b94cdb02`.

**Total deviations:** 1 process note. **Impact:** none on behaviour.

## Issues Encountered

None.

## Known limits

- The wire carries `calls`, `dropped`, `capacity` and `evictedThrough` as locked by the plan, and not the log's `evaluationSpans`. A remote client that rebuilds a `PortCallLog` from the body and calls `callsOf` gets `NotCollected` for every record, because a log without `evaluationSpans` vouches for no evaluation (plan 15). Phase 123 either reads `calls` directly or the wire gains an optional `evaluationSpans` field then; it is span ids only, so it needs no projection.
- `BEH-QD-915`'s listing in `spec/behaviors/25-inspection.md` names the options type `MakeDiagnosticsReadOptions` and the refusal `DiagnosticsRefusal`; the code exports `DiagnosticsReadOptions` (the plan's name) and returns core's `UntrustedRefusal`. Plan 17's spec rows should state the code's names.
- `name` on a wiring row is the host service's own declared name and travels as it is: it is the wiring panel's content, host-chosen, not a value from a request.
- `overview.md` rows and traceability paths for the four new exports are plan 17's.

## Verification

Full `pnpm vitest run` 9429 tests pass; `pnpm test:tstyche` exits 0 (105 files, both passes); `pnpm test:bdd` 607 pass (605 plus the two scenarios); `pnpm typecheck` clean; `pnpm lint` exits 0 (house style clean, `[untrusted-decode]` and `[named-barrel]` unchanged). Acceptance: `untrustedDecoder` appears in `DiagnosticsWire.ts` (3 mentions), the code-only count of `JSON.parse|Schema.decode` is 0, the layer-built-once test passes, the test file asserts the three refusal tags (`NotJson`, `TooDeep`, `Malformed`, the last for three inputs) and both sentinel absences, and `decision-log.feature` mentions diagnostics 6 times (baseline 0).

## User Setup Required

None.

## Next Phase Readiness

Plan 17 documents the exports. Phase 123's capability probe and remote panels can fetch `devtoolsPath("diagnostics", prefix)` and `decodeDiagnostics` the body: 200 with a decoded reading, 403 without the permission.

## Threat Flags

None beyond the plan's register. T-120-40 and T-120-41 are mitigated by `redactPortRow` per row and a member-less `Failed`, with the sentinel and property tests; T-120-18 by the strict decode with `unknownKeys: "refuse"`; T-120-42 by the 403 scenario; T-120-26 by the build-failure sentinel test.

## Known Stubs

None.

## Self-Check: PASSED

`DiagnosticsWire.ts` and `DiagnosticsWire.test.ts` exist; commits `394508bf`, `b94cdb02` and `c7f8c0db` are on the branch (`git rev-list --count` over the plan's range is 3).

---
*Phase: QD-120-data-plane*
*Completed: 2026-12-05*
