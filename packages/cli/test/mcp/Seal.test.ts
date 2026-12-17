import {
  anyOf,
  currentSubjectLayer,
  declaredPolicies,
  definePolicies,
  evaluate,
  EvaluationServicesNone,
  hasPermission,
  hasRole,
  makeDecisionLog,
  makeSubject,
  permission,
  role,
} from "@qadi/core";
import type { CatalogueWire } from "@qadi/devtools";
import { PinOrigin, PinPolicy } from "@qadi/devtools";
import { describe, expect, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Logger from "effect/Logger";
import * as Metric from "effect/Metric";
import * as References from "effect/References";
import * as Result from "effect/Result";
import * as Tracer from "effect/Tracer";
import { assertionsHandler } from "../../src/mcp/Assertions.ts";
import { checkHandler, simulateHandler } from "../../src/mcp/CheckTools.ts";
import { diffHandler } from "../../src/mcp/DiffTool.ts";
import { mcpRedaction } from "../../src/mcp/McpRedaction.ts";
import { whoCanHandler } from "../../src/mcp/WhoCanTool.ts";
import { makeUpstream, parseUpstream } from "../../src/Upstream.ts";
import { FIXTURE_TOKEN, fixtureUpstream } from "../support/FixtureUpstream.ts";
import type { FixtureUpstream } from "../support/FixtureUpstream.ts";
import { callTool, fixtureBearer, mcpClient } from "../support/McpHarness.ts";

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

/**
 * What a host's scope holds after `run`: a decision log as its sink, a metric registry, a tracer and a logger, each read after.
 *
 * The log level is `Debug` outside, so a denial's debug line would reach the logger if the seal leaked one (INV-QD-497).
 */
const probed = <A, E>(run: Effect.Effect<A, E>) =>
  Effect.gen(function* () {
    const log = yield* makeDecisionLog({ environment: "Host" });
    const registry = new Map();
    const spans: Array<Tracer.Span> = [];
    const lines: Array<unknown> = [];
    const tracer = Layer.succeed(
      Tracer.Tracer,
      Tracer.make({
        span: (options) => {
          const span = new Tracer.NativeSpan(options);
          spans.push(span);
          return span;
        },
      }),
    );
    const logger = Logger.layer([Logger.make((options) => void lines.push(options.message))]);
    const result = yield* Effect.result(run).pipe(
      Effect.provide(Layer.mergeAll(log.layer, tracer, logger, Layer.succeed(References.MinimumLogLevel, "Debug"))),
      Effect.provideService(Metric.MetricRegistry, registry),
    );
    return {
      answered: Result.isSuccess(result),
      records: (yield* log.snapshot).length,
      series: registry.size,
      // A span of the evaluation family. The devtools' own, the HTTP client's and the backlog's decode (`qadi.decisionStream.decode`,
      // the CLI reading the server's records, which `diff_policy` does) are a reading of the upstream, not a host's evaluation.
      evaluationSpans: spans.filter(
        (span) => span.name.startsWith("qadi.") && !span.name.startsWith("qadi.devtools.") && !span.name.startsWith("qadi.decisionStream."),
      ).length,
      lines: lines.length,
    };
  });

describe("each evaluating tool in a host scope that holds a sink, a registry, a tracer and a logger", () => {
  it.live("answers and writes to none of the four, for check, simulate, who_can, run_assertions and diff_policy", () =>
    Effect.scoped(
      Effect.gen(function* () {
        const fixture = yield* fixtureUpstream({ whoCan: true });
        yield* fixture.decide({ subject: "alice", policy: FIRST, roles: ["admin"], declared: declaredPolicies(FIRST_CATALOG), evaluationId: "ev-1", at: 1_000 });
        yield* fixture.decide({ subject: "ed", policy: SECOND, roles: ["editor"], declared: declaredPolicies(SECOND_CATALOG), evaluationId: "ev-2", at: 2_000 });
        const headers = [fixtureBearer(FIXTURE_TOKEN)];
        const upstream = makeUpstream(yield* parseUpstream(fixture.text, headers).pipe(Effect.orDie), headers);
        const pins = [
          {
            id: 1,
            label: "pin 1",
            policy: PinPolicy.Inline({ policy: hasRole("admin") }),
            input: { subject: { id: "alice", roles: ["admin"] }, action: "read", resource: { id: "doc-1" } },
            origin: PinOrigin.Simulator(),
          },
        ];
        const asked = { policy: "doc-policy", action: "docs.read", resource: DOC };
        const runs: ReadonlyArray<readonly [string, Effect.Effect<unknown, unknown>]> = [
          ["check", checkHandler(upstream, mcpRedaction, CATALOGUE)({ ...asked, subject: SUBJECT })],
          ["simulate", simulateHandler(upstream, mcpRedaction, CATALOGUE)({ ...asked, subject: SUBJECT, fixtures: "{}" })],
          ["who_can", whoCanHandler(upstream, mcpRedaction, CATALOGUE)({ policy: "doc-editors", action: "docs.edit", resource: DOC, candidates: "[]" })],
          ["run_assertions", assertionsHandler(upstream, CATALOGUE, pins)()],
          ["diff_policy", diffHandler(upstream, mcpRedaction, undefined)({ policy: "doc-policy" })],
        ];

        for (const [name, run] of runs) {
          const outer = yield* probed(run.pipe(Effect.provide(fixture.fetchLayer)));
          expect([name, outer]).toEqual([name, { answered: true, records: 0, series: 0, evaluationSpans: 0, lines: 0 }]);
        }
      }),
    ),
  );

  it.effect("the control: the same probes read a write when core's evaluate runs in that scope unsealed", () =>
    Effect.gen(function* () {
      const outer = yield* probed(
        evaluate(hasRole("admin"), { action: "docs.read", resource: { id: "doc-1" } }).pipe(
          Effect.provide(Layer.mergeAll(EvaluationServicesNone, currentSubjectLayer(makeSubject({ id: "alice", roles: ["editor"] })))),
        ),
      );
      expect(outer.records).toBeGreaterThan(0);
      expect(outer.series).toBeGreaterThan(0);
      expect(outer.evaluationSpans).toBeGreaterThan(0);
      expect(outer.lines).toBeGreaterThan(0);
    }),
  );
});
