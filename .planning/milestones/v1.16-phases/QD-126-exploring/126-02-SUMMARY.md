---
phase: QD-126-exploring
plan: 02
subsystem: spec
tags: [spec, behaviors, invariants, traceability, surface, sealed-environment, who-can, matrix, port-faults, sandbox, view-as]

requires:
  - phase: QD-126-exploring
    provides: ADR-QD-248 (plan 01), the id ledger and the base commit
provides:
  - "spec/behaviors/40-devtools-exploring.md: BEH-QD-1019 to BEH-QD-1042, specified before the code"
  - "INV-QD-497 to INV-QD-504 in spec/invariants.md"
  - "traceability rows for all 24 behaviours and 8 invariants, and the DVEXR-01 to DVEXR-04 table"
  - "126-surface-expected.txt (67 ADDED, 2 REMOVED) and ADR-QD-248's Surface section"
affects: [QD-126-03, QD-126-04, QD-126-23, QD-126-24, QD-126-36]

actuals:
  tokens: 87900
  tasks: 3
  commits: 3

tech-stack:
  added: []
  patterns:
    - "spec first: behaviours, invariants and the public surface are stated and traced before any src edit"

key-files:
  created:
    - spec/behaviors/40-devtools-exploring.md
    - .planning/phases/QD-126-exploring/126-surface-expected.txt
  modified:
    - spec/behaviors/index.yaml
    - spec/behaviors/39-devtools-policy-work.md
    - spec/invariants.md
    - spec/traceability.md
    - spec/README.md
    - spec/decisions/248-exploring-a-matrix-and-who-can-in-the-sealed-environment-port-faults-as-scripted-doubles-and-a-development-only-sandbox.md

key-decisions:
  - "The behaviour document's status is Specified (precedent: file 39 at 1.0); the plans that build each behaviour name its tests, so the test column of a new row says not yet written"
  - "Holds run through the sealed environment as a latch, not as a port reply, because a question that reads no port cannot be held by a port reply (BEH-QD-1036 records the reading)"
  - "Who-can's words never claim a total: the heading is Allowed among {n} candidates, and nobody else, only these, everyone and complete are refused in every sentence of WhoCanText and MatrixText"

requirements-completed: [DVEXR-01, DVEXR-04, DVEXR-02, DVEXR-03]  # declared by the plan; REQUIREMENTS.md is marked by the orchestrator at phase close

plan_head_before: ed3d75ed9aa4a833f763d40e07897cf1617872c6
plan_head_after: 3f1b86504c3d7a926f020ca17bab796ee63d6be2
commits: 3

coverage:
  - id: D1
    description: "BEH-QD-1019, the complete seal, with INV-QD-497, indexed and traced"
    verification:
      - kind: other
        ref: "node scripts/spec-revise.mjs --check && bash spec/scripts/verify-traceability.sh --strict (21 PASS, 0 FAIL)"
        status: pass
    human_judgment: false
  - id: D2
    description: "BEH-QD-1020 to 1042 and INV-QD-498 to 504 written, traced, revisions bumped citing CCR-QD-566"
    verification:
      - kind: other
        ref: "the plan's loops over seq 1019 1042 and seq 497 504, plus the same two spec gates (21 PASS, 0 FAIL)"
        status: pass
    human_judgment: false
  - id: D3
    description: "The surface list pre-stated in 126-surface-expected.txt and ADR-QD-248's Surface section, which agree"
    verification:
      - kind: other
        ref: "task 3 verify: 67 ADDED, 2 REMOVED, no KIND or ENTRY line, sandboxSeamOf present, spec-revise --check, empty git diff of packages, examples and scripts against 126-01-base.sha"
        status: pass
    human_judgment: false

duration: 70min
completed: 2026-12-09
status: complete
---

# Phase 126 Plan 02: Spec first, part two Summary

**The exploring phase's twenty-four behaviours and eight invariants are specified, traced and revision-bumped before any code, and its public surface (67 names added, 2 removed) is pre-stated in the ADR and in an expected-surface file the later plans must equal.**

## Performance

- **Duration:** about 70 min (most of it waiting on `verify-traceability.sh --strict` under a busy host)
- **Completed:** 2026-12-09
- **Tasks:** 3 (one tracer, two auto)
- **Files changed:** 9 (2 created, 7 modified); nothing under `packages/`, `examples/` or `scripts/`

## Accomplishments

- **Task 1 (tracer), commit 68edb6175.** `spec/behaviors/40-devtools-exploring.md` opens with BEH-QD-1019, the complete seal (`EvaluationShadowing = "none" | "sealed"`, three
  REQUIREMENT blocks, must-not, tests); INV-QD-497; the index, traceability and README rows; and doc 39's next link. Both spec gates passed on the proven slice before the
  expansion, as the tracer gate requires.
- **Task 2, commit 32b3264ca.** BEH-QD-1020 to 1042 and INV-QD-498 to 504, each behaviour with its decision link, requirement id, invariant links, a `ts` signature listing, REQUIREMENT
  blocks, a must-not and tests. Traceability gained a row for each, and a DVEXR-01 to DVEXR-04 table after the DVPOL table. Revisions of 40, invariants, traceability and README were
  bumped through `spec-revise`, citing CCR-QD-566.
- **Task 3, commit 3f1b86504.** `126-surface-expected.txt` (69 lines: 64 `@qadi/devtools` ADDED, 1 `@qadi/effect-ui`, 2 `@qadi/http`, and 2 `@qadi/devtools` REMOVED, in the compare's
  entry then name order) and ADR-QD-248's Surface section (Rev 1.2, citing CCR-QD-565), which names every listed name, the types that change shape without a name change, and the rule
  that a later plan adds a missing name to both files with a `ccr-surface` row.
- Every edge the plan named is stated: candidate order; a matrix with no candidate, action or resource is not ready; a second fault replaces the first; an empty fault set changes
  nothing; `PORT_NAMES` order; `SlowNeedsAnAnswer`; BEH-QD-1029's refused words and `Allowed among`; BEH-QD-1032's no-fault-set entry points (pins, the policy diff, impact replay,
  `exportTest`, why-not's evaluate-all and remedy verification); and BEH-QD-1040's `#sandbox` condition in all three packages and the `sandbox-dev-only` rule.

## Deviations from Plan

None - plan executed exactly as written.

### Planner readings, recorded in the specification

1. **No role is always offered as a candidate** (BEH-QD-1020): `NoRole` is always in the candidate set.
2. **Doc status is Specified**, as file 39 was at 1.0.
3. **A who-can grant withdrawn while the sandbox decides as a Directory subject ends the sandbox** and says so (BEH-QD-1041), because the choice rests on a grant no longer held.
4. **View-as with no chosen subject is "as yourself"** (BEH-QD-1035), the plan's flagged assumption; where the binding holds only a key, "as yourself" is unavailable with its reason stated.
5. **A matrix with no candidate, action or resource is not ready**, runs nothing and says so (BEH-QD-1022).
6. **Holds as a latch** (BEH-QD-1036): DVEXR-04 says forced states run through `scriptedPort`; a pure-role question reads no port, so port faults run through `scriptedPort` and holds
   through the sealed environment. The behaviour carries a "Reading of the requirement" note.

No owner-approved test-expectation change was needed or made in this plan (it changes no test).

## Notes for later plans

- Later plans must make the compare equal `126-surface-expected.txt` exactly (`scripts/surface-diff.mjs`, stderr, exit 1 on any difference). A name they need that the list lacks goes in both the
  file and ADR-QD-248's Surface section, with a `ccr-surface` (CCR-QD-568) row, never silently. This plan added no CCR-QD-568 README row, because no name was added after the list.
- Every new traceability row's test column says "not yet written"; the plan that builds each holder replaces it with its real test paths (`verify-traceability.sh` checks only that a named
  path exists).
- The behaviour file uses `ts` fences (signature listings, not compiled), as file 39 does; a later plan that wants a compiled example uses a `typescript` fence.
- `spec/behaviors/40-devtools-exploring.md` is Rev 1.1, `spec/invariants.md` 1.297, `spec/traceability.md` 1.483, `spec/README.md` 1.612 and ADR-QD-248 1.2; any further edit bumps through `spec-revise`.
- `verify-traceability.sh --strict` takes minutes on a loaded host and exceeds a 120 s tool timeout; run it in the background.

## Known Stubs

None. (The "not yet written" test cells are the spec-first state the plan states, not stubs in shipped code.)

## Threat Flags

None. The plan edits specification files only.

## Self-Check: PASSED

- FOUND: spec/behaviors/40-devtools-exploring.md (24 `## BEH-QD-` headings, 1019 to 1042)
- FOUND: spec/invariants.md (INV-QD-497 to 504)
- FOUND: .planning/phases/QD-126-exploring/126-surface-expected.txt (67 ADDED, 2 REMOVED)
- FOUND commits: 68edb6175, 32b3264ca, 3f1b86504
- `node scripts/spec-revise.mjs --check` and `bash spec/scripts/verify-traceability.sh --strict` (21 PASS, 0 FAIL) pass; `git diff` of `packages`, `examples` and `scripts` against `126-01-base.sha` is empty.
