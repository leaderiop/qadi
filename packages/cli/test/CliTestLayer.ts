import * as DateTime from "effect/DateTime";
import * as Effect from "effect/Effect";
import * as FileSystem from "effect/FileSystem";
import * as Layer from "effect/Layer";
import * as Path from "effect/Path";
import * as Stdio from "effect/Stdio";
import * as Terminal from "effect/Terminal";
import * as Mac from "effect/crypto/Mac";
import * as SecureRandom from "effect/crypto/SecureRandom";
import * as ChildProcessSpawner from "effect/process/ChildProcessSpawner";
import * as TestConsole from "effect/testing/TestConsole";
import { Listener } from "../src/Listener.ts";
import { CliVersion } from "../src/Version.ts";

/**
 * The services {@link CliTestServices} holds, with `files` as the file system: a test that serves or reads a real file
 * provides the platform's, and every other test has no file at all.
 */
export const cliTestServicesWith = (files: Layer.Layer<FileSystem.FileSystem>) =>
  Layer.mergeAll(
    files,
    Path.layer,
    DateTime.layerCurrentZoneOffset(0),
    Layer.succeed(
      Terminal.Terminal,
      Terminal.make({
        columns: Effect.succeed(120),
        rows: Effect.succeed(24),
        size: Effect.die("unused"),
        readInput: Effect.die("unused"),
        readLine: Effect.die("unused"),
        display: () => Effect.void,
      }),
    ),
    Layer.succeed(ChildProcessSpawner.ChildProcessSpawner, ChildProcessSpawner.make(() => Effect.die("unused"))),
    // `qadi devtools` is part of the command tree, so a run of any command needs the services it would listen with: no
    // test listens unless it provides its own `Listener`, which wins over this one that refuses.
    Layer.succeed(Listener, { host: "127.0.0.1", layer: () => Layer.effectContext(Effect.die("unused")) }),
    // `qadi mcp` announces the version to its client; a test that reads it provides its own.
    Layer.succeed(CliVersion, { version: "0.0.0" }),
    Mac.layerWebCrypto.pipe(Layer.provideMerge(SecureRandom.layerWebCrypto)),
  );

/**
 * What `Command.runWith` needs to run in a test besides its standard streams and console: no file, no terminal, no child
 * process, and a time zone of UTC, which `qadi tail`'s time field reads and the bin provides as the local one. A test that
 * captures the streams itself (`stdioCapture`, `withCapturedOutput`) provides these and its own.
 */
export const CliTestServices = cliTestServicesWith(FileSystem.layerNoop({}));

/** {@link CliTestServices} with quiet streams and a console the test reads. */
export const CliTestLayer = Layer.mergeAll(CliTestServices, Stdio.layerTest({}), TestConsole.layer);
