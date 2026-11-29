---
phase: QD-100-a-rule-effect-or-leaf-scope-outside-its-union-fails-closed
plan: 05
subsystem: spec
tags: [spec, adr, invariant, traceability, changeset, closed-union, fail-closed]

requires:
  - phase: QD-100 plan 02
    provides: effectiveEffect, isRuleEffect, the walk/predicate/rendering reading an out-of-union effect as Deny
  - phase: QD-100 plan 03
    provides: isResourceScoped true at any scope but Any, isHistoryScope, scopeText
  - phase: QD-100 plan 04
    provides: devtools remedies reading effectiveEffect, the gate-14 probe
provides:
  - ADR-QD-213 (Accepted), indexed and traced
  - INV-QD-445 and the amended INV-QD-018, INV-QD-021, INV-QD-031, INV-QD-288
  - BEH-QD-111, BEH-QD-092, BEH-QD-141, BEH-QD-319 stating the rule normatively
  - the completed CCR-QD-492 row (BEH-QD-836 reserved and unused)
  - two patch changesets, @qadi/core and @qadi/devtools
affects: [100-06]

phase_base: f97ff6cee1d2fc80df133f2ca5ffb7d14e91d083
plan_head_before: 52f1f39a30ca61f4534336f5d7f46b98ec662a60
plan_head_after: 032d4989be76e337daadc2e74449d3b771f5f588

estimate:
  tokens: 140000
  tasks: 3
actuals:
  tokens: 48000
  tasks: 3
  commits: 3

tech-stack:
  added: []
  patterns:
    - "a spec revision goes through spec-revise.mjs once per document; a CCR row grows in place until its last document lands"

key-files:
  created:
    - spec/decisions/213-a-closed-union-policy-field-read-in-process-fails-closed.md
    - .changeset/core-rule-effect-and-scope-fail-closed.md
    - .changeset/devtools-rule-effect-read-as-evaluated.md
  modified:
    - spec/README.md
    - spec/decisions/index.yaml
    - spec/traceability.md
    - spec/behaviors/15-rules.md
    - spec/behaviors/12-history.md
    - spec/behaviors/18-explanation.md
    - spec/invariants.md

key-decisions:
  - "ADR-QD-213 records the family rule and the hasNotActed consequence (accepted); Schema.is, an Any reading of an out-of-union scope, an evaluation-time refusal and deciding-branch-only normalising are its rejected alternatives."
  - "No new BEH: the rule amends BEH-QD-111, BEH-QD-092, BEH-QD-141 and BEH-QD-319, so BEH-QD-836 is named reserved and unused in the CCR row (rejected: minting a behaviour with no requirement of its own)."
  - "The BEH-QD-319 signature fence now reads `effect: RuleEffect | undefined` (the shipped AlignedNode type), a ```ts listing fence, not a compiled one."

requirements-completed: [AX-02, AX-07, AX-08]

duration: 25min
completed: 2026-11-27
status: complete
---

# Phase 100 Plan 05: Spec, ADR-QD-213 and changesets Summary

**ADR-QD-213, INV-QD-445, four amended behaviours, the completed CCR-QD-492 row and two patch changesets state and trace the closed-union reading of a rule effect (Deny) and a leaf scope (Resource), exactly as plans 02 to 04 shipped it.**

## Accomplishments

- `spec/decisions/213-...md`: family rule (`combining` as `DenyOverrides`, field strategy as no field, `effect` as `Deny`, `scope` as `"Resource"`), one normaliser per fact, `effectiveEffect` public while `effectiveCombining`, `isRuleEffect` and `isHistoryScope` are not, `PortAccess.ts` unedited with its line-339 comment recorded as stale for v1.12, `PortReading.ts` unchanged, `Schema.is` rejected, the `hasNotActed` consequence accepted. Index entry and traceability row added.
- BEH-QD-111 (effect outside the union decides as Deny, rendered named), BEH-QD-092 (scope outside the union read as `"Resource"`, with the `hasNotActed` sentence), BEH-QD-141 (totality covers `effect` and `scope`, "Extended in CCR-QD-492"), BEH-QD-319 (a position's `effect` is the evaluated effect, written value stays on the row).
- INV-QD-445 new; INV-QD-018, INV-QD-021, INV-QD-031 and INV-QD-288 name the new mechanisms and tests ("at any scope but `Any`"). Traceability: INV-QD-445 row, `ClosedUnionReaders.test.ts` in section 4, four test-file rows gain INV-QD-445 and ADR-QD-213, amended-in-CCR-QD-492 notes on documents 12, 15 and 18.
- CCR-QD-492 row lists every revised document with its revision as each header now reads it; closes with BEH-QD-836 reserved and unused.
- Changesets: `@qadi/core` patch (effects and scopes, `hasNotActed` reading, `effectiveEffect`, decoded policies unaffected) and `@qadi/devtools` patch. Nothing versioned or published.

## Task Commits

1. **Task 1 (tracer): ADR-QD-213, index, traceability row, CCR-QD-492 row** - `5a3e02e9` (docs)
2. **Task 2: behaviours, invariants, traceability** - `96492b9a` (docs)
3. **Task 3: complete CCR-QD-492, changesets** - `032d4989` (docs)

Final revisions: README 1.419, traceability 1.338, invariants 1.237, 15-rules 1.2, 12-history 1.7, 18-explanation 1.13, ADR-QD-213 1.0 (overview 1.149 from 100-02).

## Deviations from Plan

None - plan executed as written. The tracer's `<verify>` (`pnpm spec:verify:strict`) passed end to end before Task 2.

One handling note, not a deviation: the plan-head ledger file the executor protocol keeps under the git dir was not written, because that directory lives under the other checkout's `.git/worktrees`; `plan_head_before` is the HEAD recorded at start (`52f1f39a`) and `commits: 3` is measured from it with `git rev-list --count`. The ADR numbering gap 205 to 212 caused no gate failure.

## Issues Encountered

None. `pnpm spec:verify:strict` (21 checks), `pnpm spec:examples` (122 blocks), `node scripts/spec-revise.mjs --check` and `pnpm spec:api` (944 exports) exit 0. No ```typescript fence was added; no `packages/*/src` file, CHANGELOG or package.json changed; no release commit exists since the phase base; only the four reserved ids appear as new ids.

## Known Stubs

None.

## Threat Flags

None. T-100-13 and T-100-14 are mitigated as the register specifies (the consequence is in the ADR, INV-QD-445 and BEH-QD-092; the core changeset states the `"Resource"` reading and that decoded policies are unaffected).

## Self-Check: PASSED

- Files exist: ADR-QD-213, both changesets, all seven modified spec files
- Commits exist: `5a3e02e9`, `96492b9a`, `032d4989`
- Plan acceptance greps all pass (INV-QD-445 once, anchor in traceability, `ClosedUnionReaders.test.ts` traced, CCR row complete and without "so far", changeset heads)
