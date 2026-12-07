/**
 * `fetchRemediesGrant`: the remedies route probed from a client (ADR-QD-246, DVEXP-02).
 *
 * Every answer comes from a scripted `HttpClient`, so the whole path from request to grant is the one a
 * deployment runs, and each test reads back the request the client was given.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as HttpClient from "effect/http/HttpClient";
import * as HttpClientResponse from "effect/http/HttpClientResponse";
import { fetchRemediesGrant, RemediesGrant } from "../../src/model/RemediesGrant.ts";

const URL_ = "http://devtools.test/__remedies";

/** A client that answers every request with `status`, recording the request and the `RequestInit` it ran under. */
const scriptedClient = (status: number) => {
  const seen: Array<{ readonly method: string; readonly url: string; readonly headers: Readonly<Record<string, string>>; readonly init: globalThis.RequestInit | undefined }> = [];
  const client = HttpClient.make((request) =>
    Effect.gen(function* () {
      seen.push({
        method: request.method,
        url: request.url,
        headers: request.headers,
        init: Option.getOrUndefined(yield* Effect.serviceOption(FetchHttpClient.RequestInit)),
      });
      return HttpClientResponse.fromWeb(request, new Response(null, { status }));
    }),
  );
  return { layer: Layer.succeed(HttpClient.HttpClient, client), seen };
};

describe("fetchRemediesGrant grants an exact 204 (ADR-QD-246, DVEXP-02)", () => {
  it.effect("a 204 is Granted, and the request is one GET with the host's header, no-store and no redirect following", () =>
    Effect.gen(function* () {
      const script = scriptedClient(204);
      const grant = yield* fetchRemediesGrant({
        url: URL_,
        httpClient: script.layer,
        headers: Effect.succeed({ "x-test-token": "t0ken" }),
      });

      assert.deepStrictEqual(grant, RemediesGrant.Granted());
      assert.strictEqual(script.seen.length, 1);
      assert.strictEqual(script.seen[0]?.method, "GET");
      assert.strictEqual(script.seen[0]?.url, URL_);
      assert.strictEqual(script.seen[0]?.headers["x-test-token"], "t0ken");
      assert.strictEqual(script.seen[0]?.init?.cache, "no-store");
      assert.strictEqual(script.seen[0]?.init?.redirect, "manual");
    }));
});
