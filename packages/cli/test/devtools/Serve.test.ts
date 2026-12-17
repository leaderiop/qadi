/**
 * The app `qadi devtools` serves, driven through a web handler with no socket (DVCLI-03): the page with its
 * four headers, and the config route that answers the secret's holder only.
 */
import { createServer, get } from "node:http";
import * as Layer from "effect/Layer";
import * as HttpServerError from "effect/http/HttpServerError";
import { Listener } from "../../src/Listener.ts";
import { MAX_UPSTREAMS } from "../../src/Bounds.ts";
import { cliText } from "@qadi/devtools";
import { describe, expect, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as Option from "effect/Option";
import * as Predicate from "effect/Predicate";
import * as Result from "effect/Result";
import * as CliError from "effect/cli/CliError";
import { decodeIslandConfig, SESSION_HEADER } from "../../src/IslandContract.ts";
import { PAGE_HEADERS } from "../../src/devtools/Page.ts";
import { ListenFailed, PortInUse, TooManyUpstreams } from "../../src/devtools/Serve.ts";
import { fixtureFetch, fixtureUpstream } from "../support/FixtureUpstream.ts";
import { codeOf, LoopbackListener, startDevtools } from "../support/RunningDevtools.ts";
import { CONFIG, request, runningApp } from "../support/ServedApp.ts";
import { belowNodeFloor, NODE_FLOOR_REASON } from "../NodeFloor.ts";

describe("qadi devtools: the served page", () => {
  it.live("answers index.html with the four page headers, whole", () =>
    Effect.scoped(
      Effect.gen(function* () {
        const app = yield* runningApp();
        const response = yield* app.send(request("/"));
        expect(response.status).toBe(200);
        expect(response.headers.get("content-type")).toContain("text/html");
        expect(yield* Effect.promise(() => response.text())).toContain("<script");
        const seen = Object.fromEntries(
          Object.keys(PAGE_HEADERS).map((name) => [name, response.headers.get(name)] as const),
        );
        expect(seen).toEqual(PAGE_HEADERS);
        expect(response.headers.get("content-security-policy")).toBe(
          "default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; img-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'",
        );
      }),
    ),
  );

  it.live("serves the page's bundle with the same headers and without the session", () =>
    Effect.scoped(
      Effect.gen(function* () {
        const app = yield* runningApp();
        const index = yield* app.send(request("/"));
        const html = yield* Effect.promise(() => index.text());
        const asset = /src="(\.\/assets\/[^"]+\.js)"/.exec(html)?.[1];
        expect(asset).toBeDefined();
        const response = yield* app.send(request((asset ?? "").slice(1)));
        expect(response.status).toBe(200);
        expect(response.headers.get("content-type")).toContain("javascript");
        expect(response.headers.get("x-content-type-options")).toBe("nosniff");
        expect(response.headers.get("cache-control")).toBe("no-store");
      }),
    ),
  );

  it.live("answers 404 for a file the page lacks, still with the page headers", () =>
    Effect.scoped(
      Effect.gen(function* () {
        const app = yield* runningApp();
        const response = yield* app.send(request("/no-such-file.js"));
        expect(response.status).toBe(404);
        expect(response.headers.get("content-security-policy")).toBe(PAGE_HEADERS["content-security-policy"]);
      }),
    ),
  );
});

describe("qadi devtools: the config route", () => {
  it.live("answers the configuration to the holder of the secret, never cached", () =>
    Effect.scoped(
      Effect.gen(function* () {
        const app = yield* runningApp();
        const response = yield* app.send(request("/qadi-cli/config", { headers: { [SESSION_HEADER]: app.secret } }));
        expect(response.status).toBe(200);
        expect(response.headers.get("cache-control")).toBe("private, no-store");
        expect(response.headers.get("content-type")).toContain("application/json");
        const decoded = decodeIslandConfig(yield* Effect.promise(() => response.text()));
        expect(Result.isSuccess(decoded) ? decoded.success : decoded.failure).toEqual(CONFIG);
      }),
    ),
  );

  it.live("answers 403 with no body to a request without the secret, and to one with another", () =>
    Effect.scoped(
      Effect.gen(function* () {
        const app = yield* runningApp();
        for (const headers of [{}, { [SESSION_HEADER]: "not-the-secret" }]) {
          const response = yield* app.send(request("/qadi-cli/config", { headers }));
          expect(response.status).toBe(403);
          expect(yield* Effect.promise(() => response.text())).toBe("");
        }
      }),
    ),
  );

  it.live("never carries a CORS header, on an answer or a refusal", () =>
    Effect.scoped(
      Effect.gen(function* () {
        const app = yield* runningApp();
        const answers = [
          yield* app.send(request("/qadi-cli/config", { headers: { [SESSION_HEADER]: app.secret } })),
          yield* app.send(request("/qadi-cli/config")),
          yield* app.send(request("/")),
        ];
        for (const response of answers) {
          expect([...response.headers.keys()].filter((name) => name.startsWith("access-control-"))).toEqual([]);
        }
      }),
    ),
  );
});

/** The status of `GET /qadi-cli/config` sent with `Host: host`, which `fetch` cannot set: a rebinding page's own request. */
const statusWithHost = (port: number, host: string, secret: string): Effect.Effect<number> =>
  Effect.callback<number>((resume) => {
    const sent = get(
      { host: "127.0.0.1", port, path: "/qadi-cli/config", headers: { host, [SESSION_HEADER]: secret } },
      (response) => {
        response.resume();
        resume(Effect.succeed(response.statusCode ?? 0));
      },
    );
    sent.on("error", (error) => resume(Effect.die(error)));
  });

const SERVING = /^Devtools for 1 upstream at (http:\/\/127\.0\.0\.1:(\d+)\/#s=([A-Za-z0-9_-]{43})) \(loopback only; the link is the key: do not share it\)$/;

describe("qadi devtools: the command", () => {
  it.live.skipIf(belowNodeFloor)(`probes the upstream, prints its line on stderr and the link last on stdout, and serves only to the link (${NODE_FLOOR_REASON})`, () =>
    Effect.scoped(
      Effect.gen(function* () {
        const fixture = yield* fixtureUpstream();
        const run = yield* startDevtools(fixture, []);
        yield* run.until(() => run.out().length === 1);
        const served = SERVING.exec(run.out()[0] ?? "");
        expect(served).not.toBeNull();
        const [, link = "", port = "", secret = ""] = served ?? [];
        expect(run.err()).toEqual([`upstream 1: ${fixture.text} · environment Server · read: granted`]);

        const page = yield* Effect.promise(() => fetch(link.split("#")[0] ?? ""));
        expect(page.status).toBe(200);
        expect(page.headers.get("content-security-policy")).toBe(PAGE_HEADERS["content-security-policy"]);
        const base = `http://127.0.0.1:${port}/qadi-cli/config`;
        const config = yield* Effect.promise(() => fetch(base, { headers: { [SESSION_HEADER]: secret } }));
        expect(config.status).toBe(200);
        expect(yield* Effect.promise(() => config.json())).toEqual({ upstreams: [{ label: fixture.text }] });
        expect((yield* Effect.promise(() => fetch(base))).status).toBe(403);
        // A name that is not the server's own is refused before any route: the rebinding page's request.
        expect(yield* statusWithHost(Number(port), "evil.test", secret)).toBe(421);

        yield* run.stop;
        // The secret is printed once, in the link, and in no other line on either stream.
        expect(run.out()).toHaveLength(1);
        expect(run.err().join("\n")).not.toContain(secret);
        // The server keeps no request log: the requests above reached no stream and no console.
        expect(yield* run.consoleLines).toEqual([]);
        expect(run.err().at(-1)).toBe("stopped");
        expect(codeOf(yield* run.exit)).toBe(130);
      }),
    ),
  );

  it.live("exits 4 with the port-in-use sentence when the port is taken, and prints no link", () =>
    Effect.scoped(
      Effect.gen(function* () {
        const taken = createServer();
        yield* Effect.acquireRelease(
          Effect.callback<void>((resume) => {
            taken.listen({ host: "127.0.0.1", port: 0 }, () => resume(Effect.void));
          }),
          () => Effect.callback<void>((resume) => void taken.close(() => resume(Effect.void))),
        );
        const address = taken.address();
        const port = typeof address === "object" && address !== null ? address.port : -1;
        const fixture = yield* fixtureUpstream();
        const run = yield* startDevtools(fixture, ["--port", String(port)]);
        const exit = yield* run.exit;
        expect(codeOf(exit)).toBe(4);
        expect(run.out()).toEqual([]);
        const failure = Option.getOrUndefined(Exit.findErrorOption(exit));
        expect(failure).toBeInstanceOf(PortInUse);
        expect(failure).toMatchObject({ port });
        expect(Predicate.hasProperty(failure, CliError.userMessage) ? failure[CliError.userMessage] : "").toBe(cliText.portInUse(port));
      }),
    ),
  );

  it.live("refuses before listening when the token cannot read: exit 3, no link", () =>
    Effect.scoped(
      Effect.gen(function* () {
        const fixture = yield* fixtureUpstream();
        const run = yield* startDevtools(fixture, [], {});
        expect(codeOf(yield* run.exit)).toBe(3);
        expect(run.out()).toEqual([]);
      }),
    ),
  );

  it.live("refuses more upstreams than the dock reads with exit 2, before it probes or listens", () =>
    Effect.scoped(
      Effect.gen(function* () {
        const fixture = yield* fixtureUpstream();
        const urls = Array.from({ length: MAX_UPSTREAMS + 1 }, () => fixture.text);
        const run = yield* startDevtools(fixture, urls.slice(1));
        const exit = yield* run.exit;
        expect(codeOf(exit)).toBe(2);
        expect(run.out()).toEqual([]);
        expect(run.err()).toEqual([]);
        expect(fixture.requests).toHaveLength(0);
        const failure = Option.getOrUndefined(Exit.findErrorOption(exit));
        expect(failure).toBeInstanceOf(TooManyUpstreams);
        expect(failure).toMatchObject({ given: MAX_UPSTREAMS + 1, max: MAX_UPSTREAMS });
        expect(Predicate.hasProperty(failure, CliError.userMessage) ? failure[CliError.userMessage] : "").toBe(
          cliText.startup.tooManyUpstreams(MAX_UPSTREAMS + 1, MAX_UPSTREAMS),
        );
      }),
    ),
  );

  it.live.skipIf(belowNodeFloor)(`serves as many upstreams as the dock reads, each listed in the page's configuration (${NODE_FLOOR_REASON})`, () =>
    Effect.scoped(
      Effect.gen(function* () {
        // Each upstream reports an environment of its own, which the command requires.
        const fixtures = yield* Effect.forEach(Array.from({ length: MAX_UPSTREAMS }, (_, i) => i), (i) =>
          fixtureUpstream({ environment: `env-${i}`, prefix: `/u${i}` }),
        );
        const [head = yield* Effect.die("no fixture"), ...rest] = fixtures;
        const run = yield* startDevtools(head, rest.map(({ text }) => text), undefined, LoopbackListener, fixtureFetch(fixtures));
        yield* run.until(() => run.out().length === 1);
        const served = new RegExp(`^Devtools for ${MAX_UPSTREAMS} upstreams at (http://127\\.0\\.0\\.1:\\d+)/#s=([A-Za-z0-9_-]{43}) `).exec(run.out()[0] ?? "");
        expect(served).not.toBeNull();
        const config = yield* Effect.promise(() =>
          fetch(`${served?.[1]}/qadi-cli/config`, { headers: { [SESSION_HEADER]: served?.[2] ?? "" } }).then((response) => response.json()),
        );
        expect(config).toEqual({ upstreams: fixtures.map(({ text }) => ({ label: text })) });
        yield* run.stop;
      }),
    ),
  );

  it.live.each([
    { cause: "EACCES", error: { code: "EACCES" } },
    { cause: "EADDRNOTAVAIL", error: { code: "EADDRNOTAVAIL" } },
    { cause: "ServeError", error: {} },
    { cause: "ServeError", error: "refused" },
  ])("exits 4 with the cause $cause named when the listener fails for another reason than a port in use", ({ cause, error }) =>
    Effect.scoped(
      Effect.gen(function* () {
        const fixture = yield* fixtureUpstream();
        const failing = Layer.succeed(Listener, {
          host: "127.0.0.1",
          layer: () => Layer.effectContext(Effect.fail(new HttpServerError.ServeError({ cause: error }))),
        });
        const run = yield* startDevtools(fixture, ["--port", "80"], undefined, failing);
        const exit = yield* run.exit;
        expect(codeOf(exit)).toBe(4);
        expect(run.out()).toEqual([]);
        const failure = Option.getOrUndefined(Exit.findErrorOption(exit));
        expect(failure).toBeInstanceOf(ListenFailed);
        expect(failure).toMatchObject({ port: 80, cause });
        expect(Predicate.hasProperty(failure, CliError.userMessage) ? failure[CliError.userMessage] : "").toBe(
          cliText.startup.listenFailed(80, cause),
        );
      }),
    ),
  );
});
