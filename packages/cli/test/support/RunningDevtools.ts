/**
 * A running `qadi devtools`, started in a test: the real command over a fixture upstream, listening on an ephemeral port of
 * 127.0.0.1 and closed with the test's scope (DVCLI-03).
 *
 * The page is served from the real `island-dist`, so this is the one test layer with the platform's file system.
 */
import { createServer } from "node:http";
import * as NodeFileSystem from "@effect/platform-node/NodeFileSystem";
import * as NodeHttpServer from "@effect/platform-node/NodeHttpServer";
import * as ByteSize from "effect/ByteSize";
import * as ConfigProvider from "effect/ConfigProvider";
import * as Console from "effect/Console";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as Fiber from "effect/Fiber";
import * as FileSystem from "effect/FileSystem";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as Mac from "effect/crypto/Mac";
import * as SecureRandom from "effect/crypto/SecureRandom";
import * as Command from "effect/cli/Command";
import * as TerminalCapabilities from "effect/cli/TerminalCapabilities";
import * as TestConsole from "effect/testing/TestConsole";
import { exitTeardown } from "../../src/ExitCode.ts";
import { Listener } from "../../src/Listener.ts";
import { qadiCommand } from "../../src/Program.ts";
import { cliTestServicesWith } from "../CliTestLayer.ts";
import { FIXTURE_TOKEN } from "./FixtureUpstream.ts";
import type { FixtureUpstream } from "./FixtureUpstream.ts";
import { stdioCapture } from "./SecretSearch.ts";

/** The listener the bin provides, on an ephemeral port of the same host unless the case names one. */
export const LoopbackListener = Layer.succeed(Listener, {
  host: "127.0.0.1",
  layer: (port) => NodeHttpServer.layer(createServer, { host: "127.0.0.1", port }),
});

export const Crypto = Mac.layerWebCrypto.pipe(Layer.provideMerge(SecureRandom.layerWebCrypto));

/** What `stat` answers for a path of that type and byte size: every other field is blank. */
export const fileInfo = (type: FileSystem.File.Type, size: number): FileSystem.File.Info => ({
  type,
  mtime: Option.none(),
  atime: Option.none(),
  birthtime: Option.none(),
  dev: 0n,
  ino: Option.none(),
  mode: 0,
  nlink: Option.none(),
  uid: Option.none(),
  gid: Option.none(),
  rdev: Option.none(),
  size: ByteSize.bytes(size),
  blksize: Option.none(),
  blocks: Option.none(),
});

/** The platform's file system with one path answering `text`: a catalogue file with no file on disk. */
export const fileOver = (path: string, text: string): Layer.Layer<FileSystem.FileSystem> =>
  Layer.effect(
    FileSystem.FileSystem,
    Effect.map(FileSystem.FileSystem, (files) => ({
      ...files,
      stat: (asked) => (asked === path ? Effect.succeed(fileInfo("File", new TextEncoder().encode(text).length)) : files.stat(asked)),
      readFileString: (asked, encoding) => (asked === path ? Effect.succeed(text) : files.readFileString(asked, encoding)),
    })),
  ).pipe(Layer.provide(NodeFileSystem.layer));

export const linesOf = (chunks: ReadonlyArray<string>): ReadonlyArray<string> =>
  chunks.join("").split("\n").filter((text) => text !== "");

/** What a running `qadi devtools` has written so far, and the means to end it. */
export interface RunningDevtools {
  readonly out: () => ReadonlyArray<string>;
  readonly err: () => ReadonlyArray<string>;
  readonly until: (check: () => boolean) => Effect.Effect<void>;
  /** Everything any `console` method or log line was handed. */
  readonly consoleLines: Effect.Effect<ReadonlyArray<unknown>>;
  readonly stop: Effect.Effect<void>;
  readonly exit: Effect.Effect<Exit.Exit<unknown, unknown>>;
}

export const startDevtools = (
  fixture: FixtureUpstream,
  args: ReadonlyArray<string>,
  env: Record<string, string> = { QADI_TOKEN: FIXTURE_TOKEN },
  listener: Layer.Layer<Listener> = LoopbackListener,
  fetchLayer: Layer.Layer<never> = fixture.fetchLayer,
  files: Layer.Layer<FileSystem.FileSystem> = NodeFileSystem.layer,
): Effect.Effect<RunningDevtools> =>
  Effect.gen(function* () {
    const capture = stdioCapture();
    const testConsole = yield* TestConsole.make;
    const program = Command.runWith(qadiCommand, { version: "0.0.0" })(["devtools", fixture.text, ...args]).pipe(
      Effect.provideService(Console.Console, testConsole),
      Effect.provide(
        Layer.mergeAll(
          // The page is served from the real `island-dist`, so this is the one test layer with the platform's file system.
          cliTestServicesWith(files),
          capture.layer,
          fetchLayer,
          listener,
          Crypto,
          ConfigProvider.layer(ConfigProvider.fromEnvRecord(env)),
          Layer.succeed(TerminalCapabilities.TerminalCapabilities, { canColor: false, canAnimate: false, canPrompt: false }),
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
        }).pipe(
          Effect.timeoutOrElse({
            duration: "10 seconds",
            orElse: () => Effect.die(`devtools did not reach the state the test waits for; stdout ${JSON.stringify(linesOf(capture.out))}, stderr ${JSON.stringify(linesOf(capture.err))}`),
          }),
        ),
      consoleLines: Effect.map(
        Effect.all([
          testConsole.logLines,
          testConsole.errorLines,
          testConsole.warnLines,
          testConsole.infoLines,
          testConsole.debugLines,
          testConsole.traceLines,
        ]),
        (lines) => lines.flat(),
      ),
      stop: Effect.asVoid(Fiber.interrupt(fiber)),
      // An interrupted run has no value to join: its exit is how it ended, the interrupt included.
      exit: Effect.map(Fiber.await(fiber), (done) => (Exit.isSuccess(done) ? done.value : done)),
    };
  });

export const codeOf = (exit: Exit.Exit<unknown, unknown>): number => {
  let code = -1;
  exitTeardown(exit, (number) => {
    code = number;
  });
  return code;
};

