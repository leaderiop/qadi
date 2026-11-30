# 21 — Decision Cache

> **Document Control**
>
> | Property       | Value                                          |
> | -------------- | ---------------------------------------------- |
> | Document ID    | QADI-BEH-21                                    |
> | Revision       | 1.14                                            |
> | Effective Date | 2026-10-08                                     |
> | Status         | Effective                                      |
> | Author         | Qadi Engineering                               |
> | Classification | Functional Specification                       |
> | Change History | 1.14 (2026-11-29): BEH-QD-844: the refusal is the public KeyRefusal.TooLarge and the walk reads each size once (ADR-QD-221, CCR-QD-501)<br>1.13 (2026-11-28): BEH-QD-166's eviction names the native insertion order and says the validation rejects a negative or NaN capacity before eviction runs; BEH-QD-167 and BEH-QD-168 describe the snapshot key and `canonicalKey`'s sorted `Set`, and BEH-QD-168's listing is `Question`; BEH-QD-842 to BEH-QD-844 added: the snapshot rule, the refusal path and the bound (ADR-QD-216, CCR-QD-495)<br>1.12 (2026-11-21): BEH-QD-166's reasons for the validation say what an unvalidated capacity would do to the split eviction; INV-QD-379 linked (ARCH-114, CCR-QD-458)<br>1.11 (2026-11-19): BEH-QD-644's enforcement names the options-identity test (review IN-02)<br>1.10 (2026-11-19): BEH-QD-641..645 — the cache is asked the question and walks it; BEH-QD-166 names the walk (ARCH-108, CCR-QD-452)<br>1.9 (2026-11-12): BEH-QD-491 — a stale answer never re-enters a cleared cache; BEH-QD-439 names the superseded state (ARCH-79, ADR-QD-132, CCR-QD-422)<br>1.8 (2026-11-10): BEH-QD-439 — a shared computation answers everyone still waiting, and nobody else: a claim is joinable only while somebody waits on it, an abandoned computation caches nothing, and the last leaver still waits for a computation parked uninterruptibly (ARCH-68, ADR-QD-132, CCR-QD-410)<br>1.7 (2026-11-10): BEH-QD-166 states why a bad `capacity` is a defect where a port's `…Bounded(permits)` is typed; no behaviour change (ARCH-61, CCR-QD-403)<br>1.6 (2026-10-08): BEH-QD-166 — a completed entry is counted once toward `capacity`; the hit check, the join and the claim are one synchronous step (ARCH-45, CCR-QD-267)<br>1.5 (2026-10-07): BEH-QD-163/168 — `DecisionCacheKey` is replaced by `Question`; the options that are part of the key are the type `QuestionOptions` (ADR-QD-100, CCR-QD-189)<br>1.4 (2026-09-08): BEH-QD-168 corrected twice — `AuthSubject.roles`/`.permissions` are the built-in JS `Set`, not `effect/HashSet` (matching `DecisionCache.ts`'s own corrected doc comment); and the `DecisionCacheKey` listing and BEH-QD-163's requirement gained the `maxDepth` field they omitted, which is in the key for the same reason `action` is (CCR-QD-128)<br>1.3 (2026-08-23): BEH-QD-168 — the key carries the subject, not its id; amends BEH-QD-163 (ADR-QD-043, INV-QD-033, CCR-QD-058)<br>1.2 (2026-08-23): BEH-QD-167 — the key identifies the question structurally; the stringified key could collide (ADR-QD-042, INV-QD-030, CCR-QD-057)<br>1.1 (2026-08-20): `decisionCacheLayer` takes an optional `capacity`; BEH-QD-166 added<br>1.0 (2026-07-26): Initial release (CCR-QD-032) |

_Previous: [20 — Policy Simplification](./20-simplification.md)_

---

## BEH-QD-161: The cache is optional and absent by default

> **See:** [ADR-QD-031](../decisions/031-decision-cache.md)

```ts
export class DecisionCache extends Context.Service<DecisionCache, DecisionCacheShape>()(
  "qadi/DecisionCache",
) {}

export const decisionCacheLayer: (options?: {
  readonly capacity?: number;
}) => Layer.Layer<DecisionCache>;
```

```
REQUIREMENT: `DecisionCache` MUST NOT be a member of `EvaluationServices`.
             `evaluate` MUST read it with `Effect.serviceOption`, so an application
             that never provides it is unaffected and no existing caller's types
             change.
```

## BEH-QD-162: The trace is cached, never the decision

> **Invariant:** [INV-QD-025](../invariants.md#inv-qd-025-a-cache-hit-differs-from-a-miss-only-in-speed-and-identity)

```
REQUIREMENT: A cache MUST store the `Trace`. `evaluationId` and `durationMillis`
             MUST be stamped per call, on a hit as well as a miss.
```

Caching a `Decision` whole would hand two evaluations the **same** `evaluationId`, so
two log lines, two spans and two audit records would claim to be one event.
Correlating a decision with the request that made it is the one thing an identifier
is for ([ADR-QD-012](../decisions/012-deterministic-time-and-ids.md)).

```
REQUIREMENT: A hit MUST equal a miss in verdict, visible fields, obligations and
             trace, and MUST differ in `evaluationId`.
```

## BEH-QD-163: The key includes the subject

```
REQUIREMENT: The cache key MUST comprise the subject id, the policy, the resource,
             the action, and `maxDepth`.
```

> **Restated in CCR-QD-189.** The key is the public `Question` value (ADR-QD-100).
> Which options are in the question is the type `QuestionOptions`; `concurrency` and
> `evaluationId` are not, because they do not change the answer.

> **Extended in CCR-QD-128.** `maxDepth` is in the key for the same reason `action`
> is: it is an `evaluate` option, not part of the `Policy` or the subject, but it
> can still change the answer — the same subject asking the same policy with a
> shallower `maxDepth` can turn an `Allow`/`Deny` into `PolicyTooDeep`. Omitting it
> would let a shallow-limited caller's ask hit an entry a deeper-limited caller
> left behind, the same class of cross-question collision `resource` and `action`
> are already here to prevent. See the `Question` listing under
> [BEH-QD-168](#beh-qd-168-the-key-carries-the-subject-not-the-subjects-id).

> **Amended in CCR-QD-058.** "the subject id" is now **the subject** — see
> [BEH-QD-168](#beh-qd-168-the-key-carries-the-subject-not-the-subjects-id). An
> id identifies a subject only if it determines that subject's grants, which is
> false wherever a subject is rebuilt per request from a token.

A cache keyed on the policy alone would serve one subject's allow to another — the
same class of defect as an unbound hydration payload
([BEH-QD-146](./19-hydration.md)). A decision is *about* a subject, so any structure
holding decisions holds the subject too.

```
REQUIREMENT: `concurrency` MUST NOT be part of the key.
```

It cannot change the answer ([INV-QD-020](../invariants.md#inv-qd-020-concurrency-changes-lookups-never-decisions)),
so including it would split one entry into two for no reason.

```
REQUIREMENT: Two structurally equal resources with different property order MAY
             miss. They MUST NOT hit one another wrongly.
```

A miss costs an evaluation; a wrong hit costs an authorization.

> **Superseded in CCR-QD-057.** The permission is spent: they now **hit**, per
> [BEH-QD-167](#beh-qd-167-two-different-questions-never-share-an-entry). The
> second clause was the load-bearing one and it was the one that failed — the
> stringified key this permission existed to excuse could collide.

## BEH-QD-164: The lifetime is the caller's

```
REQUIREMENT: `decisionCacheLayer` MUST be a function returning a fresh cache, never
             a shared constant.
```

Provided per request the cache dies with the request; provided once at application
scope it lives for the process — not a leak across subjects, since the key includes
the subject.

> **Narrowed in CCR-QD-058.** "a revoked grant stays granted" is now only half
> true, and the half that matters is which. A grant revoked in the **subject**
> changes the key, so an application-scoped cache re-evaluates rather than
> serving the old allow. A grant revoked only in a **store the evaluation
> consults** stays cached. Application scope is safe against token downgrade and
> unsafe against backend revocation; per-request scope is safe against both
> ([BEH-QD-168](#beh-qd-168-the-key-carries-the-subject-not-the-subjects-id)).

```
REQUIREMENT: The cache MUST be provided around the unit of work, not around each
             evaluation.
```

`Effect.provide` builds a layer per execution, so piping it onto a single `evaluate`
yields a fresh empty cache every time — caching nothing while reading like code that
does. A silently-ineffective cache is worse than none, so this is a requirement with
a test rather than a note.

## BEH-QD-165: Worked example

```typescript
import * as Effect from "effect/Effect";
import { decisionCacheLayer, evaluate, hasRole } from "@qadi/core";

const canEdit = hasRole("editor");

// One request, many asks. The cache wraps the request; the evaluations are inside.
const handleRequest = Effect.gen(function* () {
  const first = yield* evaluate(canEdit);
  const second = yield* evaluate(canEdit); // no lookups, fresh evaluationId
  return [first.evaluationId, second.evaluationId] as const;
}).pipe(Effect.provide(decisionCacheLayer()));
```

## BEH-QD-166: `capacity` bounds the cache, validated at construction

> **See:** [ADR-QD-031, capacity addendum](../decisions/031-decision-cache.md#an-optional-capacity-evicted-fifo--not-the-ttl-rejected-below)

```
REQUIREMENT: `decisionCacheLayer`'s `capacity` option, when given, MUST be a
             non-negative integer. Any other value MUST fail the layer at
             construction, before any evaluation runs.
```

Eviction runs after a walk has settled and been stored. It deletes entries
from the front of the cache's insertion order, one handle per completed entry in
a native `Set`, which iterates in insertion order, until no more than `capacity`
are held. That loop stops on
`size <= capacity`, and neither a negative `capacity` nor `NaN` can satisfy it,
so either would evict every entry as it settled, a cache that silently retains
nothing. The validation rejects both before eviction can run, and a fractional
value with them. These are caller misconfiguration, not a runtime condition to
recover from, so this fails as a defect rather than a typed error. That is
unlike a port's `…Bounded(permits)`, whose `InvalidBoundedPermits` is typed: those
wrappers are derived for every port by `PortDerivation.ts`, whose layers already
carry an error channel, so a composition can report it, while the cache's and
the decision log's `capacity` is a constant the caller wrote.

> **Amended 2026-11-21 (ARCH-114, CCR-QD-458).** The paragraph above described the
> eviction loop the cache no longer has; the requirement is unchanged.

> **Restated 2026-11-28 (ADR-QD-216, CCR-QD-495).** The paragraph above is the
> eviction the cache has now: the 2026-11-21 loop split a `Chunk` and read a
> `NaN` count as zero, and both are gone with the `HashMap` the entries used to
> be held in. The requirement is unchanged, and so is the validation.

```
REQUIREMENT: Once the number of completed entries exceeds `capacity`, the
             oldest-inserted entry MUST be evicted — never an entry whose
             walk is still in flight.
```

> **Amended 2026-11-19 (ARCH-108, CCR-QD-452).** This requirement said `compute`, the computation a caller used to
> hand the cache. The cache now runs the walk of the question it is asked
> ([BEH-QD-642](#beh-qd-642-decisioncachelayer-walks-the-question-it-is-given)); the rule is unchanged.

```
REQUIREMENT: A completed entry MUST be counted once toward `capacity` however
             many fibers asked for it, and however the run loop interleaves
             them: a fiber that checks for a hit, is preempted, and finds the
             owner finished MUST hit rather than compute the key a second time.
             The hit check, the join and the claim are one synchronous step.
```

A joiner that checked `entries` in a step of its own, missed, and was preempted
while the owner completed found nothing in flight and claimed the key afresh:
the key was computed twice and appended to the insertion order twice, so a later
eviction of the stale copy removed a freshly recomputed entry. It was reproduced
under a lowered `References.MaxOpsBeforeYield` (a public knob) and not at the
default (ARCH-45 I5).

Eviction is FIFO (insertion order), not least-recently-used: recording an
access on every hit would cost every lookup something to buy a policy this
cache has no stated need for. `capacity` is unset by default — every behaviour
above this section holds unchanged when it is absent.

The bound and the order are
[INV-QD-379](../invariants.md#inv-qd-379-a-bounded-decision-cache-holds-at-most-capacity-entries-and-evicts-the-oldest-first).

## BEH-QD-167: Two different questions never share an entry

> **Invariant:** [INV-QD-030](../invariants.md#inv-qd-030-cache-key-uniqueness)
> **See:** [ADR-QD-042](../decisions/042-a-projection-is-not-an-identity.md)

```
REQUIREMENT: The key MUST identify the question structurally. Two distinct
             `Question` values MUST NOT resolve to one entry.
```

```
REQUIREMENT: Two equal questions MUST hit regardless of the order their
             properties were written in.
```

The key is a text snapshot of the question: `canonicalKey` of the five-part
tuple policy, subject, resource, action and `maxDepth`, taken when the lookup
runs ([BEH-QD-842](#beh-qd-842-a-cached-answer-is-for-the-question-as-it-stood-when-its-lookup-ran)),
and the cache compares that text in native `Map`s. `canonicalKey` writes two
values to one text exactly when `Equal.equals` says they are equal, over the domain
[ADR-QD-094](../decisions/094-a-port-is-described-once.md) states, with property
order and a `Set`'s member order ignored, so neither requirement above needs
anything else to hold. A value outside that domain gets no key at all, and the
question holding it is not cached
([BEH-QD-843](#beh-qd-843-a-question-the-key-cannot-read-is-walked-unshared-and-reported-as-a-miss)).

That last clause is what makes the first requirement true of a class instance.
`Equal.equals` compares one over its own and prototype keys, so a resource
holding `new Number(1)` and one holding `new Number(2)` were *equal*, and the
two questions shared an entry until the key was `canonicalKey`
([ADR-QD-216](../decisions/216-the-decision-cache-is-keyed-on-a-snapshot-of-the-question.md)).

This replaces a `JSON.stringify` key. The first requirement is the one that
matters: `stringify` maps a `Date` onto its ISO string, drops
`undefined`-valued and function-valued properties, and renders `NaN` as `null`,
so `{d: new Date(0)}` and `{d: "1970-01-01T00:00:00.000Z"}` were **one entry for
two questions** — and the second caller was handed the first's verdict.

That is not a cache inefficiency. It breaks
[BEH-QD-162](#beh-qd-162-the-trace-is-cached-never-the-decision)'s premise that
what is cached answers *this* question, and it makes
[INV-QD-025](../invariants.md#inv-qd-025-a-cache-hit-differs-from-a-miss-only-in-speed-and-identity)
false — a colliding hit differs from a miss in verdict, not only in speed and
identity.

The second requirement was previously a documented **miss**, defended as the
safe direction of a stringified key. It is now a hit, and safely: the key is a
text that agrees with structural equality over its domain, rather than a
serialization that happens to agree, and it sorts what has no order.

## BEH-QD-168: The key carries the subject, not the subject's id

> **Invariant:** [INV-QD-033](../invariants.md#inv-qd-033-a-cached-decision-belongs-to-the-grants-that-earned-it)
> **See:** [ADR-QD-043](../decisions/043-a-decision-is-computed-from-its-inputs.md)

```ts
export interface Question {
  readonly subject: AuthSubject;
  readonly policy: Policy;
  readonly resource: Resource | undefined;
  readonly action: string | undefined;
  readonly maxDepth: number;
}
```

```
REQUIREMENT: Two subjects with different grants MUST NOT share an entry,
             whatever their ids.
```

This amends [BEH-QD-163](#beh-qd-163-the-key-includes-the-subject), which
required "the subject id". An id identifies a subject only if it determines that
subject's grants, and in an HTTP application it does not: a `SubjectExtractor`
rebuilds an `AuthSubject` per request from a token, so a scoped token and a full
token for one user share an id and hold different permissions. Under an
application-scoped cache the first verdict won permanently — an allow leaking to
a downgraded token, or a denial trapping a full one.

```
REQUIREMENT: Two structurally equal subjects MUST still hit.
```

Stated because the fix would otherwise be indistinguishable from disabling the
cache. The key writes the whole subject, built-in `Set` grants included, so a
subject rebuilt per request from the same token is the same key.

> **Corrected in CCR-QD-128, restated in CCR-QD-495.**
> `AuthSubject.roles`/`.permissions` are
> `ReadonlySet<RoleName>`/`ReadonlySet<PermissionKey>` — the built-in JS `Set`,
> not `effect/HashSet`. That is not a gap: the key writes a `Set` as the sorted
> multiset of its members' keys (`canonicalKey`,
> [ADR-QD-094](../decisions/094-a-port-is-described-once.md)), so two subjects
> whose grants are equal in content but held in two `Set` objects key alike, and
> the order members were added in never matters. Until
> [ADR-QD-216](../decisions/216-the-decision-cache-is-keyed-on-a-snapshot-of-the-question.md)
> the cache compared the subject with `Equal.equals` and `Hash.hash` instead,
> which special-case a `Set` the same way (verified against `effect@4.0.0-rc.112`
> rather than assumed from the docs). `Question.ts`'s doc comment records the
> mechanism the cache has now.

Staleness is narrower than BEH-QD-164 implies and the boundary is worth stating:
a grant revoked in the **subject** changes the key and is picked up on the next
request; a grant revoked only in a **store the evaluation consults** is invisible
to the key and stays cached. Application scope is safe against token downgrade
and unsafe against backend revocation; per-request scope is safe against both.

## BEH-QD-842: A cached answer is for the question as it stood when its lookup ran

> **Invariant:** [INV-QD-447](../invariants.md#inv-qd-447-a-cached-answer-is-for-the-question-as-it-stood-when-its-lookup-ran), [INV-QD-030](../invariants.md#inv-qd-030-cache-key-uniqueness)
> **See:** [ADR-QD-216](../decisions/216-the-decision-cache-is-keyed-on-a-snapshot-of-the-question.md), [BEH-QD-167](#beh-qd-167-two-different-questions-never-share-an-entry), [BEH-QD-168](#beh-qd-168-the-key-carries-the-subject-not-the-subjects-id)

```
REQUIREMENT: The cache's key MUST be taken from the question as it stands when
             the lookup runs, once per lookup, before the cache is read and
             before any walk is claimed. An `Effect` that `getOrCompute`
             returned and that is run again MUST take the key afresh on each
             run.
```

```
REQUIREMENT: An object in the question (the subject, its `attributes` or its
             `roles` `Set`, the resource) that is changed in place after a
             lookup MUST be a different question at its next lookup, and an
             answer cached before the change MUST NOT answer it.
```

```
REQUIREMENT: The subject and the resource MUST NOT be remembered by the identity
             of the object that holds them, in a key, a hash or a memo.
```

The key was the live `Question`, and `questionOf` keeps the subject and the
resource by reference, so the key was the caller's own objects. Effect caches an
object's hash by identity and a pair's equality result by identity, so an allow
cached for `{ id: "d1", ownerId: "alice" }` was served again after
`doc.ownerId = "bob"`: the stored hash and the cached comparison still described
the object as it was. A fresh object equal to the changed one missed, because its
hash was new, so which answer a caller got depended on which of two equal objects
it held. In an authorization library that is a stale grant. The key is now a text
written when the lookup runs, and nothing about the object outlives it.

**What stays out of contract.** A key is taken once, at the start of the lookup.
Changing an object in the question *while its evaluation runs* is out of
contract: the walk reads the question as it is, and what it stores is stored
under the key taken before it began. A **policy** is an immutable value: the
key's text for a policy is read once per policy object, as `policyDepth`'s memo
also assumes, so a policy changed in place after it was first asked is not seen
either. Only the root policy is remembered, and a fresh but equal policy object
is read again and keys to the same text.

**The stated cost.** Because the subject and the resource are never remembered
by identity, the key reads the whole of both on every lookup, a hit as much as a
miss. A lookup therefore costs more the larger the subject's attributes and the
resource's fields are. The decision-cache bench measured the per-workload
figures, and
[ADR-QD-216](../decisions/216-the-decision-cache-is-keyed-on-a-snapshot-of-the-question.md)
(section i.1) records them with the host's noise stated. That cost is the price of
the key, not an inefficiency to be recovered by remembering either one.

**Enforcement**: `packages/core/test/DecisionCache.test.ts`'s
"an object changed in place is a new question at the next lookup (ADR-QD-216)"
(a resource, a reused subject's `attributes`, a `roles` `Set` that gains a role)
and "the snapshot key (ADR-QD-216)"'s "one effect run twice, its resource changed
in place between, misses the second time";
`packages/core/test/Question.test.ts`'s "remembers the policy and nothing else"
(a policy object read once however often it is asked, the subject and the
resource read on every call, and an object changed in place answering for its new
state at the next call).

## BEH-QD-843: A question the key cannot read is walked unshared and reported as a miss

> **Invariant:** [INV-QD-030](../invariants.md#inv-qd-030-cache-key-uniqueness), [INV-QD-448](../invariants.md#inv-qd-448-a-lookup-walks-one-bounded-key-and-probes-one-native-map)
> **See:** [ADR-QD-216](../decisions/216-the-decision-cache-is-keyed-on-a-snapshot-of-the-question.md), [BEH-QD-189](./25-inspection.md#beh-qd-189-a-lookup-reports-how-the-cache-answered)

```
REQUIREMENT: A question the key cannot read, and a question whose key would pass
             the bound, MUST be walked directly: not claimed, not joined to a
             walk in flight, not stored. Two concurrent asks of one such
             question MUST each walk it.
```

```
REQUIREMENT: The lookup of such a question MUST be counted once, as `miss`, and
             the record's `cacheOutcome` MUST be `miss`. `CacheOutcome` MUST NOT
             gain a member for it, and no span attribute or log line is added.
```

```
REQUIREMENT: Such a question MUST NOT disturb the cache: an entry already held
             stays, nothing is added, and a `clear` while it is walked leaves the
             cache empty once it settles.
```

A question the key cannot tell apart from another must not share an answer with
it. The cache keeps no answer for it and joins it to nothing, and the decision is
the one an uncached evaluation gives. `"miss"` stays true, in the sense
[BEH-QD-189](./25-inspection.md#beh-qd-189-a-lookup-reports-how-the-cache-answered)
gives it: the cache was consulted and did not have it. It is not an error and not
an outcome of its own, because `CacheOutcome` is on the wire and the metric's
description is part of its registry key.

**Refused:** any class instance in the subject, the resource or the policy (an ORM
entity, a `URL`, a boxed primitive, binary data, an `Error`, an Effect data type,
and `hasCustom` `params` holding one); a function or symbol value; a symbol key;
a cycle; a getter or proxy trap that throws; anything over the bound
([BEH-QD-844](#beh-qd-844-the-key-has-a-bound-and-a-question-over-it-is-refused)).
**Keyed as its base class:** a subclass of `Date`, `RegExp`, `Array`, `Set` or
`Map`, so a roles `Set` subclass still keys and still hits. **One limit carried
over from the port request key:** an object marked `Equal.byReference` is keyed by
its structure, because the mark lives inside `effect`.

This is breaking for a host that relied on the cache for an ORM entity as a
resource: it now runs uncached. It is the price of
[INV-QD-030](../invariants.md#inv-qd-030-cache-key-uniqueness) holding.

**Enforcement**: `packages/core/test/DecisionCache.test.ts`'s
"a question the key cannot read is walked unshared and reported as a miss (ADR-QD-216)"
(two resources holding different boxed numbers are two questions; a refused
question asked twice at once is walked twice, each reported as a miss; asked
twice it reports two misses and no hit) and "the snapshot key (ADR-QD-216)"'s
"a question the key refuses or bounds" (the cache left empty and a stored entry as
it was; a question over the bound walked on every ask; two concurrent asks neither
joined nor interrupted together; a `clear` while it is walked);
`packages/core/test/Question.test.ts`'s "never throws".

## BEH-QD-844: The key has a bound, and a question over it is refused

> **Invariant:** [INV-QD-448](../invariants.md#inv-qd-448-a-lookup-walks-one-bounded-key-and-probes-one-native-map)
> **See:** [ADR-QD-216](../decisions/216-the-decision-cache-is-keyed-on-a-snapshot-of-the-question.md), [BEH-QD-843](#beh-qd-843-a-question-the-key-cannot-read-is-walked-unshared-and-reported-as-a-miss)

```
REQUIREMENT: A question's key MUST be at most `QUESTION_KEY_BOUND` UTF-16 code
             units, 65536, and a question whose key would be longer MUST be
             refused, never truncated. The bound is a constant, not a setting.
             The refusal is `KeyRefusal.TooLarge`, the public member of
             `KeyRefusal`, carrying the path where the walk was and the limit
             (`QUESTION_KEY_BOUND`).
```

```
REQUIREMENT: The work done before a refusal MUST be proportional to the bound
             and not to the question: a container's size (an array's length, a
             `Set`'s size, twice a `Map`'s size, an object's own key count) and a
             string's or `RegExp`'s length MUST be checked against what the bound
             has left before any child or token is built.
```

```
REQUIREMENT: However the key is written, it MUST be the same text, and a
             refusal MUST name the same path.
```

`canonicalKey` keys a shared sub-tree at every place it occurs, so a key can be
exponentially longer than its question: an `allOf([x, x, x])` policy nested 18
deep ran 18.8 seconds and then refused as unreadable with "Invalid string length",
a cost unbounded in the input and a reason that misleads. The bound turns that
into a refusal, with the reason it is.

The bound was chosen by a fixed rule from a measurement: the smallest power of two
at least ten times the larger of the largest question a test caches and the largest
the bench asks, which is 65536
([ADR-QD-216](../decisions/216-the-decision-cache-is-keyed-on-a-snapshot-of-the-question.md)
(d)). It is 14 times the largest bench question. Two reads remain that are
proportional to a value's own size and not to the bound: one native own-key listing
per visited object, and a bigint's decimal conversion. A question holding either is
refused all the same.

The walk reads each size once. An array's `length` is read and coerced once and
feeds the size check and the frame alike, an array's children are built by index
and not for a claimed length, and a `Set` or `Map` is copied through its own
iterator for at most what the bound has left, so a size that answers small and then
huge, or a `size` that lies, cannot pass the check and then allocate
([ADR-QD-221](../decisions/221-a-port-request-key-walks-under-a-budget.md)). The
port request keys walk under a bound of their own, four times this one
([BEH-QD-847](06-services.md#beh-qd-847-a-port-request-key-over-its-bound-refuses-in-time-proportional-to-the-bound)).

**One text, written two ways.** The key is written by an encoder that owns the
common shapes (a primitive, a `Set` of primitives, a dense array and a plain
object, the last two to 32 containers deep) and by the plain `canonicalKey` walk
for everything else. The encoder writes byte for byte what the walk writes, and it
only ever answers a text within the bound: a refusal, a cycle, a hole, an extra own
key on an array, an `Equal` implementation, a symbol key, a read that throws, or a
text over the bound sends the whole rest of the question to the plain walk. So no
refusal, path or bound is the encoder's, and a property pins that the key equals
the tuple's `canonicalKey` for every question within the bound.

**Enforcement**: `packages/core/test/Question.test.ts`'s "questionKey (ADR-QD-216)"
(the agreement property over drawn policies, subjects and resources; "the bound":
one under, at and one over, growing each way; the astral character counted as two;
a resource attribute of a million elements, a resource of 100,000 `Set` members and
a sub-object shared at each of 20 levels refused after at most the bound or twice
it of reads), "questionKey writes the subject and the resource without the walk's
frames" and "questionKey writes arrays and nested objects without the walk's
frames", and "the question key reads an array length once" (a length that coerces
anew on every read is coerced once); `packages/core/test/PortKey.test.ts`'s
"walkKey — the budget (ADR-QD-216)" (exact at the boundary; the same text and the
same refusal as `canonicalKey`) and "a port request key walks under a budget" (the
reads each size costs); `packages/core/test/PortKeyAbort.test.ts`'s question rows
(a length that grows after it is read, and a `Set` that reports no members and never
ends, each refused in a child process rather than aborting it).

## BEH-QD-439: A shared computation answers everyone still waiting, and nobody else

> **Invariant:** [INV-QD-025](../invariants.md#inv-qd-025-a-cache-hit-differs-from-a-miss-only-in-speed-and-identity)
> **See:** [ADR-QD-132](../decisions/132-a-shared-computation-is-joinable-only-while-awaited.md)

```
REQUIREMENT: Concurrent asks of one question MUST run its computation once,
             and every one of them MUST receive that computation's exit,
             a failure included.
```

```
REQUIREMENT: A waiter that leaves MUST NOT interrupt the shared computation
             while another fiber still waits on it.
```

```
REQUIREMENT: When the last waiter leaves, the computation MUST be interrupted
             and no later ask may join it. An ask that was never interrupted
             MUST NOT receive an interruption, whether or not a port holds the
             computation in an uninterruptible region.
```

```
REQUIREMENT: A computation every waiter has abandoned, or that a reset
             superseded, MUST write nothing into the cache, whatever its exit.
```

The regime lives in a package-private module, `SharedComputation.ts`, generic
over its key; `DecisionCache` is its one adapter and keeps its three methods.
A claim has one closed standing: Live, Superseded (a reset made its answer
stale, [BEH-QD-491](#beh-qd-491-a-stale-answer-never-re-enters-a-cleared-cache))
or Abandoned (nobody is left waiting). Only a Live claim's exit is remembered.

The third requirement was found red (issue #64 follow-up, ARCH-68). A port can
park the computation in an uninterruptible region: a connection checkout, an
acquire, a finalizer. There the last leaver's interrupt is only recorded until
the region ends. The abandoned claim stayed in flight, so a fresh ask for the
same question joined it and resolved interrupted without ever being cancelled.
Now the step that sees the last waiter leave also removes the claim, so the
fresh ask starts its own computation. The abandoned computation's exit is
dropped rather than cached: a fresh claim may already be computing the same
key, and writing both would append it to the insertion order twice
([BEH-QD-166](#beh-qd-166-capacity-bounds-the-cache-validated-at-construction)).

**The stated cost.** `Fiber.interrupt` waits for its target to exit, so the
last waiter to leave still waits until a computation parked uninterruptibly
leaves that region, exactly as before. Only the fresh ask no longer waits on
it. In that window the question may be computed twice; only the fresh
computation answers or is cached.

**Enforcement**: `packages/core/test/SharedComputation.test.ts` pins the regime
with plain keys and latched computations: one key coalesces and a join still
waiting is counted, a failure settles every waiter, one of two waiters leaving
leaves the computation running, every waiter leaving interrupts it, and the two
"abandon" tests: a fresh ask never joins a computation every waiter has
abandoned, and an abandoned computation writes nothing. Its "stale-last race",
"stale-first race", "two-key race" and "parked-uninterruptible race" pin the
superseded standing the same way.
`packages/core/test/DecisionCache.test.ts`'s "issue #64, uninterruptible
regime" test pins the third requirement through `evaluate`, and its two
"REGRESSION PIN for issue #64" tests the idle, interruptible case.

## BEH-QD-491: A stale answer never re-enters a cleared cache

> **Invariant:** [INV-QD-307](../invariants.md#inv-qd-307-a-superseded-claims-exit-never-settles-and-its-waiters-are-still-answered-exactly-once)
> **See:** [ADR-QD-132](../decisions/132-a-shared-computation-is-joinable-only-while-awaited.md), [BEH-QD-190](./25-inspection.md#beh-qd-190-a-cache-can-be-emptied)

```
REQUIREMENT: A computation in flight when `clear` runs MUST NOT write its
             answer into the cache, whatever its exit and whether it settles
             before or after a computation started after the flush.
```

```
REQUIREMENT: An ask after `clear` MUST compute afresh rather than join a
             computation that was in flight when `clear` ran, and every fiber
             already awaiting such a computation MUST still receive its exit
             exactly once.
```

The rule is `SharedComputation`'s: a reset supersedes every in-flight claim, and
`clear` calls it in the same step that empties the entries.
[BEH-QD-190](./25-inspection.md#beh-qd-190-a-cache-can-be-emptied)'s "MUST NOT
cancel" is why the waiters are answered rather than failed.

**Enforcement**: `packages/core/test/SharedComputation.test.ts`'s
"stale-last race", "stale-first race", "two-key race" and
"parked-uninterruptible race" tests, and its
"PROPERTY: a reset supersedes its claims"
(a model-based property, seed 3101, 300 runs, laws checked after every step).
`packages/core/test/DecisionCache.test.ts`'s
"a clear mid-compute is not undone by that compute finishing last, with the stale answer"
and its third-ask pin, unchanged, through `evaluate`.

## BEH-QD-641: The cache is asked the question, and how the walk runs

> **Invariant:** [INV-QD-367](../invariants.md#inv-qd-367-no-caller-can-pair-a-cache-key-with-a-computation)
> **See:** [ADR-QD-174](../decisions/174-a-decision-cache-is-asked-the-question.md), [ADR-QD-031](../decisions/031-decision-cache.md)

```
REQUIREMENT: `DecisionCacheShape.getOrCompute` MUST take the `Question` and,
             optionally, `Pick<EvaluateOptions, "concurrency">`, and nothing
             else. An `Effect`, a function returning one, or a third argument
             MUST be a compile error.
```

The refusal is TypeScript's weak-type rule (TS2559): the options type has only
optional properties, and a value that shares none of them is refused. An option
added later under a name an `Effect` also carries would weaken it, which is why
the negatives are pinned.

**Enforcement**: `packages/core/test/DecisionCache.tst.ts` (`tstyche`), read
through `Params<F>` with positive controls, so each negative can fail.

## BEH-QD-642: `decisionCacheLayer` walks the question it is given

> **Invariant:** [INV-QD-368](../invariants.md#inv-qd-368-a-trace-the-cache-settles-under-a-question-is-the-walk-of-that-question)
> **See:** [ADR-QD-174](../decisions/174-a-decision-cache-is-asked-the-question.md), [ADR-QD-132](../decisions/132-a-shared-computation-is-joinable-only-while-awaited.md)

```
REQUIREMENT: On a miss, `decisionCacheLayer` MUST run the walk of the very
             question it was asked, so every trace it stores answers its own
             key.
```

**Enforcement**: `packages/core/test/DecisionCache.test.ts`'s
"concurrency and the cache compose without either changing the answer" and
"the same question asked with two concurrencies is one entry, in both orders";
`pnpm mutation` (`stryker.config.mjs`) mutates `DecisionCache.ts`.

## BEH-QD-643: `concurrency` reaches the walk and never the key

> **Invariant:** [INV-QD-368](../invariants.md#inv-qd-368-a-trace-the-cache-settles-under-a-question-is-the-walk-of-that-question), [INV-QD-020](../invariants.md#inv-qd-020-concurrency-changes-lookups-never-decisions)
> **See:** [ADR-QD-174](../decisions/174-a-decision-cache-is-asked-the-question.md), [ADR-QD-026](../decisions/026-concurrent-evaluation.md)

```
REQUIREMENT: The same question asked with two concurrencies MUST be one cache
             entry, and the walk MUST run with the `concurrency` of the caller
             that claims it.
```

```
REQUIREMENT: A caller that joins a walk already in flight MUST share it: its
             own `concurrency` is unused, and the claimant's governs.
```

`concurrency` changes how many lookups a walk makes, never its answer, so a
joiner loses nothing by sharing a walk run another way.

**Enforcement**: `packages/core/test/DecisionCache.test.ts`'s
"the same question asked with two concurrencies is one entry, in both orders",
"concurrency crosses the cache into the walk; a sequential ask then hits" and
"a coalesced joiner's concurrency is unused: the claimant's governs the one walk, in both orders".

## BEH-QD-644: `decideQuestion` hands the cache the question alone

> **Invariant:** [INV-QD-367](../invariants.md#inv-qd-367-no-caller-can-pair-a-cache-key-with-a-computation)
> **See:** [ADR-QD-174](../decisions/174-a-decision-cache-is-asked-the-question.md), [BEH-QD-189](./25-inspection.md#beh-qd-189-a-lookup-reports-how-the-cache-answered)

```
REQUIREMENT: With a cache wired, `decideQuestion` MUST hand it the question and
             its own options object, and nothing it computed. With none, it
             MUST walk the same question with the same `concurrency`, and the
             record's `cache` stays absent.
```

**Enforcement**: `packages/core/test/Lifecycle.test.ts`'s
"the question it returns is the cache key and the record's request half" (a
cache that wraps `decisionCacheLayer()` records the key it is asked) and
"the cache is handed the caller's own options object, not a copy of it" (the
same wrapper records `options` and asserts it is the object the caller passed);
`packages/core/test/DecisionSink.test.ts`'s
"no cache wired is absent, which is not the same as a miss";
`packages/core/test/Evaluate.test.ts`'s
"concurrency performs MORE lookups, or it is doing nothing" (no cache wired).

## BEH-QD-645: A host-written cache answers with its own trace

> **Invariant:** [INV-QD-367](../invariants.md#inv-qd-367-no-caller-can-pair-a-cache-key-with-a-computation)
> **See:** [ADR-QD-174](../decisions/174-a-decision-cache-is-asked-the-question.md), [ADR-QD-099](../decisions/099-entry-points-are-a-closed-list.md)

```
REQUIREMENT: `DecisionCacheShape` stays public and unsealed. An implementation
             a host writes MUST answer with a trace for exactly the question it
             is given.
```

```
REQUIREMENT: Core MUST NOT export the walk. A host cache wraps
             `decisionCacheLayer()` and delegates to it.
```

BEH-QD-641 guarantees what a caller can hand the cache, not what an
implementation returns. A host-written cache that answered with another
question's trace would break ADR-QD-031's boundary, and nothing in core stops
it: the owner chose not to seal the service (ADR-QD-174).

**Enforcement**: `packages/core/test/DecisionCache.tst.ts`'s
`@ts-expect-error` on exporting `walk` from core's barrel;
`packages/core/test/Lifecycle.test.ts`'s cache, which wraps
`decisionCacheLayer()`; the upgrade guide's 0.13 example, compiled by
`check-website-doc-examples.mjs`.

---

_Previous: [20 — Policy Simplification](./20-simplification.md)_
