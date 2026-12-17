---
phase: QD-121-model
plan: 19
subsystem: devtools-model
tags: [devtools, agreement, corpus, evaluate, dvmod-08, test-only]

requires:
  - phase: QD-121-model
    provides: "the public dock model and the devtools features that produce a verdict today: simulation, what-if, replay and the remedy table (plans 01 to 18)"
provides:
  - "AgreementFeature, a closed union of the four devtools features that produce a verdict, and runners, a Record over it, so a feature added to the union without a runner does not compile"
  - "A shared corpus of 20 questions: one per core leaf tag (a Record over LeafPolicy), composites, duties, a failing port and an unkeyable subject"
  - "An agreement test comparing each runner's verdict (decision tag, failure tag, obligations in order) with core's evaluate through the sealed evaluationEnvironment"
affects: [QD-121 plan 20, Phase 124 why-not, Phase 125 impact replay, Phase 126 matrix and who-can and view-as]

requirements-completed: [DVMOD-08]

actuals:
  tokens: 5300
  tasks: 2
  commits: 2

plan_head_before: 484503011eacc64daa8c31e1303cd6b61553a0bc
plan_head_after: 4384189d49e3fd7ebba75d21b58fca532b62a18d

tech-stack:
  added: []
  patterns:
    - "A feature proves agreement by running a shared corpus against the evaluator: a Record over the closed feature union, a Record over the leaf tag union"
    - "A control row proves a comparison can fail: a silent runner and a lying runner each make the check fail"

key-files:
  created:
    - packages/devtools/test/agreement/AgreementFeature.ts
    - packages/devtools/test/agreement/corpus.ts
    - packages/devtools/test/agreement/runners.ts
    - packages/devtools/test/agreement/Agreement.test.ts
    - .planning/phases/QD-121-model/121-19-base.sha
  modified: []

key-decisions:
  - "A runner returns rows, each carrying the question its verdict answers, not a bare list of verdicts: a what-if edit and a remedy answer an edited input, and a replay answers the bare subject its record names, so the reference must evaluate that question and not the corpus one"
  - "The remedies runner claims Allow with no obligations for each input a remedy builds; the remedy table says nothing of duties, so a corpus question that owes one and is denied would fail loudly rather than be skipped. None does today"
  - "Each feature's comparison count is pinned, so a runner that quietly stops asking cannot agree vacuously; a later phase that grows the corpus updates the table with it"
  - "A question has an `unkeyable` flag for a subject id no logged record can carry; replay returns no row for it, and every other feature runs it"

duration: 24 min
completed: 2026-12-05
status: complete

coverage:
  - id: D1
    description: "AgreementFeature is the closed union simulation | whatIf | replay | remedies and runners is a Record over it"
    requirement: DVMOD-08
    verification:
      - kind: other
        ref: "pnpm typecheck (a runner missing from the Record, or a leaf tag missing from LEAF_QUESTIONS, is a compile error)"
        status: pass
    human_judgment: false
  - id: D2
    description: "Each feature's verdict equals evaluate's for the question the row answers, on every corpus question"
    requirement: DVMOD-08
    verification:
      - kind: unit
        ref: "packages/devtools/test/agreement/Agreement.test.ts#DVMOD-08 simulation agrees with evaluate on every corpus question (and whatIf, replay, remedies)"
        status: pass
    human_judgment: false
  - id: D3
    description: "Verdict equality is exact on all three parts: Allow with obligations is never Allow without, Deny is never a failure, and obligation order counts"
    requirement: DVMOD-08
    verification:
      - kind: unit
        ref: "packages/devtools/test/agreement/Agreement.test.ts#DVMOD-08 a verdict is compared on all three parts"
        status: pass
    human_judgment: false
  - id: D4
    description: "A runner that yields zero comparisons, or a verdict that differs, fails; the corpus runs in its declared order"
    requirement: DVMOD-08
    verification:
      - kind: unit
        ref: "packages/devtools/test/agreement/Agreement.test.ts#DVMOD-08 a runner that is wrong or silent fails"
        status: pass
    human_judgment: false
---

# Phase QD-121 Plan 19: The agreement corpus Summary

**Simulation, what-if, replay and the remedy table each agree with core's `evaluate` on a shared 20-question corpus covering every leaf kind, a failing port and an unkeyable subject, and the closed feature union makes a later verdict-producing feature join it or fail to compile.**

## Performance

- **Duration:** 24 min
- **Completed:** 2026-12-05T12:50:00Z
- **Tasks:** 2
- **Files modified:** 5 created, none modified

## Comparison counts per feature

Over the 20-question corpus, each compared against `evaluate` through the sealed `evaluationEnvironment`. Every comparison agreed.

| Feature | Comparisons | What a row is |
| ------- | ----------- | ------------- |
| `simulation` | 20 | one fixture run per question |
| `whatIf` | 59 | the baseline row plus each edit row (weakenings and remedies), each against `evaluate` of the edited input |
| `replay` | 19 | a logged record of the question, replayed; the unkeyable subject has no record, so 19 of 20 |
| `remedies` | 7 | one per remedy the table offers, claimed to decide Allow; a question on a replaced port has none |

The counts are pinned in `Agreement.test.ts`, so a runner that quietly yields fewer rows fails.

## Accomplishments

- `AgreementFeature` is a closed union and `runners` is a `Record<AgreementFeature, Runner>`; `LEAF_QUESTIONS` is a `Record` over core's `LeafPolicy` tag union (the ten leaf tags), so neither a feature nor a leaf kind can be added without its runner or question.
- The reference evaluates through `evaluationEnvironment` with `shadow: "sinkAndCache"` and `fixturePortsLayer`, sharing no code with `simulate`, `whatIf`, `replayInput` or `remedyEdits`. A verdict is the decision tag, the failure tag and the obligations in `evaluate`'s order, compared with `Equal.equals`.
- Control rows: an Allow with a duty against an Allow without, a Deny against a failure, and the same two duties reversed each disagree; a silent runner and a lying runner each fail the check; the corpus runs in declared order and a failure names the same questions on every run.
- The corpus covers every leaf kind, `allOf`, `anyOf`, `not`, `rules`, `labeled`, an obligation-bearing question and a two-duty question, a failing attribute port (scripted with `scriptedPort`, so `PORT_DOUBLE_BUDGET` is untouched) and an unkeyable subject id (`DecisionHistoryUnavailable`), and a test asserts it holds an allow, a deny, a duty and both failure tags, so agreement is not one verdict.

## Task Commits

1. **Task 1: the closed feature union and one runner agreeing with `evaluate` on one question** - `38cac289` (test)
2. **Task 2: the full corpus, the whatIf, replay and remedies runners, and the three edges** - `4384189d` (test)

**Plan metadata:** recorded by the docs commit that follows this file.

## Files Created/Modified

- `packages/devtools/test/agreement/AgreementFeature.ts` - the closed feature union
- `packages/devtools/test/agreement/corpus.ts` - the questions, the leaf `Record`, and the named questions the controls use
- `packages/devtools/test/agreement/runners.ts` - `Verdict`, `Row`, `Runner`, `reference`, `verdictOf` and `runners`
- `packages/devtools/test/agreement/Agreement.test.ts` - the agreement, corpus, control and silent/lying-runner tests
- `.planning/phases/QD-121-model/121-19-base.sha` - the plan's base commit

## Decisions Made

See `key-decisions`. The corpus's exact questions were Claude's discretion (D-28), within "every leaf kind and a failing port". `LeafPolicy` exposes a usable tag union, so the fallback of deriving one from `Policy`'s tags was not needed.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] The runner type returns rows, not a bare `Verdict` list**
- **Found during:** Task 1
- **Issue:** The plan's `(question) => Effect<ReadonlyArray<Verdict>>` cannot state which question a what-if edit, a remedy or a replay answers, and the plan itself says each edited row is compared with `evaluate` of the edited question.
- **Fix:** `Runner = (question) => Effect<ReadonlyArray<Row>>`, a `Row` being a name, the question the verdict answers and the verdict.
- **Files modified:** `runners.ts`
- **Verification:** all four features agree; the controls fail as intended.
- **Committed in:** `38cac289`, `4384189d`

**2. [Rule 3 - Blocking] The union holds only `simulation` after Task 1**
- **Found during:** Task 1
- **Issue:** The plan has Task 1 write one runner and Task 2 the other three, with the `Record` complete before Task 2's typecheck. A `Record` over four features with one runner does not typecheck, which would leave the Task 1 commit red.
- **Fix:** Task 1's union was `"simulation"` alone, so every commit typechecks; Task 2 widened it to the four.
- **Verification:** `pnpm typecheck` passed at both commits' content.
- **Committed in:** `38cac289`, `4384189d`

**3. [Rule 1 - Bug] `eq("open")` in the corpus took a string where a value reference is required**
- **Found during:** Task 2 (typecheck)
- **Fix:** `eq(literal("open"))`. It moved two pinned counts by one (whatIf 58 to 59, remedies 6 to 7) before they were committed.
- **Committed in:** `4384189d`

---

**Total deviations:** 3 auto-fixed (2 blocking, 1 bug)
**Impact on plan:** none on scope; the plan's two prohibitions hold (the two `Remedy*Conformance` tests are untouched, and no runner exists for a feature that produces no verdict today).

## Expectation changes

None. No existing test, pin or characterisation file was edited.

## Issues Encountered

None. The `remedies` runner reuses `remedyAgreement.ts` (`asker`, `SITES`, `unkeyableSubject`) for the corpus's sites and its unkeyable subject; the two conformance tests' own product sweeps (144 and 1184 cases) stay in their files and keep running.

## Known Stubs

None.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

Plan 20 (records last) can cite DVMOD-08: the BEH should say a new verdict-producing feature joins `AgreementFeature` and `runners`. Phases 124 to 126 add their features to that union.

## Self-Check: PASSED

- Created files exist: `AgreementFeature.ts`, `corpus.ts`, `runners.ts`, `Agreement.test.ts`, `121-19-base.sha`.
- Commits `38cac289` and `4384189d` are ancestors of HEAD.
- `bash -c 'pnpm vitest run --project devtools && pnpm typecheck && pnpm lint'` exits 0 (devtools: 135 files, 2479 tests; `pnpm lint` reports only pre-existing `.codex` warnings and house-style clean).
- `git diff <base> -- packages/devtools/test/model/RemedyActedConformance.test.ts packages/devtools/test/model/RemedySignatureConformance.test.ts pnpm-lock.yaml packages/devtools/src` is empty.

---
*Phase: QD-121-model*
*Completed: 2026-12-05*
