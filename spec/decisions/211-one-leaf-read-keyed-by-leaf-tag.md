# ADR-QD-211 — One leaf read keyed by leaf tag, and the missing-resource name stated once

> **Document Control**
>
> | Property       | Value                                          |
> | -------------- | ---------------------------------------------- |
> | Document ID    | QADI-ADR-211                                   |
> | Revision       | 1.1                                            |
> | Effective Date | 2026-11-29                                     |
> | Status         | Accepted — amends ADR-QD-109, ADR-QD-134, ADR-QD-189, ADR-QD-203 and INV-QD-425; keeps ADR-QD-060 and ADR-QD-099 |
> | Author         | Qadi Engineering                               |
> | Classification | Architecture Decision Record                   |
> | Change History | 1.1 (2026-12-02): dated note: the per-port name and the leaf status of ScopedLeaf.ts re-checked and standing (ADR-QD-227, CCR-QD-507)<br>1.0 (2026-11-29): new (ARCH-145, CCR-QD-490) |

---

## Context

A resource-scoped port read fails with `MissingResourceId` when its request asks about one resource and has no usable id
([ADR-QD-134](./134-a-resource-scoped-port-read-is-one-read.md)). The error's `relation` names what the leaf asks about: an acted
leaf's event, a relationship leaf's relation, a signature leaf's meaning. Before this decision that name was a fact of no
declaration. It was spelled by hand at five call sites: the three calls of `readScoped` in `PortAccess.ts` passed `leaf.event`,
`leaf.relation` and `leaf.meaning` as a trailing argument, and the two fixture judgements passed `leaf.event` and `leaf.meaning`
to `requireResourceId`. A sixth read, the acted judgement's site refusal, read `leaf.event` again.

Three facts made that worth changing.

- **A live defect.** `MissingResourceId` is a `Schema.TaggedError` whose `relation` was `Schema.String`
  ([ADR-QD-060](./060-schema-taggederror-for-the-nine-wire-crossing-errors.md)), and its constructor validates. A leaf whose name is not a string,
  at `Resource` scope with no usable id, made `new MissingResourceId({ relation })` throw `Schema validation failed`. The acted and
  signature judgements threw, and the acted, relationship and signature reads died. A policy decoded from JSON holds strings, so
  only an untyped caller reached it, but it broke the totality [ADR-QD-189](./189-remedies-asks-core-whether-a-fixture-row-meets-a-signature-or-acted-leaf.md)'s
  decision 4 promises and the house rule that an authorization decision never becomes a defect.
- **The per-port facts live on the description.** [ADR-QD-203](./203-the-remaining-per-port-facts-live-on-the-port-description.md)
  moved every remaining per-port fact onto the port description ([INV-QD-425](../invariants.md)), and the name a scoped port's
  leaves ask about was one it did not move.
- **Five reads, one shape.** `PortAccess.ts` exported five reads (`readAttribute`, `askActed`, `askRelationship`, `askCustom`,
  `askSignature`), each its port's `Effect.fn(d.span)` over the same routing. ADR-QD-203 measured that routing and closed its
  record with a gate: reopening it needs a new measurement. Folding the five into one table keyed by the leaf's tag touches the
  routing, so it was built, typed and measured before it could land.

## Decision

The name each scoped port's leaves ask about is one fact on that port's description. A name that is not a string fails typed, with
a `MissingResourceId` that has no `relation`. And, measured and passed, every port-reading leaf is read through one table keyed by
its tag. `PortAccess.ts`, `PortDescription.ts`'s `ScopedName` and `ScopedLeaf.ts` are out of the barrel
([ADR-QD-099](./099-entry-points-are-a-closed-list.md)), so the listings below are fenced `ts`: a compiled example could not import
them. The public change is one member's type and one member on three exported values: `decisionHistoryPort`,
`relationshipResolverPort` and `signatureHistoryPort` are barrel exports, so a consumer sees and can call their `leafName`, while
`ScopedName`, the type it is declared by, stays out of the barrel. Exporting it would add a public name for package scaffolding
(AGENTS.md §9) to read a member a consumer has no use for, so the member is left visible and its type unnamed.

### The name is the scoped description's fact

`PortDescription.ts` exports one interface:

```ts
export interface ScopedName<L> {
  readonly leafName: (leaf: L) => string;
}
```

Each of the three scoped descriptions is declared `PortDescription<…> & ScopedName<…>` and built as a spread of
`makePortDescription({ … })` with `leafName` beside it: `decisionHistoryPort` states `(leaf) => leaf.event` for both acted tags,
`relationshipResolverPort` states `(leaf) => leaf.relation` and `signatureHistoryPort` states `(leaf) => leaf.meaning`. The two
unscoped descriptions state nothing. `readScoped` requires `DescriptionOf<K> & ScopedName<ScopedLeafOf<K>>`, so a port whose leaf
becomes scoped is a compile error at its read until its description states the name. `PortDescription`'s type parameters and
`makePortDescription` are unchanged: a `leafName` member in the builder's argument is an excess-property error (TS2353) and would
be dropped from its return type, so the fact is attached by an intersection at each declaration.

- **Rejected: deriving it from `serving.asked`.** That is the served allowlist's name, and the signature port's is `() => undefined`
  on purpose ([ADR-QD-114](./114-a-port-states-what-it-serves.md)).
- **Rejected: a member of `makePortDescription`'s argument.** The builder's parameter and return type are the whole description, so
  the member is refused there and lost from the type; widening both for three of five ports gives the two unscoped ports a member
  nothing reads.
- **Rejected: a field renamed from `relation`.** `relation` is a member of a class that crosses the sink wire and the HTTP body, so
  renaming it is a second Breaking change for no gain. It keeps its name and becomes optional.
- **Rejected: the request's member.** `SignatureQuery.meaning` is optional in a public type, so a name read from the request is
  `string | undefined`, and the error would be tied to the wire request. The name is read from the leaf.
- **Rejected: a per-tag table beside the descriptions, an entry in `scopedCall`, a builder of the whole error and a string-keyed
  `leaf[key]` read.** The first restates a per-port fact off the description; the second cannot be imported by the port modules
  that hold the judgements without a cycle; the third copies the construction and its totality rule three times; the fourth is
  typed only by widening.

### `requireResourceId` takes the naming fact, and `readScoped` loses `relation`

`requireResourceId` (`ScopedLeaf.ts`) takes, in order, the value whose `scope` decides, the request's id, the port's
`ScopedName<L>` and the leaf it names, with one overload whose first parameter is `{ readonly scope: "Resource" }` answering a
`ResourceId` and one over any scoped leaf answering `ResourceId | undefined`:

```ts
export function requireResourceId<L>(
  scoped: { readonly scope: "Resource" },
  resourceId: ResourceId | undefined,
  named: ScopedName<L>,
  leaf: L,
): Result.Result<ResourceId, MissingResourceId>;
export function requireResourceId<L>(
  scoped: ScopedLeaf,
  resourceId: ResourceId | undefined,
  named: ScopedName<L>,
  leaf: L,
): Result.Result<ResourceId | undefined, MissingResourceId>;
```

`ScopedLeaf.ts` imports `ScopedName` with `import type`, so it stays a leaf that imports no port module. The namer is called only
on the failing branch, so a request with its id does no work for the name. `readScoped(d, interpreter, leaf, request)` has no
`relation` parameter and passes `d`; the two judgements pass their own description; the acted judgement's site refusal reads the
event through `decisionHistoryPort.leafName`. No read and no judgement spells `leaf.event`, `leaf.relation` or `leaf.meaning` as a
name.

> **Note (2026-12-02, ADR-QD-227, CCR-QD-507).** The per-port `ScopedName` and `ScopedLeaf.ts`'s status as a leaf were re-checked and
> stand. The reason the entry in `scopedCall` was rejected, a cycle through the port modules, still holds, and it is why gathering
> the live read into `ScopedLeaf.ts` fails ([ADR-QD-227](./227-the-resource-scoped-read-stays-where-it-is.md)).

### The totality rule

`MissingResourceId.relation` is `Schema.optional(Schema.String)`, present exactly when the leaf's name is a string, the rule
ADR-QD-189's decision 4 applied to `SignatureHistoryUnavailable.subjectId` and `DecisionHistoryUnavailable.event`, extended to the
one codec error it left out. `requireResourceId` builds `new MissingResourceId(isName(name) ? { relation: name } : {})` with
`isName = Schema.is(Schema.String)`, the Effect-native guard `isEvent` already is. A string name, the empty string included, is
carried as the leaf holds it. Every typed input answers as before; the judgements stop throwing and the reads stop dying for an
untyped leaf. `SinkCodec` and `@qadi/http`'s `MissingResourceIdResponse` follow, because the class is the schema (ADR-QD-060).

- **Rejected: a string made from the value** (`String(name)`). It puts invented text where a host matches a name, and a symbol's
  description would leak.
- **Rejected: pinning the throw as found.** It keeps a throw where ADR-QD-189 promises none and a defect where the house rules
  forbid one.
- **Rejected: failing with the port's own error.** `RelationshipResolveError` requires `relation` and `resourceId`, and neither is
  there at a missing id.
- **Rejected: validating the leaf before routing.** A second read of the leaf and a refusal kind no record names.

This is **Breaking** for `@qadi/core` and `@qadi/http`: a reader that takes `relation` unconditionally finds it absent for a leaf
whose name is not a string.

### The keyed read

`PortAccess.ts` holds one module-scope table, `LEAF_READS`, typed `{ readonly [T in PortLeafTag]: LeafRead<T> }`, and one
accessor, `readLeaf`:

```ts
// AdmittedBy<L>: the interpreters every tag the leaf's type may carry admits.
export function readLeaf<L extends PortLeaf>(
  interpreter: AdmittedBy<L>,
  subject: AuthSubject,
  leaf: L,
  resource: Resource | undefined,
): LeafReadOf<L["_tag"], LeafReadError<L>>;
```

- **The keys are derived.** `PortLeafTag` is every key of the five descriptions' `asks`: `HasAttribute`, `HasActed`, `HasNotActed`,
  `HasRelationship`, `HasCustom` and `HasSignature`. A tag added to an `asks` asks for its entry (TS2741).
- **Each scoped and custom entry is its port's own traced span.** One builder, `leafRead(d, route)`, makes each such entry once,
  at load, as `Effect.fn(d.span)` over a route that builds the request through `d.asks` and calls `readScoped` or `readUnscoped`
  ([ADR-QD-109](./109-a-ports-span-is-projected-once-and-every-read-is-one-body.md)'s one body). Both acted tags share one entry.
  `HasAttribute`'s entry is a plain function that consults the subject first, outside any traced call, so a subject hit opens no
  span; a miss calls `resolveAttribute`, the `qadi.attribute` read the same builder makes.
- **The types are one table.** `LeafReadTypes` states per tag the interpreter admitted, the port's answer and service and the
  error: `LeafInterpreters` admits both interpreters for the attribute and acted tags and `"evaluate"` alone for relationship,
  custom and signature, so a translator's read of those is a compile error ([ADR-QD-055](./055-a-named-registered-custom-predicate.md)).
  `readLeaf` takes `AdmittedBy<L>`, which removes every interpreter some tag the leaf's type may carry refuses, read one tag at a
  time, so a leaf typed as a union holding a signature leaf, or as one object whose tag may be `HasSignature`, refuses the
  translator too.
  The error is the port's own plus `MissingResourceId` for a scoped tag, and `LeafReadError` drops `MissingResourceId` for a leaf of
  `scope: "Any"`, so an `AnyActedLeaf` read keeps `toPredicate`'s public errors what they are.
- **The dispatch is the table.** `readLeaf`'s implementation indexes `LEAF_READS` by the leaf's own tag, the third dispatch form of
  the house rules: no `Match`, no `switch` and no run-time admissibility check.
- **The five read names are deleted, not aliased.** `Walk.ts` and `Predicate.ts` call `readLeaf`. `servePortRead` keeps
  `Effect.withSpan(d.span)`: it answers a routed question and is not a leaf read.

Rejected for the entries: `Effect.withSpan(d.span)` (an `Effect.fn(d.span)` built at load keeps the construct the house rules name),
keeping the five names as aliases of table entries (two names for one read), leaving `readAttribute` out (its subject-first front
stays outside the span inside its entry), a `Match` on the tag per call (a per-node path, where the house rules measure a `Match`
at 1.6 to 7.7 times a `switch`) and a run-time check for `"toPredicate"` (the refusal stays a compile error).

### The typing gate

The base gained pins for the three typing facts the keyed read could break before the keyed read was built: the three
evaluator-only reads admit no translator, an `Any`-scoped acted read cannot fail with `MissingResourceId`, and each read's answer
and error. On a scratch clone with exactly the two registered keyed patches applied, every base pin was re-expressed through
`paramsOf(readLeaf)` with the same arguments and expectation, and 22 pins mapped, all equal. `tsc -b` with declaration emit,
`tsc -p tsconfig.test.json --noEmit`, both tstyche passes, `pnpm lint`, `pnpm circular` and the core and http suites each exited
0. The record's last line:

```text
typing: pass
```

No obstacle was met: every allowed form compiled. No budget moved: `NOT_CALLABLE_PIN_BUDGET` stays 9 for `PortAccess.tst.ts`, the
same pins under a new subject.

### The span record

One read of each of the six tags was made at both sides under `collectingTracer`, with a scripted port that answers and then one
that dies.

- **Span names, attribute maps and span counts are equal for all six tags.** Each read opens exactly one span, named for its port.
- **The typed error of a forced defect is equal for five tags.** `HasCustom` differs only in `reason`, which is `Cause.pretty` of
  the cause and so carries the frames.
- **The frames differ, as the builder makes them.** Before, each read's definition frame named its own definition, and a direct
  call's call-site frame named the caller. Keyed, every entry's definition frame is the builder's line, where `leafRead` calls
  `Effect.fn`, and every call-site frame is `readLeaf`'s dispatch line. A keyed trace still names the span and the port; its frames
  stop at `readLeaf`, and the interpreter's call site is the frame above it, which Effect does not record.

### The bench records

Two runs, each made once, pre-registered with their patches, commands and gate before either existed: each workload judged on the
median of its per-run minima, none more than +5% slower, a geometric mean of the deltas no worse than +2%, and the verdict the
analysis's last `# gate:` line. Both ran over the 41 workloads of `packages/core/bench/Evaluate.bench.ts`, on `scripts/bench/ab.sh`
with 4 + 4 rounds and the arm order alternating by round. Four workloads were added first, as their own commit, so the reads the
keyed table changes are each measured: `custom-heavy`, `acted-heavy`, `translate` (the translator's two reads) and `attribute-hit`
(the spanless subject hit). Each record below is verbatim, but for the `patch:` line of its meta, whose absolute scratch path is
written with `<S>`, the scratch root, and `<D>`, the change's directory.

**Run 1, the name slice against the base source.** The meta:

```text
head: 8e66621027bf22b41b00b05116eb6fe9a62281a9
patch: <S>/bench1/<D>bench/slice.patch
patch_sha256: 79ad788d212cc338766292c4fadb3b5b8bd1bdf58864cf0f919d9c40e91423fe
head_label: base
patched_label: slice
rounds: 4
order: base-1 slice-1 slice-2 base-2 base-3 slice-3 slice-4 base-4
bench_file: packages/core/bench/Evaluate.bench.ts
pattern: .
host: quiet: load 3.02 on 12 cpus, top process at 30.8%
node: v26.13.0
cpu: Apple M3 Pro
start: 2026-11-29T14:56:03Z
```

The scoped and new workloads' rows of the analysis, with its header (`ref_min_spread_pct` is the reference arm's spread):

```text
workload	ref_min_ns	cand_min_ns	d_min_pct	ref_min_spread_pct	band_pct	verdict	ref_p50_ns	cand_p50_ns	d_p50_pct	ref_mean_ns	cand_mean_ns	d_mean_pct
evaluate :: scoped-heavy — allOf of 8 resource-scoped port leaves, id present	67750	67687	-0.1	2.7	5.0	ok	74645	74625	-0.0	77062	77438	0.5
evaluate :: scoped-heavy — allOf of 8 Any-scoped port leaves	56083	55875	-0.4	2.7	5.0	ok	61875	61542	-0.5	63023	63239	0.3
evaluate :: custom-heavy — allOf of 8 HasCustom leaves	42520	42583	0.1	2.5	5.0	ok	46792	46937	0.3	47804	48258	0.9
evaluate :: acted-heavy — allOf of 8 acted leaves, both polarities, Resource and Any	57625	57937	0.5	2.5	5.0	ok	63313	63542	0.4	64829	65564	1.1
evaluate :: translate — toPredicate of an attribute miss and 4 Any-scoped acted leaves	37438	37437	-0.0	2.8	5.0	ok	41374	41375	0.0	42343	42521	0.4
evaluate :: attribute-hit — allOf of 8 HasAttribute leaves the subject carries	14833	14312	-3.5	8.4	5.0	ok	15791	15729	-0.4	16024	16022	-0.0
```

Its `#` lines:

```text
# workloads: 41
# slower: 0
# geomean_d_min_pct: -0.05
# max_slowdown_pct: 5.0
# max_geomean_pct: 2.0
# worst_d_min: 3.4 evaluate :: deep — 10 levels
# gate: pass
```

The reference arm's per-workload spread over the 41 workloads: minimum 0.8%, median 4.2%, maximum 8.5%. The four workloads that
take a scoped read sit within -0.4% to +0.5%, each inside its own spread, which this record reads as no measurable cost, not as a
gain.

**Run 2, the keyed read against the landed slice.** The meta:

```text
head: 2fdf27691c28b92a6dd6955a3b2c6d7db38606bf
patch: <S>/bench2/<D>bench/keyed-read.patch
patch_sha256: d1eecbef5cbc73f75a8e039a3e4c598ad0bcd6c0c0f43827326aa2c48223ab58
head_label: slice
patched_label: keyed
rounds: 4
order: slice-1 keyed-1 keyed-2 slice-2 slice-3 keyed-3 keyed-4 slice-4
bench_file: packages/core/bench/Evaluate.bench.ts
pattern: .
host: quiet: load 5.30 on 12 cpus, top process at 15%
node: v26.13.0
cpu: Apple M3 Pro
start: 2026-11-29T15:19:22Z
```

The rows:

```text
workload	ref_min_ns	cand_min_ns	d_min_pct	ref_min_spread_pct	band_pct	verdict	ref_p50_ns	cand_p50_ns	d_p50_pct	ref_mean_ns	cand_mean_ns	d_mean_pct
evaluate :: scoped-heavy — allOf of 8 resource-scoped port leaves, id present	67479	66646	-1.2	1.9	5.0	ok	74375	73312	-1.4	77693	76270	-1.8
evaluate :: scoped-heavy — allOf of 8 Any-scoped port leaves	56041	55063	-1.7	2.6	5.0	ok	61480	60646	-1.4	62999	62651	-0.6
evaluate :: custom-heavy — allOf of 8 HasCustom leaves	42562	41834	-1.7	0.8	5.0	ok	46895	46041	-1.8	48093	46847	-2.6
evaluate :: acted-heavy — allOf of 8 acted leaves, both polarities, Resource and Any	57604	57146	-0.8	2.5	5.0	ok	63375	62749	-1.0	65493	64851	-1.0
evaluate :: translate — toPredicate of an attribute miss and 4 Any-scoped acted leaves	37146	37312	0.4	1.8	5.0	ok	41187	41291	0.3	42238	42797	1.3
evaluate :: attribute-hit — allOf of 8 HasAttribute leaves the subject carries	14812	14896	0.6	7.3	5.0	ok	15917	16250	2.1	16127	16434	1.9
```

Its `#` lines:

```text
# workloads: 41
# slower: 0
# geomean_d_min_pct: 0.52
# max_slowdown_pct: 5.0
# max_geomean_pct: 2.0
# worst_d_min: 4.7 evaluate :: one node
# gate: pass
```

The reference arm's per-workload spread over the 41 workloads: minimum 0.5%, median 3.3%, maximum 9.7%. The six workloads that take
a port read sit within -1.7% to +0.6%; `custom-heavy` at -1.7% is outside its 0.8% spread, which this record reads as no measurable
cost, not as a gain. The largest delta, +4.7% on `evaluate :: one node`, reads no port and sits inside its 6.7% spread.

### The verdict

The verdict is computed from the two records and nothing else: the typing record ends `typing: pass`, and run 2's analysis ends
`# gate: pass`. Its line, verbatim:

```text
verdict: lands
```

| run | workloads | slower | geomean_d_min_pct | worst_d_min |
| --- | --------- | ------ | ----------------- | ----------- |
| 1, slice | 41 | 0 | -0.05 | 3.4 `evaluate :: deep — 10 levels` |
| 2, keyed | 41 | 0 | 0.52 | 4.7 `evaluate :: one node` |

The keyed read landed as the registered patch, byte for byte, and ADR-QD-203's reopening is answered by run 2.

### The assumption delta

The noun is the leaf read: one read per port, keyed by a closed union of leaf tags. The decision is no change: the only signal on
it named the `HasCustom` leaf and its `CustomPredicate` port, not a configurable or selectable option. The keyed table is closed over
the six port-reading tags and no caller selects an entry, and the missing-resource name is one fact per scoped description that no
caller chooses. The companion tests are `packages/core/test/MissingResourceName.test.ts`, the literal table of what a scoped read,
its judgement and `evaluate` do with each kind of leaf name, and the per-port table of `packages/core/test/PortAccess.test.ts` that
replaces the per-read defect cases, each row keeping its title and its literals. Decided autonomously on 2026-11-29 under the
owner's standing instruction.

## What enforces it

These run in `pnpm check`, or are named as review-time where they are not:

- **The name is stated once per scoped port** (INV-QD-441, BEH-QD-826): the compiler, through `readScoped`'s
  `ScopedName<ScopedLeafOf<K>>` requirement and `requireResourceId`'s `named` parameter; `MissingResourceName.test.ts` pins each
  scoped port's name by literal.
- **A name that is not a string fails typed** (INV-QD-442, BEH-QD-827, BEH-QD-830): `MissingResourceName.test.ts`'s rows for each
  scoped tag, scope, site and kind of name, through the read, the judgement and `evaluate`, each with its literal expectation;
  `SinkCodec.test.ts`'s round trip of a `MissingResourceId` without a relation; `QadiHttpError.test.ts`'s body without one and
  `MissingResourceIdBody.test.ts`'s encoded and projected body of its tag alone, with its 500; `ActedLeafEvent.test.ts` and
  `FixtureJudgementLeaf.test.ts`, a leaf member whose getter throws failing each judgement typed, named as that member; and gate 14's
  packed consumer, which compiles only when `MissingResourceId["relation"]` may be `undefined` and builds a `MissingResourceId`
  with no `relation` that holds no such key (`scripts/check-package-install.mjs`).
- **Each read's call types** (BEH-QD-828): `PortAccess.tst.ts`'s pins and `LeafReadUnion.tst.ts`'s, for a leaf typed as a union or
  as one object whose tag is a union, each negative pin beside its positive twin, through `paramsOf(readLeaf)`, counted by
  `NOT_CALLABLE_PIN_BUDGET`.
- **Every port-reading leaf is read through the table** (BEH-QD-829): the compiler, through the mapped key set of `LEAF_READS`;
  `PortAccess.test.ts`'s per-port table, one row per port, each read through `readLeaf`; `UNTRACED_BUDGET`, which no entry joins; and `pnpm circular`.

## Consequences

- **A scoped port's name is read from its description.** A new scoped port states `leafName` or its read does not compile.
- **No scoped read and no fixture judgement throws or dies on the leaf's name.** An untyped leaf whose name is not a string fails
  with a `MissingResourceId` that has no `relation`.
- **Breaking for `@qadi/core` and `@qadi/http`.** `MissingResourceId.relation` and `MissingResourceIdResponse`'s `relation` are
  optional. Two minor Breaking changesets carry it, and the upgrade guide's 0.13 section `MissingResourceId may omit relation`
  shows a reader that checks `relation` before using it. Nothing is versioned or published.
- **`PortAccess.ts` has one read.** The keyed table and `readLeaf` change no public name; the surface stays 946.
- **A keyed trace's frames stop at `readLeaf`.** The span names and attributes are unchanged.
- **Five behaviours and two invariants are new** (BEH-QD-826 to BEH-QD-830, INV-QD-441 and INV-QD-442). INV-QD-425 is amended, and
  BEH-QD-445, BEH-QD-717 and BEH-QD-410 are restated in place.

## Alternatives considered

- **Pinning the throw and the defect as found, and fixing them later.** Rejected: it ships a known path from a typed refusal to a
  defect, and compatibility is not the tiebreaker.
- **Measuring the keyed read and the slice as one patch.** Rejected: a rejection of the keyed read would then carry no measurement of
  the slice that lands. Each was measured against its own base.
- **A fallback form after a failing run.** Rejected before either run: a failing run 2 was a recorded rejection, with no second form.
- **Amending ADR-QD-060 or ADR-QD-099.** Rejected: ADR-QD-060 is the reason the class is the schema, which this decision relies on,
  and the keyed read stays out of the barrel as ADR-QD-099 states.

## Related

[ADR-QD-055](./055-a-named-registered-custom-predicate.md), [ADR-QD-060](./060-schema-taggederror-for-the-nine-wire-crossing-errors.md),
[ADR-QD-099](./099-entry-points-are-a-closed-list.md),
[ADR-QD-109](./109-a-ports-span-is-projected-once-and-every-read-is-one-body.md),
[ADR-QD-114](./114-a-port-states-what-it-serves.md),
[ADR-QD-134](./134-a-resource-scoped-port-read-is-one-read.md),
[ADR-QD-189](./189-remedies-asks-core-whether-a-fixture-row-meets-a-signature-or-acted-leaf.md),
[ADR-QD-203](./203-the-remaining-per-port-facts-live-on-the-port-description.md). BEH-QD-826 to BEH-QD-830 and INV-QD-441 and
INV-QD-442 state what it decides.
