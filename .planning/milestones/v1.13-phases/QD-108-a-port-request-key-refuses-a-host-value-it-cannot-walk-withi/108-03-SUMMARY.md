---
phase: QD-108-a-port-request-key-refuses-a-host-value-it-cannot-walk-withi
plan: 03
subsystem: spec
tags: [adr, port-key, budget, spec-revise]
requires: ["108-01"]
provides:
  - "ADR-QD-221 at Rev 1.0: A port request key walks under a budget"
  - "ADR-QD-216, ADR-QD-094 and ADR-QD-133 amended and revised"
  - "index entry, traceability row and the CCR-QD-501 row"
affects: [108-05, 108-09, 108-12]
key-files:
  created:
    - spec/decisions/221-a-port-request-key-walks-under-a-budget.md
  modified:
    - spec/decisions/216-the-decision-cache-is-keyed-on-a-snapshot-of-the-question.md
    - spec/decisions/094-a-port-is-described-once.md
    - spec/decisions/133-a-port-request-is-derived-from-its-wire-question.md
    - spec/decisions/index.yaml
    - spec/traceability.md
    - spec/README.md
key-decisions:
  - "The ADR records the measured refusal cost (15 to 120 ms, up to about 100 MB), replacing the 0.5 MB estimate"
  - "The ownKeys-fabrication case is named as the one exception to no host value aborts the walk, with no RED row"
  - "readRows over a host-supplied row list aborts the same way and is named as deferred, not fixed here"
requirements-completed: []
duration: 25 min
completed: 2026-11-29
status: complete
phase_base: f630e3a0aa935c66c837cbab521f73607286ea28
commits: 1
plan_head_before: 7e541d477de199b6ee3de74da429a394bda11b5a
plan_head_after: d26a912e
actuals:
  tokens: 15000
  tasks: 2
  commits: 1
---

# Phase 108 Plan 03: The decision Summary

ADR-QD-221, "A port request key walks under a budget", is written and accepted at Revision 1.0 before any source changes, with its eight decisions, the measured costs, the named residuals and the Effect modules read.

## Ids and revisions

ids used (from `108-01-SUMMARY.md`): ADR-QD-221, CCR-QD-501. BEH-QD-847 and INV-QD-450 are named in the ADR's Related as written later (plan 108-09).

| Document | Revision |
| -------- | -------- |
| `spec/decisions/221-a-port-request-key-walks-under-a-budget.md` | 1.0 |
| `spec/decisions/216-the-decision-cache-is-keyed-on-a-snapshot-of-the-question.md` | 1.3 to 1.4 |
| `spec/decisions/094-a-port-is-described-once.md` | 1.14 to 1.15 |
| `spec/decisions/133-a-port-request-is-derived-from-its-wire-question.md` | 1.1 to 1.2 |
| `spec/traceability.md` | 1.364 to 1.365 |
| `spec/README.md` | 1.455 to 1.456 (CCR-QD-501 row opened) |

The three amended ADRs' Status lines (in the document and in `index.yaml`) gain `; amended 2026-11-29 (CCR-QD-501)`. `index.yaml` gains the ADR-QD-221 entry.

## What the ADR decides

- Eight numbered decisions: one walker with `requestKey` and `canonicalKey` as the reference definition; the registry row; `KeyRefusal.TooLarge` and its sentence (path and limit, never the value); the question key's refusal folded in; each consumer's existing refusal path; `PORT_KEY_BOUND = 262144` and its rule; the four walk edits (length read once and coerced with `Number`, lazy array children, `Iterable.take` bounded copy, walk-wide slot count); the custom key read inside `readGuarded`.
- Consequences with the measurements from RESEARCH: refusal 15 to 120 ms and up to about 100 MB (replacing 0.5 MB), worst custom request 65,486 and derived 65,458 code units for a question at 65,536, nested arrays refuse from depth 131,073.
- Residuals each with measurement and disposition: `readRows` (deferred), bigint (24 s at 2^28 bits, 114 s at 2^30, accepted, O(1) refusal named as a follow-up), `ownKeys` fabrication (14 s at 10^7, accepted, no row), `RegExp`, per-read getters, long sentences. The three deferred ideas of CONTEXT are named as not done.
- Effect modules table: `Iterable.take` (used, `Iterable.ts:947`, `:1020-1037`, `count.ts:7`), `Equal` (read only, `Equal.ts:255-256`, `:280-281`, `:285-286`, `:337-345`), `Hash.structure` (rejected, `Hash.ts:530`).
- The concurrency, empty-count and encoding edges are stated: counts are local to one call; `Iterable.take` with a count at or below zero or `NaN` takes none and is not reached; module paths and lines are in the table.

## Task Commits

1. Tasks 1 and 2 (one commit, as the plan's output and acceptance criteria state): `d26a912e` docs(108-03): a port request key walks under a budget, the decision

## Verification

- `pnpm spec:verify:strict`: PASS 21, FAIL 0, SKIP 0.
- `node scripts/spec-revise.mjs --check`: every Revision matches its newest Change History entry.
- The plan's task-1 and task-2 automated checks: ok. `git show --stat HEAD` names exactly the seven files. `grep -c CCR-QD-501 spec/README.md` is 2.
- No placeholder id in the new ADR.

## Deviations from Plan

None. The ADR's Effect-module row for `Equal` cites `Equal.ts:247` for `RegExp` (RESEARCH said `:248`; the installed file has it at 247).

## Known Stubs

None.

## Threat Flags

None.

## Self-Check: PASSED

- `spec/decisions/221-a-port-request-key-walks-under-a-budget.md` exists once.
- Commit `d26a912e` is an ancestor of HEAD.
