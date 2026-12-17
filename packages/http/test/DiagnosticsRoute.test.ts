/**
 * `/__diagnostics` — that a permitted subject reads it, that nobody else does, and that a failing
 * read tells a caller nothing (BEH-QD-914).
 *
 * Phase 123's capability probe reads the status code, so each one is pinned: 200 for a permitted
 * subject, 403 for a denied subject and for an anonymous request, with the host's `read` not run
 * for either, and 500 with an empty body for a read that dies.
 */
import { assert, describe, it } from "@effect/vitest";
import {
  EvaluationServicesNone,
  hasPermission,
  makeDecisionLog,
  makeSubject,
  permission,
  permissionKey,
} from "@qadi/core";
import type { AuthSubject } from "@qadi/core";
import { collectingLogger } from "@qadi/testing";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import type * as Schema from "effect/Schema";
import * as HttpRouter from "effect/http/HttpRouter";
import { devtoolsPath, devtoolsRoutes, diagnosticsRoute, subjectExtractorBearer } from "../src/index.ts";
import { stack } from "./fixtures/stack.ts";

const readPermission = permission("devtools", "read");
const readPolicy = hasPermission(readPermission);
const alice = makeSubject({ id: "alice", permissions: [permissionKey(readPermission)] });
const bob = makeSubject({ id: "bob" });
const lookupSubject = (token: string): Effect.Effect<AuthSubject> =>
  Effect.succeed(token === "alice-token" ? alice : bob);

const PREFIX = "/x/devtools";

const get = (handler: (request: Request) => Promise<Response>, path: string, token?: string, method = "GET") =>
  Effect.promise(() =>
    handler(
      new Request(`http://srv.test${path}`, {
        method,
        ...(token === undefined ? {} : { headers: { authorization: `Bearer ${token}` } }),
      }),
    ),
  );

/** The route alone, over a `read` that counts its runs. */
const served = (read: (runs: { count: number }) => Effect.Effect<Schema.Json>, prefix?: `/${string}`) => {
  const runs = { count: 0 };
  const counted = Effect.suspend(() => {
    runs.count += 1;
    return read(runs);
  });
  const route = diagnosticsRoute(readPermission, readPolicy, counted, prefix === undefined ? undefined : { prefix });
  const { lines, layer: logger } = collectingLogger();
  const app = stack(route, subjectExtractorBearer(lookupSubject), EvaluationServicesNone).pipe(
    Layer.provideMerge(logger),
  );
  return { runs, lines, handler: HttpRouter.toWebHandler(app, { disableLogger: true }).handler };
};

describe("devtoolsPath for diagnostics", () => {
  it("the segment is __diagnostics, below the prefix when there is one", () => {
    assert.strictEqual(devtoolsPath("diagnostics"), "/__diagnostics");
    assert.strictEqual(devtoolsPath("diagnostics", PREFIX), "/x/devtools/__diagnostics");
  });
});

describe("diagnosticsRoute (beh-diagnostics-route)", () => {
  it.effect("answers a permitted subject 200 with the read as JSON and the private, no-store headers", () =>
    Effect.gen(function* () {
      const { handler, runs } = served(() => Effect.succeed({ ok: true }));
      const response = yield* get(handler, "/__diagnostics", "alice-token");
      assert.strictEqual(response.status, 200);
      assert.strictEqual(yield* Effect.promise(() => response.text()), '{"ok":true}');
      assert.include(response.headers.get("content-type") ?? "", "application/json");
      assert.strictEqual(response.headers.get("cache-control"), "private, no-store");
      assert.strictEqual(response.headers.get("vary"), "Cookie");
      assert.strictEqual(runs.count, 1);
    }));

  it.effect("answers a denied subject and an anonymous request 403, and does not run the read", () =>
    Effect.gen(function* () {
      const { handler, runs } = served(() => Effect.succeed({ ok: true }));
      assert.strictEqual((yield* get(handler, "/__diagnostics", "bob-token")).status, 403);
      assert.strictEqual((yield* get(handler, "/__diagnostics")).status, 403);
      assert.strictEqual(runs.count, 0);
    }));

  it.effect("a read that dies answers 500 with an empty body and one fixed line that holds none of its text", () =>
    Effect.gen(function* () {
      const { handler, lines } = served(() => Effect.die(new Error("ZQSENTINELDEFECT store at db.internal:5432")));
      const response = yield* get(handler, "/__diagnostics", "alice-token");
      assert.strictEqual(response.status, 500);
      assert.strictEqual(yield* Effect.promise(() => response.text()), "");
      const messages = lines.map((line) => line.message);
      assert.deepStrictEqual(messages, [["qadi: the devtools diagnostics read failed"]]);
      assert.notInclude(JSON.stringify(lines), "ZQSENTINELDEFECT");
    }));

  it.effect("is GET only: a POST is not answered by this route and does not run the read", () =>
    Effect.gen(function* () {
      const { handler, runs } = served(() => Effect.succeed({ ok: true }));
      const response = yield* get(handler, "/__diagnostics", "alice-token", "POST");
      assert.notStrictEqual(response.status, 200);
      assert.strictEqual(runs.count, 0);
    }));

  it.effect("a prefix moves it, and the default path is then not served", () =>
    Effect.gen(function* () {
      const { handler } = served(() => Effect.succeed([1, 2]), PREFIX);
      assert.strictEqual((yield* get(handler, devtoolsPath("diagnostics", PREFIX), "alice-token")).status, 200);
      assert.strictEqual((yield* get(handler, "/__diagnostics", "alice-token")).status, 404);
    }));
});

describe("devtoolsRoutes diagnostics (beh-diagnostics-route)", () => {
  const surface = (diagnostics?: Effect.Effect<Schema.Json>) =>
    Effect.gen(function* () {
      const log = yield* makeDecisionLog({ environment: "Server" });
      const routes = devtoolsRoutes(readPermission, readPolicy, log, {
        prefix: PREFIX,
        ...(diagnostics === undefined ? {} : { diagnostics }),
      });
      return HttpRouter.toWebHandler(stack(routes, subjectExtractorBearer(lookupSubject), EvaluationServicesNone))
        .handler;
    });

  it.effect("mounts it under the same guard and prefix when given", () =>
    Effect.gen(function* () {
      const handler = yield* surface(Effect.succeed({ ok: true }));
      const path = devtoolsPath("diagnostics", PREFIX);
      assert.strictEqual((yield* get(handler, path, "alice-token")).status, 200);
      assert.strictEqual((yield* get(handler, path, "bob-token")).status, 403);
      assert.strictEqual((yield* get(handler, path)).status, 403);
    }));

  it.effect("mounts nothing new without it: the path is 404", () =>
    Effect.gen(function* () {
      const handler = yield* surface();
      assert.strictEqual((yield* get(handler, devtoolsPath("diagnostics", PREFIX), "alice-token")).status, 404);
    }));
});
