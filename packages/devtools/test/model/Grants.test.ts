/**
 * `fetchGrant`: a capability's route probed from a client (ADR-QD-246, ADR-QD-248, DVEXP-02).
 *
 * Every answer comes from a scripted `HttpClient`, so the whole path from request to grant is the one a
 * deployment runs, and each test reads back the request the client was given.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Cause from "effect/Cause";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as HttpClient from "effect/http/HttpClient";
import * as HttpClientError from "effect/http/HttpClientError";
import * as HttpClientResponse from "effect/http/HttpClientResponse";
import { DEVTOOLS_CAPABILITIES, fetchGrant, Grant, grantsOf } from "../../src/model/Grants.ts";
import type { DevtoolsCapability } from "../../src/model/Grants.ts";

const URL_ = "http://devtools.test/__capability";

/** What a scripted client answers: a status, the opaque redirect a browser reports as status 0, or a transport failure. */
type Reply = number | "opaque" | "transport";

/** A client that answers every request with `reply`, recording the request and the `RequestInit` it ran under. */
const scriptedClient = (reply: Reply) => {
  const seen: Array<{ readonly method: string; readonly url: string; readonly headers: Readonly<Record<string, string>>; readonly init: globalThis.RequestInit | undefined }> = [];
  const client = HttpClient.make((request) =>
    Effect.gen(function* () {
      seen.push({
        method: request.method,
        url: request.url,
        headers: request.headers,
        init: Option.getOrUndefined(yield* Effect.serviceOption(FetchHttpClient.RequestInit)),
      });
      if (reply === "transport") {
        return yield* Effect.fail(new HttpClientError.HttpClientError({ reason: new HttpClientError.TransportError({ request }) }));
      }
      return HttpClientResponse.fromWeb(request, reply === "opaque" ? Response.error() : new Response(null, { status: reply }));
    }),
  );
  return { layer: Layer.succeed(HttpClient.HttpClient, client), seen };
};

describe.each(DEVTOOLS_CAPABILITIES)("fetchGrant(%s) grants an exact 204 (ADR-QD-246, DVEXP-02)", (capability) => {
  it.effect("a 204 is Granted, and the request is one GET with the host's header, no-store and no redirect following", () =>
    Effect.gen(function* () {
      const script = scriptedClient(204);
      const grant = yield* fetchGrant(capability, {
        url: URL_,
        httpClient: script.layer,
        headers: Effect.succeed({ "x-test-token": "t0ken" }),
      });

      assert.deepStrictEqual(grant, Grant.Granted());
      assert.strictEqual(script.seen.length, 1);
      assert.strictEqual(script.seen[0]?.method, "GET");
      assert.strictEqual(script.seen[0]?.url, URL_);
      assert.strictEqual(script.seen[0]?.headers["x-test-token"], "t0ken");
      assert.strictEqual(script.seen[0]?.init?.cache, "no-store");
      assert.strictEqual(script.seen[0]?.init?.redirect, "manual");
    }));
});

describe.each(DEVTOOLS_CAPABILITIES)("fetchGrant(%s) grants nothing but an exact 204 (ADR-QD-246, DVEXP-02)", (capability) => {
  const answerFor = (reply: Reply) =>
    Effect.gen(function* () {
      const script = scriptedClient(reply);
      const grant = yield* fetchGrant(capability, { url: URL_, httpClient: script.layer });
      return { grant, requests: script.seen.length };
    });

  const refusals: ReadonlyArray<readonly [string, Reply]> = [
    ["a 200, which is some other page", 200],
    ["a 203", 203],
    ["a 205", 205],
    ["a 302, a redirect that is not followed", 302],
    ["a 401", 401],
    ["a 403, the route's refusal", 403],
    ["a 404, a server without the route", 404],
    ["a 500", 500],
    ["the opaque redirect a browser reports as status 0", "opaque"],
    ["a request that could not be made", "transport"],
  ];

  for (const [name, reply] of refusals) {
    it.effect(`${name} is NotGranted`, () =>
      Effect.gen(function* () {
        const { grant } = yield* answerFor(reply);
        assert.deepStrictEqual(grant, Grant.NotGranted());
      }));
  }

  it.effect("a headers effect that dies is NotGranted and makes no request, and the next call runs it again", () =>
    Effect.gen(function* () {
      const script = scriptedClient(204);
      const dying = yield* fetchGrant(capability, { url: URL_, httpClient: script.layer, headers: Effect.die("token store gone") });
      const fixed = yield* fetchGrant(capability, { url: URL_, httpClient: script.layer, headers: Effect.succeed({}) });

      assert.deepStrictEqual(dying, Grant.NotGranted());
      assert.deepStrictEqual(fixed, Grant.Granted());
      assert.strictEqual(script.seen.length, 1);
    }));

  it.effect("an interruption is not an answer: a headers effect that is interrupted ends the call interrupted", () =>
    Effect.gen(function* () {
      const script = scriptedClient(204);
      const exit = yield* Effect.exit(fetchGrant(capability, { url: URL_, httpClient: script.layer, headers: Effect.interrupt }));
      assert.isTrue(Exit.isFailure(exit) && Cause.hasInterrupts(exit.cause));
    }));
});

describe("DEVTOOLS_CAPABILITIES and grantsOf (ADR-QD-248)", () => {
  it("lists remedies, whoCan then whyNot, each once", () => {
    assert.deepStrictEqual([...DEVTOOLS_CAPABILITIES], ["remedies", "whoCan", "whyNot"]);
  });

  it("grantsOf asks its function once per capability and files each answer under its own row", () => {
    const asked: Array<DevtoolsCapability> = [];
    const grants = grantsOf((capability) => {
      asked.push(capability);
      return capability === "whoCan" ? Grant.Granted() : Grant.NotGranted();
    });
    assert.deepStrictEqual(grants, { remedies: Grant.NotGranted(), whoCan: Grant.Granted(), whyNot: Grant.NotGranted() });
    assert.deepStrictEqual(asked, ["remedies", "whoCan", "whyNot"]);
  });
});
