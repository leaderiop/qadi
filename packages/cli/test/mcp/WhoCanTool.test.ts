import { allOf, Allow, Deny, hasCustom, hasPermission, hasRole, makeSubject, makeSubjectId, not, obliged, obligation, permission, role } from "@qadi/core";
import { CandidateSubject, WhoCan, whoCanRun, whoCanText } from "@qadi/devtools";
import type { CatalogueWire, WhyNotBranch } from "@qadi/devtools";
import { describe, expect, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as HashMap from "effect/HashMap";
import * as Schema from "effect/Schema";
import type * as Scope from "effect/Scope";
import type * as McpTest from "effect/ai/McpTest";
import { ToolRefusal, WhoCanToolAnswer } from "../../src/mcp/Answers.ts";
import { answerOf, rowOf, whoCanTool } from "../../src/mcp/WhoCanTool.ts";
import { MCP_PREAMBLE, UNTRUSTED_FENCE, untrusted } from "../../src/mcp/Untrusted.ts";
import { READ, fixtureUpstream } from "../support/FixtureUpstream.ts";
import type { FixtureUpstream, FixtureUpstreamOptions } from "../support/FixtureUpstream.ts";
import { mcpClient } from "../support/McpHarness.ts";

const EDIT = permission("docs", "edit");

const CATALOGUE: CatalogueWire = {
  version: 1,
  policies: { "doc-editors": hasPermission(EDIT) },
  roles: [role({ name: "editor", permissions: [EDIT] }), role({ name: "viewer", permissions: [permission("docs", "read")] })],
};

const DOC = JSON.stringify({ id: "doc-1" });

const asked = (extra: Readonly<Record<string, unknown>> = {}) => ({
  policy: "doc-editors",
  action: "docs.edit",
  resource: DOC,
  candidates: "[]",
  ...extra,
});

const withFixture = <A, E>(
  options: FixtureUpstreamOptions,
  body: (fixture: FixtureUpstream) => Effect.Effect<A, E, Scope.Scope>,
) => Effect.scoped(Effect.flatMap(fixtureUpstream({ whoCan: true, ...options }), body));

/** One call of `who_can`: the answer it made, or the refusal it was, with every byte of the result. */
const called = (client: McpTest.Client, args: Readonly<Record<string, unknown>>) =>
  Effect.gen(function* () {
    const result = yield* client.callTool({ name: "who_can", arguments: args });
    const text = result.content[0]?.type === "text" ? result.content[0].text : "";
    return {
      isError: result.isError === true,
      answer: result.isError === true ? undefined : Schema.decodeUnknownSync(WhoCanToolAnswer)(result.structuredContent),
      refusal: result.isError === true ? Schema.decodeUnknownSync(Schema.fromJsonString(ToolRefusal))(text) : undefined,
      raw: JSON.stringify(result),
    };
  });

const urlsOf = (fixture: FixtureUpstream) => fixture.requests.map((request) => request.url.replace(fixture.text, ""));

describe("who_can through the MCP machinery", () => {
  it.live("answers the editor role allowed and the viewer and no-role candidates denied, with the heading in the dock's words", () =>
    withFixture({}, (fixture) =>
      Effect.gen(function* () {
        const client = yield* mcpClient(fixture, { catalogue: CATALOGUE });

        const { isError, answer } = yield* called(client, asked());

        expect(isError).toBe(false);
        // The two roles and the no-role subject: the candidate set is `candidatesOf` the catalogue, the dock's own.
        expect(answer?.heading).toBe("Allowed among 3 candidates (1)");
        expect(answer?.summary).toBe("1 of 3 candidates allowed, 2 denied.");
        expect(answer?.completed).toBe(true);
        expect(answer?.rows.map((row) => [row._tag, row.candidate.text])).toEqual([
          ["Allowed", "⟦untrusted⟧any subject holding role editor⟦/untrusted⟧"],
          ["Denied", "⟦untrusted⟧any subject holding role viewer⟦/untrusted⟧"],
          ["Denied", "⟦untrusted⟧a subject with no role⟦/untrusted⟧"],
        ]);
        const allowed = answer?.rows[0];
        expect(allowed?._tag === "Allowed" && allowed.fields).toEqual({ _tag: "EveryField" });
        expect(allowed?._tag === "Allowed" && allowed.path.length).toBeGreaterThan(0);
        // The read probe, then the whoCan grant route: nothing read from a store.
        expect(urlsOf(fixture)).toEqual(["/__diagnostics", "/__who-can"]);
      }),
    ),
  );

  it.live("says what blocks a denied row under the whoCan grant alone, with whyNot neither held nor asked for", () =>
    withFixture({}, (fixture) =>
      Effect.gen(function* () {
        const policies = { guarded: allOf([hasRole("editor"), not(hasRole("banned"))]) };
        const client = yield* mcpClient(fixture, { catalogue: { version: 1, policies, roles: [] } });
        const candidates = JSON.stringify([{ id: "eve", roles: ["editor", "banned"] }]);

        const { answer } = yield* called(client, asked({ policy: "guarded", candidates }));

        const eve = answer?.rows.find((row) => row.candidate.text.includes("eve"));
        expect(eve?._tag === "Denied" && eve.blocked).toEqual(untrusted("✕ A negated requirement held: not banned", "reason"));
        expect(urlsOf(fixture)).toEqual(["/__diagnostics", "/__who-can"]);
      }),
    ),
  );

  it.live("adds the typed subjects given, fenced, and states the limits of the answer with CandidatesOnly first", () =>
    withFixture({}, (fixture) =>
      Effect.gen(function* () {
        const client = yield* mcpClient(fixture, { catalogue: CATALOGUE });

        const { answer } = yield* called(
          client,
          asked({ candidates: JSON.stringify([{ id: "alice", permissions: ["docs:edit"] }, { id: "bob" }]) }),
        );

        expect(answer?.heading).toBe("Allowed among 5 candidates (2)");
        expect(answer?.rows.map((row) => row.candidate.text.slice(UNTRUSTED_FENCE.open.length, -UNTRUSTED_FENCE.close.length))).toEqual([
          "any subject holding role editor",
          "alice (typed)",
          "any subject holding role viewer",
          "a subject with no role",
          "bob (typed)",
        ]);
        expect(answer?.limits.map(({ kind }) => kind)).toEqual(["CandidatesOnly", "DirectoryNotRead"]);
        expect(answer?.limits[0]?.lines[0]).toContain("5 candidates");
        expect(answer?.limits[1]?.lines).toEqual(["The host gave no subject directory, so declared roles and typed subjects were evaluated instead."]);
      }),
    ),
  );

  it.live("says a custom predicate was answered its fail-closed default, so its access is not seen", () =>
    withFixture({}, (fixture) =>
      Effect.gen(function* () {
        const client = yield* mcpClient(fixture, {
          catalogue: { ...CATALOGUE, policies: { custom: hasCustom("anything") } },
        });

        const { answer } = yield* called(client, asked({ policy: "custom" }));

        expect(answer?.limits.map(({ kind }) => kind)).toEqual(["CandidatesOnly", "DirectoryNotRead", "CustomAnsweredByDefault"]);
        expect(answer?.heading).toBe("Allowed among 3 candidates (0)");
      }),
    ),
  );

  it.live("states how many candidates it left out past the bound, never a silent cut", () =>
    withFixture({}, (fixture) =>
      Effect.gen(function* () {
        const client = yield* mcpClient(fixture, { catalogue: { ...CATALOGUE, roles: [] } });
        const many = JSON.stringify(Array.from({ length: 201 }, (_, index) => ({ id: `s${String(index)}` })));

        const { answer } = yield* called(client, asked({ candidates: many }));

        expect(answer?.heading).toBe("Allowed among 200 candidates (0)");
        expect(answer?.limits[0]?.lines).toHaveLength(2);
        expect(answer?.limits[0]?.lines[1]).toContain("1 more candidate was left out");
      }),
    ),
  );

  it.live("answers a duty an allow owes and the fields it exposes, fenced", () =>
    withFixture({}, (fixture) =>
      Effect.gen(function* () {
        const policy = obliged(obligation("audit-read", { level: 2 }, { advisory: true }), hasPermission(EDIT, { fields: ["title"] }));
        const client = yield* mcpClient(fixture, { catalogue: { ...CATALOGUE, policies: { duty: policy } } });

        const { answer } = yield* called(client, asked({ policy: "duty" }));

        const allowed = answer?.rows[0];
        expect(allowed?._tag === "Allowed" && allowed.fields).toEqual({ _tag: "Fields", names: [untrusted("title", "id")] });
        expect(allowed?._tag === "Allowed" && allowed.obligations).toEqual([
          { id: untrusted("audit-read", "label"), advisory: true, attributes: untrusted('{"level":2}', "label") },
        ]);
      }),
    ),
  );
});

describe("who_can bounds every field a policy, a catalogue or the agent wrote", () => {
  const LONG = "x".repeat(400);
  const RESOURCE = "r".repeat(250);
  const BIG = permission(RESOURCE, "edit");

  it.live("caps each candidate phrase, field name and duty at its bound, says so, and names a denial's closest branch", () =>
    withFixture({}, (fixture) =>
      Effect.gen(function* () {
        const policy = obliged(obligation(LONG, { note: LONG }), hasPermission(BIG, { fields: [LONG] }));
        const client = yield* mcpClient(fixture, { catalogue: { version: 1, policies: { big: policy }, roles: [] } });

        const { answer } = yield* called(
          client,
          asked({
            policy: "big",
            action: `${RESOURCE}.edit`,
            candidates: JSON.stringify([{ id: `a${LONG}`, permissions: [`${RESOURCE}:edit`] }, { id: `b${LONG}` }]),
          }),
        );

        const allowed = answer?.rows.find((row) => row._tag === "Allowed");
        const denied = answer?.rows.find((row) => row._tag === "Denied" && row.candidate.text.includes("b"));
        expect(allowed?._tag === "Allowed" && allowed.candidate.truncated).toBe(true);
        expect(allowed?._tag === "Allowed" && allowed.fields._tag === "Fields" && allowed.fields.names.map((name) => name.truncated)).toEqual([true]);
        expect(allowed?._tag === "Allowed" && allowed.obligations.map((duty) => [duty.id.truncated, duty.attributes.truncated])).toEqual([[true, true]]);
        expect(denied?._tag === "Denied" && denied.candidate.truncated).toBe(true);
        // The dock's own labels are short, so a node's label is fenced and never cut; the closest branch is named at all.
        expect(denied?._tag === "Denied" && denied.closest?.text.startsWith(UNTRUSTED_FENCE.open)).toBe(true);
      }),
    ),
  );
});

describe("who_can's grants", () => {
  it.live("answers NotGranted whoCan and runs nothing when the whoCan route answers 403", () =>
    withFixture({}, (fixture) =>
      Effect.gen(function* () {
        fixture.setPermissions([READ]);
        const client = yield* mcpClient(fixture, { catalogue: CATALOGUE });

        const { isError, answer, refusal } = yield* called(client, asked());

        expect(isError).toBe(true);
        expect(answer).toBeUndefined();
        expect(refusal).toEqual({ _tag: "NotGranted", capability: "whoCan" });
        // The read probe and the grant probe, and no read of the log for a policy: nothing was decoded or evaluated.
        expect(urlsOf(fixture)).toEqual(["/__diagnostics", "/__who-can"]);
      }),
    ),
  );

  it.live("answers NotGranted whoCan when the server mounts no who-can route at all", () =>
    withFixture({ whoCan: false }, (fixture) =>
      Effect.gen(function* () {
        const client = yield* mcpClient(fixture, { catalogue: CATALOGUE });

        const { refusal } = yield* called(client, asked());

        expect(refusal).toEqual({ _tag: "NotGranted", capability: "whoCan" });
      }),
    ),
  );

  it.live("answers NotGranted read and asks for no grant when the diagnostics route answers 403", () =>
    withFixture({}, (fixture) =>
      Effect.gen(function* () {
        fixture.setPermissions([]);
        const client = yield* mcpClient(fixture, { catalogue: CATALOGUE });

        const { refusal } = yield* called(client, asked());

        expect(refusal).toEqual({ _tag: "NotGranted", capability: "read" });
        expect(urlsOf(fixture)).toEqual(["/__diagnostics"]);
      }),
    ),
  );

  it.live("asks again on every call: a whoCan revoked between two calls flips the second", () =>
    withFixture({}, (fixture) =>
      Effect.gen(function* () {
        const client = yield* mcpClient(fixture, { catalogue: CATALOGUE });

        const first = yield* called(client, asked());
        fixture.setPermissions([READ]);
        const second = yield* called(client, asked());

        expect(first.isError).toBe(false);
        expect(second.refusal).toEqual({ _tag: "NotGranted", capability: "whoCan" });
      }),
    ),
  );
});

describe("who_can's inputs", () => {
  it.live("refuses a resource and candidates that do not decode, naming the parameter and none of its text", () =>
    withFixture({}, (fixture) =>
      Effect.gen(function* () {
        const client = yield* mcpClient(fixture, { catalogue: CATALOGUE });

        for (const [field, text] of [
          ["resource", '["hunter2"]'],
          ["candidates", '[{"id":7,"leaked":"hunter2"}]'],
          ["candidates", "not json hunter2"],
        ] as const) {
          const refused = yield* called(client, asked({ [field]: text }));
          expect([field, refused.refusal?._tag === "InputRefused" && refused.refusal.field]).toEqual([field, field]);
          expect(refused.raw).not.toContain("hunter2");
        }
      }),
    ),
  );

  it.live("answers UnknownPolicy with the ref fenced for a policy neither the catalogue nor a held record names", () =>
    withFixture({}, (fixture) =>
      Effect.gen(function* () {
        const client = yield* mcpClient(fixture, { catalogue: CATALOGUE });

        const { refusal, raw } = yield* called(client, asked({ policy: "nope" }));

        expect(refusal).toEqual({ _tag: "UnknownPolicy", ref: untrusted("nope", "label") });
        expect(raw).toContain("⟦untrusted⟧");
      }),
    ),
  );

  it.live("refuses an over-long action before the handler runs", () =>
    withFixture({}, (fixture) =>
      Effect.gen(function* () {
        const client = yield* mcpClient(fixture, { catalogue: CATALOGUE });

        const result = yield* client.callTool({ name: "who_can", arguments: asked({ action: "a".repeat(257) }) });

        expect(result.isError).toBe(true);
        expect(JSON.stringify(result)).toContain("invalidInput");
        expect(fixture.requests).toEqual([]);
      }),
    ),
  );

  it.live("describes itself with the preamble, the whoCan permission and the read-only annotations", () =>
    withFixture({}, (fixture) =>
      Effect.gen(function* () {
        const client = yield* mcpClient(fixture);

        const { tools } = yield* client.listTools();

        const listed = tools.find((one) => one.name === "who_can");
        expect(listed?.description?.startsWith(`${MCP_PREAMBLE} `)).toBe(true);
        expect(listed?.description).toBe(whoCanTool.description);
        expect(listed?.description).toContain("whoCan permission");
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

describe("a row of the model as a row of the answer", () => {
  const candidate = CandidateSubject.Role({ role: role({ name: "editor" }) });

  it("answers a failed candidate and an uncaptured one as Failed, in the dock's sentence and fenced, never as a denial", () => {
    const failed = WhoCan.Failed({ candidate, error: { _tag: "AttributeResolveError" } });
    const missed = WhoCan.NotCaptured({ candidate, port: "AttributeResolver" });

    expect(rowOf(failed)).toEqual({
      _tag: "Failed",
      candidate: untrusted("any subject holding role editor", "label"),
      reason: untrusted(whoCanText.failedRow(failed).rest, "reason"),
    });
    expect(rowOf(missed)).toEqual({
      _tag: "Failed",
      candidate: untrusted("any subject holding role editor", "label"),
      reason: untrusted(" — not captured: the snapshot holds no answer from AttributeResolver.", "reason"),
    });
    expect(rowOf(failed)._tag).toBe("Failed");
  });

  it("caps the phrase of a candidate that could not be answered at the label bound", () => {
    const long = CandidateSubject.Role({ role: role({ name: "e".repeat(400) }) });

    const row = rowOf(WhoCan.Failed({ candidate: long, error: { _tag: "AttributeResolveError" } }));

    expect(row.candidate.truncated).toBe(true);
  });

  it("caps an allow's path labels and a denial's closest branch at the label bound, a failure's sentence at the reason bound", () => {
    const long = "x".repeat(300);
    const allowed = WhoCan.Allowed({
      candidate,
      decision: new Allow({
        evaluationId: "ev-1",
        subjectId: makeSubjectId("alice"),
        durationMillis: 1,
        trace: { policyTag: "HasPermission", allowed: true, children: [], obligations: [] },
      }),
      fields: undefined,
      obligations: [],
      path: [long],
    });
    const closest: WhyNotBranch = {
      rank: 1,
      path: "$",
      label: long,
      measured: true,
      denied: [],
      neverAsked: [],
      undetermined: [],
      blockedBy: [],
      evaluatedOnRequest: false,
    };
    const denied = WhoCan.Denied({
      candidate,
      decision: new Deny({
        evaluationId: "ev-2",
        subjectId: makeSubjectId("alice"),
        durationMillis: 1,
        trace: { policyTag: "HasPermission", allowed: false, reason: "no", children: [], obligations: [] },
      }),
      closest,
    });

    const allowedRow = rowOf(allowed);
    const deniedRow = rowOf(denied);
    const failedRow = rowOf(WhoCan.Failed({ candidate, error: { _tag: "E".repeat(1100) } }));

    expect(allowedRow._tag === "Allowed" && allowedRow.path).toEqual([untrusted(long, "label")]);
    expect(allowedRow._tag === "Allowed" && allowedRow.path[0]?.truncated).toBe(true);
    expect(deniedRow).toEqual({ _tag: "Denied", candidate: untrusted("any subject holding role editor", "label"), closest: untrusted(long, "label") });
    expect(deniedRow._tag === "Denied" && deniedRow.closest?.truncated).toBe(true);
    expect(failedRow._tag === "Failed" && failedRow.reason.truncated).toBe(true);
  });

  it.effect("says what blocks a closest branch, in the dock's words, and nothing for an open one ", () =>
    Effect.gen(function* () {
      const answer = yield* whoCanRun(
        {
          policy: allOf([hasRole("editor"), not(hasRole("banned"))]),
          action: "docs.edit",
          resource: { id: "doc-1" },
          candidates: [["editor", "banned"], ["viewer"]].map((roles) =>
            CandidateSubject.Typed({ subject: makeSubject({ id: roles.join("-"), roles }) }),
          ),
          source: { _tag: "Fixtures" },
          faults: HashMap.empty(),
        },
        {},
      );

      const [blocked, open] = Schema.encodeSync(WhoCanToolAnswer)(answerOf(answer)).rows;
      const said = "✕ A negated requirement held: not banned";
      expect(blocked?._tag === "Denied" && blocked.blocked).toEqual(untrusted(said, "reason"));
      const [first] = answer.denied;
      expect(first === undefined ? undefined : whoCanText.deniedRow(first).rest).toContain(`, blocked: ${said}`);
      expect(open?._tag === "Denied" && "blocked" in open).toBe(false);
    }));

  it("names no closest branch for a denial that has none", () => {
    const denied = WhoCan.Denied({
      candidate,
      decision: new Deny({
        evaluationId: "ev-2",
        subjectId: makeSubjectId("alice"),
        durationMillis: 1,
        trace: { policyTag: "HasPermission", allowed: false, reason: "no", children: [], obligations: [] },
      }),
      closest: undefined,
    });

    expect(Object.keys(rowOf(denied))).toEqual(["_tag", "candidate"]);
  });
});
