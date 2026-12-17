---
phase: QD-126-exploring
plan: 11
subsystem: devtools-model
tags: [who-can, decideSubjects, wayIn, whyNotOf, seal, agreement, effect]

requires:
  - phase: QD-126-exploring
    provides: "the sealed environment (plan 03), candidates and MeasuredUnder (plan 08), the matrix and its chunked run (plans 09 and 10), the whoCan Grant capability (plan 06)"
provides:
  - "wayIn(root) in Inspect.ts: the one reading of the branch an allow came in through, as the nodes it passes; the policy diff reads its last node"
  - "whyNotOf(policy, trace) in WhyNot.ts: the denial reading, with whyNot(entry) delegating to it"
  - "whoCan, whoCanPlan, WhoCan, WhoCanAnswer, WhoCanLimit, WhoCanPlan, WhoCanQuestion and WhoCanOptions in WhoCan.ts (module exports, not yet in the barrel)"
  - "WhoCan.sealed.test.ts and the whoCan agreement member"
affects: [126-12, 126-13, 126-18, who-can-session, who-can-text, faults]

actuals:
  tokens: 24000
  tasks: 3
  commits: 5

commits: 5
plan_head_before: 9fef161bc6a543175f1ded275bca1df41e6f04c9
plan_head_after: 4b49503564c0d1f582177b414185e838c38c4059

tech-stack:
  added: []
  patterns:
    - "one decideSubjects call per chunk of 50 candidates through runChunked with chunk 1 over the candidate chunks, progress mapped back to candidates"
    - "decideSubjects answers decisions and failures as two ordered lists; a row is matched to its candidate by the subject identity at the head of either list"
    - "a decideSubjects call is counted in a test through a vi.mock wrapper in that file, never by editing core"

key-files:
  created:
    - packages/devtools/src/model/WhoCan.ts
    - packages/devtools/test/model/WhoCan.test.ts
    - packages/devtools/test/model/WhoCan.sealed.test.ts
  modified:
    - packages/devtools/src/model/Inspect.ts
    - packages/devtools/src/model/PolicyDiff.ts
    - packages/devtools/src/model/WhyNot.ts
    - packages/devtools/src/model/Matrix.ts
    - packages/devtools/test/model/Inspect.test.ts
    - packages/devtools/test/model/WhyNot.test.ts
    - packages/devtools/test/agreement/AgreementFeature.ts
    - packages/devtools/test/agreement/runners.ts
    - packages/devtools/test/agreement/Agreement.test.ts
    - spec/behaviors/40-devtools-exploring.md
    - spec/traceability.md

key-decisions:
  - "wayIn answers a non-empty array of the nodes it passes, root first; the diff takes the last node's path and who-can words each node's label"
  - "a who-can row holds its granting path as node labels (the spec's string array), and a denied row holds whyNotOf's first branch as a WhyNotBranch, with no new public name"
  - "CustomAnsweredByDefault is stated only under fixtures: a snapshot reads a custom predicate as a miss (counted in NotCaptured) and a live run asks the host's own port"
  - "DirectoryNotRead carries why, NotAsked or NoDirectory, as the plan says; no directory state at all states no directory limit"
  - "WhoCanOptions is exported from WhoCan.ts but not published; the plan that publishes who-can adds it to the expected surface file, ADR-QD-248's Surface section and a CCR-QD-568 row, as MatrixOptions was"

patterns-established:
  - "the matrix's port set is askedPortsOf in Matrix.ts, read by both the matrix and who-can plans"

requirements-completed: []

coverage:
  - id: D1
    description: "wayIn and whyNotOf are the shared readings: the diff and the timeline results are unchanged and who-can reads the same two"
    requirement: DVEXR-02
    verification:
      - kind: unit
        ref: "packages/devtools/test/model/Inspect.test.ts#wayIn"
        status: pass
      - kind: unit
        ref: "packages/devtools/test/model/WhyNot.test.ts#whyNotOf"
        status: pass
      - kind: unit
        ref: "packages/devtools/test/model/PolicyDiff.test.ts, PolicyDiff.classes.test.ts (unchanged)"
        status: pass
    human_judgment: false
  - id: D2
    description: "whoCan runs decideSubjects once per chunk of 50 in the sealed environment and answers allowed, denied and failed lists, a failure or a miss never denied"
    requirement: DVEXR-02
    verification:
      - kind: unit
        ref: "packages/devtools/test/model/WhoCan.test.ts#each row kind"
        status: pass
      - kind: unit
        ref: "packages/devtools/test/model/WhoCan.test.ts#a run"
        status: pass
    human_judgment: false
  - id: D3
    description: "every answer carries its limits in the closed order, CandidatesOnly always"
    requirement: DVEXR-02
    verification:
      - kind: unit
        ref: "packages/devtools/test/model/WhoCan.test.ts#the limits"
        status: pass
    human_judgment: false
  - id: D4
    description: "a who-can run writes to no host sink, cache, metric, span or log line and calls no live port under fixtures or a snapshot"
    requirement: DVEXR-02
    verification:
      - kind: unit
        ref: "packages/devtools/test/model/WhoCan.sealed.test.ts"
        status: pass
    human_judgment: false
  - id: D5
    description: "the agreement corpus gains whoCan: each row equals evaluate for its candidate"
    requirement: DVEXR-02
    verification:
      - kind: unit
        ref: "packages/devtools/test/agreement/Agreement.test.ts#DVMOD-08 whoCan agrees with evaluate on every corpus question"
        status: pass
    human_judgment: false

duration: 20min
completed: 2026-12-10
status: complete
---

# Phase 126 Plan 11: Who-can runner Summary

**`whoCan` runs core's `decideSubjects` once per chunk of 50 candidates inside one sealed environment and answers allowed, denied and failed lists with their granting paths, closest branches and a closed limit list, over `wayIn` and `whyNotOf` as the two shared readings**

## Performance

- **Duration:** about 20 min
- **Started:** 2026-12-09T23:38:00Z (approximate; the start time was not recorded)
- **Completed:** 2026-12-09T23:55:00Z
- **Tasks:** 3
- **Files modified:** 14 (3 created)

## Accomplishments

- `wayInOf` moved out of `PolicyDiff.ts` into `Inspect.ts` as the public `wayIn`, answering the nodes it passes; the diff reads the last node's path and its tests are unchanged. `whyNot` is split so `whyNotOf(policy, trace)` holds the reading and the timeline delegates to it.
- `WhoCan.ts`: `whoCanPlan` (pure: `NotReady`, `TooLarge` past `CANDIDATE_BOUND`, `Ready` with candidates, evaluations, `causesIO`, ports and `maxPortCalls`) and `whoCan`, which chunks candidates by 50 through `runChunked` at the injected frame, one `decideSubjects` per chunk, sequential and cancellable, in `evaluationEnvironment(..., shadow: "sealed")`. Rows go to `allowed` (candidate, decision, fields, obligations, `wayIn` labels), `denied` (candidate, decision, first branch of `whyNotOf`'s ranking or none) and `failed` (`Failed` with the error, `NotCaptured` with the port); a failure is never a denial.
- Limits in order: `CandidatesOnly { evaluated, omitted }` always, then `DirectoryNotRead { why }`, `DirectoryFailed { cause }`, `CustomAnsweredByDefault`, `ClockFixed`, `NotCaptured { count }`.
- `WhoCan.sealed.test.ts` (five outer probes, counting live ports, an unsealed `decideSubjects` twin) and the `whoCan` agreement member (20 comparisons, a failing case lands in `failed`).
- `POLICY_WALK_BUDGET` counts did not move: `check-house-style` is clean, `WhyNot.ts` keeps its two and `Inspect.ts`, `PolicyDiff.ts`, `WhoCan.ts` name no counted identifier.

## Task Commits

1. **Task 1: Who-can end to end for two candidates** - `15cd7c074` (feat)
2. **Task 2: Failures, misses, limits, the plan, chunking and cancellation** - `d937ca3ed` (test), `d92c16321` (test: drop a type assertion the house-style gate refused)
3. **Task 3: Who-can's seal test and its agreement member** - `9293cf13f` (test)

**Spec and traceability (not a plan task):** `4b4950356` (docs)

## TDD Gate Compliance

Task 2 is `tdd="true"` but plan 11 is `type: execute`, and Task 1's tracer carried the whole module, so there is no separate RED commit: Task 2's tests were written against finished code and were green at the first run. To show they can fail, four mutations were applied one at a time and each was killed by a named test, then reverted: chunk size 100 (the 50/50/20 test), a snapshot not read as a miss (three tests), the closest branch dropped (the end-to-end test), `CustomAnsweredByDefault` stated under every source (two tests). Task 3's seal test was mutated to `shadow: "none"` and three of its five tests failed.

## Files Created/Modified

- `packages/devtools/src/model/WhoCan.ts` - the who-can runner, its plan, rows, answer and limits
- `packages/devtools/src/model/Inspect.ts` - `wayIn`
- `packages/devtools/src/model/PolicyDiff.ts` - reads `wayIn`; its private `wayInOf` is gone
- `packages/devtools/src/model/WhyNot.ts` - `whyNotOf`
- `packages/devtools/src/model/Matrix.ts` - `portsAskedBy` became the exported `askedPortsOf`, which the who-can plan and limit read
- `packages/devtools/test/model/WhoCan.test.ts`, `WhoCan.sealed.test.ts` - 18 and 5 tests
- `packages/devtools/test/model/Inspect.test.ts`, `WhyNot.test.ts` - `wayIn` and `whyNotOf` cases appended; no existing case changed
- `packages/devtools/test/agreement/*` - the `whoCan` member, its runner and its `AGREEMENT` row (20 comparisons)
- `spec/behaviors/40-devtools-exploring.md` (BEH-QD-1026, BEH-QD-1029 as built; 1.6), `spec/traceability.md` (1.491)

## Decisions Made

See `key-decisions`. In short: `wayIn` answers nodes, a row holds labels, `CustomAnsweredByDefault` only under fixtures, `DirectoryNotRead` carries `why`, and `WhoCanOptions` stays unpublished until the publishing plan states it in the expected surface list.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Matrix.ts exports the port set instead of who-can duplicating it**
- **Found during:** Task 1
- **Issue:** the plan's "at most n x P port calls" and the custom-predicate limit need the policy's asked ports, which `Matrix.ts` held privately as `portsAskedBy` (a count).
- **Fix:** replaced it by the exported `askedPortsOf(policy): ReadonlySet<PortName>`; the matrix reads `.size`. Package-private (not in the barrel).
- **Files modified:** packages/devtools/src/model/Matrix.ts (not in the plan's file list)
- **Verification:** Matrix.test.ts and the full devtools suite pass.
- **Committed in:** 15cd7c074

**2. [Rule 1 - Bug] A type assertion in the new test failed the house-style gate**
- **Found during:** Task 2 (the gate ran after the commit chain, whose exit code the pipe hid)
- **Fix:** `new Array<number>()` in place of `[] as Array<number>`.
- **Committed in:** d92c16321

**3. [Rule 2 - Missing critical] The agreement member needs its `AGREEMENT` row, and a test that a failing case is a failed row**
- **Found during:** Task 3 (carry note 20; the plan's file list omitted `Agreement.test.ts`)
- **Fix:** the row (20 comparisons) and a test that a failing port and an unkeyable subject are `Failed` rows, a denial is `Denied` and an allow is `Allowed`.
- **Files modified:** packages/devtools/test/agreement/Agreement.test.ts
- **Committed in:** 9293cf13f

**4. [Rule 1 - accuracy] `CustomAnsweredByDefault` only under fixtures, narrower than the plan's wording**
- **Issue:** the plan says "when the policy has a custom requirement". Under a snapshot a custom leaf is a miss (already counted in `NotCaptured`) and under `Live` the host's own port answers, so the sentence "answered their fail-closed default" would be false there.
- **Fix:** stated only under fixtures; BEH-QD-1029 says so. If the owner wants the wider reading it is one condition in `limitsOf`.
- **Committed in:** 15cd7c074 (code), 4b4950356 (spec)

**5. [Carry note 6 and the as-built convention] spec and traceability edited**
- The plan's file list has no spec file. BEH-QD-1026 and BEH-QD-1029 now state who-can as built (the three lists, the plan, the options, `DirectoryNotRead { why }`, the order of limits) and the BEH-QD-1026, INV-QD-497 and INV-QD-499 rows and the test table name the new tests. `node scripts/spec-revise.mjs --check`, `node scripts/check-dod-table.mjs` and `bash spec/scripts/verify-traceability.sh --strict` (21 pass, 0 fail) are clean.
- **Committed in:** 4b4950356

---

**Total deviations:** 5 (1 blocking, 2 bug or accuracy, 1 missing critical, 1 convention)
**Impact on plan:** none changes a contract the plan states, apart from item 4 which narrows one limit to where it is true.

## Owner-approved expectation changes

- Item (3), the agreement corpus gains its members: `AgreementFeature` gains `"whoCan"` (a full-union edit), `runners.ts` its runner and `Agreement.test.ts` its row. No other existing expectation was touched: `Inspect.test.ts` and `WhyNot.test.ts` only gained cases, and the diff's tests are unchanged.
- Plan-directed updates of tests written in this phase: none.

## Issues Encountered

None beyond item 2 above.

## User Setup Required

None - no external service configuration required.

## Known Stubs

None. The stub scan over the files this plan created found no hardcoded empty value that flows to a user-visible surface; `WhoCan.ts` has no UI.

## Threat Flags

None. No network endpoint, auth path or file access was added; the threat register's T-126-56 (rows are `decideSubjects` decisions, the agreement member, `POLICY_WALK_BUDGET` unmoved), T-126-57 (`failed` is its own list, asserted) and T-126-58 (the seal test with five probes and its twin) are each mitigated and tested.

## Next Phase Readiness

For later plans:

- `WhoCanOptions` and the whole who-can set are not in the barrel. The plan that publishes them must add `WhoCanOptions (type)` to `126-surface-expected.txt` and ADR-QD-248's Surface section with a CCR-QD-568 row (as plan 10 did for `MatrixOptions`), and count it in the Surface section's totals; the expected file already lists `WhoCan`, `WhoCanAnswer`, `WhoCanLimit`, `WhoCanPlan`, `WhoCanQuestion`, `whoCan`, `whoCanPlan`, `wayIn` and `whyNotOf`.
- The who-can session (plan 12 or 13) passes `catalogue`, `grants`, `capturedAt`, `directory` (the held `DirectoryState`) and `omitted` (from `candidatesOf`) to `whoCan`, and resolves a `PinPolicy` to a `Policy` first. `measured.question` holds the source and its layer, so staleness needs its own `sameQuestion`. A denied row's remedies, offered only under the remedies grant, are not built here.
- Plan 18 adds `faults` to `WhoCanQuestion`, `faults` to `MeasuredUnder` and `FaultsActive { faults }` to `WhoCanLimit` after `ClockFixed`; the order is already stated in BEH-QD-1029 and the ADR.
- `WhoCanText` has the limits' words to write: `DirectoryNotRead` has a `why` the sentence can use to say "not asked" or "the host gave no directory".
- `Allowed.path` is node labels, root first (`["any of", "editor"]` for an `anyOf` allowed by a role); `Denied.closest` is a `WhyNotBranch` (`label`, `path`, `measured`, `neverAsked`).
- Not run: `node scripts/check-package-install.mjs` (gate 14) and the surface compare: nothing was published, so neither can move.

## Self-Check: PASSED

- Created files exist: `WhoCan.ts`, `WhoCan.test.ts`, `WhoCan.sealed.test.ts` found.
- Commits `15cd7c074`, `d937ca3ed`, `d92c16321`, `9293cf13f`, `4b4950356` are ancestors of HEAD.
- `pnpm vitest run --project devtools --maxWorkers=6`: 180 files passed, 3 skipped, 3108 tests passed, 3 skipped. `tsc -b packages/devtools` and `tsc -p tsconfig.test.json` clean. `node scripts/check-house-style.mjs` clean.

---
*Phase: QD-126-exploring*
*Completed: 2026-12-10*
