---
phase: QD-107-decodedecisionstream-buffers-with-a-bound
plan: 09
subsystem: spec
tags: [spec, behaviours, invariant, traceability, capacity, decision-stream]
status: complete

requires:
  - phase: QD-107-decodedecisionstream-buffers-with-a-bound
    provides: plan 03's ADR-QD-220 and the opened CCR-QD-500 row; plans 02, 04 and 06's test titles
provides:
  - BEH-QD-201, 203, 314 and 349 restated (the bound, the prelude rule, the refusal, the condition)
  - INV-QD-449 with enforcement rows naming exact test titles and gate 14's probes
  - traceability section 2 row, section 3 link, four section 4 rows; overview's two rows; CCR-QD-500 extended
affects: [107-10, 107-11]

actuals:
  tokens: 9000
  tasks: 2
  commits: 1

plan_head_before: 6613e02f4d550d0ed9171d6a6f3cef6f38ef71c5
plan_head_after: f3e5c84b2112b90e4985fa0ad084db2a6ddff4a2

key-files:
  modified:
    - spec/behaviors/26-decision-stream.md
    - spec/behaviors/27-devtools-timeline.md
    - spec/invariants.md
    - spec/traceability.md
    - spec/overview.md
    - spec/README.md

key-decisions:
  - "One commit for both tasks, as the plan's output line says: the task 1 documents are revised before task 2 reads their revisions into the README row"
  - "BEH-QD-203's amendment sits after its last blockquote (the Superseded one), at the end of the section, before BEH-QD-235"

requirements-completed: []

duration: 20 min
completed: 2026-11-29
---

# Phase QD-107 Plan 09: The spec states the bound Summary

The normative spec now says a reader's live lag is at most `capacity` frames and its prelude is never truncated, and INV-QD-449 traces that to the real test titles and gate 14.

## Revisions `spec-revise` wrote

| Document | Before | After |
| -------- | ------ | ----- |
| `spec/behaviors/26-decision-stream.md` | 1.19 | 1.20 |
| `spec/behaviors/27-devtools-timeline.md` | 1.16 | 1.17 |
| `spec/invariants.md` | 1.248 | 1.249 |
| `spec/traceability.md` | 1.362 | 1.363 |
| `spec/overview.md` | 1.155 | 1.156 |
| `spec/README.md` | 1.452 | 1.453 |

## Accomplishments

- BEH-QD-349: `capacity?: number; // DEFAULT_LOG_CAPACITY` in the signature; three new REQUIREMENTs (the prelude is not truncated, the live half holds at most `capacity` live frames with a reconnect's `synced` included, a bad `capacity` throws at the call); an `Amended in CCR-QD-500 (0.13.0)` blockquote carrying the condition sentence on one line, verbatim.
- BEH-QD-201 (the log's bound reaches the reader), BEH-QD-314 (the backlog reaches the reader whole) and BEH-QD-203 (`sourceFromEventSource` takes and checks `capacity`, its handoff left unbounded because core drains it) each gain one `Amended in CCR-QD-500 (0.13.0)` blockquote linking ADR-QD-220.
- INV-QD-449 appended after INV-QD-448 in the file's form. Its Enforcement names, from the committed test files, the core describe's titles (regressions, pins, edge rows), the `holdEarly` describe, the devtools describe, and gate 14's consumer. The test titles were read from the files, not retyped from the plans.
- Traceability: section 2 row, section 3 link in ADR-QD-220's cell, the four section 4 rows (`DecisionStream.test.ts`, `DecisionStream.tst.ts`, `Source.test.ts`, `Source.tst.ts`). Overview: the `decodeDecisionStream` and `sourceFromEventSource` rows name `capacity`; 451 export rows before and after.
- README: the CCR-QD-500 row lists every document and revision this plan wrote, "extended at 1.453".

## Verification

- `pnpm spec:verify:strict`: 21 PASS, 0 FAIL, 0 SKIP.
- `node scripts/spec-revise.mjs --check`: every Revision matches its newest Change History entry.
- `pnpm spec:examples`: 125 blocks compile. `pnpm spec:api`: 945 exports documented across 9 packages.
- The plan's token check on the commit: added lines carrying a plan, decision or requirement id do not outnumber the removed ones (exit 0). The commit names exactly the six spec files.

## Deviations from Plan

None - plan executed exactly as written.

The plan said "the eleven edge rows" in `DecisionStream.test.ts`; the file has twelve, and the Enforcement paragraph names all twelve.

## Known Stubs

None.

## Threat Flags

None.

## Self-Check: PASSED

- Commit `f3e5c84b` exists and is an ancestor of HEAD; `git rev-list --count 6613e02f..HEAD` was 1 before this summary.
- The six spec files are modified as listed; the invariant is the last `## INV-QD-` heading.
