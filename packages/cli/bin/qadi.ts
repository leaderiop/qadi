#!/usr/bin/env node
import * as NodeRuntime from "@effect/platform-node/NodeRuntime";
import * as NodeServices from "@effect/platform-node/NodeServices";
import * as Command from "effect/cli/Command";
import * as Effect from "effect/Effect";
import { qadiCommand } from "../src/Program.ts";
import manifest from "../package.json" with { type: "json" };

// The one runtime file: it holds the process, the Node services and nothing that decides.
NodeRuntime.runMain(
  Command.run(qadiCommand, { version: manifest.version }).pipe(Effect.provide(NodeServices.layer)),
);
