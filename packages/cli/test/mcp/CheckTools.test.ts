import { declaredPolicies, definePolicies, hasRelationship, hasRole, MAX_DECODE_DEPTH, obliged, obligation } from "@qadi/core";
import type { CatalogueWire } from "@qadi/devtools";
import { describe, expect, it } from "@effect/vitest";
import * as Clock from "effect/Clock";
import * as Effect from "effect/Effect";
import * as Option from "effect/Option";
import * as Schema from "effect/Schema";
import type * as Scope from "effect/Scope";
import type * as McpTest from "effect/ai/McpTest";
import { INPUT_TEXT_BOUND } from "../../src/Bounds.ts";
import { CheckAnswer, SimulateAnswer, ToolRefusal } from "../../src/mcp/Answers.ts";
import { atOf, check, clockAt, simulateTool } from "../../src/mcp/CheckTools.ts";
import { MCP_PREAMBLE, untrusted } from "../../src/mcp/Untrusted.ts";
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
  tool: "check" | "simulate",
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
      structured: result.structuredContent,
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

  it.live("answers an allow's visible fields and duties, fenced, and a denial's none", () =>
    withFixture((fixture) =>
      Effect.gen(function* () {
        const policy = obliged(obligation("audit-read", { level: 2 }, { advisory: true }), hasRole("member", { fields: ["title", "body"] }));
        const client = yield* mcpClient(fixture, {
          catalogue: { version: 1, policies: { limited: policy }, roles: [] },
        });
        const question = { policy: "limited", action: "docs.read", resource: DOC };

        const allowed = yield* called(client, "check", CheckAnswer, { ...question, subject: MEMBER });
        const denied = yield* called(client, "check", CheckAnswer, { ...question, subject: STRANGER });

        expect(allowed.answer?._tag === "Evaluated" && allowed.answer.fields).toEqual({
          _tag: "Fields",
          names: [untrusted("title", "id"), untrusted("body", "id")],
        });
        expect(allowed.answer?._tag === "Evaluated" && allowed.answer.obligations).toEqual([
          { id: untrusted("audit-read", "label"), advisory: true, attributes: untrusted('{"level":2}', "label") },
        ]);
        expect(denied.answer?._tag === "Evaluated" && [denied.answer.verdict, denied.answer.obligations]).toEqual(["Deny", []]);
      }),
    ),
  );

  it.live("caps an allow's field names and its duties' ids and attributes, each at its field's bound", () =>
    withFixture((fixture) =>
      Effect.gen(function* () {
        const long = "x".repeat(300);
        const policy = obliged(obligation(long, { note: long }), hasRole("member", { fields: [long] }));
        const client = yield* mcpClient(fixture, { catalogue: { version: 1, policies: { long: policy }, roles: [] } });

        const { answer } = yield* called(client, "check", CheckAnswer, {
          policy: "long",
          action: "docs.read",
          resource: DOC,
          subject: MEMBER,
        });

        expect(answer?._tag === "Evaluated" && answer.fields).toEqual({ _tag: "Fields", names: [untrusted(long, "id")] });
        expect(answer?._tag === "Evaluated" && answer.obligations.map((duty) => [duty.id.truncated, duty.attributes.truncated])).toEqual([
          [true, true],
        ]);
        expect(untrusted(long, "id").truncated).toBe(true);
      }),
    ),
  );

  it.live("refuses a subject and a resource that do not decode, naming the parameter and none of its text", () =>
    withFixture((fixture) =>
      Effect.gen(function* () {
        const client = yield* mcpClient(fixture, { catalogue: CATALOGUE });
        const question = { policy: "doc-policy", subject: MEMBER, action: "docs.read", resource: DOC };

        for (const [field, text] of [
          ["subject", '{"id":7,"leaked":"hunter2"}'],
          ["resource", '["hunter2"]'],
        ] as const) {
          const refused = yield* called(client, "check", CheckAnswer, { ...question, [field]: text });
          expect([field, refused.refusal?._tag === "InputRefused" && refused.refusal.field]).toEqual([field, field]);
          expect(refused.raw).not.toContain("hunter2");
        }
      }),
    ),
  );

  it.live("admits a parameter text of exactly 100,000 characters to the decoder and refuses 100,001 before the handler runs", () =>
    withFixture((fixture) =>
      Effect.gen(function* () {
        const client = yield* mcpClient(fixture, { catalogue: CATALOGUE });
        const question = { policy: "doc-policy", subject: MEMBER, action: "docs.read", resource: DOC };

        const atBound = yield* called(client, "check", CheckAnswer, { ...question, subject: " ".repeat(INPUT_TEXT_BOUND - 2) + "{}" });
        const before = fixture.requests.length;
        const past = yield* client.callTool({ name: "check", arguments: { ...question, subject: " ".repeat(INPUT_TEXT_BOUND - 1) + "{}" } });

        // At the bound the text reaches the decoder, which refuses its shape; one past it never reaches the handler.
        expect(atBound.refusal).toEqual({ _tag: "InputRefused", field: "subject", reason: "Malformed" });
        expect(past.isError).toBe(true);
        expect(past._meta?.["website.effect/toolError"]).toEqual({ kind: "invalidInput" });
        expect(fixture.requests.length).toBe(before);
      }),
    ),
  );

  it.live("refuses a resource nested one level past the decoder's bound as TooDeep, and reads the bound itself as a shape", () =>
    withFixture((fixture) =>
      Effect.gen(function* () {
        const client = yield* mcpClient(fixture, { catalogue: CATALOGUE });
        const question = { policy: "doc-policy", subject: MEMBER, action: "docs.read", resource: DOC };
        const nested = (depth: number): string => `${"[".repeat(depth)}${"]".repeat(depth)}`;

        const past = yield* called(client, "check", CheckAnswer, { ...question, resource: nested(MAX_DECODE_DEPTH + 2) });
        const atBound = yield* called(client, "check", CheckAnswer, { ...question, resource: nested(MAX_DECODE_DEPTH + 1) });

        expect(past.refusal).toEqual({ _tag: "InputRefused", field: "resource", reason: "TooDeep" });
        expect(atBound.refusal).toEqual({ _tag: "InputRefused", field: "resource", reason: "Malformed" });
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

const AUTHOR_POLICY: CatalogueWire = { version: 1, policies: { "author-only": hasRelationship("author-of") }, roles: [] };

const askedOf = (fixtures: string, extra: Readonly<Record<string, unknown>> = {}) => ({
  policy: "author-only",
  subject: JSON.stringify({ id: "alice" }),
  action: "docs.edit",
  resource: DOC,
  fixtures,
  ...extra,
});

const ROW = JSON.stringify({ relationships: [{ subjectId: "alice", relation: "author-of", resourceId: "doc-1" }] });

describe("simulate over fixture rows", () => {
  it.live("answers Allow with the relationship row and Deny without it, and reads no store", () =>
    withFixture((fixture) =>
      Effect.gen(function* () {
        const client = yield* mcpClient(fixture, { catalogue: AUTHOR_POLICY });

        const withRow = yield* called(client, "simulate", SimulateAnswer, askedOf(ROW));
        const without = yield* called(client, "simulate", SimulateAnswer, askedOf("{}"));

        expect(withRow.answer?._tag === "Evaluated" && withRow.answer.verdict).toBe("Allow");
        expect(without.answer?._tag === "Evaluated" && without.answer.verdict).toBe("Deny");
        expect(fixture.requests.every((request) => request.url.endsWith("/__diagnostics"))).toBe(true);
      }),
    ),
  );

  it.live("answers Failed, never Deny, when a port cannot answer: a relationship asked of a resource with no id", () =>
    withFixture((fixture) =>
      Effect.gen(function* () {
        const client = yield* mcpClient(fixture, { catalogue: AUTHOR_POLICY });

        const { isError, answer } = yield* called(client, "simulate", SimulateAnswer, {
          ...askedOf(ROW),
          resource: "{}",
        });

        expect(isError).toBe(false);
        expect(answer).toEqual({ _tag: "Failed", error: untrusted("MissingResourceId", "label") });
      }),
    ),
  );

  it.live("pins the clock to at and answers it as an ISO instant, refusing any other text before reading anything", () =>
    withFixture((fixture) =>
      Effect.gen(function* () {
        const client = yield* mcpClient(fixture, { catalogue: AUTHOR_POLICY });

        const pinned = yield* called(client, "simulate", SimulateAnswer, askedOf(ROW, { at: "2026-12-10T10:02:14+01:00" }));
        const requestsBefore = fixture.requests.length;
        for (const at of ["tomorrow", "2026-12-10", "2026", "12/10/2026 10:02", "2026-12-10T10:02:14", "9999999999999"]) {
          const refused = yield* called(client, "simulate", SimulateAnswer, askedOf(ROW, { at }));
          expect([at, refused.refusal]).toEqual([at, { _tag: "InputRefused", field: "at", reason: "Malformed" }]);
          expect(refused.raw).not.toContain(at.length > 4 ? at : "NEVER");
        }

        expect(pinned.answer?._tag === "Evaluated" && pinned.answer.at).toBe("2026-12-10T09:02:14.000Z");
        expect(fixture.requests.length - requestsBefore).toBe(6);
      }),
    ),
  );

  it.live("answers no at when none was pinned, and none for a failure that was", () =>
    withFixture((fixture) =>
      Effect.gen(function* () {
        const client = yield* mcpClient(fixture, { catalogue: AUTHOR_POLICY });
        const checked = yield* called(client, "check", CheckAnswer, {
          policy: "author-only",
          subject: JSON.stringify({ id: "alice" }),
          action: "docs.edit",
          resource: DOC,
        });

        const unpinned = yield* called(client, "simulate", SimulateAnswer, askedOf("{}"));
        const failedPinned = yield* called(client, "simulate", SimulateAnswer, {
          ...askedOf(ROW, { at: "2026-12-10T10:02:14Z" }),
          resource: "{}",
        });

        expect(unpinned.structured).toEqual(checked.structured);
        expect(Object.keys(unpinned.structured ?? {})).not.toContain("at");
        expect(failedPinned.answer?._tag).toBe("Failed");
        expect(Object.keys(failedPinned.structured ?? {})).not.toContain("at");
      }),
    ),
  );

  it.live("refuses a subject, a resource and fixtures that do not decode in simulate too, naming each", () =>
    withFixture((fixture) =>
      Effect.gen(function* () {
        const client = yield* mcpClient(fixture, { catalogue: AUTHOR_POLICY });

        for (const [field, text] of [
          ["subject", '{"id":7}'],
          ["resource", "[1]"],
          ["fixtures", '{"history":3}'],
        ] as const) {
          const refused = yield* called(client, "simulate", SimulateAnswer, askedOf(ROW, { [field]: text }));
          expect([field, refused.refusal?._tag === "InputRefused" && refused.refusal.field]).toEqual([field, field]);
        }
      }),
    ),
  );

  it.live("refuses an at over its bound before the handler runs", () =>
    withFixture((fixture) =>
      Effect.gen(function* () {
        const client = yield* mcpClient(fixture, { catalogue: AUTHOR_POLICY });

        const result = yield* client.callTool({ name: "simulate", arguments: askedOf(ROW, { at: "2".repeat(65) }) });

        expect(result.isError).toBe(true);
        expect(JSON.stringify(result)).toContain("invalidInput");
      }),
    ),
  );

  it.live("refuses fixtures that do not decode, naming the field and none of the text", () =>
    withFixture((fixture) =>
      Effect.gen(function* () {
        const client = yield* mcpClient(fixture, { catalogue: AUTHOR_POLICY });

        for (const fixtures of ['{"unknown":1}', "not json", '{"relationships":[{"subjectId":1}]}']) {
          const refused = yield* called(client, "simulate", SimulateAnswer, askedOf(fixtures));
          expect(refused.refusal?._tag).toBe("InputRefused");
          expect(refused.refusal?._tag === "InputRefused" && refused.refusal.field).toBe("fixtures");
          expect(refused.raw).not.toContain("unknown");
        }
      }),
    ),
  );
});

describe("a policy named by a held decision's ref", () => {
  const catalog = definePolicies({ "doc-policy": hasRole("member") });
  const ASKED = hasRole("member");

  it.live("finds the policy the server's record names, and says UnknownPolicy with the ref fenced for one it does not", () =>
    withFixture((fixture) =>
      Effect.gen(function* () {
        yield* fixture.decide({
          subject: "bob",
          policy: ASKED,
          roles: ["member"],
          declared: declaredPolicies(catalog),
          evaluationId: "ev-1",
        });
        const ref = catalog.refsOf(ASKED)[0] ?? "";
        const client = yield* mcpClient(fixture);
        const question = { subject: MEMBER, action: "docs.read", resource: DOC };

        const found = yield* called(client, "check", CheckAnswer, { ...question, policy: ref });
        const unknown = yield* called(client, "check", CheckAnswer, { ...question, policy: `${ref}0` });

        expect(ref).toContain("doc-policy#");
        expect(found.answer?._tag === "Evaluated" && found.answer.verdict).toBe("Allow");
        expect(unknown.refusal?._tag).toBe("UnknownPolicy");
        expect(unknown.raw).toContain("\u27e6untrusted\u27e7");
      }),
    ),
  );

  it.live("reads the server's records only when the name is not the catalogue's", () =>
    withFixture((fixture) =>
      Effect.gen(function* () {
        const client = yield* mcpClient(fixture, { catalogue: CATALOGUE });

        yield* called(client, "check", CheckAnswer, { policy: "doc-policy", subject: MEMBER, action: "a", resource: DOC });
        const afterCatalogue = fixture.requests.length;
        yield* called(client, "check", CheckAnswer, { policy: "other", subject: MEMBER, action: "a", resource: DOC });

        expect(afterCatalogue).toBe(1);
        // The diagnostics probe, then the one read of the decisions backlog: no port route is asked.
        expect(fixture.requests.slice(afterCatalogue).map((request) => request.url.replace(fixture.text, ""))).toEqual([
          "/__diagnostics",
          "/__decisions",
        ]);
      }),
    ),
  );
});

describe("the pinned clock", () => {
  it.live("is the instant at names for what runs under it, and the ambient wall clock without one", () =>
    Effect.gen(function* () {
      const instant = Date.UTC(2026, 11, 10, 10, 2, 14);

      const pinned = yield* clockAt(instant, Clock.currentTimeMillis);
      const ambient = yield* clockAt(undefined, Clock.currentTimeMillis);

      expect(pinned).toBe(instant);
      expect(Math.abs(ambient - Date.now())).toBeLessThan(60_000);
      expect(Option.getOrUndefined(atOf("2026-12-10T10:02:14Z"))).toBe(instant);
      expect(Option.isNone(atOf("2026-12-10T10:02:14"))).toBe(true);
    }),
  );
});

describe("simulate's description", () => {
  it.live("begins with the preamble and is registered read-only", () =>
    withFixture((fixture) =>
      Effect.gen(function* () {
        const client = yield* mcpClient(fixture);

        const { tools } = yield* client.listTools();
        const listed = tools.find((one) => one.name === "simulate");

        expect(listed?.description).toBe(simulateTool.description);
        expect(listed?.description?.startsWith(`${MCP_PREAMBLE} `)).toBe(true);
        expect(listed?.annotations?.readOnlyHint).toBe(true);
      }),
    ),
  );
});
