import { cliText } from "@qadi/devtools";
import type { Deployment } from "@qadi/devtools";
import * as Data from "effect/Data";
import * as Effect from "effect/Effect";
import * as Match from "effect/Match";
import * as CliError from "effect/cli/CliError";
import * as Flag from "effect/cli/Flag";

/**
 * Which tools `qadi mcp` registers, decided once before the server layer is built (DVMCP-03, ADR-QD-249).
 *
 * `ReadOnly` registers the seven read tools. `DevWrites` registers the three draft tools besides, which edit an in-memory
 * overlay and nothing else. No tool argument, request field, later environment read or upstream answer can change it: it is a
 * value the server was constructed with and never a state it moves through.
 */
export type McpMode = Data.TaggedEnum<{
  ReadOnly: {};
  DevWrites: {};
}>;

/** Constructors and guards for {@link McpMode}. */
export const McpMode = Data.taggedEnum<McpMode>();

/**
 * `--dev-writes`: ask for the draft tools.
 *
 * It is a request and not a grant: the server starts in `DevWrites` only when the upstream's own diagnostics say it is a
 * development deployment ({@link decideMode}), and there is no flag that asserts the upstream is development.
 */
export const devWritesFlag = Flag.Boolean("dev-writes").pipe(
  Flag.withDescription(
    "Also register the draft tools, which edit an in-memory overlay and write nothing. Needs an upstream whose diagnostics declare a development deployment.",
  ),
  Flag.withDefault(false),
);

/**
 * `--dev-writes` was given and the upstream is not a server that declared itself development: `deployment` is what it declared.
 *
 * Exit `Usage`. It is never a quiet fall back to read-only: an operator who asked for the draft tools and did not get them
 * would not know it. The sentence is `cliText.startup.devWritesRefused`.
 */
export class DevWritesRefused extends Data.TaggedError("DevWritesRefused")<{
  readonly deployment: "Production" | "Undeclared";
}> {
  override get [CliError.userMessage](): string {
    return cliText.startup.devWritesRefused(this.deployment);
  }
}

/**
 * The mode `flag` and the upstream's `deployment` come to.
 *
 * Without the flag the mode is `ReadOnly` whatever the deployment is. With it, only a `Development` deployment, which is read from
 * the diagnostics body's own `deployment` key and never from the address the request went to, makes `DevWrites`; `Production`
 * and `Undeclared` (a server no preset built, which states nothing) are refused, so a production server reached over a loopback
 * tunnel is refused as any other is.
 */
export const decideMode = (flag: boolean, deployment: Deployment): Effect.Effect<McpMode, DevWritesRefused> =>
  flag
    ? Match.value(deployment).pipe(
        Match.tagsExhaustive({
          Development: () => Effect.succeed(McpMode.DevWrites()),
          Production: () => Effect.fail(new DevWritesRefused({ deployment: "Production" })),
          Undeclared: () => Effect.fail(new DevWritesRefused({ deployment: "Undeclared" })),
        }),
      )
    : Effect.succeed(McpMode.ReadOnly());
