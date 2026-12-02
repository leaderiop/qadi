---
phase: QD-114-the-resource-scoped-read-gathered-into-scopedleaf
verified: 2026-12-02T00:00:00Z
status: passed
score: 6/6 must-haves verified
covered_files:
  - .planning/phases/QD-114-the-resource-scoped-read-gathered-into-scopedleaf/114-01-PLAN.md
  - .planning/phases/QD-114-the-resource-scoped-read-gathered-into-scopedleaf/114-01-SUMMARY.md
  - spec/README.md
  - spec/decisions/189-remedies-asks-core-whether-a-fixture-row-meets-a-signature-or-acted-leaf.md
  - spec/decisions/203-the-remaining-per-port-facts-live-on-the-port-description.md
  - spec/decisions/211-one-leaf-read-keyed-by-leaf-tag.md
  - spec/decisions/227-the-resource-scoped-read-stays-where-it-is.md
  - spec/decisions/index.yaml
  - spec/traceability.md
covered_digest: "v4:sha256:df84d49e2982ed6219ffd846f6e1a69425cbc0f286cccbc9e96f3a4694fe566d"
behavior_unverified: 0
overrides_applied: 0
---

# Phase QD-114: The resource-scoped read, gathered into ScopedLeaf Verification Report

**Phase Goal:** The resource-scoped read is written once in `ScopedLeaf.ts`; or, if the discuss step finds it is not worth raising without a new scoped port planned, the phase closes as a recorded rejection with the rejected option written down.
**Verified:** 2026-12-02
**Status:** passed (the recorded-rejection arm of the goal)
**Re-verification:** No, initial verification

## Goal Achievement

The goal is disjunctive. The phase took the rejection arm (D-06). That arm needs a recorded decision with the rejected option, real evidence, and no code change. All three hold in the codebase.

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | SCOPE-01: the decision is recorded in ADR-QD-227 with the rejected options and the review's test | VERIFIED | `spec/decisions/227-the-resource-scoped-read-stays-where-it-is.md` (Rev 1.1) states "not gathered into `ScopedLeaf.ts`, and nothing in code changes". "Alternatives rejected" lists six options (i) to (vi). The review's test appears in Context ("worth raising only if a new scoped port is planned"), and "No new scoped port is planned" is stated. Indexed in `index.yaml` and in the `traceability.md` row. |
| 2 | SCOPE-01: the evidence is real (code citations hold) | VERIFIED | 30 citations spot-checked against `packages/core/src`, all correct (see the table below). The cycle argument is confirmed: `LeafNeeds.ts:24` value-imports `DecisionHistory.ts`, which value-imports `ScopedLeaf.ts`. `PortAccess.ts` and `Ports.ts` import all the port modules. `readPort` (line 197) and `annotateQuestion` (line 93) are private to `PortAccess.ts`. `ScopedLeaf.ts` imports only `effect/Result`, `effect/Schema`, `Errors`, `Identity` (type), `PortDescription` (type) and `Resource`. The "stop: no" result is in `114-EVIDENCE.md:4`. |
| 3 | SCOPE-02 is conditional ("If gathered") and no code changed | VERIFIED | The requirement text begins "If gathered:". `git diff fb978bbf --stat -- packages scripts AGENTS.md .changeset spec/overview.md spec/behaviors spec/invariants.md pnpm-lock.yaml` prints nothing. The whole diff against base is `.planning/` and `spec/` only (17 files). Superseded by ADR-QD-227, so it is not a gap. The orchestrator marks REQUIREMENTS.md at close. |
| 4 | SCOPE-03: ADR-QD-203 item 6, ADR-QD-211 and ADR-QD-189 are each cited as standing with a dated note and a revision bump, and the decision text is unchanged | VERIFIED | `git diff -U0` per file shows only the Revision cell, the Change History cell and one added `> **Note (2026-12-02 ...)` block. ADR-203 goes 1.1 to 1.2 and the note sits after item 7. ADR-211 goes 1.0 to 1.1. ADR-189 goes 1.11 to 1.12 and the note sits under decision 3. There are no removed body lines. |
| 5 | SCOPE-03: the CCR row names every unused reservation, and those ids appear nowhere else | VERIFIED | `spec/README.md:444` (CCR-QD-507) ends "Unused: BEH-QD-873 ... BEH-QD-877, INV-QD-461, INV-QD-462". A repo-wide grep (excluding `node_modules`, `.git` and `lib`) finds the ids in `spec/README.md` only, plus `.planning/` working docs. No behaviour, invariant, traceability, package, feature or script file carries them. The `README.md` hits are all on line 444. |
| 6 | WX-01..07 hold | VERIFIED | See the WX table below. |

**Score:** 6/6 truths verified (0 present, behavior-unverified)

### ADR-QD-227 citation spot-check (all hold at HEAD)

| Citation | Observed |
|----------|----------|
| `ScopedLeaf.ts:53` | `isResourceScoped` is `leaf.scope !== "Any"` |
| `ScopedLeaf.ts:75-78` | `scopedResourceIdOf` |
| `ScopedLeaf.ts:94-117` | `requireResourceId`, with `named.leafName(leaf)` at line 113 |
| `PortAccess.ts:573,576` | `AnyActedLeaf` and `isAnyActedLeaf` (`scope === "Any"`) |
| `PortAccess.ts:307,312,322` | `scopedCall`, with `resourceScoped: isResourceScoped` in two rows |
| `PortAccess.ts:359,375,379` | `readScoped`, `requireResourceId(RESOURCE_SCOPED, ...)`, `scope: "Resource"` |
| `Predicate.ts:484` | `isAnyActedLeaf(leaf)` has a production reader, so premise (c) is corrected as claimed |
| `DecisionHistory.ts:183,216,343,454,480` | the span ternary, `scopedResourceIdOf`, `leafName`, `actedOutcomeFromEvents`, `requireResourceId` |
| `SignatureHistory.ts:142,183,347,492,512` | the same five items |
| `RelationshipResolver.ts:236,374` | `resourceIdOf(site.resource)` (no `ScopedLeaf` import) and `leafName: leaf.relation` |
| `LeafNeeds.ts:24` | `import { ACTED_ROWS } from "./DecisionHistory.ts"` |
| `Explanation.ts:27,554` | imports and reads `isResourceScoped` |
| `ClosedUnionReaders.test.ts:277` | the "a leaf scope test is one test" describe |
| `ScopedLeaf.ts` importers | `DecisionHistory.ts:51`, `SignatureHistory.ts:56`, `PortAccess.ts:55` and `Explanation.ts:27`; `RelationshipResolver.ts` is not among them |

### Cross-cutting requirements

| Req | Status | Evidence |
|-----|--------|----------|
| WX-01 | VERIFIED | `114-CLOSE.md` records `check:pr` exit 0 (18 of 19 steps run, mutation skipped by design), `spec:verify:strict` 21/0, gates 11 to 13 lines, `house-style` clean, and `pnpm circular` clean. The orchestrator re-checks (post-merge build exit 0, 337 files and 8694 tests) are consistent with it. |
| WX-02 | VERIFIED | Only the reserved ADR-QD-227 and CCR-QD-507 are used, and the unused BEH and INV ids are named. The reserved-ids file is recorded in CLOSE. |
| WX-03 | VERIFIED | `spec/overview.md`, `.changeset` and `packages` are unchanged, and no export moved. Gate 13 is clean at 949 exports. |
| WX-04 | VERIFIED | `packages`, `scripts` and `AGENTS.md` are unchanged, so no new forbidden construct or budget change. |
| WX-05 | VERIFIED (not applicable) | No source or test change, so no coverage or mutation figure can move. |
| WX-06 | VERIFIED (not applicable) | No behaviour change. The ADR records the `pnpm circular` verdict, and CLOSE holds a clean run. |
| WX-07 | VERIFIED | `git log fb978bbf..HEAD` shows 14 commits. Each has exactly one `Co-Authored-By:` line, equal to `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. `git rev-parse @{u}` reports no upstream for `arch-wave-18`. No `.changeset` or `pnpm-lock.yaml` change. No `.planning/milestones` file differs from base. |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| Revision matches the newest Change History entry in every spec doc | `node scripts/spec-revise.mjs --check` | "every Revision matches its newest Change History entry", exit 0 | PASS |
| No code change | `git diff fb978bbf --stat -- packages scripts AGENTS.md .changeset spec/overview.md spec/behaviors spec/invariants.md pnpm-lock.yaml` | empty | PASS |
| Trailers | per-commit count of `Co-Authored-By:` and of the exact Opus 5.5 line over `fb978bbf..HEAD` | 14 commits, each 1 and 1 | PASS |

`spec:verify:strict` was not re-run; the orchestrator ran it after the last spec edit (21/0). The Level 4 data-flow trace, key-link and probe steps are not applicable (no runnable code).

### Requirements Coverage

| Requirement | Status | Evidence |
|-------------|--------|----------|
| SCOPE-01 | SATISFIED | Truths 1 and 2. |
| SCOPE-02 | SUPERSEDED | Conditional on "If gathered". The gather was rejected in ADR-QD-227. Not a gap. |
| SCOPE-03 | SATISFIED | Truths 4 and 5. |
| WX-01..07 | SATISFIED | The table above. |

`REQUIREMENTS.md` still shows these as Pending. The orchestrator marks it at close, so this is not counted as a gap.

### Anti-Patterns Found

None. No source file changed. A scan for debt markers is not applicable, because the phase's files are markdown.

### Human Verification Required

None.

### Gaps Summary

No gaps. The phase took the rejection arm of its disjunctive goal. The decision, the six rejected alternatives and the reopening condition (a fourth scoped port) are written in ADR-QD-227, the evidence it cites matches the code at HEAD, and the repository holds no code change. The three affected ADRs carry dated standing notes, the unused BEH and INV reservations are named in the CCR row only, and the trailer and no-publish rules hold.

Minor observation, not a gap: ADR-QD-227's Status cell and index entry read "Accepted", so the ADR is the one new decision record for the phase, as the plan reserved.

---

_Verified: 2026-12-02_
_Verifier: Claude (gsd-verifier)_
