---
phase: QD-116-core
plan: 06
subsystem: core
tags: [policy-catalog, policy-ref, hash, fail-closed, spec, changeset, effect]

requires:
  - phase: QD-116-core plan 05
    provides: the wire codecs and the CCR-QD-509 row this plan extends
provides:
  - "@qadi/core exports definePolicies, the type PolicyCatalog<R> and the schema and type PolicyRefWire: a plain, total, synchronous catalog whose typed ref(name) gives name#hash and whose resolve(ref) answers Option<Policy> only for a known name with a matching hash"
affects: [QD-116-core plans 07 to 11]

actuals:
  tokens: 30000
  tasks: 3
  commits: 4

tech-stack:
  added: []
  patterns: ["a const WeakMap memo of Option<hash> per policy object", "Brand.nominal behind Schema.fromBrand for a ref minted in one file", "an own-property table via Object.fromEntries plus Object.hasOwn"]

key-files:
  created:
    - packages/core/src/PolicyCatalog.ts
    - packages/core/test/PolicyCatalog.test.ts
    - packages/core/test/PolicyCatalog.tst.ts
    - .changeset/core-policy-catalog.md
  modified:
    - packages/core/src/index.ts
    - packages/core/test/surface.test.ts
    - scripts/check-house-style.mjs
    - AGENTS.md
    - spec/overview.md
    - spec/behaviors/19-hydration.md
    - spec/traceability.md
    - spec/README.md

key-decisions:
  - "resolve answers Option.Option<Policy>: its one failure is unknown, which the decisions endpoint maps to DecisionUnavailable { reason: UnknownPolicy }"
  - "an unkeyable entry's ref is name#00000000 and resolve refuses it before comparing hashes; the refusal text is never hashed"
  - "PolicyRefWire is Schema.fromBrand over Brand.nominal (the SubjectKey shape), so ref mints its brand without a cast"

requirements-completed: [CWIRE-01, CWIRE-09]

duration: about 20min
completed: 2026-12-03
status: complete
plan_head_before: b35ff1ff1040712da90446baa36082ab97d4ee8b
plan_head_after: e78e499d5ca7cf24d48c8cbbd46d5fd4623b2503
commits: 4
---

# Phase QD-116 Plan 06: The policy catalog Summary

**`definePolicies(record)` returns a plain `PolicyCatalog` whose `ref(name)` (typed by the record's keys) is `name#hash`, the hash being `Hash.string` of `canonicalKey(policy)` as 8 lowercase hex digits, and whose `resolve(ref)` returns the policy only for an own name with a matching hash, failing closed on everything else, including an unkeyable entry.**

## Accomplishments
- `PolicyCatalog.ts`: module-private `const hashes = new WeakMap<Policy, Option<string>>` filled once per policy object; the record is copied with `Object.fromEntries` and read through `Object.hasOwn`; `resolve` parses at the last `#`, requires `/^[0-9a-f]{8}$/`, refuses an unkeyable entry before comparing. No `Effect`, no throw, no `Context.Service`, no `let`/`var`. Existing module used: `effect/Brand` and `effect/Hash`, `effect/Option`, `effect/Result`; `canonicalKey` from `PortKey.ts` is the text the decision cache keys on.
- Barrel, `ROOT_VALUES` (`PolicyRefWire`, `definePolicies`), `NOT_CALLABLE_PIN_BUDGET` row and AGENTS.md section 6 row for `PolicyCatalog.tst.ts` (1 callable, 0 constructable), with its positive twin.
- Records: BEH-QD-882 (the id reserved earlier and left unused by plan 05) in `19-hydration.md` stating that the hash detects drift and is not a security boundary; two overview rows; traceability BEH and test rows; CCR-QD-509 extended; `.changeset/core-policy-catalog.md` (minor).

## Evidence
- New tests: 14 in `PolicyCatalog.test.ts` (5 tracer + 9 edge) and 1 type test file (a negative pin and its twin); `surface.test.ts` gained 2 root names. Edges covered: unkeyable (function, class instance, cycle), inherited names (`constructor`, `__proto__`, `toString`, `hasOwnProperty`), hash width and case, empty catalog and empty name, composed vs decomposed `é`, a name holding `#`, memo (a getter read counted once), a measured negative `Hash.string` rendered unsigned, a 300-run property over `policyArbitrary` with random names (including `__proto__`), later mutation of the source record.
- `pnpm check:pr`: exit 0. `Test Files 345 passed`, `Tests 8768 passed` (plan 05: 344 and 8754); second project 34 files, 570 tests; `house-style: 698 file(s) clean (3 declared switch(es), 95 type-test file(s))`; `api-surface: 970 export(s)` (967 before); `package-install: 9 package(s) ... 553 runtime export(s)`. Tail of `reports/116-06-check-pr.log`:

```
surface-diff self-test: 25 passed

run-check: ran 18 of 19 steps; "pnpm mutation" was skipped (release PRs run it).
```

## Task Commits
1. **Task 1 (tracer): PolicyCatalog, barrel, surface, first tests** - `1c67f554` (feat)
2. **Task 2: the catalog's edges, typed ref pin, budget rows** - `e695f427` (test); no src change was needed, so one test commit as the plan allows
3. **Task 3: records and changeset** - `0ff57b61` (docs)
4. **Task 3 follow-up: the behaviour says "not a security boundary" in those words** - `e78e499d` (docs)

New id: none allocated; BEH-QD-882 was the reserved one.

## Deviations from Plan

**1. [Rule 3 - Blocking] Commit trailer names Sonnet 5.5, not Opus 5.5** - as in plans 01 to 05; one `Co-Authored-By:` line per commit, trailer check printed 1 for all four.

**2. [Note] `PolicyRefWire` is `Schema.fromBrand` over `Brand.nominal`, not `Schema.brand`.** The plan allowed the nominal route when the schema brand's constructor throws on a pattern miss; this follows `SubjectKey.ts`, so `ref` mints its brand with no cast and no throwing path.

**3. [Note] Task 2 had no RED failure.** Task 1's implementation already satisfied every edge row, so the behaviour cases were added in one `test(...)` commit; the plan names this outcome.

**4. [Note] The first BEH draft said "MUST NOT be described as a security boundary"; the acceptance check needs the phrase "not a security boundary".** Added one sentence and committed it (`e78e499d`) rather than amending.

**Total deviations:** 1 attribution, 3 notes. **Impact:** none on any existing wire, tag or test.

## Issues Encountered
None blocking. Two slips of my own, fixed before commit: an unused import under `noUnusedLocals`, and BSD `sed -i` taking the script as the backup suffix.

## Known Stubs
None.

## Threat Flags
None beyond the plan's register. T-116-16 is pinned by the inherited-name tests (and `__proto__` in the property); T-116-17 by the tamper test and the spec's drift-only statement; T-116-18 accepted and stated in BEH-QD-882; T-116-19 by the unkeyable cases and the once-per-object memo.

## User Setup Required
None.

## Next Phase Readiness
`definePolicies`, `PolicyCatalog` and `PolicyRefWire` are in core for plan 116-10: the endpoint maps a `none` from `resolve` to `DecisionUnavailable { reason: "UnknownPolicy" }`. CCR-QD-509 stays open.

## Self-Check: PASSED
- Files exist: `packages/core/src/PolicyCatalog.ts`, `packages/core/test/PolicyCatalog.test.ts`, `packages/core/test/PolicyCatalog.tst.ts`, `.changeset/core-policy-catalog.md`.
- Commits `1c67f554`, `e695f427`, `0ff57b61`, `e78e499d` are ancestors of HEAD.
- Acceptance: `Object.hasOwn` 2; `Context.Service|throw |Effect.` 0; `const hashes = new WeakMap` 1; "tamper" in the test 1; `PolicyCatalog.tst.ts` once each in `check-house-style.mjs` and `AGENTS.md`; `00000000` in the test 3; "not a security boundary" in `19-hydration.md` 1; `definePolicies` in `spec/overview.md` 2; trailer check 1 on all four commits.

---
*Phase: QD-116-core*
*Completed: 2026-12-03*
