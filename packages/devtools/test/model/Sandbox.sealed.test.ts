/**
 * The sandbox stays inside the seal (ADR-QD-248, INV-QD-505, BEH-QD-1033, BEH-QD-1036, T-126-79, T-126-80, T-126-81): a session with a
 * denial, a failing fault and a held question, in a scope that holds a real sink, cache, metric registry, tracer and logger and a live
 * port layer that counts its calls, writes to none of the five and calls no live port, while the lane holds what it decided.
 *
 * Its negatives have their twins: the same probes read a write when the same questions are asked in an environment that is not
 * sealed, and the counting layer does count when a host evaluation reaches it, so a zero is a finding and not a probe that cannot see.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Fiber from "effect/Fiber";
import * as HashMap from "effect/HashMap";
import type * as Latch from "effect/Latch";
import * as Layer from "effect/Layer";
import * as Metric from "effect/Metric";
import * as Option from "effect/Option";
import * as References from "effect/References";
import type * as Tracer from "effect/Tracer";
import {
  attributeResolverPort,
  currentSubjectLayer,
  DecisionCache,
  decisionCacheLayer,
  evaluate,
  evaluationEnvironment,
  GatePolicy,
  gateKeyOf,
  gte,
  hasAttribute,
  hasRole,
  makeDecisionLog,
  makeSubject,
  PortReply,
  portsLayer,
  recordingPort,
  relationshipResolverPort,
  scriptedPort,
} from "@qadi/core";
import { collectingLogger, collectingTracer } from "@qadi/testing";
import { CandidateSubject } from "../../src/model/Candidates.ts";
import { PortFault } from "../../src/model/PortFaults.ts";
import { sandboxLayer } from "../../src/model/Sandbox.ts";
import type { Sandbox } from "../../src/model/Sandbox.ts";
import { Hold } from "../../src/model/SandboxHolds.ts";
import { makeSandboxLane } from "../../src/model/SandboxLane.ts";
import { fixtures } from "../../src/model/SimulationSource.ts";

const doc = { id: "doc-1" };
const bob = makeSubject({ id: "bob" });

/** The host's live ports: each answers as a healthy store would and counts its calls. */
const hostPorts = () => {
  const attributes = recordingPort(attributeResolverPort, scriptedPort(attributeResolverPort, () => PortReply.answer(3), "live").layer);
  const relationships = recordingPort(
    relationshipResolverPort,
    scriptedPort(relationshipResolverPort, () => PortReply.answer("Unrelated"), "live").layer,
  );
  return {
    layer: portsLayer({ AttributeResolver: attributes.layer, RelationshipResolver: relationships.layer }),
    calls: () => attributes.calls.length + relationships.calls.length,
  };
};

/** What the outer scope holds after `run`: the five probes and the host's live port count. */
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

const denied = hasRole("admin");
const faulted = hasAttribute("clearance", gte(1));
const held = hasRole("editor");
const heldKey = Option.getOrThrow(gateKeyOf(GatePolicy.Body({ policy: held }), doc));

const sandbox: Sandbox = {
  subject: CandidateSubject.Typed({ subject: bob }),
  asYourself: false,
  source: fixtures,
  faults: HashMap.make(["AttributeResolver", PortFault.Fail()] as const),
  holds: HashMap.make([heldKey, Hold.Pending()] as const),
  activatedAt: 0,
};

/** A session: a denial, a failure under the armed fault and a held question that is released, all asked of one sandbox layer. */
const session = Effect.gen(function* () {
  const lane = makeSandboxLane();
  const latches = new Map<string, Latch.Latch>();
  const ask = (policy: Parameters<typeof evaluate>[0]) =>
    evaluate(policy, { resource: doc, action: "read" }).pipe(Effect.provide(sandboxLayer(sandbox, { lane, latches })), Effect.result);
  const first = yield* ask(denied);
  const second = yield* ask(faulted);
  const holding = yield* Effect.forkChild(ask(held));
  yield* Effect.yieldNow;
  latches.forEach((latch) => latch.openUnsafe());
  const third = yield* Fiber.join(holding);
  return { lane, outcomes: [first._tag, second._tag, third._tag] };
});

const unsealedRun = evaluate(denied, { resource: doc, action: "read" }).pipe(
  Effect.provide(
    Layer.merge(
      currentSubjectLayer(bob),
      evaluationEnvironment({ ports: hostPorts().layer, idPrefix: "twin", clock: Layer.empty, shadow: "none" }),
    ),
  ),
  Effect.result,
);

describe("a sandbox session in a scope that holds every host service", () => {
  it.effect("a denial, a failing fault and a held question write to none of the five, call no live port, and reach the lane", () =>
    Effect.gen(function* () {
      const outer = yield* probed(() => session);

      assert.strictEqual(outer.records, 0, "records");
      assert.strictEqual(outer.cacheSize, 0, "cache");
      assert.strictEqual(outer.series, 0, "series");
      assert.strictEqual(outer.evaluationSpans, 0, "spans");
      assert.strictEqual(outer.lines, 0, "log lines");
      assert.strictEqual(outer.portCalls, 0, "live ports");

      assert.deepStrictEqual(outer.result.outcomes, ["Success", "Failure", "Success"]);
      assert.strictEqual(outer.result.lane.getSnapshot().length, 3);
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

  it.effect("the control: the counting layer counts when a host evaluation reaches it", () =>
    Effect.gen(function* () {
      const outer = yield* probed((host) =>
        evaluate(faulted, { resource: doc, action: "read" }).pipe(
          Effect.provide(
            Layer.merge(
              currentSubjectLayer(bob),
              evaluationEnvironment({ ports: host.layer, idPrefix: "host", clock: Layer.empty, shadow: "sealed" }),
            ),
          ),
          Effect.result,
        ),
      );
      assert.isAbove(outer.portCalls, 0);
    }),
  );
});
