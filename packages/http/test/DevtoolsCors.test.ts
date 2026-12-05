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
import * as HttpRouter from "effect/http/HttpRouter";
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
const surface = (options?: DevtoolsRoutesOptions, host?: Layer.Layer<never, never, HttpRouter.HttpRouter>) =>
  Effect.gen(function* () {
    const extractions = { count: 0 };
    const subjects = subjectExtractorBearer((token): Effect.Effect<AuthSubject> => {
      extractions.count += 1;
      return Effect.succeed(token === "alice-token" ? alice : bob);
    });
    const log = yield* makeDecisionLog({ environment: "Server" });
    yield* log.ingest(decision("d-1"));
    const served = devtoolsRoutes(readPermission, readPolicy, log, options);
    const routes = host === undefined ? served : Layer.merge(served, host);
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

  const REFUSED: ReadonlyArray<ReadonlyArray<string>> = [
    ["*"],
    ["null"],
    ["https://a.example/"],
    ["https://a.example/x"],
    ["https://a.example?q"],
    ["https://a.example#f"],
    ["ftp://a.example"],
    ["https://a.example", "https://a.example"],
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
});
