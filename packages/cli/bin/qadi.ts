#!/usr/bin/env node
import { createServer } from "node:http";
import * as NodeHttpServer from "@effect/platform-node/NodeHttpServer";
import * as NodeRuntime from "@effect/platform-node/NodeRuntime";
import * as NodeServices from "@effect/platform-node/NodeServices";
import * as Command from "effect/cli/Command";
import * as DateTime from "effect/DateTime";
import * as Effect from "effect/Effect";
import * as FileSystem from "effect/FileSystem";
import * as Layer from "effect/Layer";
import * as Path from "effect/Path";
import * as Schema from "effect/Schema";
import * as Mac from "effect/crypto/Mac";
import * as SecureRandom from "effect/crypto/SecureRandom";
import { exitTeardown } from "../src/ExitCode.ts";
import { Listener } from "../src/Listener.ts";
import { qadiCommand } from "../src/Program.ts";
import { CliVersion } from "../src/Version.ts";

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

/**
 * The one socket `qadi devtools` opens: the literal `127.0.0.1`, on the port the command asks for.
 *
 * Every `NodeHttpServer` layer takes a server factory, which is this file's one `node:*` reach (`CLI_BIN_BUDGET`, ADR-QD-250).
 * There is no host option, so the proxy cannot be bound to a network address (T-127-78).
 */
const ListenerLive = Layer.succeed(Listener, {
  host: "127.0.0.1",
  layer: (port) => NodeHttpServer.layer(createServer, { host: "127.0.0.1", port }),
});

// The one runtime file: it holds the process, the Node services and nothing that decides. Every outcome exits through
// the one closed code table.
NodeRuntime.runMain(
  readVersion.pipe(
    Effect.flatMap((version) =>
      Command.run(qadiCommand, { version }).pipe(Effect.provideService(CliVersion, { version })),
    ),
    // The local zone is what a `tail` line's time is read in; tests provide a zone of their own.
    Effect.provide(
      Layer.mergeAll(
        NodeServices.layer,
        DateTime.layerCurrentZoneLocal,
        ListenerLive,
        // The per-run secret and the key its comparison runs under come from the platform's secure source.
        Mac.layerWebCrypto.pipe(Layer.provideMerge(SecureRandom.layerWebCrypto)),
      ),
    ),
  ),
  { teardown: exitTeardown },
);
