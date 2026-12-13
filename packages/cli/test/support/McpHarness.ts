/**
 * An in-memory MCP client over the read toolkit and a fixture upstream, which every MCP tool test uses (DVMCP-01, T-127-86).
 *
 * `McpTest.makeClient` runs the server over an in-memory protocol, so a call travels through the same JSON-RPC encoding, routing
 * and result encoding as the stdio transport, with no process and no socket. The handlers' requests reach the fixture through
 * its `fetch` stub, and the fixture records each one, so a test can count what a call asked of the upstream.
 */
import type { Header } from "../../src/Credentials.ts";
import * as Effect from "effect/Effect";
import * as McpProtocol from "effect/ai/McpProtocol";
import * as McpTest from "effect/ai/McpTest";
import * as Redacted from "effect/Redacted";
import type * as Scope from "effect/Scope";
import { readToolkitLayer } from "../../src/mcp/Toolkits.ts";
import { makeUpstream, parseUpstream } from "../../src/Upstream.ts";
import { FIXTURE_TOKEN } from "./FixtureUpstream.ts";
import type { FixtureUpstream } from "./FixtureUpstream.ts";

/** The protocol revisions `qadi mcp` speaks. */
export const MCP_PROTOCOLS = [McpProtocol.v2025_11_25, McpProtocol.v2025_06_18] as const;

/** The bearer header the fixture admits as its viewer. */
export const fixtureBearer = (token: string = FIXTURE_TOKEN): Header => ({
  name: "authorization",
  value: Redacted.make(`Bearer ${token}`),
});

/**
 * A connected client of the read toolkit over `fixture`, with the fixture's `fetch` behind every request a handler makes.
 *
 * `token` is the bearer the upstream is asked with: the fixture's own by default, so the viewer holds whatever the fixture's
 * permissions say.
 */
export const mcpClient = (
  fixture: FixtureUpstream,
  options: { readonly token?: string } = {},
): Effect.Effect<McpTest.Client, never, Scope.Scope> =>
  Effect.gen(function* () {
    const headers = [fixtureBearer(options.token)];
    const url = yield* parseUpstream(fixture.text, headers).pipe(Effect.orDie);
    return yield* McpTest.makeClient(readToolkitLayer(makeUpstream(url, headers)), { protocols: MCP_PROTOCOLS }).pipe(
      Effect.orDie,
    );
  }).pipe(Effect.provide(fixture.fetchLayer));
