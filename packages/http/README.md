# @qadi/http

`effect/http` and `httpapi` bindings for
[`@qadi/core`](https://www.npmjs.com/package/@qadi/core): enforcement
middleware, subject extraction, and a permission registry.

```sh
pnpm add @qadi/http @qadi/core effect
```

## Authorization is declared, never inferred

An endpoint annotated with neither a permission requirement nor an explicit
public marker is **refused**: `guardApi` fails to build, naming the group and the
endpoint (`AccessNotDeclared`). Absence of a requirement never means
"unguarded": forgetting one annotation would otherwise publish an endpoint with
no signal at build time, layer-build time or request time.

```ts
HttpApiEndpoint.get("health", "/health").pipe((e) =>
  e.annotate(PublicEndpoint, publicEndpoint("liveness probe, no subject exists yet")),
);
```

The `reason` is required and never read by the middleware. It exists so a
reviewer can see that someone chose this.

Only an endpoint declares access. A `RequiredPermission` or `PublicEndpoint` on
a group or on the API is **refused** too, never ignored: `guardApi` fails with
`MisplacedAccessDeclaration`, naming the group or the API. To declare for a whole
group, write it into each endpoint's own annotations:

```ts
HttpApiGroup.make("documents")
  .add(HttpApiEndpoint.get("read", "/documents"), HttpApiEndpoint.get("list", "/documents/all"))
  .annotateEndpoints(RequiredPermission, requiresPermission(anEndpoint, { permission: readPermission, policy: readPolicy }));
```

## Guarding an `HttpApi`

`guardApi(Api)` is the one layer that guards an `HttpApi`: it provides the
`RequirePermission` middleware for that API and, by being built, registers every
endpoint it enforces with `PermissionRegistry`. It requires `PermissionRegistry`,
the subject extractor and the standing evaluation services. `guardApi` reads each
endpoint's declaration once, when it is built, and the middleware looks the endpoint
up in the result.

An endpoint the middleware is not attached to (`.middleware(RequirePermission)`
before `.add(group)`, no middleware, or middleware on one group only) is refused
rather than served to anyone: a compile error where the type is precise, and
`RequirePermissionNotAttached` at layer build otherwise. The middleware answers
500, with one error log naming it, for an endpoint that is not part of the `HttpApi` value it was built from
(another API, or a `prefix`ed copy), so pass `guardApi` the same value
`HttpApiBuilder.layer` serves. Bare routes register the same
way, because `addGuardedRoute` registers in the layer that adds the route.

## Building your own surface

`authorizeRequest` is the one step every surface here goes through: it extracts
the subject, loads the resource (none by default), guards it and logs a denial or
an extraction failure once. A surface this package does not ship keeps only its
own answer. It registers nothing: a surface that should appear in `/__permissions`
registers with `PermissionRegistry.register` when its layer is built.

```typescript
import * as Effect from "effect/Effect";
import type * as HttpServerRequest from "effect/http/HttpServerRequest";
import * as HttpServerResponse from "effect/http/HttpServerResponse";
import { hasPermission, permission } from "@qadi/core";
import { HTTP_ENFORCEMENT_TAGS, authorizeRequest, toResponse } from "@qadi/http";

const readPermission = permission("document", "read");

export const handle = (request: HttpServerRequest.HttpServerRequest) =>
  authorizeRequest(readPermission, hasPermission(readPermission))(request).pipe(
    Effect.map(({ subject }) => HttpServerResponse.text(`hello ${subject.id}`)),
    Effect.catchTag(HTTP_ENFORCEMENT_TAGS, (error) => Effect.succeed(toResponse(error))),
  );
```

## Status mapping

| Error | Status | Because |
| ----- | ------ | ------- |
| `AccessDenied`, `UndischargedObligation` | 403 | the policy's answer |
| `AttributeResolveError`, `RelationshipResolveError`, `DecisionHistoryUnavailable`, `SubjectExtractionFailed`, `CustomPredicateError`, `SignatureHistoryUnavailable` | 502 | a dependency of this service broke |
| `MissingAction`, `MissingResource`, `MissingResourceId`, `PolicyTooDeep` | 500 | a wiring mistake in this service |

A guarded route passes no obligation handler, so a binding obligation on its policy always answers 403 `UndischargedObligation`.

The 403/502 split is the library's central rule at the wire: a broken attribute
store must never be reported as "not permitted". The bare-route `toResponse` answers
an empty body; `RequirePermission` answers a redacted body that always carries
`_tag` (a denial adds `subjectId`, `policyTag` and `reason`). Never the trace — it
names every node and why it refused, which is not for the caller.

## Generated clients over-approximate errors

A guarded endpoint's generated client method claims all twelve
`RequirePermission` enforcement tags in its error type — including a
`PublicEndpoint`-annotated endpoint, which can produce none of them. This is a
known, accepted limitation, not a bug: the upstream `HttpApiMiddleware` type
has no per-endpoint override point for `clientError`, and giving one up would
mean detaching middleware per endpoint, reopening the fail-closed attachment
[ADR-QD-036](../../spec/decisions/036-qadi-http-package-shape.md)'s
one-enforcement-path, fail-closed design. A client author handling the full
error union on a public route
is writing dead `catchTag` arms for tags that route cannot produce.

See
[ADR-QD-075](../../spec/decisions/075-clienterror-typing-for-requirepermission.md)
for the full reasoning, including the build-time annotation-completeness
check left open as future work rather than built here.

## The permission registry

`/__permissions` publishes every guarded path and the permission it requires
(every route registered through `guardApi` or `addGuardedRoute`), which is a map of
what to attack and where. It is therefore served **behind a
policy**:

```ts
permissionRegistryRoute(adminPermission, isAdmin)
```

`permissionRegistryRouteUnguarded(reason)` exists for local development and says
so in the logs on every request.

## The devtools routes

**The default is the preset.** `devtoolsServer` from `@qadi/devtools/server` mounts the stream, the
backlog, the permission registry and the diagnostics route behind one guard (and, given a `remedies`,
`whoCan` or `whyNot` option, that grant's route behind its own), and in production only the routes the host names. Use the constructors below when a host guards its routes differently.

The decision stream (`/__decisions`), its backlog and the permission registry take
`{ prefix }` and answer at `devtoolsPath(route, prefix)`. `devtoolsRoutes(permission,
policy, log, { prefix })` mounts all three behind one guard; it has no unguarded form.
Build your client's URL with the same function and prefix, never by hand:

```ts
devtoolsRoutes(readDevtools, canReadDevtools, log, { prefix: "/devtools" });
sourceFromStream({ url: devtoolsPath("decisions", "/devtools"), httpClient: FetchHttpClient.layer }); // @qadi/devtools
```

### The remedies route

`remediesRoute(permission, policy, options?)` mounts `GET /__remedies` (`devtoolsPath("remedies", prefix)`)
behind its own guard, and it is how the dock learns whether a viewer may see remedies, which are recipes for
gaining access. A permitted subject gets exactly `204` with no body, `cache-control: private, no-store` and
`vary: Cookie`; a denied or anonymous request is the guard's `403`, and only `GET` is served. It lists itself in
`/__permissions` like every guarded route. `DevtoolsRoute`, the union `devtoolsPath` and `devtoolsCors` take,
is `"decisions" | "backlog" | "permissions" | "diagnostics" | "remedies" | "whoCan" | "whyNot"`.

`devtoolsRoutes` mounts it only when given the `remedies` option, `{ permission, policy? }`. The policy defaults
to the read policy and `hasPermission(permission)` together, so the read permission never grants it and a viewer
who may not read the decisions is never told they may see remedies. A policy of your own replaces that default;
this one gives it a label:

```typescript
import { allOf, hasPermission, labeled, permission } from "@qadi/core";
import type { DecisionLog } from "@qadi/core";
import { devtoolsRoutes, remediesRoute } from "@qadi/http";

const viewer = permission("devtools", "read");
const verifier = permission("devtools", "remedies");
const mayVerify = labeled("may verify fixes for denials", allOf([hasPermission(viewer), hasPermission(verifier)]));

// The three routes for a viewer, and `/devtools/__remedies` for a viewer who holds both.
export const routes = (log: DecisionLog) =>
  devtoolsRoutes(viewer, hasPermission(viewer), log, {
    prefix: "/devtools",
    remedies: { permission: verifier, policy: mayVerify },
  });

// Or the route alone, behind a guard of its own.
export const grant = remediesRoute(verifier, mayVerify, { prefix: "/devtools" });
```

`devtoolsServer` from `@qadi/devtools/server` takes the same `remedies` option, and in production mounts the
route only when `allowInProduction` names `"remedies"` as well. The `cors` option's preflight answers the route's
path like the others.

The remedies permission does not hide the policy: every record a read viewer receives carries its policy (a sink's redaction never touches the policy body), and Why not's branches and the Simulator read it. To keep a policy's structure from a viewer, do not grant them the read permission.

### The who-can route

`whoCanRoute(permission, policy, options?)` mounts `GET /__who-can` (`devtoolsPath("whoCan", prefix)`) and answers
exactly as the remedies route does: `204` with no body, `cache-control: private, no-store` and `vary: Cookie` to a
permitted subject, the guard's `403` to everyone else, whatever query it is sent. It is the grant and nothing more.
Who-can lists the subjects a policy admits, an enumeration oracle, so the dock computes it over candidates it holds
and the server never answers subjects: no route takes a subject, a policy or a resource.

`devtoolsRoutes` mounts it only when given the `whoCan` option, `{ permission, policy? }`, and the policy defaults to
the read policy and `hasPermission(permission)` together, so neither permission alone grants it. A `whoCan`, `whyNot` or `remedies` permission equal to the read `permission` would give every
reader the grant, so `devtoolsRoutes` throws a `DevtoolsPermissionShared` (its `grant` names which) at the call.
`devtoolsServer` takes the same `whoCan` option, and in production mounts the route only when `allowInProduction`
names `"whoCan"` as well; naming it without the option throws when the preset is built.

```typescript
import { allOf, hasPermission, labeled, permission } from "@qadi/core";
import type { DecisionLog } from "@qadi/core";
import { devtoolsRoutes, whoCanRoute } from "@qadi/http";

const viewer = permission("devtools", "read");
const explorer = permission("devtools", "who-can");
const mayAskWhoCan = labeled("may ask who can", allOf([hasPermission(viewer), hasPermission(explorer)]));

// The three routes for a viewer, and `/devtools/__who-can` for a viewer who holds both permissions.
export const routes = (log: DecisionLog) =>
  devtoolsRoutes(viewer, hasPermission(viewer), log, {
    prefix: "/devtools",
    whoCan: { permission: explorer, policy: mayAskWhoCan },
  });

// Or the route alone, behind a guard of its own.
export const grant = whoCanRoute(explorer, mayAskWhoCan, { prefix: "/devtools" });
```

### The why-not route

`whyNotRoute(permission, policy, options?)` mounts `GET /__why-not` (`devtoolsPath("whyNot", prefix)`) and answers
exactly as the who-can route does: `204` with no body, `cache-control: private, no-store` and `vary: Cookie` to a
permitted subject, the guard's `403` to everyone else, whatever query it is sent. Why-not says how a denied question could
be allowed, which shows what a policy requires, so an agent served by `qadi mcp` (`@qadi/cli`) gets the why-not section of an
explanation only behind this grant. The route is the grant and nothing more: the explanation is computed by the caller over
the records it already reads, and no route takes a subject, a policy or a resource.

`devtoolsRoutes` mounts it only when given the `whyNot` option, `{ permission, policy? }`, and the policy defaults to
the read policy and `hasPermission(permission)` together, so neither permission alone grants it. A `whyNot` permission
equal to the read `permission` throws a `DevtoolsPermissionShared` whose `grant` is `"whyNot"`. `devtoolsServer` takes the
same `whyNot` option, and in production mounts the route only when `allowInProduction` names `"whyNot"` as well; naming it
without the option throws when the preset is built.

```typescript
import * as Layer from "effect/Layer";
import { allOf, hasPermission, labeled, permission } from "@qadi/core";
import type { DecisionLog } from "@qadi/core";
import { devtoolsRoutes, whyNotRoute } from "@qadi/http";

const viewer = permission("devtools", "read");
const explainer = permission("devtools", "why-not");
const mayAskWhyNot = labeled("may ask why not", allOf([hasPermission(viewer), hasPermission(explainer)]));

// The routes for a viewer, and `/devtools/__why-not` for a viewer who holds both permissions.
export const routes = (log: DecisionLog) =>
  devtoolsRoutes(viewer, hasPermission(viewer), log, {
    prefix: "/devtools",
    whyNot: { permission: explainer, policy: mayAskWhyNot },
  });

// Or the route alone, merged into a router of your own beside the read routes.
export const router = (log: DecisionLog) =>
  Layer.mergeAll(
    devtoolsRoutes(viewer, hasPermission(viewer), log, { prefix: "/devtools" }),
    whyNotRoute(explainer, mayAskWhyNot, { prefix: "/devtools" }),
  );
```

## Answering ports for a remote client

A browser that re-checks a seeded decision asks a server for each port's answer.
`portRoutes(permission, policy, serving, options?)` serves `POST <prefix>/<PortName>` behind a
policy (and lists the paths in `/__permissions`); `portRoutesUnguarded(reason, serving,
options?)` serves the extracted subject's own questions with no policy and says so once in
the logs. Both answer **only about the request's subject** (a question naming anyone else is a
403), serve only the ports and names `serving` declares (`servingFor(policies)` derives it),
and reply with a closed JSON union and `Cache-Control: no-store`. A question whose body is not
declared `content-type: application/json` is refused `Malformed` (400) unread, so a cross-site
form post cannot ask about the signed-in user; `remotePortsLayer` always sends it. The default
prefix is `/__ports`.

```ts
portRoutesUnguarded("answers only about the session's own subject", servingFor(policies), {
  prefix: "/ports",
});

remotePortsLayer({ baseUrl: "/api", prefix: "/ports", ports: ["AttributeResolver"] }).pipe(
  Layer.provide(FetchHttpClient.layer),
);
```

`remotePortsLayer` is the client half: a store outage, a refusal and an unreadable reply are
each the port's own typed error (never `"Unknown"`), so an outage fails the evaluation
instead of denying or granting. For cookies, provide
`Layer.succeed(FetchHttpClient.RequestInit, { credentials: "same-origin" })`. See
[ADR-QD-107](../../spec/decisions/107-a-port-is-answered-remotely-through-its-description.md).

## Answering decisions for a browser

A browser that shows what a policy allows asks the server for a batch of decisions.
`decisionsRoute(catalog, options?)` serves `POST /__decide` through `@qadi/core`'s
`answerDecisions`, for the session's own subject only (a request carrying another subject's
key is a 403 and evaluates nothing). It registers no permission, sends
`Cache-Control: private, no-store` and `Vary: Cookie` on every response, and reads the body
under `maxBodyBytes` (256 KiB by default), refusing a larger one as `TooLarge`. The reply is
always a `DecisionsAnswer`, whatever the status. A request must carry
`content-type: application/json` (`@qadi/effect-ui`'s `remoteEvaluation` already sends it), or it is
`Malformed` and its body is never read: a cross-site form post carries the session cookie with no
preflight, and JSON is the type that forces one.

```ts
decisionsRoute(catalog);
decisionsRoute(catalog, { key, path: "/api/decide" }); // HMAC-keyed subject keys, another path
```

A decisions allow is presentation, not enforcement: it says what a UI may show. A handler
that acts still goes through `addGuardedRoute` or `guardApi`, which re-evaluate on server-held
resources on every request. See
[ADR-QD-229](../../spec/decisions/229-the-decisions-route-answers-only-the-sessions-own-decisions.md).

## License

MIT
