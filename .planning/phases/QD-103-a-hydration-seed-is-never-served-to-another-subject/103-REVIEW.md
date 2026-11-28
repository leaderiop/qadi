---
phase: QD-103-a-hydration-seed-is-never-served-to-another-subject
reviewed: 2026-11-28T00:00:00Z
depth: standard
files_reviewed: 8
files_reviewed_list:
  - packages/react/src/SeedStanding.ts
  - packages/react/src/SeededQuestion.ts
  - packages/react/test/SeedStanding.test.ts
  - packages/react/test/SeededQuestion.test.ts
  - packages/react/test/QadiProvider.seed.test.tsx
  - stryker.react.mjs
  - .changeset/react-seed-read-only-by-its-own-subject.md
  - apps/website/src/content/docs/docs/packages/react/hydration.md
findings:
  critical: 0
  warning: 2
  info: 3
  total: 5
  necessity: 0
status: issues_found
---

# Phase 103: Code Review Report

**Reviewed:** 2026-11-28
**Depth:** standard
**Files Reviewed:** 8
**Status:** issues_found

## Summary

The standing table in `SeedStanding.ts` matches ADR-QD-217's table cell for cell, including the
subject-before-answer order and the `Unclaimed`/`Held` split. `read` in `SeededQuestion.ts` applies it
correctly. It subscribes to the subject, derives `answered` from the freshly rebuilt computation, and
serves the seed only while `next !== "Spent"`. I traced the diamond rebuild (subject change X to Y with a
sync policy, with a pending policy, and with the subject cleared) and found no state order in which another
subject's seed is served while the reader is being observed. StrictMode and double renders are absorbed,
because a second build of the same observation sees `Spent` and does not announce. The three target test
files pass (57 tests, run from the repo root).

The remaining defects are one bounded gap in "never comes back", which comes from keeping the standing
only on observed builds, and tests that do not pin claims the changeset, the docs and the ADR make. No
critical issues. No necessity findings.

## Warnings

### WR-01: A seed comes back if its subject leaves and returns while the reader is not built

**File:** `packages/react/src/SeededQuestion.ts:209-233` (rule at `packages/react/src/SeedStanding.ts:55-65`)
**Issue:** The standing advances only inside a build of `read`. The reader is torn down one macrotask after
its last gate unmounts. The grant node is kept alive and `seedState` is a `WeakMap` keyed by the registry,
so both outlive the reader. Trace: a seeded question has been read with subject X (`Held`), then no gate
holds it (conditional gate, hidden `Activity`, route change). The provider's subject moves X to Y (or to
`undefined`) and back to X, and a gate then mounts. The new build sees standing `Held`, subject X and a seed
for X. That gives `{ next: "Held" }`, so the seed is served again while the client's check is pending. The
standing never saw the leave. The changeset, the docs ("a spent seed never comes back, not when the first
subject returns") and BEH-QD-845 ("or after its subject leaves (sign-out)") state this without a "while
observed" qualifier. The seed is X's own, so this is a stale-allow-for-the-same-id case, the same class as
the documented (b) caveat, not a cross-subject leak. It is still a case where the stated invariant is
false. I traced it and did not execute it, because I may not add a test file.
A smaller sibling: `open` keeps the standing unchanged when `seededFor === undefined`
(`SeedStanding.ts:60`). A registry that saw subject Y with no seed present stays `Unclaimed`, so a grant
given later with the subject `undefined` is served. The public path cannot give a grant late (grants come
only through `initialValues`, and `reset` clears the node), so this is unreachable in production. The tests
do give one late, though.
**Fix:** Make the subject's departure observable without a gate. Either record the registry's subject
history where it is written (the registry owner already writes it, `RegistryOwner.ts`) or give the subject
atom a per-question keep-alive subscription that steps the standing. If that is judged too costly, narrow
the changeset, the docs and BEH-QD-845 to "while a gate is observing the question" and pin the limit with a
test. The cheapest code-level guard is to record the last defined subject id in `SeedState` and treat a
different id at the next build as a leave:

```ts
interface SeedState { standing: SeedStanding; lastSubjectId: SubjectId | undefined }
// in read, before stepSeed: if (state.lastSubjectId !== undefined && current?.id !== state.lastSubjectId
//   && seeded !== undefined && current?.id !== seeded.subjectId) -> Spent
```

This does not catch X to Y to X while unobserved, because the id compares equal at both ends. Only a
subscription or a registry-side event closes that fully.

### WR-02: Claims made in the changeset, the docs and the ADR have no test

**File:** `packages/react/test/SeededQuestion.test.ts`, `packages/react/test/QadiProvider.seed.test.tsx`
**Issue:** The changeset and `hydration.md` promise that a spent seed does not return "when the provider's
registry is recycled". ADR (f) rests on this too (a `reset` on the same registry object keeps the `WeakMap`
standing). Nothing in the three test files resets a registry, so deleting the per-registry state or
re-keying it on the grant would leave the suite green. Further gaps:
- No test fixes a spent seed across a rebuild of the reader after idle removal, which is the WR-01 path.
- `QadiProvider.seed.test.tsx` covers X to Y and back and a foreign subject from mount. It does not cover a
  provider's subject signing out (`subject={undefined}`) at the provider level, which the ADR's
  "sign-out" headline case needs end to end. It also does not cover StrictMode, which the review brief names.
  The announce-once claim is pinned only indirectly by the "once per registry" unit test.
- `SeededQuestion.test.ts` "an answer for another subject is neither reported ... nor counted" uses a global
  default-registry counter delta. It is sound while the file is sequential, but a second `hydrationRechecksTotal`
  writer in the same file would make it order dependent.
**Fix:** Add (a) a unit test that holds a seed, spends it with another subject, calls `registry.reset()`,
re-grants nothing, and asserts `read` is not the seed (and that a re-granted grant for the same registry is
still `Spent`); (b) a test that unmounts the reader (`registry.mount(...)()`), waits a real turn, changes
X to Y to X, and asserts the expected result, which either fails now (WR-01) or fixes the limit; (c) a
provider-level `subject={reader}` to `subject={undefined}` rerender asserting the seed is gone; (d) the same
provider test under `<StrictMode>`.

## Info

### IN-01: Nested ternary in the spend condition is hard to read

**File:** `packages/react/src/SeedStanding.ts:62`
**Issue:** `subjectId === undefined ? standing === "Held" : subjectId !== seededFor` is the heart of the
rule and mixes two meanings in one condition. Line 60 is also about 105 columns, against the ~90 hand-wrap
the house style keeps (AGENTS.md section 17).
**Fix:** Name it: `const left = subjectId === undefined && standing === "Held"; const foreign = subjectId !== undefined && subjectId !== seededFor; if (left || foreign) return spentSilently;`

### IN-02: `stryker.react.mjs` header contradicts itself

**File:** `stryker.react.mjs:2-5`
**Issue:** Line 4 still says the run covers the listed modules "and nothing else in that package", and the
next line adds "The seed standing is mutated too". The covering-tests sentence (line 38) is also now over
100 columns.
**Fix:** Fold the seed standing into the opening list and drop the "too" sentence; rewrap the covering-tests
list.

### IN-03: `SeedState` is a one-field interface with a multi-paragraph comment still describing the old flag

**File:** `packages/react/src/SeededQuestion.ts:80-100`
**Issue:** The block comment ("A single closure flag shared across every registry ... already announced")
still argues for a per-registry announcement flag, while the field is now a three-valued standing. The
rationale holds, but the text reads as if the state were a boolean.
**Fix:** Reword the lead paragraph to "what one registry has done with one question's seed" and keep the
per-registry argument in one sentence.

---

_Reviewed: 2026-11-28_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
