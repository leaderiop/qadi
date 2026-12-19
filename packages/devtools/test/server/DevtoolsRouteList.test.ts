/**
 * The routes `devtoolsRoutes` and `devtoolsServer` mount, listed from the permission registry with
 * every option given: each is a `GET` at one of the seven `devtoolsPath` values, none takes a path
 * parameter, the who-can and why-not grants answer an empty body to any query, each route answers a stream, a
 * backlog, a diagnostics reading, the registry or an exact 204 and none answers subjects or explanations, and no path names a view-as, an
 * impersonation or a sandbox action, each such path answering 404 to a GET and a POST (ADR-QD-248, DVMCP-02, BEH-QD-1041,
 * INV-QD-501, T-126-02, T-126-11, T-126-12).
 *
 * Who-can is computed in the dock over candidates the dock holds, so the server must never answer
 * subjects, and the sandbox's view-as is the dock's own and never reaches the server. The list is read
 * from `PermissionRegistry`, where every guarded route registers itself, so a route added later without
 * its place in this closed list fails here.
 */
import { assert, describe, it } from "@effect/vitest";
import {
  EvaluationServicesNone,
  NO_REDACTION,
  hasPermission,
  makeDecisionLog,
  makeSubject,
  permission,
  permissionKey,
} from "@qadi/core";
import type { AuthSubject } from "@qadi/core";
import { PermissionRegistryLive, devtoolsPath, devtoolsRoutes, subjectExtractorBearer } from "@qadi/http";
import type { DevtoolsRoute } from "@qadi/http";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as HttpRouter from "effect/http/HttpRouter";
import * as HttpServer from "effect/http/HttpServer";
import { devtoolsServer } from "../../src/server/index.ts";

const readPermission = permission("devtools", "read");
const remediesPermission = permission("devtools", "remedies");
const whoCanPermission = permission("devtools", "who-can");
const whyNotPermission = permission("devtools", "why-not");
/** Holds every permission, so it may read the registry that lists the routes. */
const root = makeSubject({
  id: "root",
  permissions: [readPermission, remediesPermission, whoCanPermission, whyNotPermission].map(permissionKey),
});
const lookupSubject = (): Effect.Effect<AuthSubject> => Effect.succeed(root);

const ROUTES: ReadonlyArray<DevtoolsRoute> = [
  "decisions",
  "backlog",
  "permissions",
  "diagnostics",
  "remedies",
  "whoCan",
  "whyNot",
];
const PREFIXES: ReadonlyArray<`/${string}` | undefined> = [undefined, "/api"];

const closedList = (prefix: `/${string}` | undefined): ReadonlySet<string> =>
  new Set(ROUTES.map((route) => devtoolsPath(route, prefix)));

/** A path that names a view-as, an impersonation or a sandbox action: the substrings `view`, `sandbox` and `impersonat`, or an `as` or `subject` segment, with its leading underscores read away (the routes are `__name`). */
const namesViewAsOrSandbox = (path: string): boolean =>
  /view|sandbox|impersonat/i.test(path) ||
  path.split("/").some((segment) => ["as", "subject"].includes(segment.replace(/^_+/, "").toLowerCase()));

/** A path parameter or a wildcard in a route's pattern. */
const hasPathParameter = (path: string): boolean => /[:*{}]/.test(path);

type Endpoint = { readonly method: string; readonly path: string };

const get = (handler: (request: Request) => Promise<Response>, path: string, method = "GET") =>
  Effect.promise(() =>
    handler(new Request(`http://srv.test${path}`, { method, headers: { authorization: "Bearer root-token" } })),
  );

/** Every endpoint the registry lists, read through the registry's own route. */
const listed = (handler: (request: Request) => Promise<Response>, prefix: `/${string}` | undefined) =>
  Effect.gen(function* () {
    const response = yield* get(handler, devtoolsPath("permissions", prefix));
    assert.strictEqual(response.status, 200);
    const rows: ReadonlyArray<{ readonly endpoints: ReadonlyArray<Endpoint> }> = yield* Effect.promise(() =>
      response.json(),
    );
    return rows.flatMap((row) => row.endpoints);
  });

const viaRoutes = (prefix: `/${string}` | undefined) =>
  Effect.gen(function* () {
    const log = yield* makeDecisionLog({ environment: "Server" });
    const routes = devtoolsRoutes(readPermission, hasPermission(readPermission), log, {
      ...(prefix === undefined ? {} : { prefix }),
      diagnostics: Effect.succeed({}),
      remedies: { permission: remediesPermission },
      whoCan: { permission: whoCanPermission },
      whyNot: { permission: whyNotPermission },
      cors: { origins: ["https://dock.example"] },
    });
    return HttpRouter.toWebHandler(
      routes.pipe(
        Layer.provideMerge(PermissionRegistryLive),
        Layer.provideMerge(subjectExtractorBearer(lookupSubject)),
        Layer.provideMerge(EvaluationServicesNone),
        Layer.provideMerge(HttpServer.layerServices),
      ),
    );
  });

const viaServer = (prefix: `/${string}` | undefined) =>
  HttpRouter.toWebHandler(
    devtoolsServer({
      environment: "Server",
      redact: NO_REDACTION,
      permission: readPermission,
      deployment: "development",
      ...(prefix === undefined ? {} : { prefix }),
      remedies: { permission: remediesPermission },
      whoCan: { permission: whoCanPermission },
      whyNot: { permission: whyNotPermission },
      cors: { origins: ["https://dock.example"] },
    }).routes.pipe(
      Layer.provideMerge(PermissionRegistryLive),
      Layer.provideMerge(subjectExtractorBearer(lookupSubject)),
      Layer.provideMerge(EvaluationServicesNone),
      Layer.provideMerge(HttpServer.layerServices),
    ),
  );

const BUILDERS = [
  { name: "devtoolsRoutes", serve: viaRoutes },
  { name: "devtoolsServer", serve: (prefix: `/${string}` | undefined) => Effect.succeed(viaServer(prefix)) },
];

describe("the routes the devtools builders mount (ADR-QD-248)", () => {
  for (const { name, serve } of BUILDERS) {
    for (const prefix of PREFIXES) {
      const where = `${name} with every option${prefix === undefined ? "" : ` under ${prefix}`}`;

      it.effect(`${where}: every route is a GET at the closed list, none takes a path parameter`, () =>
        Effect.gen(function* () {
          const { handler, dispose } = yield* serve(prefix);
          const endpoints = yield* listed(handler, prefix);
          const closed = closedList(prefix);
          assert.isAbove(endpoints.length, 0);
          for (const endpoint of endpoints) {
            assert.strictEqual(endpoint.method, "GET", endpoint.path);
            assert.isTrue(closed.has(endpoint.path), `${endpoint.path} is not in the closed list`);
            assert.isFalse(hasPathParameter(endpoint.path), endpoint.path);
          }
          // The positive twin: with every option given, the listing holds the whole closed list.
          assert.deepStrictEqual([...new Set(endpoints.map((endpoint) => endpoint.path))].sort(), [...closed].sort());
          yield* Effect.promise(dispose);
        }));

      it.effect(`${where}: the who-can route answers an empty body to a hostile query, and nothing beside the list answers`, () =>
        Effect.gen(function* () {
          const { handler, dispose } = yield* serve(prefix);
          const path = devtoolsPath("whoCan", prefix);
          const answered = yield* get(handler, `${path}?subject=alice&policy=x&resource=doc-1`);
          assert.strictEqual(answered.status, 204);
          assert.strictEqual(yield* Effect.promise(() => answered.text()), "");
          for (const beside of [
            "__who-can/alice",
            "__view-as",
            "__view-as/alice",
            "__sandbox",
            "__sandbox/start",
            "__who-can/subjects",
            "__as/alice",
            "__impersonate/alice",
            "__subject/alice",
          ]) {
            const base = prefix ?? "";
            for (const method of ["GET", "POST"]) {
              assert.strictEqual((yield* get(handler, `${base}/${beside}`, method)).status, 404, `${method} ${beside}`);
            }
          }
          yield* Effect.promise(dispose);
        }));

      it.effect(`${where}: the why-not route answers an empty body to a hostile query`, () =>
        Effect.gen(function* () {
          const { handler, dispose } = yield* serve(prefix);
          const answered = yield* get(handler, `${devtoolsPath("whyNot", prefix)}?subject=alice&policy=x&resource=doc-1`);
          assert.strictEqual(answered.status, 204);
          assert.strictEqual(yield* Effect.promise(() => answered.text()), "");
          yield* Effect.promise(dispose);
        }));

      it.effect(`${where}: every route answers a stream, a backlog, a diagnostics reading, the registry or an exact 204, and none answers subjects or explanations`, () =>
        Effect.gen(function* () {
          const { handler, dispose } = yield* serve(prefix);
          const kinds: Readonly<Record<DevtoolsRoute, "stream" | "json" | "no-content">> = {
            decisions: "stream",
            backlog: "json",
            permissions: "json",
            diagnostics: "json",
            remedies: "no-content",
            whoCan: "no-content",
            whyNot: "no-content",
          };
          for (const route of ROUTES) {
            const response = yield* get(handler, devtoolsPath(route, prefix));
            const kind = kinds[route];
            assert.strictEqual(response.status, kind === "no-content" ? 204 : 200, route);
            const type = response.headers.get("content-type") ?? "";
            if (kind === "stream") {
              assert.include(type, "text/event-stream", route);
              yield* Effect.promise(() => response.body?.cancel() ?? Promise.resolve());
              continue;
            }
            const text = yield* Effect.promise(() => response.text());
            if (kind === "no-content") {
              assert.strictEqual(text, "", route);
              continue;
            }
            assert.include(type, "application/json", route);
            // A subjects or explanations answer would carry one of these keys.
            assert.notMatch(text, /"(subjects|explanation|whyNot|blockers|remedies)"/, route);
          }
          yield* Effect.promise(dispose);
        }));
    }
  }

  it("no path in the closed list names a view-as or a sandbox action", () => {
    for (const prefix of PREFIXES) {
      for (const path of closedList(prefix)) assert.isFalse(namesViewAsOrSandbox(path), path);
    }
  });

  it("the view-as and sandbox check refuses what it describes (its positive twin)", () => {
    for (const path of ["/__view-as", "/api/__sandbox/reset", "/x/as/alice", "/x/As/bob", "/__impersonate/alice", "/__subject/alice"]) {
      assert.isTrue(namesViewAsOrSandbox(path), path);
    }
  });

  it("the path-parameter check refuses what it describes (its positive twin)", () => {
    for (const path of ["/__who-can/:subject", "/__who-can/*", "/__who-can/{id}"]) {
      assert.isTrue(hasPathParameter(path), path);
    }
  });
});
