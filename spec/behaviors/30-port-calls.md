# 30 — Port Calls

> **Document Control**
>
> | Property       | Value                                          |
> | -------------- | ---------------------------------------------- |
> | Document ID    | QADI-BEH-30                                    |
> | Revision       | 1.31                                            |
> | Effective Date | 2026-10-05                                     |
> | Status         | Effective                                      |
> | Author         | Qadi Engineering                               |
> | Classification | Functional Specification                       |
> | Change History | 1.31 (2026-12-05): BEH-QD-917 new (a record's port calls are its own, or the record says they are not retained) (CCR-QD-529)<br>1.30 (2026-12-04): BEH-QD-902 new (a denial line reaches no span); BEH-QD-715's debug-log sentence corrected (CCR-QD-527)<br>1.29 (2026-12-03): BEH-QD-714 and BEH-QD-715: the qadi.decideEach span and decideEachSpan (ADR-QD-188, CCR-QD-509)<br>1.28 (2026-11-29): BEH-QD-826, BEH-QD-828 and BEH-QD-829 new: each scoped port's description states the name its leaves ask about, each port read's call types, and one table keyed by leaf tag; BEH-QD-445's first requirement, BEH-QD-227, BEH-QD-228 and BEH-QD-789 restated for the keyed read (ARCH-145, ADR-QD-211, CCR-QD-490)<br>1.27 (2026-11-26): BEH-QD-791 new: the port span decoder is declared with the span machinery and the interpreter set with the span types, and the qadi.interpreter paragraph names PortSpan.ts (ARCH-138, ADR-QD-204, CCR-QD-483)<br>1.26 (2026-11-26): BEH-QD-786 to BEH-QD-790 new: the port names are one tuple, each description states its span and its fixture, every scoped read is routed by its leaf's row, and the scoped ports are derived; BEH-QD-588 restated (the table states which leaves ask about one resource and readScoped routes on it); BEH-QD-445 names LEAF_NEEDS (ARCH-137, ADR-QD-203, CCR-QD-482)<br>1.25 (2026-11-23): BEH-QD-445: the paragraph on the check names requireResourceId as the one check and readScoped as the one route that calls it (code review iteration 3 IN-03, ADR-QD-189, CCR-QD-468)<br>1.24 (2026-11-23): BEH-QD-445: the paragraph on the check reads as it did, with a dated note that requireResourceId is the one decision and the fixture judgements call it too (code review iteration 2 IN-04, ADR-QD-189, CCR-QD-468)<br>1.23 (2026-11-23): BEH-QD-588: the MissingResourceId is built by requireResourceId, not by errorOf (code review iteration 2 WR-03, ADR-QD-189, CCR-QD-468)<br>1.22 (2026-11-23): BEH-QD-445: the missing-id check is requireResourceId, which the fixture judgements call too (code review WR-03, ADR-QD-189, CCR-QD-468)<br>1.21 (2026-11-23): BEH-QD-715 cites the pins of each span's public name and of the log event's runtime marker (code review, ADR-QD-188, CCR-QD-467)<br>1.20 (2026-11-23): BEH-QD-711 to BEH-QD-714 state what holds rather than what changed; BEH-QD-712's title is scoped to a decided or failed path (code review, ADR-QD-188, CCR-QD-467)<br>1.19 (2026-11-23): BEH-QD-715's listing names batchAskedOf, the batch writers' one projection (code review, ADR-QD-188, CCR-QD-467)<br>1.18 (2026-11-23): BEH-QD-715 cites the pin that annotateAsked refuses the denial event (code review, ADR-QD-188, CCR-QD-467)<br>1.17 (2026-11-23): BEH-QD-715: every span-writing function refuses a log event, logAnnotations builds the denial line's annotations, and a raw span write or an upcast is kept by review (code review, ADR-QD-188, CCR-QD-467)<br>1.16 (2026-11-23): BEH-QD-711 cites a cache-hit row that also reads the record's cache outcome (code review, ADR-QD-188, CCR-QD-467)<br>1.15 (2026-11-23): BEH-QD-715 names every write form, and the denial event is a log event the span annotators refuse (code review, ADR-QD-188, CCR-QD-467)<br>1.14 (2026-11-23): BEH-QD-715's listing: the annotators live beside encodeSpan in PortSpanEncode.ts, one body for port and family spans, and askedOf is listed (code review, ADR-QD-188, CCR-QD-467)<br>1.13 (2026-11-23): BEH-QD-714 and BEH-QD-715's listings name decideSubjectSpan, declared in EvaluationSpan.ts (code review, ADR-QD-188, CCR-QD-467)<br>1.12 (2026-11-23): BEH-QD-712: the outcome is written on every path that ends in a decision or a typed failure, and an interrupted or defected evaluation carries its question and no outcome (code review, ADR-QD-188, CCR-QD-467)<br>1.11 (2026-11-23): BEH-QD-711 to BEH-QD-715 new: the evaluate family's spans carry their question on every path, the outcome is one key, and every key is declared once; the intro covers the spans around a question (ARCH-122, ADR-QD-188, CCR-QD-467)<br>1.10 (2026-11-16): a row's resourceId is classified by tag like its own, an unlisted tag gets never (review iteration 2 IN-02)<br>1.9 (2026-11-16): BEH-QD-588 new: the leaf-needs table states which leaves ask about one resource, and readScoped enforces it (ARCH-97, CCR-QD-441)<br>1.8 (2026-11-16): BEH-QD-574 new: one checked row builder, PortCall derived from the registry; BEH-QD-228's listing shows the derived form (ARCH-94, CCR-QD-438)<br>1.7 (2026-11-11): BEH-QD-227 — a missing resource id leaves the port's span and nothing else; BEH-QD-445 (a missing resource id fails the same way on every scoped port) (ARCH-70, ADR-QD-134, CCR-QD-412)<br>1.6 (2026-11-08): BEH-QD-227 — a span's question is the description's pose and its answer disclose, written by one read body; a local and a served span agree apart from the interpreter; onFile is on neither (ARCH-47, ADR-QD-109, CCR-QD-386)<br>1.5 (2026-10-08): BEH-QD-227 — `qadi.interpreter` gains `"remote"` for a served read; `PortCall.interpreter` follows (ARCH-31, CCR-QD-382)<br>1.4 (2026-10-07): BEH-QD-227 — each span's attributes are stated once, by its port's description (`attributes`: a question annotated before the call, an answer annotated after, and `disclose`), and `PortAccess.ts` writes through that statement; `qadi.attempts` joins the listing; the list of ports whose answers are closed is corrected (four, not two); BEH-QD-228 — `@qadi/devtools` reads a span through the same description (`decodePortSpan`), a value outside a field's closed union reads as absent, and a row carries `attempts`, and a signature row its `scope` and `resourceId` (ARCH-21, CCR-QD-198)<br>1.3 (2026-10-05): BEH-QD-227 — each span's name is read from its port's description (`span`, `PortSpanName`) by both `PortAccess.ts` and `@qadi/devtools`' collector; BEH-QD-229 — the Services screen shows timeouts beside retries (ADR-QD-094, CCR-QD-177)<br>1.2 (2026-10-04): BEH-QD-227/BEH-QD-228 — the spans move to `PortAccess.ts` and gain `qadi.interpreter`; BEH-QD-267 — `toPredicate`'s port reads are spans too (CCR-QD-153, ADR-QD-077)<br>1.1 (2026-09-08): BEH-QD-227/BEH-QD-228 — add the two missing port-touching leaves, `qadi.hasCustom`/`qadi.hasSignature`, and widen `PortCall` to the real five-member union (CCR-QD-131)<br>1.0 (2026-08-24): Initial release (CCR-QD-071) |

_Previous: [29 — The Subject Simulator](./29-devtools-simulator.md)_

---

What the evaluator asked its ports, and what they said, and the spans around a
question. See [ADR-QD-051](../decisions/051-a-span-says-what-was-asked.md) and
[ADR-QD-188](../decisions/188-the-evaluate-familys-spans-are-declared-once-and-a-failed-span-says-what-was-asked.md).

`portCallsTotal` could say a port had been called ninety-one times and nothing
else, and that is not an accident of implementation: its frequency is keyed on
the **port name** for cardinality, so an attribute name could never live in it.

## BEH-QD-227: A port span says what it asked

```ts
// packages/core/src/PortAccess.ts — spans, not exports
"qadi.attribute"        // qadi.attribute, qadi.subject_id, qadi.interpreter, qadi.resolved
"qadi.acted"            // qadi.subject_id, qadi.event, qadi.scope, qadi.resource_id, qadi.interpreter, qadi.answer
"qadi.hasRelationship"  // qadi.subject_id, qadi.relation, qadi.resource_id, qadi.depth, qadi.interpreter, qadi.answer
"qadi.hasCustom"        // qadi.custom_predicate, qadi.subject_id, qadi.interpreter, qadi.answer
"qadi.hasSignature"     // qadi.subject_id, qadi.meaning, qadi.scope, qadi.signer_role, qadi.resource_id, qadi.interpreter, qadi.matched
// and, on every one of them when a retrying wrapper ran the call: qadi.attempts
```

The listing is a reading aid. What a port's span says is **stated once, in its
description** — `PortDescription.attributes` (`PortSpan.ts`): the *question*
annotated before the call, the *answer* annotated after it, and `disclose`, the
projection from what the port returned to what the answer may say. A field's type
is a string, a number or a boolean and nothing else, so a field that could hold
arbitrary data does not compile ([INV-QD-044](../invariants.md)).
`qadi.attempts` is written between the two by the retrying wrappers
(`PortDerivation.ts`), once per call, with the number of times the call ran.

Each name is its port's description's `span` — a member of the closed
`PortSpanName` — and both `PortAccess.ts`, which opens the span, and
`@qadi/devtools`' `collectPortCalls`, which keeps it, read it there, so the two
cannot name different spans ([ADR-QD-094](../decisions/094-a-port-is-described-once.md)).

`qadi.interpreter` is `"evaluate"`, `"toPredicate"` or `"remote"` (a closed set of three, stated once in
`PortSpan.ts`, with the span types, [BEH-QD-791](#beh-qd-791-the-port-span-decoder-is-declared-with-the-span-machinery-and-the-interpreter-set-with-the-span-types)): the span says which interpreter asked, or that the host was answering another
process ([BEH-QD-332](./34-remote-ports.md)). `qadi.hasRelationship`, `qadi.hasCustom` and
`qadi.hasSignature` are only ever emitted by `evaluate`, because translation
refuses those nodes before it would ask
([BEH-QD-123](./16-predicates.md#beh-qd-123-untranslatable-fails-nothing-is-approximated)),
so their value is always `"evaluate"`.

```
REQUIREMENT: `PortAccess.ts` MUST write a port span's attributes through the
             port's description, and `@qadi/devtools` MUST read them through the
             same description. No other module spells a port span's key.
```

Before ARCH-21 the writer and the reader each spelled thirteen keys and their
types, and the two drifted twice: a signature span's `qadi.scope` and
`qadi.resource_id`, and every retried call's `qadi.attempts`, were written and
never read. `scripts/check-house-style.mjs`'s `no-port-span-key-literals` refuses
a `"qadi.<key>"` literal in `PortAccess.ts`, `PortDerivation.ts` and devtools'
`PortCalls.ts`; the wire itself is pinned by the literal-key assertions in
`Evaluate.test.ts` and `Predicate.test.ts`, which a round trip through the codec
could not see.

```
REQUIREMENT: A port span's question MUST be its description's `pose(request)` and
             its answer `disclose(answer, request)`, both written by `PortAccess.ts`'s
             one read body (`readPort`), and a local read and a served read of the
             same request MUST carry the same span attributes, `qadi.interpreter`
             aside.
```

The projection used to be stated twice, once on the span attributes and once on the
port's wire, and the two disagreed for the signature port: the served span lacked the
asker's `qadi.meaning` and `qadi.signer_role` and the `qadi.matched` answer that the
local span carried, so `@qadi/devtools` showed a served signature call as "not recorded,
no answer" ([ADR-QD-109](../decisions/109-a-ports-span-is-projected-once-and-every-read-is-one-body.md),
ARCH-47, [INV-QD-244](../invariants.md#inv-qd-244-a-ports-span-says-the-same-thing-whoever-asked)).
The asker's requirement crosses to a served read as part of the signature question, so both
spans can say it. `qadi.on_file` is recorded on **neither** span: the answer is `matched` only,
and a count of the records on file is kept off a span as a disclosure decision of its own
(ARCH-21). The wire states only JSON ([BEH-QD-332](./34-remote-ports.md)).

```
REQUIREMENT: An attribute resolved through the port MUST emit a span naming the
             attribute and the subject.
```

`HasAttribute` was the only port-touching leaf without one.

```
REQUIREMENT: A span MUST NOT carry a resolved attribute's value.
```

[INV-QD-044](../invariants.md). `qadi.resolved` is a boolean. The other four
ports answer with closed enums (`DecisionHistory`, `RelationshipResolver`) or
booleans (`CustomPredicate`, and `SignatureHistory`'s `matched`) and are reported
in full; an attribute resolves to arbitrary data and the library cannot know what.
`attributeResolverPort.attributes.disclose` is the only path from a resolved value
to a span.

```
REQUIREMENT: An attribute the **subject** carries MUST emit no span.
```

> **Amended in CCR-QD-490 (ARCH-145, 2026-11-29).** The paragraph below said "`readAttribute` consults the subject first". The
> attribute read is `LEAF_READS`'s `HasAttribute` entry, which consults the subject outside any traced call ([ADR-QD-211](../decisions/211-one-leaf-read-keyed-by-leaf-tag.md)).

The attribute read, `LEAF_READS`'s `HasAttribute` entry, consults the subject first and asks the port on a miss, and that
miss-only call is what preserves short-circuiting. A span on the fast path would
mean "an attribute was read", which is a different claim — and would make the
span and `portCallsTotal` disagree about what a port call is.

```
REQUIREMENT: A branch that short-circuits MUST emit no span.
```

[INV-QD-005](../invariants.md) is untouched: a branch never reached performs no
lookup and now emits nothing either.

```
REQUIREMENT: A span MUST carry its question even when the port failed, or when
             the call was abandoned before it was made.
```

Annotated before the call rather than after. A `MissingResourceId` is a wiring
error, and a span recording one should say what it wanted a resource id *for*.
An `Any`-scoped history question carries no resource id even where the request
has one, because the span says what was **asked** rather than what was available.

A `MissingResourceId` leaves the **port's own span and nothing else**, on every
resource-scoped port (`DecisionHistory` at Resource scope, `RelationshipResolver`,
`SignatureHistory`): the span carries the question and ends with the failure, no
helper span opens beside it, and the port is not called
([BEH-QD-445](#beh-qd-445-a-missing-resource-id-fails-the-same-way-on-every-scoped-port),
[ADR-QD-134](../decisions/134-a-resource-scoped-port-read-is-one-read.md)).

## BEH-QD-711: The evaluate span carries its question on every path

> **See:** [ADR-QD-188](../decisions/188-the-evaluate-familys-spans-are-declared-once-and-a-failed-span-says-what-was-asked.md),
> [ADR-QD-051](../decisions/051-a-span-says-what-was-asked.md)
>
> **Invariant:** [INV-QD-395](../invariants.md#inv-qd-395-a-span-of-the-evaluate-family-carries-its-question-on-every-path-that-reaches-its-work)

```ts
// packages/core/src/EvaluationSpan.ts — package-private
"qadi.evaluate"  // question: qadi.subject_id, qadi.evaluation_id, qadi.policy_tag, qadi.action (when supplied)
```

```
REQUIREMENT: `qadi.evaluate` MUST carry `qadi.subject_id`, `qadi.evaluation_id`
             and `qadi.policy_tag`, and `qadi.action` when the question
             supplied one, annotated before the cache lookup and so before
             anything that can fail.
```

The question is annotated before the cache lookup, so an allow, a denial, a cache
hit and a failure all say who asked what, and a tracer filtering by subject or by
evaluation id sees every evaluation that failed. The span of a failed evaluation is
a question with an outcome of `Failed` and an error tag, never a bare failure.

Pinned by `packages/core/test/EvaluationSpan.contract.test.ts` ("a failed evaluation carries exactly its question, outcome Failed and error tag", "a failed evaluation with an action carries exactly its question and error tag", "an allow carries exactly its question and outcome Allow", "a cache hit carries exactly its question and outcome", "each qadi.evaluate span in a batch carries exactly its question and outcome") and `packages/core/test/Evaluate.test.ts` ("a failed evaluation annotates qadi.evaluate with its question and error tag", "a cache hit's span carries its question and outcome, and its record says hit"). The contract's cache-hit row reads the span alone, which a hit and a miss write alike; the second `Evaluate.test.ts` row also reads the decision record, whose `cache` is `"hit"`, so it fails if the second evaluation was not served from the cache.

## BEH-QD-712: The outcome of an evaluation is one key on every decided or failed path

> **See:** [ADR-QD-188](../decisions/188-the-evaluate-familys-spans-are-declared-once-and-a-failed-span-says-what-was-asked.md),
> [ADR-QD-051](../decisions/051-a-span-says-what-was-asked.md)
>
> **Invariant:** [INV-QD-396](../invariants.md#inv-qd-396-one-fact-has-one-key-across-the-evaluate-family)

```ts
// packages/core/src/EvaluationSpan.ts — package-private
"qadi.evaluate"  // answer: qadi.outcome ("Allow" | "Deny" | "Failed"), qadi.error_tag (Failed only), qadi.obligations (an allow that owes some)
```

```
REQUIREMENT: The outcome of `qadi.evaluate` MUST be `qadi.outcome`, one of
             `Allow`, `Deny` and `Failed`, on every path that ends in a
             decision or a typed failure. `qadi.error_tag` MUST appear only on
             `Failed`, and `qadi.obligations`, the ids comma-joined, only on an
             allow that owes some. `qadi.decision` MUST be written nowhere.

REQUIREMENT: An interrupted or defected evaluation MUST carry its question and
             no `qadi.outcome`; the span's status says why it ended.
```

One key carries the outcome whichever way the evaluation ended in a decision or a
typed failure, `qadi.outcome`. A failure is not a decision, so `qadi.decision:
"Failed"` would say something false, and the record of a decision calls the same
fact `outcome`. No second key carries it, so a tracer query names `qadi.outcome`
alone; ADR-QD-188 records the key it replaced.

An interrupted evaluation, a caller's timeout around a port that never answers for
one, and a defected one, a host cache that dies for one, reach neither the success
annotation nor the typed failure's, so no outcome is written. A second key for that
fact would state twice what the tracer's span status already records.

Pinned by `packages/core/test/EvaluationSpan.contract.test.ts` ("an allow carries exactly its question and outcome Allow", "a denial carries exactly its question and outcome Deny", "an allow owing obligations carries exactly its question, outcome and ids", "an allow owing nothing carries no qadi.obligations key"), `packages/core/test/Evaluate.test.ts` ("an interrupted evaluation carries its question and no outcome", "a defected evaluation carries its question and no outcome"), `packages/core/test/EvaluationSpan.test.ts` ("each of the three outcomes decodes and any other value reads as absent", "only the evaluate span carries the outcome key") and `packages/core/test/EvaluationSpan.tst.ts` ("the outcome is a decision tag or Failed").

## BEH-QD-713: A translation span carries its question before translating and its answer after

> **See:** [ADR-QD-188](../decisions/188-the-evaluate-familys-spans-are-declared-once-and-a-failed-span-says-what-was-asked.md),
> [ADR-QD-051](../decisions/051-a-span-says-what-was-asked.md)
>
> **Invariant:** [INV-QD-395](../invariants.md#inv-qd-395-a-span-of-the-evaluate-family-carries-its-question-on-every-path-that-reaches-its-work)

```ts
// packages/core/src/EvaluationSpan.ts — package-private
"qadi.toPredicate"  // question: qadi.subject_id, qadi.policy_tag, qadi.action (when supplied)
                    // answer:   qadi.predicate_tag on success, qadi.error_tag on failure
```

```
REQUIREMENT: `qadi.toPredicate` MUST carry its question, the subject, the
             policy's tag and the action when supplied, before it admits the
             policy, and after it `qadi.predicate_tag` on success or
             `qadi.error_tag` on any failure.
```

`toPredicate` answers an error tag for every way a translation can fail: a
policy too deep, a fields restriction, an untranslatable node or a port failure
([BEH-QD-123](./16-predicates.md#beh-qd-123-untranslatable-fails-nothing-is-approximated),
[BEH-QD-264](./16-predicates.md#beh-qd-264-a-defecting-port-fails-translation-typed-not-dead)).
It has no resource, because a translation answers for rows not yet loaded.

Pinned by `packages/core/test/EvaluationSpan.contract.test.ts` ("a translation carries its subject, policy tag and predicate tag, exactly", "a translation with an action carries exactly its question and predicate tag", "a policy too deep to translate carries exactly its question and PolicyTooDeep", "a fields restriction carries exactly its question and PolicyNotTranslatable", "an untranslatable node carries exactly its question and PolicyNotTranslatable", "a port failure in translation carries exactly its question and error tag").

## BEH-QD-714: The probe and the batch spans carry their questions

> **See:** [ADR-QD-188](../decisions/188-the-evaluate-familys-spans-are-declared-once-and-a-failed-span-says-what-was-asked.md),
> [ADR-QD-051](../decisions/051-a-span-says-what-was-asked.md)
>
> **Invariant:** [INV-QD-395](../invariants.md#inv-qd-395-a-span-of-the-evaluate-family-carries-its-question-on-every-path-that-reaches-its-work)

```ts
// packages/core/src/EvaluationSpan.ts — package-private
"qadi.guardHealthCheck"      // question: qadi.subject_id, qadi.policy_tag, qadi.action (when supplied)
                             // answer:   qadi.healthy, qadi.error_tag (when unhealthy)
"qadi.decideSubjects"        // question: qadi.subject_count, qadi.policy_tag, qadi.action (when supplied)
"qadi.decideSubjectsStream"  // question: qadi.policy_tag, qadi.action (when supplied)
"qadi.decideSubject"         // decideSubjectSpan, keyless: the qadi.evaluate it opens carries the question
"qadi.decideEach"            // question: qadi.resource_count, qadi.policy_tag, qadi.action (when supplied)
```

```
REQUIREMENT: `qadi.guardHealthCheck` MUST carry its question before the walk and
             answer `qadi.healthy` and, when unhealthy, `qadi.error_tag`.
             `qadi.decideSubjects` MUST carry `qadi.subject_count` and
             `qadi.policy_tag`, and `qadi.decideSubjectsStream`
             `qadi.policy_tag`, each with `qadi.action` when supplied.
             `qadi.decideEach` MUST carry `qadi.resource_count` (0 for an empty
             batch), `qadi.policy_tag` and, when supplied, `qadi.action`, before
             its first resource runs.
```

A probe says which subject and policy it probed, and a batch which action it asked
about. A stream has no subject count, because its length is not known before the
first element runs and may not be finite. A batch span answers nothing of its own:
each subject's decision is its own `qadi.evaluate` span
([BEH-QD-317](./05-evaluator.md#beh-qd-317-a-readiness-probe-asks-the-ports-every-time)).

Amended 2026-12-03: `decideEach` ([BEH-QD-885](./07-enforcement.md#beh-qd-885-one-policy-over-many-resources-keeps-each-rows-own-result)) opens a `qadi.decideEach` span, the batch's question being the count of resources, the policy's tag and the action; it answers nothing of its own either.

Pinned by `packages/core/test/EvaluationSpan.contract.test.ts` ("a healthy probe carries exactly its question and qadi.healthy true", "an unhealthy probe carries exactly its question, healthy false and error tag", "a probe with an action carries exactly its question and qadi.healthy", "a batch with an action carries exactly its count, policy tag and action", "a streamed batch with an action carries exactly its policy tag and action", "a resource batch with an action carries exactly its count, policy tag and action") and `packages/core/test/GuardHealthCheck.test.ts` ("the probe span says what it asked and whether it was healthy").

## BEH-QD-715: Every key of the evaluate family is declared once and written only through its declaration

> **See:** [ADR-QD-188](../decisions/188-the-evaluate-familys-spans-are-declared-once-and-a-failed-span-says-what-was-asked.md),
> [ADR-QD-109](../decisions/109-a-ports-span-is-projected-once-and-every-read-is-one-body.md)
>
> **Invariant:** [INV-QD-396](../invariants.md#inv-qd-396-one-fact-has-one-key-across-the-evaluate-family)

```ts
// packages/core/src/EvaluationSpan.ts — package-private
evaluateSpan, toPredicateSpan, guardHealthCheckSpan,
decideSubjectsSpan, decideSubjectsStreamSpan,
decideSubjectSpan, decideEachSpan             // each { name, question, answer }, built with spanStruct
denialEvent                                   // a log event: qadi.policy_tag, qadi.subject_id, qadi.reason
askedOf(question)                             // what a built question asks: subject, policy tag, action
batchAskedOf(policy, options)                 // what a batch asks: policy tag, action

// packages/core/src/PortSpanEncode.ts — package-private, one encoding body behind every write
annotateAsked(struct, value)                  // a question, every member named (PoseOf)
askedAttributes(struct, value)                // the stream span's question as its attributes, every member named
annotateSpan(struct, value)                   // an answer, a port's question and answer, a retry's attempts
encodeSpan(struct, value)                     // a span's attributes from any struct but a log event
logAnnotations(event, value)                  // the denial log line's annotations, from a log event only
logEventStruct(fields, keys)                  // a struct every span-writing function refuses
```

```
REQUIREMENT: Every key of the evaluate family MUST be spelled once, in
             `EvaluationSpan.ts`, with `qadi.subject_id` read from the port
             spans' `sharedQuestionKeys`. The four writers and the denial log
             line MUST write keys only through that declaration.
```

A tracer filtering on `qadi.subject_id` finds the port spans and the evaluate
family's under one key. A key typed by hand in library source is refused by
`[span-key-source]`, and one typed by hand in a test outside its counted goldens by
`[span-key-literal]`, both in `scripts/check-house-style.mjs`. The denial log line
keeps its message and its annotations, built from `denialEvent` by `logAnnotations`,
and stays a debug log written without effect's `tracerLogger`, so the reason sentence is copied onto no span, neither as an attribute nor as an event (BEH-QD-902):
`denialEvent` is a log event, a declaration kind of its own, and the compiler refuses
it at every span-writing function the library has, `encodeSpan`, `annotateSpan`,
`annotateAsked` and `askedAttributes`. A raw `Effect.annotateCurrentSpan` or
`Stream.withSpan` attribute map, and a log event upcast to a plain `SpanStruct`, are
not refused; review keeps those.

Pinned by `packages/core/test/EvaluationSpan.contract.test.ts` ("a denial logs policy denied with exactly its policy tag, subject and reason"), `packages/core/test/EvaluationSpan.test.ts` ("the question and the answer of each span share no key", "every span that asks shares one subject, policy tag and action field", "the three answers that can fail share one error tag field and key", "every field of every struct reads back what it wrote", "a built question asks its own subject, policy tag and action", "a batch asks its own policy tag and action", "each span of the family keeps the public name a tracer keys on", "a log event declaration carries its marker at runtime and a span struct does not") and `packages/core/test/EvaluationSpan.tst.ts` ("every field of the family holds only span values", "each span name is a span key", "the denial event's struct cannot annotate a span", "the denial event's struct cannot annotate a span as its question", "the denial event's struct cannot build a span's attributes", "the denial event's struct cannot open a span with its attributes", "a span struct cannot annotate a log line").

## BEH-QD-902: A denial line reaches no span, neither as an attribute nor as an event

> **See:** [BEH-QD-715](#beh-qd-715-every-key-of-the-evaluate-family-is-declared-once-and-written-only-through-its-declaration),
> [ADR-QD-188](../decisions/188-the-evaluate-familys-spans-are-declared-once-and-a-failed-span-says-what-was-asked.md)
>
> **Invariant:** [INV-QD-466](../invariants.md#inv-qd-466-a-denial-line-reaches-no-span)

```
REQUIREMENT: The evaluate family's denial log line and @qadi/http's logDenial
             MUST be written without effect's Logger.tracerLogger, so neither
             line becomes an event on the current span, whatever the minimum
             log level and whatever other loggers the host installed.
```

effect 4's default logger set holds `tracerLogger`, which copies a log line's message and every annotation onto the
current span as an event, and a tracer exporter ships span events. The core denial line runs inside `qadi.evaluate` and
carries `qadi.reason`; `logDenial` runs inside the request's span and puts the reason in its message, at `Warning`, so it
reached the server span under the default level. Each line now removes `tracerLogger` from `Logger.CurrentLoggers` for
its own write; every other logger the host installed still receives it.

Pinned by `packages/core/test/Evaluate.test.ts` ("a denial's reason never reaches a span event, even at Debug under the
default loggers"), `packages/http/test/QadiHttpError.test.ts` ("logDenial and span events": both denial tags) and
`packages/core/test/v4-api-smoke.test.ts` ("the default loggers copy a log line onto the current span as an event"),
which goes red if effect stops doing what this rule defends against (CCR-QD-527).

## BEH-QD-445: A missing resource id fails the same way on every scoped port

> **See:** [ADR-QD-134](../decisions/134-a-resource-scoped-port-read-is-one-read.md),
> [ADR-QD-051](../decisions/051-a-span-says-what-was-asked.md)
>
> **Invariant:** [INV-QD-288](../invariants.md#inv-qd-288-a-scoped-port-read-never-reaches-its-port-without-a-resource-id)

> **Amended in CCR-QD-490 (ARCH-145, 2026-11-29).** The first requirement said "A read of a resource-scoped port (`DecisionHistory` at
> Resource scope, `RelationshipResolver`, `SignatureHistory`) whose resource is absent, has no `id`, or has an `id` that is not a
> string MUST fail with `MissingResourceId`, whose `relation` is the name the leaf asks (the event, the relation or the meaning)."
> The name is its port description's `leafName` (`ScopedName`), and `relation` carries it only when it is a string; otherwise
> the read fails with a `MissingResourceId` that has no `relation` ([ADR-QD-211](../decisions/211-one-leaf-read-keyed-by-leaf-tag.md)).

```
REQUIREMENT: A read of a resource-scoped port (`DecisionHistory` at Resource
             scope, `RelationshipResolver`, `SignatureHistory`) whose resource is
             absent, has no `id`, or has an `id` that is not a string MUST fail
             with `MissingResourceId`, whose `relation` is the name its port's
             description states for the leaf (`ScopedName`'s `leafName`: the
             event, the relation or the meaning) when that name is a string, and
             is absent when it is not.

REQUIREMENT: That read MUST leave exactly one span, the port's own, carrying the
             question the leaf asked (the description's `pose`, with
             `qadi.scope` `"Resource"` where the span has one, and
             `qadi.interpreter`) and ending with the failure. No other span MAY
             open: there is no helper span, whichever port was asked.

REQUIREMENT: The port MUST NOT be called, and no call MUST be counted in
             `qadi_port_calls_total` or its sibling for the interpreter.
```

The check is one function, `requireResourceId` (`ScopedLeaf.ts`), which the one
route, `readScoped` (`PortAccess.ts`), calls, so the three ports cannot disagree.
Before it the check was written three times and the trace depended on the copy: two
reads opened a nested `qadi.requireScopedResourceId` span and the third inlined the
check to avoid it. `PortAccess.test.ts` checks the span list, the
question and `MissingResourceId.relation` for every scoped port in one table closed
over the three scoped ports, written out as a union so a fourth is a decision and not a side effect.

Which reads require the id is `LEAF_NEEDS` (`LeafNeeds.ts`), the leaf-needs table, and `readScoped` reads that
row to route every scoped read
([BEH-QD-588](#beh-qd-588-the-leaf-needs-table-states-which-leaves-ask-about-one-resource-and-readscoped-routes-on-it)).
The ports that count as scoped are derived from the rows and from each description's `asks`, so a leaf the table
newly says asks about one resource makes its port scoped
([BEH-QD-790](#beh-qd-790-the-scoped-ports-are-derived-from-the-rows-and-the-descriptions-asks-and-a-leaf-newly-stated-as-asking-about-one-resource-makes-its-port-scoped)).
The trace above is the same on every route.

> **Note (2026-11-23, ADR-QD-189):** the two fixture judgements call `requireResourceId`
> too
> ([BEH-QD-716](06-services.md#beh-qd-716-a-fixture-judgement-answers-what-the-port-read-answers)),
> so the fixtures and the read cannot disagree either.

## BEH-QD-267: Translation's port reads are spans too

> **See:** [ADR-QD-077](../decisions/077-both-interpreters-read-ports-through-one-module.md)

```
REQUIREMENT: `toPredicate`'s reads of `AttributeResolver` and `DecisionHistory`
             MUST emit the same `qadi.attribute` / `qadi.acted` spans the
             evaluator emits, annotated `qadi.interpreter: "toPredicate"`, under
             the `qadi.toPredicate` span.
```

[ADR-QD-051](../decisions/051-a-span-says-what-was-asked.md) decided that every
port call gets a span while the evaluator was the only caller. Translation reads
the same two ports through the same module (`PortAccess.ts`), so the same rule
holds: a deployment leaning on `toPredicate` for row-level security otherwise had
port load nothing could see. The interpreter annotation is what keeps the two
apart in a trace — without it a translation's reads would read as the evaluator's.

```
REQUIREMENT: An attribute the subject carries MUST emit no span under
             `toPredicate` either, and a resolved value MUST NOT be recorded.
```

[BEH-QD-227](#beh-qd-227-a-port-span-says-what-it-asked)'s subject-hit and
no-value requirements are properties of the read, not of who asked.

## BEH-QD-228: The calls are read back through a tracer, not a sink

```ts
export const collectPortCalls: (options?: { capacity?: number }) => PortCallCollector;
export type PortCall = { readonly [K in PortName]: PortCallOf<K> }[PortName];
```

`PortCall` is derived from the registry, so a sixth port is a member without an
edit here; the five named aliases (`AttributeCall`, `ActedCall`, `RelationshipCall`,
`CustomPredicateCall`, `SignatureHistoryCall`) are each `PortCallOf<…>` of their
port and stay.

Every `PortCall` carries an `interpreter` — `"evaluate"`, `"toPredicate"`, `"remote"`, or
`undefined` when the span did not record one (an older `@qadi/core`, or a value
outside the set), which reads as *not recorded* like every other field.

> **Amended in CCR-QD-490 (ARCH-145, 2026-11-29).** The paragraph below said the custom and signature reads are `Effect.fn`
> functions of their own beside the relationship read. They are entries of `LEAF_READS`, each its port's own `Effect.fn` made by
> one builder, `leafRead` ([ADR-QD-211](../decisions/211-one-leaf-read-keyed-by-leaf-tag.md)).

`CustomPredicateCall` and `SignatureHistoryCall` reuse the same `Effect.fn`
span-and-collect pattern as the other three: the custom and signature entries of
`LEAF_READS` in `PortAccess.ts` are `Effect.fn("qadi.hasCustom")` /
`Effect.fn("qadi.hasSignature")`, made by `leafRead` as the relationship entry is, and
`PortCalls.ts`'s single collector loop and per-port row table handle all five
span names uniformly — there is no second mechanism for the two custom/signature
leaves.

```
REQUIREMENT: The collector MUST delegate every span to the tracer already in scope.
```

`Tracer.Tracer` is a `Context.Reference` with a default, so a host that wired its
own tracer has one — and a devtools panel that shadowed it would silently turn an
application's tracing off for as long as the dock was mounted.

```
REQUIREMENT: The collector MUST NOT add work to the evaluation path.
```

The span already exists; keeping the object is the whole of it. A per-call sink
was rejected for the opposite reason, and that rejection is recorded in
`PortMetrics.ts` rather than only in an ADR.

```
REQUIREMENT: The log MUST be bounded, and MUST report what it dropped.
```

A full ring looks exactly like a quiet one otherwise. Ordering is by **start**,
which never reorders a row already on screen and leaves an in-flight call where
the reader last saw it.

```
REQUIREMENT: A call still in flight MUST NOT be reported as taking no time.
```

`durationMillis` is absent, not zero. A zero is a call that finished instantly.

```
REQUIREMENT: A field the span did not record MUST read as absent.
```

Span attributes are `unknown`, and any producer may write into the `qadi.`
namespace — so every read is a type check, and a wrong-typed value reads the same
as a missing one rather than being coerced into something a reader would chase.
The check is the description's: `decodePortSpan(description, attributes)` decodes
each field on its own, so one wrong-typed attribute costs that field and not the
row, and a value outside a closed union (`scope` is `"Any"` or `"Resource"`, a
history answer is `"Acted"`, `"NotActed"` or `"Unknown"`) reads as absent exactly
as a wrong type does.

```
REQUIREMENT: A row MUST carry every fact its span records: a retried call's
             `attempts`, and a signature call's `scope` and `resourceId`.
```

Both were written and not read before ARCH-21. The Services screen says which
resource a signature lookup was about (or that it was about any), and how many
times a retried call ran.

## BEH-QD-574: Call rows are built by one checked row builder, and PortCall is derived from the registry

```
REQUIREMENT: `ROWS` MUST hold one entry per port, each built by one monomorphic,
             fully type-checked row builder from the port's description, with
             no implementation type widened to `unknown`. `PortCall` MUST be
             derived from the registry, and the five named call aliases MUST
             stay.
```

A registry-wide builder cannot be typed without a widened implementation type:
`PortCallOf<K>` for a generic `K` holds a deferred conditional that no generic
expression is assignable to, and the way around it is an `unknown` the compiler
then stops checking. The builder is monomorphic per call site instead
(`rowOf(PORTS.AttributeResolver)`), so every entry is checked against its own
`PortCallOf<K>`. The five aliases stay because a caller names the call it
handles. A sixth port is one compiler-flagged line in `ROWS`
([BEH-QD-575](./28-devtools-screens.md#beh-qd-575-a-new-port-asks-devtools-only-for-what-the-compiler-names)).
Pinned by `PortCalls.test.ts` and the typecheck.

## BEH-QD-229: The panel shows the counts and the calls, and says which is which

```
REQUIREMENT: Aggregate counts and individual calls MUST be distinguishable.
```

They answer different questions at different scopes. The counts come from
metrics and are **process-wide**; the calls come from spans and are the recent
ones **this reader** collected. A panel showing both without saying so would
invite a reader to subtract one from the other.

```
REQUIREMENT: An absent collector MUST be named, not left blank.
```

A card with no call list looks exactly like a port nothing asked — the two being
the difference between a finding and a missing layer.

```
REQUIREMENT: A port's card MUST show its timeouts (`qadi_port_timeouts_total`)
             beside its retries when there were any, and a port reached only by
             a timeout MUST still appear.
```

With every port able to carry a deadline, a timeout is the signal that tells a
slow store from a down one; until ARCH-10 nothing read the metric at all.

## BEH-QD-588: The leaf-needs table states which leaves ask about one resource, and `readScoped` routes on it

> **See:** [ADR-QD-163](../decisions/163-what-a-leaf-needs-from-the-request-is-stated-once.md),
> [ADR-QD-134](../decisions/134-a-resource-scoped-port-read-is-one-read.md),
> [ADR-QD-203](../decisions/203-the-remaining-per-port-facts-live-on-the-port-description.md)
>
> **Invariant:** [INV-QD-288](../invariants.md#inv-qd-288-a-scoped-port-read-never-reaches-its-port-without-a-resource-id),
> [INV-QD-426](../invariants.md#inv-qd-426-a-scoped-port-read-requires-a-resource-id-exactly-where-its-leafs-row-says)

```
REQUIREMENT: `LEAF_NEEDS` MUST state, per leaf, whether it asks a port about one
             resource: `HasRelationship` always, `HasActed`, `HasNotActed` and
             `HasSignature` when their scope is Resource, no other leaf. A leaf
             the table says asks about one resource MUST fail with
             `MissingResourceId` when its resource has no id, and `readScoped`
             MUST route on that row.

REQUIREMENT: `readScoped` MUST remain the one point that enforces it: it records
             the question on the port's own span first, then fails with the
             `MissingResourceId` that `requireResourceId` (`ScopedLeaf.ts`)
             builds, so the read still leaves that one span and nothing else
             ([BEH-QD-445](#beh-qd-445-a-missing-resource-id-fails-the-same-way-on-every-scoped-port)).
```

The table is the statement and `readScoped` routes on it through each port's need, so the question is on the span
before the failure, which a check in the leaf's arm would have lost.
`LeafNeeds.test.ts` holds the route equal to the rows and to the judgements, and
`LeafNeedOf` ties the row to the leaf's tag: a row's `resourceId` comes from closed
tag lists in which an unlisted tag gets `never`, so a row that states the wrong
one, or a leaf no list names, does not compile (`LeafNeeds.tst.ts`). The route
itself is [BEH-QD-789](#beh-qd-789-every-read-of-a-scoped-port-is-routed-by-its-leafs-row-in-the-leaf-needs-table).

## BEH-QD-786: The port names are one tuple in a module with no imports, and every port metric preregisters exactly those names in that order

> **See:** [ADR-QD-203](../decisions/203-the-remaining-per-port-facts-live-on-the-port-description.md),
> [ADR-QD-052](../decisions/052-hydration-is-counted-where-both-ends-can-see-it.md)
>
> **Invariant:** [INV-QD-425](../invariants.md#inv-qd-425-each-per-port-fact-is-stated-once)

```
REQUIREMENT: `PORT_NAMES` (`PortName.ts`) MUST be the one statement of the
             port names, in registry order, in a module that imports nothing,
             and `PortName` MUST be its element type.

REQUIREMENT: `portCallsTotal`, `portRetriesTotal`, `portTimeoutsTotal` and
             `servedPortCallsTotal` MUST each preregister exactly the names of
             `PORT_NAMES`, in that order, and `predicatePortCallsTotal` the two
             ports `toPredicate` reads. No metric id or description MAY change.
```

```ts
// packages/core/src/PortName.ts: a leaf, no import
export const PORT_NAMES = [
  "AttributeResolver",
  "DecisionHistory",
  "RelationshipResolver",
  "CustomPredicate",
  "SignatureHistory",
] as const;
export type PortName = (typeof PORT_NAMES)[number];
```

`PortName` is not read from the registry (`keyof PortTypes`), because `PortMetrics.ts`
is imported by `PortDerivation.ts` and the registry sits above both: that would close a
cycle, and `pnpm circular` refuses it. `PortMetrics.ts` reads the tuple as a value, and
its translator domain, `PredicatePortName`, is a tuple checked with
`satisfies ReadonlyArray<PortName>`, so a misspelt member does not compile. A metric's
registry key includes its description, so none of them moves
([ADR-QD-052](../decisions/052-hydration-is-counted-where-both-ends-can-see-it.md)).

Pinned by `packages/core/test/PortFacts.characterisation.test.ts` ("the registry lists the ports in one order", "each port metric preregisters its words"), `packages/core/test/PortFacts.tst.ts` ("PortName is the five ports", "PORT_NAMES is the five names, in the registry's order") and `packages/core/test/Ports.test.ts` ("the descriptions are pinned, because the description is part of the registry key").

## BEH-QD-787: Each port's description states its own span name, and two ports sharing a span, or a span that is a pattern, do not compile

> **See:** [ADR-QD-203](../decisions/203-the-remaining-per-port-facts-live-on-the-port-description.md),
> [ADR-QD-094](../decisions/094-a-port-is-described-once.md)
>
> **Invariant:** [INV-QD-425](../invariants.md#inv-qd-425-each-per-port-fact-is-stated-once)

```
REQUIREMENT: Each port's description MUST state its span as one literal, given
             as its `SpanName` type argument and spelled once in its port
             module. `PortSpanName` and `PortSpanOf<N>` MUST be read from the
             registry, under the names they had.

REQUIREMENT: A registry in which two ports name one span (two equal literals, or
             two unions that share a member), or a port's span is not one
             literal (a pattern, a union of names, or a union holding a
             pattern), MUST NOT compile.
```

```ts
// packages/core/src/PortDerivation.ts: package-private, out of the barrel.
// `unknown` when every entry names one literal and no two share it, `never` otherwise.
type DistinctSpanNames<R extends { readonly [K in keyof R]: { readonly span: string } }> =
  [SpanOffenders<R>] extends [never] ? unknown : never;

// packages/core/src/Ports.ts
const PORTS: PortTypes = {
  /* the five descriptions */
} satisfies DistinctSpanNames<PortTypes>;
type PortSpanOf<N extends PortName> = PortTypes[N]["span"];
```

The check refuses sharing, patterns and unions: a span is refused unless it is one literal, and
two spans are refused when they overlap, so two unions that share one member are refused as two
equal literals are. It compares the ports' spans with each other only, because the other `qadi.`
span names are spelled in their own modules and no type collects them. It does not refuse a port
moving to a new literal of its own, which the span pins and the facts golden catch. `attributeResolverPort` claiming
another port's span leaves two ports with one, so the property the cross-check of a
description's `span` against its own port's name stood for is the check's. No span literal
enters `PortAccess.ts`, `PortDerivation.ts` or devtools' `PortCalls.ts`.

Pinned by `packages/core/test/PortFacts.tst.ts` ("PortSpanName is the five span names", "PortSpanOf is each port's own span", "no two ports share a span name, and each names one literal", "span and fixture are required members of a description"), `packages/core/test/PortFacts.review.tst.ts` ("a registry of distinct literal spans is accepted, the library's own included", "a span that is a union of names is refused", "a span that is a union holding a pattern is refused", "two spans that share one member through their unions are refused"), `packages/core/test/PortName.tst.ts` ("a description's span is its own port's") and `packages/core/test/PortFacts.characterisation.test.ts` ("each port states its own facts").

## BEH-QD-788: Each port's description states its fixture, and the fixture tables are read from the registry

> **See:** [ADR-QD-203](../decisions/203-the-remaining-per-port-facts-live-on-the-port-description.md),
> [ADR-QD-094](../decisions/094-a-port-is-described-once.md)
>
> **Invariant:** [INV-QD-425](../invariants.md#inv-qd-425-each-per-port-fact-is-stated-once)

```
REQUIREMENT: Each port's description MUST state a required `fixture`, a builder
             from plain data to a layer of the port's own service.
             `PortFixtureData` and `PORT_FIXTURES` MUST be read from the
             registry with the names and shapes they had, and
             `fixturePortsLayer` MUST answer as it did.

REQUIREMENT: A description without a `fixture` MUST NOT compile.
```

`PortFixtureData` is a mapped type over the registry and `PORT_FIXTURES` is
`tabulatePorts((d) => d.fixture)`, so a port's data shape is stated beside the builder that
consumes it and the fixture table has no row of its own to forget. The data stays plain, a
table or a list of rows, because `@qadi/devtools`' Fixtures simulation is sealed and takes
data; `FixtureData` is not bounded, so that is a convention review checks and not one the
type enforces. The
builders keep their public names and signatures, and `CustomPredicate`'s fixture, fixed
verdicts by name, is built in its own description.

Pinned by `packages/core/test/PortFacts.tst.ts` ("PortFixtureData is the five members a host states", "PORT_FIXTURES is one builder per port, from its own data to its own service", "span and fixture are required members of a description"), `packages/core/test/Ports.test.ts` ("has a fixture for every port in the registry, and a sample for each", "each port answers from its data: the sampled question allows, a missing one denies") and `packages/core/test/PortFacts.characterisation.test.ts` ("each port states its own facts").

## BEH-QD-789: Every read of a scoped port is routed by its leaf's row in the leaf-needs table

> **See:** [ADR-QD-203](../decisions/203-the-remaining-per-port-facts-live-on-the-port-description.md),
> [ADR-QD-163](../decisions/163-what-a-leaf-needs-from-the-request-is-stated-once.md),
> [ADR-QD-134](../decisions/134-a-resource-scoped-port-read-is-one-read.md)
>
> **Invariant:** [INV-QD-426](../invariants.md#inv-qd-426-a-scoped-port-read-requires-a-resource-id-exactly-where-its-leafs-row-says),
> [INV-QD-288](../invariants.md#inv-qd-288-a-scoped-port-read-never-reaches-its-port-without-a-resource-id)

```
REQUIREMENT: Every read of a scoped port MUST go through `readScoped`, which
             MUST route on the port's need, read from its leaves' `LEAF_NEEDS`
             rows by type: `"Always"` when every scoped leaf the port asks is
             `"Always"`, `"ByScope"` when every one is `"ByScope"`. A port whose
             scoped leaves mix the two MUST NOT compile. A `HasRelationship` read
             MUST require a resource id. A `HasActed`, `HasNotActed` or
             `HasSignature` read MUST require one only when its scope is
             `Resource`, so a read whose scope is `Any` MUST NOT be refused for a
             missing id.

REQUIREMENT: A refused read MUST leave the port's own span, with its question
             and the failure, and nothing else, and `readScoped` MUST open no
             span of its own
             ([BEH-QD-445](#beh-qd-445-a-missing-resource-id-fails-the-same-way-on-every-scoped-port)).
```

> **Amended in CCR-QD-490 (ARCH-145, 2026-11-29).** The paragraph below named the acted, relationship and signature reads as
> functions of their own. They are entries of `LEAF_READS`, read through `readLeaf` ([ADR-QD-211](../decisions/211-one-leaf-read-keyed-by-leaf-tag.md)).

The acted, relationship and signature entries of `LEAF_READS` call `readScoped` and route nothing
themselves. Each scoped port's row in `scopedCall` states its need as a closed union whose
member the leaves' rows choose by type: an `"Always"` row has only the call that completes
the request with its id, and a `"ByScope"` row also has the id-free call and
`isResourceScoped`, the one scope test the request's id shares. `readScoped` narrows on the
row's `need`, so the id-free read is taken only by a `"ByScope"` port whose leaf names no
resource, and every other read runs the id check. `RelationshipResolver`, whose every leaf
is `"Always"`, has no id-free call to take, and a leaf is typed by the port it reads, so a
leaf of another port does not compile there. No row is read at run time, no matcher is
built, and `readScoped` is a plain function, neither an `Effect.fn` nor an
`Effect.fnUntraced`. Each routing was measured on every workload of `Evaluate.bench.ts`,
with two scoped-heavy workloads added for it, before it landed
([ADR-QD-203](../decisions/203-the-remaining-per-port-facts-live-on-the-port-description.md)).

Pinned by `packages/core/test/LeafNeeds.test.ts` ("a scoped read requires an id exactly where its leaf's row says", "a read is refused for a missing id exactly when its row and scope ask for one", "a ByScope leaf's judgement refuses exactly when its read does"), `packages/core/test/PortFacts.characterisation.test.ts` ("a scoped read at every site") and `packages/core/test/PortAccess.test.ts`.

## BEH-QD-790: The scoped ports are derived from the rows and the descriptions' asks, and a leaf newly stated as asking about one resource makes its port scoped

> **See:** [ADR-QD-203](../decisions/203-the-remaining-per-port-facts-live-on-the-port-description.md),
> [ADR-QD-134](../decisions/134-a-resource-scoped-port-read-is-one-read.md)
>
> **Invariant:** [INV-QD-426](../invariants.md#inv-qd-426-a-scoped-port-read-requires-a-resource-id-exactly-where-its-leafs-row-says)

```
REQUIREMENT: The leaf tags that ask about one resource MUST be every tag whose
             `LEAF_NEEDS` row's `resourceId` is not `"Never"`, and the scoped
             ports MUST be every port whose description's `asks` names one of
             them. No list of scoped ports MAY be written by hand.

REQUIREMENT: A leaf newly stated as asking about one resource MUST make its port
             scoped, and the compiler MUST then ask for that port's entry in the
             table that says how its request becomes a call with an id and
             without one. A read of that port that does not go through
             `readScoped` MUST NOT compile.
```

Today the tags are `HasRelationship`, `HasActed`, `HasNotActed` and `HasSignature`, and the
ports are `DecisionHistory`, `RelationshipResolver` and `SignatureHistory`. A fourth port is
a decision made where the closed tag lists of `LeafNeeds.ts` already force it, and no second
list is widened by a side effect. The direct reads of the two unscoped ports, the attribute
read and the custom predicate read, go through `readUnscoped`, which is `readPort` typed to
refuse every scoped port, so a reclassified leaf whose read still goes straight to its port
is a compile error at that read.

Pinned by `packages/core/test/LeafNeeds.test.ts` ("the leaf tags that ask about one resource are exactly four") and `packages/core/test/PortFacts.characterisation.test.ts` ("a scoped read at every site"); the second requirement is the compiler's, over `PortAccess.ts`'s table and its `readUnscoped` reads, and `pnpm typecheck` holds it.

## BEH-QD-791: The port span decoder is declared with the span machinery, and the interpreter set with the span types

> **Decision:** [ADR-QD-204](../decisions/204-named-barrels-and-visibility-only-files-folded-away.md) ·
> **Scope:** [ADR-QD-077](../decisions/077-both-interpreters-read-ports-through-one-module.md) ·
> **Invariant:** [INV-QD-427](../invariants.md#inv-qd-427-a-public-root-names-each-export-once-at-one-module-and-no-packed-declaration-escapes-its-package), [INV-QD-428](../invariants.md#inv-qd-428-no-module-exists-only-to-publish-names-a-fold-leaves-no-import-cycle-and-a-part-public-modules-other-names-stay-unimportable)

```
REQUIREMENT: `decodePortSpan` MUST be declared in `PortSpanEncode.ts`, with the
             machinery it calls, and MUST be that module's only public name. Every
             other name of the module MUST stay package-private.

REQUIREMENT: `PortInterpreter`, the closed set `qadi.interpreter` is annotated with,
             MUST be declared in `PortSpan.ts`, with the span types, and its schema
             MUST stay package-private: the barrel names the type and not the value.

REQUIREMENT: Neither declaration MUST change what a consumer imports from
             `@qadi/core`: every name keeps its kind, and none is added or removed.
```

Types flow from `PortSpan.ts` to `PortSpanEncode.ts` and machinery flows back, so the interpreter set belongs with the
types and the decoder with the machinery: each placed on the other side closes an import cycle, which the verdict table of
[ADR-QD-204](../decisions/204-named-barrels-and-visibility-only-files-folded-away.md) records. No file exists only to
publish one of them. The decoder still reads each field of a port span on its own, so a wrong-typed or out-of-union value
reads as absent and the rest are kept ([BEH-QD-228](#beh-qd-228-the-calls-are-read-back-through-a-tracer-not-a-sink)), and
`@qadi/devtools` still reads every port span through it.

Pinned by `packages/core/test/PortSpan.test.ts` ("reads a wrong-typed field as absent and keeps the others (BEH-QD-228)", "reads a value outside a literal union as absent, and keeps the others", "spell the subject and the interpreter once") and `packages/core/test/surface.test.ts` ("exports exactly these runtime values"); the package-private schema and the one public name of `PortSpanEncode.ts` are the barrel's, which `pnpm typecheck` holds and `node scripts/surface-diff.mjs compare` checks against the recorded baseline when a person or a phase runs it.

## BEH-QD-826: Each scoped port's description states the name its leaves ask about, and the read and both judgements read it there

> **Decision:** [ADR-QD-211](../decisions/211-one-leaf-read-keyed-by-leaf-tag.md) ·
> **Scope:** [ADR-QD-203](../decisions/203-the-remaining-per-port-facts-live-on-the-port-description.md) ·
> **Invariant:** [INV-QD-441](../invariants.md#inv-qd-441-the-name-missingresourceid-carries-is-stated-once-per-scoped-port-on-its-description)

```ts
export interface ScopedName<L> {
  readonly leafName: (leaf: L) => string;
}
```

```
REQUIREMENT: Each resource-scoped port's description (`decisionHistoryPort`,
             `relationshipResolverPort`, `signatureHistoryPort`) MUST state the
             name its leaves ask about once, as `leafName`: an acted leaf's
             `event`, a relationship leaf's `relation` and a signature leaf's
             `meaning`. The two unscoped descriptions MUST state none.

REQUIREMENT: The scoped read and both fixture judgements MUST read the name through
             the port's description and MUST NOT spell a leaf member as the name,
             and the name MUST be read only when a request is refused: for a
             missing resource id (`requireResourceId`), and in the acted
             judgement's site refusal.
```

`readScoped` requires `DescriptionOf<K> & ScopedName<ScopedLeafOf<K>>`, so a port whose leaf is newly stated as asking about one
resource does not compile at its read until its description states the name. The fact is attached by an intersection at each
declaration, `PortDescription<…> & ScopedName<…>`, and `makePortDescription` is unchanged, because a member in its argument is an
excess-property error. `requireResourceId` takes the description as its third argument and calls `leafName` only on its failing
branch, so a request with its id does no work for the name, and the acted judgement's site refusal reads the event through
`decisionHistoryPort.leafName` too. Decided by `ScopedName` in `PortDescription.ts`, which `readScoped` requires and
`requireResourceId` takes.

Pinned by `packages/core/test/MissingResourceName.test.ts` ("a scoped read and its judgement, under each kind of leaf name"), whose
literal table states each scoped port's name for a string leaf, and by `pnpm typecheck`, which refuses a scoped read through a
description that states no name. Specified in ADR-QD-211 (CCR-QD-490).

## BEH-QD-828: Each port read's call types: the three evaluator-only reads admit no translator, and an Any-scoped acted read cannot fail with MissingResourceId

> **Decision:** [ADR-QD-211](../decisions/211-one-leaf-read-keyed-by-leaf-tag.md) ·
> **Scope:** [ADR-QD-134](../decisions/134-a-resource-scoped-port-read-is-one-read.md) ·
> **Invariant:** [INV-QD-426](../invariants.md#inv-qd-426-a-scoped-port-read-requires-a-resource-id-exactly-where-its-leafs-row-says)

```ts
// AdmittedBy<L>: the interpreters every tag the leaf's type may carry admits.
export function readLeaf<L extends PortLeaf>(
  interpreter: AdmittedBy<L>,
  subject: AuthSubject,
  leaf: L,
  resource: Resource | undefined,
): LeafReadOf<L["_tag"], LeafReadError<L>>;
```

```
REQUIREMENT: A read of a relationship, custom or signature leaf MUST admit the
             evaluator alone: a read of one with `"toPredicate"` MUST NOT
             compile. A read of an attribute or acted leaf MUST admit both
             interpreters. A read of a leaf whose type is a union, or one object
             whose tag is a union, MUST admit only the interpreters every tag it
             may carry admits.

REQUIREMENT: A read of an acted leaf of `scope: "Any"` MUST NOT have
             `MissingResourceId` in its error channel, and a read of an acted leaf
             of either scope MUST have it. Every read MUST answer its port's own
             answer and fail with its port's own error, with `MissingResourceId`
             exactly for a leaf that can ask about one resource.
```

`toPredicate` refuses a relationship, a custom predicate and a signature before it would ask, since none of them folds into a row
filter, so the refusal is a compile error and no run-time check exists. An `Any`-scoped acted leaf asks about the subject alone and
has no resource id to miss, so `toPredicate`'s public error type does not gain `MissingResourceId`. Decided by `LEAF_READS`'s type in
`PortAccess.ts`, `LeafReadTypes` with `LeafInterpreters` and `LeafReadError`, and `AdmittedBy`, which reads `LeafInterpreters` one
tag at a time; `readLeaf`'s signature reads them.

Pinned by `packages/core/test/PortAccess.tst.ts` ("a signature read admits no translator", "a relationship read admits no
translator", "a custom read admits no translator", "an acted read of an Any-scoped leaf cannot fail for a missing resource id", "an
acted read of either scope can fail for a missing resource id", "an attribute read answers the value and fails only as its resolver
does", "a relationship read answers the relation and can fail for a missing resource id", "a custom read answers a boolean and
cannot fail for a missing resource id", "a signature read answers the signatures and can fail for a missing resource id") and by
`packages/core/test/LeafReadUnion.tst.ts` ("a union holding a leaf that refuses the translator admits no translator", "a union
holding a leaf that refuses the translator admits the evaluator", "a union whose every member admits the translator admits it", "a
leaf whose tag may be one that refuses the translator admits no translator", "a leaf whose tag may be one that refuses the
translator admits the evaluator"), each negative pin beside its positive twin and read through `paramsOf(readLeaf)`. Specified in
ADR-QD-211 (CCR-QD-490).

## BEH-QD-829: Every port-reading leaf is read through one table keyed by its tag, each entry its port's own traced span

> **Amended in CCR-QD-490 (ARCH-145, 2026-11-29).** The title says "each entry its port's own traced span", and it is kept as the
> record's anchor. Each scoped and custom entry is its port's own `Effect.fn`; the attribute entry is a plain function whose miss
> calls `resolveAttribute`, the attribute port's `Effect.fn`, as the second requirement below states.

> **Decision:** [ADR-QD-211](../decisions/211-one-leaf-read-keyed-by-leaf-tag.md) ·
> **Scope:** [ADR-QD-109](../decisions/109-a-ports-span-is-projected-once-and-every-read-is-one-body.md) ·
> **Invariant:** [INV-QD-425](../invariants.md#inv-qd-425-each-per-port-fact-is-stated-once)

```
REQUIREMENT: Every policy leaf that reads a port MUST be read through one
             module-scope table keyed by its tag, whose key set is the keys of the
             five descriptions' `asks`, through one accessor that indexes it by
             the leaf's own tag, with no `Match`, no `switch` and no run-time
             admissibility check.

REQUIREMENT: Each scoped and custom entry MUST be its port's own traced span: an
             `Effect.fn` named for the description's span and made once, at
             load, by one builder. The attribute entry MUST be a plain function
             that answers an attribute the subject carries itself, opening no
             span, and calls `resolveAttribute`, the attribute port's
             `Effect.fn` made by the same builder, only on a miss.
```

The six port-reading tags are `HasAttribute`, `HasActed`, `HasNotActed`, `HasRelationship`, `HasCustom` and `HasSignature`, and
both acted tags share one entry. A tag added to a description's `asks` asks for its entry (TS2741). Each entry builds its request
through the description's `asks` and calls `readScoped` or `readUnscoped`, the one body of
[BEH-QD-789](#beh-qd-789-every-read-of-a-scoped-port-is-routed-by-its-leafs-row-in-the-leaf-needs-table). Span names, attribute maps and
span counts are those of a read per port, for every tag; a trace's frames name the builder's line as each entry's definition and
`readLeaf`'s dispatch line as its call site. `servePortRead` keeps `Effect.withSpan(d.span)`, since it answers a routed question
and is not a leaf read. Decided by `LEAF_READS` in `PortAccess.ts`, built by `leafRead` and read through `readLeaf`.

Pinned by `packages/core/test/PortAccess.test.ts` (the per-port table of "a read's defect error is its port description's", one row
per port, each keeping its title and its literals), `packages/core/test/PortAccess.tst.ts` and `pnpm typecheck`, which refuses a
missing entry. Specified in ADR-QD-211 (CCR-QD-490).

## BEH-QD-917: A record's port calls are its own, or the record says they are not retained

> **Invariant:** [INV-QD-473](../invariants.md#inv-qd-473-a-record-whose-calls-were-not-retained-reads-not-retained-never-an-empty-list)
>
> **See:** [ADR-QD-237](../decisions/237-the-devtools-source-is-fetch-based-states-its-connection-and-counts-its-gaps.md),
> [BEH-QD-228](#beh-qd-228-the-calls-are-read-back-through-a-tracer-not-a-sink),
> [BEH-QD-903](./24-decision-sink.md#beh-qd-903-a-decision-record-names-the-span-it-was-decided-in)

```ts
// @qadi/devtools (PortCalls.ts)
export type NotRetainedReason = "CacheHit" | "Coalesced" | "Evicted" | "NotCollected";
export type RecordCalls = Data.TaggedEnum<{
  Calls: { readonly calls: ReadonlyArray<PortCall> };
  NotRetained: { readonly reason: NotRetainedReason };
}>;
export const callsOf: (record: SinkRecord, log: PortCallLog) => RecordCalls;
// every PortCall row gains traceId, spanId and an optional parentSpanId;
// PortCallLog gains an optional evictedThrough
```

```
REQUIREMENT: Every port-call row MUST carry the `traceId` and `spanId` of its own span, and
             the `parentSpanId` of its span's parent when it has one.
REQUIREMENT: `callsOf(record, log)` MUST answer `Calls` or `NotRetained{ reason }`, deciding
             in this order: a record with no `spanId` is `NotCollected`; a record whose
             `at` is at or before `log.evictedThrough` is `Evicted`; a `spanId` the
             collector did not see is `NotCollected`; the rows whose `parentSpanId` is the
             record's `spanId` are `Calls`, in the order their spans started; otherwise a
             record whose `cache` is `"hit"` is `CacheHit`, one whose `cache` is
             `"coalesced"` is `Coalesced`, and any other is `Calls` of nothing.
REQUIREMENT: An empty `Calls` MUST appear only for a record whose evaluate span the
             collector saw, whose time is after every eviction, and which no cache
             answered: the evaluation provably made no call.
REQUIREMENT: A record whose `at` equals the start time of the newest evicted call exactly
             MUST read `NotRetained{ Evicted }`: adjacency resolves toward not-retained.
REQUIREMENT: `evictedThrough` MUST be the start time, in epoch milliseconds, of the newest
             call the collector's capacity bound evicted, and MUST be absent while none was.
REQUIREMENT: A coalesced waiter's compute MUST run under the claimant's span on every path
             of `decisionCacheLayer.getOrCompute`, so the port rows' `parentSpanId` is the
             claimant record's `spanId`, and the waiter's own record MUST read
             `NotRetained{ Coalesced }`.
REQUIREMENT: The collector's bound MUST be stated: `DEFAULT_PORT_CALL_CAPACITY` is 200
             calls against `DEFAULT_LOG_CAPACITY`'s 500 records, so a record past the
             collector's bound reads `NotRetained{ Evicted }`.
```

A decision's port calls were joined to it nowhere, so a cache hit or a coalesced waiter, which made
no calls of its own, read as "the evaluation called nothing", the one claim a reader debugging a
slow or wrong decision must be able to trust. The join is by parent span: the record names the span
it was decided in ([BEH-QD-903](./24-decision-sink.md#beh-qd-903-a-decision-record-names-the-span-it-was-decided-in)),
and each port span's parent is that span.

"Not retained" is a value, never an empty list, and there are four ways to be it. **`NotCollected`**:
no collector was wired, or the record has no span (no host tracer, BEH-QD-903), or the collector
never saw the evaluate span, so it cannot say. **`Evicted`**: the collector kept the newest 200
calls, the log keeps 500 records, so a busy process holds records whose calls are gone; `at` is the
evaluation's *start*, and a call's start is never earlier, so a record that started at or before the
newest evicted call may have lost some. **`CacheHit`** and **`Coalesced`**: the decision cache
answered, so no port was read for that record, and the calls belong to the evaluation that computed
the answer.

An empty `Calls` is therefore a positive statement, "this evaluation made no call", and the only one.
The dock's own per-port count ([BEH-QD-229](#beh-qd-229-the-panel-shows-the-counts-and-the-calls-and-says-which-is-which))
still says how many calls the process made; the rows say which.
