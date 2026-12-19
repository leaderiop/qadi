# Devtools 00 — Overview

> **Document Control**
>
> | Property       | Value                                          |
> | -------------- | ---------------------------------------------- |
> | Document ID    | QADI-DVT-00                                    |
> | Revision       | 0.13 (draft)                                    |
> | Effective Date | 2026-08-24                                     |
> | Status         | Draft — pending CCR                            |
> | Author         | Qadi Engineering                               |
> | Classification | Design Specification (draft)                   |
> | Change History | 0.13 (2026-12-15): the inspector row's port-call join and obligation outcome, the cache's default bound, the five hydration counts, the Rechecking and never-resolved words and the nine services read against the code, each old sentence kept as a blockquote (CCR-QD-617)<br>0.12 (2026-12-13): The topology table's three browserless rows are read by the CLI, the old Surface cells kept as a blockquote (CCR-QD-576)<br>0.11 (2026-12-07): an author's wiring is one call: devtoolsServer (CCR-QD-553)<br>0.10 (2026-12-06): the React panel row names the Guards tab of the island (CCR-QD-546)<br>0.9 (2026-11-12): the clock choice is @qadi/core's EvaluationClock in both packages (ARCH-81, CCR-QD-424)<br>0.8 (2026-10-07): the gap table's screen 2 row says `collectPortCalls` keeps five port spans, not three (ARCH-21, CCR-QD-198)<br>0.7 (2026-10-05): the data plane is one decision log per process — the ring and the feed are gone, `ingest` reaches live readers, and `/__decisions` sends the backlog as a prelude (ADR-QD-097, CCR-QD-181)<br>0.6 (2026-08-24): Screens 3, 6 and 7 re-marked **Built** and four stale data claims corrected — resolver calls, port counts, wired implementations and hydration counts are all obtainable now (CCR-QD-074)<br>0.5 (2026-08-24): The surface exists for three of the six topologies; screens 1 and 2 built (CCR-QD-067)<br>0.4 (2026-08-24): The transport now exists; the topology table and the transport prose corrected against it (CCR-QD-066)<br>0.3 (2026-08-24): Six gaps closed in code; the feature table re-marked against what now exists (CCR-QD-061)<br>0.2 (2026-08-24): Audited against the code; the transport claim withdrawn, the topology table added, the feature set marked by what its data plane can actually supply (CCR-QD-060)<br>0.1 (2026-08-22): Initial draft from devtools design session |

---

## Purpose

Qadi Devtools is a runtime inspector for authorization: why a decision came out
the way it did, what a policy means, what a subject can do, and whether the
wiring (services, cache, hydration) is healthy.

## Audiences

Both, equally:
- the **app developer** wiring Qadi and debugging denials;
- the **policy author** writing and verifying rules.

Every screen must be legible to both: explanation trees render the real ADT but
with the `explain()` English available; wiring screens name the port and state
its fail-closed consequence in prose.

## Where the data comes from

**One optional service, `DecisionSink`**
([ADR-QD-044](../decisions/044-an-optional-decision-sink.md),
[BEH-QD-181–186](../behaviors/24-decision-sink.md)). `evaluate` hands it every
completed evaluation as a `DecisionRecord` — the policy, resource, action, start
time, and either the `Decision` or the `EvaluationError`.

Revision 0.1 said the devtools would consume Effect's tracing stream instead and
that "mounting the devtools adds a consumer, changes nothing about evaluation".
**Both halves were wrong**, and the draft that decided it is
[withdrawn](./adr-draft-devtools-reads-sinks.md). A span carries flat primitives
and a `Trace` is a tree, so six of the seven screens were unreachable; and a
`Tracer` must be in the fiber's context *before* evaluation runs, so nothing can
attach at mount.

The consequence is a requirement on this document rather than a footnote:
**wiring is mandatory and must be documented as such.** The app author provides
a sink layer at runtime construction. There is no way to make a devtools appear
in an application that has not asked for one, and there should not be.

> **One call does that wiring now** (CCR-QD-553). `devtoolsServer` (`@qadi/devtools/server`, ADR-QD-245) builds the sink
> layer, the log and the port-call collector the paragraph above says an author must provide, and mounts the guarded routes,
> from one options record that will not compile without a declared redaction, permission and deployment. The author still has
> to ask: nothing appears in an application that did not call it, and a production deployment must name the routes it
> exposes ([behaviour 37](../behaviors/37-devtools-presets.md)).

> **A span channel exists after all, for the one thing spans are good at**
> (CCR-QD-071, recorded here in CCR-QD-074). Both sentences above stay true —
> a span cannot carry a `Trace`, and a `Tracer` cannot attach at mount — and
> neither rules out `collectPortCalls`, a `Tracer` layer the host wires at
> runtime construction on exactly the terms this paragraph demands. It reads
> *port calls*, which are flat by nature: an attribute name, a subject id, a
> three-valued answer. It **wraps** the tracer already in scope rather than
> shadowing it, so a host that wired its own keeps it. What was withdrawn is
> the claim that spans could carry the whole product, not the use of a span for
> what fits in one.

**Records also travel.** `decisionSinkForwarding` hands each record to a
caller-supplied `send`, and a process's **decision log** (`makeDecisionLog`) is
its sink, its backlog and its live stream at once, publishing without ever
blocking the evaluation. `decisionStreamRoute` serves the log as Server-Sent
Events at `/__decisions` — the backlog as a prelude, a `synced` marker, then live
frames, each naming the process that made the record — guarded by a policy, with
no unguarded variant and no environment-variable gate
([ADR-QD-046](../decisions/046-a-decision-feed-is-sse-and-guarded.md),
[ADR-QD-097](../decisions/097-a-decision-log-is-a-sink-and-its-own-history.md)).
The log's `ingest` is the receiving half, and an ingested record reaches the
log's live readers as well as its backlog, so several processes merge into one
timeline that a reader watching sees grow.

> **Corrected 2026-10-05 (CCR-QD-181).** This paragraph named
> `decisionSinkFeed` as the buffer and `decisionSinkRing`'s `ingest` as the
> receiving half. Both were replaced by one decision log; an ingested record
> used to reach the ring and never a live reader, so an `Edge` row could not
> reach the dock.

The client is a producer on the same terms: a `DecisionSink` provided in the
layer `makeQadiAtoms` is built from records browser-side decisions, which is what
makes the SRV/CLI pairing real rather than aspirational.

## Environments — one UI, several topologies

Qadi runs on the server (`@qadi/http` over Effect HTTP) and on the client
(`@qadi/react`). Revision 0.1 recognised one deployment shape — an in-page
overlay beside a client-side runtime — and assumed a server transport that did
not then exist. The real spread, and where each now stands:

| Topology | Decisions made | A page to host an overlay? | Data plane | Surface |
| -------- | -------------- | -------------------------- | ---------- | ------- |
| SPA, client-only | browser | yes | ✅ in-process decision log | ✅ the dock |
| SSR / hydration (Next.js) | both | yes, after hydration | ✅ decision log + seeded pairing | ✅ the dock, pairs shown — **built**, `examples/nextjs-newsroom` |
| Backend-only service | server | **no** | ✅ SSE feed | ✅ `qadi tail`, `qadi explain`, the dock `qadi devtools` serves, and `qadi mcp` — **built**, `@qadi/cli` |
| SPA + separate API origin | both, two processes | yes | ✅ forward + ingest | ✅ the dock, over SSE |
| Serverless / edge | server, ephemeral | no | ✅ forward before the process ends | ✅ `qadi` over the aggregator's devtools routes |
| Replicated server (n instances) | server, n processes | no | ✅ forward + ingest, merged by one aggregator | ✅ `qadi` over the aggregator, or `qadi devtools` over several servers, one environment each |

> Superseded 2026-12-13 (plan 127-35): the Surface column read "❌ reachable, not presentable" for a backend-only service and "❌
> needs an aggregator's page" for serverless/edge and a replicated server. `@qadi/cli` is the second shell
> ([ADR-QD-249](../decisions/249-beyond-the-browser-a-cli-a-loopback-proxy-and-a-read-only-mcp-server-over-the-same-models.md)):
> it reads any server that mounts the devtools routes, from a terminal, a local dock or an agent.

**The data plane reaches all six** ([ADR-QD-045](../decisions/045-the-topology-is-a-choice-of-sink.md)); **the host's dock reaches three**
([ADR-QD-047](../decisions/047-a-headless-devtools-model.md)), and **the CLI reaches the other three**
([ADR-QD-249](../decisions/249-beyond-the-browser-a-cli-a-loopback-proxy-and-a-read-only-mcp-server-over-the-same-models.md)). Three
consequences, of which the first was the open one until Phase 127:

- **The overlay is not the only surface.** A backend-only service is a
  first-class Qadi deployment and an in-page dock cannot serve it. Its decisions
  are reachable at `/__decisions` and the model that merges them imports no
  React, so a served page or a CLI is a second *shell* rather than a second
  implementation — and `@qadi/cli` is both: a terminal, an MCP server and a
  served page of the same island ([01-shell.md](./01-shell.md#the-cli-shell)).
- **An in-memory record log is per-process.** A decision log is exactly that,
  so under replicas or serverless a reader must go to an aggregator rather than
  to whichever instance answered — `decisionSinkForwarding` plus `ingest` is that
  path, and choosing it is a choice of sink, not a change to the evaluator.
- **A cross-origin BFF needs an explicit dev origin.** The transport exists now,
  but nothing in it decides CORS; that is the deployment's call and this document
  does not invent one.

Merging the streams is a property of the **data** — the pair
([draft](./adr-draft-unified-stream.md)) — not of the layout, which is why the
dock survived and the dual-lane shell did not.

## Data modes

Live streaming plus replay: any logged record can be replayed in the subject
simulator, seeded from its entry, and what-if edits re-evaluate against one of
three sources — typed fixtures, a captured snapshot, or the application's own
resolvers where the host opted in (ADR-QD-050). Not `@qadi/testing`'s layers:
everything needed is already public in `@qadi/core`.

One correction to revision 0.1, which claimed "clock and evaluation ids
reproducible, per ADR-QD-012". Ids were: `evaluationIdSequential` is wired by
`qadiReviewLayer`. **The clock was not** — nothing in `@qadi/testing` provided a
`TestClock`, and while `@effect/vitest`'s `it.effect` supplies one to *tests*, a
simulator running in a browser has no such ambient help. One half of a
determinism claim is worse than neither, because it is believed, and it survived
precisely because every test suite already had the half that was missing.

**Closed** (CCR-QD-069): `TestLayerOptions.clock` and `simulate` both take
`@qadi/core`'s `EvaluationClock`, `"live" | "deterministic"` (`@qadi/testing` took
`"live" | "test"` until CCR-QD-424). Neither changes
a `Trace`, which carries no time — see [screen 5](./02-screens.md#5-subject-simulator--what-if)
for why that made this a presentation gap rather than a correctness one.

## Feature set (v1), by what its data plane can supply

`DecisionSink` unblocks the first two outright and the rest partially. The
remaining gaps are listed here rather than discovered during implementation.

| # | Screen | Data status |
| - | ------ | ----------- |
| 1 | Decision log | **Ready.** A record carries every column, including the `resource` and timestamp a `Decision` never had. |
| 2 | Decision inspector | **Ready**, including per-decision cache outcome. Resolver calls **are** recorded now — `collectPortCalls` keeps the five port spans and the Services panel lists them (CCR-QD-071); and since [BEH-QD-917](../behaviors/30-port-calls.md) each call is joined to the decision that made it: `callsOf` reads a record's calls by its `spanId`, and the Inspector's `Trace` sub-view draws them. The gate outcome of a decision's obligations is an `ObligationRecord` (`Discharged`, `HandlerFailed`, `Refused` or `NotRequired`). Remaining: the state of each *individual* duty is unobservable by construction, because a handler receives them all and returns `void`. |
| 3 | Policy explorer | **Built** (CCR-QD-068). The rail is fed by `catalogueOf`, which merges what the log has **seen** — every record carries its policy — with an optional `catalogue` the host passes. Remaining, and unchanged: nothing can enumerate "all named policies" from inside the program, because a policy is a value the app holds. The screen names what it was given rather than implying completeness. |
| 4 | Role DAG viewer | **Ready.** `permissionProvenance` supplies the granting role and path, in agreement with `flattenPermissions`; an unknown parent is now reported rather than silently dropped. |
| 5 | Subject simulator | **Built** (CCR-QD-070). Sealed in every mode; three answer sources; what-if in both directions; replay checked against the logged trace. |
| 6 | Services & cache | **Built** (CCR-QD-068, CCR-QD-071). `size`, per-decision hit/miss and `clear` exist; `wiringReport` names which implementation is wired via each service's own `name`; `portActivity` reads per-port call and retry counts from `PortMetrics`; and `collectPortCalls` lists what each port was actually asked. Remaining, and by design: there is **no TTL** — the cache is unbounded by default, an optional `capacity` evicts FIFO by insertion, and adding time-based eviction is a cache design change rather than a display one. |
| 7 | React panel | **Built** (CCR-QD-068, CCR-QD-072, CCR-QD-073), and since CCR-QD-546 the `Guards` tab of the island, which links a guard to its decision (BEH-QD-952). Keyed by question, because `Atom.family` keys structurally and ten `<Can>` on one policy are one atom — that part was always right. The conclusion drawn from it was not: per-instance enumeration and DOM highlighting needed an instance registry, and one was built ([ADR-QD-053](../decisions/053-a-gate-can-be-found.md)), so both views are shown and the lens works in both directions. All five hydration counts are retained (dehydrated, seeded, dropped, re-checked, mismatched) ([ADR-QD-052](../decisions/052-hydration-is-counted-where-both-ends-can-see-it.md)). |

> Superseded 2026-12-15 (CCR-QD-617): row 2 read "…they are not correlated to one decision, which is a different and still-open
> thing. Remaining: obligation *discharged/pending* state is unobservable by construction." BEH-QD-917 joined a call to its
> decision, and an `ObligationRecord` reports the gate outcome per decision. Row 6 read "the cache is bounded by capacity and
> evicted FIFO"; `DecisionCache` is unbounded unless a `capacity` is given. Row 7 read "All four hydration counts are retained";
> `@qadi/core` declares five, and `hydrationActivity` reads all five.

## Vocabulary rules the UI must respect

- **ERROR is not DENY** ([ADR-QD-008](../decisions/008-error-taxonomy.md)): a
  broken lookup renders as an outline `ERROR` tag, never as a denial. This is now
  *representable* — `EvaluationOutcome` is `Decided | Failed`
  ([BEH-QD-184](../behaviors/24-decision-sink.md)). Before it, an
  `EvaluationError` reached no observer at all, so the rule the tool most needed
  to honour could not be honoured by anyone.
- **A stale decision is not a decision**
  ([ADR-QD-017](../decisions/017-stale-decisions-are-not-decisions.md)): a
  re-checking value renders as `Rechecking`, its own state, never as its previous
  verdict (a guard's row in the Guards tab, `GATE_DISPLAY` in `model/Gates.ts`).

  > Superseded 2026-12-15 (CCR-QD-617): "a re-checking value renders as `stale — re-checking`". The word the dock draws is
  > `Rechecking`.
- **Fail-closed defaults are warnings, not errors**
  ([INV-QD-007](../invariants.md#inv-qd-007-defaults-fail-closed)): an unwired
  port is shown dark with the consequence spelled out ("every hasRelationship
  check denies"). Note "unwired" means *wired with a fail-closed default* — seven
  of the nine services the Services tab lists are required (`wiringReport`, `model/Wiring.ts`), so a program cannot run
  without them.

  > Superseded 2026-12-15 (CCR-QD-617): "five of the seven services are required". The report lists nine, the five ports and
  > `EvaluationId`, `CurrentSubject`, `DecisionCache` and `DecisionSink`, and only the last two are optional.
- **Short-circuited nodes are shown**
  ([ADR-QD-013](../decisions/013-short-circuit-default.md)): explanation trees
  render unevaluated nodes in muted ink with a dot mark, labeled "never resolved", their status tag `NOT REACHED`
  (`dockText.nodeStates`), never a cross.

  > Superseded 2026-12-15 (CCR-QD-617): "render unevaluated nodes dotted, labeled 'short-circuited — never resolved'". The
  > words drawn are `never resolved` and the tag `NOT REACHED`.
  This needs the `Policy` **alongside** the trace — `renderTrace` says so
  outright — and a record now carries both.
