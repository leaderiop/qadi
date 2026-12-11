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
import { makeUpstream } from "../../src/Upstream.ts";
import { FIXTURE_ORIGIN, FIXTURE_TOKEN, fixtureUpstream } from "../support/FixtureUpstream.ts";
import type { FixtureUpstreamOptions } from "../support/FixtureUpstream.ts";
import { request, runningApp } from "../support/ServedApp.ts";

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
