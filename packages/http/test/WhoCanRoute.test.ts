/**
 * `/__who-can` — that a permitted subject is answered 204 and nothing else, that nobody else is,
 * that no query makes it answer anything but an empty body, and that a refused probe leaves the
 * guard's one denial line (ADR-QD-248).
 *
 * The client reads only the status, so each one is pinned: 204 with no body and the two cache
 * headers for the holder, 403 for a denied subject and an anonymous request.
 */
import { assert, describe, it } from "@effect/vitest";
import {
  EvaluationServicesNone,
  hasPermission,
  makeSubject,
  permission,
  permissionKey,
} from "@qadi/core";
import type { AuthSubject } from "@qadi/core";
import { collectingLogger } from "@qadi/testing";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as HttpRouter from "effect/http/HttpRouter";
import { devtoolsPath, whoCanRoute, subjectExtractorBearer } from "../src/index.ts";
import { stack } from "./fixtures/stack.ts";

const whoCanPermission = permission("devtools", "who-can");
const whoCanPolicy = hasPermission(whoCanPermission);
const carol = makeSubject({ id: "carol", permissions: [permissionKey(whoCanPermission)] });
const bob = makeSubject({ id: "bob" });
const lookupSubject = (token: string): Effect.Effect<AuthSubject> =>
  Effect.succeed(token === "carol-token" ? carol : bob);

const PREFIX = "/api";

const get = (handler: (request: Request) => Promise<Response>, path: string, token?: string, method = "GET") =>
  Effect.promise(() =>
    handler(
      new Request(`http://srv.test${path}`, {
        method,
        ...(token === undefined ? {} : { headers: { authorization: `Bearer ${token}` } }),
      }),
    ),
  );

/** The route alone, with the collected log lines. */
const served = (prefix?: `/${string}`) => {
  const { lines, layer: logger } = collectingLogger();
  const app = stack(
    whoCanRoute(whoCanPermission, whoCanPolicy, prefix === undefined ? undefined : { prefix }),
    subjectExtractorBearer(lookupSubject),
    EvaluationServicesNone,
  ).pipe(Layer.provideMerge(logger));
  return { lines, handler: HttpRouter.toWebHandler(app, { disableLogger: true }).handler };
};

describe("devtoolsPath for who-can", () => {
  it("the segment is __who-can, below the prefix when there is one", () => {
    assert.strictEqual(devtoolsPath("whoCan"), "/__who-can");
    assert.strictEqual(devtoolsPath("whoCan", PREFIX), "/api/__who-can");
  });
});

describe("whoCanRoute (ADR-QD-248)", () => {
  it.effect("answers the permission's holder exactly 204 with no body and the private, no-store headers", () =>
    Effect.gen(function* () {
      const { handler } = served();
      const response = yield* get(handler, "/__who-can", "carol-token");
      assert.strictEqual(response.status, 204);
      assert.strictEqual(yield* Effect.promise(() => response.text()), "");
      assert.strictEqual(response.headers.get("cache-control"), "private, no-store");
      assert.strictEqual(response.headers.get("vary"), "Cookie");
    }));

  it.effect("answers a denied subject and an anonymous request 403 with no body", () =>
    Effect.gen(function* () {
      const { handler } = served();
      for (const token of ["bob-token", undefined]) {
        const response = yield* get(handler, "/__who-can", token);
        assert.strictEqual(response.status, 403);
        assert.notInclude(yield* Effect.promise(() => response.text()), "who");
      }
    }));

  it.effect("answers an empty body whatever query it is sent, and a refused viewer none either", () =>
    Effect.gen(function* () {
      const { handler } = served();
      const query = "?subject=alice&policy=x&resource=doc-1";
      const granted = yield* get(handler, `/__who-can${query}`, "carol-token");
      assert.strictEqual(granted.status, 204);
      assert.strictEqual(yield* Effect.promise(() => granted.text()), "");
      const refused = yield* get(handler, `/__who-can${query}`, "bob-token");
      assert.strictEqual(refused.status, 403);
      assert.notInclude(yield* Effect.promise(() => refused.text()), "alice");
    }));

  it.effect("a refused probe leaves the guard's one denial line", () =>
    Effect.gen(function* () {
      const { handler, lines } = served();
      yield* get(handler, "/__who-can", "bob-token");
      assert.strictEqual(lines.length, 1);
      assert.strictEqual(lines[0]?.level, "Warn");
    }));

  it.effect("a granted probe logs nothing", () =>
    Effect.gen(function* () {
      const { handler, lines } = served();
      yield* get(handler, "/__who-can", "carol-token");
      assert.strictEqual(lines.length, 0);
    }));

  it.effect("is GET only: a POST is not answered 204", () =>
    Effect.gen(function* () {
      const { handler } = served();
      assert.notStrictEqual((yield* get(handler, "/__who-can", "carol-token", "POST")).status, 204);
    }));

  it.effect("a prefix moves it, and the default path is then not served", () =>
    Effect.gen(function* () {
      const { handler } = served(PREFIX);
      assert.strictEqual((yield* get(handler, devtoolsPath("whoCan", PREFIX), "carol-token")).status, 204);
      assert.strictEqual((yield* get(handler, "/__who-can", "carol-token")).status, 404);
    }));
});
