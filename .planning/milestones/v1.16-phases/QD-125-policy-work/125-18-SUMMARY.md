---
phase: QD-125-policy-work
plan: 18
subsystem: devtools
tags: [devtools, policy-diff, session, stated-run, words]
status: complete

requires:
  - phase: QD-125-policy-work
    provides: "policyDiff, policyDiffPlan, DiffLimit, AffectedSubject (plans 14, 15); diffQuestions (plan 16); the pin session (plans 04 to 06)"
provides:
  - "PolicyDiffSession.ts: makePolicyDiffSession, PolicyDiffSession, PolicyDiffState, DiffBase, DiffResult, QuestionSources"
  - "PolicyDiffText.ts: policyDiffText and its interface PolicyDiffText (every Diff view sentence of UI-SPEC)"
  - "DockText.diff: the segment, run, revision and disclosure labels"
affects: [125-19, 125-20, 125-32]

requirements-completed: []

actuals:
  tokens: 18700
  tasks: 3
  commits: 3
plan_head_before: 0b2752e31e73ad3da57f195f53f302a71a9edb8e
plan_head_after: 81d699c3628e2ff7b2817f7325e8e7facab969e3

tech-stack:
  added: []
  patterns:
    - "A session holds a Flow keyed by what its result was measured on (loaded, draft, grant held); a mismatch on read shows Planned and the sync subscription interrupts the run"
    - "An interrupted chunked run leaves no rows, so the partial reading is a second chunked run over the finished prefix, and the state holds counts only until it arrives"
    - "Sentences are values in, string out; the table indexed by two closed unions (LEADS) is a typed Record, so a missing row is a compile error"

key-files:
  created:
    - packages/devtools/src/model/PolicyDiffSession.ts
    - packages/devtools/src/model/PolicyDiffText.ts
    - packages/devtools/test/model/PolicyDiffSession.test.ts
    - packages/devtools/test/model/PolicyDiffText.test.ts
  modified:
    - packages/devtools/src/model/DockText.ts
    - packages/devtools/src/model/PolicyDiff.ts
    - packages/devtools/test/model/DockText.test.ts

key-decisions:
  - "PolicyDiffState is Unavailable | Identical | Planned | Running | Cancelled | Done | RunFailed (the plan's truths), not the earlier Finished/Failed names of plan 02's notes and BEH-QD-1009's text"
  - "Cancelled.partial is a DiffResult read again, chunked, from the finished prefix; it is absent until read (and when no question finished), and a view must show no list while it is absent, never empty lists"
  - "A name is a catalogue-declared name or a labeled root; two revisions are sightings of one name with different hashes, the shown policy the newer, the older the loaded"
  - "RunFailed.error is the constant Defect: policyDiff cannot fail, so a failed run is always a defect of the run"

patterns-established:
  - "Test rig: real explorer, simulation session and pin session over external stores, wait on state with a callback until(), never settleTurns for a 120-question run"

coverage:
  - id: D1
    description: "A held draft is planned, run through policyDiff as one stated run and reaches Done with its widening; editing the draft returns to Planned"
    requirement: DVPOL-03
    verification:
      - kind: unit
        ref: "packages/devtools/test/model/PolicyDiffSession.test.ts#Planned with the plan, Done with the one widening, and Planned again once the draft is edited"
        status: pass
    human_judgment: false
  - id: D2
    description: "Every state: Unavailable, Identical, Revisions with compareWith, Running per chunk, Cancelled with partial rows, RunFailed, and a grant or draft change dropping the result"
    requirement: DVPOL-03
    verification:
      - kind: unit
        ref: "packages/devtools/test/model/PolicyDiffSession.test.ts (11 tests)"
        status: pass
    human_judgment: false
  - id: D3
    description: "policyDiffText holds the Diff view's sentences verbatim with singulars and the eight-subject cut, dockText.diff the labels, and none says no new access"
    requirement: DVPOL-03
    verification:
      - kind: unit
        ref: "packages/devtools/test/model/PolicyDiffText.test.ts#holds over every member of policyDiffText for a fixed set of inputs"
        status: pass
      - kind: unit
        ref: "packages/devtools/test/model/DockText.test.ts#the Diff view's labels are the UI-SPEC's, and say `no new access` nowhere"
        status: pass
      - kind: other
        ref: "git grep -n -i 'no new access' -- packages/devtools/src packages/devtools-ui/src prints nothing"
        status: pass
    human_judgment: false

duration: 14min
completed: 2026-12-09
---

# Phase 125 Plan 18: The diff as a session and in words Summary

**A stated, cancellable policy-diff session over the explorer's draft or two revisions of a name whose result never outlives its draft or grant, and every sentence of the Diff view as `policyDiffText` with `dockText.diff` labels, none of which says no new access.**

## Performance

- **Duration:** 14 min
- **Completed:** 2026-12-09
- **Tasks:** 3 (one tracer, two auto)
- **Files modified:** 7 (4 created)

## Accomplishments

- `makePolicyDiffSession` reads the explorer, the sightings, the Simulator, the pins, the timeline and the grant; it plans through `diffQuestions` and `policyDiffPlan`, runs `policyDiff` through one `makeStatedRun` with the model's frame (chunk 50 is `policyDiff`'s default), and publishes `Running` per chunk.
- A draft, base, revision choice or grant change interrupts the run and shows `Planned` again; `stop()` publishes `Cancelled` with `done` and `total` at once and then the rows of the finished prefix; a dying run is `RunFailed`, never a result.
- `policyDiffText` words every Diff view row, limit and list heading from UI-SPEC with singulars and `en-US` counts; the affected line names eight and `and {n} more`.
- A test over every member for a fixed input set pins that `no new access` is written nowhere, and `git grep` over the two src trees prints nothing.

## Task Commits

1. **Task 1: the session end to end (tracer)** - `b5dc5ca5a` (feat)
2. **Task 2: every state** - `0e5d114db` (feat)
3. **Task 3: the sentences and labels** - `81d699c36` (feat)

The tracer's `<verify>` was re-run end to end before the expansion task (11 tests green later, the one tracer test green then): passed.

## Files Created/Modified

- `packages/devtools/src/model/PolicyDiffSession.ts` - the session, its state union, `DiffBase`, `QuestionSources`, `DiffResult`.
- `packages/devtools/src/model/PolicyDiffText.ts` - the sentences.
- `packages/devtools/src/model/DockText.ts` - `diff` labels, and the shared `explanationsDisclosure`.
- `packages/devtools/src/model/PolicyDiff.ts` - one doc comment reworded (below).
- `packages/devtools/test/model/PolicyDiffSession.test.ts`, `PolicyDiffText.test.ts`, `DockText.test.ts` - 11 + 11 + 1 new tests.

## Decisions Made

- **The state union follows the plan**, so BEH-QD-1009's block and plan 02's note (`Finished`, `Failed`) are the stale ones; plan 32 rewrites them as built.
- **`Cancelled.partial`** cannot be rebuilt synchronously (`Effect.runSync` of `simulate` dies with `AsyncFiberError`), so it is a second chunked run over the finished prefix, with `QuestionsOnly` restated against the run's candidates and `Omitted` re-added. Until it arrives the state holds counts and `partial: undefined`.
- **Names and revisions**: `nameOf` is a declared catalogue name (optional `declared` dep) or a `labeled` root's label; revisions are sightings with that name and a distinct hash, newest first. A shown policy that is not itself among them is treated as the newest.
- **The Simulator's question** joins only when the Simulator holds a policy and the question names an action (one without cannot run).

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Reworded a doc comment in PolicyDiff.ts**
- **Found during:** Task 3 (acceptance grep)
- **Issue:** `PolicyDiff.ts:20` quoted the forbidden phrase in prose, so `git grep -n -i "no new access" -- packages/devtools/src` was not empty.
- **Fix:** the sentence now reads `never as a claim that nothing widened`. No code change; the file is outside the plan's `files_modified`.
- **Commit:** `81d699c36`

**2. [Rule 1 - Bug] Partial rows cannot be computed synchronously**
- **Found during:** Task 2
- **Issue:** the first design rebuilt `Cancelled.partial` with `Effect.runSyncExit`, which fails (`AsyncFiberError`).
- **Fix:** a chunked second run, described under Decisions. Tests assert the counts-first, rows-after order.
- **Commit:** `0e5d114db`

### Shape additions beyond the plan's text

- `DiffBase.Revisions` carries `earlier` (every earlier revision's hash, newest first) beside `name`, `older`, `newer`, because plan 20's `Compare with` select needs the list and the state is its only source.
- `policyDiffText.failure` takes the whole `DiffFailure`; `changedNode` takes optional side labels because the built `StructuralChange` is `{ path, change }` with no labels (carry note 56, 58); a grant label's leading `with ` is dropped after `holding`.

**Total deviations:** 2 auto-fixed (1 blocking, 1 bug). **Impact:** none on scope; the shape additions are additive.

## Owner-approved expectation changes

None. No existing test expectation changed.

## Issues Encountered

- `settleTurns` (20 yields) is too short for a 120-question run; the tests wait on the state with a callback-based `until`.

## User Setup Required

None - no external service configuration required.

## Known Stubs

None.

## Threat Flags

None. No new network, auth or storage surface; every evaluation is `simulate` under fixtures through `policyDiff`. T-125-57 (a stale or partial diff read as final) is mitigated by the flow key and the `Planned` reset (tests: draft edit, base change, revision choice, grant move, grant withdrawal); T-125-58 by the all-members phrase test and the grep.

## Next Phase Readiness

Ready for 125-19 (model wiring, bounds row, public names) and 125-20 (the Diff view).

Notes for later plans:

- **125-19**: build the session with `declared: () => held.catalogue?.policies` as well (the plan's `via` line omits it; without it only `labeled` roots have names), `frame: nextFrame`, `sightings: rail`. Names needed by the island beyond the plan's 14: `DiffBase` (value and type), `DiffResult`, `QuestionSources`, and `DiffCounts`, `LeadParts`, `QuestionParts`, `NodeLabels` (types of `policyDiffText`'s parameters). Add them to both expected-surface files and ADR-QD-247 Surface together, or the island cannot name them. `makePolicyDiffSession` and `PolicyDiffDeps` stay package-private.
- **125-20**: `Cancelled.partial` is `undefined` until the second run lands and for `done === 0`: show counts and no list (never empty lists). `Running` carries the `plan`; `Planned.questions` is `QuestionSources` for `questionsSource`. Use `policyDiffText.columns(base)` for the explanation column headings, `affected(subjects, expanded)` with `dockText.diff.subjects(open, total)`, `changedNode(change, labels?)` (labels only if the view reads them from `inspect`). Verdict words are `allowed`/`denied`.
- **125-32**: rewrite BEH-QD-1009 as built (state names, `Cancelled { partial, done, total }`, `Revisions.earlier`, `compareWith`); BEH-QD-1007's `Unsynthesisable { skipped, reasons }` text is stale as noted by plan 16.
- The session recomputes the question set (`diffQuestions`) on each notification while `Planned`, cached on the identity of its inputs; a timeline tick re-plans. Records are not bounded before `diffQuestions` (plan 16's note); not measured.

## Self-Check: PASSED

- Created files exist: PolicyDiffSession.ts, PolicyDiffText.ts, both new tests (checked with `git show --stat`).
- Commits `b5dc5ca5a`, `0e5d114db`, `81d699c36` are ancestors of HEAD; `git rev-list --count` from the ledger base is 3.
- `pnpm vitest run --project devtools` 2770 passed; `tsc -b packages/devtools` and `tsc -p tsconfig.test.json --noEmit` clean; `check-house-style.mjs` and `check-api-surface.mjs` clean; the phrase grep prints nothing.

---
*Phase: QD-125-policy-work*
*Completed: 2026-12-09*
