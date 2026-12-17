# 06 — Services and Layers

> **Document Control**
>
> | Property       | Value                                          |
> | -------------- | ---------------------------------------------- |
> | Document ID    | QADI-BEH-06                                    |
> | Revision       | 1.36                                            |
> | Effective Date | 2026-10-05                                     |
> | Status         | Effective                                      |
> | Author         | Qadi Engineering                               |
> | Classification | Functional Specification                       |
> | Change History | 1.36 (2026-12-09): BEH-QD-501 to BEH-QD-503: the shadowing is `none` or `sealed`, and the sealed environment also shadows the metric registry, the tracer and the log level (INV-QD-497, ADR-QD-248, CCR-QD-567)<br>1.35 (2026-12-07): BEH-QD-310: PortReply gains After(duration, reply), a scripted reply delayed through Effect.sleep (DVEXP-04, ADR-QD-246, CCR-QD-558)<br>1.34 (2026-12-02): BEH-QD-609 restated for the leaf judgement (ARCH-149, CCR-QD-504)<br>1.33 (2026-11-30): BEH-QD-835 new: a fixture judgement asks its port with the members it read and builds no leaf copy; BEH-QD-821's listing restated (ARCH-146, ADR-QD-212, CCR-QD-491)<br>1.32 (2026-11-29): BEH-QD-827 new: a scoped read or judgement whose leaf's name is not a string fails with a MissingResourceId without relation; BEH-QD-410's note, BEH-QD-716, BEH-QD-717 and BEH-QD-824 restated for the keyed read and the name stated once (ARCH-145, ADR-QD-211, CCR-QD-490)<br>1.31 (2026-11-28): BEH-QD-821 to BEH-QD-825 new; BEH-QD-410, BEH-QD-716 and BEH-QD-717 restated in place for the outcome judgements and the signature row (ARCH-144, ADR-QD-210, CCR-QD-489)<br>1.30 (2026-11-29): BEH-QD-847: a bigint too long for the limit is refused by its size before its decimal text is written, in the walk and in the question key's encoder (ADR-QD-221, CCR-QD-501)<br>1.29 (2026-11-29): BEH-QD-847: a Set or Map whose size is not the number of members its iterator yields is refused Unkeyable, the question key's fast path handing it to the walk (ADR-QD-221, CCR-QD-501)<br>1.28 (2026-11-29): BEH-QD-847: the question key's fast path answers only where the walk would key the same value to the same text, and the key succeeds only when its text fits, so a container whose claimed length or size is over the bound may be refused (code review, ADR-QD-221, CCR-QD-501)<br>1.27 (2026-11-29): BEH-QD-847: a key name is not written before the budget has room for its own length, an array length is coerced by ToNumber so a bigint is Unreadable, a Date is refused when its own getTime or toISOString disagrees with its intrinsic time, and a changing own-key listing is named a residual (ADR-QD-221, CCR-QD-501)<br>1.26 (2026-11-29): BEH-QD-847: a key name is counted with its escapes, own keys are listed once, an array length is taken as ToLength takes it, arrays and objects close without copying their children, a Set or Map nest costs O(PORT_KEY_BOUND x its depth) as ADR-QD-221 measures, the no-abort requirement names its residuals, and a Date whose time is not a number is refused (code review, ADR-QD-221, CCR-QD-501)<br>1.25 (2026-11-29): BEH-QD-409, BEH-QD-410 and BEH-QD-440 hold within PORT_KEY_BOUND and name requestKey and the TooLarge refusal; BEH-QD-847 added: a port request key over its bound refuses in time proportional to the bound (ADR-QD-221, CCR-QD-501)<br>1.24 (2026-11-23): BEH-QD-716's Pinned-by list names the rows that pin each guarded field's refusal (code review, CCR-QD-468)<br>1.23 (2026-11-23): BEH-QD-410 and BEH-QD-716: the absent member is stated as unreadable or refused by its schema, and an unreadable site keeps the acted leaf's event (code review iteration 2 IN-02, ADR-QD-189, CCR-QD-468)<br>1.22 (2026-11-23): BEH-QD-410 and BEH-QD-716: the refusal covers the list of rows, which is read through readRows (code review iteration 2 WR-01, ADR-QD-189, CCR-QD-468)<br>1.21 (2026-11-23): BEH-QD-410 and BEH-QD-716: the absent member and the cause stated for a value the key admits (code review WR-02, ADR-QD-189, CCR-QD-468)<br>1.20 (2026-11-23): BEH-QD-410, BEH-QD-716 and BEH-QD-717: a row, a site subject or a site resource that throws is a typed refusal, through one guarded read (code review WR-01, ADR-QD-189, CCR-QD-468)<br>1.19 (2026-11-23): BEH-QD-717: one check, requireResourceId, that a resource-scoped request has its id, called by readScoped and both judgements (code review WR-03, ADR-QD-189, CCR-QD-468)<br>1.18 (2026-11-23): BEH-QD-716 and BEH-QD-717: the fixture judgements and their one lookup; BEH-QD-410 names the history fixture and the judgements as consumers of the key and notes that the refusal is total (ARCH-123, ADR-QD-189, CCR-QD-468)<br>1.17 (2026-11-22): BEH-QD-681: the one rule covers every value a caller's code threw and every `Cause.pretty` call, and names its exceptions (code review IN-02, ADR-QD-182, CCR-QD-461)<br>1.16 (2026-11-22): BEH-QD-681 and BEH-QD-682: one total rule for a caught value or a cause, and the conversions stated as total; the custom predicate defect through causeMessage (ADR-QD-182, CCR-QD-461)<br>1.15 (2026-11-18): BEH-QD-609 (ARCH-101, CCR-QD-445)<br>1.14 (2026-11-18): BEH-QD-604 added: attributeResolverFromRecord answers undefined for a name its table does not own (ARCH-100, CCR-QD-444)<br>1.13 (2026-11-12): BEH-QD-501..503: one evaluation environment that states its shadowing (ARCH-81, ADR-QD-146, CCR-QD-424)<br>1.12 (2026-11-12): EvaluationServices is declared in EvaluationServices.ts (ARCH-80, CCR-QD-423)<br>1.11 (2026-11-11): the PortDescription listing gains asks and its request and asks type parameters (ARCH-70, ADR-QD-134, CCR-QD-412)<br>1.10 (2026-11-11): BEH-QD-409's key law reads over a derived port's wire question; BEH-QD-440 (a derived port states no key and no defect) and BEH-QD-441 (a port's question and span question name every member) (ARCH-69, CCR-QD-411)<br>1.9 (2026-11-10): BEH-QD-409 (a request key agrees with Equal over its domain) and BEH-QD-410 (a request the key refuses fails closed); BEH-QD-310's replyTable requirement matches by key text and fails a refused request with the port's typed error (ARCH-65, CCR-QD-407)<br>1.8 (2026-10-05): BEH-QD-043's listing gains `CustomPredicateNone` and `SignatureHistoryNone`, which it had omitted since both ports shipped, and states that each port's default is derived from its description's `none`; BEH-QD-308 (every port has the standard wrapper set), BEH-QD-309 (an environment names only what it overrides) and BEH-QD-310 (a port can be scripted) added (ADR-QD-094, CCR-QD-177)<br>1.7 (2026-10-05): BEH-QD-045's reason table is built from the matcher's `Verdict` — an `Eq` or `Dominates` against an unresolved reference reads "has no reference value to compare against" (only `Neq` did), and a value the matcher cannot compare reads "is not a value this matcher can compare" (ADR-QD-091, CCR-QD-173)<br>1.6 (2026-09-19): BEH-QD-044 gained a normative "Trust model" paragraph — `CurrentSubject`'s provenance and what the evaluator does and does not re-verify had no single stated answer anywhere in `spec/` (WD-05)<br>1.5 (2026-09-07): BEH-QD-045's denial reads corrected — "no relationship resolver is wired" claimed a fact only true of `RelationshipResolverNever`, when a wired resolver may answer `"Unknown"` too; the sentence no longer names wiring as the cause (issue 45, CCR-QD-114)<br>1.4 (2026-09-06): BEH-QD-042's table brought current — `CustomPredicate`, `SignatureHistory` and `DecisionSink` had been wired since ADR-QD-055/CCR-QD-087/ADR-QD-044 without ever reaching this table; "the six services, five required" corrected to nine and seven, matching `EvaluationServices` in `Evaluate.ts`. The website's `services-resolvers.md` had already said nine/seven and linked here for "the full service list", landing readers on a table that contradicted the page that sent them (CCR-QD-103)<br>1.3 (2026-08-23): `RelationshipResolver` is three-valued, for the sentence rather than the verdict; BEH-QD-045 added (ADR-QD-040, INV-QD-029, CCR-QD-055)<br>1.2 (2026-07-26): The sixth service, `DecisionCache`; the optionality that hid it recorded (CCR-QD-034)<br>1.0 (2026-07-25): Initial release (CCR-QD-001) |

---

## BEH-QD-041: Service declaration form

> **See:** [ADR-QD-010](../decisions/010-context-service-and-layers.md)

```ts
export class AttributeResolver extends Context.Service<
  AttributeResolver,
  AttributeResolverShape
>()("qadi/AttributeResolver") {}
```

```
REQUIREMENT: Services MUST be declared with `Context.Service<Self, Shape>()("ns/Id")`.
             `Effect.Service`, `Context.Tag` and `Context.GenericTag` MUST NOT
             be used.
```

```
REQUIREMENT: Layers MUST be exported top-level constants, not static members.
```

Note that `use` requires its callback to **return an Effect**, so it is a
one-step method accessor. The identity form `static current = X.use((x) => x)`
typechecks only when the Shape is itself an `Effect`, which ours are not.

## BEH-QD-042: The nine services, seven of them required

| Service | Tag | Purpose |
| ------- | --- | ------- |
| `CurrentSubject` | `qadi/CurrentSubject` | The subject being authorized |
| `AttributeResolver` | `qadi/AttributeResolver` | Attributes not already on the subject |
| `RelationshipResolver` | `qadi/RelationshipResolver` | ReBAC graph questions |
| `DecisionHistory` | `qadi/DecisionHistory` | What this subject has already done |
| `EvaluationId` | `qadi/EvaluationId` | Correlating identifier |
| `CustomPredicate` | `qadi/CustomPredicate` | A named, registered escape hatch for logic the built-in matchers cannot express |
| `SignatureHistory` | `qadi/SignatureHistory` | Electronic-signature lookups for `hasSignature` |
| `DecisionCache` | `qadi/DecisionCache` | **Optional.** What has already been asked, within a scope the caller chooses |
| `DecisionSink` | `qadi/DecisionSink` | **Optional.** Where a decision is forwarded for observation, once made |

`EvaluationServices` (`EvaluationServices.ts`) is the union of the seven required
services; `DecisionCache` and `DecisionSink` are read through
`Effect.serviceOption` instead, precisely so an application that never wires
one is unaffected (`INV-QD-025`, `INV-QD-035`). `DecisionHistory` arrived with
E5, `CustomPredicate` and `SignatureHistory` considerably later — each is a
**port**, not a store: the record (or the registry, or the signature history)
lives in the caller's system and Qadi never writes to it
([ADR-QD-020](../decisions/020-decision-history-port.md)).

```
REQUIREMENT: `DecisionCache` MUST NOT be a member of `EvaluationServices`, and MUST
             be read through `Effect.serviceOption`, so an application that never
             provides it is unaffected.
```

That optionality is why it is the sixth service and not the sixth *required* one — and
why it went unlisted here for two commits. It is the one service that does not appear
in the type every other service appears in, so nothing about adding it forced this
table to change ([ADR-QD-031](../decisions/031-decision-cache.md)).

*This heading said "four" until CCR-QD-025 and "five" until CCR-QD-034, while
[05 — Evaluator](./05-evaluator.md) had listed five since E5 shipped. Two behaviour
documents disagreeing about how many services exist is the kind of drift a normative
set cannot carry, and the first time it had propagated into §1 of the traceability
matrix. Twice is a pattern, not an oversight, and it is the reason
`scripts/check-api-surface.mjs`, step 13 of the merge gate, now exists — though note what that gate does and does not cover: it checks that
`spec/overview.md` names every **export**, and `DecisionCache` being missing from
**this** table is a different miss that the gate would not have caught.*

## BEH-QD-043: Defaults fail closed

> **Invariant:** [INV-QD-007](../invariants.md#inv-qd-007-defaults-fail-closed)

```ts
export const AttributeResolverNone: Layer.Layer<AttributeResolver>;       // answers undefined
export const RelationshipResolverNever: Layer.Layer<RelationshipResolver>; // answers "Unknown"
export const DecisionHistoryUnknown: Layer.Layer<DecisionHistory>;        // answers "Unknown"
export const CustomPredicateNone: Layer.Layer<CustomPredicate>;           // answers false
export const SignatureHistoryNone: Layer.Layer<SignatureHistory>;         // answers [] (frozen)
export const CurrentSubjectAnonymous: Layer.Layer<CurrentSubject>;
export const EvaluationIdLive: Layer.Layer<EvaluationId>;
```

The five port defaults are each derived from the port's description —
`AttributeResolverNone = nonePort(attributeResolverPort)` — whose `none` field is the
only statement of the name and the answer; `@qadi/devtools`' replay reads the same
field for a request its capture never saw
([ADR-QD-094](../decisions/094-a-port-is-described-once.md)).

```
REQUIREMENT: Every default layer MUST fail closed. An unwired relationship
             resolver MUST deny; an unwired subject MUST hold nothing. A default
             that grants would turn a wiring omission into a silent breach.
```

`DecisionHistoryUnknown` is the hardest case in that list and the reason that port
is three-valued. A boolean has a **polarity**: whichever way an unwired default
answers, it grants under one of `hasActed`/`hasNotActed`. `"Unknown"` denies under
both, which is what makes "fail closed" achievable at all here
([INV-QD-014](../invariants.md#inv-qd-014-an-unwired-history-port-denies-both-polarities)).

`RelationshipResolverNever` is three-valued too, and for a different reason —
worth separating, because the shapes are identical and the arguments are not:

```ts
export type ActedResult = "Acted" | "NotActed" | "Unknown";
export type RelatedResult = "Related" | "Unrelated" | "Unknown";
```

`hasRelationship` has no negative counterpart, so `false` was always fail-closed
and safety was never at stake. What a boolean could not do was tell the
*evaluator* which of two answers it held, so an unwired resolver denied by
describing a graph that had never been connected. Its third value buys the
sentence, not the verdict
([BEH-QD-045](#beh-qd-045-a-denials-reason-names-only-what-was-consulted), [ADR-QD-040](../decisions/040-an-unwired-port-names-its-absence.md)).

```
REQUIREMENT: `RelationshipResolverNever` MUST answer `"Unknown"`, and
             `relationshipResolverFromEdges` MUST answer `"Unrelated"` for an
             edge it does not hold. A static edge list is the store, and knows.
```

## BEH-QD-604: `attributeResolverFromRecord` answers undefined for a name its table does not own

> **Invariant:** [INV-QD-007](../invariants.md#inv-qd-007-defaults-fail-closed), [INV-QD-352](../invariants.md#inv-qd-352-an-inherited-member-reads-as-absent)
> **See:** [ADR-QD-166](../decisions/166-one-module-owns-the-value-a-leaf-compares.md)

`attributeResolverFromRecord` is the fixture builder the docs call "useful for tests and fixed configuration", and it
feeds `PORT_FIXTURES`. It reads its table through `Operand.ts`, so a name the table does not own is absent, an
inherited member included. Before ARCH-100 `hasAttribute("constructor", neq(literal("x")))` allowed under
`attributeResolverFromRecord({ dept: "eng" })` and denied under `AttributeResolverNone`.

```
REQUIREMENT: `attributeResolverFromRecord`'s `resolve` MUST answer `undefined` for a name
             the table does not own, `constructor`, `toString` and `__proto__` included.
```

## BEH-QD-045: A denial's reason names only what was consulted

> **Invariant:** [INV-QD-029](../invariants.md#inv-qd-029-a-denial-names-only-what-was-consulted)
> **See:** [ADR-QD-040](../decisions/040-an-unwired-port-names-its-absence.md)

```
REQUIREMENT: A denial's reason MUST NOT assert a fact about a store that was not
             consulted. A relationship denial reached only because the port
             answered `"Unknown"` MUST NOT assert that no resolver is wired —
             a wired resolver may answer `"Unknown"` too, and the port gives
             the evaluator no way to tell the two apart.
```

| Situation | Denial reads |
| --------- | ------------ |
| a wired relationship store holds no such edge | `subject 'u1' has no 'owner' relation to 'doc-1'` |
| the port answers `"Unknown"` (unwired, or a wired resolver with no answer for this relation) | `no relationship resolver could confirm the 'owner' relation to 'doc-1'` |
| a non-`Neq` attribute is present and compares wrong (`NotHeld`), or a composite matcher does not hold | `subject attribute 'level' did not match` |
| a `Neq` attribute is present and equals the excluded value (`NotHeld`) | `subject attribute 'homeTenant' matched an excluded value` |
| an attribute is absent or unresolved (`ValueAbsent`) | `subject attribute 'level' has no value` |
| an `Eq`, `Neq` or `Dominates` reference resolves to nothing (`ReferenceAbsent`) | `subject attribute 'tenant' has no reference value to compare against` |
| the value is not one the matcher can compare — `Infinity` or `"5"` under `gte(3)`, a non-label under `dominates`, a non-array under `someMatch` (`Incomparable`) | `resource attribute 'level' is not a value this matcher can compare` |

The rows are read from `judgeMatcher`'s `Verdict`
([BEH-QD-305](./04-matchers.md#beh-qd-305-comparison-semantics-have-one-owner)),
so which operand was absent, or whether the value was comparable at all, is
what the comparison itself reported rather than a second guess made afterwards.

> **Corrected (CCR-QD-173).** The unresolved-reference row named `Neq` alone,
> because the reason was re-derived after the fact from the boolean
> `evaluateMatcher` returned, and only for `Neq`. So `eq(subject("missing"))`
> against a present attribute, and `dominates(resource("label"))` against an
> absent label, read "did not match" — a comparison that never ran, which is
> what this behavior forbids. And `gte(3)` against `Infinity` or `"5"` read
> "did not match" too: true, but it hid that the value was not comparable at
> all.

> **Corrected.** `Neq` denies exactly when the value **matches** the excluded
> reference, so the general "did not match" row was backwards for it — it
> claimed the opposite of what happened rather than merely withholding a
> diagnosis, the way the absent-attribute case does. `attributeReason` now
> takes the matcher and gives `Neq`'s resolved-and-compared denial its own row.

> **Corrected (CCR-QD-114).** The second row read "no relationship resolver is
> wired, so no 'owner' relation to 'doc-1' can be confirmed" — a claim that was
> only ever true under `RelationshipResolverNever`, and this table's own
> heading conflates that default with any resolver answering `"Unknown"`.
> `RelationshipResolver.ts`'s own `RelatedResult` doc already said a *wired*
> resolver may answer `"Unknown"` too — a graph store with no namespace for a
> given relation, say — so a resolver that **is** wired and named could reach
> this exact arm and get told nothing was wired. That is precisely what
> INV-QD-029 forbids: a denial asserting a fact about a store the evaluator
> never actually checked. The sentence no longer claims a wiring state it
> cannot verify; it says only what every "Unknown" answer has in common — that
> nothing confirmed the relation.

Both relationship rows **deny**, and so do all five attribute rows. Nothing here
changes a verdict — [BEH-QD-043](#beh-qd-043-defaults-fail-closed) and
[INV-QD-007](../invariants.md#inv-qd-007-defaults-fail-closed) are untouched —
which is exactly why it needs stating: no assertion about a verdict can observe
whether this holds.

The first row's sentence used to cover the second, and that was a claim about the
contents of a graph nobody had connected. It reaches an `AccessDenied` handler
([BEH-QD-054](./07-enforcement.md)), a `renderTrace` line
([BEH-QD-144](./18-explanation.md)) and a `Can` fallback
([BEH-QD-072](./09-react.md)). Worse, the unwired state is the one every ReBAC
integration begins in, so it was the first sentence most readers ever saw.

The attribute rows are milder and belong here for the same reason. `did not
match` is *true* of an unresolved attribute — every matcher fails `undefined` —
so nothing was false; the diagnosis was withheld, and `AttributeResolverNone`
produces that case exclusively.

```
REQUIREMENT: The reason MUST NOT contain a resolved attribute's value.
```

The attribute's *name* is already disclosed; its contents are the subject's data,
and a reason travels to logs and into error handlers. "has no value" is chosen
over "is not set" with the same care: an attribute present on the record holding
`undefined` reaches that branch too, and the shorter claim about the record's
shape has not been checked.

## BEH-QD-609: A denial's sentence is chosen by its row's denial kind

> **Invariant:** [INV-QD-029](../invariants.md#inv-qd-029-a-denial-names-only-what-was-consulted)
> **See:** [ADR-QD-167](../decisions/167-each-leafs-answer-becomes-a-verdict-in-one-row.md), [ADR-QD-040](../decisions/040-an-unwired-port-names-its-absence.md)

```
REQUIREMENT: A denial's sentence MUST follow the outcome kind its row returned: `Unrelated` and
             `Unknown`, no signature on file and none matching, and the performed and
             not-performed acted answers MUST each keep their own sentence. An `Unknown`'s
             sentence MUST NOT claim that no resolver or port is wired.
```

The walk holds a table of sentences per outcome kind, read by the outcome, so a sentence cannot be attached to the wrong
answer; every sentence is byte-identical to the one before ARCH-101. This is BEH-QD-045's rule (a denial names only what
was consulted) applied to the row's kinds. Pinned by `LeafJudgement.characterisation.test.ts`, which asserts the exact
reason for each.

> **Note (2026-12-02, CCR-QD-504).** The sentence is chosen from the judgement's outcome through one record per leaf, each
> total over the arm's denying outcomes (BEH-QD-859); the sentences are byte-identical to the ones above. The retired
> `LeafVerdict.test.ts` is replaced by the golden.

## BEH-QD-044: Request scoping

```ts
export const currentSubjectLayer: (subject: AuthSubject) => Layer.Layer<CurrentSubject>;
```

Named `currentSubjectLayer` rather than exposed as a static `of`, because
`Context.Service` already defines `of` as the service constructor.

**Trust model.** `CurrentSubject` is a trusted input, not a claim Qadi
verifies. Everything the evaluator reads off `AuthSubject` — `id`, `roles`,
`permissions`, `attributes` — is taken as already authenticated by whoever
built the layer; the evaluator answers "does this subject, as described, pass
this policy," never "is this really who it says it is." Establishing identity
— checking a password, validating a session cookie, verifying a token's
signature — is outside this library's competence entirely, and nothing in
`CurrentSubject.ts` or `Evaluate.ts` re-checks it. A caller that wires
`currentSubjectLayer(userFromUnverifiedCookie)` is vouching for that subject
exactly as if it had called `currentSubjectLayer` with a value it trusts; the
one thing Qadi does for an untrusted or absent identity is fail closed if
nothing is provided at all ([`CurrentSubjectAnonymous`](#beh-qd-043-defaults-fail-closed)
holds nothing, so every policy denies), not detect that the provided subject
was never actually verified. This was previously implicit — spread across
`CurrentSubject.ts`'s "Build this per request" comment, ADR-QD-032's aside
about a long-lived runtime holding one subject, and ADR-QD-058's capture-side
scoping — with no single normative statement of it (WD-05).

## BEH-QD-308: Every port has the standard wrapper set

> **Invariant:** [INV-QD-095](../invariants.md#inv-qd-095-every-port-is-described-once-and-every-derived-layer-agrees-with-its-description)

```ts
export const attributeResolverRetrying:  (schedule) => (layer) => Layer<AttributeResolver>;
export const attributeResolverBounded:   (permits: number) => (layer) => Layer<AttributeResolver, InvalidBoundedPermits>;
export const attributeResolverTimingOut: (duration: Duration.Input) => (layer) => Layer<AttributeResolver>;
// …and the same three for relationshipResolver, customPredicate, decisionHistory, signatureHistory
```

Each wrapper is derived from its port's description (`PortDerivation.ts`), so the
fifteen are one rule applied five times rather than fifteen hand-written bodies — two
of which had drifted (only one of three retrying wrappers annotated its attempts, and
two ports had no deadline at all).

```
REQUIREMENT: Each of the five ports MUST export `…Retrying`, `…Bounded` and
             `…TimingOut`.

REQUIREMENT: A retrying wrapper MUST annotate `qadi.attempts` on the caller's
             current span with the number of times the port was actually invoked
             (1 when the first attempt succeeds), whichever way the retried call
             settles, and MUST count each failed attempt in
             `qadi_port_retries_total` under the port's name. It MUST surface the
             port's own error once the schedule is exhausted.

REQUIREMENT: A bounded wrapper MUST run no more than `permits` calls at once, and
             MUST reject a permit count that is not a positive integer at
             construction with `InvalidBoundedPermits` rather than build a layer
             that deadlocks.

REQUIREMENT: A timing-out wrapper MUST fail a call that does not settle within
             its deadline with the port's own typed error — its cause an `Error`
             reading "<port>.<method> did not settle within the configured
             deadline" — and MUST count it in `qadi_port_timeouts_total`. A call
             that settles in time MUST pass through unchanged.

REQUIREMENT: Each wrapper MUST name itself around the implementation it wraps
             ("<inner> (retrying)", "(bounded N)", "(timing out)"), reading "?"
             for an unnamed inner ([BEH-QD-196](./25-inspection.md)).
```

## BEH-QD-309: An environment names only what it overrides

> **Invariant:** [INV-QD-007](../invariants.md#inv-qd-007-defaults-fail-closed)

```ts
export const portsLayer: (overrides?: PortOverrides) => Layer.Layer<PortServices>;
export type PortOverrides = { readonly [K in PortName]?: Layer.Layer</* K's service */> | undefined };
```

```
REQUIREMENT: `portsLayer(overrides)` MUST place each override in its own port's
             slot and every other port at its fail-closed default (BEH-QD-043).
             An `undefined` override MUST mean the default. The order in which
             overrides are written MUST NOT change the result.

REQUIREMENT: An override MUST provide the service of the slot it names; a layer
             for another port in that slot MUST be a compile error.
```

Merging a layer *after* `EvaluationServicesNone` used to override one port only
when the override came last; written first, the default silently won and every
policy reaching that port denied. A slot per port removes the order. A host wires
`portsLayer({ AttributeResolver: directory, DecisionHistory: auditLog })` and the
ports it does not use need no mention.

```typescript
import { attributeResolverFromRecord, EvaluationIdLive, portsLayer } from "@qadi/core";
import * as Layer from "effect/Layer";

// Every other port sits at its fail-closed default.
const services = Layer.merge(
  portsLayer({ AttributeResolver: attributeResolverFromRecord({ clearance: 5 }) }),
  EvaluationIdLive,
);
```

## BEH-QD-310: A port can be scripted

> **Invariant:** [INV-QD-095](../invariants.md#inv-qd-095-every-port-is-described-once-and-every-derived-layer-agrees-with-its-description)

```ts
export const scriptedPort: (port, script: (...request) => PortReply<A> | undefined, name?) => PortDouble;
export const recordingPort: (port, layer, observe?: (request, exit) => void) => PortDouble;
export const replyTable: (port, entries: ReadonlyArray<readonly [request, PortReply<A>]>) => PortScript;
export type PortReply<A> = Answer(value) | Fail(cause) | Die(defect) | Throw(error) | After(duration, reply);
```

```
REQUIREMENT: `scriptedPort` MUST, per request, answer the scripted value, fail
             with the port's own error built by its description's `failure` from
             the request and the scripted cause, die with the scripted defect, or
             throw the scripted error synchronously from the method body; a
             request the script leaves `undefined` MUST answer the description's
             fail-closed `none` answer. It MUST log every request, in order, as
             the port method's parameters.

REQUIREMENT: `After(duration, reply)` MUST give its `reply`, an `Answer`, `Fail`
             or `Die`, once `duration` has passed on the clock, through
             `Effect.sleep`, so a test clock drives it and no live clock is read;
             the type MUST refuse a `Throw` or another `After` as that reply
             (ADR-QD-246, DVEXP-04).

REQUIREMENT: `recordingPort` MUST pass every exit of the port it wraps through
             unchanged — a recording observes a failure without absorbing it —
             and MUST report each settled exit to `observe`.

REQUIREMENT: `replyTable` MUST match a request by the text of the description's
             `key`, so two requests the capture/replay key treats as one share a
             reply. A request whose key is refused MUST fail with the port's own
             typed error and MUST NOT be answered from the table; an entry whose
             key is refused MUST be left out of it (BEH-QD-410).
```

```typescript
import {
  PortReply,
  attributeResolverPort,
  makeSubjectId,
  replyTable,
  scriptedPort,
} from "@qadi/core";

// One subject's store is down; every other request answers the default.
const flaky = scriptedPort(attributeResolverPort, (subjectId) =>
  subjectId === "bob" ? PortReply.fail("store down") : undefined,
);

// A table keyed exactly as a capture keys it: alice's clearance is 5,
// anything else is the fail-closed default.
const table = scriptedPort(
  attributeResolverPort,
  replyTable(attributeResolverPort, [[[makeSubjectId("alice"), "clearance"], PortReply.answer(5)]]),
);

// `flaky.calls` and `table.calls` list every request, in order.
export { flaky, table };
```

## BEH-QD-409: A request key agrees with Equal over its domain

> **Invariant:** [INV-QD-280](../invariants.md#inv-qd-280-a-request-key-is-equals-text)

```ts
export interface PortDescription<N, Self, Shape, Args, A, E, P = Args, Span = …, Asks = LeafRequests<P>> {
  readonly key: (args: Args) => Result.Result<string, KeyRefusal>;
  // The request each policy leaf puts to this port, as far as a read site supplies it (BEH-QD-446).
  readonly asks: Asks;
  // …
}
```

```
REQUIREMENT: For every port, two requests whose keys are within `PORT_KEY_BOUND`
             (262,144 UTF-16 code units) MUST share a key exactly when every
             argument is `Equal.equals` (an absent field and an `undefined` one
             alike), over the key's domain: `undefined`, `null`, booleans,
             numbers (`-0` as `0`, `NaN` as itself), strings, bigints, `Date`,
             `RegExp`, arrays, plain and null-prototype objects, `Set` and `Map`.
             A subclass of `Date`, `RegExp`, `Array`, `Set` or `Map` MUST key as
             its base class, as `Equal.equals` compares it. For a port whose
             description is derived (`AttributeResolver`, `RelationshipResolver`,
             `DecisionHistory`, `SignatureHistory`), "every argument" is the
             members of its wire question (BEH-QD-440); `CustomPredicate` states
             its own key over every argument.

REQUIREMENT: A key MUST be deterministic text: the same request keys to the same
             string in every process, whatever the order its objects', `Set`s'
             and `Map`s' members were inserted in, and a value nested 100,000
             deep MUST key without a stack overflow.
```

Every port description keys through one package-private encoding
(`PortKey.ts`'s `requestKey`, the walk `canonicalKey` defines under a bound), so a
request has one identity across `Question`, `DecisionCache`, devtools capture and
replay, and `replyTable`. A request whose text would pass the bound has no key and is
refused ([BEH-QD-847](#beh-qd-847-a-port-request-key-over-its-bound-refuses-in-time-proportional-to-the-bound),
[BEH-QD-410](#beh-qd-410-a-request-the-key-refuses-fails-closed)); within it the key is
`canonicalKey`'s text, byte for byte. The JSON text this replaced keyed a
`Date` like its ISO string, `NaN` like `null`, `{ a: undefined }` like `{}` and a
`Set` like an array (ARCH-65). One limit is stated rather than hidden: an object
marked `Equal.byReference` keys by its structure, because a replay cannot preserve
identity ([ADR-QD-094](../decisions/094-a-port-is-described-once.md)).

## BEH-QD-410: A request the key refuses fails closed

> **Invariant:** [INV-QD-280](../invariants.md#inv-qd-280-a-request-key-is-equals-text)

> **Amended in CCR-QD-489 (ARCH-144, 2026-11-28).** The requirement named the fixture judgements `signatureAnswerFromSignatures` and
> `actedAnswerFromEvents`. They are `signatureOutcomeFromSignatures` and `actedOutcomeFromEvents` and answer the leaf's row
> outcome; what the requirement asks, that a refusal fails the request with the port's own typed error, moved in no word
> ([ADR-QD-210](../decisions/210-the-signature-answer-goes-into-the-one-verdict-row.md)).

```ts
export type UnkeyableKind = "function" | "symbol" | "symbol-key" | "instance";
export type KeyRefusal =
  | { readonly _tag: "Circular"; readonly path: WirePath }
  | { readonly _tag: "Unkeyable"; readonly path: WirePath; readonly kind: UnkeyableKind; readonly brand: string }
  | { readonly _tag: "Unreadable"; readonly path: WirePath; readonly message: string }
  | { readonly _tag: "TooLarge"; readonly path: WirePath; readonly limit: number };
export const describeKeyRefusal: (self: KeyRefusal) => string;
```

```
REQUIREMENT: A request holding a value outside the key's domain — a cycle, a
             function, a symbol or symbol key, a getter or proxy trap that throws,
             a value implementing `Equal` itself, or any other class instance —
             MUST get a typed `KeyRefusal` naming where it sits, never a throw and
             never a key it shares with another request. So MUST a request whose
             key would pass `PORT_KEY_BOUND`: it gets `TooLarge`, which names
             where the walk was and the limit, never the value
             (BEH-QD-847).

REQUIREMENT: Every consumer of a key MUST fail closed on a refusal: `replyTable`,
             the signature fixture (`signatureHistoryFromSignatures`), the
             history fixture (`decisionHistoryFromEvents`) and the two fixture
             judgements (`signatureOutcomeFromSignatures`,
             `actedOutcomeFromEvents`) MUST fail the request with the port's own
             typed error, whose cause is `describeKeyRefusal`'s sentence;
             devtools' capture MUST pass the request to the live port
             unrecorded, whatever the refusal (a `TooLarge` one included, so a
             request too large to key is served by the live port and recorded
             nowhere), and a replay MUST fail it with the port's own typed error,
             naming the refusal (BEH-QD-221).
```

A refusal is a fact about the request, not an outage of the port, but answering
it from a table or a capture would hand one request another's answer, and a
`none` would grant under `not(...)` ([INV-QD-007](../invariants.md#inv-qd-007-defaults-fail-closed)).
From typed input the signature fixture sees a refusal only for a string past
`PORT_KEY_BOUND`, since its key is two strings and a requirement and none of the
other kinds is reachable; the rest of its branch is kept for an untyped caller.

> **Amended in CCR-QD-490 (ARCH-145, 2026-11-29).** The second sentence of the note below said "Every value a request member, the
> list of fixture rows, a fixture row, a site subject or a site resource holds that reaches one of these consumers fails typed, never
> a throw and never an answer, and that includes a `null` or `undefined` row, a getter that throws and a proxy whose trap throws, a
> list that is a revoked proxy and a `length` that throws: the list and each field are read through one guarded read
> (`readGuarded`, `readRows`, `PortKey.ts`), so what was thrown is a `KeyRefusal.Unreadable` and its sentence names the field."
> The totality covers the leaf's name too: a name that is not a string fails as a `MissingResourceId` with no `relation`
> ([ADR-QD-211](../decisions/211-one-leaf-read-keyed-by-leaf-tag.md)). Each judgement reads the leaf first, once, each member
> through its own guarded read, and reads the site only once the leaf is read, so a leaf member that throws is named as that member
> (`leaf.event`, `leaf.scope`, `leaf.meaning`, `leaf.signerRole`), never as the site, and the error carries no member a request would
> have named; a site that throws is named as the site, and the acted error keeps the leaf's `event`. Pinned by
> `packages/core/test/ActedLeafEvent.test.ts` ("an acted leaf whose event getter throws") and
> `packages/core/test/FixtureJudgementLeaf.test.ts` ("a fixture judgement over a leaf whose member getter throws").

> **Note (2026-11-23, ADR-QD-189):** the refusal is total. Every value a request
> member, the list of fixture rows, a fixture row, a site subject, a site resource or a
> leaf's name holds that reaches one of these consumers fails typed, never a throw and
> never an answer, and that includes a `null` or `undefined` row, a getter that throws
> and a proxy whose trap throws, a list that is a revoked proxy and a `length` that
> throws: the list and each field are read through one guarded read (`readGuarded`,
> `readRows`, `PortKey.ts`), so what was thrown is a `KeyRefusal.Unreadable` and its
> sentence names the field, and a leaf's name that is not a string fails as a
> `MissingResourceId` with no `relation`
> ([BEH-QD-827](#beh-qd-827-a-scoped-read-or-judgement-whose-leafs-name-is-not-a-string-fails-with-a-missingresourceid-without-relation-never-a-throw-or-a-defect)). A site is read
> once, where the judgement builds the request, and a subject or resource that throws
> is named as the site. The port's error leaves absent the member whose request value is
> unreadable or is refused by its schema (`SignatureHistoryUnavailable.subjectId`,
> `DecisionHistoryUnavailable.event`), whether or not the key refuses it, and its
> cause is the refusal's sentence when the key refuses the request and the store's own
> cause when the key admits it, as it does a subject id that is an object. The
> history fixture keys its rows and its requests
> through the port's key, where it had matched them structurally, so a refused one
> fails rather than answering `"NotActed"`, which `hasNotActed` reads as an allow.
> Pinned by `packages/core/test/SignatureHistory.test.ts`
> ("fails as SignatureHistoryUnavailable with no subject id and the refusal as its cause, never dying",
> "a fixture row that cannot be read fails every read, naming the field and what was thrown",
> "a site subject that cannot be read fails the judgement with no subject id, naming the site",
> "a resource id that throws fails a Resource leaf, which an Any leaf never reads",
> "the error has no subject id and the cause is the store's own"),
> `packages/core/test/DecisionHistory.test.ts` ("a subject whose id is a symbol fails as DecisionHistoryUnavailable, never answering NotActed",
> "an event that is a symbol fails with no event and the refusal as its cause, never answering NotActed",
> "a fixture row whose subject id is a symbol fails every read, never answering NotActed",
> "a fixture row whose event cannot be read fails every read, never throwing",
> "a fixture row that cannot be read fails every read, naming the field and what was thrown",
> "a site subject that cannot be read fails the judgement with the leaf's event, naming the site",
> "a resource id that throws fails a Resource leaf, which an Any leaf never reads",
> "the error has no event and the cause is the store's own")
> and `packages/core/test/SinkCodec.test.ts` ("a SignatureHistoryUnavailable with no subject id round-trips without one",
> "a DecisionHistoryUnavailable with no event round-trips without one").

## BEH-QD-716: A fixture judgement answers what the port read answers

> **Invariant:** [INV-QD-398](../invariants.md#inv-qd-398-core-states-once-which-signature-or-event-on-file-meets-a-leaf-at-a-site)
> **See:** [ADR-QD-189](../decisions/189-remedies-asks-core-whether-a-fixture-row-meets-a-signature-or-acted-leaf.md)

> **Amended in CCR-QD-489 (ARCH-144, 2026-11-28).** The judgements were `signatureAnswerFromSignatures` and `actedAnswerFromEvents`,
> answering `{ matched, onFile }` and `"Acted"` or `"NotActed"`. They are `signatureOutcomeFromSignatures` and
> `actedOutcomeFromEvents` and answer the row's outcome in a closed union. The listing and the requirements below are restated
> for the outcome, with the same refusal, missing-id and never-throws clauses, and the two type tests carry the renamed titles
> ([ADR-QD-210](../decisions/210-the-signature-answer-goes-into-the-one-verdict-row.md)).

> **Amended in CCR-QD-490 (ARCH-145, 2026-11-29).** The two requirements said each judgement answers what `askSignature` or
> `askActed` answers over the fixture layer, and the paragraph below named the same two reads. They are the signature and acted
> leaves' reads through `readLeaf`, entries of `LEAF_READS`; what each judgement answers moved in no word ([ADR-QD-211](../decisions/211-one-leaf-read-keyed-by-leaf-tag.md)).

```ts
export const signatureOutcomeFromSignatures: (
  signatures: ReadonlyArray<SignatureInput>,
  leaf: LeafOf["HasSignature"],
  site: ReadSite,
) => Result.Result<SignatureOutcome, MissingResourceId | SignatureHistoryUnavailable>;

export const actedOutcomeFromEvents: (
  events: ReadonlyArray<ActedEventInput>,
  leaf: LeafOf["HasActed"],
  site: ReadSite,
) => Result.Result<"Held" | "NotPerformed", MissingResourceId | DecisionHistoryUnavailable>;
```

```
REQUIREMENT: `signatureOutcomeFromSignatures(signatures, leaf, site)` MUST answer
             the outcome of what the signature leaf's read (`readLeaf`) answers over
             `signatureHistoryFromSignatures(signatures)` for that leaf at that
             site, with no Effect: the outcome `signatureOutcomeOf` gives that
             list, `Held`, `NoneOnFile` or `NoneMatching`. A resource-scoped leaf at
             a site with no usable resource id MUST fail with `MissingResourceId`
             before any row is read. A row or a request the key refuses MUST fail
             with `SignatureHistoryUnavailable` carrying `describeKeyRefusal`'s
             sentence, with no subject id when the query's own was refused, and
             MUST NOT answer `NoneOnFile`.
             It MUST NOT throw, for any value the list of rows, a row, the site's
             subject or the site's resource holds: a list that is a revoked proxy
             or whose `length` throws, a `null` row, a getter or a proxy that
             throws is a refusal naming the list (`signatures`), the field (a row)
             or the site (a subject or resource) and what was thrown.

REQUIREMENT: `actedOutcomeFromEvents(events, leaf, site)` MUST answer the outcome of
             what the acted leaf's read (`readLeaf`) answers over `decisionHistoryFromEvents(events)` for
             that leaf at that site, with no Effect: `"Held"` or `"NotPerformed"`,
             never `"Unknown"` and never `"Performed"`, because the fixture is a
             closed world and `"Performed"` is the `hasNotActed` row's outcome. It
             MUST ask the description's own request, so an `Any`-scoped leaf asks
             about no resource even where the site has one, and a resource-scoped
             leaf at a site with no usable resource id MUST fail with
             `MissingResourceId` before any event is read. A row or a request the
             key refuses MUST fail with `DecisionHistoryUnavailable` carrying
             `describeKeyRefusal`'s sentence, and MUST NOT answer `"NotPerformed"`.
             It MUST NOT throw, for any value the list of events (named `events`),
             a row, the site's subject or the site's resource holds, as for the
             signature judgement.
```

`NoneOnFile` would deny `hasSignature` and grant `not(hasSignature(...))`, and
`"NotPerformed"` would deny `hasActed` and grant `not(hasActed(...))`, so a refusal is a typed failure
([INV-QD-007](../invariants.md#inv-qd-007-defaults-fail-closed)). Only an untyped
caller reaches one, since a typed row or request always has a key, and every
refusal fails typed for any value the list, the rows or the site hold, never a throw:
the list, a row's fields and the site are read through one guarded read, and each
error's member whose value is unreadable or is refused by its schema is absent
([BEH-QD-410](#beh-qd-410-a-request-the-key-refuses-fails-closed)). The signature and
acted reads over the fixture layer answer a row that cannot be read the same
way, since the layer reads the same lookup; their own site is the evaluation's, and
only the judgements, which take a site a form built, guard it.

Pinned by `packages/core/test/SignatureHistory.test.ts`
("answers as askSignature over the fixture layer does, on every case of the product",
"a refused fixture row fails as the read does, with the refusal and never NoneOnFile",
"at a Resource site with no id, the missing id is answered before any row is read",
"a refused query key fails as the read does, with no subject id and never NoneOnFile",
"fails as SignatureHistoryUnavailable with no subject id and the refusal as its cause, never dying",
"a fixture row that cannot be read fails every read, naming the field and what was thrown",
"a row whose subjectId cannot be read is refused naming subjectId",
"a row whose resourceId cannot be read is refused naming resourceId",
"a row whose signerRole cannot be read is refused naming signerRole",
"a row whose signedAt cannot be read is refused naming signedAt",
"a row whose algorithm cannot be read is refused naming algorithm",
"a row whose keyId cannot be read is refused naming keyId",
"a site subject that cannot be read fails the judgement with no subject id, naming the site",
"a resource id that throws fails a Resource leaf, which an Any leaf never reads",
"a list that cannot be read fails every read, naming the list and what was thrown",
"a row and a site fail with a sentence that names the class generically"),
`packages/core/test/DecisionHistory.test.ts`
("answers as askActed over the fixture layer does, on every case of the product",
"a site whose subject id is a symbol fails as the read does, with the refusal and never NotActed",
"an event row whose subject id is a symbol fails as the read does, with the refusal and never NotActed",
"a refused event fails as the read does, with no event and never NotActed",
"a subject whose id is a symbol fails as DecisionHistoryUnavailable, never answering NotActed",
"an event that is a symbol fails with no event and the refusal as its cause, never answering NotActed",
"a fixture row whose subject id is a symbol fails every read, never answering NotActed",
"a fixture row whose event cannot be read fails every read, never throwing",
"a fixture row that cannot be read fails every read, naming the field and what was thrown",
"a row whose subjectId cannot be read is refused naming subjectId",
"a row whose resourceId cannot be read is refused naming resourceId",
"a site subject that cannot be read fails the judgement with the leaf's event, naming the site",
"a resource id that throws fails a Resource leaf, which an Any leaf never reads",
"a list that cannot be read fails every read, naming the list and what was thrown",
"a row and a site fail with a sentence that names the class generically")
and the two type tests, `packages/core/test/SignatureHistory.tst.ts`
("signatureOutcomeFromSignatures answers a SignatureOutcome or exactly its two failures") and
`packages/core/test/DecisionHistory.tst.ts`
("actedOutcomeFromEvents answers Held or NotPerformed, or fails as the history read fails").
The compiler holds the result types through the type tests; the tests hold the
agreement and the refusals.

## BEH-QD-717: A fixture layer and its judgement read one lookup

> **Invariant:** [INV-QD-398](../invariants.md#inv-qd-398-core-states-once-which-signature-or-event-on-file-meets-a-leaf-at-a-site)
> **See:** [ADR-QD-189](../decisions/189-remedies-asks-core-whether-a-fixture-row-meets-a-signature-or-acted-leaf.md)

> **Amended in CCR-QD-489 (ARCH-144, 2026-11-28).** The requirement said `askSignature` and `signatureAnswerFromSignatures` built
> `{ matched, onFile }` with one rule, `signatureAnswerOf`. `askSignature` answers the port's own list and no answer is built:
> the one rule is the row `signatureOutcomeOf`, which turns a signature list into an outcome for the walk and for
> `signatureOutcomeFromSignatures` alike ([ADR-QD-210](../decisions/210-the-signature-answer-goes-into-the-one-verdict-row.md)).

> **Amended in CCR-QD-490 (ARCH-145, 2026-11-29).** The first requirement named the list `askSignature` answers; it is the list
> the signature leaf's read through `readLeaf` answers. The second requirement said "`readScoped` and both judgements MUST decide
> that a resource-scoped request has no resource id with one function, `requireResourceId` in `ScopedLeaf.ts`, and MUST fail with
> the `MissingResourceId` it returns, so no second copy of the check or of the error remains." The one check takes the port
> description's `ScopedName` and reads the name there, so no copy of the name remains either, and the `MissingResourceId` it
> returns has no `relation` when the name is not a string ([ADR-QD-211](../decisions/211-one-leaf-read-keyed-by-leaf-tag.md)).

```
REQUIREMENT: Each fixture's layer and its judgement MUST read one module-private
             lookup, keyed by its port's `key`, and the walk, over the list the
             signature leaf's read (`readLeaf`) answers, and `signatureOutcomeFromSignatures` MUST
             turn a signature list into an outcome with one rule,
             `signatureOutcomeOf` in `SignatureMatch.ts`, which stays out of the
             barrel.

REQUIREMENT: `readScoped` and both judgements MUST decide that a resource-scoped
             request has no resource id with one function, `requireResourceId` in
             `ScopedLeaf.ts`, which takes the port description's `ScopedName`
             and calls its `leafName` only when the id is missing, and MUST fail
             with the `MissingResourceId` it returns, so no second copy of the
             check, of the error or of the name remains.
```

A change to scoping or matching reaches both sides. The conformance rows compare
the judgement with the read on every case of a closed product, so a copy that
drifts fails them. That the pieces are read and not restated is kept by review,
since no script counts the reads; for the missing-id check it is also visible to
`grep`, since `isResourceScoped` is read only in `ScopedLeaf.ts` and in the two
reads that route on it. Pinned by `packages/core/test/SignatureHistory.test.ts`
("answers as askSignature over the fixture layer does, on every case of the product") and
`packages/core/test/DecisionHistory.test.ts`
("answers as askActed over the fixture layer does, on every case of the product").

## BEH-QD-821: A signature leaf's row is a function of the leaf and the signatures on file, in a leaf module

> **Decision:** [ADR-QD-210](../decisions/210-the-signature-answer-goes-into-the-one-verdict-row.md) ·
> **Scope:** [ADR-QD-167](../decisions/167-each-leafs-answer-becomes-a-verdict-in-one-row.md) ·
> **Invariant:** [INV-QD-439](../invariants.md#inv-qd-439-no-reader-outside-a-leafs-row-decides-held-for-a-signature-or-acted-leaf)

> **Amended in CCR-QD-491 (ARCH-146, 2026-11-30).** The listing gave the row's leaf as the whole signature leaf,
> `Extract<LeafPolicy, { readonly _tag: "HasSignature" }>`. It takes a `Pick` of that leaf's `meaning` and `signerRole`, the
> two members a fixture judgement reads guarded, and a whole leaf is still such a value
> ([BEH-QD-835](#beh-qd-835-a-fixture-judgement-asks-its-port-with-the-members-it-read-and-builds-no-leaf-copy),
> [ADR-QD-212](../decisions/212-five-small-facts-each-stated-once-where-it-is-read.md)).

```ts
export type SignatureOutcome = "Held" | "NoneOnFile" | "NoneMatching";
export const signatureOutcomeOf: (
  leaf: Pick<Extract<LeafPolicy, { readonly _tag: "HasSignature" }>, "meaning" | "signerRole">,
  signatures: ReadonlyArray<Signature>,
) => SignatureOutcome;
```

```
REQUIREMENT: A signature leaf's row MUST answer from the leaf and the list of signatures on file alone: `Held` when some
             signature meets the leaf's meaning and, when the leaf names a signer role, that role as well, `NoneOnFile`
             when the list is empty and nothing meets the leaf, and `NoneMatching` when the list holds signatures and none
             meets it.
REQUIREMENT: The row MUST live in a module that imports types only, from `Policy.ts` and `Signature.ts`, so that the verdict
             table, the fixture judgement and the span's projection can each read it without a cycle.
```

The row is one function of two arguments, and an empty list is not `Held`, whatever the leaf names. The match it reads,
`signatureMatches`, compares `meaning` and `signerRole` and nothing else, so `signedAt`, `algorithm` and `keyId` stay
trust-on-presence. `LEAF_VERDICTS.HasSignature` is this function itself, so the table's row takes the leaf and the list and not an
answer another function built. Decided by `signatureOutcomeOf` in `SignatureMatch.ts`.

Pinned by `packages/core/test/LeafRowAgreement.test.ts` ("every signature row reads as its literal outcome through the port, the
fixture judgement and the span", "an empty list is none on file and an unmatched one none matching, through each reader") and
`packages/core/test/LeafNeeds.test.ts` ("answers a relationship, a custom predicate and a signature"). Specified in ADR-QD-210
(CCR-QD-489).

## BEH-QD-822: An acted leaf's rows are one closed record beside ActedResult, and Unknown is neither wanted nor opposite

> **Decision:** [ADR-QD-210](../decisions/210-the-signature-answer-goes-into-the-one-verdict-row.md) ·
> **Scope:** [ADR-QD-020](../decisions/020-decision-history-port.md) ·
> **Invariant:** [INV-QD-439](../invariants.md#inv-qd-439-no-reader-outside-a-leafs-row-decides-held-for-a-signature-or-acted-leaf)

```ts
export type ActedOutcome = "Held" | "Unknown" | "Performed" | "NotPerformed";
export const ACTED_ROWS: {
  readonly HasActed: ActedRow<"NotPerformed">;
  readonly HasNotActed: ActedRow<"Performed">;
};
```

```
REQUIREMENT: The two acted leaves' rows MUST be one closed record with one row per acted leaf tag, declared beside `ActedResult`
             in `DecisionHistory.ts`, each built by one maker from the answer it wants and the outcome that opposes it.
REQUIREMENT: An answer of `Unknown` MUST read as `Unknown` for both polarities, so it is neither held nor the opposing outcome and
             both `hasActed` and `hasNotActed` deny.
```

`hasActed` holds on `Acted` and otherwise reads `NotPerformed`; `hasNotActed` holds on `NotActed` and otherwise reads `Performed`;
`Unknown` is neither wanted answer, so the port stays three-valued and a store that cannot say never grants a negation. The overloads
sit on the row the maker returns, so an answer that is never `Unknown`, a fixture's, reads as a narrow outcome and needs no cast.
The rows have no module of their own: the answer type, the rows and the judgement share a module that imports nothing from
`LeafNeeds.ts`. Decided by `ACTED_ROWS` in `DecisionHistory.ts`.

Pinned by `packages/core/test/LeafRowAgreement.test.ts` ("every acted row reads as its literal outcome through the port and the
span, and through the fixture judgement where the fixture can answer it", "a store that cannot say is Unknown for both polarities
and both scopes, through the port and the span") and `packages/core/test/LeafNeeds.test.ts` ("gives the two acted rows opposite
polarities, and Unknown is never Held (ADR-QD-020)"). Specified in ADR-QD-210 (CCR-QD-489).

## BEH-QD-823: A fixture judgement answers the row's outcome, a closed union, and fails as the port read fails

> **Decision:** [ADR-QD-210](../decisions/210-the-signature-answer-goes-into-the-one-verdict-row.md) ·
> **Scope:** [ADR-QD-189](../decisions/189-remedies-asks-core-whether-a-fixture-row-meets-a-signature-or-acted-leaf.md) ·
> **Invariant:** [INV-QD-398](../invariants.md#inv-qd-398-core-states-once-which-signature-or-event-on-file-meets-a-leaf-at-a-site)

```
REQUIREMENT: `signatureOutcomeFromSignatures` MUST answer the signature row's outcome over the lookup the fixture layer reads, and
             `actedOutcomeFromEvents` MUST answer the acted row's outcome over its own, so each answers what the port read for
             that leaf at that site answers, in the row's terms.
REQUIREMENT: The acted judgement's outcome MUST be `"Held"` or `"NotPerformed"` by its type, because a closed-world fixture never
             answers `Unknown` and `Performed` is the other polarity's outcome.
REQUIREMENT: Each judgement MUST fail with exactly the port's own refusal, `MissingResourceId` or its port's unavailable error,
             where the read fails, and MUST NOT answer an outcome in its place.
```

A judgement and the layer it mirrors read one module-private lookup and one row, so they cannot answer differently
([BEH-QD-716](#beh-qd-716-a-fixture-judgement-answers-what-the-port-read-answers),
[BEH-QD-717](#beh-qd-717-a-fixture-layer-and-its-judgement-read-one-lookup)); this record states what they answer. The two names
the judgements had before they answered an outcome were unreleased additions and are not kept as aliases. Decided by
`signatureOutcomeFromSignatures` in `SignatureHistory.ts` and `actedOutcomeFromEvents` in `DecisionHistory.ts`.

Pinned by `packages/core/test/SignatureHistory.test.ts`
("answers as askSignature over the fixture layer does, on every case of the product"),
`packages/core/test/DecisionHistory.test.ts`
("answers as askActed over the fixture layer does, on every case of the product"), `packages/core/test/LeafRowAgreement.test.ts` ("a resource-scoped signature leaf at a site with no id fails with the
missing id and leaves no matched value", "a resource-scoped acted leaf at a site with no id fails with the missing id and leaves no
answer, whatever the store would say") and the two type tests of BEH-QD-716. Specified in ADR-QD-210 (CCR-QD-489).

## BEH-QD-824: askSignature hands the walk the port's own answer, and the span says matched and never onFile

> **Decision:** [ADR-QD-210](../decisions/210-the-signature-answer-goes-into-the-one-verdict-row.md) ·
> **Scope:** [ADR-QD-109](../decisions/109-a-ports-span-is-projected-once-and-every-read-is-one-body.md) ·
> **Invariant:** [INV-QD-439](../invariants.md#inv-qd-439-no-reader-outside-a-leafs-row-decides-held-for-a-signature-or-acted-leaf)

> **Amended in CCR-QD-490 (ARCH-145, 2026-11-29).** The first requirement and the deciding declaration named `askSignature`. The
> signature leaf's read is `LEAF_READS`'s `HasSignature` entry, read through `readLeaf`, and it answers the port's own list as the
> record states; the title keeps the name, since a record's title is its anchor ([ADR-QD-211](../decisions/211-one-leaf-read-keyed-by-leaf-tag.md)).

```
REQUIREMENT: The signature leaf's read (`LEAF_READS`'s `HasSignature` entry, through `readLeaf`) MUST answer the signatures the
             port answered, as the port's own list, and MUST NOT build an answer
             record from them: the walk turns that list into an outcome with the leaf's row.
REQUIREMENT: The signature span's projection MUST record `qadi.matched`, true exactly when the signature row holds, and MUST NOT
             record `onFile`, whether the read was served or local.
```

A pass-through that wrapped the list in a record would be a second place that decides. The span reads the signatures and the
request's requirement through `signatureMatches`, because a served read makes no row and sees only the wire answer; the span and the
row are the two readers of the match, and the agreement test holds them to one literal. `onFile` is not a span key and never has
been, which keeps the count of signatures off the span. Decided by `LEAF_READS`'s `HasSignature` entry in `PortAccess.ts`.

Pinned by `packages/core/test/LeafRowAgreement.test.ts` ("the span says matched exactly when the signature row holds") and
`packages/core/test/PortRemote.test.ts`. Specified in ADR-QD-210 (CCR-QD-489).

## BEH-QD-825: Remedies reads held through isHeld, never collapses the outcome and keeps every skip reason

> **Decision:** [ADR-QD-210](../decisions/210-the-signature-answer-goes-into-the-one-verdict-row.md) ·
> **Scope:** [ADR-QD-189](../decisions/189-remedies-asks-core-whether-a-fixture-row-meets-a-signature-or-acted-leaf.md) ·
> **Invariant:** [INV-QD-439](../invariants.md#inv-qd-439-no-reader-outside-a-leafs-row-decides-held-for-a-signature-or-acted-leaf)

```
REQUIREMENT: The remedy table MUST read whether a fixture row meets a signature leaf, an acted leaf or a matcher leaf through
             `isHeld` over the outcome core answers, and through no comparison of its own.
REQUIREMENT: A refusal from a judgement MUST stay a skip with the refusal as its reason, and an outcome other than held MUST
             still offer the edit that makes it held; the outcome MUST NOT be collapsed to a boolean before either is decided.
```

`isHeld(outcome)` is true for `"Held"` only and narrows to it, over the whole `LeafOutcome` union, so a `Verdict` from the matcher
judgement is a member. The remedy table reads it at three sites, one for each kind of leaf. An acted `Unknown` is never read as
not held, since the fixture judgement cannot produce it. Decided by `isHeld` in `LeafNeeds.ts`.

Pinned by `packages/core/test/LeafNeeds.test.ts` ("isHeld is true for Held only, and agrees with holds over the five verdicts"),
`packages/devtools/test/model/Remedies.test.ts` ("stays silent about a signature the fixtures already hold", "offers a signature
when the fixtures hold a different one", "stays silent about an edge or event the fixtures already list") and
`packages/devtools/test/model/RemedySignatureConformance.test.ts` and `RemedyActedConformance.test.ts`, which compare the table with
core's evaluation on a closed product. Specified in ADR-QD-210 (CCR-QD-489).

## BEH-QD-827: A scoped read or judgement whose leaf's name is not a string fails with a MissingResourceId without relation, never a throw or a defect

> **Decision:** [ADR-QD-211](../decisions/211-one-leaf-read-keyed-by-leaf-tag.md) ·
> **Scope:** [ADR-QD-189](../decisions/189-remedies-asks-core-whether-a-fixture-row-meets-a-signature-or-acted-leaf.md) ·
> **Invariant:** [INV-QD-442](../invariants.md#inv-qd-442-a-scoped-read-and-its-fixture-judgement-never-throw-or-die-on-the-leafs-name)

```ts
export function requireResourceId<L>(
  scoped: ScopedLeaf,
  resourceId: ResourceId | undefined,
  named: ScopedName<L>,
  leaf: L,
): Result.Result<ResourceId | undefined, MissingResourceId>;
```

```
REQUIREMENT: A read of a resource-scoped port, and the acted and signature fixture
             judgements, for a leaf at `Resource` scope with no usable resource
             id MUST fail with `MissingResourceId` whatever the leaf's name holds:
             its `relation` MUST be the name when the name is a string, the empty
             string included, and MUST be absent when it is not.

REQUIREMENT: Neither MUST throw or die on the leaf's name: for a name that is a
             number, a symbol, `undefined`, `null` or an object, a judgement MUST
             answer a `Result` failure and a read a typed failure where the id is
             missing, and every row with a usable id or at `Any` scope MUST
             answer as the port answers that name: as it does for a string name
             where the port's request key reads the name, and with the port's
             own error where the key refuses it (`DecisionHistoryUnavailable`
             for an acted leaf named by a symbol).
```

A policy decoded from JSON holds strings, so only an untyped caller builds such a leaf, and that caller is the one a typed refusal
protects. The error class is the schema (ADR-QD-060), and its constructor validates, so the member is set only when its schema
admits the value, the rule [BEH-QD-410](#beh-qd-410-a-request-the-key-refuses-fails-closed) applies to the other two members a
fixture judgement may leave absent. Decided by `requireResourceId` in `ScopedLeaf.ts`, which builds
`new MissingResourceId(isName(name) ? { relation: name } : {})` with `isName = Schema.is(Schema.String)`.

Pinned by `packages/core/test/MissingResourceName.test.ts` ("a scoped read and its judgement, under each kind of leaf name": a
literal row for each scoped tag, scope, site and kind of name, through the read, the judgement and `evaluate`, the rows of a name
that is not a string titled to end "fails typed with a MissingResourceId without a relation"). Specified in ADR-QD-211
(CCR-QD-490).

## BEH-QD-440: A derived port states no key and no defect

> **Invariant:** [INV-QD-286](../invariants.md#inv-qd-286-a-derived-ports-key-names-exactly-its-wire-questions-members)

```ts
// PortDerivation.ts, package-private: the spec has no `key` or `defect` member.
export const makePortDescription: <N, Self, Shape, Args, A, E, P, Span, Asks, Q, QE, W, WE>(
  spec: Omit<PortDescription<N, Self, Shape, Args, A, E, P, Span, Asks>, "wire" | "key" | "defect"> & {
    readonly wire: DerivedWireSpec<Args, A, Q, QE, W, WE>;
  },
) => PortDescription<N, Self, Shape, Args, A, E, P, Span, Asks>;
```

```
REQUIREMENT: For `AttributeResolver`, `RelationshipResolver`, `DecisionHistory`
             and `SignatureHistory`, `key(args)` MUST succeed with `requestKey`
             of the wire question `wire.toQuestion(args)` builds, its `undefined`
             members dropped, and MUST equal `requestKey` of the question
             `wire.encodeQuestion(args)` encodes, for every request the wire
             encodes, within `PORT_KEY_BOUND`; past it `key(args)` MUST refuse
             with `KeyRefusal.TooLarge` (BEH-QD-847). `requestKey` is
             `canonicalKey` under that bound, so within it the text is the same.

REQUIREMENT: `defect(args, cause)` MUST be `failure(args, Cause.squash(cause))`
             for those four ports, so a defect and a failure of the same
             squashed cause carry the same tag and fields.

REQUIREMENT: `CustomPredicate` MUST state its own `key` and `defect`: its key
             covers the whole subject (roles, permissions, attributes), the
             resource and its `params`, which its wire question does not carry,
             reads them inside `readGuarded` so a getter that throws or a `null`
             subject is `KeyRefusal.Unreadable`, and keys them through
             `requestKey`; and its defect renders the cause with `causeMessage`
             (its `Cause.pretty` text whenever that renders).
```

Before ARCH-69 each of the four listed its request fields as a tuple for `key` and
restated `failure(args, Cause.squash(cause))` for `defect`; a tuple that forgot a field
compiled, and only `PortConformance.test.ts`'s rows saw it. Evaluation never reads a
port key, so a dropped field was a wrong devtools replay or a wrong `replyTable`
answer, not a production grant ([ADR-QD-133](../decisions/133-a-port-request-is-derived-from-its-wire-question.md)).
The law is checked once, as a property at `PortDescription`'s interface
(`PortDescription.test.ts`); the per-port rows in `PortConformance.test.ts` keep only
that every argument reaches the key (BEH-QD-409).

## BEH-QD-847: A port request key over its bound refuses in time proportional to the bound

> **Invariant:** [INV-QD-450](../invariants.md#inv-qd-450-no-host-value-aborts-or-hangs-a-port-request-keys-walk)
> **See:** [ADR-QD-221](../decisions/221-a-port-request-key-walks-under-a-budget.md), [BEH-QD-409](#beh-qd-409-a-request-key-agrees-with-equal-over-its-domain), [BEH-QD-410](#beh-qd-410-a-request-the-key-refuses-fails-closed), [BEH-QD-440](#beh-qd-440-a-derived-port-states-no-key-and-no-defect)

```ts
// PortKey.ts, package-private: neither is exported.
export const PORT_KEY_BOUND: 262144;
export const requestKey: (value: unknown) => Result.Result<string, KeyRefusal>;
```

```
REQUIREMENT: Every port's request key MUST refuse a request whose key text would
             pass `PORT_KEY_BOUND` (262,144 UTF-16 code units) with
             `KeyRefusal.TooLarge`, naming where the walk was and the limit and
             never the value, in an argument of any position, and MUST succeed
             with `canonicalKey`'s text for one at or under it, apart from a
             container whose claimed `length` or `size` is over the bound though
             its members would fit, which MAY be refused `TooLarge` at the
             container: the key succeeds only when its text fits, and a text
             that fits is not always keyed.

REQUIREMENT: The key MUST read at most O(`PORT_KEY_BOUND`) of the value whatever
             sizes it reports: an array's `length` MUST be read and coerced
             once, by `ToNumber`, so a bigint length is `Unreadable`, and
             taken as `ToLength` takes it, and an array's children
             MUST NOT be built for a claimed length; an object's own keys MUST
             be listed once; a `Set`'s or `Map`'s members MUST be read through
             its own iterator, at most the budget that remains plus one, so a
             `size` that lies or an iterator that never ends is refused, not
             walked; a key name MUST be counted with its escapes, and MUST NOT
             be written before the budget has room for its own length; and the
             child slots the walk holds MUST be counted walk-wide, so a chain
             of containers that each claim a modest size is refused. The
             question key's fast path MUST answer only where the walk would key
             the same value to the same text: it reads an array's `length` as
             the walk does, so a bigint is `Unreadable`, and a `Set`'s `size`
             once and before its members, handing a `size` that is not a number
             or is over the limit to the walk, so a value the walk refuses is
             refused whichever writer reaches it.

REQUIREMENT: A `Set` or a `Map` whose `size` is not the number of members its
             iterator yields MUST be refused `Unkeyable` (`instance`), once its
             members have been copied within the budget: `Equal` compares
             `size` first, so a key written from the members would claim an
             equality `Equal` denies. A refusal for size over the bound, or for
             an iterator that yields past the budget, keeps its `TooLarge`; the
             question key's fast path hands such a `Set` to the walk.

REQUIREMENT: A bigint whose size alone proves its decimal text longer than the
             limit MUST be refused before its text is written, with the
             refusal its text would give: the same tag, path and limit. The
             question key's encoder MUST write no text for such a bigint, so
             the plain walk refuses it. A bigint is never refused that the
             text would keep: the bound is one-sided, and one it does not prove
             is written and counted.

REQUIREMENT: Closing an array or an object MUST NOT copy its children's texts,
             so a nest of them refuses in time proportional to the bound. A
             nest of `Set`s or `Map`s costs O(`PORT_KEY_BOUND` × the depth of
             that nest), the residual ADR-QD-221 names and measures.

REQUIREMENT: The key MUST NOT throw, abort the process or hang for any host
             value, apart from the residuals ADR-QD-221 names, and MUST NOT
             call a host iterator's or a `Map` entry's `return()`. A `Date`
             whose own `getTime` differs from its intrinsic time, or, when the
             time is valid, whose own `toISOString` differs from the intrinsic
             text, MUST be refused `Unkeyable`: `Equal` reads both, and a
             `getTime` that is not a number could write the delimiters of the
             tokens after it.
```

Before the bound, every port request key was `canonicalKey`, which has none: a proxy
claiming an array `length` of 2^32 - 1, a `Set` whose `size` is 0 and whose iterator
never ends, and a chain of containers each claiming 30,000 elements each aborted the
process (`SIGABRT`) in a child process with a 64 MB heap, and `customPredicatePort.key`
threw on a getter that throws or a `null` subject. A request key is computed wherever a
request is looked up by it (the history fixtures, `replyTable`, `scriptedPort`,
devtools' capture and replay), so the defect was an availability one wherever capture
runs; no production evaluation path keys a port request. The refusal is a fact about the
request, so each consumer takes its existing path for a refusal (BEH-QD-410): a fixture
or a replay fails typed, a capture serves the live port and records nothing.

One read stays the value's own size and not the bound's, and is accepted: one native
own-key listing per visited object; `ADR-QD-221` names it and what it costs. A bigint's
decimal conversion, which took 114 s at 2^30 bits, is not one: its size is measured by a
shift before its text is written. A proxy whose `ownKeys` answers differently on each call is keyed by
the walk's one listing, which `Equal`'s own listing need not repeat; no key can agree with a
listing that changes, and `ADR-QD-221` names it a residual. One cost in time stays above the bound's too: sorting a `Set`'s
or `Map`'s members compares their texts, and two that share a first code unit are copied
to be compared, so a nest of them costs O(`PORT_KEY_BOUND` × its depth), about 2.4 s for
a nest of `Set{child, Set{}}` 65,000 deep. A JSON-decoded value holds no `Set` or `Map`,
so only host code that builds them meets it. The bound is four times `QUESTION_KEY_BOUND`: a request holds one question's parts and
no policy, so it keys at most as long as the question key does, and the port bound must
not refuse a request whose question the cache would key
([ADR-QD-221](../decisions/221-a-port-request-key-walks-under-a-budget.md)).

```typescript
import { attributeResolverPort, describeKeyRefusal, makeSubjectId } from "@qadi/core";
import * as Result from "effect/Result";

// A 300,000 code unit attribute name is over the bound: no key, a sentence.
const key = attributeResolverPort.key([makeSubjectId("alice"), "x".repeat(300_000)]);

export const sentence: string = Result.isFailure(key)
  ? describeKeyRefusal(key.failure)
  : "keyed";
```

**Pinned by** `packages/core/test/PortKeyAbort.test.ts` (each abort-class value in a
child process with a capped heap: a refusal, never a signal; and "the unbudgeted key
refuses a length no array can have");
`packages/core/test/PortKey.test.ts`'s "a port request key walks under a budget" and
"the budgeted walk at its edges" (exact at the boundary, the reads each size costs,
the slot count); `packages/core/test/PortConformance.test.ts`'s "every registered
port refuses a request too large to key" (every argument position of every port).

---

## BEH-QD-441: A port's question and span question name every member

> **Invariant:** [INV-QD-286](../invariants.md#inv-qd-286-a-derived-ports-key-names-exactly-its-wire-questions-members)

```ts
// PortWireEncode.ts, package-private: an optional member is a required key typed `| undefined`.
export type QuestionOf<Q> = { readonly [K in keyof Q]-?: /* Q[K], or Q[K] | undefined when optional */ unknown };
// PortSpanEncode.ts, package-private: every question member but `interpreter`.
export type PoseOf<S> = { readonly [K in Exclude<keyof S, "interpreter">]: /* the member's SpanValue | undefined */ unknown };
```

```
REQUIREMENT: A port's `toQuestion` MUST state every member of its wire question
             (an absent optional member as `undefined`), and its span's `pose`
             MUST state every member of its span question but `interpreter`.
             Leaving a member out MUST be a compile error where it is written.

REQUIREMENT: `portWire` MUST drop an `undefined` member before encoding, so the
             wire bytes of a question are those of a question that never
             stated it.

REQUIREMENT: `fromQuestion` is not made total by type: a forgotten required member
             is TS2741, and `SignatureQuery`'s two optional members, `meaning`
             and `signerRole`, are covered by the wire round-trip row in
             `PortConformance.test.ts`.
```

The question and the span question are not one struct and are not derived from one:
a span field is a `SpanValue` under a `qadi.*` key and never the value a wire must
carry ([INV-QD-044](../invariants.md#inv-qd-044-a-span-never-carries-a-resolved-attributes-value)),
and deriving the Shape request types from the wire struct would turn
`resourceId: ResourceId | undefined` into an optional key, which is Breaking under
`exactOptionalPropertyTypes` ([ADR-QD-133](../decisions/133-a-port-request-is-derived-from-its-wire-question.md)).
`PortRequest.tst.ts` pins both slots; `PortSpan.test.ts` pins every port's encoded span
attributes for a full and a sparse request.

## BEH-QD-501: An evaluation environment is built in one place and states its shadowing

> **Invariant:** [INV-QD-312](../invariants.md#inv-qd-312-every-evaluation-environment-states-its-shadowing-and-the-choice-is-one-of-two)

```ts
export type EvaluationShadowing = "none" | "sealed";
export type EvaluationClock = "live" | "deterministic";
export interface EvaluationEnvironmentOptions {
  readonly ports: Layer.Layer<PortServices>;
  readonly idPrefix: string;
  readonly clock: Layer.Layer<never>;
  readonly shadow: EvaluationShadowing;
}
export const evaluationEnvironment: (
  options: EvaluationEnvironmentOptions,
) => Layer.Layer<StandingEvaluationServices>;
```

```
REQUIREMENT: Every option of `evaluationEnvironment` MUST be required. A call
             that leaves out `shadow`, or passes anything but "none" or
             "sealed", MUST be a compile error.

REQUIREMENT: `ports` MUST arrive built, as a `Layer<PortServices>`, so that no
             package's fixture vocabulary crosses into `@qadi/core`.

REQUIREMENT: The clock MUST arrive as a layer, and `@qadi/core` MUST import no
             Effect testing module. `EvaluationClock` is the type-only word each
             package maps to a layer in one place.
```

The review layer and a simulation are the same environment, a ports layer, a
sequential id layer and a clock, and they used to assemble it twice, one sealing
and one not, with nothing saying the difference was chosen. `shadow` has no
default, because either default would make one of the two choices silent
([ADR-QD-146](../decisions/146-one-evaluation-environment-states-its-shadowing.md)).

```typescript
import { evaluationEnvironment, portsLayer } from "@qadi/core";
import * as Layer from "effect/Layer";

// Every port at its fail-closed default, ids `run-1`, `run-2`, …, the runtime's
// own clock, and no shadowing: an outer sink, cache, registry, tracer and
// logger stay in effect.
export const environment = evaluationEnvironment({
  ports: portsLayer(),
  idPrefix: "run",
  clock: Layer.empty,
  shadow: "none",
});
```

## BEH-QD-502: An unshadowed environment leaves an outer sink and cache in effect

> **Invariant:** [INV-QD-311](../invariants.md#inv-qd-311-the-review-layer-never-shadows-the-decision-sink-or-the-decision-cache)

```
REQUIREMENT: Under `shadow: "none"` an outer `DecisionSink` MUST receive every
             record an evaluation makes, an outer `DecisionCache` MUST be the
             one that is filled and read, and the outer `MetricRegistry`,
             tracer and loggers MUST receive the evaluation's metrics, spans
             and log lines.
```

`qadiReviewLayer` and core's own test helpers are built this way. A test that
asserts on the records an evaluation made, or on what a cache holds, would pass
vacuously under an environment that swallowed them.

## BEH-QD-503: A shadowed environment records nothing outward and caches privately, per build

> **Invariant:** [INV-QD-042](../invariants.md#inv-qd-042-a-simulation-reaches-no-port-it-was-not-given-and-records-nothing)

```
REQUIREMENT: Under `shadow: "sealed"` no outer `DecisionSink` MUST receive
             a record and no outer `DecisionCache` MUST be read or written.

REQUIREMENT: The sink the environment installs MUST discard what it is handed.

REQUIREMENT: Each build of the environment MUST get a cache of its own, so two
             builds do not share an entry.

REQUIREMENT: Under `shadow: "sealed"` no outer `MetricRegistry` MUST receive a
             metric, no outer tracer a span and no outer logger a line. The
             environment installs a fresh `MetricRegistry` per build,
             `References.TracerEnabled` set to `false` and
             `References.MinimumLogLevel` set to `"None"`, inside the
             environment only: the host's tracer and loggers are never
             replaced, so what the host logs outside the sealed run still
             reaches them.
The shadowing is a sink that discards, a cache and a registry that are private, a
tracer switched off and a log level of `"None"`, not an absence:
`Effect.provide` adds to a context and cannot remove from one, so there is no way
to guarantee a simulation writes nothing except to put something in the way. Every
evaluation metric is written on the evaluating fiber, so the private registry
receives them; an off-fiber write (the hydration counters) resolves the default
registry whatever the fiber carries, and nothing off-fiber runs inside an
evaluation. `EvaluationEnvironment.test.ts` runs a denial, a failing port and a
timing-out port (driven with `TestClock.adjust`) under both arms and reads an outer
sink, cache, registry, tracer and logger: all five untouched under `"sealed"`, all
five written under `"none"` (INV-QD-497, BEH-QD-1019).

```typescript
import { evaluationEnvironment, portsLayer } from "@qadi/core";
import * as Layer from "effect/Layer";

// The simulator's choice: imagined decisions reach neither the application's
// sink, cache and registry, nor its tracer and logger.
export const sealed = evaluationEnvironment({
  ports: portsLayer(),
  idPrefix: "sim",
  clock: Layer.empty,
  shadow: "sealed",
});
```

## BEH-QD-681: One total rule turns a caught value or a cause into text

> **Invariant:** [INV-QD-383](../invariants.md#inv-qd-383-a-function-stated-as-total-stays-total-whatever-value-it-caught) ·
> [INV-QD-384](../invariants.md#inv-qd-384-no-shipped-code-renders-a-cause-to-text-through-a-call-that-can-throw)

```ts
export const thrownMessage: (thrown: unknown) => string;
export const causeMessage: (cause: Cause.Cause<unknown>) => string;
```

```
REQUIREMENT: `thrownMessage` MUST return a string for every value and MUST NOT
             throw. It MUST read an `Error`'s `message` when that is a string,
             otherwise the value's `String` form, otherwise the fixed words
             `a value that could not be described`. A string MUST come back
             unchanged.

REQUIREMENT: `causeMessage` MUST return `Cause.pretty` of the cause when that does
             not throw, otherwise `thrownMessage` of the squashed cause, and MUST
             NOT throw.

REQUIREMENT: Every place in Qadi that turns a value a caller's code threw into text
             MUST read it through `thrownMessage`, and every place that renders a
             cause with `Cause.pretty` MUST read it through `causeMessage`. The
             reads ADR-QD-182 names as safe for their own reason (a `JSON.parse`
             catch, a thrown value's name alone, `String` of an Effect `Cause`)
             are the only exceptions.
```

```typescript
import { causeMessage, thrownMessage } from "@qadi/core";
import * as Cause from "effect/Cause";

// The message alone, without the error's name.
export const plain = thrownMessage(new Error("boom")); // "boom"

// An object whose `toString` throws has no text to read.
export const unreadable = thrownMessage({
  toString: () => {
    throw new Error("no text");
  },
}); // "a value that could not be described"

// `Cause.pretty` throws for this one, so the text is the value's own: here, the placeholder.
export const hostile = causeMessage(
  Cause.die({
    get message(): string {
      throw new Error("message threw");
    },
    toString: () => {
      throw new Error("toString threw");
    },
  }),
); // "a value that could not be described"
```

A caller's own code decides what it throws, so a rule that reads it cannot assume it
reads. Six places in core, and three above it, each turned a caught value into text
with a copy of the rule, and only one copy was total: the others went through
`Result.try`, which rethrows when its `catch` arm throws. One module now holds the
rule, public because the packages above core need it, and the sibling of `valueText`
([ADR-QD-182](../decisions/182-one-total-thrown-value-to-text-rule-exported-by-core.md),
[ADR-QD-154](../decisions/154-one-value-to-text-function-exported-by-core.md)).

## BEH-QD-682: A conversion stated as total refuses a hostile thrown value and never throws

> **Invariant:** [INV-QD-383](../invariants.md#inv-qd-383-a-function-stated-as-total-stays-total-whatever-value-it-caught)

```
REQUIREMENT: A port's request key MUST refuse with `Unreadable` and the caught
             value's text, and the JSON walk under a wire answer and under a sink
             record MUST refuse with `EncodeFailed` and that text, when a getter or
             a proxy trap throws any value. None of them MUST throw.
```

`Result.try` rethrows when its `catch` arm throws, so a getter that threw a value whose
`toString` threw escaped the key, the wire encodes and `toJson`, each documented as a
refusal. [BEH-QD-410](#beh-qd-410-a-request-the-key-refuses-fails-closed)'s refusal
now holds for every thrown value, and the refusal's text is `thrownMessage`'s.

## BEH-QD-835: A fixture judgement asks its port with the members it read, and builds no leaf copy

> **Decision:** [ADR-QD-212](../decisions/212-five-small-facts-each-stated-once-where-it-is-read.md) ·
> **Scope:** [ADR-QD-189](../decisions/189-remedies-asks-core-whether-a-fixture-row-meets-a-signature-or-acted-leaf.md) ·
> **Invariant:** [INV-QD-442](../invariants.md#inv-qd-442-a-scoped-read-and-its-fixture-judgement-never-throw-or-die-on-the-leafs-name)

```ts
// DecisionHistory.ts, the acted ask
(leaf: Pick<LeafOf["HasActed"] | LeafOf["HasNotActed"], "event" | "scope">, site: ReadSite) => [query: ActedQuery];
// SignatureHistory.ts, the signature ask
(leaf: Pick<LeafOf["HasSignature"], "meaning" | "signerRole" | "scope">, site: ReadSite) => [query: SignatureQuery];
// SignatureMatch.ts, package-private
const signatureOutcomeOf: (
  leaf: Pick<Extract<LeafPolicy, { readonly _tag: "HasSignature" }>, "meaning" | "signerRole">,
  signatures: ReadonlyArray<Signature>,
) => SignatureOutcome;
```

```
REQUIREMENT: The acted and signature asks, the `leafName` of `decisionHistoryPort` and
             of `signatureHistoryPort`, and `signatureOutcomeOf` MUST each take exactly
             the leaf members the fixture judgement reads guarded: the event and the
             scope for an acted leaf, the meaning, the signer role and the scope for a
             signature leaf, and the meaning and the signer role for the row.
REQUIREMENT: `actedOutcomeFromEvents` and `signatureOutcomeFromSignatures` MUST pass
             their guarded read of the leaf's members to the ask, to `leafName`, to
             `requireResourceId` and, for a signature, to `signatureOutcomeOf`, and MUST
             build no copy of the leaf with a literal tag.
REQUIREMENT: A whole leaf held as a value MUST still be accepted wherever it was,
             and the public `LeafRequests` MUST NOT change. An object literal that
             names a member outside the `Pick`, `_tag` or `fields` included, is
             refused as an excess property, so a caller that wrote the whole leaf
             inline passes it as a value or drops those members.
```

The form is closed on purpose: a member an ask starts reading outside its `Pick` does not compile, in the ask's own body, and
widening the `Pick` to admit it is then a compile error at the judgement's guarded read until that member is guarded too, an
optional member included: each judgement's record of guarded reads `satisfies` `GuardedMembers` of its ask's parameter, which needs
every member as a key, where a value lacking an optional member would still fit the `Pick`. An `Omit` of the tag would keep the
optional `fields`, which no ask reads. A copy that set the tag read it unguarded,
or carried a literal a mutant could change unseen. `signatureOutcomeOf` stays package-private and its file adds no import, so the
`signature-row-leaf` rule of `scripts/check-house-style.mjs` holds; `readLeaf`, `LEAF_VERDICTS.HasSignature` and `readScoped` pass
the whole leaf, because a function over fewer members is assignable where one over the whole leaf is asked for. The emitted types
of the two exported descriptions widen the parameters of their asks and their `leafName`, and no name moves; the one call they refuse
that the whole-leaf parameter accepted is a whole leaf written inline as an object literal, refused for its `_tag`. Decided by
`decisionHistoryPort` in `packages/core/src/DecisionHistory.ts` and `signatureHistoryPort` in
`packages/core/src/SignatureHistory.ts`, each declared over the same `Pick` as its asks.

Pinned by `packages/core/test/FixtureJudgementMembers.tst.ts` ("the members each fixture judgement asks with": "the acted ask of
HasActed takes the event and the scope the judgement reads", "the acted ask of HasNotActed takes the event and the scope the
judgement reads", "the decision-history port names a leaf from the event and the scope the judgement reads", "the signature ask
takes the meaning, the signer role and the scope the judgement reads", "the signature-history port names a leaf from the
meaning, the signer role and the scope the judgement reads", "a signature leaf's outcome reads the meaning and the signer role
alone"), each of which also pins that a whole leaf held as a value is accepted and an object literal naming `_tag` is refused,
the signature ask's row also pinning that a guarded-read record lacking the optional `signerRole` is refused by `GuardedMembers`,
and by gate 14 (`node scripts/check-package-install.mjs`), whose packed consumer calls each ask with a value holding
only those members. Specified in ADR-QD-212 (CCR-QD-491).

---

_Previous: [05 — Evaluator](./05-evaluator.md) | Next: [07 — Enforcement](./07-enforcement.md)_
