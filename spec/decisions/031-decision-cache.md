# ADR-QD-031 — A cache stores the trace, not the decision, and the key is the security boundary

> **Document Control**
>
> | Property       | Value                                          |
> | -------------- | ---------------------------------------------- |
> | Document ID    | QADI-ADR-031                                   |
> | Revision       | 1.5                                            |
> | Effective Date | 2026-10-07                                     |
> | Status         | Accepted                                       |
> | Author         | Qadi Engineering                               |
> | Classification | Architectural Decision                         |
> | Change History | 1.5 (2026-11-28): INV-QD-022's link follows its restated heading (CCR-QD-496)<br>1.4 (2026-11-28): note: the decision cache keys on a snapshot (CCR-QD-495)<br>1.3 (2026-11-19): amendment — the cache is asked the question alone and walks it itself (ARCH-108, ADR-QD-174, CCR-QD-452)<br>1.2 (2026-10-07): the key is the `Question` and its listing is corrected to `subject + policy + resource + action + maxDepth`; a readiness probe never consults the cache (ADR-QD-100, CCR-QD-189). 1.0 (2026-07-26): Initial release (CCR-QD-032). 1.1 (2026-08-19): `decisionCacheLayer` takes an optional `capacity`, FIFO-evicted once exceeded. |

---

## Context

A GraphQL request resolving forty fields may ask the same question forty times: same
subject, same policy, same resource. Each ask costs the attribute and relationship
lookups the policy needs, against the caller's own store.

The [roadmap](../roadmap.md) has carried this under *Under consideration* with the
objection stated: *"The hazard is staleness: an attribute that changes mid-request
would be read once and reused, which is a correctness change dressed as an
optimisation. Would need a clearly scoped lifetime."*

Worth saying what is **already** solved, so this does not duplicate it.
`@qadi/react` caches through the atom graph: one evaluation per policy, shared by
every component asking, invalidated explicitly
([ADR-QD-014](./014-react-via-atoms.md)). The case left over is server-side — one
request, many asks, no React.

## Decision

**An optional `DecisionCache` service. Absent by default. It stores the `Trace`, and
its key includes the subject.**

```ts
export class DecisionCache extends Context.Service<DecisionCache, DecisionCacheShape>()(
  "qadi/DecisionCache",
) {}

export const decisionCacheLayer: () => Layer.Layer<DecisionCache>;
```

`evaluate` reads it with `Effect.serviceOption`, so it is genuinely optional: the
service is not in `EvaluationServices`, no existing caller's types change, and an
application that never provides it behaves exactly as it did.

### It caches the `Trace`, not the `Decision`

This is the part that is not obvious, and getting it wrong would break the one thing
an identifier exists for.

A `Decision` carries `evaluationId` and `durationMillis`. Caching it whole would
hand the **same `evaluationId` to two different evaluations** — so two log lines,
two spans, two audit records would claim to be the same event, and correlating a
decision with the request that made it would stop working. `EvaluationId` exists to
make traces testable and correlatable
([ADR-QD-012](./012-deterministic-time-and-ids.md)); a cache that duplicated ids
would quietly undo it.

So the cache stores the `Trace` — the pure result of walking the policy — and
`evaluate` re-stamps a fresh `evaluationId` and a fresh `durationMillis` around it.
A cache hit is therefore **indistinguishable from a fresh evaluation except that it
was faster**, which is the only difference a cache is entitled to make.

### The key includes the subject, and that is a security boundary

```
subject + policy + resource + action + maxDepth
```

> **Amended in CCR-QD-189 (ADR-QD-100).** The listing above was stale twice over (ADR-QD-043 replaced `subjectId` with the subject; CCR-QD-128 added `maxDepth`). The key is now the public `Question` value, built once by `questionOf`. A readiness probe never consults the cache: a cache with no TTL turns a probe into a constant.

> **Amended in CCR-QD-452 (ADR-QD-174).** The pairing of a key with the trace stored under it used to hold only because the one caller, `decideQuestion`, handed `getOrCompute` the walk of the same question. The cache is now asked the question alone, `getOrCompute(question, options?)`, and `decisionCacheLayer` walks the question it is given, so no caller can store a trace under a key it does not answer. `concurrency` reaches the walk through `options` and is still not part of the key. The key, and why it is the security boundary, are unchanged. A host-written cache must answer for exactly the question it is given ([ADR-QD-174](./174-a-decision-cache-is-asked-the-question.md)).

> **Amended (2026-11-28, CCR-QD-495):** the key is no longer the live `Question` compared with `Equal.equals`. The cache is keyed on a text snapshot of the question, `canonicalKey` of the five-part tuple taken when the lookup runs, and holds it in a native `Map` ([ADR-QD-216](./216-the-decision-cache-is-keyed-on-a-snapshot-of-the-question.md)). An object changed in place after a lookup is a different question at the next one, and a question the key cannot read, or one over its bound, is walked without being cached. The cache's purpose, its scope and the rule that the key includes the subject are unchanged; the trace is still what is stored.

A cache keyed on the policy alone would serve one subject's allow to another. That is
the same class of defect as the hydration payload
([INV-QD-022](../invariants.md#inv-qd-022-a-hydrated-decision-belongs-to-the-subject-that-hydrates-it-and-is-read-only-by-that-subject))
and it is worth stating twice: a decision is *about* a subject, so any structure
holding decisions has to hold the subject too.

The key is built by stringifying, which makes two structurally equal resources with
different property order **miss** rather than hit. That is the safe direction — a
miss costs an evaluation, a wrong hit costs an authorization — and it is documented
rather than optimised.

### The lifetime is the caller's, and the hazard lives there

`decisionCacheLayer()` returns a **fresh** cache each call. Provide it per request and
the cache dies with the request. Provide it once at application scope and it lives for
the process — which is not a leak across subjects, because the key includes the
subject, but *is* staleness: a revoked grant stays granted until the process restarts.

Qadi cannot choose this. It has no notion of a request boundary, and inventing one
would be inventing a framework. So the layer is a function rather than a value —
`decisionCacheLayer()` at a call site reads as "make a cache here", where a
`decisionCacheLive` constant would read as "the cache", and the difference is exactly
the mistake this section warns about.

**Shrinking the window on revocation, for an application-scoped cache.** `@qadi/react`'s
surface got a first-class primitive for this — `invalidate` clears the client-side
`DecisionCache` before reactivity re-runs, and that ordering is the whole fix
(`QadiAtoms.ts`). The server-side story is the same shape, deliberately left to the
caller rather than built in, for the reason this section already gives: Qadi has no
notion of *when* a grant was revoked, only whoever wired the resolver does. Two
procedures follow from `DecisionCacheShape`'s own surface, and either is correct;
which one to reach for is an operational trade-off, not a Qadi decision:

- **`cache.clear`** — drops every entry, subject-by-subject and policy-by-policy alike,
  the moment the revocation is known. Correct always, and the only option when the
  revoking system cannot name which subject or resource was affected (a role
  definition changing under many subjects at once, say). Costs a full re-evaluation of
  every subject's next request, not just the revoked one's.
- **Rebuilding the layer** — tearing down and re-providing a fresh
  `decisionCacheLayer()` has the same effect as `clear` and no advantage over it for
  this purpose; it is the right call only when the cache is being resized
  (`capacity`) or reconfigured, not as a revocation primitive in its own right.

Neither procedure is selective by subject or resource — `DecisionCacheShape` has no
`invalidate(key)` counterpart to the React atom's targeted clear, so an
application-scoped cache trades that precision for simplicity. A caller needing to
revoke one subject without paying for every other subject's next miss has no primitive
for it today; recorded here rather than silently accepted (MK-04).

**And there is a sharper trap, found while testing.** `Effect.provide` builds a layer
per *execution*, so

```ts
evaluate(p).pipe(Effect.provide(decisionCacheLayer()))
```

gets a fresh empty cache on every run: it caches nothing, while reading exactly like
code that does. The cache has to be provided around the **unit of work** — the
request — with the evaluations inside it. The test suite asserts the trap as well as
the correct shape, because a silently-ineffective cache is worse than none: it costs
the same lookups and reports success.

### An optional `capacity`, evicted FIFO — not the TTL rejected below

`decisionCacheLayer({ capacity })` bounds how many completed entries `entries` holds;
once exceeded, the **oldest-inserted** entry is evicted. Unset, the cache is unbounded,
exactly as it always was — this is additive, not a change to the existing default.

Worth separating from "A TTL on entries", rejected below, because the two are
different mechanisms answering different questions. A TTL bounds *how long* an entry
may answer for, which is a claim about the caller's tolerance for staleness and needs
a clock — the objection that sank it. A `capacity` bounds *how many* entries a cache
may hold at once, which needs no clock at all: eviction order is insertion order, a
sequence the cache already produces deterministically, not wall-clock time. It says
nothing about staleness and changes nothing about which of two structurally-equal
answers a hit returns — only how long an entry survives before eviction makes it a
miss again. INV-QD-025 (a cached decision agrees with an uncached one) holds
identically whether or not `capacity` is set.

The gap this closes: "provide it once at application scope" (below) was already
documented as a staleness trade-off a caller can choose to accept — it was never
documented as an *unbounded memory growth* trade-off, because until this revision
there was no way to accept one without the other. `capacity` lets a caller running a
long-lived cache take the staleness trade-off without also taking the memory one.

## Alternatives considered

**On by default, with a documented lifetime.** Rejected outright. Every default in
this library is the safe one, and a cache changes *when* data is read — which is a
correctness change however the docs describe it.

**A TTL on entries.** Rejected: a time-bounded cache needs a clock, so it needs a
determinism story against
[INV-QD-008](../invariants.md#inv-qd-008-evaluation-is-reproducible-given-the-same-history),
and "stale for at most 5 seconds" is a claim about the caller's tolerance that Qadi
cannot make. A request-scoped cache needs no clock at all, which is why the scope is
the caller's rather than the duration.

**Cache the resolver instead of the decision.** Genuinely attractive — memoising
`AttributeResolver.resolve` would help every policy at once, and it is a smaller
surface. Rejected for now because it would silently repeal
[INV-QD-005](../invariants.md#inv-qd-005-short-circuit-preservation)'s test strategy:
the suite counts resolver invocations to prove branches were skipped, and a resolver
cache makes that count mean something else. Left as a note rather than done badly.

**Put the cache in `EvaluateOptions`, beside `concurrency`.** Considered, since both
are request-scoped and `concurrency` set the precedent. Rejected: a cache is shared
*mutable* state with a lifetime, which is what a `Layer` models and what an options
record does not. `concurrency` is a number.

## Consequences

INV-QD-025 carries the guarantee: a cached decision equals an uncached one in
verdict, visible fields, obligations and trace, and differs in `evaluationId` — the
last asserted positively, because equality there would be the defect.

The honest limits. A cache helps only when the same question repeats, so it does
nothing for `filter`, which varies the resource per element, and nothing for
`decideSubjects`, which varies the subject. It is for the request that asks one
question many times, and the ADR says so rather than implying a general speedup.

---

_Related: [ADR-QD-012](./012-deterministic-time-and-ids.md) · [ADR-QD-014](./014-react-via-atoms.md) · [INV-QD-008](../invariants.md#inv-qd-008-evaluation-is-reproducible-given-the-same-history) · [Roadmap](../roadmap.md)_
