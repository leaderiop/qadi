---
phase: QD-125-policy-work
plan: 16
subsystem: devtools
tags: [devtools, policy-diff, diff-questions, remedies-grant, seal]
status: complete

requires:
  - phase: QD-125-policy-work
    provides: "policyDiff, DiffQuestion, DiffLimit, classification (plans 14 and 15); remedyEdits, singleEdits, replayInput (phase 124)"
provides:
  - "model/DiffQuestions.ts (package-private): diffQuestions({ simulator, pins, records, loaded, draft, grant }) -> { questions, limits }"
  - "the strengthening builder takes the Granted member of RemediesGrant as a parameter and is reached only from the branch that matched it"
  - "PolicyDiffOptions.limits: the question set's limits are carried into the diff's list"
affects: [125-17, 125-18, 125-19, 125-20, 125-32]

requirements-completed: [DVPOL-03]

actuals:
  tokens: 6600
  tasks: 3
  commits: 3
plan_head_before: 579ac4afaf77a87e8e71f82b1c4833a541aaec79
plan_head_after: 430f21aa30446e9694236a0ece67caed36bdd2e2

tech-stack:
  added: []
  patterns:
    - "A capability held by type: the builder's first parameter is the Granted member, so the strengthened questions cannot be built without the grant, and without it remedyEdits is never called"
    - "Dedupe by structural input through MutableHashSet, linear in the question count; the first origin wins"

key-files:
  created:
    - packages/devtools/src/model/DiffQuestions.ts
    - packages/devtools/test/model/DiffQuestions.test.ts
    - packages/devtools/test/model/PolicyDiff.sealed.test.ts
  modified:
    - packages/devtools/src/model/PolicyDiff.ts

key-decisions:
  - "diffQuestions is pure and returns the question set with the limits building it set (StrengtheningWithheld, Unsynthesisable); NoBase stays policyDiff's own reading of the questions it ran, because it depends on the bound"
  - "A strengthened question is each single remedy and, when a sweep built several, all of them composed (as WhyNotRun composes a branch's combined fix), from the draft's and from the loaded policy's remedies, for each base question and for an empty subject asking each distinct action and resource the base questions asked (one bare question when there is none)"
  - "The loaded policy's remedies are asked too, so a narrowing names a synthesised subject the draft stops letting in, and a widening one it starts to"
  - "PolicyDiffOptions gains limits (carried after Omitted), so a caller passes the set it got from diffQuestions without the diff knowing the grant"

patterns-established:
  - "Test files of this phase build the question set through diffQuestions and hand the set itself as the options: policyDiff(loaded, draft, set.questions, set)"

coverage:
  - id: D1
    description: "A pin's question and its singleEdits weakenings feed policyDiff; the widening names the pin's subject and a weakening names the base subject and origin"
    requirement: DVPOL-03
    verification:
      - kind: unit
        ref: "packages/devtools/test/model/DiffQuestions.test.ts#diffQuestions, the known questions and their weakenings"
        status: pass
    human_judgment: false
  - id: D2
    description: "Without the grant no Synthesised question exists and the limits hold StrengtheningWithheld; with it, synthesised questions carry their grants, skipped requirements are Unsynthesisable with their reason, and a diff with no base holds NoBase"
    requirement: DVPOL-03
    verification:
      - kind: unit
        ref: "packages/devtools/test/model/DiffQuestions.test.ts"
        status: pass
    human_judgment: false
  - id: D3
    description: "The order is Simulator, Pin, Recorded, Weakening, Synthesised; records of another policy ask nothing; a repeated input keeps its first origin"
    requirement: DVPOL-03
    verification:
      - kind: unit
        ref: "packages/devtools/test/model/DiffQuestions.test.ts#diffQuestions, the order and the origins"
        status: pass
    human_judgment: false
  - id: D4
    description: "A granted diff over 40 or more questions including a Synthesised one reaches no port, records nothing and leaves the cache empty"
    requirement: DVPOL-03
    verification:
      - kind: unit
        ref: "packages/devtools/test/model/PolicyDiff.sealed.test.ts"
        status: pass
    human_judgment: false

duration: 6min
completed: 2026-12-09
---

# Phase 125 Plan 16: The diff's questions Summary

**`diffQuestions` builds the policy diff's question set in the spec's order (Simulator, pins, records of the loaded policy, a weakening of each, and, only through a builder that takes the `Granted` member of `RemediesGrant`, strengthened questions from an empty subject and from each base), and a sealed test proves a granted diff over 40 or more questions reaches no port and writes nothing.**

## Performance

- **Duration:** 6 min
- **Completed:** 2026-12-09T03:05:00Z
- **Tasks:** 3
- **Files:** 4 (3 new, 1 changed)

## Accomplishments

- `DiffQuestions.ts` builds the questions and the limits that building them set. Without the grant it calls neither the strengthening builder nor `remedyEdits`, and the limits hold `StrengtheningWithheld`; with it, the requirements `remedyEdits` skipped are one `Unsynthesisable { skipped }`, each with its reason, deduplicated by requirement.
- A weakening names its base's subject (`subjectId`) and origin (`of`); a synthesised question names the edit labels (`grants`), a single remedy as one label and a combined fix as the labels of its parts.
- Duplicates by structural input are dropped keeping the first, so a pin of the Simulator's own question is not asked twice and the Simulator keeps the origin.
- `policyDiff` takes the set's limits through `PolicyDiffOptions.limits`; the set can be passed as the options object itself.
- The sealed test runs a granted diff over a set holding pins, weakenings and synthesised questions, with recording ports for all five, a real decision log and cache in scope: zero calls per port, zero records, an empty cache, and a control that the recording port records when used.

## Task Commits

1. **Task 1 (tracer): the base and weakened questions end to end** - `f0bcd05f0` (feat). Holds the whole of `DiffQuestions.ts`, strengthenings included, because the module is one function's body; see TDD Gate Compliance.
2. **Task 2: strengthenings behind the grant, the records, the order and the limits** - `75001ece1` (test)
3. **Task 3: the diff's seal** - `430f21aa3` (test)

**Plan metadata:** the docs commits that follow this file.

## TDD Gate Compliance

Task 2 is `tdd="true"`, but the tracer commit already carried the strengthening builder (the plan splits one module across tasks), so Task 2's tests passed against it; the only first-run failures were three expectations of mine that forgot the loaded policy's own remedy builds a subject too (the diff asks both policies' remedies, as the ADR states). This is the sequencing plans 14 and 15 recorded. The plan's `type` is `execute`, so no `type: tdd` gate sequence applies. The tracer feedback gate: Task 1's `<verify>` re-ran green (3 tests, `tsc -b packages/devtools`) before expansion.

## Deviations from Plan

### Plan-directed departures

**1. The strengthening code landed in Task 1's commit** (above).

**2. The Task 1 commit has one house-style violation** (a `D-15`/`D-17` mention in the module header, refused by `[no-planning-id]`), because a failed `sed` in a `&&` chain skipped the check before the commit ran. The next commit (`75001ece1`) replaces the mention with `ADR-QD-247, ADR-QD-246's amendment, BEH-QD-1004 to BEH-QD-1007`; no later commit has it. `f0bcd05f0` alone would fail `check-house-style.mjs`.

**3. `NoBase` is not set by `diffQuestions`.** The plan's truth says the limits hold it; the diff already derives it from the questions that ran (plan 14: `candidates.every(Synthesised)`, so none at all included), and a second source would duplicate it. A test pins both cases (no question; only synthesised ones) through `policyDiff`.

No auto-fix rule (1 to 4) was triggered. **Total deviations:** 0 auto-fixed, 3 plan-directed departures. **Impact:** none on the plan's truths.

## Owner-approved expectation changes

None. No existing test was changed; `PolicyDiff.test.ts` and the plan 15 tests pass untouched (full devtools project: 150 files passed, 2724 tests).

## Issues Encountered

None beyond the first-run failures under TDD Gate Compliance.

## Known Stubs

None.

## Notes for later plans

- **Plan 18 (session):** build the set with `diffQuestions({ simulator, pins, records, loaded, draft, grant })` (`simulator` is a `SimulationInput | undefined`, `pins` anything with an `input`, such as `PinRow["pin"]`, `records` the timeline's entries, `grant` the `remediesGrant` store's value) and pass the result as `policyDiff(loaded, draft, set.questions, { ...options, limits: set.limits })`; `policyDiffPlan(set.questions)` states the cost before the run. The set is pure and cheap, but it is built once per run: strengthening costs a `remedyEdits` per (target, policy) and every record of the loaded policy is a target, so the model should build it when the run starts and not on every store change.
- **Plans 17 and 20 (words, view):** limit order in `Diffed.limits` is `QuestionsOnly`, `Omitted`, `StrengtheningWithheld` or `Unsynthesisable`, `NoBase`, `CustomAnsweredByDefault`, `ClockFixed`. An `Unsynthesisable` row carries `SkippedRemedy { requirement, reason }` (the requirement label reads like `custom predicate vip`); BEH-QD-1007 as decided says `Unsynthesisable { skipped: number; reasons }` and as built it is `{ skipped: ReadonlyArray<SkippedRemedy> }`. A synthesised subject's `grants` read like `with role contractor` (labels of `remedyEdits`), a combined fix lists each part's label.
- **Plan 20 (refused DOM test):** a narrowing can also reach a synthesised subject (the loaded policy's own remedy builds a subject the draft stops letting in), so `AffectedSubject.Synthesised` appears in `narrowings` as well as `widenings`; without the grant neither list holds one.
- **Plan 19 (surface):** `DiffQuestions.ts` is package-private and in no barrel; `PolicyDiffOptions` gained a `limits` member (a type name already on the list). `DiffQuestionSources` and `DiffQuestionSet` are not public names.
- **Plan 32 (records):** BEH-QD-1007 as built: `Unsynthesisable { skipped: ReadonlyArray<SkippedRemedy> }`; the strengthening candidates are each single remedy plus one combined fix per sweep, from both policies' remedies, for each base and for an empty subject per distinct observed action and resource; the combined fix composes the whole sweep and not each branch's own (a `shortcut:` comment in `DiffQuestions.ts` marks it).
- **Plan 27/28 (replay):** a `Recorded` question is `replayInput(entry).input` (subject id, action and resource only); the recorded-leaf seed would replace that input where the replay source ships.
- **Plan 25 note on cost:** `DIFF_QUESTION_BOUND` truncates after the set is built, so a timeline with many distinct records of the loaded policy builds and drops many questions; if the replay unit adds records at scale, bound the records fed to `diffQuestions` first.

## Threat Flags

None. No new endpoint, auth path or file access; the strengthened questions exist only behind the grant by type and the run stays sealed (T-125-53, T-125-54 mitigated by Tasks 2 and 3; the refused DOM test is plan 20's).

## Self-Check: PASSED

Created files exist, the three task commits are ancestors of HEAD, the whole devtools project passes (150 files, 2724 tests), `tsc -b packages/devtools`, `check-house-style.mjs` and `check-api-surface.mjs` are clean.
