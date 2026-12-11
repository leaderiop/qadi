/**
 * `fetchDiagnostics`: the diagnostics route read from a client (ADR-QD-245, DVPRE-02).
 *
 * Every answer comes from a scripted `HttpClient`, so the whole path from request to reading is the
 * one a deployment runs, and each test also reads back the request the client was given.
 */
import { assert, describe, it } from "@effect/vitest";
import { PermissionRegistryLive, subjectExtractorBearer } from "@qadi/http";
import * as Cause from "effect/Cause";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as Result from "effect/Result";
import * as Stream from "effect/Stream";
import * as SubscriptionRef from "effect/SubscriptionRef";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as HttpClient from "effect/http/HttpClient";
import * as HttpClientError from "effect/http/HttpClientError";
import type * as HttpClientRequest from "effect/http/HttpClientRequest";
import * as HttpClientResponse from "effect/http/HttpClientResponse";
import * as HttpRouter from "effect/http/HttpRouter";
import * as HttpServer from "effect/http/HttpServer";
import { makeDockModel } from "../../src/model/DockModel.ts";
import { DockExplanation } from "../../src/model/Explanation.ts";
import {
  attributeResolverPort,
  currentSubjectLayer,
  CustomPredicateNone,
  DecisionHistoryUnknown,
  DecisionRecord,
  DecisionSink,
  evaluate,
  EvaluationServicesNone,
  evaluationIdSequential,
  gte,
  hasAttribute,
  makeSubject,
  MAX_DECODE_DEPTH,
  NO_REDACTION,
  permission,
  permissionKey,
  PortReply,
  portsLayer,
  RelationshipResolverNever,
  scriptedPort,
} from "@qadi/core";
import { WiringRead } from "../../src/model/Diagnostics.ts";
import { decodeDiagnostics, makeDiagnosticsRead } from "../../src/model/DiagnosticsWire.ts";
import { callsOf, collectPortCalls } from "../../src/model/PortCalls.ts";
import { Deployment, RemoteDiagnostics, fetchDiagnostics, readingOfWire } from "../../src/model/RemoteDiagnostics.ts";
import { devtoolsServer } from "../../src/server/index.ts";
import type { DevtoolsServerOptions } from "../../src/server/index.ts";
import { SourceState, type Source } from "../../src/model/Source.ts";
import { settleTurns } from "../helpers.ts";

const URL_ = "http://devtools.test/__diagnostics";

/** A body that decodes: one wired sink row says `sink`, and the identity is whatever `identity` holds. */
const bodyOf = (sink: boolean, identity: string): string =>
  `{"wiring":{"_tag":"Read","report":{"ports":[{"port":"DecisionSink","required":false,"present":${String(sink)},"consequence":"c"}],"cache":{"present":false}}},"activity":[]${identity}}`;

const IDENTITY = ',"environment":"Server","epoch":7';

/** What a scripted client answers: a status and a body, or a transport failure. */
type Reply = { readonly status: number; readonly body: string } | "transport";

/** A client that answers each request with the next reply, recording every request it was given. */
const scriptedClient = (replies: ReadonlyArray<Reply>) => {
  const requests: Array<HttpClientRequest.HttpClientRequest> = [];
  const client = HttpClient.make((request) => {
    requests.push(request);
    const reply = replies[Math.min(requests.length - 1, replies.length - 1)];
    return reply === undefined || reply === "transport"
      ? Effect.fail(new HttpClientError.HttpClientError({ reason: new HttpClientError.TransportError({ request }) }))
      : Effect.succeed(
          HttpClientResponse.fromWeb(request, new Response(reply.body, { status: reply.status })),
        );
  });
  return { layer: Layer.succeed(HttpClient.HttpClient, client), requests };
};

const read = (replies: ReadonlyArray<Reply>, headers?: Effect.Effect<Record<string, string>>) => {
  const script = scriptedClient(replies);
  return fetchDiagnostics({ url: URL_, httpClient: script.layer, headers }).pipe(
    Effect.map((answer) => ({ answer, requests: script.requests })),
  );
};

describe("fetchDiagnostics reads a served 200 (ADR-QD-245, DVPRE-02)", () => {
  it.effect("a 200 that decodes is Read, naming the log the server serves", () =>
    Effect.gen(function* () {
      const { answer, requests } = yield* read([{ status: 200, body: bodyOf(false, IDENTITY) }]);
      assert.strictEqual(answer._tag, "Read");
      if (answer._tag !== "Read") return;
      assert.deepStrictEqual(answer.reading.log, { environment: "Server", epoch: 7 });
      assert.strictEqual(requests.length, 1);
      assert.strictEqual(requests[0]?.method, "GET");
      assert.strictEqual(requests[0]?.url, URL_);
    }));

  it.effect("the model names a reading taken from that server by the server's own label", () =>
    Effect.gen(function* () {
      const { answer } = yield* read([{ status: 200, body: bodyOf(false, IDENTITY) }]);
      if (answer._tag !== "Read") return assert.fail("expected Read");
      const state = yield* SubscriptionRef.make<SourceState>(SourceState.Connected());
      const source: Source = {
        read: Effect.succeed({
          backlog: [],
          live: Stream.never,
          connections: [{ current: SubscriptionRef.get(state), changes: SubscriptionRef.changes(state) }],
        }),
      };
      const model = yield* makeDockModel();
      model.configure({ source, reading: answer.reading });
      yield* settleTurns;

      assert.deepStrictEqual(
        model.explanation.getSnapshot(),
        DockExplanation.SinkAbsent({ environment: "Server", guards: 0 }),
      );
    }));
});

describe("fetchDiagnostics keeps the host's RequestInit and states the credentials (ADR-QD-245, DVPRE-02)", () => {
  /** The `RequestInit` the client was asked under, from a client that answers a decodable 200. */
  const initOf = (options: { readonly credentials?: RequestCredentials }, host?: globalThis.RequestInit) =>
    Effect.gen(function* () {
      const seen: Array<globalThis.RequestInit | undefined> = [];
      const client = HttpClient.make((request) =>
        Effect.gen(function* () {
          seen.push(Option.getOrUndefined(yield* Effect.serviceOption(FetchHttpClient.RequestInit)));
          return HttpClientResponse.fromWeb(request, new Response(bodyOf(true, ""), { status: 200 }));
        }),
      );
      const call = fetchDiagnostics({ url: URL_, httpClient: Layer.succeed(HttpClient.HttpClient, client), ...options });
      yield* host === undefined ? call : Effect.provideService(call, FetchHttpClient.RequestInit, host);
      return seen[0];
    });

  it.effect("a host RequestInit is kept under cache and redirect, which are the call's", () =>
    Effect.gen(function* () {
      const init = yield* initOf({}, { credentials: "include", mode: "cors", cache: "default", redirect: "follow" });
      assert.deepStrictEqual(init, { credentials: "include", mode: "cors", cache: "no-store", redirect: "manual" });
    }));

  it.effect("the credentials option is the request's, over the host's", () =>
    Effect.gen(function* () {
      assert.deepStrictEqual(yield* initOf({ credentials: "include" }), {
        credentials: "include",
        cache: "no-store",
        redirect: "manual",
      });
      assert.strictEqual((yield* initOf({ credentials: "omit" }, { credentials: "include" }))?.credentials, "omit");
    }));

  it.effect("with no option and no host RequestInit the request states no credentials", () =>
    Effect.gen(function* () {
      assert.deepStrictEqual(yield* initOf({}), { cache: "no-store", redirect: "manual" });
    }));
});

describe("fetchDiagnostics answers every other outcome (ADR-QD-245, DVPRE-02)", () => {
  const refusedAs = (reply: Reply) =>
    Effect.gen(function* () {
      const { answer, requests } = yield* read([reply]);
      // No header value reached the URL: it is exactly the one given.
      assert.strictEqual(requests[0]?.url, URL_);
      return answer;
    });

  for (const status of [403, 500, 302, 0, 201, 204]) {
    it.effect(`status ${String(status)} is Refused with that status`, () =>
      Effect.gen(function* () {
        const answer = yield* refusedAs({ status, body: bodyOf(true, IDENTITY) });
        assert.deepStrictEqual(answer, RemoteDiagnostics.Refused({ status }));
      }));
  }

  for (const [name, body] of [
    ["a body that is not JSON", "<html>login</html>"],
    ["a body with an unknown key", `{"wiring":{"_tag":"NotHanded"},"activity":[],"extra":1}`],
    ["a body nested past the decode bound", `${"[".repeat(MAX_DECODE_DEPTH + 10)}${"]".repeat(MAX_DECODE_DEPTH + 10)}`],
  ] as const) {
    it.effect(`a 200 with ${name} is Refused with 200`, () =>
      Effect.gen(function* () {
        const answer = yield* refusedAs({ status: 200, body });
        assert.deepStrictEqual(answer, RemoteDiagnostics.Refused({ status: 200 }));
      }));
  }

  it.effect("a transport error is Unreachable", () =>
    Effect.gen(function* () {
      assert.deepStrictEqual(yield* refusedAs("transport"), RemoteDiagnostics.Unreachable());
    }));

  it.effect("the headers effect runs on each call and its values are sent as headers only", () =>
    Effect.gen(function* () {
      let calls = 0;
      const headers = Effect.sync(() => ({ authorization: `Bearer ${String((calls += 1))}` }));
      const script = scriptedClient([{ status: 200, body: bodyOf(true, "") }]);
      yield* fetchDiagnostics({ url: URL_, httpClient: script.layer, headers });
      yield* fetchDiagnostics({ url: URL_, httpClient: script.layer, headers });

      assert.deepStrictEqual(script.requests.map((request) => request.headers["authorization"]), ["Bearer 1", "Bearer 2"]);
      assert.deepStrictEqual(script.requests.map((request) => request.url), [URL_, URL_]);
    }));

  it.effect("a headers effect that dies is Unreachable and makes no request, and the next call runs it again", () =>
    Effect.gen(function* () {
      const script = scriptedClient([{ status: 200, body: bodyOf(true, "") }]);
      const dying = yield* fetchDiagnostics({ url: URL_, httpClient: script.layer, headers: Effect.die("token store gone") });
      const fixed = yield* fetchDiagnostics({ url: URL_, httpClient: script.layer, headers: Effect.succeed({}) });

      assert.deepStrictEqual(dying, RemoteDiagnostics.Unreachable());
      assert.strictEqual(fixed._tag, "Read");
      assert.strictEqual(script.requests.length, 1);
    }));

  it.effect("an interruption is not an answer: a headers effect that is interrupted ends the call interrupted", () =>
    Effect.gen(function* () {
      const script = scriptedClient([{ status: 200, body: bodyOf(true, "") }]);
      const exit = yield* Effect.exit(fetchDiagnostics({ url: URL_, httpClient: script.layer, headers: Effect.interrupt }));
      assert.isTrue(Exit.isFailure(exit) && Cause.hasInterrupts(exit.cause));
    }));

  it.effect("the request carries no trace context, even under a span", () =>
    Effect.gen(function* () {
      const script = scriptedClient([{ status: 200, body: bodyOf(true, "") }]);
      yield* Effect.withSpan("probe")(fetchDiagnostics({ url: URL_, httpClient: script.layer }));
      assert.strictEqual(script.requests[0]?.headers["traceparent"], undefined);
      assert.strictEqual(script.requests[0]?.headers["b3"], undefined);
    }));

  it.effect("a log identity is present only when both keys are", () =>
    Effect.gen(function* () {
      for (const identity of ["", ',"environment":"Server"', ',"epoch":7']) {
        const { answer } = yield* read([{ status: 200, body: bodyOf(true, identity) }]);
        assert.strictEqual(answer._tag, "Read");
        if (answer._tag === "Read") assert.notProperty(answer.reading, "log");
      }
    }));

  it.effect("the wire's Failed wiring becomes a fixed reason that names the server, never body text", () =>
    Effect.gen(function* () {
      const { answer } = yield* read([
        { status: 200, body: '{"wiring":{"_tag":"Failed"},"activity":[]}' },
      ]);
      assert.deepStrictEqual(
        answer._tag === "Read" ? answer.reading.wiring : undefined,
        WiringRead.Failed({ reason: "the server's wiring read failed" }),
      );
    }));

  it.effect("activity and port calls arrive as the model's rows, a wrong-typed field reading as absent", () =>
    Effect.gen(function* () {
      const call = `{"_tag":"AttributeResolver","span":"qadi.attribute","at":5,"traceId":"t","spanId":"s","parentSpanId":"p","fields":{"subjectId":"alice","attribute":"tier","resolved":"yes","attempts":2}}`;
      const body = `{"wiring":{"_tag":"NotHanded"},"activity":[{"port":"AttributeResolver","calls":3,"retries":1,"timeouts":0,"translationCalls":0}],"portCalls":{"calls":[${call}],"dropped":4,"capacity":9,"evictedThrough":2}}`;
      const { answer } = yield* read([{ status: 200, body }]);
      assert.strictEqual(answer._tag, "Read");
      if (answer._tag !== "Read") return;
      assert.deepStrictEqual(answer.reading.activity, [
        { port: "AttributeResolver", calls: 3, retries: 1, timeouts: 0, translationCalls: 0 },
      ]);
      const log = answer.reading.portCalls;
      assert.deepStrictEqual([log?.dropped, log?.capacity, log?.evictedThrough], [4, 9, 2]);
      const row = log?.calls[0];
      assert.strictEqual(row?._tag, "AttributeResolver");
      assert.strictEqual(row?.parentSpanId, "p");
      assert.strictEqual(row?.at, 5);
      assert.strictEqual(row?.attempts, 2);
      assert.strictEqual(row?._tag === "AttributeResolver" ? row.attribute : undefined, "tier");
      assert.strictEqual(row?._tag === "AttributeResolver" ? row.resolved : "unset", undefined);
    }));
});

describe("a server's failed port call and its evaluation reach a remote reading (ADR-QD-246, DVEXP-03)", () => {
  const alice = makeSubject({ id: "alice", roles: [], permissions: [], attributes: {} });

  /** One evaluation whose attribute port fails, collected, with the record the sink received. */
  const failedEvaluation = Effect.gen(function* () {
    const records: Array<DecisionRecord> = [];
    const collector = collectPortCalls();
    const sink = Layer.succeed(DecisionSink, {
      record: (record) =>
        Effect.sync(() => {
          if (record instanceof DecisionRecord) records.push(record);
        }),
    });
    const ports = portsLayer({
      AttributeResolver: scriptedPort(attributeResolverPort, () => PortReply.fail("down"), "broken").layer,
      RelationshipResolver: RelationshipResolverNever,
      DecisionHistory: DecisionHistoryUnknown,
      CustomPredicate: CustomPredicateNone,
    });
    yield* Effect.result(
      evaluate(hasAttribute("tier", gte(3))).pipe(
        Effect.provide(
          Layer.mergeAll(ports, currentSubjectLayer(alice), evaluationIdSequential("ev"), collector.layer, sink),
        ),
      ),
    );
    const record = records[0];
    if (record === undefined) throw new Error("the sink received no record");
    return { collector, record };
  });

  it.effect("the collector gives the failed call its outcome and the evaluate span its row", () =>
    Effect.gen(function* () {
      const { collector, record } = yield* failedEvaluation;
      const log = yield* collector.snapshot;
      const call = log.calls[0];
      assert.strictEqual(call?.outcome?._tag, "Failed");
      assert.strictEqual(call?.outcome?._tag === "Failed" ? call.outcome.kind : undefined, "Error");
      const row = log.evaluations?.find((one) => one.spanId === record.spanId);
      assert.isDefined(row);
      assert.isNumber(row?.at);
      assert.isNumber(row?.durationMillis);
      assert.strictEqual(row?.outcome?._tag, "Failed");
    }));

  it.effect("encoded, decoded and read back, callsOf answers Calls with the failed row", () =>
    Effect.gen(function* () {
      const { collector, record } = yield* failedEvaluation;
      const body = JSON.stringify(yield* yield* makeDiagnosticsRead({ collector }));
      const decoded = decodeDiagnostics(body);
      if (!Result.isSuccess(decoded)) return assert.fail("the body should decode");
      const log = readingOfWire(decoded.success).portCalls;
      if (log === undefined) return assert.fail("the reading should carry the port calls");
      const answer = callsOf(record, log);
      assert.strictEqual(answer._tag, "Calls");
      if (answer._tag !== "Calls") return;
      assert.strictEqual(answer.calls.length, 1);
      const outcome = answer.calls[0]?.outcome;
      assert.strictEqual(outcome?._tag, "Failed");
      assert.strictEqual(outcome?._tag === "Failed" ? outcome.kind : undefined, "Error");
    }));
});

describe("fetchDiagnostics reads the server's own deployment (ADR-QD-249, DVMCP-03)", () => {
  const readPermission = permission("devtools", "read");
  const reader = makeSubject({ id: "reader", permissions: [permissionKey(readPermission)] });
  const BASE = { environment: "Server", redact: NO_REDACTION, permission: readPermission };

  /** A server built from `options`, read at `url` through a client that hands the request to its web handler. */
  const answerOf = (options: DevtoolsServerOptions, url: string) =>
    Effect.gen(function* () {
      const { handler, dispose } = HttpRouter.toWebHandler(
        devtoolsServer(options).routes.pipe(
          Layer.provideMerge(PermissionRegistryLive),
          Layer.provideMerge(subjectExtractorBearer(() => Effect.succeed(reader))),
          Layer.provideMerge(EvaluationServicesNone),
          Layer.provideMerge(HttpServer.layerServices),
        ),
      );
      const httpClient = Layer.succeed(
        HttpClient.HttpClient,
        HttpClient.make((request) =>
          Effect.map(
            Effect.promise(() => handler(new Request(`http://srv.test${new URL(request.url).pathname}`, { headers: request.headers }))),
            (response) => HttpClientResponse.fromWeb(request, response),
          ),
        ),
      );
      const answer = yield* fetchDiagnostics({ url, httpClient, headers: Effect.succeed({ authorization: "Bearer t" }) });
      yield* Effect.promise(dispose);
      return answer;
    });

  const deploymentOf = (answer: RemoteDiagnostics) =>
    answer._tag === "Read" ? answer.deployment : assert.fail(`expected Read, got ${answer._tag}`);

  it.effect("a development preset reads Development", () =>
    Effect.gen(function* () {
      const answer = yield* answerOf({ ...BASE, deployment: "development" }, "http://srv.test/__diagnostics");
      assert.deepStrictEqual(deploymentOf(answer), Deployment.Development());
    }));

  it.effect("a production preset reads Production", () =>
    Effect.gen(function* () {
      const answer = yield* answerOf(
        { ...BASE, deployment: "production", allowInProduction: ["diagnostics"] },
        "http://srv.test/__diagnostics",
      );
      assert.deepStrictEqual(deploymentOf(answer), Deployment.Production());
    }));

  it.effect("a loopback production upstream still reads Production: development is never inferred from the address", () =>
    Effect.gen(function* () {
      const answer = yield* answerOf(
        { ...BASE, deployment: "production", allowInProduction: ["diagnostics"] },
        "http://127.0.0.1:3211/__diagnostics",
      );
      assert.deepStrictEqual(deploymentOf(answer), Deployment.Production());
    }));

  it.effect("a reading no preset built carries no deployment key and reads Undeclared", () =>
    Effect.gen(function* () {
      const body = JSON.stringify(yield* yield* makeDiagnosticsRead());
      assert.notInclude(body, "deployment");
      const { answer } = yield* read([{ status: 200, body }]);
      assert.deepStrictEqual(deploymentOf(answer), Deployment.Undeclared());
    }));

  it.effect("a body naming a deployment other than development or production is refused as a malformed 200", () =>
    Effect.gen(function* () {
      const { answer } = yield* read([{ status: 200, body: bodyOf(false, ',"deployment":"staging"') }]);
      assert.deepStrictEqual(answer, RemoteDiagnostics.Refused({ status: 200 }));
    }));

  it.effect("a body with an undeclared key is refused as a malformed 200, next to a valid deployment", () =>
    Effect.gen(function* () {
      const { answer } = yield* read([{ status: 200, body: bodyOf(false, ',"deployment":"development","stage":"x"') }]);
      assert.deepStrictEqual(answer, RemoteDiagnostics.Refused({ status: 200 }));
    }));
});
