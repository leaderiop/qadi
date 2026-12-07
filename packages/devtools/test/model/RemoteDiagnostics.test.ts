/**
 * `fetchDiagnostics`: the diagnostics route read from a client (ADR-QD-245, DVPRE-02).
 *
 * Every answer comes from a scripted `HttpClient`, so the whole path from request to reading is the
 * one a deployment runs, and each test also reads back the request the client was given.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Stream from "effect/Stream";
import * as SubscriptionRef from "effect/SubscriptionRef";
import * as HttpClient from "effect/http/HttpClient";
import * as HttpClientError from "effect/http/HttpClientError";
import type * as HttpClientRequest from "effect/http/HttpClientRequest";
import * as HttpClientResponse from "effect/http/HttpClientResponse";
import { makeDockModel } from "../../src/model/DockModel.ts";
import { DockExplanation } from "../../src/model/Explanation.ts";
import { fetchDiagnostics } from "../../src/model/RemoteDiagnostics.ts";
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
