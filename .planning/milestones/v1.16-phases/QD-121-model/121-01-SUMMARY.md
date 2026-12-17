---
phase: QD-121-model
plan: 01
subsystem: spec
tags: [spec, adr, gate-registry, effect-ui, hydration, id-ledger]

requires:
  - phase: QD-120-data-plane
    provides: "PolicyCatalog.policyHashOf, PolicyRefWire, GapCount and the spec id conventions this plan reserves against"
provides:
  - "ADR-QD-239: the gate registry contract lives in core, keyed by the policy's reference identity"
  - "ADR-QD-240: Effect UI registers its gates and counts its hydration where the dock reads it"
  - "the 24-id ledger every later plan of the phase cites by role"
  - "dated amendment notes and revision bumps on ADR-QD-080, 140, 053, 209, 204, 230, 052, 152 and 183"
affects: [QD-121 plans 02 to 20]

requirements-completed: [DVMOD-05, DVMOD-06]

actuals:
  tokens: 48000
  tasks: 2
  commits: 2

plan_head_before: 8b66ac38a40fa0a6f931feea6fed84bbbbc8ff3c
plan_head_after: a6d3eb6a240fb07cea3c2139852459bf28d3fbf2

tech-stack:
  added: []
  patterns:
    - "Every id reserved once with scripts/next-id.mjs before any text names it; later plans cite the ledger by role"
    - "An amendment is a dated Note in the amended ADR, a Status clause, and a scripts/spec-revise.mjs bump citing one CCR"

key-files:
  created:
    - spec/decisions/239-the-gate-registry-contract-lives-in-core-keyed-by-the-policys-reference-identity.md
    - spec/decisions/240-effect-ui-registers-its-gates-and-counts-its-hydration-where-the-dock-reads-it.md
  modified:
    - spec/decisions/index.yaml
    - spec/decisions/080-a-gate-registry-belongs-to-its-atom-set.md
    - spec/decisions/140-a-gates-write-side-is-a-leaf-below-the-atom-set.md
    - spec/decisions/053-a-gate-can-be-found.md
    - spec/decisions/209-the-gate-kind-facts-live-beside-gatekind.md
    - spec/decisions/204-named-barrels-and-visibility-only-files-folded-away.md
    - spec/decisions/230-the-effect-ui-binding-asks-for-decisions-as-queries.md
    - spec/decisions/052-hydration-is-counted-where-both-ends-can-see-it.md
    - spec/decisions/152-each-hydration-drop-reason-is-stated-once-with-its-kind.md
    - spec/decisions/183-hydration-drop-events-are-derived-from-their-buckets.md
    - spec/traceability.md
    - spec/README.md

key-decisions:
  - "ADR-QD-239 records the registry contract in core, the writer reachable only through gateWriterFor (ADR-QD-080's package-private writer reversed, with the reason), and the key rule gateKeyOf"
  - "ADR-QD-240 records the opt-in effect-ui gate registration, HydrationCounts.ts as the one writer of the five counters, the page-state refusal to drop-reason table and the deletion of pageStateRefusalsTotal"
  - "ADR-QD-183 is amended by ADR-QD-240: react's payload producers are keyed by a react-owned Exclude of StaticPayload and PayloadWithFailure"

duration: 35 min
completed: 2026-12-05
status: complete
---

# Phase QD-121 Plan 01: Spec first Summary

**Two ADRs record the gate registry contract in core (keyed by the policy's reference identity) and Effect UI's gate registration and hydration counters, nine older ADRs are amended and bumped, and 24 spec ids are reserved and ledgered. No file under `packages/` changed.**

## Id ledger

Reserved with `node scripts/next-id.mjs`, one call per id, in the order the plan states, before any text named one. Later plans cite these ids by role. The `adr-model` ADR (ADR-QD-241) is reserved and not yet written: plan 02 writes it with the pre-registered measurements.

| # | Role | Kind | Id |
| - | ---- | ---- | -- |
| 1 | adr-registry | ADR | ADR-QD-239 |
| 2 | adr-effect-ui | ADR | ADR-QD-240 |
| 3 | adr-model | ADR | ADR-QD-241 |
| 4 | beh-gate-contract | BEH | BEH-QD-918 |
| 5 | beh-gate-key | BEH | BEH-QD-919 |
| 6 | beh-gate-groups | BEH | BEH-QD-920 |
| 7 | beh-effect-ui-gates | BEH | BEH-QD-921 |
| 8 | beh-effect-ui-hydration-counts | BEH | BEH-QD-922 |
| 9 | beh-bulk-insert | BEH | BEH-QD-923 |
| 10 | beh-pair-index | BEH | BEH-QD-924 |
| 11 | beh-frame-batching | BEH | BEH-QD-925 |
| 12 | beh-bounds | BEH | BEH-QD-926 |
| 13 | beh-drop-ledger | BEH | BEH-QD-927 |
| 14 | beh-drop-total | BEH | BEH-QD-928 |
| 15 | beh-interval-bound | BEH | BEH-QD-929 |
| 16 | beh-public-model | BEH | BEH-QD-930 |
| 17 | beh-lens-reach | BEH | BEH-QD-931 |
| 18 | beh-agreement-corpus | BEH | BEH-QD-932 |
| 19 | inv-gate-key | INV | INV-QD-474 |
| 20 | inv-drop-total | INV | INV-QD-475 |
| 21 | ccr-adrs | CCR | CCR-QD-536 |
| 22 | ccr-dod | CCR | CCR-QD-537 |
| 23 | ccr-surface | CCR | CCR-QD-538 |
| 24 | ccr-behaviors | CCR | CCR-QD-539 |

**State of each id after this plan.** ADR-QD-239 and ADR-QD-240 exist, are in `spec/decisions/index.yaml` and have `spec/traceability.md` rows (no test path yet: plan 20 adds them, because the check refuses a path not on disk). ADR-QD-241, every BEH, both INV, and CCR-QD-537 to CCR-QD-539 are reserved and unwritten. CCR-QD-536 has its row in `spec/README.md`, naming every file this plan revised. Two ids in the ADRs' prose point at reserved, unwritten records: ADR-QD-239 cites BEH-QD-918 to BEH-QD-920 and INV-QD-474, and ADR-QD-240 cites BEH-QD-921 and BEH-QD-922. No gate checks BEH or INV citations for existence, and the later plans write them.

## Tasks and commits

| Task | Commit | What |
| ---- | ------ | ---- |
| 1 | `04270c14` | ADR-QD-239; dated notes and revision bumps on ADR-QD-080, 140, 053, 209, 204; index, traceability row, the CCR-QD-536 row |
| 2 | `a6d3eb6a` | ADR-QD-240; dated notes and bumps on ADR-QD-230, 052, 152, 183; index, traceability row, the CCR-QD-536 row extended |

Revisions: ADR-QD-080 1.6, 140 1.7, 053 1.10, 209 1.1, 204 1.2, 230 1.1, 052 1.7, 152 1.4, 183 1.5; `spec/traceability.md` 1.454; `spec/README.md` 1.560.

## Expectation changes

None. This plan edits no test and no source.

## Deviations from Plan

None - plan executed as written, with these judgement calls recorded for the later plans:

- **Decision ids are not in the ADR text.** The plan asks each Decision point to "cite its D-NN in prose", and the orchestrator's rule forbids a phase decision id in docs (`[no-planning-id]`). Each point cites its source by what it decides instead (for example "the writer is reachable only from the registry a binding is handed"). Plan 20's `surface-diff.mjs compare` reads the list in point 7 of ADR-QD-239, not a decision id.
- **`buildGateRegistry` is not exported.** The decision text says react builds its registry with core's `buildGateRegistry`, but the pre-stated surface list does not export it. ADR-QD-239 point 4 records that react calls `makeGateRegistry({ onIdCollision, onListenerThrew })` with the reporters already resolved, which behaves identically. `buildGateRegistry` and `OwnedGateRegistry` stay inside core's `GateRegistry.ts`.
- **ADR-QD-183 is amended as well as 230, 052 and 152** (the plan flagged it). Point 4 of ADR-QD-240 and the dated note on ADR-QD-183 state the resolution: react's `PayloadRefusalReason` becomes `Exclude<HydrationDropReasonOf<"payload">, "StaticPayload" | "PayloadWithFailure">`, stated once in `HydrationEvent.ts`. Its test-pin ripple is owner approval row 16, applied in plan 09.
- **Names the later plans use.** The new drop rows are `StaticPayload` and `PayloadWithFailure`; effect-ui's registration module is `packages/effect-ui/src/GateRegistration.ts` (the third file of `react-free-write-side`); the two `GateGroup` flags are `Unkeyable` and `collided`. The mechanism that carries a registration through a component's life is left to plan 08's executor, to be recorded in ADR-QD-240 by amendment.
- **The metric-table row is not removed here.** `pageStateRefusalsTotal` is still declared in `packages/effect-ui/src/BindingMetrics.ts`, so its row in `spec/behaviors/25-inspection.md` stays until the code plan that deletes the metric; the metric-table check compares the two in both directions. ADR-QD-240 point 3 states the row goes in the same change as the declaration.
- **`121-01-base.sha` is a working file** for the plan's acceptance diffs, committed with this SUMMARY.

**Total deviations:** 0 auto-fixed. **Impact:** none on scope.

## Verification

All pass at `a6d3eb6a`: `node scripts/spec-revise.mjs --check`; `bash spec/scripts/verify-traceability.sh --strict` (21 pass, 0 fail, 0 skip); `node scripts/check-doc-examples.mjs` (126 blocks compile); `node scripts/check-house-style.mjs` (756 files clean); also `check-dod-table.mjs`, `check-devtools-claims.mjs` and `check-api-surface.mjs` (1064 exports documented). `git diff --name-only <base> -- packages`, `git status --porcelain -- packages` and the diff of `pnpm-lock.yaml` and `package.json` against the base print nothing.

## Known Stubs

None. Both ADRs use `ts` fences or prose only.

## Threat Flags

None. No code, endpoint or schema changed. T-121-01 is mitigated by copying the pre-stated surface list verbatim into ADR-QD-239 point 7, T-121-02 by taking every id from `scripts/next-id.mjs`, and T-121-SC by installing nothing.

## Self-Check: PASSED

- ADR-QD-239 and ADR-QD-240 files exist, are in `index.yaml` and have traceability rows.
- Commits `04270c14` and `a6d3eb6a` are ancestors of HEAD.
- Each of the nine amended ADRs names the new ADR id; ADR-QD-183 names ADR-QD-240 and states the `Exclude`.
- The ledger has 24 rows, each with a numeric id.
