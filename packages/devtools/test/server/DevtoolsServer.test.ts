/**
 * `devtoolsServer`: one log and one collector shared by the layer and the routes, and the guarded
 * routes served from a web handler (ADR-QD-245, DVPRE-01).
 */
import { assert, describe, it } from "@effect/vitest";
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
import { PermissionRegistryLive, subjectExtractorBearer } from "@qadi/http";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as ManagedRuntime from "effect/ManagedRuntime";
import * as HttpRouter from "effect/http/HttpRouter";
import * as HttpServer from "effect/http/HttpServer";
import { devtoolsServer } from "../../src/server/index.ts";
import type { DevtoolsServer, DevtoolsServerOptions } from "../../src/server/index.ts";

const readPermission = permission("devtools", "read");
const alice = makeSubject({ id: "alice", permissions: [permissionKey(readPermission)] });
const bob = makeSubject({ id: "bob" });
const lookupSubject = (token: string): Effect.Effect<AuthSubject> =>
  Effect.succeed(token === "alice-token" ? alice : bob);

const BASE = { environment: "Server", redact: NO_REDACTION, permission: readPermission };

const development = (): DevtoolsServerOptions => ({ ...BASE, deployment: "development" });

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
});
