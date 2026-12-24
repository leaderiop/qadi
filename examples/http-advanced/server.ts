/**
 * Advanced `@qadi/http` usage with an Effect HTTP server.
 *
 * One application exercising every mechanism the package ships, wired the way
 * ADR-QD-036 intends them to compose:
 *
 *  1. `HttpApi` endpoints, each annotated with either a permission requirement
 *     (`requiresPermission`) or a deliberate public declaration
 *     (`publicEndpoint`). An endpoint annotated with neither is **refused** at
 *     "unguarded".
 *  2. The `RequirePermission` middleware, registered once on the whole API. It
 *     resolves the subject per request through the pluggable `SubjectExtractor`
 *     service and **provides `CurrentSubject`**, so handlers read who is asking
 *     without knowing how the credential arrived.
 *  3. Bare `HttpRouter` routes guarded by `addGuardedRoute` — same
 *     enforcement, same registry visibility, but with a per-request
 *     `loadResource`, so the policy is evaluated against the *real* resource
 *     and the handler receives the `Authorized` witness. A resource-scoped
 *     re-check inside the handler via `guard` is defense in depth.
 *  4. The `/devtools/__decisions` SSE route serving a decision log — its
 *     backlog, a `synced` marker, then live frames, resumable with
 *     `Last-Event-ID` — with `reauth` — the stream re-extracts the subject and
 *     re-checks the policy on an interval, so a revocation mid-stream ends the
 *     connection. Mounted under the `/devtools` prefix, its path built by
 *     `devtoolsPath`, the same rule a client builds its URL with.
 *  5. The `/devtools/__permissions` registry route, served **behind a policy**,
 *     under the same prefix, merging endpoint annotations and bare routes into
 *     one audit topology. Both register because they guard: `guardApi` when
 *     its layer is built, `addGuardedRoute` when its route is.
 *  6. The 403/502 split at the wire: an unknown token resolves to `anonymous`
 *     (a denial, 403); a broken credential store fails with
 *     `SubjectExtractionFailed` (an outage, 502 — never a silent lockout).
 *
 * Run with Bun (resolves the workspace packages' `src` directly):
 *
 * ```sh
 * bun examples/http-advanced/server.ts
 * ```
 */
import * as NodeHttp from "node:http";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as HttpApiBuilder from "effect/http-api/HttpApiBuilder";
import * as HttpRouter from "effect/http/HttpRouter";
import * as HttpServer from "effect/http/HttpServer";
import * as HttpServerResponse from "effect/http/HttpServerResponse";
import * as HttpServerRequest from "effect/http/HttpServerRequest";
import type { AuthSubject } from "@qadi/core";
import {
  allOf,
  AttributeResolveError,
  AttributeResolver,
  CurrentSubject,
  decisionCacheLayer,
  EvaluationIdLive,
  guard,
  makeDecisionLog,
  gte,
  hasAttribute,
  hasPermission,
  hasResourceAttribute,
  makeSubject,
  permission,
  permissionKey,
  portsLayer,
} from "@qadi/core";
import {
  PermissionRegistryLive,
  SubjectExtractionFailed,
  addGuardedRoute,
  decisionStreamRoute,
  devtoolsPath,
  guardApi,
  permissionRegistryRoute,
  subjectExtractorBearer,
} from "@qadi/http";
import { Api, readPermission, readPolicy } from "./api.ts";

// Where the devtools routes are mounted; `devtoolsPath` gives the path each answers at.
const devtoolsPrefix = "/devtools";

// ---------------------------------------------------------------------------
// Policies and permissions
// ---------------------------------------------------------------------------

const writePermission = permission("document", "write");
const adminPermission = permission("admin", "introspect");

const adminPolicy = hasPermission(adminPermission);

// Write access: the permission gate plus subject clearance plus a resource
// attribute, evaluated as one tree. `addGuardedRoute` evaluates this against
const writePolicy = allOf([
  hasPermission(writePermission),
  hasAttribute("clearance", gte(1)),
  hasResourceAttribute("minClearance", gte(1)),
]);

// ---------------------------------------------------------------------------
// Subjects — a token store standing in for whatever a deployment actually uses
// ---------------------------------------------------------------------------

const ALICE_TOKEN = "alice-token";
const BOB_TOKEN = "bob-token";
const ADMIN_TOKEN = "admin-token";

const subjects: Record<string, AuthSubject> = {
  [ALICE_TOKEN]: makeSubject({
    id: "alice",
    permissions: [permissionKey(readPermission), permissionKey(writePermission)],
  }),
  [BOB_TOKEN]: makeSubject({ id: "bob", permissions: [permissionKey(readPermission)] }),
  [ADMIN_TOKEN]: makeSubject({ id: "admin", permissions: [permissionKey(adminPermission)] }),
};

// Clearance "lives" in an attribute store, not in the policy — the policy only
// names what it needs.
const clearances: Record<string, number> = { alice: 5, bob: 0 };

/** Set `true` to see an outage answer 502 where a denial answers 403. */
let credentialStoreDown = false;

const lookupSubject = (token: string): Effect.Effect<AuthSubject, SubjectExtractionFailed> => {
  if (credentialStoreDown) {
    // The store broke. This is not "no credential" — that would be
    // `anonymous`, a subject the policy then denies (403). This failure is
    // INV-QD-006 at the HTTP boundary: an outage must surface as 502.
    return Effect.fail(new SubjectExtractionFailed({ reason: "token store unreachable" }));
  }
  // An unrecognized token is not an outage: the subject is `anonymous`, which
  // holds no permissions, so every guarded route denies it with 403. The token
  // is never part of the id: an id is in every decision record and denial, and an
  // expired token is still a credential.
  return Effect.succeed(subjects[token] ?? makeSubject({ id: "anonymous" }));
};

// ---------------------------------------------------------------------------
// The HttpApi half — the shared contract from `api.ts`, handlers here
// ---------------------------------------------------------------------------

// An endpoint annotated with neither a permission requirement nor a public
// marker — the wiring mistake that used to serve itself unguarded — is
// refused when the layer is built, naming it, instead:
//
//   HttpApiEndpoint.get("forgotten", "/documents/forgotten")  → guardApi refuses to build
//                                                               (AccessNotDeclared)

const DocumentsHandlers = HttpApiBuilder.group(Api, "documents", (handlers) =>
  handlers
    .handle("read", () => Effect.void)
    .handle(
      "me",
      () =>
        Effect.gen(function* () {
          const subject = yield* CurrentSubject;
          return { subjectId: subject.id };
        }),
    )
    .handle("health", () => Effect.void),
);

const ApiRoutes = HttpApiBuilder.layer(Api).pipe(
  Layer.provide(DocumentsHandlers),
  Layer.provide(guardApi(Api)),
);

// ---------------------------------------------------------------------------
// The bare-HttpRouter half — resource-scoped enforcement on plain routes
// ---------------------------------------------------------------------------

// A pretend document store. `loadResource` is where the real one goes; it runs
// per request, before the policy is evaluated, so matchers like
// `hasResourceAttribute` above see the actual resource. It returns the
// attributes a policy reads and never the content, because the resource decided
// on is recorded in the decision log; a handler reads the body after the Allow.
const documents: Record<string, { minClearance: number; body: string }> = {
  "acme-42": { minClearance: 1, body: "quarterly report" },
};

/** `request.url` is path-only on this server — give `new URL` a base. */
const findDocument = (request: HttpServerRequest.HttpServerRequest) =>
  documents[new URL(request.url, "http://localhost").pathname.split("/").pop() ?? ""] ?? {
    minClearance: 0,
    body: "",
  };

const loadDocument = (request: HttpServerRequest.HttpServerRequest) =>
  Effect.sync(() => ({ minClearance: findDocument(request).minClearance }));

const ReadOneRoute = addGuardedRoute(
  "GET",
  "/documents/:id",
  readPermission,
  readPolicy,
  loadDocument,
)(() =>
  Effect.map(HttpServerRequest.HttpServerRequest, (request) =>
    HttpServerResponse.jsonUnsafe(findDocument(request)),
  ),
);

const WriteRoute = addGuardedRoute(
  "POST",
  "/documents/:id",
  writePermission,
  writePolicy,
  loadDocument,
)(
  // The route-level check already evaluated `writePolicy` against this exact
  // resource; the handler re-checks it through `guard` — defense in depth,
  // and `guard`'s obligation-discharging semantics. The `Authorized` witness
  // arrives as the first handler argument.
  (_authorized, resource) =>
    guard(writePermission, writePolicy)(resource, () => Effect.void).pipe(
      // The route answers (403/502) and logs a denial the inner guard raises,
      // through the package's own table: no catch needed here.
      Effect.as(HttpServerResponse.text("written")),
    ),
);

// ---------------------------------------------------------------------------
// Composition — named intermediate steps, for reading: each line says what it
// adds. (An inline chain of this length also type-checks on `effect@4.0.0`; an
// older note here claimed it silently inferred `any`, which does not reproduce.)
// ---------------------------------------------------------------------------

const AttributeServices = Layer.succeed(AttributeResolver, {
  resolve: (subjectId, attribute) => {
    if (process.env["RESOLVER_DOWN"] === "1") {
      // The attribute store is down. The middleware's declared
      // `AttributeResolveErrorResponse` schema encodes this as a real body,
      // so a client decodes a typed outage — never a fake denial.
      return Effect.fail(
        new AttributeResolveError({ attribute, cause: "attribute store unreachable" }),
      );
    }
    return Effect.succeed(attribute === "clearance" ? clearances[subjectId] : undefined);
  },
});

// Only the attribute store is wired; every other port sits at its fail-closed
// default, so a policy reaching one denies rather than borrowing an answer.
const EvaluationServices = Layer.merge(
  portsLayer({ AttributeResolver: AttributeServices }),
  EvaluationIdLive,
);

const main = Effect.gen(function* () {
  // One decision log is the whole pipeline: evaluations record into
  // `log.layer`'s `DecisionSink`, and the stream route serves the log — what it
  // already holds, then what it decides next, each frame labelled "Server".
  const log = yield* makeDecisionLog({ environment: "Server", capacity: 1024 });

  // Two guard pairs, so the per-route constructors rather than `devtoolsRoutes`'s one guard. A host with one
  // guard calls `devtoolsServer` (`@qadi/devtools/server`) instead, which owns the log, the collector and
  // the routes; this file is the escape for a host that guards its routes differently.
  const DecisionStream = decisionStreamRoute(readPermission, readPolicy, log, {
    prefix: devtoolsPrefix,
    // Mid-stream re-authorization: every 30s the route re-extracts the
    // subject from the same request and re-checks the policy. A revocation
    // ends the stream; a broken credential store ends it too.
    reauth: { interval: "30 seconds" },
  });

  const RegistryRoute = permissionRegistryRoute(adminPermission, adminPolicy, { prefix: devtoolsPrefix });

  const RoutesLayer = Layer.mergeAll(
    ApiRoutes,
    ReadOneRoute,
    WriteRoute,
    DecisionStream,
    RegistryRoute,
  );

  // `guardApi(Api)` (in `ApiRoutes`) walks the `HttpApi` once, when it is built,
  // and pushes every `RequiredPermission` annotation into the registry — the
  // same store `addGuardedRoute` writes to — so the registry route reports both
  // sources. The registry itself is just the store.
  const WithRegistry = RoutesLayer.pipe(Layer.provideMerge(PermissionRegistryLive));
  const WithSubjects = WithRegistry.pipe(Layer.provideMerge(subjectExtractorBearer(lookupSubject)));
  const WithEvaluation = WithSubjects.pipe(Layer.provideMerge(EvaluationServices));
  const WithCache = WithEvaluation.pipe(Layer.provideMerge(decisionCacheLayer()));
  const AppLayer = WithCache.pipe(
    Layer.provideMerge(log.layer),
    Layer.provideMerge(HttpServer.layerServices),
  );

  return { handler: HttpRouter.toWebHandler(AppLayer).handler };
});

// ---------------------------------------------------------------------------
// Serving — `toWebHandler` produces a web-standard Request => Response
// function; bridge it to `node:http` (any web-standard runtime works the same
// way). Request bodies are not forwarded here because the routes above read
// none; add them where your routes need one.
// ---------------------------------------------------------------------------

const port = Number(process.env["PORT"] ?? 3000);

Effect.runPromise(main).then(({ handler }) => {
  NodeHttp.createServer(async (req, res) => {
    const url = new URL(req.url ?? "/", `http://localhost:${port}`);
    const headers = new Headers();
    for (const [name, value] of Object.entries(req.headers)) {
      if (typeof value === "string") headers.set(name, value);
    }
    try {
      const response = await handler(
        new Request(url, { method: req.method ?? "GET", headers }),
      );
      res.writeHead(response.status, Object.fromEntries(response.headers));
      if (response.body === null) {
        res.end();
      } else {
        void response.body.pipeTo(
          new WritableStream({
            write: (chunk) => {
              res.write(chunk);
            },
            close: () => {
              res.end();
            },
          }),
        );
      }
    } catch (error) {
      res.writeHead(500).end(String(error));
    }
  }).listen(port, () => {
    console.log(`listening on http://localhost:${port}`);
    console.log(`decision stream: http://localhost:${port}${devtoolsPath("decisions", devtoolsPrefix)}`);
    console.log(`permission registry: http://localhost:${port}${devtoolsPath("permissions", devtoolsPrefix)}`);
  });
});
