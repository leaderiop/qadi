/**
 * The seal, stated from outside the matrix (ADR-QD-248, BEH-QD-1019, INV-QD-497, T-126-07, T-126-52): a matrix run in a
 * scope that holds a real sink, cache, metric registry, tracer and logger, and a live port layer that counts its calls,
 * writes to none of the five and calls no live port under fixtures or a snapshot, and under `Live` calls the ports it was
 * given and still writes to none of the five.
 *
 * Two of its checks are negatives, the failures a screenshot could never show, so each has its twin: the same probes
 * do read a write when the same questions are asked in an environment that is not sealed, and the counting layer does
 * count when the matrix runs under `Live`.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as HashMap from "effect/HashMap";
import * as Layer from "effect/Layer";
import * as Metric from "effect/Metric";
import * as References from "effect/References";
import type * as Tracer from "effect/Tracer";
import {
  anyOf,
  attributeResolverPort,
  currentSubjectLayer,
  customPredicatePort,
  DecisionCache,
  decideEach,
  decisionCacheLayer,
  decisionHistoryPort,
  evaluationEnvironment,
  fixturePortsLayer,
  gte,
  hasAttribute,
  hasPermission,
  makeDecisionLog,
  makeSubject,
  permission,
  PortReply,
  portsLayer,
  recordingPort,
  relationshipResolverPort,
  role,
  scriptedPort,
  signatureHistoryPort,
} from "@qadi/core";
import type { Policy } from "@qadi/core";
import { collectingLogger, collectingTracer } from "@qadi/testing";
import { emptyAnswers } from "../../src/model/Capture.ts";
import { CandidateSubject, subjectOf } from "../../src/model/Candidates.ts";
import { Grant } from "../../src/model/Grants.ts";
import { accessMatrix } from "../../src/model/Matrix.ts";
import type { MatrixQuestion, MatrixResult } from "../../src/model/Matrix.ts";
import { fixtures, live, snapshot } from "../../src/model/SimulationSource.ts";
import type { SimulationSource } from "../../src/model/SimulationSource.ts";

const editorRole = role({ name: "editor", permissions: [permission("docs", "edit")] });

/** An editor is allowed outright; anyone else falls to the attribute port, so a denial and a port read are both asked. */
const mayEditOrCleared: Policy = anyOf([hasPermission(permission("docs", "edit")), hasAttribute("clearance", gte(1))]);

const candidates = [
  CandidateSubject.Role({ role: editorRole }),
  CandidateSubject.Typed({ subject: makeSubject({ id: "alice" }) }),
  CandidateSubject.NoRole(),
];
const resource = { id: "doc-1" };

const questionOf = (source: SimulationSource): MatrixQuestion => ({
  policy: mayEditOrCleared,
  candidates,
  actions: ["edit", "read"],
  resources: [resource],
  source,
  faults: HashMap.empty(),
});

const options = {
  catalogue: { roles: [editorRole] },
  grants: { remedies: Grant.NotGranted(), whoCan: Grant.NotGranted(), whyNot: Grant.NotGranted() },
};

/** Each of the five host ports, failing and counting what it is asked. */
const hostPorts = () => {
  const attributes = recordingPort(attributeResolverPort, scriptedPort(attributeResolverPort, () => PortReply.fail("down"), "live").layer);
  const relationships = recordingPort(relationshipResolverPort, scriptedPort(relationshipResolverPort, () => PortReply.fail("down"), "live").layer);
  const history = recordingPort(decisionHistoryPort, scriptedPort(decisionHistoryPort, () => PortReply.fail("down"), "live").layer);
  const custom = recordingPort(customPredicatePort, scriptedPort(customPredicatePort, () => PortReply.fail("down"), "live").layer);
  const signatures = recordingPort(signatureHistoryPort, scriptedPort(signatureHistoryPort, () => PortReply.fail("down"), "live").layer);
  return {
    layer: portsLayer({
      AttributeResolver: attributes.layer,
      RelationshipResolver: relationships.layer,
      DecisionHistory: history.layer,
      CustomPredicate: custom.layer,
      SignatureHistory: signatures.layer,
    }),
    calls: () =>
      attributes.calls.length +
      relationships.calls.length +
      history.calls.length +
      custom.calls.length +
      signatures.calls.length,
  };
};

/**
 * What the outer scope holds after `run`, and what `run` answered. The log level is `"Debug"` outside, because the denial
 * line is a debug line and must reach the logger for the unsealed twin to see it.
 */
const probed = <A>(run: (host: ReturnType<typeof hostPorts>) => Effect.Effect<A>) =>
  Effect.gen(function* () {
    const log = yield* makeDecisionLog({ environment: "Server" });
    const registry = new Map();
    const spans: Array<Tracer.Span> = [];
    const logger = collectingLogger();
    const host = hostPorts();

    const answered = yield* Effect.gen(function* () {
      const outerCache = yield* DecisionCache;
      const result = yield* run(host);
      return { result, cacheSize: yield* outerCache.size };
    }).pipe(
      Effect.provide(
        Layer.mergeAll(
          log.layer,
          decisionCacheLayer(),
          collectingTracer(spans),
          logger.layer,
          Layer.succeed(References.MinimumLogLevel, "Debug"),
          host.layer,
        ),
      ),
      Effect.provideService(Metric.MetricRegistry, registry),
    );

    return {
      ...answered,
      records: (yield* log.snapshot).length,
      // Series the run registered in the outer registry; read before anything here reads a metric.
      series: registry.size,
      // A span of the evaluation family. The matrix's own `qadi.devtools.accessMatrix` span is the devtools', not a host's.
      evaluationSpans: spans.filter((span) => span.name.startsWith("qadi.") && !span.name.startsWith("qadi.devtools.")).length,
      allSpans: spans.length,
      lines: logger.lines.length,
      portCalls: host.calls(),
    };
  });

/** The same questions asked of core's `decideEach` in an environment that is not sealed. */
const unsealedRun = Effect.gen(function* () {
  for (const candidate of candidates) {
    yield* decideEach(mayEditOrCleared, [resource], { action: "edit" }).pipe(
      Effect.provide(
        Layer.merge(
          currentSubjectLayer(subjectOf(candidate)),
          evaluationEnvironment({ ports: fixturePortsLayer({}), idPrefix: "twin", clock: Layer.empty, shadow: "none" }),
        ),
      ),
    );
  }
});

const kinds = (result: MatrixResult) => result.entries.map((entry) => entry.cell._tag);

describe("a matrix run in a scope that holds every host service", () => {
  it.effect("under fixtures it writes to none of the five, calls no live port and still decides", () =>
    Effect.gen(function* () {
      const outer = yield* probed(() => accessMatrix(questionOf(fixtures), options));

      assert.isTrue(kinds(outer.result).includes("Allow"));
      assert.isTrue(kinds(outer.result).includes("Deny"));
      assert.strictEqual(outer.records, 0);
      assert.strictEqual(outer.cacheSize, 0);
      assert.strictEqual(outer.series, 0);
      assert.strictEqual(outer.evaluationSpans, 0);
      assert.strictEqual(outer.lines, 0);
      assert.strictEqual(outer.portCalls, 0);
    }),
  );

  it.effect("under a snapshot it writes to none of the five, calls no live port and reads a miss as NotCaptured", () =>
    Effect.gen(function* () {
      const outer = yield* probed(() => accessMatrix(questionOf(snapshot(emptyAnswers)), options));

      assert.isTrue(kinds(outer.result).includes("NotCaptured"));
      assert.strictEqual(outer.records, 0);
      assert.strictEqual(outer.cacheSize, 0);
      assert.strictEqual(outer.series, 0);
      assert.strictEqual(outer.evaluationSpans, 0);
      assert.strictEqual(outer.lines, 0);
      assert.strictEqual(outer.portCalls, 0);
    }),
  );

  it.effect("under live it calls the ports it was given and still writes to none of the five", () =>
    Effect.gen(function* () {
      const outer = yield* probed((host) => accessMatrix(questionOf(live(host.layer)), options));

      assert.isTrue(kinds(outer.result).includes("Failed"));
      assert.isAbove(outer.portCalls, 0);
      assert.strictEqual(outer.records, 0);
      assert.strictEqual(outer.cacheSize, 0);
      assert.strictEqual(outer.series, 0);
      assert.strictEqual(outer.evaluationSpans, 0);
      assert.strictEqual(outer.lines, 0);
    }),
  );

  it.effect("the control: the same probes read a write when the same questions run in an environment that is not sealed", () =>
    Effect.gen(function* () {
      const outer = yield* probed(() => unsealedRun);

      assert.isAbove(outer.records, 0);
      assert.isAbove(outer.cacheSize, 0);
      assert.isAbove(outer.series, 0);
      assert.isAbove(outer.evaluationSpans, 0);
      assert.isAbove(outer.lines, 0);
    }),
  );

  it.effect("the control: the tracer sees the matrix's own span, so zero evaluation spans above is a finding", () =>
    Effect.gen(function* () {
      const outer = yield* probed(() => accessMatrix(questionOf(fixtures), options));
      assert.isAbove(outer.allSpans, 0);
    }),
  );
});
