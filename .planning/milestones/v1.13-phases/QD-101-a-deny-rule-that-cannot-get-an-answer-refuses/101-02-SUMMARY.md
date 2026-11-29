---
phase: QD-101-a-deny-rule-that-cannot-get-an-answer-refuses
plan: 02
subsystem: spec
tags: [adr, decision-record, wire-version, toPredicate, deny-rule, fail-closed]

requires:
  - phase: QD-100-a-rule-effect-or-leaf-scope-outside-its-union-fails-closed
    provides: ADR-QD-213 (the Document Control shape and the closed-table idiom this record follows)
provides:
  - ADR-QD-214, the decision record every code plan of the phase implements
  - ADR-QD-023, ADR-QD-020 and ADR-QD-096 amended
  - the CCR-QD-493 row, naming the documents revised so far
affects: [101-03, 101-04, 101-09, 101-10, 101-12]

plan_head_before: 4e63b6bf
plan_head_after: 68c965cd
actuals:
  tokens: 14000
  tasks: 2
  commits: 2

tech-stack:
  added: []
  patterns:
    - "a decision record before any source edit: the table, the mark, the rules and the consequences are stated once and the code plans cite them"

key-files:
  created:
    - spec/decisions/214-a-deny-rule-that-cannot-get-an-answer-refuses.md
  modified:
    - spec/decisions/index.yaml
    - spec/traceability.md
    - spec/README.md
    - spec/decisions/023-combining-algorithms.md
    - spec/decisions/020-decision-history-port.md
    - spec/decisions/096-the-sink-wire-is-versioned-and-its-outcome-exclusive.md

key-decisions:
  - "The ADR states the consequences the research found (not monotone under Not, a null cell undetermined where a missing key is not, order-dependence under AllOf, hasSignature unwired, the PermitOverrides reason) and the breaking change with how to restore the old reading"
  - "ADR-QD-023 and ADR-QD-020 carry no Document Control table, so they take the dated amendment with no revision bump; the CCR row names them without a revision (rejected: adding a Document Control table, which is outside this plan)"
  - "INV-QD-446 and BEH-QD-837..839 are named in plain text only, as the plan requires; 101-12 turns them into links"

requirements-completed: [DENY-01, DENY-07, AX-02]

coverage:
  - id: D1
    description: "ADR-QD-214 holds the eleven-outcome table, the mark and its wire consequence (WIRE_VERSION 3, WIRE_VERSIONS [2, 3], hydration payload 3), the propagation and combining rules, the toPredicate decision with the spike's evidence and the recorded consequences"
    requirement: DENY-01
    verification:
      - kind: other
        ref: "pnpm spec:verify:strict (21 pass, 0 fail); the acceptance greps for each named outcome, WIRE_VERSIONS, Judged, NullOnNonNullableColumn, hasSignature, monotone"
        status: pass
    human_judgment: false
  - id: D2
    description: "ADR-QD-023's sentence is made true by reference with a dated amendment; ADR-QD-020 and ADR-QD-096 carry dated amendments; the CCR-QD-493 row names them and ends with so far"
    requirement: DENY-07
    verification:
      - kind: other
        ref: "pnpm spec:verify:strict and node scripts/spec-revise.mjs --check (both exit 0)"
        status: pass
    human_judgment: false
  - id: D3
    description: "ADR-QD-214 is indexed, traced and cited by the CCR-QD-493 row; no file under packages, scripts or features changed"
    requirement: AX-02
    verification:
      - kind: other
        ref: "git diff --stat 7f2b9e86^..68c965cd -- packages scripts features (empty)"
        status: pass
    human_judgment: false

duration: 15min
completed: 2026-11-27
status: complete
---

# Phase 101 Plan 02: The decision record Summary

**ADR-QD-214 records, before any source edit, that a Deny row whose condition cannot be answered applies and refuses: the eleven-outcome table (`ReferenceAbsent`, `Incomparable` and `Unknown` undetermined), the `Trace.undetermined` mark, the combining rule, wire version 3 reading `[2, 3]`, the one `Judged` pass of `toPredicate` and the consequences; ADR-QD-023, ADR-QD-020 and ADR-QD-096 are amended.**

## Performance

- **Duration:** 15 min
- **Started:** 2026-11-27T10:00:00Z
- **Completed:** 2026-11-27T10:15:00Z
- **Tasks:** 2
- **Files modified:** 7 (1 created, 6 modified; none under `packages/`, `scripts/` or `features/`)

## Accomplishments

- ADR-QD-214 (Rev 1.0, Accepted) in ADR-QD-213's shape: context with the member example, eight decision parts (table, mark, propagation, combining, wire, `explain` and readers, `toPredicate`, `Simplify.ts`), alternatives rejected, consequences, related. Prose and one `ts` fragment, no compiled fence.
- Indexed in `spec/decisions/index.yaml`, traced in `spec/traceability.md` (Rev 1.339), cited by the CCR-QD-493 row in `spec/README.md` (Rev 1.421), which ends with `so far`.
- ADR-QD-023: the Consequences sentence now reads "made true by ADR-QD-214" and a dated amendment states the three algorithms' treatment. ADR-QD-020: a dated note that `not(...)` of an undetermined child is unchanged and that `not(rules(...))` newly allows. ADR-QD-096 (Rev 1.7): version 3 adds only the trace field, version 2 stays read, the field omission stays deferred.

## Task Commits

1. **Task 1: write ADR-QD-214, index it, trace it, open the CCR-QD-493 row** - `7f2b9e86` (docs)
2. **Task 2: amend ADR-QD-023, ADR-QD-020 and ADR-QD-096** - `68c965cd` (docs)

**Plan metadata:** the `docs(101-02): complete ...` commit that follows.

## Files Created/Modified

- `spec/decisions/214-a-deny-rule-that-cannot-get-an-answer-refuses.md` - ADR-QD-214
- `spec/decisions/index.yaml`, `spec/traceability.md`, `spec/README.md` - its entry, row and the CCR-QD-493 row
- `spec/decisions/023-combining-algorithms.md`, `020-decision-history-port.md`, `096-the-sink-wire-is-versioned-and-its-outcome-exclusive.md` - the dated amendments

## Decisions Made

- The record states the consequences from the research in full, each with an example, and the breaking change with the explicit way to restore the old reading.
- ADR-QD-023 and ADR-QD-020 predate Document Control tables (they carry a Status and Date block), so they take a dated amendment section without a revision bump. Rejected: adding a Document Control table to each, which would be an unrelated rewrite of two old records.
- The record cites ADR, CCR and INV ids only; no CONTEXT decision id, plan id or phase number appears in a spec document, and INV-QD-446 and BEH-QD-837 to BEH-QD-839 are unlinked plain text until 101-12.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] The CCR row cannot name "new revisions" for ADR-QD-023 and ADR-QD-020**
- **Found during:** Task 2
- **Issue:** the plan says to revise each of the three with `spec-revise.mjs`, but ADR-QD-023 and ADR-QD-020 have no `Revision` or `Change History` rows, and the script exits 2 for such a document. Only ADR-QD-096 has a Document Control table.
- **Fix:** revised ADR-QD-096 (1.6 to 1.7), added the dated amendment to the other two, and named all three in the CCR-QD-493 row, noting the two that carry no revision. Also appended "amended 2026-11-27 (ADR-QD-214)" to ADR-QD-096's Status.
- **Files modified:** the three ADRs, `spec/README.md`
- **Commit:** `68c965cd`

**2. [Rule 1 - Bug] Acceptance literal `made true by ADR-QD-214`**
- **Found during:** Task 2 verification
- **Issue:** the first wording put a line break and a link between "made true by" and the id, so the plan's grep matched 0.
- **Fix:** reworded to "made true by ADR-QD-214, see [the record](...)" before the commit.
- **Commit:** `68c965cd`

---

**Total deviations:** 2 auto-fixed. **Impact on plan:** none on scope.

## Issues Encountered

None.

## Known Stubs

None.

## Threat Flags

None: spec documents only.

## Next Phase Readiness

- Every code plan can cite ADR-QD-214. 101-12 writes INV-QD-446 and BEH-QD-837 to BEH-QD-839, turns their names into links and completes the CCR-QD-493 row.
- With 101-01 done, the source edits (101-03 on) may start.

## Self-Check: PASSED

- `spec/decisions/214-a-deny-rule-that-cannot-get-an-answer-refuses.md` exists; commits `7f2b9e86` and `68c965cd` are on `audit-fixes`.
- `pnpm spec:verify:strict` passes (21 PASS, 0 FAIL) and `node scripts/spec-revise.mjs --check` exits 0.
- `git diff --stat 7f2b9e86^..68c965cd -- packages scripts features` is empty.

---
*Phase: QD-101-a-deny-rule-that-cannot-get-an-answer-refuses*
*Completed: 2026-11-27*
