---
phase: QD-124-explaining
plan: 07
subsystem: devtools
tags: [raw-record, sink-codec, redaction, byte-for-byte, erased-sentence, tdd]

requires:
  - phase: QD-124-explaining
    provides: "plan 01's reserved ids (ADR-QD-246, BEH-QD-985, INV-QD-487) and the timeline, stream source and sink codec of earlier phases"
provides:
  - "rawRecordJson(entry: TimelineEntry): RawRecordJson, the sink's own encodeSinkRecordString of the entry's record"
  - "RawRecordJson (Encoded { text } | NotEncodable { reason }) with its taggedEnum constructors"
  - "erasedText(erased): the erased-by-redaction sentence of the log grid, or undefined"
affects: [124-11, 124-17, 124-19, 124-25, 124-26, 124-27]

actuals:
  tokens: 3331
  tasks: 2
  commits: 3

plan_head_before: b67bc94880423705542d51619b5f2d1ee909bc88
plan_head_after: 28ccdcb3801e13aa9e7f67b95afd4efbc10de25d

tech-stack:
  added: []
  patterns:
    - "a copy is the sink's own encoder over the held record, computed on request, never a stored second copy"
    - "a refusal is a value carrying the refusal's tag and none of the record"

key-files:
  created:
    - packages/devtools/src/model/RawRecord.ts
    - packages/devtools/test/model/RawRecord.test.ts
    - packages/devtools/test/model/RawRecord.bytes.test.ts
  modified: []

key-decisions:
  - "An orphan entry holds exactly one obligation record, so its text is that record's encoding with no newline join; the plan's 'each of its obligation records joined by a newline' has nothing to join"
  - "erasedText with only paths reads 'erased by this record's redaction: at {paths}' with no leading separator, and returns undefined when every class is zero and no path is named"
  - "The test serves the stream route from a real DecisionLog and decisionStreamRoute through a web handler wrapped as an HttpClient, so sourceFromStream runs against the bytes a server writes"

requirements-completed: [DVEXP-07]

duration: 12min
completed: 2026-12-07
status: complete
---

# Phase 124 Plan 07: The raw record and the erased sentence Summary

**`rawRecordJson` returns core's `encodeSinkRecordString` of the record a timeline entry holds, proven equal byte for byte to what a capturing sink with the same erasing `Redaction` received, through the served stream route and through an in-process source; `erasedText` writes the log grid's erased sentence.**

## Performance

- **Duration:** about 12 min
- **Tasks:** 2
- **Files modified:** 3 (all new)

## Accomplishments

- `rawRecordJson` takes a `TimelineEntry` and nothing else, applies no redaction and reads no question or simulation outcome. A decision entry encodes its decision record, an orphan its obligation record; a refused encoding answers `NotEncodable` with the refusal's tag (`Circular` for a cyclic resource) and none of the record.
- The byte-for-byte proof: one decision recorded through `decisionSinkAll([log.layer, capturing sink])`, both declaring `redaction({ resource: Paths([]) })` (every resource field and the id erased). Read back through `sourceFromStream` against `decisionStreamRoute` served by `HttpRouter.toWebHandler`, and through the log as an in-process `Source`, the copied text equals `encodeSinkRecordString(captured)` exactly and holds neither `doc-1` nor `alice`. A control encodes the unprojected record and requires it to hold `doc-1`, so the two absence checks can fail.
- The stream path reproduced the captured bytes with no differing key order or class field, so the plan's stop condition did not trip and nothing is normalised in `RawRecord.ts`.
- `erasedText` writes `erased by this record's redaction: {parts}` with parts in the UI-SPEC's order (`the whole record`, `the resource id`, `{n} resource fields`, `{n} text values`, then ` at {path}, {path}`), singular at one, nothing for a class counted zero, `undefined` for an absent or empty `erased`.

## TDD record

- **RED:** `a923b63be`. The tracer test ran against a stub whose `rawRecordJson` answered `NotEncodable { reason: "not implemented" }`. It executed the whole path (served route, `sourceFromStream`, timeline fold, capture) and failed on the planned assertion (`expected 'NotEncodable' to equal 'Encoded'`), not on an import, syntax or fixture fault. `workflow.tdd_mode` is not set and the plan is `type: execute`, so the `tdd-red-evidence` classifier was not run; semantic assessment: valid RED, the target test executed and failed for the intended reason.
- **GREEN:** `3034ceac0`, `rawRecordJson` and `erasedText`; the tracer test and `tsc -b packages/devtools` pass. Tracer verified end to end before Task 2.
- **Task 2 (`28ccdcb38`)** added the in-process case, the orphan, the refusal and the sentence cases. They passed on their first run, because Task 1's implementation already carried `erasedText` and the orphan arm; they are pins of behaviour that existed, not new RED.
- No REFACTOR commit.

## Task Commits

1. **Task 1: One record end to end through the stream route** - `a923b63be` (test, RED), `3034ceac0` (feat, GREEN)
2. **Task 2: The in-process path, the orphan, the refusal and the erased sentence** - `28ccdcb38` (test)

**Plan metadata:** the docs commit that follows this file.

## Files Created/Modified

- `packages/devtools/src/model/RawRecord.ts` - `rawRecordJson`, `RawRecordJson`, `erasedText`
- `packages/devtools/test/model/RawRecord.bytes.test.ts` - the byte-for-byte proof, two `it.effect` cases (stream route, in-process source)
- `packages/devtools/test/model/RawRecord.test.ts` - orphan, refusal and sentence cases (7 tests)

## Decisions Made

- The orphan reading above. `TimelineOrphan.obligations` is one `ObligationRecord`, and a second outcome for the same evaluation becomes a separate orphan entry, so one entry never holds two. BEH-QD-985's own text ("the entry's record, an orphan's obligation record included") agrees with a single record. A newline join over a one-element list would be dead code, so none is written.
- `NotEncodable.reason` is `refusal._tag` (the closed `EncodeRefusal` tag), the only part of the refusal that names no content.
- The stream test builds the `HttpClient` from the web handler (`HttpClientResponse.fromWeb`) so `sourceFromStream` parses real SSE text; the handler is disposed through a scope finalizer.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Plan assumption] An orphan holds one obligation record, not several**
- **Found during:** Task 2 (reading `Timeline.ts`)
- **Issue:** the plan's truth and Task 2 behaviour say an orphan with two obligation records encodes to two texts joined by `\n`. `TimelineOrphan` has a single `obligations: ObligationRecord`; two outcomes are two orphan entries, so the case cannot be built.
- **Fix:** an orphan's text is its one record's encoding; the test pins that equality instead of a join.
- **Files modified:** `packages/devtools/src/model/RawRecord.ts`, `packages/devtools/test/model/RawRecord.test.ts`
- **Committed in:** `3034ceac0`, `28ccdcb38`

**Total deviations:** 1 (a plan assumption the types do not allow). **Impact:** BEH-QD-985 as written ("the entry's record") is unchanged; plan 25 should not describe a newline join.

## Owner-approved expectation changes

None. No existing expectation was changed.

## Issues Encountered

None.

## Known Stubs

None.

## Threat Flags

None. T-124-08 is mitigated as planned: the function's one input is a `TimelineEntry`, the text is core's encoder over the projected record, and the byte test under an erasing redaction shows no erased value in the copy on both paths.

## Notes for later plans

- 124-11: `RawRecordJson` (type and value), `rawRecordJson` and `erasedText` are the three names `124-surface-expected.txt` lists for this module; the barrel, `spec/overview.md` (cite CCR-QD-558) and `surface.test.ts` are plan 11's. `RawRecord.ts` is not yet in the `@qadi/devtools` barrel.
- 124-25: cite BEH-QD-985 and INV-QD-487; the type test that refuses a question as `rawRecordJson`'s argument (INV-QD-487's Enforcement names it) is not written here and belongs to a later plan; if it is a negative `toBeCallableWith` pin it needs a `NOT_CALLABLE_PIN_BUDGET` row and a positive twin.
- 124-27: add `RawRecord.ts` to `stryker.devtools.mjs`'s mutate scope if no glob covers it.
- The commit of plan 05's SUMMARY lacks a Co-Authored-By trailer (carry note); this plan's three commits each carry one.

## Self-Check: PASSED

- `packages/devtools/src/model/RawRecord.ts`, `packages/devtools/test/model/RawRecord.test.ts`, `packages/devtools/test/model/RawRecord.bytes.test.ts` exist.
- Commits `a923b63be`, `3034ceac0`, `28ccdcb38` are ancestors of HEAD.
- Task 1 and Task 2 acceptance criteria re-run: the `JSON.stringify|redactRecord|Question` grep prints nothing, `encodeSinkRecordString` is present, the bytes file holds two `it.effect` cases (stream route, in-process source), `the whole record` is in `RawRecord.test.ts`.
- Plan verification: `pnpm vitest run --project devtools --maxWorkers=6 packages/devtools/test/model/RawRecord.test.ts packages/devtools/test/model/RawRecord.bytes.test.ts && pnpm exec tsc -b packages/devtools` exits 0 (2 files, 9 tests). `node scripts/check-house-style.mjs` is clean (906 files), `tsc -p tsconfig.test.json` reports nothing for the three files.
