/**
 * One `qadi mcp` session through the real command line, over a fixture upstream and in-memory standard streams (DVMCP-03).
 *
 * `Command.runWith(qadiCommand)` parses the flags and runs `mcpCommand` as the bin does, so a refusal at startup is the exit code
 * the teardown gives it. No process is spawned and no socket is bound: the fixture's `fetch` stub is the only network.
 */
import * as ConfigProvider from "effect/ConfigProvider";
import * as Deferred from "effect/Deferred";
import * as Effect from "effect/Effect";
import * as Fiber from "effect/Fiber";
import type * as FileSystem from "effect/FileSystem";
import * as Layer from "effect/Layer";
import * as Schema from "effect/Schema";
import * as Sink from "effect/Sink";
import * as Stdio from "effect/Stdio";
import * as Stream from "effect/Stream";
import * as Command from "effect/cli/Command";
import * as TerminalCapabilities from "effect/cli/TerminalCapabilities";
import { exitTeardown } from "../../src/ExitCode.ts";
import { qadiCommand } from "../../src/Program.ts";
import { CliTestServices, cliTestServicesWith } from "../CliTestLayer.ts";
import { FIXTURE_TOKEN } from "./FixtureUpstream.ts";
import type { FixtureUpstream } from "./FixtureUpstream.ts";

const Reply = Schema.Struct({
  jsonrpc: Schema.String,
  id: Schema.optionalKey(Schema.Number),
  result: Schema.optionalKey(Schema.Unknown),
});

const encoder = new TextEncoder();
const decoder = new TextDecoder();

/** One request after the handshake: its method and parameters. Each is numbered from 2, in order, and all are sent at once. */
export interface SessionCall {
  readonly method: string;
  readonly params: Readonly<Record<string, unknown>>;
}

/**
 * What a session answered: its JSON-RPC messages, everything written to stderr and the exit code it ended with.
 *
 * `calls` follow the handshake, and standard input stays open until every one is answered, since closing it interrupts a
 * call that is running. The server runs calls concurrently, so a test that needs one call to finish before the next reads
 * a single call's answer per session. A session that refuses at startup answers no message and ends with the refusal's exit code.
 */
export const mcpSession = (
  fixture: FixtureUpstream,
  flags: ReadonlyArray<string>,
  calls: ReadonlyArray<SessionCall>,
  files?: Layer.Layer<FileSystem.FileSystem>,
) =>
  Effect.gen(function* () {
    const answered = yield* Deferred.make<void>();
    const out: Array<string> = [];
    const err: Array<string> = [];
    const lastId = calls.length + 1;
    const written = (into: Array<string>) => () =>
      Sink.forEach((chunk: string | Uint8Array) =>
        Effect.gen(function* () {
          into.push(typeof chunk === "string" ? chunk : decoder.decode(chunk));
          const text = out.join("");
          if (Array.from({ length: lastId }, (_, index) => index + 1).every((id) => text.includes(`"id":${String(id)}`))) {
            yield* Deferred.succeed(answered, undefined);
          }
        }),
      );
    const requests = [
      {
        jsonrpc: "2.0",
        id: 1,
        method: "initialize",
        params: { protocolVersion: "2025-11-25", capabilities: {}, clientInfo: { name: "test", version: "0" } },
      },
      { jsonrpc: "2.0", method: "notifications/initialized" },
      ...calls.map((call, index) => ({ jsonrpc: "2.0", id: index + 2, method: call.method, params: call.params })),
    ];
    const stdin = Stream.concat(
      Stream.make(encoder.encode(`${requests.map((request) => JSON.stringify(request)).join("\n")}\n`)),
      Stream.fromEffect(Deferred.await(answered)).pipe(Stream.drain),
    );

    // The server ends the fiber that built it, with exit code 0, when its client closes standard input, so it runs on a fiber of its own.
    const server = yield* Command.runWith(qadiCommand, { version: "0.0.0" })(["mcp", fixture.text, ...flags]).pipe(
      Effect.provide(
        Layer.mergeAll(
          files === undefined ? CliTestServices : cliTestServicesWith(files),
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
    return { messages, stdout: out.join(""), err: err.join(""), code, exit };
  });

/** The tool names a session's `tools/list` answer holds, in the order it listed them. */
export const toolNamesOf = (result: unknown): ReadonlyArray<string> =>
  Schema.decodeUnknownSync(Schema.Struct({ tools: Schema.Array(Schema.Struct({ name: Schema.String })) }))(result).tools.map(
    (tool) => tool.name,
  );
