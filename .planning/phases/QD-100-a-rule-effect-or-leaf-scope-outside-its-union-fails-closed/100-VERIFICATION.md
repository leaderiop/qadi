---
phase: QD-100-a-rule-effect-or-leaf-scope-outside-its-union-fails-closed
verified: 2026-11-27T19:35:00Z
status: passed
score: 4/4 must-haves verified
covered_files:
  - .planning/phases/QD-100-a-rule-effect-or-leaf-scope-outside-its-union-fails-closed/100-01-PLAN.md
  - .planning/phases/QD-100-a-rule-effect-or-leaf-scope-outside-its-union-fails-closed/100-01-SUMMARY.md
  - .planning/phases/QD-100-a-rule-effect-or-leaf-scope-outside-its-union-fails-closed/100-02-PLAN.md
  - .planning/phases/QD-100-a-rule-effect-or-leaf-scope-outside-its-union-fails-closed/100-02-SUMMARY.md
  - .planning/phases/QD-100-a-rule-effect-or-leaf-scope-outside-its-union-fails-closed/100-03-PLAN.md
  - .planning/phases/QD-100-a-rule-effect-or-leaf-scope-outside-its-union-fails-closed/100-03-SUMMARY.md
  - .planning/phases/QD-100-a-rule-effect-or-leaf-scope-outside-its-union-fails-closed/100-04-PLAN.md
  - .planning/phases/QD-100-a-rule-effect-or-leaf-scope-outside-its-union-fails-closed/100-04-SUMMARY.md
  - .planning/phases/QD-100-a-rule-effect-or-leaf-scope-outside-its-union-fails-closed/100-05-PLAN.md
  - .planning/phases/QD-100-a-rule-effect-or-leaf-scope-outside-its-union-fails-closed/100-05-SUMMARY.md
  - .planning/phases/QD-100-a-rule-effect-or-leaf-scope-outside-its-union-fails-closed/100-06-PLAN.md
  - .planning/phases/QD-100-a-rule-effect-or-leaf-scope-outside-its-union-fails-closed/100-06-SUMMARY.md
  - packages/core/src/Explanation.ts
  - packages/core/src/Policy.ts
  - packages/core/src/Predicate.ts
  - packages/core/src/ScopedLeaf.ts
  - packages/core/src/Walk.ts
  - packages/core/src/index.ts
  - packages/core/test/ClosedUnionReaders.test.ts
  - packages/devtools/src/model/Remedies.ts
covered_digest: "v4:sha256:0531fc12ddb7ae3db4071fe4f91af1a20808e701e6db2d0e03e796116071d4eb"
behavior_unverified: 0
overrides_applied: 0
re_verification:
  previous_status: passed
  previous_score: 4/4
  gaps_closed: []
  gaps_remaining: []
  regressions: []
---

# Phase 100: Rule effect or leaf scope outside its union fails closed — Verification Report

**Phase Goal:** A rule whose `effect` is outside its union is a Deny, a leaf whose `scope` is outside its union is read as "this resource", and `evaluate`, `toPredicate` and `explain` read the same normalised fact.
**Verified:** 2026-11-27
**Status:** passed
**Re-verification:** Yes. The prior report went stale because Phase 101 edited `Explanation.ts`, `Predicate.ts`, `Walk.ts`, `index.ts` and `ClosedUnionReaders.test.ts`. Every truth was re-checked against the current code (line numbers have moved); the fingerprint is regenerated.

## Goal Achievement

### Observable Truths

| # | Truth (ROADMAP SC) | Status | Evidence in the current code |
|---|--------------------|--------|------------------------------|
| 1 | RED regression written on the phase base, failing text recorded, values built without `as` | VERIFIED | Historical artifact, unaffected by Phase 101: `100-RED-EVIDENCE.md` (231 of 239 tests failed on a tree with no `packages/*/src` diff from base `f97ff6ce`). `ClosedUnionReaders.test.ts` still present and passing. |
| 2 | evaluate denies every row whose effect is not `"Permit"` and reads every scope but `"Any"` as Resource | VERIFIED | `Walk.ts:816` `const effect = effectiveEffect(rule.effect)` (the `:822` comparison reads that normalised local) and `Walk.ts:893` `effectiveEffect(decidingRule.rule.effect) === "Deny"`. `ScopedLeaf.ts:46` `isResourceScoped = leaf.scope !== "Any"`, used by `PortAccess.ts:314,324` and `ScopedLeaf.ts:71,97`. Phase 101's undetermined-mark edits to the rules walk did not reintroduce a raw read. |
| 3 | toPredicate and explain agree with evaluate on every out-of-union value; explain names an out-of-union effect verbatim and never throws on a non-string | VERIFIED | `Predicate.ts:572` plans each row with `effectiveEffect(rule.effect)`; `Predicate.ts:618,619,649,655` and `:763-768` compare effects of rows already normalised at `:572`. `Explanation.ts:293` (`foldAligned`) and `:748` (deny test) go through `effectiveEffect`; `effectText` (`:536-537`) uses `isRuleEffect` so a non-string is named, not lower-cased; `:554-556` use `isResourceScoped`/`isHistoryScope`. `Explanation.ts:447` keeps the written `rule.effect` on purpose, to name it verbatim. Per-value tests in `ClosedUnionReaders.test.ts` pass. |
| 4 | Two normalisers written once (`effectiveEffect` in Policy.ts, exported; `isResourceScoped` in ScopedLeaf.ts); no reader keeps its own comparison | VERIFIED | `Policy.ts:119` `isRuleEffect`, `:136` `effectiveEffect`; exported at `index.ts:349`. `ScopedLeaf.ts:46` `isResourceScoped`, `:60` `isHistoryScope`. Devtools `Remedies.ts:396` reads `effectiveEffect(rule.effect)`. Scan for `.effect` / `.scope` comparisons across Walk, Predicate, Explanation, PortAccess, ScopedLeaf and `packages/devtools/src` finds no raw comparison. Other devtools reads (`Inspect.ts:132`, `PolicyTree.tsx:65-66`) carry the aligned-tree `effect`, already normalised at `Explanation.ts:293`. `PortAccess.ts:484` `isAnyActedLeaf` is the documented negation of `isResourceScoped` and is pinned by a test. |

**Score:** 4/4 truths verified, 0 behavior-unverified.

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| Phase regressions plus neighbours | `pnpm vitest run packages/core/test/ClosedUnionReaders.test.ts packages/core/test/Predicate.test.ts packages/core/test/surface.test.ts packages/devtools/test/model/Remedies.test.ts packages/devtools/test/model/Inspect.test.ts packages/devtools/test/react/VerdictTreatment.test.tsx` | 6 files, 519 tests passed | PASS |
| Whole workspace | `pnpm test` (run by the caller this session) | 310 files, 7393 tests passed | PASS (reported, not re-run here) |

### Requirements Coverage

All eight cross-cutting IDs and four phase IDs appear in the plans' `requirements:` frontmatter (100-01: EFFX-01, AX-05, AX-06, AX-08; 100-02: EFFX-02..04, AX-03, AX-04, AX-07; 100-03: EFFX-02..04, AX-04; 100-04: EFFX-03, AX-07; 100-05: AX-02, AX-07, AX-08; 100-06: AX-01, AX-04, AX-05, AX-08, EFFX-02) and are marked complete in `REQUIREMENTS.md`. No orphaned requirement.

| Requirement | Status | Evidence |
|-------------|--------|----------|
| EFFX-01 | SATISFIED | `100-RED-EVIDENCE.md`, base `f97ff6ce` |
| EFFX-02 | SATISFIED | `effectiveEffect` (`Policy.ts:136`), `isResourceScoped` (`ScopedLeaf.ts:46`), one each |
| EFFX-03 | SATISFIED | Truth 4 scan: Walk, Predicate, Explanation, Remedies |
| EFFX-04 | SATISFIED | `ClosedUnionReaders.test.ts`, Predicate and devtools suites pass |
| AX-01 | SATISFIED (carried) | `pnpm check:pr` green recorded at phase close; `pnpm test` green now. `git diff 986d2bef..HEAD -- scripts` is non-empty (`check-package-install.mjs`, +41/-1), which is Phase 101's wire-version probe; the `effectiveEffect` probe at `scripts/check-package-install.mjs:143,1027-1028` is intact. `pnpm check:pr` not re-run here. |
| AX-02 | SATISFIED | ADR-QD-213, CCR-QD-492, INV-QD-445; `spec/overview.md` change history 1.149 names `effectiveEffect` |
| AX-03 | SATISFIED | Recorded in ADR-QD-213 and plan summaries; idiom follows `isCombining`/`effectiveCombining` |
| AX-04 | SATISFIED | No `switch`, `fnUntraced`, `let`, `as` found in `ScopedLeaf.ts`; `effectiveEffect` is a strict-equality ternary |
| AX-05 | SATISFIED (carried) | `100-mutation-base.json` vs `100-mutation-close.json`: no drop on the six files. Not re-run after Phase 101 (it owns its own mutation score for the lines it added). |
| AX-06 | SATISFIED | RED evidence recorded before the source change |
| AX-07 | SATISFIED | `effectiveEffect` in `surface.test.ts:190`, `spec/overview.md`, package-install probe; changesets `core-rule-effect-and-scope-fail-closed.md` and `devtools-rule-effect-read-as-evaluated.md` present |
| AX-08 | SATISFIED | Working tree holds only the unrelated `.planning/config.json` and `.planning/state.json`; nothing committed by this verification |

### Anti-Patterns Found

None. No `TBD`/`FIXME`/`XXX` in the covered source files.

### Human Verification Required

None.

### Gaps Summary

None. Phase 101's edits to the rules walk, `toPredicate` and `explain` kept every effect read behind `effectiveEffect`, and the scope read behind `isResourceScoped`. The goal is delivered in the current code.

---

_Verified: 2026-11-27_
_Verifier: Claude (gsd-verifier)_
