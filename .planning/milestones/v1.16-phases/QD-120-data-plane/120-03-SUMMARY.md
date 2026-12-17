---
phase: QD-120-data-plane
plan: 03
subsystem: spec
tags: [behaviours, invariants, redaction, wire-version, reauth, cors, sse, diagnostics, port-calls, traceability]

requires:
  - phase: QD-120-data-plane
    provides: the id ledger and four accepted ADRs (120-02-SUMMARY.md)
provides:
  - "BEH-QD-903 to BEH-QD-917: 15 behaviour sections across six behaviour files, each with REQUIREMENT blocks the implementing plans test against"
  - "INV-QD-467 to INV-QD-473: 7 invariant sections with Source, Enforcement and Related"
  - "Traceability presence rows (15 BEH, 7 INV, six chapter ranges) and CCR-QD-529's row naming all nine files"
affects: [QD-120 plans 04 to 17, 125-exports, 127-cli-mcp]

actuals:
  tokens: 77000
  tasks: 3
  commits: 3

plan_head_before: 4916b43a27de4d303cc085456cd69293b5f3f602
plan_head_after: fa4ec56877f4bc30183ff9f3442a68cc872a5bfc

tech-stack:
  added: []
  patterns:
    - "Spec first: every behaviour and invariant id is written with its requirement text before the code that builds it, so implementing plans touch no spec/ prose"
    - "A superseded requirement is kept as a blockquote under a correction (reauth off by default), never deleted"

key-files:
  created: []
  modified:
    - spec/behaviors/23-http.md
    - spec/behaviors/24-decision-sink.md
    - spec/behaviors/25-inspection.md
    - spec/behaviors/26-decision-stream.md
    - spec/behaviors/27-devtools-timeline.md
    - spec/behaviors/30-port-calls.md
    - spec/invariants.md
    - spec/traceability.md
    - spec/README.md

key-decisions:
  - "The behaviour text agrees with the implementing plans' truths where they are more concrete than the ADRs (redaction() throws for an empty path, an empty segment and a duplicate; erasing the resource id counts once in resourceFields and once in resourceId; callsOf checks in a fixed order; backoff uniform in [0, min(30 s, 500 ms * 2^attempt)))"
  - "A reader that resumes with a cursor counts records evicted or cleared while it was away as disconnectGap; only a reader with no cursor starts counting at its first record, so BEH-QD-349's old 'gone without a signal' limit is amended"
  - "A redaction other than NO_REDACTION replaces host-authored text whole, so Whole with Dropped is a non-identity redaction that erases host text and nothing else"
  - "Traceability rows carry no test paths: verify-traceability check 6 refuses a path not on disk, so plan 17 adds them"

patterns-established:
  - "INV headings are inserted in numeric order across tasks (INV-QD-471 went in before INV-QD-472), and traceability rows are kept sorted"

requirements-completed: [DVDATA-02, DVDATA-03, DVDATA-04, DVDATA-05, DVDATA-06, DVDATA-08, DVDATA-09, DVDATA-10, DVDATA-11]

coverage:
  - id: D1
    description: "15 behaviour sections (BEH-QD-903 to BEH-QD-917) written across 23, 24, 25, 26, 27 and 30, each citing its ADR and invariant"
    requirement: "DVDATA-02"
    verification:
      - kind: other
        ref: "node scripts/spec-revise.mjs --check && bash spec/scripts/verify-traceability.sh --strict && node scripts/check-doc-examples.mjs"
        status: pass
    human_judgment: false
  - id: D2
    description: "7 invariant sections (INV-QD-467 to INV-QD-473), each a heading in invariants.md and a row in traceability.md"
    requirement: "DVDATA-03"
    verification:
      - kind: other
        ref: "bash spec/scripts/verify-traceability.sh --strict (check 2: all 237 invariants traced)"
        status: pass
    human_judgment: false
  - id: D3
    description: "CCR-QD-529's row names all nine revised files, and the house-style gate is clean"
    requirement: "DVDATA-04"
    verification:
      - kind: other
        ref: "node scripts/check-house-style.mjs (742 files clean)"
        status: pass
    human_judgment: false
  - id: D4
    description: "Whether each requirement states the right contract for the code plans 04 to 16 build (the behaviour text is the spec those plans test against)"
    verification: []
    human_judgment: true
    rationale: "No test asserts the spec's content is correct; the implementing plans' tests are what exercise it, and DVDATA-03, 05, 09 and 10 were unclassified by the edge probe and stay explicit assumptions until those plans pass"

duration: 15min
completed: 2026-12-05
status: complete
---

# Phase QD-120 Plan 03: Behaviours and invariants Summary

**Fifteen behaviours (BEH-QD-903 to 917) and seven invariants (INV-QD-467 to 473) now state the data plane's contract before any code: record ids and policy ref, wire version 4, per-sink redaction with the minimal record, the dropped count, default reauth, the CORS allowlist, the diagnostics route and wire, `sourceFromStream`, and the port-call join.**

## Performance

- **Duration:** about 15 min
- **Started:** 2026-12-04T23:54:52Z
- **Completed:** 2026-12-05T00:12:00Z
- **Tasks:** 3
- **Files modified:** 9 (all under `spec/`)

## Accomplishments

- **Record side (`24-decision-sink.md`, BEH-QD-903 to 909):** ids from a non-native tracer only, `policyRef` from `DeclaredPolicies` only, `WIRE_VERSION` 4 with `[2, 3, 4]` read, the closed `Redaction` value declared per sink, `erased` as classes and counts, six exits with text by provenance, and the minimal record with the `Withheld` outcome. It states that an empty-string resource id replaces nothing and that a short id over-matches toward over-redaction.
- **Stream and routes (`26-decision-stream.md`, `23-http.md`, BEH-QD-910 to 914):** `ingest` re-applies the log's redaction; the dropped count from `seq` gaps with `Unknown` never `0`; reauth on by default at `DEFAULT_REAUTH_INTERVAL` with `"off"` as the opt-out, the old off-by-default requirement kept as a superseded blockquote; the exact-origin CORS allowlist answered ahead of the guard; the guarded `__diagnostics` route.
- **Devtools (`25-inspection.md`, `27-devtools-timeline.md`, `30-port-calls.md`, BEH-QD-915 to 917):** the diagnostics wire (no reason text, every port-call row projected, decoded through `untrustedDecoder`); `sourceFromStream` with its four `SourceState`s, terminal `Refused` and the backoff constants; `callsOf` answering `Calls` or `NotRetained{ CacheHit | Coalesced | Evicted | NotCollected }`, with a record at `evictedThrough` exactly reading `Evicted`.
- **Invariants:** INV-QD-467 (sink sees only projected records), 468 (failed projection gives the minimal record), 469 (evaluator never sees a projected question), 470 (unknown gap never zero), 471 (refused source opens nothing further), 472 (CORS never answers a non-allowlisted origin), 473 (not retained is never an empty list).
- **Amendments kept as history:** BEH-QD-187, 203, 349, 419, 420 and 450 carry `Amended in CCR-QD-529` notes; no earlier text was deleted.

## Task Commits

1. **Task 1: record-side behaviours and invariants, traced (tracer)** - `adabd53e` (docs)
2. **Task 2: stream and route behaviours** - `d84ad804` (docs)
3. **Task 3: devtools behaviours, CCR row closed** - `fa4ec568` (docs)

**Plan metadata:** committed with the final docs commit.

## Files Created/Modified

- `spec/behaviors/24-decision-sink.md` Rev 1.22 - BEH-QD-903 to 909; BEH-QD-187 amended
- `spec/behaviors/26-decision-stream.md` Rev 1.23 - BEH-QD-910 to 912; reauth off-by-default superseded; BEH-QD-349, 419, 420 amended
- `spec/behaviors/23-http.md` Rev 1.31 - BEH-QD-913, 914
- `spec/behaviors/25-inspection.md` Rev 1.48 - BEH-QD-915; BEH-QD-450 amended
- `spec/behaviors/27-devtools-timeline.md` Rev 1.19 - BEH-QD-916; BEH-QD-203 amended
- `spec/behaviors/30-port-calls.md` Rev 1.31 - BEH-QD-917
- `spec/invariants.md` Rev 1.283 - INV-QD-467 to 473
- `spec/traceability.md` Rev 1.450 - 15 BEH rows, 7 INV rows, chapter ranges for 23 to 27 and 30
- `spec/README.md` Rev 1.555 - CCR-QD-529 row

## Decisions Made

The behaviour text follows the ADRs and, where an implementing plan's truths are more concrete (the `redaction(...)` refusals, the `resourceFields` and `resourceId` double count for the id, `callsOf`'s check order, the jitter formula, `Vary: Cookie` on the diagnostics route), it states that detail so the plans' tests and the spec agree. Every fence added is ` ```ts ` (an API listing) or a bare `REQUIREMENT` block; none is ` ```typescript ` or ` ```tsx `, so `pnpm spec:examples` compiles the same 126 blocks as before.

## Deviations from Plan

None - plan executed exactly as written.

Two choices within the plan's latitude: the BEH-QD-912 section links forward to INV-QD-471 and BEH-QD-916 (written in a later task of this plan), which `verify-traceability` accepts because it resolves files, not anchors; and CCR-QD-529's row was opened with the files of Task 1, extended at Task 2 and finished at Task 3 so every history entry citing it had a row.

## Issues Encountered

None. `verify-traceability` took over two minutes each run and was run to completion in the background.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

Plans 04 to 16 can test against written requirements and cite BEH-QD-903 to 917 and INV-QD-467 to 473 in test titles. Plan 17 adds the test-file paths to the traceability rows and the compiled examples. The shared-ID gate keeps DVDATA-02 to 11 un-ticked in REQUIREMENTS.md until every plan declaring each id has finished.

## Threat Flags

None. Spec text only; T-120-07 (`erased` names only policy-read keys) and T-120-20 (an unknown gap is never zero) are stated in BEH-QD-907 and BEH-QD-911 with INV-QD-470, and are implemented and tested in plans 07 and 09.

## Known Stubs

None.

## Self-Check: PASSED

All nine revised files exist, each of BEH-QD-903 to 917 and INV-QD-467 to 473 has a heading and a traceability row, commits `adabd53e`, `d84ad804` and `fa4ec568` are on the branch, and `node scripts/spec-revise.mjs --check`, `bash spec/scripts/verify-traceability.sh --strict` (21 PASS, 0 FAIL), `node scripts/check-doc-examples.mjs` (126 blocks compile) and `node scripts/check-house-style.mjs` (742 files clean) exit 0. No `QD-NEXT` placeholder was added.

---
*Phase: QD-120-data-plane*
*Completed: 2026-12-05*
