/**
 * The proxy of `qadi devtools`, driven through a web handler with no socket (DVCLI-03): the closed route set, the index and
 * path rules, header hygiene both ways, redirects, and a stream that closes with the page.
 */
import { devtoolsPath } from "@qadi/http";
import { describe, expect, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Redacted from "effect/Redacted";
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
import type { DevtoolsRoute } from "@qadi/http";

const header = (name: string, value: string): HeaderList[number] => ({ name, value: Redacted.make(value) });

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
    const get = (path: string, headers: Record<string, string> = { [SESSION_HEADER]: app.secret }) =>
      app.send(request(path, { headers }));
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
    expect(forwardedRequestHeaders({ accept: undefined, "last-event-id": "3" })).toEqual({ "last-event-id": "3" });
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
    expect(forwardedResponseHeaders({ vary: "Cookie" })).toEqual({ vary: "Cookie" });
    expect(forwardedResponseHeaders({})).toEqual({});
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
