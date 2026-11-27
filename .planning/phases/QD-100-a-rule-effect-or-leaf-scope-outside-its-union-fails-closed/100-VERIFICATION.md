---
phase: QD-100-a-rule-effect-or-leaf-scope-outside-its-union-fails-closed
verified: 2026-11-27T09:10:00Z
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
covered_digest: "v4:sha256:f7f9e085cb5a1e230eb3a548b7842d18795f37d3467d93620149204b759af7bf"
behavior_unverified: 0
overrides_applied: 0
---

# Phase 100: Rule effect or leaf scope outside its union fails closed — Verification Report

**Phase Goal:** A rule whose `effect` is outside its union is a Deny, a leaf whose `scope` is outside its union is read as "this resource", and `evaluate`, `toPredicate` and `explain` read the same normalised fact.
**Status:** passed
**Re-verification:** No — initial verification

## Observable Truths

| # | Truth (ROADMAP SC) | Status | Evidence |
|---|--------------------|--------|----------|
| 1 | RED regression written on the phase base, failing text recorded, values built without `as` | VERIFIED | `100-RED-EVIDENCE.md`: 231 of 239 tests failed on a tree where `git diff f97ff6ce -- packages/*/src` was empty, with assertion text per value ("Xor", "deny", "", "toString", "constructor", "__proto__", "hasOwnProperty", 42, true, {}, null, undefined). `OUTSIDE_UNION` in `packages/core/test/helpers.ts` builds each through `JSON.parse` (undefined from `JSON.parse("{}").absent`), no casts. Scope RED cases for HasActed, HasNotActed, HasSignature recorded. |
| 2 | evaluate denies every row whose effect is not `"Permit"` (decisive under each combining) and reads every scope but `"Any"` as Resource | VERIFIED | `Walk.ts:778` (decisive-row test) and `:834` (deciding branch) both read `effectiveEffect(rule.effect)`. `ScopedLeaf.ts:46` `isResourceScoped = scope !== "Any"`, used by `PortAccess.ts:314,324` (resource-scoped routing) so the read needs an id. Tests `evaluate reads the effect X as Deny, under every algorithm`, `under DenyOverrides ... outweighs an earlier Permit`, concurrent-path twin, and `evaluate reads the scope X of <leaf> as Resource` all pass (run below). |
| 3 | toPredicate and explain agree with evaluate on every out-of-union value; explain names an out-of-union effect verbatim and never throws on a non-string | VERIFIED | `Predicate.ts:496` plans each row with `effectiveEffect`; `formulaFor`/run stop test see only Permit/Deny. `Explanation.ts` `effectText` (non-string safe, names value verbatim + evaluated reading) and `scopeText`; `foldAligned` carries `effectiveEffect`. Per-value tests in each of the three readers (`toPredicate reads the effect X as Deny and agrees with evaluate`, `toPredicate folds a table...`, `explain keeps the effect X and renderExplanation names it`, scope twins) all pass, including 42/true/{}/null/undefined. |
| 4 | Two normalisers written once (`effectiveEffect` in Policy.ts exported; `isResourceScoped` in ScopedLeaf.ts); no reader keeps its own comparison | VERIFIED | `Policy.ts` adds `isRuleEffect` + `effectiveEffect`; exported at `index.ts:349`; `ScopedLeaf.ts` adds `isResourceScoped`/`isHistoryScope`. Scan of named readers (see below) finds no raw comparison of a row's written `effect` or leaf `scope`. `PortReading.ts` unchanged (`git diff` empty for it). |

**Score:** 4/4 truths verified, 0 behavior-unverified (every behavior-dependent truth is exercised by a passing test).

### Structural scan (SC 4)

Grep for `=== / !== "Permit"|"Deny"|"Resource"|"Any"` in the named readers:

- `Walk.ts:778, 834` and `Remedies.ts:396`: compare the output of `effectiveEffect(...)`, not the raw field.
- `Predicate.ts:527, 530, 541` (`formulaFor`) and `:632`: compare plan-row effects that `compileTree` already normalised at `:496`.
- `Explanation.ts`: no literal comparison; goes through `effectiveEffect`, `isRuleEffect`, `isResourceScoped`, `isHistoryScope`.
- `ScopedLeaf.ts:46`: the normaliser itself.
- `PortAccess.ts:484` `isAnyActedLeaf` (`scope === "Any"`) is outside the SC's named list, is documented as the negation of `isResourceScoped`, and a test (`the two agree on the scope X of both acted leaves`) pins that agreement for every out-of-union value. `PortAccess.ts` is not edited, as the roadmap requires.
- `PortReading.ts:67` compares a span-derived closed literal; unchanged by design.

### Behavioral spot-checks

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| Phase regressions plus neighbours | `pnpm vitest run packages/core/test/ClosedUnionReaders.test.ts packages/core/test/Predicate.test.ts packages/core/test/surface.test.ts packages/devtools/test/model/Remedies.test.ts packages/devtools/test/model/Inspect.test.ts packages/devtools/test/react/VerdictTreatment.test.tsx` | 6 files, 498 tests passed | PASS |
| Spec chain | `pnpm spec:verify:strict` | PASS 21, FAIL 0, SKIP 0 | PASS |

### Requirements Coverage

| Requirement | Status | Evidence |
|-------------|--------|----------|
| EFFX-01 (RED on base) | SATISFIED | `100-RED-EVIDENCE.md`, base `f97ff6ce` |
| EFFX-02 (one normaliser per fact) | SATISFIED | `effectiveEffect`, `isResourceScoped` |
| EFFX-03 (every reader goes through it) | SATISFIED | scan above; Walk, Predicate, Explanation, Remedies, foldAligned |
| EFFX-04 (three readers agree, one test per value) | SATISFIED | `ClosedUnionReaders.test.ts`, devtools Remedies/Inspect/VerdictTreatment tests |
| AX-01 | SATISFIED (carried) | 100-06 SUMMARY records `pnpm check:pr` green at d0aef718; source unchanged since 986d2bef (`git diff 986d2bef..HEAD -- packages scripts` empty). Not re-run here. |
| AX-02 | SATISFIED | ADR-QD-213 (index.yaml:649), CCR-QD-492 and INV-QD-445 in `spec/traceability.md` (v1.337/1.338); BEH-QD-836 recorded unused; `spec:verify:strict` green |
| AX-03 | SATISFIED | ADR-QD-213 / plan summaries name the native-module check; `effectiveCombining`/`isCombining` idiom reused |
| AX-04 | SATISFIED | grep of added src lines: no `as`, `!`, `any`, `switch`, `fnUntraced`, `console`, `process.env`, `let`, Stryker disable |
| AX-05 | SATISFIED | `100-mutation-base.json` vs `100-mutation-close.json`, same six files: Policy 98.65 -> 98.75, ScopedLeaf 100 -> 100, Walk 95.24 -> 95.24 (11 survived, 2 no-coverage, unchanged counts), Predicate 100 -> 100, Explanation 98.7 -> 99.13, Remedies 100 -> 100. No drop. |
| AX-06 | SATISFIED | RED evidence recorded before the source change |
| AX-07 | SATISFIED | `effectiveEffect` in `spec/overview.md` and `surface.test.ts`; `scripts/check-package-install.mjs` probes it (`RUNTIME_PROBES`, packed-consumer `expect`); changesets `core-rule-effect-and-scope-fail-closed.md` and `devtools-rule-effect-read-as-evaluated.md`, both patch |
| AX-08 | SATISFIED | added source/test text carries ADR/CCR/INV/BEH ids only; no phase numbers or D-numbers found; working tree has only unrelated `.planning/config.json` and `state.json` changes |

No orphaned requirements.

### Anti-patterns

None blocking. No TBD/FIXME/XXX in files changed by the phase source diff.

### Known, accepted (not gaps)

- `hasNotActed` narrower reading under an out-of-union scope (ADR-QD-213, AR-100-01): recorded, accepted by the caller and documented in the changeset.
- Stale `readScoped` comment in `PortAccess.ts` (IN-01): deferred to v1.12, which owns the file.
- `100-REVIEW-DISPOSITION.md`: IN-01 and IN-02 deferred, IN-03 skipped by design; no open finding. `100-SECURITY.md`: `threats_open: 0`.

### Gaps Summary

None. The goal is delivered in code, not just in the summaries: both normalisers exist and are the only place the written value is interpreted, all three readers (plus the devtools remedies and aligned-tree readers) go through them, and a per-value test in each reader passes.

---

_Verified: 2026-11-27_
_Verifier: Claude (gsd-verifier)_
