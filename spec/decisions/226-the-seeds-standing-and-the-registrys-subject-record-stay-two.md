# ADR-QD-226 — The seed's standing and the registry's subject record stay two

> **Document Control**
>
> | Property       | Value                                                              |
> | -------------- | ------------------------------------------------------------------ |
> | Document ID    | QADI-ADR-226                                                       |
> | Revision       | 1.5                                                                |
> | Effective Date | 2026-12-02                                                         |
> | Status         | Accepted — re-checks ADR-QD-217(c)                                 |
> | Author         | Qadi Engineering                                                   |
> | Classification | Architecture Decision Record                                       |
> | Change History | 1.5 (2026-12-02): the cross-subject count reads the served seed's own subject, not the id a row types (code review finding WR-02, CCR-QD-506)<br>1.4 (2026-12-02): the scratch's 20 entries are read as two disagreeing, seventeen spends and one announcement (and 19 after the P-27 correction); the cross-subject count is named as asserted by the verdict test (code review findings IN-02 and IN-01, CCR-QD-506)<br>1.3 (2026-12-02): the model's per-question state is described as whether the question is spent (Open or Spent), and the collision conclusion is shown to hold for it (code review finding WR-06, CCR-QD-506)<br>1.2 (2026-12-02): Consequences: the second residual names its condition: read with its seed given while its own subject was held (code review finding WR-05, CCR-QD-506)<br>1.1 (2026-12-02): alternative (iii) names the three rows on the tuple (One x, -, x, false), not four (code review finding WR-04, CCR-QD-506)<br>1.0 (2026-12-02): accepted (ARCH-151, CCR-QD-506)                  |

---

## Context

[ADR-QD-217](./217-a-seed-is-read-only-by-its-own-subject.md) decides whether a seed is still read by two pieces of state. The
first is the per-question **standing** of decision (c), `Unclaimed`, `Held` or `Spent`, which `SeededQuestion.ts`'s `read`
steps on every build of the reading atom. The second is the per-registry **record of the subjects held** that revision 1.3
added (`None`, `One`, `Changed`), written by `SubjectAtom.ts`'s `makeSubjectAtom` at every write and build of the subject
atom and consulted by `read` before the standing's table. Decision (c) was written before the record existed. A review read
the record as covering every subject case the standing covers, which would make the standing's `Held` and `Unclaimed` split
redundant and leave one rule for admitting a seed where there are two state machines.

The review was a reading, and a note in ADR-QD-217 (revision 1.5) had already named a residual the two did not share. So the
question was put to a test, not to another reading. A probe test was written on the unchanged code
(`packages/react/test/SeedRecordAgreement.test.ts`) with its criterion fixed in advance: a reference rule whose only
per-question state is whether the question is spent (`Open` or `Spent`, which an answer or a subject spend sets), built from the
shipped `holdSubject` and `spendsSeed`, replayed
over every scenario of a matrix, with the verdict "redundant" only if it agrees with the shipped reads on every one. Both
outcomes were planned before it ran. The plans for a merge were planned too, and did not run, because the verdict said not to.

Nothing in this decision is a live defect. In none of the 78 observations did a seed reach a defined subject whose id differs
from the seed's own, and the verdict test asserts that count over every observation, so it is a test and not a tally. The
seed's subject there is read from the served seed's own `subjectId`, not from the id a row types for it, so a base that served a
seed to the wrong subject would fail the count even where a row's typed id agreed.

## Decision

**Both stay.** The standing's split between a question that has seen its own subject and one that has not is load-bearing, on
exactly the rows the probe's disagreement list names. No code changes: `SeedStanding.ts`, `SubjectAtom.ts` and `SeededQuestion.ts`
are as they were, and the one thing that changes is that the next reader of ADR-QD-217(c) finds the test that re-checked it.

The two facts are different facts. The record is per registry and learns a subject only when the subject atom is written or
built, so it says what the registry held. The standing is per question and learns a subject only when that question is read, so
it says what this question saw. A `reset` clears the registry's nodes and is not an event the record sees. After one, a question
read while its own subject was held still knows it was, and the record knows nothing the question could be asked about.

## Evidence

The probe is green on the unchanged source (`git diff` of `packages/react/src` against the base is empty): 38 tests, 37
characterisation rows over the matrix and the verdict test. Its verdict is `NOT_REDUNDANT`, from two rows.

**The disagreements, verbatim** (`disagreeing`, as the test file asserts it):

- a question read while its own subject was held, and read again after a reset with no subject written #1: (One x, -, x, false) base none/0 model seed/0
- a second initial value naming the seed's subject, read and then reset with no subject written #1: (None, -, x, false) base none/0 model seed/0

The first is the case the forecast named. The standing is `Held`, because the question was read while its subject was held, and
the subject reads `undefined` after the reset, so the base spends the seed. The model, whose only per-question state is whether the question is spent,
sees the record `One x` with the current subject folded in, which does not spend a seed for `x`. The second reaches the same cell
through two initial entries for the subject atom: the record is `None`, so the model cannot spend it either.

**The collisions, verbatim** (`collisions`: each is one input tuple, `(record, subject id, seed's subject, answered, answered
before)`, on which the base gave two different outputs):

- (None, -, x, false, false): none/0 at a second initial value naming the seed's subject, read and then reset with no subject written #1 | seed/0 at a seed is not read again after the client has answered, whatever the subject does #0, a seed is read while the subject is unknown, and the client's answer is announced once #0, a seed read while the subject is unknown is kept when the seed's own subject arrives #0, a seed read while the subject is unknown is spent when another subject arrives #0, a subject a registry was built with, never read or written before a reset, spends nothing afterwards #0
- (One x, -, x, false, false): none/0 at a question read while its own subject was held, and read again after a reset with no subject written #1 | seed/0 at a question never read while its own subject was held, and read after a reset with no subject written #0, a question whose atom set never wrote reads the seed of the subject another atom set wrote #0, a seed read through an atom set that never wrote, then a reset with no subject written #0, a seed read through an atom set that never wrote, then a reset with no subject written #1

So no rule whose only per-question state is whether the question is spent (`Open` or `Spent`, which an answer or a subject spend
sets) can reproduce the base, whatever its formula. The same tuple is given two different answers by the base, and the only thing
that tells the two apart is the standing's `Held`: this question was read, in this registry, while its own subject was held, and
that fact survives a reset, which the record does not see as an event.

The conclusion covers the merge the other branch planned, an `Open | Spent` rule, and not only a rule keyed on "answered before",
which is the tuple's fifth coordinate. That holds because no colliding observation follows a spend. Each one in the two lists is
either the first read of its question (the first read of its key in the scenario) or the second read of one whose first read the
base answered with the seed, as the observations in `113-PROBE.md` record: P-13 #1, P-20 #1 and P-30 #1 follow a read that served
the seed, and the other colliding reads are first reads. A question that served the seed was never spent, so on every colliding
observation the rule's per-question state is `Open`, and the standing's `Held` is a fact the rule does not keep.

**The harness fix, stated so the verdict does not depend on it.** The first run replayed every read and listed four entries in
`disagreeing`: the two above and two more, at the second read of "a seed given to a registry whose question was already read is
not read before the next build" and of "a write through a derived copy of the subject atom records the change but does not rebuild
the reader". Both extra reads are reads of a question whose reading atom had not been rebuilt since the previous read (a grant
given late does not rebuild it, and a write through a derived copy of the subject atom does not reach it), so the base answered
from its earlier build and took no step, while the model was handed inputs the base never saw. That is the harness comparing a
model step with a base that did not run, not a disagreement with the rule. The fix is in the harness: each question counts its
builds, and a read after which the count has not moved since the key's previous read is recorded as not rebuilt and is not
replayed. The model, `spendsSeed`'s use in it and the verdict criterion are unchanged. `disagreeing` went from 4 to 2, and the
two that remain, the two quoted above, appear in both runs. The verdict is the same before and after the fix, and the rows it
rests on are the two the fix did not touch.

**Four characterisation literals were corrected to the base's observed value**, a recording of what the base returns and not an
amendment of a rule. The stated expectation was a forecast, and the observation differed:

- "a second seed for the same subject, given after the first read, is not read before the next build": stated as the second
  seed, observed the first seed twice, because a grant given after the first read does not rebuild the reading atom, so the read
  still returns the first seed.
- "a seed given to a registry whose question was already read is not read before the next build": stated as the computed result
  and then that seed, observed the computed result twice, for the same reason: the grant arrives after the question was read
  and no build sees it.
- "a seed read through an atom set that never wrote, then a reset with no subject written": stated as the seed and then none,
  observed the seed twice. That atom set's own subject atom is never written, so its standing never leaves its first state and the
  read after the reset serves the seed. This is the one cell the forecast misread, and it is why this row is not a disagreement.
- "a write through a derived copy of the subject atom records the change but does not rebuild the reader": stated as none,
  observed the seed twice, because the copy's write records the change in the registry's record while the reading atom
  subscribes to the original node, which is not rebuilt. The next build spends it, and no seed is served to another subject.

**The verdict test was shown to bite.** With the model's spend line replaced by `false` on a scratch copy of the test file, the
verdict test failed listing 20 entries: the two above, seventeen reads on which the shipped reads spend the seed and the model did
not, and one read on which the model announced a re-check the shipped reads did not ("an answer for another subject is neither
counted as a re-check nor reported as a mismatch"). That run was made before the review's correction of the row "a seed given
after the registry's subject went from another to the seed's own is not read before the next build", which now gives the model the
seed the build saw, none; on the corrected file the same scratch lists 19 entries, sixteen of them such reads. With the
first row's expectation flipped from "none" to "seed", that row failed and nothing else did. Both were reverted.

## Alternatives rejected

- **(i) Merge anyway and accept the behaviour change on the disagreeing rows.** A deepening may not move behaviour. On the first
  disagreeing row, "a question read while its own subject was held, and read again after a reset with no subject written", a
  defined subject was seen and the subject reads `undefined` after a `reset`: the merged rule would serve a seed that
  ADR-QD-217's "never after its own subject leaves" excludes. The second disagreeing row, "a second initial value naming the
  seed's subject, read and then reset with no subject written", would serve one too.
- **(ii) Make the record see a `reset`.** It would need `onNodeAdded` or `onNodeRemoved`, the single public slots that belong to
  the host or to devtools and that ADR-QD-217's note on the registry's node slots already refused to take.
- **(iii) Read a record of one id with an `undefined` subject as a departure.** It would close the first disagreeing row, but it
  fails closed on the rows where the base serves the seed on the same tuple, `(One x, -, x, false)`: "a question never read while its
  own subject was held, and read after a reset with no subject written", "a question whose atom set never wrote reads the seed of
  the subject another atom set wrote", and "a seed read through an atom set that never wrote, then a reset with no subject
  written" (both of its reads). That is a behaviour change with its own owner
  question, and it would not close the second disagreeing row, whose record is `None`.

## Consequences

- No code, no export, no budget, no changeset and no coverage or mutation figure changes. `packages/react/src` is as it was at the
  start of this decision, and the probe is a test that stays.
- The residual of ADR-QD-217's revision 1.5 is restated as two, each pinned by the probe's rows by title:
  - the one both records share: a subject a registry was built with, or given as a second entry for the subject atom, that
    nothing reads or writes before a `reset`, which neither records ("a subject a registry was built with, never read or written
    before a reset, spends nothing afterwards" and "a subject given as a second initial value, never written before a reset, spends
    nothing afterwards");
  - the one only the standing closes: a question read, with its seed given, while its own subject was held, and read again after a
    `reset` with no subject written, has its seed spent, where one never read with its seed given while its own subject was held,
    even one read before the `reset`, still serves it ("a question read while its own subject was held, and read again after a
    reset with no subject written" against "a question never read while its own subject was held, and read after a reset with no
    subject written" and "a seed read through an atom set that never wrote, then a reset with no subject written"). The standing
    reaches `Held` only through a build that saw the seed and its own subject.
- No provider takes either path: a provider gives its registry one entry for the subject, and every provider commit writes it.
- The owner's three answers of 2026-12-02, each "Approve (Recommended)", approved moving the standing's cell rows, its
  once-spent property and the record-before-the-table rows into a merged admission table, and each was conditional on the merge.
  The merge did not happen, so none of the three was used and no existing expectation moved.
- No Effect module is in question, since no code is written. The reserved behaviour and invariant ids this decision would have
  spent for a merge are unused, and the CCR row in `spec/README.md` names each.

---

_Related: [ADR-QD-217](./217-a-seed-is-read-only-by-its-own-subject.md) · [ADR-QD-149](./149-a-seed-is-held-by-its-question.md) · [ADR-QD-039](./039-a-seed-is-not-an-authority.md) · [ADR-QD-195](./195-a-providers-registry-has-one-owner-for-its-lifetime.md) · [ADR-QD-199](./199-a-providers-registry-lifetime-has-a-react-free-owner.md) · [BEH-QD-845](../behaviors/19-hydration.md#beh-qd-845-a-seed-is-spent-when-its-registrys-subject-is-another-or-leaves) · [INV-QD-022](../invariants.md#inv-qd-022-a-hydrated-decision-belongs-to-the-subject-that-hydrates-it-and-is-read-only-by-that-subject) · [CCR-QD-506](../README.md)_
