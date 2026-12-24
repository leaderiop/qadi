# @qadi/http

## 0.13.0

### Minor Changes

- 631a15e: `@qadi/http` now exports `decisionsRoute(catalog, options?)`, `DecisionsRouteOptions` and `DECISIONS_MAX_BODY_BYTES` (`262_144`). The route serves `POST` at `@qadi/core`'s `DECISIONS_ROUTE_PATH` (`/__decide`, or `options.path`) through `answerDecisions`, for the session's own subject only: the subject is the one the request-enforcement module extracted and is never read from the body, and a request carrying another subject's key is refused `SubjectMismatch` (403) before any port is read. It is registered directly, so nothing is listed in `/__permissions` and no unguarded-route warning is logged, at construction or per request; a request logs only core's one unkeyed-subject warning, the extraction-failure line and a defect's one error line. Every response, answered, refused, an extraction failure (the existing 502) or a defect (a 500 with an empty body and one fixed error log line annotated `qadi.thrown` with the defect's name, which carries none of its text), carries `Cache-Control: private, no-store` and `Vary: Cookie`. The body is always a `DecisionsAnswer`, with its status from one closed table: `Answered` 200; `Malformed`, `TooDeep` and `DuplicateId` 400; `TooManyRows` and `TooLarge` 413; `SubjectMismatch` 403. The body is read under `maxBodyBytes` (default `DECISIONS_MAX_BODY_BYTES`), a larger one is `TooLarge` before it is parsed, and a body that is not JSON, an empty one included, is `Malformed`, as is one not declared `content-type: application/json`, refused before it is read so a cross-site simple request cannot make the route evaluate. `options.key` compares HMAC-keyed subject keys. A decisions allow is presentation, not enforcement: enforcement stays `addGuardedRoute` and `guardApi`.
- 7260366: The devtools routes can be read from another origin and gain a guarded diagnostics reading. `devtoolsCors({ origins, credentials? })` is an exact-origin allowlist answered ahead of the guard: `origins` are exact `http` or `https` origins (`scheme://host[:port]`), and an empty list, `*`, `null`, a path, query or fragment, another scheme and a duplicate throw when it is built. An allowlisted origin is echoed with `Vary: Origin` and, with `credentials`, the credentials header; any other origin gets `Vary: Origin` and no `access-control-*` header, and a preflight is answered before the guard with no `OPTIONS` route registered. `devtoolsRoutes` takes `cors` and mounts it over the routes it mounted; it uses effect's `HttpMiddleware.cors` with a predicate, never the array form, which answers `*` for an empty list.

  `diagnosticsRoute(permission, policy, read, options?)` serves a host's diagnostics reading, an `Effect` of a JSON value, at `devtoolsPath("diagnostics")`, `/__diagnostics`, guarded like the other devtools routes with no unguarded variant: 200 for a permitted reader, 403 otherwise, `private, no-store`. `devtoolsRoutes` mounts it when given a `diagnostics` read, and `DevtoolsRoute` gains `"diagnostics"`. `@qadi/http` learns no devtools type; `@qadi/devtools`' `makeDiagnosticsRead` makes the read. Additive: a host that passes neither option is unchanged.

- 184fcf2: **Breaking.** `MissingResourceIdResponse` carries `relation` only when the error has it, following `@qadi/core`'s optional member, so a client that reads `relation` unconditionally finds it absent for a request whose leaf's name is not a string.

  See the 0.13 section of the upgrade guide, `/docs/reference/upgrading/`.

- 5784bbd: **Breaking.** `SignatureHistoryUnavailableResponse` and `DecisionHistoryUnavailableResponse` carry `subjectId` and `event` only when the error has them, following `@qadi/core`'s optional members, so a client that reads either member unconditionally finds it absent for a request whose subject id or event is unreadable or is not a string, whether or not the port's key refused it.

  See the 0.13 section of the upgrade guide, `/docs/reference/upgrading/`.

- 631a15e: `portRoutes` and `portRoutesUnguarded` answer a question whose body is not declared `application/json` with `Refused: Malformed` (400) and read neither the body nor any port, as the decisions route already did. A cross-site form or `text/plain` post carries the session cookie with no preflight, so it could otherwise ask a host's ports about the signed-in user. `remotePortsLayer` already sends the header; a hand-written client that posts without it must now declare it.
- 7260366: **Breaking.** An open decision stream is now re-authorized by default. `decisionStreamRoute`, and `devtoolsRoutes` over it, re-run the guard against a fresh extraction from the original request every `DEFAULT_REAUTH_INTERVAL`, one minute, and end the stream at the first tick the check no longer passes, so a revoked reader's stream ends within a minute, with no terminal frame, and its client's next connection meets the guard's refusal. Before, a stream with no `reauth` option was never re-checked and outlived its authorization for as long as the connection stayed open.

  `reauth` is now a closed option: `{ interval }` for another interval, or `"off"` to restore the old behaviour; `undefined` no longer means off, and a zero or negative interval still throws when the route is built. A host whose `SubjectExtractor` consults a live store pays one lookup a minute per open connection; a host whose extractor only validates a static token sees no revocation, because a token that is still valid stays valid. To keep the previous behaviour, pass `reauth: "off"`. See the 0.13 section of the upgrade guide, `/docs/reference/upgrading/`.

- 7260366: **Breaking.** 0.13: the devtools routes gain a fifth, `/__remedies`, the grant behind which the dock shows remedies. `DevtoolsRoute` becomes `"decisions" | "backlog" | "permissions" | "diagnostics" | "remedies"`, and `devtoolsPath("remedies", prefix)` is its address.

  `remediesRoute(permission, policy, options?)` mounts `GET /__remedies` through `addGuardedRoute`, so it lists itself in `PermissionRegistry` and a refused probe leaves the guard's one logged denial line. A permitted subject gets exactly `204` with no body, `cache-control: private, no-store` and `vary: Cookie`; a denied or anonymous request is the guard's `403`, and only `GET` is served. `RemediesRouteOptions` is `{ prefix? }`. It has no unguarded form. `devtoolsRoutes` takes `remedies: { permission, policy? }` (the policy defaulting to the read policy and `hasPermission(permission)` together) and mounts the route only when it is given: the read permission never grants remedies, nor does the remedies permission grant a viewer who may not read, and `cors` answers the new path's preflight like the others.

  Upgrade: a host with a `Record<DevtoolsRoute, …>` or an exhaustive match over the route names gains the `"remedies"` case (the compiler lists it). A host that guards its routes by hand mounts nothing new until it passes `remedies`, and without it no `/__remedies` exists, so the dock of such a host shows no remedy. To offer remedies, give `devtoolsRoutes` or `devtoolsServer` a `remedies` option; its default policy requires both the read policy and the remedies permission, and a `policy` of your own replaces that. See "0.13: the dock explains a decision, and remedies need a grant" in the upgrade guide, `/docs/reference/upgrading/#013-the-dock-explains-a-decision-and-remedies-need-a-grant`.

- 2716def: **Breaking.** The decision routes take a `DecisionLogReader`, whose element type is `@qadi/core`'s `StoredRecord`, now `{ environment, record }`: a reader built from flat records no longer typechecks. No `@qadi/http` source changed, and the bytes the routes write are the same.

  See the 0.13 section of the upgrade guide, `/docs/reference/upgrading/`.

- 7260366: **Breaking.** `@qadi/http` gains the who-can grant route. `whoCanRoute(permission, policy, options?)` (with `WhoCanRouteOptions`) mounts `GET /__who-can` (`devtoolsPath("whoCan", prefix)`), a guarded route that answers an exact `204` with no body, `cache-control: private, no-store` and `vary: Cookie` to a permitted subject and the guard's `403` to everyone else, whatever query it is sent. It is the grant and nothing more: it computes nothing and takes no subject, policy or resource, because who-can lists the subjects a policy admits and is an enumeration oracle. It lists itself in `PermissionRegistry` and sits inside the `devtoolsCors` allowlist.

  `devtoolsRoutes` takes `whoCan?: { permission, policy? }` and mounts the route only when it is given. The policy defaults to the read policy and `hasPermission(permission)` together, so neither permission alone grants it.

  Breaking: `DevtoolsRoute` gains `"whoCan"` (`devtoolsPath("whoCan")` is `/__who-can`), so an exhaustive match over it, or a `Record<DevtoolsRoute, …>`, gains a case, and `devtoolsCors` with no `routes` option now answers the who-can path too.

  Upgrade: add the `whoCan` case wherever a `DevtoolsRoute` is matched or a table is keyed by it. A host that never matched the union and does not mount the route needs nothing.

  Breaking: `@qadi/http` gains `DevtoolsPermissionShared`, a tagged error (`grant: "remedies" | "whoCan"`), and `devtoolsRoutes` throws it at the call when a `whoCan` or `remedies` permission equals the read permission, because the grant's default policy is the read policy and `hasPermission(permission)` together and one permission for both would give every reader the grant. `@qadi/devtools/server`'s `devtoolsServer` throws the same class and `@qadi/devtools/server` exports no copy of its own. Upgrade: give each grant a permission of its own; a host that wants the read permission to carry a grant omits the option.

- 7260366: **Breaking.** `@qadi/http` gains the why-not grant route (ADR-QD-249). `whyNotRoute(permission, policy, options?)` (with `WhyNotRouteOptions`) mounts `GET /__why-not` (`devtoolsPath("whyNot", prefix)`), a guarded route that answers an exact `204` with no body, `cache-control: private, no-store` and `vary: Cookie` to a permitted subject and the guard's `403` to everyone else, whatever query it is sent. It is the grant and nothing more: why-not shows what a policy requires, so an agent served by `qadi mcp` reads the why-not section of an explanation only behind it, and the route takes no subject, policy or resource and computes nothing. It lists itself in `PermissionRegistry` and sits inside the `devtoolsCors` allowlist. `devtoolsRoutes` takes `whyNot?: { permission, policy? }` and mounts the route only when it is given; the policy defaults to the read policy and `hasPermission(permission)` together, so neither permission alone grants it. `DevtoolsRoute` gains `"whyNot"`, so an exhaustive match over it, or a `Record<DevtoolsRoute, …>`, gains a case; `devtoolsCors` with no `routes` option now answers the why-not path too; and `DevtoolsPermissionShared`'s `grant` gains `"whyNot"`, thrown when the why-not permission equals the read permission.

  Upgrade: add the `whyNot` case wherever a `DevtoolsRoute` or a `DevtoolsPermissionShared` grant is matched or a table is keyed by it. A host that never matched either union and does not mount the route needs nothing.

### Patch Changes

- ed48882: A denial's reason no longer reaches a span event. Effect's default `tracerLogger` copies a log line onto the current span as an event, which a tracer exporter ships: core's denial line (`qadi.reason`, inside `qadi.evaluate`) reached it whenever the host logged at `Debug`, and `@qadi/http`'s denial line, at `Warning`, reached the request span under the default level. Both lines are now written without `tracerLogger`; every other logger the host installed still receives them.
- b8f5cb8: `answerWithResponse` has its doc comment back; it had been left above `isJsonBody`. No behaviour changes.
- bbd3a5c: The served port routes read `@qadi/core`'s `PORT_NAMES` instead of a list of their own. The routes and their order are unchanged. No export changes.
- 5784bbd: A remote port whose HTTP client fails with an error whose `message` cannot be read fails with the port's own typed error, its transport message `a value that could not be described`, instead of a defect.
- Updated dependencies [b8f5cb8]
- Updated dependencies [81cb9cc]
- Updated dependencies [bbd3a5c]
- Updated dependencies [4451011]
- Updated dependencies [631a15e]
- Updated dependencies [2716def]
- Updated dependencies [e95a349]
- Updated dependencies [7260366]
- Updated dependencies [631a15e]
- Updated dependencies [631a15e]
- Updated dependencies [2716def]
- Updated dependencies [7260366]
- Updated dependencies [5784bbd]
- Updated dependencies [631a15e]
- Updated dependencies [184fcf2]
- Updated dependencies [7260366]
- Updated dependencies [7260366]
- Updated dependencies [4451011]
- Updated dependencies [9c85c38]
- Updated dependencies [184fcf2]
- Updated dependencies [bbd3a5c]
- Updated dependencies [e95a349]
- Updated dependencies [631a15e]
- Updated dependencies [bbd3a5c]
- Updated dependencies [7260366]
- Updated dependencies [e95a349]
- Updated dependencies [7260366]
- Updated dependencies [631a15e]
- Updated dependencies [e95a349]
- Updated dependencies [7260366]
- Updated dependencies [631a15e]
- Updated dependencies [5784bbd]
- Updated dependencies [184fcf2]
- Updated dependencies [2716def]
- Updated dependencies [631a15e]
- Updated dependencies [b8f5cb8]
- Updated dependencies [5784bbd]
- Updated dependencies [631a15e]
- Updated dependencies [e95a349]
- Updated dependencies [2716def]
- Updated dependencies [0f96ec5]
- Updated dependencies [631a15e]
- Updated dependencies [7260366]
- Updated dependencies [e95a349]
- Updated dependencies [0f96ec5]
- Updated dependencies [ed48882]
- Updated dependencies [7260366]
- Updated dependencies [4451011]
- Updated dependencies [0f96ec5]
- Updated dependencies [4451011]
- Updated dependencies [2716def]
- Updated dependencies [2716def]
- Updated dependencies [7260366]
- Updated dependencies [4451011]
- Updated dependencies [4451011]
- Updated dependencies [4451011]
- Updated dependencies [0f96ec5]
  - @qadi/core@0.13.0

## 0.12.0

### Minor Changes

- b655b3b: **Breaking.** A port is answered remotely through its description (ARCH-31, ADR-QD-107). A browser that re-checks a seeded decision needs its ports answered by a server, and every host wrote both halves by hand: the newsroom example answered a relationship or history outage with `200 "Unknown"` (a denial, and under `not(...)` a grant), answered a malformed question, answered the cookie's subject under the asked subject's name, read an unrecognised 2xx body as `"Unknown"`, and left a served read invisible.

  `@qadi/core`: `PortDescription` gains a required `wire: PortWire<Args, A>`, so a hand-built description without one no longer compiles. `PortInterpreter` (and `@qadi/devtools`' `PortCallInterpreter`) gains `"remote"`, so an exhaustive match over it needs an arm. New: `answerRemotely`, `askRemotely`, `remotePorts`, `servingFor`, `PortServing`, `PortServingOf`, `PortWire`, `PortWireReply`, `PortWireRefusal`, `RemotePortFailure`, `RemotePortError`, `describeRemotePortFailure`, `DecodedQuestion`, `servedPortCallsTotal` (`qadi_port_served_calls_total`) and `RelationshipDepth`. `RelatedResult` and `ActedResult` are now schema-derived consts with the same types. A served read goes through `servePortRead`, which opens the port's span with `qadi.interpreter = "remote"`. The question carries its subject and `answerRemotely` refuses any subject but the session's; a store outage reaches the asker as the port's own typed error with a `RemotePortError` cause and no server cause text.

  `@qadi/http`: new `portRoutes`, `portRoutesUnguarded`, `PortRoutesOptions`, `PORT_REPLY_STATUS` (a `POST <prefix>/<PortName>` route per served port, `no-store`, status from a closed table) and `remotePortsLayer`, `RemotePortsOptions` (the client half over `HttpClient`).

  `@qadi/devtools`: the Services panel labels a served call `served`.

- 965ff14: **Breaking.** `guardApi` reads each endpoint's access once, when it is built, into one plan that it registers from and that its middleware only looks up; the middleware no longer reads annotations per request.

  - An endpoint that declares neither a permission requirement nor `publicEndpoint` now fails `guardApi`'s layer build with the new `AccessNotDeclared`, naming the group and the endpoint. In 0.11.0 the middleware answered 500 on every request to it. `ApiGuardRefusal` is `MisplacedAccessDeclaration | RequirePermissionNotAttached | AccessNotDeclared`; when an API has more than one fault, a misplaced declaration is reported first, then an unattached endpoint, then an undeclared one.
  - The middleware serves only the endpoint values of the `HttpApi` value `guardApi` was given. An endpoint of any other `HttpApi` value, including one that reuses the same group and endpoint names and a `prefix`ed copy of the same API, answers 500 with one error log line. Before, membership was by group and endpoint name, so such an endpoint was served under its own declarations, unvetted by `guardApi` and unlisted in `/__permissions`.

  Migration: annotate every endpoint with `requiresPermission` or `publicEndpoint`, and pass `guardApi` the same `HttpApi` value `HttpApiBuilder.layer` serves, prefix included: `const Served = Api.prefix("/v1")`, then `HttpApiBuilder.layer(Served)` with `guardApi(Served)`.

- b655b3b: **Breaking, for subpath importers only.** The `./*` subpath export is removed from `@qadi/core`, `@qadi/audit`, `@qadi/http`, `@qadi/testing`, `@qadi/promise`, `@qadi/predicate-sql` and `@qadi/predicate-prisma`. A package's entry points are now a closed list: the root, and (for `@qadi/devtools`) `./react`. A module kept out of a barrel is no longer importable, so `@qadi/core/TreeFold`, `/Compare`, `/FieldLattice`, `/FieldPath`, `/PortAccess`, `/PortDerivation`, `/ShortCircuit` and `@qadi/audit/CircuitBreaker` are gone with no replacement, and importing a barreled module by subpath (`@qadi/core/Policy`) now fails with `ERR_PACKAGE_PATH_NOT_EXPORTED`. Migration: import the same names from the package root (`import { hasRole } from "@qadi/core"`); every barreled module is re-exported with `export *`, so each of its names is still there. No repository code imported a subpath. Enforced by gate 13's `ENTRY` check and gate 14's check 3b (ADR-QD-099).
- 965ff14: A reconnect to `/__decisions` during the backlog no longer loses records (ARCH-60). The backlog was sent in decision order (by `at`) while a reconnect resumed after the last event id the client saw, so whenever decision order and arrival order differed (overlapping evaluations, any record ingested from an edge function) a client cut off mid-backlog resumed past records it had never received, with no error. A reconnect after the backlog also re-sent records the client had. The backlog now travels in cursor order, so a reconnect loses and repeats nothing (BEH-QD-349, INV-QD-250).

  `@qadi/core`: the stream's order has one owner, `DecisionStream.ts`. Added: `encodeDecisionStream` (a log read as transport-free frames, the backlog in cursor order, one `synced`, then live), `decodeDecisionStream` (frames read back into a backlog, presented in `storedRecordOrder`, or none, and a live stream), `DecisionStreamFrame`, `EncodeDecisionStreamOptions`, `ReceivedFrame` and `DecisionStreamRead`. Both are codec-free: the record's bytes and the refusal words are the caller's. `DecisionStreamEvent`, `DecisionRecordEvent`, `DecisionStreamSynced`, `formatLogCursor` and `parseLogCursor` are declared in that module now, under the same names.

  **Breaking (`@qadi/http`):** `frame`, `syncedFrame` and `decisionFrames` are removed, with no aliases. Use `@qadi/core`'s `encodeDecisionStream` and write each frame yourself. `decisionStreamRoute`, `decisionBacklogRoute`, the record bytes, both refusal warnings, both span names and `onRefused` are unchanged.

  `@qadi/devtools`: `sourceFromEventSource` is the `EventSource` adapter over `@qadi/core`'s `decodeDecisionStream`. Its signature, `SourceRead`, `onMalformed` and what it prints are unchanged.

  The order is the server's: a fixed reader connected to a server older than this release still loses records on a reconnect during the backlog. Upgrade the server.

- b655b3b: **Breaking (`@qadi/http`, `@qadi/devtools`):** the decision stream's protocol words are declared once, in `@qadi/core`. `DecisionStreamEvent` (`"backlog" | "synced" | "message"`), `DecisionRecordEvent` (`"backlog" | "message"`) and `DecisionStreamSynced` are new core exports; `@qadi/http` no longer exports `DecisionFrameEvent` or `DecisionStreamSynced`, and `@qadi/devtools` no longer exports `DecisionEventName`. Migration: import `DecisionRecordEvent`, `DecisionStreamSynced` and `DecisionStreamEvent` from `@qadi/core`. `DecisionStreamSynced` now refuses a `backlog` that is not a non-negative integer. The bytes on the wire are unchanged (ADR-QD-097 amendment).
- 965ff14: The devtools routes take a `prefix`, and the host's client builds their address from the same rule (ARCH-66).

  - `devtoolsPath(route, prefix?)`, with `DevtoolsRoute` (`"decisions" | "backlog" | "permissions"`) and `DevtoolsRouteOptions`, gives the path each devtools route answers at. Call it in your client with the prefix you mounted under, instead of writing `"/__decisions"` by hand. Its module imports nothing, so a browser bundle can import it from the root.
  - `decisionStreamRoute`, `decisionBacklogRoute` (its options are now `DecisionBacklogOptions`), `permissionRegistryRoute` and `permissionRegistryRouteUnguarded` take `{ prefix }`. Under `{ prefix: "/devtools" }` the stream answers at `/devtools/__decisions`, and the default path is not served.
  - `devtoolsRoutes(permission, policy, log, options?)` (with `DevtoolsRoutesOptions`) mounts the stream, the backlog and the registry under one guard and one prefix. It has no unguarded form. Mount the routes one by one when they need different guards.
  - Under a prefix, `permissionRegistryRouteUnguarded`'s warning names the path it serves, for example `qadi/http: serving /devtools/__permissions unguarded — …`. At the root the line is unchanged.

  Nothing is removed. With no `prefix`, every route answers where it did in 0.11.0, so upgrading needs no change.

- b655b3b: **Breaking.** An endpoint's access declaration is read once, from the endpoint's own annotations, by `guardApi`'s access plan, which both the middleware and the registry use (BEH-QD-320). The registry used to read the API-, group- and endpoint-level merge, so a group requirement over an endpoint-level `publicEndpoint` was listed in `/__permissions` as guarded while the middleware served it to anyone; that disagreement is gone.

  - A `RequiredPermission` or `PublicEndpoint` on a group or an API is now refused instead of ignored: `guardApi` fails to build with the new `MisplacedAccessDeclaration`, naming the group or the API.
  - `requiresPermission` no longer accepts a group or an API (`AnnotatedEndpoint` also requires `method` and `path`).
  - Added `AccessDeclarationKey` and `MisplacedAccessDeclaration`.

  Migration: move the declaration to each endpoint, or write it once with `HttpApiGroup.annotateEndpoints(RequiredPermission, requiresPermission(endpoint, …))`, which lands in each endpoint's own annotations. Handle the new error in the layer that composes `guardApi`, or `Layer.orDie` it at the top of the application.

- b655b3b: **Breaking:** a guarded `HttpApi` is registered by the layer that guards it.

  `guardApi(api)` provides `RequirePermission` for that API and, by being built, registers every endpoint it enforces with `PermissionRegistry`, so `/__permissions` lists exactly what `@qadi/http` enforces. It requires `PermissionRegistry` (as `addGuardedRoute` always has) in addition to the subject extractor and the standing evaluation services.

  Removed from the public surface: `RequirePermissionLive`, `registerApi` and `guardRoute`. Migration:

  ```ts
  // before
  HttpApiBuilder.layer(Api).pipe(Layer.provide(Handlers), Layer.provide(RequirePermissionLive));
  registerApi(Api).pipe(Layer.provideMerge(PermissionRegistryLive));

  // after
  HttpApiBuilder.layer(Api).pipe(Layer.provide(Handlers), Layer.provide(guardApi(Api)));
  // ...and provide PermissionRegistryLive once, wherever the stack is composed.
  ```

  `addGuardedRoute` replaces `guardRoute` for a route that should be guarded and listed; `authorizeRequest` stays public for a surface this package does not ship, and registers nothing (register such a surface with `PermissionRegistry.register`).

  An endpoint of a guarded API that `RequirePermission` is not attached to (`.middleware(RequirePermission)` before `.add(group)`, no middleware, or middleware on one group only) no longer compiles as an argument to `guardApi` where the type is precise, and fails the layer build with `RequirePermissionNotAttached` otherwise; previously such an endpoint was served to anyone while `/__permissions` listed it as guarded. The middleware `guardApi` provides answers 500 with one error log line for an endpoint outside the API it was built for (for example `guardApi(A)` provided to the layer that serves `B`).

  Added: `guardApi`, `ApiGuardRefusal`, `UnguardedEndpoints`, `EveryEndpointGuarded`. `MisplacedAccessDeclaration` and `RequirePermissionNotAttached` are now declared in `GuardApi.ts` (same names).

- 965ff14: `addGuardedRoute`'s `loadResource` is optional: the four-argument form evaluates against `NO_RESOURCE`, as `authorizeRequest` already does. Additive; the five-argument form is unchanged.
- b655b3b: A denial raised by a handler's own `guard` is now logged. Under `RequirePermission`, `guardRoute` and `addGuardedRoute` it was answered 403 and left no server-side line, contradicting the `logDenial` contract (one record per denial on every surface). The surface now logs it once through `logDenial`, and every denial line carries a `qadi.denial_site` log annotation, `"edge"` for the authorization step and `"handler"` for a handler's own `guard`; an edge denial is still logged exactly once. `guardRoute`'s and `addGuardedRoute`'s handler error channel widens from `never` to `HttpEnforcementFailure`, so a handler need not catch its own `guard`'s failure (an input widening: every existing handler still type-checks).
- b655b3b: **Breaking.** Every `@qadi/http` surface authorizes through one `authorizeRequest` (BEH-QD-321): it extracts the subject, loads the resource, guards it and logs a denial or an extraction failure once. `RequirePermission`, `guardRoute` and the decision stream's recheck each keep only their own answer. The recheck had drifted from the connect path; that drift is fixed.

  - A broken credential store on a stream recheck is now an `outage`, the class the connect path answers 502 for, not the `"extraction-failed"` label no table contained. A recheck that ends a stream logs one line naming the failure's tag and class.
  - `reauthCheck`, `handleEnforcementErrors` and `subjectExtractionFailedResponse` are removed. Replacement: `authorizeRequest` plus `toResponse`.
  - A handler-raised denial under `RequirePermission` is still projected to its redacted wire value but is no longer logged by the edge: it is the handler's own `guard`'s failure.
  - The edge no longer builds a handler function before the policy allows (`guard` builds its handler eagerly; the step does not).
  - Added `authorizeRequest`, `AuthorizedRequest` and `classifyHttpEnforcementFailure`. `toResponse` accepts all twelve tags (`SubjectExtractionFailed` answers its tag-only JSON 502); it logs nothing.

  Migration: where a bare route called `handleEnforcementErrors(effect)`, run `authorizeRequest(permission, policy, loadResource)(request)`, then your handler, then `Effect.catchTag(HTTP_ENFORCEMENT_TAGS, (error) => Effect.succeed(toResponse(error)))`.

- b655b3b: `registerApi` no longer lists an endpoint that `RequirePermission` is not attached to. An annotated endpoint behind `.middleware(RequirePermission)` called before `.add(group)`, behind no middleware, or in a group the middleware does not cover was served to anyone while `/__permissions` listed it as guarded. `registerApi` now fails with the new `RequirePermissionNotAttached`, naming the group and endpoint, and its error union widens.

### Patch Changes

- aab8757: Internal restructure (ARCH-75): `addGuardedRoute` is now declared in one module, `GuardRoute.ts`, with its typing contract documented on it, where it was a thin function over a private `guardRoute` in another module. Nothing a caller imports, mounts or reads changed: no export, type, path, status or log line.
- e0365e0: Internal: `/__decisions` and `/__decisions/backlog` now encode records and report refusals through one module (ARCH-50). Each route held its own refusal reporter and encode-or-report loop, which differed only in their words.

  Nothing a caller sees changes. The frames, the JSON body, both default warnings, both span names and `onRefused`'s contract (called once per refused record, a throwing hook contained) are as before.

  - The `options` of `decisionBacklogRoute` are typed by the shape `DecisionStreamOptions` now extends, and a `Pick<DecisionStreamOptions, "onRefused">` still type-checks.
  - This change adds or removes no export. `frame`, `syncedFrame` and `decisionFrames` are removed in this release by a separate change, `decision-stream-order`.

- b655b3b: An encode refusal is described once, in core, and every adapter reports one the same way.

  `@qadi/core` adds `encodeRefusalPath`, `encodeRefusalAnnotations` (and its `EncodeRefusalAnnotations` type), `describeEncodeRefusal` and `reportEncodeRefusal`. The three pure readings sit beside `EncodeRefusal`; the reporter calls an adapter's hook once or logs its message with the same three annotations, and contains a hook that throws.

  `@qadi/audit` no longer drops a refused record silently: `AuditDecisionSinkLive` logs a warning naming the refusal, its path and the `evaluationId`, or calls the new `AuditDecisionSinkOptions.onRefused`. **Breaking:** `AuditEntryNotEncodable` carries a required `evaluationId`, so code that constructs the class must supply it. Nothing in this repository does.

  `@qadi/http`: an `onRefused` that throws no longer ends the decision stream or empties `/__decisions/backlog`; the failure is logged and the next record is still served.

- e0365e0: `portRoutes`, `portRoutesUnguarded` and `remotePortsLayer` now build a port's route from one internal definition, so a host that gives the routes and the client the same `prefix` (or neither) reaches every port. The rule that a client reads the reply from the body whatever the HTTP status is stated once, beside that definition. No export is added or removed (ARCH-52).
- e0365e0: An unguarded port route (`portRoutesUnguarded`) now logs a subject-extraction failure through `logSubjectExtractionFailed`, as every guarded path does. Before, a credential-store outage on it answered 502 and logged nothing (ARCH-46, ADR-QD-108). A denial raised by a `publicEndpoint`'s own handler `guard` is now logged once (`qadi.denial_site: "handler"`), as it already was on an endpoint with a requirement, and its failures are answered by the same in-channel projection; before, it answered 403 and logged nothing (ARCH-61). Every request path, public endpoints included, now enforces through one internal module; no export is added or removed.
- Updated dependencies [b655b3b]
- Updated dependencies [b655b3b]
- Updated dependencies [b655b3b]
- Updated dependencies [b655b3b]
- Updated dependencies [b655b3b]
- Updated dependencies [965ff14]
- Updated dependencies [b655b3b]
- Updated dependencies [b655b3b]
- Updated dependencies [b655b3b]
- Updated dependencies [b655b3b]
- Updated dependencies [b655b3b]
- Updated dependencies [965ff14]
- Updated dependencies [c392315]
- Updated dependencies [e9c7afc]
- Updated dependencies [965ff14]
- Updated dependencies [965ff14]
- Updated dependencies [b655b3b]
- Updated dependencies [b655b3b]
- Updated dependencies [e0365e0]
- Updated dependencies [c392315]
- Updated dependencies [b655b3b]
- Updated dependencies [b655b3b]
- Updated dependencies [aab8757]
- Updated dependencies [e0365e0]
- Updated dependencies [b655b3b]
- Updated dependencies [b655b3b]
- Updated dependencies [b655b3b]
- Updated dependencies [965ff14]
- Updated dependencies [c392315]
- Updated dependencies [c392315]
- Updated dependencies [aab8757]
- Updated dependencies [e0365e0]
- Updated dependencies [b655b3b]
- Updated dependencies [b655b3b]
- Updated dependencies [b655b3b]
- Updated dependencies [c392315]
  - @qadi/core@0.12.0

## 0.11.0

### Patch Changes

- Updated dependencies [9d9f249]
  - @qadi/core@0.11.0

## 0.10.0

### Minor Changes

- 1fd8700: The enforcement-error class table moves into `@qadi/core`, and `@qadi/http` derives every status, wire schema and middleware error list from one table (ADR-QD-081, INV-QD-060, BEH-QD-270). HTTP bodies and statuses are unchanged for callers.

  **Breaking for `@qadi/http` importers.** Each name has one home, with no re-export shim:

  - `ENFORCEMENT_ERROR_TAGS`, `EnforcementErrorClass` and `classifyEnforcementError` are no longer exported by `@qadi/http`. Import them from `@qadi/core`.
  - `DENIAL_STATUS` is removed. Use `HTTP_STATUS_BY_CLASS.denied` (or `HTTP_STATUS_BY_CLASS[classifyEnforcementError(error)]`).

  New in `@qadi/core`: `ENFORCEMENT_ERROR_CLASSES` (a total, tag-keyed class table beside `ERROR_CODES`), `classifyEnforcementError`, `ENFORCEMENT_ERROR_TAGS`, `ENFORCEMENT_DENIAL_TAGS`, `EnforcementErrorClass`, `EnforcementErrorClassTable`, `EnforcementErrorTagOf`, `EnforcementDenial`, and `StandingEvaluationServices` (`Exclude<EvaluationServices, CurrentSubject>`, the services a runtime holds while the subject travels per call). `EnforcementError` is now declared in `Errors.ts`; the package barrel is unchanged.

  New in `@qadi/http`: `HTTP_STATUS_BY_CLASS`, `ENFORCEMENT_ERROR_WIRE` (one entry per tag: class, derived status, `httpApiStatus` schema, typed redacting projection), `projectHttpEnforcementFailure`, `HTTP_ENFORCEMENT_TAGS`, `HTTP_ENFORCEMENT_ERROR_SCHEMAS`, `HttpEnforcementFailure`, `HttpEnforcementTag`, `EnforcementErrorWire`, `EnforcementErrorWireTable` and `logSubjectExtractionFailed`. The `*Response` and `*Refused` schemas keep their names as views onto the table.

  Adding an enforcement error is now one entry in each of two tables, and every omission is a compile error. The bare route and `RequirePermission` can no longer disagree about a tag's status. `RequirePermissionLive` projects all twelve tags in-channel instead of hand-catching three. The generated OpenAPI document declares its error responses in the same order as before.

  The Next.js example's publish action no longer misreports an unmet obligation as an outage, and no longer lets `CustomPredicateError` or `SignatureHistoryUnavailable` escape as a rejected Promise.

- 1fd8700: One decision log replaces the ring, the feed and their pairing: a process's sink, its backlog and its live stream in one value, with every retained record reaching a reader exactly once (ADR-QD-097, INV-QD-100).

  **Rollout.** `/__decisions` frames are now `{ environment, record }` envelopes. A devtools panel older than this release reads every frame from a newer server as `not-a-record` (reported through `onMalformed`, never shown mislabelled): upgrade the panel with the server. A newer panel reading an older server's bare frames labels them with `legacyEnvironment` when given, and reports them otherwise.

  - **`@qadi/core` — `makeDecisionLog({ environment, capacity? })`** returns a `DecisionLog`: `layer` (the `DecisionSink`), `ingest`, `snapshot`, `clear`, a scoped `read` (`{ backlog, live }`) and `readEntries(after?)` (each record with its `LogCursor`). One `capacity` (default `DEFAULT_LOG_CAPACITY = 500`, a positive integer — zero is refused) bounds the backlog and a reader's lag. `ingest` reaches live readers as well as the backlog, which is what makes an aggregator's `Edge` record visible to a reader already watching. A record made while a reader connects is never lost or repeated; the documented ring + feed recipe lost every such record.
  - **`@qadi/core` — the stored-record envelope.** `StoredRecordJson`, `encodeStoredRecord`/`encodeStoredRecordString` and `decodeStoredRecord`/`decodeStoredRecordString` (with `DecodeStoredRecordOptions.legacyEnvironment`, deprecated, kept for one minor) carry the producer's environment beside the unchanged record wire. Also new: `storedRecordOrder` (the one order a stored record is read in), `LogCursor`, `LogEntry`, `DecisionLogEntries`, `formatLogCursor`, `parseLogCursor`, `DecisionLogRead`, `DecisionLogReader`. `Stamped`, `StoredRecord`, `StoredDecisionRecord`, `StoredObligationRecord` and `stampRecord` now live in `DecisionRecord.ts`; their import from `@qadi/core` is unchanged.
  - **Breaking (`@qadi/core`):** `decisionSinkRing`, `decisionSinkFeed`, `DEFAULT_RING_CAPACITY` and `DEFAULT_FEED_CAPACITY` are removed.

    ```ts
    // before
    const ring = decisionSinkRing({ environment: "Server", capacity: 500 });
    const feed = Effect.runSync(decisionSinkFeed({ capacity: 256, replay: 32 }));
    const sink = decisionSinkAll([ring.layer, feed.layer]);
    // after
    const log = Effect.runSync(makeDecisionLog({ environment: "Server", capacity: 500 }));
    const sink = log.layer; // ring.snapshot → log.snapshot, ring.ingest → log.ingest
    ```

  - **Breaking (`@qadi/http`):** `decisionStreamRoute(permission, policy, log, options?)` takes a `DecisionLogReader` (a `DecisionLog`), not a `Stream`: `decisionStreamRoute(p, policy, feed.stream)` becomes `decisionStreamRoute(p, policy, log)`. Each connection receives the log's backlog as `event: backlog` frames, one `event: synced` frame (`{"backlog":n}`, `DecisionStreamSynced`), then live frames; every record frame carries its cursor as its SSE `id`, and a reconnect's `Last-Event-ID` from the same log is sent only what it missed. `frame(event, cursor?)` and `decisionFrames(entries, options?)` change signature accordingly; `DecisionFrameEvent` and `syncedFrame` are new.
  - **`@qadi/http` — `decisionBacklogRoute(permission, policy, log, options?)`** serves the backlog as a JSON array of envelopes at `/__decisions/backlog`, guarded with no unguarded variant and listed by `/__permissions`.
  - **Breaking (`@qadi/devtools`):** a `Source` is one scoped `read` — `{ read: Effect<SourceRead, never, Scope> }` with `SourceRead = { backlog?, live }` — so the past and the future are handed over together. A `DecisionLog` is a `Source` as it is, and `sourceFromFeed` is removed: `sourceFromFeed({ stream, environment, backlog })` becomes the log itself. `sourceFromEventSource` loses `environment` (each frame names its producer), gains `legacyEnvironment` (deprecated) and `syncTimeout` (default two seconds), reads the server's prelude as its backlog, and its `DecisionEventSource` registers `onEvent` per `DecisionEventName` (`"backlog" | "synced" | "message"`) instead of `onMessage`. A hand-built `Source` (`{ backlog: Effect, live }`) becomes `{ read: Effect.succeed({ backlog, live }) }`. `DEFAULT_TIMELINE_CAPACITY` is `DEFAULT_LOG_CAPACITY`.

- 1fd8700: `@qadi/audit`: the circuit breaker's half-open probe protocol now lives inside `CircuitBreaker.withPermit`, and three defects found while moving it are fixed.

  **Fixes.** A probe interrupted while `stage()` was in flight used to hold its claim until the half-open age-out, doubling recovery time to twice `resetTimeoutMs`; the claim is now released on every exit from the moment it is taken. A write failure settling on an already-`Open` breaker no longer re-announces an `Open` transition (over-counting `qadi_audit_circuit_breaker_transitions_total`) or restarts the open window. A write's outcome now counts only toward the window that admitted it, so a late failure from before a trip cannot reopen a newer half-open window. Comments and BEH-QD-251 no longer claim that a caller's interruption of a write reaches the breaker; it is not a store failure.

  **Breaking, for `@qadi/audit/CircuitBreaker` subpath imports only.** The `CircuitBreaker` interface is now `status` plus `withPermit`; `recordSuccess`, `recordFailure`, `claimProbe` and `releaseProbe` are no longer members. `Permit`, `Admitted` and `Refused` are new exports. `@qadi/audit`'s barrel and `AuditDecisionSinkLive` behave as before.

- 1fd8700: The decision-record wire is versioned, a decision's outcome on it is exclusive, and a reader ignores envelope metadata it does not know (ADR-QD-096, INV-QD-098, INV-QD-099).

  **Rollout — read this first. This release writes wire version 2, and a reader on an earlier release refuses it. Upgrade every _reader_ of decision records — devtools panels, aggregators, audit tooling, anything that decodes another process's records or another deployment's audit rows — to this version before any _writer_ (`decisionSinkForwarding`, `decisionStreamRoute`, `AuditDecisionSinkLive`).** The change was planned as three releases — readers of both versions first, then writers defaulting to version 2 with a `wireVersion: 1` option to hold a lagging fleet, then the option's removal — and ships as one, so there is no option to hold a writer at version 1: the order above is the only lever. A process that reads its own records (the in-process devtools, a store written and read by one deployment) is unaffected.

  - **Two wire versions, both read.** Version 1 is the wire every earlier release wrote (no `version` key; the outcome as `decided` or `failed`), and is read for good, so audit rows written by any earlier release — including `@qadi/audit` 0.3/0.4 rows whose error still carries the `code` 0.5.0 dropped — keep reading. Version 2 adds `version: 2` and carries the outcome as one tagged value, `outcome: { _tag: "Decided", decision } | { _tag: "Failed", error }`; it is what every sender now writes. Any other `version` is refused as `UnsupportedVersion`. `WireVersion` (`1 | 2`) and `WIRE_VERSIONS` are exported.
  - **A newer sender's extra envelope field no longer refuses the record.** A top-level key a reader does not declare is ignored; a key it does not declare anywhere nested — inside the policy, the trace, the decision or the error — is still refused.
  - **Breaking (`@qadi/core`):** a decision record naming neither outcome, or both, is now refused as `Malformed` instead of decoding to an invented `MissingResource` error (indistinguishable by `ACL004` from a real resolver failure) or a silently chosen `decided`. `DecodeRefusal` gains `UnsupportedVersion { version, supported }`, so an exhaustive match over it needs an arm. `SinkRecordJson` is the closed union of version-1 and version-2 bytes, and a consumer of `send`'s value reading `decided`/`failed` must read version 2's `outcome` instead (or narrow on `"version" in json`).
  - **Breaking (`@qadi/audit`):** `AuditEntry.record` is that union: new rows are version 2, and a store adapter reading `entry.record.decided` directly must narrow on `"version" in entry.record`. `decodeAuditEntry` reads both versions with the same leniency and strictness as the core decode; it is the one re-parse path — the `AuditEntry` schema alone silently strips a typo inside a stored policy. `AuditArchive`'s `archiveVersion` stays `"1"`.
  - **Breaking (`@qadi/http`):** frames on `/__decisions` carry version-2 records.
  - **Breaking (`@qadi/devtools`):** `MalformedReason` gains `"unsupported-version"`: a server newer than the panel, fixed by upgrading the panel.

- 1fd8700: The decision-record codec owns the whole wire in both directions, so every sink makes one call and emits the same bytes (ADR-QD-095, INV-QD-096, INV-QD-097).

  - **Four operations.** `encodeSinkRecord(record)` returns `Result<SinkRecordJson, SinkRecordNotEncodable>` and `encodeSinkRecordString(record)` the same as text; `decodeSinkRecord(input: unknown)` and `decodeSinkRecordString(text)` return `Result<SinkRecord, SinkRecordNotDecodable>`. None of them throws. A refusal names its reason and, outbound, the path it was found at: `EncodeRefusal` is `Circular`, `TooDeep`, `NonFinite`, `Unrepresentable`, `Opaque` or `EncodeFailed`; `DecodeRefusal` is `NotJson`, `TooDeep` or `Malformed`. Both errors join `QadiError` (`ACL019`, `ACL020`).
  - **Breaking (`@qadi/core`):** `toWire`, `fromWireUnsafe`, `isJsonSafe`, `isRecordJsonSafe`, `encodeRecord`, `encodeRecordSync`, `decodeRecordWire`, `decodeRecord`, `EvaluationErrorSchema` and `SinkRecordWire` are removed. Use `encodeSinkRecord`/`encodeSinkRecordString` and `decodeSinkRecord`/`decodeSinkRecordString`; `SinkRecordJson` is the encoded wire's schema and type. `decisionSinkForwarding`'s `send` receives a `SinkRecordJson`, and a record that cannot be encoded never reaches it: `onFailure` receives the `SinkRecordNotEncodable` (with no `onFailure`, a log line distinct from a send failure's). `QadiError` gains two members, so an exhaustive match over it needs two more arms.
  - **Breaking (`@qadi/http`):** `frame`'s failure value is the `SinkRecordNotEncodable`. A refused record drops only its own frame and is reported through the new `DecisionStreamOptions.onRefused`, or a warning naming the refusal, its path and the evaluation. `decisionFrames` (the route's body stream) is exported for tests.
  - **Breaking (`@qadi/audit`):** `AuditEntry.record` is now the encoded JSON form (`SinkRecordJson`), so a store persists `JSON.stringify(entry)` as it is and gets exactly the bytes the decision stream and forwarding emit; a store reading `entry.record.failed` as a class instance must change. Read rows back with the new `decodeAuditEntry(input)`, which is depth-guarded and returns `Result<{ entry, record }, SinkRecordNotDecodable>`. `AuditEntryNotEncodable` gains `refusal`, and `reason` is now that refusal as a sentence.
  - **Breaking (`@qadi/devtools`):** `MalformedReason` gains `"too-deep"`: a frame nested past the decode bound, which a current sender refuses to emit, so it means an older or foreign sender.

  **Wire.** For the same record, decision-stream frames and audit rows now carry an `Error` cause as `{ name, message }` where they used to carry `{}`, matching forwarding byte for byte; any other cause is normalised through `Schema.Defect()` (a cycle dropped, a `bigint` as `"10n"`) instead of being refused. A property whose value is `undefined` now crosses as absent instead of refusing the record. `Decided` records are byte-identical to before.

  **Fixed.**

  - A resolver `cause` with a reference cycle (an HTTP client's error) or a `bigint` no longer ends every `/__decisions` subscriber's stream.
  - Such a `Failed` record no longer reaches an audit store's `JSON.stringify` and throws, so an attribute-store outage no longer trips the audit breaker and drops the healthy rows after it.
  - A policy about 5,000 levels deep no longer makes forwarding's encode throw and get reported as a send failure; it is refused as `TooDeep`.
  - A record nested past what every receiver decodes (an evaluation under a raised `maxDepth`) is refused at the sender instead of being sent and then refused by every receiver.
  - A `Map`, `Set`, `RegExp`, binary array, `URL` or `Error` inside a resource is refused with its path instead of being persisted and streamed as `{}`.
  - A deeply nested stored audit row is refused as `TooDeep` by `decodeAuditEntry` instead of dying with a `RangeError`.

### Patch Changes

- Updated dependencies [1fd8700]
- Updated dependencies [1fd8700]
- Updated dependencies [1fd8700]
- Updated dependencies [1fd8700]
- Updated dependencies [1fd8700]
- Updated dependencies [1fd8700]
- Updated dependencies [1fd8700]
- Updated dependencies [1fd8700]
- Updated dependencies [1fd8700]
- Updated dependencies [1fd8700]
- Updated dependencies [1fd8700]
- Updated dependencies [1fd8700]
- Updated dependencies [1fd8700]
- Updated dependencies [1fd8700]
  - @qadi/core@0.10.0

## 0.9.0

### Minor Changes

- ab38290: `effect` is now a peer dependency (`^4.0.0`, stable Effect v4) instead of an
  exactly pinned runtime dependency, and `@qadi/react` declares `@effect/atom-react` as a peer too.
  Install them yourself: `pnpm add @qadi/core effect`. The public API is made of Effect classes, so the peer
  guarantees a single copy in your dependency tree.

  The minimum Effect version is now stable `4.0.0`. Since rc.118 the modules Qadi imports live outside
  `unstable/` (`effect/http`, `effect/http-api`, `effect/reactivity`, `effect/encoding`,
  `effect/persistence`, `effect/devtools`), and a single build cannot import both spellings. Stable
  `4.0.0` also changed `Effect.partition` to return `[passes, fails]` (it was `[fails, passes]`) and tightened
  `Schema.brand`'s tag type; `decideSubjects`/`filterSubjects` and the `@qadi/core` brands are adapted.
  Projects on a release candidate must upgrade to `4.0.0`.

### Patch Changes

- Updated dependencies [ab38290]
  - @qadi/core@0.9.0

## 0.8.0

### Minor Changes

- be76b5b: Fixed a real disclosure bug: five resolver/history-outage responses were serializing the real `Error.message`/`cause` (connection strings, internal error text) straight into a client-visible 502 body, because the wire schema reused the full error class instead of a redacted projection.

  `requiresPermission`'s return value is now a nominal `RequiredPermissionShape` brand — a raw `{ permission, policy }` literal passed directly to `.annotate(RequiredPermission, {...})` no longer type-checks, closing a silent-overwrite gap. `AccessDenied`'s HTTP body now carries `subjectId`/`policyTag`/`reason` (via the new `AccessDeniedPublic`/`toAccessDeniedPublic`) instead of being forced empty, and `UndischargedObligation`/`SubjectExtractionFailed` now encode their tag rather than answering a truly empty body a generated client could never actually decode.

  New exports: `DENIAL_STATUS`, `EnforcementErrorClass`, `classifyEnforcementError`, `logDenial`, `AccessDeniedRefused` (corrected), `RequiredPermissionShape`.

### Patch Changes

- 2ac15c3: Declare the internal `@qadi/core` (and, for `@qadi/devtools`, `@qadi/testing`) dependency as `workspace:^` instead of `workspace:*`. `pnpm publish` converts `workspace:*` into an exact version pin in the published tarball, so a consumer that already has an older `@qadi/core` on a compatible version gets a second, separately-resolved copy installed alongside it the moment any of these packages bump — two nominally-different instances of the same package, which TypeScript cannot always reconcile when a value's inferred type spans both (surfaced downstream as `TS2883: The inferred type ... cannot be named without a reference to ...`). `workspace:^` still gets fully resolved by `pnpm publish` (verified via `scripts/check-package-install.mjs`, no `workspace:`/`catalog:` protocol reaches the packed manifest) — it just publishes a caret range instead of an exact pin, so a consumer's own compatible `@qadi/core` continues to satisfy it in place.
- Updated dependencies [be76b5b]
  - @qadi/core@0.8.0

## 0.7.0

### Minor Changes

- 3f83e90: **Breaking:** `RequirePermission` now declares `requiredForClient: true`, so its full set of twelve enforcement-outcome schemas appears in a generated client's _static_ error type for every endpoint it guards — automatically, with no per-endpoint `error:` declaration needed. Previously this required hand-declaring a subset of `RequirePermission`'s own schemas on each endpoint (the workaround `examples/http-advanced/api.ts` used to ship, now removed).

  If you build a client via `HttpApiClient.make` against an API using `RequirePermission`, add `Effect.provide(passthroughClientLayer(RequirePermission))` to your layer graph. `passthroughClientLayer` is a new export — a fully generic, one-line forwarding implementation for any `requiredForClient` middleware with no real client-side behavior, not specific to `RequirePermission`.

  No runtime behavior changes: `RequirePermission` enforces exactly as before. Only the generated client's static type, and what it now requires to compile, changed. See ADR-QD-075 for the full decision record, including the accepted `PublicEndpoint` over-approximation limitation.

### Patch Changes

- c7aecf1: Bump `effect` to `4.0.0-rc.116` (and its lockstep catalog siblings `@effect/atom-react`, `@effect/platform-node`, `@effect/vitest`). No public API or runtime behavior changes for any `@qadi/*` package — confirmed by diffing the published `4.0.0-rc.115`/`4.0.0-rc.116` tarballs directly and grepping every changed symbol against this codebase's own source.
- Updated dependencies [c7aecf1]
  - @qadi/core@0.7.0

## 0.6.3

### Patch Changes

- @qadi/core@0.6.3

## 0.6.2

### Patch Changes

- 540e19c: Fix `RequirePermission`'s TypeScript typing gap where its declared `requires` never expanded to a concrete service union downstream (`HttpApiBuilder.group`, `HttpApiTest.groups`), forcing consumers into a type-widening cast to use the middleware at all.

  `RequirePermission` now declares `requires: never` and resolves its six evaluation-service dependencies (`AttributeResolver`, `RelationshipResolver`, `DecisionHistory`, `EvaluationId`, `CustomPredicate`, `SignatureHistory`) as an ordinary `RequirePermissionLive` build-time dependency instead — a ordinary, non-self-referential `Layer.effect` build-time capture, which TypeScript expands eagerly, unlike the deferred conditional type `effect`'s `HttpApiMiddleware.ApplyServices`/`Requires` computes for a self-referential middleware class with a non-trivial `requires`.

  `RequirePermission` also now declares `provides: CurrentSubject`, matching what it already does at runtime (`Effect.provideService(CurrentSubject, subject)` around every guarded request) — so a handler that reads `CurrentSubject` (directly, or transitively through `@qadi/core`'s `guard`/`Qadi.assert`) no longer carries an unresolvable `HttpRouter.Request<"Requires", CurrentSubject>` marker in its own type. The `publicEndpoint` branch now explicitly provides `anonymous` as the current subject, so the declaration stays honest for endpoints that skip subject extraction entirely.

  No behavior changes: both evaluation-service resolution and per-request subject provision happen exactly as before — only the type-level declaration changed, so `RequirePermissionLive`'s callers get plain, ordinary types end to end with no cast required.

- @qadi/core@0.6.2

## 0.6.1

### Patch Changes

- `0.6.0` was published from a checkout where `pnpm build` had never been run, so all 9 tarballs shipped `src/` and `package.json` only — no `lib/`, no `.d.ts`, no `index.js`. `0.6.0` could not be unpublished (no OTP access at the time), so it stays on the registry as a known-broken release; `npm deprecate` points installers at `0.6.1` instead. This release ships the intended build output, no source changes otherwise.

  Root cause fixed: each public package now has a `prepack` script (`pnpm -w run build`, not a package-local `tsc -b` — `@qadi/testing`, `@qadi/audit`, etc. depend on other workspace packages and a local-only build would not rebuild them) that runs automatically before `npm pack`/`npm publish`/`pnpm pack`/`pnpm publish`, so this can no longer happen regardless of which checkout the publish step runs from.

- Updated dependencies
  - @qadi/core@0.6.1

## 0.6.0

### Minor Changes

- 47e5683: `effect` bumped from `4.0.0-rc.112` to `4.0.0-rc.115` (`4.0.0-rc.113` shipped a broken `.d.ts` bundle — missing `Match`/`Schema` type exports — fixed in `rc.115`).

  **Breaking: the minimum supported Node version is now `>=22.12.0`, up from `>=20.19.0`.** This is forced by the bump: `@effect/vitest@4.0.0-rc.115` requires `vitest@^5.0.0`, and `vitest` 5 does not run on Node 20 at any patch level. There is no path that keeps both effect's newest rc and Node 20 support — see ADR-QD-074. If you run these packages on Node 20, stay on `effect@4.0.0-rc.112` and the previous published version until you can move to Node 22.12+.

  No public API changed. Internal-only: `effect/testing/FastCheck` was removed upstream, so this repo's own tests depend on `fast-check` directly now; `vitest`'s benchmark API moved to a `test`-context fixture, so `packages/core/bench/*.bench.ts` were ported to the new shape; `@stryker-mutator/vitest-runner` doesn't yet support `vitest` 5's `testNamePattern` change ([stryker-js#6210](https://github.com/stryker-mutator/stryker-js/issues/6210)), so it's patched via `pnpm patch` to backport the pending upstream fix (dev-only, not part of the published packages).

### Patch Changes

- Updated dependencies [47e5683]
  - @qadi/core@0.6.0

## 0.5.0

### Minor Changes

- Resolved all 202 findings from a full-codebase audit (2026-09-06), plus the two follow-up human-decision items it surfaced. Correctness fixes, spec-consistency corrections, and hardening spanning every package — no single public API change dominates; see the merged PRs (#28-#32) for the itemized findings.
- Resolved all 191 Low/Info findings from a second full-codebase audit (2026-09-07, issue #49), including several genuine correctness fixes surfaced along the way:
  - `Neq` now denies whenever either resolved operand is `undefined` (including the both-absent case), matching `Eq`'s existing fail-closed stance — previously matched on one side being absent (H2).
  - `projectAt` (`FieldPath.ts`) walks an explicit stack instead of the call stack, closing a stack-overflow on deeply-nested field specs.
  - The untrusted-decode depth guard is now shared between `Policy.ts` and `SinkCodec.ts` (H6), and the circuit breaker releases its probe claim on abnormal exit (H4).
  - `predicate-prisma`'s compiler constant-folds vacuous AND/OR identities so they never nest (C1); `predicate-sql`/`predicate-prisma` guard non-finite bounds so both interpreters agree.
  - `DecisionCache`'s coalesced-waiter interruption path was closed; its `maxDepth` key issue was confirmed already fixed.

  Also: spec-consistency sweeps across every behavior/invariant/traceability document, gate-blind-spot closures (dod-table, api-surface, doc-examples, mutation-upload), and house-style/BDD cleanup.

- Effect built-in adoption sweep (`packages/core` and downstream consumers), each replacing a hand-rolled equivalent: `EvaluationServicesNone` is now actually used at its ~37 call sites instead of being hand-retyped; `Effect.provideService` replaces `currentSubjectLayer` construction on the per-request path; `Schema.Finite`/`Schema.is` tighten `Predicate.ts`'s bounds and `isSecurityLabel`; `Array.dedupeWith`/`groupBy`, `Record.fromIterableWith`, `Struct.omit` replace hand-rolled equivalents in `Obligation.ts`/`Gates.ts`/`Pairing.ts`/`Permission.ts`/`Edits.ts`; `Metric.frequency`'s `preregisteredWords` option is now set on the frequencies that lacked it, and the circuit breaker's state is a tagged frequency instead of a 0/1/2 gauge; `resetTimeoutMs` is `Duration.Input`; `toWire`'s per-record encode uses `Schema.encodeSync` where the input is provably total.

  **Behavior change**: `decideSubjects`/`filterSubjects` (`SubjectSet.ts`) now use `Effect.partition` and never fail outright — a subject whose evaluation breaks is reported in a `failures` array instead of discarding every other subject's decision in the batch. `Qadi.filter`'s enforcement-path semantics are unchanged (still fail-fast, per `@qadi/promise`'s own contract and INV-QD-006).

- **Error-wire schema model** (ADR-QD-060, ADR-QD-072): all eleven `EnforcementError` tags — the nine that cross the `SinkCodec` wire, plus `AccessDenied`/`UndischargedObligation` for the HTTP response boundary — are now `Schema.TaggedError` instead of `Data.TaggedError`. This deletes ~200 lines of hand-mapped bridge code from `SinkCodec.ts` (`ErrorSchema`/`encodeError`/`decodeError`, replaced by `EvaluationErrorSchema`, their union directly).

  **HttpApi adoption** (`@qadi/http`): `RequirePermission`'s `HttpApiMiddleware` now declares `error: [...]`, letting the framework's own encoder answer nine of the eleven `EnforcementError` tags declaratively (real status + body, OpenAPI-visible) — the three disclosure-sensitive tags (`AccessDenied`, `UndischargedObligation`, `SubjectExtractionFailed`) stay tag-only-schema with an empty body. SSE framing in `DecisionStreamRoute.ts` now calls `effect/unstable/encoding/Sse`'s real encoder instead of a hand-built template string.

  **Breaking**: `handleMiddlewareEnforcementErrors` is removed from `@qadi/http`'s public API — `RequirePermission`'s declared `error:` now lets `HttpApiMiddleware` encode those tags itself, so the function it replaced no longer exists. `handleEnforcementErrors` (the bare-`HttpRouter` counterpart) is unaffected.

### Patch Changes

- Smaller fixes and consolidation rounding out this release:
  - `@qadi/audit`'s `encodeAuditEntry` now guards the whole record (`isRecordJsonSafe`) instead of `resource` alone — a circular or `BigInt`-valued `HasCustom.params` previously sailed past the guard and threw uncaught at the store write.
  - `@qadi/react`'s `Hydration.ts` now decodes with `UNTRUSTED_DECODE_OPTIONS`, refusing an excess property on a dehydrated entry or its embedded policy instead of silently stripping it.
  - `SinkCodec.ts`'s `toWire`/`fromWire`/`isRecordJsonSafe` dispatch is now `Match.tagsExhaustive` instead of a ternary/`if` chain — a third `SinkRecord` tag is now a compile error instead of a silent fall-through.
  - Five hand-built one-shot test gates now use `Latch`; `TestClock.testClockWith` replaces a cast-requiring fixture pattern; five duplicated `CollectingTracer` test helpers are consolidated into one shared `@qadi/testing` implementation.
  - The docs' flagship error-handling example now uses `Effect.catchTag` instead of `_tag ===` narrowing.

- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies
  - @qadi/core@0.5.0

## 0.4.0

### Minor Changes

- **`decisionStreamRoute` gains an optional `reauth` option.** Without it,
  `/__decisions` authorizes only once, at connect — a revoked or logged-out
  principal whose connection stayed open kept receiving every decision the
  process made for as long as the stream stayed up. `reauth: { interval }`
  re-extracts the subject from the same request and re-evaluates the policy
  against it on that interval, ending the stream on the first failed recheck;
  `EventSource`'s own reconnect recovers through a fresh connect-time check.
  Off by default — it is meaningless without a `SubjectExtractor` whose lookup
  actually consults something revocable. Adds `DecisionStreamOptions` and
  `reauthCheck` (the latter exported so the recheck is testable directly
  against `TestClock`, without a live SSE connection).

  **A frame with a non-JSON-safe resource no longer crashes the whole feed.**
  `decisionStreamRoute` now shares `@qadi/core`'s `isJsonSafe` guard (previously
  duplicated as a private helper inside `@qadi/audit`, now a single shared
  implementation): one bad decision's resource —
  a circular reference, a `BigInt` — drops just that one SSE frame instead of
  throwing out of `JSON.stringify` and ending every subscriber's connection
  over it.

### Patch Changes

- Updated dependencies
- Updated dependencies
  - @qadi/core@0.4.0

## 0.3.0

### Minor Changes

- 6136e3f: The HTTP boundary now fails in the right direction, and the package finally has
  a behaviour specification.

  **An endpoint that declares no authorization is refused.** `RequirePermission`
  served any endpoint carrying no `RequiredPermission` annotation — so adding an
  endpoint to a guarded group and forgetting one line published it, with no signal
  at build time, layer-build time or request time.

  ADR-QD-036 had rejected exactly this, by name, in its Alternatives section:
  _"annotate-and-forget … Rejected: it inverts this library's fail-closed posture
  … by making the **absence** of a permission requirement mean 'unguarded'."_ The
  rejected alternative shipped anyway, and a test asserted it was correct.

  **Breaking.** An endpoint meant to be reachable without authorization now says
  so:

  ```ts
  HttpApiEndpoint.get("health", "/health").pipe((e) =>
    e.annotate(PublicEndpoint, publicEndpoint("liveness probe, no subject exists yet")),
  );
  ```

  The `reason` is required and never read by the middleware — it is there so a
  reviewer can see that someone chose this. An endpoint declaring neither gets
  **500**, not 403: a missing declaration is a wiring mistake in the service, and
  reporting it as a permissions decision sends an operator to audit the wrong
  system. The endpoint's identifier is logged at error level.

  **`SubjectExtractorShape.extract` can now fail.** Its error channel was `never`,
  so an implementor whose token store broke had two options and both violated
  INV-QD-006: `Effect.die`, which escapes the adapters' `catchTag` entirely and
  turns an authorization path into a defect, or falling back to `anonymous`, which
  renders an outage as a denial. It now fails with `SubjectExtractionFailed` and
  both adapters map that to **502**.

  **Breaking**: `subjectExtractorBearer`'s `lookup` may return a failing Effect.
  A request carrying _no_ credential is still a success resolving to `anonymous` —
  that is a different answer from a broken store, and keeping the two apart is the
  point.

  **The Bearer scheme is matched case-insensitively**, per RFC 7235 §2.1. It
  compared `startsWith("Bearer ")`, so a legal `bearer …` had its credential
  silently discarded and was served as anonymous — which denied, so a parsing bug
  presented as a permissions problem.

  **`PolicyTooDeep` maps to 500, not 400.** No path in this package lets a request
  supply a policy, so the "malformed or hostile input" a 400 asserts cannot reach
  it — and a 400 is classified non-retryable client error, so the operator whose
  policy tree is too deep would never have been paged.

  Finally, **`spec/behaviors/23-http.md`** — the package shipped with no behaviour
  document, entering the traceability chain at the Decision link, which is how it
  came to contradict its own ADR unnoticed.

  See BEH-QD-174–180, INV-QD-034, ADR-QD-036 rev 1.3.

- f03d75c: The remaining gaps closed in code, and one open security default decided.

  **The obligation gate is recorded.** A binding obligation nobody discharges turns
  an allow into a refusal at the enforcement boundary, so a log of decisions alone
  showed such a request as `ALLOW` while the caller received
  `UndischargedObligation`. `ObligationRecord` now reports `Discharged`,
  `HandlerFailed`, `Refused` or `NotRequired`, paired to its decision by evaluation
  id.

  Per decision, not per obligation — `ObligationHandler` receives the whole array
  and returns `void`, so which individual duty was met is not knowable without
  changing that contract, and a handler reporting falsely would be unverifiable.
  Reporting cannot change the outcome: a failing handler reports `HandlerFailed`
  and then fails unchanged.

  **Breaking**: `DecisionSinkShape.record` takes `SinkRecord`, a tagged union of
  `DecisionRecord | ObligationRecord`, because discharge happens in `Qadi.ts` after
  `evaluate` has already emitted. `DecisionRecord` gains `_tag: "Decision"`.

  **Ports say which implementation they are.** A service value was an anonymous
  object literal, so the only way to tell a fail-closed default from a real store
  was to call it and infer from the answer — an operator seeing "everything denies"
  could not see that `AttributeResolverNone` was wired. Every port Shape gains an
  optional `name`; every shipped implementation sets it, wrappers compose it
  (`"attributeResolverFromRecord (retrying)"`), and nothing branches on it.

  **Port activity is counted.** `qadi_port_calls_total` and
  `qadi_port_retries_total`. An attribute already on the subject counts nothing,
  which is the short-circuit guarantee visible as an absence. Metrics rather than
  the sink, because `MetricRegistry`'s default is memoised and therefore readable
  with zero wiring, where per-decision correlation would mean threading a collector
  through `evaluateNode` and risking INV-QD-005 for a debug view.

  **`QadiAtoms.asked()`** records the distinct questions an atom set has been
  asked. `Atom.family` keys structurally, so several `<Can>` on one policy are one
  atom; a panel keyed by component instance would invent a distinction the
  architecture does not have, and DOM highlighting is dropped rather than bought
  with a registry [AGENTS.md §13](https://github.com/leaderiop/qadi/blob/main/AGENTS.md) forbids.

  **`/__permissions` is guarded by default.** It publishes every guarded path and
  the permission each requires — a map of what to attack and where — and shipped as
  a bare `PermissionRegistryRoute` constant with no guard of its own.

  **Breaking**: that constant is replaced by
  `permissionRegistryRoute(permission, policy)`.
  `permissionRegistryRouteUnguarded(reason)` is the explicit opt-out and logs a
  warning on every request, so a local choice that reaches production is visible in
  the logs of the environment it is wrong in.

  Two things were **refused** rather than built, and the reasons are recorded: a
  cache TTL, whose natural use ("cache for five minutes") is exactly the
  backend-revocation hazard `DecisionCache`'s own documentation warns about; and
  per-obligation discharge state, above.

  Finally, every package now has a **README** — all five npm pages would have
  rendered blank — plus `homepage`, `bugs`, `engines` and keywords.

  See BEH-QD-195–198, BEH-QD-180 rev 1.1.

- 2227e5e: A live decision feed, and the route that serves it.

  **`decisionSinkFeed`** is the buffering sink ADR-QD-045 deferred — deferred then
  because building one against no transport would have been speculative, built now
  because there is one. Publishing **never blocks and never fails**, whatever the
  reader is doing and including when there is none: a `PubSub.sliding` with
  `publishUnsafe` drops its oldest entry rather than waiting. That is the only
  acceptable behaviour for something an authorization decision waits on.

  Sliding rather than dropping, so a reader that reconnects gets the most recent
  decisions — matching how `decisionSinkRing` evicts, so a reader sees one policy
  rather than two. `replay` hands a joining reader recent records before live ones.

  **`decisionStreamRoute(permission, policy, stream)`** serves `/__decisions` as
  Server-Sent Events.

  **Guarded, with no unguarded variant** — unlike `/__permissions`, and the
  asymmetry is the disclosure. A topology is a map; decisions are the traffic on
  it, including subject ids, verdicts, resources and whatever a `Trace` names about
  why something refused.

  There is deliberately **no `NODE_ENV` gate**. An ambient value deciding who may
  read authorization data is precisely the inversion BEH-QD-174 rejects:
  authorization comes from a policy, and a variable that merely happens to be unset
  must never be what opens a route. A deployment that wants this off does not mount
  it.

  **SSE rather than a WebSocket**, decided by the traffic. Records flow one way, so
  SSE keeps the route on plain HTTP and therefore inside the same router,
  middleware and `guardRoute` as everything else here; a socket's upgrade path sits
  outside all three and would re-answer authorization on its own terms.
  `EventSource` reconnects by itself, which pairs with `replay`.

  Recorded as a cost rather than hidden: SSE is one-way, so a devtools that later
  wants to send something — a replay request, a filter — needs a second channel.

  See BEH-QD-201, BEH-QD-202, ADR-QD-046.

### Patch Changes

- Updated dependencies [efa3435]
- Updated dependencies [dc767f2]
- Updated dependencies [d251db4]
- Updated dependencies [a61dadc]
- Updated dependencies [f1c6aa5]
- Updated dependencies [50bf38a]
- Updated dependencies [2227e5e]
- Updated dependencies [39b7cbe]
- Updated dependencies [0649129]
- Updated dependencies [f03d75c]
- Updated dependencies [0363a5a]
- Updated dependencies [e2a44d9]
- Updated dependencies [73508bb]
- Updated dependencies [0363a5a]
  - @qadi/core@0.3.0
