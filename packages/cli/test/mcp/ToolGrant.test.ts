import { describe, expect, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import { NotGranted } from "../../src/mcp/Answers.ts";
import type { Capability } from "../../src/mcp/ToolGrant.ts";
import { grantedRead, probeCapability, requireGrants, sectionGranted, toolGrant, toolRefusal, toolSections } from "../../src/mcp/ToolGrant.ts";
import {
  NoDiagnosticsRoute,
  UpstreamMalformed,
  UpstreamRedirected,
  UpstreamRefused,
  UpstreamUnavailableStatus,
  UpstreamUnreachable,
  makeUpstream,
  parseUpstream,
} from "../../src/Upstream.ts";
import { FIXTURE_TOKEN, READ, REMEDIES, WHY_NOT, fixtureUpstream } from "../support/FixtureUpstream.ts";
import type { FixtureUpstream } from "../support/FixtureUpstream.ts";
import { fixtureBearer } from "../support/McpHarness.ts";

const upstreamOf = (fixture: FixtureUpstream) =>
  Effect.gen(function* () {
    const headers = [fixtureBearer(FIXTURE_TOKEN)];
    return makeUpstream(yield* parseUpstream(fixture.text, headers).pipe(Effect.orDie), headers);
  });

describe("toolRefusal", () => {
  it("reads a 401 and a 403 as a token that cannot read", () => {
    for (const status of [401, 403]) {
      expect(toolRefusal(new UpstreamRefused({ status }))).toEqual({ _tag: "NotGranted", capability: "read" });
    }
  });

  it("reads every other refusal as an upstream that could not answer, in the CLI's own sentence", () => {
    expect(toolRefusal(new UpstreamRefused({ status: 404 }))).toEqual({
      _tag: "UpstreamUnavailable",
      reason: "UpstreamRefused",
      message: "refused 404: the server refused the stream; check that the URL points at the server's devtools prefix",
    });
  });

  it("names the refusal that was, for each class", () => {
    const reasons = [
      [new NoDiagnosticsRoute(), "NoDiagnosticsRoute"],
      [new UpstreamMalformed({ stage: "NotJson" }), "UpstreamMalformed"],
      [new UpstreamRedirected({ status: 302 }), "UpstreamRedirected"],
      [new UpstreamRefused({ status: 410 }), "UpstreamRefused"],
      [new UpstreamUnavailableStatus({ status: 503 }), "UpstreamUnavailableStatus"],
      [new UpstreamUnreachable({ label: "https://fixture.test", cause: "reset" }), "UpstreamUnreachable"],
    ] as const;
    for (const [refusal, reason] of reasons) {
      const answered = toolRefusal(refusal);
      expect(answered._tag).toBe("UpstreamUnavailable");
      expect(answered._tag === "UpstreamUnavailable" ? answered.reason : undefined).toBe(reason);
    }
  });
});

describe("toolGrant", () => {
  it("names the one capability list_decisions, check and simulate need, explain's read first and then the grant of each section, who_can's read and then its own grant, run_assertions' read alone, diff_policy's read alone and each draft tool's read alone", () => {
    expect(toolGrant).toEqual({ list_decisions: ["read"], explain: ["read", "whyNot", "remedies"], check: ["read"], simulate: ["read"], who_can: ["read", "whoCan"], run_assertions: ["read"], diff_policy: ["read"], draft_policy: ["read"], draft_fixtures: ["read"], draft_clear: ["read"] });
  });

  it("names, for every tool, only capabilities of its own row as sections, and none for a tool whose answer has none", () => {
    expect(toolSections).toEqual({ list_decisions: [], explain: ["whyNot", "remedies"], check: [], simulate: [], who_can: [], run_assertions: [], diff_policy: [], draft_policy: [], draft_fixtures: [], draft_clear: [] });
    for (const [tool, sections] of Object.entries(toolSections)) {
      const row = Object.entries(toolGrant).find(([name]) => name === tool)?.[1] ?? [];
      for (const section of sections) expect([tool, row]).toEqual([tool, expect.arrayContaining([section])]);
    }
  });

  it("holds a capability NotGranted can name for every capability a tool may ask", () => {
    const named = Schema.decodeUnknownSync(Schema.Array(NotGranted.fields.capability))(
      ["read", "remedies", "whoCan", "whyNot"] satisfies ReadonlyArray<Capability>,
    );
    expect(named).toEqual(["read", "remedies", "whoCan", "whyNot"]);
  });
});

describe("requireGrants and probeCapability", () => {
  it.effect("answers nothing when every capability is held, and asks the upstream once for each", () =>
    Effect.gen(function* () {
      const fixture = yield* fixtureUpstream();
      const upstream = yield* upstreamOf(fixture);

      const answered = yield* requireGrants(upstream, "list_decisions").pipe(Effect.provide(fixture.fetchLayer));

      expect(answered).toBeUndefined();
      expect(fixture.requests).toHaveLength(1);
    }),
  );

  it.effect("fails with NotGranted read when the token cannot read, and with the upstream's answer otherwise", () =>
    Effect.gen(function* () {
      const fixture = yield* fixtureUpstream();
      const upstream = yield* upstreamOf(fixture);
      fixture.setPermissions([]);

      const refused = yield* Effect.flip(requireGrants(upstream, "list_decisions")).pipe(Effect.provide(fixture.fetchLayer));

      expect(refused).toEqual({ _tag: "NotGranted", capability: "read" });
    }),
  );

  it.effect("asks the route of a capability that is not read, and names that capability when it is not held", () =>
    Effect.gen(function* () {
      const fixture = yield* fixtureUpstream({ remedies: true, whyNot: true });
      const upstream = yield* upstreamOf(fixture);
      fixture.setPermissions([READ, REMEDIES]);
      const provided = Effect.provide(fixture.fetchLayer);

      expect(yield* probeCapability(upstream, "remedies").pipe(provided)).toBeUndefined();
      expect(yield* Effect.flip(probeCapability(upstream, "whyNot")).pipe(provided)).toEqual({
        _tag: "NotGranted",
        capability: "whyNot",
      });
      fixture.setPermissions([READ, REMEDIES, WHY_NOT]);
      expect(yield* probeCapability(upstream, "whyNot").pipe(provided)).toBeUndefined();
    }),
  );

  it.effect("fails who_can with UpstreamUnavailable, never NotGranted, when its grant route fails after read was granted", () =>
    Effect.gen(function* () {
      for (const status of [500, 503, 408, 429]) {
        const fixture = yield* fixtureUpstream({
          whoCan: true,
          respond: (request) => (new URL(request.url).pathname === "/__who-can" ? new Response("<html>down</html>", { status }) : undefined),
        });
        const upstream = yield* upstreamOf(fixture);

        const refused = yield* Effect.flip(requireGrants(upstream, "who_can")).pipe(Effect.provide(fixture.fetchLayer));

        expect(refused).toEqual({
          _tag: "UpstreamUnavailable",
          reason: "UpstreamUnavailableStatus",
          message: `unavailable ${status}: the server failed, timed out or is limiting requests; retry later, or check that the server is running`,
        });
      }
    }),
  );

  it.effect("fails a section's grant with UpstreamUnavailable when its route cannot be reached, never false", () =>
    Effect.gen(function* () {
      const fixture = yield* fixtureUpstream({
        whyNot: true,
        respond: (request) => (new URL(request.url).pathname === "/__why-not" ? new TypeError("fetch failed") : undefined),
      });
      const upstream = yield* upstreamOf(fixture);

      const refused = yield* Effect.flip(sectionGranted(upstream, "whyNot")).pipe(Effect.provide(fixture.fetchLayer));

      expect(refused._tag === "UpstreamUnavailable" ? refused.reason : refused._tag).toBe("UpstreamUnreachable");
    }),
  );
});

describe("the sections of a tool's row", () => {
  it.effect("asks only read for explain: a section's grant is asked by the tool when it builds the section", () =>
    Effect.gen(function* () {
      const fixture = yield* fixtureUpstream({ remedies: true, whyNot: true });
      const upstream = yield* upstreamOf(fixture);
      fixture.setPermissions([READ]);

      const answered = yield* requireGrants(upstream, "explain").pipe(Effect.provide(fixture.fetchLayer));

      expect(answered).toBeUndefined();
      expect(fixture.requests).toHaveLength(1);
      expect(fixture.requests[0]?.url.endsWith("/__diagnostics")).toBe(true);
    }),
  );

  it.effect("still fails explain with NotGranted read when the token cannot read", () =>
    Effect.gen(function* () {
      const fixture = yield* fixtureUpstream({ remedies: true, whyNot: true });
      const upstream = yield* upstreamOf(fixture);
      fixture.setPermissions([]);

      const refused = yield* Effect.flip(requireGrants(upstream, "explain")).pipe(Effect.provide(fixture.fetchLayer));

      expect(refused).toEqual({ _tag: "NotGranted", capability: "read" });
    }),
  );

  it.effect("answers whether a section's grant is held now, and false for a route the server does not mount", () =>
    Effect.gen(function* () {
      const fixture = yield* fixtureUpstream({ remedies: true });
      const upstream = yield* upstreamOf(fixture);
      const provided = Effect.provide(fixture.fetchLayer);

      expect(yield* sectionGranted(upstream, "remedies").pipe(provided)).toBe(true);
      fixture.setPermissions([READ]);
      expect(yield* sectionGranted(upstream, "remedies").pipe(provided)).toBe(false);
      fixture.setPermissions([READ, WHY_NOT]);
      expect(yield* sectionGranted(upstream, "whyNot").pipe(provided)).toBe(false);
    }),
  );

  it.effect("answers the diagnostics reading of a token that can read, and the typed refusal of one that cannot", () =>
    Effect.gen(function* () {
      const fixture = yield* fixtureUpstream();
      const upstream = yield* upstreamOf(fixture);
      const provided = Effect.provide(fixture.fetchLayer);

      const read = yield* grantedRead(upstream).pipe(provided);
      fixture.setPermissions([]);
      const refused = yield* Effect.flip(grantedRead(upstream)).pipe(provided);

      expect(read._tag).toBe("Granted");
      expect(read.reading.log?.environment).toBe("Server");
      expect(refused).toEqual({ _tag: "NotGranted", capability: "read" });
    }),
  );
});
