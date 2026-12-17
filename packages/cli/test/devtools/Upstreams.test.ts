/**
 * `qadi devtools` over several upstreams (DVCLI-03, ADR-QD-249): each is probed in order, each reports its own environment,
 * and the page's configuration names them in the order they were given.
 */
import { createServer } from "node:http";
import * as NodeHttpServer from "@effect/platform-node/NodeHttpServer";
import { cliText } from "@qadi/devtools";
import { devtoolsPath } from "@qadi/http";
import { describe, expect, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as Predicate from "effect/Predicate";
import * as CliError from "effect/cli/CliError";
import { SESSION_HEADER } from "../../src/IslandContract.ts";
import { Listener } from "../../src/Listener.ts";
import { TERMINAL_CELL_BOUND } from "../../src/Bounds.ts";
import { terminalSafe } from "../../src/TerminalText.ts";
import {
  NoDiagnosticsRoute,
  UpstreamMalformed,
  UpstreamRedirected,
  UpstreamRefused,
  UpstreamUnreachable,
} from "../../src/Upstream.ts";
import { DuplicateEnvironment, UpstreamAt } from "../../src/devtools/Upstreams.ts";
import { FIXTURE_TOKEN, fixtureFetch, fixtureUpstream } from "../support/FixtureUpstream.ts";
import { codeOf, LoopbackListener, startDevtools } from "../support/RunningDevtools.ts";
import type { RunningDevtools } from "../support/RunningDevtools.ts";
import { belowNodeFloor, NODE_FLOOR_REASON } from "../NodeFloor.ts";

const SERVING = /^Devtools for (\d+) upstreams? at (http:\/\/127\.0\.0\.1:\d+)\/#s=([A-Za-z0-9_-]{43}) /;

describe("qadi devtools: two upstreams", () => {
  it.live.skipIf(belowNodeFloor)(`starts both, names each on stderr in order, and lists both labels in the configuration (${NODE_FLOOR_REASON})`, () =>
    Effect.scoped(
      Effect.gen(function* () {
        const server = yield* fixtureUpstream({ environment: "server", prefix: "/api" });
        const edge = yield* fixtureUpstream({ environment: "edge", prefix: "/edge" });
        const run = yield* startDevtools(server, [edge.text], undefined, LoopbackListener, fixtureFetch([server, edge]));
        yield* run.until(() => run.out().length === 1);

        expect(run.err()).toEqual([
          cliText.upstreamLine(1, server.text, "server"),
          cliText.upstreamLine(2, edge.text, "edge"),
        ]);
        const link = run.out()[0] ?? "";
        const served = SERVING.exec(link);
        expect(served).not.toBeNull();
        expect(link).toBe(cliText.servingLine(2, `${served?.[2]}/#s=${served?.[3]}`));

        const config = yield* Effect.promise(() =>
          fetch(`${served?.[2]}/qadi-cli/config`, { headers: { [SESSION_HEADER]: served?.[3] ?? "" } }).then((response) =>
            response.json(),
          ),
        );
        expect(config).toEqual({ upstreams: [{ label: server.text }, { label: edge.text }] });
        yield* run.stop;
      }),
    ),
  );
});

/** A listener that counts how many times the command asked it for a server, and then serves like the bin's. */
const countingListener = (asked: { count: number }): Layer.Layer<Listener> =>
  Layer.succeed(Listener, {
    host: "127.0.0.1",
    layer: (port) => {
      asked.count += 1;
      return NodeHttpServer.layer(createServer, { host: "127.0.0.1", port });
    },
  });

/** How a run first shows what it came to: the exit code of a refusal, or `"served"` once the link is printed. */
const outcomeOf = (run: RunningDevtools): Effect.Effect<number | "served"> =>
  Effect.raceFirst(
    Effect.map(run.exit, (exit) => codeOf(exit)),
    Effect.as(
      run.until(() => run.out().length === 1),
      "served" as const,
    ),
  );

const failureOf = (run: RunningDevtools) =>
  Effect.map(run.exit, (exit) => Option.getOrUndefined(Exit.findErrorOption(exit)));

const messageOf = (failure: unknown): string =>
  Predicate.hasProperty(failure, CliError.userMessage) ? String(failure[CliError.userMessage]) : "";

describe("qadi devtools: each upstream reports its own environment", () => {
  it.live("refuses two upstreams that report one environment with exit 2, and starts no listener", () =>
    Effect.scoped(
      Effect.gen(function* () {
        const first = yield* fixtureUpstream({ environment: "server", prefix: "/a" });
        const second = yield* fixtureUpstream({ environment: "server", prefix: "/b" });
        const asked = { count: 0 };
        const run = yield* startDevtools(first, [second.text], undefined, countingListener(asked), fixtureFetch([first, second]));
        expect(yield* outcomeOf(run)).toBe(2);
        const failure = yield* failureOf(run);
        expect(failure).toBeInstanceOf(DuplicateEnvironment);
        expect(failure).toMatchObject({ i: 1, j: 2, environment: "server" });
        expect(messageOf(failure)).toBe(
          "upstreams 1 and 2 both report environment server: each upstream must report its own environment",
        );
        expect(messageOf(failure)).toBe(cliText.duplicateEnvironment(1, 2, "server"));
        expect(asked.count).toBe(0);
        expect(run.out()).toEqual([]);
        expect(run.err()).toEqual([]);
      }),
    ),
  );

  it.live("names the first pair that collides, the earlier upstream first, and probes none after it", () =>
    Effect.scoped(
      Effect.gen(function* () {
        const one = yield* fixtureUpstream({ environment: "server", prefix: "/a" });
        const two = yield* fixtureUpstream({ environment: "edge", prefix: "/b" });
        const three = yield* fixtureUpstream({ environment: "server", prefix: "/c" });
        const four = yield* fixtureUpstream({ environment: "edge", prefix: "/d" });
        const asked = { count: 0 };
        const run = yield* startDevtools(
          one,
          [two.text, three.text, four.text],
          undefined,
          countingListener(asked),
          fixtureFetch([one, two, three, four]),
        );
        expect(yield* outcomeOf(run)).toBe(2);
        expect(yield* failureOf(run)).toMatchObject({ _tag: "DuplicateEnvironment", i: 1, j: 3, environment: "server" });
        expect(four.requests).toHaveLength(0);
        expect(asked.count).toBe(0);
      }),
    ),
  );

  it.live("writes a hostile environment into the refusal escaped and cut, never raw", () =>
    Effect.scoped(
      Effect.gen(function* () {
        const hostile = `${"x".repeat(80)}\u001b[31m\u202e`;
        const first = yield* fixtureUpstream({ environment: hostile, prefix: "/a" });
        const second = yield* fixtureUpstream({ environment: hostile, prefix: "/b" });
        const run = yield* startDevtools(first, [second.text], undefined, LoopbackListener, fixtureFetch([first, second]));
        expect(yield* outcomeOf(run)).toBe(2);
        const message = messageOf(yield* failureOf(run));
        expect(message).toBe(cliText.duplicateEnvironment(1, 2, terminalSafe(hostile, TERMINAL_CELL_BOUND)));
        expect(message).not.toContain("\u001b");
        expect(message).not.toContain("\u202e");
      }),
    ),
  );

  it.live("admits two upstreams that report no environment, each printed as a blank cell", () =>
    Effect.scoped(
      Effect.gen(function* () {
        const first = yield* fixtureUpstream({ environment: "", prefix: "/a" });
        const second = yield* fixtureUpstream({ environment: "", prefix: "/b" });
        const run = yield* startDevtools(first, [second.text], undefined, LoopbackListener, fixtureFetch([first, second]));
        expect(yield* outcomeOf(run)).toBe("served");
        expect(run.err()).toEqual([
          cliText.upstreamLine(1, first.text, cliText.blankCell),
          cliText.upstreamLine(2, second.text, cliText.blankCell),
        ]);
        yield* run.stop;
      }),
    ),
  );
});

describe("qadi devtools: an upstream that keeps no log", () => {
  it.live("is admitted with no environment, printed as a blank cell, and collides with none", () =>
    Effect.scoped(
      Effect.gen(function* () {
        const source = yield* fixtureUpstream({ environment: "server", prefix: "/src" });
        const answered = yield* Effect.promise(() => source.fetch(`${source.text}${devtoolsPath("diagnostics")}`, { headers: { authorization: `Bearer ${FIXTURE_TOKEN}` } }));
        const wire = yield* Effect.promise(() => answered.json());
        // The wire of a server with no log: the log's identity is the `environment` and `epoch` keys, absent here.
        const { environment: _environment, epoch: _epoch, ...noLog } = wire;
        const reply = () => new Response(JSON.stringify(noLog), { status: 200, headers: { "content-type": "application/json" } });
        const first = yield* fixtureUpstream({ prefix: "/a", respond: reply });
        const second = yield* fixtureUpstream({ environment: "edge", prefix: "/b" });
        const run = yield* startDevtools(first, [second.text], undefined, LoopbackListener, fixtureFetch([first, second]));
        expect(yield* outcomeOf(run)).toBe("served");
        expect(run.err()).toEqual([
          cliText.upstreamLine(1, first.text, cliText.blankCell),
          cliText.upstreamLine(2, second.text, "edge"),
        ]);
        yield* run.stop;
      }),
    ),
  );
});

describe("qadi devtools: an upstream that is no grant is named by its place", () => {
  it.live.each([
    {
      name: "a 403",
      reply: () => new Response(null, { status: 403 }),
      code: 3,
      refusal: new UpstreamRefused({ status: 403 }),
      line: "upstream 2: refused 403: this token cannot read decisions; use a token granted the decisions read",
    },
    {
      name: "a 401",
      reply: () => new Response(null, { status: 401 }),
      code: 3,
      refusal: new UpstreamRefused({ status: 401 }),
      line: "upstream 2: refused 401: this token cannot read decisions; use a token granted the decisions read",
    },
    {
      name: "no diagnostics route",
      reply: () => new Response(null, { status: 404 }),
      code: 3,
      refusal: new NoDiagnosticsRoute(),
      line: `upstream 2: ${cliText.refusals.noDiagnostics}`,
    },
    {
      name: "a redirect",
      reply: () => new Response(null, { status: 302, headers: { location: "https://elsewhere.test/" } }),
      code: 3,
      refusal: new UpstreamRedirected({ status: 302 }),
      line: `upstream 2: ${cliText.refusals.redirected(302)}`,
    },
    {
      name: "a transport failure",
      reply: () => new Error("down"),
      code: 4,
      refusal: new UpstreamUnreachable({ label: "https://fixture.test/b", cause: "TransportError" }),
      line: `upstream 2: ${cliText.refusals.unreachable("https://fixture.test/b", "TransportError")}`,
    },
    {
      name: "a 200 that is no diagnostics wire",
      reply: () => new Response("{}", { status: 200 }),
      code: 5,
      refusal: new UpstreamMalformed({ stage: "Malformed" }),
      line: `upstream 2: ${cliText.refusals.malformed("Malformed")}`,
    },
  ])("exits $code for $name at upstream 2, with its place, starts no listener and probes no later upstream", ({ reply, code, refusal, line }) =>
    Effect.scoped(
      Effect.gen(function* () {
        const first = yield* fixtureUpstream({ environment: "server", prefix: "/a" });
        const second = yield* fixtureUpstream({ environment: "edge", prefix: "/b", respond: reply });
        const third = yield* fixtureUpstream({ environment: "worker", prefix: "/c" });
        const asked = { count: 0 };
        const run = yield* startDevtools(
          first,
          [second.text, third.text],
          undefined,
          countingListener(asked),
          fixtureFetch([first, second, third]),
        );
        expect(yield* outcomeOf(run)).toBe(code);
        const failure = yield* failureOf(run);
        expect(failure).toBeInstanceOf(UpstreamAt);
        expect(failure).toMatchObject({ index: 2, refusal });
        expect(messageOf(failure)).toBe(line);
        expect(messageOf(failure)).toBe(cliText.refusals.prefixed(2, messageOf(refusal)));
        expect(asked.count).toBe(0);
        expect(run.out()).toEqual([]);
        expect(third.requests).toHaveLength(0);
      }),
    ),
  );

  it.live("names the first upstream by its place too", () =>
    Effect.scoped(
      Effect.gen(function* () {
        const first = yield* fixtureUpstream({ prefix: "/a", respond: () => new Response(null, { status: 403 }) });
        const run = yield* startDevtools(first, [], undefined, LoopbackListener, fixtureFetch([first]));
        expect(yield* outcomeOf(run)).toBe(3);
        expect(messageOf(yield* failureOf(run))).toBe("upstream 1: refused 403: this token cannot read decisions; use a token granted the decisions read");
      }),
    ),
  );
});

describe("qadi devtools: no record is stamped with its upstream", () => {
  it.live("hands the page upstream 2's records exactly as that server sent them, each with its own environment", () =>
    Effect.scoped(
      Effect.gen(function* () {
        const server = yield* fixtureUpstream({ environment: "server", prefix: "/a" });
        const edge = yield* fixtureUpstream({ environment: "edge", prefix: "/b" });
        const run = yield* startDevtools(server, [edge.text], undefined, LoopbackListener, fixtureFetch([server, edge]));
        yield* run.until(() => run.out().length === 1);
        const served = SERVING.exec(run.out()[0] ?? "");
        yield* edge.decide({ subject: "alice" });
        const response = yield* Effect.promise(() =>
          fetch(`${served?.[2]}/u/1${devtoolsPath("backlog")}`, { headers: { [SESSION_HEADER]: served?.[3] ?? "" } }),
        );
        const body = yield* Effect.promise(() => response.text());
        expect(body).toBe(edge.bodies.at(-1));
        const records: ReadonlyArray<Record<string, unknown>> = JSON.parse(body);
        expect(records).toHaveLength(1);
        expect(records.map((record) => record["environment"])).toEqual(["edge"]);
        expect(server.requests.filter((request) => request.url.includes("backlog"))).toHaveLength(0);
        yield* run.stop;
      }),
    ),
  );
});
