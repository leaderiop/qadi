#!/usr/bin/env node
import * as NodeRuntime from "@effect/platform-node/NodeRuntime";
import * as NodeServices from "@effect/platform-node/NodeServices";
import * as Command from "effect/cli/Command";
import * as DateTime from "effect/DateTime";
import * as Effect from "effect/Effect";
import * as FileSystem from "effect/FileSystem";
import * as Layer from "effect/Layer";
import * as Path from "effect/Path";
import * as Schema from "effect/Schema";
import { exitTeardown } from "../src/ExitCode.ts";
import { qadiCommand } from "../src/Program.ts";

const Manifest = Schema.fromJsonString(Schema.Struct({ version: Schema.String }));

/**
 * The package's version, read from its own manifest at run time (`lib/bin/` is two directories below it).
 *
 * A JSON import would make `tsc` emit a second manifest into `lib/`, and Node reads the nearest `package.json`
 * for `type` and package self-reference, so the copy would stand between every file under `lib/` and the real
 * one, carrying the workspace protocols the packed manifest has resolved (gate 14, check 3l).
 */
const readVersion = Effect.gen(function* () {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const file = yield* path.fromFileUrl(new URL("../../package.json", import.meta.url));
  const text = yield* fs.readFileString(file);
  return (yield* Schema.decodeUnknownEffect(Manifest)(text)).version;
});

// The one runtime file: it holds the process, the Node services and nothing that decides. Every outcome exits through
// the one closed code table.
NodeRuntime.runMain(
  readVersion.pipe(
    Effect.flatMap((version) => Command.run(qadiCommand, { version })),
    // The local zone is what a `tail` line's time is read in; tests provide a zone of their own.
    Effect.provide(Layer.mergeAll(NodeServices.layer, DateTime.layerCurrentZoneLocal)),
  ),
  { teardown: exitTeardown },
);
