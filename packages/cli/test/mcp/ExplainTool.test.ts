import { allOf, hasRelationship, hasRole } from "@qadi/core";
import { describe, expect, it } from "@effect/vitest";
import * as ConfigProvider from "effect/ConfigProvider";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Schema from "effect/Schema";
import type * as Scope from "effect/Scope";
import type * as McpTest from "effect/ai/McpTest";
import * as Command from "effect/cli/Command";
import * as TerminalCapabilities from "effect/cli/TerminalCapabilities";
import { DECISION_ID_BOUND } from "../../src/Bounds.ts";
import { ExplainAnswer, ToolRefusal } from "../../src/mcp/Answers.ts";
import { explain } from "../../src/mcp/ExplainTool.ts";
import { MCP_PREAMBLE } from "../../src/mcp/Untrusted.ts";
import { qadiCommand } from "../../src/Program.ts";
import { CliTestServices } from "../CliTestLayer.ts";
import { FIXTURE_TOKEN, fixtureUpstream } from "../support/FixtureUpstream.ts";
import type { FixtureUpstream, FixtureUpstreamOptions } from "../support/FixtureUpstream.ts";
import { mcpClient } from "../support/McpHarness.ts";
import { stdioCapture } from "../support/SecretSearch.ts";

const AT = Date.UTC(2026, 11, 10, 10, 2, 14, 311);

const EVALUATION_ID = "ev_7c1d2e9a40f84b1c";

/** A denial the fixture's relationship resolver cannot establish, so why-not has a branch and remedies have something to verify. */
const DENIAL = {
  subject: "alice",
  resource: { id: "doc-1" },
  evaluationId: EVALUATION_ID,
  at: AT,
  policy: allOf([hasRole("member"), hasRelationship("author-of")]),
  roles: ["member"],
} as const;

const withFixture = <A, E>(
  options: FixtureUpstreamOptions,
  body: (fixture: FixtureUpstream) => Effect.Effect<A, E, Scope.Scope>,
) => Effect.scoped(Effect.flatMap(fixtureUpstream(options), body));

/** One `explain` call over the MCP: the answer it made, or the refusal it was, with every byte of the result. */
const explained = (client: McpTest.Client, args: Readonly<Record<string, unknown>>) =>
  Effect.gen(function* () {
    const result = yield* client.callTool({ name: "explain", arguments: args });
    const text = result.content[0]?.type === "text" ? result.content[0].text : "";
    return {
      isError: result.isError === true,
      meta: result._meta,
      answer: result.isError === true ? undefined : Schema.decodeUnknownSync(ExplainAnswer)(result.structuredContent),
      refusal: result.isError === true ? Schema.decodeUnknownSync(Schema.fromJsonString(ToolRefusal))(text) : undefined,
      raw: JSON.stringify(result),
    };
  });

/** What `qadi explain <url> <decision> --json` printed for the same fixture, decoded as an agent decodes it. */
const printedBy = (fixture: FixtureUpstream, decision: string) =>
  Effect.gen(function* () {
    const capture = stdioCapture();
    yield* Command.runWith(qadiCommand, { version: "0.0.0" })(["explain", fixture.text, decision, "--json"]).pipe(
      Effect.provide(
        Layer.mergeAll(
          CliTestServices,
          capture.layer,
          fixture.fetchLayer,
          ConfigProvider.layer(ConfigProvider.fromEnvRecord({ QADI_TOKEN: FIXTURE_TOKEN })),
          Layer.succeed(TerminalCapabilities.TerminalCapabilities, { canColor: false, canAnimate: false, canPrompt: false }),
        ),
      ),
      Effect.orDie,
    );
    return Schema.decodeUnknownSync(ExplainAnswer)(JSON.parse(capture.out.join("").trim()));
  });

describe("explain through the MCP machinery", () => {
  it.live("answers what qadi explain --json prints for the same record, with every grant granted", () =>
    withFixture({ whyNot: true, remedies: true }, (fixture) =>
      Effect.gen(function* () {
        yield* fixture.decide(DENIAL);
        const client = yield* mcpClient(fixture);

        const { answer, isError } = yield* explained(client, { decision: EVALUATION_ID });
        const printed = yield* printedBy(fixture, EVALUATION_ID);

        expect(isError).toBe(false);
        expect(answer?.explanation._tag).toBe("Tree");
        expect(answer?.whyNot._tag).toBe("Denied");
        expect(answer?.explanation).toEqual(printed.explanation);
        expect(answer?.whyNot).toEqual(printed.whyNot);
        expect(answer?.remedies).toEqual(printed.remedies);
        expect(answer?.trace).toEqual(printed.trace);
        expect(answer).toEqual(printed);
      }),
    ),
  );

  it.live("describes itself with the preamble, the bound on the id and the read-only annotations", () =>
    withFixture({}, (fixture) =>
      Effect.gen(function* () {
        const client = yield* mcpClient(fixture);

        const { tools } = yield* client.listTools();
        const tool = tools.find((one) => one.name === "explain");

        expect(tool?.description?.startsWith(`${MCP_PREAMBLE} `)).toBe(true);
        expect(tool?.description).toBe(explain.description);
        expect(tool?.annotations).toEqual({
          readOnlyHint: true,
          destructiveHint: false,
          idempotentHint: true,
          openWorldHint: false,
        });
        expect(tool?.inputSchema.properties).toEqual({ decision: { type: "string", maxLength: DECISION_ID_BOUND } });
        expect(tool?.inputSchema.required).toEqual(["decision"]);
      }),
    ),
  );
});
