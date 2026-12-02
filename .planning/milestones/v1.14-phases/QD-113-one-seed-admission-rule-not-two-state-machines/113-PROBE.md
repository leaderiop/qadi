---
phase_base: 92e75ba0f7ae6c7562e9bd09e8c6bddf5097784b
probe_commit: 4d6952c408865a501609019d884456a0003a0c40
verdict: NOT_REDUNDANT
branch: N
disagreeing: 2
collisions: 2
---

# Phase 113 probe: are the registry's subject record and the per-question standing redundant?

The probe is `packages/react/test/SeedRecordAgreement.test.ts`, committed at `probe_commit` on the unchanged source
(`git diff 92e75ba0f7ae6c7562e9bd09e8c6bddf5097784b -- packages/react/src` is empty). It is green there: 38 tests, 37 characterisation rows and the verdict test.
The reference model is the rule of the phase context written before the first run, `admitModel` in the test file, over the shipped
`holdSubject` and `spendsSeed`. It was not changed after any run; the verdict is whether `disagreeing` is empty.

## Verdict

NOT REDUNDANT. `disagreeing` has 2 entries, so the branch is N: the records stay two, and the phase closes as a recorded decision.

Branch map: Branch N runs 113-01, 113-05, 113-06 (113-02 to 113-04 are not taken). Branch R would have run 113-01, 02, 03, 04, 06.
No observation served a seed to a defined subject whose id differs from the seed's own (0 of 78), so the live-defect stop does not apply.

## Scenarios

One row per scenario of the matrix, in the context's order. "Observed" is each read's output and the re-checks announced so far in the
scenario. The "Corrected" column says whether the part (a) literal was corrected to the observed base value where it differed from the
context's stated expectation (a recording, not an amendment). Where the stated expectation was a final read only, the observed list
also holds the earlier reads of the scenario.

| Label | Test title | Stated base | Observed | Corrected |
| ----- | ---------- | ----------- | -------- | --------- |
| P-01 | a seed is not read once its registry's subject becomes another | seed, none | seed ex/0, Initial/0 | no |
| P-02 | a seed is not read once its subject signs out, and not after a real turn either | seed, none, none | seed ex/0, Initial/0, Initial/0 | no |
| P-03 | a seed read while the subject is unknown is spent when another subject arrives | seed, none | seed ex/0, Initial/0 | no |
| P-04 | a seed spent by another subject does not return when its own subject does | seed, none, none | seed ex/0, Initial/0, Initial/0 | no |
| P-05 | a registry whose subject is another from the start never reads the seed | none | Initial/0 | no |
| P-06 | a seed read while the subject is unknown is kept when the seed's own subject arrives | seed, seed | seed ex/0, seed ex/0 | no |
| P-07 | a fresh subject object with the seed's id keeps the seed | seed, seed | seed ex/0, seed ex/0 | no |
| P-08 | a subject changed and changed back while nothing reads the question spends the seed | seed, none | seed ex/0, Initial/0 | no |
| P-09 | a sign-out and a return while nothing reads the question spend the seed | seed, none | seed ex/0, Initial/0 | no |
| P-10 | a fresh subject object with the seed's id, written while nothing reads the question, keeps the seed | seed, seed | seed ex/0, seed ex/0 | no |
| P-11 | a change and its undo inside one batch spend the seed | none (final read) | seed ex/0, Initial/0 | no |
| P-12 | a host refresh of the subject keeps the seed | seed | seed ex/0, seed ex/0 | no |
| P-13 | a question read while its own subject was held, and read again after a reset with no subject written | none | seed ex/0, Initial/0 | no |
| P-14 | a question never read while its own subject was held, and read after a reset with no subject written | seed | seed ex/0 | no |
| P-15 | the seed's own subject written again after a reset keeps the seed of a question read before it | seed | seed ex/0, seed ex/0 | no |
| P-16 | a sign-out written after a reset spends the seed of a question read before it | none | seed ex/0, Initial/0 | no |
| P-17 | a subject a registry was built with, never read or written before a reset, spends nothing afterwards | seed, seed | seed ex/0, seed ex/0 | no |
| P-18 | a subject given as a second initial value, never written before a reset, spends nothing afterwards | seed | seed ex/0 | no |
| P-19 | a second initial value naming another subject spends the seed at the first read | none | Initial/0 | no |
| P-20 | a second initial value naming the seed's subject, read and then reset with no subject written | seed, none | seed ex/0, Initial/0 | no |
| P-21 | a seed spent by another subject stays spent through a reset and the seed's own subject returning | none | seed ex/0, Initial/0, Initial/0 | no |
| P-22 | a subject read by the host as another before a reset spends the seed given again after it | none | Initial/0 | no |
| P-23 | a second seed for the same subject, given after the first read, is not read before the next build | the second seed | seed ex/0, seed ex/0 | yes: a grant given after the first read does not rebuild the reading atom, so the read still returns the first seed |
| P-24 | a subject change spends the seed, and a seed given for the new subject after it is not read before the next build | none, none | seed ex/0, Initial/0, Initial/0 | no |
| P-25 | a second seed given after the client answered leaves the answer in place until the next build | the answer announced once, then the answer with no announcement | Deny/1, Deny/1 | no |
| P-26 | a seed given to a registry whose question was already read is not read before the next build | the computed result, then that seed | Initial/0, Initial/0 | yes: the same: the grant arrives after the question was read and no build sees it |
| P-27 | a seed given after the registry's subject went from another to the seed's own is not read before the next build | the computed result, then none | Initial/0, Initial/0 | no |
| P-28 | a question whose atom set never wrote reads the seed of the subject another atom set wrote | seed | seed ex/0 | no |
| P-29 | atom sets holding different subjects in one registry spend each other's seeds | none, none | Initial/0, Initial/0 | no |
| P-30 | a seed read through an atom set that never wrote, then a reset with no subject written | seed, then none | seed ex/0, seed ex/0 | yes: set B's own subject atom is never written, so B's standing never leaves its first state and the read after the reset serves the seed |
| P-31 | a subject change in one registry leaves another registry's seed in place | registry 1 none, registry 2 seed | seed ex/0, seed ex/0, Initial/0, seed ex/0 | no |
| P-32 | a write through a derived copy of the subject atom records the change but does not rebuild the reader | none | seed ex/0, seed ex/0 | yes: the copy's write records the change in the registry's record, but the reading atom subscribes to the original node, which is not rebuilt |
| P-33 | a seed is read while the subject is unknown, and the client's answer is announced once | seed, the answer announced once, the answer with no second announcement | seed ex/0, Deny/1, Deny/1 | no |
| P-34 | a seed is not read again after the client has answered, whatever the subject does | the answer or Initial, never the seed | seed ex/0, Deny/1, Deny/1, Deny/1 | no |
| P-35 | an answer for another subject is neither counted as a re-check nor reported as a mismatch | seed; then no re-check counted, no mismatch reported | seed e1/0, Deny/0 | no |
| P-36 | each registry announces its own first answer once | each registry announces its own first disagreement once | Deny/1, Deny/2, Deny/2 | no |
| P-37 | another subject written after a reset spends the seed of a question read before it | none | seed ex/0, Initial/0 | no |

Four literals were corrected (P-23, P-26, P-30 and P-32, the `yes` rows above), so the first run had five failures: those four rows
and the verdict test.

Choices the matrix left open, fixed once: P-26 and P-27 use the never-answering runtime (so "the computed result" is `Initial`);
P-36's rows are the first answer of each registry, a mismatch with the seed by construction; P-11 reads before the batch as well.

## Observations

Each line is `#index [question/registry key] (record, subject id, seed's subject, answered) -> base output/announced so far / model
output/announced so far`. A line marked "not replayed" is a read after which the reading atom had not been rebuilt (see Limits).

### P-01: a seed is not read once its registry's subject becomes another

- #0 [q] (One x, x, x, false) -> base seed/0 / model seed/0
- #1 [q] (Changed, y, x, false) -> base none (Initial)/0 / model none/0

### P-02: a seed is not read once its subject signs out, and not after a real turn either

- #0 [q] (One x, x, x, false) -> base seed/0 / model seed/0
- #1 [q] (Changed, -, x, false) -> base none (Initial)/0 / model none/0
- #2 [q] (Changed, -, x, false) -> base none (Initial)/0 / model not replayed (no build of the reading atom since the key's previous observation)

### P-03: a seed read while the subject is unknown is spent when another subject arrives

- #0 [q] (None, -, x, false) -> base seed/0 / model seed/0
- #1 [q] (One y, y, x, false) -> base none (Initial)/0 / model none/0

### P-04: a seed spent by another subject does not return when its own subject does

- #0 [q] (One x, x, x, false) -> base seed/0 / model seed/0
- #1 [q] (Changed, y, x, false) -> base none (Initial)/0 / model none/0
- #2 [q] (Changed, x, x, false) -> base none (Initial)/0 / model none/0

### P-05: a registry whose subject is another from the start never reads the seed

- #0 [q] (One y, y, x, false) -> base none (Initial)/0 / model none/0

### P-06: a seed read while the subject is unknown is kept when the seed's own subject arrives

- #0 [q] (None, -, x, false) -> base seed/0 / model seed/0
- #1 [q] (One x, x, x, false) -> base seed/0 / model seed/0

### P-07: a fresh subject object with the seed's id keeps the seed

- #0 [q] (One x, x, x, false) -> base seed/0 / model seed/0
- #1 [q] (One x, x, x, false) -> base seed/0 / model not replayed (no build of the reading atom since the key's previous observation)

### P-08: a subject changed and changed back while nothing reads the question spends the seed

- #0 [q] (One x, x, x, false) -> base seed/0 / model seed/0
- #1 [q] (Changed, x, x, false) -> base none (Initial)/0 / model none/0

### P-09: a sign-out and a return while nothing reads the question spend the seed

- #0 [q] (One x, x, x, false) -> base seed/0 / model seed/0
- #1 [q] (Changed, x, x, false) -> base none (Initial)/0 / model none/0

### P-10: a fresh subject object with the seed's id, written while nothing reads the question, keeps the seed

- #0 [q] (One x, x, x, false) -> base seed/0 / model seed/0
- #1 [q] (One x, x, x, false) -> base seed/0 / model seed/0

### P-11: a change and its undo inside one batch spend the seed

- #0 [q] (One x, x, x, false) -> base seed/0 / model seed/0
- #1 [q] (Changed, x, x, false) -> base none (Initial)/0 / model none/0

### P-12: a host refresh of the subject keeps the seed

- #0 [q] (One x, x, x, false) -> base seed/0 / model seed/0
- #1 [q] (One x, x, x, false) -> base seed/0 / model not replayed (no build of the reading atom since the key's previous observation)

### P-13: a question read while its own subject was held, and read again after a reset with no subject written

- #0 [q] (One x, x, x, false) -> base seed/0 / model seed/0
- #1 [q] (One x, -, x, false) -> base none (Initial)/0 / model seed/0  <-- differs

### P-14: a question never read while its own subject was held, and read after a reset with no subject written

- #0 [q] (One x, -, x, false) -> base seed/0 / model seed/0

### P-15: the seed's own subject written again after a reset keeps the seed of a question read before it

- #0 [q] (One x, x, x, false) -> base seed/0 / model seed/0
- #1 [q] (One x, x, x, false) -> base seed/0 / model seed/0

### P-16: a sign-out written after a reset spends the seed of a question read before it

- #0 [q] (One x, x, x, false) -> base seed/0 / model seed/0
- #1 [q] (Changed, x, x, false) -> base none (Initial)/0 / model none/0

### P-17: a subject a registry was built with, never read or written before a reset, spends nothing afterwards

- #0 [q] (None, -, x, false) -> base seed/0 / model seed/0
- #1 [q] (One x, x, x, false) -> base seed/0 / model seed/0

### P-18: a subject given as a second initial value, never written before a reset, spends nothing afterwards

- #0 [q] (One x, x, x, false) -> base seed/0 / model seed/0

### P-19: a second initial value naming another subject spends the seed at the first read

- #0 [q] (None, y, x, false) -> base none (Initial)/0 / model none/0

### P-20: a second initial value naming the seed's subject, read and then reset with no subject written

- #0 [q] (None, x, x, false) -> base seed/0 / model seed/0
- #1 [q] (None, -, x, false) -> base none (Initial)/0 / model seed/0  <-- differs

### P-21: a seed spent by another subject stays spent through a reset and the seed's own subject returning

- #0 [q] (One x, x, x, false) -> base seed/0 / model seed/0
- #1 [q] (Changed, y, x, false) -> base none (Initial)/0 / model none/0
- #2 [q] (Changed, x, x, false) -> base none (Initial)/0 / model none/0

### P-22: a subject read by the host as another before a reset spends the seed given again after it

- #0 [q] (Changed, x, x, false) -> base none (Initial)/0 / model none/0

### P-23: a second seed for the same subject, given after the first read, is not read before the next build

- #0 [q] (One x, x, x, false) -> base seed/0 / model seed/0
- #1 [q] (One x, x, x, false) -> base seed/0 / model not replayed (no build of the reading atom since the key's previous observation)

### P-24: a subject change spends the seed, and a seed given for the new subject after it is not read before the next build

- #0 [q] (One x, x, x, false) -> base seed/0 / model seed/0
- #1 [q] (Changed, y, x, false) -> base none (Initial)/0 / model none/0
- #2 [q] (Changed, y, y, false) -> base none (Initial)/0 / model not replayed (no build of the reading atom since the key's previous observation)

### P-25: a second seed given after the client answered leaves the answer in place until the next build

- #0 [q] (One x, x, x, true) -> base none (Deny)/1 / model none/1
- #1 [q] (One x, x, x, true) -> base none (Deny)/1 / model not replayed (no build of the reading atom since the key's previous observation)

### P-26: a seed given to a registry whose question was already read is not read before the next build

- #0 [q] (One y, y, -, false) -> base none (Initial)/0 / model none/0
- #1 [q] (One y, y, y, false) -> base none (Initial)/0 / model not replayed (no build of the reading atom since the key's previous observation)

### P-27: a seed given after the registry's subject went from another to the seed's own is not read before the next build

- #0 [q] (One y, y, -, false) -> base none (Initial)/0 / model none/0
- #1 [q] (Changed, x, -, false) -> base none (Initial)/0 / model none/0

### P-28: a question whose atom set never wrote reads the seed of the subject another atom set wrote

- #0 [B] (One x, -, x, false) -> base seed/0 / model seed/0

### P-29: atom sets holding different subjects in one registry spend each other's seeds

- #0 [B] (Changed, y, y, false) -> base none (Initial)/0 / model none/0
- #1 [A] (Changed, x, x, false) -> base none (Initial)/0 / model none/0

### P-30: a seed read through an atom set that never wrote, then a reset with no subject written

- #0 [B] (One x, -, x, false) -> base seed/0 / model seed/0
- #1 [B] (One x, -, x, false) -> base seed/0 / model seed/0

### P-31: a subject change in one registry leaves another registry's seed in place

- #0 [1] (One x, x, x, false) -> base seed/0 / model seed/0
- #1 [2] (One x, x, x, false) -> base seed/0 / model seed/0
- #2 [1] (Changed, y, x, false) -> base none (Initial)/0 / model none/0
- #3 [2] (One x, x, x, false) -> base seed/0 / model seed/0

### P-32: a write through a derived copy of the subject atom records the change but does not rebuild the reader

- #0 [q] (One x, x, x, false) -> base seed/0 / model seed/0
- #1 [q] (Changed, x, x, false) -> base seed/0 / model not replayed (no build of the reading atom since the key's previous observation)

### P-33: a seed is read while the subject is unknown, and the client's answer is announced once

- #0 [q] (None, -, x, false) -> base seed/0 / model seed/0
- #1 [q] (One x, x, x, true) -> base none (Deny)/1 / model none/1
- #2 [q] (One x, x, x, true) -> base none (Deny)/1 / model not replayed (no build of the reading atom since the key's previous observation)

### P-34: a seed is not read again after the client has answered, whatever the subject does

- #0 [q] (None, -, x, false) -> base seed/0 / model seed/0
- #1 [q] (One x, x, x, true) -> base none (Deny)/1 / model none/1
- #2 [q] (One x, x, x, true) -> base none (Deny)/1 / model not replayed (no build of the reading atom since the key's previous observation)
- #3 [q] (Changed, x, x, true) -> base none (Deny)/1 / model none/1

### P-35: an answer for another subject is neither counted as a re-check nor reported as a mismatch

- #0 [q] (None, -, u1, false) -> base seed/0 / model seed/0
- #1 [q] (One u2, u2, u1, true) -> base none (Deny)/0 / model none/0

### P-36: each registry announces its own first answer once

- #0 [1] (One x, x, x, true) -> base none (Deny)/1 / model none/1
- #1 [2] (One x, x, x, true) -> base none (Deny)/2 / model none/2
- #2 [1] (One x, x, x, true) -> base none (Deny)/2 / model none/2

### P-37: another subject written after a reset spends the seed of a question read before it

- #0 [q] (One x, x, x, false) -> base seed/0 / model seed/0
- #1 [q] (Changed, y, x, false) -> base none (Initial)/0 / model none/0

## disagreeing

Verbatim, as the test file asserts it:

- a question read while its own subject was held, and read again after a reset with no subject written #1: (One x, -, x, false) base none/0 model seed/0
- a second initial value naming the seed's subject, read and then reset with no subject written #1: (None, -, x, false) base none/0 model seed/0

P-13 is the forecast's own case: the standing is `Held` (the question was read while its subject was held) and the subject reads
`undefined` after the reset, so the base spends the seed; the model, whose only per-question state is whether the question is spent, sees the record
`One(x)` with the current subject folded in, which does not spend a seed for `x`. P-20 is the same cell reached through two initial
entries: the record is `None`, so the model cannot spend it either.

## collisions

Verbatim:

- (None, -, x, false, false): none/0 at a second initial value naming the seed's subject, read and then reset with no subject written #1 | seed/0 at a seed is not read again after the client has answered, whatever the subject does #0, a seed is read while the subject is unknown, and the client's answer is announced once #0, a seed read while the subject is unknown is kept when the seed's own subject arrives #0, a seed read while the subject is unknown is spent when another subject arrives #0, a subject a registry was built with, never read or written before a reset, spends nothing afterwards #0
- (One x, -, x, false, false): none/0 at a question read while its own subject was held, and read again after a reset with no subject written #1 | seed/0 at a question never read while its own subject was held, and read after a reset with no subject written #0, a question whose atom set never wrote reads the seed of the subject another atom set wrote #0, a seed read through an atom set that never wrote, then a reset with no subject written #0, a seed read through an atom set that never wrote, then a reset with no subject written #1

Each entry is one input tuple `(record, subject id, seed's subject, answered, answered before)` on which the base gave two different
outputs. So no rule whose only per-question state is whether the question is spent (`Open` or `Spent`, which an answer or a subject
spend sets) can reproduce the base, whatever its formula: the base's `Held` (this question was read, in this registry, while its own
subject was held) is a second per-question fact, and it survives a reset, which the record does not see as an event. The tuple's fifth
coordinate is "answered before", not "spent before", and the conclusion holds for the `Open | Spent` rule all the same, because no
colliding observation follows a spend: P-13 #1, P-20 #1 and P-30 #1 follow a read that served the seed (above), and every other
colliding read is the first read of its question.

## Forecast and verdict

Forecast: NOT REDUNDANT, from P-13, P-20 and P-30, with a collision between P-13 and P-14 or P-28.

Found: NOT REDUNDANT, from P-13 and P-20. P-30 does not differ: set B's subject atom is never written, so B's standing never reaches
`Held`, and the base serves the seed after the reset exactly as the model does (the stated "none" was the one cell the forecast
misread; the literal is corrected). The predicted collision is there, `(One x, -, x, false, false)`: P-13 against P-14, P-28 and P-30.
A second collision was not forecast: `(None, -, x, false, false)`, P-20 against first reads while the record is still empty (P-03, P-06, P-17, P-33, P-34).

## Limits

The model is stepped once per test observation that followed a build of the reading atom, not once per build (a subject change
rebuilds it twice); a read that rebuilt nothing since the key's previous read is not replayed. A
disagreement is still sound, because the base's own output at that read differs from the model's; REDUNDANT would hold over this
matrix only, which is why Branch R also needed every existing seed row unedited and a mutation floor. The verdict here is the sound
direction.

### Harness fixes

One, recorded with its reason. The first run replayed every read, and listed four entries in `disagreeing`: P-13, P-20, and two more,
P-26 #1 and P-32 #1. Both extra reads are reads of a question whose reading atom had not been rebuilt since the previous read (a grant
given late does not rebuild it, and a write through a derived copy of the subject atom does not reach it), so the base answered from
its earlier build and took no step, while the model was handed inputs the base never saw. That is the harness comparing a model step
with a base that did not run: a read the test makes wrongly, not a disagreement with the rule. The fix is in the harness, not the
rule: each question counts its builds (the question book's `live` is called once per build), and a read after which the count has not
moved since the key's previous read is recorded as `rebuilt: false` and not replayed. The model, `spendsSeed`'s use in it and the
verdict criterion are unchanged. Effects: `disagreeing` 4 to 2, and the first run's collision on `(Changed, x, x, false, false)`
(P-32's cached read against nine spent reads) disappears with its artefact. P-13 and P-20, which decide the verdict, are the same
before and after. The part (a) rows are unaffected: they pin what the base returned, cached or not.

A second correction of the same kind, made after the review (iteration 1). In P-27 the write of the seed's own subject rebuilt the
reader before the grant arrived, so that build saw no seed, and the grant itself rebuilt nothing. The row passed the seed's subject to
the read that followed, which handed the model a `seededFor` the build never saw. It agreed only because both outputs are "none"; the
row now passes `undefined`, its observation is `(Changed, x, -, false)`, and `disagreeing` and `collisions` are byte-identical. Three
rows (P-24 #2, P-25 #1, P-26 #1) read the previous build's value after a grant that rebuilt nothing; they are not replayed, and their
titles now say only that: the literals pin what the base returns (a read that rebuilds nothing returns the cached value), not the rule
that would act on a build that never runs, so none of the three would fail if `Spent` stopped absorbing.

The count is per question, not per registry, so in the two scenarios that read one question through two registries (P-31, P-36) a
rebuild in the other registry makes a read count as rebuilt; such a read is replayed, as before the fix, and its inputs are unchanged
from the previous read of its key, so no entry follows.

Also worth reading, not a defect: P-32 shows the registry's record saying `Changed` while the base still serves the seed to the
original node's own subject, `x`, because nothing rebuilt the reader. The next build spends it. No seed is served to another subject.

## Rows added

P-37: `x`, read, `reset`, re-grant, `y` written, read. Observed none, like the model: the write's fallback folds the record's
`One(x)` then `y` into `Changed`. It sits beside P-16 (sign-out then `x` after a reset) and closes the matrix's "another subject
written after a reset" corner, which no stated row covered. No stated row was dropped.
