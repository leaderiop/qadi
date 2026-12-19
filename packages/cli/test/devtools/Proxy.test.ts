/**
 * The proxy of `qadi devtools`, driven through a web handler with no socket (DVCLI-03): the closed route set, the index and
 * path rules, header hygiene both ways, redirects, and a stream that closes with the page.
 */
import { devtoolsPath } from "@qadi/http";
import { describe, expect, it } from "@effect/vitest";
import * as Deferred from "effect/Deferred";
import * as Effect from "effect/Effect";
import * as Redacted from "effect/Redacted";
import { HOSTILE_STRINGS } from "../support/HostileCorpus.ts";
import { startDevtools } from "../support/RunningDevtools.ts";
import { assertNoSecret } from "../support/SecretSearch.ts";
import type { Captured } from "../support/SecretSearch.ts";
import type { HeaderList } from "../../src/Credentials.ts";
import { SESSION_HEADER } from "../../src/IslandContract.ts";
import {
  FORWARDED_REQUEST_HEADERS,
  FORWARDED_RESPONSE_HEADERS,
  forwardedRequestHeaders,
  forwardedResponseHeaders,
  PROXY_ROUTES,
  rawPathOf,
  upstreamIndexOf,
} from "../../src/devtools/Proxy.ts";
import { PORT } from "../support/ServedApp.ts";
import { makeUpstream } from "../../src/Upstream.ts";
import { FIXTURE_ORIGIN, FIXTURE_TOKEN, fixtureUpstream } from "../support/FixtureUpstream.ts";
import type { FixtureUpstreamOptions } from "../support/FixtureUpstream.ts";
import { request, runningApp } from "../support/ServedApp.ts";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as Layer from "effect/Layer";
import type { DevtoolsRoute } from "@qadi/http";
import { belowNodeFloor, NODE_FLOOR_REASON } from "../NodeFloor.ts";

const header = (name: string, value: string): HeaderList[number] => ({ name, value: Redacted.make(value), secret: true });

const bearer: HeaderList = [header("authorization", `Bearer ${FIXTURE_TOKEN}`)];

/** The app over one fixture upstream per entry of `headers`: each upstream is the fixture's, with its own configured headers. */
const proxiedApp = (options: FixtureUpstreamOptions = {}, upstreamHeaders: ReadonlyArray<HeaderList> = [bearer]) =>
  Effect.gen(function* () {
    const fixture = yield* fixtureUpstream(options);
    const url = { origin: FIXTURE_ORIGIN, prefix: options.prefix, label: fixture.text };
    const app = yield* runningApp(
      { upstreams: upstreamHeaders.map(() => ({ label: fixture.text })) },
      { upstreams: upstreamHeaders.map((headers) => makeUpstream(url, headers)), fetchLayer: fixture.fetchLayer },
    );
    /** A page request to the proxy, with the run's secret unless the case names another header set. */
    const get = (path: string, headers: Record<string, string> = { [SESSION_HEADER]: app.secret }, signal?: AbortSignal) =>
      app.send(request(path, { headers, ...(signal === undefined ? {} : { signal }) }));
    return { fixture, app, get };
  });

const textOf = (response: Response) => Effect.promise(() => response.text());

describe("qadi devtools: the proxy", () => {
  it.live("forwards a backlog request to the fixture with the CLI's token and returns the fixture's body", () =>
    Effect.scoped(
      Effect.gen(function* () {
        const { fixture, get, app } = yield* proxiedApp();
        yield* fixture.decide({ subject: "alice" });
        const response = yield* get(`/u/0${devtoolsPath("backlog")}`, {
          [SESSION_HEADER]: app.secret,
          cookie: "session=browser-cookie",
        });
        expect(response.status).toBe(200);
        const body = yield* textOf(response);
        expect(body).toBe(fixture.bodies.at(-1));
        expect(JSON.parse(body)).toHaveLength(1);
        const seen = fixture.requests.at(-1);
        expect(seen?.url).toBe(`${FIXTURE_ORIGIN}${devtoolsPath("backlog")}`);
        expect(seen?.headers["authorization"]).toBe(`Bearer ${FIXTURE_TOKEN}`);
        expect(seen?.headers["cookie"]).toBeUndefined();
        expect(seen?.headers[SESSION_HEADER]).toBeUndefined();
      }),
    ),
  );
});

/** A route's page-side path for upstream `index`. */
const via = (index: number | string, route: DevtoolsRoute) => `/u/${index}${devtoolsPath(route)}`;

const ROUTES = Object.values(PROXY_ROUTES);

/** Ends a response nobody reads: an event stream never ends by itself, and a scope holds its upstream request until it does. */
const drop = (response: Response) => Effect.promise(() => response.body?.cancel() ?? Promise.resolve());

describe("qadi devtools: the proxy's route set", () => {
  it("names exactly the closed devtools routes, each at its own path", () => {
    expect(ROUTES.map(({ route }) => route).sort()).toEqual(
      ["backlog", "decisions", "diagnostics", "permissions", "remedies", "whoCan", "whyNot"].sort(),
    );
    for (const { route, path } of ROUTES) expect(path).toBe(devtoolsPath(route));
  });

  it.live.each(ROUTES.map(({ route }) => route))("forwards %s to the fixture's route of the same name", (route) =>
    Effect.scoped(
      Effect.gen(function* () {
        const { fixture, get } = yield* proxiedApp({ whyNot: true, remedies: true });
        const response = yield* get(via(0, route));
        expect(fixture.requests.map(({ url }) => url)).toEqual([`${FIXTURE_ORIGIN}${devtoolsPath(route)}`]);
        yield* drop(response);
      }),
    ),
  );

  it.live("answers a route's own status, not a status of the proxy's", () =>
    Effect.scoped(
      Effect.gen(function* () {
        const { get } = yield* proxiedApp({ whyNot: true, remedies: true });
        expect((yield* get(via(0, "whyNot"))).status).toBe(204);
        const diagnostics = yield* get(via(0, "diagnostics"));
        expect(diagnostics.status).toBe(200);
        expect(JSON.parse(yield* textOf(diagnostics))).toHaveProperty("deployment");
      }),
    ),
  );
});

describe("qadi devtools: the proxy's index", () => {
  it.live("forwards the index below the count to that upstream and no other", () =>
    Effect.scoped(
      Effect.gen(function* () {
        const { fixture, get } = yield* proxiedApp({}, [bearer, [...bearer, header("x-which", "second")]]);
        yield* get(via(0, "diagnostics"));
        yield* get(via(1, "diagnostics"));
        expect(fixture.requests.map(({ headers }) => headers["x-which"])).toEqual([undefined, "second"]);
      }),
    ),
  );

  it.live.each(["2", "02", "00", "01", "-1", "+1", "a", "1e0", "1.0", "0x1", "%31", "%D9%A0", "99999999999999999999999", ""])(
    "answers 404 to index %j, with the count at two, and asks no upstream",
    (index) =>
      Effect.scoped(
        Effect.gen(function* () {
          const { fixture, get } = yield* proxiedApp({}, [bearer, bearer]);
          const response = yield* get(via(index, "diagnostics"));
          expect(response.status).toBe(404);
          expect(fixture.requests).toHaveLength(0);
        }),
      ),
  );

  it("is the canonical decimal below the count, and nothing else", () => {
    expect([upstreamIndexOf("0", 1), upstreamIndexOf("1", 2), upstreamIndexOf("15", 16), upstreamIndexOf("10", 11)]).toEqual([
      0, 1, 15, 10,
    ]);
    for (const text of ["1", "2", "01", "-0", "+0", "", " 0", "0 ", "0\n", "٠", "1e1", undefined]) {
      expect(upstreamIndexOf(text, 1)).toBeUndefined();
    }
    expect(upstreamIndexOf("0", 0)).toBeUndefined();
  });
});

describe("qadi devtools: the proxy takes no path from the page", () => {
  it.live.each([
    "/u/0/../__diagnostics",
    "/u/0/%2e%2e/__diagnostics",
    "/u/0/%2E%2E/__diagnostics",
    "/u/0/__decisions%2fbacklog",
    "/u/0/__decisions%2Fbacklog",
    "/u/0//__diagnostics",
    "/u//0/__diagnostics",
    "/u/0/__diagnostics/",
    "/u/0/__diagnostics/extra",
    "/u/0/__decisions/backlog/more",
    "/u/0/__diagnostics%00",
    "/u/0/__diagnostics%2f..%2f__permissions",
    "/u/0/__nope",
    "/u/0",
    "/u/0/",
    "/u",
    "/x",
    "//u/0/__diagnostics",
  ])("answers 404 to %s and asks no upstream", (path) =>
    Effect.scoped(
      Effect.gen(function* () {
        const { fixture, get } = yield* proxiedApp();
        const response = yield* get(path);
        expect(response.status).toBe(404);
        expect(fixture.requests).toHaveLength(0);
      }),
    ),
  );

  it.live("takes no part of the query: the upstream is asked at its own route and nothing else", () =>
    Effect.scoped(
      Effect.gen(function* () {
        const { fixture, get, app } = yield* proxiedApp();
        yield* get(`${via(0, "diagnostics")}?url=https://evil.test/x&path=/y#frag`, { [SESSION_HEADER]: app.secret });
        expect(fixture.requests.map(({ url }) => url)).toEqual([`${FIXTURE_ORIGIN}${devtoolsPath("diagnostics")}`]);
      }),
    ),
  );

  it("reads a request target as written, without its query or fragment", () => {
    expect(rawPathOf("/u/0/a")).toBe("/u/0/a");
    expect(rawPathOf("/u/0/a?x=1")).toBe("/u/0/a");
    expect(rawPathOf("/u/0/a#f")).toBe("/u/0/a");
    expect(rawPathOf("/u/0/a#f?x")).toBe("/u/0/a");
    expect(rawPathOf("/u/0/a%2fb")).toBe("/u/0/a%2fb");
    expect(rawPathOf("")).toBe("");
    expect(rawPathOf("?x")).toBe("");
  });
});

describe("qadi devtools: the proxy's secret", () => {
  it.live.each(ROUTES.map(({ route }) => route))("answers 403 to %s without the secret or with another, and asks no upstream", (route) =>
    Effect.scoped(
      Effect.gen(function* () {
        const { fixture, get } = yield* proxiedApp({ whyNot: true, remedies: true });
        for (const headers of [{}, { [SESSION_HEADER]: "not-the-secret" }, { [SESSION_HEADER]: "" }]) {
          const response = yield* get(via(0, route), headers);
          expect(response.status).toBe(403);
          expect(yield* textOf(response)).toBe("");
        }
        expect(fixture.requests).toHaveLength(0);
      }),
    ),
  );

  it.live("judges the secret before the index, so a page without it learns nothing of the upstream count", () =>
    Effect.scoped(
      Effect.gen(function* () {
        const { get } = yield* proxiedApp();
        expect((yield* get(via(9, "diagnostics"), {})).status).toBe(403);
      }),
    ),
  );
});

describe("qadi devtools: the proxy's request headers", () => {
  it("forwards the page's accept and last-event-id only", () => {
    expect(FORWARDED_REQUEST_HEADERS).toEqual(["accept", "last-event-id"]);
    expect(
      forwardedRequestHeaders({ accept: "text/event-stream", "last-event-id": "7", cookie: "a=b", authorization: "x", origin: "o" }),
    ).toEqual({ accept: "text/event-stream", "last-event-id": "7" });
    expect(forwardedRequestHeaders({ cookie: "a=b" })).toEqual({});
    expect(forwardedRequestHeaders({ accept: undefined, "last-event-id": "3" })).toStrictEqual({ "last-event-id": "3" });
  });

  it.live("sends the upstream the CLI's credentials and the two allowed headers, and nothing else the page held", () =>
    Effect.scoped(
      Effect.gen(function* () {
        const { fixture, get, app } = yield* proxiedApp();
        const response = yield* get(via(0, "diagnostics"), {
          [SESSION_HEADER]: app.secret,
          cookie: "session=browser-cookie",
          authorization: "Bearer the-pages-own-token",
          origin: `http://127.0.0.1:${PORT}`,
          referer: `http://127.0.0.1:${PORT}/`,
          accept: "application/json",
          "last-event-id": "7",
          "x-forwarded-for": "10.0.0.9",
          "x-page-only": "1",
        });
        yield* drop(response);
        const seen = fixture.requests[0]?.headers ?? {};
        expect(seen["authorization"]).toBe(`Bearer ${FIXTURE_TOKEN}`);
        expect(seen["accept"]).toBe("application/json");
        expect(seen["last-event-id"]).toBe("7");
        for (const name of ["cookie", "origin", "referer", "x-forwarded-for", "x-page-only", SESSION_HEADER, "host"]) {
          expect(seen[name]).toBeUndefined();
        }
        expect(Object.keys(seen).sort()).toEqual(["accept", "authorization", "last-event-id"]);
      }),
    ),
  );

  it.live("sends the upstream's configured header over the page's own of the same name", () =>
    Effect.scoped(
      Effect.gen(function* () {
        const { fixture, get, app } = yield* proxiedApp({}, [[...bearer, header("accept", "application/json")]]);
        yield* drop(yield* get(via(0, "diagnostics"), { [SESSION_HEADER]: app.secret, accept: "text/plain" }));
        expect(fixture.requests[0]?.headers["accept"]).toBe("application/json");
      }),
    ),
  );
});

describe("qadi devtools: the proxy's response headers", () => {
  const hostile = new Response("{}", {
    status: 200,
    headers: {
      "content-type": "application/json",
      vary: "Authorization",
      "set-cookie": "upstream=1; Path=/",
      location: "https://evil.test/",
      server: "upstream/1.0",
      "access-control-allow-origin": "*",
      "access-control-allow-credentials": "true",
      "cache-control": "public, max-age=3600",
      etag: '"abc"',
      "x-upstream": "1",
      "content-security-policy": "default-src *",
    },
  });

  it("forwards the upstream's content-type and vary only", () => {
    expect(FORWARDED_RESPONSE_HEADERS).toEqual(["content-type", "vary"]);
    expect(forwardedResponseHeaders({ "content-type": "a/b", vary: "Cookie", "set-cookie": "x", location: "y" })).toEqual({
      "content-type": "a/b",
      vary: "Cookie",
    });
    expect(forwardedResponseHeaders({ vary: "Cookie" })).toStrictEqual({ vary: "Cookie" });
    expect(forwardedResponseHeaders({ "content-type": undefined })).toStrictEqual({});
    expect(forwardedResponseHeaders({})).toStrictEqual({});
  });

  it.live("returns content-type and vary, replaces the cache header with its own and drops every other", () =>
    Effect.scoped(
      Effect.gen(function* () {
        const { get } = yield* proxiedApp({ respond: () => hostile.clone() });
        const response = yield* get(via(0, "diagnostics"));
        expect(Object.fromEntries(response.headers)).toEqual({
          "cache-control": "private, no-store",
          "content-type": "application/json",
          vary: "Authorization",
        });
        expect(yield* textOf(response)).toBe("{}");
      }),
    ),
  );
});

describe("qadi devtools: the proxy follows nothing", () => {
  it.live.each([301, 302, 303, 307, 308])("answers an upstream %i with its status, no Location and one upstream request", (status) =>
    Effect.scoped(
      Effect.gen(function* () {
        const { fixture, get } = yield* proxiedApp({
          respond: () => new Response(null, { status, headers: { location: `${FIXTURE_ORIGIN}/elsewhere`, "set-cookie": "a=b" } }),
        });
        const response = yield* get(via(0, "diagnostics"));
        expect(response.status).toBe(status);
        expect(response.headers.get("location")).toBeNull();
        expect(response.headers.get("set-cookie")).toBeNull();
        expect(fixture.requests).toHaveLength(1);
        expect(fixture.requests[0]?.redirect).toBe("manual");
      }),
    ),
  );

  it.live.each([200, 404, 500])("streams an upstream %i with no body as an empty body, not as a broken one", (status) =>
    Effect.scoped(
      Effect.gen(function* () {
        const { get } = yield* proxiedApp({ respond: () => new Response(null, { status }) });
        const response = yield* get(via(0, "diagnostics"));
        expect(response.status).toBe(status);
        expect(yield* textOf(response)).toBe("");
      }),
    ),
  );

  it.live("answers 502 with no body when the upstream cannot be reached, and says nothing of why", () =>
    Effect.scoped(
      Effect.gen(function* () {
        const { get } = yield* proxiedApp({ respond: () => new Error("connect ECONNREFUSED 10.1.2.3:443 secret-detail") });
        const response = yield* get(via(0, "diagnostics"));
        expect(response.status).toBe(502);
        expect(yield* textOf(response)).toBe("");
        expect([...response.headers.keys()].sort()).toEqual([]);
      }),
    ),
  );
});

/** A stream the fixture writes to when the test says so, and a mark that its reader went away. */
const liveStream = () => {
  const encoder = new TextEncoder();
  const cancelled = Deferred.makeUnsafe<void>();
  let controller: ReadableStreamDefaultController<Uint8Array> | undefined;
  const body = new ReadableStream<Uint8Array>({
    start: (started) => {
      controller = started;
    },
    cancel: () => {
      Deferred.doneUnsafe(cancelled, Effect.void);
    },
  });
  return {
    response: () => new Response(body, { headers: { "content-type": "text/event-stream" } }),
    send: (text: string) => controller?.enqueue(encoder.encode(text)),
    end: () => controller?.close(),
    cancelled: Deferred.await(cancelled).pipe(
      Effect.timeoutOrElse({ duration: "5 seconds", orElse: () => Effect.die("the upstream request was left open") }),
    ),
  };
};

const decoder = new TextDecoder();

/** The reader of a response's body: a streamed answer always has one. */
const readerOf = (response: Response) =>
  response.body === null ? Effect.die("the response has no body") : Effect.succeed(response.body.getReader());

describe("qadi devtools: the proxy's stream", () => {
  it.live("forwards each frame as the fixture writes it, before the fixture ends the stream", () =>
    Effect.scoped(
      Effect.gen(function* () {
        const live = liveStream();
        const { get } = yield* proxiedApp({ respond: () => live.response() });
        const response = yield* get(via(0, "decisions"), undefined, undefined);
        expect(response.headers.get("content-type")).toBe("text/event-stream");
        const reader = yield* readerOf(response);
        live.send("id: 1\n\n");
        expect(decoder.decode((yield* Effect.promise(() => reader.read())).value)).toBe("id: 1\n\n");
        live.send("id: 2\n\n");
        expect(decoder.decode((yield* Effect.promise(() => reader.read())).value)).toBe("id: 2\n\n");
        live.end();
        expect((yield* Effect.promise(() => reader.read())).done).toBe(true);
      }),
    ),
  );

  it.live("interrupts the fixture's handler when the page's request is aborted", () =>
    Effect.scoped(
      Effect.gen(function* () {
        const live = liveStream();
        const { get, app } = yield* proxiedApp({ respond: () => live.response() });
        const abort = new AbortController();
        const response = yield* get(via(0, "decisions"), { [SESSION_HEADER]: app.secret }, abort.signal);
        live.send("id: 1\n\n");
        const reader = yield* readerOf(response);
        yield* Effect.promise(() => reader.read());
        abort.abort();
        yield* live.cancelled;
      }),
    ),
  );

  it.live("interrupts the fixture's handler when the page stops reading the response", () =>
    Effect.scoped(
      Effect.gen(function* () {
        const live = liveStream();
        const { get } = yield* proxiedApp({ respond: () => live.response() });
        const response = yield* get(via(0, "decisions"));
        live.send("id: 1\n\n");
        const reader = yield* readerOf(response);
        yield* Effect.promise(() => reader.read());
        yield* Effect.promise(() => reader.cancel());
        yield* live.cancelled;
      }),
    ),
  );

  it.live("aborts an upstream request that has not answered when the page's request is aborted", () =>
    Effect.scoped(
      Effect.gen(function* () {
        const aborted = Deferred.makeUnsafe<void>();
        const started = Deferred.makeUnsafe<void>();
        // An upstream that never answers: its request ends only when the client aborts it.
        const hanging = Layer.succeed(FetchHttpClient.Fetch, (_input, init) => {
          Deferred.doneUnsafe(started, Effect.void);
          return new Promise<Response>((_resolve, reject) => {
            init?.signal?.addEventListener("abort", () => {
              Deferred.doneUnsafe(aborted, Effect.void);
              reject(new Error("aborted"));
            });
          });
        });
        const app = yield* runningApp(
          { upstreams: [{ label: FIXTURE_ORIGIN }] },
          { upstreams: [makeUpstream({ origin: FIXTURE_ORIGIN, prefix: undefined, label: FIXTURE_ORIGIN }, bearer)], fetchLayer: hanging },
        );
        const abort = new AbortController();
        yield* Effect.forkChild(
          app.send(request(via(0, "diagnostics"), { headers: { [SESSION_HEADER]: app.secret }, signal: abort.signal })),
        );
        yield* Deferred.await(started);
        abort.abort();
        yield* Deferred.await(aborted).pipe(
          Effect.timeoutOrElse({ duration: "5 seconds", orElse: () => Effect.die("the upstream request was left open") }),
        );
      }),
    ),
  );

  it.live("serves the decision stream of a real server, whose first frames are its prelude", () =>
    Effect.scoped(
      Effect.gen(function* () {
        const { fixture, get, app } = yield* proxiedApp();
        yield* fixture.decide({ subject: "alice" });
        const abort = new AbortController();
        const response = yield* get(via(0, "decisions"), { [SESSION_HEADER]: app.secret, accept: "text/event-stream" }, abort.signal);
        expect(response.status).toBe(200);
        expect(response.headers.get("content-type")).toContain("text/event-stream");
        const reader = yield* readerOf(response);
        const first = yield* Effect.promise(() => reader.read());
        expect(decoder.decode(first.value)).toContain("alice");
        abort.abort();
      }),
    ),
  );
});

describe("qadi devtools: a body that fails", () => {
  it.live("fails for the page too, and is not ended as if it were whole", () =>
    Effect.scoped(
      Effect.gen(function* () {
        const encoder = new TextEncoder();
        const broken = new ReadableStream<Uint8Array>({
          start: (controller) => {
            controller.enqueue(encoder.encode("id: 1\n\n"));
            controller.error(new Error("the upstream's connection broke"));
          },
        });
        const { get } = yield* proxiedApp({ respond: () => new Response(broken, { headers: { "content-type": "text/event-stream" } }) });
        const response = yield* get(via(0, "decisions"));
        const reader = yield* readerOf(response);
        const read = Effect.tryPromise({ try: () => reader.read(), catch: () => "failed" as const });
        const drain: Effect.Effect<"ended", "failed"> = Effect.flatMap(read, (chunk) =>
          chunk.done ? Effect.succeed("ended" as const) : drain,
        );
        const outcome = yield* Effect.match(drain, { onFailure: (how) => how, onSuccess: (how) => how });
        expect(outcome).toBe("failed");
      }),
    ),
  );
});

describe("qadi devtools: the proxy's stream over a real socket", () => {
  it.live("interrupts the fixture's handler when the page disconnects", () =>
    Effect.scoped(
      Effect.gen(function* () {
        const live = liveStream();
        const fixture = yield* fixtureUpstream({
          respond: (asked) => (new URL(asked.url).pathname === devtoolsPath("decisions") ? live.response() : undefined),
        });
        const run = yield* startDevtools(fixture, []);
        yield* run.until(() => run.out().length === 1);
        const link = run.out()[0]?.match(/(http:\/\/127\.0\.0\.1:\d+)\/#s=([A-Za-z0-9_-]{43})/);
        const abort = new AbortController();
        // A node server sends a response's head with its first byte, as the real stream does with its prelude.
        live.send("id: 1\n\n");
        const response = yield* Effect.promise(() =>
          fetch((link?.[1] ?? "") + via(0, "decisions"), { headers: { [SESSION_HEADER]: link?.[2] ?? "" }, signal: abort.signal }),
        );
        const reader = yield* readerOf(response);
        const first = yield* Effect.promise(() => reader.read());
        expect(decoder.decode(first.value)).toBe("id: 1\n\n");
        abort.abort();
        yield* live.cancelled;
        yield* run.stop;
      }),
    ),
  );
});

describe("qadi devtools: the proxy changes no byte", () => {
  it.live.each(HOSTILE_STRINGS)("hands the page the body with $name byte for byte", ({ text }) =>
    Effect.scoped(
      Effect.gen(function* () {
        const body = new TextEncoder().encode(JSON.stringify([{ reason: text }]));
        const { get } = yield* proxiedApp({ respond: () => new Response(body, { headers: { "content-type": "application/json" } }) });
        const response = yield* get(via(0, "backlog"));
        expect(new Uint8Array(yield* Effect.promise(() => response.arrayBuffer()))).toEqual(body);
      }),
    ),
  );

  it.live("hands the page bytes that are not text as they are", () =>
    Effect.scoped(
      Effect.gen(function* () {
        const body = new Uint8Array([0xff, 0xfe, 0x00, 0x80, 0xc0, 0xaf, 0x7b, 0x7d]);
        const { get } = yield* proxiedApp({ respond: () => new Response(body) });
        const response = yield* get(via(0, "backlog"));
        expect(new Uint8Array(yield* Effect.promise(() => response.arrayBuffer()))).toEqual(body);
      }),
    ),
  );
});

describe("qadi devtools: the proxy leaks no token", () => {
  it.live.skipIf(belowNodeFloor)(`serves a run's bodies and headers, and writes its streams, without the CLI's token (${NODE_FLOOR_REASON})`, () =>
    Effect.scoped(
      Effect.gen(function* () {
        const fixture = yield* fixtureUpstream({ whyNot: true, remedies: true });
        yield* fixture.decide({ subject: "alice", resource: { id: "doc-1" } });
        const run = yield* startDevtools(fixture, []);
        yield* run.until(() => run.out().length === 1);
        const link = run.out()[0]?.match(/(http:\/\/127\.0\.0\.1:\d+)\/#s=([A-Za-z0-9_-]{43})/);
        const origin = link?.[1] ?? "";
        const secret = link?.[2] ?? "";
        expect(secret).not.toBe("");
        const served: Array<{ stream: string; text: string }> = [];
        for (const path of [
          "/qadi-cli/config",
          via(0, "diagnostics"),
          via(0, "backlog"),
          via(0, "permissions"),
          via(0, "remedies"),
          via(0, "whyNot"),
          via(5, "diagnostics"),
        ]) {
          const response = yield* Effect.promise(() => fetch(origin + path, { headers: { [SESSION_HEADER]: secret } }));
          served.push({
            stream: `served ${path} headers`,
            text: [...response.headers].map(([name, value]) => `${name}: ${value}`).join("\n"),
          });
          served.push({ stream: `served ${path} body`, text: yield* Effect.promise(() => response.text()) });
        }
        const refused = yield* Effect.promise(() => fetch(origin + via(0, "diagnostics")));
        expect(refused.status).toBe(403);
        yield* run.stop;
        // The token reached the upstream on every proxied request, so a search that finds none is no vacuous pass.
        expect(fixture.requests.length).toBeGreaterThan(0);
        expect(fixture.requests.every(({ headers }) => headers["authorization"] === `Bearer ${FIXTURE_TOKEN}`)).toBe(true);
        const everything: Captured = [
          { stream: "stdout", text: run.out().join("\n") },
          { stream: "stderr", text: run.err().join("\n") },
          { stream: "console", text: (yield* run.consoleLines).map(String).join("\n") },
          ...served,
        ];
        assertNoSecret(everything, [FIXTURE_TOKEN]);
        // The run's own secret is in the one serving line and in no other stream, served or written.
        assertNoSecret(everything.filter(({ stream }) => stream !== "stdout"), [secret]);
      }),
    ),
  );
});
