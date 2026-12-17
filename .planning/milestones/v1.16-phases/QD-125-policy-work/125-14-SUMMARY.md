---
phase: QD-125-policy-work
plan: 14
subsystem: devtools
tags: [devtools, policy-diff, chunked-run, simulate, widening]
status: complete

requires:
  - phase: QD-125-policy-work
    provides: "simulate under fixtures and the deterministic clock, inspect, the Edits and Remedies vocabulary (plans before 14 and phases 121 to 124)"
provides:
  - "model/ChunkedRun.ts (package-private): runChunked(items, { chunk, frame?, progress? }, step), the one chunk-and-frame runner the diff and the replay call"
  - "model/PolicyDiff.ts: policyDiff, policyDiffPlan, PolicyDiff (Identical | Diffed), DiffRow, DiffQuestion, AffectedSubject, DiffLimit, DiffFailure, StructuralChange, PolicyDiffPlan, PolicyDiffOptions, KnownOrigin; package-private DIFF_QUESTION_BOUND (500) exported for tests"
affects: [125-15, 125-16, 125-17, 125-18, 125-19, 125-26]

requirements-completed: [DVPOL-03]

actuals:
  tokens: 6800
  tasks: 3
  commits: 3
plan_head_before: 7e3831c7f42533193dbd67b51e7e9d8cab9a777b
plan_head_after: e9502de6bf28ce9f6a494e30f83d12522bc52e81

tech-stack:
  added: []
  patterns:
    - "A result type that must not be forged is a module-private class exported as a type alias (nominal through a protected member), so a DiffRow can only come from the module that holds the two outcomes"
    - "A bounded, chunked, sequential run: runChunked slices, runs Effect.forEach per chunk, reports progress, yields the injected frame"

key-files:
  created:
    - packages/devtools/src/model/ChunkedRun.ts
    - packages/devtools/src/model/PolicyDiff.ts
    - packages/devtools/test/model/ChunkedRun.test.ts
    - packages/devtools/test/model/PolicyDiff.test.ts
  modified: []

key-decisions:
  - "A widening row groups by the way in (wayInOf): from the draft's root into an Any's or a Permit table row's first allowing way, through a name or a duty, to a node with no such choice; the literal 'outermost allowing node' would be the root of every allow and put every widening in one row"
  - "DiffQuestion is a union on from (Weakening carries `of`, the known origin it weakens; Synthesised carries `grants`), so a Known affected subject always has a real origin and a synthesised one always has its grants"
  - "DiffRow is a module-private class exported as a type (protected brand), not an interface: nothing outside PolicyDiff.ts can build one"
  - "Failures are classified now (either side failed and the other did not, or both failed with different tags); both failing with the same tag is no change"
  - "structural is [] until plan 15 reads the two explanations aligned by path"

patterns-established:
  - "policyDiff takes no source and no clock option: fixtures and the deterministic clock are fixed in the call, so a caller cannot point the diff at a live source (INV-QD-491)"

coverage:
  - id: D1
    description: "runChunked runs a step over items in chunks, yields the frame and reports progress after each chunk, and stops at interruption"
    requirement: DVPOL-03
    verification:
      - kind: unit
        ref: "packages/devtools/test/model/ChunkedRun.test.ts#runChunked"
        status: pass
    human_judgment: false
  - id: D2
    description: "policyDiff reports a draft that lets a known subject in as one widening naming them, built from two outcomes simulate returned"
    requirement: DVPOL-03
    verification:
      - kind: unit
        ref: "packages/devtools/test/model/PolicyDiff.test.ts#policyDiff"
        status: pass
    human_judgment: false
  - id: D3
    description: "policyDiffPlan states candidates, evaluations and omitted before the run; the bound is 500; Identical runs nothing; the empty set answers QuestionsOnly 0 and NoBase"
    requirement: DVPOL-03
    verification:
      - kind: unit
        ref: "packages/devtools/test/model/PolicyDiff.test.ts#policyDiffPlan"
        status: pass
      - kind: unit
        ref: "packages/devtools/test/model/PolicyDiff.test.ts#policyDiff boundaries"
        status: pass
    human_judgment: false

duration: 22min
completed: 2026-12-09
---

# Phase 125 Plan 14: The diff's spine Summary

**The semantic diff's core: `policyDiff` runs each question through `simulate` twice under fixtures and the deterministic clock, names the subject each widening reaches from the two evaluations, and runs bounded and chunked through one shared `runChunked`.**

## Performance

- **Duration:** 22 min
- **Started:** 2026-12-09T02:28:00Z
- **Completed:** 2026-12-09T02:51:00Z
- **Tasks:** 3
- **Files modified:** 4 (all new)

## Accomplishments

- `runChunked` (package-private): sequential `Effect.forEach` per chunk, `progress(done, total)` after each chunk, the injected frame or `Effect.yieldNow` after each chunk, a chunk under 1 (or NaN) read as 1, an interruption honoured between steps with no result produced.
- `policyDiff(loaded, draft, questions, options?)`: `Identical` for `Equal` policies with no evaluation; otherwise the first 500 questions run, each as two sealed `simulate` calls, classified into widenings, narrowings and failures, with the closed `limits` list (`QuestionsOnly`, `Omitted`, `NoBase`, `ClockFixed`).
- A row is one way in: the path of the branch the draft allows through, one witness question with both outcomes, and every subject among the questions asked that reaches it (`Known { subjectId, from }` or `Synthesised { grants }`), deduplicated.
- `policyDiffPlan(questions)`: `{ candidates, evaluations, omitted, causesIO: false }`, said before the run.

## Task Commits

1. **Task 1: One widening end to end** - `c29189e71` (feat). Created `ChunkedRun.ts` and `PolicyDiff.ts` whole, with `policyDiffPlan`, the bound and the limits, because `policyDiff` needs all of them; the commit's test file holds the widening, narrowing, grouping and synthesised cases.
2. **Task 2: The runner's chunks, frames, progress and interruption** - `8a567a976` (test)
3. **Task 3: The plan, the bound, Identical and the empty set** - `e9502de6b` (test)

**Plan metadata:** the docs commit that follows this file.

## TDD Gate Compliance

Tasks 2 and 3 are `tdd="true"` but no RED could be observed: Task 1 (a tracer, which the plan requires to be production quality) already built `runChunked`, `policyDiffPlan`, the bound and the limits whole, so the Task 2 and 3 tests passed on first run, and a test that passes before its implementation is not RED (INV_RED rules in tdd.md: unexpected green is investigated, and here the cause is the plan's own sequencing). There is no `test(...)` commit that precedes a `feat(...)` commit for those behaviours. The two test commits are `test(125-14)`, after the `feat(125-14)` that holds the code. Each test was still run against the finished code and passes; the one first-run failure (the sibling-fiber observation in the no-frame test) was a flaw in the test's assertion, not in the runner.

## Files Created/Modified

- `packages/devtools/src/model/ChunkedRun.ts` - `runChunked`, `ChunkedOptions`, `ChunkProgress`.
- `packages/devtools/src/model/PolicyDiff.ts` - the diff, its plan and its types.
- `packages/devtools/test/model/ChunkedRun.test.ts` - 7 tests.
- `packages/devtools/test/model/PolicyDiff.test.ts` - 13 tests.

## Decisions Made

- **The grouping path is the way in, not the root.** The plan says "the path of the outermost allowing node in the draft's trace", which for any allow is the root, so every widening would land in one row and `affected` would mix unrelated ways in. `wayInOf` descends from the root through `Any` (first allowing child), a table (first allowing `Permit` row) and a name or duty (its one child) until no such choice remains. It reads `InspectNode.kind`, so no `POLICY_WALK_BUDGET` identifier is used. Plan 15 may refine it; the test pins `$.1` for `anyOf([editor, contractor])`.
- **`DiffQuestion` is a union on `from`**, a stricter form of the plan's `{ from, grants? }`: `Weakening` carries `of: "Pin" | "Simulator" | "Recorded"` (plan 16 must set it from the base question), `Synthesised` carries `grants` (required). A weakening's affected subject is `Known { subjectId, from: of }`.
- **`DiffRow` is nominal**: `class Row` is not exported and `DiffRow = Row`; a protected member keeps an object literal from satisfying it.
- **Failures are classified now**, since silently dropping a failed pair would invert INV-QD-006: either side failed and the other did not, or both failed with different `_tag`s. Same-tag double failure is no change. Plan 15 adds the `allowedWhereLoadedFailed` count and its tests.

## Deviations from Plan

### Plan-directed departures

**1. `policyDiffPlan` takes one parameter.** The plan writes `policyDiffPlan(questions, options)`; nothing in the plan reads from `options`, so the second parameter is left out rather than carried unused. A caller that passes two arguments gets a type error and drops the second.

**2. `PolicyDiffOptions` has no `source` or `clock`** (`chunk`, `frame`, `progress` only): the prohibition on a live source or clock is held by the type, not by a default.

**3. TDD ordering of Tasks 2 and 3** is described under TDD Gate Compliance.

No auto-fix rule (1 to 4) was triggered. **Total deviations:** 0 auto-fixed, 3 plan-directed departures. **Impact:** none on the plan's truths; each truth has a test.

## Owner-approved expectation changes

None. No existing test was changed; both test files are new.

## Issues Encountered

None beyond the first-run failure of the no-frame runner test described above.

## Known Stubs

- `packages/devtools/src/model/PolicyDiff.ts`: `Diffed.structural` is always `[]` until plan 125-15 (recorded in `.planning/WINDOWS.md`). `DiffLimit.StrengtheningWithheld`, `Unsynthesisable` and `CustomAnsweredByDefault` are declared and produced by plans 15 and 16, not here.

## Threat Flags

None. No new network, auth or storage surface: the diff evaluates only through `simulate` under fixtures. T-125-49 (a widening asserted from structure) is mitigated by the nominal `DiffRow`, built only from two outcomes; T-125-50 (an unbounded run) by the 500-candidate bound with `omitted`, the chunk and frame, and interruption between steps.

## Notes for later plans

- 125-15: `classify` in `PolicyDiff.ts` handles the verdict class and failures only; add the both-allow classes (fields, obligations) through the shared `OutcomeChange.ts`, sort rows by path then origin order, and fill `structural`. `rowsOf` keeps first-met order today. `StructuralChange` is an interface `{ path, change }`; plan 19's text lists it among the value names, so either add a value or move it to the type group.
- 125-16: set `of` on every `Weakening` question (the base question's `from`) and `grants` on every `Synthesised` one; `NoBase` is emitted when every candidate is `Synthesised` or there is none. The question order given is the omission order.
- 125-18: pass `chunk: 50`, the model's frame and a `progress` through `PolicyDiffOptions`; `runChunked` accepts a frame as `Effect.Effect<void>`. An interruption yields no partial: the session's `Cancelled { partial }` must count progress from the callback.
- 125-19: public names to publish from `PolicyDiff.ts`: `AffectedSubject`, `DiffLimit`, `PolicyDiff` (values, each also a type), `policyDiff`, `policyDiffPlan`; types `DiffFailure`, `DiffQuestion`, `DiffRow`, `PolicyDiffPlan`, `PolicyDiffOptions`, `StructuralChange`, `KnownOrigin`. `DIFF_QUESTION_BOUND`, `runChunked`, `ChunkedOptions` and `ChunkProgress` stay package-private.
- Tests that read how many evaluations ran count spans named `qadi.evaluate` through `collectingTracer`.

## Next Phase Readiness

Ready for 125-15 (the classification). No blockers.

## Self-Check: PASSED

- Files: ChunkedRun.ts, PolicyDiff.ts, ChunkedRun.test.ts, PolicyDiff.test.ts exist.
- Commits `c29189e71`, `8a567a976` and `e9502de6b` are ancestors of HEAD.
- Verification: vitest (20 tests), `tsc -b packages/devtools`, `tsc -p tsconfig.test.json`, `node scripts/check-house-style.mjs` (1017 files clean), `pnpm circular` (no cycle) all pass; the acceptance grep for policy-walk identifiers prints nothing.
