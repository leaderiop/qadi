# ADR-QD-236 — The devtools routes reauthorize by default, allow exact origins and serve diagnostics

> **Document Control**
>
> | Property       | Value                                                              |
> | -------------- | ------------------------------------------------------------------ |
> | Document ID    | QADI-ADR-236                                                       |
> | Revision       | 1.1                                                                |
> | Effective Date | 2026-12-04                                                         |
> | Status         | Accepted — amends ADR-QD-046; amended 2026-12-07 (ADR-QD-245: the probe and the log identity) |
> | Author         | Qadi Engineering                                                   |
> | Classification | Architecture Decision Record                                       |
> | Change History | 1.1 (2026-12-07): Note: amended by ADR-QD-245 (CCR-QD-551)<br>1.0 (2026-12-04): accepted (CCR-QD-528)                            |

---

## Context

[ADR-QD-046](./046-a-decision-feed-is-sse-and-guarded.md) made the decision feed Server-Sent Events,
guarded like any other route, and gave `decisionStreamRoute` an optional `reauth`. Three gaps remain
for a devtools viewer that is a browser on another origin or a CLI:

- **A stream outlives its authorization.** `reauth` is off unless given, so a viewer whose permission
  was revoked after connecting keeps receiving decisions on the open connection.
- **A cross-origin browser cannot reach the routes safely.** Cookies and an `Authorization` header need
  CORS, and `*` with credentials, a reflected origin and effect's empty-array `*` each hand the stream
  to any origin that holds the viewer's cookie.
- **The diagnostics reading has no remote route.** The wiring report and port activity are in-process
  only, and a later preset needs a guarded route it can also use as a capability probe.

The installed `effect@4.2.0` is the reference. `HttpMiddleware.cors` answers `*` for an empty origin
array, sends one origin to every requester for a one-origin array, and sends
`access-control-allow-credentials` to every requester when `credentials` is set; with a predicate it
answers per request. A global router middleware wraps the handler that runs `router.find`, so an
`OPTIONS` for a GET-only path reaches it before the 404, and the first-added middleware is outermost.
`HttpClient.TracerPropagationEnabled` adds `b3` and `traceparent` request headers, which a preflight
that does not list them fails.

## Decision

1. **Reauth is on by default** (phase decision D-14, Breaking). The option is the closed
   `reauth?: { interval } | "off"`. Absent means `DEFAULT_REAUTH_INTERVAL`, 60 seconds, exported from
   `@qadi/http`; `"off"` is the named opt-out; a zero or negative interval still throws at
   construction. Reauth re-runs the guard against a fresh extraction from the original request, so a
   revocation is seen only through a `SubjectExtractor` that consults a live store: a self-contained
   token that is still valid stays valid, and the documentation says so. A refusal ends the stream with
   **no terminal frame**: a new event name would change the closed `DecisionStreamEvent` union, which
   is a wire change. The client's reconnect then meets the guard's 403 and ends in `Refused`
   (ADR-QD-237). The backlog and diagnostics routes are one-shot GETs authorized per request and need
   no reauth.

2. **The devtools routes accept an exact-origin CORS allowlist, answered ahead of the guard** (D-15).
   `devtoolsRoutes(..., { cors: { origins, credentials? } })`, and the public `devtoolsCors` layer.
   - **Origins** are exact serialized origins, `http` or `https`, `scheme://host[:port]`. An empty list,
     `*`, `null`, a path, a query, a fragment, another scheme and a duplicate throw at construction.
   - **Scope.** A global middleware acts only on the exact devtools route paths for the prefix, never
     the whole prefix, which may hold the host's own API. It wraps `HttpMiddleware.cors` with a
     **predicate**, never the array form.
   - **Allowlisted origin.** The response carries `access-control-allow-origin` set to that origin,
     `Vary: Origin`, allowed method `GET`, allowed headers `authorization` and `last-event-id`, and
     credentials only when `credentials` is set.
   - **Any other origin, or none,** gets only `Vary: Origin`. The middleware does not call effect's
     `cors` for it, because effect's sends `access-control-allow-credentials` to every requester.
   - **Preflight** is answered by the middleware before the guard runs, and no `OPTIONS` route is
     registered: an `OPTIONS` route that skipped the guard would be a bypass for a later method.
   - **A host's own global CORS layer** also sees the devtools paths. The host excludes the devtools
     paths from it; the observed order (first-added is outermost) is documented.
   - Rejected: `HttpRouter.cors`, which is global to the host's whole application and takes only the
     array form.

3. **The diagnostics reading is a guarded devtools route** (D-16). `DevtoolsRoute` gains
   `"diagnostics"`, the segment `__diagnostics`, as a full edit of the closed union.
   `diagnosticsRoute(permission, policy, read, options)` takes `read: Effect<Schema.Json>`, so
   `@qadi/http` learns no devtools type. `devtoolsRoutes` mounts it under the same guard and prefix
   when given `diagnostics`, so none can be mounted unguarded by accident (ARCH-66). Responses carry
   `cache-control: private, no-store` and the `Vary` set, as `decisionsRoute` does. The status is 200
   for a permitted subject and the guard's 403 otherwise, pinned now because a later capability probe
   reuses the route.

## Consequences

- **Breaking, with a changeset and an upgrade note.** A host that relied on a stream that never
  re-checked must now pass `reauth: "off"` to keep that, or accept a 60-second re-check.
- **T-120-12, T-120-13, T-120-14, T-120-15, T-120-21 (the phase's threat rows)** are closed by points
  1, 1, 2, 2 and 3.
- **A static token does not revoke.** The limit is stated in the docs and is an accepted risk.
- **Existing http tests** that expect a stream with no reauth change by the listed expectation only:
  the default-reauth type pins.

## Related

Amends [ADR-QD-046](./046-a-decision-feed-is-sse-and-guarded.md). Reads
[ADR-QD-097](./097-a-decision-log-is-a-sink-and-its-own-history.md),
[ADR-QD-107](./107-a-port-is-answered-remotely-through-its-description.md) (the shape of a route
address). The behaviours that state it are BEH-QD-912 (reauth), BEH-QD-913 (CORS), BEH-QD-914 (the
diagnostics route) and BEH-QD-915 (the diagnostics wire); the invariants are INV-QD-471 (a refusal is
terminal) and INV-QD-472 (CORS never answers a non-allowlisted origin).

> **Note (2026-12-07, ADR-QD-245, CCR-QD-551).** The diagnostics route is the client preset's capability probe: only an exact 200 whose body decodes counts as the viewer's permission, and its reading carries the served log's `environment` and `epoch`, written both or neither, so the model's `ForeignLog` explanation is exact. The routes a production server mounts are the ones `allowInProduction` names, each still guarded by `permission`. See [ADR-QD-245](./245-devtools-in-two-calls-a-server-preset-a-client-preset-and-on-demand-production-loading.md).
