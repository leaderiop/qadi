# ADR-QD-214 — A deny rule that cannot get an answer refuses

> **Document Control**
>
> | Property       | Value                                          |
> | -------------- | ---------------------------------------------- |
> | Document ID    | QADI-ADR-214                                   |
> | Revision       | 1.5                                            |
> | Effective Date | 2026-11-27                                     |
> | Status         | Accepted — amends ADR-QD-023, ADR-QD-020 and ADR-QD-096; amended 2026-12-02 (ADR-QD-224: the bit is the judgement's tag); amended 2026-12-05 (ADR-QD-238: the wire is version 1) |
> | Author         | Qadi Engineering                               |
> | Classification | Architecture Decision Record                   |
> | Change History | 1.5 (2026-12-05): amendment: the wire is renumbered to version 1 and read alone, every other version refused (ADR-QD-238, CCR-QD-531)<br>1.4 (2026-12-02): amended: LEAF_UNDETERMINED became LEAF_JUDGEMENTS and no arm chooses the mark (ADR-QD-224, CCR-QD-504)<br>1.3 (2026-11-27): its (a) closing sentence, (c) and (g) Not lines and the three Consequences on the old reading, on monotonicity under Not and on composites are amended to name ADR-QD-215 (CCR-QD-494)<br>1.2 (2026-11-27): a composite matcher's inner open answer is recorded as unchanged, the NullOnNonNullableColumn refusal names both renderers, and TraceSchema refuses a marked allowing node (CCR-QD-493)<br>1.1 (2026-11-27): the AccessDenied response body is AccessDeniedPublic and carries no mark; INV-QD-446 and BEH-QD-837 to BEH-QD-839 linked (CCR-QD-493)<br>1.0 (2026-11-27): born (CCR-QD-493)            |

---

## Context

A `Deny` row of a rule table whose condition could not be answered was read as "does not apply", so a
later `Permit` row won. The walk's `step` returned `false` for every condition trace that was not
allowed, and it could not tell "the condition is false" from "the condition could not be answered".
The member example is the whole defect:

```ts
rules([denyWhen(hasRelationship("blocked")), permitWhen(hasRole("member"))], {
  combining: "DenyOverrides",
})
```

Under the default `RelationshipResolverNever` this allowed a member, because the relationship leaf
answered `Unknown` and the row was skipped. `hasActed` and `hasNotActed` with no history wired, a
comparison whose reference is absent and a comparison whose value is not comparable behaved the same
way. [ADR-QD-023](./023-combining-algorithms.md)'s Consequences said "A `Deny` rule denies because it
applied, never because something under it was unavailable", and so did
[the ACL model](../models/09-acl.md). The sentence was false.

Two answers are not in question and stay as they are: a missing attribute and "nothing on file" mean
that a rule does not apply. That is the owner's rule for absence, and this record applies it and does
not reopen it.

## Decision

**(a) The per-outcome table.** A leaf denial is *undetermined* exactly when its outcome is one of
`ReferenceAbsent`, `Incomparable` or `Unknown`. Every other denial is *established*. The table is
`LeafNeeds.ts`'s `LeafOutcome`, all eleven members, each with its reading for a `Deny` row:

| Outcome | Leaf that gives it | Reading | Why |
| ------- | ------------------ | ------- | --- |
| `Held` | every leaf | established | the condition holds, so the row applies as it always did |
| `NotHeld` | the binary leaves (`hasPermission`, `hasRole`, `hasAction`, `hasCustom`) and a comparison | established | a yes or a no; a custom predicate answers a boolean, and its error is a failure, never a verdict |
| `ValueAbsent` | a comparison, `exists` | established | the owner's rule: a missing attribute is an answer, "the rule does not apply" |
| `ReferenceAbsent` | `hasAttribute`, `hasResourceAttribute` | **undetermined** | the value to compare against could not be resolved, so nothing was compared |
| `Incomparable` | `hasAttribute`, `hasResourceAttribute` | **undetermined** | the value is present and has no order against the bound, so the comparison has no answer |
| `Unrelated` | `hasRelationship` | established | a resolver was asked and answered that there is no relationship |
| `Unknown` | `hasRelationship`, `hasActed`, `hasNotActed` | **undetermined** | no resolver or history could confirm either answer, wired or not; `Unknown` is neither wanted answer, so both polarities of an acted leaf deny |
| `Performed` | `hasActed`, `hasNotActed` | established | the history answered |
| `NotPerformed` | `hasActed`, `hasNotActed` | established | the history answered |
| `NoneOnFile` | `hasSignature` | established | the owner's rule: nothing on file is an answer, "the rule does not apply" |
| `NoneMatching` | `hasSignature` | established | signatures are on file and none matches |

A failing lookup is none of these: it stays a failure
([INV-QD-006](../invariants.md#inv-qd-006-failure-is-not-denial)) and fails the table, as it did. A
composite matcher's leaf takes the verdict the leaf already reports, so the mark follows the
composite's own verdict. *Amended by [ADR-QD-215](./215-not-and-a-composite-matcher-keep-an-open-answer-open.md): a composite now carries an inner `ReferenceAbsent` or
`Incomparable` out as its own verdict, so the mark follows what was read inside it; an inner
`ValueAbsent` stays an answer.*

The table is written once, as a closed `Record<LeafOutcome, boolean>` beside `LEAF_VERDICTS`, and
every interpreter reads it: the walk's leaf arms, `explain` and `toPredicate`. A missing outcome is a
compile error, and it is not a `switch`, so `SWITCH_BUDGET` is unchanged. Two statements of one fact
are the defect this library keeps having
([ADR-QD-213](./213-a-closed-union-policy-field-read-in-process-fails-closed.md)), which is why no
interpreter keeps a list of its own.

**(b) Where the mark lives.** `Trace` gains an optional field, `undetermined`, typed `true` and
present only on a denying node. It is omitted when absent, so every established trace is
byte-identical to what it was. `TraceSchema` refuses a decoded allowing node that carries it, at
any depth, so a trace that crossed a boundary cannot hold a mark its readers would read
differently. *Added in Revision 1.2.* It is a field and not a bit inside the walk because it must travel
through `AllOf`, `AnyOf`, `Labeled`, `Obliged` and a nested `Rules`; because `explain` and the
inspector must say "could not be established" without parsing a reason
([INV-QD-040](../invariants.md#inv-qd-040-the-inspector-never-claims-more-than-the-trace-does));
because a value returned privately by every node would allocate on the hottest path; and because a
side table keyed on trace identity cannot work, since the decision copies its root.

**(c) Propagation.** The mark over-approximates Kleene logic over the answers the walk already
evaluates, node by node:

- a leaf is marked by the table in (a);
- `AllOf` denies at its first denying child, unchanged, and is marked if and only if that child is;
- `AnyOf` denies only after every child denied, all of them evaluated, and is marked if and only if
  any child is;
- `Labeled` and `Obliged` copy their child's mark;
- `Not` is marked when its child is: a marked child makes it deny, marked, an established denial makes
  it allow, and an allowed child makes it deny, established. *Amended by [ADR-QD-215](./215-not-and-a-composite-matcher-keep-an-open-answer-open.md): Revisions 1.0 to 1.2
  said `Not` was unchanged and so allowed over a marked child. The exception is gone and the soundness
  property below holds for every node.*
- `Rules` is marked by (d).

Nothing is evaluated past where the walk stops today
([INV-QD-005](../invariants.md#inv-qd-005-short-circuit-preservation),
[INV-QD-017](../invariants.md#inv-qd-017-a-rule-list-stops-at-the-first-rule-that-cannot-be-overridden)):
exact three-valued evaluation would continue past an undetermined `AllOf` child and spend lookups
the walk does not spend. The soundness property is one-way. If Kleene logic over the evaluated
answers says undetermined, the node is marked. The converse is not required, and the difference is
recorded as a consequence below.

**(d) Combining.** An undetermined `Deny` row applies. A row applies when its condition allowed, or
when its condition is a marked denial and the row's evaluated effect (`effectiveEffect`) is `Deny`.

- `DenyOverrides`: the row is decisive and the walk stops there.
- `FirstApplicable`: the row is the first applicable one and the walk stops there.
- `PermitOverrides`: an applying `Permit` row anywhere still wins, so the outcome is unchanged. When
  none applies, the undetermined `Deny` row can be the deciding row, and the reason names it instead
  of "no rule applied".

An undetermined `Permit` row does not apply. The deciding row is still chosen by index after the
rows are walked, one choice shared by the sequential and the concurrent path, so both give identical
traces ([ADR-QD-023](./023-combining-algorithms.md),
[ADR-QD-026](./026-concurrent-evaluation.md)). Its reason reads
`rules[i] could not be established`: it names the row, never a cause, because the library cannot know
whether a port is unwired, down or answering `Unknown`
([INV-QD-029](../invariants.md#inv-qd-029-a-denial-names-only-what-was-consulted)). A refusal carries
neither fields nor obligations, as before.

A `Rules` denial is itself marked when an evaluated undetermined answer could have turned it into an
allow: its deciding row is an undetermined `Deny` row; or no row applied and an evaluated `Permit`
row was undetermined; or a determined `Deny` row decided while an evaluated undetermined `Permit` row
would have overridden or preceded it (any such row under `PermitOverrides`, one at a lower index
under `FirstApplicable`, none under `DenyOverrides`, where a determined `Deny` row is decisive). In
those last two cases the reason text is unchanged and only the mark is added.

**(e) The wire.** `TraceSchema` gains the optional field, so a strict reader of the previous version
(`onExcessProperty: "error"`) would refuse a marked trace as an excess property. A version refusal
names the cause, and [ADR-QD-096](./096-the-sink-wire-is-versioned-and-its-outcome-exclusive.md)'s
rule for the future says a change to the trace needs a new version, so:

- > Amended in CCR-QD-531. `WIRE_VERSION` becomes 3 and `WIRE_VERSIONS` becomes `[2, 3]`. The sink
  > writes version 3 and reads both. A version-2 trace has no mark and decodes as established, and a
  > retained audit row of version 2 is not stranded.

  Amended in CCR-QD-531 (ADR-QD-238): the version this decision named 3 is version 1, the one version
  written and read, and `WIRE_VERSIONS` is `[1]`. The trace's optional `undetermined` mark is part of it,
  and a trace with no mark still reads as established.
- The decode schema reads `version` as `Schema.Literals(WIRE_VERSIONS)` and the encoder writes
  `WIRE_VERSION`. The text before CCR-QD-531 added "so a version-2 record decodes and re-encodes as
  version 3 without the field"; no version-2 record is read now.
- The hydration payload's own version becomes 3 with its own compatibility statement
  ([ADR-QD-078](./078-a-seed-is-its-own-type-and-the-payload-is-versioned.md)): a payload carries a
  trace only when the disclosure allows it.
- The `AccessDenied` class schema
  ([ADR-QD-072](./072-schema-taggederror-for-accessdenied-and-undischargedobligation.md)) carries the
  field through the shared `TraceSchema`. The `@qadi/http` response body is `AccessDeniedPublic`
  (`ENFORCEMENT_ERROR_WIRE.AccessDenied`), which carries no trace, so no response body carries the
  mark and it never reaches an HTTP caller. *Amended in Revision 1.1: Revision 1.0 said the response
  body takes the field through `TraceSchema`, which it does not.*
- `@qadi/audit`'s `archiveVersion` does not move: it is the bundle's own format version, not the
  version of its entries' wire.
- Version 3 carries only this field. ADR-QD-096's commitment that the next version omits the
  decision's duplicated fields stays deferred, and is amended to say so: doing both in one step
  would double the blast radius of a fail-closed fix for no reason that fix has.

**(f) `explain` and the readers.** The mark is read where a trace is read, never from the reason
text. `explain` takes no subject and no trace, so its static rendering cannot carry the mark;
`renderExplanation` gains one sentence for a table with a `Deny` row, saying that a `Deny` row whose
condition cannot be established applies, because a rendering that stated the old combining rule
would describe a policy the evaluator no longer runs
([INV-QD-031](../invariants.md#inv-qd-031-a-rendered-explanation-denotes-exactly-one-policy)). The
aligned tree carries the mark through its node's trace, the inspector's node gains an additive
`InspectNode.undetermined` (its status stays closed and an undetermined denial is still a denial),
`renderTrace` shows it, and `diffTraces` gains an `UndeterminedChanged` difference, because a change
of mark alone, with the verdict and the reason the same, would otherwise diff as nothing and the
What-If table would hide it. `TraceKey` is not a reader: it addresses a node by path and reads none
of these.

**(g) `toPredicate`.** The compiled predicate agrees with `evaluate`
([INV-QD-018](../invariants.md#inv-qd-018-a-predicate-admits-exactly-the-rows-the-evaluator-allows)),
so it carries the same mark. One pass answers, for every node, a pair `Judged { holds, cannot }`
built only from the `Predicate` tags that exist: `holds` is the formula that admits the row, and
`cannot` the formula that is true where the evaluator would mark it undetermined.

- A leaf whose answer is known at translation time is a constant pair; an undetermined one is
  `{ holds: False, cannot: True }`. Encoding it as a `False` constant alone would flip to `True`
  under negation and re-open the hole in SQL, which is why `cannot` is a separate formula.
- A column leaf is its comparison for `holds`. Its `cannot` is empty for equality, inequality and
  membership, and for `gte` and `lt` is true where the cell is present and satisfies neither bound,
  guarded by a presence test so that a missing key, which is an answer, is not read as undetermined.
- `Not` reads both formulas: `{ holds: and([negate(holds), negate(cannot)]), cannot }`, so a negated
  undetermined child stays undetermined. *Amended by [ADR-QD-215](./215-not-and-a-composite-matcher-keep-an-open-answer-open.md): Revisions 1.0 to 1.2 read only `holds` and
  gave `cannot` as `False`, so a negated undetermined child was established-true, as
  [ADR-QD-020](./020-decision-history-port.md) kept it.*
- `AllOf`, `AnyOf` and `Rules` build their pairs by the rules in (c) and (d), over the same
  decisive-row logic, and the translation is the root's `holds`.

It is carried exactly for every shape a spike drew: 1500 generated policies of ten rows each held
the in-process agreement with 0 mismatches; PGlite and `node:sqlite` agreed with `@qadi/predicate-sql`
on 800 compile-and-query checks, 0 refused and 0 mismatched; Prisma over SQLite agreed with
`@qadi/predicate-prisma` on 594 checks with 0 mismatches. The check is not vacuous: dropping the
per-column `cannot` term gave 49 mismatches and dropping the presence guard gave 17. No new
`Predicate` tag is added, because a new tag breaks both renderers' exhaustive matches.

One shape is refused and not carried. A query that asks whether a column declared `NOT NULL` is
present, for a reference that resolved absent, renders a test of the column against `NULL`, and the
shared guard in `RenderablePredicate.ts` refuses it as `PredicateNotRenderable` with reason
`NullOnNonNullableColumn`: Prisma, and `@qadi/predicate-sql` when its caller declares the column not
nullable (6 of 300 sampled Prisma policies, under an under-declared `NOT NULL` column). *Amended in
Revision 1.2: Revision 1.1 named only Prisma.* It is a typed refusal that names the
cause, never a divergence, and the translator's inputs are not widened to take a column's
nullability. The tags `compileTree` already refuses (`hasRelationship`, `hasSignature`, `hasCustom`,
`obliged`, and a resource-scoped history leaf) stay refused.

**(h) `Simplify.ts`.** No rewrite in it changes the mark, so it gains no source change.
[INV-QD-024](../invariants.md#inv-qd-024-simplification-changes-the-tree-and-nothing-a-caller-can-observe)
is restated over the pair (allowed, undetermined): for every environment `evaluate(simplify(p))` and
`evaluate(p)` agree on `allowed` and on the root's mark, pinned by a property whose generators draw
undetermined answers.

## Alternatives rejected

- **A mark held inside the walk, with the wire unchanged.** It leaves `explain`, the inspector and
  every audit record unable to tell the two denials apart, and the gap between them is the point.
- **"Anything that is not `Held` or `NotHeld` is undetermined."** It sweeps in `ValueAbsent` and
  `NoneOnFile`, which the owner's rule makes answers.
- **Exact Kleene evaluation.** It continues past an undetermined `AllOf` child and spends port
  calls the walk does not spend today, and `toPredicate` could no longer promise to ask no port the
  evaluator would not ([INV-QD-017](../invariants.md#inv-qd-017-a-rule-list-stops-at-the-first-rule-that-cannot-be-overridden)).
  It is deferred.
- **First-denial provenance alone for `Rules`.** Marking a `Rules` denial only when its deciding row
  is undetermined under-approximates a nested table whose `Permit` row was undetermined, and re-opens
  the fail-open one level down.
- **A new `Predicate` tag for "undetermined".** It breaks both renderers' exhaustive matches, and
  the pair above needs no new tag.
- **Dropping the decision's duplicated fields in the same wire step.** It is unrelated to this fix and
  forces operators to re-encode retained audit rows.
- **`effect`'s `Arbitrary.schema` for the generators.** It covers every policy tag but is not a
  `fast-check` arbitrary and draws no port answers, which is what the agreement property needs; the
  existing `policyArbitrary` is extended to draw them.

## Consequences

- **A policy that was allowed because a `Deny` row's condition was undetermined is now refused.** This
  is breaking. The old reading is restored by answering the question: wire the port so it says what is
  meant. *Amended by [ADR-QD-215](./215-not-and-a-composite-matcher-keep-an-open-answer-open.md): Revisions 1.0 to 1.2 advised a `permitWhen` over `not(...)`, which now
  refuses, and `hasNotActed` refuses under `Unknown` too, so no policy spelling restores the reading.*
- **The change is monotone under `Not`.** *Retracted by [ADR-QD-215](./215-not-and-a-composite-matcher-keep-an-open-answer-open.md): Revisions 1.0 to 1.2 said it was not
  monotone, because `not(rules([denyWhen(U), permitWhen(P)]))` allowed once the table refused and
  `not` inverted that.* `Not` now keeps a marked child marked, so the new walk never allows more than
  the walk before this record, for every policy, `Not` included, and
  [ADR-QD-020](./020-decision-history-port.md)'s `not(undetermined)` is replaced. The newsroom shape,
  `denyWhen(not(hasActed(...)))`, keeps refusing.
- **A `null` cell is undetermined on `gte` and `lt`, and a missing key is not.** A resource whose
  `level` is `null` has no order against the bound and reads `Incomparable`, so a `Deny` row on
  `level >= 3` refuses; a resource with no `level` key reads `ValueAbsent` and the row does not apply.
  The SQL renderers agree, because their null guards map a SQL `NULL` to the `null` the reference
  reads.
- **The mark is order-dependent under `AllOf`.** An `AllOf` that stops at an undetermined child is
  marked, where a later child that would have settled it false is never evaluated. It refuses more,
  in the safe direction, and spends no extra lookup.
- **`denyWhen(hasSignature(...))` with no signature store wired reads `NoneOnFile` and does not
  apply.** That follows from the owner's rule for "nothing on file" and is stated, not hidden.
- **A composite matcher carries an inner open answer out.** *Replaced by [ADR-QD-215](./215-not-and-a-composite-matcher-keep-an-open-answer-open.md): Revisions 1.2 and
  before said `fieldMatch`, `someMatch`, `everyMatch` and `size` answered for themselves and read an
  inner absent reference or incomparable value as "does not hold", so a `Deny` row over one was
  established and did not apply.* An inner `ReferenceAbsent` or `Incomparable` is now the composite's
  verdict and a `Deny` row over one refuses; an inner `ValueAbsent` stays "does not apply".
  `toPredicate` reads a subject-side composite the same way and does not translate a resource-side one.
- **Under `PermitOverrides` the reason can name an undetermined row while a determined `Deny` row also
  applies.** The outcome is the same refusal; the deciding row is the first by index.
- `SWITCH_BUDGET`, `UNTRACED_BUDGET` and the other budgets are unchanged: the table is a `Record`, the
  walk's functions keep their forms, and no `Predicate` tag is added.
- The invariant that an undetermined `Deny` row refuses in every reader
  ([INV-QD-446](../invariants.md#inv-qd-446-a-deny-row-whose-condition-cannot-be-established-refuses-in-every-reader)),
  and the three behaviours for the combining rule, the `explain` rendering and the `toPredicate`
  agreement
  ([BEH-QD-837](../behaviors/15-rules.md#beh-qd-837-a-deny-row-whose-condition-cannot-be-established-applies),
  [BEH-QD-838](../behaviors/18-explanation.md#beh-qd-838-the-explanation-and-the-inspector-show-a-deny-row-that-cannot-be-established)
  and
  [BEH-QD-839](../behaviors/31-predicate-compilation.md#beh-qd-839-topredicate-and-the-renderers-agree-with-evaluate-on-a-deny-row-that-cannot-be-established)),
  are added by CCR-QD-493.

## Amendment (2026-12-02, ADR-QD-224, CCR-QD-504)

**The bit is the judgement's tag.** `LEAF_UNDETERMINED`, the per-outcome `boolean` table this decision wrote beside `LEAF_VERDICTS`, became `LEAF_JUDGEMENTS`: one prebuilt judgement per outcome whose tag is `Undetermined` exactly for `ReferenceAbsent`, `Incomparable` and `Unknown`, decided by the outcome's type. No leaf arm chooses whether to mark, because a leaf's denial is built only from its judgement (`LEAF_TRACE`), and `denyFor` is gone. The owner rule above, that `ValueAbsent` and `NoneOnFile` stay "the rule does not apply", is unchanged. See [ADR-QD-224](./224-a-leafs-judgement-is-stated-once-for-both-interpreters.md).

---

_Related: [ADR-QD-020](./020-decision-history-port.md) · [ADR-QD-215](./215-not-and-a-composite-matcher-keep-an-open-answer-open.md) · [ADR-QD-023](./023-combining-algorithms.md) · [ADR-QD-026](./026-concurrent-evaluation.md) · [ADR-QD-051](./051-a-span-says-what-was-asked.md) · [ADR-QD-072](./072-schema-taggederror-for-accessdenied-and-undischargedobligation.md) · [ADR-QD-078](./078-a-seed-is-its-own-type-and-the-payload-is-versioned.md) · [ADR-QD-096](./096-the-sink-wire-is-versioned-and-its-outcome-exclusive.md) · [ADR-QD-151](./151-the-sink-wire-version-is-stated-once.md) · [ADR-QD-213](./213-a-closed-union-policy-field-read-in-process-fails-closed.md) · [CCR-QD-493](../README.md) · [INV-QD-005](../invariants.md#inv-qd-005-short-circuit-preservation) · [INV-QD-006](../invariants.md#inv-qd-006-failure-is-not-denial) · [INV-QD-017](../invariants.md#inv-qd-017-a-rule-list-stops-at-the-first-rule-that-cannot-be-overridden) · [INV-QD-018](../invariants.md#inv-qd-018-a-predicate-admits-exactly-the-rows-the-evaluator-allows) · [INV-QD-024](../invariants.md#inv-qd-024-simplification-changes-the-tree-and-nothing-a-caller-can-observe) · [INV-QD-029](../invariants.md#inv-qd-029-a-denial-names-only-what-was-consulted) · [INV-QD-031](../invariants.md#inv-qd-031-a-rendered-explanation-denotes-exactly-one-policy) · [INV-QD-047](../invariants.md#inv-qd-047-a-compiled-sql-fragment-admits-exactly-the-rows-the-predicate-admits)_
