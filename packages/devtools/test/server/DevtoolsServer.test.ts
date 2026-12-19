/**
 * `devtoolsServer`: one log and one collector shared by the layer and the routes, and the guarded
 * routes served from a web handler (ADR-QD-245, DVPRE-01).
 */
import { assert, describe, it } from "@effect/vitest";
import { expect } from "vitest";
import {
  Allow,
  Decided,
  DecisionRecord,
  DecisionSink,
  EvaluationServicesNone,
  NO_REDACTION,
  hasPermission,
  makeSubject,
  makeSubjectId,
  permission,
  permissionKey,
} from "@qadi/core";
import type { AuthSubject } from "@qadi/core";
import { DevtoolsPermissionShared, PermissionRegistryLive, subjectExtractorBearer } from "@qadi/http";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as ManagedRuntime from "effect/ManagedRuntime";
import * as HttpClient from "effect/http/HttpClient";
import * as HttpClientResponse from "effect/http/HttpClientResponse";
import * as HttpRouter from "effect/http/HttpRouter";
import * as HttpServer from "effect/http/HttpServer";
import { Grant, fetchGrant } from "../../src/model/Grants.ts";
import { devtoolsServer } from "../../src/server/index.ts";
import type { DevtoolsServer, DevtoolsServerOptions } from "../../src/server/index.ts";
import type { DevtoolsRoute } from "@qadi/http";

const readPermission = permission("devtools", "read");
const alice = makeSubject({ id: "alice", permissions: [permissionKey(readPermission)] });
const bob = makeSubject({ id: "bob" });
const remediesPermission = permission("devtools", "remedies");
/** Holds both permissions, which the remedies route's default policy requires. */
const carol = makeSubject({
  id: "carol",
  permissions: [permissionKey(readPermission), permissionKey(remediesPermission)],
});
/** Holds the remedies permission alone: a viewer who may not read the decisions. */
const dave = makeSubject({ id: "dave", permissions: [permissionKey(remediesPermission)] });
const whoCanPermission = permission("devtools", "who-can");
/** Holds both permissions, which the who-can route's default policy requires. */
const erin = makeSubject({
  id: "erin",
  permissions: [permissionKey(readPermission), permissionKey(whoCanPermission)],
});
/** Holds the who-can permission alone: a viewer who may not read the decisions. */
const frank = makeSubject({ id: "frank", permissions: [permissionKey(whoCanPermission)] });
const whyNotPermission = permission("devtools", "why-not");
/** Holds both permissions, which the why-not route's default policy requires. */
const grace = makeSubject({
  id: "grace",
  permissions: [permissionKey(readPermission), permissionKey(whyNotPermission)],
});
/** Holds the why-not permission alone: a viewer who may not read the decisions. */
const heidi = makeSubject({ id: "heidi", permissions: [permissionKey(whyNotPermission)] });
const lookupSubject = (token: string): Effect.Effect<AuthSubject> =>
  Effect.succeed(
    token === "grace-token"
      ? grace
      : token === "heidi-token"
        ? heidi
        : token === "alice-token"
      ? alice
      : token === "carol-token"
        ? carol
        : token === "dave-token"
          ? dave
          : token === "erin-token"
            ? erin
            : token === "frank-token"
              ? frank
              : bob,
  );

const BASE = { environment: "Server", redact: NO_REDACTION, permission: readPermission };

const development = (): DevtoolsServerOptions => ({ ...BASE, deployment: "development" });

const production = (allowInProduction: [DevtoolsRoute, ...DevtoolsRoute[]]): DevtoolsServerOptions => ({
  ...BASE,
  deployment: "production",
  allowInProduction,
});

/** `devtoolsServer` as an untyped caller reaches it: every refusal is checked through this. */
const untyped = (value: unknown): DevtoolsServer => Reflect.apply(devtoolsServer, undefined, [value]);

const record = (evaluationId: string) =>
  new DecisionRecord({
    evaluationId,
    at: 1_000,
    subjectId: makeSubjectId("alice"),
    policy: hasPermission(readPermission),
    outcome: new Decided({
      decision: new Allow({
        evaluationId,
        subjectId: makeSubjectId("alice"),
        durationMillis: 1,
        trace: { policyTag: "HasPermission", allowed: true, children: [], obligations: [] },
      }),
    }),
  });

/** The routes behind the registry, the extractor, the evaluation services and the platform services. */
const webHandler = (server: DevtoolsServer) =>
  HttpRouter.toWebHandler(
    server.routes.pipe(
      Layer.provideMerge(PermissionRegistryLive),
      Layer.provideMerge(subjectExtractorBearer(lookupSubject)),
      Layer.provideMerge(EvaluationServicesNone),
      Layer.provideMerge(HttpServer.layerServices),
    ),
  );

const get = (handler: (request: Request) => Promise<Response>, path: string, token?: string) =>
  Effect.promise(() =>
    handler(
      new Request(
        `http://srv.test${path}`,
        token === undefined ? undefined : { headers: { authorization: `Bearer ${token}` } },
      ),
    ),
  );

/** A stream response's text up to and including its `synced` frame; then the connection is closed. */
const prelude = (response: Response) =>
  Effect.gen(function* () {
    const body = response.body;
    if (body === null) return "";
    const reader = body.getReader();
    const decoder = new TextDecoder();
    let text = "";
    while (!text.includes("event: synced")) {
      const chunk = yield* Effect.promise(() => reader.read());
      if (chunk.done) break;
      text += decoder.decode(chunk.value);
    }
    yield* Effect.promise(() => reader.cancel());
    return text;
  });

/** Records `evaluationId` through the server's layer, in a runtime of its own. */
const recordThrough = (server: DevtoolsServer, evaluationId: string) =>
  Effect.promise(async () => {
    const runtime = ManagedRuntime.make(server.layer);
    try {
      await runtime.runPromise(DecisionSink.use((sink) => sink.record(record(evaluationId))));
    } finally {
      await runtime.dispose();
    }
  });

describe("devtoolsServer (ADR-QD-245, DVPRE-01)", () => {
  it.effect("a decision recorded through the layer in one runtime is the backlog the routes serve in another", () =>
    Effect.gen(function* () {
      const server = devtoolsServer(development());
      yield* recordThrough(server, "d-1");

      const { handler, dispose } = webHandler(server);
      const backlog = yield* get(handler, "/__decisions/backlog", "alice-token");
      assert.strictEqual(backlog.status, 200);
      const elements: unknown = yield* Effect.promise(() => backlog.json());
      assert.strictEqual(Array.isArray(elements) ? elements.length : -1, 1);
      yield* Effect.promise(dispose);
    }),
  );

  it.effect("the diagnostics body names the served log: its environment and the epoch its stream carries", () =>
    Effect.gen(function* () {
      const server = devtoolsServer(development());
      yield* recordThrough(server, "d-1");

      const { handler, dispose } = webHandler(server);
      const response = yield* get(handler, "/__diagnostics", "alice-token");
      assert.strictEqual(response.status, 200);
      const body: { environment?: string; epoch?: number; wiring?: { _tag?: string } } = yield* Effect.promise(() =>
        response.json(),
      );
      assert.strictEqual(body.environment, "Server");
      assert.strictEqual(body.wiring?._tag, "NotHanded");

      const stream = yield* get(handler, "/__decisions", "alice-token");
      const text = yield* prelude(stream);
      assert.include(text, `id: ${body.epoch}.1`);
      yield* Effect.promise(dispose);
    }),
  );

  it.effect("the diagnostics body carries the preset's own deployment, and nothing else decides it (ADR-QD-249)", () =>
    Effect.gen(function* () {
      const deploymentOf = (server: DevtoolsServer) =>
        Effect.gen(function* () {
          const { handler, dispose } = webHandler(server);
          const response = yield* get(handler, "/__diagnostics", "alice-token");
          const body: { deployment?: string } = yield* Effect.promise(() => response.json());
          yield* Effect.promise(dispose);
          return body.deployment;
        });
      assert.strictEqual(yield* deploymentOf(devtoolsServer(development())), "development");
      assert.strictEqual(yield* deploymentOf(devtoolsServer(production(["diagnostics"]))), "production");
    }),
  );

  it.effect("a record handed to ingest is read back from the stream with the environment it came from", () =>
    Effect.gen(function* () {
      const server = devtoolsServer(development());
      yield* server.ingest(record("edge-1"), "Edge");

      const { handler, dispose } = webHandler(server);
      const stream = yield* get(handler, "/__decisions", "alice-token");
      const text = yield* prelude(stream);
      assert.include(text, '"environment":"Edge"');
      assert.include(text, '"evaluationId":"edge-1"');
      yield* Effect.promise(dispose);
    }),
  );

  it.effect("production with only diagnostics named mounts it, guarded, and answers 404 for the unnamed routes", () =>
    Effect.gen(function* () {
      const { handler, dispose } = webHandler(devtoolsServer(production(["diagnostics"])));

      assert.strictEqual((yield* get(handler, "/__diagnostics", "alice-token")).status, 200);
      assert.strictEqual((yield* get(handler, "/__diagnostics", "bob-token")).status, 403);
      assert.strictEqual((yield* get(handler, "/__diagnostics")).status, 403);
      assert.strictEqual((yield* get(handler, "/__decisions/backlog", "alice-token")).status, 404);
      assert.strictEqual((yield* get(handler, "/__permissions", "alice-token")).status, 404);
      assert.strictEqual((yield* get(handler, "/__decisions", "alice-token")).status, 404);
      yield* Effect.promise(dispose);
    }),
  );

  it.effect("production naming all four serves each, and each refuses a viewer without the permission", () =>
    Effect.gen(function* () {
      const { handler, dispose } = webHandler(
        devtoolsServer(production(["permissions", "decisions", "diagnostics", "backlog", "decisions"])),
      );

      for (const path of ["/__diagnostics", "/__decisions/backlog", "/__permissions"]) {
        assert.strictEqual((yield* get(handler, path, "alice-token")).status, 200, path);
        assert.strictEqual((yield* get(handler, path, "bob-token")).status, 403, path);
      }
      const stream = yield* get(handler, "/__decisions", "alice-token");
      assert.strictEqual(stream.status, 200);
      yield* Effect.promise(() => stream.body?.cancel() ?? Promise.resolve());
      assert.strictEqual((yield* get(handler, "/__decisions", "bob-token")).status, 403);
      yield* Effect.promise(dispose);
    }),
  );

  it.effect("remedies given: the holder of both permissions is answered 204 with no body; a reader, a remedies-only holder and an anonymous viewer 403", () =>
    Effect.gen(function* () {
      const { handler, dispose } = webHandler(
        devtoolsServer({ ...development(), remedies: { permission: remediesPermission } }),
      );

      const granted = yield* get(handler, "/__remedies", "carol-token");
      assert.strictEqual(granted.status, 204);
      assert.strictEqual(granted.headers.get("cache-control"), "private, no-store");
      assert.strictEqual(granted.headers.get("vary"), "Cookie");
      assert.strictEqual(yield* Effect.promise(() => granted.text()), "");
      assert.strictEqual((yield* get(handler, "/__remedies", "alice-token")).status, 403);
      assert.strictEqual((yield* get(handler, "/__remedies", "dave-token")).status, 403);
      assert.strictEqual((yield* get(handler, "/__remedies")).status, 403);
      yield* Effect.promise(dispose);
    }),
  );

  it.effect("remedies absent: the route does not exist", () =>
    Effect.gen(function* () {
      const { handler, dispose } = webHandler(devtoolsServer(development()));
      assert.strictEqual((yield* get(handler, "/__remedies", "carol-token")).status, 404);
      yield* Effect.promise(dispose);
    }),
  );

  it.effect("production naming remedies mounts it with the option: 204 to the holder, 403 to a reader", () =>
    Effect.gen(function* () {
      const { handler, dispose } = webHandler(
        devtoolsServer({ ...production(["diagnostics", "remedies"]), remedies: { permission: remediesPermission } }),
      );
      assert.strictEqual((yield* get(handler, "/__remedies", "carol-token")).status, 204);
      assert.strictEqual((yield* get(handler, "/__remedies", "alice-token")).status, 403);
      assert.strictEqual((yield* get(handler, "/__diagnostics", "alice-token")).status, 200);
      yield* Effect.promise(dispose);
    }),
  );

  it.effect("production with the option but not naming remedies: the route is not mounted", () =>
    Effect.gen(function* () {
      const { handler, dispose } = webHandler(
        devtoolsServer({ ...production(["diagnostics"]), remedies: { permission: remediesPermission } }),
      );
      assert.strictEqual((yield* get(handler, "/__remedies", "carol-token")).status, 404);
      yield* Effect.promise(dispose);
    }),
  );

  it.effect("remedies' own policy replaces the permission's default", () =>
    Effect.gen(function* () {
      const { handler, dispose } = webHandler(
        devtoolsServer({
          ...development(),
          remedies: { permission: remediesPermission, policy: hasPermission(readPermission) },
        }),
      );
      assert.strictEqual((yield* get(handler, "/__remedies", "alice-token")).status, 204);
      assert.strictEqual((yield* get(handler, "/__remedies", "dave-token")).status, 403);
      yield* Effect.promise(dispose);
    }),
  );

  it.effect("whoCan given: the holder of both permissions is answered 204 with no body; a reader, a who-can-only holder and an anonymous viewer 403", () =>
    Effect.gen(function* () {
      const { handler, dispose } = webHandler(
        devtoolsServer({ ...development(), whoCan: { permission: whoCanPermission } }),
      );

      const granted = yield* get(handler, "/__who-can", "erin-token");
      assert.strictEqual(granted.status, 204);
      assert.strictEqual(granted.headers.get("cache-control"), "private, no-store");
      assert.strictEqual(granted.headers.get("vary"), "Cookie");
      assert.strictEqual(yield* Effect.promise(() => granted.text()), "");
      assert.strictEqual((yield* get(handler, "/__who-can", "alice-token")).status, 403);
      assert.strictEqual((yield* get(handler, "/__who-can", "frank-token")).status, 403);
      assert.strictEqual((yield* get(handler, "/__who-can")).status, 403);
      yield* Effect.promise(dispose);
    }),
  );

  it.effect("whoCan absent: the route does not exist, though remedies is given", () =>
    Effect.gen(function* () {
      const { handler, dispose } = webHandler(
        devtoolsServer({ ...development(), remedies: { permission: remediesPermission } }),
      );
      assert.strictEqual((yield* get(handler, "/__who-can", "erin-token")).status, 404);
      yield* Effect.promise(dispose);
    }),
  );

  it.effect("production naming whoCan mounts it with the option: 204 to the holder, 403 to a reader", () =>
    Effect.gen(function* () {
      const { handler, dispose } = webHandler(
        devtoolsServer({ ...production(["diagnostics", "whoCan"]), whoCan: { permission: whoCanPermission } }),
      );
      assert.strictEqual((yield* get(handler, "/__who-can", "erin-token")).status, 204);
      assert.strictEqual((yield* get(handler, "/__who-can", "alice-token")).status, 403);
      assert.strictEqual((yield* get(handler, "/__diagnostics", "alice-token")).status, 200);
      yield* Effect.promise(dispose);
    }),
  );

  it.effect("production with the option but not naming whoCan: the route is not mounted", () =>
    Effect.gen(function* () {
      const { handler, dispose } = webHandler(
        devtoolsServer({ ...production(["diagnostics"]), whoCan: { permission: whoCanPermission } }),
      );
      assert.strictEqual((yield* get(handler, "/__who-can", "erin-token")).status, 404);
      yield* Effect.promise(dispose);
    }),
  );

  it.effect("whyNot given: the holder of both permissions is answered 204 with no body; a reader, a why-not-only holder and an anonymous viewer 403", () =>
    Effect.gen(function* () {
      const { handler, dispose } = webHandler(
        devtoolsServer({ ...development(), whyNot: { permission: whyNotPermission } }),
      );

      const granted = yield* get(handler, "/__why-not", "grace-token");
      assert.strictEqual(granted.status, 204);
      assert.strictEqual(granted.headers.get("cache-control"), "private, no-store");
      assert.strictEqual(granted.headers.get("vary"), "Cookie");
      assert.strictEqual(yield* Effect.promise(() => granted.text()), "");
      assert.strictEqual((yield* get(handler, "/__why-not", "alice-token")).status, 403);
      assert.strictEqual((yield* get(handler, "/__why-not", "heidi-token")).status, 403);
      assert.strictEqual((yield* get(handler, "/__why-not")).status, 403);
      yield* Effect.promise(dispose);
    }),
  );

  it.effect("whyNot absent: the route does not exist, though whoCan is given", () =>
    Effect.gen(function* () {
      const { handler, dispose } = webHandler(
        devtoolsServer({ ...development(), whoCan: { permission: whoCanPermission } }),
      );
      assert.strictEqual((yield* get(handler, "/__why-not", "grace-token")).status, 404);
      yield* Effect.promise(dispose);
    }),
  );

  it.effect("fetchGrant(whyNot) against the preset: Granted with the option, NotGranted without it and to a reader", () =>
    Effect.gen(function* () {
      const asked = (handler: (request: Request) => Promise<Response>, token: string) =>
        fetchGrant("whyNot", {
          url: "http://srv.test/__why-not",
          headers: Effect.succeed({ authorization: `Bearer ${token}` }),
          httpClient: Layer.succeed(
            HttpClient.HttpClient,
            HttpClient.make((request) =>
              Effect.map(
                Effect.promise(() => handler(new Request(request.url, { headers: request.headers }))),
                (response) => HttpClientResponse.fromWeb(request, response),
              ),
            ),
          ),
        });
      const withOption = webHandler(devtoolsServer({ ...development(), whyNot: { permission: whyNotPermission } }));
      assert.deepStrictEqual(yield* asked(withOption.handler, "grace-token"), Grant.Granted());
      assert.deepStrictEqual(yield* asked(withOption.handler, "alice-token"), Grant.NotGranted());
      yield* Effect.promise(withOption.dispose);
      const without = webHandler(devtoolsServer(development()));
      assert.deepStrictEqual(yield* asked(without.handler, "grace-token"), Grant.NotGranted());
      yield* Effect.promise(without.dispose);
    }),
  );

  it.effect("production naming whyNot mounts it with the option: 204 to the holder, 403 to a reader", () =>
    Effect.gen(function* () {
      const { handler, dispose } = webHandler(
        devtoolsServer({ ...production(["diagnostics", "whyNot"]), whyNot: { permission: whyNotPermission } }),
      );
      assert.strictEqual((yield* get(handler, "/__why-not", "grace-token")).status, 204);
      assert.strictEqual((yield* get(handler, "/__why-not", "alice-token")).status, 403);
      assert.strictEqual((yield* get(handler, "/__diagnostics", "alice-token")).status, 200);
      yield* Effect.promise(dispose);
    }),
  );

  it.effect("production with the option but not naming whyNot: the route is not mounted", () =>
    Effect.gen(function* () {
      const { handler, dispose } = webHandler(
        devtoolsServer({ ...production(["diagnostics"]), whyNot: { permission: whyNotPermission } }),
      );
      assert.strictEqual((yield* get(handler, "/__why-not", "grace-token")).status, 404);
      yield* Effect.promise(dispose);
    }),
  );

  it.effect("capacity reaches the log: a log of two keeps the last two records", () =>
    Effect.gen(function* () {
      const server = devtoolsServer({ ...development(), capacity: 2 });
      for (const id of ["a", "b", "c"]) yield* server.ingest(record(id));

      const { handler, dispose } = webHandler(server);
      const backlog = yield* get(handler, "/__decisions/backlog", "alice-token");
      const elements: unknown = yield* Effect.promise(() => backlog.json());
      assert.strictEqual(Array.isArray(elements) ? elements.length : -1, 2);
      yield* Effect.promise(dispose);
    }),
  );

  it("a capacity of 10,000 is accepted", () => {
    expect(() => devtoolsServer({ ...development(), capacity: 10_000 })).not.toThrow();
  });

  describe("a bad call throws at the call, naming the field, before any layer exists", () => {
    it("redact: missing, or not a redaction", () => {
      expect(() => untyped({ ...development(), redact: undefined })).toThrow(/redact/);
      expect(() => untyped({ ...development(), redact: {} })).toThrow(/redact/);
      expect(() => untyped({ ...development(), redact: "none" })).toThrow(/redact/);
    });

    it("permission: missing", () => {
      expect(() => untyped({ ...development(), permission: undefined })).toThrow(/permission/);
    });

    it("deployment: missing or unknown", () => {
      expect(() => untyped({ ...development(), deployment: undefined })).toThrow(/deployment/);
      expect(() => untyped({ ...development(), deployment: "staging" })).toThrow(/deployment/);
    });

    it("allowInProduction: missing, empty, or naming a route that is not one", () => {
      expect(() => untyped({ ...BASE, deployment: "production" })).toThrow(/allowInProduction/);
      expect(() => untyped({ ...BASE, deployment: "production", allowInProduction: [] })).toThrow(/allowInProduction/);
      expect(() => untyped({ ...BASE, deployment: "production", allowInProduction: "everything" })).toThrow(
        /allowInProduction/,
      );
      expect(() => untyped({ ...BASE, deployment: "production", allowInProduction: ["diagnostics", "everything"] })).toThrow(
        /allowInProduction/,
      );
    });

    it("remedies: naming it in production without the option, or an option with no permission", () => {
      expect(() =>
        untyped({ ...BASE, deployment: "production", allowInProduction: ["diagnostics", "remedies"] }),
      ).toThrow(/allowInProduction.*remedies/);
      expect(() => untyped({ ...development(), remedies: {} })).toThrow(/remedies\.permission/);
      expect(() => untyped({ ...development(), remedies: { permission: "devtools:remedies" } })).toThrow(
        /remedies\.permission/,
      );
    });

    it("whoCan: naming it in production without the option, or an option with no permission", () => {
      expect(() =>
        untyped({ ...BASE, deployment: "production", allowInProduction: ["diagnostics", "whoCan"] }),
      ).toThrow(/allowInProduction.*whoCan/);
      expect(() => untyped({ ...development(), whoCan: {} })).toThrow(/whoCan\.permission/);
      expect(() => untyped({ ...development(), whoCan: { permission: "devtools:who-can" } })).toThrow(
        /whoCan\.permission/,
      );
      expect(() => untyped({ ...development(), whoCan: { permission: whoCanPermission } })).not.toThrow();
    });

    it("whyNot: naming it in production without the option, or an option with no permission", () => {
      expect(() =>
        untyped({ ...BASE, deployment: "production", allowInProduction: ["diagnostics", "whyNot"] }),
      ).toThrow(/allowInProduction names "whyNot" but no whyNot option was given/);
      expect(() => untyped({ ...development(), whyNot: {} })).toThrow(/whyNot\.permission/);
      expect(() => untyped({ ...development(), whyNot: { permission: "devtools:why-not" } })).toThrow(
        /whyNot\.permission/,
      );
      expect(() => untyped({ ...development(), whyNot: { permission: whyNotPermission } })).not.toThrow();
      expect(() => untyped({ ...development(), whyNot: { permission: readPermission } })).toThrow(
        DevtoolsPermissionShared,
      );
    });

    it("a grant given the read permission is refused with a typed error naming it (IN-A-06)", () => {
      const shared = (options: unknown) => {
        try {
          untyped(options);
        } catch (error) {
          return error;
        }
        return undefined;
      };
      const whoCan = shared({ ...development(), whoCan: { permission: readPermission } });
      assert.instanceOf(whoCan, DevtoolsPermissionShared);
      assert.deepStrictEqual(whoCan instanceof DevtoolsPermissionShared ? [whoCan._tag, whoCan.grant] : [], ["DevtoolsPermissionShared", "whoCan"]);
      expect(() => untyped({ ...development(), whoCan: { permission: readPermission } })).toThrow(/whoCan\.permission must differ/);
      const remedies = shared({ ...development(), remedies: { permission: permission("devtools", "read") } });
      assert.instanceOf(remedies, DevtoolsPermissionShared);
      assert.strictEqual(remedies instanceof DevtoolsPermissionShared ? remedies.grant : undefined, "remedies");
      // The grants' own permissions, and a policy of their own, are not shared.
      expect(() => untyped({ ...development(), whoCan: { permission: whoCanPermission }, remedies: { permission: remediesPermission } })).not.toThrow();
    });

    it("capacity: zero, fractional, or past 10,000", () => {
      for (const capacity of [0, 1.5, 10_001]) {
        expect(() => untyped({ ...development(), capacity })).toThrow(/capacity/);
      }
    });
  });
});
