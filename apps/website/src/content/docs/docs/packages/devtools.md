---
title: "@qadi/devtools"
description: A headless decision timeline for @qadi/core, plus the dock island that renders it — observability tooling, not part of enforcement.
---

`@qadi/devtools` turns Qadi's decisions into something a person reads. Qadi
decides authorization in whichever process holds the policy — a browser, a
server, an edge worker, several replicas at once — and `@qadi/core`'s
`DecisionSink` makes those decisions observable, with `@qadi/http`'s
`/__decisions` making them reachable over the network. This package is the
consumer: tracing spans, port metrics, and decision sinks, assembled into a
timeline and a set of panels.

It is observability tooling. Nothing in it is wired into production
enforcement — a policy's outcome does not depend on whether this package is
installed, imported, or mounted.

Devtools is two calls. On the server, `devtoolsServer` owns the process's decision log, its
port-call collector and the guarded routes that serve them. In the browser, one element or one
function owns the rest: `<QadiDevtools url="/api" />` from
[`@qadi/devtools-ui`](/docs/packages/devtools-ui/), `mountDevtools(element, { url })` on any host, or `devtoolsMount`
from `@qadi/devtools-ui/effect-ui`. This package holds the server call and the headless model the
island reads.

```tsx
import { QadiDevtools } from "@qadi/devtools-ui/react";

export const Dock = () => <QadiDevtools url="/api" />;
```

## The server call: `devtoolsServer`

`devtoolsServer(options)` from `@qadi/devtools/server` returns `{ layer, routes, ingest }`
synchronously. `layer` is the log's `DecisionSink` and the collector's tracer, provided to whatever
evaluates; `routes` are the guarded stream, backlog, permission-registry and diagnostics routes, served
through the host's router; `ingest(record, environment?)` feeds the served log a record another runtime
made. The log and the collector are made once per call and live in the returned value, never in a global.

```typescript
import { NO_REDACTION, permission } from "@qadi/core";
import { devtoolsServer } from "@qadi/devtools/server";

const viewer = permission("devtools", "read");

// Development: all four routes, each guarded by `viewer`.
export const development = devtoolsServer({
  environment: "App",
  redact: NO_REDACTION,
  permission: viewer,
  deployment: "development",
  prefix: "/api",
});

// Production: exactly the routes named, in the same guard. The rest answer 404.
export const production = devtoolsServer({
  environment: "App",
  redact: NO_REDACTION,
  permission: viewer,
  deployment: "production",
  allowInProduction: ["decisions", "diagnostics"],
  prefix: "/api",
});
```

`redact`, `permission` and `deployment` are required, with no default, and `"production"` does not
compile without a non-empty `allowInProduction`: a host writes `NO_REDACTION` to say it redacts nothing,
and names each route it exposes. The list names exposure and never relaxes the guard: a named route still
answers 403 to a reader without the permission. For a caller the types do not bind, the call throws an
`Error` at once, naming the field and never echoing a value. `prefix` is where the routes mount, and the
client's `url`. The router that serves `routes`, and the pairing with `<QadiDevtools url="/api" />`, are
in [`@qadi/devtools-ui`](/docs/packages/devtools-ui/). `@qadi/http` is an optional peer of this package, used only by
`./server`, so a headless consumer never loads it.

## Stability

The presets are the stable surface: `devtoolsServer` and its option and result types
(`DevtoolsServerOptions`, `DevtoolsDeployment`, `DevtoolsServer`) here, and `mountDevtools`,
`QadiDevtools`, `devtoolsMount`, `MountDevtoolsOptions`, `DevtoolsHandle` and `DevtoolsLoad` in
`@qadi/devtools-ui`. Each has an exact-shape type test, so a change to one is a reviewed edit.

Everything else here (the feeds, the dock model, the readings and the per-route constructors in
`@qadi/http`) is public but advanced. Use it to build a shell of your own or to mount one route behind
its own guard; do not reach for it to do what the presets do.


## Three entry points, and the split is the point

```ts
import { emptyTimeline, ingest, sourceFromStream } from "@qadi/devtools";
import { useTimeline } from "@qadi/devtools/react";
import { devtoolsServer } from "@qadi/devtools/server";
```

`@qadi/devtools` is **headless**: decoding, merging, ordering, pairing, and
inspection, with no React anywhere in it. `@qadi/devtools/react` is the hooks
over its feeds and computes nothing of its own. `react` is an optional peer
dependency for exactly that reason — a backend aggregator can consume the model
without pulling in a UI at all. The dock itself is the island in
[`@qadi/devtools-ui`](/docs/packages/devtools-ui/): `mountDevtools(element,
options)` for any host, `QadiDevtools` from `@qadi/devtools-ui/react` for a React
one.

## The model absorbs a hostile feed

Decision records arrive from several processes at once, and none of them
promises order, uniqueness, or completeness: a reconnecting `sourceFromStream`
resumes after the last record it received and loses none, but one whose cursor
the server no longer recognises reads the whole backlog again, so a record may
arrive twice; merging two sources interleaves two
clocks; and a decision's obligation outcome is emitted after `evaluate`
already returned, so the two halves of one story can arrive out of sequence.
`Timeline` absorbs all of that, so everything downstream may assume its
entries are ordered, unique, and joined.

```ts
import * as Effect from "effect/Effect";
import * as Stream from "effect/Stream";
import { makeDecisionLog } from "@qadi/core";
import { emptyTimeline, ingestAll } from "@qadi/devtools";

const program = Effect.gen(function* () {
  // One value per process: `log.layer` goes to the application as its
  // `DecisionSink`, and the log itself is a `Source` devtools reads.
  const log = yield* makeDecisionLog({ environment: "Server", capacity: 512 });

  return yield* Effect.scoped(
    Effect.gen(function* () {
      // One read: the backlog, then the live stream — each record exactly once.
      const { backlog, live } = yield* log.read;
      const next = yield* Stream.runCollect(Stream.take(live, 10));
      return ingestAll(emptyTimeline(), [...backlog, ...next]);
    }),
  );
});
```

A `Source` is one scoped `read` that hands over the past and the future
together, so nothing made between them is lost or repeated. Three shapes cover
it:

| | Answers for the past | Answers for the future |
| - | - | - |
| `sourceFromRecords` | a fixed array | — |
| a `DecisionLog`, passed as is | its backlog | in-process |
| `sourceFromStream` | the server's prelude, when it sends one | across processes, over SSE |

`sourceFromStream` fetches the stream through your `HttpClient` layer and reads it
through `@qadi/core`'s `decodeDecisionStream`, which holds the prelude rules: the frames before
`synced` are the backlog, a `message` before it is live, and no `synced`
within `syncTimeout` leaves the backlog absent. A reader keeps at most
`capacity` live frames (default `DEFAULT_LOG_CAPACITY`, the server's own bound),
so one that falls further behind loses the oldest it has not pulled. The
backlog arrives whole when `synced` arrives within `syncTimeout`; otherwise
there is no backlog, and its frames are bounded with the live ones. A
`capacity` that is not a positive integer throws when the source is built. The server sends the backlog in
cursor order so a reconnect loses nothing; the backlog is still presented in
decision order. Against a server older than 0.12 a reconnect during the backlog
can still lose records, because the order is the server's.

`sourceFromStream` takes the URL from you and builds none. Build it with
`@qadi/http`'s `devtoolsPath` and the prefix your server mounted the routes
under, so the reader follows the server when the prefix changes:

```typescript
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import { sourceFromStream } from "@qadi/devtools";
import { devtoolsPath } from "@qadi/http";

// The server mounted devtoolsRoutes(..., { prefix: "/devtools" }).
export const source = sourceFromStream({
  url: devtoolsPath("decisions", "/devtools"),
  httpClient: FetchHttpClient.layer,
});
```

Its options are `url`, `httpClient` (the host's `HttpClient` layer), `headers`, `syncTimeout`,
`capacity` and `onMalformed`. `headers` is an effect run once per connection attempt, so a
refreshed token is the next attempt's; a token never goes in the URL, which ends up in logs and
history. A same-origin page's session cookie rides fetch's default credentials. A page on another
origin provides `FetchHttpClient.RequestInit` with `credentials: "include"` beside the client
layer, and the server needs `devtoolsCors` with an exact origin.

The read's `connections` carry a `SourceState` per HTTP connection: `Connecting`, `Connected`,
`Disconnected` (a `Status`, a `Transport` failure or an `Ended` body) and `Refused` with its status.
A disconnected source asks again after a jittered backoff and resumes with `Last-Event-ID`; a 408,
429 or 5xx counts as a disconnect. `Refused`, any other status, is terminal: asking again will not
change the answer, so no further request is made. `read.dropped` counts the records the reader lost,
in the server's queue and across a disconnect.

The environment label is stated once, where the log is made; over SSE it
travels inside each frame, so `sourceFromStream` states none. A frame must
be a `{ environment, record }` envelope whose record is wire version 1, the only version
read. A bare
record from a server older than 0.10 is reported as a `Malformed` refusal, and a
record of any other version, or with none, as `UnsupportedVersion`; see
[Upgrading to 0.11](/docs/reference/upgrading/#peers-on-09-or-earlier).

A frame whose record is well-formed but contradicts itself (a decision that says allow beside a trace that says deny, or ids that are not the decision's) is reported as `Inconsistent`: it is neither version skew nor a malformed frame, and the log and the inspector would otherwise have read different copies of one evaluation.

A frame that is not JSON, one that does not decode, or a server that
disconnects each drops one row and reports why (an `onMalformed` callback, a `SourceState`),
rather than taking the panel down — a devtools panel
is what you look at when something is already wrong, so it has to survive a
bad frame.

`onMalformed` receives `@qadi/core`'s `DecodeRefusal`, and `describeDecodeRefusal`
gives its sentence. With no callback the drop is logged, annotated with the
refusal's tag.

## Keeping the Services and Guards panels current

The wiring report, port activity, hydration counts and port calls are pulled,
not pushed, so something has to read them again. That is the dock's job when
handed `diagnostics`; a host hands over what it already owns and runs no Effect
and no timer. Under a `QadiProvider`, `<QadiDevtools url="/api" />` already reads the
provider's gates, questions, invalidate function and diagnostics layer itself
(`useProvidedDevtoolsFeed` in `@qadi/react`), and an explicit prop wins. To add a
collector, `@qadi/react` hands over all of the atom set's half in one call:

```tsx
import { collectPortCalls } from "@qadi/devtools";
import { QadiDevtools } from "@qadi/devtools-ui/react";
import type { AuthSubject } from "@qadi/core";
import { QadiProvider, makeQadiAtoms, useDevtoolsFeed } from "@qadi/react";
import type { QadiLayer } from "@qadi/react";

declare const AppLayer: QadiLayer;
declare const currentUser: AuthSubject;

const atoms = makeQadiAtoms(AppLayer); // once, at module scope
const collector = collectPortCalls({ capacity: 200 });

// Held at module scope: the run restarts when one of these changes identity.
const extras = { collector };

const Dock = () => {
  const feed = useDevtoolsFeed(extras);
  return <QadiDevtools {...feed} />;
};

export const App = () => (
  <QadiProvider atoms={atoms} subject={currentUser}>
    <Dock />
  </QadiProvider>
);
```

`useDevtoolsFeed` returns `gates` (the provider's gate registry), `questions`
(`atoms.asked`), `onInvalidate` and `diagnostics`, and `diagnostics` carries your
`extras` plus the one field the feed owns there: a `layer` that is the provider's
own built services. Because that layer is
the registry's own build, a service that keeps state in its constructor, such as
`decisionCacheLayer`'s cache, is one instance shared by the decisions and the
dock; nothing needs hoisting out of the atom set. Setting `layer` or `questions`
in your extras is still a compile error.

The layer is held while the dock is mounted and released when it unmounts, a
reading keeps its identity while nothing changed, so the dock does not re-render
on every tick, and a layer that fails to build is stated on the Services panel,
with the other reads carrying on. Gates are not sampled: the dock subscribes to
the registry the feed hands it, for as long as the dock is mounted, and pairs each
asked question with the guards asking it at one moment. The questions are the
dock's own `questions` prop beside `gates`, read on their own cadence
(`questionsIntervalMillis`, two seconds by default): one
that throws is stated in the Guards panel without stopping the samples.

While the first sample is pending, the Services and Guards screens say so. If the
sampler fails with an unexpected error it stops: the screens say so with the reason,
keep the last reading and offer **Restart diagnostics**. A hidden-then-shown dock
samples afresh from its first sample, and removing `diagnostics` stops sampling and
clears the reading.

**A host with no `QadiProvider`** (a shell running `makeDiagnosticsFeed`) hands the
dock a layer of its own, and the dock's build of it is its own: a service that
keeps state in its constructor is two instances if the dock and the application
each build the layer. Build the context once and give that one value
to both.

The `reading` prop carries a reading taken elsewhere, such as another process's
report, as `{ wiring, activity, hydration, portCalls, questions }`. Each of the
first four it carries wins over the sampled one and a field it omits falls
through to the sample, so a dock can sample this process's activity and show
another process's wiring. Its `wiring` is a `WiringRead`, so it can state a failed
read as well as a report. Its `questions` are the questions the dock lists, and
win over the dock's `questions` input, which the dock then does not read.
The Questions tab shows the questions whether or not the poll has sampled.

**A host reading the diagnostics itself** takes the same options with
`useDiagnostics`, which returns `{ status, reading }` from the same feed the dock
runs, so a page can show hydration counts and know when sampling stopped:

```tsx
import { useDiagnostics } from "@qadi/devtools/react";

// Held at module scope: the run restarts when one of these changes identity.
const sampling = { intervalMillis: 1_000 };

export const HydrationLine = () => {
  const { status, reading } = useDiagnostics(sampling);
  return (
    <p>
      {status._tag === "Stopped"
        ? `stopped: ${status.reason}`
        : `seeded: ${reading.hydration?.seeded ?? 0}`}
    </p>
  );
};
```

## What it renders

`QadiDevtools` (or `mountDevtools`) is a dock the host mounts explicitly; nothing
in the package runs on import or installs itself. The panels it composes (the decision log,
the inspector, the policy explorer, the role viewer, the Services, Simulator and
Guards panels) are what the dock draws, **not exports**: a host mounts the dock
and hands it a `source`, a `catalogue`, `diagnostics` and `gates`, the registry (usually the feed's, or `atoms.gates`).

What the headless model exports is what a shell crosses: three feeds and the
simulation session, the wiring the dock takes, and the readings of a timeline.

- **Feeds.** `makeTimelineFeed`, `makeDiagnosticsFeed` and `makeGatesFeed` build bare in a
  scope, take their inputs through `configure` and state a stop; `makeSimulationSession` holds the simulator.
  `@qadi/devtools/react` has the React half of each (`useTimeline`,
  `useSimulationSession`, `useDiagnostics`). `useDiagnostics` and the dock
  share one feed. A stop's or a failed read's `reason` (`Stopped`, `WiringRead.Failed`,
  `RegistryRead.Failed`, `AskedRead.Failed`) is a `Cause.pretty` trace, with stack
  frames and checkout paths, for a developer in the host's own process. It must not
  cross a trust boundary: a shell that forwards a feed's readings to a remote
  viewer sends the tag, not the reason.
- **Inspection** (`inspect`, `flattenTree`) — walking a decision's evaluation
  tree, including nodes that never resolved or were truncated; with verdict
  classification (`verdictOf`), pairing, filters and selection.
- **Simulation and what-if** (`makeSimulationSession`) — replaying a decision
  against edited inputs to see what would have changed. The session holds the
  simulator's state headlessly: its `snapshot.plan` says what a sweep will cost
  before it runs, `run("Sweep")` produces the `run.report`, a source that cannot
  be honoured is refused rather than answered from fixtures, a Live run captures
  for `Snapshot`, and a superseded run never lands. `replay(entry)` seeds the
  form from a logged row on every call, even the row last replayed, while
  `seed(entry)` re-run with the same row leaves an edited form alone. The session also holds the
  form: `addChip(field, text)` commits typed text by that field's codec and
  answers with the reason when it is refused, `removeChip(field, index)` removes
  one, and `snapshot.fields` is the form's reading, field by field (the subject
  card's attribute row is captioned "subject attributes", the name a replay's
  "yours to supply" list gives it). The sweep drops each element of every field
  the form edits, signatures included, and answers a denied `hasSignature` with
  the signature its node names; a `hasCustom` requirement is named as one it
  cannot remedy. The sweep, the capture and the replay it is made of are
  package-private.
- **Wiring and hydration reports** (`wiringReport`, `portActivity`,
  `hydrationActivity`) — which ports are in use, and the counters `@qadi/react`
  writes and this package reads, covering drops, mismatches, and rechecks between
  a server render and its client. Which mounted `Can`/`Cannot` gates are asking
  what is the dock's Questions panel, which the host hands `gates`, the
  registry (usually the feed's, or `atoms.gates`).

`environment` is a plain `string` on every record, not a closed union, because
nothing here branches on it — it is a label a reader sees, and an unfamiliar
value degrades to an unfamiliar badge rather than to a wrong reading.

See [behavior 27](https://github.com/leaderiop/qadi/blob/main/spec/behaviors/27-devtools-timeline.md)
and [`spec/devtools-spec/`](https://github.com/leaderiop/qadi/tree/main/spec/devtools-spec)
for the full design.
