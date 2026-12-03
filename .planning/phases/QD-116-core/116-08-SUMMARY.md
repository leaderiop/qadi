---
phase: QD-116-core
plan: 08
subsystem: core
tags: [resource-projection, leaf-needs, fold-policy-cases, property-test, spec, changeset, effect]

requires:
  - phase: QD-116-core plan 05
    provides: ResourceWire, the wire form of the resource this projection cuts
  - phase: QD-116-core plan 07
    provides: the CCR-QD-509 row this plan extends
provides:
  - "@qadi/core exports resourceKeyProjection(policy), projectResource(projection, resource) and the closed ResourceProjection (None | Paths | Whole): which top-level keys of a resource a policy reads, derived from LEAF_NEEDS and the matchers' resource paths"
affects: [QD-116-core plans 09 to 11]

actuals:
  tokens: 107000
  tasks: 3
  commits: 3

tech-stack:
  added: []
  patterns: ["foldPolicyCases with one arm per tag, combine as a $match over a closed Data.TaggedEnum", "resourcePathsOf folded through foldMatcher beside referencesResource, package-private"]

key-files:
  created:
    - packages/core/src/ResourceProjection.ts
    - packages/core/test/ResourceProjection.test.ts
    - .changeset/core-resource-projection.md
  modified:
    - packages/core/src/Matcher.ts
    - packages/core/src/index.ts
    - packages/core/test/Matcher.test.ts
    - packages/core/test/surface.test.ts
    - spec/overview.md
    - spec/behaviors/19-hydration.md
    - spec/traceability.md
    - spec/README.md

key-decisions:
  - "the id rule reads LEAF_NEEDS[tag].resourceId !== Never, so every scoped leaf adds id whatever its scope; more than the minimum, always safe"
  - "a leaf that reads no key is None, not Paths([]), so a policy of such leaves projects None"
  - "projectResource is exported because a caller that keys by projection must build the object the property proves"

requirements-completed: [CWIRE-03, CWIRE-09]

duration: about 12min
completed: 2026-12-03
status: complete
plan_head_before: ef1af16bf106cd4467f8d997730e928462e3db7b
plan_head_after: 11536eade72d54416023b97bbff30018ef2a5c05
commits: 3
---

# Phase QD-116 Plan 08: The resource projection Summary

**`resourceKeyProjection(policy)` returns `None`, `Paths` (the top-level keys the policy reads, plus `id` for any leaf that asks a port about a resource) or `Whole` (`HasCustom`, or a `ResourceRef` with the empty path), and `projectResource` cuts a resource to it, a present resource with none of the keys giving `{}` and an absent one `undefined`; evaluating with the projected resource gives the same `Exit` as the whole one.**

## Accomplishments
- `ResourceProjection.ts`: `ResourceProjection = Data.TaggedEnum<{ None; Paths { keys }; Whole }>` with `Data.taggedEnum` constructors; module-private `combine` (a nested `$match`: `Whole` absorbs, `Paths` unions into a sorted unique list, `None` is the identity), `leaf` (own attribute key, matcher paths cut to their first segment, `id` from `LEAF_NEEDS[tag].resourceId`), and `resourceKeyProjection` through `foldPolicyCases` with one arm per tag and `HasCustom` an explicit `Whole`. No `switch`, no `hasCustom(` call, no second per-leaf table. Existing effect modules used: `Data.taggedEnum` and its `$match`.
- `Matcher.ts`: package-private `resourcePathsOf`, folded through `foldMatcher` beside `referencesResource` (not in the barrel).
- Barrel and `ROOT_VALUES`: `ResourceProjection`, `projectResource`, `resourceKeyProjection`.
- Records: BEH-QD-884 in `19-hydration.md`, three overview rows, traceability rows (the BEH row, the new `ResourceProjection.test.ts` row, `Matcher.test.ts` widened), the CCR-QD-509 row extended with the new revisions, and `.changeset/core-resource-projection.md` (minor).

## Evidence
- RED: this plan's Task 1 is a tracer, so the implementation and its first test landed together; Task 2's cases passed on first run (no src gap), so there is no separate RED failure to quote. The property was checked for sensitivity instead: with a leaf's own attribute key dropped from the projection it failed at once ("Counterexample: HasResourceAttribute ownerId ... MissingResource"), then the file was restored.
- New tests: 2 properties in `ResourceProjection.test.ts`, 400 runs each (`draws: "shapes"` seed 11601 and `draws: "answers"` seed 11602), each asserting the sample saw `Paths`, `Whole` and `None` projections; failures compared by tag and fields, decisions by structural equality, run in the outer fiber's context so the `TestClock` and the evaluation id are shared. Plus 17 case tests (one per leaf, nested and empty paths, `HasCustom`, composites, `projectResource` including `{}` against `undefined`) and 4 `resourcePathsOf` tests in `Matcher.test.ts`, one a 200-run property that it finds a path exactly when `referencesResource` is true.
- `pnpm check:pr`: exit 0. `Test Files 346 passed`, `Tests 8806 passed` (plan 07: 8780); second project 34 files, 570 tests; `house-style: 700 file(s) clean (3 declared switch(es), 96 type-test file(s))`; `api-surface: 974 export(s)` (971 before); `package-install: 9 package(s) ... 557 runtime export(s)`. Tail of `reports/116-08-check-pr.log`:

```
surface-diff self-test: 25 passed

run-check: ran 18 of 19 steps; "pnpm mutation" was skipped (release PRs run it).
```

- New id: BEH-QD-884, from `node scripts/next-id.mjs BEH`.

## Task Commits
1. **Task 1 (tracer): resourceKeyProjection, projectResource, resourcePathsOf, barrel, surface, the property** - `deb23916` (feat)
2. **Task 2: the projection's cases and resourcePathsOf** - `edff86ef` (test); no src gap showed, so no fix commit
3. **Task 3: records, changeset** - `11536ead` (docs)

## Deviations from Plan

**1. [Rule 3 - Blocking] Commit trailer names Sonnet 5.5, not Opus 5.5** - as in plans 01 to 07; one `Co-Authored-By:` line per commit, the trailer check (with the Sonnet name) printed 1 for all three.

**2. [Note] The property's `evaluate` call spreads `resource` only when present** (`exactOptionalPropertyTypes` rejects `resource: undefined`); the behaviour is the same.

**Total deviations:** 1 attribution, 1 note. **Impact:** none on any existing wire, tag or test.

## Issues Encountered
None blocking. Slips of my own, fixed before commit: the `exactOptionalPropertyTypes` typing above, a test scope literal (`"Subject"` where the type is `"Any" | "Resource"`), and a first sensitivity mutation whose `sed` pattern did not match (redone, and the file restored from a backup).

## Known Stubs
None.

## Threat Flags
None beyond the plan's register. T-116-24 is met by the derivation from `LEAF_NEEDS` and the matcher fold, `Whole` for `HasCustom` and the empty path, and the same-decision property; T-116-25 by `projectResource` keeping only the keys read; T-116-26 is accepted as planned.

## User Setup Required
None.

## Next Phase Readiness
The projection is in core for the plans that key a decision query and send a resource by only what the policy reads. CCR-QD-509 stays open.

## Self-Check: PASSED
- Files exist: `packages/core/src/ResourceProjection.ts`, `packages/core/test/ResourceProjection.test.ts`, `.changeset/core-resource-projection.md`.
- Commits `deb23916`, `edff86ef`, `11536ead` are ancestors of HEAD.
- Acceptance: `foldPolicyCases` in `ResourceProjection.ts` 3, `LEAF_NEEDS` 5, `resourcePathsOf` in `index.ts` 0, `switch (` or `hasCustom(` outside comments 0, `resourcePathsOf` in `Matcher.test.ts` 10, `{}` case in the test 3, `resourceKeyProjection` in `spec/overview.md` 2 and `19-hydration.md` 5, trailer check 1 on all three commits, `pnpm check:pr` exit 0.

---
*Phase: QD-116-core*
*Completed: 2026-12-03*
