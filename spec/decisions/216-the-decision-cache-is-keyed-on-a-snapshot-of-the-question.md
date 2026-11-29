# ADR-QD-216 — The decision cache is keyed on a snapshot of the question

> **Document Control**
>
> | Property       | Value                                          |
> | -------------- | ---------------------------------------------- |
> | Document ID    | QADI-ADR-216                                   |
> | Revision       | 1.4                                            |
> | Effective Date | 2026-11-28                                     |
> | Status         | Accepted — amends ADR-QD-031; amended 2026-11-29 (CCR-QD-501)                   |
> | Author         | Qadi Engineering                               |
> | Classification | Architecture Decision Record                   |
> | Change History | 1.4 (2026-11-29): amended by ADR-QD-221: the question key's refusal is the public KeyRefusal.TooLarge and the walk reads each size once (CCR-QD-501)<br>1.3 (2026-11-28): (i.1) Run 4: the cost re-measured on the source as closed, 2 of 10 workloads over, and the cost accepted is those two (CCR-QD-495)<br>1.2 (2026-11-28): (h) a dated measured verdict and the mutation close, the Consequences and the Related line link INV-QD-447, INV-QD-448 and BEH-QD-842 to BEH-QD-844 (CCR-QD-495)<br>1.1 (2026-11-28): (i.1): the gate failed in three runs (7, 3 and 6 workloads over +5%); the encoder is widened to arrays and nested objects; the owner accepted the measured cost<br>1.0 (2026-11-28): born (CCR-QD-495)            |

---

## Context

The decision cache and its in-flight table (`SharedComputation.ts`) used the live `Question` object as an
Effect `HashMap` key. `questionOf` keeps the subject and the resource by reference, so the key was the
caller's own objects. [ADR-QD-042](./042-a-projection-is-not-an-identity.md) chose that on the ground that
`Equal` and `Hash` compare plain objects structurally, and that choice was never wrong about plain objects
read once. It is wrong about an object read twice. Three defects follow, each shown by a probe on the base:

**An answer outlives the object it was computed for.** Effect caches an object's hash by identity
(`Hash.ts:131`, `hashCache.get(self)`) and a pair's equality result by identity (`Equal.ts:237`, a `WeakMap`
of results). An Allow cached for `doc = { id: "d1", ownerId: "alice" }` is therefore served again after
`doc.ownerId = "bob"`: the stored hash and the cached comparison still describe the object as it was. The same
happens for a reused `AuthSubject` whose `attributes` object, or whose `roles` `Set`, changes in place. A fresh
object equal to the changed one misses, because its hash is new, so the answer depended on which of two equal
objects the caller held. In an authorization library that is a stale grant.

**Colliding keys make each lookup scan.** Effect's string hash is unseeded djb2 (`Hash.ts:448`), and equal-length
colliding blocks compose, so `2^k` resource ids hash alike, and so do the questions holding them. A `HashMap`
collision node is scanned linearly and each entry compared with `Equal.equals`
(`internal/hashMap.ts:334-335`), so one lookup does work proportional to the colliding entries stored, each a
structural compare. On the base a hit among 1,024 colliding resource ids costs about 455 µs against 7.6 µs for a
plain hit.

**Two questions share an entry.** `Equal.equals({ a: new Number(1) }, { a: new Number(2) })` is `true`: `Equal`
compares a class instance over its own and prototype keys, so boxed primitives and binary data collide.
[INV-QD-030](../invariants.md#inv-qd-030-cache-key-uniqueness), that distinct questions cannot share a key, was
false on the base for any class instance.

[ADR-QD-094](./094-a-port-is-described-once.md)'s ARCH-65 amendment had already done this work for the port
request: a text key, `canonicalKey` (`PortKey.ts`), injective against `Equal.equals` over a stated domain and
refusing what it cannot read. This record keys the cache on the same text.

## Decision

**(a) The key.** `questionKey(question)` is `canonicalKey` of the five-part tuple policy, subject, resource,
action, `maxDepth`, in that order. It is a text snapshot of the question taken when the lookup runs, so an
object changed afterwards is a different question at the next lookup. Injectivity is `canonicalKey`'s own
(its agreement with `Equal.equals`, ADR-QD-094's ARCH-65 law) and is not argued again; a property pins that
`questionKey` equals the tuple's `canonicalKey` for every question within the bound (d), and that it refuses
whenever the tuple's `canonicalKey` does.

**(b) The refusal type.** `QuestionKeyRefusal` is a package-private closed union of the public `KeyRefusal` and
one `TooLarge { path, limit }` member. `KeyRefusal`, `describeKeyRefusal` and `canonicalKey`'s signature do not
move, so no export changes, `spec/overview.md` is untouched and the API-surface and packed-install gates see
nothing new.

**(c) The memo.** A module-scope `const` `WeakMap` from the root policy object to its key result, a refusal
included, so an unreadable or oversize policy costs one walk per object. It mirrors `Policy.ts`'s `depthMemo`:
a policy is an immutable value, and a policy changed in place after it was first asked is out of contract, as
`depthMemo` already assumes. The subject and the resource are **never** memoised by identity: that would be
the defect itself. The memo is a `const`, so the module-state budget (§6, `let` and `var` only) does not move.

**(d) The bound.** `canonicalKey` is exponential on a shared acyclic sub-tree, because it keys the sub-tree at
every place it occurs: an `allOf([x, x, x])` policy nested 18 deep ran 18.8 s on the base and refused as
`Unreadable` with "Invalid string length", a cost unbounded in the input and a reason that misleads. The key
therefore has a bound, and the bound is a refusal.

- `QUESTION_KEY_BOUND` is **65536** UTF-16 code units for the whole key. It is not a user setting.
- It was chosen by a fixed rule from the measurement in the phase bench note (`102-BENCH.md`): the smallest
  power of two at least ten times the larger of the largest cached test question (348 code units, over 1,289
  lookups in the whole suite and the acceptance suite, none refused) and the largest bench question (4,689, the
  64-row `rules` policy); ten times 4,689 is 46,890, whose next power of two is 65,536, the ceiling the rule
  allows. It is 14 times the largest bench question and 188 times the largest test question.
- `PortKey.ts`'s walk gains an optional length budget through a package-private walker that is generic in its
  overflow error. `canonicalKey` calls it with no budget and `E = never`, so its type, its behaviour and the
  ports are unchanged, and no assertion is needed. The policy part is keyed with the full bound and memoised;
  the rest is keyed with the bound minus the policy token's length.
- The budget counts each visited value's least contribution to the final text: a leaf's token length, at least
  two for a container, a key name's length plus one. The count is at most the final length and at least the
  number of visits, so the work before a refusal is O(bound) whether the input is deep, wide or shared, and an
  accepted key is at most the bound in UTF-16 code units.
- **The eager-allocation finding** (decided autonomously). A budget that is charged as tokens are built still
  allocates what a huge container holds before it can refuse: a 1,000,000-element array, or a very long string.
  Under a budget, a container's size (an array's length, a `Set`'s size, twice a `Map`'s size, an object's own
  key count) and a string's or a `RegExp`'s length are therefore checked against the remaining budget **before**
  any child or token is built. Two limits remain, and they are O(the value's own size), not O(bound): one native
  own-key listing per visited object, and a bigint's decimal conversion. A question holding either is refused
  all the same; the cost of reaching the refusal is what is not bounded by the constant.

**(e) When the key is taken.** Once per lookup, synchronously, inside `Effect.suspend` at the top of the effect
`getOrCompute` returns, before the claim step. "At the top of `getOrCompute`" is read as when the lookup runs,
not when `getOrCompute` is called: an `Effect` value can be run again (a retry), and each run takes a fresh
snapshot. The hit check reads the snapshot, and ARCH-45's one synchronous claim step
([ADR-QD-132](./132-a-shared-computation-is-joinable-only-while-awaited.md)) is untouched. The walk still reads
the live question: changing an object in the question while its evaluation runs is out of contract.

**(f) A question the key refuses.** It is walked directly: no `settle`, no in-flight claim, no coalescing with a
concurrent identical ask, nothing remembered. The lookup counter is updated once, as `"miss"`, and the record's
`cacheOutcome` is `"miss"`, which stays true: the cache was consulted and did not have it. `CacheOutcome` and
the metric's description literal are not edited (the description is part of the registry key), and no span
attribute or log line is added.

- **Refused:** any class instance in the subject, the resource or the policy (an ORM entity, a `URL`, a boxed
  primitive, binary data, an `Error`, an Effect data type, and `hasCustom` `params` holding one); a function or
  symbol value; a symbol key; a cycle; a throwing getter or proxy trap; anything over the bound.
- **Keyed as its base class:** a subclass of `Date`, `RegExp`, `Array`, `Set` or `Map`, as `canonicalKey`
  already reads it, so a roles `Set` subclass still keys and still hits.
- **One limit carried over from `PortKey.ts`:** an object marked `Equal.byReference` is keyed by its structure,
  because the mark lives inside `effect`.

**(g) The tables.** `DecisionCache` holds native `Map`s in insertion order, laid out as (h) says. FIFO eviction after a
successful settle deletes keys from the front of the map's own order until `size <= capacity`, with no branch a
test cannot reach (ARCH-114: no `keys().next().done` guard). `size` is the map's size; `clear` clears it and
resets the shared table in one synchronous step. The separate insertion-order `Chunk` is deleted, and the "one
append per insert" reasoning with it, because a settled key cannot be set twice (the hit check precedes any
claim, and `clear` supersedes in-flight claims). `SharedComputation`'s in-flight table is a closure-local native
`Map` over a string key (`makeSharedComputation<K extends string, A, E>`); `Standing`, `afterReset`,
`afterLastLeave`, the one synchronous claim step, the settle-then-forget-then-done order of `onExit` and the
last-leaver rule do not move, so ADR-QD-132's staleness and supersede rules hold word for word. No Effect
`HashMap`, `Hash`, `Equal` or `Chunk` stays on the key path. `Equal.isEqual` inside `canonicalKey` is a type
guard on the value being read, not a hash or a comparison of keys, and is not on the lookup's compare path.

**(h) The storage shape** (decided autonomously). The default was one native `Map` keyed by the composed string.
The spike in the phase bench note measured what hashing a freshly composed key costs: a `Map.get` with a
composed key grows linearly with its length (about 0.1 ns per code unit: V8 flattens the concatenation, hashes
every unit, and on a hit compares every unit), while an outer probe by a fixed prefix string whose hash V8 has
already cached, then an inner probe by the short remainder, does not grow. The rule was fixed before the
figures: with `T3` the base minimum of the 64-row-policy hit (8,583 ns), choose two-level storage when
`Ccomp(L3) - Ctwo` exceeds `0.05 * T3` (429.2 ns). It read **436.9 ns** (516.9 against 80.0), so the shape is
**two-level**: an outer map keyed by the memoised policy token, an inner map keyed by the remainder, FIFO kept by
an insertion-ordered set of entry handles, and the in-flight table keyed by the composed string, touched only
after a miss. The margin is 7.7 ns, inside the bench timer's 41.7 ns resolution, and the note says so; the
difference exceeded the line in each of the spike's six runs. The A/B of record judges the shape, and this
record is amended if it does not hold.

**Measured verdict (2026-11-28).** The shape built stood through all three runs of the A/B of record ((i.1)): two-level storage was in
place from the first, so the second remedy of (i) was never a remedy to try, and nothing in the three runs moved this record's shape. The
gate failed on the per-workload bound in each run, the geometric mean passed in each, and the owner accepted the measured cost (i.1). At
the phase's mutation close the four files on the key path (`DecisionCache.ts`, `SharedComputation.ts`, `Question.ts`, `PortKey.ts`) each
score 100, as at the phase base. The first close read 95.52 for `DecisionCache.ts`, 43.86 for `Question.ts` and 97.39 for `PortKey.ts`,
nearly all of it in the widened encoder, whose hand-offs to the plain walk gave the same text as a refusal would have. It was closed without
changing a text the encoder answers: each container now hands a child exactly the code units still free for it, so no guard checks a text
after the fact, and the plain walk it hands a shape to is a parameter (`questionEncoder`), so a test can see where it did; the rest is
tests, including that `clear` keeps no handle of what it dropped.

**(i) The gate and its remedies.** The change is held to the A/B gate over the decision-cache bench: no workload
above +5% and a geometric mean at most +2%. If it fails, the remedies are, in this order: a specialised encoder
for the two fixed outer shapes (the five-part tuple and `AuthSubject`'s four fields), pinned equal to
`canonicalKey` by the property in (a); then the storage shape of (h) if it was not already chosen. Identity
memoisation of the subject or the resource is **forbidden** as a remedy, for the reason in (c).

**(i.1) The gate, as measured.** The A/B of record ran three times to the owner's decision and once more after it, each on its own
committed patch against the phase base, and failed each time; the geometric mean passed in every run (the hash-flooded hit, about
-98%, carries it) and the per-workload bound is what failed.

| Run | Source | Workloads over +5% | Worst | Geomean of deltas |
| --- | ------ | ------------------ | ----- | ----------------- |
| 1 | the phase as built, two-level storage (h) | 7 of 10 | +59.7%, the eight-attribute subject | -18.11% |
| 2 | with the encoder of (i) for the five-part tuple and `AuthSubject`'s four fields | 3 of 10 | +44.5%, the eight-attribute subject | -29.27% |
| 3 | with the encoder widened to arrays and nested objects | 6 of 10 | +33.7%, the eight-attribute subject | -27.28% |
| 4 | the source as closed: the widened encoder hands each child exactly the room left for it | 2 of 10 | +31.0%, the eight-attribute subject | -31.05% |

The encoder the code has is the widened one: it writes a primitive, a `Set` of primitives, a dense array and a plain object at any
depth (to 32 containers, then the plain walk, which gives the same text), byte for byte as `walkKey` does, and it only ever answers a
text within the bound. Any refusal, cycle, hole, extra own key on an array, `Equal` implementation, symbol key, throwing read or text
over the bound sends the whole rest to the plain walk, so no refusal, path or bound is the encoder's. Nothing is remembered by the
identity of the subject or the resource. The storage shape of (h) was in every run, so the remedies of (i) are both spent.

**The owner accepted the measured cost on 2026-11-28**, asked once after Run 2 and answering "Widen encoder, then decide": widen the
encoder, measure once more, and if the gate still fails accept what is measured. Run 3's workloads over the line, by delta of minima:
the eight-attribute subject **+33.7%**, the eight-field resource **+31.6%**, the miss **+17.6%**, the capacity-bound miss **+10.3%**, the
one-node hit **+9.9%** and the realistic-tree hit **+7.0%**. The host was not quiet (the 1-minute load rose from 9 to 20 during Run 3
and the reference spreads were 4.1 to 12.3%), and the run was not repeated; the four small figures are not distinguished from noise
by this record, the two large ones are outside it. The cost is the price of the key: it reads the whole subject and the whole resource
at every lookup, hit or miss, because remembering either by identity is the defect this decision removes (c). CKEY-04's thresholds are
therefore not met as written, and a later phase may revisit them with a different key.

**Re-measured on 2026-11-28 (Run 4).** Run 3 measured the widened encoder before it was restructured so that each container hands its
child exactly the room left for it (the mutation close, with no text the encoder answers changed), so the owner asked once for the
cost to be measured again on the source as closed. Run 4 used the same arms, workloads, rounds and gate. Two workloads are over the
line: the eight-attribute subject **+31.0%** and the eight-field resource **+27.1%**, both outside every reference spread recorded; the
geometric mean is **-31.05%**. Run 3's four small figures read inside the band (the one-node hit -0.5%, the realistic-tree hit -4.0%, the
miss +1.0%, the capacity-bound miss +3.0%); the record does not say whether the restructure or the host moved them, because the host
was not quiet (the 1-minute load was 10.7 to 26.3 at the starts) and neither run was repeated. No workload reads worse than in Run 3 by
more than its own spread. The acceptance stands, the key did not change because of the run, and the cost accepted is Run 4's two.

**(j) Effect-native check.** Each Effect module that holds keyed state was read in the installed `effect`
source before a native table was chosen:

| Module | Where | Why it does not fit |
| ------ | ----- | ------------------- |
| `Cache` | `Cache.ts:297` (`make`), keyed through `MutableHashMap` | Keys by `Hash`/`Equal`, so it keeps both the identity-cached staleness and the unseeded string-hash flood. |
| `RcMap` | `RcMap.ts:248` (`make`), keyed through `MutableHashMap` | The same: a reference-counted resource map over `Hash`/`Equal`. |
| `MutableHashMap` | `MutableHashMap.ts:148` (`empty`), `Hash.hash(key)` at `:345` | The same hash and equality, held mutably. |
| `HashMap` | `HashMap.ts:291` (`empty`), collision scan at `internal/hashMap.ts:334-335` | The flood and the stale hash are its own, and the collision node is scanned with `Equal.equals`. |
| `Trie` | `Trie.ts:131` (`make`), `insert` at `:160` | String-keyed with no hash, but immutable (an allocation per insert) and ordered by key, so FIFO would need a second structure. |
| `PrimaryKey` | `PrimaryKey.ts:65` (the interface), `:128` (`value`) | Needs the value to implement `[PrimaryKey.symbol]`; a `Question` is a plain object. |

The choice is the native `Map`: the platform's insertion-ordered, value-keyed table for strings, which is
exactly the FIFO the cache needs and compares a key by its text.

**(k) Hash seeding.** V8 seeds its string hash: on the installed Node, `--hash-seed=0` means random and
`--rehash-snapshot` is on (`node --v8-options`). A key never starts with a digit (its first token is `[`), so
V8's array-index hash path never applies. Other engines were not checked (JavaScriptCore, SpiderMonkey); the
figures in the bench note are V8's. A host whose engine hashes strings with a fixed seed would need the
colliding-ids regression run there.

## Alternatives rejected

- **`canonicalKey(question)` over the object, with no memo seam.** It re-walks the policy on every lookup, and
  the 64-row policy's walk is 68.9 µs against a whole base lookup of 8.6 µs.
- **A hand-written key format.** A second statement of the domain, and the cause of ARCH-65.
- **`TooLarge` in the public `KeyRefusal`.** A closed-union change a host matching it exhaustively breaks on,
  and no port ever produces it.
- **`Option<string>` for the refusal.** It drops the reason a test and a later observability change want.
- **A distinct "uncacheable" outcome, a span attribute or a log line.** `CacheOutcome` is on the wire and a new
  span key moves a budget; a refusal reports `"miss"`, which is what happened.
- **A deep copy of the question at lookup.** `structuredClone` loses prototypes and the walk's port reads are
  live by design; mutation during an evaluation stays out of contract.
- **A user-set bound.** Not asked for; a constant recorded here is enough.

## Consequences

- **A change made in place is now a miss.** An allow cached for an object is not served after the object
  changes, whether the object is a resource, a subject's `attributes` or its `roles` `Set`. A policy changed in
  place after it was first asked is the one thing that is not seen, and it is out of contract (c).
- **Class instances are no longer cached.** A question holding one runs uncached and uncoalesced, and its lookups
  count as `"miss"`. This is breaking for a host that relied on the cache for an ORM entity as a resource, and
  it is the price of INV-QD-030 holding.
- **Colliding keys no longer slow a lookup.** The table is probed by text; no stored key is compared structurally.
- **A retried lookup re-snapshots** (e), and the claim step is untouched.
- **`@qadi/react`'s `QuestionBook` keeps its own `Equal` keying.** It shares the in-place staleness, React's props
  are immutable by contract and the atom set compares `a === b` first, so the exposure differs; a later phase.
- **The port request keys are unchanged.** `PortDerivation.ts` and `CustomPredicate.ts` keep `canonicalKey`
  unbounded; bounding them would change port behaviour.
- **A patch release and no export changes.** `CacheOutcome`, the metric description and every public signature
  are byte-identical, and no budget table moves.
- **The statements of this decision** are [INV-QD-447](../invariants.md#inv-qd-447-a-cached-answer-is-for-the-question-as-it-stood-when-its-lookup-ran)
  and [INV-QD-448](../invariants.md#inv-qd-448-a-lookup-walks-one-bounded-key-and-probes-one-native-map), and
  [BEH-QD-842](../behaviors/21-decision-cache.md#beh-qd-842-a-cached-answer-is-for-the-question-as-it-stood-when-its-lookup-ran),
  [BEH-QD-843](../behaviors/21-decision-cache.md#beh-qd-843-a-question-the-key-cannot-read-is-walked-unshared-and-reported-as-a-miss) and
  [BEH-QD-844](../behaviors/21-decision-cache.md#beh-qd-844-the-key-has-a-bound-and-a-question-over-it-is-refused).


> **Amended 2026-11-29 by ADR-QD-221 (CCR-QD-501).** [ADR-QD-221](./221-a-port-request-key-walks-under-a-budget.md)
> gives every port request key the budgeted walk and folds this decision's refusal into the public union.
>
> - (b) said: "`QuestionKeyRefusal` is a package-private closed union of the public `KeyRefusal` and one `TooLarge { path,
>   limit }` member. `KeyRefusal`, `describeKeyRefusal` and `canonicalKey`'s signature do not move, so no export changes".
>   **Superseded.** `KeyRefusal` itself gains the closed member `TooLarge { path, limit }`, `QuestionKeyTooLarge` and
>   `QuestionKeyRefusal` are deleted, and `questionKey` returns `Result<…, KeyRefusal>`. The tag, the `path`, the `limit`
>   and the bound (65,536) are unchanged, and `describeKeyRefusal` gains the arm. No export is added or removed.
> - The Consequences said: "The port request keys are unchanged. `PortDerivation.ts` and `CustomPredicate.ts` keep
>   `canonicalKey` unbounded; bounding them would change port behaviour." **Superseded.** Both call `requestKey`, which walks
>   under a bound of 262,144 code units, and a request over it is refused, which changes what a fixture or a replay answers
>   for such a request.
> - The walk reads an array's `length` once and coerces it once, builds an array's children lazily, copies a `Set` or a
>   `Map` through a bounded iteration, and keeps a walk-wide count of the child slots it holds. The question key takes the
>   same walk, with no change to its text or its bound.

---

_Related: [ADR-QD-031](./031-decision-cache.md) · [ADR-QD-042](./042-a-projection-is-not-an-identity.md) · [ADR-QD-094](./094-a-port-is-described-once.md) · [ADR-QD-132](./132-a-shared-computation-is-joinable-only-while-awaited.md) · [ADR-QD-133](./133-a-port-request-is-derived-from-its-wire-question.md) · [ADR-QD-215](./215-not-and-a-composite-matcher-keep-an-open-answer-open.md) · [CCR-QD-495](../README.md) · [INV-QD-030](../invariants.md#inv-qd-030-cache-key-uniqueness) · [INV-QD-447](../invariants.md#inv-qd-447-a-cached-answer-is-for-the-question-as-it-stood-when-its-lookup-ran) · [INV-QD-448](../invariants.md#inv-qd-448-a-lookup-walks-one-bounded-key-and-probes-one-native-map) · [BEH-QD-842](../behaviors/21-decision-cache.md#beh-qd-842-a-cached-answer-is-for-the-question-as-it-stood-when-its-lookup-ran) · [BEH-QD-843](../behaviors/21-decision-cache.md#beh-qd-843-a-question-the-key-cannot-read-is-walked-unshared-and-reported-as-a-miss) · [BEH-QD-844](../behaviors/21-decision-cache.md#beh-qd-844-the-key-has-a-bound-and-a-question-over-it-is-refused)_
