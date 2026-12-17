---
phase: QD-126-exploring
plan: 01
subsystem: spec
tags: [adr, spec, sealed-environment, who-can, matrix, port-faults, sandbox, view-as]

requires:
  - phase: QD-125-policy-work
    provides: ADR-QD-247, the sealed `simulate`, `runChunked`, the pins and diff models Phase 126 reuses
provides:
  - "the phase base commit and the public surface before the phase"
  - "ADR-QD-248: every decision of Phase 126 with its rejected alternatives, bounds, names and the Effect UI reach"
  - "ADR-QD-146 and ADR-QD-246 amended in place (the sealed arm; one grant concept)"
  - "the id ledger for the phase's 24 BEH, 8 INV and 5 CCR roles"
affects: [QD-126-02, QD-126-04, QD-126-23, QD-126-24, QD-126-36]

actuals:
  tokens: 123700
  tasks: 3
  commits: 3

tech-stack:
  added: []
  patterns:
    - "spec first: the ADR states every decision, bound and name before any src edit"

key-files:
  created:
    - .planning/phases/QD-126-exploring/126-01-base.sha
    - .planning/phases/QD-126-exploring/126-surface-base.json
    - spec/decisions/248-exploring-a-matrix-and-who-can-in-the-sealed-environment-port-faults-as-scripted-doubles-and-a-development-only-sandbox.md
  modified:
    - spec/decisions/146-one-evaluation-environment-states-its-shadowing.md
    - spec/decisions/246-explaining-a-decision-why-not-verified-remedies-a-trace-a-diff-and-a-page-pause.md
    - spec/decisions/index.yaml
    - spec/traceability.md
    - spec/README.md

key-decisions:
  - "CANDIDATE_BOUND 200, MATRIX_CELL_BOUND 2,000, lane ring 500, chunk 50, fault set fixed at five (one per port)"
  - "Who-can calls decideSubjects once per chunk, not once per run with decideSubjectsStream"
  - "The D-25 words scan is the house rule dock-panel-words"
  - "The Effect UI reach is sandboxSeamOf(gates), one new @qadi/effect-ui value, and @qadi/effect-ui an optional peer of @qadi/devtools-ui (owner round 2)"

requirements-completed: [DVEXR-01, DVEXR-02, DVEXR-03, DVEXR-04]  # declared by the plan; REQUIREMENTS.md is marked by the orchestrator at phase close

plan_head_before: 183bb8d9fe0781ed0aea9c1c027448f7a9bd3e32
plan_head_after: d32ebbef2e1ca7d952cc14110cf81839bbd43b3a
commits: 3

coverage:
  - id: D1
    description: "Base sha and the surface snapshot taken before any packages edit"
    verification:
      - kind: other
        ref: "test -s 126-01-base.sha && test -s 126-surface-base.json (task 1 verify)"
        status: pass
    human_judgment: false
  - id: D2
    description: "ADR-QD-248 states every decision, bound, name and the Effect UI reach; indexed and traced"
    verification:
      - kind: other
        ref: "node scripts/spec-revise.mjs --check && bash spec/scripts/verify-traceability.sh --strict (21 PASS, 0 FAIL)"
        status: pass
    human_judgment: false
  - id: D3
    description: "ADR-QD-146 and ADR-QD-246 amended in place with superseded text kept as blockquotes"
    verification:
      - kind: other
        ref: "grep of the amendment key words and the same two spec gates"
        status: pass
    human_judgment: false

duration: 25min
completed: 2026-12-09
status: complete
---

# Phase 126 Plan 01: Spec first, part one Summary

**ADR-QD-248 states Phase 126's thirty decisions, bounds and names before any code, with the seal (ADR-QD-146) and the grant concept (ADR-QD-246) amended in place and the base commit and public surface recorded.**

## Performance

- **Duration:** about 25 min
- **Completed:** 2026-12-09
- **Tasks:** 3 (one tracer, two auto)
- **Files changed:** 8 (3 created, 5 modified); nothing under `packages/`, `examples/` or `scripts/`

## Accomplishments

- `126-01-base.sha` holds `183bb8d9fe0781ed0aea9c1c027448f7a9bd3e32`, written first; `126-surface-base.json` is the surface at that commit
  (`pnpm build`, then `surface-diff snapshot`: 1298 exports over 15 entries), taken before any `packages/` edit.
- ADR-QD-248 (Accepted, 2026-12-09) in sections a. to k.: the completed seal; candidates and the matrix; who-can, its route and the one grant;
  the Access tab; port faults; the sandbox; view-as and the subject-key rule; the Effect UI reach (`sandboxSeamOf(gates)`); words, judges, order,
  examples, surface roles and changesets; the owner's two approval rounds and what was reported, not made; the planner's choices with reasons.
  The `Surface` section is an empty heading for plan 02.
- ADR-QD-146 Rev 1.1: an Amendment section making `EvaluationShadowing` `"none" | "sealed"` with the five shadows (sink, cache, `MetricRegistry`,
  `TracerEnabled` off, `MinimumLogLevel` `"None"`), the off-fiber caveat and the rejected alternatives; the superseded sentences are `>` blockquotes.
- ADR-QD-246 Rev 1.7: the remedies grant is one capability of `Grant`, read through `fetchGrant`; `RemediesGrant`/`fetchRemediesGrant` removed.
- Index, traceability (Rev 1.481) and README (Rev 1.610, row CCR-QD-565 naming all files) updated; `spec-revise --check` and
  `verify-traceability.sh --strict` pass (21 PASS, 0 FAIL).

## Id ledger

Reserved by the phase CONTEXT (not re-reserved): ADR-QD-248, BEH-QD-1019 to 1042, INV-QD-497 to 504. Reserved here with `scripts/next-id.mjs CCR`, one call per role.

| # | Role | Kind | Id |
| - | ---- | ---- | -- |
| 1 | adr-exploring | ADR | ADR-QD-248 |
| 2 | beh-seal | BEH | BEH-QD-1019 |
| 3 | beh-candidates | BEH | BEH-QD-1020 |
| 4 | beh-directory | BEH | BEH-QD-1021 |
| 5 | beh-matrix-batch | BEH | BEH-QD-1022 |
| 6 | beh-matrix-cells | BEH | BEH-QD-1023 |
| 7 | beh-matrix-source | BEH | BEH-QD-1024 |
| 8 | beh-matrix-explain | BEH | BEH-QD-1025 |
| 9 | beh-whocan-run | BEH | BEH-QD-1026 |
| 10 | beh-whocan-grant | BEH | BEH-QD-1027 |
| 11 | beh-grant | BEH | BEH-QD-1028 |
| 12 | beh-whocan-limits | BEH | BEH-QD-1029 |
| 13 | beh-access-tab | BEH | BEH-QD-1030 |
| 14 | beh-faults | BEH | BEH-QD-1031 |
| 15 | beh-faults-where | BEH | BEH-QD-1032 |
| 16 | beh-faults-reset | BEH | BEH-QD-1033 |
| 17 | beh-sandbox | BEH | BEH-QD-1034 |
| 18 | beh-as-yourself | BEH | BEH-QD-1035 |
| 19 | beh-holds | BEH | BEH-QD-1036 |
| 20 | beh-lane | BEH | BEH-QD-1037 |
| 21 | beh-banner | BEH | BEH-QD-1038 |
| 22 | beh-sandbox-tab | BEH | BEH-QD-1039 |
| 23 | beh-dev-only | BEH | BEH-QD-1040 |
| 24 | beh-view-as | BEH | BEH-QD-1041 |
| 25 | beh-subject-key | BEH | BEH-QD-1042 |
| 26 | inv-seal | INV | INV-QD-497 |
| 27 | inv-whocan-grant | INV | INV-QD-498 |
| 28 | inv-never-a-verdict | INV | INV-QD-499 |
| 29 | inv-faults-only-doubles | INV | INV-QD-500 |
| 30 | inv-dev-only | INV | INV-QD-501 |
| 31 | inv-sandbox-persists-nothing | INV | INV-QD-502 |
| 32 | inv-subject-key | INV | INV-QD-503 |
| 33 | inv-measured-under | INV | INV-QD-504 |
| 34 | ccr-adrs | CCR | CCR-QD-565 |
| 35 | ccr-behaviors | CCR | CCR-QD-566 |
| 36 | ccr-seal | CCR | CCR-QD-567 |
| 37 | ccr-surface | CCR | CCR-QD-568 |
| 38 | ccr-claims | CCR | CCR-QD-569 |

That is 38 rows: 1 ADR, 24 BEH (1019 to 1042, in the `<specifics>` order), 8 INV and 5 CCR.

Only `ccr-adrs` (CCR-QD-565) is used so far. CCR-QD-566 to 569 are reserved and unused until plans 02 and later write their rows.

## Task Commits

1. **Task 1 (tracer): base sha, snapshot, ADR-QD-248, index, traceability, CCR row** - `ccf03523c`
2. **Task 2: amend ADR-QD-146 and ADR-QD-246** - `3b38b7725`
3. **Task 3: the assumption-delta (identity) record, and the no-src check** - `d32ebbef2`

## Decisions Made

See `key-decisions`. The ADR is the record; each is a planner choice with its reason in section k.

## Deviations from Plan

None - plan executed exactly as written, with one note: the identity paragraph the plan places in Task 3 was already part of the ADR's
Consequences when Task 1 wrote it (the ADR's text was drafted whole). Task 3 therefore only bumped the ADR's revision with a history entry
naming it, and ran the no-`packages`/`examples`/`scripts` check (empty diff against the base sha).

Plan-directed expectation changes: none. This plan changes no test and no code. No owner approval was needed; the owner's round 1 and round 2
approvals are quoted in ADR-QD-248 section j. as the record the later plans' preconditions rely on.

## Issues Encountered

None.

## Notes for later plans

- The surface compare prints to stderr and exits 1 on any difference; capture `2>&1` and refuse KIND/ENTRY lines (carried from the planner's finding 4).
- Plan 02 states the pre-stated surface in ADR-QD-248's empty `Surface` section and uses `ccr-surface` (CCR-QD-568); plan 03 onward use `ccr-behaviors`
  (566) for `spec/behaviors/40-devtools-exploring.md`, `ccr-seal` (567) for the core seal, and `ccr-claims` (569) for the devtools-spec claims.
- ADR-QD-245, ADR-QD-242 and ADR-QD-241 each still need a dated amendment note from the plan that builds the change (the ADR's Consequences says so).
- `spec/decisions/index.yaml` statuses for ADR-QD-146 and ADR-QD-246 were left as they were; the amendments live in the documents' own Status lines.

## Known Stubs

None.

## Threat Flags

None. The plan adds no code, endpoint or file access.

## Self-Check: PASSED

- FOUND: `126-01-base.sha`, `126-surface-base.json`, ADR-QD-248 file
- FOUND commits: ccf03523c, 3b38b7725, d32ebbef2 (ancestors of HEAD)
- `git diff --name-only 183bb8d9f -- packages examples scripts` prints nothing
- `node scripts/spec-revise.mjs --check` and `bash spec/scripts/verify-traceability.sh --strict` pass (21 PASS, 0 FAIL)
- no `-NEXT` placeholder id in ADR-QD-248
