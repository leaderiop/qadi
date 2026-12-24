# @qadi/devtools

Devtools for [`@qadi/core`](../core): the headless dock model (the decision
timeline, the feeds and the readings a dock paints) and the React hooks over its
feeds.

Devtools is two calls. On the server, `devtoolsServer` owns the process's decision log, its
port-call collector and the guarded routes that serve them. In the browser, one element or one
function owns the rest: `<QadiDevtools url="/api" />` from
[`@qadi/devtools-ui`](../devtools-ui), `mountDevtools(element, { url })` on any host, or `devtoolsMount`
from `@qadi/devtools-ui/effect-ui`. This package holds the server call and the headless model the
island reads.

Qadi decides authorization in whichever process holds the policy — a browser, a
server, an edge worker, or several replicas at once. `@qadi/core`'s
`DecisionSink` makes those decisions observable and `@qadi/http`'s
`/__decisions` makes them reachable. This package is what turns them into
something a person reads.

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
in [`@qadi/devtools-ui`](../devtools-ui). `@qadi/http` is an optional peer of this package, used only by
`./server`, so a headless consumer never loads it.

### The remedies grant

A remedy is a recipe for gaining access, so the dock shows one only to a viewer the server says may see it.
That is a second permission, on a fifth route: give `devtoolsServer` a `remedies` option and it mounts
`/__remedies`, which answers an exact `204` (no body, `cache-control: private, no-store`, `vary: Cookie`) to a
holder of that permission and `403` to everyone else. Without the option there is no such route, and the dock
shows no remedy at all: not a disabled button, no section, no text.

The read permission never grants remedies, and the remedies permission is a grant on top of reading, not a way
to read: the route's default policy requires **both**, the read policy and the remedies permission, so that a
viewer who may not read the decisions is never told they may see how to change them. A `policy` of your own
replaces that default; the example gives one only to label it.

The remedies permission does not hide the policy: every record a read viewer receives carries its policy (a sink's redaction never touches the policy body), and Why not's branches and the Simulator read it. To keep a policy's structure from a viewer, do not grant them the read permission.

```typescript
import { NO_REDACTION, allOf, hasPermission, labeled, permission } from "@qadi/core";
import { devtoolsServer } from "@qadi/devtools/server";

const viewer = permission("devtools", "read");
const verifier = permission("devtools", "remedies");

export const server = devtoolsServer({
  environment: "App",
  redact: NO_REDACTION,
  permission: viewer,
  deployment: "development",
  prefix: "/api",
  // `/api/__remedies` answers 204 only to a viewer who holds both permissions.
  remedies: {
    permission: verifier,
    policy: labeled("may verify fixes for denials", allOf([hasPermission(viewer), hasPermission(verifier)])),
  },
});
```

In production the route is mounted only when `allowInProduction` names `"remedies"` as well, and naming it
without the `remedies` option throws at the call. The client side is a probe: `fetchGrant` makes the one
request the diagnostics read makes, with the host's headers, and answers `Granted` only for an exact `204`.
Every other answer (a `200` that is some other server's page, a `403`, a `404`, a redirect, a network failure)
is `NotGranted`, and it never fails. One concept serves every route that grants a capability: the dock model reads
a `Grants` row, one `Grant` per `DevtoolsCapability` (`"remedies"`, `"whoCan"` and `"whyNot"`), from its `grants` input, and an
absent input reads `NotGranted` for each. The island probes every capability once per poll.

```typescript
import * as Effect from "effect/Effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import { Grant, fetchGrant } from "@qadi/devtools";

export const mayShowRemedies = fetchGrant("remedies", {
  url: "/api/__remedies",
  httpClient: FetchHttpClient.layer,
  headers: Effect.succeed({ authorization: "Bearer token" }),
}).pipe(Effect.map(Grant.$is("Granted")));
```

### The who-can grant

Who-can lists the subjects a policy admits, which is an enumeration oracle, so it has its own permission and is never granted by the read
permission. `devtoolsServer` takes `whoCan?: { permission, policy? }` and mounts `GET /__who-can`, an exact empty `204` to a viewer holding
both the read permission and the who-can permission (the policy you give replaces that default) and the guard's `403` to everyone else. The
route answers no subjects and computes nothing: who-can is the dock's, over candidates the dock holds. In production it is mounted only when
`allowInProduction` names `"whoCan"` as well, and naming it without the option throws when the preset is built. The who-can permission (and the remedies one) must differ from the read permission: equal permissions throw `@qadi/http`'s `DevtoolsPermissionShared` when the preset is built, because every viewer who may read would otherwise hold the grant. The client side is the same
`fetchGrant`, with `"whoCan"`.

```typescript
import { NO_REDACTION, allOf, hasPermission, labeled, permission } from "@qadi/core";
import { devtoolsServer } from "@qadi/devtools/server";

const viewer = permission("devtools", "read");
const explorer = permission("devtools", "who-can");

export const server = devtoolsServer({
  environment: "App",
  redact: NO_REDACTION,
  permission: viewer,
  deployment: "production",
  allowInProduction: ["decisions", "diagnostics", "whoCan"],
  prefix: "/api",
  whoCan: {
    permission: explorer,
    policy: labeled("may ask who can", allOf([hasPermission(viewer), hasPermission(explorer)])),
  },
});
```

### The why-not grant

Why-not says how a denied question could be allowed, which shows what a policy requires, so an agent gets it only behind a
grant of its own. `devtoolsServer` takes `whyNot?: { permission, policy? }` and mounts `GET /__why-not`, the same exact empty
`204` to a viewer holding both the read permission and the why-not permission, and the guard's `403` to everyone else; in
production only when `allowInProduction` names `"whyNot"` as well. `DevtoolsCapability` is `"remedies" | "whoCan" | "whyNot"`,
so a `Grants` row has three members and the island probes three routes per poll. The dock itself shows why-not to every reader
as before; the grant is read by `qadi mcp`'s `explain` tool, which answers the section `NotGranted` without it.

```typescript
import { NO_REDACTION, allOf, hasPermission, labeled, permission } from "@qadi/core";
import { devtoolsServer } from "@qadi/devtools/server";

const viewer = permission("devtools", "read");
const explainer = permission("devtools", "why-not");

export const server = devtoolsServer({
  environment: "App",
  redact: NO_REDACTION,
  permission: viewer,
  deployment: "production",
  allowInProduction: ["decisions", "backlog", "diagnostics", "whyNot"],
  prefix: "/api",
  whyNot: {
    permission: explainer,
    policy: labeled("may ask why not", allOf([hasPermission(viewer), hasPermission(explainer)])),
  },
});
```

### The deployment the diagnostics route declares

A server built by `devtoolsServer` now writes its `deployment` (`"development"` or `"production"`) onto every diagnostics
answer, and a reading no preset built writes no key (`makeDiagnosticsRead` takes it as `deployment`). `fetchDiagnostics`
answers it beside the reading (a `RemoteDiagnostics` of `_tag: "Read"` carries `reading` and `deployment`) as a `Deployment`: `Development`,
`Production` or `Undeclared` when the key is absent. It is read from the server's own answer and from nothing else, never from
the address the request went to, because a production server reached over a loopback tunnel is still a production server; it
is what `qadi mcp --dev-writes` decides from. The diagnostics wire is decoded strictly, so a client of an earlier release
refuses an answer that carries the key: upgrade the server and its clients together.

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

`@qadi/devtools` is **headless**: decoding, merging, ordering, pairing and
inspection, with no React anywhere in it. `@qadi/devtools/react` is the hooks over
its feeds and computes nothing. A backend aggregator can consume the first without
pulling in a UI, and `react` is an optional peer dependency for exactly that
reason. The dock is `@qadi/devtools-ui`'s island: `mountDevtools(element, options)`
for any host, and `<QadiDevtools />` from `@qadi/devtools-ui/react` for a React one.

What each exports is what a shell crosses, not everything the modules declare.
The root has the three feeds a shell builds bare in a scope (`makeTimelineFeed`,
`makeDiagnosticsFeed`, `makeGatesFeed`), each taking its inputs only through its
`configure`, the simulation session
(`makeSimulationSession`), the wiring the dock takes, the timeline readings
(`verdictOf`, `pairedEntries`, `inspect`, `applyFilters`, `selectionOf`) and the types
those name. The React entry has the hooks over the feeds
(`useTimeline`, `useSimulationSession`, `useDiagnostics`). The feeds' engines, the
dock's panels and a screen's mechanics are package-private.

`useDiagnostics` returns `{ status, reading }` from the same feed the dock runs. The
dock's Services and Guards screens state when sampling is starting or has stopped, and
offer a restart.

## The model absorbs a hostile feed

Records arrive from several processes at once, and none of them promises order,
uniqueness or completeness. A reconnecting source resumes with `Last-Event-ID`,
but a server that no longer knows the cursor sends its backlog again, so the same record can arrive twice; a merge interleaves two clocks, so
records arrive out of order; and a decision's obligation outcome is emitted
after `evaluate` returned, so the two halves of one story can arrive backwards.

`Timeline` absorbs all of it, and everything downstream may assume entries are
ordered, unique and joined.

```ts
import * as Effect from "effect/Effect";
import * as Stream from "effect/Stream";
import { makeDecisionLog } from "@qadi/core";
import { emptyTimeline, ingestAll } from "@qadi/devtools";

const program = Effect.gen(function* () {
  // One value per process: `log.layer` goes to the application as its
  // `DecisionSink`, and the log itself is a `Source` the devtools reads.
  const log = yield* makeDecisionLog({ environment: "Server", capacity: 512 });

  return yield* Effect.scoped(
    Effect.gen(function* () {
      // One read: the backlog, then the live stream — each record exactly once.
      const { backlog, live } = yield* log.read;
      return ingestAll(emptyTimeline(), [...backlog, ...(yield* Stream.runCollect(Stream.take(live, 10)))]);
    }),
  );
});
```

### Three sources

| | Answers for the past | Answers for the future |
| - | - | - |
| `sourceFromRecords` | ✅ a fixed array | — |
| a `DecisionLog` (passed as is) | ✅ its backlog | ✅ in-process |
| `sourceFromStream` | ✅ the server's prelude, when it sends one | ✅ across processes, over SSE |

A `Source` is one scoped `read` returning both halves together, so nothing made
between the backlog and the live stream is lost or repeated. `backlog` is
**optional rather than empty by default**, and the distinction carries meaning:
absent is "this source cannot answer for the past" (a server older than the
prelude), while an empty array is "it can, and there is nothing". A reader says
"no history available" for the first and "no decisions yet" for the second.

A reader keeps at most `capacity` live frames (default `DEFAULT_LOG_CAPACITY`,
the server's own bound). One that falls further behind loses the oldest it has
not pulled. The backlog arrives whole when `synced` arrives within
`syncTimeout`; otherwise there is no backlog, and its frames are bounded with
the live ones. A `capacity` that is not a positive integer throws when the
source is built.

The environment label is stated once, where the log is made. Over SSE it
travels inside each frame, so `sourceFromStream` states none.

### The HTTP source

`sourceFromStream` fetches the stream through the `HttpClient` layer you give it
(`FetchHttpClient.layer` in a browser) and reads the body as Server-Sent Events. It
names no transport global, so it runs wherever a client does, a CLI included.

| Option | Meaning |
| - | - |
| `url` | The stream's URL, requested exactly as given. Build it with `@qadi/http`'s `devtoolsPath`. |
| `httpClient` | The host's `HttpClient` layer. |
| `headers` | An effect run once per connection attempt, so a refreshed token is the next attempt's. Absent sends only `accept`. |
| `credentials` | `"include"` sends the session cookie to a stream on another origin (the server then needs `devtoolsCors` with `credentials: true` and an exact origin). Absent leaves the fetch default, same origin only, and any `FetchHttpClient.RequestInit` in the reader's context. |
| `syncTimeout` | How long to wait for the prelude. Defaults to two seconds. |
| `capacity` | Live frames a reader may fall behind by. Defaults to `DEFAULT_LOG_CAPACITY`. |
| `onMalformed` | A frame that does not decode, with core's `DecodeRefusal`. Replaces the default log. |

**A token never goes in the URL.** Send it in `headers`; a URL ends up in logs,
history and referrers. A same-origin dock's session cookie rides fetch's default credentials, and a dock on
another origin passes `credentials: "include"` (the server then needs `devtoolsCors` with
`credentials: true` and an exact origin).

The read's `connections` carry one `SourceState` per HTTP connection: `Connecting`,
`Connected`, `Disconnected` with its cause (a `Status`, a `Transport` failure or an
`Ended` body) and `Refused` with its status. A `Disconnected` source is asked
again after a jittered backoff, resuming with `Last-Event-ID`; a 408, 429 or 5xx is
treated that way too. `Refused` (any other status, a 401 or 403 among them) is
terminal: asking again will not change the answer, so no further request is made.
`read.dropped` counts what the reader lost, in the server's queue and across a
disconnect, so a gap is a number rather than a silent omission.

### Nothing here can take down the panel

A frame that is not JSON, a frame that does not decode, a server that goes
away — each drops one row and reports why. A devtools panel is what you are
looking at when something is already wrong, so a panel that dies on a bad frame
fails exactly when it is needed.

```typescript
import { describeDecodeRefusal } from "@qadi/core";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import { sourceFromStream } from "@qadi/devtools";

export const source = sourceFromStream({
  url: "/__decisions",
  httpClient: FetchHttpClient.layer,
  // `refusal` is @qadi/core's `DecodeRefusal`, as decoded; match its `_tag`.
  onMalformed: (frame, refusal) => {
    // NotJson            — a broken transport: a proxy truncated or injected.
    // TooDeep            — nested past the decode bound: an older or foreign
    //                      sender, since a current one refuses to emit it.
    // Malformed          — a wire disagreement: the far side disagrees about
    //                      the wire form, including a bare record from a server
    //                      older than 0.10.
    // UnsupportedVersion — a newer server, or a sender with no version:
    //                      upgrade this panel.
    // Inconsistent       — a record that contradicts itself: its decision is
    //                      not its own trace's, or its ids are not its
    //                      record's. Not skew: a hand-built record or tampering.
    console.warn(describeDecodeRefusal(refusal), frame);
  },
});
```

Nothing in this package decides CORS. A browser reading a separate API origin is
a deployment's call, and inventing one here would be the wrong place for it.

## Keeping the Services and Guards panels current

The wiring report, port activity, hydration counts and port calls are pulled, so
something has to read them again. Hand the dock what you already own and it does
the sampling:

```ts
import { QadiDevtools } from "@qadi/devtools-ui/react";

// <QadiDevtools diagnostics={{ layer: appLayer, collector }} questions={atoms.asked} />
```

The layer is built once while the dock is mounted and released when it
unmounts, a reading keeps its identity while it is unchanged, and a layer that
fails to build is stated on the Services panel rather than leaving it blank.
The questions are the dock's own prop, beside `gates`, read on their own cadence,
`questionsIntervalMillis` (two seconds by default), not the sampling's
`diagnostics.intervalMillis`: one that throws is stated in the Guards panel while
the sampling carries on.
Hold the fields at module scope: the run restarts when one of them changes
identity. A shell without React builds the feed the dock runs, and the feed states
a stop, as the next section shows.

Under a `QadiProvider`, `<QadiDevtools url="/api" />` already reads the provider's gates, questions,
invalidate function and diagnostics layer (`useProvidedDevtoolsFeed` in `@qadi/react`), and an explicit
prop wins. To add a collector, `@qadi/react` hands you the rest in one call:
`<QadiDevtools {...useDevtoolsFeed({ collector })} />` supplies `gates` (the
registry the dock subscribes to), `questions`, `onInvalidate` and a `diagnostics`
whose layer is the provider's own build, so the dock reads the cache your decisions filled and nothing needs hoisting.

**Without a provider, the dock's build of your layer is its own build.** A
service that keeps state in its constructor, such as `decisionCacheLayer`'s
cache, is two instances if the dock and your application each build the layer,
and the dock reports its own. Build the context once and give
that one value to both (the shared-context rule is in BEH-QD-323). The
`reading` prop carries a reading taken elsewhere (another process's report, a
fixture) as `{ wiring, activity, hydration, portCalls, questions }`: each of the
first four it carries wins over the sampled one, and a field it omits falls
through to the sample. Its `wiring` is a `WiringRead`, so it can state a failed
read as well as a report. Its `questions` are the questions the dock lists, and
win over the dock's `questions` input, which the dock then does not read.

## Without React: the feeds

A shell of your own builds the three feeds in a scope. Closing the scope ends every
read, and a read that stops is stated in its feed's status instead of leaving a dead
fiber. A `subscribe` listener is yours, and one that throws does not stop the others:
every listener is called, and then what they threw is rethrown out of whatever published
(`configure`, `restart`, a read or tick, or the host registry's own notification), one
value as itself and several as one `AggregateError`. A status that announces work
(`Reading`, `Starting`) is published and the work starts whatever a listener throws on
it, so a throw leaves no read, poll or run unstarted, and it is rethrown once the work
has started. A throw a listener makes on a record the timeline read hands over, or on a
sample the diagnostics poll hands over, ends that read or poll, and its status says
`Stopped`. A questions cadence tick that throws ends the cadence too, because that is
the run's own failure. The store a host holds as `timeline` is the feed's one store for
its whole life, and a capacity other than the one it holds is that store's `resize`, so
a subscription on it survives a capacity change. A `configure` with a new `capacity`
publishes the emptied timeline and then starts the read that refills it, from the same
`source` or a new one. A throw from a timeline listener on that publish and a throw from
a status listener on the `Reading` the read publishes stop nothing: the read starts, and
both are rethrown once it has, as one `AggregateError` with the timeline's first. When
several listeners of one store throw in one notification they are one `AggregateError`,
and a feed's or the dock's `configure` keeps it whole as its step's throw, nested and
never flattened.

```typescript
import * as Effect from "effect/Effect";
import * as Match from "effect/Match";
import { makeDecisionLog } from "@qadi/core";
import type { GateRegistry } from "@qadi/core";
import {
  makeDiagnosticsFeed,
  makeGatesFeed,
  makeTimelineFeed,
  type AskedQuestionLike,
  type DiagnosticsStatus,
  type TimelineStatus,
} from "@qadi/devtools";

// A stop is a state of the feed, not a silent dead fiber: say it.
const timelineLine: (status: TimelineStatus) => string = Match.type<TimelineStatus>().pipe(
  Match.tagsExhaustive({
    Reading: () => "timeline: reading",
    Stopped: ({ reason }) => `timeline: stopped (${reason})`,
  }),
);

const diagnosticsLine: (status: DiagnosticsStatus) => string = Match.type<DiagnosticsStatus>().pipe(
  Match.tagsExhaustive({
    Off: () => "diagnostics: off",
    Starting: () => "diagnostics: starting",
    Live: () => "diagnostics: live",
    Stopped: ({ reason, sampled }) =>
      `diagnostics: stopped${sampled ? "" : " before its first sample"} (${reason})`,
  }),
);

export interface HostInputs {
  readonly gates?: GateRegistry | undefined;
  readonly questions?: (() => ReadonlyArray<AskedQuestionLike>) | undefined;
}

/** Builds the three feeds in the caller's scope; closing it ends every read. */
export const watch = Effect.fn("example.watch")(function* (report: (line: string) => void, host: HostInputs) {
  const log = yield* makeDecisionLog({ environment: "Server", capacity: 512 });
  const timeline = yield* makeTimelineFeed();
  timeline.configure({ source: log });
  const diagnostics = yield* makeDiagnosticsFeed();
  diagnostics.configure({ intervalMillis: 1_000 });
  const gates = yield* makeGatesFeed();
  gates.configure(host);

  // A feed can already be Live or Stopped when its build returns, so say where it is once, then every change.
  const follow = (subscribe: (listener: () => void) => () => void, line: () => string) => {
    report(line());
    subscribe(() => report(line()));
  };
  follow(timeline.timeline.subscribe, () => `${timeline.timeline.getSnapshot().entries.length} entries`);
  follow(timeline.status.subscribe, () => timelineLine(timeline.status.getSnapshot()));
  follow(diagnostics.subscribe, () => diagnosticsLine(diagnostics.getSnapshot().status));
  follow(gates.subscribe, () => {
    const { registry, asked } = gates.getSnapshot();
    return `gates: ${registry._tag}, questions: ${asked._tag}`;
  });

  return { log, timeline, diagnostics, gates };
});

/** Runs until interrupted; interrupting it closes the scope, which is never reported as a stop. */
export const run = (report: (line: string) => void, host: HostInputs = {}) =>
  Effect.scoped(Effect.andThen(watch(report, host), Effect.never));
```

Read `getSnapshot()` once after subscribing, as `follow` does: a feed can already
be `Live` or `Stopped` when its build returns, and a subscription hears only what
changes after it.

`log.layer` is the application's sink, the `DecisionSink` for the code that
evaluates. `timeline.status.restart()` and `diagnostics.restart()` restart a stopped
feed. A host configures a feed before it subscribes, since a reader subscribed first
hears that `configure`'s publishes, and a `configure` in which no input moved does
nothing: it publishes nothing, restarts nothing and reads no host code, and a failed
watch of the gate registry is the one thing any `configure` retries. `configure`
replaces the whole input set: `TimelineFeed.configure` reads an
omitted input as `undefined`, and `diagnostics.configure(undefined)` ends the poll
and resets it to `Off`. An omitted `capacity` is `DEFAULT_TIMELINE_CAPACITY`, one bound
with it, so moving between them keeps the timeline and reads nothing again. A
capacity the timeline refuses throws before anything moves, in the feed's
`configure` and in the dock's: the inputs, the timeline and the read are as they
were, and the dock applies a capacity whole or not at all. A shell lays a reading of its own over the feed's with
`mergeReading`, the dock's `reading` rule.

A stop's or a failed read's `reason` (`Stopped`, `WiringRead.Failed`,
`RegistryRead.Failed`, `AskedRead.Failed`) is a `Cause.pretty` trace, with stack
frames and checkout paths, for a developer in the host's own process. It must not
cross a trust boundary: a shell that forwards a feed's readings to a remote viewer
sends the tag, not the reason.

## Explaining a decision

Four pure models answer what a person asks of a recorded decision: why was it denied, what happened inside it,
what changed since, and what exactly was recorded. Each is a function of a `TimelineEntry` (and, for the trace,
the port-call log), each answers a closed union you match with `$match`, and each has its sentences beside it
(`whyNotText`, `traceText`, `timelineDiffText`, `erasedText`), so the dock, a script and a report print the same
words. The dock's own words, which no decision, trace or diff states, are `dockText`: the Changes cards and button
labels, the mark and compare labels and reasons, the Raw JSON lead and copy results, the page pause's labels and
sentences, and the trace columns. None of them computes a verdict: every verdict and every re-run comes from `@qadi/core`'s `evaluate`,
through the sealed simulation environment, so nothing here can write a decision, a row or a cache entry.

### Why not: `whyNot`

`whyNot(entry)` lists every alternative that could have allowed a denied decision, closest first. A branch is an
`Any` part or a `Permit` row of a table; a deny row that matched, a negation that held and a deny row whose
condition could not be established are **blockers** (a deny row only where it can win over a permit row), which no edit satisfies. A branch the trace did not fully
measure is listed after the measured ones and says how many of its requirements were never asked. An allow, a
failure, a withheld record and an orphan answer `NotADenial`, and a denial whose trace was cut below its root
answers `Undisclosed`. Each branch says what holds it (`blockedBy`, empty when it is open), judged by each table's own
combining. While a branch is open the summary leads with it and says how many more are blocked; only when every branch is
held does it name a blocker, and then it states no distance. An open branch is open as things stand: a deny row that was
asked and did not match counts as out of the way, though meeting a requirement it shares with the branch would make it
match, and only a run of the remedy tells.

```typescript
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import {
  Decided,
  DecisionRecord,
  EvaluationServicesNone,
  StoredRecord,
  allOf,
  anyOf,
  currentSubjectLayer,
  eq,
  evaluate,
  fromRoles,
  hasAttribute,
  hasRole,
  literal,
  makeSubjectId,
  role,
} from "@qadi/core";
import { emptyTimeline, ingestAll, whyNot, whyNotText } from "@qadi/devtools";

// Admin, or an editor of the news desk: alice is a viewer in sales, so both parts deny.
const policy = anyOf([
  hasRole("admin"),
  allOf([hasRole("editor"), hasAttribute("dept", eq(literal("news")))]),
]);
const alice = fromRoles({
  id: "alice",
  roles: [role({ name: "viewer", permissions: [] })],
  attributes: { dept: "sales" },
});

export const explainDenial = Effect.gen(function* () {
  const decision = yield* evaluate(policy).pipe(
    Effect.provide(Layer.mergeAll(currentSubjectLayer(alice), EvaluationServicesNone)),
  );
  const record = new StoredRecord({
    environment: "Server",
    record: new DecisionRecord({
      evaluationId: decision.evaluationId,
      at: 1_000,
      subjectId: makeSubjectId("alice"),
      policy,
      outcome: new Decided({ decision }),
    }),
  });
  const [entry] = ingestAll(emptyTimeline(), [record]).entries;
  const reading = entry === undefined ? undefined : whyNot(entry);
  // The summary first, then one line per branch: the admin branch is measured (one requirement away), and the
  // editor branch stopped at its role, so it says what the trace never asked.
  return reading?._tag === "Denied"
    ? [whyNotText.summary(reading), ...reading.branches.map(whyNotText.branchLine)]
    : [];
});
```

The list holds at most fifty branches and says how many it left out (`omitted`, worded by
`whyNotText.omitted`), never truncating silently.

A branch the trace never measured can be measured on request, and the dock does it with one session
over the selected row: the dock model's `whyNot` store, a `WhyNotSession`. `evaluateAll` runs each never-asked
part of the denial through `simulate`, one run at a time, against the Simulator's source, after stating how many
evaluations it makes and whether they reach your stores. `verifyRemedies` builds the edits that would make the
denial allow and re-evaluates each, under whichever source the Simulator reads: a live or captured source is asked
everything but the relationship, event or signature the remedy adds. A remedy reads `VerifiedAllow` or
`DoesNotSuffice` only when nothing outside the form could turn its answer; otherwise it is `RestsOnUnsupplied`, and a
run that failed is `CouldNotVerify`. Verification starts only when the remedies grant reads `Granted` (see "The remedies grant"), and
without it the state states no remedy plan. Both runs first replay the whole policy with the same input and
refuse, naming the fields a record cannot seed, when the replay does not reproduce the recorded decision.
`NotCalibrated.difference` then says more than the two verdicts: `Differs` names the first node that differs where the
verdicts are the same, and `NotCompared` says a redacted record was not compared.

A record names its subject by id only, so a part that reads roles, permissions, attributes, relationships, history
or signatures that nobody supplied is counted neither way. It stays not measured, `Evaluated.unsupplied` lists it
with the fields it needs, and `whyNotText.notSupplied` words it; supply them in the Simulator and it is evaluated.
A live or snapshot source answers the ports' questions itself, but not what the subject carries: its roles,
permissions and attributes are still yours to list, an empty list included. A field whose last value you removed
reads `none`, which is an answer; open the record in the Simulator again to take it back.

A remedy that is not certain says why. `fields` names what you could still supply. `beyond` names what no field holds:

- `RoleGrants`: "with role X" adds the role's name only, and your application's role may also grant permissions and
  inherit other roles.
- `DerivedRelationships`: your store may derive further relationships from the one added.
- `PredicateInputs`: a custom predicate runs your own code, which may read what is not in the form.

One limit is not named on any line: a store of your own that computes an answer from the roles its subject holds is
asked as it stands, and a field you list is taken as complete.

```typescript
import { WhyNotState, whyNotText } from "@qadi/devtools";
import type { WhyNotSession } from "@qadi/devtools";

/** What a shell shows under the selected denial, from the store the dock model holds as `whyNot`. */
export const status = (session: WhyNotSession): string =>
  WhyNotState.$match({
    NoDenial: () => "Select a denied decision.",
    Ready: ({ evaluateAll }) =>
      "refused" in evaluateAll ? whyNotText.runRefused(evaluateAll.refused) : whyNotText.evaluateAllPlan(evaluateAll),
    Running: ({ done, total }) => `${done} of ${total} evaluations finished`,
  })(session.getSnapshot());
```

### The trace: `traceView` and `sequenceOf`

`traceView(entry, log)` reads one record's evaluation as a value: `Timed` (the evaluate bar and each port call as an
offset from the record's own start, with its duration, outcome and attempts), `NotRetained` (a cache hit, a
coalesced waiter, an evicted record or no collector: the reason, never an empty list) or `NoEvaluation` (an
orphan). Every number is milliseconds on the clock of the process that collected it, so a remote record's calls are
never compared with the page's clock. `sequenceOf` projects the same `Timed` value into lanes and ordered
messages, with the same numbers, for a sequence diagram. The log is the port-call collector's `snapshot`, and
`devtoolsServer` owns one for you.

```typescript
import * as Effect from "effect/Effect";
import { TraceView, collectPortCalls, sequenceOf, traceText, traceView } from "@qadi/devtools";
import type { TimelineEntry } from "@qadi/devtools";

export const collector = collectPortCalls();

export const traceLines = (entry: TimelineEntry) =>
  Effect.gen(function* () {
    const view = traceView(entry, yield* collector.snapshot);
    return TraceView.$match({
      Timed: (timed) => [traceText.summary(timed), ...sequenceOf(timed).messages.map(traceText.message)],
      NotRetained: ({ reason }) => [traceText.notRetained(reason)],
      NoEvaluation: () => [traceText.noEvaluation()],
    })(view);
  });
```

To make a trace's numbers exact in a test, `@qadi/core`'s `PortReply.after(duration, reply)` scripts a port that
answers (or fails) after a stated time, so under `TestClock` every offset and duration is a number you can assert.

### What changed: `timelineDiff`

`timelineDiff(timeline, a, b, dropped)` compares two marked log points, given as `entryKey`s, and lists every
question whose decision changed between them: the verdict (`Allow`, `Deny`, `Error` and `Withheld` being four, so a
failure against a denial is a change), or an allow whose visible fields or obligations differ. A question is
keyed by environment, subject, policy name, action and resource, so a redeploy that changes the policy under one
name is the case the diff exists to find; a record whose resource id was erased cannot be keyed, and is counted,
never matched to another. The value states its own scope (questions first asked after the earlier point, unkeyable
records, what the log dropped between the points, which you pass in) and answers `SamePoint` or `PointEvicted`
rather than an empty diff when no comparison could be made.

```typescript
import { DropTotal, TimelineDiff, timelineDiff, timelineDiffText } from "@qadi/devtools";
import type { Timeline } from "@qadi/devtools";

/** The lines a report prints for two marked entries of a timeline (`entryKey` names an entry). */
export const whatChanged = (timeline: Timeline, a: string, b: string): ReadonlyArray<string> =>
  TimelineDiff.$match({
    Diff: (diff) => [timelineDiffText.summary(diff), ...diff.changed.map((changed) => timelineDiffText.question(changed))],
    SamePoint: () => [timelineDiffText.samePoint().title],
    PointEvicted: ({ point }) => [timelineDiffText.pointEvicted(point).title],
  })(timelineDiff(timeline, a, b, DropTotal.Exact({ count: 0 })));
```

### What was recorded: `rawRecordJson`

`rawRecordJson(entry)` is `encodeSinkRecordString` of the record the sink received, and nothing else: byte for byte
what a capturing sink with the same redaction captured, so the copied text is a record you can paste into a bug
report. It takes a `TimelineEntry` and cannot be given a `Question` or a simulation outcome (a type pin refuses it).
When the encoder refuses, the answer is `NotEncodable` with the refusal's tag and nothing of the record.
`erasedText(erased)` says what the record's redaction took out as one sentence (and nothing for a record that
lost nothing), distinct from `erasedInputOf`, which says only what changes a replay's input.

```typescript
import { RawRecordJson, rawRecordJson } from "@qadi/devtools";
import type { TimelineEntry } from "@qadi/devtools";

export const copyable = (entry: TimelineEntry): string =>
  RawRecordJson.$match({
    Encoded: ({ text }) => text,
    NotEncodable: ({ reason }) => `This record cannot be encoded: ${reason}.`,
  })(rawRecordJson(entry));
```

## Policy work

A person who writes a policy asks five more things of the dock: which checks do I keep, can I take one with me as a test, what would
this draft newly allow, how would it have answered what already happened, and what has this session never exercised. Each is a model
here, a function or a store of the dock model, with its sentences beside it (`pinsText`, `exportTestText`, `policyDiffText`,
`impactReplayText`, `coverageText`). None of them computes a verdict: every answer is `@qadi/core`'s `evaluate`, through `simulate`
under `Fixtures`, so a pin, an export, a diff or a replay reaches none of your ports, sinks or caches.

### Pins: `decodeStoredPins`, `encodeStoredPins` and `PinSession`

A `Pin` is a question the Simulator could run, with where it came from. It holds the question as data (subject, action, resource, fixtures),
the policy as a name and the hash it was pinned at when your catalogue declares it (so a pin runs against the current revision of its name)
or as an inline body otherwise, an optional `Allow` or `Deny` expectation and nothing the dock answered: a pin made from a `Live` or
`Snapshot` run keeps the form's fixtures, not the captured answers. The dock model's `pins` store is a `PinSession`; its commands
(`pinSimulator`, `pinEntry`, `pinGate`, `expect`, `rename`, `update`) answer a closed result, `Pinned`, `Full`, `NotJson` or `TooLong` (`unpin` removes
one), and the list holds at most 200 pins (`Full` states the bound, and no pin is dropped to make room).

The island keeps the list under one key, as the envelope `{ v: 1, pins }`. `decodeStoredPins` is the only reader of it: it never throws, it reads
through core's `untrustedDecoder`, and it answers `Empty`, `Stored`, `Unreadable` or `Unavailable`. A value it cannot read, a newer build's
envelope included, is never written over until the viewer chooses "Clear stored pins". A pin's id is an integer from 1 to 2^52, and a list that
holds one id twice is refused whole, so the session never loads a list it cannot address. A host that keeps pins elsewhere hands the dock model
a `pinStorage` of the same shape. Its `changed(listener)` is how the store tells the session that the page's value moved under it, and is
required: a store whose value only this session writes returns a function that does nothing. When it fires the session reads the store again
and adopts a list that decodes (a pin that came back as it held it keeps its badge), so two tabs of one origin converge on the list and neither
writes over one it has not seen. A write made before the other tab's event arrives can still lose to it: the event is asynchronous, and the
window is stated and not closed.

```typescript
import { hasRole } from "@qadi/core";
import { decodeStoredPins, encodeStoredPins } from "@qadi/devtools";
import type { Pin } from "@qadi/devtools";

const pin: Pin = {
  id: 1,
  label: "alice · edit · doc-1",
  policy: { _tag: "Inline", policy: hasRole("editor") },
  input: { subject: { id: "alice", roles: ["editor"] }, action: "edit", resource: { id: "doc-1" } },
  expectation: "Allow",
  origin: { _tag: "Simulator" },
};

// The text the island stores, and what reading it back gives: the same pin.
export const stored = encodeStoredPins([pin]);
export const read = decodeStoredPins(stored);

// A newer build's envelope is refused by name, never read as malformed and never overwritten.
export const newer = decodeStoredPins('{"v":2,"pins":[]}');
export const refusal = newer._tag === "Unreadable" ? newer.reason._tag : "readable";
```

### Export as a test: `exportTest`

`exportTest(source, options?)` writes a question as an `@effect/vitest` file in this repository's own style: the policy through
`fromJsonValue`, or by name from your module when you pass a `catalog` (`{ module, exportName }`), the fixtures as core's fixture builders
(`attributeResolverFromRecord` and its kind) over the question's rows and every other port its fail-closed default, a recorded port failure as
that port's `scriptedPort` double, every value a literal. The source is a closed `ExportSource` (`Decision`, `Pin` or `Pins`) that cannot hold a `Question`, and the answer is
`Exported` or `NotExportable { reason }`. A named pin resolves through `declared`, the policies your catalogue declares by name, exactly as its
badge does, and is run from there like an inline pin.

Nothing is guessed. A value a redaction erased or a record's replay could not seed is a typed stand-in (`stand_in_1`, listed in
`placeholders`), and a case whose question the dock's own run does not give the asserted outcome for is written `it.effect.skip` with its
stand-ins named in a comment (`reproduces` says which). A pin with no expectation reproduces only when its question ends in a decision: one whose
question cannot run (no action, say) is skipped with that reason and never written as a running test. `exportTestText.failed(reason)` words a
failed preparation. A `Pins` export writes one case for each pin with an expectation and counts the
others in `left`.

```typescript
import * as Effect from "effect/Effect";
import { hasRole } from "@qadi/core";
import { ExportSource, ExportedTest, exportTest } from "@qadi/devtools";
import type { Pin } from "@qadi/devtools";

const pin: Pin = {
  id: 1,
  label: "alice · edit · doc-1",
  policy: { _tag: "Inline", policy: hasRole("editor") },
  input: { subject: { id: "alice", roles: ["editor"] }, action: "edit", resource: { id: "doc-1" } },
  expectation: "Allow",
  origin: { _tag: "Simulator" },
};

// One asserted pin is one `it.effect`; the answer says whether the dock's own run gave the asserted outcome.
export const written = exportTest(ExportSource.Pin({ pin })).pipe(
  Effect.map((exported) =>
    ExportedTest.$match(exported, {
      Exported: ({ text, reproduces }) => ({ reproduces, text }),
      NotExportable: ({ reason }) => ({ reproduces: false, text: reason }),
    }),
  ),
);
```

### What a draft changes: `policyDiff`

`policyDiff(loaded, draft, questions, options?)` evaluates each question under both policies and lists what the draft newly allows
(`widenings`), what it no longer allows (`narrowings`) and the questions one policy fails to answer (`failures`). A row is one way in or out:
it is grouped by the branch of the draft (or of the loaded policy) that decides it, names the subjects it reaches, and keeps one witness with
both outcomes. A question is named by one phrase in every sentence (`policyDiffText.subject`): a subject's id, `omar without role editor`
for a weakening, `omar with role reader` for a strengthened question and `any subject holding role contractor` for one built on nobody. A
change that only moves a node, with no verdict, is a `structural` entry, never a widening.

The questions are the ones the dock already knows, the Simulator's, your pins' and the timeline's decisions of the loaded policy, each seeded
as the record was calibrated, plus their weakenings, which reveal nothing the viewer does not hold. A *strengthened* question, one that
grants a subject a role it lacks to see what the draft would then allow, exists only for a viewer holding the remedies grant (see "The remedies
grant"): without it `StrengtheningWithheld` says so and nobody is synthesised.

**What the diff cannot say.** It evaluates the questions it was given and is no proof about the policy: every result carries a `limits`
list that the dock shows whenever a result is shown (`QuestionsOnly`, `Omitted` past 500 candidates, `StrengtheningWithheld`,
`Unsynthesisable`, `NoBase`, `CustomAnsweredByDefault`, `ClockFixed`). An empty list reads "No widening found among N questions", never
"no new access", and when there are narrowings it adds how many. `policyDiffPlan(questions)` states the cost first, and the run is chunked and
can be stopped; a stop keeps the pairs that finished, classifies them where it stands (`partial` is set) and runs nothing again.

A result is the answer to the draft, the base, the revision and the grant it was run on, and a change to any of them drops it. A change to the
questions it asked (the Simulator's, a pin, a timeline decision) keeps a finished or cancelled result and marks it `stale` with how many
questions changed, in `PolicyDiffState.Done` and `Cancelled`; `policyDiffText.stale(n)` words it and offers the run again. "Compare with" an
earlier revision orders revisions by when the dock first saw each (`PolicySighting.firstAt`), so two revisions swapped back and forth keep their
order. A decision whose seed does not reproduce its record is asked only for a viewer holding the remedies grant, as a synthesised question
that names no subject it did not ask about.

```typescript
import * as Effect from "effect/Effect";
import { anyOf, hasRole } from "@qadi/core";
import { PolicyDiff, policyDiff, policyDiffPlan, policyDiffText } from "@qadi/devtools";
import type { DiffQuestion } from "@qadi/devtools";

// The loaded policy lets admins in; the draft adds editors. One known question: alice, an editor, editing.
const loaded = hasRole("admin");
const draft = anyOf([hasRole("admin"), hasRole("editor")]);
const questions: ReadonlyArray<DiffQuestion> = [
  { from: "Simulator", subjectId: "alice", input: { subject: { id: "alice", roles: ["editor"] }, action: "edit" } },
];

// What the panel says before the run: the cost, and that nothing reaches a host's stores.
export const beforeRun = policyDiffText.plan(policyDiffPlan(questions));

// After it, from the closed result alone: alice is let in by the draft and not by the loaded policy.
export const afterRun = policyDiff(loaded, draft, questions).pipe(
  Effect.map((diff) =>
    PolicyDiff.$match(diff, {
      Identical: () => policyDiffText.identical,
      Diffed: ({ widenings, narrowings, failures, evaluated }) =>
        policyDiffText.summary({ widenings: widenings.length, narrowings: narrowings.length, failures: failures.length, evaluated }),
    }),
  ),
);
```

### What a session never asked: `neverAsked`

The dock model's `coverage` store counts, per policy revision, which nodes the recorded decisions reached, as the records arrive and within a
bound it states (2,000 nodes per revision and 50 revisions; a shed leaf would otherwise read as never asked, so the reading says when it shed one).
It counts a record once, when the timeline's fold admitted it, so a backlog the feed delivers again adds nothing, and what the reads lost is
carried in the reading's `lost` within the window, across a restart of the read. On a draft it says that a draft serves no decisions
(`coverageText.draft`) and lists no node as unreached.
`neverAsked(coverage, roles)` lists the permissions and roles you declared that no reached leaf named, and it says "this session" every time:
a permission nobody asked for here may still be used elsewhere. It answers `NoDeclaredRoles`, `NoDecision` or `Listed`, never an empty list
standing for "nothing to do".

```typescript
import { permission, role } from "@qadi/core";
import { DropTotal, NeverAsked, coverageText, neverAsked } from "@qadi/devtools";
import type { Coverage } from "@qadi/devtools";

const roles = [role({ name: "editor", permissions: [permission("post", "edit")] })];

// Before any decision there is nothing to compare, and the section says so rather than listing every role.
const none: Coverage = { _tag: "NoDecision", source: "Recorded", lost: DropTotal.Exact({ count: 0 }) };

export const sentence = NeverAsked.$match(neverAsked(none, roles), {
  NoDeclaredRoles: () => coverageText.neverAsked.noDeclaredRoles,
  NoDecision: () => coverageText.neverAsked.noDecision,
  Listed: ({ permissions }) => coverageText.neverAsked.permissions(permissions.length),
});
```

### What a draft would have changed: `impactReplay`

`impactReplay(draft, plan, options?)` asks how a draft would have answered the decisions the timeline already holds. It first calibrates each
record: the record's recorded leaf verdicts seed a replay of the loaded policy, and only a record whose seed reproduces the recorded decision
is run against the draft. A record answers `Same`, `Changed` (with both outcomes), `Unreplayable { reason }` or `Failed`, and a failure is never
a denial. The report always states what it covers: replayed X of Y, the window (in the records' own clocks) and the environments, the drops
and the timeline's retention, and the decisions of other revisions of the policy it left out. "Replayed" counts only the records the draft was
compared on (`Same` or `Changed`), so the report's `window` and each `ReplayEnvironment.replayed` do too; when none was compared the summary
(`impactReplayText.summary({ changed, same, calibrated })`) names the cause, and the scope is one line,
"Replayed 3 of 5 recorded decisions of …, between … and … on the production's clock" (the environment's name in lower case, one window per environment). `impactReplayText.cancelledAnnouncement` and
`finishedAnnouncement` word the end of a run for a screen reader.

**Its reach is measured, and it is not total.** A record is replayed only for what it recorded, so every denied `HasRelationship` and
`HasActed` record and every `HasNotActed` record does not reproduce and reads `Unreplayable`, with a reason, and is never answered; an
allowed `HasRelationship` or `HasActed` record reproduces and is. Treat `unreplayable` as "not looked at", not as "unchanged".
`impactReplayPlan(base, entries)` states the work first, and the run is chunked, with the first 200 flips listed and the rest counted.

```typescript
import { hasRole } from "@qadi/core";
import { impactReplayPlan, impactReplayText } from "@qadi/devtools";

// A timeline holding no decision of the base policy has nothing to replay, and says so before any run.
const plan = impactReplayPlan({ policy: hasRole("editor") }, []);

export const nothing = impactReplayText.nothingToReplay({ name: plan.name, hash: plan.hash });

// The scope sentence that stays on screen: what the timeline no longer holds.
export const retention = impactReplayText.scope.retention(1_000);
```

## Exploring access

Four models ask questions of a policy and imagine answers, and none of them decides anything: every verdict is `@qadi/core`'s `evaluate`, run in
the sealed environment, so nothing they run reaches the host's sinks, caches, metrics, tracer or log. Each is a function of its question that
you can call without the dock, and each has the sentence a panel prints (`matrixText`, `whoCanText`, `faultsText`, `sandboxText`).

### The matrix: `accessMatrix`

`accessMatrix(question, options)` asks core's `decideEach` of every candidate subject for each action on each resource and answers one cell per
triple, in the question's order. A candidate is a closed `CandidateSubject`: a declared role (`Role`), no role (`NoRole`), a subject the viewer
wrote (`Typed`) or, only under the who-can grant, a subject the host's `SubjectDirectory` supplied (`Directory`). `candidatesOf` builds the set from
the catalogue, the typed subjects, the directory state and the log, bounded at `CANDIDATE_BOUND`, and states how many it left out. A cell is one
closed `MatrixCell`: an allow (with its visible fields), a denial, or a state that is never a verdict (a failed answer, a snapshot that held none),
and a matrix with one never reads complete. `matrixPlan(question)` states the cost first (`candidates × actions × resources`, bounded by
`MATRIX_CELL_BOUND`): a question with an empty part is `NotReady`, one over the bound is `TooLarge` and a source that cannot take the armed faults
is `Refused`, and none of them runs. The run is chunked and cancellable.

A result says what it was measured under (`MeasuredUnder`: the question, the source, the faults, the grants and a hash of the catalogue), and
`staleReasonsOf` names what has changed since, so a result is marked stale and never silently reused. `subjectsByActions` and `fieldsBySubjects`
project the cells for the two ways the dock reads them.

```typescript
import * as HashMap from "effect/HashMap";
import { hasPermission, makeSubject, permission, role } from "@qadi/core";
import { CandidateSubject, Grant, accessMatrix, grantsOf, matrixPlan } from "@qadi/devtools";
import type { MatrixQuestion } from "@qadi/devtools";

const edit = permission("docs", "edit");
const editor = role({ name: "editor", permissions: [edit] });

const question: MatrixQuestion = {
  policy: hasPermission(edit),
  candidates: [
    CandidateSubject.Role({ role: editor }),
    CandidateSubject.NoRole(),
    CandidateSubject.Typed({ subject: makeSubject({ id: "alice" }) }),
  ],
  actions: ["edit"],
  resources: [{ id: "doc-1" }],
  source: { _tag: "Fixtures" },
  faults: HashMap.empty(),
};

// The cost, before any evaluation: three candidates, one action, one resource.
export const plan = matrixPlan(question);

// Every cell is core's decision for that candidate, in the sealed environment.
export const result = accessMatrix(question, {
  catalogue: { roles: [editor] },
  grants: grantsOf(() => Grant.NotGranted()),
});
```

### Who can: `whoCan`

`whoCan(question, options)` asks one action on one resource of the same candidates through core's `decideSubjects` and answers three lists,
`allowed`, `denied` and `failed`, each in the candidate order and each candidate in exactly one. An allowed row has its way in (`wayIn`, the
path of branches that let the subject through), a denied row its closest branch (`whyNotOf`), and a candidate whose answer could not be had is
in `failed`, never among the denials. The answer carries `limits`, a closed list that is always shown (`CandidatesOnly`, `DirectoryNotRead`,
`DirectoryFailed`, `CustomAnsweredByDefault`, `ClockFixed`, `FaultsActive`, `NotCaptured`), and its words never claim a total: it lists who
among the candidates asked, not who can. It runs only under the who-can grant (above), and `whoCanPlan` states its cost first.

```typescript
import * as HashMap from "effect/HashMap";
import { hasPermission, makeSubject, permission } from "@qadi/core";
import { CandidateSubject, Grant, grantsOf, whoCan } from "@qadi/devtools";
import type { WhoCanQuestion } from "@qadi/devtools";

const edit = permission("docs", "edit");

const question: WhoCanQuestion = {
  policy: hasPermission(edit),
  action: "edit",
  resource: { id: "doc-1" },
  candidates: [
    CandidateSubject.Typed({ subject: makeSubject({ id: "alice", permissions: ["docs:edit"] }) }),
    CandidateSubject.NoRole(),
  ],
  source: { _tag: "Fixtures" },
  faults: HashMap.empty(),
};

// Alice is allowed and the no-role subject is denied; a candidate that could not be answered would be in `failed`.
export const answer = whoCan(question, { catalogue: {}, grants: grantsOf(() => Grant.Granted()) });
```

### Port faults: `PortFault`, `applyFaults`

A `PortFault` is a closed value armed on one port: `Fail`, `Kill`, `Timeout { after }` or `Slow { by }`, at most one per port in a `FaultSet`
(a `HashMap` keyed by `PortName`). It is applied as a scripted double, and the cause it injects says it was injected, so a faulted answer cannot
be mistaken for a real outage. The Simulator, the matrix, who-can and the sandbox take a `FaultSet`; a result records it in
`MeasuredUnder.faults`, `StaleReason` gains `"faults"` and `WhoCanLimit` gains `FaultsActive`. Pins, the policy diff, impact replay, an exported
test, why-not's evaluate-all and a remedy verification take none. `Slow` needs an answer to delay, so `applyFaults("Live", faults)` refuses it
with `SlowNeedsAnAnswer` naming the port, and `faultApplies` is the table of which fault each source accepts.

A run with `Slow` or `Timeout` armed always finishes. Under the deterministic clock it finishes at once: virtual time
moves to the end of the injected delay, so `Slow` decides with that virtual duration and `Timeout` fails with the
port's typed error. A host port's own timer under a live source still waits its real time.

```typescript
import * as Duration from "effect/Duration";
import * as HashMap from "effect/HashMap";
import * as Result from "effect/Result";
import type { PortName } from "@qadi/core";
import { PortFault, applyFaults, faultsText } from "@qadi/devtools";
import type { FaultSet } from "@qadi/devtools";

const faults: FaultSet = HashMap.fromIterable<PortName, PortFault>([
  ["AttributeResolver", PortFault.Fail()],
  ["RelationshipResolver", PortFault.Slow({ by: Duration.seconds(2) })],
]);

// What the panel says while these are armed.
export const strip = faultsText.strip(faults);

// Fixtures and snapshots take every fault; a live source refuses `Slow` and names the port.
export const underFixtures = Result.isSuccess(applyFaults("Fixtures", faults));
export const underLive = Result.isFailure(applyFaults("Live", faults));
```

### The sandbox: `sandboxLayer`

`sandboxLayer(sandbox, { lane, latches })` is the environment a guard is decided in while the dock's sandbox is on. A `Sandbox` is who is asking (a
`CandidateSubject`, or the page's own subject), where the answers come from (`Fixtures` or a `Snapshot`, never `Live`: the sandbox never reads the
page's real stores), the armed faults, the holds and when it started. The layer is the sealed environment plus two things: the lane's sink, so a
decision reaches the `SandboxLane` (the one store it may reach, at most 500 entries, each with the `SandboxOrigin` it was decided under) and no
timeline, coverage, replay or diff reads it, and a cache that holds the questions the viewer held (`Hold`: `Pending` or `Rechecking`) until
their latch opens. The caller owns the latches and the lane, and rebuilds the layer on any change. `listHolds(holds, registered)` lists the held
keys in the order the guards registered, and `candidateSubjectOf(candidate)` is the one `AuthSubject` a candidate stands for, the mapping every
model above decides by.

The island binds this to a page's guards in development only, through a `#sandbox` import condition in `@qadi/devtools-ui`, `@qadi/react` and
`@qadi/effect-ui` (see the `@qadi/devtools-ui` README); this package has no such condition, because the model decides nothing about a page.

```typescript
import * as HashMap from "effect/HashMap";
import { Hold, candidateSubjectOf, listHolds, CandidateSubject } from "@qadi/devtools";
import type { Holds } from "@qadi/devtools";
import { makeSubject } from "@qadi/core";

const holds: Holds = HashMap.make(["doc:edit", Hold.Pending()], ["zzz", Hold.Rechecking()]);

// Registration order first, then any held key no guard has registered, by key.
export const held = listHolds(holds, ["other", "doc:edit"]);

// The subject a Typed candidate stands for is the subject itself.
export const subject = candidateSubjectOf(CandidateSubject.Typed({ subject: makeSubject({ id: "alice" }) }));
```

## Beyond the browser: what a terminal and an agent read

`@qadi/cli` (`qadi tail`, `qadi explain`, `qadi devtools`, `qadi mcp`) has no models of its own: it lays out what this
package answers, so a terminal, the served dock and an agent word one state one way.

### A row's cells: `logLine`

`logLine(entry)` reads one timeline entry's cells once: time, environment, subject, action, resource, verdict and its word,
duration, the evaluation, trace and span ids, the policy and what the redaction erased. The dock's Log paints these cells and
`qadi tail` lays the same ones out as a line. A cell a record has no value for is blank, never `undefined`, and record text
passes through unchanged: escaping it for a terminal is the terminal's job.

```typescript
import { cliText, logLine } from "@qadi/devtools";
import type { TimelineEntry } from "@qadi/devtools";

// One record as one plain line, blank cells shown as `-`.
export const plainLine = (entry: TimelineEntry): string => {
  const line = logLine(entry);
  return [line.verdictLabel, line.subject, line.action, line.resource, line.policy, line.evaluationId]
    .map((cell) => (cell === "" ? cliText.blankCell : cell))
    .join("  ");
};
```

### A catalogue file: `CatalogueWire` and `decodeCatalogue`

A catalogue file is named policies and candidate roles as data, `{ "version": 1, "policies": { … }, "roles": [ … ] }`, so a
served dock or an agent gets them without a module being imported or any code in the file being run. `CatalogueWire` is its
schema and `decodeCatalogue(text)` the one way text becomes a catalogue: text over `CATALOGUE_TEXT_BOUND` (1,000,000
characters) is refused before any parse, and the rest goes through `@qadi/core`'s `untrustedDecoder`, strict at every level. It
never throws and answers a `CatalogueWireRead`: `Decoded` with the catalogue the dock model takes (both members present), or
`Refused` with its stage (`TooLong`, `NotJson`, `TooDeep`, `Malformed`) and nothing of the text.

```typescript
import * as Effect from "effect/Effect";
import * as FileSystem from "effect/FileSystem";
import { decodeCatalogue } from "@qadi/devtools";

// A catalogue file read once, as data: its stage when refused, never its text.
export const readCatalogue = (path: string) =>
  Effect.gen(function* () {
    const files = yield* FileSystem.FileSystem;
    const read = decodeCatalogue(yield* files.readFileString(path));
    return read._tag === "Decoded" ? read.catalogue : yield* Effect.fail(read.stage);
  });
```

### The words: `cliText`

`cliText` is every sentence the CLI prints and the served page shows, beside `dockText` and the other `*Text` modules: the
state lines (`connecting to`, `live: following`, the retry line), the refusals (each naming its cause and one fix), the startup
refusals (`credentialOnArgv`, `duplicateCredential`, `insecureUpstream`, `tooManyUpstreams`, `listenFailed`,
`devWritesRefused`, the catalogue's and the pins file's stage), the MCP mode line (`mcpMode`), and the served page's
(`page.noSession`, `page.configUnavailable`, `pageTitle`, `upstreamsStrip`). A sentence is built from the values it is given and
none takes a credential, a header value, a query string or a userinfo; the one that carries a secret is `servingLine`, whose
URL is the loopback link the operator opens.

### Evaluating without a dock: `simulate`, `runPins` and `remedyRunOf`

Three names let a host with no dock ask what the dock asks, over fixtures and in the sealed environment, never through the
host's resolvers:

- `simulate(policy, input, options?)` runs one policy for one imagined subject and answers an `EvaluationOutcome`, never a
  failure: a broken fixture is a `Failed` outcome. `SimulationOptions` takes the source, the clock and the port faults the
  source admits.
- `runPins(pins, declared?)` runs every pin of a list once, as the dock's pins model does, and answers its rows and tally;
  `PIN_TEXT_BOUND` bounds a pins file's text before `decodeStoredPins` parses it.
- `remedyRunOf(entry, denied)` plans the remedy verification of one recorded denial as a `RemedyRun`: `Refused` with the
  reason no replay can be had, or `Planned` with how many evaluations it makes and the run itself, so a caller says how much
  it will do before it does it.

A result measured against a policy an agent drafted in `qadi mcp --dev-writes` says so in `MeasuredUnder.draft`, the draft's
name, absent for a run over the host's own policies. It is not a stale reason: `staleReasonsOf` never compares it.

## The caused-by join: `CommandIndex` and `causedBy`

An Effect UI page that records its Commands can say which Command caused a decision, by the trace id the two share and by
nothing else, never by a time window. The host hands the dock model a `CommandIndex` through `DockModelInputs.commands`, a thunk
the model reads when a record arrives and on the questions interval, and holds its newest `COMMAND_INDEX_BOUND` (500) Commands;
`ModelBounds` reports them as its `commands` row, and the model exposes what it holds as the `commands` store, which
notifies only when the host answers a different index, so the dock's cause cells redraw when a Command is recorded after its
trace's decision was drawn. `devtoolsTimeTravel` from
`@qadi/devtools-ui/effect-ui` builds the index from the page's `MessageLog` and `devtoolsMount` hands it over, so an Effect UI
host adds nothing.

`causedBy(record, index)` is pure and answers one of four states, never a blank and never "no cause": `Command { name, path }`
for an indexed trace, `Untraced` for a record with no trace id (nothing can be joined to it), `NotRecording` for a record older
than the index can speak for, and `NoCommandRecorded` otherwise. A record's time is its server's clock and `coversFrom` the
page's, so the boundary is exact where the two share a machine's clock, as in development. The join is presentation only: a model given `commands` publishes the same timeline, rows and
verdicts as one without it. The words are `dockText.joins`.

```typescript
import { CausedBy, causedBy } from "@qadi/devtools";
import type { CommandIndex, DockModelInputs } from "@qadi/devtools";

const trace = "4bf92f3577b34da6a3ce929d0e0e4736";
const index: CommandIndex = {
  coversFrom: 0,
  byTrace: new Map([[trace, { name: "PublishArticle", path: "editor/publish", seq: 1 }]]),
};

export const cause = CausedBy.$match(causedBy({ at: 1_000, traceId: trace }, index), {
  Command: ({ name, path }) => `caused by Command ${name} (${path})`,
  NoCommandRecorded: () => "no recorded command began this trace",
  NotRecording: () => "not covered",
  Untraced: () => "no trace",
});

// Hold the thunk at module scope: the model reads it again when its identity changes.
export const inputs: DockModelInputs = { commands: () => index };
```

## Environments

`@qadi/core` never claims where it ran — it cannot know whether it is in a
browser, on a server or at an edge — so the **sink** stamps that, and so does
every source here. `environment` is a plain `string` rather than a closed union
because nothing branches on it: it is a label a reader sees, and an unfamiliar
one degrades to an unfamiliar badge rather than to a wrong answer.

## Status

All eight screens are built, in `@qadi/devtools-ui`, and `examples/nextjs-newsroom` mounts the dock with
the props a host supplies wired, and `diagnostics` doing the sampling (the
snapshot props are deliberately left unpassed). See
[`spec/devtools-spec/`](../../spec/devtools-spec) for the design and
[behaviour 27](../../spec/behaviors/27-devtools-timeline.md) for the normative
rules.

> **Corrected in CCR-QD-076.** This read "Increment 3 is in progress. The model is
> built; the dock is not yet complete" for six increments after the dock was
> finished. Nothing gates a package README: `check-devtools-claims.mjs` covers
> only `spec/devtools-spec/`, and `check-api-surface.mjs` reads only
> `spec/overview.md`. Found while writing the example, which is the first thing
> that had to consume this package as a stranger would.

## License

MIT
