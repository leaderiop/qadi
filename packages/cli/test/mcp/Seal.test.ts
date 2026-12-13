import { anyOf, declaredPolicies, definePolicies, hasPermission, hasRole, permission, role } from "@qadi/core";
import type { CatalogueWire } from "@qadi/devtools";
import { PinOrigin, PinPolicy } from "@qadi/devtools";
import { describe, expect, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import { fixtureUpstream } from "../support/FixtureUpstream.ts";
import type { FixtureUpstream } from "../support/FixtureUpstream.ts";
import { callTool, mcpClient } from "../support/McpHarness.ts";

const EDIT = permission("docs", "edit");

const FIRST = hasRole("admin");
const SECOND = anyOf([hasRole("admin"), hasRole("editor")]);
const FIRST_CATALOG = definePolicies({ "doc-policy": FIRST });
const SECOND_CATALOG = definePolicies({ "doc-policy": SECOND });

const CATALOGUE: CatalogueWire = {
  version: 1,
  policies: { "doc-policy": SECOND, "doc-editors": hasPermission(EDIT) },
  roles: [role({ name: "editor", permissions: [EDIT] })],
};

const SUBJECT = JSON.stringify({ id: "alice", roles: ["admin"] });
const DOC = JSON.stringify({ id: "doc-1" });

/** The paths the upstream was asked for, as a set: a call asks for a probe, a grant route or the backlog, and never a port route. */
const pathsOf = (fixture: FixtureUpstream): ReadonlySet<string> =>
  new Set(fixture.requests.map((request) => request.url.replace(fixture.text, "")));

/** The only routes any evaluating tool may reach: the read probe, the whoCan grant and the backlog stream (T-127-99). */
const DEVTOOLS_PATHS: ReadonlySet<string> = new Set(["/__diagnostics", "/__who-can", "/__decisions"]);

describe("the evaluating tools run sealed", () => {
  it.live("ask the upstream only for diagnostics and grant routes over catalogue policies, and for the backlog only to find an observed revision", () =>
    Effect.scoped(
      Effect.gen(function* () {
        const fixture = yield* fixtureUpstream({ whoCan: true });
        const pins = [
          {
            id: 1,
            label: "pin 1",
            policy: PinPolicy.Inline({ policy: hasRole("admin") }),
            input: { subject: { id: "alice", roles: ["admin"] }, action: "read", resource: { id: "doc-1" } },
            origin: PinOrigin.Simulator(),
          },
        ];
        const client = yield* mcpClient(fixture, { catalogue: CATALOGUE, pins });
        const asked = { policy: "doc-policy", action: "docs.read", resource: DOC };
        const expected: ReadonlyArray<readonly [string, Readonly<Record<string, unknown>>, ReadonlyArray<string>]> = [
          ["check", { ...asked, subject: SUBJECT }, ["/__diagnostics"]],
          ["simulate", { ...asked, subject: SUBJECT, fixtures: JSON.stringify({ attributes: { owner: "alice" } }) }, ["/__diagnostics"]],
          ["who_can", { policy: "doc-editors", action: "docs.edit", resource: DOC, candidates: "[]" }, ["/__diagnostics", "/__who-can"]],
          ["run_assertions", {}, ["/__diagnostics"]],
          // The questions a diff asks are the backlog's records, so a diff reads the backlog whatever names its revisions.
          ["diff_policy", { policy: "doc-policy" }, ["/__diagnostics", "/__decisions"]],
        ];

        for (const [name, args, paths] of expected) {
          const before = fixture.requests.length;
          const answer = yield* callTool(client, name, args);
          const asked = new Set(fixture.requests.slice(before).map((request) => request.url.replace(fixture.text, "")));
          expect([name, answer.isError, [...asked].sort()]).toEqual([name, false, [...paths].sort()]);
        }
        expect([...pathsOf(fixture)].filter((path) => !DEVTOOLS_PATHS.has(path))).toEqual([]);
      }),
    ),
  );

  it.live("add only the backlog path when a tool is given an observed name#hash ref", () =>
    Effect.scoped(
      Effect.gen(function* () {
        const fixture = yield* fixtureUpstream();
        yield* fixture.decide({ subject: "alice", policy: FIRST, roles: ["admin"], declared: declaredPolicies(FIRST_CATALOG), evaluationId: "ev-1", at: 1_000 });
        yield* fixture.decide({ subject: "ed", policy: SECOND, roles: ["editor"], declared: declaredPolicies(SECOND_CATALOG), evaluationId: "ev-2", at: 2_000 });
        const before = fixture.requests.length;
        const client = yield* mcpClient(fixture);
        const from = FIRST_CATALOG.refsOf(FIRST)[0] ?? "";
        const to = SECOND_CATALOG.refsOf(SECOND)[0] ?? "";

        const checked = yield* callTool(client, "check", { policy: from, subject: SUBJECT, action: "docs.read", resource: DOC });
        const diffed = yield* callTool(client, "diff_policy", { policy: "doc-policy", from, to });

        expect([checked.isError, diffed.isError]).toEqual([false, false]);
        const asked = new Set(fixture.requests.slice(before).map((request) => request.url.replace(fixture.text, "")));
        expect([...asked].sort()).toEqual(["/__decisions", "/__diagnostics"]);
        expect([...pathsOf(fixture)].filter((path) => !DEVTOOLS_PATHS.has(path))).toEqual([]);
      }),
    ),
  );
});
