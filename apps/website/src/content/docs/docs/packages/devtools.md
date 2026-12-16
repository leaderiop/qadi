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

### Every option

Four options are required and have no default; the rest are optional, and each default is the closed one.

| Option | Default | What it sets, and why |
| ------ | ------- | --------------------- |
| `environment` | required | The label the log writes on every record (as `makeDecisionLog` takes it), so a reader of several processes can tell whose decision a row is. |
| `redact` | required | What every reader of the routes may see of a record's resource and subject attributes: `NO_REDACTION` or a `redaction(…)`. It has no default so that sending everything is a choice written in code, never an option left out. |
| `permission` | required | The permission every mounted route is guarded by. It has no default because a route that serves authorization data is opened by a policy, never by an unset value. |
| `deployment` | required | `"development"` mounts every route the options give; `"production"` mounts only the routes `allowInProduction` names. It is required so that no build reaches production behaviour, or development behaviour, by default. |
| `allowInProduction` | required in production, refused in development | A non-empty list of routes, among `"decisions"`, `"backlog"`, `"permissions"`, `"diagnostics"`, `"remedies"`, `"whoCan"` and `"whyNot"`. It names exposure and never relaxes the guard, so a production server exposes nothing it did not name. |
| `policy` | `hasPermission(permission)` | The guard's policy, for a host whose readers are decided by more than the one permission. |
| `prefix` | none: the routes answer at `/__decisions` and its siblings | Where the routes are mounted; the browser's `url` is the same string. |
| `capacity` | the log's own default, 500 | How many records the log keeps, an integer from 1 to 10,000, so one backlog answer stays bounded. |
| `remedies` | absent: no `/__remedies` route, and the dock shows no remedy | `{ permission, policy? }`, the grant that lets a viewer see remedies; its policy defaults to the read policy and the remedies permission together. A remedy is a recipe for gaining access, so reading decisions never grants it. |
| `whoCan` | absent: no `/__who-can` route, and the Access tab offers no Who can view and no directory subjects | `{ permission, policy? }`, the grant that lets a viewer list who a policy admits; the same default policy. Who-can is an enumeration oracle, so it has a permission of its own. |
| `whyNot` | absent: no `/__why-not` route, and [`qadi mcp`](/docs/packages/cli/#qadi-mcp)'s `explain` answers its why-not section `NotGranted` | `{ permission, policy? }`, the grant that lets an agent ask why a question was denied; the same default policy. Why-not shows what a policy requires, so an agent gets it only behind its own grant. The dock reads no grant for it: a reader of decisions already holds every record's policy. |
| `cors` | absent: no CORS header is sent | `{ origins, credentials? }`, the exact origins that may read the routes from another origin, and whether a session cookie may cross with them. Absent, a page on another origin reads nothing, which is the safe default. |
| `reauth` | every 60 seconds | `{ interval }`, or `"off"`. An open decision stream re-extracts its subject and re-checks the guard on that interval and ends when the check fails, so a revoked viewer's stream ends within a minute. |
| `services` | absent: the diagnostics reading reports the wiring as not handed | The host's layer, whose wiring (which ports are provided, and by what) the diagnostics route reports. |

`remedies`, `whoCan` and `whyNot` each take a permission that must differ from the read `permission`: an equal one would give
every reader the grant, so the call throws `@qadi/http`'s `DevtoolsPermissionShared`. In production each grant's route is
mounted only when `allowInProduction` names it as well, and naming it without its option throws at the call.

One call with every option, for a production server that exposes all seven routes:

```typescript
import * as Layer from "effect/Layer";
import { ResourceRedaction, allOf, hasPermission, hasRole, labeled, permission, redaction } from "@qadi/core";
import type { AttributeResolver } from "@qadi/core";
import { devtoolsServer } from "@qadi/devtools/server";

/** The layer the application evaluates with, whose wiring the diagnostics route reports. */
declare const appLayer: Layer.Layer<AttributeResolver>;

const viewer = permission("devtools", "read");
const verifier = permission("devtools", "remedies");
const explorer = permission("devtools", "who-can");
const explainer = permission("devtools", "why-not");

export const server = devtoolsServer({
  environment: "App",
  // Readers see a resource's id and nothing else of it, and no subject attribute.
  redact: redaction({ resource: ResourceRedaction.IdOnly(), subjectAttributes: "Dropped" }),
  permission: viewer,
  // Replaces `hasPermission(viewer)`: only an on-call engineer who holds the permission reads the routes.
  policy: labeled("may read devtools", allOf([hasPermission(viewer), hasRole("on-call")])),
  deployment: "production",
  allowInProduction: ["decisions", "backlog", "permissions", "diagnostics", "remedies", "whoCan", "whyNot"],
  prefix: "/api",
  capacity: 2_000,
  remedies: { permission: verifier },
  whoCan: { permission: explorer },
  whyNot: { permission: explainer },
  cors: { origins: ["https://admin.example.com"], credentials: true },
  reauth: { interval: "30 seconds" },
  services: appLayer,
});
```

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
without the `remedies` option throws at the call. A `remedies` (or `whoCan`) permission equal to the read permission would give every
reader the grant, so `devtoolsServer` throws `@qadi/http`'s `DevtoolsPermissionShared` at the call: give each grant a permission of its own.
The client side is a probe: `fetchGrant` makes the one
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
`allowInProduction` names `"whoCan"` as well, and naming it without the option throws when the preset is built. Its permission must differ from
the read permission, as the remedies one must (`DevtoolsPermissionShared`). The client side is the same `fetchGrant`, with `"whoCan"`.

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
as before; the grant is read by [`qadi mcp`](/docs/packages/cli/#qadi-mcp)'s `explain` tool, which answers the section `NotGranted` without it.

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
is what [`qadi mcp --dev-writes`](/docs/packages/cli/#qadi-mcp) decides from. The diagnostics wire is decoded strictly, so a client of an earlier release
refuses an answer that carries the key: upgrade the server and its clients together.

## The client call: one mount, given `url`

The browser half is one mount over the routes the server call mounted, and `url` is the whole preset: the base of those routes,
the server's `prefix`. From it the mount builds every address itself with `devtoolsPath`, so a client and a route cannot disagree
on a path: it streams `/__decisions` through `sourceFromStream`, polls `/__diagnostics` through `fetchDiagnostics`, and asks
`/__remedies`, `/__who-can` and `/__why-not` for their grants through `fetchGrant`. It resolves the role graph from the
catalogue's roles itself. Every host reaches the same mount:

- a page with no framework calls `mountDevtools(element, { url })` from `@qadi/devtools-ui`;
- a React host renders `<QadiDevtools url="/api" />` from `@qadi/devtools-ui/react`, which inside a `QadiProvider` takes the
  provider's gates, questions, `onInvalidate`, diagnostics and subject key, an explicit prop winning;
- an Effect UI host puts `devtoolsMount({ url, gates, subjectKey })` from `@qadi/devtools-ui/effect-ui` on an element, which
  given `gates` and a policy `catalog` derives the questions the registered gates ask.

`url` is a host constant: a literal, never read from the page, a query string or anything a visitor can influence, because the
mount sends the host's `headers` (and, on the same origin, the session cookie) to it. A token goes in `headers`, an `Effect` run
for every request, never in the URL. `subjectKey` names who is looking; a change of it tears the dock down and draws the next
subject's over a fresh stream, so no record seen under one subject is shown under the next.

```typescript
import * as Effect from "effect/Effect";
import { mountDevtools } from "@qadi/devtools-ui";

declare const sessionToken: Effect.Effect<string>;
declare const signedInUserId: string;

// Held at module scope: a new `headers` effect reopens the stream.
const headers = sessionToken.pipe(Effect.map((token) => ({ authorization: `Bearer ${token}` })));

export const start = (host: Element) => mountDevtools(host, { url: "/api", headers, subjectKey: signedInUserId });
```

Every option of the mount, the shell's own options and the dock it draws are on the
[`@qadi/devtools-ui` page](/docs/packages/devtools-ui/).

## Production loading

All three entry points import the mount through the package's `#mount` import condition. Under `development` (Vite's dev
server, `next dev`, webpack in development mode) it resolves to the **eager** mount, which draws the collapsed pill at once.
Under **every other** condition (a production build, Node with no flags, a toolchain that names no condition) it resolves to the
**on-demand** mount. The default is the on-demand one because the eager one is the unsafe outcome: a toolchain that says nothing
gets no dock code in its initial bundle.

The on-demand mount draws nothing and holds only the toggle chord's listener. The chord, or `handle.open()`, makes one probe: a
`GET` of `url`'s diagnostics route with the host's `headers`, uncached and following no redirect. **Only an exact 200 whose body
decodes as a diagnostics reading loads the dock**, by one `import()` with a literal specifier that a bundler splits into its own
chunk; the dock then opens expanded, and focus lands on its selected tab once the dock has drawn it, unless the viewer moved
to a field of the page while the probe ran. Any other answer (a 403, a
404, a redirect, a body that is no diagnostics reading, a network failure) loads nothing and leaves the page as it was; no 200 is
kept, so the next chord probes again, and a `subjectKey` change with the dock open tears it down and probes again. Without `url`
the on-demand mount never loads the dock. The 200 the probe waits for is the server's own answer, made for this viewer: a
production server mounts the diagnostics route only when `allowInProduction` names `"diagnostics"`, and answers it only through
the guard.

A host that wants to know how an attempt came out passes `onLoad`, which is told a closed `DevtoolsLoad`; the library prints
nothing:

```typescript
import * as Match from "effect/Match";
import { mountDevtools } from "@qadi/devtools-ui";
import type { DevtoolsLoad } from "@qadi/devtools-ui";

declare const report: (line: string) => void;

const describe = Match.type<DevtoolsLoad>().pipe(
  Match.tagsExhaustive({
    Loaded: () => "devtools loaded",
    // The status the diagnostics route answered: 403 for a viewer the guard refused, 0 for a redirect.
    Refused: ({ status }) => `devtools refused with ${status}`,
    // "probe", "chunk" or "options": where the attempt stopped.
    Failed: ({ stage }) => `devtools failed at ${stage}`,
  }),
);

export const start = (host: Element) => mountDevtools(host, { url: "/api", onLoad: (outcome) => report(describe(outcome)) });
```

**What a production dock withholds, and why.** Three more import conditions of `@qadi/devtools-ui` resolve the same way as
`#mount`: `#sandbox`, `#timeTravel` and `#joins` resolve to the real module under `development` and to an off module under every
other condition. So a production bundle holds no sandbox (the Sandbox tab is one sentence and no control) and no port-fault
control, no time-travel recorder, and neither the trace-id chip nor the `cause` column. Each is a development tool: the sandbox
decides the page's own guards as another subject, a fault changes what the dock's runs answer, time travel pauses the page, and
the two joins point at Effect DevTools and at the Commands a development build records. None of them is withheld by a flag,
because library code cannot read the build mode and a flag defaults to whatever its author thought. The pins a production dock keeps live in `sessionStorage`, for the tab, where a development dock keeps them in
`localStorage`.

**The host's duty.** A toolchain that sets `development` in a production build gets the eager mount and the dock's code in the
initial bundle. The guarded routes still refuse a viewer who may not read them, but the code ships to everyone, so catch it in
the build: the renderer carries one sentinel string, `qadi-dock-renderer`, and a chunk the entry loads statically must not hold
it. The examples' builds check this with `scripts/check-bundle-sentinel.mjs`; copy that check, or search your initial chunks for
the string.

## Stability

The presets are the stable surface: `devtoolsServer` and its option and result types
(`DevtoolsServerOptions`, `DevtoolsDeployment`, `DevtoolsServer`) here, and `mountDevtools`,
`QadiDevtools`, `devtoolsMount`, `MountDevtoolsOptions`, `DevtoolsHandle` and `DevtoolsLoad` in
`@qadi/devtools-ui`. Each has an exact-shape type test, so a change to one is a reviewed edit.

Everything else here (the feeds, the dock model, the readings and the per-route constructors in
`@qadi/http`) is public but advanced. Use it to build a shell of your own or to mount one route behind
its own guard; do not reach for it to do what the presets do.


## Three entry points, and the split is the point

```typescript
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

```typescript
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

Its options are `url`, `httpClient` (the host's `HttpClient` layer), `headers`, `credentials`, `syncTimeout`,
`capacity` and `onMalformed`. `headers` is an effect run once per connection attempt, so a
refreshed token is the next attempt's; a token never goes in the URL, which ends up in logs and
history. A same-origin page's session cookie rides fetch's default credentials. A page on another
origin passes `credentials: "include"`, and the server needs `devtoolsCors` with an exact origin and
`credentials: true`.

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
condition could not be established are **blockers**, which no edit satisfies. A branch the trace did not fully
measure is listed after the measured ones and says how many of its requirements were never asked. An allow, a
failure, a withheld record and an orphan answer `NotADenial`, and a denial whose trace was cut below its root
answers `Undisclosed`.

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
denial allow and re-evaluates each, so a remedy is only ever `VerifiedAllow`, `DoesNotSuffice` or
`CouldNotVerify`; it starts only when the remedies grant reads `Granted` (see "The remedies grant"), and
without it the state states no remedy plan. Both runs first replay the whole policy with the same input and
refuse, naming the fields a record cannot seed, when the replay does not reproduce the recorded decision.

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
and a matrix with one never reads complete. A run that is stopped keeps the candidates it finished: `subjectsByActions` still draws the whole grid, the
cells it never reached as `NotRunCell.NotRun()` (a `GridCell` is a `MatrixCell` or one of these; no verdict, nothing to open) and `fieldsBySubjects`
reads them as `FieldCell.NotRun`. Candidates are unique: an equal typed subject is one candidate, a typed subject that shares an id with a different
one carries an `ordinal`, and `candidateKeyOf(candidate)` is the key to look one up by. `matrixPlan(question)` states the cost first (`candidates × actions × resources`, bounded by
`MATRIX_CELL_BOUND`): a question with an empty part is `NotReady`, one over the bound is `TooLarge` and a source that cannot take the armed faults
is `Refused`, and none of them runs. The run is chunked and cancellable.

A result says what it was measured under (`MeasuredUnder`: the question, the source, the faults, the grants and the catalogue), and
`staleReasonsOf` names what has changed since, comparing the catalogue and every candidate's whole subject (roles, permissions and attributes) with
`Equal` rather than by a hash, so a result is marked stale and never silently reused. `subjectsByActions` and `fieldsBySubjects`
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
`@qadi/effect-ui` (see the [`@qadi/devtools-ui` page](/docs/packages/devtools-ui/#exploring-access)); this package has no such condition, because the model decides nothing about a page.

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

`@qadi/cli` (`qadi tail`, `qadi explain`, `qadi devtools`, [`qadi mcp`](/docs/packages/cli/#qadi-mcp)) has no models of its own: it lays out what this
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

A result measured against a policy an agent drafted in [`qadi mcp --dev-writes`](/docs/packages/cli/#qadi-mcp) says so in `MeasuredUnder.draft`, the draft's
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
  what is the dock's Guards tab, which the host hands `gates`, the
  registry (usually the feed's, or `atoms.gates`).

`environment` is a plain `string` on every record, not a closed union, because
nothing here branches on it — it is a label a reader sees, and an unfamiliar
value degrades to an unfamiliar badge rather than to a wrong reading.

See [behavior 27](https://github.com/leaderiop/qadi/blob/main/spec/behaviors/27-devtools-timeline.md)
and [`spec/devtools-spec/`](https://github.com/leaderiop/qadi/tree/main/spec/devtools-spec)
for the full design.
