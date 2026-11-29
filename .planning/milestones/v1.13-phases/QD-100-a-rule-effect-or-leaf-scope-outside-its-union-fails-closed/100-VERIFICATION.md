---
phase: QD-100-a-rule-effect-or-leaf-scope-outside-its-union-fails-closed
verified: 2026-11-29T23:00:00Z
status: passed
score: 4/4 must-haves verified
covered_files:
  - .planning/milestones/v1.13-phases/QD-100-a-rule-effect-or-leaf-scope-outside-its-union-fails-closed/100-01-PLAN.md
  - .planning/milestones/v1.13-phases/QD-100-a-rule-effect-or-leaf-scope-outside-its-union-fails-closed/100-01-SUMMARY.md
  - .planning/milestones/v1.13-phases/QD-100-a-rule-effect-or-leaf-scope-outside-its-union-fails-closed/100-02-PLAN.md
  - .planning/milestones/v1.13-phases/QD-100-a-rule-effect-or-leaf-scope-outside-its-union-fails-closed/100-02-SUMMARY.md
  - .planning/milestones/v1.13-phases/QD-100-a-rule-effect-or-leaf-scope-outside-its-union-fails-closed/100-03-PLAN.md
  - .planning/milestones/v1.13-phases/QD-100-a-rule-effect-or-leaf-scope-outside-its-union-fails-closed/100-03-SUMMARY.md
  - .planning/milestones/v1.13-phases/QD-100-a-rule-effect-or-leaf-scope-outside-its-union-fails-closed/100-04-PLAN.md
  - .planning/milestones/v1.13-phases/QD-100-a-rule-effect-or-leaf-scope-outside-its-union-fails-closed/100-04-SUMMARY.md
  - .planning/milestones/v1.13-phases/QD-100-a-rule-effect-or-leaf-scope-outside-its-union-fails-closed/100-05-PLAN.md
  - .planning/milestones/v1.13-phases/QD-100-a-rule-effect-or-leaf-scope-outside-its-union-fails-closed/100-05-SUMMARY.md
  - .planning/milestones/v1.13-phases/QD-100-a-rule-effect-or-leaf-scope-outside-its-union-fails-closed/100-06-PLAN.md
  - .planning/milestones/v1.13-phases/QD-100-a-rule-effect-or-leaf-scope-outside-its-union-fails-closed/100-06-SUMMARY.md
  - packages/core/src/Explanation.ts
  - packages/core/src/Policy.ts
  - packages/core/src/Predicate.ts
  - packages/core/src/ScopedLeaf.ts
  - packages/core/src/Walk.ts
  - packages/core/src/index.ts
  - packages/core/test/ClosedUnionReaders.test.ts
  - packages/devtools/src/model/Remedies.ts
covered_digest: "v4:sha256:e1d65541242f6af5ca6559c6902a148e8a9624383ec9fb30ce5199feae5d562f"
behavior_unverified: 0
overrides_applied: 0
re_verification:
  date: 2026-11-29
  reason: "covered files changed by a later v1.13 phase"
  previous_status: passed
  previous_score: 4/4
  later_commits_read: "986d2bef..HEAD over Explanation.ts, Policy.ts, Predicate.ts, Walk.ts, index.ts, ClosedUnionReaders.test.ts (Phases 101 and 101.1: eaacdd3a, 5d1cc7d6, 4b9fe5de, 2e2b9d2a, 6af3864e, 08d7ee88, 9dec31bd, 33bb3f7f, 326f6a90, a66860e3, a98938aa and the 101 undetermined-mark commits 6d732037, 61ab1d63)"
  outcome: "every truth holds at HEAD f45e938a; no reader gained a raw effect or scope comparison"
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

## Re-verification (2026-11-29)

Covered files changed again after the 2026-11-27 pass: Phases 101 and 101.1 added the undetermined mark, `denyFor`, `Judged {holds, cannot}` and the `Not` arm to `Walk.ts`, `Predicate.ts`, `Explanation.ts` and `Policy.ts`. Read at HEAD f45e938a, `git diff 986d2bef..HEAD` over the covered files. Line numbers below are HEAD's.

**Outcome:** `passed`, 4/4. Every effect read still goes through `effectiveEffect` and every scope read through `isResourceScoped`; the later phases added readers of the normalised value, not raw ones.

| # | Truth | HEAD status | Evidence at HEAD |
|---|-------|-------------|------------------|
| 1 | RED regression, failing text recorded, no `as` | holds | `100-RED-EVIDENCE.md:30` "231 failed, 8 passed of 239" is a historical record, unchanged by this pass. `ClosedUnionReaders.test.ts` is still present (413 lines) and passes: 243 tests at HEAD. The only later edit to it is `git diff 986d2bef..HEAD`: one expected string at `:189-196`, Phase 101's added deny-row sentence (", and a deny row whose condition cannot be established applies"). It still asserts the out-of-union effect is kept (`:189`) and named "deny (the effect ... is outside the closed union and is evaluated as Deny)". The fail-closed reading was not weakened. |
| 2 | evaluate denies every effect but `"Permit"`; every scope but `"Any"` is Resource | holds | Rules walk `Walk.ts:823` `const effect = effectiveEffect(rule.effect)`, then every later comparison reads that local (`:829`, `:837`); `Walk.ts:900` `effectiveEffect(decidingRule.rule.effect) === "Deny"`; `Walk.ts:908` compares `decisiveEffect`, which comes from the combining algorithm (`:790`), not a row. The undetermined-mark branch `:829` (`undetermined && effect === "Deny"`) takes the normalised local, so an out-of-union row is a Deny that applies. Scope: `ScopedLeaf.ts:46` `isResourceScoped = leaf.scope !== "Any"`, used at `PortAccess.ts:314,324` and `ScopedLeaf.ts:71,97`. Tests `ClosedUnionReaders.test.ts:97,111,123,138` (effect) and `:241,251` (scope) pass. |
| 3 | toPredicate and explain agree with evaluate on every out-of-union value; explain names the effect verbatim and never throws on a non-string | holds | `Predicate.ts:573` plans each row with `effectiveEffect(rule.effect)`. The Phase 101 reads `Predicate.ts:619,620,650,656` (`formulaFor`) and `:767-772` (`RuleTable` run, `rule.effect === "Deny" ? or([holds, cannot]) : holds`) read the plan's `effect`, already normalised at `:573`, so an out-of-union row reaches them as `Deny` and its `cannot` applies. `Explanation.ts:293` (`foldAligned`) and `:755` (the deny-row sentence's test) use `effectiveEffect`; `effectText` `:536-537` keeps `isRuleEffect` so a non-string is named, not lower-cased; `:554-558` read `isResourceScoped` and `isHistoryScope`. `Explanation.ts:447` still keeps the written `rule.effect`, on purpose, to name it verbatim. Tests `ClosedUnionReaders.test.ts:151,173,184,262` pass. |
| 4 | Two normalisers written once; no reader keeps its own comparison | holds | `Policy.ts:119` `isRuleEffect`, `:136` `effectiveEffect`; `index.ts:349` exports it; `ScopedLeaf.ts:46` `isResourceScoped`, `:60` `isHistoryScope`. Devtools `Remedies.ts:396` `effectiveEffect(rule.effect) === "Permit"`. A scan of every `.effect` / `.scope` read and every `"Permit"`/`"Deny"`/`"Any"` literal in `packages/*/src` outside Walk, Predicate, Explanation, PortAccess and ScopedLeaf finds only: `Inspect.ts:132` and `PolicyTree.tsx:65-66` (the aligned tree's `effect`, normalised at `Explanation.ts:293`), `PortReading.ts:67` (`call.scope`, a recorded port call's attribute used in a sentence, not a policy leaf read), and `Verdict.ts`/`Gates.ts`/`Lifecycle.ts`/`HydrationEngine.ts` verdict tags, which are decision verdicts, not rule effects. `PortAccess.ts:484` `isAnyActedLeaf` is the documented negation of `isResourceScoped`, pinned by `ClosedUnionReaders.test.ts:277-282`. |

**Score:** 4/4 truths verified, 0 behavior-unverified.

### Tests run at HEAD

| Command | Result |
|---------|--------|
| `pnpm vitest run packages/core/test/ClosedUnionReaders.test.ts packages/core/test/Predicate.test.ts packages/core/test/surface.test.ts packages/devtools/test/model/Remedies.test.ts packages/devtools/test/model/Inspect.test.ts packages/devtools/test/react/VerdictTreatment.test.tsx` | 6 files, 519 tests passed |
| `pnpm vitest run packages/core/test/ClosedUnionReaders.test.ts` | 1 file, 243 tests passed |

Not run: the whole workspace suite, Stryker, `pnpm check:pr`. AX-01 and AX-05 stay carried from phase close. `effectiveEffect` is still probed by `scripts/check-package-install.mjs:149,615,1178-1179` and listed at `packages/core/test/surface.test.ts:190`; `scripts/` was edited by later phases, none of those edits touches that probe.

### Covered paths rewritten before hashing

The twelve `100-0N-PLAN.md` / `100-0N-SUMMARY.md` entries moved from `.planning/phases/QD-100-.../` to `.planning/milestones/v1.13-phases/QD-100-.../` at the milestone close. `covered_files` now names the archived paths. The eight source and test paths are unchanged. `covered_digest` is the `verification fingerprint` output over them.

---

_Re-verified: 2026-11-29_
_Verifier: Claude (gsd-verifier)_
