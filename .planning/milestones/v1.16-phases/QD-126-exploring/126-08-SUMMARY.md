---
phase: QD-126-exploring
plan: 08
subsystem: devtools-model
tags: [candidates, directory, measured-under, effect, tagged-enum, fast-check]

requires:
  - phase: QD-126-exploring
    provides: "Grant and fetchGrant (plan 06), the sealed evaluation environment (plan 03)"
provides:
  - "CandidateSubject (Role | NoRole | Typed | Directory), subjectOf, candidatesOf, CANDIDATE_BOUND, CandidateSet in packages/devtools/src/model/Candidates.ts"
  - "SubjectDirectory, DirectoryState and the package-private readDirectory (never lists without a Granted who-can grant, one list(201) call)"
  - "MeasuredUnder<Q>, MeasuredSource, StaleReason, staleReasonsOf, catalogueHashOf and measuredUnder in packages/devtools/src/model/MeasuredUnder.ts"
affects: [126-09, 126-10, 126-11, 126-12, 126-18, matrix, who-can, sandbox, view-as]

actuals:
  tokens: 52000
  tasks: 3
  commits: 6

tech-stack:
  added: []
  patterns:
    - "closed Data.TaggedEnum with a module-scope Match.tagsExhaustive for subjectOf"
    - "a never-failing read built from Effect.catch plus Effect.catchDefect, so an interruption passes through untouched"
    - "a reference-model property sweep (fast-check, 60,000 ms timeout) beside unit cases"

key-files:
  created:
    - packages/devtools/src/model/Candidates.ts
    - packages/devtools/src/model/MeasuredUnder.ts
    - packages/devtools/test/model/Candidates.test.ts
    - packages/devtools/test/model/Candidates.property.test.ts
    - packages/devtools/test/model/MeasuredUnder.test.ts
  modified:
    - spec/behaviors/40-devtools-exploring.md
    - spec/traceability.md

key-decisions:
  - "DirectoryState's failure member is `DirectoryFailed { cause }`, as BEH-QD-1021 and ADR-QD-248 state it, not the plan's `Failed { cause }`"
  - "candidatesOf takes the whole DirectoryState and reads only `Loaded`, so the directory read's own omitted count joins the candidate set's"
  - "NoRole is a candidate exactly when the catalogue declares at least one role (D-02); with no role, typed or directory subject the set is empty"
  - "catalogueHashOf hashes each role by value (name, permissions, inherits), not by name, so a role whose permissions changed marks a result stale"
  - "every input entry is a candidate or counted in omitted: the bound's cut, each repeated directory id and the directory read's own omitted"

requirements-completed: [DVEXR-01, DVEXR-02]

duration: 7min
completed: 2026-12-09
status: complete
plan_head_before: 67d8cab3e9dd4a8f9064bb89994d8414dd85dd5d
plan_head_after: 97041c46d
commits: 6
---

# Phase 126 Plan 08: Candidates and MeasuredUnder Summary

**The closed candidate union (role, no role, typed, directory) with its order, 200-candidate bound and a grant-gated, bounded, never-failing directory read, plus `MeasuredUnder` with its stale reasons and a structural catalogue hash.**

## Performance

- **Duration:** 7 min
- **Started:** 2026-12-09T22:23:39Z
- **Completed:** 2026-12-09T22:31Z
- **Tasks:** 3
- **Files modified:** 7 (5 created, 2 spec files edited)

## Accomplishments

- `Candidates.ts`: `CandidateSubject` is the closed union `Role { role } | NoRole | Typed { subject } | Directory { subject, seenInLog }`; `subjectOf` gives the `AuthSubject` evaluated, a role candidate holding exactly that role (with its inherited roles) and its flattened permissions, `NoRole` holding none. Core's `evaluate` allows `hasRole("editor")` for the editor candidate and denies it for the reader and no-role candidates.
- `candidatesOf` orders roles in catalogue order, then no role, then typed subjects as given, then directory subjects in list order; it keeps at most `CANDIDATE_BOUND` (200) and counts everything else in `omitted` (the bound's cut, each repeated directory id, the directory read's own omitted). A typed and a directory subject with one id stay two candidates; a recorded `subjectId` is never a candidate, only a directory entry the log holds is marked `seenInLog`.
- `readDirectory(directory, grant)` answers `NotLoaded` without a `Granted` grant, `NoDirectory` without a host directory, and otherwise calls `list(CANDIDATE_BOUND + 1)` once, keeps 200 and counts the rest (a host ignoring the limit is counted the same). A failing, dying or throwing `list` is `DirectoryFailed { cause }`, never an empty list; an interruption passes through.
- `MeasuredUnder.ts`: `MeasuredUnder<Q>`, `MeasuredSource` (`Fixtures | Snapshot { capturedAt } | Live`), `StaleReason`, `staleReasonsOf` (question, source, catalogue in that order; a grant change is no reason), package-private `catalogueHashOf`, and `measuredUnder`, which reads `ranAt` from `Clock` (pinned by `TestClock` in the test).
- The traceability rows for BEH-QD-1020, BEH-QD-1021 and BEH-QD-1025 name their tests, with index rows for the three test files (carry note 6).

## Task Commits

1. **Task 1: one role candidate end to end** - `6fcc15913` (feat, tracer)
2. **Task 2: order, bound, repeats and the directory read** - `17007b141` (test, RED), `d7db4cf0e` (feat, GREEN)
3. **Task 3: MeasuredUnder and its stale reasons** - `23618df59` (test, RED), `5274a4f29` (feat, GREEN)
4. **Spec rows** - `97041c46d` (docs)

**Plan metadata:** the commit that carries this SUMMARY, STATE.md and ROADMAP.md (docs: complete plan).

The tracer gate passed: Task 1's verify (its test and `tsc -b packages/devtools`) was green before Task 2 started.

## Files Created/Modified

- `packages/devtools/src/model/Candidates.ts` - the union, `subjectOf`, `candidatesOf`, `SubjectDirectory`, `DirectoryState`, `readDirectory`, `CANDIDATE_BOUND`
- `packages/devtools/src/model/MeasuredUnder.ts` - `MeasuredUnder`, `MeasuredSource`, `StaleReason`, `staleReasonsOf`, `catalogueHashOf`, `measuredUnder`
- `packages/devtools/test/model/Candidates.test.ts` - core-evaluated role candidates, order, bound, repeats, seen mark, the grant-gated directory read with a `list` spy
- `packages/devtools/test/model/Candidates.property.test.ts` - a reference-model sweep over random roles, typed and directory lists (300 runs, explicit 60,000 ms timeout)
- `packages/devtools/test/model/MeasuredUnder.test.ts` - stale reasons in order, grant change is no reason, catalogue hash, `ranAt` under `TestClock`
- `spec/behaviors/40-devtools-exploring.md` (Rev 1.4), `spec/traceability.md` (Rev 1.487) - see Deviations

## Decisions Made

See `key-decisions`. In short: the spec's `DirectoryFailed` tag over the plan's `Failed`; `candidatesOf` takes the `DirectoryState` so the directory's own omitted count is not lost; `NoRole` exists only when a role is declared; roles are hashed by value.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] `DirectoryState` failure tag follows the spec, not the plan**
- **Found during:** Task 2
- **Issue:** The plan names the member `Failed { cause }`; BEH-QD-1021 and ADR-QD-248 (normative, AGENTS.md section 11) name it `DirectoryFailed { cause }`.
- **Fix:** The member is `DirectoryFailed`. No later plan reads the tag by its short name (plan 11's `WhoCanLimit.DirectoryFailed` is a different enum and agrees).
- **Files modified:** `packages/devtools/src/model/Candidates.ts`, `packages/devtools/test/model/Candidates.test.ts`
- **Committed in:** `d7db4cf0e`, `17007b141`

**2. [Rule 2 - Missing critical] Roles are hashed by value, not by name**
- **Found during:** Task 3
- **Issue:** The plan hashes "the role names". A role whose permissions changed would then leave a held matrix un-stale, though every cell could differ.
- **Fix:** `catalogueHashOf` hashes each role by value (`Hash.hash(role)`: name, permissions and inheritance), still in catalogue order. A test pins that a role changing its permissions moves the hash.
- **Files modified:** `packages/devtools/src/model/MeasuredUnder.ts`, `packages/devtools/test/model/MeasuredUnder.test.ts`
- **Committed in:** `5274a4f29`, `23618df59`

**3. [Rule 3 - Blocking] The spec text disagreed with what the plan and the code need**
- **Found during:** Task 1
- **Issue:** BEH-QD-1020 states `Role { role: string }`, but `subjectOf(candidate)` flattens permissions, which needs the core `Role` value (the plan states `Role { role: Role }`). BEH-QD-1020 also left `seenInLog` out of the `Directory` member, and BEH-QD-1025's `MeasuredUnder` named `SourceDescription` and a string hash.
- **Fix:** BEH-QD-1020 and BEH-QD-1025 state the shapes as built (`role: Role`, `seenInLog`, `MeasuredSource`, `catalogueHash: number`, `withDirectory`, `staleReasonsOf`'s optional `sameQuestion`); the BEH-QD-1020, 1021 and 1025 traceability rows and three test-index rows name the tests. Both docs bumped with `spec-revise.mjs` citing CCR-QD-566 (`--check` and `check-dod-table.mjs` pass; `verify-traceability.sh --strict` has no FAIL line).
- **Files modified:** `spec/behaviors/40-devtools-exploring.md`, `spec/traceability.md`
- **Committed in:** `97041c46d`

---

**Total deviations:** 3 auto-fixed (1 bug, 1 missing critical, 1 blocking)
**Impact on plan:** None on scope. The plan's `catalogueHash: number` and `withDirectory`, staged without `faults` until plan 18, are kept as planned.

### Plan-directed notes (not deviations)

- `candidatesOf` takes `directory?: DirectoryState` (reads only `Loaded`), the plan having left the parts' shape open. The sweep's accounting law is stated against the raw input count (every input entry is a candidate or counted in `omitted`), because a repeated directory id is counted as omitted.
- The Task 3 RED commit carries a types-only `MeasuredUnder.ts` so the tests fail on the missing functions and not on a missing module.
- No existing test, RED, characterization or value-pin expectation was changed (nothing here needed an owner approval, item 8 included). `Candidates.ts`'s `subjectOf` and `SimulationInput.ts`'s `subjectOf` share a name; neither is in the barrel, and a module needing both aliases one at its import.

## Issues Encountered

None.

## User Setup Required

None - no external service configuration required.

## Known Stubs

None.

## Threat Flags

None. T-126-47, T-126-48 and T-126-49 are mitigated as planned: `readDirectory` checks the grant first and spies count zero `list` calls without it and one with `201` under it; a hostile or throwing directory becomes `DirectoryFailed` and the result is bounded; candidates come only from roles, typed subjects and the directory, and `seen` only marks a directory entry.

## Next Phase Readiness

- Ready for plan 09 and the matrix (plan 10): `candidatesOf`, `subjectOf`, `CANDIDATE_BOUND`, `readDirectory`, `measuredUnder`, `staleReasonsOf` and `MeasuredSource` are in place. Nothing is in the barrel yet: plan 10 adds the named-barrel groups, which must also decide whether `MeasuredSource` (reachable through `MeasuredUnder.source`) joins the surface list (a name 126-surface-expected.txt lacks goes into that file and ADR-QD-248 together with a ccr-surface row).
- Plan 10 holds a `DirectoryState` in the matrix session and calls `readDirectory(directory, grants.whoCan)`; a grant withdrawal must clear it (BEH-QD-1021, still to build).
- Plan 18 adds `"faults"` to `StaleReason` and a `faults` field to `MeasuredUnder` as one full-type edit, and `measuredUnder`'s parts gain the fault set. The ModelBounds row for `CANDIDATE_BOUND` is not added here (plan 10's `boundsOf`).
- A `sameQuestion` is optional and defaults to `Equal.equals`; a question holding a `Set` (an `AuthSubject`) or a function needs its own.

## Self-Check: PASSED

- Files: all five created files exist on disk.
- Commits: `6fcc15913`, `17007b141`, `d7db4cf0e`, `23618df59`, `5274a4f29`, `97041c46d` are ancestors of HEAD.
- Verification: the three test files pass (33 tests with the surface test), `tsc -b packages/devtools` and `tsc -p tsconfig.test.json` are clean, `node scripts/check-house-style.mjs` is clean, `madge --circular` is clean, `spec-revise.mjs --check` and `check-dod-table.mjs` pass, `verify-traceability.sh --strict` prints no FAIL.
- Acceptance: `CANDIDATE_BOUND = 200` appears once, no `switch` in `Candidates.ts`, no `Date.now` or `new Date` in `MeasuredUnder.ts`, the sweep passes `60_000`, the spy counts `[]` without the grant and `[201]` with it.

---
*Phase: QD-126-exploring*
*Completed: 2026-12-09*
