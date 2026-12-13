// @vitest-environment node
/**
 * The trace the dock's chip copies is the trace Effect DevTools receives (DVJOIN-01, BEH-QD-1073).
 *
 * Effect's own `DevToolsServer.run` is started in-process on a socket server at `127.0.0.1`, port 0, and collects the
 * spans its clients send. The newsroom's server layer is built under `DevTools.layerSocket` over a client socket to it
 * (`effectDevtoolsWith`, the same choice `EffectDevtools.ts` makes with the WebSocket layer), a guarded route is
 * evaluated, and the decision record the editor's backlog serves carries a `traceId` that a received `qadi.evaluate`
 * span also carries. Under any deployment but an explicit development one, a missing `NODE_ENV` included, the layer is
 * empty: the same request sends no span and opens no connection to the server.
 */
import { NodeSocket, NodeSocketServer } from "@effect/platform-node";
import { decodeStoredRecord } from "@qadi/core";
import { devtoolsPath } from "@qadi/http";
import { assert, describe, it } from "@effect/vitest";
import * as ConfigProvider from "effect/ConfigProvider";
import * as DevTools from "effect/devtools/DevTools";
import * as DevToolsServer from "effect/devtools/DevToolsServer";
import type * as DevToolsSchema from "effect/devtools/DevToolsSchema";
import * as Effect from "effect/Effect";
import * as HttpRouter from "effect/http/HttpRouter";
import * as Layer from "effect/Layer";
import * as NetAddress from "effect/net/NetAddress";
import * as Queue from "effect/Queue";
import * as Result from "effect/Result";
import * as SocketServer from "effect/socket/SocketServer";
import { effectDevtoolsWith } from "../src/server/EffectDevtools.ts";
import { appLayer } from "../src/server/app.ts";
import { SESSION_COOKIE } from "../src/server/session.ts";
import { makeHarness } from "./support/Harness.ts";

const ARTICLE = "/api/articles/a-017";
const BACKLOG = devtoolsPath("backlog");

/** What an in-process Effect DevTools server has been sent. */
interface Received {
  readonly port: number;
  /** Every span payload received, in arrival order. */
  readonly spans: ReadonlyArray<DevToolsSchema.Span>;
  /** How many clients have connected. */
  readonly connections: () => number;
}

/** Effect's own devtools server on `127.0.0.1`, port 0, collecting every span a client sends until the scope closes. */
const receiver = Effect.gen(function* () {
  const server = yield* NodeSocketServer.make({ host: "127.0.0.1", port: 0 });
  const spans: Array<DevToolsSchema.Span> = [];
  let connected = 0;
  yield* DevToolsServer.run((client) =>
    Effect.sync(() => {
      connected++;
    }).pipe(
      Effect.andThen(
        Effect.forever(
          Effect.flatMap(Queue.take(client.queue), (request) =>
            Effect.sync(() => {
              if (request._tag === "Span") spans.push(request);
            }),
          ),
        ),
      ),
    ),
  ).pipe(Effect.provideService(SocketServer.SocketServer, server), Effect.forkScoped);
  if (!NetAddress.isInetAddress(server.address)) return yield* Effect.die("the devtools server did not bind an internet address");
  return { port: server.address.port, spans, connections: () => connected } satisfies Received;
});

/** The newsroom's Effect DevTools layer, over a client socket to `port`. */
const devtoolsAt = (port: number) =>
  effectDevtoolsWith(DevTools.layerSocket.pipe(Layer.provide(NodeSocket.layerNet({ host: "127.0.0.1", port }))));

/** Polls `check` every 50 ms until it holds, or fails after `millis`. */
const until = (check: () => boolean, millis: number, what: string) =>
  Effect.gen(function* () {
    for (let waited = 0; waited < millis; waited += 50) {
      if (check()) return;
      yield* Effect.sleep("50 millis");
    }
    if (!check()) return yield* Effect.die(`${what} did not hold in ${millis} ms`);
  });

/** The decision records the editor's backlog serves, as stored records. */
const decisionsOf = (body: string) => {
  const parsed: unknown = JSON.parse(body);
  return (Array.isArray(parsed) ? parsed : []).flatMap((element) => {
    const decoded = decodeStoredRecord(element);
    return Result.isSuccess(decoded) && decoded.success.record._tag === "Decision" ? [decoded.success.record] : [];
  });
};

describe("the dock's trace is Effect DevTools' trace (DVJOIN-01)", () => {
  it.live("a decision record's traceId is the traceId of a qadi.evaluate span the devtools server received", () =>
    Effect.scoped(
      Effect.gen(function* () {
        const received = yield* receiver;
        const harness = yield* makeHarness({}, devtoolsAt(received.port));
        yield* harness.serve("/", "editor");
        assert.strictEqual((yield* harness.request(ARTICLE, { method: "GET" })).status, 200);

        const backlog = yield* harness.request(BACKLOG, { method: "GET" });
        assert.strictEqual(backlog.status, 200);
        const traced = decisionsOf(backlog.body).flatMap((record) => (record.traceId === undefined ? [] : [record.traceId]));
        assert.isAbove(traced.length, 0, "the app's own decisions carry the evaluation's trace id");

        const traceId = traced[0] ?? "";
        yield* until(
          () => received.spans.some((span) => span.name === "qadi.evaluate" && span.traceId === traceId),
          10_000,
          `a qadi.evaluate span of trace ${traceId}`,
        );
        assert.isAbove(received.connections(), 0);
      }),
    ),
  );

  /** The app under `config`, asked for one guarded route: what the devtools server received afterwards. */
  const silentUnder = (config: Record<string, string>) =>
    Effect.scoped(
      Effect.gen(function* () {
        const received = yield* receiver;
        const { handler, dispose } = HttpRouter.toWebHandler(
          Layer.mergeAll(appLayer(), devtoolsAt(received.port)).pipe(
            Layer.provide(ConfigProvider.layer(ConfigProvider.fromUnknown({ QADI_SUBJECT_SECRET: "production-secret", ...config }))),
          ),
          { disableLogger: true },
        );
        yield* Effect.addFinalizer(() => Effect.promise(dispose));

        const answer = yield* Effect.promise(() =>
          handler(new Request(`http://app.test${ARTICLE}`, { headers: { cookie: `${SESSION_COOKIE}=editor` } })),
        );
        assert.strictEqual(answer.status, 200);
        // A span is sent when it starts, so a layer that traced would have connected and sent by now.
        yield* Effect.sleep("1500 millis");

        assert.strictEqual(received.connections(), 0);
        assert.strictEqual(received.spans.length, 0);
      }),
    );

  it.live("a production deployment provides no tracer: the same request sends no span and opens no connection", () =>
    silentUnder({ NODE_ENV: "production" }),
  );

  it.live("a server started with no NODE_ENV is production: it provides no tracer, sends no span and opens no connection", () =>
    silentUnder({}),
  );

  it.live("a NODE_ENV other than development, such as test, provides no tracer either", () => silentUnder({ NODE_ENV: "test" }));
});
