/**
 * An in-memory MCP client over the read toolkit and a fixture upstream, which every MCP tool test uses (DVMCP-01, T-127-86).
 *
 * `McpTest.makeClient` runs the server over an in-memory protocol, so a call travels through the same JSON-RPC encoding, routing
 * and result encoding as the stdio transport, with no process and no socket. The handlers' requests reach the fixture through
 * its `fetch` stub, and the fixture records each one, so a test can count what a call asked of the upstream.
 */
import type { Header } from "../../src/Credentials.ts";
import type { Redaction } from "@qadi/core";
import type { CatalogueWire, Pin } from "@qadi/devtools";
import * as Effect from "effect/Effect";
import * as McpProtocol from "effect/ai/McpProtocol";
import * as McpTest from "effect/ai/McpTest";
import * as Redacted from "effect/Redacted";
import type * as Scope from "effect/Scope";
import { mcpRedaction } from "../../src/mcp/McpRedaction.ts";
import { McpMode } from "../../src/mcp/Mode.ts";
import { registrationsOf } from "../../src/mcp/Server.ts";
import { makeUpstream, parseUpstream } from "../../src/Upstream.ts";
import { FIXTURE_TOKEN } from "./FixtureUpstream.ts";
import type { FixtureUpstream } from "./FixtureUpstream.ts";

/** The protocol revisions `qadi mcp` speaks. */
export const MCP_PROTOCOLS = [McpProtocol.v2025_11_25, McpProtocol.v2025_06_18] as const;

/** The bearer header the fixture admits as its viewer. */
export const fixtureBearer = (token: string = FIXTURE_TOKEN): Header => ({
  name: "authorization",
  value: Redacted.make(`Bearer ${token}`),
  secret: true,
});

/**
 * A connected client of the read toolkit over `fixture`, with the fixture's `fetch` behind every request a handler makes.
 *
 * `token` is the bearer the upstream is asked with: the fixture's own by default, so the viewer holds whatever the fixture's
 * permissions say. `redaction` is the MCP's own unless a case loosens it, as `--redact` does, and `catalogue` is what
 * `--catalogue` read, absent without it, and `pins` what `--pins` read. `mode` is what `--dev-writes` and the upstream's deployment
 * decided, `ReadOnly` unless a case registers the draft tools.
 */
export const mcpClient = (
  fixture: FixtureUpstream,
  options: {
    readonly token?: string;
    readonly redaction?: Redaction;
    readonly catalogue?: CatalogueWire;
    readonly pins?: ReadonlyArray<Pin>;
    readonly mode?: McpMode;
  } = {},
): Effect.Effect<McpTest.Client, never, Scope.Scope> =>
  Effect.gen(function* () {
    const headers = [fixtureBearer(options.token)];
    const url = yield* parseUpstream(fixture.text, headers).pipe(Effect.orDie);
    return yield* McpTest.makeClient(
      registrationsOf(options.mode ?? McpMode.ReadOnly(), makeUpstream(url, headers), options.redaction ?? mcpRedaction, options.catalogue, options.pins),
      { protocols: MCP_PROTOCOLS },
    ).pipe(
      Effect.orDie,
    );
  }).pipe(Effect.provide(fixture.fetchLayer));

/** What one tool call answered: whether it was an error result, its structured content and every byte of the result as text. */
export interface ToolAnswer {
  readonly isError: boolean;
  readonly structured: unknown;
  /** The whole result serialised, so a search for a planted string reads `content` and `structuredContent` alike. */
  readonly raw: string;
}

/** One tool call by name, answered as {@link ToolAnswer}. */
export const callTool = (
  client: McpTest.Client,
  name: string,
  args: Readonly<Record<string, unknown>>,
): Effect.Effect<ToolAnswer> =>
  Effect.map(Effect.orDie(client.callTool({ name, arguments: args })), (result) => ({
    isError: result.isError === true,
    structured: result.structuredContent,
    raw: JSON.stringify(result),
  }));
