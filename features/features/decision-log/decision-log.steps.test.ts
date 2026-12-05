/**
 * Steps for `decision-log.feature`.
 *
 * End to end through the public interface of three packages: a `@qadi/core`
 * decision log, `@qadi/http`'s devtools routes serving it through a real
 * `HttpRouter` web handler, and `@qadi/devtools`' `sourceFromStream`
 * fetching it through an `HttpClient` whose `execute` calls that handler, so
 * the request's headers and `Last-Event-ID` reach the route and its response
 * is read by the source's own SSE parser. The diagnostics scenarios serve the
 * host's reading from `makeDiagnosticsRead` on the same routes and decode the
 * body with `decodeDiagnostics`. The reader's url and the routes'
 * prefix both come from `devtoolsPath`, so a reader that asks anywhere else
 * gets the router's 404. The route runs with its default reauthorization. Nothing between the log and the reader is faked,
 * so "the reader over SSE sees what a reader in the process sees" is the
 * differential ARCH-11 asks for: the same log read in the process and over the
 * wire must hold the same records.
 *
 * A dedicated `Context.Service` World, scoped to this Feature only — the same
 * reasoning as `merged-sources.steps.test.ts`. The reader's scope lives in the
 * World across steps and is closed in `After`, which closes the connection.
 */
import { describeFeature, loadFeature } from "@effect-cucumber/vitest";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as Layer from "effect/Layer";
import * as Ref from "effect/Ref";
import * as Random from "effect/Random";
import * as Result from "effect/Result";
import type * as Schema from "effect/Schema";
import * as Scope from "effect/Scope";
import * as Stream from "effect/Stream";
import * as Sse from "effect/encoding/Sse";
import * as HttpClient from "effect/http/HttpClient";
import * as HttpClientResponse from "effect/http/HttpClientResponse";
import * as HttpRouter from "effect/http/HttpRouter";
import * as HttpServer from "effect/http/HttpServer";
import {
  currentSubjectLayer,
  EvaluationServicesNone,
  evaluate,
  hasPermission,
  makeDecisionLog,
  makeSubject,
  ObligationRecord,
  permission,
  permissionKey,
} from "@qadi/core";
import type { AuthSubject, DecisionLog, StoredRecord } from "@qadi/core";
import { decodeDiagnostics, makeDiagnosticsRead, sourceFromStream } from "@qadi/devtools";
import type { SourceRead } from "@qadi/devtools";
import { devtoolsPath, devtoolsRoutes, PermissionRegistryLive, subjectExtractorBearer } from "@qadi/http";

const feature = await loadFeature(fileURLToPath(new URL("./decision-log.feature", import.meta.url)));

const readDevtools = permission("devtools", "read");
const canReadDevtools = hasPermission(readDevtools);
const reader = makeSubject({ id: "reader", permissions: [permissionKey(readDevtools)] });
const stranger = makeSubject({ id: "stranger", permissions: [] });
const asked = permission("doc", "read");
const author = makeSubject({ id: "author", permissions: [permissionKey(asked)] });

/**
 * The devtools routes over `log`, mounted under `prefix`, as a web handler a `fetch`-shaped caller
 * can drive: the real router, so a request at any other path is its 404.
 */
const serve = (
  log: DecisionLog,
  prefix?: `/${string}`,
  diagnostics?: Effect.Effect<Schema.Json>,
  who: AuthSubject = reader,
) => {
  const route = devtoolsRoutes(readDevtools, canReadDevtools, log, {
    prefix,
    ...(diagnostics === undefined ? {} : { diagnostics }),
  });
  const withRegistry = route.pipe(Layer.provideMerge(PermissionRegistryLive));
  const withSubjects = withRegistry.pipe(
    Layer.provideMerge(subjectExtractorBearer((): Effect.Effect<AuthSubject> => Effect.succeed(who))),
  );
  const withServices = withSubjects.pipe(Layer.provideMerge(EvaluationServicesNone));
  return HttpRouter.toWebHandler(withServices.pipe(Layer.provideMerge(HttpServer.layerServices))).handler;
};

/** The bearer the reader sends: the route's `subjectExtractorBearer` accepts any and answers `reader`. */
const READER_HEADERS = Effect.succeed({ authorization: "Bearer reader" });

/**
 * `response` cut after its `frames`th `backlog` event, as a connection that drops mid-prelude: the
 * events up to there are re-rendered with the platform's SSE encoder and the rest of the bytes are
 * never delivered. Cancelling the source body releases the route's stream.
 */
const cutAfterBacklog = (response: Response, frames: number): Response => {
  const source = response.body;
  if (source === null) return response;
  const bytes = source.getReader();
  const decoder = new TextDecoder();
  const encoder = new TextEncoder();
  let pending: Array<string> = [];
  let backlogSeen = 0;
  const parser = Sse.makeParser((event) => {
    if (event._tag !== "Event" || backlogSeen >= frames) return;
    pending.push(Sse.encoder.write(event));
    if (event.event === "backlog") backlogSeen += 1;
  });
  const body = new ReadableStream<Uint8Array>({
    pull: async (controller) => {
      while (pending.length === 0 && backlogSeen < frames) {
        const chunk = await bytes.read();
        if (chunk.done) break;
        parser.feed(decoder.decode(chunk.value, { stream: true }));
      }
      for (const text of pending) controller.enqueue(encoder.encode(text));
      pending = [];
      if (backlogSeen >= frames) {
        await bytes.cancel();
        controller.close();
      }
    },
    cancel: () => bytes.cancel(),
  });
  return new Response(body, { status: response.status, headers: response.headers });
};

/**
 * An `HttpClient` layer whose `execute` calls `handler` with the request's url and headers and
 * answers its response, so what the source sends (the bearer, `Last-Event-ID`) is what the route
 * reads. With `dropAfterBacklog`, the first connection is cut after that many `backlog` events and
 * the source reconnects after its backoff, sending the last event id it saw.
 */
const routeClient = (handler: (request: Request) => Promise<Response>, dropAfterBacklog?: number) => {
  let attempts = 0;
  return Layer.succeed(
    HttpClient.HttpClient,
    HttpClient.make((request) => {
      attempts += 1;
      const first = attempts === 1;
      return Effect.promise(() => handler(new Request(request.url, { headers: Object.entries(request.headers) }))).pipe(
        Effect.map((response) =>
          HttpClientResponse.fromWeb(
            request,
            first && dropAfterBacklog !== undefined ? cutAfterBacklog(response, dropAfterBacklog) : response,
          )
        ),
      );
    }),
  );
};

/** The source's retry wait is drawn from `Random`; pinning it to zero makes a reconnect immediate. */
const noBackoff = Effect.provideService(Random.Random, { nextIntUnsafe: () => 0, nextDoubleUnsafe: () => 0 });

interface DecisionLogWorldState {
  readonly log: DecisionLog | undefined;
  /** Where the host mounted the devtools routes; absent, at the root. */
  readonly prefix: `/${string}` | undefined;
  readonly scope: Scope.Closeable | undefined;
  readonly sse: SourceRead | undefined;
  readonly seen: ReadonlyArray<StoredRecord>;
  /** The host's diagnostics read, built in the scenario's scope, once the routes serve it. */
  readonly diagnostics: Effect.Effect<Schema.Json> | undefined;
  /** What the diagnostics route answered. */
  readonly answered: { readonly status: number; readonly text: string } | undefined;
}

const initialState: DecisionLogWorldState = {
  log: undefined,
  prefix: undefined,
  scope: undefined,
  sse: undefined,
  seen: [],
  diagnostics: undefined,
  answered: undefined,
};

export interface WorldShape {
  readonly state: Ref.Ref<DecisionLogWorldState>;
}

export class World extends Context.Service<World, WorldShape>()("features/decision-log/World") {
  static readonly layer = Layer.effect(
    this,
    Effect.gen(function* () {
      return World.of({ state: yield* Ref.make(initialState) });
    }),
  );
}

const state = Effect.fn("decision-log.state")(function* () {
  const { state } = yield* World;
  return yield* Ref.get(state);
});

const patch = Effect.fn("decision-log.patch")(function* (next: Partial<DecisionLogWorldState>) {
  const { state } = yield* World;
  yield* Ref.update(state, (s) => ({ ...s, ...next }));
});

const theLog = Effect.fn("decision-log.log")(function* () {
  const { log } = yield* state();
  assert.ok(log !== undefined, "no decision log yet");
  return log;
});

const theRead = Effect.fn("decision-log.read")(function* () {
  const { sse } = yield* state();
  assert.ok(sse !== undefined, "no reader has connected");
  return sse;
});

/** One real evaluation, recorded by the log. */
const decide = (log: DecisionLog) =>
  evaluate(hasPermission(asked)).pipe(
    Effect.provide(Layer.mergeAll(EvaluationServicesNone, currentSubjectLayer(author), log.layer)),
    Effect.orDie,
  );

/** The next `count` live records — all already published, so the take ends. */
const takeLive = Effect.fn("decision-log.takeLive")(function* (count: number) {
  const sse = yield* theRead();
  const got = Array.from(yield* Stream.runCollect(Stream.take(sse.live, count)));
  yield* patch({ seen: [...(yield* state()).seen, ...got] });
  return got;
});

/** A record's identity in a timeline: the slot it would occupy. */
const slot = (stored: StoredRecord) =>
  `${stored.record._tag}|${stored.environment}|${stored.record.evaluationId}|${stored.record.at}`;

describeFeature(feature, World.layer, ({ After, Before, Given, When, Then }) => {
  Before(function* () {
    const { state } = yield* World;
    yield* Ref.set(state, initialState);
  });

  After(function* () {
    const { scope } = yield* state();
    if (scope !== undefined) yield* Scope.close(scope, Exit.void);
  });

  Given("a server decision log holding {int} decision(s)", function* (count: number) {
    const log = yield* makeDecisionLog({ environment: "Server" });
    for (let i = 0; i < count; i += 1) yield* decide(log);
    yield* patch({ log });
  });

  Given("the devtools routes are mounted under {string}", function* (prefix: string) {
    assert.ok(prefix.startsWith("/"), "a prefix starts with a slash");
    yield* patch({ prefix: `/${prefix.slice(1)}` });
  });

  When("a devtools reader connects over SSE", function* () {
    const log = yield* theLog();
    const { prefix } = yield* state();
    const source = sourceFromStream({
      url: `http://localhost${devtoolsPath("decisions", prefix)}`,
      httpClient: routeClient(serve(log, prefix)),
      headers: READER_HEADERS,
    });
    const scope = yield* Scope.make();
    const sse = yield* source.read.pipe(noBackoff, Scope.provide(scope));
    yield* patch({ scope, sse, seen: sse.backlog ?? [] });
  });

  Given("a server decision log holding {int} records whose times run backwards", function* (count: number) {
    const log = yield* makeDecisionLog({ environment: "Server" });
    // Each arrives later and says it was decided earlier: `at` order is the reverse
    // of arrival order, as with overlapping evaluations or an Edge ingest.
    for (let i = 0; i < count; i += 1) {
      yield* log.ingest(
        new ObligationRecord({ evaluationId: `back-${i}`, at: count - i, outcome: "Discharged", obligationIds: [] }),
      );
    }
    yield* patch({ log });
  });

  When(
    "a devtools reader connects over SSE and the connection drops after {int} backlog frame(s)",
    function* (frames: number) {
      const log = yield* theLog();
      const source = sourceFromStream({
        url: `http://localhost${devtoolsPath("decisions")}`,
        httpClient: routeClient(serve(log), frames),
        headers: READER_HEADERS,
      });
      const scope = yield* Scope.make();
      const sse = yield* source.read.pipe(noBackoff, Scope.provide(scope));
      yield* patch({ scope, sse, seen: sse.backlog ?? [] });
    },
  );

  When("the server decides again", function* () {
    yield* decide(yield* theLog());
  });

  When("the log ingests a record from {string}", function* (environment: string) {
    const log = yield* theLog();
    yield* log.ingest(
      new ObligationRecord({ evaluationId: "edge-1", at: 1, outcome: "Discharged", obligationIds: [] }),
      environment,
    );
  });

  Then("its backlog holds {int} records labelled {string}", function* (count: number, environment: string) {
    const { backlog } = yield* theRead();
    // Present, even when empty: this server can answer for its past.
    assert.ok(backlog !== undefined, "the reader has no backlog");
    assert.equal(backlog.length, count);
    assert.ok(backlog.every((record) => record.environment === environment));
  });

  Then("the reader receives {int} live record(s) labelled {string}", function* (count: number, environment: string) {
    const live = yield* takeLive(count);
    assert.equal(live.length, count);
    assert.ok(live.every((record) => record.environment === environment));
  });

  Then("no record reaches the reader twice", function* () {
    const { seen } = yield* state();
    const slots = seen.map(slot);
    assert.equal(new Set(slots).size, slots.length);
  });

  Then("the reader holds each of the {int} records once", function* (count: number) {
    const log = yield* theLog();
    const { backlog } = yield* theRead();
    // A sentinel made now ends the live read: whatever the reconnect sent live
    // arrives before it.
    yield* log.ingest(
      new ObligationRecord({ evaluationId: "sentinel", at: 0, outcome: "Discharged", obligationIds: [] }),
    );
    const sse = yield* theRead();
    const live = Array.from(
      yield* Stream.runCollect(Stream.takeUntil(sse.live, (stored) => stored.record.evaluationId === "sentinel")),
    );
    const held = [...(backlog ?? []), ...live]
      .map((stored) => stored.record.evaluationId)
      .filter((id) => id !== "sentinel")
      .sort();
    assert.deepEqual(held, Array.from({ length: count }, (_, i) => `back-${i}`));
  });

  Given("the devtools routes serve diagnostics", function* () {
    const log = yield* makeDecisionLog({ environment: "Server" });
    const scope = yield* Scope.make();
    const diagnostics = yield* makeDiagnosticsRead({ layer: EvaluationServicesNone }).pipe(Scope.provide(scope));
    yield* patch({ log, scope, diagnostics });
  });

  /** The diagnostics route's answer to a request carrying the bearer, from a reader the extractor names `who`. */
  const fetchDiagnostics = Effect.fn("decision-log.fetchDiagnostics")(function* (who: AuthSubject) {
    const { diagnostics, prefix } = yield* state();
    assert.ok(diagnostics !== undefined, "the routes do not serve diagnostics");
    const handler = serve(yield* theLog(), prefix, diagnostics, who);
    const request = new Request(`http://localhost${devtoolsPath("diagnostics", prefix)}`, {
      headers: { authorization: "Bearer reader" },
    });
    const response = yield* Effect.promise(() => handler(request));
    yield* patch({ answered: { status: response.status, text: yield* Effect.promise(() => response.text()) } });
  });

  When("a permitted reader fetches the diagnostics", function* () {
    yield* fetchDiagnostics(reader);
  });

  When("a reader without the devtools permission fetches the diagnostics", function* () {
    yield* fetchDiagnostics(stranger);
  });

  Then("the body decodes and names the wired ports", function* () {
    const { answered } = yield* state();
    assert.ok(answered !== undefined, "nothing was fetched");
    assert.equal(answered.status, 200);
    const body = decodeDiagnostics(answered.text);
    assert.ok(Result.isSuccess(body), "the body did not decode");
    assert.equal(body.success.wiring._tag, "Read");
    const named: ReadonlyArray<string> = body.success.wiring._tag === "Read" ? body.success.wiring.report.ports.map((row) => row.port) : [];
    for (const port of ["AttributeResolver", "DecisionHistory", "RelationshipResolver", "CustomPredicate", "SignatureHistory"]) {
      assert.ok(named.includes(port), `the report does not name ${port}`);
    }
  });

  Then("the response is {int}", function* (status: number) {
    const { answered } = yield* state();
    assert.ok(answered !== undefined, "nothing was fetched");
    assert.equal(answered.status, status);
  });

  Then("a reader at the unprefixed path gets no stream", function* () {
    const log = yield* theLog();
    const { prefix } = yield* state();
    const handler = serve(log, prefix);
    const request = new Request(`http://localhost${devtoolsPath("decisions")}`, {
      headers: { authorization: "Bearer reader" },
    });
    const response = yield* Effect.promise(() => handler(request));
    assert.equal(response.status, 404);
  });

  Then("the reader over SSE and a reader in the process hold the same records", function* () {
    const log = yield* theLog();
    const { backlog } = yield* theRead();
    const overSse = [...(backlog ?? []), ...(yield* takeLive(1))];
    const inProcess = yield* log.snapshot;
    assert.deepEqual(overSse.map(slot).sort(), inProcess.map(slot).sort());
    // The environment arrived on the wire, not from the reader: one log, two labels.
    assert.deepEqual([...new Set(overSse.map((record) => record.environment))].sort(), ["Edge", "Server"]);
  });
});
