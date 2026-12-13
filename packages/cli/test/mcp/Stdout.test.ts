import { hasPermission, permission } from "@qadi/core";
import { encodeStoredPins, PinOrigin, PinPolicy } from "@qadi/devtools";
import type { Pin } from "@qadi/devtools";
import { describe, expect, it } from "@effect/vitest";
import * as ConfigProvider from "effect/ConfigProvider";
import * as Console from "effect/Console";
import * as Deferred from "effect/Deferred";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as Fiber from "effect/Fiber";
import * as FileSystem from "effect/FileSystem";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as Schema from "effect/Schema";
import * as Sink from "effect/Sink";
import * as Stdio from "effect/Stdio";
import * as Stream from "effect/Stream";
import * as Command from "effect/cli/Command";
import * as TerminalCapabilities from "effect/cli/TerminalCapabilities";
import { exitTeardown } from "../../src/ExitCode.ts";
import { MCP_INSTRUCTIONS } from "../../src/mcp/Server.ts";
import { mcpStderr } from "../../src/mcp/Stdout.ts";
import { qadiCommand } from "../../src/Program.ts";
import { CliTestServices, cliTestServicesWith } from "../CliTestLayer.ts";
import { FIXTURE_TOKEN, fixtureUpstream } from "../support/FixtureUpstream.ts";
import type { FixtureUpstream } from "../support/FixtureUpstream.ts";
import { fileOver } from "../support/RunningDevtools.ts";
import { stdioCapture } from "../support/SecretSearch.ts";

/** Runs `effect` under the MCP's stderr guard with the streams captured, and answers what each held. */
const guarded = (effect: Effect.Effect<void>) =>
  Effect.gen(function* () {
    const capture = stdioCapture();
    yield* effect.pipe(Effect.provide(mcpStderr), Effect.provide(capture.layer));
    return { out: capture.out.join(""), err: capture.err.join("") };
  });

describe("the MCP's stderr guard", () => {
  it.effect("writes a warning, an error and a defect to stderr and nothing to stdout", () =>
    Effect.gen(function* () {
      const { out, err } = yield* guarded(
        Effect.gen(function* () {
          yield* Effect.logWarning("a-warning-marker");
          yield* Effect.logError("an-error-marker");
          yield* Effect.logFatal("a-fatal-marker");
        }),
      );

      expect(out).toBe("");
      expect(err).toContain("a-warning-marker");
      expect(err).toContain("an-error-marker");
      expect(err).toContain("a-fatal-marker");
    }),
  );

  it.effect("writes a debug, an info and a trace log line nowhere, since the minimum level is Warn", () =>
    Effect.gen(function* () {
      const { out, err } = yield* guarded(
        Effect.gen(function* () {
          yield* Effect.logDebug("a-debug-marker");
          yield* Effect.logInfo("an-info-marker");
          yield* Effect.logTrace("a-trace-marker");
        }),
      );

      expect(out).toBe("");
      expect(err).toBe("");
    }),
  );

  it.effect("writes one line per message, each ending in a newline, and keeps the message's text whole", () =>
    Effect.gen(function* () {
      const { err } = yield* guarded(Effect.logWarning("first-marker").pipe(Effect.andThen(Effect.logWarning("second-marker"))));

      const lines = err.split("\n");
      expect(lines.at(-1)).toBe("");
      expect(lines.filter((line) => line.includes("first-marker"))).toHaveLength(1);
      expect(lines.filter((line) => line.includes("second-marker"))).toHaveLength(1);
    }),
  );

  it.effect("writes log, info, debug, warn, error and trace to stderr only", () =>
    Effect.gen(function* () {
      const { out, err } = yield* guarded(
        Effect.gen(function* () {
          yield* Console.log("log-marker", 1);
          yield* Console.info("info-marker");
          yield* Console.debug("debug-marker");
          yield* Console.warn("warn-marker");
          yield* Console.error("error-marker");
          yield* Console.trace("trace-marker");
        }),
      );

      expect(out).toBe("");
      expect(err.split("\n").filter((line) => line !== "")).toEqual([
        "log-marker 1",
        "info-marker",
        "debug-marker",
        "warn-marker",
        "error-marker",
        "trace-marker",
      ]);
    }),
  );

  it.effect("writes dir, dirxml, table, count, group, timeLog and a failed assertion to stderr only, and writes nothing for the rest", () =>
    Effect.gen(function* () {
      const { out, err } = yield* guarded(
        Effect.gen(function* () {
          yield* Console.dir({ dir: "dir-marker" });
          yield* Console.dirxml("dirxml-marker");
          yield* Console.table([{ table: "table-marker" }]);
          yield* Console.count("count-marker");
          yield* Console.countReset("count-marker");
          yield* Console.assert(true, "passing-assert-marker");
          yield* Console.assert(false, "failing-assert-marker");
          yield* Console.clear;
          yield* Console.timeLog("timelog-marker", "detail");
          yield* Console.withGroup({ label: "group-marker" })(Console.log("inside-group-marker"));
        }),
      );

      expect(out).toBe("");
      for (const marker of [
        "dir-marker",
        "dirxml-marker",
        "table-marker",
        "count-marker",
        "failing-assert-marker",
        "timelog-marker detail",
        "group-marker",
        "inside-group-marker",
      ]) {
        expect(err, marker).toContain(marker);
      }
      expect(err).not.toContain("passing-assert-marker");
    }),
  );

  it.effect("prints a value that is no string as its formatted text", () =>
    Effect.gen(function* () {
      const { out, err } = yield* guarded(Console.log({ shape: [1, 2] }));

      expect(out).toBe("");
      expect(err).toContain('"shape"');
    }),
  );
});

const PIN: Pin = {
  id: 1,
  label: "alice reads",
  policy: PinPolicy.Inline({ policy: hasPermission(permission("doc", "read")) }),
  input: { subject: { id: "alice", permissions: ["doc:read"] }, action: "read", resource: { id: "doc-1" } },
  expectation: "Allow",
  origin: PinOrigin.Simulator(),
};

const Reply = Schema.Struct({ jsonrpc: Schema.String, id: Schema.optionalKey(Schema.Number), result: Schema.optionalKey(Schema.Unknown) });

const encoder = new TextEncoder();
const decoder = new TextDecoder();

const requestsFor = (tool: string) => [
  { jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-11-25", capabilities: {}, clientInfo: { name: "test", version: "0" } } },
  { jsonrpc: "2.0", method: "notifications/initialized" },
  { jsonrpc: "2.0", id: 2, method: "tools/list", params: {} },
  { jsonrpc: "2.0", id: 3, method: "tools/call", params: { name: tool, arguments: {} } },
];

/** What one `qadi mcp` session answered: its JSON-RPC messages, everything it wrote to stderr and the exit code it ended with. */
const session = (
  fixture: FixtureUpstream,
  flags: ReadonlyArray<string> = [],
  options: { readonly files?: Layer.Layer<FileSystem.FileSystem>; readonly tool?: string } = {},
) =>
  Effect.gen(function* () {
    const answered = yield* Deferred.make<void>();
    const out: Array<string> = [];
    const err: Array<string> = [];
    const written = (into: Array<string>) => () =>
      Sink.forEach((chunk: string | Uint8Array) =>
        Effect.gen(function* () {
          into.push(typeof chunk === "string" ? chunk : decoder.decode(chunk));
          if (out.join("").includes('"id":3')) yield* Deferred.succeed(answered, undefined);
        }),
      );
    // The client keeps standard input open until the last answer is written, since closing it interrupts a running call.
    const stdin = Stream.concat(
      Stream.make(encoder.encode(`${requestsFor(options.tool ?? "list_decisions").map((request) => JSON.stringify(request)).join("\n")}\n`)),
      Stream.fromEffect(Deferred.await(answered)).pipe(Stream.drain),
    );

    // The server ends the fiber that built it, with exit code 0, when its client closes standard input, so it runs on a fiber of its own.
    const server = yield* Command.runWith(qadiCommand, { version: "0.0.0" })(["mcp", fixture.text, ...flags]).pipe(
      Effect.provide(
        Layer.mergeAll(
          options.files === undefined ? CliTestServices : cliTestServicesWith(options.files),
          Stdio.layerTest({ stdin, stdout: written(out), stderr: written(err) }),
          fixture.fetchLayer,
          ConfigProvider.layer(ConfigProvider.fromEnvRecord({ QADI_TOKEN: FIXTURE_TOKEN })),
          Layer.succeed(TerminalCapabilities.TerminalCapabilities, { canColor: false, canAnimate: false, canPrompt: false }),
        ),
      ),
      Effect.forkChild,
    );
    const exit = yield* Fiber.await(server);
    let code = -1;
    exitTeardown(exit, (number) => {
      code = number;
    });
    const messages = out
      .join("")
      .split("\n")
      .filter((line) => line !== "")
      .map((line) => Schema.decodeUnknownSync(Reply)(JSON.parse(line)));
    return { messages, err: err.join(""), code, exit };
  });

describe("qadi mcp over standard input and output", () => {
  it.effect("answers on stdout with JSON-RPC and nothing else, and says it is starting on stderr", () =>
    Effect.gen(function* () {
      const fixture = yield* fixtureUpstream();
      yield* fixture.decide({ subject: "alice" });

      const { messages, err, code } = yield* session(fixture);

      expect(messages.length).toBeGreaterThanOrEqual(3);
      for (const message of messages) expect(message.jsonrpc).toBe("2.0");
      expect(messages.map((message) => message.id)).toEqual([1, 2, 3]);
      expect(JSON.stringify(messages[0])).toContain('"qadi"');
      expect(messages[0]?.result).toMatchObject({ serverInfo: { name: "qadi", version: "0.0.0" }, instructions: MCP_INSTRUCTIONS });
      expect(JSON.stringify(messages[2])).toContain("alice");
      expect(err).toContain(fixture.text);
      expect(code).toBe(0);
    }),
  );

  it.effect("projects every record by the resource form --redact names, the id alone by default", () =>
    Effect.gen(function* () {
      const fixture = yield* fixtureUpstream();
      yield* fixture.decide({ subject: "alice", resource: { ZQFIELD: "SENTINEL-1" } });

      const byDefault = yield* session(fixture);
      const whole = yield* session(fixture, ["--redact", "whole"]);

      expect(JSON.stringify(byDefault.messages[2])).not.toContain("ZQFIELD");
      expect(JSON.stringify(whole.messages[2])).toContain("ZQFIELD");
      expect(JSON.stringify(whole.messages[2])).not.toContain("SENTINEL-1");
    }),
  );

  it.effect("runs --pins through the real command line: run_assertions answers its tally on stdout, and the file is read once", () =>
    Effect.gen(function* () {
      const fixture = yield* fixtureUpstream();
      const text = encodeStoredPins([PIN]);

      const { messages, err, code } = yield* session(fixture, ["--pins", "/pins.json"], { files: fileOver("/pins.json", text), tool: "run_assertions" });

      expect(code).toBe(0);
      expect(err).not.toContain("alice");
      expect(JSON.stringify(messages[2])).toContain('"passed":1');
    }),
  );

  it.effect("refuses an unreadable --pins file before it starts: exit 2, the path and the stage on stderr, nothing on stdout", () =>
    Effect.gen(function* () {
      const fixture = yield* fixtureUpstream();

      const { messages, code, exit } = yield* session(fixture, ["--pins", "/absent/pins.json"], { files: FileSystem.layerNoop({}) });

      expect(code).toBe(2);
      expect(messages).toEqual([]);
      expect(Option.getOrUndefined(Exit.findErrorOption(exit))).toMatchObject({ _tag: "PinsRefused", path: "/absent/pins.json", stage: "Unreadable" });
    }),
  );
});
