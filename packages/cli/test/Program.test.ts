import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "@effect/vitest";
import * as DateTime from "effect/DateTime";
import * as Effect from "effect/Effect";
import * as FileSystem from "effect/FileSystem";
import * as Layer from "effect/Layer";
import * as Path from "effect/Path";
import * as Stdio from "effect/Stdio";
import * as Terminal from "effect/Terminal";
import * as Command from "effect/cli/Command";
import * as ChildProcessSpawner from "effect/process/ChildProcessSpawner";
import * as TestConsole from "effect/testing/TestConsole";
import { qadiCommand } from "../src/Program.ts";
import { belowNodeFloor, NODE_FLOOR_REASON } from "./NodeFloor.ts";

const ROOT_DESCRIPTION =
  "Read a Qadi server's decisions from a terminal, a local dock or an agent. Credentials come from QADI_TOKEN and QADI_HEADERS, never from flags.";

const CliTest = Layer.mergeAll(
  FileSystem.layerNoop({}),
  Path.layer,
  DateTime.layerCurrentZoneOffset(0),
  Stdio.layerTest({}),
  TestConsole.layer,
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

describe("qadi", () => {
  it.effect("--help prints the root description", () =>
    Effect.gen(function* () {
      yield* Command.runWith(qadiCommand, { version: "0.0.0" })(["--help"]);
      const lines = (yield* TestConsole.logLines).map(String).join("\n");
      expect(lines).toContain(ROOT_DESCRIPTION);
    }).pipe(Effect.provide(CliTest)),
  );

  it.skipIf(belowNodeFloor)(
    `the built bin answers --help offline with exit 0 (${NODE_FLOOR_REASON})`,
    () => {
      const bin = fileURLToPath(new URL("../lib/bin/qadi.js", import.meta.url));
      const run = spawnSync(process.execPath, [bin, "--help"], { encoding: "utf8" });
      expect(run.status).toBe(0);
      expect(run.stdout).toContain(ROOT_DESCRIPTION);
    },
  );
});
