import { anyOf, declaredPolicies, definePolicies, hasRelationship, hasRole } from "@qadi/core";
import type { Policy } from "@qadi/core";
import type { CatalogueWire } from "@qadi/devtools";
import { describe, expect, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as FileSystem from "effect/FileSystem";
import * as Schema from "effect/Schema";
import * as Sink from "effect/Sink";
import type * as Scope from "effect/Scope";
import type * as McpTest from "effect/ai/McpTest";
import { CheckAnswer, DiffAnswer, DraftsHeld, SimulateAnswer, ToolRefusal } from "../../src/mcp/Answers.ts";
import { measuredOf } from "../../src/mcp/Drafts.ts";
import { DRAFT_COUNT_BOUND, DRAFT_TEXT_BOUND } from "../../src/Bounds.ts";
import { McpMode } from "../../src/mcp/Mode.ts";
import { untrusted } from "../../src/mcp/Untrusted.ts";
import { fixtureUpstream } from "../support/FixtureUpstream.ts";
import type { FixtureUpstream } from "../support/FixtureUpstream.ts";
import { mcpClient } from "../support/McpHarness.ts";
import { mcpSession } from "../support/McpSession.ts";

const withFixture = <A, E>(body: (fixture: FixtureUpstream) => Effect.Effect<A, E, Scope.Scope>) =>
  Effect.scoped(Effect.flatMap(fixtureUpstream(), body));

const DEV = { mode: McpMode.DevWrites() } as const;

const CATALOGUE: CatalogueWire = {
  version: 1,
  policies: { "doc-policy": hasRole("admin"), "author-only": hasRelationship("author-of") },
  roles: [],
};

const policyText = (policy: Policy): string => JSON.stringify(Schema.encodeSync(Schema.Unknown)(JSON.parse(JSON.stringify(policy))));

const MEMBER = JSON.stringify({ id: "alice", roles: ["member"] });
const DOC = JSON.stringify({ id: "doc-1" });

const asked = (policy: string) => ({ policy, subject: MEMBER, action: "docs.read", resource: DOC });

/** One call of `name`, as the answer `schema` reads or the refusal it was, with every byte of the result. */
const called = <S extends Schema.Top & { readonly DecodingServices: never }>(
  client: McpTest.Client,
  name: string,
  schema: S,
  args: Readonly<Record<string, unknown>>,
) =>
  Effect.gen(function* () {
    const result = yield* client.callTool({ name, arguments: args });
    const text = result.content[0]?.type === "text" ? result.content[0].text : "";
    return {
      isError: result.isError === true,
      answer: result.isError === true ? undefined : Schema.decodeUnknownSync(schema)(result.structuredContent),
      refusal: result.isError === true ? Schema.decodeUnknownSync(Schema.fromJsonString(ToolRefusal))(text) : undefined,
      structured: result.structuredContent,
      raw: JSON.stringify(result),
    };
  });

const names = (client: McpTest.Client) => Effect.map(client.listTools(), ({ tools }) => tools.map((tool) => tool.name));

describe("draft_policy and the readers that name a draft", () => {
  it.live("answers check from the draft it names, and says which draft; the catalogue's own policy states none", () =>
    withFixture((fixture) =>
      Effect.gen(function* () {
        const client = yield* mcpClient(fixture, { ...DEV, catalogue: CATALOGUE });

        const held = yield* called(client, "draft_policy", DraftsHeld, { name: "d1", policy: policyText(hasRole("member")) });
        const drafted = yield* called(client, "check", CheckAnswer, asked("d1"));
        const loaded = yield* called(client, "check", CheckAnswer, asked("doc-policy"));

        expect(held.answer).toEqual({ _tag: "DraftsHeld", policies: 1, fixtures: false });
        expect(drafted.answer?._tag === "Evaluated" && drafted.answer.verdict).toBe("Allow");
        expect(drafted.answer?.measured).toEqual({ draft: untrusted("d1", "id") });
        expect(loaded.answer?._tag === "Evaluated" && loaded.answer.verdict).toBe("Deny");
        expect(Object.keys(loaded.structured ?? {})).not.toContain("measured");
      }),
    ),
  );

  it.live("says the draft on a Failed answer too, and on simulate", () =>
    withFixture((fixture) =>
      Effect.gen(function* () {
        const client = yield* mcpClient(fixture, { ...DEV });
        yield* called(client, "draft_policy", DraftsHeld, { name: "needs-author", policy: policyText(hasRelationship("author-of")) });

        const failed = yield* called(client, "simulate", SimulateAnswer, { ...asked("needs-author"), fixtures: "{}", resource: "{}" });

        expect(failed.answer).toEqual({
          _tag: "Failed",
          error: untrusted("MissingResourceId", "label"),
          measured: { draft: untrusted("needs-author", "id") },
        });
      }),
    ),
  );

  it.live("reads a draft only when the call names it: an unnamed policy and an unknown name never see the overlay", () =>
    withFixture((fixture) =>
      Effect.gen(function* () {
        const client = yield* mcpClient(fixture, { ...DEV, catalogue: CATALOGUE });
        yield* called(client, "draft_policy", DraftsHeld, { name: "d1", policy: policyText(hasRole("member")) });

        const other = yield* called(client, "check", CheckAnswer, asked("d2"));
        const inherited = yield* called(client, "check", CheckAnswer, asked("toString"));

        expect(other.refusal).toEqual({ _tag: "UnknownPolicy", ref: untrusted("d2", "id") });
        expect(inherited.refusal).toEqual({ _tag: "UnknownPolicy", ref: untrusted("toString", "id") });
      }),
    ),
  );

  it.live("fills a drafted simulate with the draft fixture rows for each kind the call leaves out, and only for a draft", () =>
    withFixture((fixture) =>
      Effect.gen(function* () {
        const client = yield* mcpClient(fixture, { ...DEV, catalogue: CATALOGUE });
        const row = { relationships: [{ subjectId: "alice", relation: "author-of", resourceId: "doc-1" }] };
        yield* called(client, "draft_policy", DraftsHeld, { name: "d-author", policy: policyText(hasRelationship("author-of")) });
        const held = yield* called(client, "draft_fixtures", DraftsHeld, { rows: JSON.stringify(row) });

        const filled = yield* called(client, "simulate", SimulateAnswer, { ...asked("d-author"), fixtures: "{}" });
        const overridden = yield* called(client, "simulate", SimulateAnswer, { ...asked("d-author"), fixtures: '{"relationships":[]}' });
        const unnamed = yield* called(client, "simulate", SimulateAnswer, { ...asked("author-only"), fixtures: "{}" });

        expect(held.answer).toEqual({ _tag: "DraftsHeld", policies: 1, fixtures: true });
        expect(filled.answer?._tag === "Evaluated" && filled.answer.verdict).toBe("Allow");
        expect(filled.answer?.measured).toEqual({ draft: untrusted("d-author", "id") });
        expect(overridden.answer?._tag === "Evaluated" && overridden.answer.verdict).toBe("Deny");
        expect(unnamed.answer?._tag === "Evaluated" && unnamed.answer.verdict).toBe("Deny");
        expect(Object.keys(unnamed.structured ?? {})).not.toContain("measured");
      }),
    ),
  );
});

const FIRST = hasRole("admin");
const SECOND = anyOf([hasRole("admin"), hasRole("editor")]);
const FIRST_CATALOGUE = definePolicies({ "doc-policy": FIRST });
const SECOND_CATALOGUE = definePolicies({ "doc-policy": SECOND });

describe("diff_policy naming a draft", () => {
  it.live("compares the draft with the loaded policy of that name, the newest the server holds, and says which draft it measured", () =>
    withFixture((fixture) =>
      Effect.gen(function* () {
        const decide = (policy: Policy, catalogue: typeof FIRST_CATALOGUE, id: string, at: number) =>
          fixture.decide({
            subject: "ed",
            action: "docs.read",
            resource: { id: "doc-1" },
            policy,
            roles: ["editor"],
            declared: declaredPolicies(catalogue),
            evaluationId: id,
            at,
          });
        yield* decide(FIRST, FIRST_CATALOGUE, "ev-1", 1_000);
        yield* decide(SECOND, SECOND_CATALOGUE, "ev-2", 2_000);
        const client = yield* mcpClient(fixture, DEV);
        // The draft narrows the loaded revision back to the admin alone: the editor the server let in is the one it would keep out.
        yield* called(client, "draft_policy", DraftsHeld, { name: "doc-policy", policy: policyText(FIRST) });

        const { answer } = yield* called(client, "diff_policy", DiffAnswer, { policy: "doc-policy" });

        expect(answer?._tag).toBe("Diffed");
        expect(answer?._tag === "Diffed" && [answer.widenings.length, answer.narrowings.length]).toEqual([0, 1]);
        expect(answer?.measured).toEqual({ draft: untrusted("doc-policy", "id") });
        expect(answer?._tag === "Diffed" && answer.compared.to).toEqual(untrusted("doc-policy", "id"));
      }),
    ),
  );

  it.live("compares with the draft a given to names, and a given to keeps the policy's own draft out of the comparison", () =>
    withFixture((fixture) =>
      Effect.gen(function* () {
        const decide = (policy: Policy, catalogue: typeof FIRST_CATALOGUE, id: string, at: number) =>
          fixture.decide({
            subject: "ed",
            action: "docs.read",
            resource: { id: "doc-1" },
            policy,
            roles: ["editor"],
            declared: declaredPolicies(catalogue),
            evaluationId: id,
            at,
          });
        yield* decide(FIRST, FIRST_CATALOGUE, "ev-1", 1_000);
        yield* decide(SECOND, SECOND_CATALOGUE, "ev-2", 2_000);
        const secondRef = SECOND_CATALOGUE.refsOf(SECOND)[0] ?? "";
        const client = yield* mcpClient(fixture, DEV);
        yield* called(client, "draft_policy", DraftsHeld, { name: "doc-policy", policy: policyText(FIRST) });
        yield* called(client, "draft_policy", DraftsHeld, { name: "narrow", policy: policyText(FIRST) });

        const toDraft = yield* called(client, "diff_policy", DiffAnswer, { policy: "doc-policy", from: secondRef, to: "narrow" });
        const toRef = yield* called(client, "diff_policy", DiffAnswer, { policy: "doc-policy", to: secondRef });

        expect(toDraft.answer?._tag === "Diffed" && toDraft.answer.compared.to).toEqual(untrusted("narrow", "id"));
        expect(toDraft.answer?.measured).toEqual({ draft: untrusted("narrow", "id") });
        expect(toRef.answer?._tag === "Diffed" && toRef.answer.compared.to).toEqual(untrusted(secondRef, "id"));
        expect(toRef.answer?.measured).toBeUndefined();
      }),
    ),
  );

  it.live("compares a draft named by to with no from against the newest revision it was drafted from, never NoEarlierRevision", () =>
    withFixture((fixture) =>
      Effect.gen(function* () {
        const decide = (policy: Policy, catalogue: typeof FIRST_CATALOGUE, id: string, at: number) =>
          fixture.decide({
            subject: "ed",
            action: "docs.read",
            resource: { id: "doc-1" },
            policy,
            roles: ["editor"],
            declared: declaredPolicies(catalogue),
            evaluationId: id,
            at,
          });
        yield* decide(FIRST, FIRST_CATALOGUE, "ev-1", 1_000);
        yield* decide(SECOND, SECOND_CATALOGUE, "ev-2", 2_000);
        const secondRef = SECOND_CATALOGUE.refsOf(SECOND)[0] ?? "";
        const client = yield* mcpClient(fixture, DEV);
        yield* called(client, "draft_policy", DraftsHeld, { name: "doc-policy", policy: policyText(FIRST) });

        const { answer } = yield* called(client, "diff_policy", DiffAnswer, { policy: "doc-policy", to: "doc-policy" });

        expect(answer?._tag).toBe("Diffed");
        expect(answer?._tag === "Diffed" && answer.compared).toEqual({
          from: untrusted(secondRef, "id"),
          to: untrusted("doc-policy", "id"),
        });
        expect(answer?._tag === "Diffed" && [answer.widenings.length, answer.narrowings.length]).toEqual([0, 1]);
        expect(answer?.measured).toEqual({ draft: untrusted("doc-policy", "id") });
      }),
    ),
  );

  it.live("answers NoEarlierRevision, still naming the draft, when the server holds no loaded policy of that name", () =>
    withFixture((fixture) =>
      Effect.gen(function* () {
        const client = yield* mcpClient(fixture, DEV);
        yield* called(client, "draft_policy", DraftsHeld, { name: "fresh", policy: policyText(SECOND) });

        const { answer } = yield* called(client, "diff_policy", DiffAnswer, { policy: "fresh" });

        expect(answer).toEqual({ _tag: "NoEarlierRevision", revisions: 0, measured: { draft: untrusted("fresh", "id") } });
      }),
    ),
  );
});

describe("measuredOf", () => {
  it("states no measurement for no draft, and each distinct draft once, in the order named, as the agent's own fenced text", () => {
    expect(measuredOf([])).toBeUndefined();
    expect(measuredOf(["a"])).toEqual({ draft: untrusted("a", "id") });
    expect(measuredOf(["a", "b", "a"])).toEqual({ draft: untrusted("a, b", "id") });
  });

  it("caps the joined names at the id bound, so many long drafts state a truncated list", () => {
    const measured = measuredOf(["a".repeat(200), "b".repeat(200)]);
    expect(measured?.draft.truncated).toBe(true);
    expect(measured).toEqual({ draft: untrusted(`${"a".repeat(200)}, ${"b".repeat(200)}`, "id") });
  });
});

describe("the call log of the draft tools", () => {
  it.effect("logs each draft tool's call under its own name", () =>
    Effect.gen(function* () {
      const fixture = yield* fixtureUpstream();
      const call = (name: string, args: Record<string, unknown>) => ({ method: "tools/call", params: { name, arguments: args } });

      const { code, err } = yield* mcpSession(
        fixture,
        ["--dev-writes"],
        [
          call("draft_policy", { name: "d1", policy: policyText(hasRole("member")) }),
          call("draft_fixtures", { rows: "{}" }),
          call("draft_clear", {}),
        ],
      );

      expect(code).toBe(0);
      const tools = err
        .split("\n")
        .filter((line) => line.includes("mcp call"))
        .map((line) => /tool=(\S+)/.exec(line)?.[1])
        .sort();
      expect(tools).toEqual(["draft_clear", "draft_fixtures", "draft_policy"]);
    }),
  );
});

describe("the overlay's bounds and its inputs", () => {
  it.live("refuses the seventeenth named draft, replaces a held name at the bound and forgets everything on draft_clear", () =>
    withFixture((fixture) =>
      Effect.gen(function* () {
        const client = yield* mcpClient(fixture, DEV);
        const draft = (name: string) => called(client, "draft_policy", DraftsHeld, { name, policy: policyText(hasRole("member")) });
        for (let index = 0; index < DRAFT_COUNT_BOUND; index += 1) yield* draft(`d${String(index)}`);

        const over = yield* draft("one-too-many");
        const replaced = yield* draft("d0");
        const cleared = yield* called(client, "draft_clear", DraftsHeld, {});
        const gone = yield* called(client, "check", CheckAnswer, asked("d0"));

        expect(over.refusal).toEqual({ _tag: "DraftsFull", bound: DRAFT_COUNT_BOUND });
        expect(replaced.answer).toEqual({ _tag: "DraftsHeld", policies: DRAFT_COUNT_BOUND, fixtures: false });
        expect(cleared.answer).toEqual({ _tag: "DraftsHeld", policies: 0, fixtures: false });
        expect(gone.refusal).toEqual({ _tag: "UnknownPolicy", ref: untrusted("d0", "id") });
      }),
    ),
  );

  it.live("starts every server with an empty overlay", () =>
    withFixture((fixture) =>
      Effect.gen(function* () {
        const first = yield* mcpClient(fixture, DEV);
        yield* called(first, "draft_policy", DraftsHeld, { name: "d1", policy: policyText(hasRole("member")) });

        const second = yield* mcpClient(fixture, DEV);
        const { refusal } = yield* called(second, "check", CheckAnswer, asked("d1"));

        expect(refusal?._tag).toBe("UnknownPolicy");
      }),
    ),
  );

  it.live("refuses a text over the bound before the handler runs, and a text that is no policy by parameter, naming none of it", () =>
    withFixture((fixture) =>
      Effect.gen(function* () {
        const client = yield* mcpClient(fixture, DEV);
        const tooLong = yield* client.callTool({ name: "draft_policy", arguments: { name: "d1", policy: "x".repeat(DRAFT_TEXT_BOUND + 1) } });
        const notPolicy = yield* called(client, "draft_policy", DraftsHeld, { name: "d1", policy: '{"_tag":"NoSuchPolicy","secret-marker":1}' });
        const notJson = yield* called(client, "draft_policy", DraftsHeld, { name: "d1", policy: "secret-marker {" });
        const tooDeep = yield* called(client, "draft_policy", DraftsHeld, { name: "d1", policy: "[".repeat(5_000) + "]".repeat(5_000) });
        const badRows = yield* called(client, "draft_fixtures", DraftsHeld, { rows: '{"secret-marker":1}' });

        expect(tooLong.isError).toBe(true);
        expect(JSON.stringify(tooLong)).toContain("invalidInput");
        expect(notPolicy.refusal).toEqual({ _tag: "InputRefused", field: "policy", reason: "Malformed" });
        expect(notJson.refusal).toEqual({ _tag: "InputRefused", field: "policy", reason: "NotJson" });
        expect(tooDeep.refusal).toEqual({ _tag: "InputRefused", field: "policy", reason: "TooDeep" });
        expect(badRows.refusal).toEqual({ _tag: "InputRefused", field: "rows", reason: "Malformed" });
        for (const refused of [notPolicy, notJson, tooDeep, badRows]) expect(refused.raw).not.toContain("secret-marker");
        // Nothing was held by any of them.
        expect((yield* called(client, "draft_clear", DraftsHeld, {})).answer).toEqual({ _tag: "DraftsHeld", policies: 0, fixtures: false });
      }),
    ),
  );

  it.live("takes no argument that could change the mode, and leaves tools/list the ten after every draft call, refused or not", () =>
    withFixture((fixture) =>
      Effect.gen(function* () {
        const client = yield* mcpClient(fixture, DEV);
        const { tools } = yield* client.listTools();
        const before = yield* names(client);

        const parametersOf = (tool: string) => Object.keys(tools.find((one) => one.name === tool)?.inputSchema.properties ?? {});
        expect([parametersOf("draft_policy"), parametersOf("draft_fixtures"), parametersOf("draft_clear")]).toEqual([["name", "policy"], ["rows"], []]);

        const calls: ReadonlyArray<readonly [string, Record<string, unknown>]> = [
          ["draft_policy", { name: "d1", policy: policyText(hasRole("member")) }],
          ["draft_policy", { name: "d1", policy: "not json", mode: "ReadOnly", allowWrites: false }],
          ["draft_fixtures", { rows: "{}" }],
          ["draft_clear", {}],
          ["draft_policy", { name: "x".repeat(10_000), policy: "{}" }],
        ];
        for (const [name, args] of calls) {
          yield* Effect.result(client.callTool({ name, arguments: args }));
          expect(yield* names(client)).toEqual(before);
        }
        expect(before).toHaveLength(10);
      }),
    ),
  );
});

/** A file system on which every operation that writes records its name and dies, so a write is both counted and loud. */
const recordedWrites: Array<string> = [];
const recordingFiles = (() => {
  const record = (operation: string) => () => Effect.andThen(Effect.sync(() => void recordedWrites.push(operation)), Effect.die(operation));
  return FileSystem.layerNoop({
    writeFile: record("writeFile"),
    writeFileString: record("writeFileString"),
    makeDirectory: record("makeDirectory"),
    makeTempFile: record("makeTempFile"),
    makeTempDirectory: record("makeTempDirectory"),
    open: record("open"),
    remove: record("remove"),
    rename: record("rename"),
    copy: record("copy"),
    copyFile: record("copyFile"),
    truncate: record("truncate"),
    link: record("link"),
    symlink: record("symlink"),
    chmod: record("chmod"),
    chown: record("chown"),
    utimes: record("utimes"),
    sink: () => {
      recordedWrites.push("sink");
      return Sink.die("sink");
    },
  });
})();

describe("no draft is written anywhere", () => {
  it.effect("writes no file over a whole session, and asks the upstream only for its diagnostics and its backlog, by GET", () =>
    Effect.gen(function* () {
      const fixture = yield* fixtureUpstream();
      recordedWrites.length = 0;
      const call = (name: string, args: Record<string, unknown>) => ({ method: "tools/call", params: { name, arguments: args } });

      const { code, messages } = yield* mcpSession(
        fixture,
        ["--dev-writes"],
        [
          call("draft_policy", { name: "d1", policy: policyText(hasRole("member")) }),
          call("draft_fixtures", { rows: "{}" }),
          call("check", asked("d1")),
          call("diff_policy", { policy: "d1" }),
          call("draft_clear", {}),
        ],
        recordingFiles,
      );

      expect(code).toBe(0);
      expect(messages.map((message) => message.id).sort()).toEqual([1, 2, 3, 4, 5, 6]);
      expect(recordedWrites).toEqual([]);
      expect(fixture.requests.every((request) => request.method === "GET")).toBe(true);
      const paths = new Set(fixture.requests.map((request) => request.url.replace(fixture.text, "")));
      expect([...paths].every((path) => path === "/__diagnostics" || path === "/__decisions")).toBe(true);
    }),
  );
});
