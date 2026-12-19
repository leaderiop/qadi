import { Deployment } from "@qadi/devtools";
import { describe, expect, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as Option from "effect/Option";
import * as Result from "effect/Result";
import * as Schema from "effect/Schema";
import * as CliError from "effect/cli/CliError";
import { DevWritesRefused, McpMode, decideMode } from "../../src/mcp/Mode.ts";
import { exitCodeOf } from "../../src/ExitCode.ts";
import { MCP_DEV_WRITES_INSTRUCTIONS, MCP_INSTRUCTIONS } from "../../src/mcp/Server.ts";
import { FIXTURE_TOKEN, fixtureUpstream } from "../support/FixtureUpstream.ts";
import type { FixtureUpstream } from "../support/FixtureUpstream.ts";
import { mcpClient } from "../support/McpHarness.ts";
import { mcpSession, toolNamesOf } from "../support/McpSession.ts";

const READ_NAMES = ["list_decisions", "explain", "check", "simulate", "who_can", "run_assertions", "diff_policy"];
const DRAFT_NAMES = ["draft_policy", "draft_fixtures", "draft_clear"];

const LIST = [{ method: "tools/list", params: {} }] as const;

/** A fixture whose diagnostics body states no deployment: a server no preset built, which says nothing of what it is. */
const undeclaredFixture = Effect.gen(function* () {
  const real = yield* fixtureUpstream();
  const response = yield* Effect.promise(() =>
    real.fetch(`${real.text}/__diagnostics`, { headers: { authorization: `Bearer ${FIXTURE_TOKEN}` } }),
  );
  const wire = Schema.decodeUnknownSync(Schema.Record(Schema.String, Schema.Unknown))(
    JSON.parse(yield* Effect.promise(() => response.text())),
  );
  expect(Object.keys(wire)).toContain("deployment");
  const body = JSON.stringify(Object.fromEntries(Object.entries(wire).filter(([key]) => key !== "deployment")));
  return yield* fixtureUpstream({
    respond: (request) =>
      request.url.endsWith("/__diagnostics")
        ? new Response(body, { status: 200, headers: { "content-type": "application/json" } })
        : undefined,
  });
});

const refusedWith = (exit: Exit.Exit<unknown, unknown>) => Option.getOrUndefined(Exit.findErrorOption(exit));

describe("decideMode", () => {
  it.effect("is DevWrites only for the flag against a development deployment", () =>
    Effect.gen(function* () {
      expect(yield* decideMode(true, Deployment.Development())).toEqual(McpMode.DevWrites());
    }),
  );

  it.effect("refuses the flag against a production or an undeclared deployment, naming which, and never falls back to read-only", () =>
    Effect.gen(function* () {
      const production = yield* Effect.result(decideMode(true, Deployment.Production()));
      const undeclared = yield* Effect.result(decideMode(true, Deployment.Undeclared()));

      expect(Result.isFailure(production) && production.failure).toMatchObject({ _tag: "DevWritesRefused", deployment: "Production" });
      expect(Result.isFailure(undeclared) && undeclared.failure).toMatchObject({ _tag: "DevWritesRefused", deployment: "Undeclared" });
    }),
  );

  it.effect("is ReadOnly without the flag, whatever the deployment is", () =>
    Effect.gen(function* () {
      for (const deployment of [Deployment.Development(), Deployment.Production(), Deployment.Undeclared()]) {
        expect(yield* decideMode(false, deployment)).toEqual(McpMode.ReadOnly());
      }
    }),
  );

  it("is a usage error whose sentence names what the upstream declared and the fix", () => {
    const production = new DevWritesRefused({ deployment: "Production" });
    const undeclared = new DevWritesRefused({ deployment: "Undeclared" });

    expect(exitCodeOf(production)._tag).toBe("Usage");
    expect(production[CliError.userMessage]).toContain("a production deployment");
    expect(undeclared[CliError.userMessage]).toContain("no deployment");
    expect(production[CliError.userMessage]).toContain("start without --dev-writes");
  });
});

describe("the tool list each mode registers", () => {
  it.effect("is the seven read tools under ReadOnly, and the seven and then the three draft tools under DevWrites", () =>
    Effect.gen(function* () {
      const fixture = yield* fixtureUpstream();
      const readOnly = yield* mcpClient(fixture);
      const devWrites = yield* mcpClient(fixture, { mode: McpMode.DevWrites() });

      expect((yield* readOnly.listTools()).tools.map((tool) => tool.name)).toEqual(READ_NAMES);
      expect((yield* devWrites.listTools()).tools.map((tool) => tool.name)).toEqual([...READ_NAMES, ...DRAFT_NAMES]);
    }),
  );

  it.effect("states the draft tools as writing and not destructive, and the read tools as they were", () =>
    Effect.gen(function* () {
      const client = yield* mcpClient(yield* fixtureUpstream(), { mode: McpMode.DevWrites() });

      const { tools } = yield* client.listTools();

      for (const tool of tools) {
        const drafts = DRAFT_NAMES.includes(tool.name);
        expect([tool.name, tool.annotations?.readOnlyHint, tool.annotations?.destructiveHint, tool.annotations?.idempotentHint]).toEqual([
          tool.name,
          !drafts,
          false,
          true,
        ]);
      }
    }),
  );
});

describe("qadi mcp --dev-writes through the real command line", () => {
  it.effect("lists ten tools against a development server, and says its mode on stderr", () =>
    Effect.gen(function* () {
      const fixture = yield* fixtureUpstream();

      const { messages, err, code } = yield* mcpSession(fixture, ["--dev-writes"], LIST);

      expect(code).toBe(0);
      expect(toolNamesOf(messages.find((message) => message.id === 2)?.result)).toEqual([...READ_NAMES, ...DRAFT_NAMES]);
      expect(messages[0]?.result).toMatchObject({ instructions: MCP_DEV_WRITES_INSTRUCTIONS });
      expect(err).toContain("mode: dev-writes");
    }),
  );

  it.effect("lists seven tools without the flag against the same server, and asks it nothing at startup", () =>
    Effect.gen(function* () {
      const fixture = yield* fixtureUpstream();

      const { messages, err, code } = yield* mcpSession(fixture, [], LIST);

      expect(code).toBe(0);
      expect(toolNamesOf(messages.find((message) => message.id === 2)?.result)).toEqual(READ_NAMES);
      expect(messages[0]?.result).toMatchObject({ instructions: MCP_INSTRUCTIONS });
      expect(err).toContain("mode: read-only");
      expect(fixture.requests).toEqual([]);
    }),
  );

  it.effect("exits 2 against a production server and builds no server: no message on stdout, the sentence on the failure", () =>
    Effect.gen(function* () {
      const fixture = yield* fixtureUpstream({ production: ["diagnostics"] });

      const { messages, stdout, code, exit } = yield* mcpSession(fixture, ["--dev-writes"], LIST);

      expect(code).toBe(2);
      expect(messages).toEqual([]);
      expect(stdout).toBe("");
      expect(refusedWith(exit)).toMatchObject({ _tag: "DevWritesRefused", deployment: "Production" });
    }),
  );

  it.effect("exits 2 against a server that declares no deployment", () =>
    Effect.gen(function* () {
      const fixture = yield* undeclaredFixture;

      const { messages, stdout, code, exit } = yield* mcpSession(fixture, ["--dev-writes"], LIST);

      expect(code).toBe(2);
      expect(messages).toEqual([]);
      expect(stdout).toBe("");
      expect(refusedWith(exit)).toMatchObject({ _tag: "DevWritesRefused", deployment: "Undeclared" });
    }),
  );

  it.effect("reads development from the server's own word and never from a loopback address: a production server through a tunnel is refused", () =>
    Effect.gen(function* () {
      // The stub answers whatever host it is asked for, so the same production server is reached "at" a loopback address that a tunnel would give.
      const production = yield* fixtureUpstream({ production: ["diagnostics"] });
      const tunnelled: FixtureUpstream = { ...production, text: "http://127.0.0.1:8080" };

      const { code, exit } = yield* mcpSession(tunnelled, ["--dev-writes"], LIST);

      expect(code).toBe(2);
      expect(refusedWith(exit)).toMatchObject({ _tag: "DevWritesRefused", deployment: "Production" });
    }),
  );
});
