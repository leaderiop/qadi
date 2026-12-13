import { decodeStoredRecordString } from "@qadi/core";
import { describe, expect, it } from "@effect/vitest";
import * as ConfigProvider from "effect/ConfigProvider";
import * as Effect from "effect/Effect";
import * as Fiber from "effect/Fiber";
import * as Layer from "effect/Layer";
import * as Exit from "effect/Exit";
import * as Result from "effect/Result";
import * as Command from "effect/cli/Command";
import * as TerminalCapabilities from "effect/cli/TerminalCapabilities";
import { exitTeardown } from "../src/ExitCode.ts";
import { qadiCommand } from "../src/Program.ts";
import { CliTestServices } from "./CliTestLayer.ts";
import { FIXTURE_TOKEN, fixtureUpstream } from "./support/FixtureUpstream.ts";
import type { FixtureUpstream, FixtureUpstreamOptions } from "./support/FixtureUpstream.ts";
import { HOSTILE_STRINGS } from "./support/HostileCorpus.ts";
import { assertNoSecret, stdioCapture } from "./support/SecretSearch.ts";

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

/** A line's subject: the fields are separated by two spaces and the verdict is padded, so any run of two or more. */
const subjectOf = (text: string): string => text.split(/ {2,}/)[2] ?? "";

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
  readonly exit: Effect.Effect<Exit.Exit<unknown, unknown>>;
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

  describe("the backlog", () => {
    const backlogRun = (held: number, args: ReadonlyArray<string>) =>
      withFixture({}, (fixture) =>
        Effect.gen(function* () {
          for (let index = 0; index < held; index++) {
            yield* fixture.decide({
              subject: `user-${index}`,
              evaluationId: `ev_${String(index).padStart(16, "0")}`,
              at: AT + index * 1000,
            });
          }
          const tail = yield* startTail(fixture, args);
          yield* tail.until(() => tail.err().some((text) => text.startsWith("live: following")));
          yield* tail.stop;
          return tail;
        }),
      );

    it.live("says every requested record was held, and prints them oldest first", () =>
      Effect.gen(function* () {
        const tail = yield* backlogRun(5, ["--backlog", "5"]);
        expect(tail.err()[2]).toBe("5 held records shown; live records follow.");
        expect(tail.out().map((text) => subjectOf(text))).toEqual(["user-0", "user-1", "user-2", "user-3", "user-4"]);
      }),
    );

    it.live("says how many of the asked records the server held", () =>
      Effect.gen(function* () {
        const tail = yield* backlogRun(3, ["--backlog", "5"]);
        expect(tail.err()[2]).toBe("3 of 5 requested records were held; live records follow.");
        expect(tail.out()).toHaveLength(3);
      }),
    );

    it.live("prints only the last records of a longer log", () =>
      Effect.gen(function* () {
        const tail = yield* backlogRun(5, ["--backlog", "2"]);
        expect(tail.err()[2]).toBe("2 held records shown; live records follow.");
        expect(tail.out().map((text) => subjectOf(text))).toEqual(["user-3", "user-4"]);
      }),
    );

    it.live("says an empty server holds no records yet", () =>
      Effect.gen(function* () {
        const tail = yield* backlogRun(0, []);
        expect(tail.err()[2]).toBe("The server holds no records yet; live records follow.");
        expect(tail.out()).toEqual([]);
      }),
    );

    it.live("prints no backlog and no backlog sentence for --backlog 0", () =>
      Effect.gen(function* () {
        const tail = yield* backlogRun(3, ["--backlog", "0"]);
        expect(tail.out()).toEqual([]);
        expect(tail.err().some((text) => text.includes("live records follow"))).toBe(false);
      }),
    );
  });

  describe("refusals and their exit codes", () => {
    const codeOf = (exit: Exit.Exit<unknown, unknown>): number => {
      let code = -1;
      exitTeardown(exit, (number) => {
        code = number;
      });
      return code;
    };

    const refused = (respond: NonNullable<FixtureUpstreamOptions["respond"]>) =>
      withFixture({ respond }, (fixture) =>
        Effect.gen(function* () {
          const tail = yield* startTail(fixture, []);
          const exit = yield* tail.exit;
          return { code: codeOf(exit), out: tail.out(), err: tail.err() };
        }),
      );

    it.live.each([401, 403])("exits 3 for a %i and prints nothing on stdout", (status) =>
      Effect.gen(function* () {
        const run = yield* refused(() => new Response("no", { status }));
        expect(run.code).toBe(3);
        expect(run.out).toEqual([]);
      }),
    );

    it.live("exits 3 for a redirect, which is not followed", () =>
      Effect.gen(function* () {
        const run = yield* refused(
          () => new Response(null, { status: 302, headers: { location: "https://elsewhere.test/login" } }),
        );
        expect(run.code).toBe(3);
      }),
    );

    it.live.each([500, 503, 408, 429])("exits 4 for a %i, a server that could not answer now", (status) =>
      Effect.gen(function* () {
        const run = yield* refused(() => new Response("<html>down</html>", { status }));
        expect(run.code).toBe(4);
        expect(run.out).toEqual([]);
      }),
    );

    it.live("exits 3 when the server has no diagnostics route", () =>
      Effect.gen(function* () {
        const run = yield* refused(() => new Response(null, { status: 404 }));
        expect(run.code).toBe(3);
      }),
    );

    it.live("exits 4 when the socket closes", () =>
      Effect.gen(function* () {
        const run = yield* refused(() => new TypeError("fetch failed"));
        expect(run.code).toBe(4);
      }),
    );

    it.live("exits 5 when a 200 is not the wire", () =>
      Effect.gen(function* () {
        const run = yield* refused(() => new Response("<html>sign in</html>", { status: 200 }));
        expect(run.code).toBe(5);
      }),
    );

    it.live("exits 3 when the stream is refused after a granted read, and says so", () =>
      withFixture({}, (fixture) =>
        Effect.gen(function* () {
          const tail = yield* startTail(fixture, []);
          yield* tail.until(() => tail.err().some((text) => text.startsWith("live: following")));
          fixture.setPermissions([]);
          fixture.cutStreams();
          const exit = yield* tail.exit;
          expect(codeOf(exit)).toBe(3);
          expect(tail.out()).toEqual([]);
        }),
      ),
    );
  });

  describe("usage", () => {
    it.live.each(["-1", "10001", "abc"])("exits 2 for --backlog %s, before any request", (value) =>
      withFixture({}, (fixture) =>
        Effect.gen(function* () {
          const tail = yield* startTail(fixture, ["--backlog", value]);
          const exit = yield* tail.exit;
          let code = -1;
          exitTeardown(exit, (number) => {
            code = number;
          });
          expect(code).toBe(2);
          expect(fixture.requests).toEqual([]);
        }),
      ),
    );
  });

  describe("a connection that drops", () => {
    it.live("states the retry and the resume point, then follows, and prints no record twice", () =>
      withFixture({}, (fixture) =>
        Effect.gen(function* () {
          yield* fixture.decide({ subject: "first", evaluationId: "ev_0000000000000001", at: AT });
          const tail = yield* startTail(fixture, []);
          yield* tail.until(() => tail.err().some((text) => text.startsWith("live: following")));
          fixture.cutStreams();
          yield* tail.until(() => tail.err().some((text) => text.startsWith("reconnected:")));
          yield* fixture.decide({ subject: "second", evaluationId: "ev_0000000000000002", at: AT + 1000 });
          yield* tail.until(() => tail.out().length >= 2);
          yield* tail.stop;
          expect(tail.err().some((text) => /^disconnected: retrying in \d+ (ms|s)(, from record \S+)?$/.test(text))).toBe(true);
          expect(tail.err().filter((text) => text === `reconnected: following ${fixture.text}`)).toHaveLength(1);
          expect(tail.out().map((text) => subjectOf(text))).toEqual(["first", "second"]);
        }),
      ),
    );

    it.live("states a gap in the dropped words and never reads zero", () =>
      withFixture({ capacity: 2 }, (fixture) =>
        Effect.gen(function* () {
          yield* fixture.decide({ subject: "first", evaluationId: "ev_0000000000000001", at: AT });
          const tail = yield* startTail(fixture, []);
          yield* tail.until(() => tail.err().some((text) => text.startsWith("live: following")));
          fixture.cutStreams();
          for (let index = 2; index <= 6; index++) {
            yield* fixture.decide({ subject: `user-${index}`, evaluationId: `ev_000000000000000${index}`, at: AT + index * 1000 });
          }
          yield* tail.until(() => tail.err().some((text) => text.startsWith("reconnected:")));
          yield* tail.until(() => tail.err().some((text) => /lost|gap|dropped/.test(text)));
          yield* tail.stop;
          const drops = tail.err().filter((text) => /lost|gap|dropped/.test(text));
          expect(drops.length).toBeGreaterThan(0);
          for (const text of drops) expect(text).not.toMatch(/\b0 dropped\b/);
        }),
      ),
    );
  });

  describe("filters", () => {
    const filtered = (args: ReadonlyArray<string>, options: FixtureUpstreamOptions = {}) =>
      withFixture(options, (fixture) =>
        Effect.gen(function* () {
          yield* fixture.decide({ subject: "alice", evaluationId: "ev_0000000000000001", at: AT });
          yield* fixture.decide({ subject: "bob", allowed: true, evaluationId: "ev_0000000000000002", at: AT + 1000 });
          const tail = yield* startTail(fixture, args);
          yield* tail.until(() => tail.err().some((text) => text.startsWith("live: following")));
          yield* fixture.decide({ subject: "alice", evaluationId: "ev_0000000000000003", at: AT + 2000 });
          yield* fixture.decide({ subject: "carol", allowed: true, evaluationId: "ev_0000000000000004", at: AT + 3000 });
          yield* Effect.sleep("100 millis");
          yield* tail.stop;
          return tail.out().map((text) => subjectOf(text));
        }),
      );

    it.live("--verdict deny hides an allow, in the backlog and live", () =>
      Effect.gen(function* () {
        expect(yield* filtered(["--verdict", "deny"])).toEqual(["alice", "alice"]);
      }),
    );

    it.live("--verdict allow hides a denial", () =>
      Effect.gen(function* () {
        expect(yield* filtered(["--verdict", "allow"])).toEqual(["bob", "carol"]);
      }),
    );

    it.live("--environment hides a record of another environment", () =>
      Effect.gen(function* () {
        expect(yield* filtered(["--environment", "edge"])).toEqual([]);
        expect(yield* filtered(["--environment", "Server"])).toHaveLength(4);
      }),
    );

    it.live("--text matches the subject", () =>
      Effect.gen(function* () {
        expect(yield* filtered(["--text", "carol"])).toEqual(["carol"]);
      }),
    );
  });

  describe("--json", () => {
    it.live("writes one stored record per line that decodes through the sink codec, with no escape byte", () =>
      withFixture({}, (fixture) =>
        Effect.gen(function* () {
          yield* fixture.decide({ subject: "alice", evaluationId: "ev_0000000000000001", at: AT });
          yield* fixture.decide({ subject: "bob", allowed: true, evaluationId: "ev_0000000000000002", at: AT + 1000 });
          const tail = yield* startTail(fixture, ["--json"], { canColor: true });
          yield* tail.until(() => tail.err().some((text) => text.includes("live: following")));
          yield* tail.stop;
          expect(tail.out()).toHaveLength(2);
          for (const text of tail.out()) {
            expect(text).not.toContain("\u001b");
            expect(Result.isSuccess(decodeStoredRecordString(text))).toBe(true);
          }
        }),
      ),
    );

    it.live("keeps the state lines on stderr", () =>
      withFixture({}, (fixture) =>
        Effect.gen(function* () {
          const tail = yield* startTail(fixture, ["--json"]);
          yield* tail.until(() => tail.err().some((text) => text.startsWith("live: following")));
          yield* tail.stop;
          expect(tail.out()).toEqual([]);
          expect(tail.err()[0]).toBe(`connecting to ${fixture.text}`);
        }),
      ),
    );
  });

  describe("hostile record text", () => {
    it.live.each(HOSTILE_STRINGS)("prints $name only as escapes, one line, with the cell capped", ({ text }) =>
      withFixture({}, (fixture) =>
        Effect.gen(function* () {
          yield* fixture.decide({ subject: text, action: text, resource: { id: text }, evaluationId: EVALUATION_ID, at: AT });
          const tail = yield* startTail(fixture, [], { canColor: false });
          yield* tail.until(() => tail.err().some((entry) => entry.startsWith("live: following")));
          yield* tail.stop;
          expect(tail.out()).toHaveLength(1);
          expect(tail.out()[0]).not.toMatch(/[\p{Cc}\p{Cf}]/u);
          for (const cell of (tail.out()[0] ?? "").split(/ {2,}/)) expect([...cell].length).toBeLessThanOrEqual(64);
        }),
      ),
    );

    it.live("writes no escape byte but its own, with colour on", () =>
      withFixture({}, (fixture) =>
        Effect.gen(function* () {
          yield* fixture.decide({ subject: "\u001b[31mALLOW\u001b[0m", evaluationId: EVALUATION_ID, at: AT });
          const tail = yield* startTail(fixture, [], { canColor: true });
          yield* tail.until(() => tail.err().some((entry) => entry.includes("live: following")));
          yield* tail.stop;
          const own = tail.out().join("\n").replace(new RegExp(`${"\u001b"}\\[[0-9;]*m`, "g"), "");
          expect(own).not.toContain("\u001b");
          expect(tail.out().join("\n")).toContain("\\u{1b}");
        }),
      ),
    );

    it.live("caps a cell at 64 code points, a 64-point subject whole and a 65-point one with an ellipsis", () =>
      withFixture({}, (fixture) =>
        Effect.gen(function* () {
          yield* fixture.decide({ subject: "s".repeat(64), evaluationId: "ev_0000000000000001", at: AT });
          yield* fixture.decide({ subject: "t".repeat(65), evaluationId: "ev_0000000000000002", at: AT + 1000 });
          const tail = yield* startTail(fixture, []);
          yield* tail.until(() => tail.err().some((entry) => entry.startsWith("live: following")));
          yield* tail.stop;
          const subjects = tail.out().map((text) => subjectOf(text) ?? "");
          expect(subjects[0]).toBe("s".repeat(64));
          expect(subjects[1]).toBe(`${"t".repeat(63)}…`);
        }),
      ),
    );
  });

  describe("secrets", () => {
    it.live("a run with a token writes it nowhere, served bodies included", () =>
      withFixture({}, (fixture) =>
        Effect.gen(function* () {
          yield* fixture.decide({ subject: "alice", evaluationId: EVALUATION_ID, at: AT });
          const tail = yield* startTail(fixture, []);
          yield* tail.until(() => tail.err().some((text) => text.startsWith("live: following")));
          yield* tail.stop;
          assertNoSecret(
            [
              { stream: "stdout", text: tail.out().join("\n") },
              { stream: "stderr", text: tail.err().join("\n") },
              { stream: "served", text: fixture.bodies.join("\n") },
            ],
            [FIXTURE_TOKEN, `Bearer ${FIXTURE_TOKEN}`],
          );
        }),
      ),
    );

    it.live("a refused run writes no token either", () =>
      withFixture({ respond: () => new Response(`you sent ${FIXTURE_TOKEN}`, { status: 403 }) }, (fixture) =>
        Effect.gen(function* () {
          const tail = yield* startTail(fixture, []);
          yield* tail.exit;
          assertNoSecret(
            [
              { stream: "stdout", text: tail.out().join("\n") },
              { stream: "stderr", text: tail.err().join("\n") },
            ],
            [FIXTURE_TOKEN, `Bearer ${FIXTURE_TOKEN}`],
          );
        }),
      ),
    );
  });
});
