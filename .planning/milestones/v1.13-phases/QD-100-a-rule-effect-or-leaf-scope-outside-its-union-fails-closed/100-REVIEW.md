---
phase: QD-100-a-rule-effect-or-leaf-scope-outside-its-union-fails-closed
reviewed: 2026-11-27T09:10:00Z
depth: standard
files_reviewed: 15
files_reviewed_list:
  - packages/core/src/Explanation.ts
  - packages/core/src/Policy.ts
  - packages/core/src/Predicate.ts
  - packages/core/src/ScopedLeaf.ts
  - packages/core/src/Walk.ts
  - packages/core/src/index.ts
  - packages/core/test/ClosedUnionReaders.test.ts
  - packages/core/test/Predicate.test.ts
  - packages/core/test/helpers.ts
  - packages/core/test/surface.test.ts
  - packages/devtools/src/model/Remedies.ts
  - packages/devtools/test/model/Inspect.test.ts
  - packages/devtools/test/model/Remedies.test.ts
  - packages/devtools/test/react/VerdictTreatment.test.tsx
  - scripts/check-package-install.mjs
findings:
  critical: 0
  warning: 0
  info: 3
  total: 3
  necessity: 0
status: issues_found
---

# Phase QD-100: Code Review Report

**Reviewed:** 2026-11-27T09:10:00Z
**Depth:** standard
**Files Reviewed:** 15
**Status:** issues_found

## Summary

I reviewed the diff against `f97ff6ce` for the 15 files. No Critical or Warning findings turned up. Three Info items remain.

The question was whether every reader of a rule `effect` and a leaf `scope` now reads the same normalised fact. I grepped every `.effect`, `{ effect }`, `scope ===` and `scope !==` read in `packages/*/src` and checked each against the change:

- **Effect, evaluation:** `Walk.ts` `evaluateRules` normalises both comparisons. The decisive-effect test in `step` uses `effectiveEffect`, so an earlier out-of-union row is decisive under `DenyOverrides`. The deciding-branch test also uses it. The concurrent path goes through the same `step`.
- **Effect, translation:** `Predicate.ts` normalises once, when it builds the plan (line 496). The `run` stop test (line 632) and `formulaFor` then read the already-normalised copy, so no raw read is left.
- **Effect, rendering and tooling:** `Explanation.ts` `foldAligned` and `effectText`, and `Remedies.ts` `Rules`, read through the normaliser. `explain` deliberately keeps the written value on `Row.effect` so the rendering can name it. `PolicyTree.tsx` calls `.toLowerCase()` on the already-normalised `AlignedNode.effect`, so the old crash on a non-string effect is gone.
- **Scope:** `isResourceScoped = scope !== "Any"` is the single test. Its readers are:
  - `scopedResourceIdOf`;
  - `requireResourceId`;
  - the `resourceScoped` entries of `scopedCall` in `PortAccess.ts`;
  - `scopeText` in `Explanation.ts`.

  `isAnyActedLeaf` (`=== "Any"`) is an exact negation, which `ClosedUnionReaders.test.ts` pins for every value. The two history ports' span `scope` field is derived from the request's `resourceId`, and `devtools/PortReading.ts` reads that closed span value, so neither can see an out-of-union scope.
- **Type and API surface:** There are no `as`, `!`, `any` or `switch` additions, so the house rules hold. The `effectiveEffect` barrel entry is in ASCII order and is present in `surface.test.ts` and `spec/overview.md`. The `RUNTIME_PROBES` addition in `check-package-install.mjs` is matched by calls in the consumer fixture.

I ran the six touched test files from the repo root (`npx vitest run ...`). All 6 files and 498 tests pass.

The `hasNotActed` narrower reading is an accepted trade-off (ADR-QD-213) and is not raised here.

## Info

### IN-01: `PortAccess.ts` doc comment on `readScoped` now states the opposite of the code

**File:** `packages/core/src/PortAccess.ts:346-348` (outside the reviewed set, a consequence of `ScopedLeaf.ts:46`)
**Issue:** The `readScoped` doc says a `"ByScope"` port "reads a leaf without an id only when its `scope` is not `"Resource"`". After this phase the shared test is `scope !== "Any"`, so a leaf goes without an id only when its scope is `"Any"`. ADR-QD-213 (e) records the comment as deliberately left for milestone v1.12, so this is not a defect in the diff. It is a live contradiction between a comment and the code it describes until that milestone lands. Anyone reading `readScoped` first would conclude an out-of-union scope is read id-free, which is the widening this phase removed.
**Fix:** When v1.12 touches the file, reword to "a leaf without an id only when its `scope` is `"Any"` (`resourceScoped`, the shared `isResourceScoped`)". A one-line `// ADR-QD-213: stale, see ScopedLeaf.ts` marker would be enough meanwhile, but the ownership constraint makes that optional.

### IN-02: The out-of-union value list and the `effectOf` helper are copied across five test files

**File:** `packages/core/test/ClosedUnionReaders.test.ts:65-69`, `packages/core/test/Predicate.test.ts:987-991`, `packages/devtools/test/model/Inspect.test.ts:619-637`, `packages/devtools/test/model/Remedies.test.ts:580-595`, `packages/devtools/test/react/VerdictTreatment.test.tsx:73-87`
**Issue:** `helpers.ts` adds a shared `OUTSIDE_UNION` for core. The three devtools tests each re-declare the same 13-value `OUTSIDE_EFFECTS` JSON-text list and the same `JSON.parse`-based `effectFrom`. Core's `effectOf` is declared twice (`ClosedUnionReaders.test.ts` and `Predicate.test.ts`). A new value, such as the next near-miss, has to be added in five places. A missed copy silently narrows that reader's coverage, and nothing checks the lists stay equal. This is duplication in test code only and does not affect test reliability today, since the lists match.
**Fix:** Move `effectOf` next to `OUTSIDE_UNION` in `packages/core/test/helpers.ts` and import it in both core tests. For devtools, add one local helper (for example `packages/devtools/test/model/outsideEffects.ts`) exporting the list and `effectFrom`, and import it in the three files.

### IN-03: Devtools shows an out-of-union rule row as a plain `deny when`, indistinguishable from a written `Deny`

**File:** `packages/devtools/src/react/PolicyTree.tsx:65-66` (fed by `packages/core/src/Explanation.ts:293`)
**Issue:** `foldAligned` now gives each row position the evaluated effect. This is by design (ADR-QD-213 (c)) and fixes the crash. But `PolicyTree` prints only `node.effect.toLowerCase()`, so the devtools tree and `Inspect` hide that the written value was out of the union. `renderExplanation` does name it (`effectText`, INV-QD-031). A developer debugging a hand-built policy in the devtools tree therefore sees a plain `deny when` row and gets no hint that the effect they wrote was mistyped. The rendering and the tree now disagree on how much they say about one policy. The disagreement is cosmetic and fail-closed, not a correctness issue.
**Fix:** Optional. Carry the written effect on `InspectNode` (for example `writtenEffect: unknown` set only when `!isRuleEffect(row.effect)`, which needs `isRuleEffect` exported, or a boolean computed in core). Show a small "(effect `"Xor"` read as deny)" suffix in `PolicyTree`. If devtools is meant to stay a pure view of the evaluated fact, record that choice in ADR-QD-213 (c) and leave the code as is.

---

_Reviewed: 2026-11-27T09:10:00Z_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
