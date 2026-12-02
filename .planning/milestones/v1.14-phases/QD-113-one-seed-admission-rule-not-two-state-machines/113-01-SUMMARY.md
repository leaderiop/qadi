---
phase: QD-113-one-seed-admission-rule-not-two-state-machines
plan: 01
subsystem: testing
tags: [react, hydration, seed-admission, probe, atom-registry, characterisation]

requires:
  - phase: QD-112-the-hydration-planner-returns-seeds-it-doesn-t-plant-them
    provides: the seed path as 113 reads it (planHydration returns seeds, hydrateWith holds them)
provides:
  - "packages/react/test/SeedRecordAgreement.test.ts: 37 characterisation rows and the verdict over a rule fixed before the first run"
  - "113-PROBE.md: the machine-read verdict (NOT_REDUNDANT, branch N) with its evidence"
  - "113-base-counts.json and 113-RED-EVIDENCE.md: the phase base, the base suites and the two scratches"
affects: [QD-113 plans 05 and 06 (Branch N), plans 02 to 04 (not taken), ADR-QD-226, CCR-QD-506]

actuals:
  tokens: 17000
  tasks: 3
  commits: 3

plan_head_before: 92e75ba0f7ae6c7562e9bd09e8c6bddf5097784b
plan_head_after: 2b355222367d4b3ac9fc577abb57a20bbc3f1694
phase_base: 92e75ba0f7ae6c7562e9bd09e8c6bddf5097784b
probe_commit: 4d6952c408865a501609019d884456a0003a0c40
verdict: NOT_REDUNDANT
branch: N
disagreeing: 2
collisions: 2

tech-stack:
  added: []
  patterns:
    - "a reference-model agreement test inside @qadi/react: a pure model beside the real reads, replayed over a scenario table, with literal disagreement and collision lists"
    - "a question counts its builds through the question book's live callback, so a read that rebuilt nothing is not replayed"

key-files:
  created:
    - packages/react/test/SeedRecordAgreement.test.ts
    - .planning/phases/QD-113-one-seed-admission-rule-not-two-state-machines/113-PROBE.md
    - .planning/phases/QD-113-one-seed-admission-rule-not-two-state-machines/113-RED-EVIDENCE.md
    - .planning/phases/QD-113-one-seed-admission-rule-not-two-state-machines/113-base-counts.json
  modified: []

key-decisions:
  - "The two seed-admission records are NOT redundant: a question read while its own subject was held keeps a fact (Held) that survives a reset and that the registry's record cannot hold. The phase takes Branch N and closes as a recorded decision."
  - "Harness fix, recorded: a read after which the reading atom was not rebuilt is not replayed through the model, because the base took no step at it. The model and the criterion were not touched."

patterns-established:
  - "Probe before merge: a green characterisation of the unchanged source, a rule fixed in advance, and a verdict written as frontmatter later plans read by machine"

requirements-completed: [SADM-01, WX-06, WX-07]

duration: ~25min (not timed)
completed: 2026-12-02
status: complete
---

# Phase QD-113 Plan 01: The probe Summary

**The registry's subject record and the per-question seed standing are not redundant: a reset leaves a question that was read while its own subject was held with a spent seed, and a question that was not with a served one, and no function of the record alone gives both answers (verdict NOT_REDUNDANT, branch N).**

## Performance

- **Duration:** about 25 min (not timed)
- **Completed:** 2026-12-02
- **Tasks:** 3
- **Files modified:** 4 created, none modified (`git diff 92e75ba0f7ae6c7562e9bd09e8c6bddf5097784b -- packages/react/src` is empty)

## Verdict and frontmatter (from `113-PROBE.md`)

```
phase_base: 92e75ba0f7ae6c7562e9bd09e8c6bddf5097784b
probe_commit: 4d6952c408865a501609019d884456a0003a0c40
verdict: NOT_REDUNDANT
branch: N
disagreeing: 2
collisions: 2
```

Branch N runs 113-05 and 113-06 next; 113-02 to 113-04 are not taken. No observation (0 of 78) served a seed to a defined subject whose id differs from the seed's own, so the live-defect stop did not fire.

## The two literal lists

`disagreeing` (verbatim from the test):

- `a question read while its own subject was held, and read again after a reset with no subject written #1: (One x, -, x, false) base none/0 model seed/0`
- `a second initial value naming the seed's subject, read and then reset with no subject written #1: (None, -, x, false) base none/0 model seed/0`

`collisions` (verbatim from the test):

- `(None, -, x, false, false): none/0 at a second initial value naming the seed's subject, read and then reset with no subject written #1 | seed/0 at a seed is not read again after the client has answered, whatever the subject does #0, a seed is read while the subject is unknown, and the client's answer is announced once #0, a seed read while the subject is unknown is kept when the seed's own subject arrives #0, a seed read while the subject is unknown is spent when another subject arrives #0, a subject a registry was built with, never read or written before a reset, spends nothing afterwards #0`
- `(One x, -, x, false, false): none/0 at a question read while its own subject was held, and read again after a reset with no subject written #1 | seed/0 at a question never read while its own subject was held, and read after a reset with no subject written #0, a question whose atom set never wrote reads the seed of the subject another atom set wrote #0, a seed read through an atom set that never wrote, then a reset with no subject written #0, a seed read through an atom set that never wrote, then a reset with no subject written #1`

A non-empty `collisions` means no rule whose only per-question state is "answered yet" can reproduce the base, whatever its formula.

## Accomplishments

- Fixed the phase base (`92e75ba0`) and recorded the green base: react project 51 files and 925 passed, `pnpm typecheck` clean, house-style clean, and the passing counts of the seven seed test files in `113-base-counts.json`.
- Wrote and committed the probe on the unchanged source: 37 characterisation rows (the 36 stated scenarios and one added) and one verdict test, 38 green. Every expectation is a literal; the model `admitModel` is the rule fixed before the run, over the shipped `holdSubject` and `spendsSeed`.
- Showed both new checks failing once and reverted them: the model's spend line set to `false` fails the verdict test with 20 disagreeing entries, and one flipped characterisation literal fails its row. Both are in `113-RED-EVIDENCE.md`.
- Wrote the verdict as machine-read frontmatter in `113-PROBE.md`, with the matrix, all 78 observations beside the model's output, the forecast beside the finding, the limits and the added row.

## Task Commits

1. **Task 1: phase base and base suites** - `8cc4a0da` (docs)
2. **Task 2: the probe** - `4d6952c4` (test)
3. **Task 3: the verdict file and the scratches** - `2b355222` (docs)

## Files Created

- `packages/react/test/SeedRecordAgreement.test.ts` - the probe (kept in either branch).
- `.planning/phases/QD-113-one-seed-admission-rule-not-two-state-machines/113-PROBE.md` - verdict, matrix, observations, both lists, forecast, limits.
- `.planning/phases/QD-113-one-seed-admission-rule-not-two-state-machines/113-RED-EVIDENCE.md` - base, base suites, reserved ids, the two scratches.
- `.planning/phases/QD-113-one-seed-admission-rule-not-two-state-machines/113-base-counts.json` - the seven seed files' counts at the base.

## Decisions Made

- The records are not redundant, by the criterion fixed in advance (`disagreeing` non-empty). The reading in the review ("the record appears to cover every subject case the standing covers") does not survive the first reset scenario.
- Forecast against finding: the forecast (NOT REDUNDANT from P-13, P-20 and P-30) was right on P-13 and P-20 and the predicted collision. P-30 does not disagree: the second atom set never writes its own subject, so its standing never reaches Held, and the base serves the seed after the reset exactly as the model does. A second collision, `(None, -, x, false, false)` from P-20, was not forecast.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug in the harness] A read that rebuilt nothing was replayed through the model**
- **Found during:** Task 2, first run of the verdict test
- **Issue:** the first run listed four entries in `disagreeing`. Two of them (a seed granted after the question was read, and a write through a derived copy of the subject atom) were reads after which the reading atom had not been rebuilt, so the base answered from its earlier build and took no step, while the model was handed inputs the base never saw. That is a read the test makes wrongly, not a disagreement with the rule.
- **Fix:** each question counts its builds through the question book's `live` callback (called once per build); a read with no build since the key's previous read is recorded `rebuilt: false` and not replayed. The model, the verdict criterion and every part (a) literal other than the three corrected ones are untouched. `disagreeing` went from 4 to 2 and one collision tuple disappeared with its artefact; P-13 and P-20, which decide the verdict, are the same before and after.
- **Files modified:** `packages/react/test/SeedRecordAgreement.test.ts`
- **Commit:** `4d6952c4`
- **Limit:** the count is per question, not per registry, so in the two scenarios that read one question through two registries a rebuild in the other registry makes a read count as rebuilt; such a read is replayed as before, with unchanged inputs, and no entry follows.

**2. [Characterisation literals corrected under the recording rule, not amendments]** four part (a) literals read otherwise on the base than the context's stated expectation, and carry the observed value; each is recorded in `113-PROBE.md`:
- P-23 (a second seed given after the first read): stated "the second seed", observed the first, because a late grant does not rebuild the reading atom.
- P-26 (a seed given after the question was read): stated "that seed", observed `Initial`, for the same reason.
- P-30 (reset through an atom set that never wrote): stated "none", observed the seed, as the planner's reading of the code predicted.
- P-32 (a write through a derived copy of the subject atom): stated "none", observed the seed, because the reader subscribes to the original node and is not rebuilt.

**3. [Row added, as the plan allows]** P-37 (another subject written after a reset): observed none, like the model. Listed in `113-PROBE.md`.

**4. Harness choice** the plan did not fix: part (a) and the replays dispose their registries after each scenario (`Effect.ensuring`) as well as in `afterEach`, so announcements from an earlier scenario's registry cannot reach a later scenario's count in the single-test replay.

None of these touched the reference model, the verdict criterion or a part (b) literal other than writing the first run's two lists.

## Auth gates

None.

## Known Stubs

None.

## Threat Flags

None. The plan's threat register holds: the model was written from the fixed text before the first run (T-113-01), the model-spend scratch shows the verdict test bites, and no observation served a seed to another subject (T-113-02); no package was installed (T-113-SC).

## Issues Encountered

- `pnpm lint` prints warnings from the untracked `.codex/` hooks and none for the new test file; it exits 0.
- Two vitest processes were running during Task 1, both with their working directory in a different repository (`awthaq`); none belonged to this repository.

## Next Phase Readiness

- The branch is read from `113-PROBE.md`'s frontmatter: `branch: N`. Next is 113-05 (the recorded decision: ADR-QD-226, CCR-QD-506 naming the seven unused reservations, the dated notes) and then 113-06. Plans 113-02 to 113-04 are not taken.
- ADR-QD-226 can cite this test and quote both lists. The residual is restated as two: the one both records share (P-17, P-18) and the one only the standing closes (P-13, P-20).
- The probe imports only `holdSubject`, `spendsSeed`, `SubjectsHeld` and `SeedObservation` from `SeedStanding.ts`, so it stays green unedited in either branch.

## Self-Check: PASSED

All created files exist (the probe, `113-PROBE.md`, `113-RED-EVIDENCE.md`, `113-base-counts.json`), and commits `8cc4a0da`, `4d6952c4` and `2b355222` are ancestors of HEAD. `git status --porcelain -- packages` is empty.
