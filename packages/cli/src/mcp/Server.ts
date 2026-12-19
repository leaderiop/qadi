import type { Redaction } from "@qadi/core";
import { cliText } from "@qadi/devtools";
import type { CatalogueWire, Pin } from "@qadi/devtools";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Match from "effect/Match";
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
import { makeUpstream, parseUpstream, probeRead, refusalOfNotGranted, UpstreamRead } from "../Upstream.ts";
import type { Upstream } from "../Upstream.ts";
import { CliVersion } from "../Version.ts";
import { mcpRedactionOf, redactFlag } from "./McpRedaction.ts";
import { decideMode, devWritesFlag, McpMode } from "./Mode.ts";
import { mcpStderr } from "./Stdout.ts";
import { devWritesToolkitLayer, readToolkitLayer } from "./Toolkits.ts";
import { MCP_PREAMBLE, readAnnotations } from "./Untrusted.ts";

export { MCP_PREAMBLE, readAnnotations };

/**
 * What the server tells a client about itself at the handshake: the preamble every tool's description begins with too, then what
 * the server is (ADR-QD-249, DVMCP-02).
 */
export const MCP_INSTRUCTIONS = `${MCP_PREAMBLE} Tool annotations describe this server's boundary and are not the boundary, and clients treat annotations as untrusted: no write tool is registered, and every tool only reads a Qadi server's records with exactly the rights of the token this server was started with.`;

/**
 * What the server tells a client about itself at the handshake under `--dev-writes`: the preamble, then that three draft tools exist
 * and what they can reach, which is this process's memory and nothing else (DVMCP-03).
 */
export const MCP_DEV_WRITES_INSTRUCTIONS = `${MCP_PREAMBLE} Tool annotations describe this server's boundary and are not the boundary, and clients treat annotations as untrusted: this server was started with --dev-writes against a development server, so it also registers three draft tools, which edit an overlay held in this process's memory and write nothing to a disk, to the Qadi server or to a catalogue, and every other tool only reads a Qadi server's records with exactly the rights of the token this server was started with.`;

/** The instructions of the server `mode` registers. */
export const instructionsOf: (mode: McpMode) => string = Match.type<McpMode>().pipe(
  Match.tagsExhaustive({ ReadOnly: () => MCP_INSTRUCTIONS, DevWrites: () => MCP_DEV_WRITES_INSTRUCTIONS }),
);

/**
 * The tools `mode` registers: the read toolkit, and under `DevWrites` only, `DraftToolkit` with it (DVMCP-03, T-127-101).
 *
 * Under `ReadOnly` no draft tool has a handler, a name or an overlay to be refused in, so nothing a client sends can reach one.
 * It is the one place the mode is read, and the mode is a value this was called with, never a state anything moves.
 */
export const registrationsOf = (
  mode: McpMode,
  upstream: Upstream,
  redaction: Redaction,
  catalogue?: CatalogueWire,
  pins?: ReadonlyArray<Pin>,
) =>
  Match.value(mode).pipe(
    Match.tagsExhaustive({
      ReadOnly: () => readToolkitLayer(upstream, redaction, catalogue, pins),
      DevWrites: () => devWritesToolkitLayer(upstream, redaction, catalogue, pins),
    }),
  );

/**
 * The MCP server over standard input and output, reading one upstream (DVMCP-01).
 *
 * It speaks the two stateful protocol revisions the stdio transport admits, registers the toolkits `options.mode` names at
 * construction (the read toolkit, and the draft toolkit under `DevWrites` only) and stops with its client (`onStdinEnd: "interrupt"`, so a handler that hangs cannot outlive the client). `mcpStderr` is provided
 * with it, so stdout carries only JSON-RPC: every log line and console write goes to stderr. Every handler projects the records it
 * reads by `redaction` (ADR-QD-235), the evaluating tools name policies from `catalogue`, and `run_assertions` runs `pins`.
 */
export const mcpLayer = (options: {
  readonly mode: McpMode;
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
    instructions: instructionsOf(options.mode),
    registrations: registrationsOf(options.mode, options.upstream, options.redaction, options.catalogue, options.pins),
  }).pipe(Layer.provideMerge(mcpStderr));

/**
 * The mode `--dev-writes` and the upstream come to, decided before any server layer is built (DVMCP-03).
 *
 * Without the flag nothing is asked of the upstream here, as ever. With it the upstream's diagnostics are read once, since the
 * deployment is the server's own word and nothing the operator or an agent can assert: an upstream that does not answer is the
 * refusal its answer comes to, and one that answers without declaring development is `DevWritesRefused`.
 */
export const modeOf = (upstream: Upstream, devWrites: boolean) =>
  devWrites
    ? Effect.gen(function* () {
        const read = yield* probeRead(upstream);
        if (!UpstreamRead.$is("Granted")(read)) return yield* refusalOfNotGranted(read, upstream.url.label);
        return yield* decideMode(true, read.deployment);
      })
    : Effect.succeed(McpMode.ReadOnly());

/**
 * `qadi mcp <url>`: serve the upstream's decisions to an agent over MCP, until the client closes standard input (DVMCP-01).
 *
 * The URL and the credentials are read as every command reads them. Without `--dev-writes` nothing is asked of the upstream here:
 * each tool call asks for its own grants, so a server that is down at start is an answer to the first call and not a reason the
 * agent never connects. With it the upstream is asked once for its diagnostics, because the mode is decided from the deployment
 * the server declares, and a server that does not declare a development deployment ends the command with exit code 2.
 */
export const mcpCommand = Command.make(
  "mcp",
  {
    url: Argument.String("url"),
    header: headerFlag,
    redact: redactFlag,
    catalogue: catalogueFlag,
    pins: pinsFlag,
    devWrites: devWritesFlag,
  },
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
      const upstream = makeUpstream(url, headers);
      const mode = yield* modeOf(upstream, config.devWrites);
      yield* write("stderr", cliText.startup.mcpMode(McpMode.$is("DevWrites")(mode)));
      return yield* Layer.launch(
        mcpLayer({
          mode,
          upstream,
          version,
          redaction: mcpRedactionOf(config.redact),
          catalogue: Option.getOrUndefined(catalogue),
          pins: Option.getOrUndefined(pins),
        }),
      );
    }),
).pipe(
  Command.withDescription(
    "Serve a Qadi server's decisions to an agent over MCP on standard input and output, read-only unless --dev-writes adds the in-memory draft tools against a development server.",
  ),
);
