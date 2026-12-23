# 29 — The Subject Simulator

> **Document Control**
>
> | Property       | Value                                          |
> | -------------- | ---------------------------------------------- |
> | Document ID    | QADI-BEH-29                                    |
> | Revision       | 1.40                                            |
> | Effective Date | 2026-10-08                                     |
> | Status         | Effective                                      |
> | Author         | Qadi Engineering                               |
> | Classification | Functional Specification                       |
> | Change History | 1.40 (2026-12-23): BEH-QD-219 and BEH-QD-222: the rows an edit adds answer before the source, so a what-if edit that adds one is run under every source (CCR-QD-644)<br>1.39 (2026-12-23): BEH-QD-710: `chooseSource` ends a run in flight too (CCR-QD-643)<br>1.38 (2026-12-23): BEH-QD-504 and BEH-QD-505: the devtools deterministic clock moves to the end of an injected delay, a zero run still reads as not measured and a host port's own timer waits in real time; BEH-QD-710: `setFaults` and `setClock` clear a run in flight too (ADR-QD-248, CCR-QD-635)<br>1.37 (2026-12-09): CCR-QD-567: the simulator's seal is named `sealed`, and says what it shadows (sink, cache, metric registry, tracer, log level)<br>1.36 (2026-12-06): Two DevtoolsDock test references point at the island's tests (CCR-QD-547)<br>1.35 (2026-12-05): CCR-QD-533: review fixes for the data plane<br>1.34 (2026-12-03): the sink's outcome type is named EvaluationOutcome (ADR-QD-228, CCR-QD-509)<br>1.33 (2026-11-28): BEH-QD-718 restated in place: the judgements are signatureOutcomeFromSignatures and actedOutcomeFromEvents and a leaf is met when isHeld reads the outcome as held (ARCH-144, ADR-QD-210, CCR-QD-489)<br>1.32 (2026-11-25): BEH-QD-774 and BEH-QD-775 new; BEH-QD-461 states Broke.message as causeMessage text shown as a preformatted block (CCR-QD-479)<br>1.31 (2026-11-23): BEH-QD-719: a list of rows the form cannot give is skipped, never a throw (code review iteration 2 WR-01, ADR-QD-189, CCR-QD-468)<br>1.30 (2026-11-23): BEH-QD-720: the identity row and the remedy row each check their own fact once (code review IN-06, ADR-QD-189, CCR-QD-468)<br>1.29 (2026-11-23): BEH-QD-719: a signature row, an event row, the form's subject and the form's resource it cannot read are skipped, never thrown (code review WR-01, ADR-QD-189, CCR-QD-468)<br>1.28 (2026-11-23): BEH-QD-719: one template writes the refusal sentence, with the refuser and its cause in it (code review IN-01, ADR-QD-189, CCR-QD-468)<br>1.27 (2026-11-23): BEH-QD-718 to BEH-QD-720: the remedy table asks core about fixture rows, skips a refused check, and the custom refusal is one sentence; BEH-QD-222 notes it (ARCH-123, ADR-QD-189, CCR-QD-468)<br>1.26 (2026-11-23): BEH-QD-709 cites only the tests that pin choosing the held policy, in code review (CCR-QD-466)<br>1.25 (2026-11-23): BEH-QD-706 to BEH-QD-710: the seeded choice's pin rule, orphan rule, one menu list and no-op, and the session's one draft write and one run clear (ADR-QD-187, CCR-QD-466)<br>1.24 (2026-11-23): BEH-QD-460: the menu order and its reverse lookup are SeededChoice's (ADR-QD-187, CCR-QD-466)<br>1.23 (2026-11-22): BEH-QD-685: a `null` cause is a reported cause, captured as `null`; a field is absent only when `undefined` (code review WR-03, ADR-QD-182, CCR-QD-461)<br>1.22 (2026-11-22): BEH-QD-685: a capture records a broken port with the text the failure carried (ADR-QD-182, CCR-QD-461)<br>1.21 (2026-11-14): BEH-QD-541: the remedy label reads valueLabel (ARCH-88, CCR-QD-432)<br>1.20 (2026-11-14): BEH-QD-541: a remedy whose value has no JSON form is still offered, under a label that cannot throw (ARCH-88, CCR-QD-432)<br>1.19 (2026-11-14): BEH-QD-461 and BEH-QD-322 restated: the session's runs go through one module (CCR-QD-428)<br>1.18 (2026-11-12): BEH-QD-455 listed as it is: prepareSource returns PreparedSource (ReadySource or RefusedSource), and describeSource gives the dock its options, refusal and source without building a recorder; SourcePreparation is gone (CCR-QD-427)<br>1.17 (2026-11-12): BEH-QD-460 restated: a checked baseline carries its own reading (CCR-QD-427)<br>1.16 (2026-11-12): BEH-QD-219 to 221 printed once: the duplicate block, the Change History fragment spliced into the body and the superseded replay-miss requirements are removed; no requirement changes (CCR-QD-427)<br>1.15 (2026-11-12): BEH-QD-226 restated on EvaluationClock; BEH-QD-504 (one clock vocabulary) and BEH-QD-505 (the review layer and a simulation agree); the seal is the simulator's shadow sinkAndCache choice (ARCH-81, ADR-QD-146, CCR-QD-424)<br>1.14 (2026-11-11): BEH-QD-322 — PolicyChoice is HeldChoice's three arms, Empty, Listed and Evicted, or Seeded; the arms None and Chosen are gone (ARCH-74, BEH-QD-466, ADR-QD-047 amendment, CCR-QD-416)<br>1.13 (2026-11-11): BEH-QD-460 — the simulator renders its session and computes nothing (setAction, choosePolicyAt, policyMenu, cost, baselineReading, a run's reading); BEH-QD-461 — a session owns its runs: constructed in a scope, a superseding command interrupts the run in flight before it returns, closing the scope interrupts it; BEH-QD-322's fence and compiled example show the scoped constructor, run as a command, and no reap or dispose (ARCH-73, ADR-QD-137, ADR-QD-047 amendment, CCR-QD-415)<br>1.12 (2026-11-11): BEH-QD-455 — a source choice is prepared in one place: each source's availability and sentence are stated once, a Live preparation captures and each run prepares its own, and the session stores what `prepareSource` returns; BEH-QD-220's refusal and BEH-QD-322's fence name `prepareSource`, the session's former pair of functions being gone (ARCH-72, ADR-QD-050 amendment, CCR-QD-414)<br>1.11 (2026-11-10): BEH-QD-411 — a replay miss is an outage on every port; BEH-QD-221's miss requirements replaced, and a refused-key request is never captured and fails on replay (ARCH-65, ADR-QD-129, CCR-QD-407)<br>1.10 (2026-11-10): BEH-QD-390 — replay is an act: replaying a row always re-seeds, even the row last replayed; seed keeps its same-entry guard; BEH-QD-322's fence lists seed and replay (ARCH-63, ADR-QD-047, CCR-QD-405)<br>1.9 (2026-11-10): BEH-QD-222/225/322: signature rows, the hasCustom named skip, the field table and chip commands (ARCH-61, lost ARCH-48, ADR-QD-047 amendment, CCR-QD-400)<br>1.8 (2026-11-08): BEH-QD-221 — a signature request the capture never saw MUST fail as `SignatureHistoryUnavailable` (code review WR-04, INV-QD-043)<br>1.7 (2026-10-08): the simulator's mechanics (`simulate`, `whatIf`, `sweepPlan`, `capturing`, `replayLayer`, `remedyEdits`, `replayInput`, `baselineDiff`, the form codecs) are package-private; specified here because the simulator screen relies on them, and a host drives `makeSimulationSession` (ARCH-40, ADR-QD-047, CCR-QD-321)<br>1.6 (2026-10-08): BEH-QD-221 — a capture keys by the whole question the port received, not by a projection of it (ARCH-45, CCR-QD-263)<br>1.5 (2026-10-08): BEH-QD-322 — a chosen policy is held by value, not by its position in the rail; `choosePolicy` takes the policy, `PolicyChoice` gains `Evicted`, and the first policy shown is held (ARCH-33, INV-QD-107, CCR-QD-206)<br>1.4 (2026-10-07): BEH-QD-220 — a source that cannot be honoured is refused, and a sweep runs the evaluations it stated; BEH-QD-225 — every field a replay names has a control; BEH-QD-322 — a simulation is a session (ADR-QD-047 and ADR-QD-050 amended, CCR-QD-199)<br>1.3 (2026-10-05): BEH-QD-221 — `CapturedAnswers` is keyed by port name, each map by the port description's `key`; an unseen query's answer is the description's `none`, the same value the named default gives (ADR-QD-094, CCR-QD-177)<br>1.2 (2026-10-05): BEH-QD-223 — every leaf witness is checked against `judgeMatcher` before it is offered, so the requirement holds by construction; `gte(±Infinity)`, `gte(NaN)`, `eq(literal(NaN))` and `eq(literal(undefined))` had produced witnesses the evaluator rejects (ADR-QD-091, CCR-QD-173)<br>1.1 (2026-10-04): BEH-QD-222 — the remedy derivation and the matcher witness MUST be stack-safe (ADR-QD-090, CCR-QD-170)<br>1.0 (2026-08-24): Initial release (CCR-QD-070) |

_Previous: [28 — The Devtools Screens](./28-devtools-screens.md)_

---

The seventh screen, and the only one that **runs** an evaluation rather than
reading records. Six screens report what happened; this one answers what
*would*. See [ADR-QD-050](../decisions/050-a-simulation-is-sealed.md).

Everything below rests on one property, and it is not a display concern:
`Effect.provide` adds to a context and cannot remove from one, so a simulator
that supplied only what `evaluate` requires would write a fabricated audit row
per run in any process where a real sink is wired.

## BEH-QD-219: A simulation is sealed, in every source mode

```ts
export const simulate: (
  policy: Policy,
  input: SimulationInput,
  options?: SimulationOptions,
) => Effect.Effect<EvaluationOutcome>;
```

> Package-private since [CCR-QD-321](../README.md#document-history): `SimulationOptions`, `simulate`. Specified because the screens rely on it; a host reaches the behaviour through `makeSimulationSession` or the dock, not through these names (ADR-QD-047).

```
REQUIREMENT: A simulation MUST write no DecisionRecord, in any source mode.
```

`simulationLayer` asks `@qadi/core`'s `evaluationEnvironment` for
`shadow: "sealed"`, which shadows `DecisionSink` with a discarding one,
`DecisionCache` with a private one and `Metric.MetricRegistry` with a fresh one, and
turns `References.TracerEnabled` off and `References.MinimumLogLevel` to `"None"`, so
the run writes no decision row, cache entry, metric, span or log line to the host
([BEH-QD-1019](40-devtools-exploring.md), [INV-QD-497](../invariants.md)).
**Shadowing rather than omission**, because
omission is not expressible — `Effect.provide` has no complement — and the
consequence of skipping it is not cosmetic: a what-if sweep of eight edits
writes eight rows that read exactly like decisions somebody asked for
([INV-QD-042](../invariants.md),
[ADR-QD-146](../decisions/146-one-evaluation-environment-states-its-shadowing.md)).

```
REQUIREMENT: A simulation MUST resolve every question through the source it was
             given, and reach nothing else. A run of an edited input (`simulateEdit`,
             package-private) is the one exception: the relationships, events and
             signatures the edit added are asked first, over the fixtures' own ports,
             and only a yes is taken from them.
```

> Superseded 2026-12-23 (CCR-QD-644): every question went to the source alone, so under `Live` and `Snapshot` a
> relationship, event or signature an edit added was never read and the edit was ignored.

Asserted by running one beside a layer whose every port dies: the simulation
still decides, because it never reached them.

```
REQUIREMENT: `CurrentSubject` MUST come from the form, never from a supplied layer.
```

In the type, not by convention: `LiveSource` carries
`Layer<Exclude<EvaluationServices, CurrentSubject | EvaluationId>>`. The subject
is the thing being simulated, so a layer able to supply one could change *what is
being asked* rather than merely how it is answered.

```
REQUIREMENT: `simulate` MUST NOT fail. A broken port is a `Failed` outcome.
```

`R` and `E` are both `never`. A panel that could crash on a fixture typo is a
panel nobody trusts, and the outcome ADT the timeline already carries is the
right shape for the answer ([INV-QD-006](../invariants.md)).

## BEH-QD-220: Three sources, and a fourth is a compile error

```ts
export type SimulationSource = FixtureSource | SnapshotSource | LiveSource;
export const causesIO: (self: SimulationSource) => boolean;
```

> Package-private since [CCR-QD-321](../README.md#document-history): `FixtureSource`, `LiveSource`, `SimulationSource`, `SnapshotSource`, `causesIO`. Specified because the screens rely on it; a host reaches the behaviour through `makeSimulationSession` or the dock, not through these names (ADR-QD-047).

```
REQUIREMENT: The source union MUST dispatch exhaustively, with no default.
```

`portsOf` goes through `Match.tagsExhaustive`. Falling through to fixtures would
be the worst available failure: the screen would answer confidently from data
nobody supplied.

```
REQUIREMENT: A sweep's cost MUST be stated before it runs.
```

`sweepPlan` returns the evaluation count and whether the sweep performs I/O
without running anything. A count discovered afterwards is not a warning.

```
REQUIREMENT: The sweep MUST run exactly the evaluations it stated.
```

The pairs toggle is part of the plan: `whatIf` takes the same `pairs` the plan
was computed with, so `report.evaluations` equals the stated count in both
positions. A screen that stated three evaluations and ran four would be
announcing a cost it did not keep, and under `Live` the difference is unannounced
lookups against production.

```
REQUIREMENT: A chosen source that cannot be honoured MUST be refused, never
             replaced by another.
```

`portsOf(undefined)` answering from fixtures is the right default for a caller
who never chose, and is pinned as such. The screen's session
([BEH-QD-322](#beh-qd-322-a-simulation-is-a-session)) never passes it: a `Live`
choice with no `ports`, or a `Snapshot` choice with no capture, is refused by
`prepareSource` ([BEH-QD-455](#beh-qd-455-a-source-choice-is-prepared-in-one-place)),
with the choice and the reason, and the session turns that refusal into the run
state; nothing is evaluated.

**`Snapshot` is what makes `Live` defensible rather than merely available.** A
sweep of N edits costs N in-memory folds on fixtures, N live sweeps on `Live`,
and one live run plus N folds on a snapshot.

## BEH-QD-221: A capture records answers, and a replay reproduces them

```ts
export const capturing: (ports: Layer.Layer<EvaluationPorts>) => {
  readonly layer: Layer.Layer<EvaluationPorts>;
  readonly answers: Effect.Effect<CapturedAnswers>;
};
export const replayLayer: (answers: CapturedAnswers) => Layer.Layer<EvaluationPorts>;
```

> Package-private since [CCR-QD-321](../README.md#document-history): `capturing`, `replayLayer`. Specified because the screens rely on it; a host reaches the behaviour through `makeSimulationSession` or the dock, not through these names (ADR-QD-047).

```
REQUIREMENT: Replaying a capture MUST produce the trace the captured run produced.
```

```
REQUIREMENT: A capture MUST key every answer by the whole question the port
             received: the subject (roles, permissions and attributes, not its id
             alone), the resource, and a relationship's depth. It MUST NOT answer
             a question differing in any of them.
```

[INV-QD-043](../invariants.md). An agreement property, and it is stated rather
than assumed because two paths answering one question is precisely the drift this
library treats as a defect.

```
REQUIREMENT: A captured failure MUST replay as that failure, not as a miss.
```

Fail-closed defaults deny, so a replayed outage that became a miss would look
like a correctly-denying policy rather than a broken port.

```
REQUIREMENT: A query the capture never saw MUST fail with the port's own typed
             error, on every port, and MUST NOT answer the port's fail-closed
             default (BEH-QD-411).
```

```
REQUIREMENT: A request whose key is refused (BEH-QD-410) MUST NOT be captured:
             the captured run MUST pass it to the live port unrecorded, and a
             replay MUST fail it with the port's own typed error.
```

`CapturedAnswers` is keyed by port name (`AttributeResolver`, …), and each map by
that port description's `key`, so the capture and the replay agree about a key by
construction. Both are written once over `@qadi/core`'s port registry —
`capturing` is `decoratePorts`, `replayLayer` is each port's `scriptedPort` — so a
port added to the registry is captured and replayed with no edit here
([ADR-QD-094](../decisions/094-a-port-is-described-once.md)).

## BEH-QD-411: A replay miss is an outage on every port

> **Invariant:** [INV-QD-043](../invariants.md#inv-qd-043-a-snapshot-answers-what-the-live-layer-answered)

```ts
// package-private, packages/devtools/src/model/Capture.ts
const unseenReply: (port: PortName) => PortReply<never>;
```

```
REQUIREMENT: A replay asked a request its capture holds no answer for MUST fail
             with that port's own typed error, built by the port description's
             `failure`, with a cause that says the request was not captured. This
             MUST hold for every port in `@qadi/core`'s registry, under a leaf and
             under `not(leaf)` alike, so a replay never decides from a miss.
```

| Port | A miss replays as |
| ---- | ----------------- |
| `AttributeResolver` | `AttributeResolveError` |
| `RelationshipResolver` | `RelationshipResolveError` |
| `DecisionHistory` | `DecisionHistoryUnavailable` |
| `CustomPredicate` | `CustomPredicateError` |
| `SignatureHistory` | `SignatureHistoryUnavailable` |

A port's `none` denies the leaf that asked, and so grants `not(leaf)`: before ARCH-65
the four ports above `SignatureHistory` answered it on a miss, and a what-if sweep that
wandered outside the captured set could report an allow the capture could not back
([INV-QD-007](../invariants.md)). A miss also says nothing about the real store: a key
may carry what a what-if edited (a signature's `meaning` and `signerRole`, a custom
predicate's subject roles). The policy is one function, not a per-port table, so a port
added to the registry fails closed with no edit. What it costs: a Snapshot replay of a
partial capture shows a failed row for every question the live run did not ask
([ADR-QD-129](../decisions/129-a-replay-miss-is-an-outage-on-every-port.md)).

## BEH-QD-222: A what-if sweep varies the input in both directions

```ts
export const singleEdits: (input: SimulationInput) => ReadonlyArray<SimulationEdit>;
export const remedyEdits: (policy: Policy, input: SimulationInput) => RemedySweep;
export const whatIf: (
  policy: Policy,
  input: SimulationInput,
  options?: WhatIfOptions,
) => Effect.Effect<WhatIfReport>;
```

> Package-private since [CCR-QD-321](../README.md#document-history): `RemedySweep`, `WhatIfOptions`, `remedyEdits`, `singleEdits`, `whatIf`. Specified because the screens rely on it; a host reaches the behaviour through `makeSimulationSession` or the dock, not through these names (ADR-QD-047).

```
REQUIREMENT: A sweep MUST offer both weakenings and strengthenings.
```

They answer two different questions and each is useless for the other's reader.
Dropping a grant can never turn a denial into an allow, so on the screen where it
matters most — a reviewer holding a denial, asking *what would fix it* — a
weakening-only sweep produces a table of rows that all say the same nothing.

The weakenings drop each element of every held field - roles, permissions,
subject attributes, resolver attributes, relationships, events and signatures
([INV-QD-257](../invariants.md#inv-qd-257-each-simulation-input-field-is-described-once)). A signature fixture is a grant like any other: a
`hasSignature` allow is asked *was it the signature?* (`DropSignature`), and a row
for two signatures that differ only in a field the title does not carry
(`signedAt`, `algorithm`, `keyId`) is titled with the chip's own text, so one row
never stands for two. The strengthenings supply what the policy names: a
`hasSignature` requirement is answered with the signature its node describes
(`AddSignature`) - its meaning, its signer role when it names one, and a row
carrying the resource id exactly when the node's scope asks about a resource -
and an opaque `hasCustom` requirement is named as skipped, with the reason that
its answer has no field in the form: it comes from Snapshot or Live.

```
REQUIREMENT: An edit that adds a relationship, an event or a signature MUST be run under
             every source (BEH-QD-219).
```

An edit that removes a row changes nothing a `Live` or `Snapshot` source answers, since that source
never read the form's rows.

```
REQUIREMENT: Sweep ordering MUST be deterministic.
```

Derived from the input's own order, so two sweeps of the same input can be read
side by side.

```
REQUIREMENT: A bounded sweep MUST state what it excluded.
```

Pairs grow as the square of the edit count, so second-order sweeps are opt-in and
capped — and `omittedPairs` says how many were dropped. Silent truncation reads
as *these are all the pairs*.

```
REQUIREMENT: A requirement no remedy could be built for MUST be named, with the reason.
```

A remedy row that does not remedy is worse than an absent one, because the reader
takes it as *and even that would not help*. `hasCustom` and a resource-scoped
`hasSignature` with no resource id are therefore reported in `skipped`, not passed
over in silence (ARCH-61 found both were).

> **Note (2026-11-23, ADR-QD-189):** "already met" for a signature or an event is
> core's answer, not a restated match
> ([BEH-QD-718](#beh-qd-718-a-signature-or-acted-remedy-is-decided-by-core)), and a
> check the port refuses is skipped with the refusal
> ([BEH-QD-719](#beh-qd-719-a-remedy-core-cannot-build-is-skipped-with-its-reason)).

```
REQUIREMENT: A sweep's remedy derivation and a matcher witness MUST NOT exhaust the
             call stack for any caller-held policy or matcher, whatever its nesting
             depth.
```

`remedyEdits`, `sweepPlan` and `whatIf` have no `maxDepth` to consult, and a policy
built with the smart constructors is not bounded by the decode limit, so the
derivation is a fold over `foldPolicy` and `foldMatcher` rather than a native
recursion that crashed at about two thousand levels (ARCH-02,
[ADR-QD-090](../decisions/090-a-tree-is-folded-through-one-seam.md)).

## BEH-QD-223: A matcher is read backwards to a witness, or declined

```ts
export const satisfyingValue: (matcher: Matcher, input: SimulationInput) => Synthesised;
```

> Package-private since [CCR-QD-321](../README.md#document-history): `Synthesised`, `satisfyingValue`. Specified because the screens rely on it; a host reaches the behaviour through `makeSimulationSession` or the dock, not through these names (ADR-QD-047).

```
REQUIREMENT: A synthesised value MUST satisfy the matcher it came from.
```

Checked against `evaluateMatcher` itself — the function the evaluator runs —
rather than against a test's restatement of what the matcher means. `Eq` compares
with `===`, so a literal object is passed through by reference rather than
copied; `Contains` and `SomeMatch` want the needle *inside* an array; `Size`
wants a value with a `length`.

```
REQUIREMENT: Every leaf witness MUST be judged by `judgeMatcher` before it is
             offered, and declined — "the synthesised value does not satisfy
             the matcher" — when its verdict is not `Held`.
```

Reading a matcher backwards is a second belief about what a comparison accepts,
and it lagged the evaluator's: `gte(Infinity)`, `gte(-Infinity)` and `gte(NaN)`
offered the bound itself, `eq(literal(NaN))` offered `NaN`, and
`eq(literal(undefined))` offered `undefined` — none of which the evaluator
accepts (CCR-QD-173). Checking each leaf makes the requirement above true by
construction, whatever comparison semantics do next. Only leaves are judged: a
wrapper's witness (`{field: v}`, `[v]`, an array of length `v`) holds exactly when
its child's does, so the check costs no recursion and the derivation stays
stack-safe at any depth (BEH-QD-222). `Gte` also declines a non-finite bound with
its own reason, as `Lt` already did.

```
REQUIREMENT: Where no witness can be derived, the reason MUST be reported.
```

A closed union rather than `unknown | undefined`, because `undefined` is a value
an attribute can genuinely hold — it is what an absent one resolves to — so the
two would be indistinguishable exactly where the distinction matters.

```
REQUIREMENT: A `Not` MUST NOT be descended into for remedies.
```

Satisfying a requirement under a negation makes the enclosing node deny, so a
remedy there is a removal — and every removal expressible over a subject's own
grants is already offered by `singleEdits`. Declining to descend loses nothing
and avoids relabelling anti-remedies as strengthenings, which inverts the one
thing the table is read for.

## BEH-QD-718: A signature or acted remedy is decided by core

> **Invariant:** [INV-QD-397](../invariants.md#inv-qd-397-the-remedy-table-agrees-with-the-fixture-ports-on-every-signature-and-acted-leaf)
> **See:** [ADR-QD-189](../decisions/189-remedies-asks-core-whether-a-fixture-row-meets-a-signature-or-acted-leaf.md)

```
REQUIREMENT: The remedy table MUST decide whether a `hasSignature` or a `hasActed`
             leaf is met by `signatureOutcomeFromSignatures` or
             `actedOutcomeFromEvents` over the form's rows, at the site
             `subjectOf(input.subject)` and the form's resource. A leaf is met
             when `isHeld` reads the outcome as held. Met MUST be no
             row. An unmet signature leaf MUST be one `AddSignature` row whose
             resource id is the request's (the description's `asks`). An unmet
             event leaf at a site with a usable resource id MUST be one `AddEvent`
             row on that resource. Applying the row MUST make the leaf hold.
```

The port's match ignores `signedAt`, `algorithm` and `keyId`, which is why the
form's duplicate check (`sameSignature`) is a different rule: it compares every
field a row carries, and the port compares two. An `Any`-scoped event leaf is met
by the subject's event on any resource, so the table offers no row for it where
one is on file, and offers one on the site's resource where none is and the site
names one, rather than reading both scopes as the exact triple ([BEH-QD-716](06-services.md#beh-qd-716-a-fixture-judgement-answers-what-the-port-read-answers)).

Pinned by `packages/devtools/test/model/RemedySignatureConformance.test.ts`
("the product holds 1184 cases over four sites, four leaves and 74 lists",
"at a site whose resource id is doc-1",
"at a site whose resource has no id",
"at a site whose resource id is not a string",
"at a site with no resource"),
`packages/devtools/test/model/RemedyActedConformance.test.ts`
("the product holds 144 cases over four sites, two leaves and 18 lists",
"at a site whose resource id is doc-1",
"at a site whose resource has no id",
"at a site whose resource id is not a string",
"at a site with no resource") and `packages/devtools/test/model/Remedies.test.ts`
("offers the signature the policy names, built from its node",
"applies a signature remedy as the row the port answers from",
"stays silent about a signature the fixtures already hold",
"offers a signature when the fixtures hold a different one",
"offers an edge and an event, keyed to the resource in the check",
"stays silent about an edge or event the fixtures already list",
"offers an edge or event when the fixtures list a different one").

## BEH-QD-719: A remedy core cannot build is skipped with its reason

> **Invariant:** [INV-QD-397](../invariants.md#inv-qd-397-the-remedy-table-agrees-with-the-fixture-ports-on-every-signature-and-acted-leaf)
> **See:** [ADR-QD-189](../decisions/189-remedies-asks-core-whether-a-fixture-row-meets-a-signature-or-acted-leaf.md)

```
REQUIREMENT: A `MissingResourceId`, and an unmet event leaf at a site with no
             usable resource id, MUST be skipped with `the check names no resource
             id`. A `SignatureHistoryUnavailable` MUST be skipped with `the
             signature port refuses this check, so no added row would be answered: `
             and a `DecisionHistoryUnavailable` with `the history port refuses this
             check, so no added row would be answered: `, each followed by the
             refusal's `thrownMessage`, and neither MUST be offered a row.
             `remedyEdits` MUST NOT throw for any value a signature row, an event
             row, the list of them, the form's subject or the form's resource
             holds: one it cannot read MUST be skipped with `the form refuses this
             check, so no added row would be answered: ` and what was thrown when
             it is the form's own subject or resource or its getter for the list,
             and with its port's sentence when core's judgement refuses it.
```

A check the port refuses would be refused whatever row were added, so a row would
not remedy it, and a remedy row that does not remedy is worse than an absent one
([BEH-QD-222](#beh-qd-222-a-what-if-sweep-varies-the-input-in-both-directions)). One
template writes the sentence once, with the refuser (`signature port`, `history
port`) and what it said in it, and one dispatcher over the three failure tags
chooses which.

Pinned by `packages/devtools/test/model/RemedySignatureConformance.test.ts`
("a fixture row it cannot key is skipped with its refusal and offered no row, while core fails the read",
"a site whose subject id it cannot key is skipped with its refusal and offered no row, while core fails the read",
"at a site whose resource has no id",
"at a site whose resource id is not a string",
"at a site with no resource"),
`packages/devtools/test/model/RemedyActedConformance.test.ts`
("a fixture row it cannot key is skipped with its refusal and offered no row, while core fails the read",
"a site whose subject id it cannot key is skipped with its refusal and offered no row, while core fails the read",
"at a site whose resource has no id",
"at a site whose resource id is not a string",
"at a site with no resource"), `packages/devtools/test/model/RemedyTotality.test.ts`
("a row that is null is skipped, naming the field and what was thrown",
"a row whose getter throws is skipped, naming the field and what was thrown",
"a row that is a throwing proxy is skipped, naming the field and the throw",
"a form subject that cannot be read is skipped, naming the form",
"a resource id that throws skips a Resource leaf and not an Any leaf",
"a resource id that throws skips a Resource leaf, and an Any leaf's row",
"a list that is a revoked proxy is skipped, naming the list and the throw",
"a list whose length throws is skipped, naming the list and the throw",
"a getter for the list that throws is skipped, naming the form",
"a row holding an object whose class name is not text names it generically") and
`packages/devtools/test/model/Remedies.test.ts`
("declines a resource-scoped signature when the check names no resource id",
"declines an edge or an event when the check names no resource id").

## BEH-QD-720: The custom-predicate refusal is one sentence

> **Invariant:** [INV-QD-397](../invariants.md#inv-qd-397-the-remedy-table-agrees-with-the-fixture-ports-on-every-signature-and-acted-leaf)
> **See:** [ADR-QD-189](../decisions/189-remedies-asks-core-whether-a-fixture-row-meets-a-signature-or-acted-leaf.md)

```
REQUIREMENT: The field table's custom-predicate cell MUST be
             `NO_CUSTOM_PREDICATE_FIELD`, and the remedy table's skip for a
             `hasCustom` node MUST give that value's `reason`.
```

The sentence, `a custom predicate's answer has no form field; run against Snapshot or
Live`, is written once in source and once among the tests, where
`SimulationFields.test.ts` asserts it against the export and every other test
reads the export; `Remedies.test.ts` asserts that the remedy table's skip gives
that export's `reason`, and `SimulationFields.test.ts` that the field table's cell
is that export, so each fact is checked once. Pinned by `packages/devtools/test/model/SimulationFields.test.ts`
("says why a custom predicate has no cell",
"the custom-predicate cell is the one shared no-vocabulary value") and
`packages/devtools/test/model/Remedies.test.ts`
("names a custom predicate it cannot remedy, rather than staying silent").

## BEH-QD-541: A remedy whose value has no JSON form is still offered, under a label that cannot throw

> Package-private: the rule lives in `Remedies.ts`, which reads a value through `@qadi/core`'s `valueLabel`. A host reaches it through `makeSimulationSession` or the dock, not through these names (ADR-QD-047).

```
REQUIREMENT: A remedy whose witness has no JSON form MUST still be offered, and building its label MUST NOT throw.
```

```
REQUIREMENT: A remedy label MUST show a string witness bare, a bigint witness as its digits followed by `n`, a witness with JSON text as that text, an `undefined`, function or symbol witness as the word `undefined`, and every other witness as the fixed words `a value with no JSON form`.
```

```
REQUIREMENT: The fixed words MUST carry none of the witness's content, including the message of a `toJSON` or getter that throws.
```

The witness still satisfies its matcher (`[10n]` satisfies `contains(10n)`), so
[BEH-QD-223](#beh-qd-223-a-matcher-is-read-backwards-to-a-witness-or-declined) holds
unchanged and only the label degrades. A cycle, an array or object holding a bigint,
and a `toJSON` or getter that throws take the fixed words. An object whose `toJSON`
gives nothing showed the word `undefined` before and now takes the fixed words, the
one label that changed. The size refusal names its value by the same rule (`a size is
a number, and 10n is not`). Two witnesses with no JSON form on one attribute share
one label and are offered once, the first kept, as two functions already were.

The remedy label states no label rule of its own: after the bare string it reads
`@qadi/core`'s `valueLabel`, which is built on the one guarded function, `valueText`
([ADR-QD-154](../decisions/154-one-value-to-text-function-exported-by-core.md)). The
timeline's search text and the simulator form read `valueText` directly, each keeping
its own reading of no text: the search text adds nothing for it, the form refuses it.
`explain` reads the same `valueLabel`
([BEH-QD-542](./18-explanation.md#beh-qd-542-a-literal-with-no-json-form-is-explained-by-a-fixed-rule-and-never-throws)).

## BEH-QD-224: A comparison is four cases, not a list plus a flag

```ts
export type Comparison = Compared | BecameError | Recovered | StillFailed;
export const compareOutcomes: (baseline: EvaluationOutcome, edited: EvaluationOutcome) => Comparison;
```

> Package-private since [CCR-QD-321](../README.md#document-history): `compareOutcomes`. Specified because the screens rely on it; a host reaches the behaviour through `makeSimulationSession` or the dock, not through these names (ADR-QD-047).

```
REQUIREMENT: An edit that turns a decision into a failure MUST be reported as an
             error, never as a denial.
```

Only `Compared` has a trace on each side to walk. A shape carrying
`differences: []` for the other three would report *no difference* for an edit
that turned an allow into an outage — the inversion
[INV-QD-006](../invariants.md) exists to prevent.

```
REQUIREMENT: A difference that is not a flip MUST still be reported.
```

A narrowed field set and a dropped duty both change what the caller may actually
do ([INV-QD-004](../invariants.md)), and a table reporting only flips would call
that *no change*.

```
REQUIREMENT: A sweep whose baseline failed MUST still run.
```

A failing baseline is what the reviewer came to the screen about, so refusing to
sweep would withhold the answer exactly when it is wanted. Every row compares
against no trace and says which case it is.

## BEH-QD-225: A replay says what it could not seed

```ts
export const replayInput: (entry: TimelineEntry) => Replay;
export const baselineDiff: (entry: TimelineEntry, simulated: EvaluationOutcome) => Baseline;
export const matchesBaseline: (self: Baseline) => boolean;
```

> Package-private since [CCR-QD-321](../README.md#document-history): `baselineDiff`, `matchesBaseline`, `replayInput`. Specified because the screens rely on it; a host reaches the behaviour through `makeSimulationSession` or the dock, not through these names (ADR-QD-047).

```
REQUIREMENT: A replay MUST seed the policy, the action and the resource, and MUST
             name every field it could not seed.
```

A record names the subject **by id** and carries nothing else about them, and it
carries what the ports answered only *inside* its trace, never as fixtures a
rerun could use. So the grants are the reviewer's hypothesis — and a form that
filled itself in silently would present that hypothesis as a reproduction of what
happened.

Every field named has a control to supply it: the Fixtures card edits resolver
attributes, relationships, history and signatures alike. Each `UnseededField`
carries the field's `key` as well as its `field` text, and the text is the label
the form shows that field under - both come from the one table that describes the
form's fields (`SimulationFields.ts`, ADR-QD-047), so the list and the form cannot
name one field two ways.

```
REQUIREMENT: An orphan MUST be refused.
```

An obligation outcome whose decision never arrived carries no policy, so there is
nothing to run.

```
REQUIREMENT: A match MUST NOT be claimed where the record cannot attest to one.
```

A truncated payload ships a trace that stops at the root, and a failed row
produced none at all. `matchesBaseline` is false in both cases even when nothing
*differs*: the difference between *no difference found* and *no difference to
find* is the whole value of the check.

```
REQUIREMENT: A record whose `erased` states resource fields, the resource id or the
             whole record MUST NOT be compared: `baselineDiff` MUST answer
             `NotCompared` with a `BaselineErased` caveat that names what was erased,
             and `matchesBaseline` MUST be false. A record with only text erased
             MUST still be compared.
```

A redaction that took a field out of the logged resource leaves the replay an input
that is not the one the policy was decided on: a policy reading the missing field
denies where the log shows an allow, and a policy reading only what was kept shows a
match for an input that is not the original. Both are the redaction's doing, not the
evaluator's, so the Baseline card says so and runs no comparison (BEH-QD-907,
ADR-QD-235); the log row marks such a record `(erased)`.

**The log is already the snapshot.** A `DecisionRecord` carries the real
`Trace`, so checking a reconstruction against reality needs no live resolvers and
no capture — which is why replay runs nothing.

## BEH-QD-390: Replay is an act

> **Decision:** [ADR-QD-047](../decisions/047-a-headless-devtools-model.md) (amended, CCR-QD-405)

```ts
export interface SimulationSession {
  // …
  readonly seed: (entry: TimelineEntry | undefined) => void;
  readonly replay: (entry: TimelineEntry) => void;
}
```

```
REQUIREMENT: Replaying a row MUST re-seed the simulator, even when it is the row
             last replayed, after another policy was chosen, and after the form
             was edited.
```

The button promises a re-seed, so a second press on the same row must keep it.
Replaying row A, choosing another policy from the rail and replaying A again used to
do nothing: the dock replayed by setting a `seed` prop, React skipped the identical
value, and the session's same-entry guard would have skipped it anyway. `replay` is a
command, not a prop the session reads from an effect, so it re-seeds on every call:
a replay re-seeds the policy and the form from the row, retires a run in flight, and states what it could not seed exactly as a first seed does
([BEH-QD-225](#beh-qd-225-a-replay-says-what-it-could-not-seed)). The dock's `replay`
calls it ([BEH-QD-389](./28-devtools-screens.md#beh-qd-389-the-docks-choices-are-a-session)).

```
REQUIREMENT: `seed` re-run with the entry it last seeded MUST leave the form as it is.
```

`seed` is the host's prop-driven path, and an effect re-run must not wipe a
half-filled form, so it keeps its same-entry guard. The two are told apart by method,
not by comparing identities, and both run one re-seed, so they cannot drift. This
reverses ARCH-20's "seed flows in as a prop" for replay only (ADR-QD-047, amended
2026-11-10).

Pinned by `SimulationSession.test.ts` ("replaying a row"), `packages/devtools-ui/test/ported/DockScreens.test.ts`
("replaying from the inspector switches tab and seeds the form") and the acceptance scenario *Replaying the same row
again re-seeds the question* (`devtools-simulator.feature`).

## BEH-QD-226: The clock is chosen, and the duration is labelled

```ts
// @qadi/core
export type EvaluationClock = "live" | "deterministic";
// SimulationOptions
readonly clock?: EvaluationClock;
```

```
REQUIREMENT: A `Trace` MUST be identical under either clock.
```

A trace carries no time at all, which is why replay comparison was already
deterministic and why the gap `02-screens.md` recorded turned out to be about
presentation.

```
REQUIREMENT: The clock MUST be labelled rather than inferred from the duration.
```

A live run of a trivial policy also reports **zero** milliseconds, because an
in-memory evaluation genuinely takes under one. So `0` cannot distinguish *not
measured* from *measured, and fast*, and only the option the caller passed can.

```
REQUIREMENT: `@qadi/testing` MUST offer the same choice in the same words.
```

`TestLayerOptions.clock` takes `EvaluationClock`. It took `"live" | "test"` before
CCR-QD-424, which was a second word for the simulator's `"deterministic"`. It exists
because the ids were reproducible and the clock was not, and **one half of a
determinism claim is worse than neither, because it is believed** — a claim that
stood in `00-overview.md` from revision 0.1 (CCR-QD-069). It survived because
`@effect/vitest` hands `it.effect` a `TestClock`, so every test suite already had
the half that was missing.

## BEH-QD-322: A simulation is a session

```ts
export const makeSimulationSession: (
  init?: SimulationSessionInit,
) => Effect.Effect<SimulationSession, never, Scope.Scope>;
export interface SimulationSession {
  readonly subscribe: (listener: () => void) => () => void;
  readonly getSnapshot: () => SimulationSnapshot;
  readonly choosePolicy: (policy: Policy) => void;
  readonly choosePolicyAt: (position: number) => void;
  readonly seed: (entry: TimelineEntry | undefined) => void;
  readonly replay: (entry: TimelineEntry) => void;
  readonly run: (kind: "Run" | "Sweep") => void;
  readonly setAction: (text: string) => void;
  readonly edit: (next: SimulationInput) => void;
  readonly editResourceText: (text: string) => void;
  readonly renameSubject: (to: string) => void;
  readonly addChip: (field: SimulationField, text: string) => ChipAdded;
  readonly removeChip: (field: SimulationField, index: number) => void;
}
export interface SimulationSnapshot {
  // …
  readonly fields: ReadonlyArray<FieldView>;
}
export const prepareSource: (
  choice: SourceChoice,
  have: {
    readonly ports: EvaluationPortsLayer | undefined;
    readonly capture: CapturedAnswers | undefined;
  },
) => PreparedSource;
export const describeSource: (
  choice: SourceChoice,
  have: {
    readonly ports: EvaluationPortsLayer | undefined;
    readonly capture: CapturedAnswers | undefined;
  },
) => SourceDescription;
```

> Package-private since [CCR-QD-321](../README.md#document-history): `PreparedSource`, `ReadySource`, `RefusedSource`, `prepareSource`, `SourceDescription`, `describeSource` ([BEH-QD-455](#beh-qd-455-a-source-choice-is-prepared-in-one-place); `SourceChoice`, `SourceOption` and `SourceRefusal` are exported types). Specified because the screens rely on it; a host reaches the behaviour through `makeSimulationSession` or the dock, not through these names (ADR-QD-047).

```
REQUIREMENT: A Live run MUST capture, and a capture MUST be dropped when the
             ports it came from change.
```

The session holds the capture and drops it; that a Live run records at all is
`prepareSource`'s ([BEH-QD-455](#beh-qd-455-a-source-choice-is-prepared-in-one-place)).
The answers cost nothing extra to record and they are what makes `Snapshot`
reachable. A capture is the answers of one environment; replaying it under
another's name is the quiet mismatch this screen exists to prevent. It survives
edits and a re-seed, because its keys include the subject.

```
REQUIREMENT: A superseded run's result MUST NOT be shown.
```

A policy change, a re-seed, a change of ports, a newer run and closing the
session's scope each supersede the current run's token synchronously, so the
abandoned run's exit is never applied whatever order the fibers finish in. The
same command's stop interrupts the run in flight before it returns, so a Live run
stops asking the application's resolvers with no host code, and a stop with no run
in flight changes nothing a host can see
([BEH-QD-461](#beh-qd-461-a-session-owns-its-runs),
[BEH-QD-521](28-devtools-screens.md#beh-qd-521-a-superseded-run-never-lands-and-a-newer-run-interrupts-it),
[BEH-QD-522](28-devtools-screens.md#beh-qd-522-stopping-a-run-is-one-unconditional-rule),
[ADR-QD-150](../decisions/150-a-scoped-run-that-a-newer-run-supersedes.md)).
The commands stay synchronous so a view may dispatch them while rendering.

```
REQUIREMENT: A result MUST be shown only under the policy, the seed and the
             input it ran against.
```

`stale` covers all three, and a baseline is present only for a result that ran
against the current seed. Policies compare structurally, so a host rebuilding an
equal policy each render does not mark a result stale.

```
REQUIREMENT: A chosen policy MUST be held by its value: a new decision, a reorder
             or a shrink of the rail MUST NOT change it. A policy that leaves the
             rail MUST stay chosen and be marked as no longer in the log. Before
             any choice, the first policy shown is held.
```

The rail lists policies newest-decided first, so a decision on a policy below the
head moves it to the head, and a policy's first decision inserts a row and shifts
every index by one. A choice kept as an index would name another policy the next
time the rail was rebuilt, and the next run would evaluate that one
([INV-QD-107](../invariants.md)). `choosePolicy` therefore takes the policy, so an
index that names nothing cannot be expressed, and a listed choice's `index` is a reading
of the current rail, never an input. The choice is compared with `Equal.equals`, as
a result's staleness is: each decision record is decoded on its own, so the policy
object a sighting carries is replaced whenever a newer decision on it arrives, and
only structural equality survives that.

`PolicyChoice` is `HeldChoice`'s three arms ([BEH-QD-466](./28-devtools-screens.md#beh-qd-466-a-choice-from-a-list-has-one-shape)):
`Empty`, `Listed` (with its current index) and `Evicted` (held but no longer listed, with
its sighting), or `Seeded` (the policy of a replayed row). An
`Evicted` policy is still the one a run evaluates; a view says it has left the log
and does not swap it for a neighbour. The first policy shown is held when the rail
first becomes non-empty and nothing is chosen or seeded, so the default does not
follow the head either. Choosing a policy the rail does not list holds it as
`Evicted` at once.

```
REQUIREMENT: A chip MUST be committed to the draft only through a session
             command, which answers with the refusal when there is one. A chip
             MUST be added to a field by its codec and refused, with the reason,
             when the text is empty, does not decode, or duplicates an element by
             structure. A record field MUST replace a pair of the same name.
```

The session holds the form, not just the draft. `addChip(field, text)` decodes the
text with that field's codec against the form's current subject (so a short-form
edge, event or signature is attributed to the subject in the form), refuses empty
text (`nothing to add`), text the codec refuses, and an element the field already
holds *by structure* (`already there`) - two edges that differ only by subject are
two elements - and otherwise moves the draft. A refusal moves nothing and notifies
no one; the reason is the command's answer (`ChipAdded`), because the uncommitted
text is the view's only state. A record field (attributes) has no duplicate to
refuse: a pair of the same name replaces the held one and is listed last.
`removeChip(field, index)` removes exactly that chip, and is a no-op for a field
the draft does not list or an index past its end. `snapshot.fields` is the form's
reading, in the form's order: each field's label, hint, who answers it, and each
chip as the codec writes it, a value the form cannot show faithfully as its
refusal. A view maps these rows to editors and computes none of it (ADR-QD-047).

```
REQUIREMENT: The form's text MUST round-trip every input it can display.
```

`SimulationForm` is one codec per field with a short form for the common case and
an explicit JSON form for the rest: an edge, event or signature naming another
subject is shown in full, a relation containing a colon is not split, a string
that reads as a number is shown quoted, and a value JSON cannot carry (`NaN`,
`-0`, a `Map`) is refused rather than rendered lossily. Renaming the subject moves
the elements that named the old id and leaves the others.

```typescript
import * as Effect from "effect/Effect";
import { makeSimulationSession } from "@qadi/devtools";

// The session is built in a scope; closing the scope ends it (BEH-QD-461).
const program = Effect.scoped(
  Effect.gen(function* () {
    const session = yield* makeSimulationSession();

    // A resource is shown as JSON text, and the text parses back to the resource.
    session.edit({ subject: { id: "alice" }, resource: { id: "doc-1", tags: ["draft"] } });
    const shown = session.getSnapshot().resourceText;

    // Text that does not parse yet is reported inline and the last good resource is kept.
    session.editResourceText("{ not json");
    const typing = session.getSnapshot();

    session.editResourceText(shown.text);

    // A chip is committed by its field's codec; a refusal comes back as the answer.
    const added = session.addChip("roles", "editor");
    const again = session.addChip("roles", "editor");
    console.log(shown.error, typing.resourceText.error !== undefined, typing.draft.resource);
    console.log(added._tag, again._tag, session.getSnapshot().fields[0]?.chips.length);
  }),
);
Effect.runSync(program);
```

Everything this section names other than `makeSimulationSession` and the types it
returns (the form codecs, the field table in `SimulationFields.ts` and the
operations derived from it, `sweepPlan`, `whatIf`, `simulate`) is package-private
since [CCR-QD-321](../README.md#document-history) and [CCR-QD-400](../README.md#document-history): a host drives the session, and the
codecs and the field table are specified here because the simulator screen relies
on them.

## BEH-QD-455: A source choice is prepared in one place

```ts
export const prepareSource: (
  choice: SourceChoice,
  have: {
    readonly ports: EvaluationPortsLayer | undefined;
    readonly capture: CapturedAnswers | undefined;
  },
) => PreparedSource;
export interface ReadySource {
  readonly _tag: "Ready";
  readonly source: SimulationSource;
  readonly captured: Effect.Effect<CapturedAnswers> | undefined;
}
export interface RefusedSource {
  readonly _tag: "Refused";
  readonly refusal: SourceRefusal;
}
export type PreparedSource = ReadySource | RefusedSource;
export const describeSource: (
  choice: SourceChoice,
  have: {
    readonly ports: EvaluationPortsLayer | undefined;
    readonly capture: CapturedAnswers | undefined;
  },
) => SourceDescription;
export interface SourceDescription {
  readonly options: ReadonlyArray<SourceOption>;
  readonly refusal: SourceRefusal | undefined;
  readonly source: SimulationSource | undefined;
}
```

> Package-private since [CCR-QD-321](../README.md#document-history): `PreparedSource`, `ReadySource`, `RefusedSource`, `prepareSource`, `SourceDescription`, `describeSource`. `SourceChoice`, `SourceOption` and `SourceRefusal` are the exported types that sit in the same module (ARCH-72, [ADR-QD-050](../decisions/050-a-simulation-is-sealed.md)). Specified because the screens rely on it; a host reaches the behaviour through `makeSimulationSession` or the dock, not through these names (ADR-QD-047).

```
REQUIREMENT: Each source's availability, and the sentence that says why it is or
             is not available, MUST be stated once, in a table closed over
             SourceChoice.
```

The three options the screen offers, the choice the dock describes and the choice
a run prepares are all read from that table, so they cannot disagree and a fourth source is a compile error
at the table rather than a missing case in two places. `Fixtures` is always
available; `Live` needs `ports`; `Snapshot` needs a capture.

```
REQUIREMENT: A Live preparation MUST capture, and each run MUST prepare its own.
```

A `Ready` Live source answers from the application's ports through a recorder,
and `captured` reads that recorder; that is what makes `Snapshot` available once
a Live run has happened. It is the only place the rule is written. Each run
prepares afresh, so a second run's capture holds only what that run asked.

```
REQUIREMENT: The session MUST store what the preparation returns and MUST NOT
             branch on a source variant.
```

The session's snapshot reads `describeSource` (the options, the refusal and the
chosen source, with no recorder built), and a run reads `prepareSource` and
branches only on its `Ready`/`Refused` tag. A `Refused` result becomes the run state
([BEH-QD-220](#beh-qd-220-three-sources-and-a-fourth-is-a-compile-error)'s refused
choice), never a run on another source.

Enforcement: `test/model/SimulationSource.prepare.test.ts` (every choice against
ports present or absent and capture present or absent, the sentences, and
`describeSource` agreeing with `prepareSource`), and
the one-recorder-per-run test in `test/model/SimulationSession.test.ts`.

## BEH-QD-460: The simulator renders its session and computes nothing

```ts
export interface SimulatorProps {
  readonly session: SimulationSession;
}
export interface SimulationSession {
  readonly setAction: (text: string) => void;
  readonly choosePolicyAt: (position: number) => void;
}
export interface SimulationSnapshot {
  readonly policyMenu: PolicyMenu;
  readonly cost: SweepCost;
  readonly baseline: Baseline | undefined;
}
export interface PolicyMenu {
  readonly options: ReadonlyArray<PolicyMenuOption>;
  readonly selected: string;
}
export interface PolicyMenuOption {
  readonly value: string;
  readonly label: string;
}
export interface SweepCost {
  readonly sentence: string;
  readonly warns: boolean;
}
export interface BaselineReading {
  readonly matches: boolean;
  readonly sentence: string;
}
// A finished run (`Ran`) also carries `reading`, its outcome read once.
```

> **Amended 2026-11-12 (CCR-QD-427).** The snapshot no longer has a separate reading field: a
> checked baseline carries its own `reading`.

A checked baseline carries its own `reading` (`Baseline.Checked.reading`, a `BaselineReading`
decided once, where the baseline is checked), so the card reads one value and the snapshot
has no second field to disagree with it. An unavailable baseline, or none yet (the snapshot's `baseline` is `undefined` until a result ran
against the current seed), has no reading to show ([ADR-QD-047](../decisions/047-a-headless-devtools-model.md), amended CCR-QD-427).

> `Simulator` is a package-private screen; the types above are exported (`PolicyMenu`,
> `PolicyMenuOption`, `SweepCost`, `BaselineReading` and the session's new members), and the
> screen is reached through `DevtoolsDock` (Decision: [ADR-QD-047](../decisions/047-a-headless-devtools-model.md),
> amended CCR-QD-415).

```
REQUIREMENT: The Simulator MUST take its session and nothing else. The dropdown's
             options and selection, the cost sentence, the baseline's match and
             sentence and a finished run's reading MUST be the session's, and the
             screen MUST render them.
```

The screen used to build a session of its own when the dock did not hand it one, take
an ignored `sightings` prop, parse the select's value, hold the action's codec and
compute the run's reading, the cost sentence and the baseline summary, all outside the
model's mutation gate. A screen that reads those from the snapshot cannot disagree with
the session about them, and a rule that moves into the session is tested there.

```
REQUIREMENT: The action MUST be committed through `setAction`, an empty text
             removing it. A menu position that names no rail policy MUST change
             nothing.
```

The select hands over its `selectedIndex` and the session decides what it names: the
sighting listed at that position of `policyMenu.options`. The leading entry (the
replayed row's, or an evicted choice's), a position past the list and a number that is
not a position are no-ops that notify no one.

Enforcement: the ARCH-73 describes in `test/model/SimulationSession.test.ts` ("the view's
commands are the session's (ARCH-73)", "what the view shows is read by the session
(ARCH-73)") state each rule and sentence at the session; `test/react/Simulator.test.tsx`
renders a session the test builds and proves the screen shows what the session says and
dispatches what it is given.

> **Amended 2026-11-23 (ADR-QD-187, CCR-QD-466).** The menu's order and its reverse lookup are
> computed by `SeededChoice.ts` (`menuOf` and `sightingAt`, both reading one list), which the session
> reads under its snapshot, and the rules are pinned as plain values by `SeededChoice.test.ts`. That a
> menu position naming no rail policy changes nothing and notifies no one is pinned at the session by
> `SimulationSession.characterisation.test.ts`. The ARCH-73 describes above keep the action's rule
> and the readings. See [ADR-QD-187](../decisions/187-the-simulation-sessions-policy-choice-is-a-pure-seeded-choice.md).

## BEH-QD-461: A session owns its runs

```ts
export const makeSimulationSession: (
  init?: SimulationSessionInit,
) => Effect.Effect<SimulationSession, never, Scope.Scope>;
export interface SimulationSession {
  readonly run: (kind: "Run" | "Sweep") => void;
}
```

> Decision: [ADR-QD-137](../decisions/137-a-devtools-session-owns-its-runs-through-a-scope.md),
> which supersedes ARCH-20 D-20-b. The session's interface has no `reap`, `hasRetired` or
> `dispose`.
>
> **Restated 2026-11-25 (CCR-QD-479).** The session starts every run through the stated run
> ([BEH-QD-771](28-devtools-screens.md#beh-qd-771-a-stated-run-starts-in-one-order-rethrows-what-its-publish-threw-drops-a-stale-write-and-starts-nothing-once-closed)) and reads its own exit, so a run that interrupts itself still reads `Broke`,
> which is an instance of the one stop rule ([BEH-QD-772](28-devtools-screens.md#beh-qd-772-a-runs-stop-is-stated-once-for-the-current-runs-own-failure-and-never-for-an-interruption-from-outside)). `Broke.message` is
> `causeMessage`'s text of the run's cause ([BEH-QD-774](#beh-qd-774-a-broken-simulation-run-reports-its-cause-in-the-one-stop-text)),
> shown as a preformatted block ([BEH-QD-775](#beh-qd-775-the-simulator-shows-a-broken-runs-message-as-a-labelled-preformatted-block)).

```
REQUIREMENT: A session MUST be constructed in a scope.
```

`makeSimulationSession` needs a `Scope`. The session builds one stated run over a superseding run
([ADR-QD-150](../decisions/150-a-scoped-run-that-a-newer-run-supersedes.md)) over the
context it was built under, so a run sees that context's clock, tracer and sink, and its
span is a root. A host ends a session by closing its scope.

```
REQUIREMENT: A command that supersedes a run MUST interrupt it before the command
             returns, with no host code.
```

A policy change, a re-seed or a replay, a change of ports and a newer run each supersede the
run's token and install a replacement, which interrupts the run in flight at once. A Live run that
was waiting on the application's resolver stops asking it before the command returns; the
base waited for a host to fork `reap`.

```
REQUIREMENT: Closing the session's scope MUST interrupt the run in flight, and that
             run's result MUST NOT be shown. The session's interface MUST NOT expose
             the lifecycle.
```

The finalizer ends the current token and marks the session closed, before the run is
interrupted: the interrupted run never reaches the step that writes a result, and a `run` on a
closed session starts nothing and leaves the snapshot reference-equal
([BEH-QD-523](28-devtools-screens.md#beh-qd-523-closing-the-owners-scope-interrupts-the-run-and-is-never-reported)).
A new run starts evaluating before the old run's finalizers end; that is safe because each run
builds its own ports layer and recorder and only the current run writes state, even when a
ports layer starts a run while it is built
([BEH-QD-525](28-devtools-screens.md#beh-qd-525-a-restart-issued-from-a-runs-synchronous-start-leaves-the-newest-run-live)).

Enforcement: "a superseded run stops at once (ARCH-73)", "closing the session's scope stops
its run (ARCH-73)", "the interface keeps the lifecycle to itself (ARCH-73)" and "a run is its
own trace (ARCH-73)" in `test/model/SimulationSession.test.ts`, with the BDD scenarios in
`features/features/devtools-simulator` (one scope per scenario) and
`test/react/useSimulationSession.test.tsx` for the React owner's scope under StrictMode, and
`test/model/SimulationSession.runs.test.ts` (SR1 to SR5: a resolver that interrupts itself
reads `Broke`, an instance of the one stop rule, a superseding command that finds no run in
flight changes nothing, and a ports layer that starts a run while it is built leaves the
newest run live).

## BEH-QD-774: A broken simulation run reports its cause in the one stop text

> **Decision:** [ADR-QD-200](../decisions/200-one-scoped-run-that-states-its-stop.md) ·
> **Scope:** [ADR-QD-137](../decisions/137-a-devtools-session-owns-its-runs-through-a-scope.md) ·
> **Invariant:** [INV-QD-419](../invariants.md#inv-qd-419-a-stop-is-stated-once-for-the-current-run-only)

`simulate` and `whatIf` cannot fail: a broken resolver is a `Failed` outcome. A run that still ends on a defect, a ports layer
that dies for one, is stated as `Broke`, and the text it carries is the one the timeline and diagnostics feeds state a stop in.

```
REQUIREMENT: A run that ends on a defect MUST read `Broke` with `message` as `causeMessage` of its cause: a `Cause.pretty`
             trace whenever one renders, the first line the error and never a `Cause` wrapper, and
             `a value that could not be described` for a value that cannot be rendered.
REQUIREMENT: A run whose own work interrupts itself MUST read `Broke`, with a message naming the interruption.
REQUIREMENT: A defect after a result has landed MUST leave the landed result: a stop is stated only for a run that is
             still `Running`.
```

The session keeps its own exit read, because it knows the question and the landed result, and reads a run that interrupts
itself as `Broke`, where a feed reads it as `Stopped`. It starts its runs through the stated run and hands it the same stop,
so the text and the guard are the rule's and not the session's own
([BEH-QD-772](28-devtools-screens.md#beh-qd-772-a-runs-stop-is-stated-once-for-the-current-runs-own-failure-and-never-for-an-interruption-from-outside)). The text is for the host's own process and does not cross a trust boundary.

Pinned by `packages/devtools/test/model/SimulationSession.stop.test.ts` (SX1, a run whose ports layer dies reports its cause
in the text the feeds use; SX2, a value that cannot be described is the one placeholder; SX3, a resolver that interrupts
itself reports the interruption),
`packages/devtools/test/model/StatedRun.characterisation.test.ts` (SC9, a session listener that throws on the `Running` of a
run and runs again from the same call is rethrown once and the newer run lands; SC10, a listener that throws on the `Ran`
publish leaves `Ran` shown; SC11, a run whose ports layer dies publishes `Running` and then `Broke`, once each) and
`packages/devtools/test/model/SimulationSession.runs.test.ts` (SR1 to SR5). Specified in ADR-QD-200 (CCR-QD-479).

## BEH-QD-775: The Simulator shows a broken run's message as a labelled preformatted block

> **Decision:** [ADR-QD-200](../decisions/200-one-scoped-run-that-states-its-stop.md) ·
> **Scope:** [ADR-QD-047](../decisions/047-a-headless-devtools-model.md)

```
REQUIREMENT: The Simulator MUST show a broken run's message in a `pre` that is a labelled, focusable group and holds the
             message exactly, with the style the stopped box's reason has.
```

A broken run's message is a multi-line `Cause.pretty` trace, as a stopped feed's reason is, and a `span` collapses its
indentation and its line breaks. The Simulator and the stopped box share one reason style, so the two stay
comparable, and the block is reachable by keyboard so a long trace can be scrolled.

Pinned by `packages/devtools/test/react/Simulator.broke.test.tsx` (SB1, the stopped box shows its reason in a labelled
focusable `pre` in the reason style; SB2, a broken simulation shows its message in a labelled focusable `pre`; SB3, the
`pre` holds the message exactly, its first line the error; SB4, the `pre` has the stopped box's reason style).
Specified in ADR-QD-200 (CCR-QD-479).

## BEH-QD-504: One clock vocabulary

> **Decision:** [ADR-QD-146](../decisions/146-one-evaluation-environment-states-its-shadowing.md)

```
REQUIREMENT: The simulator and `@qadi/testing` MUST take `@qadi/core`'s
             `EvaluationClock`, and the default MUST be `live`. Each package MUST
             map the word to a layer in one place.
```

`"live"` leaves the runtime's own clock alone, and `"deterministic"` installs a
`TestClock`. Core only names the choice and imports no testing module, so the two
packages that act on it each own the one function that turns it into a layer, and
neither needs the other's.

The devtools `TestClock` is also moved by the sleeps that wait on it, because a sealed run has
nobody to adjust it (BEH-QD-505). The review layer's is a plain one: it arms no fault.

## BEH-QD-505: The review layer and a simulation agree

> **Invariant:** [INV-QD-042](../invariants.md#inv-qd-042-a-simulation-reaches-no-port-it-was-not-given-and-records-nothing)

```
REQUIREMENT: On the same fixtures the review layer and a simulation MUST each
             mint sequential ids with their own prefix.

REQUIREMENT: An unfed port MUST deny with the same reason in both, for each of
             the five ports.

REQUIREMENT: Both MUST leave the runtime's own clock alone under `live` and MUST
             read zero under `deterministic`, for a run that sleeps nothing.

REQUIREMENT: Under a simulation's `deterministic` clock, virtual time MUST move to
             the end of an injected delay without real waiting, so an armed `Slow`
             or `Timeout` finishes and the delays of two ports add.

REQUIREMENT: Any other sleep, a host port's own timer under `Live` included, MUST
             wait its real time before virtual time moves by the same amount.
```

A run that moved virtual time is shown as that many virtual milliseconds. A run at zero still reads
as not measured. Jumping a host port's timeout would fail a healthy port that had not answered yet.
The matrix and who-can take the same clock. Pinned by
`packages/devtools/test/model/AdvancingClock.test.ts`,
`packages/devtools-ui/test/state/Words.test.ts` and
`packages/devtools-ui/test/dock/SimulatorClock.test.ts`.

They are one environment built by one function, and the only differences the
specification allows are the ones each states in its call: the id prefix, and
whether decisions are real (`shadow: "none"`) or imagined
(`shadow: "sealed"`). Pinned by
`packages/devtools/test/model/ReviewSimulationConformance.test.ts`.

## BEH-QD-685: A capture records a broken port with the text the failure carried

> **Invariant:** [INV-QD-383](../invariants.md#inv-qd-383-a-function-stated-as-total-stays-total-whatever-value-it-caught)
> **See:** [ADR-QD-182](../decisions/182-one-total-thrown-value-to-text-rule-exported-by-core.md)

```
REQUIREMENT: A port that fails MUST be captured as `Broke` with `thrownMessage` of
             the failure's `cause`, else of its `reason`, else of the error itself
             (its own string `message`), each field read without throwing. A failure
             that carries none of these MUST be captured with the empty string, and
             a cause that cannot be described MUST still be captured as `Broke`,
             with `a value that could not be described`. A field is absent only
             when it is `undefined`: a `null` cause MUST be captured as `null`, the
             cause the resolver reported, and MUST NOT fall through to the reason.

REQUIREMENT: A replay of a captured custom predicate failure MUST carry the
             captured reason.
```

A failure's own text is its `cause` for a resolver and its `reason` for a custom
predicate. Neither the error's tag nor its `String` form would do: a port error
stringifies to its tag, and a `CustomPredicateError` to the predicate's name, which a
replay would carry as its reason where the port reported another. A cause that could not
be stringified used to be captured as nothing, and now it is captured as the placeholder,
so a what-if run still sees that the port broke. [BEH-QD-221](#beh-qd-221-a-capture-records-answers-and-a-replay-reproduces-them)'s
replay rebuilds the error class from the port, so the captured text is all the capture
carries.

## BEH-QD-706: The head is pinned only while no replayed row is held

> **Invariant:** [INV-QD-393](../invariants.md#inv-qd-393-the-simulators-seeded-choice-is-a-pure-value)
> **See:** [ADR-QD-187](../decisions/187-the-simulation-sessions-policy-choice-is-a-pure-seeded-choice.md)

```
REQUIREMENT: The seeded choice MUST pin the head of the rail on construction, on a new
             rail and on a new seed exactly when no replayed policy is held, and
             choosing MUST pin nothing.
```

The constructor, `withSightings` and `seedFrom` each pin the head exactly when no replayed
policy is held, and `choose` holds a value and pins nothing. The rule lives inside the
transitions, so no caller can forget it or apply it while a replayed policy is held. It is
held by tests only: no type or gate states it.

Pinned by `packages/devtools/test/model/SeededChoice.test.ts` ("with no seed, the
constructor pins the head of the rail", "a replayed seed pins nothing and answers the row
decoded", "an orphan seed pins the head and answers no input", "a held replayed policy pins
nothing, and leaving it pins the head", "leaving a replayed policy pins the head of that
moment, not an earlier one", "choosing before the rail has any holds the choice, not the
head") and `packages/devtools/test/model/SimulationSession.characterisation.test.ts` ("built
with no seed, a session holds the head of the rail and keeps it", "built with a replayable
row, a session holds its policy unpinned", "an empty session pins the first head the rail
gives it").

## BEH-QD-707: A row with no decision stays the baseline row

> **Invariant:** [INV-QD-393](../invariants.md#inv-qd-393-the-simulators-seeded-choice-is-a-pure-value)
> **See:** [ADR-QD-187](../decisions/187-the-simulation-sessions-policy-choice-is-a-pure-seeded-choice.md)

```
REQUIREMENT: While no replayed policy is held, a seed row that is not a decision MUST
             stay the row a result is compared against, and a decision row MUST NOT.
```

While a replayed policy is held, the seed is its row; otherwise a row that is not a
`TimelineDecision` stays the baseline row, and a decision row the reviewer walked away from
is no seed. It is held by tests only.

Pinned by `packages/devtools/test/model/SeededChoice.test.ts` ("seedOf is the replayed row
while its policy is held", "seedOf keeps an orphan row after another policy is chosen",
"seedOf is nothing for a decision row walked away from") and
`packages/devtools/test/model/SimulationSession.characterisation.test.ts` ("built with an
orphan row, a session holds the head and keeps the row as seed", "choosing from the rail
while an orphan is the seed keeps the orphan").

## BEH-QD-708: The policy menu and its reverse lookup read one list

> **Invariant:** [INV-QD-393](../invariants.md#inv-qd-393-the-simulators-seeded-choice-is-a-pure-value)
> **See:** [ADR-QD-187](../decisions/187-the-simulation-sessions-policy-choice-is-a-pure-seeded-choice.md)

```
REQUIREMENT: The menu and the position lookup MUST read one list, so a position that
             names the replayed row, an evicted choice or nothing MUST name no
             sighting.
```

The menu is one list of entries, each with its value, its label and the sighting it names,
and `menuOf` and `sightingAt` both read it, so a position that names no sighting answers
nothing. Tests hold the order and the lookup. The compiler holds the first three arms of
`PolicyChoice` to `HeldChoice<PolicySighting>` and the menu option to a value and a label,
which is why this behaviour alone cites the type tests.

Pinned by `packages/devtools/test/model/SeededChoice.test.ts` ("the menu leads with the
replayed row while a replayed policy is held", "the menu leads with an evicted choice,
labelled as no longer in the log", "sightingAt names each rail entry after the lead, in the
order of the menu", "each option of the menu names the sighting sightingAt reads at its
position"), `packages/devtools/test/model/SeededChoice.tst.ts` ("the first three arms of
PolicyChoice are HeldChoice of PolicySighting", "a menu option is a value and a label, and a
menu its options and selected value") and
`packages/devtools/test/model/SimulationSession.characterisation.test.ts` ("position 0 of a
seeded menu names the replayed row and changes nothing", "position 2 of a seeded menu chooses
the second sighting of the rail").

## BEH-QD-709: Choosing the held policy again changes nothing while the run is idle

> **Invariant:** [INV-QD-393](../invariants.md#inv-qd-393-the-simulators-seeded-choice-is-a-pure-value)
> **See:** [ADR-QD-187](../decisions/187-the-simulation-sessions-policy-choice-is-a-pure-seeded-choice.md)

```
REQUIREMENT: Choosing the held policy with no replayed policy held MUST return the choice
             unchanged, and the session MUST publish nothing for it while the run is
             `Idle`.
```

`choose` returns its input when no replayed policy is held and the held sighting has the
chosen policy, and the session publishes nothing only when `choose` returned its input and
the run is `Idle`. The policy half is the module's and the run half is the session's: with a
run that is not `Idle`, choosing the held policy again still clears the run and publishes. It
is held by tests only.

Pinned by `packages/devtools/test/model/SeededChoice.test.ts` ("choosing an equal copy of
the held policy returns the same choice", "choosing the held policy while a replayed
policy is held drops it") and
`packages/devtools/test/model/SimulationSession.characterisation.test.ts` ("choosing an
equal copy of the held policy while idle changes nothing", "choosing the held policy
after a run clears the run, notifying once").

## BEH-QD-710: A draft is written in one place and a run is cleared by one operation

> **Invariant:** [INV-QD-394](../invariants.md#inv-qd-394-the-simulation-session-writes-its-draft-in-one-place-and-clears-its-run-through-one-operation)
> **See:** [ADR-QD-187](../decisions/187-the-simulation-sessions-policy-choice-is-a-pure-seeded-choice.md)

```
REQUIREMENT: The session MUST assign its draft and resource text in one function and
             MUST clear its run through one operation, called from `reseed`,
             `choosePolicy`, `setPorts`, `setRemedies`, `setFaults`, `setClock` and
             `chooseSource`. `setFaults`, `setClock` and `chooseSource` MUST clear a
             run in flight and MUST keep a finished result.
```

Once the session is built, `writeDraft` is the one place the draft and its resource text are
assigned, and `clearRun` is the one operation that stops the run in flight and sets it `Idle`,
called from `reseed`, `choosePolicy`, `setPorts`, `setRemedies`, `setFaults`, `setClock` and `chooseSource`. A run
in flight was asked under the faults, the clock or the source being replaced, so it is ended; `Run` is usable
at once ("setClock leaves the run Idle, notifies once, and Run works again" and its `setFaults`
twin in `packages/devtools/test/model/SimulationSession.test.ts`). Tests hold the behaviour: what each
command clears, publishes or keeps. That the draft and an `Idle` run are assigned nowhere
else is kept by review alone, since no gate counts the assignments.

Pinned by `packages/devtools/test/model/SimulationSession.characterisation.test.ts`
("seeding a row after a run clears it, and a new run checks the row", "choosing another
policy after a run clears it, so nothing is stale", "new ports during a run clear it and stop
it", "new ports after a finished run keep the result", "editing to the draft it holds changes
nothing", "an edit that changes the resource re-encodes the resource text", "an edit that
keeps the resource keeps the typed resource text", "resource text publishes on every call, an
unchanged parse and a refusal too", "renaming to the current id changes nothing, and a rename
keeps the text").

> Superseded 2026-12-23 (CCR-QD-643): the callers ended at `setClock`, and choosing another source left a run in flight,
> so its answer arrived under a source the form no longer showed.

---

_Next: [30 — Port Calls](./30-port-calls.md)_
