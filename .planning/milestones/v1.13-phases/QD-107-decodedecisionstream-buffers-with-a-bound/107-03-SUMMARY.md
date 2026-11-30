---
phase: QD-107-decodedecisionstream-buffers-with-a-bound
plan: 03
subsystem: spec
tags: [adr, spec, decision-stream, capacity, traceability]

requires:
  - phase: QD-107-decodedecisionstream-buffers-with-a-bound
    provides: plan 01's reserved ids (ADR-QD-220, CCR-QD-500)
provides:
  - ADR-QD-220, accepted, with the eight decisions, the D-02 condition sentence and the Effect modules checked
  - ADR-QD-097's 2026-11-29 amendment cross-referencing it
  - index entry, traceability row and the opened CCR-QD-500 row
affects: [107-05, 107-09, 107-10]

actuals:
  tokens: 9000
  tasks: 2
  commits: 1

plan_head_before: 0cb064244f92317d560c3d855e101d95170d08f3
plan_head_after: aa99ea2f12444a1b17bfd501a15af438a75df94f

key-files:
  created:
    - spec/decisions/220-a-decision-stream-reader-bounds-its-live-half-never-its-prelude.md
  modified:
    - spec/decisions/097-a-decision-log-is-a-sink-and-its-own-history.md
    - spec/decisions/index.yaml
    - spec/traceability.md
    - spec/README.md

key-decisions:
  - "The ids are the ones next-id printed, as the plan assumed: ADR-QD-220 and CCR-QD-500"
  - "The ADR's Effect module lines were each confirmed by grep against node_modules/effect/src; all fifteen matched the planning-time lines"

requirements-completed: []

duration: 10min
completed: 2026-11-29
status: complete
---

# Phase 107 Plan 03: The decision before the code Summary

**ADR-QD-220 records that a decision stream reader bounds its live half by `capacity` and never its prelude, with the one timeout condition stated verbatim, before any source changes.**

## Commits

- `aa99ea2f` docs(107-03): a decision stream reader bounds its live half, never its prelude

## Revisions the spec-revise calls wrote

| Document | Revision |
| -------- | -------- |
| `spec/decisions/220-a-decision-stream-reader-bounds-its-live-half-never-its-prelude.md` | 1.0 (new) |
| `spec/decisions/097-a-decision-log-is-a-sink-and-its-own-history.md` | 1.5 -> 1.6 |
| `spec/traceability.md` | 1.361 -> 1.362 |
| `spec/README.md` | 1.451 -> 1.452 |

## What the gates printed

- `pnpm spec:verify:strict`: PASS 21, FAIL 0, SKIP 0.
- `node scripts/spec-revise.mjs --check`: every Revision matches its newest Change History entry.
- `pnpm spec:examples`: 125 block(s) compile.
- The condition sentence appears once in the ADR; six section headings; no planning id in the new file (0).
- Added-line token check over the commit's spec diff: 2 added, 2 removed (the Change History cells `spec-revise.mjs` re-renders), so the commit adds none.

## Deviations from Plan

None - plan executed exactly as written. Both tasks were committed as the one `docs(107-03)` commit the plan names in its Output.

## Known Stubs

None.

## Self-Check: PASSED

- ADR file found; ADR-QD-097's amendment sits above the 2026-11-19 one; index tail names ADR-QD-220; one `CCR-QD-500` row after CCR-QD-499's.
- Commit `aa99ea2f` is an ancestor of HEAD.
