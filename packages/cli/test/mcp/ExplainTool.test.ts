import { allOf, hasRelationship, hasRole, ResourceRedaction } from "@qadi/core";
import { dockText } from "@qadi/devtools";
import { describe, expect, it } from "@effect/vitest";
import * as ConfigProvider from "effect/ConfigProvider";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Schema from "effect/Schema";
import type * as Scope from "effect/Scope";
import type * as McpTest from "effect/ai/McpTest";
import * as Command from "effect/cli/Command";
import * as TerminalCapabilities from "effect/cli/TerminalCapabilities";
import { readBacklog } from "../../src/Backlog.ts";
import { DECISION_ID_BOUND } from "../../src/Bounds.ts";
import { findHeldDecision, remediesOf } from "../../src/Explain.ts";
import { ExplainAnswer, ToolRefusal } from "../../src/mcp/Answers.ts";
import { explain } from "../../src/mcp/ExplainTool.ts";
import { mcpRedactionOf } from "../../src/mcp/McpRedaction.ts";
import { MCP_PREAMBLE, untrusted } from "../../src/mcp/Untrusted.ts";
import { qadiCommand } from "../../src/Program.ts";
import { makeUpstream, parseUpstream, routeUrl } from "../../src/Upstream.ts";
import type { Upstream } from "../../src/Upstream.ts";
import { CliTestServices } from "../CliTestLayer.ts";
import { FIXTURE_TOKEN, READ, REMEDIES, WHY_NOT, fixtureUpstream } from "../support/FixtureUpstream.ts";
import type { FixtureUpstream, FixtureUpstreamOptions } from "../support/FixtureUpstream.ts";
import { HOSTILE_STRINGS } from "../support/HostileCorpus.ts";
import { fixtureBearer, mcpClient } from "../support/McpHarness.ts";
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

/** What `qadi explain <url> <decision>` printed to standard output for the same fixture, a line per element. */
const printedLines = (fixture: FixtureUpstream, args: ReadonlyArray<string>) =>
  Effect.gen(function* () {
    const capture = stdioCapture();
    yield* Command.runWith(qadiCommand, { version: "0.0.0" })(["explain", fixture.text, ...args]).pipe(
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
    return capture.out.join("").split("\n").slice(0, -1);
  });

/** What `qadi explain <url> <decision> --json` printed for the same fixture, decoded as an agent decodes it. */
const printedBy = (fixture: FixtureUpstream, decision: string) =>
  Effect.map(printedLines(fixture, [decision, "--json"]), (lines) =>
    Schema.decodeUnknownSync(ExplainAnswer)(JSON.parse(lines.join(""))),
  );

/** The requests a fixture served for one route, by the URL the CLI asks. */
const requestsFor = (fixture: FixtureUpstream, route: "diagnostics" | "decisions" | "whyNot" | "remedies") =>
  Effect.gen(function* () {
    const url = yield* parseUpstream(fixture.text, []).pipe(Effect.orDie);
    return fixture.requests.filter((request) => request.url === routeUrl(url, route));
  });

/** The upstream a handler reads, with the fixture's token. */
const upstreamOf = (fixture: FixtureUpstream): Effect.Effect<Upstream> =>
  Effect.gen(function* () {
    const headers = [fixtureBearer()];
    return makeUpstream(yield* parseUpstream(fixture.text, headers).pipe(Effect.orDie), headers);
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

describe("explain: one section per grant", () => {
  it.live("answers whyNot and remedies as NotGranted whyNot without the whyNot grant, the remedies grant held, while qadi explain still prints Why not under read", () =>
    withFixture({ whyNot: true, remedies: true }, (fixture) =>
      Effect.gen(function* () {
        yield* fixture.decide(DENIAL);
        fixture.setPermissions([READ, REMEDIES]);
        const client = yield* mcpClient(fixture);

        const { answer, raw } = yield* explained(client, { decision: EVALUATION_ID });
        // The MCP call never asked the remedies grant; the terminal run below asks it for its own section.
        expect(yield* requestsFor(fixture, "remedies")).toEqual([]);
        const printed = yield* printedLines(fixture, [EVALUATION_ID]);

        expect(answer?.whyNot).toEqual({ _tag: "NotGranted", capability: "whyNot" });
        expect(answer?.remedies).toEqual({ _tag: "NotGranted", capability: "whyNot" });
        expect(raw).not.toContain("branches");
        expect(raw).not.toContain("branchRank");
        expect(answer?.explanation._tag).toBe("Tree");
        expect(printed).toContain(dockText.subViews.whyNot);
        expect(yield* requestsFor(fixture, "whyNot")).toHaveLength(1);
      }),
    ),
  );

  it.live("answers the remedies section under both grants, and NotGranted remedies with whyNot alone", () =>
    withFixture({ whyNot: true, remedies: true }, (fixture) =>
      Effect.gen(function* () {
        yield* fixture.decide(DENIAL);
        const client = yield* mcpClient(fixture);

        fixture.setPermissions([READ, WHY_NOT, REMEDIES]);
        const both = yield* explained(client, { decision: EVALUATION_ID });
        fixture.setPermissions([READ, WHY_NOT]);
        const whyNotOnly = yield* explained(client, { decision: EVALUATION_ID });

        expect(both.answer?.whyNot._tag).toBe("Denied");
        expect(both.answer?.remedies._tag).not.toBe("NotGranted");
        expect(whyNotOnly.answer?.whyNot._tag).toBe("Denied");
        expect(whyNotOnly.answer?.remedies).toEqual({ _tag: "NotGranted", capability: "remedies" });
      }),
    ),
  );

  it.live("answers whyNot as NotGranted when the server mounts no whyNot route at all", () =>
    withFixture({ remedies: true }, (fixture) =>
      Effect.gen(function* () {
        yield* fixture.decide(DENIAL);
        const client = yield* mcpClient(fixture);

        const { answer } = yield* explained(client, { decision: EVALUATION_ID });

        expect(answer?.whyNot).toEqual({ _tag: "NotGranted", capability: "whyNot" });
      }),
    ),
  );

  it.live("answers remedies as NotGranted without the remedies grant, verifies none, and keeps why-not", () =>
    withFixture({ whyNot: true, remedies: true }, (fixture) =>
      Effect.gen(function* () {
        yield* fixture.decide(DENIAL);
        fixture.setPermissions([READ, WHY_NOT]);
        const client = yield* mcpClient(fixture);
        const upstream = yield* upstreamOf(fixture);
        const [stored] = yield* readBacklog(upstream).pipe(Effect.scoped, Effect.orDie, Effect.provide(fixture.fetchLayer));
        const entry = stored === undefined ? undefined : findHeldDecision([stored], EVALUATION_ID);
        if (entry === undefined) throw new Error("the fixture holds the denial");
        const plans: Array<number> = [];
        const announce = (runs: number) => Effect.sync(() => plans.push(runs));

        const { answer } = yield* explained(client, { decision: EVALUATION_ID });
        const withheld = yield* remediesOf(upstream, entry, announce).pipe(Effect.provide(fixture.fetchLayer));
        fixture.setPermissions([READ, WHY_NOT, REMEDIES]);
        const granted = yield* remediesOf(upstream, entry, announce).pipe(Effect.provide(fixture.fetchLayer));

        expect(answer?.remedies).toEqual({ _tag: "NotGranted", capability: "remedies" });
        expect(answer?.whyNot._tag).toBe("Denied");
        // The sealed run count: none without the grant, one plan of at least one evaluation with it.
        expect(withheld._tag).toBe("NotGranted");
        expect(granted._tag).toBe("Reported");
        expect(plans).toHaveLength(1);
        expect(plans[0]).toBeGreaterThan(0);
      }),
    ),
  );

  it.live("answers NotGranted read and asks for nothing else when the diagnostics route answers 403", () =>
    withFixture({ whyNot: true, remedies: true }, (fixture) =>
      Effect.gen(function* () {
        yield* fixture.decide(DENIAL);
        fixture.setPermissions([]);
        const client = yield* mcpClient(fixture);

        const { isError, refusal, answer } = yield* explained(client, { decision: EVALUATION_ID });

        expect(isError).toBe(true);
        expect(answer).toBeUndefined();
        expect(refusal).toEqual({ _tag: "NotGranted", capability: "read" });
        expect(yield* requestsFor(fixture, "diagnostics")).toHaveLength(1);
        expect(fixture.requests.filter((request) => !request.url.endsWith("/__diagnostics"))).toEqual([]);
      }),
    ),
  );

  it.live("asks again on every call: a whyNot revoked between two calls flips the second", () =>
    withFixture({ whyNot: true, remedies: true }, (fixture) =>
      Effect.gen(function* () {
        yield* fixture.decide(DENIAL);
        const client = yield* mcpClient(fixture);

        const first = yield* explained(client, { decision: EVALUATION_ID });
        fixture.setPermissions([READ, REMEDIES]);
        const second = yield* explained(client, { decision: EVALUATION_ID });
        fixture.setPermissions([READ, REMEDIES, WHY_NOT]);
        const third = yield* explained(client, { decision: EVALUATION_ID });

        expect([first.answer?.whyNot._tag, second.answer?.whyNot._tag, third.answer?.whyNot._tag]).toEqual([
          "Denied",
          "NotGranted",
          "Denied",
        ]);
        expect(yield* requestsFor(fixture, "whyNot")).toHaveLength(3);
        expect(yield* requestsFor(fixture, "diagnostics")).toHaveLength(3);
      }),
    ),
  );

  it.live("asks for neither section's grant for an allow, and answers both as not applicable", () =>
    withFixture({ whyNot: true, remedies: true }, (fixture) =>
      Effect.gen(function* () {
        yield* fixture.decide({ subject: "bob", allowed: true, evaluationId: EVALUATION_ID, at: AT });
        fixture.setPermissions([READ]);
        const client = yield* mcpClient(fixture);

        const { answer } = yield* explained(client, { decision: EVALUATION_ID });

        expect(answer?.whyNot).toEqual({ _tag: "NotApplicable" });
        expect(answer?.remedies).toEqual({ _tag: "NotApplicable" });
        expect(answer?.explanation._tag).toBe("Tree");
        expect(yield* requestsFor(fixture, "whyNot")).toEqual([]);
        expect(yield* requestsFor(fixture, "remedies")).toEqual([]);
      }),
    ),
  );

  it.live("answers UpstreamUnavailable, with the CLI's sentence and no body, when the upstream cannot answer", () =>
    withFixture({ respond: () => new Response("<html>hunter2</html>", { status: 500 }) }, (fixture) =>
      Effect.gen(function* () {
        const client = yield* mcpClient(fixture);

        const { refusal, raw } = yield* explained(client, { decision: EVALUATION_ID });

        expect(refusal?._tag).toBe("UpstreamUnavailable");
        expect(raw).not.toContain("hunter2");
      }),
    ),
  );
});

describe("explain: a decision the server does not hold", () => {
  it.live("answers NotRetained with how many records the server held, and never the id it was asked for", () =>
    withFixture({ whyNot: true }, (fixture) =>
      Effect.gen(function* () {
        yield* fixture.decide(DENIAL);
        yield* fixture.decide({ subject: "bob", at: AT + 1, evaluationId: "ev-other" });
        const client = yield* mcpClient(fixture);

        for (const { name, text } of HOSTILE_STRINGS) {
          const { isError, refusal, raw } = yield* explained(client, { decision: text.slice(0, DECISION_ID_BOUND) });
          expect([name, isError, refusal]).toEqual([name, true, { _tag: "NotRetained", held: 2 }]);
          expect([name, raw.includes(text.slice(0, 20))]).toEqual([name, false]);
        }
        expect(yield* requestsFor(fixture, "whyNot")).toEqual([]);
      }),
    ),
  );

  it.live("answers NotRetained for an empty backlog with held 0", () =>
    withFixture({}, (fixture) =>
      Effect.gen(function* () {
        const client = yield* mcpClient(fixture);

        expect((yield* explained(client, { decision: EVALUATION_ID })).refusal).toEqual({ _tag: "NotRetained", held: 0 });
      }),
    ),
  );

  it.live("answers NotRetained for an obligation's id whose decision never arrived, since only a decision is explained", () =>
    withFixture({}, (fixture) =>
      Effect.gen(function* () {
        yield* fixture.decide(DENIAL);
        yield* fixture.discharge({ evaluationId: "ev-orphan", at: 5_000 });
        const client = yield* mcpClient(fixture);

        expect((yield* explained(client, { decision: "ev-orphan" })).refusal).toEqual({ _tag: "NotRetained", held: 2 });
        expect((yield* explained(client, { decision: EVALUATION_ID })).answer?.explanation._tag).toBe("Tree");
      }),
    ),
  );

  it.live("explains the oldest record of a log held above the default timeline capacity of 500", () =>
    withFixture({ capacity: 600 }, (fixture) =>
      Effect.gen(function* () {
        yield* fixture.decide(DENIAL);
        for (let index = 0; index < 500; index++) yield* fixture.decide({ subject: `user-${index}`, at: AT + 1 + index });
        const client = yield* mcpClient(fixture);

        expect((yield* explained(client, { decision: EVALUATION_ID })).answer?.explanation._tag).toBe("Tree");
      }),
    ),
  );

  it.live("answers NotRetained for the empty id over an empty backlog", () =>
    withFixture({}, (fixture) =>
      Effect.gen(function* () {
        const client = yield* mcpClient(fixture);

        expect((yield* explained(client, { decision: "" })).refusal).toEqual({ _tag: "NotRetained", held: 0 });
      }),
    ),
  );

  it.live("admits an id of exactly 256 characters and refuses 257 before the handler runs, asking the upstream nothing", () =>
    withFixture({}, (fixture) =>
      Effect.gen(function* () {
        const client = yield* mcpClient(fixture);

        const edge = yield* explained(client, { decision: "e".repeat(DECISION_ID_BOUND) });
        expect(edge.refusal).toEqual({ _tag: "NotRetained", held: 0 });
        const requestsBefore = fixture.requests.length;

        for (const args of [{ decision: "e".repeat(DECISION_ID_BOUND + 1) }, {}, { decision: 7 }]) {
          const result = yield* client.callTool({ name: "explain", arguments: args });
          expect([JSON.stringify(args).slice(0, 40), result.isError]).toEqual([JSON.stringify(args).slice(0, 40), true]);
          expect(result._meta?.["website.effect/toolError"]).toEqual({ kind: "invalidInput" });
        }
        expect(fixture.requests).toHaveLength(requestsBefore);
      }),
    ),
  );

  it.live("explains the newest record when two share an id", () =>
    withFixture({}, (fixture) =>
      Effect.gen(function* () {
        yield* fixture.decide({ subject: "alice", at: AT, evaluationId: "ev-same" });
        yield* fixture.decide({ subject: "bob", at: AT + 1000, evaluationId: "ev-same" });
        const client = yield* mcpClient(fixture);

        const { answer } = yield* explained(client, { decision: "ev-same" });

        expect(answer?.decision.subject).toEqual(untrusted("bob", "id"));
      }),
    ),
  );
});

describe("explain: record text and redaction", () => {
  it.live.each(HOSTILE_STRINGS)("fences $name in the decision and the tree", ({ text }) =>
    withFixture({}, (fixture) =>
      Effect.gen(function* () {
        yield* fixture.decide({ subject: text, action: text, resource: { id: text }, evaluationId: EVALUATION_ID, at: AT });
        const client = yield* mcpClient(fixture);

        const { answer } = yield* explained(client, { decision: EVALUATION_ID });

        expect(answer?.decision.subject).toEqual(untrusted(text, "id"));
        expect(answer?.decision.action).toEqual(untrusted(text, "id"));
        expect(answer?.decision.resource).toEqual(untrusted(text, "id"));
      }),
    ),
  );

  it.live("shows a port call's resource id only when the MCP's own redaction keeps it, whatever the server served", () =>
    withFixture({}, (fixture) =>
      Effect.gen(function* () {
        yield* fixture.decide({ ...DENIAL, resource: { id: "doc-1", ZQFIELD: "SENTINEL-1" } });
        const kept = yield* mcpClient(fixture);
        const dropped = yield* mcpClient(fixture, {
          redaction: mcpRedactionOf(ResourceRedaction.Paths({ paths: ["ZQFIELD"] })),
        });

        const withId = yield* explained(kept, { decision: EVALUATION_ID });
        const withoutId = yield* explained(dropped, { decision: EVALUATION_ID });

        expect(withId.raw).toContain("resourceId=doc-1");
        expect(withoutId.raw).not.toContain("doc-1");
        expect(withoutId.answer?.trace._tag).toBe("Timed");
        expect(`${withId.raw}${withoutId.raw}`).not.toContain("SENTINEL-1");
      }),
    ),
  );

  it.live("answers the trace as not collected when the diagnostics reading holds no port-call log, and still answers", () =>
    withFixture({}, (donor) =>
      Effect.gen(function* () {
        const url = routeUrl(yield* parseUpstream(donor.text, []).pipe(Effect.orDie), "diagnostics");
        const served = yield* Effect.promise(() =>
          donor.fetch(url, { headers: { authorization: `Bearer ${FIXTURE_TOKEN}` } }),
        );
        const wire = JSON.parse(yield* Effect.promise(() => served.text()));
        expect(Object.keys(wire)).toContain("portCalls");
        const { portCalls: _dropped, ...withoutLog } = wire;
        return yield* withFixture(
          {
            respond: (request) =>
              request.url === url
                ? new Response(JSON.stringify(withoutLog), { status: 200, headers: served.headers })
                : undefined,
          },
          (fixture) =>
            Effect.gen(function* () {
              yield* fixture.decide(DENIAL);
              const client = yield* mcpClient(fixture);

              const { answer } = yield* explained(client, { decision: EVALUATION_ID });

              expect(answer?.trace).toEqual({ _tag: "NotRetained", reason: "NotCollected" });
              expect(answer?.explanation._tag).toBe("Tree");
            }),
        );
      }),
    ),
  );

  it.live("says what the redaction took out of the record, and never the value", () =>
    withFixture({}, (fixture) =>
      Effect.gen(function* () {
        yield* fixture.decide({ ...DENIAL, resource: { id: "doc-1", owner: "OWNER-SENTINEL", tenant: "t" } });
        const client = yield* mcpClient(fixture);

        const { answer, raw } = yield* explained(client, { decision: EVALUATION_ID });

        expect(answer?.decision.erased).toBe("2 resource fields");
        expect(raw).not.toContain("OWNER-SENTINEL");
      }),
    ),
  );
});
