# Phase 113 RED evidence

phase_base: 92e75ba0f7ae6c7562e9bd09e8c6bddf5097784b

`git diff f4f034ff 92e75ba0f7ae6c7562e9bd09e8c6bddf5097784b -- packages` is empty when every base below was taken. node v26.13.0.

## Base suites

Every command ran from the repository root with stdin closed. No vitest or Stryker process of this repository was running (the two vitest processes the process list showed have their working directory in another repository).

| Command | Exit | Result |
| ------- | ---- | ------ |
| `pnpm exec vitest run --project react --reporter=json --outputFile=reports/113-base.json` | 0 | 51 files, 925 passed, 0 failed |
| `pnpm typecheck` | 0 | clean |
| `node scripts/check-house-style.mjs` | 0 | `house-style: 683 file(s) clean (3 declared switch(es), 92 type-test file(s))` |

Passing counts of the seven seed test files, read from `reports/113-base.json` (also stored in `113-base-counts.json`):

| File | Passed / total |
| ---- | -------------- |
| `SeedStanding.test.ts` | 78 / 78 |
| `SeededQuestion.test.ts` | 34 / 34 |
| `SubjectAtom.test.ts` | 20 / 20 |
| `QadiProvider.seed.test.tsx` | 13 / 13 |
| `RegistryOwner.test.ts` | 25 / 25 |
| `QadiProvider.subject.test.tsx` | 3 / 3 |
| `DecisionOutcome.test.ts` | 19 / 19 |

## Reserved ids

`cat "$(git rev-parse --git-common-dir)/qadi-reserved-ids.json"` at the base (the close checks it is unchanged):

```json
{ "CCR": 507, "ADR": 227, "BEH": 877, "INV": 462 }
```

## Plan 01: the probe

Command: `pnpm exec vitest run --project react packages/react/test/SeedRecordAgreement.test.ts`, alone, at `probe_commit`
4d6952c408865a501609019d884456a0003a0c40 (`git diff 92e75ba0f7ae6c7562e9bd09e8c6bddf5097784b -- packages/react/src` empty): 1 file, 38 passed, 0 failed
(37 characterisation rows and the verdict test). The react project at the same commit: 52 files, 963 passed, 0 failed (925 at the base plus the probe).
`pnpm typecheck`, `pnpm lint` and `node scripts/check-house-style.mjs` are clean (house-style: 684 file(s) clean; lint exit 0, its warnings are all in the untracked `.codex/` hooks).
The first run, before the harness fix recorded in `113-PROBE.md`, had 5 failures: four literals corrected to the observed base values
(P-23, P-26, P-30, P-32, the four `yes` rows of `113-PROBE.md`) and the verdict test listing four disagreeing entries. (Corrected at
review iteration 1: this said 4 failures and three literals, leaving P-30 out of a count that has four corrected literals. Each
literal was corrected because its row failed, so there were five failures; the first run's output was not kept to re-read.)

### Scratch (model)

Edit, on `packages/react/test/SeedRecordAgreement.test.ts` only: the model's spend line `if (spendsSeed(holdSubject(held, undefined, subjectId), seededFor)) {` became `if (false) {`.
Run alone: exit 1, 37 passed, 1 failed (the verdict test), failing text:

```
 FAIL  |react| test/SeedRecordAgreement.test.ts > whether the registry's subject record alone decides every seed the per-question standing decides > the record with the current subject folded in agrees with the standing on every read of every scenario
AssertionError: expected [ …(20) ] to deeply equal [ …(2) ]

- Expected
+ Received

  [
+   "a seed is not read once its registry's subject becomes another #1: (Changed, y, x, false) base none/0 model seed/0",
+   "a seed is not read once its subject signs out, and not after a real turn either #1: (Changed, -, x, false) base none/0 model seed/0",
+   "a seed read while the subject is unknown is spent when another subject arrives #1: (One y, y, x, false) base none/0 model seed/0",
+   "a seed spent by another subject does not return when its own subject does #1: (Changed, y, x, false) base none/0 model seed/0",
+   "a registry whose subject is another from the start never reads the seed #0: (One y, y, x, false) base none/0 model seed/0",
+   "a subject changed and changed back while nothing reads the question spends the seed #1: (Changed, x, x, false) base none/0 model seed/0",
+   "a sign-out and a return while nothing reads the question spend the seed #1: (Changed, x, x, false) base none/0 model seed/0",
+   "a change and its undo inside one batch spend the seed #1: (Changed, x, x, false) base none/0 model seed/0",
    "a question read while its own subject was held, and read again after a reset with no subject written #1: (One x, -, x, false) base none/0 model seed/0",
+   "a sign-out written after a reset spends the seed of a question read before it #1: (Changed, x, x, false) base none/0 model seed/0",
+   "a second initial value naming another subject spends the seed at the first read #0: (None, y, x, false) base none/0 model seed/0",
    "a second initial value naming the seed's subject, read and then reset with no subject written #1: (None, -, x, false) base none/0 model seed/0",
+   "a seed spent by another subject stays spent through a reset and the seed's own subject returning #1: (Changed, y, x, false) base none/0 model seed/0",
+   "a subject read by the host as another before a reset spends the seed given again after it #0: (Changed, x, x, false) base none/0 model seed/0",
+   "a seed for the registry's new subject, given after it changed, is spent #1: (Changed, y, x, false) base none/0 model seed/0",
+   "a seed given after the registry's subject went from another to the seed's own is spent #1: (Changed, x, x, false) base none/0 model seed/0",
+   "atom sets holding different subjects in one registry spend each other's seeds #0: (Changed, y, y, false) base none/0 model seed/0",
+   "a subject change in one registry leaves another registry's seed in place #2: (Changed, y, x, false) base none/0 model seed/0",
+   "an answer for another subject is neither counted as a re-check nor reported as a mismatch #1: (One u2, u2, u1, true) base none/0 model none/1",
+   "another subject written after a reset spends the seed of a question read before it #1: (Changed, y, x, false) base none/0 model seed/0",
  ]
```

Reading of the 20 entries: the two disagreeing reads, seventeen reads on which the base spends the seed and the model did not
(`base none/0 model seed/0`), and one on which the model announced a re-check the base did not (`base none/0 model none/1`, "an
answer for another subject ..."). That is not "eighteen reads on which the shipped reads spend the seed". The listing above is the
run as made, before the review's correction of the row that now reads "... is not read before the next build" (the title shown
above is the old one): that read passes the model the seed its build saw, none, so on the corrected file the same scratch lists
19 entries, sixteen of them such reads.

Revert: `git checkout -- packages/react/test/SeedRecordAgreement.test.ts`; `git status --porcelain -- packages` printed nothing.

### Scratch (literal)

Edit, same file only: the first row's expectation `[[SEED, 0], [NONE, 0]]` became `[[SEED, 0], [SEED, 0]]`.
Run alone: exit 1, 37 passed, 1 failed (that row), failing text:

```
 FAIL  |react| test/SeedRecordAgreement.test.ts > whether the registry's subject record alone decides every seed the per-question standing decides > a seed is not read once its registry's subject becomes another
AssertionError: expected [ Array(2) ] to deeply equal [ Array(2) ]

- Expected
+ Received

@@ -2,9 +2,9 @@
    [
      "seed ex",
      0,
    ],
    [
-     "seed ex",
+     "Initial",
      0,
    ],
  ]
```

Revert: `git checkout -- packages/react/test/SeedRecordAgreement.test.ts`; `git status --porcelain -- packages` printed nothing.

## Plan 06: the close script failing once

`node 113-close.mjs --self-test` feeds every pure check an input it must refuse (23 inputs: two trailers, no trailer, the wrong model;
`reports/`, `.planning/milestones/`, an `.iter` file, the config file and the root README; one added line per id pattern; a lockfile,
rules, public-surface and package diff each with one changed path; a reservation differing in one count; a house-style budget line and a
non-zero exit), plus one clean input each that must pass. It prints `self-test: <check> passed on its failing input` for any check
that accepts its own failing input and exits 1; the run is:

```
self-test ok 23
```

Only Branch N's checks are implemented, because the probe chose N.
