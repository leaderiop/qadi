import type { Redaction } from "@qadi/core";
import type { CatalogueWire, Pin } from "@qadi/devtools";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as McpProtocol from "effect/ai/McpProtocol";
import * as McpServer from "effect/ai/McpServer";
import * as Argument from "effect/cli/Argument";
import * as Command from "effect/cli/Command";
import { readCredentials } from "../Credentials.ts";
import { catalogueFlag, pinsFlag, readCatalogue, readPins } from "../Files.ts";
import { argvHeaders, headerFlag } from "../Flags.ts";
import { write } from "../Output.ts";
import { stateLineOf, TailState } from "../TailLine.ts";
import { makeUpstream, parseUpstream } from "../Upstream.ts";
import type { Upstream } from "../Upstream.ts";
import { CliVersion } from "../Version.ts";
import { mcpRedactionOf, redactFlag } from "./McpRedaction.ts";
import { mcpStderr } from "./Stdout.ts";
import { readToolkitLayer } from "./Toolkits.ts";
import { MCP_PREAMBLE, readAnnotations } from "./Untrusted.ts";

export { MCP_PREAMBLE, readAnnotations };

/**
 * What the server tells a client about itself at the handshake: the preamble every tool's description begins with too, then what
 * the server is (ADR-QD-249, DVMCP-02).
 */
export const MCP_INSTRUCTIONS = `${MCP_PREAMBLE} Tool annotations describe this server's boundary and are not the boundary, and clients treat annotations as untrusted: no write tool is registered, and every tool only reads a Qadi server's records with exactly the rights of the token this server was started with.`;

/**
 * The MCP server over standard input and output, reading one upstream (DVMCP-01).
 *
 * It speaks the two stateful protocol revisions the stdio transport admits, registers the read toolkit at construction and
 * stops with its client (`onStdinEnd: "interrupt"`, so a handler that hangs cannot outlive the client). `mcpStderr` is provided
 * with it, so stdout carries only JSON-RPC: every log line and console write goes to stderr. Every handler projects the records it
 * reads by `redaction` (ADR-QD-235), the evaluating tools name policies from `catalogue`, and `run_assertions` runs `pins`.
 */
export const mcpLayer = (options: {
  readonly upstream: Upstream;
  readonly version: string;
  readonly redaction: Redaction;
  readonly catalogue?: CatalogueWire | undefined;
  readonly pins?: ReadonlyArray<Pin> | undefined;
}) =>
  McpServer.layerStdio({
    name: "qadi",
    version: options.version,
    protocols: [McpProtocol.v2025_11_25, McpProtocol.v2025_06_18],
    onStdinEnd: "interrupt",
    instructions: MCP_INSTRUCTIONS,
    registrations: readToolkitLayer(options.upstream, options.redaction, options.catalogue, options.pins),
  }).pipe(Layer.provideMerge(mcpStderr));

/**
 * `qadi mcp <url>`: serve the upstream's decisions to an agent over MCP, until the client closes standard input (DVMCP-01).
 *
 * The URL and the credentials are read as every command reads them. Nothing is asked of the upstream here: each tool call asks
 * for its own grants, so a server that is down at start is an answer to the first call and not a reason the agent never connects.
 */
export const mcpCommand = Command.make(
  "mcp",
  { url: Argument.String("url"), header: headerFlag, redact: redactFlag, catalogue: catalogueFlag, pins: pinsFlag },
  (config) =>
    Effect.gen(function* () {
      const headers = [...(yield* readCredentials), ...(yield* argvHeaders(config.header))];
      const url = yield* parseUpstream(config.url, headers);
      // Read once and decoded strictly before the upstream is asked, as `qadi devtools` reads its own.
      const catalogue = yield* Effect.transposeOption(Option.map(config.catalogue, readCatalogue));
      // Likewise: a pins file that cannot be read is a usage error before the server starts, and is never read again.
      const pins = yield* Effect.transposeOption(Option.map(config.pins, readPins));
      const { version } = yield* CliVersion;
      yield* write("stderr", stateLineOf(TailState.Connecting({ label: url.label }), false));
      return yield* Layer.launch(
        mcpLayer({
          upstream: makeUpstream(url, headers),
          version,
          redaction: mcpRedactionOf(config.redact),
          catalogue: Option.getOrUndefined(catalogue),
          pins: Option.getOrUndefined(pins),
        }),
      );
    }),
).pipe(
  Command.withDescription(
    "Serve a Qadi server's decisions to an agent over MCP, read-only, on standard input and output.",
  ),
);
