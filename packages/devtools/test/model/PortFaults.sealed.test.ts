/**
 * Faults stay inside the seal (ADR-QD-248, INV-QD-500, BEH-QD-1031, T-126-71, T-126-72): a run with every port faulted, in a
 * scope that holds a real sink, cache, metric registry, tracer and logger, writes to none of the five, and under `Live` a
 * faulted port's live double is never called while an unfaulted one still is. Faults never wrap the host's own layer, so a
 * host `evaluate` against it answers the same before and after a faulted run, and its counter moves by exactly its own calls.
 *
 * The negatives have their twins: the same probes read a write in an environment that is not sealed, and the counting
 * layer does count when nothing is faulted, so a zero above is a finding and not a probe that cannot see.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Duration from "effect/Duration";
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
  decideEach,
  DecisionCache,
  decisionCacheLayer,
  evaluate,
  evaluationEnvironment,
  fixturePortsLayer,
  gte,
  hasAttribute,
  hasRelationship,
  makeDecisionLog,
  makeSubject,
  PORT_NAMES,
  PortReply,
  portsLayer,
  recordingPort,
  relationshipResolverPort,
  scriptedPort,
} from "@qadi/core";
import type { Policy, PortName } from "@qadi/core";
import { collectingLogger, collectingTracer } from "@qadi/testing";
import { CandidateSubject } from "../../src/model/Candidates.ts";
import { Grant } from "../../src/model/Grants.ts";
import { accessMatrix } from "../../src/model/Matrix.ts";
import type { MatrixQuestion } from "../../src/model/Matrix.ts";
import { PortFault } from "../../src/model/PortFaults.ts";
import type { FaultSet } from "../../src/model/PortFaults.ts";
import { simulate } from "../../src/model/Simulation.ts";
import { fixtures, live } from "../../src/model/SimulationSource.ts";
import { whoCan } from "../../src/model/WhoCan.ts";
import type { WhoCanQuestion } from "../../src/model/WhoCan.ts";
import { verdictOf } from "../agreement/runners.ts";

type LiveFault = Exclude<PortFault, { readonly _tag: "Slow" }>;

/** The policy asks the attribute port, then the relationship port, so a denial and both reads are asked. */
const reads: Policy = anyOf([hasAttribute("clearance", gte(1)), hasRelationship("owner")]);

const alice = makeSubject({ id: "alice" });
const candidate = CandidateSubject.Typed({ subject: alice });
const resource = { id: "doc-1" };
const input = { subject: { id: "alice" }, resource, attributes: { clearance: 3 } };

const options = { catalogue: {}, grants: { remedies: Grant.NotGranted(), whoCan: Grant.NotGranted(), whyNot: Grant.NotGranted() } };

const everyPort = <F extends PortFault>(fault: F): FaultSet<F> =>
  PORT_NAMES.reduce((set, port) => HashMap.set(set, port, fault), HashMap.empty<PortName, F>());

const ALL_FIXTURE_FAULTS: ReadonlyArray<FaultSet> = [
  everyPort(PortFault.Fail()),
  everyPort(PortFault.Kill()),
  everyPort(PortFault.Timeout({ after: Duration.zero })),
  everyPort(PortFault.Slow({ by: Duration.zero })),
];
const ALL_LIVE_FAULTS: ReadonlyArray<FaultSet<LiveFault>> = [
  everyPort(PortFault.Fail()),
  everyPort(PortFault.Kill()),
  everyPort(PortFault.Timeout({ after: Duration.zero })),
];

/** The host's live ports: the attribute and relationship ports answer as a healthy store would, and each counts its calls. */
const hostPorts = () => {
  const attributes = recordingPort(attributeResolverPort, scriptedPort(attributeResolverPort, () => PortReply.answer(3), "live").layer);
  const relationships = recordingPort(
    relationshipResolverPort,
    scriptedPort(relationshipResolverPort, () => PortReply.answer("Unrelated"), "live").layer,
  );
  return {
    layer: portsLayer({ AttributeResolver: attributes.layer, RelationshipResolver: relationships.layer }),
    attributeCalls: () => attributes.calls.length,
    relationshipCalls: () => relationships.calls.length,
    calls: () => attributes.calls.length + relationships.calls.length,
  };
};

/** What the outer scope holds after `run`, and what `run` answered: the five probes of `Matrix.sealed.test.ts`. */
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
      series: registry.size,
      evaluationSpans: spans.filter((span) => span.name.startsWith("qadi.") && !span.name.startsWith("qadi.devtools.")).length,
      lines: logger.lines.length,
      portCalls: host.calls(),
    };
  });

interface Probes {
  readonly records: number;
  readonly cacheSize: number;
  readonly series: number;
  readonly evaluationSpans: number;
  readonly lines: number;
}

/** The five probes read nothing: no record, cache entry, series, evaluation span or log line. */
const assertUntouched = (outer: Probes, name: string) => {
  assert.strictEqual(outer.records, 0, `${name}: records`);
  assert.strictEqual(outer.cacheSize, 0, `${name}: cache`);
  assert.strictEqual(outer.series, 0, `${name}: series`);
  assert.strictEqual(outer.evaluationSpans, 0, `${name}: spans`);
  assert.strictEqual(outer.lines, 0, `${name}: log lines`);
};

const matrixOf = (faults: FaultSet, source: MatrixQuestion["source"]): MatrixQuestion => ({
  policy: reads,
  candidates: [candidate],
  actions: ["read", "edit"],
  resources: [resource],
  source,
  faults,
});
const whoCanOf = (faults: FaultSet, source: WhoCanQuestion["source"]): WhoCanQuestion => ({
  policy: reads,
  action: "read",
  resource,
  candidates: [candidate],
  source,
  faults,
});

/** The same question asked of core's `decideEach` in an environment that is not sealed. */
const unsealedRun = decideEach(reads, [resource], { action: "read" }).pipe(
  Effect.provide(
    Layer.merge(
      currentSubjectLayer(alice),
      evaluationEnvironment({ ports: fixturePortsLayer({}), idPrefix: "twin", clock: Layer.empty, shadow: "none" }),
    ),
  ),
);

describe("a run with every port faulted, in a scope that holds every host service", () => {
  for (const faults of ALL_FIXTURE_FAULTS) {
    const name = [...HashMap.values(faults)][0]?._tag ?? "none";

    it.effect(`${name} on every port under fixtures: simulate, a matrix and who-can write to none of the five`, () =>
      Effect.gen(function* () {
        const outer = yield* probed(() =>
          Effect.gen(function* () {
            const simulated = yield* simulate(reads, input, { source: fixtures, faults });
            const matrix = yield* accessMatrix(matrixOf(faults, fixtures), options);
            const who = yield* whoCan(whoCanOf(faults, fixtures), options);
            return { simulated, matrix, who };
          }),
        );

        assertUntouched(outer, name);
        assert.strictEqual(outer.portCalls, 0, `${name}: live ports`);
        // The fault bit: a Slow answer is the fixtures' own, any other makes the attribute read fail.
        assert.strictEqual(outer.result.simulated._tag, name === "Slow" ? "Decided" : "Failed");
        assert.strictEqual(outer.result.matrix.entries.length, 2);
        assert.strictEqual(outer.result.who.allowed.length + outer.result.who.denied.length + outer.result.who.failed.length, 1);
      }),
    );
  }

  for (const faults of ALL_LIVE_FAULTS) {
    const name = [...HashMap.values(faults)][0]?._tag ?? "none";

    it.effect(`${name} on every port under live: the host's ports are not called, and the five stay untouched`, () =>
      Effect.gen(function* () {
        const outer = yield* probed((host) =>
          Effect.gen(function* () {
            const simulated = yield* simulate(reads, input, { source: live(host.layer), faults });
            const matrix = yield* accessMatrix(matrixOf(faults, live(host.layer)), options);
            const who = yield* whoCan(whoCanOf(faults, live(host.layer)), options);
            return { simulated, matrix, who };
          }),
        );

        assertUntouched(outer, name);
        assert.strictEqual(outer.portCalls, 0, `${name}: live ports`);
        assert.strictEqual(outer.result.simulated._tag, "Failed");
        assert.deepStrictEqual(outer.result.matrix.entries.map((entry) => entry.cell._tag), ["Failed", "Failed"]);
        assert.strictEqual(outer.result.who.failed.length, 1);
      }),
    );
  }

  it.effect("under live a Fail on the attribute port leaves its counter at zero and still calls the relationship port", () =>
    Effect.gen(function* () {
      const faults = HashMap.set(HashMap.empty<PortName, LiveFault>(), "AttributeResolver", PortFault.Fail());
      const outer = yield* probed((host) =>
        Effect.gen(function* () {
          // A failed read fails an `anyOf` whole, so each port is asked by a policy of its own.
          const source = live(host.layer);
          yield* simulate(hasAttribute("clearance", gte(1)), input, { source, faults });
          const simulated = yield* simulate(hasRelationship("owner"), input, { source, faults });
          return { simulated, attributeCalls: host.attributeCalls(), relationshipCalls: host.relationshipCalls() };
        }),
      );

      assertUntouched(outer, "Fail on one port");
      assert.strictEqual(outer.result.attributeCalls, 0);
      assert.isAbove(outer.result.relationshipCalls, 0);
    }),
  );

  it.effect("the control: with no fault the same live source calls the attribute port", () =>
    Effect.gen(function* () {
      const outer = yield* probed((host) =>
        simulate(reads, input, { source: live(host.layer) }).pipe(Effect.map((simulated) => ({ simulated, calls: host.attributeCalls() }))),
      );
      assertUntouched(outer, "no fault");
      assert.isAbove(outer.result.calls, 0);
      assert.deepStrictEqual(verdictOf(outer.result.simulated).decision, "Allow");
    }),
  );

  it.effect("the control: the same probes read a write when the same question runs in an environment that is not sealed", () =>
    Effect.gen(function* () {
      const outer = yield* probed(() => unsealedRun);

      assert.isAbove(outer.records, 0);
      assert.isAbove(outer.cacheSize, 0);
      assert.isAbove(outer.series, 0);
      assert.isAbove(outer.evaluationSpans, 0);
      assert.isAbove(outer.lines, 0);
    }),
  );
});

describe("a host evaluation against the host's own layer", () => {
  it.effect("answers the same before and after faulted runs, and its counter moves by its own calls only", () =>
    Effect.gen(function* () {
      const host = hostPorts();
      const hostEvaluate = evaluate(reads, { resource, action: "read" }).pipe(
        Effect.provide(
          Layer.merge(
            currentSubjectLayer(alice),
            evaluationEnvironment({ ports: host.layer, idPrefix: "host", clock: Layer.empty, shadow: "sealed" }),
          ),
        ),
        Effect.result,
      );

      const before = yield* hostEvaluate;
      const callsBefore = host.calls();
      assert.isAbove(callsBefore, 0, "the host evaluation reaches its own ports");

      for (const faults of ALL_LIVE_FAULTS) {
        yield* simulate(reads, input, { source: live(host.layer), faults });
        yield* accessMatrix(matrixOf(faults, live(host.layer)), options);
        yield* whoCan(whoCanOf(faults, live(host.layer)), options);
      }
      assert.strictEqual(host.calls(), callsBefore, "a faulted run called the host's ports");

      const after = yield* hostEvaluate;
      assert.deepStrictEqual(after, before);
      assert.strictEqual(host.calls(), callsBefore * 2, "the host evaluation after a faulted run reaches the same ports");
    }),
  );
});
