import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Command from "effect/cli/Command";
import * as TestConsole from "effect/testing/TestConsole";
import { qadiCommand } from "../src/Program.ts";
import { CliTestLayer } from "./CliTestLayer.ts";
import { belowNodeFloor, NODE_FLOOR_REASON } from "./NodeFloor.ts";

const ROOT_DESCRIPTION =
  "Read a Qadi server's decisions from a terminal, a local dock or an agent. Credentials come from QADI_TOKEN and QADI_HEADERS, never from flags.";

describe("qadi", () => {
  it.effect("--help prints the root description", () =>
    Effect.gen(function* () {
      yield* Command.runWith(qadiCommand, { version: "0.0.0" })(["--help"]);
      const lines = (yield* TestConsole.logLines).map(String).join("\n");
      expect(lines).toContain(ROOT_DESCRIPTION);
    }).pipe(Effect.provide(CliTestLayer)),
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
