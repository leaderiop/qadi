---
phase: QD-98-one-leaf-read-keyed-by-leaf-tag
plan: 06
subsystem: phase-check
tags: [phase-check, earlier-checks, ledger, rehearsal, seen-failing, evidence]
status: complete
requires:
  - 98-01 (the commit subject table, phase_base, the run rules)
  - 98-03 (98-check.mjs's scratch, variant, evidence and scratch-clean modes)
  - 98-05 (98-RED-EVIDENCE.md and its Plan 05 block)
provides:
  - "98-earlier-checks.mjs: Phases 85 to 97's checks run from copies under <S>/earlier, 139 runs, each judged by a ledger measured at phase_base, 15 of them computed on 11 exact subjects"
  - "98-RED-EVIDENCE.md ## Plan 06: earlier-fixed-row, earlier-computed-unkeyed and earlier-subject seen failing"
affects:
  - 98-07 to 98-17 (every commit under a SUBJECT key moves the rows it is named for; a commit that moves another row, or moves one otherwise, fails the ledger)
  - 98-18/98-19 (the close runs this script; the reconcile states the lands-branch restatements the plants did not make)
tech-stack:
  added: []
  patterns:
    - "A change is keyed on one subject or on a list that must all exist: the keyed read's rewrite of the pins' line counts is keyed on pins and keyed, and the ADR-QD-109 note on amendments and keyed"
    - "Phase 97's modes and its check's own self-test run in a tree clone, tree97; its other two self-tests from the small repository p97"
    - "P97_COPIED is found by taking each candidate file out of a copy in turn on a clone of phase_base and keeping those whose absence changed a printed line"
key-files:
  created:
    - .planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-earlier-checks.mjs
    - .planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-06-SUMMARY.md
  modified:
    - .planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-RED-EVIDENCE.md
decisions:
  - "97-check.mjs --self-test runs in tree97, not from p97: it scans packages/ of its working directory and from the small repository stops with ENOENT scandir 'packages' before its first case"
  - "P97_COPIED holds seven files (the three scripts, 97-01-PLAN.md, 97-mutation-base.json, 97-ROWS.md, 97-RED-EVIDENCE.md); the summaries, CONTEXT, the coverage, mutation-close and surface records, 97-COMMITS.md and the review records change no printed line of the runs kept"
  - "p97 carries no library module: no run of 97-check.mjs is made from it"
  - "The ten rows Phase 97 computed are fixed rows here at their phase_base text, and fifteen rows are computed: the four pinned rows of 90 and 91, the records rows of 93, 94 and 96, 96's rule, unchanged and changesets, and 97's unchanged, net-held, shape, rule and records --close"
  - "The measuring clone is named base98, not earlier: the copies directory is <S>/earlier, which a run removes when it ends"
metrics:
  duration: "about 107 minutes (11:46 to 13:33 UTC), across a context compaction"
  completed: 2026-11-29
  tasks: 3
  files: 3
requirements: [WX-01, WX-06]
requirements-completed: []
estimate:
  tokens: 150000
actuals:
  tokens: 50000
  tasks: 3
  commits: 2
plan_head_before: 49be269e92e63fda91bee9a878a2abf0825cf1c4
plan_head_after: 1b2139ab65229df369207bf4888706045c59c215
---

# Phase 98 Plan 06: The earlier-phase checks Summary

`98-earlier-checks.mjs` runs Phases 85 to 97's checks from copies outside the tree: 139 runs, 121 carried from Phase 97's port and
18 of Phase 97. Each run is judged by a ledger measured at `phase_base`, and 15 of its rows are computed on the 11 exact subjects of
`98-01-PLAN.md`. A planted rehearsal passed after each of the 11 commits, and the ledger has been seen failing three ways.

## Commits

| Task | Commit | Subject |
| ---- | ------ | ------- |
| 1 | 61f67dcd | `chore(98-06): add the earlier-phase checks` |
| 3 | 1b2139ab | `docs(98-06): record the earlier-phase checks seen failing` |

No correction commit: the rehearsal falsified no prediction.

## Task 1: the script

- **Copies.** `p85` to `p97` go under `<S>/earlier`. `p90` to `p97` are small repositories, and Phases 96 and 97 each also have a
  tree clone (`tree96`, `tree97`).
- **Phase 97's runs.** In `tree97`: `97-check.mjs` `base`, `unchanged`, `net-held`, `base-pins-held`, `rows --close`, `shape`,
  `rule`, `records --close`, then `evidence` once for each of plans 05, 06, 08, 10, 11, 13 and 17 (`EVIDENCE_97`), and
  `97-check.mjs --self-test`. From `p97`: the `--self-test` of `97-mutation.mjs` and `97-earlier-checks.mjs`.
  - What they hold: `LeafRowAgreement.test.ts` through `base-pins-held`, `[signature-row-leaf]` through `rule`, and
    INV-QD-439/440 through `records --close`.
  - The gate 13 figure 946 is held only as a pinned case of `97-check.mjs --self-test` (1149 passed), because `proof` is not run.
- **Subjects.** `SUBJECT` has the 11 keys, each byte for byte from the 36-row table. `judgeSubjects` refuses three cases: a key not
  in the table, a key two commits carry, or an empty table. A subject with no commit yet, such as the optional `keyed`, is not a
  refusal.
- **Ledger.** It was measured with `--measure` on the `base98` clone of `phase_base` (`--base 1e791b03`, because
  `98-mutation-base.json` is not at that commit).
  - 111 rows equal Phase 97's fixed rows byte for byte.
  - The 10 rows Phase 97 computed are fixed rows here, at their `phase_base` text.
  - The 18 rows of Phase 97 are new.
- **Grounding.** Every run was measured on a clone of HEAD after each of the 11 plants (`plant.py` in the scratchpad), and
  `MOVES` was written from the measured differences.
  - The plant at HEAD measures the same as at `phase_base` on every row.
  - Which subject moves which row:

| Subject | Rows it moves |
| ------- | ------------- |
| workloads | 91 pinned (plain and `--all-applied`): `Evaluate.bench.ts` |
| pins | 90/91 pinned (`PortAccess.tst.ts`); 96 `rule` and `unchanged`, 97 `rule` and `unchanged` (the AGENTS.md and house-style line counts); 97 `net-held` |
| nameRows | 90/91 pinned (`QadiHttpError.test.ts`) |
| refactor | 97 `unchanged` (`PortDescription.ts`, `RelationshipResolver.ts`) |
| fix | 90/91 pinned and 97 `net-held` (`SinkCodec.test.ts`); 97 `unchanged` (`Errors.ts`) |
| keyed | 90/91 pinned and 96/97 `unchanged` (`port-calls.steps.test.ts`); 97 `shape` (`PortAccess.ts does not declare askSignature once`); with pins, the line counts again |
| changesets | 96 `changesets` (5 added, two new names) |
| decision | 93, 94, 96 records and 97 `records --close` (revisions, ADR-QD-211, CCR-QD-490 rows) |
| amendments | the same four (the 134, 189 and 203 notes, 189's revision; the 109 note only with keyed) |
| behaviours | the same four (BEH-QD-826..830, INV-QD-441/442, the amended notes, the seven traceability rows) |
| upgrade | none |

- **Self-test.** 71 cases. The four the plan asked for:
  - A subject missing from a planted table is refused.
  - A subject two planted commits carry is refused.
  - The optional `keyed` subject absent from history is not a refusal, and every row reads as it does without it.
  - Every computed row reads its base before its subject exists and its moved lines after, and fails when judged the other way.
- **Checks run.** `--self-test`, a plain run at HEAD (`earlier-checks: 139 runs, all match their rows`, exit 0), oxlint (clean)
  and the commit judge (exit 0).

## Task 2: the rehearsal

The clone came from `98-check.mjs scratch rehearse --clone HEAD`, with the committed script. The 11 stand-in commits were planted in
landing order, each under its exact subject, and the plain ledger run followed each one. Every result:

| After | Exit | Printed |
| ----- | ---- | ------- |
| (HEAD, nothing planted) | 0 | `earlier-checks: 139 runs, all match their rows` |
| workloads | 0 | same |
| pins | 0 | same |
| nameRows | 0 | same |
| refactor | 0 | same |
| fix | 0 | same |
| keyed | 0 | same |
| changesets | 0 | same |
| decision | 0 | same |
| amendments | 0 | same |
| behaviours | 0 | same |
| upgrade | 0 | same |

The reasons each computed row prints after each subject are the `MOVES` of the script, as in the table above.

The rehearsal plants the same stand-ins the grounding measured. So it confirms that the committed computation and its subject keys
reproduce those plants. It does not confirm that the real commits will match them: a real commit that moves a row differently is a
finding for its plan or for the reconcile. No correction commit was needed. `scratch-clean` then removed `<S>`.

## Task 3: seen failing

Three variant clones were made from `vbase` (`scratch --variant-of`), each recorded with `98-check.mjs variant --plan 06`:

- **earlier-fixed-row.** A commit under no table subject changes line 2 of `stryker.react.mjs`. Phase 96's fixed `stryker` row
  fails: `expected exit 0, got exit 1: stryker.react.mjs differs from phase_base`. The computed `96 unchanged` row also prints an
  unexpected reason.
- **earlier-computed-unkeyed.** An empty commit carries the `refactor(98-12)` subject. `97-check.mjs unchanged: expected exit 1,
  got exit 0`.
- **earlier-subject.** The clone's `98-01-PLAN.md` has its `fix(98-12)!` subject one character short. The script refuses before
  any run: `the subject is not in the table of 98-01-PLAN.md: …`.

`evidence --plan 06 earlier-fixed-row earlier-computed-unkeyed earlier-subject` exits 0. `scratch-clean` and
`scratch-clean --check` pass. The commit judge exits 0.

## Deviations from Plan

1. **[Rule 3 - Blocking] `97-check.mjs --self-test` runs in `tree97`.** From `p97` it fails with `ENOENT: scandir 'packages'`,
   because it reads `packages/` of its working directory. `TREE_SELF_TESTS` names it, and the header says why.
2. **[Rule 3 - Blocking] The measuring clone is `base98`, not `earlier`.** `scratch earlier --clone` would put the clone in
   `<S>/earlier`, which is the copies directory, and a run removes that directory when it ends.
3. **[Rule 2 - Correctness] `change` takes a list of subjects.** Two kinds of line exist only when two commits both exist:
   - the keyed read's rewrite of the pins' AGENTS.md and house-style line counts (`[pins, keyed]`);
   - the ADR-QD-109 note, which is written only on the lands branch (`[amendments, keyed]`).

   Keying either one on a single subject would mispredict the row when that subject's partner is absent.
4. **The `earlier-fixed-row` edit is `stryker.react.mjs`, not `stryker.config.mjs`.** The plan's example file is read only by
   computed rows here (97's `unchanged`), so it could not show a fixed row failing. 96's `stryker` reads `stryker.react.mjs`, and
   that row is fixed.

## Known Stubs

None.

## Notes for later plans

- The plants approximate each commit from 98-01-PLAN.md's assumptions. Three things are predictions, not measurements of real
  commits: how many lines `AGENTS.md` and the house-style script lose and add, the revision numbers, and the date of each note
  (placeholders `<date>` and `<n>` aside).
- Only the plain and `--all-applied` pinned checks of 90 and 91 read the test files. A real commit that edits a test file the
  plants did not touch moves those rows, and the ledger run will name it.
- The lands-branch restatements of 98-16 are not planted. Plan 19 reconciles them.

## Self-Check: PASSED
