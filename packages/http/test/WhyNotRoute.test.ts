/**
 * `/__why-not` — that a subject holding both the read and the why-not permission is answered 204
 * and nothing else, that nobody else is, that no query makes it answer anything but an empty body,
 * and that a refused probe leaves the guard's one denial line (DVMCP-02, ADR-QD-248).
 *
 * The client reads only the status, so each one is pinned: 204 with no body and the two cache
 * headers for the holder, 403 for a subject holding either permission alone and for an anonymous
 * request.
 */
import { assert, describe, it } from "@effect/vitest";
import {
  EvaluationServicesNone,
  allOf,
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
import { devtoolsPath, subjectExtractorBearer, whyNotRoute } from "../src/index.ts";
import { stack } from "./fixtures/stack.ts";

const readPermission = permission("devtools", "read");
const whyNotPermission = permission("devtools", "why-not");
/** The default policy `devtoolsServer` gives the route: the read policy and the grant, together. */
const whyNotPolicy = allOf([hasPermission(readPermission), hasPermission(whyNotPermission)]);
const carol = makeSubject({
  id: "carol",
  permissions: [permissionKey(readPermission), permissionKey(whyNotPermission)],
});
const dave = makeSubject({ id: "dave", permissions: [permissionKey(readPermission)] });
const frank = makeSubject({ id: "frank", permissions: [permissionKey(whyNotPermission)] });
const bob = makeSubject({ id: "bob" });
const SUBJECTS: Readonly<Record<string, AuthSubject>> = {
  "carol-token": carol,
  "dave-token": dave,
  "frank-token": frank,
};
const lookupSubject = (token: string): Effect.Effect<AuthSubject> => Effect.succeed(SUBJECTS[token] ?? bob);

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
    whyNotRoute(whyNotPermission, whyNotPolicy, prefix === undefined ? undefined : { prefix }),
    subjectExtractorBearer(lookupSubject),
    EvaluationServicesNone,
  ).pipe(Layer.provideMerge(logger));
  return { lines, handler: HttpRouter.toWebHandler(app, { disableLogger: true }).handler };
};

describe("devtoolsPath for why-not", () => {
  it("the segment is __why-not, below the prefix when there is one", () => {
    assert.strictEqual(devtoolsPath("whyNot"), "/__why-not");
    assert.strictEqual(devtoolsPath("whyNot", PREFIX), "/api/__why-not");
  });
});

describe("whyNotRoute (DVMCP-02)", () => {
  it.effect("answers the permission's holder exactly 204 with no body and the private, no-store headers", () =>
    Effect.gen(function* () {
      const { handler } = served();
      const response = yield* get(handler, "/__why-not", "carol-token");
      assert.strictEqual(response.status, 204);
      assert.strictEqual(yield* Effect.promise(() => response.text()), "");
      assert.strictEqual(response.headers.get("cache-control"), "private, no-store");
      assert.strictEqual(response.headers.get("vary"), "Cookie");
    }));

  it.effect("answers the read permission alone, the why-not permission alone, a stranger and an anonymous request 403 with no body", () =>
    Effect.gen(function* () {
      const { handler } = served();
      for (const token of ["dave-token", "frank-token", "bob-token", undefined]) {
        const response = yield* get(handler, "/__why-not", token);
        assert.strictEqual(response.status, 403);
        assert.notInclude(yield* Effect.promise(() => response.text()), "why");
      }
    }));

  it.effect("answers an empty body whatever query it is sent, and a refused viewer none either", () =>
    Effect.gen(function* () {
      const { handler } = served();
      const query = "?subject=alice&policy=x&resource=doc-1";
      const granted = yield* get(handler, `/__why-not${query}`, "carol-token");
      assert.strictEqual(granted.status, 204);
      assert.strictEqual(yield* Effect.promise(() => granted.text()), "");
      const refused = yield* get(handler, `/__why-not${query}`, "bob-token");
      assert.strictEqual(refused.status, 403);
      assert.notInclude(yield* Effect.promise(() => refused.text()), "alice");
    }));

  it.effect("a refused probe leaves the guard's one denial line", () =>
    Effect.gen(function* () {
      const { handler, lines } = served();
      yield* get(handler, "/__why-not", "bob-token");
      assert.strictEqual(lines.length, 1);
      assert.strictEqual(lines[0]?.level, "Warn");
    }));

  it.effect("a granted probe logs nothing", () =>
    Effect.gen(function* () {
      const { handler, lines } = served();
      yield* get(handler, "/__why-not", "carol-token");
      assert.strictEqual(lines.length, 0);
    }));

  it.effect("is GET only: a POST is not answered 204", () =>
    Effect.gen(function* () {
      const { handler } = served();
      assert.notStrictEqual((yield* get(handler, "/__why-not", "carol-token", "POST")).status, 204);
    }));

  it.effect("a prefix moves it, and the default path is then not served", () =>
    Effect.gen(function* () {
      const { handler } = served(PREFIX);
      assert.strictEqual((yield* get(handler, devtoolsPath("whyNot", PREFIX), "carol-token")).status, 204);
      assert.strictEqual((yield* get(handler, "/__why-not", "carol-token")).status, 404);
    }));
});
