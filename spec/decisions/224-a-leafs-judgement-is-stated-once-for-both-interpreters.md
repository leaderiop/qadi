# ADR-QD-224 — A leaf's judgement is stated once for both interpreters

> **Document Control**
>
> | Property       | Value                                                              |
> | -------------- | ------------------------------------------------------------------ |
> | Document ID    | QADI-ADR-224                                                       |
> | Revision       | 1.2                                                                |
> | Effective Date | 2026-12-02                                                         |
> | Status         | Accepted — amends ADR-QD-163, ADR-QD-167, ADR-QD-210, ADR-QD-214 and ADR-QD-215 |
> | Author         | Qadi Engineering                                                   |
> | Classification | Architecture Decision Record                                       |
> | Change History | 1.2 (2026-12-02): a dated note: HasResourceAttribute's column fold is outside the one judgement step in toPredicate (code review finding IN-04, CCR-QD-504)<br>1.1 (2026-12-02): the close's mutation, coverage, surface and bench (CCR-QD-504)<br>1.0 (2026-12-02): accepted (ARCH-149, CCR-QD-504)                  |

---

## Context

Each leaf's answer became an outcome in one row ([ADR-QD-167](./167-each-leafs-answer-becomes-a-verdict-in-one-row.md)), but
whether that outcome was *established* or *open* was read a second time by each interpreter. The table `LEAF_UNDETERMINED`
([ADR-QD-214](./214-a-deny-rule-that-cannot-get-an-answer-refuses.md)) held a `boolean` per outcome, and a boolean cannot
narrow a type, so every caller had to remember to consult it: the walk through `denyFor`, which chose between `deny` and
`denyMarked`, and `toPredicate` through `answered`. Four leaf arms (`HasPermission`, `HasRole`, `HasAction`, `HasCustom`) built
their denial with plain `deny`, and were right only because their rows can answer `Held | NotHeld` alone. `toPredicate`'s three
constant plans folded `isHeld(…)` to a boolean the same way. Nothing stopped the next arm from calling `deny` over an outcome
that can be `Unknown`, and nothing stopped a translator from folding an open answer to an established `False`: an arm could
drop the mark [ADR-QD-214](./214-a-deny-rule-that-cannot-get-an-answer-refuses.md) relies on and still compile.

There was **no live defect**. Every decision, sentence, mark, predicate, span, metric and error was right at the phase base, and
a golden written there (`LeafJudgement.characterisation.test.ts`, green before any source changed) pins that. The cost was
that a new leaf, or an edit to one arm, could break the mark with every test green.

## Decision

1. **The home is `LeafNeeds.ts`; there is no new file.** The judgement is pure: it maps what a leaf's row reads to a closed
   answer, and `LeafNeeds.ts` already holds the rows ([ADR-QD-167](./167-each-leafs-answer-becomes-a-verdict-in-one-row.md))
   and the undetermined table. `PortAccess.ts` is not edited: `readLeaf` stays the one read and keeps its span, so each arm
   keeps two steps, the read (an Effect with a span) and the judgement (pure).
2. **Every row answers a closed judgement, `Held`, `Refused` or `Undetermined`, carrying its outcome, and the kind is decided
   by the outcome's type.** `LeafJudgement<O>` is distributive over the outcome. `UndeterminedOutcome` is
   `OpenVerdict | "Unknown"`, where `OpenVerdict = "ReferenceAbsent" | "Incomparable"` is declared in `Compare.ts` because
   `Compare.ts` cannot import `LeafNeeds.ts` ([ADR-QD-215](./215-not-and-a-composite-matcher-keep-an-open-answer-open.md)).
   So `LeafJudgement<BinaryOutcome>` has no `Undetermined` member: a binary leaf cannot be marked, and an open one cannot be
   read as established, by construction.
3. **A port failure, a missing resource id and an absence are not judgements.** They keep their error channel, and the absence
   check stays separate and first, before any read or judgement
   ([ADR-QD-163](./163-what-a-leaf-needs-from-the-request-is-stated-once.md) decision 2,
   [INV-QD-006](../invariants.md#inv-qd-006-failure-is-not-denial)). The judgement step takes no `supplied`.
4. **Judgements are module-load constants, read through `judgementOf`.** `LEAF_UNDETERMINED` is replaced by `LEAF_JUDGEMENTS`,
   one prebuilt judgement per `LeafOutcome`, typed `{ readonly [O in LeafOutcome]: LeafJudgement<O> }`, so a row whose tag
   disagrees with the type-level classification is TS2322 and an outcome added to `LeafOutcome` is TS2741 until it says which
   kind it is. A row computes its outcome as before and `judgementOf<O>(o: O): LeafJudgement<O>` indexes the table, so an
   evaluation allocates nothing for a judgement ([ADR-QD-167](./167-each-leafs-answer-becomes-a-verdict-in-one-row.md): "rows
   allocate nothing"). The generic accessor typechecks with no `as` through the indexed access of the mapped type, so the
   direct-index fallback the plan allowed was not needed; the tracer's evidence records the check. `VERDICT_UNDETERMINED`
   keeps its name, its values and its one reader (`Matcher.ts`'s composite arms), and its annotation is now literal-typed by
   `OpenVerdict`, so the value-level table and the type-level union cannot disagree.
5. **The walk translates a judgement with `LEAF_TRACE` and `leafTrace`,** a table indexed by the judgement's own tag
   (AGENTS.md §5a's third dispatch form: a table indexed by a tag its own code wrote). `Held` gives an allowing trace,
   `Refused` an `EstablishedDenial` and `Undetermined` a `MarkedDenial`, so an `Undetermined` entry that builds an unmarked
   trace is TS2322. The sentence is chosen from the outcome through per-leaf records (`ACTED_DENIAL`, `PERMISSION_DENIAL`,
   `ROLE_DENIAL`, `ACTION_DENIAL`, `RELATIONSHIP_DENIAL`, `CUSTOM_DENIAL`, `SIGNATURE_DENIAL`), each total over the arm's denying
   outcomes, byte for byte as before.
6. **`toPredicate` folds with `LEAF_JUDGED` and `judged`,** the same shape: `Held` gives `established(TRUE)`, `Refused` gives
   `established(FALSE)`, and `Undetermined` gives `UNDETERMINED`, typed `{ holds: False; cannot: True }`, so folding an open
   answer to an established `False` is TS2322. The constant plans carry the judgement and stop folding `isHeld(…)` to a
   boolean. The column arm is not a leaf answer (a symbolic per-row formula, [ADR-QD-091](./091-comparison-semantics-have-one-owner.md))
   and is untouched.
7. **`deny`, `denyMarked` and `denyOver` take only composite tags, and `denyFor` is gone,** so a leaf's denial is built only by
   `LEAF_TRACE`. There is deliberately no shared unrestricted leaf-denial builder: any function that took a leaf tag and
   returned a denial would be a second place that chooses the mark.
8. **The leaf matrix is tested once.** Against the judgement step: every leaf tag and every answer its row takes, one literal
   row each, and one judgement per outcome. Against the interpreters: the translations once per judgement kind, not once per
   leaf. And the golden `LeafJudgement.characterisation.test.ts`, written on the phase base and reading only `evaluate`,
   `toPredicate`, `evaluatePredicate` and `P.not`, holds every end-to-end value: decision, policy tag, reason, mark and the
   leaf's fold and its negation's. The owner's two answers, asked once because each changes what an existing characterisation
   or RED-era test holds:

   > **OA-1, 2026-12-02:** "Move them (Recommended)". `LeafVerdict.test.ts`, [ADR-QD-167](./167-each-leafs-answer-becomes-a-verdict-in-one-row.md)'s
   > base characterisation, is retired: its 15 tests' cells moved into the golden with the same literal expectations, one for one,
   > and the file was deleted after a mapping check (63 cells and 96 strings, none missing).

   > **OA-2, 2026-12-02:** "Change the form (Recommended)". The rows answer a judgement, so the `LEAF_VERDICTS` and
   > `LEAF_UNDETERMINED` describes and the two `LeafNeeds.tst.ts` row-type pins expect a judgement wrapping the same outcome
   > they expected bare. One table, not a second table of wrapped rows beside the first.

   Every moved cell keeps its expected outcome; only its form changed.
9. **Nothing standing moves.** `evaluateNode` stays the budgeted switch with its case order, `judgeMatcher` and `resolveRef`
   are untouched, `evaluateAllOf`, `evaluateAnyOf` and `evaluateRules` stay `Effect.fnUntraced`, the port reads in
   `PortAccess.ts` stay `Effect.fn`, and `SWITCH_BUDGET` and `UNTRACED_BUDGET` are unchanged
   ([ADR-QD-163](./163-what-a-leaf-needs-from-the-request-is-stated-once.md) decision 5,
   [ADR-QD-073](./073-the-fnuntraced-exception-is-measured.md), which is not edited).
10. **A bench gate was fixed before any timing,** because a leaf arm moved and ADR-QD-163's Consequences require a re-measure
    before that happens. Its rule, the base's own spread and its result are added as Rev 1.1 with the close's mutation and
    coverage numbers.

## Alternatives rejected

- **A new module for the judgement** (`LeafJudgement.ts`). [ADR-QD-167](./167-each-leafs-answer-becomes-a-verdict-in-one-row.md)
  rejected a sibling module and the judgement is those two tables (rows and the undetermined table) stated as one.
- **Homing the step in `PortAccess.ts` as a combined `readJudged` Effect.** Four of the ten leaf tags read no port, and
  `toPredicate` judges `HasRole`, `HasPermission` and `HasAction` while it plans, outside any Effect, so a second synchronous
  entry would state the judgement twice, and the meaning of an answer would sit in the module whose header says each
  interpreter keeps what to do with it.
- **A boolean bit beside the outcome** (`{ outcome, undetermined: boolean }`). A boolean field narrows nothing: it is the
  defect moved into a record.
- **The bare outcome literal with a type-level partition and no tag.** Each translator would dispatch on eleven outcomes
  instead of three kinds, and the kind would still be re-derived per arm.
- **A judgement built per call.** It allocates on every leaf of every evaluation, against the "rows allocate nothing" rule; the
  constants are built once at load.
- **Folding a failure into a judgement** (a fourth `Failed` member). It would turn a failure into a value that a translator
  could fold as a denial, the defect [INV-QD-006](../invariants.md#inv-qd-006-failure-is-not-denial) exists against.
- **A `Match.value` or `switch` dispatch in the translators.** `Match.value` is rebuilt per call on a per-leaf path, a hoisted
  `Match.type` cannot close over the arm's per-call fields and sentence, and a `switch` needs a `SWITCH_BUDGET` row where the
  tag-indexed table needs none.
- **Keeping `denyFor` with a narrower type.** It is still a function a leaf arm calls and then chooses around.
- **A shared unrestricted leaf-denial builder.** See decision 7: it would be the place the mark is chosen again.
- **Keeping `LEAF_UNDETERMINED` beside `LEAF_JUDGEMENTS`.** No source reader would be left, so it would be a second statement
  read only by tests.
- **Asserting the matrix through each interpreter.** That is the per-interpreter matrix this phase retires: two copies of one
  table, each able to drift from the other.
- **Publishing the judgement and retiring `isHeld`.** A Breaking minor for no caller: `Remedies.ts` asks only whether a fixture
  row meets the leaf, and the undetermined bit has no meaning for a remedy.
- **A house-style rule counting `deny(` calls in leaf arms.** The type does it for free, and a text rule could not tell a leaf
  arm from a composite one.

## Effect modules checked

The installed `effect` was read for a module that does each of these before code was written.

| Module | Name | Verdict |
| ------ | ---- | ------- |
| `effect/Match` | `type`, `tagsExhaustive`, `value` | Not used for the leaf translators. The composite dispatch stays as it was; the leaf translators are tables indexed by the judgement's tag, because their arms close over per-call state and run once per leaf (AGENTS.md §5a). |
| `effect/Data` | `TaggedEnum`, `taggedEnum` | Not used. A tagged enum builds an object per value, so a judgement would allocate on every leaf; the eleven constants are built once at load and typed by the mapped table. |
| `effect/Predicate` | `isTagged`, refinements | Not used. The one refinement a translator needs is `isDenial`, a type predicate over the judgement's own tag, narrowing a generic `J`. |

No module states "a closed answer whose kind is a function of its outcome's type": the table and the accessor are the whole
of it, and nothing replaces them.

## Consequences

**What a caller observes is unchanged.** No decision, sentence, mark, predicate, span, metric or error moves, and no export is
added or removed: `LeafJudgement`, `UndeterminedOutcome`, `LEAF_JUDGEMENTS` and `judgementOf` stay package-private
([ADR-QD-099](./099-entry-points-are-a-closed-list.md)), `isHeld` stays public with its signature, and `LeafOutcome` keeps its
member set. `index.ts`, `spec/overview.md` and `test/surface.test.ts` are untouched, and the change is a `@qadi/core` patch.

**A new leaf must say which kind each of its outcomes is.** It adds its row's judgement type and its sentence record, and a
leaf arm that drops the mark does not compile. Six scratch edits, each failing `pnpm typecheck` with the diagnostic quoted in the
phase evidence, show it: a leaf arm calling `deny` (TS2345 against the composite tags), `LEAF_TRACE.Undetermined` returning
a refused trace and `LEAF_JUDGED.Undetermined` returning `established(FALSE)` (TS2322 each), an open outcome written `Refused` and
a refused one written `Undetermined` in `LEAF_JUDGEMENTS` (TS2322 each), and `LEAF_TRACE.Refused` carrying a mark (TS2322).
Seven positive type pins in `LeafNeeds.tst.ts` hold the kind of each outcome family, and no negative pin was added, so
`NOT_CALLABLE_PIN_BUDGET` is unchanged.

**What the records now say.** [ADR-QD-167](./167-each-leafs-answer-becomes-a-verdict-in-one-row.md),
[ADR-QD-210](./210-the-signature-answer-goes-into-the-one-verdict-row.md),
[ADR-QD-214](./214-a-deny-rule-that-cannot-get-an-answer-refuses.md) and
[ADR-QD-215](./215-not-and-a-composite-matcher-keep-an-open-answer-open.md) each carry a dated amendment section and a
revision; ADR-QD-073 and ADR-QD-077 are not edited.

### The close

`SWITCH_BUDGET` and `UNTRACED_BUDGET` are unchanged: `evaluateNode` is still the one budgeted `switch` of the walk and the port reads are
still `Effect.fn`, so the judgement tables add no dispatch the budgets would count.

**Mutation** (`stryker.config.mjs`, the five files mutated together, exit 0, overall 98.34 at the base and 98.36 at the close). No file
fell, so no static credit was claimed and no `s` applies: the scorer's compare passed on the raw scores. `Walk.ts`'s 15 open mutants are
the same 15 mutants as at the base, keyed by mutator, replacement and mutated text, and no mutant is open on a line the phase added.

| File | Base | Close | Credited | `s` |
| ---- | ---- | ----- | -------- | --- |
| `Walk.ts` | 95.73 | 95.83 | none | none |
| `Predicate.ts` | 100 | 100 | none | none |
| `LeafNeeds.ts` | 100 | 100 | none | none |
| `PortAccess.ts` | 100 | 100 | none | none |
| `Compare.ts` | 100 | 100 | none | none |

**Coverage** (`packages/core`, 98 files, 4048 tests at the close; 3994 at the base). A file passes when each measure's uncovered count is
at most the base's, which is how the close is judged: the 18 covered branches that left `Walk.ts` for `LeafNeeds.ts` shrank its
denominator, so its percentage fell from 97.82 to 97.5 while the same three branches stay uncovered, the `??` fallbacks that no test can
reach (a denied trace always carries a `reason`, and `absenceOf` rules an absent resource out). The core total's floor of 95 holds on all
four measures.

| File | Lines base / close | Branches base / close |
| ---- | ------------------ | --------------------- |
| `Walk.ts` | 100 / 100 | 97.82 (135 of 138) / 97.5 (117 of 120) |
| `Predicate.ts` | 100 / 100 | 100 / 100 |
| `LeafNeeds.ts` | 100 / 100 | 100 / 100 |
| `PortAccess.ts` | 100 / 100 | 100 / 100 |
| `Compare.ts` | 100 / 100 | 100 / 100 |
| core total | 99.9 / 99.9 | 98.69 / 98.68 |

**Surface**, after `pnpm build`, from `node scripts/surface-diff.mjs compare`:

```text
surface-diff: equal, 954 exports over 10 entries
```

**Bench** (`packages/core/bench/Evaluate.bench.ts`, `evaluate :: <workload>`): per workload the median of three per-run minima, three
interleaved rounds, one bench alone on the host, the head as the candidate and the base made by applying the reverse patch
`git diff HEAD fbfd6b9c -- packages/core/src` (sha256 `83ecc16f65e0ab23335c6a0c8414079a5511b19799e8f6162fd85c9a36c5faa6`). The band is the
larger of 10% and the base arm's spread; a workload is slower only beyond it. The gate, the rounds, the workload set and the runner were
fixed before the first timing and not changed after it.

| Workload | Base (ns) | Candidate (ns) | Delta | Band | Verdict |
| -------- | --------- | -------------- | ----- | ---- | ------- |
| leaf-heavy, matchers reference action and resource | 10417 | 11000 | 5.6% | 10.0% | ok |
| leaf-heavy, matchers reference neither | 10459 | 11042 | 5.6% | 10.0% | ok |
| scoped-heavy, resource-scoped port leaves, id present | 72334 | 79292 | 9.6% | 10.0% | ok |
| scoped-heavy, Any-scoped port leaves | 61333 | 65375 | 6.6% | 10.0% | ok |
| custom-heavy, HasCustom leaves | 44833 | 47792 | 6.6% | 10.0% | ok |
| acted-heavy, both polarities, Resource and Any | 63084 | 68208 | 8.1% | 10.0% | ok |
| translate, an attribute miss and 4 Any-scoped acted leaves | 41500 | 43500 | 4.8% | 10.0% | ok |
| attribute-hit, HasAttribute leaves the subject carries | 15541 | 16542 | 6.4% | 10.0% | ok |

Over all 44 workloads none is slower and the geomean of the per-workload minima is +4.80%; the worst is the scoped-heavy id-present row
at +9.6%, 0.4 points inside its band. Every required workload is a few percent slower in the candidate, which the band absorbs by
rule and this record does not hide: the A/A base run on the unchanged tree showed noise of up to 8.2% on a single workload. The gate line:

```text
# gate: pass
```

The re-measure [ADR-QD-163](./163-what-a-leaf-needs-from-the-request-is-stated-once.md)'s Consequences asks of a change to the leaf arms is
this bench; ADR-QD-163 carries the amendment that says so.

> **Note (2026-12-02, code review, finding IN-04).** Decisions 5 and 6 and the Context say both interpreters translate one judgement
> step, and that no leaf can drop the mark. That holds for every leaf in `evaluate` and for nine of the ten in `toPredicate`. The
> tenth, `HasResourceAttribute`, is the column arm decision 6 leaves untouched: `toPredicate` folds it through `columnJudged`
> (`Predicate.ts`), a per-row formula that mirrors `Compare.ts`'s verdicts and neither reads `judgementOf` nor goes through
> `LEAF_JUDGED`. The compiler therefore does not hold that fold in step with `evaluate`; the golden rows
> `HasResourceAttribute/ReferenceAbsent`, `/Incomparable` and `/ValueAbsent` in `LeafJudgement.characterisation.test.ts` do. The
> decision is unchanged; this records the exception its wording left implicit.

## Related

- [ADR-QD-020](./020-decision-history-port.md), kept
- [ADR-QD-073](./073-the-fnuntraced-exception-is-measured.md), kept
- [ADR-QD-163](./163-what-a-leaf-needs-from-the-request-is-stated-once.md), amended (its re-measure clause is answered by the close's bench; decisions 2 and 5 stand)
- [ADR-QD-167](./167-each-leafs-answer-becomes-a-verdict-in-one-row.md), amended
- [ADR-QD-210](./210-the-signature-answer-goes-into-the-one-verdict-row.md), amended
- [ADR-QD-214](./214-a-deny-rule-that-cannot-get-an-answer-refuses.md), amended
- [ADR-QD-215](./215-not-and-a-composite-matcher-keep-an-open-answer-open.md), amended
- [BEH-QD-606](../behaviors/05-evaluator.md#beh-qd-606-every-leafs-answer-becomes-a-verdict-in-one-row)
- [BEH-QD-607](../behaviors/12-history.md#beh-qd-607-both-acted-polarities-read-one-verdict-row-and-unknown-denies-both)
- [BEH-QD-608](../behaviors/16-predicates.md#beh-qd-608-topredicate-folds-a-leaf-by-asking-its-verdict-row-whether-it-holds)
- [BEH-QD-609](../behaviors/06-services.md#beh-qd-609-a-denials-sentence-is-chosen-by-its-rows-denial-kind)
- [BEH-QD-610](../behaviors/04-matchers.md#beh-qd-610-an-attribute-leafs-verdict-is-its-matchers-verdict-read-through-its-row)
- [BEH-QD-837](../behaviors/15-rules.md#beh-qd-837-a-deny-row-whose-condition-cannot-be-established-applies)
- [BEH-QD-839](../behaviors/31-predicate-compilation.md#beh-qd-839-topredicate-and-the-renderers-agree-with-evaluate-on-a-deny-row-that-cannot-be-established)
- [INV-QD-006](../invariants.md#inv-qd-006-failure-is-not-denial)
- [INV-QD-353](../invariants.md#inv-qd-353-each-leafs-answer-becomes-a-verdict-in-exactly-one-row-which-both-interpreters-read)
- [INV-QD-354](../invariants.md#inv-qd-354-an-acted-unknown-denies-both-polarities-stated-once)
- [INV-QD-446](../invariants.md#inv-qd-446-a-deny-row-whose-condition-cannot-be-established-refuses-in-every-reader)
- BEH-QD-858 to BEH-QD-862 and INV-QD-455 to INV-QD-456, as the behaviour and invariant documents assign them
- CCR-QD-504 (`spec/README.md`)
