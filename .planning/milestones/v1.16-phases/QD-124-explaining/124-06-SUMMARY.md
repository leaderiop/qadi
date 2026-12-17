---
phase: QD-124-explaining
plan: 06
subsystem: devtools
tags: [timeline-diff, question-key, erased-resource, effect-order, taggedEnum, tdd]

requires:
  - phase: QD-124-explaining
    provides: "plan 01's reserved ids (ADR-QD-246, BEH-QD-974 family, INV-QD-486 family) and the timeline, drop ledger and record shapes of Phases 120 to 121"
provides:
  - "timelineDiff(timeline, a, b, dropped): TimelineDiff, a closed union Diff | SamePoint | PointEvicted; Diff states earlier, changed, firstAskedAfter, unkeyable, dropped, omitted, bound"
  - "ChangedQuestion, ChangeKind, DiffVerdict, PolicyComparison (SamePolicy { flipped } | PolicyChanged { from, to })"
  - "dropsBetween(earlier, later): DropTotal and TIMELINE_DIFF_BOUND = 200"
  - "timelineDiffText: every Changes tab sentence of the UI-SPEC that belongs to a diff value, one function per string"
affects: [124-11, 124-20, 124-25, 124-26, 124-27]

actuals:
  tokens: 14472
  tasks: 3
  commits: 4

plan_head_before: c156ea29c0d5cc58ed4e44a4cf95a1f5bae62f0c
plan_head_after: cf15e637e106c23a0b6dfd9e2c07301e7256ae58

tech-stack:
  added: []
  patterns:
    - "a question key is one JSON.stringify of a tuple of tagged parts, so no separator can collide"
    - "records whose resource identity was erased are counted as unkeyable and never matched (T-124-15)"
    - "points are ordered by core's sinkRecordOrder over the record each holds, then timeline position"

key-files:
  created:
    - packages/devtools/src/model/TimelineDiff.ts
    - packages/devtools/src/model/TimelineDiffText.ts
    - packages/devtools/test/model/TimelineDiff.test.ts
    - packages/devtools/test/model/TimelineDiffText.test.ts
  modified: []

key-decisions:
  - "A resource with no id is keyed by a local canonical text (sorted keys, finite numbers, plain objects only), because core's canonicalKey is not in the @qadi/core barrel and exporting it would add a name outside ADR-QD-246's pre-stated surface"
  - "Unkeyable records are counted over the window from the earlier point to the later point, both inclusive"
  - "A zero lower bound of dropped records reads as unknown, never as no drops"

requirements-completed: [DVEXP-05]

duration: 10min
completed: 2026-12-07
status: complete
---

# Phase 124 Plan 06: The timeline diff Summary

**A pure `timelineDiff` that lists every question whose decision changed between two log points, keyed by environment, subject, policy name, action and resource so a redeploy is one question, with erased resources counted and never matched, plus the Changes tab's sentences beside it.**

## Performance

- **Duration:** about 10 min
- **Started:** 2026-12-07T21:54:00Z (approx.)
- **Completed:** 2026-12-07T22:05:00Z
- **Tasks:** 3
- **Files modified:** 4 (all new)

## Accomplishments

- `timelineDiff` answers `PointEvicted` (A checked first), `SamePoint`, or `Diff`; a `Diff` carries which mark is earlier, up to 200 changed questions in timeline order, and what it cannot say: `firstAskedAfter`, `unkeyable`, `dropped`, `omitted`.
- A change is a verdict change over `Allow | Deny | Error | Withheld` (Error against Deny counts, INV-QD-006), or two allows with different visible fields (core's `sameVisibleFields`, `undefined` meaning all fields) or different duty sets (any order, compared by canonical text).
- `SamePolicy { flipped }` names the node `flippedAt` turned, as the `InspectNode` path and label; `PolicyChanged { from, to }` carries the two refs (`inline#hash` for an undeclared policy).
- `timelineDiffText` holds the summary, scope lines, question, change, flipped, policy-changed and omitted lines and the same-point and evicted-point cards, verbatim from the UI-SPEC.
- 49 tests, including a property that no changed question comes from an unkeyable record and that rows plus `omitted` equal an independently computed count of differing keys.

## TDD record

- **RED:** `351d827a7`. `test/model/TimelineDiff.test.ts` "names a redeploy that turned a deny into an allow as one question under two policy refs" ran against a skeleton whose `timelineDiff` answered `SamePoint`. It executed and failed on the planned path (`expected a Diff, got SamePoint`, thrown by the test's own narrowing before the row assertions), not on an import, syntax or fixture fault. `workflow.tdd_mode` is not set in `.planning/config.json`, so the `tdd-red-evidence` classifier was not run; semantic assessment: valid RED, target test executed and failed for the intended reason.
- **GREEN:** `cf1ff2cf8`, the full implementation the plan's Task 1 action prescribes.
- **Task 2 tests (`941c360df`) passed on their first run.** The Task 1 action already prescribes the whole of `timelineDiff`, so Task 2's cases were pins of behaviour that existed, not new RED. One expectation of mine was wrong (a node label I guessed as `permission doc:read`, which is `doc:read`) and was corrected in the test before commit.
- **Task 3 (`cf15e637e`)** was written test and implementation together and committed as one `feat` commit, so it has no separate RED commit. The plan-level RED then GREEN order holds through Task 1's commits.
- No REFACTOR commit.

## Task Commits

1. **Task 1: One changed question end to end** - `351d827a7` (test, RED), `cf1ff2cf8` (feat, GREEN)
2. **Task 2: Every case** - `941c360df` (test)
3. **Task 3: The diff's sentences** - `cf15e637e` (feat)

**Plan metadata:** the docs commit that follows this file.

## Files Created/Modified

- `packages/devtools/src/model/TimelineDiff.ts` - `timelineDiff`, the types, `dropsBetween`, `TIMELINE_DIFF_BOUND`, the question key
- `packages/devtools/src/model/TimelineDiffText.ts` - `timelineDiffText`, `TimelineDiffText`, `TimelineDiffCard`
- `packages/devtools/test/model/TimelineDiff.test.ts` - 32 tests including the property
- `packages/devtools/test/model/TimelineDiffText.test.ts` - 17 tests, each against the UI-SPEC string

## Decisions Made

- The point order is `Order.combine` of `sinkRecordOrder` over each point's record and the entry's index, so a tie in `at` and an unknown time still have an earlier. The scan snapshots at both indexes and does not assume which comes first.
- `unkeyable` counts decision records whose key could not be built within the window from the earlier point to the later point, inclusive. A record outside the window cannot hide a change between the points.
- The `dropped` field is carried from the caller, not derived; `dropsBetween` is the helper the island uses to make it (plan 20).
- `ChangedQuestion.resource` is the resource id, else its canonical text, else `none`; `action` stays `undefined` for no action, and the sentence reads `no action`.
- Scope lines use the singular where the count is one. `At least {d}` is for a lower bound; a lower bound of zero reads `The number of records dropped between the two points is unknown.`

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] `canonicalKey` is not exported from `@qadi/core`**
- **Found during:** Task 1 (implementation)
- **Issue:** the plan keys a resource with no id, and compares obligations, by core's `canonicalKey`. It lives in `packages/core/src/PortKey.ts` and is not in the barrel, which devtools reaches through a closed `exports` map. `questionKey` is not public either.
- **Fix:** a package-private `canonicalText` in `TimelineDiff.ts` (object keys sorted by code unit, `undefined` members dropped, finite numbers only, plain objects and arrays only, anything else throws inside `Result.try` and reads as no key). Exporting `canonicalKey` would have added a name outside ADR-QD-246's pre-stated surface and moved that surface list.
- **Files modified:** `packages/devtools/src/model/TimelineDiff.ts`
- **Verification:** key-order, separator-collision and unkeyable tests pass
- **Committed in:** `cf1ff2cf8`

**2. [Rule 2 - Missing critical] A resource with fields or text erased and no id is unkeyable**
- **Found during:** Task 1 (threat model T-124-15)
- **Issue:** the plan names only `erased.resourceId` above zero, `erased.total` and a refusing `canonicalKey`. A resource with no id whose fields or text were erased keys by what is left, and two different resources can leave the same remainder, so one's decision would show as the other's change.
- **Fix:** such a record is unkeyable and counted. A record that kept its id stays keyed. A policy with no declared name and no content hash is unkeyable too.
- **Files modified:** `packages/devtools/src/model/TimelineDiff.ts`, `packages/devtools/test/model/TimelineDiff.test.ts`
- **Verification:** "does not match a resource with fields erased and no id, but keys one that kept its id"
- **Committed in:** `cf1ff2cf8`, `941c360df`

**3. [Rule 3 - Blocking] `Arr.getEquivalence` does not exist in `effect@4.2.0`**
- **Found during:** Task 1
- **Issue:** the plan compares visible fields with `Arr.getEquivalence` over sorted lists. The installed `effect/Array` has none, and a sorted-list comparison would treat `a.*` and `a.b` as different where core's lattice does not.
- **Fix:** visible fields use core's own `sameVisibleFields` (the comparison `diffTraces` uses, so the diff and a trace diff agree); duty sets use `Equivalence.Array(Equivalence.String)` over sorted canonical texts.
- **Files modified:** `packages/devtools/src/model/TimelineDiff.ts`
- **Committed in:** `cf1ff2cf8`

---

**Total deviations:** 3 auto-fixed (1 missing critical, 2 blocking)
**Impact on plan:** all necessary for correctness or to build against the installed API. No scope creep.

### Departures of form, not behaviour

- `questionKeyOf` is package-private and returns `Result<QuestionKey, "Unkeyable">` (key, resource text, policy name), not a bare string, because the changed row needs the last two.
- The RED commit includes a skeleton `TimelineDiff.ts` (types, constant, a `timelineDiff` that answers `SamePoint`) so the target test fails on an assertion and not on a missing import.

## Owner-approved expectation changes

None. No existing RED, characterisation or value-pin expectation was changed; all four files are new.

## Issues Encountered

None.

## Known Stubs

None.

## Threat Flags

None. The diff reads projected records the timeline already holds and adds no endpoint, file access or schema.

## Next Phase Readiness

For later plans:

- **Surface (plans 11, 20, 27).** `124-surface-expected.txt` names `ChangeKind`, `ChangedQuestion`, `PolicyComparison` (both), `TimelineDiff` (both), `TimelineDiffText` (type), `timelineDiff` and `timelineDiffText`. The module also exports `DiffVerdict` (used in `ChangedQuestion`'s public type), `TimelineDiffCard` (used in `TimelineDiffText`), `dropsBetween` and `TIMELINE_DIFF_BOUND`, none on that list. Plan 11 forbids exporting `TIMELINE_DIFF_BOUND`. Plan 20's `ChangesSession` needs `dropsBetween` from `@qadi/devtools`: either add it (and `DiffVerdict`) to the barrel and to ADR-QD-246's Surface section, both expected files, `spec/overview.md` (cite CCR-QD-558) and `surface.test.ts` together, or have `timelineDiff` take the two readings. Decide it in plan 11 or plan 20, not silently.
- **Plan 20 (view).** `PointEvicted` is checked A first. The view owns the warn ink of the dropped scope line (`diff.dropped`). `change(row)` returns the two verdict words and the kind sentence; the verdict tags are the view's. A flipped node is marked in each tree by `comparison.flipped.path`.
- **Plan 25 (records).** The behaviour rows for the diff should cite: the key's five parts, the unkeyable rules (erased resource id, total erasure, fields or text erased with no id), point ordering by `sinkRecordOrder`, the bound of 200 with `omitted`, and `unkeyable` counted between the points inclusive.
- **Plan 27 (mutation scope).** `TimelineDiff.ts` and `TimelineDiffText.ts` are pure and belong in `stryker.devtools.mjs`.

## Self-Check: PASSED

- `packages/devtools/src/model/TimelineDiff.ts`, `packages/devtools/src/model/TimelineDiffText.ts`, `packages/devtools/test/model/TimelineDiff.test.ts`, `packages/devtools/test/model/TimelineDiffText.test.ts` exist.
- Commits `351d827a7`, `cf1ff2cf8`, `941c360df`, `cf15e637e` are ancestors of HEAD; 4 commits measured from `plan_head_before`.
- Acceptance: `grep -n "questionKey("` on `TimelineDiff.ts` prints nothing; `sinkRecordOrder` appears there; the Task 2 test names `PointEvicted`, `SamePoint`, `unkeyable`, `firstAskedAfter`, `Withheld` and `omitted`; the Task 3 test holds `No decision changed between A and B.`
- Plan verification: `pnpm vitest run --project devtools --maxWorkers=6` over both test files (49 tests) and `tsc -b packages/devtools` pass; `tsc -p tsconfig.test.json`, `oxlint` on the four files and `node scripts/check-house-style.mjs` (903 files) are clean.

---
*Phase: QD-124-explaining*
*Completed: 2026-12-07*
