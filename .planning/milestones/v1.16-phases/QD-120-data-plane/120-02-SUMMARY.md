---
phase: QD-120-data-plane
plan: 02
subsystem: spec
tags: [adr, wire-version, redaction, reauth, cors, sse, diagnostics, id-ledger]

requires:
  - phase: QD-120-data-plane
    provides: locked decisions D-01 to D-25 and the threat model (120-CONTEXT.md, 120-THREAT-MODEL.md)
provides:
  - "Four accepted ADRs (234 to 237) recording the phase's locked decisions before any code"
  - "ADR-QD-046, 096, 097, 151 and 220 amended with notes and revision bumps"
  - "The id ledger: 29 reserved ids mapping each role to its number, read by every later plan"
  - "AGENTS.md section 6 row: an export reads only projected records"
affects: [QD-120 plans 03 to 17, 125-exports, 127-cli-mcp]

actuals:
  tokens: 47000
  tasks: 3
  commits: 3

plan_head_before: 9b80615edef4ee9c53ba9cacd94d7560038ad014
plan_head_after: 150d1d79ed8331edb2fa6f06709ff01ffbabe630

tech-stack:
  added: []
  patterns:
    - "Spec first: ids reserved once with scripts/next-id.mjs, ADRs written before code, implementing plans touch no ADR text"

key-files:
  created:
    - spec/decisions/234-a-record-names-its-span-and-policy-and-the-wire-moves-to-version-4.md
    - spec/decisions/235-a-record-is-redacted-for-its-audience-at-the-one-delivery.md
    - spec/decisions/236-the-devtools-routes-reauthorize-by-default-allow-exact-origins-and-serve-diagnostics.md
    - spec/decisions/237-the-devtools-source-is-fetch-based-states-its-connection-and-counts-its-gaps.md
  modified:
    - spec/decisions/096-the-sink-wire-is-versioned-and-its-outcome-exclusive.md
    - spec/decisions/151-the-sink-wire-version-is-stated-once.md
    - spec/decisions/046-a-decision-feed-is-sse-and-guarded.md
    - spec/decisions/097-a-decision-log-is-a-sink-and-its-own-history.md
    - spec/decisions/220-a-decision-stream-reader-bounds-its-live-half-never-its-prelude.md
    - spec/decisions/index.yaml
    - spec/traceability.md
    - spec/README.md
    - AGENTS.md

key-decisions:
  - "WIRE_VERSION moves to 4 with WIRE_VERSIONS [2, 3, 4]: erased makes resource and text positions depend on a key a version-3 reader ignores, so a redacted record would read as the original"
  - "traceId and spanId are stamped only when the current tracer is not the native default, so records stay reproducible under TestClock"
  - "policyRef comes only from catalogs the host declares through DeclaredPolicies; policyHashOf is exported as the fallback"
  - "A failed redaction projection yields the minimal record with a Withheld outcome, never the original"
  - "Reauth is on by default (60 s, named off opt-out); a refusal ends the stream with no terminal frame"
  - "sourceFromStream replaces the EventSource source; SourceState is closed; backoff 500 ms x2 cap 30 s with full jitter"

patterns-established:
  - "An export reads only projected records (AGENTS.md section 6 and ADR-QD-235)"

requirements-completed: [DVDATA-02, DVDATA-03, DVDATA-04, DVDATA-05, DVDATA-06, DVDATA-08, DVDATA-09, DVDATA-10, DVDATA-11]

coverage:
  - id: D1
    description: "All 29 spec ids reserved once and ledgered by role"
    verification:
      - kind: other
        ref: "node scripts/next-id.mjs ADR|BEH|INV|CCR (ledger below, 29 rows)"
        status: pass
    human_judgment: false
  - id: D2
    description: "Four ADRs accepted, five amended, indexed and traced; the export rule is in AGENTS.md"
    requirement: "DVDATA-02"
    verification:
      - kind: other
        ref: "node scripts/spec-revise.mjs --check && bash spec/scripts/verify-traceability.sh --strict && node scripts/check-house-style.mjs"
        status: pass
    human_judgment: false

duration: 35min
completed: 2026-12-04
status: complete
---

# Phase QD-120 Plan 02: Spec first Summary

**Four ADRs (234 to 237) record the data plane's locked decisions before any code: wire version 4, per-sink redaction at one delivery, reauth/CORS/diagnostics routes and a fetch-based devtools source, with all 29 spec ids reserved in one ledger.**

## Performance

- **Duration:** about 35 min
- **Completed:** 2026-12-04T23:50:00Z
- **Tasks:** 3
- **Files modified:** 13 (4 created, 9 modified)

## Id ledger

Every id the phase needs, reserved once with `node scripts/next-id.mjs` before any code. Later plans read this table. 29 rows.

| Role | Kind | Id |
| ---- | ---- | -- |
| adr-wire | ADR | 234 |
| adr-redaction | ADR | 235 |
| adr-routes | ADR | 236 |
| adr-source | ADR | 237 |
| beh-ids | BEH | 903 |
| beh-policyref | BEH | 904 |
| beh-wire4 | BEH | 905 |
| beh-redaction-declared | BEH | 906 |
| beh-erased | BEH | 907 |
| beh-exits | BEH | 908 |
| beh-minimal | BEH | 909 |
| beh-ingest | BEH | 910 |
| beh-dropped | BEH | 911 |
| beh-reauth | BEH | 912 |
| beh-cors | BEH | 913 |
| beh-diagnostics-route | BEH | 914 |
| beh-diagnostics-wire | BEH | 915 |
| beh-source | BEH | 916 |
| beh-portcall-join | BEH | 917 |
| inv-sink-projected | INV | 467 |
| inv-minimal | INV | 468 |
| inv-question-real | INV | 469 |
| inv-dropped-unknown | INV | 470 |
| inv-refused-terminal | INV | 471 |
| inv-cors | INV | 472 |
| inv-not-retained | INV | 473 |
| ccr-adrs | CCR | 528 |
| ccr-behaviors | CCR | 529 |
| ccr-docs | CCR | 530 |

The ADR text cites BEH-QD-903 to 917 and INV-QD-467 to 473 as plain text; those entries do not exist yet. Plan 03 writes the behaviours and invariants under exactly these ids. CCR-QD-528 is written (the row in `spec/README.md`); CCR-QD-529 (plan 03) and CCR-QD-530 (plan 17) are reserved and cited nowhere under `spec/`, because `verify-traceability` check 7 refuses a cited CCR with no README row.

## Accomplishments

- ADR-QD-234 records that the decision id stays `evaluationId`, that `traceId`/`spanId` are stamped only from a non-native tracer, that `policyRef` comes only from `DeclaredPolicies` catalogs with `policyHashOf` as fallback, the `Withheld` outcome member, and `WIRE_VERSION` 4 with `WIRE_VERSIONS` `[2, 3, 4]`, analysed against ADR-QD-096's rule and ARCH-85, with both rejected options.
- ADR-QD-235 records the closed `Redaction` value, per-sink declaration, `deliverRecord` as the one delivery (`[sink-deliver-once]`), text by provenance with `ERASED_TEXT`, `erased` as classes and counts, no hash, the minimal record, the six exits and the sentinel property as judge.
- ADR-QD-236 and ADR-QD-237 record reauth by default, the exact-origin CORS allowlist, the guarded `__diagnostics` route, `sourceFromStream`, `SourceState`, backoff constants, `DroppedRecords` and the `callsOf`/`NotRetained` join.
- ADR-QD-046, 096, 097, 151 and 220 carry amendment notes and revision bumps; AGENTS.md section 6 states that an export reads only projected records.

## Task Commits

1. **Task 1: reserve ids, wire-version ADR (tracer)** - `655b8a8d` (docs)
2. **Task 2: redaction ADR** - `978ad577` (docs)
3. **Task 3: routes and source ADRs, amendments, AGENTS.md row** - `150d1d79` (docs)

**Plan metadata:** committed with the final docs commit.

## Files Created/Modified

- `spec/decisions/234-...md`, `235-...md`, `236-...md`, `237-...md` - the four new ADRs
- `spec/decisions/046`, `096`, `097`, `151`, `220` - amendment notes and revision bumps (046 Rev 1.6, 096 Rev 1.8, 097 Rev 1.7, 151 Rev 1.1, 220 Rev 1.3)
- `spec/decisions/index.yaml`, `spec/traceability.md` (Rev 1.447), `spec/README.md` (Rev 1.552, CCR-QD-528 row) - registry rows
- `AGENTS.md` - section 6 Forbidden row

## Decisions Made

All recorded in the ADRs above; none reopens a locked decision. The traceability rows carry no test-file paths yet, because check 6 refuses a path not on disk; plan 17 adds them.

## Deviations from Plan

None - plan executed exactly as written.

Two small choices inside the plan's latitude: the new ADRs cite the not-yet-written ids as plain text rather than links (a link to a missing file fails the link-integrity gate), and traceability rows cite existing invariants (INV-QD-096, 097, 035, 044, 243) rather than the reserved ones, which do not exist yet.

## Issues Encountered

None. `verify-traceability` takes longer than the default foreground timeout; it was run to completion each time.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

Plan 03 can write BEH-QD-903 to 917, INV-QD-467 to 473 and CCR-QD-529 against this ledger. Implementing plans touch no ADR text.

## Threat Flags

None. No code or network surface was added; T-120-06 and T-120-10 are mitigated by the AGENTS.md row and ADR-QD-234 respectively.

## Known Stubs

None.

## Self-Check: PASSED

Four ADR files exist, commits `655b8a8d`, `978ad577` and `150d1d79` are on the branch, and `node scripts/spec-revise.mjs --check`, `bash spec/scripts/verify-traceability.sh --strict` (21 PASS, 0 FAIL) and `node scripts/check-house-style.mjs` exit 0.

---
*Phase: QD-120-data-plane*
*Completed: 2026-12-04*
