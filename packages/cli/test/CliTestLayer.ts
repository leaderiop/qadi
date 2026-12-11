import * as DateTime from "effect/DateTime";
import * as Effect from "effect/Effect";
import * as FileSystem from "effect/FileSystem";
import * as Layer from "effect/Layer";
import * as Path from "effect/Path";
import * as Stdio from "effect/Stdio";
import * as Terminal from "effect/Terminal";
import * as ChildProcessSpawner from "effect/process/ChildProcessSpawner";
import * as TestConsole from "effect/testing/TestConsole";

/**
 * What `Command.runWith` needs to run in a test besides its standard streams and console: no file, no terminal, no child
 * process, and a time zone of UTC, which `qadi tail`'s time field reads and the bin provides as the local one. A test that
 * captures the streams itself (`stdioCapture`, `withCapturedOutput`) provides these and its own.
 */
export const CliTestServices = Layer.mergeAll(
  FileSystem.layerNoop({}),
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
);

/** {@link CliTestServices} with quiet streams and a console the test reads. */
export const CliTestLayer = Layer.mergeAll(CliTestServices, Stdio.layerTest({}), TestConsole.layer);
