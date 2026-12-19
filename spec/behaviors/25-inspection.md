# 25 — Inspection

> **Document Control**
>
> | Property       | Value                                          |
> | -------------- | ---------------------------------------------- |
> | Document ID    | QADI-BEH-25                                    |
> | Revision       | 1.52                                           |
> | Effective Date | 2026-10-08                                     |
> | Status         | Effective                                      |
> | Author         | Qadi Engineering                               |
> | Classification | Functional Specification                       |
> | Change History | 1.52 (2026-12-06): BEH-QD-196 notes the dock model's explanation and connection stores as readers of the wiring report (CCR-QD-547)<br>1.51 (2026-12-05): the effect-ui page-state refusals metric row is removed; a refused page state is a hydration drop (ADR-QD-240, CCR-QD-536)<br>1.50 (2026-12-05): BEH-QD-915's listing states the code's names: DiagnosticsReadOptions and core's UntrustedRefusal (CCR-QD-530)<br>1.49 (2026-12-05): BEH-QD-195, BEH-QD-199, BEH-QD-200 and BEH-QD-450 say the wire is version 1, written and read alone, every other version refused (ADR-QD-238, CCR-QD-531)<br>1.48 (2026-12-05): BEH-QD-915 new (the diagnostics wire carries no reason text and projects every port-call row); BEH-QD-450 amended: versions 2, 3 and 4 share one struct (CCR-QD-529)<br>1.47 (2026-12-03): the page-state refusal frequency row in the metric table (BEH-QD-896, CCR-QD-511)<br>1.46 (2026-12-03): The metric table gains the decision fetcher's subject-key mismatch counter of @qadi/effect-ui (BEH-QD-891, ADR-QD-123, CCR-QD-511)<br>1.45 (2026-12-03): the sink's outcome type is named EvaluationOutcome (ADR-QD-228, CCR-QD-509)<br>1.44 (2026-11-29): the stage and commit breakers' transitions metrics replace the staging breaker's (ADR-QD-219, CCR-QD-499)<br>1.43 (2026-11-28): the staging breaker's transitions metric is listed; the trail's export is named for its breaker (ADR-QD-219, CCR-QD-499)<br>1.42 (2026-11-28): BEH-QD-189: a question the cache's key cannot read reports `miss` (ADR-QD-216, CCR-QD-495)<br>1.41 (2026-11-27): wire version 3 written, versions 2 and 3 read (ADR-QD-214, CCR-QD-493)<br>1.40 (2026-11-19): BEH-QD-190 names the walk in flight, not a caller's compute (ARCH-108, CCR-QD-452)<br>1.39 (2026-11-19): the envelope's projection is the decoder's stated policy (ADR-QD-170)<br>1.38 (2026-11-16): BEH-QD-592: a fixed-size Many arm returns a non-literal array (ARCH-98, review iteration 1 IN-04)<br>1.37 (2026-11-16): BEH-QD-591, BEH-QD-592 and BEH-QD-594: every policy tag has one arity, stated once; LeafPolicy's listing shows the derived type (ARCH-98, CCR-QD-442)<br>1.36 (2026-11-16): BEH-QD-571: marked in place when the object accepts the property, otherwise copied; a shared result keeps the mark (ARCH-94 review WR-01, IN-01)<br>1.35 (2026-11-16): BEH-QD-571: an extensible shape is marked in place, a non-extensible one copied (ARCH-94 review WR-01)<br>1.34 (2026-11-16): BEH-QD-571: decoratePorts marks by the slot, so a decorator that replaces a default still reads defaulted (ARCH-94 review IN-02)<br>1.33 (2026-11-16): BEH-QD-572: the mark's key cannot be minted but can be read off a default; it guards nothing (ARCH-94 review IN-01)<br>1.32 (2026-11-16): BEH-QD-571: the never-marked list is pinned for every port (ARCH-94 review WR-04)<br>1.31 (2026-11-16): BEH-QD-571: marking keeps the shape's prototype and descriptors (ARCH-94 review WR-03)<br>1.30 (2026-11-16): BEH-QD-571: the reader's totality names a throwing or revoked proxy (ARCH-94 review WR-02)<br>1.29 (2026-11-16): BEH-QD-571 and BEH-QD-572 new: a port's fail-closed default is a fact its service carries, kept by a spread; BEH-QD-196's composed name is display only (ARCH-94, CCR-QD-438)<br>1.28 (2026-11-14): BEH-QD-536 and BEH-QD-537 new: core describes a decode refusal, and one strict decode gives a record and its JSON form (ADR-QD-153, CCR-QD-431)<br>1.27 (2026-11-14): BEH-QD-199 listing restated: WIRE_VERSION added, WIRE_VERSIONS is readonly [2] (CCR-QD-429)<br>1.26 (2026-11-12): BEH-QD-198 restated: a seed is not lost to a registry's idle removal (CCR-QD-427)<br>1.25 (2026-11-12): The sweep runs within a few macrotasks of the pressure, not one: after an unmount the registry removes its node a macrotask later and only then does the book signal (CCR-QD-426)<br>1.24 (2026-11-12): BEH-QD-511 new (an atom set holds its own bound wherever it runs); BEH-QD-198 restated: the atom set's own sweep, one macrotask after the pressure (ARCH-83, CCR-QD-426)<br>1.23 (2026-11-12): the record wire decodes through untrustedDecoder, not an exported options constant (ARCH-78, CCR-QD-421)<br>1.22 (2026-11-11): BEH-QD-450 added: a record's wire envelope is its fields plus a version, stated once; the BEH-QD-195 note names decisionRecordFor (ARCH-71, ADR-QD-135, CCR-QD-413)<br>1.21 (2026-11-10): BEH-QD-400 added: the role walk (roleWalk, RoleStep) visits each reachable role once, by identity, pre-order, first path wins, revisits reported; BEH-QD-192's diamond sentence names it (ADR-QD-128, ARCH-64, CCR-QD-406)<br>1.20 (2026-11-10): BEH-QD-368 added — every `qadi_*` metric is declared once and read through its export, and the metric table lists all 22 (ADR-QD-123, ARCH-61, CCR-QD-401)<br>1.19 (2026-11-09): BEH-QD-195 note — the obligation projection is made once before the handler runs (obligationRecordFor; ARCH-54, CCR-QD-393)<br>1.18 (2026-11-09): BEH-QD-195 — an obligation record is projected by obligationRecord (SinkEmit.ts) from the question its allow answered, beside the decision record's projections (ARCH-54, CCR-QD-393)<br>1.17 (2026-10-08): BEH-QD-199 — `decodeSinkRecord` refuses a decision that contradicts its own trace, or a record whose ids or policy tag contradict its decision, as `Inconsistent` naming the first disagreement; BEH-QD-200 unchanged (ADR-QD-106, INV-QD-170, CCR-QD-301)<br>1.16 (2026-10-08): BEH-QD-195 — the handler receives one `ObligationDischarge` (the question and the allow), and the `ObligationRecord` names `subjectId`, `action` and `resourceId` (ADR-QD-105, CCR-QD-220)<br>1.15 (2026-10-08): BEH-QD-194 — a field change is judged by the lattice (`sameVisibleFields`), not by text (ARCH-45, CCR-QD-264)<br>1.14 (2026-10-07): BEH-QD-198 — `asked` MUST NOT list one question twice, MUST bound itself to `maxTrackedQuestions` cold questions, MUST NOT drop a question any reader holds open (including across a recompute), and a question asked again after eviction reappears; the question book (`QuestionBook.ts`) is its home, and a collection no longer splits one question into two (ADR-QD-103, INV-QD-105, CCR-QD-201)<br>1.13 (2026-10-07): BEH-QD-194 — `diffTraces` is stack-safe, and `tracePathKey` is a path's one text form (ADR-QD-101, CCR-QD-191)<br>1.12 (2026-10-07): BEH-QD-318 added — `foldPolicyCases`, each arm receiving its children in the tag's own shape; BEH-QD-300's closing sentence names which consumers use which form (ADR-QD-090 amendment, CCR-QD-190)<br>1.11 (2026-10-06): BEH-QD-199 — version 2 only: a record with no `version` (version 1) or any other is refused as `UnsupportedVersion`, `SinkRecordJson` is the version-2 encoded type, `WireVersion`/`WIRE_VERSIONS` are `2`/`[2]`; BEH-QD-200 — "both outcomes" is only sayable in refused version-1 bytes (ADR-QD-096 amendment, CCR-QD-182)<br>1.10 (2026-10-05): BEH-QD-199 — the wire is versioned: version 1 read for good, version 2 carries one tagged `outcome` and is what the encoder writes, any other version refused as `UnsupportedVersion`; the reader ignores an unknown top-level envelope key and still refuses one at any nested position (GH-01, ADR-QD-096); BEH-QD-200 — a decision record naming neither outcome, or both, is refused rather than given an invented `MissingResource` or a silently chosen `decided` (tickets 96, 155, CCR-QD-180)<br>1.9 (2026-10-05): BEH-QD-199 — the record wire is one operation each way (`encodeSinkRecord`/`encodeSinkRecordString`, `decodeSinkRecord`/`decodeSinkRecordString`), and the error requirement no longer claims a wire-carried code; BEH-QD-200 — `cause` crosses through `Schema.Defect()` on every path, and the sender refuses, with a path, whatever would not round-trip (ADR-QD-095, CCR-QD-179)<br>1.8 (2026-10-05): BEH-QD-196's wrapper-naming requirement covers every derived wrapper, for all five ports; BEH-QD-197: `qadi_port_retries_total` and `qadi_port_timeouts_total` are keyed by all five ports, each preregistered (ADR-QD-094, CCR-QD-177)<br>1.7 (2026-10-04): BEH-QD-191 restated — `policyDepth` is exact in both directions, counts matcher nesting, and is stack-safe; BEH-QD-300–302 added (`foldPolicy`, `fieldsOf`, `POLICY_TAGS`) (ADR-QD-090, CCR-QD-170)<br>1.6 (2026-10-04): BEH-QD-197 — a second metric requirement: `qadi_predicate_port_calls_total` counts `toPredicate`'s port calls by port, and `qadi_port_calls_total` keeps counting the evaluator's only (ADR-QD-077, CCR-QD-153)<br>1.5 (2026-09-08): BEH-QD-199 gains an explicit requirement that `decodeRecord` reject an excess property inside its embedded `Policy` — `decodeSinkRecordWireUnknown` decoded with no `ParseOptions` at all, unlike every one of `Policy.ts`'s own untrusted entry points (issue #78, CCR-QD-139)<br>1.4 (2026-09-08): BEH-QD-199's `decodeRecord` signature corrected to `Effect<SinkRecord, PolicyDecodeTooDeep \| SchemaIssue>` — the depth guard's error was missing from the doc entirely — and the untrusted-decode discussion gained a note on that guard (CCR-QD-134)<br>1.3 (2026-09-07): BEH-QD-194 gains an explicit requirement that `ObligationsChanged` compare by the whole duty, not `id` alone — `diffTraces` compared by `id` only, contradicting `Obligation.ts`'s own "not an identity" note (issue 45, CCR-QD-114)<br>1.2 (2026-08-24): BEH-QD-199–200 — the record's wire form (CCR-QD-063)<br>1.1 (2026-08-24): BEH-QD-195–198 — the obligation gate, port identity, port activity, and the questions an atom set was asked (CCR-QD-062)<br>1.0 (2026-08-24): Initial release (CCR-QD-061) |

_Previous: [24 — The Decision Sink](./24-decision-sink.md)_

---

Twelve questions this library could pose and could not answer. Each was found the
same way — by auditing a devtools design against the code and finding the data
computed and discarded, or never computed at all — and each is a fact about
authorization rather than a feature of a tool, which is why they live in
`@qadi/core` and not in a UI.

## BEH-QD-189: A lookup reports how the cache answered

> **See:** [BEH-QD-161](./21-decision-cache.md), [INV-QD-025](../invariants.md)

```ts
export type CacheOutcome = "hit" | "coalesced" | "miss";
export interface CacheLookup { readonly trace: Trace; readonly outcome: CacheOutcome }
```

```
REQUIREMENT: `getOrCompute` MUST report which of its three paths it took.
```

```
REQUIREMENT: A `DecisionRecord`'s `cache` MUST be absent when no cache was
             consulted, and MUST NOT be reported as a miss.
```

`getOrCompute` returned a bare `Trace`, so "was this decision cached?" was
answerable only as `qadi_decision_cache_lookups_total` — a **process-global**
frequency shared by every `decisionCacheLayer()` in the process. An operator
could see a hit *rate* across every cache at once and never learn whether the one
decision in front of them had been recomputed.

Absence and `"miss"` are different facts and are kept apart: `"miss"` says the
cache was asked and did not have it; absence says there was nothing to ask.

A question the cache's key cannot read, or whose key would pass the bound, reports
`"miss"`: the cache was asked, did not have it and cannot keep it, so it was walked
unshared and nothing was remembered
([BEH-QD-843](./21-decision-cache.md#beh-qd-843-a-question-the-key-cannot-read-is-walked-unshared-and-reported-as-a-miss)).
`CacheOutcome` has no member of its own for that.

**This does not weaken [INV-QD-025](../invariants.md).** That invariant is about
the *decision* — a hit produces the same verdict, trace and fields as a miss, and
still does. What differs is what an observer is told about how the answer was
reached, which is the category `durationMillis` and the evaluation id have always
been in.

## BEH-QD-190: A cache can be emptied

```
REQUIREMENT: `DecisionCacheShape` MUST expose `clear`, discarding every
             completed entry.
```

```
REQUIREMENT: `clear` MUST NOT cancel a walk already in flight.
```

> **Amended 2026-11-19 (ARCH-108, CCR-QD-452).** This requirement said `compute`, the computation a caller used to
> hand the cache; the cache now runs the walk itself
> ([BEH-QD-642](./21-decision-cache.md#beh-qd-642-decisioncachelayer-walks-the-question-it-is-given)). The rule is
> unchanged.

The only way to empty a cache was to discard the layer scope, which a tool
running *inside* that scope cannot do — so an operator who could see a stale
decision, and knew exactly why it was stale, had nothing to do about it.

> **Corrected in CCR-QD-077.** This paragraph continued: "`useInvalidate` in
> `@qadi/react` is not this: it invalidates *atoms*, and an invalidated atom
> re-evaluating through a warm cache receives the same cached trace back." That
> was true, and it was a defect being described rather than a boundary being
> drawn — [BEH-QD-069](./09-react.md#beh-qd-069-invalidation) requires
> invalidation to discard every decision, and a caller who cannot observe any
> discarding has not been given that. `useInvalidate` now clears a
> `DecisionCache` in its layer before the atoms recompute.

`clear` remains what it always was and is still worth having: an operator's
flush, reachable from a tool, independent of any React context.

In-flight work is left alone deliberately. Those fibers are answering questions
asked *before* the flush, and cancelling them would turn a housekeeping action
into a source of failures.

## BEH-QD-191: A policy's depth is measurable, and agrees with the bound

> **Invariant:** [INV-QD-037](../invariants.md#inv-qd-037-a-measured-depth-agrees-with-the-evaluated-bound)

```ts
export const policyDepth: (self: Policy) => number;
```

```
REQUIREMENT: `policyDepth(p) <= n` MUST hold exactly when
             `evaluate(p, { maxDepth: n })` does not raise `PolicyTooDeep`,
             whichever subject asks and whatever any branch would short-circuit
             past.
```

```
REQUIREMENT: `evaluate` and `toPredicate` MUST check nesting depth before any
             other judgement: an over-deep policy is `PolicyTooDeep` whatever its
             child order, and ahead of the fields refusal.
```

```
REQUIREMENT: A leaf that carries a matcher (`HasAttribute`,
             `HasResourceAttribute`) MUST contribute `matcherDepth` of that matcher
             to `policyDepth`, because the evaluator recurses through it.
```

```
REQUIREMENT: An empty `allOf`, `anyOf` or `rules` MUST be depth 0.
```

```
REQUIREMENT: `policyDepth` MUST NOT exhaust the call stack for any caller-held
             policy, whatever its nesting depth or width.
```

`maxDepth` is an evaluation *input* defaulting to
[`DEFAULT_MAX_DEPTH`](./08-serialization.md); nothing on a `Policy` recorded how
deep it actually was. A caller wanting to know — a tool rendering a tree, or one
deciding whether a decoded policy will evaluate at all — had to walk it and guess
at the convention, and **a second walk that miscounted by one would report a
policy as safe that the evaluator then refuses.** So the agreement is the
requirement, and the test asserts it against `evaluate` in both directions rather
than asserting a number.

Empty composites are 0 because the evaluator never descends into them, and the
bound is about descent.

Until [ADR-QD-090](../decisions/090-a-tree-is-folded-through-one-seam.md) the
converse did not hold. `anyOf([hasRole("editor"), not(not(not(hasRole("x"))))])`
has depth 4, yet `evaluate(…, { maxDepth: 1 })` succeeded for a subject holding
`editor`, because `First` short-circuits before descending: whether a policy was
"too deep" depended on who was asking. It is now a property of the policy, and
`RolesAndDepth.test.ts` asserts the agreement over short-circuiting policies too.

## BEH-QD-300: A policy folds bottom-up through one seam

> **Invariant:** [INV-QD-090](../invariants.md#inv-qd-090-a-pure-walk-over-a-caller-held-tree-never-exhausts-the-call-stack)
> **See:** [ADR-QD-090](../decisions/090-a-tree-is-folded-through-one-seam.md)

```ts
export const foldPolicy: <R>(
  self: Policy,
  combine: (node: Policy, children: ReadonlyArray<R>) => R,
) => R;
```

```
REQUIREMENT: `foldPolicy` MUST call `combine` for a node only after it has
             combined every one of that node's children, handing the results over
             in `childrenOf` order (`Rules` rows in row order).
```

```
REQUIREMENT: A subtree reachable by two paths (the same object) MUST be combined
             once, and every parent MUST receive the same result reference.
```

```
REQUIREMENT: `foldPolicy` MUST NOT exhaust the call stack for any nesting depth
             or width, and a cyclic policy MUST throw rather than hang.
```

`foldPolicy` is the right form for a fold that treats children alike — `toPredicate`'s
field-restriction pass is one. A fold that reads a child by position (`policyDepth`,
`simplify`, `explain`, `toPredicate`'s plan and devtools' remedy derivation) uses
`foldPolicyCases` ([BEH-QD-318](#beh-qd-318-a-policy-folds-case-wise-each-arm-receiving-its-children-in-the-tags-own-shape)).
Either way each keeps only its per-tag semantics and none writes its own traversal.

## BEH-QD-318: A policy folds case-wise, each arm receiving its children in the tag's own shape

> **Invariant:** [INV-QD-090](../invariants.md#inv-qd-090-a-pure-walk-over-a-caller-held-tree-never-exhausts-the-call-stack)
> **See:** [ADR-QD-090](../decisions/090-a-tree-is-folded-through-one-seam.md)

```ts
// `TagsOfArity` reads the package-private arity record (`PolicyArity.ts`, BEH-QD-591).
export type LeafPolicy = Extract<Policy, { readonly _tag: TagsOfArity<"Leaf"> }>;

export interface RuleResult<R> {
  readonly rule: Rule;
  readonly result: R;
}

export interface PolicyCases<R> {
  // one arm per leaf tag, each (node) => R
  readonly AllOf: (node: Extract<Policy, { _tag: "AllOf" }>, children: ReadonlyArray<R>) => R;
  readonly AnyOf: (node: Extract<Policy, { _tag: "AnyOf" }>, children: ReadonlyArray<R>) => R;
  readonly Rules: (node: Extract<Policy, { _tag: "Rules" }>, rows: ReadonlyArray<RuleResult<R>>) => R;
  readonly Not: (node: Extract<Policy, { _tag: "Not" }>, child: R) => R;
  readonly Obliged: (node: Extract<Policy, { _tag: "Obliged" }>, child: R) => R;
  readonly Labeled: (node: Extract<Policy, { _tag: "Labeled" }>, child: R) => R;
}

export const leafCases: <R>(
  f: (node: LeafPolicy) => R,
) => Pick<PolicyCases<R>, LeafPolicy["_tag"]>;

export const foldPolicyCases: <R>(self: Policy, cases: PolicyCases<R>) => R;
```

```
REQUIREMENT: A `Not`, `Obliged` or `Labeled` arm MUST receive exactly its one
             child's result, as `R` and not as an array.
```

```
REQUIREMENT: A `Rules` arm MUST receive one `{ rule, result }` per row, in row
             order, `rule` being the node's own row and `result` the result for
             that row's condition.
```

```
REQUIREMENT: `foldPolicyCases` MUST combine a node only after its children,
             combine a shared subtree once, MUST NOT exhaust the call stack for
             any nesting depth or width, and MUST throw on a cyclic policy —
             exactly as `foldPolicy` does (BEH-QD-300).
```

```
REQUIREMENT: The children an arm receives MUST be exactly `childrenOf(node)`'s,
             each read once, in order.
```

The array form hands `combine` a `ReadonlyArray<R>` whatever the tag, which throws
away what the ADT states: a `Not` has one child and a `Rules` row has one
condition. Every adapter that needed the fact rebuilt it with a runtime check no
input could reach — seven "exactly one child" helpers and five `Rules` length
checks — and each was an unkillable mutant. The case form moves the fact into the
type: a missing arm is a compile error (TS2741), and an arm that treats a wrapper's
child as an array is one too (TS2339), pinned by `Policy.tst.ts`. Alignment of a
`Rules` row with its condition is by construction.

`leafCases(f)` builds the ten leaf arms from one function, for a consumer whose
leaves are uniform; a new leaf tag is a compile error in it.

```typescript
import { allOf, foldPolicyCases, hasRole, leafCases, not } from "@qadi/core";

const policy = allOf([not(hasRole("banned")), not(not(hasRole("member")))]);

// Counts `Not` nodes. Every other arm sums its children's counts.
const negations = foldPolicyCases<number>(policy, {
  ...leafCases(() => 0),
  AllOf: (_node, counts) => counts.reduce((sum, count) => sum + count, 0),
  AnyOf: (_node, counts) => counts.reduce((sum, count) => sum + count, 0),
  Rules: (_node, rows) => rows.reduce((sum, row) => sum + row.result, 0),
  Not: (_node, count) => count + 1,
  Obliged: (_node, count) => count,
  Labeled: (_node, count) => count,
});

console.log(negations); // 3
```

## BEH-QD-591: Every policy tag has exactly one arity, stated once

> **Invariant:** [INV-QD-347](../invariants.md#inv-qd-347-every-policy-tag-has-exactly-one-arity-and-every-reader-agrees-with-it)
> **See:** [ADR-QD-164](../decisions/164-policy-tag-arity-is-stated-once.md),
> [ADR-QD-152](../decisions/152-each-hydration-drop-reason-is-stated-once-with-its-kind.md)

```
REQUIREMENT: The arity record MUST name every `Policy` tag exactly once, as `Leaf`,
             `Wrapper` or `Many`. A tag it lacks, a tag the `Policy` union lacks
             and an arity word other than those three MUST NOT compile. Every
             reader of a tag's arity MUST read the record, and none MAY restate it.
```

`POLICY_ARITY` is `PolicyArity.ts`'s one keyed record, package-private (ADR-QD-099): `index.ts`
re-exports `Policy.ts` whole, so a record declared there would be public. The module
imports nothing, so `Policy.ts` closes the record over its own tag union
(`TagsOfArity`'s constrained default), and a tag moved there and not where it is read is
a compile error and not a fold that drops or invents a child. The readers are
`childrenOf`, `LeafPolicy` and `Decision.ts`'s trace shape; `PolicyCases` and
`TraceCases` are tied to it (BEH-QD-594). Pinned by `PolicyArity.test.ts` (the record
names every tag once, the barrel does not carry it), `PolicyArity.tst.ts` and the
typecheck.

## BEH-QD-592: LeafPolicy is the tags the record calls Leaf, and childrenOf is typed by arity

> **Invariant:** [INV-QD-347](../invariants.md#inv-qd-347-every-policy-tag-has-exactly-one-arity-and-every-reader-agrees-with-it)
> **See:** [ADR-QD-164](../decisions/164-policy-tag-arity-is-stated-once.md)

```
REQUIREMENT: `LeafPolicy` MUST be exactly the `Policy` variants whose tag the arity
             record calls `Leaf`. Each `childrenOf` arm MUST return no child for a
             `Leaf` tag, exactly one for a `Wrapper` and an existing array, never a
             tuple literal, for a `Many`. An arm and a record that disagree MUST NOT
             compile.
```

The derived `LeafPolicy` is the same type the hand-written `Exclude` was, and
`childrenOf`'s signature is unchanged. A `Many` arm's type carries
`{ readonly 0?: never }`, so a one-element tuple, the `Wrapper` shape, is refused for
it; an empty array is a valid `Many`, so the one move `childrenOf` cannot see is `Leaf`
to `Many`, which `LeafPolicy`'s readers refuse (ADR-QD-164). A `Many` arm with a fixed
number of children therefore returns a non-literal array, e.g. `Array.of(a, b)`: a literal
`[a, b]` is a tuple and is refused with "not assignable to type 'never'". Pinned by
`PolicyArity.test.ts` (`childrenOf`, `foldPolicyCases` and `foldTrace` agree with the
record for each of the 16 tags), `PolicyArity.tst.ts` (the derived type equals the old
one; both tuple and array directions are refused, as checked `@ts-expect-error`
negatives) and the typecheck.

## BEH-QD-594: PolicyCases and TraceCases arms agree with the record

> **Invariant:** [INV-QD-347](../invariants.md#inv-qd-347-every-policy-tag-has-exactly-one-arity-and-every-reader-agrees-with-it)
> **See:** [ADR-QD-164](../decisions/164-policy-tag-arity-is-stated-once.md)

```
REQUIREMENT: Each `PolicyCases` and `TraceCases` arm's parameters MUST state its
             tag's arity: the node only for a `Leaf`, one child for a `Wrapper`, an
             array or rows for a `Many`. Any single-tag move of the record MUST
             disagree with each of the two at exactly that tag.
```

Both stay hand-written, because their arms are not a function of arity alone: a `Rules`
arm receives `RuleResult` rows and a trace wrapper's child is `R | undefined`. The tie is
a type-level test and not a generated type. Pinned by `PolicyArity.tst.ts`: every arm
states its record arity, all 32 single-tag moves disagree at exactly the moved tag for
each of the two, and a negative control per interface shows the check can fail.

## BEH-QD-301: A node reports its own field restriction

```ts
export const fieldsOf: (self: Policy) => ReadonlyArray<string> | undefined;
```

```
REQUIREMENT: `fieldsOf(p)` MUST be the `fields` that node itself carries, never
             its children's, and `undefined` for a node that narrows nothing. A
             leaf restricted to no fields (`fields: []`) MUST return `[]`, not
             `undefined`.
```

A walker asking whether anything in a tree restricts visible fields folds over
this rather than listing the field-bearing tags itself, and a new `Policy` tag is
a compile error here, so its author must decide whether it narrows visibility.

## BEH-QD-302: The tag list is derived from the schema

```ts
export const POLICY_TAGS: readonly [
  "HasPermission", "HasRole", "HasAttribute", "HasResourceAttribute",
  "HasRelationship", "HasAction", "HasActed", "HasNotActed", "HasCustom",
  "HasSignature", "AllOf", "AnyOf", "Rules", "Not", "Obliged", "Labeled",
];
```

```
REQUIREMENT: `POLICY_TAGS` MUST list every `Policy` tag exactly once, in the
             schema union's declaration order, and MUST be derived from that
             union rather than restated.
```

`TraceSchema`'s `policyTag` and the `qadi_denials_by_policy_tag_total` metric's
closed domain both read it, replacing two hand-written copies.

## BEH-QD-192: A permission names the role that granted it

> **Invariant:** [INV-QD-038](../invariants.md#inv-qd-038-provenance-and-flattening-agree)

```ts
export const permissionProvenance: (self: Role) => ReadonlyArray<PermissionGrant>;
```

```
REQUIREMENT: The permissions reported MUST be exactly the set
             `flattenPermissions` returns.
```

```
REQUIREMENT: A grant MUST name the role holding the permission and the path
             walked from the queried role to it.
```

`flattenPermissions` computes precisely this and discards all of it — its `visit`
closure holds the granting role's name and calls `keys.add` without it. So "own
permissions tinted, inherited ones gray, with the path" could be answered only by
a caller re-walking the graph and re-deriving a traversal order that might not
match the one that decides.

**A separate function, not a replacement.** `flattenPermissions` runs inside
`makeSubject` — once per subject, so per request on a server — and allocating a
path array per permission there would make every caller pay for what only an
explorer wants. The two are held in agreement instead, which is the invariant.

A single-element path means the queried role granted it directly. Diamonds
resolve as they do in the flatten: first path wins, because both read the one
role walk (BEH-QD-400).

## BEH-QD-400: The role walk visits each reachable role once

> **Decision:** [ADR-QD-128](../decisions/128-one-walk-of-the-role-graph.md) ·
> **Invariant:** [INV-QD-038](../invariants.md#inv-qd-038-provenance-and-flattening-agree)

```ts
export type RoleStep = Data.TaggedEnum<{
  Visit: { readonly role: Role; readonly index: number; readonly depth: number; readonly parent: number | undefined };
  Revisit: {
    readonly role: Role;
    readonly index: number;
    readonly depth: number;
    readonly parent: number | undefined;
    readonly first: number;
  };
}>;
export const RoleStep: Data.TaggedEnum.Constructor<RoleStep>;
export const roleWalk: (self: Role) => ReadonlyArray<RoleStep>;
```

```
REQUIREMENT: The walk MUST visit every role reachable from `self` exactly once,
             in pre-order, with each role's parents in `inherits` order.
```

So the first path to reach a role wins. It is the same order
`permissionProvenance` reports.

```
REQUIREMENT: Roles MUST be told apart by object identity. Two distinct roles
             that share a `name` MUST be two visits.
```

```
REQUIREMENT: Every edge into a role already visited MUST be reported as a
             `Revisit` whose `first` is the index of that role's `Visit`, and
             MUST NOT be walked again.
```

A diamond costs one step for its second arm, not a second subtree.

```
REQUIREMENT: A step's `index` MUST be its position in the array, and `parent`
             MUST be the index of the step that reached it (`undefined` for
             `self`).
```

```
REQUIREMENT: The walk MUST NOT overflow the native stack on a deep chain.
```

A 20,000-deep chain is walked.

```typescript
import { role, roleWalk, RoleStep } from "@qadi/core";

const viewer = role({ name: "viewer" });
const commenter = role({ name: "commenter", inherits: [viewer] });
const editor = role({ name: "editor", inherits: [viewer, commenter] });

// The steps: editor at index 0, viewer at 1, commenter at 2, then commenter's
// edge to viewer at 3, a Revisit whose `first` is 1.
export const lines = roleWalk(editor).map(
  RoleStep.$match({
    Visit: (step) => `${"  ".repeat(step.depth)}${step.role.name}`,
    Revisit: (step) => `${"  ".repeat(step.depth)}${step.role.name} (as step ${step.first})`,
  }),
);
```

Flattening, role names, provenance and `fromRoles` read the same walk inside
`@qadi/core` ([BEH-QD-010](./02-roles.md#beh-qd-010-permission-flattening),
[BEH-QD-011](./02-roles.md#beh-qd-011-transitive-role-names), BEH-QD-192).
`roleWalk` is the walk a reader outside core draws: `@qadi/devtools`'s role tree
([BEH-QD-399](./28-devtools-screens.md#beh-qd-399-the-role-tree-is-the-role-walk)).

Pinned by `packages/core/test/RoleWalk.test.ts`, over hand-built graphs and the
random graphs of `RoleGraphArbitrary.ts`.

## BEH-QD-193: An unknown parent role is reported

```
REQUIREMENT: `resolveRoleGraph` MUST report every parent name no definition
             supplied, once per resolve.
```

```
REQUIREMENT: It MUST still resolve, granting less rather than failing.
```

The lenient drop is correct and stays — partial role catalogues are a normal
deployment state, and failing closed here would deny every request rather than
merely granting less. **Doing it silently was the defect.** A typo in one parent
name produced a role granting fewer permissions than its author wrote, with
nothing said at any level: the same shape as `dehydrateDecisions` before it
gained `onDropped` ([BEH-QD-146](./19-hydration.md)), and the same fix.

Reported once per resolve with every unknown name, rather than once per
occurrence: a catalogue missing one widely-inherited role would otherwise emit
the same warning dozens of times and bury it. `onUnknownParent` replaces the
warning for a caller who would rather alert.

A genuine cycle still fails with `CircularRoleInheritance` — that is a
different thing, and unrepresentable for by-value roles
([ADR-QD-015](../decisions/015-role-dag-acyclic-by-construction.md)).

## BEH-QD-194: Two traces can be compared, and the node that flipped named

```ts
export const diffTraces: (before: Trace, after: Trace) => ReadonlyArray<TraceDifference>;
export const flippedAt: (before: Trace, after: Trace) => VerdictChanged | undefined;
export const tracePathKey: (path: TracePath) => string;
```

```
REQUIREMENT: `diffTraces` MUST report verdict, reason, field and obligation
             changes, each addressed by a path from the root.
```

```
REQUIREMENT: A field change MUST be judged by the field lattice
             (`sameVisibleFields`): two sets that disclose the same fields are
             not a change, whatever their spelling (`["title"]` and
             `["title.**"]`; `["address.**", "address.street"]` and
             `["address.**"]`). `undefined` (all fields) and `[]` (none) are
             never equal. `FieldsChanged.before` and `.after` keep the authored
             text.
```

Equal means the two sets project any data identically (a property test checks it),
so the diff never hides a real change; a set covered only by a union of the other
side's specs reads as changed. A check that two copies must be byte-equal (a
decision against its own trace, ARCH-32) does not use it.

```
REQUIREMENT: `diffTraces` and `flippedAt` MUST NOT exhaust the call stack for a trace
             of any nesting depth, and `tracePathKey` of a difference's `path` MUST
             be the `key` of the position it names (`"$"` for the root, `"$.0.2"` for
             the third child of the first).
```

```
REQUIREMENT: An obligation change MUST be judged by the whole duty — `id`,
             `attributes` and `advisory` — not by `id` alone. Two duties
             sharing an `id` with different `attributes` or a different
             `advisory` flag are different duties (`Obligation.ts`'s own "not
             an identity" note), and `ObligationsChanged` MUST report that
             difference.
```

> **Corrected (CCR-QD-114).** `diffTraces` originally reduced each side to
> `obligations.map((o) => o.id)` and compared those id lists, so two
> evaluations whose obligation kept its `id` but changed `attributes` or
> `advisory` underneath it produced an empty diff — "nothing changed" for a
> caller whose duty had, in fact, changed. `ObligationsChanged.before`/`after`
> now carry the whole `Obligation`, compared as a multiset by value
> (`Equal.equals`, the same comparison `unionObligations` already uses), which
> is the judgment call issue 45 asked for: content diffing, not documenting
> id-only comparison as intended, because this codebase's own obligation
> semantics already say `id` is not an identity.

```
REQUIREMENT: Differences MUST be ordered parents before children.
```

```
REQUIREMENT: Where the two trees differ in child count, `diffTraces` MUST report
             that and MUST NOT descend past it.
```

The question a what-if answers is not "did the verdict flip" — that is one
boolean the caller already has — but **which node flipped it**, and nothing could
answer it. `isMismatch` compares two decisions by verdict alone, returns a
boolean, and names nothing; comparing rendered strings reports a difference
without locating one.

The ordering is what makes `flippedAt` meaningful: it returns the first verdict
change, which must therefore be the outermost.

Structural divergence stopping the walk is a finding, not a limitation. Two
traces of one policy have the same shape *unless* short-circuiting reached a
different point, which
[INV-QD-020](../invariants.md#inv-qd-020-concurrency-changes-lookups-not-answers)
keeps the trace honest about — and "node 3 changed" is meaningless when one side
has no node 3.

`undefined` and `[]` never compare equal as field sets: they are opposite ends of
the lattice — every field versus none — and treating them as equal would hide a
total loss of visibility ([INV-QD-004](../invariants.md)).

A trace's nesting is bounded only by the `maxDepth` its evaluation ran under, so the walk
is an explicit-stack loop ([INV-QD-090](../invariants.md#inv-qd-090-a-pure-walk-over-a-caller-held-tree-never-exhausts-the-call-stack)).
`TracePath` stays the array of indices; `tracePathKey` is its text form and the address
`foldAligned` gives each position ([BEH-QD-319](./18-explanation.md)), so the node a
flip names is the node of an inspected tree whose `path` equals the flip's key. **A
difference carries its full path**: a pair that differs at every level of a deep chain
reports a path per level, which is quadratic in depth by the public type, so a deep
comparison is cheap only when few nodes differ.

## BEH-QD-195: The obligation gate reports what happened

> **Note (CCR-QD-393).** An `ObligationRecord`'s identity keys (`subjectId`, and `action` and `resourceId` when the question had them) are projected from the `Question` the allow answered by `obligationRecordFor` (`SinkEmit.ts`), beside `decisionRecordFor` (which replaced `failedRecord` and `decidedRecord`, ARCH-71), so both projections come from one module and an obligation row cannot disagree with what was asked (ADR-QD-100, ADR-QD-105). The projection is made once, before the handler runs, and only the outcome is stamped afterwards: a handler that reassigns the caller's `resource.id` does not change the row, and a resource whose id throws once the handler has run neither fails the success nor masks the handler's own error (INV-QD-035).

```ts
export type ObligationOutcome = "Discharged" | "HandlerFailed" | "Refused" | "NotRequired";
```

```
REQUIREMENT: An allow carrying obligations MUST produce an `ObligationRecord`
             naming the outcome, paired to the decision by evaluation id.
```

```
REQUIREMENT: An allow carrying none MUST produce nothing.
```

```
REQUIREMENT: The record MUST name the question's subject (`subjectId`) and, when
             the question had them, its `action` and the resource's string
             `id` (`resourceId`). It MUST NOT carry the resource itself: that
             stays on the decision row, so customer data is not disclosed
             twice to every sink.
```

The three keys are optional envelope keys under wire version 1 (the rule for the
future in ADR-QD-096, first used here), so a row written without them
decodes with them absent and re-encodes byte-identically. They let an obligation
row whose decision never arrived say whom it concerns.

> **Amended in CCR-QD-531.** The sentence read "under wire versions 2 and 3 ... so a row
> written before they existed decodes with them absent": the wire is renumbered to version 1 and
> read alone ([ADR-QD-238](../decisions/238-the-sink-wire-reads-only-its-current-version-renumbered-to-1.md)).

The gap this closes is a fidelity gap in the log, not a decoration: a binding
obligation nobody discharges turns an **allow** into a refusal at the
enforcement boundary, so a log of decisions alone showed such a request as
`ALLOW` while the caller received `UndischargedObligation`.

**Per decision, not per obligation, and that limit is honest.**
`ObligationHandler` receives one `ObligationDischarge` (the question and the allow,
so every duty at once) and returns `void`, so the library observes that a set was
presented and that the handler succeeded or failed — never which individual duty
was met. Reporting per-obligation state would mean changing the handler
contract, and a handler reporting falsely would still be unverifiable. The four outcomes are what can actually be known.

Reporting must not change the outcome: a handler that fails reports
`HandlerFailed` and then fails **unchanged**, so a sink can no more rewrite an
enforcement result than it can a decision
([INV-QD-035](../invariants.md#inv-qd-035-a-sink-cannot-change-a-decision)).

`decide` and `check` never reach this gate — they report rather than enforce, so
obligations are the caller's to read off the decision.

## BEH-QD-196: A port says which implementation it is

> **Amended 2026-12-06 (ADR-QD-242, CCR-QD-547).** The wiring report built from these names is read by the dock model's
> `explanation` store, which tells a sink that is absent from a dock that is merely silent
> ([BEH-QD-947](./36-devtools-island.md#beh-qd-947-a-dock-with-nothing-to-show-explains-why-in-one-ranked-sentence-with-its-fix)),
> and shown by the status strip beside the `connection` store's view of the source
> ([BEH-QD-946](./36-devtools-island.md#beh-qd-946-the-dock-model-states-what-its-source-is-doing)).
> The report carries no environment name, so the model names the page's own report `browser` and a reading a host
> supplies `server`; nothing in a port's `name` changes.

```
REQUIREMENT: Every port Shape MUST carry an optional `name`, and every
             implementation shipped here MUST set it.
```

```
REQUIREMENT: A wrapper MUST name itself around what it wrapped. Every derived
             wrapper — `…Retrying`, `…Bounded`, `…TimingOut` for each of the
             five ports, and the `recordingPort` decorator — composes
             "<inner> (<suffix>)", reading "?" for an unnamed inner.
```

A service value is an anonymous object literal, so the only way to distinguish a
fail-closed default from a real store was to call it and infer from the answer.
An operator seeing "everything denies" could not see that `AttributeResolverNone`
was wired — which is the single most likely cause of exactly that symptom.

`name` is **optional**, so no caller's implementation breaks, and **nothing
branches on it**. It is a label a reader sees, in the same category as
`StoredRecord.environment`, never an input to a decision. A wrapper composes —
`"attributeResolverFromRecord (retrying)"` — because losing the base
implementation's identity is losing the part that matters.

The composed name is a **display string only**. Nothing parses it, and whether a
service is its port's fail-closed default is not a reading of this name but the
structural fact [BEH-QD-571](#beh-qd-571-a-ports-fail-closed-default-is-a-fact-its-service-carries-through-every-derived-wrapper)
states (ARCH-94).

## BEH-QD-571: A port's fail-closed default is a fact its service carries, through every derived wrapper

```ts
export const isPortDefault: (d: { readonly port: PortName }, service: unknown) => boolean;
```

```
REQUIREMENT: `nonePort` MUST mark the default it builds with the port it
             defaults.
```

```
REQUIREMENT: Every derived wrapper — `…Retrying`, `…Bounded`, `…TimingOut` and
             the `recordingPort` decorator — and `decoratePorts` MUST carry the
             mark exactly when the inner shape has it.
```

```
REQUIREMENT: `isPortDefault` MUST answer true exactly when the service carries,
             as an own property, the mark naming `d.port`, and MUST be total
             over any value (a proxy whose trap throws, or a revoked one,
             reads not defaulted).
```

```
REQUIREMENT: A scripted double, a remote asker, a replay and a fixture MUST NOT
             carry the mark.
```

`decoratePorts` carries the mark by the slot it decorates, not by what its
decorator returns: when the slot held a default, whatever `f` returns is marked,
so a decorator that replaces the default with a real implementation still reads
defaulted. A result that accepts the property is marked in place, the very object
`f` returned, so a decorator that hands back an object it shares with the host
leaves the mark on that object: wherever the host also uses it, it reads as
defaulted. Return a fresh object (`d.make(...)`, a spread of `inner`) to keep the
host's own object unmarked.

Until ARCH-94 a reader decided "is this the default?" by parsing the display name
[BEH-QD-196](#beh-qd-196-a-port-says-which-implementation-it-is) composes, and
the parse misread both directions: a renamed wrapper that spread a default read
as a real adapter, and a fresh object a host named after a default read as one.
The first rows of `WiringDefaulted.test.ts` were red on the phase base for
exactly that reason.

The mark is a package-private, symbol-keyed own property set by `nonePort` and
copied by the derivations. It is invisible to `Object.keys` and to JSON, it is
never exported, and no evaluation path reads it: an authorization decision does
not depend on whether a port is a default. An extensible shape is marked in
place when it accepts the property, and keeps its identity, so a class instance
with `#private` fields or an internal slot (a `Map`) and a delegating object all
keep working. A shape that does not accept it (a frozen, sealed or otherwise
non-extensible one, or a proxy whose define trap refuses or throws) is copied
with its prototype and own descriptors: prototype methods and getters survive,
but state outside own properties (`#private` fields, internal slots) does not, so
a decorator that returns such an object with such state must return one that
accepts the property instead. An extensible object that inherits a read-only mark
accepts its own, so it is marked in place. `isPortDefault` is the one reader,
and `@qadi/devtools`' `wiringReport` is its caller.

Pinned by `PortDefault.test.ts` (every port's default, a real adapter, a scripted
double, a replay and a remote asker for every port, a record fixture, a spread copy and a hand-written spread of every port's default, an inherited mark, a hostile or revoked proxy, the derived
wrappers in every order, `decoratePorts`, a decorated shape with a prototype, an extensible instance with a `#private` field marked in place, a frozen shape copied, an object inheriting a read-only mark and a proxy that refuses or throws on the define),
`PortDefault.tst.ts` for the reader's signature, and
`Capture.test.ts`'s captured-default row.

## BEH-QD-572: A hand-written wrapper keeps the default only by spreading it

```
REQUIREMENT: A hand-written wrapper that spreads the inner shape
             (`{ ...inner, … }`) MUST read as its port's default when the
             inner is, whatever it is called. One that builds a fresh object,
             or delegates through `Object.create`, MUST read as a real adapter
             whatever it is called.
```

The fact is "built from the default's shape", not "behaves like the default",
and its limits are stated rather than hidden:

- A spread that **replaces the method** still reads defaulted, because the mark
  is carried by the spread and the reader looks no further.
- `Object.create(inner)` and a fresh object read as a real adapter: an inherited
  mark is not an own property.
- A **duplicate install** of `@qadi/core` mints a second, distinct symbol, so the
  other copy's defaults read as real adapters. The mark is never `Symbol.for`, so
  nobody can mint its key; but it can be read off an existing default with
  `Object.getOwnPropertySymbols`, so copying it onto another object is possible
  and deliberate. It labels a diagnostic and guards nothing.

A wrapper author who wants the report to see through the wrapper spreads `inner`.
Pinned by `PortDefault.test.ts` (M3 to M5) and `WiringDefaulted.test.ts`.

## BEH-QD-197: Port activity is counted

```
REQUIREMENT: `qadi_port_calls_total` MUST count calls the evaluator makes into a
             port, keyed by port.
```

```
REQUIREMENT: An attribute already present on the subject MUST count nothing.
```

```
REQUIREMENT: `qadi_predicate_port_calls_total` MUST count calls `toPredicate`
             makes into `AttributeResolver` and `DecisionHistory`, keyed by port,
             and `qadi_port_calls_total` MUST keep counting the evaluator's only.
```

A sibling rather than a second series of the first: `qadi_port_calls_total` keeps
its meaning, its description and its registry key, so nothing reading it changes
(the description is part of the key, ADR-QD-052). A deployment leaning on
`toPredicate` for row-level security reads its port traffic in the second metric,
and total port traffic is the sum of the two.

Nothing counted port calls, so an attribute store answering normally and one no
policy ever consulted looked identical — opposite problems with the same
symptom.

The second requirement is the short-circuit guarantee
([INV-QD-005](../invariants.md#inv-qd-005-short-circuit-preservation)) visible
as an absence: the evaluator consults the subject first and calls the port only
on a miss. A counter that fired regardless would make a resolver look busy when
it was never reached.

`qadi_port_retries_total` counts failed attempts inside a retrying wrapper.
Paired with the call count, that is a store *degrading* — the reading neither
number gives alone. `qadi_port_timeouts_total` counts calls a timing-out wrapper
cut off at its deadline — a store that stopped answering rather than one that
answered with failure.

```
REQUIREMENT: `qadi_port_retries_total` and `qadi_port_timeouts_total` MUST be
             keyed by port and MUST preregister all five port names, since every
             port has a retrying and a timing-out wrapper (BEH-QD-308). Their
             descriptions MUST NOT change, because a description is part of the
             metric's registry key (ADR-QD-052).
```

**Metrics rather than the sink, deliberately.** `Metric.MetricRegistry`'s default
is memoised on the reference, so these are readable with **zero wiring** — the
one Effect signal that can be. Correlating calls to a single evaluation would
mean threading a collector through `evaluateNode`, risking the short-circuit
guarantee for a debug view, so the Services screen gets aggregates and the
decision inspector does without.

## BEH-QD-368: A metric is declared once, and read through its export

> **See:** [BEH-QD-197](#beh-qd-197-port-activity-is-counted), [BEH-QD-189](#beh-qd-189-a-lookup-reports-how-the-cache-answered), [BEH-QD-317](./05-evaluator.md#beh-qd-317-a-readiness-probe-asks-the-ports-every-time), [ADR-QD-123](../decisions/123-a-metric-is-declared-once.md), [INV-QD-259](../invariants.md#inv-qd-259-a-metric-has-one-declaration-and-its-readers-import-it)

```typescript
import * as Effect from "effect/Effect";
import * as Metric from "effect/Metric";
import { decisionsTotal } from "@qadi/core";

// Every other evaluation metric is exported the same way: denialsByPolicyTagTotal,
// evaluationDurationMillis, evaluationErrorsTotal, decisionCacheLookupsTotal,
// predicatesTranslatedTotal.
export const denyShare = Effect.gen(function* () {
  const allow = yield* Metric.value(decisionsTotal.Allow);
  const deny = yield* Metric.value(decisionsTotal.Deny);
  const total = allow.count + deny.count;
  return total === 0 ? undefined : deny.count / total;
});
```

```
REQUIREMENT: `decisionsTotal` MUST hold exactly one series per `Decision` tag, and
             `decideQuestion` MUST update exactly the series of the decision it
             returns. The untagged base counter MUST NOT be exported.
```

```
REQUIREMENT: A failed evaluation MUST update `evaluationErrorsTotal` under its error
             tag and MUST NOT update `decisionsTotal`, `evaluationDurationMillis`
             or `denialsByPolicyTagTotal`.
```

```
REQUIREMENT: `decisionCacheLookupsTotal` MUST be updated once per `getOrCompute`,
             under the path it took.
```

```
REQUIREMENT: Every `qadi_*` metric MUST be declared once, at module scope, and MUST
             appear in the table below. A reader MUST read a metric through its
             export, never by matching its id.
```

The six metrics an evaluation, a cache lookup and a translation write used to be private to the
modules that wrote them, so a test found them by matching an id string in a snapshot — and a "not
counted" assertion written that way passed whether or not the metric existed (BEH-QD-317's only
guard was one). They are declared in `EvaluationMetrics.ts` and exported from the root. Their ids,
types, descriptions and series did not change: a description is part of the registry key
(ADR-QD-052), so a reworded one would be a different metric to every exporter.

All six are written on the evaluating fiber, so a `MetricRegistry` provided to that fiber receives
them (`isolatedMetrics`, or a host's own registry). `decisionsTotal` counts a decision the evaluator
reached, once, whichever route asked: a readiness probe (`createGuardHealthCheck`) updates none of
them (BEH-QD-317). `predicatesTranslatedTotal` counts successes only and carries no outcome
attribute; the compilers' counters in `@qadi/predicate-sql` and `@qadi/predicate-prisma` are tagged
`compiled` or `refused`.

The metrics of `@qadi/audit` and of the two compilers are exported from modules their package's
`exports` map does not reach (ADR-QD-099), so their own tests read them by reference while an
operator reads them through an exporter.

`CacheOutcome` is declared in `EvaluationMetrics.ts`, beside the frequency it closes, and is still
exported from the root. The wire literal in `SinkCodec.ts` restates its three words and is not
derived from it.

### Every metric Qadi declares

Checked against the declarations in both directions by `scripts/check-house-style.mjs`
(`[metric-table]`): a metric with no row, or a row with no declaration, fails the gate, and so does a
row whose type or file disagrees with the declaration. Reader is the value a reader imports; a
package-private one is reachable only from that package's own tests.

| Metric | Type | Series | Declared in | Reader |
| ------ | ---- | ------ | ----------- | ------ |
| `qadi_decisions_total` | Counter | `outcome`: `allow`, `deny` | `packages/core/src/EvaluationMetrics.ts` | `decisionsTotal.Allow`, `decisionsTotal.Deny` |
| `qadi_denials_by_policy_tag_total` | Frequency | the top-level policy tag | `packages/core/src/EvaluationMetrics.ts` | `denialsByPolicyTagTotal` |
| `qadi_evaluation_duration_millis` | Histogram | one distribution | `packages/core/src/EvaluationMetrics.ts` | `evaluationDurationMillis` |
| `qadi_evaluation_errors_total` | Frequency | the `EvaluationError` tag | `packages/core/src/EvaluationMetrics.ts` | `evaluationErrorsTotal` |
| `qadi_decision_cache_lookups_total` | Frequency | `hit`, `coalesced`, `miss` | `packages/core/src/EvaluationMetrics.ts` | `decisionCacheLookupsTotal` |
| `qadi_predicates_translated_total` | Counter | successful `toPredicate` calls only | `packages/core/src/EvaluationMetrics.ts` | `predicatesTranslatedTotal` |
| `qadi_port_calls_total` | Frequency | the port, for the evaluator | `packages/core/src/PortMetrics.ts` | `portCallsTotal` |
| `qadi_port_retries_total` | Frequency | the port | `packages/core/src/PortMetrics.ts` | `portRetriesTotal` |
| `qadi_port_timeouts_total` | Frequency | the port | `packages/core/src/PortMetrics.ts` | `portTimeoutsTotal` |
| `qadi_port_served_calls_total` | Frequency | the port, for a served read | `packages/core/src/PortMetrics.ts` | `servedPortCallsTotal` |
| `qadi_predicate_port_calls_total` | Frequency | the port, for `toPredicate` | `packages/core/src/PortMetrics.ts` | `predicatePortCallsTotal` |
| `qadi_hydration_dehydrated_total` | Counter | one series | `packages/core/src/HydrationMetrics.ts` | `hydrationDehydratedTotal` |
| `qadi_hydration_seeded_total` | Counter | one series | `packages/core/src/HydrationMetrics.ts` | `hydrationSeededTotal` |
| `qadi_hydration_dropped_total` | Frequency | the `HydrationDropReason` | `packages/core/src/HydrationMetrics.ts` | `hydrationDroppedTotal` |
| `qadi_hydration_rechecks_total` | Counter | one series | `packages/core/src/HydrationMetrics.ts` | `hydrationRechecksTotal` |
| `qadi_hydration_mismatches_total` | Counter | one series | `packages/core/src/HydrationMetrics.ts` | `hydrationMismatchesTotal` |
| `qadi_audit_writes_total` | Counter | `outcome`: what became of a record | `packages/audit/src/AuditWriteReport.ts` | package-private: `WRITES_COUNTERS` |
| `qadi_audit_staging_total` | Counter | `outcome`: what became of a staging attempt | `packages/audit/src/AuditWriteReport.ts` | package-private: `STAGING_COUNTERS` |
| `qadi_audit_entries_lost_total` | Counter | `after` and `staging`: what failed | `packages/audit/src/AuditWriteReport.ts` | package-private: `LOST_COUNTERS` |
| `qadi_audit_circuit_breaker_transitions_total` | Frequency | the state transitioned to | `packages/audit/src/CircuitBreaker.ts` | package-private: `trailBreakerTransitionsTotal` |
| `qadi_audit_stage_circuit_breaker_transitions_total` | Frequency | the state the stage breaker transitioned to | `packages/audit/src/CircuitBreaker.ts` | package-private: `stageBreakerTransitionsTotal` |
| `qadi_audit_commit_circuit_breaker_transitions_total` | Frequency | the state the commit breaker transitioned to | `packages/audit/src/CircuitBreaker.ts` | package-private: `commitBreakerTransitionsTotal` |
| `qadi_predicate_sql_compiled_total` | Counter | `outcome`: `compiled`, `refused` | `packages/predicate-sql/src/CompileMetrics.ts` | package-private: `compiledTotal` |
| `qadi_predicate_prisma_compiled_total` | Counter | `outcome`: `compiled`, `refused` | `packages/predicate-prisma/src/CompileMetrics.ts` | package-private: `compiledTotal` |
| `qadi_effect_ui_subject_mismatches_total` | Counter | one series | `packages/effect-ui/src/BindingMetrics.ts` | package-private: `subjectMismatchesTotal` |

## BEH-QD-198: An atom set records the questions it was asked

```ts
readonly asked: () => ReadonlyArray<AskedQuestion>;
```

```
REQUIREMENT: `asked` MUST record each distinct question once, in the order first
             asked, and MUST count a structurally equal policy as the same
             question.
```

```
REQUIREMENT: `asked` MUST NOT list one question twice, including after a garbage
             collection, and MUST NOT lose a question's hydrated seed to one, or
             to a registry's removal of an idle node (BEH-QD-517).
```

> **Amended 2026-11-12 (CCR-QD-427).** The requirement gains "or to a registry's removal of
> an idle node (BEH-QD-517)": the seed is held by its question and the registry holds a grant
> to it ([ADR-QD-149](../decisions/149-a-seed-is-held-by-its-question.md)).

```
REQUIREMENT: `asked` MUST bound itself: the atom set's own sweep MUST drop the
             oldest questions no reader holds open until at most
             `maxTrackedQuestions` remain, and MUST stop short of the bound
             rather than drop a question that is still held.
```

```
REQUIREMENT: A question any reader holds open MUST NOT be dropped, including
             while its decision is being recomputed after an invalidation.
```

```
REQUIREMENT: A question asked again after it was dropped MUST appear again,
             once.
```

The question book (`QuestionBook.ts`, ADR-QD-103) owns all four: it keys a
question structurally, holds its handle strongly while tracked, counts the
readers holding it open, and sweeps cold entries oldest-first. Eviction forgets
the handle as well as the row, so a question's seed that was written and never
read can be forgotten with it once more than `maxTrackedQuestions` questions are
cold; the default bound is 500. The atom set sweeps within a few macrotasks of the book
going over its bound ([BEH-QD-511](#beh-qd-511-an-atom-set-holds-its-own-bound-wherever-it-runs)),
so a seed written and never read for a question past the bound can be forgotten that
soon
([INV-QD-105](../invariants.md#inv-qd-105-a-live-question-is-never-evicted-and-one-question-has-one-handle-while-tracked)).

This is the honest basis for a "gates in the tree" panel, and the reason that
screen is keyed by **question** rather than by component instance. The atom set
keys structurally, so ten `<Can policy={isAdmin}>` in different places are **one
atom**: the library cannot tell them apart, and a panel listing ten rows would
invent a distinction the architecture does not have.

Recorded in the atom layer rather than by components registering themselves —
this is the "asked" half of the panel, and it still answers exactly this
requirement: one row per distinct question, keyed structurally.

**Superseded.** This section previously stopped there, concluding that
[AGENTS.md §13](../../AGENTS.md) forbids anything more: an instance registry
would breach both "no React state for decisions" and "one
`useSyncExternalStore` call", so DOM highlighting — which needs one — was
dropped rather than bought at that price.
[ADR-QD-053](../decisions/053-a-gate-can-be-found.md) found the premise true
and the conclusion false: `GateRegistry.ts` was a module-scope map a guard
writes to from an effect, not React state (it is now each atom set's own
`gates`, ADR-QD-080), and nothing in it re-renders
anything, so neither rule is touched. The panel now shows both views, because
they are different questions rather than rivals: `asked()` above still says
what has been **asked**, unchanged; `atoms.gates` says who is **asking**,
keyed by component instance instead of by question. DOM highlighting is built
on the second view (`@qadi/devtools`'s lens), not dropped.

## BEH-QD-199: A record has a wire form, encoded and decoded by one operation each way

```ts
export const SinkRecordJson: Schema.Codec<…>; // version-1 bytes: the wire schema's encoded side
export type SinkRecordJson = …;
export const WIRE_VERSION: 1; // the version encodeSinkRecord writes, stated once
export const WIRE_VERSIONS: readonly [1]; // [WIRE_VERSION]: what decodeSinkRecord reads
export type WireVersion = 1; // (typeof WIRE_VERSIONS)[number]
export const encodeSinkRecord: (record: SinkRecord) => Result<SinkRecordJson, SinkRecordNotEncodable>; // writes version 1
export const encodeSinkRecordString: (record: SinkRecord) => Result<string, SinkRecordNotEncodable>;
export const decodeSinkRecord: (input: unknown) => Result<SinkRecord, SinkRecordNotDecodable>;
export const decodeSinkRecordString: (text: string) => Result<SinkRecord, SinkRecordNotDecodable>;
// SinkRecordNotDecodable.refusal: NotJson | TooDeep | Malformed | Inconsistent { disagreement } | UnsupportedVersion { version, supported }
// Inconsistent.disagreement: the first DecisionDisagreement found (BEH-QD-039)
// UnsupportedVersion.version: the value sent, or undefined when the record names none (a pre-0.10 record)
```

```
REQUIREMENT: Every outbound path — forwarding, the decision stream, the audit
             encoder — MUST produce a record's wire form through
             `encodeSinkRecord`/`encodeSinkRecordString`, and every inbound
             path MUST read one through `decodeSinkRecord`/
             `decodeSinkRecordString`. No adapter may assemble its own guard,
             projection, encode or parse.
REQUIREMENT: `decodeSinkRecord` MUST validate untrusted input, MUST NOT
             produce a half-built record, and MUST NOT throw.
REQUIREMENT: `decodeSinkRecord` MUST refuse a decision record whose decision
             contradicts its own trace, or whose `evaluationId`, `subjectId`
             or policy tag contradict its decision, as `Inconsistent`, naming
             the first disagreement (INV-QD-170).
```

```
REQUIREMENT: `decodeSinkRecord` MUST read wire version 1 (`version: 1`), and only it.
             It MUST refuse an object whose `version` is anything else, or absent,
             as `UnsupportedVersion`, naming the version sent (`undefined` when
             absent) and the versions it reads (`[1]`), never as `Malformed`, and
             MUST NOT upgrade, repair or partly decode such a record. A trace
             carrying no `undetermined` mark reads as established.
REQUIREMENT: A change to the wire's content is a new version.
REQUIREMENT: `encodeSinkRecord` MUST write version 1.
```

> **Amended in CCR-QD-531 (ADR-QD-238).** The first requirement read: "`decodeSinkRecord` MUST
> read wire versions 2 and 3 (`version: 2`, `version: 3`), and only them", and the third:
> "`encodeSinkRecord` MUST write version 3." The wire is renumbered to version 1 and read alone
> before first release, because nothing is stored at an earlier version, so every other version
> (0, 2, 3, 4, 5, a numeric string, any other value) and a missing `version` is `UnsupportedVersion`
> with `supported: [1]`. A pre-0.10 record that carries `"version":1` is read as the current wire and
> is `Malformed`, naming `outcome`, never upgraded.

> **Amended in CCR-QD-182 (0.11.0).** The first requirement read: "`decodeSinkRecord`
> MUST read wire version 1 (no `version` key) and wire version 2 (`version: 2`),
> and MUST decode both to the same `SinkRecord` for the same record. It MUST
> refuse any other `version` as `UnsupportedVersion`, naming the version sent and
> the versions it reads, never as `Malformed`." The second read: "Version 1 MUST
> stay readable for good: its schema is frozen, and a change to the wire is a new
> version." Both were reversed by the maintainer's decision recorded in
> [ADR-QD-096](../decisions/096-the-sink-wire-is-versioned-and-its-outcome-exclusive.md)'s
> 2026-10-06 amendment.

> **Amended in CCR-QD-493 (ADR-QD-214).** The first requirement read: "`decodeSinkRecord`
> MUST read wire version 2 (`version: 2`), and only it", and the third: "`encodeSinkRecord`
> MUST write version 2." Version 3 adds one thing, the trace's optional `undetermined`
> mark, which a strict reader of version 2 would refuse as an excess property, so by the
> rule in the second requirement it is a new version. Version 2 stays readable, so a
> retained audit row is not stranded. See
> [ADR-QD-096](../decisions/096-the-sink-wire-is-versioned-and-its-outcome-exclusive.md)'s
> 2026-11-27 amendment.

The wire is versioned
([ADR-QD-096](../decisions/096-the-sink-wire-is-versioned-and-its-outcome-exclusive.md)).
Version 1 carries `version: 1` and the decision's outcome as one tagged value,
`outcome: { _tag: "Decided", decision } | { _tag: "Failed", error } | { _tag: "Withheld", kept }`, the
same closed union `DecisionRecord.outcome` is, and the trace's optional `undetermined` mark on a
denying node whose rule could not be established (ADR-QD-214): a record carrying none of the optional
keys writes the same bytes as the record without them always did. This release writes version 1 and
reads version 1 alone ([ADR-QD-238](../decisions/238-the-sink-wire-reads-only-its-current-version-renumbered-to-1.md)).
A pre-0.10 record, which carries no `version` key and the outcome as two optional fields, `decided` and
`failed`, is refused for its version, with `version: undefined`, rather than as malformed, because its
fix is a build, not a sender bug: an audit row is re-encoded with 0.10.x before the store's readers
upgrade, and a 0.9 sender upgrades. A record of any other version has the same fix: read it with a build
that reads that version, or have its sender write a version this reader reads. A JSON value that is not
an object is not a record of any version, and is `Malformed`.

> **Superseded in CCR-QD-531.** Version 2 carries `version: 2` and the decision's outcome as one tagged
> value, `outcome: { _tag: "Decided", decision } | { _tag: "Failed", error }`, the same closed union
> `DecisionRecord.outcome` is. Version 3 is version 2 with one added thing, the optional `undetermined`
> mark on a denying trace node whose rule could not be established (ADR-QD-214): an established record's
> version-3 bytes equal its version-2 bytes with only `"version":3` changed. This release writes version 3
> and reads versions 2 and 3, and a version-2 trace, which carries no mark, reads as established. Version 1
> — every `@qadi/core` before 0.10 — has no `version` key and carries the outcome as two optional fields,
> `decided` and `failed`; 0.10.x reads it, 0.11.0 refuses it. A record naming no version is refused for
> its version, with `version: undefined`, rather than as malformed, because its fix is a release, not a
> sender bug: an audit row is re-encoded with 0.10.x (which reads version 1 and writes version 2) before
> the store's readers upgrade, and a 0.9 sender upgrades. An unknown newer version has the other
> release-shaped fix — upgrade the reader. A JSON value that is not an object is not a record of any
> version, and is `Malformed`.

An in-memory sink hands a consumer real objects. Anything crossing a process
boundary — a socket to a devtools page, a replica forwarding to a shared store, a
serverless function shipping its log before it dies — needs a form that survives
JSON and rebuilds on the far side. Before
[ADR-QD-095](../decisions/095-sinkcodec-owns-both-directions.md) every such path
assembled its own subset of a guard, a projection and a schema encode, and each
subset differed: an `Error` cause crossed as `{}` on two paths and as
`{name, message}` on a third, and a cyclic cause ended every subscriber of the
decision stream. One operation each way is what makes "the same wire" true.

**A record crossing a process boundary crosses a trust boundary**, which is
exactly the reasoning [ADR-QD-002](../decisions/002-schema-derived-policy-adt.md)
applies to policies. So the wire form is a Schema and decoding validates rather
than casts: a payload naming a policy shape the ADT does not have is refused,
not walked. A refusal is a `SinkRecordNotDecodable` whose closed
`DecodeRefusal` says why: `NotJson` (text only), `TooDeep`, `Malformed` or
`Inconsistent` or `UnsupportedVersion`. `Inconsistent` is a well-formed record, of either version it reads, that contradicts itself: the decision it carries
says one thing and its own trace another (the verdict, `visibleFields`, `obligations` or a denial's `reason`), or its `evaluationId`, `subjectId` or the tag of the
policy it names are not the decision's. That is neither version skew nor a malformed record, so it has its own reason (a producer that built a
decision by hand, or tampering), and the check is the same `decisionDisagreement` rule the constructor guarantees in memory (INV-QD-170). The wire
bytes do not change: the encoder never wrote such a record, so the version does not move for it.

`decodeSinkRecord` pre-checks structural depth before `Schema` ever recurses
into the input — the same `DecodeDepthGuard.ts` guard, in the same order,
`Policy.ts`'s own `fromJson`/`fromJsonValue` run, since the wire embeds
`Policy` and the self-recursive `TraceSchema` and neither has a depth cap of its
own. A payload nested past that guard is refused as `TooDeep` rather than
raising the `RangeError` `Schema.suspend`'s own descent would otherwise raise.

The wire shape lives beside the record it describes rather than inside whichever
transport carries it first, because it is a contract two processes agree on, not
a transport detail. Its outcome shape and any version handling live behind
`decodeSinkRecord`, so they change in `SinkCodec.ts` alone.

```
REQUIREMENT: `decodeSinkRecord` MUST reject an excess property inside its
             embedded `Policy`, not silently strip it.
REQUIREMENT: `decodeSinkRecord` MUST ignore a top-level envelope key it does
             not declare, and MUST still refuse an undeclared key at any nested
             position — the policy, the trace, the decision, the error.
```

The wire embeds the same `Policy` schema across the identical trust boundary
ADR-QD-002 describes, so it decodes through `untrustedDecoder`
(`UntrustedDecode.ts`, BEH-QD-486), whose strict options
(`{ onExcessProperty: "error" }`) are private to it, rather than with `Schema`'s
default `"ignore"`. Before CCR-QD-139 it did not: a wire record whose embedded policy
carried a typo'd field — `{"_tag":"HasPermission","permision":...}` — decoded
successfully, silently dropping the grant rather than reporting the typo,
exactly the class of silent data loss ADR-QD-002 exists to rule out.

The envelope is the one exception, and it is the top level only
([ADR-QD-096](../decisions/096-the-sink-wire-is-versioned-and-its-outcome-exclusive.md)).
A newer sender adding envelope metadata — a `traceparent`, a host name — used to
have every record refused by an older reader for the length of a rolling deploy
(GH-01). `Schema`'s parse options apply to a whole decode call, so the reader
states `unknownKeys: "ignore"` and the decoder projects the input onto the
keys its member declares before the guard, then decodes that strictly: an
unknown top-level key is neither decoded nor walked, however deep, and an
unknown key one level down is refused as before
([BEH-QD-622](./08-serialization.md#beh-qd-622-an-ignored-key-is-never-walked-so-it-cannot-refuse-the-input),
[ADR-QD-170](../decisions/170-an-envelope-states-its-unknown-key-policy-at-its-decoder.md)). A change to content — anything nested — needs a new
wire version, not a new envelope key.

```
REQUIREMENT: An `EvaluationError` MUST cross carrying its tag; its stable code
             is derived from `_tag` on the receiving side (ADR-QD-060), and it
             MUST be rebuilt from the tag.
```

`ERROR_CODES` exists, by its own comment, "for logging and cross-process
correlation"; this is that use. The code is not carried on the wire: a receiver
derives it from the decoded error's `_tag` with `errorCode`, which cannot drift
from the tag the way a second, independently written wire value could, and a
sender cannot make a receiver reconstruct one class by naming another's code.

> **Corrected in CCR-QD-179.** This requirement used to read "MUST cross carrying
> its tag and its stable code". ADR-QD-060 dropped `code` from the wire in 0.5.0;
> the requirement had not followed.

The mapping is not hand-written. Since
[ADR-QD-060](../decisions/060-schema-taggederror-for-the-nine-wire-crossing-errors.md)
(narrowed by
[ADR-QD-072](../decisions/072-schema-taggederror-for-accessdenied-and-undischargedobligation.md))
the wire-crossing `EvaluationError` tags are `Schema.TaggedError` at their own
definition in `Errors.ts` — the measured, budgeted exception `AGENTS.md §4`
carries for exactly this class of error. The wire's error member is nothing
more than `Schema.Union` of those classes themselves, private to
`SinkCodec.ts`. What survives as hand-written, and what the **round-trip
property** below guards, is the tag-driven rebuild into record classes.

## BEH-QD-450: A record's wire envelope is its fields plus a version, stated once

> **See:** [ADR-QD-135](../decisions/135-sink-record-fields-stated-once.md),
> [ADR-QD-095](../decisions/095-sinkcodec-owns-both-directions.md)
>
> **Invariant:** [INV-QD-290](../invariants.md#inv-qd-290-a-records-class-and-its-wire-envelope-list-the-same-fields)

```ts
// packages/core/src/SinkRecordFields.ts (package-private, not in the barrel)
export const decisionRecordFields: Schema.Struct<{
  evaluationId; at; subjectId; policy; resource?; action?; cache?;
}>;
export const obligationRecordFields: Schema.Struct<{
  evaluationId; at; outcome; obligationIds; subjectId?; action?; resourceId?;
}>;
// DecisionRecord  = Data.TaggedClass over decisionRecordFields.Type & { outcome: EvaluationOutcome }
// ObligationRecord = Data.TaggedClass over obligationRecordFields.Type
// the wire         = { _tag, version, ...fields.fields } (+ the decision's `outcome`, as OutcomeWire)
```

```
REQUIREMENT: Each sink record's envelope fields MUST be stated once, and the
             record type and the wire envelope (the one version's struct) MUST both derive from
             that one statement, so a field cannot be on one and not the other.
REQUIREMENT: `encodeSinkRecord` MUST add only `version` (and, for a decision,
             the outcome in its wire form) to the record's own fields, and
             `decodeSinkRecord` MUST strip only `version` (and rebuild the
             decision's outcome) before constructing the record. Neither MAY
             name an envelope field.
REQUIREMENT: ADR-QD-106's checks on a decision's outcome (`Inconsistent`) MUST
             run unchanged.
```

The decision's `outcome` is the one field outside the shared struct: in memory it is
`Decided | Failed` and on the wire `OutcomeWire`, and the rebuild's checks sit between
them. Adding a field to a record is one edit, to the leaf's struct; the class's type,
the wire, the projection and the rebuild follow, and the generated every-shape round trip in
`SinkCodec.test.ts` (both tags, every optional key absent, present and `undefined`) is where
the new key's slot is listed. The wire did not change when this requirement was written
(ADR-QD-135): the goldens are the bytes of version 2 as before, and no version moved.

> **Amended in CCR-QD-529.** Versions 2, 3 and 4 share the one struct, and version 4 writes the keys the
> struct gained (`traceId`, `spanId`, `policyRef`, `erased`) after `cache` and `resourceId`, absent unless
> stated ([BEH-QD-905](./24-decision-sink.md#beh-qd-905-the-sink-wire-is-written-and-read-at-version-1)).

> **Amended in CCR-QD-531.** The wire has one version, 1, and the one struct reads it and no other: it
> writes the keys the struct gained after `cache` and `resourceId`, absent unless stated, and the goldens
> are the bytes of version 1 (`fixtures/sinkWireV1.ts`). The two amendments above name the versions this
> sentence replaces
> ([ADR-QD-238](../decisions/238-the-sink-wire-reads-only-its-current-version-renumbered-to-1.md)).

## BEH-QD-200: What the wire cannot carry, the sender refuses and names

```
REQUIREMENT: An error's `cause` MUST cross through `Schema.Defect()`: an
             `Error` keeps `name`, `message` and `cause`, and any other value is
             normalised to JSON (a cycle dropped, a `bigint` as "10n", a
             non-finite number as `null`). A record MUST NOT be refused because
             of its cause.
REQUIREMENT: `encodeSinkRecord` MUST refuse, naming the refusal and the path it
             was found at, any value that would not round-trip — a cycle, a
             value nested deeper than the receiver's decode bound, `NaN` or
             `±Infinity` or an invalid `Date`, a function, a symbol, a `bigint`,
             an `undefined` array element, an object JSON renders as something
             it is not (`Map`, `Set`, `RegExp`, binary data, `Error`, a boxed
             primitive, a custom `toJSON`, any other built-in) — MUST refuse
             anything `decodeSinkRecord` would refuse, and MUST NOT throw.
REQUIREMENT: A decision record naming neither outcome, or both, MUST be refused
             by `decodeSinkRecord`; it MUST NOT decode to a record.
```

`cause` is `unknown` — whatever a caller's resolver threw — so it may be an
`Error`, a circular object, or a function. It is diagnostic, and an outage
record is the one an operator most wants to see, so it is normalised rather than
refused. `Schema.Defect()` is a maintained library schema, and now governs
`cause` on every outbound path, not only forwarding (ADR-QD-095 amends
ADR-QD-060).

> **Corrected in CCR-QD-179.** This requirement used to read "An error's `cause`
> MUST be rendered to a string". Since ADR-QD-060 forwarding wrote
> `{name, message}`, and the decision stream and the audit encoder wrote `{}`.

Everything else in a record is checked on the encoded output, by one walk, so no
field can be missed: the refusal is a `SinkRecordNotEncodable` whose closed
`EncodeRefusal` is `Circular`, `TooDeep`, `NonFinite`, `Unrepresentable`,
`Opaque` or `EncodeFailed` (the schema rejected the record, or reading it
threw). Each adapter reports a refusal in its own words and drops only that
record.

**Named normalisations.** A property whose value is `undefined` is absence, not a
hazard: JSON drops the key and decode reads it as absent. A valid `Date` in
`resource` or `params` crosses as its ISO string and decodes as a string. These,
and the `cause` normalisation above, are the only ways a decoded record differs
from the one encoded ([INV-QD-096](../invariants.md#inv-qd-096-whatever-the-record-codec-emits-it-accepts)).

In wire version 1 a record cannot name both outcomes or neither: `outcome` is
one tagged value, and a missing or doubled one is a schema failure like any
other (`Malformed`). Only pre-0.10 bytes (no `version` key) could say "both" or "neither", and
since 0.11.0 those are refused as `UnsupportedVersion` before any outcome is
read. A record is not something to be repaired at the receiver: no outcome is
invented and none is chosen.

> **Corrected in CCR-QD-180.** This requirement used to read "A decision record
> naming neither outcome MUST decode to a `Failed` that says so", and the decode
> invented a `MissingResource` error for it — indistinguishable by code
> (`ACL004`) from a real resolver-wiring failure, so a devtools row or a metric
> bucketed by code could not tell a missing attribute from a malformed record
> (ticket 96). A record naming both outcomes silently kept `decided`, an
> artifact of the order the fields were checked in (ticket 155).

**Optional fields normalise.** `Schema.optional` drops an absent key on decode,
so a field written as explicitly `undefined` arrives absent. Both read as
`undefined`, so nothing downstream can tell; it is stated here because a test
comparing structurally can.

## BEH-QD-536: A decode refusal is described by core, in one bounded sentence

> **See:** [ADR-QD-153](../decisions/153-core-owns-describing-a-decode-refusal.md),
> [ADR-QD-116](../decisions/116-the-json-refusal-vocabulary-is-a-leaf-of-its-own.md)
>
> **Invariant:** [INV-QD-104](../invariants.md#inv-qd-104-a-refusal-report-says-where-never-what)

```ts
// packages/core/src/SinkWire.ts
export const describeDecodeRefusal: (self: DecodeRefusal) => string;
export type DecodeRefusalAnnotations = { readonly "qadi.refusal": DecodeRefusal["_tag"] };
export const decodeRefusalAnnotations: (self: DecodeRefusal) => DecodeRefusalAnnotations;
export const decodeRefusalOf: (
  refusal: UntrustedRefusal | Extract<DecodeRefusal, { readonly _tag: "UnsupportedVersion" }>,
) => DecodeRefusal;
```

```
REQUIREMENT: `describeDecodeRefusal` MUST give one sentence for each
             `DecodeRefusal` member, MUST NOT throw and MUST NOT call user code,
             whatever `UnsupportedVersion.version` holds.
REQUIREMENT: `describeDecodeRefusal` MUST show at most 40 UTF-16 code units of a
             string version and at most 200 of a `Malformed.message`.
REQUIREMENT: `decodeRefusalAnnotations` MUST return exactly the one key
             `qadi.refusal`, the refusal's `_tag`, and MUST NOT carry `message`
             or `version`.
REQUIREMENT: A consumer MUST report a decode refusal through these, and MUST NOT
             restate the vocabulary in words of its own.
```

The five sentences each say whose fix it is: `NotJson` is the transport, which
truncated or replaced the text; `TooDeep` is an older or foreign sender, because a
current one refuses to emit that depth; `Malformed` is a wire disagreement between
the sender and this reader; `Inconsistent` is a record built by hand or tampered
with, not version skew; `UnsupportedVersion` says which side to upgrade, the reader
if the version is newer and the sender if it names none.

The sentence is not an annotation. It carries the sender's message and a bounded
description of the version it sent, and the default logger copies annotations onto
the current span, so the annotations stay the one tag
([INV-QD-104](../invariants.md#inv-qd-104-a-refusal-report-says-where-never-what)).
A version is any JSON value, so it is described by its type alone: a string is
quoted and cut, a number or boolean is written out, `none` is an absent version,
and anything else is a noun, with no property read on it.

`decodeRefusalOf` is the one mapping from an untrusted decoder's refusal (or a
version refusal) to a `DecodeRefusal`. `SinkCodec.ts` and `@qadi/audit` both read
it rather than restate it, and a new member is a compile error in `@qadi/core`
alone.

## BEH-QD-537: A record and its JSON form come from one strict decode

> **See:** [ADR-QD-153](../decisions/153-core-owns-describing-a-decode-refusal.md),
> [ADR-QD-143](../decisions/143-untrusted-json-is-decoded-through-one-module.md)
>
> **Invariant:** [INV-QD-325](../invariants.md#inv-qd-325-an-audit-entrys-record-is-the-json-form-of-the-record-the-strict-decode-accepted)

```ts
// packages/core/src/SinkCodec.ts
export interface DecodedSinkRecord {
  readonly record: SinkRecord;
  readonly json: SinkRecordJson;
}
export const decodeSinkRecordWithJson: (
  input: unknown,
) => Result.Result<DecodedSinkRecord, SinkRecordNotDecodable>;
```

```
REQUIREMENT: `decodeSinkRecordWithJson` MUST refuse exactly what
             `decodeSinkRecord` refuses, with the same `DecodeRefusal`.
REQUIREMENT: Its `json` MUST be the strict decode's own output (an undeclared
             envelope key absent, keys in the schema's order) and MUST NOT come
             from re-encoding `record` or from a second decode.
REQUIREMENT: `decodeAuditEntry`'s entry `record` MUST be that `json`.
```

The pair is one schema-level transformation inside the strict decode's own schema,
not a second decode of the input, and it is counted in `UNTRUSTED_DECODE_BUDGET`
because it is a `Schema.decodeTo`. `decodeSinkRecord` and `decodeSinkRecordString`
read through the same path, so there is one decode to keep correct. A re-encode
would be a different value: it can fail with `SinkRecordNotEncodable` on a read
path, and it normalises a `Defect` cause. The measured cost, a little over twice
the decode, is in [ADR-QD-153](../decisions/153-core-owns-describing-a-decode-refusal.md).

## BEH-QD-511: An atom set holds its own bound, wherever it runs

```
REQUIREMENT: `asked()` MUST return to `maxTrackedQuestions` once the readers
             holding the excess have released, with no `QadiProvider`: on a bare
             `AtomRegistry`, or in a non-React host. No caller schedules the
             sweep, and none can ask for one.
```

The question book signals when an admission leaves it past its bound and when a
release leaves a question at zero readers while it is over, and the atom set sweeps
after that call has returned, on one deferred fiber per pressure episode
([ADR-QD-148](../decisions/148-the-atom-set-owns-its-eviction-sweep.md)). Before it,
the bound held only where a provider forked a sweep, so a host with none saw `asked()`
grow without limit.

```typescript
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { EvaluationServicesNone, hasPermission, permission } from "@qadi/core";
import { makeQadiAtoms } from "@qadi/react";

const atoms = makeQadiAtoms(EvaluationServicesNone, { maxTrackedQuestions: 2 });
const registry = AtomRegistry.make();

/** Mounts and releases more questions than the bound; no provider is involved. */
export const askThree = () => {
  for (const name of ["a", "b", "c"]) {
    const release = registry.mount(atoms.decision(hasPermission(permission("doc", name))));
    release();
  }
  // Once the atom set's sweep has run, a few macrotasks later, `atoms.asked()` is two long:
  // the oldest question is forgotten and the two newest are kept.
};
```

Source: `packages/react/src/QadiAtoms.ts`, `packages/react/src/QuestionBook.ts`,
`packages/react/src/SweepScheduler.ts`. Tests: `packages/react/test/QadiAtoms.sweep.test.ts`
(S1, S2, S4).

## BEH-QD-915: The diagnostics wire carries no reason text and projects every port-call row

> **Invariant:** [INV-QD-467](../invariants.md#inv-qd-467-a-sink-receives-only-records-its-redaction-projected)
>
> **See:** [ADR-QD-236](../decisions/236-the-devtools-routes-reauthorize-by-default-allow-exact-origins-and-serve-diagnostics.md),
> [ADR-QD-235](../decisions/235-a-record-is-redacted-for-its-audience-at-the-one-delivery.md),
> [BEH-QD-914](./23-http.md#beh-qd-914-the-diagnostics-reading-is-a-guarded-devtools-route)

```ts
// @qadi/devtools (DiagnosticsWire.ts), exported from its root
export const DiagnosticsWire: Schema.Codec<DiagnosticsWire>;
export const makeDiagnosticsRead: (
  options?: DiagnosticsReadOptions, // the handed layer, the collector, a Redaction (default NO_REDACTION)
) => Effect.Effect<Effect.Effect<Schema.Json>, never, Scope.Scope>;
// UntrustedRefusal is @qadi/core's closed NotJson | TooDeep | Malformed
export const decodeDiagnostics: (text: string) => Result.Result<DiagnosticsWire, UntrustedRefusal>;
```

```
REQUIREMENT: `DiagnosticsWire` MUST carry the wiring read (`NotHanded`, `Failed` or
             `Read{ report }`), the port activity rows and, when a collector was handed
             over, the port-call rows with their `dropped`, `capacity` and
             `evictedThrough`.
REQUIREMENT: A failed wiring build MUST cross as `Failed` with no reason text.
REQUIREMENT: Every port-call row MUST be projected by the audience's `Redaction`, through
             core's `redactPortRow`, before it is encoded, and a row the redaction has not
             projected MUST NOT be encoded.
REQUIREMENT: A port-call row MUST be a closed struct of its port name, `span`, `at`,
             `durationMillis` (absent while the call is in flight), `traceId`, `spanId`,
             `parentSpanId` (optional) and `fields`, whose values are span values only: a
             string, a number or a boolean.
REQUIREMENT: The client MUST decode through core's `untrustedDecoder`, refusing an
             undeclared key. A body that is not valid MUST be a typed refusal, a failed
             `Result`, never a thrown defect, and the decode MUST add no decode site to
             `@qadi/devtools`.
REQUIREMENT: `makeDiagnosticsRead` MUST build the handed layer once, in the caller's scope,
             and each read MUST project afresh.
```

The in-process wiring read keeps the failure's text (`WiringRead.Failed.reason`, a `Cause.pretty`
trace) for the host's own process, and that text **must not cross a trust boundary**: it can
quote anything the host's layer touched, a connection string or an attribute value included. The
wire therefore has the failure and not its words, and a viewer is told that the wiring failed and
to look at the host's logs.

A port-call row carries the resource id of a scoped question (`resourceId`) and is shown in the
dock and served here, so it is the fourth of the six exits of one projection
([BEH-QD-908](./24-decision-sink.md#beh-qd-908-one-projection-covers-six-exits)): the body
carries no value planted in an erased position, and an allowlisted value (a port name, an attribute
name) survives. The route that serves it is
[BEH-QD-914](./23-http.md#beh-qd-914-the-diagnostics-reading-is-a-guarded-devtools-route)'s.

---

_Previous: [24 — The Decision Sink](./24-decision-sink.md)_
