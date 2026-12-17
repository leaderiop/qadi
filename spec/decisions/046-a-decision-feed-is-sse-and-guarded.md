# ADR-QD-046 — A decision feed is Server-Sent Events, and it is guarded like any other route

> **Document Control**
>
> | Property       | Value                                          |
> | -------------- | ---------------------------------------------- |
> | Document ID    | QADI-ADR-046                                   |
> | Revision       | 1.6                                            |
> | Effective Date | 2026-10-07                                     |
> | Status         | Accepted; amended 2026-12-04 (ADR-QD-236)      |
> | Author         | Qadi Engineering                               |
> | Classification | Architecture Decision Record                   |
> | Change History | 1.6 (2026-12-04): amendment: reauth is on by default with a named "off" opt-out, the devtools routes gain an exact-origin CORS allowlist and a guarded diagnostics route (ADR-QD-236, CCR-QD-528)<br>1.5 (2026-11-11): Prose names `addGuardedRoute`, the one bare-route seam, where it named the removed `guardRoute` (ARCH-75, CCR-QD-417; phase 27 review WR-03)<br>1.4 (2026-10-07): the recheck is `authorizeRequest`, the same step the connect path runs, and its failure is classified through `@qadi/http`'s class table: a broken credential store on recheck is an `outage`, not a fifth `"extraction-failed"` label; `reauthCheck` leaves the public surface (ADR-QD-036 Rev 1.5, CCR-QD-197)<br>1.3 (2026-10-05): the stream serves a decision log: a backlog prelude, a `synced` marker, an environment-carrying envelope and an optional `Last-Event-ID` resume (ADR-QD-097) (CCR-QD-181)<br>1.2 (2026-10-05): one record can never end the feed; a refused record is reported (ADR-QD-095) (CCR-QD-179)<br>1.1 (2026-09-07): `decisionStreamRoute` gains an optional `reauth` — periodic re-extraction of the subject and re-evaluation of the policy against an open connection, closing the window a connect-time-only check leaves for a principal revoked after connecting; documented here and in BEH-QD-202, having shipped in code (`DecisionStreamOptions`, `reauthCheck`) without either being updated (CCR-QD-110)<br>1.0 (2026-08-24): Initial release (CCR-QD-065) |

---

## Context

[ADR-QD-045](./045-the-topology-is-a-choice-of-sink.md) left a seam and said core
would ship no transport. Two questions remained, and they are not independent:
which protocol carries records to a reader, and what stops the wrong reader from
getting them. The second constrains the first, so it is settled first.

A decision feed carries subject ids, verdicts, resources, actions, and whatever a
`Trace` names about *why* a policy refused. That is materially more disclosure
than `/__permissions`, which carries the topology only — and that route was
itself found shipping unguarded (CCR-QD-062).

## Decision

**Guarded by a policy, with no unguarded variant.**

`/__permissions` has `permissionRegistryRouteUnguarded(reason)`, because a
topology on a local development machine is a defensible thing to serve open.
Decisions are not: they are per-subject data, and a reader authorized to watch
one subject's decisions sees everyone's. So `decisionStreamRoute(permission,
policy, stream)` is the only constructor, and there is no sibling.

**No environment-variable gate.** A `NODE_ENV` check deciding who may read
authorization data is precisely the inversion
[BEH-QD-174](../behaviors/23-http.md) rejects — authorization comes from a
policy, and an ambient value that merely happens to be unset must never be what
opens a route. A deployment that wants this off in production does not mount it,
which is a decision visible in its wiring rather than in its environment.

**Server-Sent Events**, decided by the traffic. Records flow one way; a reader
never sends a decision back. SSE is plain HTTP, so the route passes through the
same `HttpRouter`, the same middleware, and the same `addGuardedRoute` as every other
route in the package — which is what makes the paragraph above cheap to honour
rather than something to reimplement. `EventSource` reconnects on its own, and
that pairs with the feed's `replay` to recover a dropped connection with no
protocol of ours.

**`addGuardedRoute` at connect is not enough on its own, for a connection that
outlives the principal's authorization.** SSE connections are long-lived by
design — that is the whole point of a feed over polling — and a check that
runs once, at connect, cannot see a revocation that happens afterward: nothing
short of the client disconnecting or the process restarting would end a
connection for a principal revoked mid-stream. `decisionStreamRoute` takes an
optional `reauth: { interval }` that re-extracts the subject from the same
request and re-evaluates the policy on that interval, ending the stream on
the first failed recheck. The recheck is the same `authorizeRequest` the connect
path runs (Rev 1.4), so the two cannot disagree about who is asking, and a failure
is labelled from the table the connect-time status comes from. It is additive and off by default — the original,
connect-only behavior is unchanged when it is not given, and it is only
meaningful for a `SubjectExtractor` whose lookup actually consults something
that can change.

## Alternatives considered

- **A WebSocket.** What Effect's own devtools uses, and right for what that is: a
  bidirectional RPC channel. Rejected here because the traffic is one-way, and
  because an upgrade path sits outside the router, the middleware and the guard —
  so the authorization story would have to be rebuilt on the socket's own terms,
  which is exactly the kind of second path this library removes elsewhere.

- **Long-polling.** Works everywhere and needs no streaming response. Rejected:
  it turns a live feed into repeated queries, each re-running the guard, and the
  reconnection semantics `EventSource` gives free would have to be written.

- **An unguarded variant for local development.** Consistent with
  `/__permissions`, and rejected on the difference in what is disclosed. A
  topology is a map; decisions are the traffic on it, including subject
  identifiers.

- **A `NODE_ENV` gate instead of a policy.** Familiar, and the exact shape of the
  defect BEH-QD-174 records: absence of a signal meaning "open".

## Consequences

- (+) The feed reuses the package's enforcement, status mapping and subject
  extraction rather than restating them; a denial is 403 and a broken subject
  store is 502 because `addGuardedRoute` already says so.
- (+) A reader reconnects without any protocol of ours.
- (−) SSE is one-way, so a future devtools that wants to *send* something — a
  replay request, a filter — needs a second channel. That is the right trade
  while the traffic is one-way, and revisiting it is a new decision rather than a
  regret.
- (−) No unguarded variant means a developer running locally must still wire a
  permission and a policy. That is a real cost, accepted deliberately: the thing
  being served is other people's authorization decisions.

## Amendment (2026-10-05, CCR-QD-179)

**One record can never end the feed.** Every subscriber reads the same feed, and a
record whose framing threw — a resolver `cause` with a reference cycle did — ended
every open connection. Framing is now one call to `@qadi/core`'s
`encodeSinkRecordString`, which never throws; a record it refuses drops only its
own frame and is reported, through `DecisionStreamOptions.onRefused` or a warning
naming the refusal, its path and the evaluation
([ADR-QD-095](./095-sinkcodec-owns-both-directions.md),
[BEH-QD-311](../behaviors/26-decision-stream.md#beh-qd-311-one-record-never-ends-the-feed-and-a-refused-one-is-reported)).

## Amendment (2026-10-05, CCR-QD-181)

**A minimal protocol of ours now exists**, and "no protocol of ours" above is no
longer literally true. `decisionStreamRoute` takes a decision log
(`DecisionLogReader`) rather than a feed's stream, and per connection makes one
`read`: the backlog as `event: backlog` frames, one `event: synced` frame
(`{"backlog":n}`), then live `message` frames. Every record frame's data is the
stored-record envelope `{ environment, record }`, so a reader states no label and
an `Edge` record an aggregator ingested arrives labelled `Edge`; every record
frame's SSE `id` is its log cursor, and a reconnect's `Last-Event-ID` from the
same log epoch is sent only what it missed. `decisionBacklogRoute` serves the
backlog as JSON at `/__decisions/backlog`, guarded the same way. SSE, the guard,
the absence of an environment-variable gate and `reauth` are unchanged
([ADR-QD-097](./097-a-decision-log-is-a-sink-and-its-own-history.md),
[BEH-QD-314](../behaviors/26-decision-stream.md#beh-qd-314-the-backlog-travels-on-the-stream-and-every-frame-names-its-producer)–[BEH-QD-316](../behaviors/26-decision-stream.md#beh-qd-316-a-reconnect-resumes-where-it-left-off)).

## Amendment (2026-12-04, ADR-QD-236, CCR-QD-528)

`reauth` is on by default: absent means a 60-second interval (`DEFAULT_REAUTH_INTERVAL`), and `"off"` is the named opt-out, so `undefined` no longer means off. A refusal on recheck ends the stream with no terminal frame, so a client's reconnect meets the guard's 403. The devtools routes also gain an exact-origin CORS allowlist answered by middleware ahead of the guard, and a guarded `__diagnostics` route. See [ADR-QD-236](./236-the-devtools-routes-reauthorize-by-default-allow-exact-origins-and-serve-diagnostics.md). The original text above stands as written.
