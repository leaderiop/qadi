import { describe, expect, it } from "@effect/vitest";
import * as ConfigProvider from "effect/ConfigProvider";
import * as Effect from "effect/Effect";
import * as Fiber from "effect/Fiber";
import * as Layer from "effect/Layer";
import * as Command from "effect/cli/Command";
import * as TerminalCapabilities from "effect/cli/TerminalCapabilities";
import { qadiCommand } from "../src/Program.ts";
import { CliTestServices } from "./CliTestLayer.ts";
import { FIXTURE_TOKEN, fixtureUpstream } from "./support/FixtureUpstream.ts";
import type { FixtureUpstream, FixtureUpstreamOptions } from "./support/FixtureUpstream.ts";
import { stdioCapture } from "./support/SecretSearch.ts";

/** 2026-12-10 10:02:14.311 UTC, the stamp the example line of the UI-SPEC shows. */
const AT = Date.UTC(2026, 11, 10, 10, 2, 14, 311);

const EVALUATION_ID = "ev_7c1d2e9a40f84b1c";

/** One line of `tail`, as the UI-SPEC lays it out: two spaces between fields, the verdict padded to 11. */
const line = (fields: {
  readonly time?: string;
  readonly verdict: string;
  readonly subject: string;
  readonly action: string;
  readonly resource: string;
  readonly policy?: string;
  readonly id?: string;
}): string =>
  [
    fields.time ?? "10:02:14.311",
    fields.verdict.padEnd(11),
    fields.subject,
    fields.action,
    fields.resource,
    fields.policy ?? "inline",
    fields.id ?? EVALUATION_ID,
  ].join("  ");

interface TailOptions {
  readonly canColor?: boolean;
  readonly env?: Record<string, string>;
}

/** What a running `tail` has written so far, and the means to end it. */
interface RunningTail {
  readonly out: () => ReadonlyArray<string>;
  readonly err: () => ReadonlyArray<string>;
  /** Waits until `check` holds of the two streams, or fails the test after ten seconds. */
  readonly until: (check: () => boolean) => Effect.Effect<void>;
  /** Interrupts the command, as a SIGINT does, and waits for its finalizers. */
  readonly stop: Effect.Effect<void>;
  readonly exit: Effect.Effect<unknown>;
}

const linesOf = (chunks: ReadonlyArray<string>): ReadonlyArray<string> =>
  chunks.join("").split("\n").filter((text) => text !== "");

/** Starts `qadi tail` against the fixture, in a zone of UTC, with the fixture's token unless the case sets its own environment. */
const startTail = (
  fixture: FixtureUpstream,
  args: ReadonlyArray<string>,
  options: TailOptions = {},
): Effect.Effect<RunningTail> =>
  Effect.gen(function* () {
    const capture = stdioCapture();
    const program = Command.runWith(qadiCommand, { version: "0.0.0" })(["tail", fixture.text, ...args]).pipe(
      Effect.provide(
        Layer.mergeAll(
          CliTestServices,
          capture.layer,
          fixture.fetchLayer,
          ConfigProvider.layer(ConfigProvider.fromEnvRecord(options.env ?? { QADI_TOKEN: FIXTURE_TOKEN })),
          Layer.succeed(TerminalCapabilities.TerminalCapabilities, {
            canColor: options.canColor ?? false,
            canAnimate: false,
            canPrompt: false,
          }),
        ),
      ),
    );
    const fiber = yield* Effect.forkChild(Effect.exit(program));
    return {
      out: () => linesOf(capture.out),
      err: () => linesOf(capture.err),
      until: (check) =>
        Effect.gen(function* () {
          while (!check()) yield* Effect.sleep("5 millis");
        }).pipe(Effect.timeoutOrElse({ duration: "10 seconds", orElse: () => Effect.die(`tail did not reach the state the test waits for; stdout ${JSON.stringify(linesOf(capture.out))}, stderr ${JSON.stringify(linesOf(capture.err))}`) })),
      stop: Effect.asVoid(Fiber.interrupt(fiber)),
      exit: Fiber.join(fiber),
    };
  });

const withFixture = <A, E>(
  options: FixtureUpstreamOptions,
  body: (fixture: FixtureUpstream) => Effect.Effect<A, E>,
) => Effect.scoped(Effect.flatMap(fixtureUpstream(options), body));

describe("qadi tail", () => {
  it.live("prints one denial's line on stdout and its states on stderr, then stops on an interrupt", () =>
    withFixture({}, (fixture) =>
      Effect.gen(function* () {
        yield* fixture.decide({
          subject: "alice",
          action: "docs.delete",
          resource: { id: "doc-1" },
          evaluationId: EVALUATION_ID,
          at: AT,
        });
        const tail = yield* startTail(fixture, []);
        yield* tail.until(() => tail.err().some((text) => text.startsWith("live: following")));
        yield* tail.stop;
        expect(tail.out()).toEqual([line({ verdict: "DENY", subject: "alice", action: "docs.delete", resource: "doc-1" })]);
        expect(tail.err()).toEqual([
          `connecting to ${fixture.text}`,
          "read: granted · environment Server",
          "1 of 20 requested records were held; live records follow.",
          `live: following ${fixture.text}`,
          "stopped",
        ]);
      }),
    ),
  );
});
