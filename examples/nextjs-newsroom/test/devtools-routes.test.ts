// @vitest-environment node
/**
 * The server preset, driven through the example's own router (DVPRE-04).
 *
 * One `devtoolsServer` call gives the example its log, its port-call collector and its guarded
 * routes, so what this proves is the wiring the example adds around it: the routes answer through
 * `ApiLayer`, each one still re-authorizes `devtools:read` per subject, and the Edge aggregator's
 * `ingest` lands in the log the stream serves. `// @vitest-environment node` because happy-dom's
 * `Request` drops the `cookie` header the routes read.
 */
import { afterAll, describe, expect, it, vi } from "vitest";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as HttpRouter from "effect/http/HttpRouter";
import * as Result from "effect/Result";
import { currentSubjectLayer, decide, EvaluationIdLive, portsLayer, relationshipResolverFromEdges } from "@qadi/core";
import { decodeDiagnostics } from "@qadi/devtools";
import { articles } from "../src/domain/articles.ts";
import { canReadArticle } from "../src/domain/policies.ts";
import { policyResource } from "../src/domain/resource.ts";
import { users } from "../src/domain/subjects.ts";
import { forwardingSink } from "../src/server/forwarding.ts";
import { SESSION_COOKIE } from "../src/server/session.ts";

vi.mock("../src/server/ports.ts", () => ({ ports: portsLayer({}) }));

const { ApiLayer } = await import("../src/server/api.ts");

const { handler, dispose } = HttpRouter.toWebHandler(ApiLayer, { disableLogger: true });
afterAll(() => dispose());

const get = (path: string, user: string) =>
  handler(new Request(`http://newsroom.test${path}`, { headers: { cookie: `${SESSION_COOKIE}=${user}` } }));

describe("DVPRE-04: the preset's routes through the example's router", () => {
  it("GET /__diagnostics as a subject holding devtools:read answers a reading of the Server log", async () => {
    const response = await get("/__diagnostics", "hakim");
    expect(response.status).toBe(200);
    const reading = decodeDiagnostics(await response.text());
    if (Result.isFailure(reading)) throw new Error("the diagnostics body did not decode");
    expect(reading.success.environment).toBe("Server");
  });

  it("GET /__diagnostics as a subject without devtools:read is a 403", async () => {
    expect((await get("/__diagnostics", "yasmine")).status).toBe(403);
  });

  it("an ingested record is read back from /__decisions labelled Edge", async () => {
    const yasmine = users.find((user) => user.id === "yasmine")?.subject;
    const published = articles.find((article) => article.status === "published");
    if (yasmine === undefined || published === undefined) throw new Error("fixtures missing");

    // The forwarding sink encodes a real decision's record; its fetch is the ingest route, minus the
    // `/api` prefix Next strips before the router sees the path.
    const ingest = (input: RequestInfo | URL, init?: RequestInit) => {
      const request = new Request(input, init);
      return handler(new Request(request.url.replace("/api", ""), request));
    };
    await Effect.runPromise(
      decide(canReadArticle, { resource: policyResource(published, 0) }).pipe(
        Effect.provide(
          Layer.mergeAll(
            portsLayer({
              RelationshipResolver: relationshipResolverFromEdges([
                { subjectId: published.authorId, relation: "author-of", resourceId: published.id },
              ]),
            }),
            EvaluationIdLive,
            forwardingSink({ origin: "http://newsroom.test", onFailure: (error) => { throw error; } }),
            currentSubjectLayer(yasmine),
            Layer.succeed(FetchHttpClient.Fetch, ingest as typeof fetch),
          ),
        ),
      ),
    );

    const stream = await get("/__decisions", "hakim");
    expect(stream.status).toBe(200);
    const reader = stream.body?.getReader();
    if (reader === undefined) throw new Error("no stream body");
    const decoder = new TextDecoder();
    let seen = "";
    for (let reads = 0; reads < 20 && !seen.includes('"environment":"Edge"'); reads += 1) {
      const chunk = await reader.read();
      if (chunk.done) break;
      seen += decoder.decode(chunk.value);
    }
    await reader.cancel();
    expect(seen).toContain('"environment":"Edge"');
  });
});

describe("the remedies route (ADR-QD-246)", () => {
  it("answers 204 to the chief editor, who holds the remedies grant, and 403 to the legal reviewer, who reads devtools without it", async () => {
    const granted = await get("/__remedies", "hakim");
    expect(granted.status).toBe(204);
    expect(granted.headers.get("cache-control")).toBe("private, no-store");
    expect((await get("/__remedies", "leila")).status).toBe(403);
    expect((await get("/__remedies", "yasmine")).status).toBe(403);
    // Leila reads the other routes, so her refusal here is the remedies grant alone.
    expect((await get("/__diagnostics", "leila")).status).toBe(200);
  });
});

describe("the why-not route (ADR-QD-249)", () => {
  it("answers 204 to the chief editor, who holds the why-not grant, and 403 to the legal reviewer, who reads devtools without it", async () => {
    const granted = await get("/__why-not", "hakim");
    expect(granted.status).toBe(204);
    expect(granted.headers.get("cache-control")).toBe("private, no-store");
    expect((await get("/__why-not", "leila")).status).toBe(403);
    expect((await get("/__why-not", "yasmine")).status).toBe(403);
  });
});
