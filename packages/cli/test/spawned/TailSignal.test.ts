/**
 * `qadi tail` as a process: the built bin spawned against an upstream on a real socket, interrupted with SIGINT and read from
 * outside (DVCLI-01; T-127-108, ADR-QD-250).
 *
 * The exit table says an interrupt exits 130 and prints `stopped`; only a real signal reaches the runtime's own handler, which an
 * in-process test replaces, so the number is read here from a process that was really signalled.
 */
import { cliText } from "@qadi/devtools";
import { describe, expect, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import { EXIT_NUMBERS } from "../../src/ExitCode.ts";
import { belowNodeFloor, NODE_FLOOR_REASON } from "../NodeFloor.ts";
import { FIXTURE_TOKEN } from "../support/FixtureUpstream.ts";
import { listeningUpstream } from "../support/ListeningUpstream.ts";
import { assertNoSecret } from "../support/SecretSearch.ts";
import { spawnBin } from "../support/SpawnBin.ts";

const linesOf = (text: string): ReadonlyArray<string> => text.split("\n").filter((line) => line !== "");

/** A line of a stack trace: indentation, `at` and a frame. */
const STACK_FRAME = /^\s+at\s/;

describe.skipIf(belowNodeFloor)(`qadi tail as a process (${NODE_FLOOR_REASON})`, () => {
  it.live("prints held and live records, then exits 130 with the stopped line, no stack trace and its connection closed", () =>
    Effect.scoped(
      Effect.gen(function* () {
        const upstream = yield* listeningUpstream();
        yield* upstream.fixture.decide({ subject: "held-subject", evaluationId: "held-1", at: Date.UTC(2026, 11, 12, 9, 0, 0) });
        const bin = yield* spawnBin(["tail", upstream.url], { QADI_TOKEN: FIXTURE_TOKEN });

        yield* bin.until("the held record and the live state line", () =>
          linesOf(bin.stdout()).length >= 1 && linesOf(bin.stderr()).some((line) => line.startsWith("live: ")),
        );
        // A record made after the stream opened reaches the terminal, so the connection the signal ends was carrying records.
        yield* upstream.fixture.decide({ subject: "live-subject", evaluationId: "live-1", at: Date.UTC(2026, 11, 12, 9, 0, 1) });
        yield* bin.until("the live record", () => bin.stdout().includes("live-subject"));
        expect(upstream.openConnections()).toBeGreaterThan(0);
        expect(bin.alive()).toBe(true);

        yield* bin.signal("SIGINT");
        const ended = yield* bin.exited(5_000);

        expect(ended.code).toBe(130);
        expect(ended.code).toBe(EXIT_NUMBERS.Interrupted);
        expect(ended.signal).toBeNull();
        expect(linesOf(bin.stderr())).toContain(cliText.stateLines.stopped);
        for (const line of [...linesOf(bin.stdout()), ...linesOf(bin.stderr())]) expect([line, STACK_FRAME.test(line)]).toEqual([line, false]);
        expect(bin.stdout()).toContain("held-subject");

        // Nothing of the process is left, and the upstream sees every connection it opened closed.
        expect(bin.alive()).toBe(false);
        yield* Effect.gen(function* () {
          while (upstream.openConnections() > 0) yield* Effect.sleep("5 millis");
        }).pipe(Effect.timeoutOrElse({ duration: "5 seconds", orElse: () => Effect.die("the upstream still holds a connection of the ended process") }));
        expect(upstream.acceptedConnections()).toBeGreaterThan(0);

        // The token was in the process's environment, and in no byte it wrote.
        assertNoSecret(
          [
            { stream: "stdout", text: bin.stdout() },
            { stream: "stderr", text: bin.stderr() },
          ],
          [FIXTURE_TOKEN],
        );
      }),
    ),
    60_000,
  );

  it.live("refuses a QADI_TOKEN no header can carry with exit 2 before any request, naming no byte of it", () =>
    Effect.scoped(
      Effect.gen(function* () {
        const upstream = yield* listeningUpstream();
        const bin = yield* spawnBin(["tail", upstream.url], { QADI_TOKEN: `${FIXTURE_TOKEN}\ninjected` });
        const ended = yield* bin.exited(10_000);

        expect(ended.code).toBe(EXIT_NUMBERS.Usage);
        expect(linesOf(bin.stderr()).map((line) => line.trim())).toContain(cliText.startup.tokenMalformed);
        expect(bin.stdout()).toBe("");
        expect(upstream.acceptedConnections()).toBe(0);
        assertNoSecret(
          [
            { stream: "stdout", text: bin.stdout() },
            { stream: "stderr", text: bin.stderr() },
          ],
          [FIXTURE_TOKEN],
        );
      }),
    ),
    60_000,
  );
});
