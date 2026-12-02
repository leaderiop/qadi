---
phase: QD-114-the-resource-scoped-read-gathered-into-scopedleaf
plan: 01
subsystem: spec
tags: [adr, recorded-rejection, scoped-read, records]
status: complete

requires:
  - phase: QD-113-one-seed-admission-rule-not-two-state-machines
    provides: the recorded-rejection pattern (ADR, CCR row naming unused reservations, empty code diff)
provides:
  - ADR-QD-227, the resource-scoped read stays where it is, at Revision 1.0
  - dated notes on ADR-QD-203 (1.2), ADR-QD-211 (1.1) and ADR-QD-189 (1.12)
  - CCR-QD-507 naming the seven unused behaviour and invariant reservations
affects: [a future phase that adds a fourth scoped port]

actuals:
  tokens: 42000
  tasks: 3
  commits: 4

plan_head_before: fb978bbf27a58af65a2e2dfe9ea693757260da80
plan_head_after: 20b24eef2d9e71f22a66916d3ef326ee5c0b6c1e

tech-stack:
  added: []
  patterns: [recorded rejection decided from the import graph, the counts and the ADRs in force]

key-files:
  created:
    - spec/decisions/227-the-resource-scoped-read-stays-where-it-is.md
    - .planning/phases/QD-114-the-resource-scoped-read-gathered-into-scopedleaf/114-EVIDENCE.md
    - .planning/phases/QD-114-the-resource-scoped-read-gathered-into-scopedleaf/114-CLOSE.md
  modified:
    - spec/decisions/index.yaml
    - spec/traceability.md
    - spec/README.md
    - spec/decisions/203-the-remaining-per-port-facts-live-on-the-port-description.md
    - spec/decisions/211-one-leaf-read-keyed-by-leaf-tag.md
    - spec/decisions/189-remedies-asks-core-whether-a-fixture-row-meets-a-signature-or-acted-leaf.md

key-decisions:
  - "The resource-scoped read is not gathered into ScopedLeaf.ts (ADR-QD-227): a gather would close a cycle pnpm circular refuses or export the judgements' module-private lookups, deleting about four to sixteen lines and no agreement test, with no new scoped port planned"
  - "Reopening condition: a fourth scoped port, starting with a scratch-clone spike of the three gather shapes and ADR-QD-203's bench gate if readScoped moves"

requirements-completed: []
---

# Phase 114 Plan 01: The resource-scoped read stays where it is Summary

ADR-QD-227 records the rejection of gathering the resource-scoped read into `ScopedLeaf.ts`, argued from the ledger re-read at the base, with no code change.

## What was done

- **Task 1** (`fd4dd913`): recorded `phase_base` `fb978bbf27a58af65a2e2dfe9ea693757260da80`, quoted the nine ledger greps and five stop
  checks in `114-EVIDENCE.md`. Every line number matched the earlier reading. The stop did not fire: `stop: no`.
- **Task 2** (`bc09685b`): ADR-QD-227 with its index entry, traceability row and the CCR-QD-507 row, in one commit.
- **Task 3** (`b4bf4095`, `20b24eef`): one dated note each on ADR-QD-203, ADR-QD-211 and ADR-QD-189, the CCR row completed, the merge
  gate run, and `114-CLOSE.md`.

## Verdicts and results

- Stop verdict: `stop: no`. Three scoped ports, two fixture judgements, `readScoped` defined once, `ScopedLeaf.ts` importing no port
  module, and each agreement test comparing a pure judgement with the read over the fixture layer.
- Corrections the ledger found: `Explanation.ts:554` is a fourth reader of `isResourceScoped`; `ScopedLeaf.ts` has four value
  importers (`DecisionHistory.ts`, `SignatureHistory.ts`, `PortAccess.ts`, `Explanation.ts`) and `RelationshipResolver.ts` is not one;
  the `PortDescription.ts` and `Walk.ts` matches are comments; `isAnyActedLeaf` has a production reader, `Predicate.ts:484`.
- `pnpm check:pr`: exit 0, "ran 18 of 19 steps; "pnpm mutation" was skipped (release PRs run it)".
  - `PASS: 21   FAIL: 0   SKIP: 0 (strict: skips count as failures)`
  - `dod-table: 27 step(s) match pnpm check, 205 reference(s) resolve`
  - `devtools-claims: 8 claim(s) registered across 6 file(s)`
  - `api-surface: 949 export(s) documented across 9 package(s)`
  - `house-style: 684 file(s) clean (3 declared switch(es), 92 type-test file(s))`
  - `✔ No circular dependency found!`
- Empty diff: `git diff --name-only fb978bbf27a58af65a2e2dfe9ea693757260da80 -- packages scripts AGENTS.md .changeset 'stryker.*.mjs' spec/overview.md spec/behaviors spec/invariants.md` prints nothing, and `pnpm-lock.yaml` is unchanged.
- The `house-style:` and `api-surface:` lines equal the base's. Reservation file at the close: `{"CCR":507,"ADR":227,"BEH":877,"INV":462}`.
- Reports are in `reports/114-01-*` (untracked).

## Deviations from Plan

None - plan executed exactly as written.

## Known Stubs

None.

## Threat Flags

None. No source, network, auth or file-access surface changed.

## Notes for the orchestrator

- SCOPE-02 is superseded by ADR-QD-227, and SCOPE-01 and SCOPE-03 are complete. `requirements-completed` is left empty on purpose and
  no `requirements mark-complete` was run, per the owner rule; the REQUIREMENTS marks are the orchestrator's.
- Unused reservations, named in the CCR-QD-507 row: BEH-QD-873 to BEH-QD-877, INV-QD-461, INV-QD-462.

## Self-Check: PASSED

Files found: `114-EVIDENCE.md`, `114-CLOSE.md`, `spec/decisions/227-the-resource-scoped-read-stays-where-it-is.md`. Commits found as
ancestors of HEAD: `fd4dd913`, `bc09685b`, `b4bf4095`, `20b24eef`.
