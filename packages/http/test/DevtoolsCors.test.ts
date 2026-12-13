/**
 * `devtoolsCors` and `devtoolsRoutes({ cors })`: an exact-origin allowlist answered ahead of the
 * guard, acting only on the devtools paths (BEH-QD-913, INV-QD-472).
 */
import { assert, describe, it } from "@effect/vitest";
import {
  Allow,
  Decided,
  DecisionRecord,
  EvaluationServicesNone,
  hasPermission,
  makeDecisionLog,
  makeSubject,
  makeSubjectId,
  permission,
  permissionKey,
} from "@qadi/core";
import type { AuthSubject } from "@qadi/core";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as HttpMiddleware from "effect/http/HttpMiddleware";
import * as HttpRouter from "effect/http/HttpRouter";
import * as HttpServer from "effect/http/HttpServer";
import * as HttpServerRequest from "effect/http/HttpServerRequest";
import * as HttpServerResponse from "effect/http/HttpServerResponse";
import { devtoolsCors, devtoolsPath, devtoolsRoutes, subjectExtractorBearer } from "../src/index.ts";
import type { DevtoolsRoutesOptions } from "../src/index.ts";
import { stack } from "./fixtures/stack.ts";

const readPermission = permission("devtools", "read");
const readPolicy = hasPermission(readPermission);
const alice = makeSubject({ id: "alice", permissions: [permissionKey(readPermission)] });
const bob = makeSubject({ id: "bob" });

const DOCK = "https://dock.example";
const CORS = { origins: [DOCK], credentials: true } as const;

const decision = (evaluationId: string) =>
  new DecisionRecord({
    evaluationId,
    at: 1_000,
    subjectId: makeSubjectId("alice"),
    policy: readPolicy,
    outcome: new Decided({
      decision: new Allow({
        evaluationId,
        subjectId: makeSubjectId("alice"),
        durationMillis: 1,
        trace: { policyTag: "HasPermission", allowed: true, children: [], obligations: [] },
      }),
    }),
  });

/** The devtools surface with `cors`, served by one web handler; `extractions` counts the extractor's calls. */
const surface = (
  options?: DevtoolsRoutesOptions,
  host?: Layer.Layer<never, never, HttpRouter.HttpRouter>,
  hostFirst = false,
) =>
  Effect.gen(function* () {
    const extractions = { count: 0 };
    const subjects = subjectExtractorBearer((token): Effect.Effect<AuthSubject> => {
      extractions.count += 1;
      return Effect.succeed(token === "alice-token" ? alice : bob);
    });
    const log = yield* makeDecisionLog({ environment: "Server" });
    yield* log.ingest(decision("d-1"));
    const served = devtoolsRoutes(readPermission, readPolicy, log, options);
    const routes = host === undefined ? served : hostFirst ? Layer.merge(host, served) : Layer.merge(served, host);
    const { handler } = HttpRouter.toWebHandler(stack(routes, subjects, EvaluationServicesNone));
    return { handler, extractions };
  });

const send = (
  handler: (request: Request) => Promise<Response>,
  path: string,
  headers: Record<string, string>,
  method = "GET",
) => Effect.promise(() => handler(new Request(`http://srv.test${path}`, { method, headers })));

const corsHeaders = (response: Response) =>
  [...response.headers.keys()].filter((name) => name.startsWith("access-control-")).sort();

const refusalOf = (origins: ReadonlyArray<string>): string | undefined => {
  try {
    devtoolsCors({ origins });
    return undefined;
  } catch (error) {
    return error instanceof Error ? error.message : String(error);
  }
};

describe("devtoolsCors", () => {
  it.effect("BEH-QD-913: an allowlisted origin preflights the stream path ahead of the guard", () =>
    Effect.gen(function* () {
      const { handler, extractions } = yield* surface({ cors: CORS });
      const response = yield* send(
        handler,
        devtoolsPath("decisions"),
        { origin: DOCK, "access-control-request-method": "GET" },
        "OPTIONS",
      );
      assert.strictEqual(response.status, 204);
      assert.strictEqual(response.headers.get("access-control-allow-origin"), DOCK);
      assert.include(response.headers.get("vary") ?? "", "Origin");
      assert.include(response.headers.get("access-control-allow-methods") ?? "", "GET");
      const allowedHeaders = response.headers.get("access-control-allow-headers") ?? "";
      assert.include(allowedHeaders, "authorization");
      assert.include(allowedHeaders, "last-event-id");
      assert.strictEqual(response.headers.get("access-control-allow-credentials"), "true");
      assert.strictEqual(extractions.count, 0);
    }));

  it.effect("BEH-QD-913: an allowlisted origin reads the backlog with its own origin answered", () =>
    Effect.gen(function* () {
      const { handler } = yield* surface({ cors: CORS });
      const response = yield* send(handler, devtoolsPath("backlog"), {
        origin: DOCK,
        authorization: "Bearer alice-token",
      });
      assert.strictEqual(response.status, 200);
      assert.strictEqual(response.headers.get("access-control-allow-origin"), DOCK);
    }));

  it.effect("ADR-QD-246: an allowlisted origin preflights the remedies path, and an origin off the list does not", () =>
    Effect.gen(function* () {
      const { handler, extractions } = yield* surface({
        cors: CORS,
        remedies: { permission: permission("devtools", "remedies") },
      });
      const allowed = yield* send(
        handler,
        devtoolsPath("remedies"),
        { origin: DOCK, "access-control-request-method": "GET" },
        "OPTIONS",
      );
      assert.strictEqual(allowed.status, 204);
      assert.strictEqual(allowed.headers.get("access-control-allow-origin"), DOCK);
      const refused = yield* send(
        handler,
        devtoolsPath("remedies"),
        { origin: "https://evil.example", "access-control-request-method": "GET" },
        "OPTIONS",
      );
      assert.deepStrictEqual(corsHeaders(refused), []);
      assert.strictEqual(extractions.count, 0);
    }));

  it.effect("ADR-QD-246: a remedies route given to devtoolsRoutes with cors is read with its origin answered", () =>
    Effect.gen(function* () {
      const remedies = permission("devtools", "remedies");
      const { handler } = yield* surface({ cors: CORS, remedies: { permission: remedies, policy: readPolicy } });
      const response = yield* send(handler, devtoolsPath("remedies"), {
        origin: DOCK,
        authorization: "Bearer alice-token",
      });
      assert.strictEqual(response.status, 204);
      assert.strictEqual(response.headers.get("access-control-allow-origin"), DOCK);
    }));

  it.effect("ADR-QD-248: an allowlisted origin preflights the who-can path, and an origin off the list does not", () =>
    Effect.gen(function* () {
      const { handler, extractions } = yield* surface({
        cors: CORS,
        whoCan: { permission: permission("devtools", "who-can") },
      });
      const allowed = yield* send(
        handler,
        devtoolsPath("whoCan"),
        { origin: DOCK, "access-control-request-method": "GET" },
        "OPTIONS",
      );
      assert.strictEqual(allowed.status, 204);
      assert.strictEqual(allowed.headers.get("access-control-allow-origin"), DOCK);
      const refused = yield* send(
        handler,
        devtoolsPath("whoCan"),
        { origin: "https://evil.example", "access-control-request-method": "GET" },
        "OPTIONS",
      );
      assert.deepStrictEqual(corsHeaders(refused), []);
      assert.strictEqual(extractions.count, 0);
    }));

  it.effect("DVMCP-02: an allowlisted origin preflights the why-not path, and an origin off the list does not", () =>
    Effect.gen(function* () {
      const { handler, extractions } = yield* surface({
        cors: CORS,
        whyNot: { permission: permission("devtools", "why-not") },
      });
      const allowed = yield* send(
        handler,
        devtoolsPath("whyNot"),
        { origin: DOCK, "access-control-request-method": "GET" },
        "OPTIONS",
      );
      assert.strictEqual(allowed.status, 204);
      assert.strictEqual(allowed.headers.get("access-control-allow-origin"), DOCK);
      const refused = yield* send(
        handler,
        devtoolsPath("whyNot"),
        { origin: "https://evil.example", "access-control-request-method": "GET" },
        "OPTIONS",
      );
      assert.deepStrictEqual(corsHeaders(refused), []);
      assert.strictEqual(extractions.count, 0);
    }));

  const REFUSED: ReadonlyArray<ReadonlyArray<string>> = [
    ["*"],
    ["null"],
    ["https://a.example/"],
    ["https://a.example/x"],
    ["https://a.example?q"],
    ["https://a.example#f"],
    ["ftp://a.example"],
    ["https://a.example", "https://a.example"],
    ["a.example"],
  ];
  for (const origins of REFUSED) {
    it(`INV-QD-472: construction refuses ${JSON.stringify(origins)}`, () => {
      const message = refusalOf(origins);
      assert.isDefined(message);
      assert.isTrue(message?.startsWith("devtoolsCors:"));
      assert.include(message ?? "", origins[0] ?? "");
    });
  }

  it("INV-QD-472: construction refuses an empty list", () => {
    assert.isTrue(refusalOf([])?.startsWith("devtoolsCors:"));
  });

  it("BEH-QD-913: a port and a localhost origin are accepted", () => {
    assert.isUndefined(refusalOf(["https://a.example:8443", "http://localhost:5173"]));
  });

  it.effect("INV-QD-472: a GET and a preflight from an origin not on the list carry Vary and no access-control header", () =>
    Effect.gen(function* () {
      const { handler } = yield* surface({ cors: CORS });
      const evil = { origin: "https://evil.example", authorization: "Bearer alice-token" };
      for (const method of ["GET", "OPTIONS"]) {
        const response = yield* send(handler, devtoolsPath("backlog"), evil, method);
        assert.isNull(response.headers.get("access-control-allow-origin"), method);
        assert.deepStrictEqual(corsHeaders(response), [], method);
        assert.include(response.headers.get("vary") ?? "", "Origin", method);
      }
    }));

  it.effect("INV-QD-472: a GET with no Origin carries Vary and no access-control header", () =>
    Effect.gen(function* () {
      const { handler } = yield* surface({ cors: CORS });
      const response = yield* send(handler, devtoolsPath("backlog"), { authorization: "Bearer alice-token" });
      assert.strictEqual(response.status, 200);
      assert.deepStrictEqual(corsHeaders(response), []);
      assert.include(response.headers.get("vary") ?? "", "Origin");
    }));

  // [the Vary the route sent, or none; the Vary an origin off the list receives]
  const VARY: ReadonlyArray<readonly [string | undefined, string]> = [
    [undefined, "Origin"],
    ["", "Origin"],
    ["Accept", "Accept, Origin"],
    ["Origin", "Origin"],
    ["origin", "origin"],
    ["Accept,Origin", "Accept,Origin"],
    ["Accept, Origin", "Accept, Origin"],
    ["Origin,Accept", "Origin,Accept"],
    ["Originator", "Originator, Origin"],
    ["X-Origin", "X-Origin, Origin"],
  ];

  it.effect("INV-QD-472: an origin off the list gets Origin added once to the Vary the route already sends", () =>
    Effect.gen(function* () {
      // The route answers with the Vary the request names in `x-vary`, so one handler serves every row.
      const route = HttpRouter.add(
        "GET",
        devtoolsPath("backlog"),
        Effect.map(HttpServerRequest.HttpServerRequest, (request) => {
          const vary = request.headers["x-vary"];
          return HttpServerResponse.text("ok", vary === undefined ? undefined : { headers: { vary } });
        }),
      );
      const { handler } = HttpRouter.toWebHandler(
        Layer.merge(devtoolsCors({ origins: [DOCK] }), route).pipe(Layer.provideMerge(HttpServer.layerServices)),
      );
      for (const [sent, received] of VARY) {
        const headers: Record<string, string> = sent === undefined ? {} : { "x-vary": sent };
        const response = yield* send(handler, devtoolsPath("backlog"), { origin: "https://evil.example", ...headers });
        assert.strictEqual(response.status, 200);
        assert.strictEqual(response.headers.get("vary"), received, String(sent));
      }
    }));

  it.effect("BEH-QD-913: a host route beside the prefix gets no header from the layer", () =>
    Effect.gen(function* () {
      const prefix = "/x/devtools";
      const host = HttpRouter.add("GET", `${prefix}/api`, HttpServerResponse.text("api"));
      const { handler } = yield* surface({ prefix, cors: CORS }, host);
      for (const origin of [DOCK, "https://evil.example"]) {
        const response = yield* send(handler, `${prefix}/api`, { origin });
        assert.strictEqual(response.status, 200);
        assert.deepStrictEqual(corsHeaders(response), [], origin);
        assert.isNull(response.headers.get("vary"), origin);
      }
    }));

  it.effect("BEH-QD-913: without credentials an allowlisted origin gets no credentials header", () =>
    Effect.gen(function* () {
      const { handler } = yield* surface({ cors: { origins: [DOCK] } });
      const response = yield* send(handler, devtoolsPath("backlog"), {
        origin: DOCK,
        authorization: "Bearer alice-token",
      });
      assert.strictEqual(response.headers.get("access-control-allow-origin"), DOCK);
      assert.isNull(response.headers.get("access-control-allow-credentials"));
    }));

  it.effect("BEH-QD-913: the permission registry lists no OPTIONS route", () =>
    Effect.gen(function* () {
      const { handler } = yield* surface({ cors: CORS });
      const response = yield* send(handler, devtoolsPath("permissions"), { authorization: "Bearer alice-token" });
      assert.strictEqual(response.status, 200);
      const rows: ReadonlyArray<{ readonly endpoints: ReadonlyArray<{ readonly method: string }> }> =
        yield* Effect.promise(() => response.json());
      const methods = rows.flatMap((row) => row.endpoints.map((endpoint) => endpoint.method));
      assert.isAbove(methods.length, 0);
      assert.isFalse(methods.some((method) => method.toUpperCase() === "OPTIONS"));
    }));

  it.effect("BEH-QD-913: a denied bearer still preflights 204, and its GET is refused 403 with the CORS headers", () =>
    Effect.gen(function* () {
      const { handler, extractions } = yield* surface({ cors: CORS });
      const denied = { origin: DOCK, authorization: "Bearer bob-token" };
      const preflight = yield* send(handler, devtoolsPath("backlog"), denied, "OPTIONS");
      assert.strictEqual(preflight.status, 204);
      assert.strictEqual(extractions.count, 0);
      const read = yield* send(handler, devtoolsPath("backlog"), denied);
      assert.strictEqual(read.status, 403);
      assert.strictEqual(read.headers.get("access-control-allow-origin"), DOCK);
      assert.strictEqual(read.headers.get("access-control-allow-credentials"), "true");
    }));

  describe("with a host's own global CORS middleware", () => {
    const APP = "https://app.example";
    const hostCors = HttpRouter.middleware(
      HttpMiddleware.cors({ allowedOrigins: (origin) => origin === APP }),
      { global: true },
    );
    const origins = [DOCK, APP] as const;
    const observe = (hostFirst: boolean) =>
      Effect.gen(function* () {
        const { handler } = yield* surface({ cors: CORS }, hostCors, hostFirst);
        const seen: Record<string, string | null> = {};
        for (const method of ["GET", "OPTIONS"]) {
          for (const origin of origins) {
            const response = yield* send(
              handler,
              devtoolsPath("backlog"),
              { origin, authorization: "Bearer alice-token" },
              method,
            );
            seen[`${method} ${origin}`] = `${response.status} ${response.headers.get("access-control-allow-origin")}`;
          }
        }
        return seen;
      });

    it.effect(
      "BEH-QD-913: host CORS added before the devtools layer answers every preflight on a devtools path, so the dock's is refused; GETs are answered by each layer for its own origin",
      () =>
        Effect.gen(function* () {
          assert.deepStrictEqual(yield* observe(true), {
            "GET https://app.example": "200 https://app.example",
            "GET https://dock.example": "200 https://dock.example",
            "OPTIONS https://app.example": "204 https://app.example",
            "OPTIONS https://dock.example": "204 null",
          });
        }),
    );

    it.effect(
      "BEH-QD-913: host CORS added after the devtools layer lets the devtools layer answer the dock's preflight, and the host's origin is refused there",
      () =>
        Effect.gen(function* () {
          assert.deepStrictEqual(yield* observe(false), {
            "GET https://app.example": "200 https://app.example",
            "GET https://dock.example": "200 https://dock.example",
            "OPTIONS https://app.example": "204 null",
            "OPTIONS https://dock.example": "204 https://dock.example",
          });
        }),
    );
  });
});
