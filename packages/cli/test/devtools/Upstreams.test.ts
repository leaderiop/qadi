/**
 * `qadi devtools` over several upstreams (DVCLI-03, ADR-QD-249): each is probed in order, each reports its own environment,
 * and the page's configuration names them in the order they were given.
 */
import { cliText } from "@qadi/devtools";
import { describe, expect, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import { SESSION_HEADER } from "../../src/IslandContract.ts";
import { fixtureFetch, fixtureUpstream } from "../support/FixtureUpstream.ts";
import { LoopbackListener, startDevtools } from "../support/RunningDevtools.ts";

const SERVING = /^Devtools for (\d+) upstreams? at (http:\/\/127\.0\.0\.1:\d+)\/#s=([A-Za-z0-9_-]{43}) /;

describe("qadi devtools: two upstreams", () => {
  it.live("starts both, names each on stderr in order, and lists both labels in the configuration", () =>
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
