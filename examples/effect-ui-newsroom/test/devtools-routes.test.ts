// @vitest-environment node
/**
 * The devtools routes: the decision stream, its backlog and the permission registry are read only by a
 * subject that holds `devtools:read`, and what they serve is what the app's own evaluations recorded.
 *
 * The editor holds the permission; the reporter and the reader do not, and neither does a request with no
 * session. A refusal is 403 and carries no record. Every request goes through the app's own web handler.
 */
import { decodeStoredRecord } from "@qadi/core";
import { decodeDiagnostics } from "@qadi/devtools";
import { assert, describe, it } from "@effect/vitest";
import * as ConfigProvider from "effect/ConfigProvider";
import * as Effect from "effect/Effect";
import * as HttpRouter from "effect/http/HttpRouter";
import * as Layer from "effect/Layer";
import * as Result from "effect/Result";
import { devtoolsPath } from "@qadi/http";
import type { Persona } from "../src/domain/users.ts";
import { appLayer } from "../src/server/app.ts";
import { SESSION_COOKIE } from "../src/server/session.ts";
import { makeHarness } from "./support/Harness.ts";

const BACKLOG = devtoolsPath("backlog");
const STREAM = devtoolsPath("decisions");
const PERMISSIONS = devtoolsPath("permissions");
const DIAGNOSTICS = devtoolsPath("diagnostics");
const REMEDIES = devtoolsPath("remedies");
const WHO_CAN = devtoolsPath("whoCan");
const WHY_NOT = devtoolsPath("whyNot");
const ARTICLE = "/api/articles/a-017";

/** A harness whose browser is signed in as `persona`, or as nobody. */
const signedIn = (persona: Persona | undefined) =>
  Effect.gen(function* () {
    const harness = yield* makeHarness();
    if (persona !== undefined) yield* harness.serve("/", persona);
    return harness;
  });

describe("the devtools routes are guarded by devtools:read", () => {
  it.effect("a subject without the permission, and a request with no session, are refused 403 by all three routes", () =>
    Effect.gen(function* () {
      for (const persona of ["reporter", "reader", undefined] as const) {
        const harness = yield* signedIn(persona);
        // A decision is on record, so a refusal is not an empty log.
        yield* harness.request(ARTICLE, { method: "GET" });
        for (const path of [BACKLOG, STREAM, PERMISSIONS]) {
          const answer = yield* harness.request(path, { method: "GET" });
          assert.strictEqual(answer.status, 403, `${persona ?? "anonymous"} ${path}`);
          assert.notInclude(answer.body, "SubjectId", `${persona ?? "anonymous"} ${path} leaks no record`);
        }
      }
    }),
  );

  it.effect("the editor reads the backlog, which grows by the decision the app just took", () =>
    Effect.gen(function* () {
      const harness = yield* signedIn("editor");
      const recordsOf = (body: string): ReadonlyArray<unknown> => {
        const parsed: unknown = JSON.parse(body);
        return Array.isArray(parsed) ? parsed : [];
      };
      const before = yield* harness.request(BACKLOG, { method: "GET" });
      assert.strictEqual(before.status, 200);

      // The guarded route evaluates through the app's layer, whose sink is the log the routes serve.
      assert.strictEqual((yield* harness.request(ARTICLE, { method: "GET" })).status, 200);

      const after = yield* harness.request(BACKLOG, { method: "GET" });
      assert.strictEqual(after.status, 200);
      // The backlog read is itself guarded, so it records its own check too: more than the one article decision.
      assert.isAbove(recordsOf(after.body).length, recordsOf(before.body).length);
      for (const element of recordsOf(after.body)) assert.isTrue(Result.isSuccess(decodeStoredRecord(element)));
    }),
  );

  it.effect("DVPRE-04: the editor reads diagnostics that decode, and a reader without the permission is refused 403", () =>
    Effect.gen(function* () {
      const editor = yield* signedIn("editor");
      const answer = yield* editor.request(DIAGNOSTICS, { method: "GET" });
      assert.strictEqual(answer.status, 200);
      assert.isTrue(Result.isSuccess(decodeDiagnostics(answer.body)), "the body decodes through decodeDiagnostics");

      const reader = yield* signedIn("reader");
      const refused = yield* reader.request(DIAGNOSTICS, { method: "GET" });
      assert.strictEqual(refused.status, 403);
    }),
  );
});

describe("the remedies route answers only the viewer who holds devtools:remedies (ADR-QD-246)", () => {
  it.effect("in development the editor is answered 204, and the auditor, the reporter and the reader are refused 403", () =>
    Effect.gen(function* () {
      for (const [persona, status] of [
        ["editor", 204],
        ["auditor", 403],
        ["reporter", 403],
        ["reader", 403],
      ] as const) {
        const harness = yield* signedIn(persona);
        const answer = yield* harness.request(REMEDIES, { method: "GET" });
        assert.strictEqual(answer.status, status, persona);
        // A refusal never reaches the handler, so only the grant carries the one viewer's no-store answer.
        if (status === 204) assert.strictEqual(answer.headers.get("cache-control"), "private, no-store", persona);
      }
    }),
  );

  it.effect("the auditor reads the other devtools routes, so a refusal here is the remedies grant alone", () =>
    Effect.gen(function* () {
      const harness = yield* signedIn("auditor");
      assert.strictEqual((yield* harness.request(DIAGNOSTICS, { method: "GET" })).status, 200);
      assert.strictEqual((yield* harness.request(BACKLOG, { method: "GET" })).status, 200);
    }),
  );

  it.effect("in production the route is not served, even to the editor", () =>
    Effect.gen(function* () {
      // The harness answers `NODE_ENV` with `development`, so this builds the production handler itself.
      const { handler, dispose } = HttpRouter.toWebHandler(
        appLayer().pipe(
          Layer.provide(
            ConfigProvider.layer(
              ConfigProvider.fromUnknown({ QADI_SUBJECT_SECRET: "production-route-test", NODE_ENV: "production" }),
            ),
          ),
        ),
        { disableLogger: true },
      );
      yield* Effect.addFinalizer(() => Effect.promise(dispose));
      const ask = (path: string) =>
        Effect.promise(() =>
          handler(new Request(`https://newsroom.test${path}`, { headers: { cookie: `${SESSION_COOKIE}=editor` } })),
        );
      assert.strictEqual((yield* ask(DIAGNOSTICS)).status, 200, "production still serves diagnostics to the editor");
      const answer = yield* ask(REMEDIES);
      assert.strictEqual(answer.status, 404, "production mounts no remedies route");
    }),
  );
});

describe("the who-can route answers only the viewer who holds devtools:whoCan (ADR-QD-248)", () => {
  it.effect("in development the editor is answered 204, and the auditor, the reporter and the reader are refused 403", () =>
    Effect.gen(function* () {
      for (const [persona, status] of [
        ["editor", 204],
        ["auditor", 403],
        ["reporter", 403],
        ["reader", 403],
      ] as const) {
        const harness = yield* signedIn(persona);
        const answer = yield* harness.request(WHO_CAN, { method: "GET" });
        assert.strictEqual(answer.status, status, persona);
      }
    }),
  );

  it.effect("in production the route is not served, even to the editor", () =>
    Effect.gen(function* () {
      const { handler, dispose } = HttpRouter.toWebHandler(
        appLayer().pipe(
          Layer.provide(
            ConfigProvider.layer(
              ConfigProvider.fromUnknown({ QADI_SUBJECT_SECRET: "production-route-test", NODE_ENV: "production" }),
            ),
          ),
        ),
        { disableLogger: true },
      );
      yield* Effect.addFinalizer(() => Effect.promise(dispose));
      const answer = yield* Effect.promise(() =>
        handler(new Request(`https://newsroom.test${WHO_CAN}`, { headers: { cookie: `${SESSION_COOKIE}=editor` } })),
      );
      assert.strictEqual(answer.status, 404, "production mounts no who-can route");
    }),
  );
});

describe("the why-not route answers only the viewer who holds devtools:whyNot (ADR-QD-249)", () => {
  it.effect("in development the editor is answered 204, and the auditor, the reporter and the reader are refused 403", () =>
    Effect.gen(function* () {
      for (const [persona, status] of [
        ["editor", 204],
        ["auditor", 403],
        ["reporter", 403],
        ["reader", 403],
      ] as const) {
        const harness = yield* signedIn(persona);
        const answer = yield* harness.request(WHY_NOT, { method: "GET" });
        assert.strictEqual(answer.status, status, persona);
      }
    }),
  );

  it.effect("in production the route is not served, even to the editor", () =>
    Effect.gen(function* () {
      const { handler, dispose } = HttpRouter.toWebHandler(
        appLayer().pipe(
          Layer.provide(
            ConfigProvider.layer(
              ConfigProvider.fromUnknown({ QADI_SUBJECT_SECRET: "production-route-test", NODE_ENV: "production" }),
            ),
          ),
        ),
        { disableLogger: true },
      );
      yield* Effect.addFinalizer(() => Effect.promise(dispose));
      const answer = yield* Effect.promise(() =>
        handler(new Request(`https://newsroom.test${WHY_NOT}`, { headers: { cookie: `${SESSION_COOKIE}=editor` } })),
      );
      assert.strictEqual(answer.status, 404, "production mounts no why-not route");
    }),
  );
});
