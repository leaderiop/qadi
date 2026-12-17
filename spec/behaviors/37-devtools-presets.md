# 37 — The Devtools Presets

> **Document Control**
>
> | Property       | Value                                          |
> | -------------- | ---------------------------------------------- |
> | Document ID    | QADI-BEH-37                                    |
> | Revision       | 1.5                                            |
> | Effective Date | 2026-12-07                                     |
> | Status         | Effective                                      |
> | Author         | Qadi Engineering                               |
> | Classification | Functional Specification                       |
> | Change History | 1.5 (2026-12-15): Read claim by claim against the code: BEH-QD-959 and BEH-QD-960 state the remedies, whoCan and whyNot grant routes; BEH-QD-965's feed carries the sandbox seam; BEH-QD-967's focus waits for the first commit (BEH-QD-1079); BEH-QD-969's plant count; each old sentence kept as a blockquote (CCR-QD-617).<br>1.4 (2026-12-13): BEH-QD-963 states eighteen options, upstreams the eighteenth, and its title and anchor say so; devtoolsMount takes the eighteen (DVCLI-03, ADR-QD-249, CCR-QD-573)<br>1.3 (2026-12-10): BEH-QD-963 states seventeen options, subjects the seventeenth, and its title and anchor say so (ADR-QD-248, CCR-QD-568)<br>1.2 (2026-12-09): BEH-QD-963 states sixteen options, testExport the sixteenth, and its title and anchor say so (ADR-QD-247, CCR-QD-564)<br>1.1 (2026-12-07): The next link names file 38 (CCR-QD-560)<br>1.0 (2026-12-07): the presets as built: BEH-QD-959 to BEH-QD-971, with INV-QD-481 to INV-QD-484 (ADR-QD-245, CCR-QD-554) |

_Previous: [36 — The Devtools Island](./36-devtools-island.md)_ · _Next: [38 — Explaining a Decision](./38-devtools-explaining.md)_

---

Devtools is two calls. On the server, `devtoolsServer(options)` (`@qadi/devtools/server`) owns the process's decision log, its
port-call collector and the guarded routes that serve them. In the browser, one client preset (`mountDevtools(element, { url })`,
`<QadiDevtools url="/api" />` or `devtoolsMount({ url: "/api" })`) owns the decision stream, the remote diagnostics reading, the
merge with an in-process source, the subject-keyed rebuild and the role graph; and in every build but `development` it loads the
dock only after the server's diagnostics route has answered 200
([ADR-QD-245](../decisions/245-devtools-in-two-calls-a-server-preset-a-client-preset-and-on-demand-production-loading.md)). This
document states what the presets do after phase 123, written from the code and its tests and not from the plans that preceded
them; where the code was more exact than a plan's wording, the code is stated.

**The stable surface is the presets**: `devtoolsServer` with its options and result types, `mountDevtools`, `QadiDevtools`,
`devtoolsMount`, `MountDevtoolsOptions`, `DevtoolsHandle` and `DevtoolsLoad`. Each option and result type has an exact-shape type
pin in its package's `surface.tst.ts`, so a change to one fails a type test and is a reviewed edit. The feeds, the dock model and
the per-route constructors stay public but advanced: a host that builds the model itself, or mounts one route, keeps doing so.

**A preset decides no authorization question** ([INV-QD-479](../invariants.md#inv-qd-479-mountdevtools-and-its-wrappers-decide-no-authorization-question)).
The server's routes re-authorize on every request, whatever the build mode says
([INV-QD-481](../invariants.md#inv-qd-481-a-production-server-mounts-only-the-routes-it-names-and-each-stays-guarded)), and the
client holds no dock code until the server has said the viewer may have it
([INV-QD-482](../invariants.md#inv-qd-482-no-dock-code-is-requested-before-an-exact-200-whose-body-decodes)).

## BEH-QD-959: `devtoolsServer` owns one log, one port-call collector and the guarded routes, and mounts every route in development and only the named ones in production

> **Decision:** [ADR-QD-245](../decisions/245-devtools-in-two-calls-a-server-preset-a-client-preset-and-on-demand-production-loading.md) ·
> **Requirement:** DVPRE-01 ·
> **Invariant:** [INV-QD-481](../invariants.md#inv-qd-481-a-production-server-mounts-only-the-routes-it-names-and-each-stays-guarded)

```ts
// packages/devtools/src/server/DevtoolsServer.ts, from "@qadi/devtools/server"
export type DevtoolsDeployment =
  | { readonly deployment: "development"; readonly allowInProduction?: never }
  | { readonly deployment: "production"; readonly allowInProduction: NonEmptyReadonlyArray<DevtoolsRoute> };

export type DevtoolsServerOptions = {
  readonly environment: string;
  readonly capacity?: number | undefined;
  readonly redact: Redaction;
  readonly permission: Permission;
  readonly policy?: Policy | undefined;
  readonly prefix?: `/${string}` | undefined;
  readonly remedies?: { readonly permission: Permission; readonly policy?: Policy | undefined } | undefined;
  readonly whoCan?: { readonly permission: Permission; readonly policy?: Policy | undefined } | undefined;
  readonly whyNot?: { readonly permission: Permission; readonly policy?: Policy | undefined } | undefined;
  readonly cors?: Pick<DevtoolsCorsOptions, "origins" | "credentials"> | undefined;
  readonly reauth?: DecisionStreamOptions["reauth"] | undefined;
  readonly services?: DiagnosticsOptions["layer"];
} & DevtoolsDeployment;

export interface DevtoolsServer {
  readonly layer: Layer.Layer<DecisionSink>;
  readonly routes: Layer.Layer<never, never, RouteRequirements>;
  readonly ingest: (record: SinkRecord, environment?: string) => Effect.Effect<void>;
}
export const devtoolsServer: (options: DevtoolsServerOptions) => DevtoolsServer;
```

```
REQUIREMENT: `devtoolsServer` MUST return `{ layer, routes, ingest }` synchronously. It MUST make one decision
             log (`makeDecisionLog`, with `environment`, `capacity` and `redaction: redact`) and one port-call
             collector for the call, each memoised with `Effect.cached` so that every runtime that builds
             `layer` or `routes` reads the same instances, and it MUST hold them in the returned value and in
             no global. `layer` MUST carry the log's `DecisionSink` and the collector's tracer; `routes` MUST
             carry the guarded routes and keep `SubjectExtractor` in its requirements; `ingest` MUST feed the
             served log, with the environment label it is given.

REQUIREMENT: Every route MUST be guarded by `permission` and `policy` (default `hasPermission(permission)`), and
             each grant route also by its own option's permission (`remedies`, ADR-QD-246; `whoCan` and `whyNot`,
             ADR-QD-248). With `deployment: "development"` it MUST mount `decisions`, `backlog`, `permissions` and
             `diagnostics`, and each of `remedies`, `whoCan` and `whyNot` whose option is given, so up to seven.
             With `deployment: "production"` it MUST mount exactly the routes `allowInProduction` names, in the
             fixed order decisions, backlog, permissions, diagnostics, remedies, whoCan, whyNot (`ROUTE_ORDER`),
             once each however often one is named, and
             a route not named MUST answer 404. The list names exposure and never relaxes the guard: a named
             route still refuses a reader without the permission with 403. A `cors` option MUST be given the
             same list of mounted routes.

REQUIREMENT: The diagnostics read MUST be built always (the client's probe needs it) and MUST carry the served log's
             `environment` and `epoch` (BEH-QD-961).
```

> Superseded 2026-12-15 (CCR-QD-617): the options listing ended at `prefix`, then `cors`, `reauth` and `services`, and the
> requirement read "With `deployment: 'development'` it MUST mount `decisions`, `backlog`, `permissions` and `diagnostics`
> … in the fixed order decisions, backlog, permissions, diagnostics". Phases 124 and 126 added the `remedies`, `whoCan` and
> `whyNot` grants, each a route behind its own permission (`packages/devtools/src/server/DevtoolsServer.ts`).

The two calls, server then client, in the form a host writes them. The server file composes the preset into a router; the client
file is one element.

```typescript
import { NO_REDACTION, permission } from "@qadi/core";
import { PermissionRegistryLive, subjectExtractorBearer } from "@qadi/http";
import { devtoolsServer } from "@qadi/devtools/server";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as HttpRouter from "effect/http/HttpRouter";
import * as HttpServer from "effect/http/HttpServer";

const viewer = permission("devtools", "read");

// Call one, on the server: the log, the collector and the four guarded routes.
const server = devtoolsServer({
  environment: "App",
  redact: NO_REDACTION,
  permission: viewer,
  deployment: "development",
});

/** Provided to whatever evaluates, so the log sees every decision. */
export const sink = server.layer;

/** The guarded routes, served through the host's router. */
export const { handler } = HttpRouter.toWebHandler(
  server.routes.pipe(
    Layer.provideMerge(PermissionRegistryLive),
    Layer.provideMerge(subjectExtractorBearer(() => Effect.die("no subject extractor in this example"))),
    Layer.provideMerge(HttpServer.layerServices),
  ),
);
```

```tsx
import { QadiDevtools } from "@qadi/devtools-ui/react";

// Call two, in the browser: the stream, the diagnostics reading, the role graph and the layout are the preset's.
export const Dock = () => <QadiDevtools url="/api" />;
```

`@qadi/http` is an **optional peer** of `@qadi/devtools` (`workspace:^`, used only by `./server`), so no headless consumer's graph
holds it. A deployment that gives the production server no `allowInProduction` does not compile (BEH-QD-960). The three examples
read their own build mode and pass it as `deployment`, which an example may and `packages/*/src` may not: the Next newsroom reads
`process.env.NODE_ENV` and pins the one returned value per process (a Route Handler and a Server Component are different module
graphs), the Effect UI newsroom reads `NODE_ENV` through `Config`, and in production each names `decisions` and `diagnostics`.

Pinned by `packages/devtools/test/server/DevtoolsServer.test.ts` (the four routes in development, exactly the named ones in
production with a 404 for the rest, a list that repeats a name mounting it once, a backlog read across two runtimes, `ingest`
reaching the served log), `packages/devtools/test/surface.test.ts` (the entry point's value), `packages/devtools/test/manifest.test.ts`
(three entry points), `examples/nextjs-newsroom/test/devtools-routes.test.ts` and
`examples/effect-ui-newsroom/test/devtools-routes.test.ts` (an allowed reader gets 200 and a body that decodes, another gets 403, an
edge record forwarded through `ingest` is read back labelled), and gate 14 (`scripts/check-package-install.mjs`), whose consumer
compiles the fence above against the packed `.d.ts` and serves a permitted reader 200 and an anonymous one 403. Specified in
ADR-QD-245.

## BEH-QD-960: `devtoolsServer` refuses to build without a declared redaction, permission and deployment, and refuses production without a named route list

> **Decision:** [ADR-QD-245](../decisions/245-devtools-in-two-calls-a-server-preset-a-client-preset-and-on-demand-production-loading.md) ·
> **Requirement:** DVPRE-01, DVPRE-05 ·
> **Invariant:** [INV-QD-481](../invariants.md#inv-qd-481-a-production-server-mounts-only-the-routes-it-names-and-each-stays-guarded)

```
REQUIREMENT: `redact`, `permission` and `deployment` MUST be required, with no default, and `"production"` MUST
             require a non-empty `allowInProduction`. Omitting one of them, or declaring production without the
             list, MUST NOT compile. The development member types `allowInProduction` as `never`, so a value
             typed `"development" | "production"` fails both members and MUST NOT compile either. `NO_REDACTION`
             MUST be written out to declare none.

REQUIREMENT: For a caller the type system does not bind (untyped, or `any`), `devtoolsServer` MUST throw an `Error`
             at the call, before any layer exists, whose message names the field and the expected shape and never
             echoes an object, so a redaction, a header or a token cannot reach it. It MUST refuse: an
             `environment` that is not a string, a `redact` that is not a redaction (an object with `resource` and
             `subjectAttributes`), a `permission` that is not an object, a `deployment` outside `"development"`
             and `"production"`, a production `allowInProduction` that is not a non-empty array, a route name
             outside `decisions`, `backlog`, `permissions`, `diagnostics`, `remedies`, `whoCan` and `whyNot`, a grant
             route named for production without its option, a grant option whose `permission` is not an object,
             and a `capacity` that is not an integer from 1 to 10,000.
```

> Superseded 2026-12-15 (CCR-QD-617): "…a route name outside `decisions`, `backlog`, `permissions` and `diagnostics`, and a
> `capacity` …". The route list is the seven of `DevtoolsRoute`, and the grant options are refused the same way.

The refusal is at the call and not in the layer's error channel, so a server that builds layers lazily per request (a Next Route
Handler) fails at module load and never at the first request. The capacity bound is twice the 5,000-record backlog the keyboard
journeys load, so one backlog answer and one process's ring stay bounded; the log's own check stays the lower bound. `permission`
guards the read capability: the stream, the backlog, the registry and the diagnostics reading. A phase that adds a capability adds
its own field and its own permission; a `permissions` bag now would be a widening for fields that do not exist yet.

Pinned by `packages/devtools/test/server/DevtoolsServer.test.ts` (a `toThrow` for each of `environment`, `redact`, `permission`,
`deployment`, `allowInProduction` and `capacity`) and `packages/devtools/test/server/DevtoolsServer.tst.ts` (seven negative
`toBeCallableWith` pins, each with a positive twin: the omitted `redact`, `permission` and `deployment`, production without
`allowInProduction`, `allowInProduction: []`, and a union-typed `deployment` with and without the list; counted by
`NOT_CALLABLE_PIN_BUDGET`), `packages/devtools/test/surface.tst.ts` (exact shapes of `DevtoolsServerOptions`, `DevtoolsDeployment`
and `DevtoolsServer`) and gate 14 (`scripts/check-package-install.mjs`), whose consumer holds three `@ts-expect-error` lines. Specified in ADR-QD-245.

## BEH-QD-961: A log states its epoch, and the diagnostics wire carries the log's identity so the dock's foreign-log case is exact

> **Decision:** [ADR-QD-245](../decisions/245-devtools-in-two-calls-a-server-preset-a-client-preset-and-on-demand-production-loading.md) ·
> **Requirement:** DVPRE-01, DVPRE-02

```ts
// packages/core/src/DecisionLog.ts: the log's own epoch, the one its cursors carry
export interface DecisionLog { readonly epoch: number; /* … */ }
// packages/devtools/src/model/DiagnosticsWire.ts: two optional keys, written both or neither
export interface DiagnosticsReadOptions { readonly log?: { readonly environment: string; readonly epoch: number } | undefined; /* … */ }
// packages/devtools/src/model/Diagnostics.ts
export interface DiagnosticsReading { readonly log?: { readonly environment: string; readonly epoch: number } | undefined; /* … */ }
```

```
REQUIREMENT: `DecisionLog.epoch` MUST equal the epoch every cursor the log hands out carries. A diagnostics read built
             with a `log` MUST write `environment` and `epoch` as two optional top-level keys of the wire, both
             or neither (one spread of one object), and a read built with none MUST write neither, leaving the
             body the phase before wrote. The keys MUST be decoded through `untrustedDecoder` strictly (a string
             and a finite number): a wrong-typed key is `Malformed`.

REQUIREMENT: A reading MUST carry `log` only when BOTH keys are present; a body with one key reads as no identity.
             The dock model MUST name a reading taken from another process by that environment label (and by
             `Server` when there is none), and MUST key the `ForeignLog` baseline by epoch: a reading whose epoch
             differs from the baseline's is another log, so the baseline is retaken and the earlier calls never
             count. With either epoch absent, the earlier rule (BEH-QD-947's `ForeignLog` case) MUST hold unchanged.
```

**Why the comparison is with the baseline and not the stream.** The stream names its epoch only on record frames, and
`ForeignLog` applies only while no record has arrived, so a comparison against the stream could never fire. The baseline is the
earliest reading of the wait, taken in the same clock the reading names. The unchanged `UNTRUSTED_DECODE_BUDGET` is what shows no
new decode site was added.

Pinned by `packages/core/test/DecisionLog.test.ts` (the log states its own epoch, the one its first cursor carries),
`packages/devtools/test/model/DiagnosticsWire.test.ts` (an identity round trip, no `log` option writes neither key, wrong-typed
keys are `Malformed`, a body with both keys and one with neither decode), `packages/devtools/test/model/RemoteDiagnostics.test.ts`
(the model names a reading taken from that server by the server's own label, one-key identities read as none) and
`packages/devtools/test/model/Explanation.test.ts` (the foreign-log baseline is keyed by the log's epoch). Specified in
ADR-QD-245.

## BEH-QD-962: `fetchDiagnostics` reads the diagnostics route with one request and answers a closed union

> **Decision:** [ADR-QD-245](../decisions/245-devtools-in-two-calls-a-server-preset-a-client-preset-and-on-demand-production-loading.md) ·
> **Requirement:** DVPRE-02

```ts
// packages/devtools/src/model/RemoteDiagnostics.ts, from "@qadi/devtools"
export interface FetchDiagnosticsOptions {
  readonly url: string;
  readonly httpClient: Layer.Layer<HttpClient.HttpClient>;
  readonly headers?: Effect.Effect<Headers.Input> | undefined;
  readonly credentials?: RequestCredentials | undefined;
}
export type RemoteDiagnostics = Data.TaggedEnum<{
  Read: { readonly reading: DiagnosticsReading };
  Refused: { readonly status: number };
  Unreachable: {};
}>;
export const fetchDiagnostics: (options: FetchDiagnosticsOptions) => Effect.Effect<RemoteDiagnostics>;
```

```
REQUIREMENT: `fetchDiagnostics` MUST send one `GET` of exactly `url`, with `cache: "no-store"` and
             `redirect: "manual"` and, when given, `credentials`, laid over the `FetchHttpClient.RequestInit` in
             the caller's context rather than in its place (a host's other fields are kept), with the host's
             `headers` run for that call and never placed in the URL, and no trace context. The answer MUST be `Read` only for an exact 200 whose body decodes through
             `decodeDiagnostics` (a reading, its port calls rebuilt through each port description's own
             question and answer structs); `Refused { status }` for any other status, an opaque redirect (status
             0) and a body that does not decode; and `Unreachable` for a transport error and for a host `headers`
             effect that dies or fails, with no request made. It MUST never fail in its error channel or die for
             the host's `headers`, and an interruption MUST pass through.
```

`RemoteDiagnostics` is exported as a type; a caller matches on `_tag`. The same function is the on-demand mount's probe
(BEH-QD-967), so the probe and the client preset's reading cannot read a status two ways.

Pinned by `packages/devtools/test/model/RemoteDiagnostics.test.ts` (each of 200, 403, 500, 302, 0, 201, 204, non-JSON, an unknown
key, a too-deep body and a transport error; a dying `headers` effect; per-call headers; no header in the URL; the one-key identities; the wire's port-call
and activity rows rebuilt), `packages/devtools/test/surface.test.ts` and `packages/devtools/test/surface.tst.ts` (the value and the
two types) and gate 14 (`scripts/check-package-install.mjs`, the packed value called once for a decodable 200 and once for a 403). Specified in ADR-QD-245.

## BEH-QD-963: The client preset gives one `url` the stream, the merge, the diagnostics reading and the role graph, and the options are eighteen

> **Decision:** [ADR-QD-245](../decisions/245-devtools-in-two-calls-a-server-preset-a-client-preset-and-on-demand-production-loading.md) ·
> **Requirement:** DVPRE-02, DVPRE-05 ·
> **Invariant:** [INV-QD-479](../invariants.md#inv-qd-479-mountdevtools-and-its-wrappers-decide-no-authorization-question)

```ts
// packages/devtools-ui/src/Options.ts, from "@qadi/devtools-ui"
export interface MountDevtoolsOptions {
  readonly url?: string | undefined;
  readonly headers?: Effect.Effect<Headers.Input> | undefined;
  readonly credentials?: RequestCredentials | undefined;
  readonly source?: DockModelInputs["source"];
  readonly catalogue?: DockModelInputs["catalogue"];
  readonly gates?: DockModelInputs["gates"];
  readonly questions?: DockModelInputs["questions"];
  readonly questionsIntervalMillis?: DockModelInputs["questionsIntervalMillis"];
  readonly diagnostics?: DockModelInputs["diagnostics"];
  readonly ports?: DockModelInputs["ports"];
  readonly onInvalidate?: (() => void) | undefined;
  readonly capacity?: DockModelInputs["capacity"];
  readonly shell?: ShellOptions | undefined;
  readonly subjectKey?: string | undefined;
  readonly onLoad?: ((outcome: DevtoolsLoad) => void) | undefined;
  readonly testExport?: { readonly catalog: TestExportCatalog } | undefined; // BEH-QD-1001
  readonly subjects?: DockModelInputs["subjects"]; // BEH-QD-1021
  readonly upstreams?: ReadonlyArray<string> | undefined; // BEH-QD-1059
}
export interface DevtoolsHandle {
  readonly configure: (options: MountDevtoolsOptions) => void;
  readonly open: () => void;
  readonly unmount: () => void;
}
```

```
REQUIREMENT: `MountDevtoolsOptions` MUST be exactly the eighteen options above, each typed from its source (`testExport`, the sixteenth, is ADR-QD-247's: the catalogue module and export name an exported test imports the policy from, BEH-QD-1001; `subjects`, the seventeenth, is ADR-QD-248's: the host's subject directory, which the mount hands to the model and never calls, BEH-QD-1021; `upstreams`, the eighteenth, is ADR-QD-249's: the labels of the upstreams a CLI-served dock reads, at most `MAX_UPSTREAMS` (16), which the mount keeps out of the model and hands to the status strip, BEH-QD-1059);
             `unknownParents` and `reading` MUST NOT be options (the mount derives both). A `url` that is not a
             non-empty string, `headers` that are not an `Effect`, `credentials` that is not `"omit"`,
             `"same-origin"` or `"include"`, an `onLoad` that is not a function, a `testExport` that is not a record with a `catalog` whose `module` and `exportName` are non-empty strings, a `subjects` that is not a record with a `list` function, and an `upstreams` that is not an array of strings or holds more than 16 labels MUST be
             refused with an `Error` naming the field, at mount before any host is created and at `configure`
             before anything moves.

REQUIREMENT: Given `url`, the mount MUST read the decision stream at `url` plus `devtoolsPath("decisions")` through
             `sourceFromStream` over `FetchHttpClient`, with the host's `headers` run per attempt, and MUST merge
             it with an in-process `source` through `mergeSources`; with no `url` it MUST use the host's `source`
             untouched. It MUST read `url` plus `devtoolsPath("diagnostics")` through `fetchDiagnostics` at once
             and then every `diagnostics.intervalMillis` (the diagnostics default when none), hand a `Read`
             answer's reading to the model in the place of the host's own, and clear it on any other answer, so
             no card is made from a failed read. Both paths MUST come from `@qadi/http`'s `devtoolsPath`, so a
             client and a route cannot drift, and a trailing slash on `url` MUST NOT make a `//`. The source MUST
             be built again only when `url`, `headers`, `credentials` or `source` changes identity, and the poll
             restarted by `configure` only when its target changes, so a poll answer never restarts the stream.
             `credentials`, when given, MUST be the stream's, the poll's and the on-demand probe's alike.

REQUIREMENT: The mount MUST resolve `catalogue.roles` with `resolveRoleGraph` and hand the Roles tab the dropped
             parents, with no host code; a duplicate definition is caught like a cycle. `DevtoolsHandle.open()`
             MUST open a collapsed dock Expanded with focus on the selected tab, do nothing when it is already
             open, never close it, and do nothing after `unmount`.
```

The preset decides nothing: it folds no record, orders none and wraps no verdict; the timeline folds duplicates and orders by
`storedRecordOrder`, and `fetchDiagnostics` owns every reading of a status. `url` is a host constant and is never read from the
page, and the same-origin cookie authenticates through `FetchHttpClient`, a cookie across origins through `credentials: "include"`
(which also needs the server's `cors` option with `credentials: true`), while a token travels in `headers`. `DockModelInputs`
stays public for a host that builds the model itself and is no longer spread into the mount's options. The mount's own options
(`IslandOptions`, with the internal `reading` and `unknownParents`) are package-private, so tests that hand a reading run unchanged.

Pinned by `packages/devtools-ui/test/Preset.test.ts` (a stubbed stream frame is a Log row and a stubbed 200 reads `sink present`
with exactly the two URLs requested; `credentials` reaching the stream and the poll; the merge with an in-process source; an empty dock; a failed poll clearing the reading; a long
label), `packages/devtools-ui/test/Options.test.ts` (each refusal and its message), `packages/devtools-ui/test/RoleGraph.test.ts`
(the dropped-parents line from a catalogue with no host code), `packages/devtools-ui/test/Mount.test.ts` (`open()`),
`packages/devtools-ui/test/surface.tst.ts` (the exact keys of `MountDevtoolsOptions` and the `DevtoolsHandle` shape) and gate 14 (`scripts/check-package-install.mjs`).
Specified in ADR-QD-245.

## BEH-QD-964: A new `subjectKey` closes the dock's run and draws the next subject's, and no record of one subject shows under the next

> **Decision:** [ADR-QD-245](../decisions/245-devtools-in-two-calls-a-server-preset-a-client-preset-and-on-demand-production-loading.md) ·
> **Requirement:** DVPRE-02 ·
> **Invariant:** [INV-QD-484](../invariants.md#inv-qd-484-a-record-held-under-one-subject-key-is-never-shown-under-the-next)

```ts
// packages/devtools-ui/src/Options.ts: MountDevtoolsOptions.subjectKey
readonly subjectKey?: string | undefined;
```

```
REQUIREMENT: A `configure` that changes `subjectKey` MUST close the mounted run (the model, the stream, the poll, the
             lens and the drawn tree, in a child scope of the mount's) and draw the next subject's over a fresh
             stream, a fresh reading and `headers` run again. Before the next subject's first record the log, the
             selection and the filter MUST be empty and the connection MUST read connecting. A `configure` with
             the same key MUST configure the running model as it always did, and one `configure` with the same
             options twice MUST make one stream request.

REQUIREMENT: A rebuild MUST keep the host element, the shadow root, the shell, the toggle chord, the open state, the
             selected tab and the preferences. It MUST land focus on the selected tab only when focus was inside
             the dock, MUST leave focus on the page alone, and MUST announce nothing. An unmount during a rebuild
             MUST leave no host.

REQUIREMENT: The next run's model MUST take its inputs synchronously, so a refused input throws from `configure` with
             the drawn dock untouched (a run that did not open in that synchronous step MUST throw a defect instead, so a
             refusal is never lost to a later turn); the replaced run's poll stops at once; and the previous scope closes before
             the next run is drawn.
```

The key is opaque: a host keys on the subject's id and never on the subject object, whose identity churn would reopen the stream
on every render. A rebuild opens the next run before it closes the previous scope, so one consequence is that the next subject's
stream request may start before the previous one has closed; nothing of the previous subject is drawn after that.

Pinned by `packages/devtools-ui/test/SubjectRebuild.test.ts` (the open dock, a collapsed pill, focus inside and outside the
dock, the same key twice, an unmount during a rebuild, the selected tab carried, and an empty log and the connecting card before
the next record), `packages/devtools-ui/test/react/QadiDevtools.test.tsx` and `packages/devtools-ui/test/effect-ui/DevtoolsMount.test.ts`
(a subject switch through each wrapper). Specified in ADR-QD-245.

## BEH-QD-965: `<QadiDevtools url="/api" />` inside a `QadiProvider` is the whole React setup

> **Decision:** [ADR-QD-245](../decisions/245-devtools-in-two-calls-a-server-preset-a-client-preset-and-on-demand-production-loading.md) ·
> **Requirement:** DVPRE-02, DVPRE-05 ·
> **Invariant:** [INV-QD-479](../invariants.md#inv-qd-479-mountdevtools-and-its-wrappers-decide-no-authorization-question)

```ts
// packages/react/src/DevtoolsFeed.ts, from "@qadi/react"
export interface ProvidedDevtoolsFeed {
  readonly gates: GateRegistry;
  readonly onInvalidate: () => void;
  readonly questions: () => ReadonlyArray<AskedQuestion>;
  readonly diagnostics: DevtoolsDiagnosticsFeed;
  readonly subjectKey: string | undefined;
  readonly sandbox: SandboxSeam | undefined;
}
export const useProvidedDevtoolsFeed: () => ProvidedDevtoolsFeed | undefined;
// packages/devtools-ui/src/react/QadiDevtools.tsx, from "@qadi/devtools-ui/react" ("use client")
export type QadiDevtoolsProps = MountDevtoolsOptions;
```

```
REQUIREMENT: `useProvidedDevtoolsFeed` MUST read the enclosing `QadiProvider` without throwing: it MUST answer
             `undefined` outside a provider and the provider's `gates`, `questions`, `onInvalidate`, `diagnostics`
             (`{ layer }`), subject key and `sandbox` seam (live only under `development`, ADR-QD-248) inside one. Every hook MUST run whether or not there is a provider. It
             MUST mount and write the provider's own invalidate atom itself, since `useInvalidate` throws outside
             a provider.

REQUIREMENT: `QadiDevtools` MUST build its options as the provider's feed overlaid by every prop that is not
             `undefined`, shallowly and field by field: an explicit prop wins, an `undefined` prop leaves the
             provider's value, and an explicit `diagnostics` replaces the provider's `{ layer }` whole. The
             result MUST be memoised on the props object and the provider's feed, which is itself memoised on
             its fields, so a render that hands the same props object and an unchanged feed calls no
             `configure`, and a subject that keeps its id and changes other attributes changes nothing; a parent
             that renders again hands a new object and `configure` compares per field. A change of the subject
             key MUST rebuild the dock (BEH-QD-964). The wrapper MUST still only forward: it reads values,
             never decides.
```

> Superseded 2026-12-15 (CCR-QD-617): the feed listed `gates`, `onInvalidate`, `questions`, `diagnostics` and `subjectKey`
> only. Phase 126 added `sandbox`, which `QadiDevtools` hands the island as a package-private input no prop can name.

`@qadi/react` is an **optional peer** of `@qadi/devtools-ui` (`workspace:^`, used only by `./react`) and a dev dependency;
`@qadi/devtools` stays free of `@qadi/react`, and `@qadi/react` does not depend on `@qadi/devtools-ui`. The
`devtools-ui-imports` rule counts `@qadi/react` as React: admitted in `src/react/`, `test/react/` and `test/host-kinds/` only
(INV-QD-478).

Pinned by `packages/react/test/DevtoolsFeed.test.tsx` (three hook cases: inside a provider, outside one, the invalidation write),
`packages/react/test/surface.test.ts` (the value), `packages/devtools-ui/test/react/QadiDevtools.test.tsx` (the provider's feed, an
explicit prop winning, an `undefined` prop, no provider, a subject switch emptying the log, an identical re-render, each shown by
mutation) and `packages/devtools-ui/test/host-kinds/HostKinds.test.tsx` (the wrapper's allowed set is `react` and `@qadi/react`).
Specified in ADR-QD-245.

## BEH-QD-966: `devtoolsMount({ url, gates, subjectKey })` is the Effect UI setup, and it derives the asked questions from the gate registry

> **Decision:** [ADR-QD-245](../decisions/245-devtools-in-two-calls-a-server-preset-a-client-preset-and-on-demand-production-loading.md) ·
> **Requirement:** DVPRE-02, DVPRE-05 ·
> **Invariant:** [INV-QD-479](../invariants.md#inv-qd-479-mountdevtools-and-its-wrappers-decide-no-authorization-question)

```ts
// packages/devtools-ui/src/effect-ui/DevtoolsMount.ts, from "@qadi/devtools-ui/effect-ui"
// One optional arg per MountDevtoolsOptions key (a mapped type ties the names), plus the catalog.
export const devtoolsMount: Mount.Factory<
  { readonly [K in keyof MountDevtoolsOptions]?: NonNullable<MountDevtoolsOptions[K]> } &
    { readonly catalog?: Pick<PolicyCatalog<Readonly<Record<string, Policy>>>, "resolve"> }
>;
```

```
REQUIREMENT: `devtoolsMount` MUST take the eighteen options as flat optional args plus `catalog`, each arg declared with
             the narrowest runtime guard for its type and compared by identity; the body MUST be `mountDevtools`
             acquired in a scope with `unmount` as the release, on the client only. A changed arg, `subjectKey`
             included, MUST reach the island's `configure` through `changes`, which compares the args by identity
             as a whole, so a subject switch rebuilds the dock (BEH-QD-964).

REQUIREMENT: Given `gates` and `catalog` and no `questions`, the mount MUST derive the asked questions from the
             registry: each `GatePolicy.Ref` instance resolved through `catalog.resolve`, an unresolvable ref
             skipped, and one question for every `gateKeyOf` key. An explicit `questions` MUST win.
```

`catalog` is typed by the one member the derivation reads (`resolve`), because a catalog typed by its own names does not assign to
the wide `PolicyCatalog` (its generic `ref` is invariant in the names); every `PolicyCatalog` is accepted. The gate-registry-to-
questions derivation that BEH-QD-956 recorded as a known gap, which the newsroom example wrote by hand, moved into the preset.

Pinned by `packages/devtools-ui/test/effect-ui/DevtoolsMount.test.ts` (a registry with two same-question gates and one unresolvable
ref lists one question; an explicit `questions` lists two; a changed `subjectKey` empties the open log before the next record),
`packages/devtools-ui/test/surface.tst.ts` (the args' keys and the types of four of them) and
`packages/devtools-ui/test/host-kinds/HostKinds.test.tsx` (one host through the one mount record, and the wrapper's imports). Specified
in ADR-QD-245.

## BEH-QD-967: The on-demand mount draws nothing until the diagnostics route answers 200, then loads the dock once

> **Decision:** [ADR-QD-245](../decisions/245-devtools-in-two-calls-a-server-preset-a-client-preset-and-on-demand-production-loading.md) ·
> **Requirement:** DVPRE-03 ·
> **Invariant:** [INV-QD-482](../invariants.md#inv-qd-482-no-dock-code-is-requested-before-an-exact-200-whose-body-decodes),
> [INV-QD-479](../invariants.md#inv-qd-479-mountdevtools-and-its-wrappers-decide-no-authorization-question)

```ts
// packages/devtools-ui/src/Options.ts, from "@qadi/devtools-ui": the closed outcome onLoad is told
export type DevtoolsLoad = Data.TaggedEnum<{
  Loaded: {};
  Refused: { readonly status: number };
  Failed: { readonly stage: "probe" | "chunk" | "options" };
}>;
```

```
REQUIREMENT: The on-demand mount (`src/mount/OnDemand.ts`) MUST draw nothing before activation and MUST hold only the
             toggle-chord listener (matched by `event.code`, capture phase) and its handle. Its states are Dormant,
             Probing, Loading and Loaded. The chord or `open()` MUST start one probe: `fetchDiagnostics` of `url`
             plus `devtoolsPath("diagnostics")` with the host's `headers`. Outside Dormant a chord or `open()`
             MUST be ignored, so one request is in flight.

REQUIREMENT: Only a `Read` answer (an exact 200 whose body decodes) MAY load the dock, by one `import()` with a
             string-literal specifier of the eager module. Any other answer MUST fetch nothing and return the
             mount to Dormant at once, not retried until the next activation. Without `url` the mount MUST never
             load the dock, and a chord or `open()` MUST tell `onLoad` `Failed { stage: "probe" }` and make no request. No answer is kept: every activation probes again.

REQUIREMENT: Every outcome MUST be told to `onLoad` as a `DevtoolsLoad`: `Loaded`; `Refused { status }` for a status
             other than 200, a body that does not decode, and an opaque redirect (status 0); `Failed { stage:
             "probe" }` for a network failure, a `headers` effect that dies and a chord or `open()` with no `url`; `Failed { stage: "chunk" }` for a failed import; `Failed { stage:
             "options" }` for a model that refuses the options at load. The library MUST print nothing. The state MUST be written before the
             callback runs, so a host's `onLoad` that throws cannot strand the mount in Probing; its error MUST be
             reported to the page's error handler (rethrown on a fresh microtask) and never thrown into the mount.
             The error of a model that refuses the options at load, which names the field, MUST be reported the
             same way, so the outcome `Failed { stage: "options" }` does not read as a failed chunk and does not hide the host's typo.

REQUIREMENT: The loaded dock MUST be opened Expanded before its first render (no pill is drawn), MUST replace the
             on-demand handle in the element's record, and MUST leave exactly one `keydown` listener. Focus MUST
             land on the selected tab only while focus is still on the element that held it when the chord was
             pressed, or on `body`, read through open shadow roots, and at the renderer's first commit (BEH-QD-1079).
```

> Superseded 2026-12-15 (CCR-QD-617): "…and only as long as the tab is found within ten frames of the first render." The
> frame count (`FOCUS_FRAMES`) is gone: focus waits for the renderer's first commit and counts no frame.

**Edges** (the activation number). Each probe and load is an activation with a number from a counter in the mount's closure. A
probe or a load that settles after its number is no longer current reports nothing, loads nothing and mounts nothing, and
`unmount` bumps the number so no `import()` starts after it. A change of `subjectKey` while Probing or Loading supersedes the
activation and probes again under the new key; one while the dock is open or collapsed (Loaded) tears the dock down, re-records
the on-demand handle, re-arms the one chord listener and probes at once, staying Dormant when the dock was collapsed; one while
Dormant changes nothing; and a `configure` with no change of key is forwarded to the
loaded dock. A `configure` that changes `url` or `headers` while Probing or Loading supersedes the activation the same way and
probes again with the new ones, so the dock only ever loads over options its own probe checked; a `url` removed meanwhile
returns the mount to Dormant. An open dock torn down by a subject change returns focus to its tab only if the dock held it. A
superseded activation reports nothing to `onLoad`: a stale outcome belongs to no subject.

A probe is not an authorization decision of the mount's: the route re-authorizes the viewer, the mount reads the answer
(INV-QD-479). The on-demand mount holds the host's `options` object while Dormant, needed to hand them to the dock at the 200,
and holds no record or decision. Probing at page load was rejected (every visitor would pay a request for a tool almost none may
open), as was a visible launcher before the probe (dock code before authorization).

Pinned by `packages/devtools-ui/test/OnDemand.test.ts` (a 200 loads the chunk once and opens the dock; a 403 loads nothing; each
outcome reaches `onLoad`; a throwing `onLoad`; a second chord during a probe; the focus rule), `packages/devtools-ui/test/OnDemand.subject.test.ts`
(a late probe answer mounts nothing, each subject-change row, a `url` or `headers` changed or a `url` removed mid-probe, the deep active
element through open shadow roots, an unmount mid-probe), `packages/devtools-ui/test/Options.test.ts` (`onLoad` refused when not a function), `packages/devtools-ui/test/surface.tst.ts`
(`DevtoolsLoad`, `onLoad`), `examples/plain-page/e2e/production.spec.ts`, `examples/nextjs-newsroom/e2e/production.spec.ts` and
`examples/effect-ui-newsroom/e2e/devtools.spec.ts` (Dormant at load, loaded by permission, a 403 and no dock). Specified in
ADR-QD-245.

## BEH-QD-968: The `#mount` import condition resolves the eager mount under `development` and the on-demand mount under every other

> **Decision:** [ADR-QD-245](../decisions/245-devtools-in-two-calls-a-server-preset-a-client-preset-and-on-demand-production-loading.md) ·
> **Requirement:** DVPRE-03, DVPRE-05 ·
> **Invariant:** [INV-QD-482](../invariants.md#inv-qd-482-no-dock-code-is-requested-before-an-exact-200-whose-body-decodes)

```ts
// packages/devtools-ui/package.json "imports"; keys in this order
// "#mount": { "types", "bun": { "development": "./src/mount/Eager.ts", "default": "./src/mount/OnDemand.ts" },
//             "development": "./lib/mount/Eager.js", "default": "./lib/mount/OnDemand.js" }
```

```
REQUIREMENT: `@qadi/devtools-ui` MUST declare `#mount` in `imports` with the keys `types`, `bun`, `development`,
             `default`, in that order. The `development` condition MUST yield the eager mount and every other
             condition (a production build, Node without flags, a test runner that does not set `development`, an
             unknown toolchain) the on-demand one, Vitest and the other Vite-based runners resolving
             `development` unless `NODE_ENV` is `production`, `bun` resolving `src` under the same two rules. `MountDevtools.ts` MUST import the
             mount through `#mount` and re-export a binding annotated with the public signature, so all three
             entry points (`.`, `./react`, `./effect-ui`) take one switch. The package's own tests MUST resolve
             `#mount` to the eager source (a `vitest` alias).
```

**Why it inverts effect's own `#ui/dev` precedent.** Effect resolves its development file by default and its production file
only under an explicit `production` condition: a toolchain that says nothing gets the checks. Here the unsafe outcome is the
eager one, so the default is on-demand and only a toolchain that says `development` (Vite dev, `next dev`, webpack in
development mode) gets the eager mount. A `production` condition for the on-demand module was rejected: an unconditioned consumer
would get the dock eagerly, the accident this decision exists to prevent. A flag on the mount was rejected too: library source
cannot read the build mode (AGENTS.md section 6). A toolchain that sets `development` in a production build gets the eager mount;
that is the host's duty, bounded because every byte the dock shows comes through a guarded route.

Pinned by gate 14 (`scripts/check-package-install.mjs`, check 3e: the packed manifest's `imports["#mount"].default` names the
on-demand file, the island resolves `lib/mount/OnDemand.js` by default and `lib/mount/Eager.js` under `--conditions=development`,
and check 3d's eager probe runs under that condition), `packages/devtools-ui/test/OnDemand.test.ts` and
`packages/devtools-ui/test/Mount.test.ts` (the two mounts through one record). Specified in ADR-QD-245.

## BEH-QD-969: The presets write nothing to a global object and mint no `Symbol.for` key

> **Decision:** [ADR-QD-245](../decisions/245-devtools-in-two-calls-a-server-preset-a-client-preset-and-on-demand-production-loading.md) ·
> **Requirement:** DVPRE-03 ·
> **Invariant:** [INV-QD-483](../invariants.md#inv-qd-483-no-package-source-writes-a-property-of-a-global-object-or-mints-a-symbolfor-key)

```
REQUIREMENT: The on-demand and eager mounts MUST keep their state in closures and the existing module-scope `const`
             `WeakMap` (`MountRecord.ts`). No property MAY be written to `globalThis`, `window`, `self`, `global`, `top`, `parent`, `frames`,
             `opener` or `document.defaultView`, no `Symbol.for` key MAY be minted, and no hook object MAY exist. Loading the
             dock MUST add no own property name and no own symbol to the page's global object.

REQUIREMENT: `scripts/check-house-style.mjs`'s `no-global-write` rule MUST refuse, in `packages/*/src`, each write form
             of those targets (an assignment of any operator, `++` and `--`, `delete`, a destructuring or loop
             target, and the calls `Object.assign`, `Object.defineProperty`, `Object.defineProperties`,
             `Object.setPrototypeOf`, `Reflect.set`, `Reflect.defineProperty`, `Reflect.deleteProperty` and
             `Reflect.setPrototypeOf`) and any `Symbol.for` call. It MUST have no budget, because there is no legitimate write to budget.
```

The rule reads each file through TypeScript's own parse (`scripts/lib/global-write-scan.mjs`, run as a child under a timeout), is
scope-aware (a parameter, `var`, `let`, `const`, function, class, import, `catch` and loop binding named like a global shadows it),
and proves itself on every run with 52 plants (40 forms and 12 controls, `globalWritePlants`), failing as `[no-global-write-self-test]` if one
expectation changes; an empty walk or a failed scan fails as `[no-global-write-scan]`. Not read, and stated in the scan's header:
an alias of a global, a computed key or method, a `declare`d global, and anything only the checker can find. Each example's
production e2e diffs the page's own global names and symbols before and after the load, because the rule alone does not see a
dependency's write.

> Superseded 2026-12-15 (CCR-QD-617): "…with 45 plants (34 forms and 11 controls)". The plants grew with the rule.

Pinned by `scripts/check-house-style.mjs` (the rule and its plants, run by `pnpm check`'s house-style step), and the global-diff
specs of `examples/plain-page/e2e/production.spec.ts`, `examples/nextjs-newsroom/e2e/production.spec.ts` and
`examples/effect-ui-newsroom/e2e/devtools.spec.ts`. Specified in ADR-QD-245.

## BEH-QD-970: The dock renderer carries one sentinel, and three checks prove it is absent from every initial bundle

> **Decision:** [ADR-QD-245](../decisions/245-devtools-in-two-calls-a-server-preset-a-client-preset-and-on-demand-production-loading.md) ·
> **Requirement:** DVPRE-03, DVPRE-05 ·
> **Invariant:** [INV-QD-482](../invariants.md#inv-qd-482-no-dock-code-is-requested-before-an-exact-200-whose-body-decodes)

```
REQUIREMENT: The dock renderer (`src/dock/Renderer.tsx`) MUST write the string `qadi-dock-renderer` as the value of
             the `data-qadi-renderer` attribute on the container it appends to the dock's root, so a minifier cannot
             drop it as dead code, and the string MUST appear once in `packages/devtools-ui/src`.

REQUIREMENT: In the packed artifact (gate 14, `scripts/check-package-install.mjs`, check 3e), the static import closure of each entry point's file and of
             `#mount`'s `default` MUST hold no sentinel, and the closure of the on-demand mount's one `import()`
             MUST hold it in exactly one file; zero holders fails, so a renamed sentinel cannot pass empty.

REQUIREMENT: In each Vite example's build output, `scripts/check-bundle-sentinel.mjs <dist>` MUST read the Vite manifest
             and fail when a chunk an entry loads statically holds the sentinel, and MUST fail unless a chunk
             behind a dynamic import does; its walk MUST be run first on three planted manifests. On the network,
             in each example's production e2e, no script response before the probe's 200 MAY contain the sentinel,
             after a 403 none ever MAY, and at least one script after a 200 MUST.
```

A grep of the whole `dist` directory was rejected: the lazily loaded chunk is in it on purpose. Gate 14 (`scripts/check-package-install.mjs`)'s scan is a regex
tokenizer over the packed `lib`, with its planted cases (a commented `import()`, a multi-line named import, a bare side-effect
import, a string holding `http://`) run first; its limit is a regex literal holding a quote, which compiled output has none of today.

Pinned by `packages/devtools-ui/test/dock/Sentinel.test.ts` (a dock mounted through the real renderer holds exactly one holder),
gate 14 (`scripts/check-package-install.mjs`, check 3e and the on-demand run of check 3f: a 403 resolves no `Eager.js`, a decodable
200 exactly one), `scripts/check-bundle-sentinel.mjs` (run by the plain page's and the Effect UI example's `check`) and the network
specs of the three examples' production e2e. Specified in ADR-QD-245.

## BEH-QD-971: Under a strict `style-src` the adopted sheet renders styled, and the `<style>` fallback needs the host's nonce

> **Decision:** [ADR-QD-245](../decisions/245-devtools-in-two-calls-a-server-preset-a-client-preset-and-on-demand-production-loading.md) ·
> **Requirement:** DVPRE-03

```
REQUIREMENT: The lazily loaded dock MUST render styled with zero violations under `style-src 'self'` (the island's
             default path: one adopted constructed sheet plus geometry through the CSSOM). Where the root has no
             `adoptedStyleSheets`, the `<style>` fallback MUST render styled under a policy that names the host's
             `shell.styleNonce`, and MUST be refused, with exactly one `style-src-elem` violation, under
             `style-src 'self'` with no nonce. A page that serves a fresh nonce per response MUST be handed to the
             mount as `shell.styleNonce`.
```

The measurement behind the rule (Chromium 158.0.8127.18, Firefox 159.0 and WebKit 27.2, a `<p>` styled in an open shadow root,
identical in the three engines; the full table is in ADR-QD-245 point h): an adopted sheet (`replaceSync` or `replace`) and the
CSSOM (`setProperty`, `cssText`) apply under `style-src 'self'`, a nonce, `'none'` and `default-src 'self'`; a `<style>` with no
nonce and `setAttribute("style", …)` are refused under all four; a `<style>` with the nonce applies only under the nonce policy.
**The stated limit: a root without `adoptedStyleSheets` under a strict policy needs `styleNonce`.** No current engine needs the
fallback, so the plain page's e2e removes `adoptedStyleSheets` in an init script to exercise it, in Chromium only (three engines
were rejected: they behaved identically and each costs a browser install in `pnpm check`).

Pinned by `examples/plain-page/e2e/production.spec.ts` (the three cases, each title citing the requirement and the decision: the
chunk styled under `style-src 'self'`, the fallback styled under a nonce policy with a fresh nonce per response, the fallback
refused under `'self'` as the tested negative control) and `examples/plain-page/e2e/csp-and-modal.spec.ts` (the island's own
strict-policy claim, BEH-QD-934), with `packages/devtools-ui/test/styles/Stylesheet.test.ts` holding the fallback's nonce rule.
Specified in ADR-QD-245.
