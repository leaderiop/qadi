import { hasRole } from "@qadi/core";
import type { CatalogueWire } from "@qadi/devtools";
import { describe, expect, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import type * as Scope from "effect/Scope";
import type * as McpTest from "effect/ai/McpTest";
import { CheckAnswer, ToolRefusal } from "../../src/mcp/Answers.ts";
import { check } from "../../src/mcp/CheckTools.ts";
import { MCP_PREAMBLE } from "../../src/mcp/Untrusted.ts";
import { fixtureUpstream } from "../support/FixtureUpstream.ts";
import type { FixtureUpstream } from "../support/FixtureUpstream.ts";
import { mcpClient } from "../support/McpHarness.ts";

const CATALOGUE: CatalogueWire = { version: 1, policies: { "doc-policy": hasRole("member") }, roles: [] };

const MEMBER = JSON.stringify({ id: "alice", roles: ["member"] });
const STRANGER = JSON.stringify({ id: "mallory" });
const DOC = JSON.stringify({ id: "doc-1" });

const withFixture = <A, E>(body: (fixture: FixtureUpstream) => Effect.Effect<A, E, Scope.Scope>) =>
  Effect.scoped(Effect.flatMap(fixtureUpstream(), body));

/** One call of `tool`: the answer it made as `schema` reads it, or the refusal it was, with every byte of the result. */
const called = <S extends Schema.Top & { readonly DecodingServices: never }>(
  client: McpTest.Client,
  tool: "check",
  schema: S,
  args: Readonly<Record<string, unknown>>,
) =>
  Effect.gen(function* () {
    const result = yield* client.callTool({ name: tool, arguments: args });
    const text = result.content[0]?.type === "text" ? result.content[0].text : "";
    return {
      isError: result.isError === true,
      answer: result.isError === true ? undefined : Schema.decodeUnknownSync(schema)(result.structuredContent),
      refusal: result.isError === true ? Schema.decodeUnknownSync(Schema.fromJsonString(ToolRefusal))(text) : undefined,
      raw: JSON.stringify(result),
    };
  });

describe("check through the MCP machinery", () => {
  it.live("answers Allow for a catalogue policy a member satisfies, through the published simulate", () =>
    withFixture((fixture) =>
      Effect.gen(function* () {
        const client = yield* mcpClient(fixture, { catalogue: CATALOGUE });

        const { isError, answer } = yield* called(client, "check", CheckAnswer, {
          policy: "doc-policy",
          subject: MEMBER,
          action: "docs.read",
          resource: DOC,
        });

        expect(isError).toBe(false);
        expect(answer?._tag).toBe("Evaluated");
        expect(answer?._tag === "Evaluated" && answer.verdict).toBe("Allow");
        expect(answer?._tag === "Evaluated" && answer.top.depth).toBe(0);
        expect(answer?._tag === "Evaluated" && answer.fields).toEqual({ _tag: "EveryField" });
        expect(answer?._tag === "Evaluated" && answer.obligations).toEqual([]);
        // Only the diagnostics probe reached the upstream: the policy came from the catalogue and the evaluation from no store.
        expect(fixture.requests.map((request) => request.url.replace(fixture.text, ""))).toEqual(["/__diagnostics"]);
      }),
    ),
  );

  it.live("answers Deny for a subject without the role, as a verdict and never as a failure", () =>
    withFixture((fixture) =>
      Effect.gen(function* () {
        const client = yield* mcpClient(fixture, { catalogue: CATALOGUE });

        const { answer } = yield* called(client, "check", CheckAnswer, {
          policy: "doc-policy",
          subject: STRANGER,
          action: "docs.read",
          resource: DOC,
        });

        expect(answer?._tag === "Evaluated" && [answer.verdict, answer.fields._tag, answer.top.glyph]).toEqual([
          "Deny",
          "NotApplicable",
          "✕",
        ]);
      }),
    ),
  );

  it.live("describes itself with the preamble and the read-only annotations", () =>
    withFixture((fixture) =>
      Effect.gen(function* () {
        const client = yield* mcpClient(fixture);

        const { tools } = yield* client.listTools();

        const listed = tools.find((one) => one.name === "check");
        expect(listed?.description?.startsWith(`${MCP_PREAMBLE} `)).toBe(true);
        expect(listed?.description).toBe(check.description);
        expect(listed?.annotations).toEqual({
          readOnlyHint: true,
          destructiveHint: false,
          idempotentHint: true,
          openWorldHint: false,
        });
      }),
    ),
  );
});
