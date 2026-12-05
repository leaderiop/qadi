/**
 * `/__decisions` — that it streams, and that it refuses.
 *
 * The second is the point. This route publishes decisions: subject ids,
 * verdicts, resources, and whatever a `Trace` names about why. It is strictly
 * more disclosure than `/__permissions`, which publishes only the topology.
 */
import { assert, describe, it } from "@effect/vitest";
import {
  Allow,
  AttributeResolveError,
  Decided,
  DecisionRecord,
  DecisionSink,
  EvaluationIdLive,
  Failed,
  EvaluationServicesNone,
  ObligationRecord,
  decisionSinkForwarding,
  encodeStoredRecordString,
  gte,
  hasAttribute,
  hasCustom,
  hasPermission,
  hasRelationship,
  makeDecisionLog,
  makeSubject,
  makeSubjectId,
  NO_DROPS,
  permission,
  permissionKey,
  portsLayer,
  scriptedPort,
  PortReply,
  attributeResolverPort,
  StoredRecord,
  decodeStoredRecordString,
  DecisionStreamSynced,
  encodeDecisionStream,
} from "@qadi/core";
import type { AuthSubject, DecisionLog, DecisionLogEntries, DecisionLogReader, SinkRecord, SinkRecordNotEncodable, AllowingTrace } from "@qadi/core";
import { collectingLogger } from "@qadi/testing";
import * as Effect from "effect/Effect";
import * as Fiber from "effect/Fiber";
import * as TestClock from "effect/testing/TestClock";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as Result from "effect/Result";
import * as Schedule from "effect/Schedule";
import * as Schema from "effect/Schema";
import * as Stream from "effect/Stream";
import * as Sse from "effect/encoding/Sse";
import * as HttpRouter from "effect/http/HttpRouter";
import * as HttpServer from "effect/http/HttpServer";
import * as HttpServerRequest from "effect/http/HttpServerRequest";
import { DEFAULT_REAUTH_INTERVAL, decisionStreamRoute } from "../src/DecisionStreamRoute.ts";
import { recordData, sseText } from "../src/DecisionLogHttp.ts";
import type { DecisionLogServeOptions } from "../src/DecisionLogHttp.ts";
import { authorizeRequest } from "../src/AuthorizeRequest.ts";
import { classifyHttpEnforcementFailure } from "../src/QadiHttpError.ts";
import type { HttpEnforcementTag } from "../src/QadiHttpError.ts";
import { PermissionRegistryLive } from "../src/PermissionRegistry.ts";
import { permissionRegistryRouteUnguarded } from "../src/PermissionRegistryRoute.ts";
import { SubjectExtractionFailed, subjectExtractorBearer } from "../src/SubjectExtractor.ts";
import type { SubjectExtractor } from "../src/SubjectExtractor.ts";
import { stack } from "./fixtures/stack.ts";

const readPermission = permission("devtools", "read");
const readPolicy = hasPermission(readPermission);

const ALICE = "alice-token";
const BOB = "bob-token";

const alice = makeSubject({ id: "alice", permissions: [permissionKey(readPermission)] });
const bob = makeSubject({ id: "bob" });

const lookupSubject = (token: string): Effect.Effect<AuthSubject> =>
  token === ALICE
    ? Effect.succeed(alice)
    : token === BOB
      ? Effect.succeed(bob)
      : Effect.die(new Error(`unknown token: ${token}`));

const bearer = (token: string) => ({ authorization: `Bearer ${token}` });

const allowTrace: AllowingTrace = {
  policyTag: "HasPermission",
  allowed: true,
  children: [],
  obligations: [],
};

const decisionRecord = (evaluationId: string, resource?: Record<string, unknown>) =>
  new DecisionRecord({
    evaluationId,
    at: 1_000,
    subjectId: makeSubjectId("alice"),
    policy: readPolicy,
    ...(resource === undefined ? {} : { resource }),
    outcome: new Decided({
      decision: new Allow({
        evaluationId,
        subjectId: makeSubjectId("alice"),
        durationMillis: 1,
        trace: allowTrace,
      }),
    }),
  });

/**
 * A `Failed` record whose resolver error carries `cause` — the shape an
 * attribute-store outage produces, and the one position in a record the
 * resource/policy guard never walked (ARCH-09 C3/C4).
 */
const failedWithCause = (cause: unknown, evaluationId = "poisoned") =>
  new DecisionRecord({
    evaluationId,
    at: 1_000,
    subjectId: makeSubjectId("alice"),
    policy: readPolicy,
    outcome: new Failed({ error: new AttributeResolveError({ attribute: "clearance", cause }) }),
  });

/**
 * The error an axios-style HTTP client throws: an `Error` whose own enumerable
 * `config`/`request` properties point back into each other. Used as an
 * HTTP-backed resolver's `cause`, it is the realistic way a reference cycle
 * reaches a decision record (ARCH-09 probe 9).
 */
const httpClientError = (): Error => {
  const config: { url: string; request?: unknown } = { url: "https://attributes.internal/x" };
  const request = { config };
  config.request = request;
  return Object.assign(new Error("Request failed with status code 503"), { config, request });
};

// Composed through named intermediate steps, for reading. An earlier note here
// claimed a single inline chain mis-infers the remaining requirement; that does
// not reproduce on `effect@4.0.0` (ARCH-36), so the naming is a readability choice.
const EvaluationServicesTest = EvaluationServicesNone;

/** A record as a log on this server would hold it. */
const stored = (record: SinkRecord, environment = "Server"): StoredRecord => new StoredRecord({ environment, record });

/** A reader that holds nothing and streams nothing: for routes this file only constructs. */
const emptyReader: DecisionLogReader = {
  read: Effect.succeed({ backlog: [], live: Stream.empty, dropped: Effect.succeed(NO_DROPS) }),
  readEntries: () => Effect.succeed({ backlog: [], live: Stream.empty, dropped: Effect.succeed(NO_DROPS) }),
};

/** The `data:` of a frame — the text after `data: `, up to the blank line. */
const dataOf = (framed: string): string => framed.split("\n").find((line) => line.startsWith("data: "))?.slice(6) ?? "";

/** The `event:` of a frame, or `message` when the line is omitted (SSE's default). */
const eventOf = (framed: string): string =>
  framed.split("\n").find((line) => line.startsWith("event: "))?.slice(7) ?? "message";

/**
 * One read as the route writes it: core's `encodeDecisionStream` over a structural
 * log that answers with `read`, each frame through the route's SSE writer — the
 * route's body, before UTF-8.
 */
const sseOf = (read: Pick<DecisionLogEntries, "backlog" | "live">, options?: DecisionLogServeOptions) =>
  encodeDecisionStream(
    { readEntries: () => Effect.succeed({ ...read, dropped: Effect.succeed(NO_DROPS) }) },
    { encodeRecord: recordData(options) },
  ).pipe(
    Stream.map(sseText),
  );

/** The `synced` frame after `n` backlog frames, as SSE text. */
const syncedText = (n: number): string => `event: synced\ndata: {"backlog":${n}}\n\n`;

/** The cursor a single-record read in this file gives its record. */
const CURSOR = { epoch: 1, seq: 1 };

/** One record as the route frames it in the given position, or `undefined` once it is refused. */
const frameOf = (event: "backlog" | "message", record: StoredRecord, options?: DecisionLogServeOptions) =>
  Effect.map(
    Stream.runCollect(
      sseOf(
        event === "backlog"
          ? { backlog: [{ cursor: CURSOR, record }], live: Stream.empty }
          : { backlog: [], live: Stream.make({ cursor: CURSOR, record }) },
        options,
      ),
    ),
    (frames) => Array.from(frames).find((f) => !f.startsWith("event: synced")),
  );

const appLayer = Effect.gen(function* () {
  const log = yield* makeDecisionLog({ environment: "Server" });
  const route = decisionStreamRoute(readPermission, readPolicy, log);

  const layer = stack(route, subjectExtractorBearer(lookupSubject), EvaluationServicesTest);

  return { log, layer };
});

describe("/__decisions", () => {
  it.effect("refuses an anonymous caller", () =>
    Effect.gen(function* () {
      const { layer } = yield* appLayer;
      const { handler } = HttpRouter.toWebHandler(layer);

      const response = yield* Effect.promise(() =>
        handler(new Request("http://localhost/__decisions")),
      );

      assert.strictEqual(response.status, 403);
    }));

  it.effect("refuses an authenticated caller without the permission", () =>
    Effect.gen(function* () {
      // Bob authenticates and is still refused, so the guard is a policy
      // decision rather than a credential check.
      const { layer } = yield* appLayer;
      const { handler } = HttpRouter.toWebHandler(layer);

      const response = yield* Effect.promise(() =>
        handler(new Request("http://localhost/__decisions", { headers: bearer(BOB) })),
      );

      assert.strictEqual(response.status, 403);
    }));

  it.effect("serves an event stream to a permitted caller", () =>
    Effect.gen(function* () {
      const { layer } = yield* appLayer;
      const { handler } = HttpRouter.toWebHandler(layer);

      const response = yield* Effect.promise(() =>
        handler(new Request("http://localhost/__decisions", { headers: bearer(ALICE) })),
      );

      assert.strictEqual(response.status, 200);
      assert.include(response.headers.get("content-type") ?? "", "text/event-stream");
      // Without these a proxy buffers the stream and the feed looks hung.
      assert.strictEqual(response.headers.get("cache-control"), "no-cache");
      assert.strictEqual(response.headers.get("x-accel-buffering"), "no");
      // No `connection: keep-alive` (TS-04): that is a hop-by-hop header the
      // platform server owns, not this route's to set.
      assert.isNull(response.headers.get("connection"));
    }));

  it.effect(
    "builds the reauth-guarded stream when options.reauth is given, not just the bare feed",
    () =>
      Effect.gen(function* () {
        // Branch coverage only — this exercises `decisionStreamRoute`'s
        // `options?.reauth === undefined ? frames : frames.pipe(Stream
        // .mergeEffect(...))` ternary's *other* arm, the one call site that
        // wires the recheck into a live route. It is deliberately not
        // asking the recheck to actually fire: `HttpServerResponse.stream`'s
        // bridge to a web `ReadableStream` runs `Schedule.spaced` on real
        // wall-clock time, not `TestClock` (confirmed above, in the "reauth"
        // describe block's closing comment) — an interval far longer than
        // this test's own runtime keeps that firing outside the window a
        // fast, deterministic test can afford, while still exercising the
        // branch that builds the merge. The check, its labels and the merge
        // mechanism's actual recheck-driven behavior are already covered
        // directly, on `TestClock`, by `AuthorizeRequest.test.ts` and the
        // "reauth" describe block above.
        const log = yield* makeDecisionLog({ environment: "Server" });
        const route = decisionStreamRoute(readPermission, readPolicy, log, {
          reauth: { interval: "1 hour" },
        });
        const layer = stack(route, subjectExtractorBearer(lookupSubject), EvaluationServicesTest);
        const { handler } = HttpRouter.toWebHandler(layer);

        const response = yield* Effect.promise(() =>
          handler(new Request("http://localhost/__decisions", { headers: bearer(ALICE) })),
        );

        assert.strictEqual(response.status, 200);
        assert.include(response.headers.get("content-type") ?? "", "text/event-stream");
        yield* Effect.promise(() => response.body?.cancel() ?? Promise.resolve());
      }),
  );

  it.effect("a recheck that passes leaves the stream open: the reader still receives the next record", () =>
    Effect.gen(function* () {
      // `Effect.repeat` runs its first iteration at once, so the recheck has run,
      // and passed, before the live record is made; a passing recheck must be the
      // stream carrying on, not something that ends it.
      const log = yield* makeDecisionLog({ environment: "Server" });
      const route = decisionStreamRoute(readPermission, readPolicy, log, { reauth: { interval: "1 hour" } });
      const layer = stack(route, subjectExtractorBearer(lookupSubject), EvaluationServicesTest);
      const { handler } = HttpRouter.toWebHandler(layer);
      const response = yield* Effect.promise(() =>
        handler(new Request("http://localhost/__decisions", { headers: bearer(ALICE) })),
      );
      const body = response.body;
      if (body === null) return assert.fail("no body");
      const reader = body.getReader();
      const decoder = new TextDecoder();
      let text = "";
      const readUntil = (marker: string) =>
        Effect.gen(function* () {
          while (!text.includes(marker)) {
            const chunk = yield* Effect.promise(() => reader.read());
            if (chunk.done) break;
            text += decoder.decode(chunk.value);
          }
        });

      yield* readUntil("event: synced");
      yield* log.ingest(
        new ObligationRecord({ evaluationId: "after-recheck", at: 1, outcome: "Discharged", obligationIds: ["o"] }),
      );
      yield* readUntil('"evaluationId":"after-recheck"');
      yield* Effect.promise(() => reader.cancel());
      assert.include(text, '"evaluationId":"after-recheck"');
    }));

  it.effect("a recheck that fails logs one closure line naming the tag and the class", () =>
    Effect.gen(function* () {
      // `Effect.repeat` runs its first iteration at once, so the recheck fires
      // as soon as the body is pulled, no clock needed: the connect-time
      // extraction passes and the recheck's own fails.
      const { lines, layer: logger } = collectingLogger();
      let extractions = 0;
      const flaky = subjectExtractorBearer(() =>
        Effect.suspend(() => {
          extractions += 1;
          return extractions === 1
            ? Effect.succeed(alice)
            : Effect.fail(new SubjectExtractionFailed({ reason: "token service unreachable" }));
        }),
      );
      const log = yield* makeDecisionLog({ environment: "Server" });
      const route = decisionStreamRoute(readPermission, readPolicy, log, { reauth: { interval: "1 hour" } });
      const layer = route.pipe(
        Layer.provideMerge(PermissionRegistryLive),
        Layer.provideMerge(flaky),
        Layer.provideMerge(EvaluationServicesTest),
        Layer.provideMerge(HttpServer.layerServices),
        Layer.provideMerge(logger),
      );
      const { handler } = HttpRouter.toWebHandler(layer, { disableLogger: true });
      const response = yield* Effect.promise(() =>
        handler(new Request("http://localhost/__decisions", { headers: bearer(ALICE) })),
      );
      assert.strictEqual(response.status, 200);
      yield* Effect.promise(async () => {
        try {
          await response.text();
        } catch {
          // The failed recheck ends the body; how the platform reports that is not this test's concern.
        }
      });
      assert.deepStrictEqual(lines.map((line) => line.message), [
        ["qadi/http: subject extraction failed — token service unreachable"],
        ["qadi/http: /__decisions recheck ended the stream (SubjectExtractionFailed, outage)"],
      ]);
    }));

  it(
    "throws synchronously, at route construction, for a zero reauth interval",
    () => {
      // Issue #107: `Schedule.spaced(0)` would fire immediately, then
      // immediately again, forever, per open connection — a tight spin per
      // client rather than the periodic recheck this option promises.
      // Failing here, at route construction, turns that into an immediate
      // startup error instead of every open `/__decisions` connection
      // quietly pegging a core.
      assert.throws(
        () =>
          decisionStreamRoute(readPermission, readPolicy, emptyReader, {
            reauth: { interval: 0 },
          }),
        // The exact offending value, not just the sentence's opening clause —
        // an operator reading this needs to see what was actually passed.
        "decisionStreamRoute: reauth.interval must be a positive duration, got 0ms.",
      );
    },
  );

  it("throws synchronously for a negative reauth interval too", () => {
    assert.throws(
      () =>
        decisionStreamRoute(readPermission, readPolicy, emptyReader, {
          reauth: { interval: -1 },
        }),
      "decisionStreamRoute: reauth.interval must be a positive duration, got -1ms.",
    );
  });

  it.effect("registers with PermissionRegistry, so /__permissions is not silently incomplete", () =>
    Effect.gen(function* () {
      // `Layer.build` + `Context.get` doesn't work here: `HttpRouter.add`'s
      // handler requirement is tracked as a `Request<"Requires", _>`-branded
      // entry in the layer's requirement channel — a per-route marker only
      // `HttpRouter.toWebHandler` (and the request-driven pattern the rest of
      // this codebase's `/__permissions` assertions already use, e.g.
      // http.test.ts) knows how to resolve; `Layer.build` demands it be
      // satisfied literally, which no ordinary `Layer.provide` call can do.
      // So this asks the same question `/__permissions` itself answers,
      // through an actual request to that route, exactly like every other
      // registry assertion in this package.
      const { layer: decisionsLayer } = yield* appLayer;
      const layer = Layer.merge(decisionsLayer, permissionRegistryRouteUnguarded("test"));
      const { handler } = HttpRouter.toWebHandler(layer);

      const response = yield* Effect.promise(() => handler(new Request("http://localhost/__permissions")));
      const body: ReadonlyArray<{
        readonly permission: string;
        readonly endpoints: ReadonlyArray<{
          readonly method: string;
          readonly path: string;
          readonly group?: string;
        }>;
      }> = yield* Effect.promise(() => response.json());
      const entry = body.find((row) => row.permission === permissionKey(readPermission));

      assert.isDefined(entry);
      if (entry !== undefined) {
        // `group: undefined` doesn't survive `jsonUnsafe`'s JSON.stringify —
        // an absent key round-trips, not a `group: undefined` key.
        assert.deepStrictEqual(entry.endpoints, [{ method: "GET", path: "/__decisions" }]);
      }
    }));
});

/**
 * The recheck is `authorizeRequest` on a schedule, its failure labelled by
 * `classifyHttpEnforcementFailure`: the check itself is tested in
 * `AuthorizeRequest.test.ts`, so this block holds only the labels and the
 * merged-stream mechanism `decisionStreamRoute` builds from them — directly,
 * for the same reason one record's frame is tested directly below rather than through a
 * live SSE connection.
 */
describe("reauth", () => {
  const recheckClass = <E extends { readonly _tag: HttpEnforcementTag }, R>(
    check: Effect.Effect<unknown, E, R>,
  ) => check.pipe(Effect.mapError(classifyHttpEnforcementFailure), Effect.flip);

  it.effect("labels a revoked subject denied", () =>
    Effect.gen(function* () {
      const request = HttpServerRequest.fromWeb(
        new Request("http://localhost/__decisions", { headers: bearer(BOB) }),
      );
      const layer = Layer.mergeAll(subjectExtractorBearer(lookupSubject), EvaluationServicesNone);
      const label = yield* recheckClass(authorizeRequest(readPermission, readPolicy)(request)).pipe(
        Effect.provide(layer),
      );
      assert.strictEqual(label, "denied");
    }));

  it.effect("labels a broken credential store an outage, the class the connect path answers 502 for", () =>
    Effect.gen(function* () {
      const request = HttpServerRequest.fromWeb(
        new Request("http://localhost/__decisions", { headers: bearer(ALICE) }),
      );
      const brokenStore = subjectExtractorBearer(() =>
        Effect.fail(new SubjectExtractionFailed({ reason: "token service unreachable" })),
      );
      const label = yield* recheckClass(authorizeRequest(readPermission, readPolicy)(request)).pipe(
        Effect.provide(Layer.mergeAll(brokenStore, EvaluationServicesNone)),
      );
      assert.strictEqual(label, "outage");
    }));

  it.effect(
    "labels an evaluator outage an outage, not a denial (GR-01, TS-01)",
    () =>
      Effect.gen(function* () {
        const request = HttpServerRequest.fromWeb(
          new Request("http://localhost/__decisions", { headers: bearer(ALICE) }),
        );
        const brokenResolver = scriptedPort(attributeResolverPort, () => PortReply.fail("down")).layer;
        const layer = Layer.mergeAll(
          portsLayer({ AttributeResolver: brokenResolver }),
          subjectExtractorBearer(lookupSubject),
          EvaluationIdLive,
        );
        const label = yield* recheckClass(
          authorizeRequest(readPermission, hasAttribute("clearance", gte(1)))(request),
        ).pipe(Effect.provide(layer));
        assert.strictEqual(label, "outage");
      }),
  );

  it.effect("labels a wiring mistake a wiringMistake", () =>
    Effect.gen(function* () {
      const request = HttpServerRequest.fromWeb(
        new Request("http://localhost/__decisions", { headers: bearer(ALICE) }),
      );
      const layer = Layer.mergeAll(subjectExtractorBearer(lookupSubject), EvaluationServicesNone);
      const label = yield* recheckClass(authorizeRequest(readPermission, hasRelationship("owner"))(request)).pipe(
        Effect.provide(layer),
      );
      assert.strictEqual(label, "wiringMistake");
    }));

  it.effect("a merged stream ends once the periodic recheck starts failing, not before", () =>
    Effect.scoped(Effect.gen(function* () {
      let revoked = false;
      const lookup = (token: string): Effect.Effect<AuthSubject> =>
        Effect.succeed(revoked ? bob : token === ALICE ? alice : bob);
      const request = HttpServerRequest.fromWeb(
        new Request("http://localhost/__decisions", { headers: bearer(ALICE) }),
      );

      const layer = Layer.mergeAll(subjectExtractorBearer(lookup), EvaluationServicesNone);

      // An infinite content stream — the recheck loop is the only thing
      // that can ever end this merge, exactly as decisionStreamRoute builds
      // it (Stream.mergeEffect over Effect.repeat on a schedule).
      const content = Stream.repeat(Stream.make(1), Schedule.forever);
      const guarded = content.pipe(
        Stream.mergeEffect(
          Effect.repeat(authorizeRequest(readPermission, readPolicy)(request), Schedule.spaced("10 seconds")),
        ),
      );

      const fiber = yield* Effect.forkChild(Stream.runDrain(guarded).pipe(Effect.provide(layer)));
      yield* TestClock.adjust("9 seconds"); // before the first recheck interval elapses

      revoked = true;
      yield* TestClock.adjust("2 seconds"); // past the 10-second mark, now revoked
      const result = yield* Fiber.join(fiber).pipe(Effect.result);
      assert.strictEqual(result._tag, "Failure");
    })),
  );
});

/**
 * Reauthorization is on by default (BEH-QD-912): an absent `reauth` runs the recheck, `"off"` is
 * the one opt-out, and a refusal ends the body with no frame of its own (INV-QD-471).
 *
 * The route's response body bridges to the platform on wall-clock time, so these tests lean on
 * `Effect.repeat` running its first iteration at once: the recheck has run, or not, as soon as the
 * body is pulled, with no clock to drive. The extractor counts its calls, and a revoked subject is
 * one the extractor stops answering for after its first call (the connect-time check).
 */
describe("reauth is on by default", () => {
  /** An extractor that answers alice at connect and `afterConnect` from then on, counting every call. */
  const countingExtractor = (afterConnect: AuthSubject) => {
    const state = { calls: 0 };
    const layer = subjectExtractorBearer(() =>
      Effect.sync(() => {
        state.calls += 1;
        return state.calls === 1 ? alice : afterConnect;
      }),
    );
    return { state, layer };
  };

  /** Waits real time: the response body's bridge is not on `TestClock`. */
  const wallMillis = (millis: number) =>
    Effect.promise(() => new Promise<void>((resolve) => setTimeout(resolve, millis)));

  const connect = (
    route: ReturnType<typeof decisionStreamRoute>,
    layer: Layer.Layer<SubjectExtractor>,
  ) => {
    const { handler } = HttpRouter.toWebHandler(stack(route, layer, EvaluationServicesTest));
    return Effect.promise(() =>
      handler(new Request("http://localhost/__decisions", { headers: bearer(ALICE) })),
    );
  };

  const readerOf = (response: Response) => {
    const body = response.body;
    if (body === null) throw new Error("no body");
    const reader = body.getReader();
    const decoder = new TextDecoder();
    const state = { text: "" };
    const readUntil = (marker: string) =>
      Effect.gen(function* () {
        while (!state.text.includes(marker)) {
          const chunk = yield* Effect.promise(() => reader.read());
          if (chunk.done) break;
          state.text += decoder.decode(chunk.value);
        }
      });
    return { state, readUntil, cancel: Effect.promise(() => reader.cancel()) };
  };

  it("the default interval is one minute", () => {
    assert.strictEqual(DEFAULT_REAUTH_INTERVAL, "1 minute");
  });

  it.effect("beh-reauth: with no reauth option, a revoked subject's stream ends at the recheck", () =>
    Effect.gen(function* () {
      const log = yield* makeDecisionLog({ environment: "Server" });
      const { state, layer } = countingExtractor(bob);
      const response = yield* connect(decisionStreamRoute(readPermission, readPolicy, log), layer);
      assert.strictEqual(response.status, 200);
      // The body ends, and with no frame of its own: nothing but the prelude can be in it
      // (inv-refused-terminal).
      const text = yield* Effect.promise(async () => {
        try {
          return await response.text();
        } catch {
          return "";
        }
      });
      assert.notInclude(text, "event: refused");
      assert.isAtLeast(state.calls, 2);
    }));

  it.effect("beh-reauth: reauth \"off\" builds the bare feed, and a revoked subject's stream stays open", () =>
    Effect.gen(function* () {
      const log = yield* makeDecisionLog({ environment: "Server" });
      const { state, layer } = countingExtractor(bob);
      const response = yield* connect(decisionStreamRoute(readPermission, readPolicy, log, { reauth: "off" }), layer);
      const read = readerOf(response);
      yield* read.readUntil("event: synced");
      yield* log.ingest(
        new ObligationRecord({ evaluationId: "after-off", at: 1, outcome: "Discharged", obligationIds: ["o"] }),
      );
      yield* read.readUntil('"evaluationId":"after-off"');
      yield* read.cancel;
      assert.include(read.state.text, '"evaluationId":"after-off"');
      // Only the connect-time extraction ran: no recheck was built.
      assert.strictEqual(state.calls, 1);
    }));

  it.effect("beh-reauth: an interval names the recheck's period, and a cancelled body stops it", () =>
    Effect.gen(function* () {
      const log = yield* makeDecisionLog({ environment: "Server" });
      const { state, layer } = countingExtractor(alice);
      const route = decisionStreamRoute(readPermission, readPolicy, log, { reauth: { interval: "20 millis" } });
      const read = readerOf(yield* connect(route, layer));
      yield* read.readUntil("event: synced");
      yield* wallMillis(150);
      // Connect, the immediate recheck, and several on the interval.
      assert.isAtLeast(state.calls, 3);
      yield* read.cancel;
      yield* wallMillis(50);
      const settled = state.calls;
      yield* wallMillis(150);
      assert.strictEqual(state.calls, settled);
    }));

  it("an \"off\" reauth builds a route, and an explicit non-positive interval still throws", () => {
    assert.doesNotThrow(() => decisionStreamRoute(readPermission, readPolicy, emptyReader, { reauth: "off" }));
    assert.throws(
      () => decisionStreamRoute(readPermission, readPolicy, emptyReader, { reauth: { interval: 0 } }),
      "decisionStreamRoute: reauth.interval must be a positive duration, got 0ms.",
    );
  });
});

/**
 * One record's frame: what core's encoder and the route's SSE writer make of it,
 * read through `sseOf` without a transport, and its refusal through `recordData`
 * directly — a refusal is a property of one record, not of a connection.
 */
describe("one record's frame", () => {
  /** `recordData` over one record, with every refusal it reports. */
  const dataOrRefusal = (record: StoredRecord) =>
    Effect.gen(function* () {
      const refused: Array<SinkRecordNotEncodable> = [];
      const data = yield* recordData({ onRefused: (refusal) => void refused.push(refusal) })(record);
      return { data, refused };
    });

  it.effect("encodes a Decision record with a JSON-safe resource", () =>
    Effect.gen(function* () {
      const text = (yield* frameOf("message", stored(decisionRecord("good", { a: 1 })))) ?? "";
      assert.include(text, '"evaluationId":"good"');
      assert.include(text, '{"environment":"Server","record":{');
      assert.match(text, /^id: 1\.1\ndata: .*\n\n$/);
    }));

  it.effect("a backlog frame names its event; a live frame leaves it to SSE's default", () =>
    Effect.gen(function* () {
      const record = stored(decisionRecord("named"));
      const backlog = (yield* frameOf("backlog", record)) ?? "";
      const live = (yield* frameOf("message", record)) ?? "";
      assert.match(backlog, /^id: 1\.1\nevent: backlog\ndata: /);
      assert.strictEqual(eventOf(live), "message");
      assert.notInclude(live, "event:");
      assert.strictEqual(dataOf(backlog), dataOf(live));
    }));

  it.effect("frames through the platform's own SSE encoder (Sse.encoder.write), not a hand-built template", () =>
    Effect.gen(function* () {
      // H6 / ADR-QD-072: the `data: ${json}\n\n` template string is gone. The
      // route's writer builds an `Sse.Event` and hands it to `Sse.encoder.write` —
      // the same function `HttpApiBuilder`'s own SSE stream encoder calls
      // internally. Proven by construction: the frame is *exactly* what calling
      // the real encoder on the equivalent event produces.
      const record = stored(decisionRecord("matches-real-encoder", { a: 1 }));
      const expected = Sse.encoder.write({
        _tag: "Event",
        event: "message",
        id: "1.1",
        data: Result.match(encodeStoredRecordString(record), {
          onSuccess: (data) => data,
          onFailure: () => assert.fail("refused"),
        }),
      });
      assert.strictEqual(yield* frameOf("message", record), expected);
    }));

  it.effect("drops a Decision record whose resource is not JSON-safe, rather than throwing", () =>
    Effect.gen(function* () {
      const circular: Record<string, unknown> = { a: 1 };
      circular.self = circular;
      const { data, refused } = yield* dataOrRefusal(stored(decisionRecord("bad", circular)));
      assert.isTrue(Option.isNone(data));
      assert.strictEqual(refused.length, 1);
      assert.strictEqual(refused[0]?._tag, "SinkRecordNotEncodable");
      assert.strictEqual(refused[0]?.refusal._tag, "Circular");
      // And the stream carries on without it: only `synced` is left.
      assert.isUndefined(
        yield* frameOf("message", stored(decisionRecord("bad", circular)), { onRefused: () => undefined }),
      );
    }));

  it.effect("encodes a Decision record with no resource at all", () =>
    Effect.gen(function* () {
      const { data, refused } = yield* dataOrRefusal(stored(decisionRecord("no-resource")));
      assert.isTrue(Option.isSome(data));
      assert.strictEqual(refused.length, 0);
    }));

  it.effect(
    "drops a Decision record whose POLICY carries a JSON-unsafe HasCustom.params, " +
      "even when the resource itself is safe",
    () =>
      Effect.gen(function* () {
        // The defect three separate audit tickets (148, 154, 159) found: the old
        // guard checked only `record.resource`, but the frame's stringify also
        // serialized the raw `policy` — and `HasCustom.params` is
        // `Schema.Unknown`, so a circular value there threw the same raw
        // `TypeError` out of `Stream.filterMap` a bad resource used to, killing
        // the shared feed for every subscriber. The frame's data is one
        // `encodeStoredRecordString` call, whose walk covers the whole record.
        const circular: Record<string, unknown> = { a: 1 };
        circular.self = circular;
        const record = new DecisionRecord({
          evaluationId: "bad-policy",
          at: 1_000,
          subjectId: makeSubjectId("alice"),
          policy: hasCustom("weird-check", circular),
          resource: { a: 1 }, // JSON-safe on its own — the old guard would have passed this through
          outcome: new Decided({
            decision: new Allow({
              evaluationId: "bad-policy",
              subjectId: makeSubjectId("alice"),
              durationMillis: 1,
              trace: allowTrace,
            }),
          }),
        });

        const { data, refused } = yield* dataOrRefusal(stored(record));
        assert.isTrue(Option.isNone(data));
        assert.strictEqual(refused[0]?.refusal._tag, "Circular");
      }),
  );

  it.effect("encodes a non-Decision SinkRecord (Obligations)", () =>
    Effect.gen(function* () {
      const obligations = new ObligationRecord({
        evaluationId: "obl-1",
        at: 1_000,
        outcome: "Discharged",
        obligationIds: ["o1"],
      });
      const { data } = yield* dataOrRefusal(stored(obligations, "Edge"));
      assert.isTrue(Option.isSome(data));
    }));
});

/**
 * One record can never end the stream (ARCH-09 T1). A record the codec cannot
 * encode must drop only its own frame: every subscriber reads the same log, so
 * a throw inside the frame filter would end every open `/__decisions`
 * connection at once.
 */
describe("one record cannot end the feed", () => {
  /** A log holding `good-1`, `poisoned`, `good-2`, recorded through its sink. */
  const logWith = (poisoned: DecisionRecord) =>
    Effect.gen(function* () {
      const log = yield* makeDecisionLog({ environment: "Server" });
      yield* Effect.gen(function* () {
        const sink = yield* DecisionSink;
        yield* sink.record(decisionRecord("good-1"));
        yield* sink.record(poisoned);
        yield* sink.record(decisionRecord("good-2"));
      }).pipe(Effect.provide(log.layer));
      return log;
    });

  const twoSubscribersSee = (poisoned: DecisionRecord) =>
    Effect.gen(function* () {
      const log = yield* logWith(poisoned);
      const subscriber = Effect.scoped(
        Effect.flatMap(log.readEntries(), (read) =>
          Stream.runCollect(Stream.take(sseOf({ backlog: read.backlog, live: Stream.empty }), 3))),
      );
      return yield* Effect.all([Effect.exit(subscriber), Effect.exit(subscriber)], { concurrency: 2 });
    });

  it.effect(
    "a Failed record whose cause is an HTTP-client error with a reference cycle does not end the feed: " +
      "both subscribers receive the next record",
    () =>
      Effect.gen(function* () {
        const exits = yield* twoSubscribersSee(failedWithCause(httpClientError()));
        for (const exit of exits) {
          assert.strictEqual(exit._tag, "Success");
          if (exit._tag !== "Success") continue;
          assert.strictEqual(exit.value.length, 3);
          assert.include(exit.value[0] ?? "", '"evaluationId":"good-1"');
          // The cause crosses through `Schema.Defect()`, cycle dropped: the
          // outage record is framed, not refused, and nothing after it is lost.
          assert.include(
            exit.value[1] ?? "",
            '"cause":{"name":"Error","message":"Request failed with status code 503"}',
          );
          assert.include(exit.value[2] ?? "", '"evaluationId":"good-2"');
        }
      }),
  );

  it.effect("a BigInt cause does not end the feed", () =>
    Effect.gen(function* () {
      const exits = yield* twoSubscribersSee(failedWithCause(10n));
      for (const exit of exits) {
        assert.strictEqual(exit._tag, "Success");
        if (exit._tag !== "Success") continue;
        assert.strictEqual(exit.value.length, 3);
        assert.include(exit.value[1] ?? "", '"cause":"10n"');
        assert.include(exit.value[2] ?? "", '"evaluationId":"good-2"');
      }
    }));

  it.effect("an Error cause reaches the frame as {name, message} — the same bytes forwarding sends", () =>
    Effect.gen(function* () {
      const record = failedWithCause(new Error("db down"), "error-cause");
      const sent: Array<unknown> = [];
      yield* Effect.gen(function* () {
        const sink = yield* DecisionSink;
        yield* sink.record(record);
      }).pipe(
        Effect.provide(
          decisionSinkForwarding({
            send: (encoded) =>
              Effect.sync(() => {
                sent.push(encoded);
              }),
          }),
        ),
      );
      assert.strictEqual(sent.length, 1);

      const framed = yield* frameOf("message", stored(record));
      const expected = Sse.encoder.write({
        _tag: "Event",
        event: "message",
        id: "1.1",
        data: JSON.stringify({ environment: "Server", record: sent[0] }),
      });
      assert.strictEqual(framed, expected);
      assert.include(expected, '"cause":{"name":"Error","message":"db down"}');
    }));

  /** The route's own body stream, read by two subscribers of one log. */
  const twoRouteSubscribersSee = (poisoned: DecisionRecord, onRefused?: (refusal: SinkRecordNotEncodable) => void) =>
    Effect.gen(function* () {
      const log = yield* logWith(poisoned);
      const subscriber = Effect.scoped(
        Effect.flatMap(log.readEntries(), (read) =>
          Stream.runCollect(
            Stream.take(sseOf(read, onRefused === undefined ? undefined : { onRefused }), 3),
          )),
      );
      return yield* Effect.all([Effect.exit(subscriber), Effect.exit(subscriber)], { concurrency: 2 });
    });

  it.effect("through the route's own stream, a cyclic or BigInt cause ends no subscriber", () =>
    Effect.gen(function* () {
      for (const cause of [httpClientError(), 10n]) {
        const exits = yield* twoRouteSubscribersSee(failedWithCause(cause), () => undefined);
        for (const exit of exits) {
          assert.strictEqual(exit._tag, "Success");
          if (exit._tag === "Success") assert.include(exit.value[2] ?? "", '"evaluationId":"good-2"');
        }
      }
    }));

  it.effect("a refused record calls onRefused once and the subscriber still receives the next record", () =>
    Effect.gen(function* () {
      const cyclic: Record<string, unknown> = { id: "doc-1" };
      cyclic.self = cyclic;
      const refused: Array<SinkRecordNotEncodable> = [];
      const log = yield* makeDecisionLog({ environment: "Server" });
      yield* Effect.gen(function* () {
        const sink = yield* DecisionSink;
        yield* sink.record(decisionRecord("before"));
        yield* sink.record(decisionRecord("refused", cyclic));
        yield* sink.record(decisionRecord("after"));
      }).pipe(Effect.provide(log.layer));

      const frames = yield* Effect.scoped(
        Effect.flatMap(log.readEntries(), (read) =>
          Stream.runCollect(
            Stream.take(sseOf(read, { onRefused: (refusal) => void refused.push(refusal) }), 3),
          )),
      );
      assert.strictEqual(frames.length, 3);
      assert.include(frames[1] ?? "", '"evaluationId":"after"');
      // The count is the backlog frames actually sent, after the refusal.
      assert.strictEqual(frames[2], syncedText(2));
      assert.strictEqual(refused.length, 1);
      assert.strictEqual(refused[0]?.evaluationId, "refused");
      assert.strictEqual(refused[0]?.refusal._tag, "Circular");
    }));

  it.effect("a throwing onRefused is reported and the next record is still framed", () =>
    Effect.gen(function* () {
      const { lines: logs, layer: logger } = collectingLogger();
      const log = yield* makeDecisionLog({ environment: "Server" });
      yield* Effect.gen(function* () {
        const sink = yield* DecisionSink;
        yield* sink.record(decisionRecord("refused", { tags: new Set(["finance"]) }));
        yield* sink.record(decisionRecord("after"));
      }).pipe(Effect.provide(log.layer));

      const frames = yield* Effect.scoped(
        Effect.flatMap(log.readEntries(), (read) =>
          Stream.runCollect(
            Stream.take(
              sseOf(read, {
                onRefused: () => {
                  throw new Error("hook bug");
                },
              }),
              2,
            ),
          )),
      ).pipe(
        Effect.provide(
          logger,
        ),
      );
      assert.strictEqual(frames.length, 2);
      assert.include(frames[0] ?? "", '"evaluationId":"after"');
      assert.strictEqual(frames[1], syncedText(1));
      assert.strictEqual(logs.length, 1);
      assert.include(String(logs[0]?.message), "hook threw");
      assert.strictEqual(logs[0]?.annotations["qadi.refusal"], "Opaque");
      assert.strictEqual(logs[0]?.annotations["evaluationId"], "refused");
    }));

  it.effect("with no onRefused, the refusal is logged with its reason and path", () =>
    Effect.gen(function* () {
      const { lines: logs, layer: logger } = collectingLogger();
      const log = yield* makeDecisionLog({ environment: "Server" });
      yield* Effect.gen(function* () {
        const sink = yield* DecisionSink;
        yield* sink.record(decisionRecord("refused", { tags: new Set(["finance"]) }));
        yield* sink.record(decisionRecord("after"));
      }).pipe(Effect.provide(log.layer));

      const frames = yield* Effect.scoped(
        Effect.flatMap(log.readEntries(), (read) => Stream.runCollect(Stream.take(sseOf(read), 1))),
      ).pipe(
        Effect.provide(
          logger,
        ),
      );
      assert.include(frames[0] ?? "", '"evaluationId":"after"');
      assert.strictEqual(logs.length, 1);
      assert.include(String(logs[0]?.message), "could not be framed");
      assert.strictEqual(logs[0]?.annotations["qadi.refusal"], "Opaque");
      assert.strictEqual(logs[0]?.annotations["qadi.path"], "resource.tags");
      assert.strictEqual(logs[0]?.annotations["evaluationId"], "refused");
    }));

  it.effect("a refusal with no path (EncodeFailed) is logged with an empty path", () =>
    Effect.gen(function* () {
      const { lines: logs, layer: logger } = collectingLogger();
      const log = yield* makeDecisionLog({ environment: "Server" });
      // A getter that throws while the codec inspects the resource: the refusal
      // is `EncodeFailed`, which carries a message and no path.
      const hostile = {
        get boom(): unknown {
          throw new Error("getter exploded");
        },
      };
      yield* Effect.gen(function* () {
        const sink = yield* DecisionSink;
        yield* sink.record(decisionRecord("refused", { nested: hostile }));
        yield* sink.record(decisionRecord("after"));
      }).pipe(Effect.provide(log.layer));

      const frames = yield* Effect.scoped(
        Effect.flatMap(log.readEntries(), (read) => Stream.runCollect(Stream.take(sseOf(read), 1))),
      ).pipe(
        Effect.provide(
          logger,
        ),
      );
      assert.include(frames[0] ?? "", '"evaluationId":"after"');
      assert.strictEqual(logs.length, 1);
      assert.strictEqual(logs[0]?.annotations["qadi.refusal"], "EncodeFailed");
      assert.strictEqual(logs[0]?.annotations["qadi.path"], "");
    }));
});

/**
 * Each frame is written as wire version 1 (ADR-QD-096, ADR-QD-214, ADR-QD-238); `packages/core/test/fixtures/sinkWireV1.ts` holds the same bytes as `V1_OBLIGATIONS`. The obligation
 * record's bytes are short enough to pin whole.
 */
describe("a frame is written as wire version 1", () => {
  const record = new ObligationRecord({ evaluationId: "g", at: 1, outcome: "Discharged", obligationIds: ["audit.log"] });
  const OBLIGATIONS_V1 = '{"_tag":"Obligations","version":1,"evaluationId":"g","at":1,"outcome":"Discharged","obligationIds":["audit.log"]}';

  it.effect("a frame's data is the record's version-1 bytes in the envelope", () =>
    Effect.gen(function* () {
      const cursor = { epoch: 1_700, seq: 4 };
      const framed = Array.from(
        yield* Stream.runCollect(
          sseOf({ backlog: [], live: Stream.make({ cursor, record: stored(record, "Edge") }) }),
        ),
      );
      assert.deepStrictEqual(framed, [
        `event: synced\ndata: {"backlog":0}\n\n`,
        `id: 1700.4\ndata: {"environment":"Edge","record":${OBLIGATIONS_V1}}\n\n`,
      ]);
    }));
});

/**
 * What a reader receives, in order (ADR-QD-097): the backlog as `backlog`
 * frames, one `synced`, then live `message` frames — each an envelope naming
 * its producer. Read through `sseOf` over a real log's `read`, which
 * is exactly the route's body; the last case reads the route's own response.
 */
describe("the backlog travels on the stream", () => {
  const obligations = (evaluationId: string, at = 1) =>
    new ObligationRecord({ evaluationId, at, outcome: "Discharged", obligationIds: ["o"] });

  /** Every frame of one read: `count` of them, all already available. */
  const framesOf = (log: DecisionLogReader, count: number, after?: Effect.Effect<void>) =>
    Effect.scoped(
      Effect.gen(function* () {
        const read = yield* log.readEntries();
        if (after !== undefined) yield* after;
        return Array.from(yield* Stream.runCollect(Stream.take(sseOf(read), count)));
      }),
    );

  const environmentOf = (framed: string) =>
    Result.match(decodeStoredRecordString(dataOf(framed)), {
      onSuccess: (record) => `${record.record.evaluationId}@${record.environment}`,
      onFailure: (error) => `refused:${error.refusal._tag}`,
    });

  it.effect("a reader receives the backlog, then synced, then live frames", () =>
    Effect.gen(function* () {
      const log = yield* makeDecisionLog({ environment: "Server" });
      yield* log.ingest(obligations("b", 2));
      yield* log.ingest(obligations("a", 1));

      const frames = yield* framesOf(log, 4, log.ingest(obligations("live", 3)));

      assert.deepStrictEqual(frames.map(eventOf), ["backlog", "backlog", "synced", "message"]);
      // The backlog is in cursor (arrival) order, not `storedRecordOrder`: cursor
      // order is the wire's, so the last id a reader saw is its highest position and
      // `Last-Event-ID` resumes exactly. `storedRecordOrder` is the reader's, for
      // presentation.
      assert.deepStrictEqual(
        [frames[0], frames[1], frames[3]].map((f) => environmentOf(f ?? "")),
        ["b@Server", "a@Server", "live@Server"],
      );
      const seqOf = (framed: string) => framed.split("\n").find((line) => line.startsWith("id: "))?.split(".")[1];
      assert.deepStrictEqual([frames[0], frames[1]].map((f) => seqOf(f ?? "")), ["1", "2"]);
      const synced = Schema.decodeUnknownSync(Schema.fromJsonString(DecisionStreamSynced))(dataOf(frames[2] ?? ""));
      assert.deepStrictEqual(synced, { backlog: 2 });
    }));

  it.effect("an empty log still sends synced with backlog: 0", () =>
    Effect.gen(function* () {
      const log = yield* makeDecisionLog({ environment: "Server" });
      const frames = yield* framesOf(log, 1);
      assert.deepStrictEqual(frames, [syncedText(0)]);
      assert.strictEqual(dataOf(frames[0] ?? ""), '{"backlog":0}');
    }));

  it.effect("a record made while the prelude is being sent arrives once, live", () =>
    Effect.gen(function* () {
      const log = yield* makeDecisionLog({ environment: "Server" });
      yield* log.ingest(obligations("old"));
      // Made after `read` subscribed and took its snapshot, before any frame
      // was pulled: not in the prelude, so exactly once, live.
      const frames = yield* framesOf(log, 3, log.ingest(obligations("during")));
      assert.deepStrictEqual(frames.map(eventOf), ["backlog", "synced", "message"]);
      assert.deepStrictEqual([frames[0], frames[2]].map((f) => environmentOf(f ?? "")), ["old@Server", "during@Server"]);
    }));

  it.effect("an ingested Edge record is framed with environment: \"Edge\" (C10)", () =>
    Effect.gen(function* () {
      const log = yield* makeDecisionLog({ environment: "Server" });
      const frames = yield* framesOf(log, 2, log.ingest(obligations("edge-1"), "Edge"));
      assert.include(dataOf(frames[1] ?? ""), '"environment":"Edge"');
      assert.strictEqual(environmentOf(frames[1] ?? ""), "edge-1@Edge");
    }));

  it.effect("through the route: a permitted caller's response starts with the prelude", () =>
    Effect.gen(function* () {
      const { log, layer } = yield* appLayer;
      yield* log.ingest(obligations("past"), "Edge");
      const { handler } = HttpRouter.toWebHandler(layer);

      const response = yield* Effect.promise(() =>
        handler(new Request("http://localhost/__decisions", { headers: bearer(ALICE) })),
      );
      const body = response.body;
      assert.isNotNull(body);
      if (body === null) return;
      const reader = body.getReader();
      const decoder = new TextDecoder();
      let text = "";
      // Read until the `synced` frame has arrived — bounded: the prelude is
      // finite and already available, so this never waits on a live record.
      while (!text.includes("event: synced")) {
        const chunk = yield* Effect.promise(() => reader.read());
        if (chunk.done) break;
        text += decoder.decode(chunk.value);
      }
      yield* Effect.promise(() => reader.cancel());

      const frames = text.split("\n\n").filter((f) => f.length > 0);
      assert.deepStrictEqual(frames.map(eventOf), ["backlog", "synced"]);
      assert.strictEqual(environmentOf(frames[0] ?? ""), "past@Edge");
    }));
});

/**
 * Resume on reconnect (ARCH-11): every record frame carries its cursor as
 * its SSE `id`, and a reconnect that sends one back as `Last-Event-ID` is sent
 * only what it missed. Read through the route's own response, since the header
 * is the route's input.
 */
describe("resume with Last-Event-ID", () => {
  const obligations = (evaluationId: string, at = 1) =>
    new ObligationRecord({ evaluationId, at, outcome: "Discharged", obligationIds: ["o"] });

  /**
   * The route's response for one connection, read until `enough` holds of the
   * complete frames received so far; then the connection is dropped.
   */
  const framesUntil = (
    handler: (request: Request) => Promise<Response>,
    enough: (frames: ReadonlyArray<string>) => boolean,
    lastEventId?: string,
  ) =>
    Effect.gen(function* () {
      const response = yield* Effect.promise(() =>
        handler(
          new Request("http://localhost/__decisions", {
            headers: lastEventId === undefined ? bearer(ALICE) : { ...bearer(ALICE), "last-event-id": lastEventId },
          }),
        ),
      );
      const body = response.body;
      if (body === null) return assert.fail("no body");
      const reader = body.getReader();
      const decoder = new TextDecoder();
      let text = "";
      // Only frames whose blank line has arrived: the piece after the last one is partial.
      const complete = () => text.split("\n\n").slice(0, -1);
      while (!enough(complete())) {
        const chunk = yield* Effect.promise(() => reader.read());
        if (chunk.done) break;
        text += decoder.decode(chunk.value);
      }
      yield* Effect.promise(() => reader.cancel());
      return complete();
    });

  /** The route's response for one connection, read up to and including `synced`. */
  const prelude = (handler: (request: Request) => Promise<Response>, lastEventId?: string) =>
    framesUntil(handler, (frames) => frames.some((f) => eventOf(f) === "synced"), lastEventId);

  /** The first `k` backlog frames of one connection, which is then dropped mid-prelude. */
  const firstBacklogFrames = (handler: (request: Request) => Promise<Response>, k: number, lastEventId?: string) =>
    Effect.map(
      framesUntil(handler, (frames) => frames.filter((f) => eventOf(f) === "backlog").length >= k, lastEventId),
      (frames) => frames.filter((f) => eventOf(f) === "backlog").slice(0, k),
    );

  const evaluationIdOf = (framed: string): string | undefined =>
    Result.getOrUndefined(Result.map(decodeStoredRecordString(dataOf(framed)), (r) => r.record.evaluationId));

  const idOf = (framed: string): string | undefined =>
    framed.split("\n").find((line) => line.startsWith("id: "))?.slice(4);

  it.effect("every backlog frame carries its cursor as its id; synced carries none", () =>
    Effect.gen(function* () {
      yield* TestClock.setTime(1_700);
      const { log, layer } = yield* appLayer;
      yield* log.ingest(obligations("a"));
      yield* log.ingest(obligations("b"));
      const frames = yield* prelude(HttpRouter.toWebHandler(layer).handler);

      assert.deepStrictEqual(frames.map(idOf), ["1700.1", "1700.2", undefined]);
    }));

  it.effect("a reconnect with Last-Event-ID receives only missed records, then synced", () =>
    Effect.gen(function* () {
      const { log, layer } = yield* appLayer;
      const { handler } = HttpRouter.toWebHandler(layer);
      yield* log.ingest(obligations("seen"));
      const first = yield* prelude(handler);
      const lastSeen = idOf(first[0] ?? "");
      assert.isDefined(lastSeen);

      // The connection drops; two records are made while it is down.
      yield* log.ingest(obligations("missed-1"));
      yield* log.ingest(obligations("missed-2"));
      const resumed = yield* prelude(handler, lastSeen);

      assert.deepStrictEqual(resumed.map(eventOf), ["backlog", "backlog", "synced"]);
      assert.deepStrictEqual(
        resumed.slice(0, 2).map((f) => Result.getOrUndefined(Result.map(decodeStoredRecordString(dataOf(f)), (r) => r.record.evaluationId))),
        ["missed-1", "missed-2"],
      );
      assert.strictEqual(dataOf(resumed[2] ?? ""), '{"backlog":2}');
    }));

  it.effect("a Last-Event-ID that is not this log's cursor gets the full backlog", () =>
    Effect.gen(function* () {
      const { log, layer } = yield* appLayer;
      const { handler } = HttpRouter.toWebHandler(layer);
      yield* log.ingest(obligations("a"));
      yield* log.ingest(obligations("b"));

      for (const header of ["not-a-cursor", "1.1.1", "999.1"]) {
        const frames = yield* prelude(handler, header);
        assert.deepStrictEqual(frames.map(eventOf), ["backlog", "backlog", "synced"], header);
      }
    }));

  /**
   * A frame's id is a resume position and `Last-Event-ID` resumes after it, so the
   * ids a reader sees must rise along the connection. Records whose `at` order is
   * the reverse of their arrival order (overlapping evaluations, an `Edge` ingest)
   * are the case `storedRecordOrder` on the wire got wrong (ARCH-60).
   */
  describe("a reconnect loses nothing", () => {
    /** Four records ingested with `at` = 4, 3, 2, 1: arrival order is the reverse of `at` order. */
    const reversed = (log: DecisionLog) =>
      Effect.forEach(["r1", "r2", "r3", "r4"], (id, index) => log.ingest(obligations(id, 4 - index)), {
        discard: true,
      });

    it.effect("a reconnect during the backlog loses no retained record", () =>
      Effect.gen(function* () {
        const { log, layer } = yield* appLayer;
        const { handler } = HttpRouter.toWebHandler(layer);
        yield* reversed(log);

        for (const k of [1, 2, 3, 4]) {
          const kept = yield* firstBacklogFrames(handler, k);
          const lastSeen = idOf(kept[k - 1] ?? "");
          assert.isDefined(lastSeen, `cut after ${k}`);
          const resumed = yield* prelude(handler, lastSeen);
          const received = [...kept, ...resumed.filter((f) => eventOf(f) === "backlog")].map(evaluationIdOf);
          assert.deepStrictEqual(received.toSorted(), ["r1", "r2", "r3", "r4"], `cut after ${k}`);
        }
      }));

    it.effect("a reconnect after the backlog re-sends nothing the reader has", () =>
      Effect.gen(function* () {
        const { log, layer } = yield* appLayer;
        const { handler } = HttpRouter.toWebHandler(layer);
        yield* reversed(log);

        const first = yield* prelude(handler);
        const backlog = first.filter((f) => eventOf(f) === "backlog");
        assert.strictEqual(backlog.length, 4);
        const resumed = yield* prelude(handler, idOf(backlog[backlog.length - 1] ?? ""));

        assert.deepStrictEqual(resumed.map(eventOf), ["synced"]);
        assert.strictEqual(dataOf(resumed[0] ?? ""), '{"backlog":0}');
      }));
  });
});

