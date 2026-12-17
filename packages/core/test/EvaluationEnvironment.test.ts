/**
 * The evaluation environment states its shadowing, and each choice does what it says.
 *
 * `none` leaves an outer sink, cache, metric registry, tracer and logger in effect,
 * `sealed` puts a discarding sink, a private cache and registry, tracing switched off
 * and a log level of `"None"` in front of them (INV-QD-497, BEH-QD-1019). A seal only
 * the simulator's own tests observed was a seal one refactor away from gone, so the
 * builder proves both arms directly, and each sealed assertion has an unsealed twin
 * that sees the same probe move. The installed sink is called directly rather than through
 * `evaluate`: `evaluate` contains a sink's failure and reports it as one warning,
 * which a test of the discarding sink's own behaviour should not have to read.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Clock from "effect/Clock";
import * as Context from "effect/Context";
import * as Duration from "effect/Duration";
import * as Effect from "effect/Effect";
import * as Fiber from "effect/Fiber";
import * as Layer from "effect/Layer";
import * as Metric from "effect/Metric";
import * as References from "effect/References";
import * as Ref from "effect/Ref";
import * as Result from "effect/Result";
import type * as Tracer from "effect/Tracer";
import * as TestClock from "effect/testing/TestClock";
import {
  attributeResolverFromRecord,
  attributeResolverPort,
  attributeResolverTimingOut,
} from "../src/AttributeResolver.ts";
import { currentSubjectLayer } from "../src/CurrentSubject.ts";
import { DecisionCache, decisionCacheLayer } from "../src/DecisionCache.ts";
import type { SinkRecord } from "../src/DecisionRecord.ts";
import { makeDecisionLog } from "../src/DecisionLog.ts";
import { DecisionSink } from "../src/DecisionSink.ts";
import { evaluate } from "../src/Evaluate.ts";
import { evaluationEnvironment } from "../src/EvaluationEnvironment.ts";
import type { EvaluationShadowing } from "../src/EvaluationEnvironment.ts";
import { decisionsTotal } from "../src/EvaluationMetrics.ts";
import * as M from "../src/Matcher.ts";
import * as P from "../src/Policy.ts";
import { PortReply } from "../src/PortDescription.ts";
import { scriptedPort } from "../src/PortDoubles.ts";
import { portsLayer } from "../src/Ports.ts";
import type { PortOverrides } from "../src/Ports.ts";
import { collectingLogger, collectingTracer, subjectWith } from "./helpers.ts";

const admin = subjectWith({ roles: ["admin"] });
const allowing = P.hasRole("admin");

/** An environment for `admin` under `shadow`, minting `x-N` ids on the runtime's own clock. */
const environmentOf = (shadow: EvaluationShadowing, overrides?: PortOverrides) =>
  Layer.merge(
    currentSubjectLayer(admin),
    evaluationEnvironment({ ports: portsLayer(overrides), idPrefix: "x", clock: Layer.empty, shadow }),
  );

const needsLookup = P.hasAttribute("clearance", M.gte(1));

/**
 * What an outer sink, cache, registry, tracer and logger hold after one denial, one failing port
 * and one timing-out port ran under `shadow`. The log level is `"Debug"` outside, because the
 * denial line is a debug line: under `none` it must reach the logger for the twin to see it.
 */
const probedRun = (shadow: EvaluationShadowing) =>
  Effect.gen(function* () {
    const log = yield* makeDecisionLog({ environment: "Server" });
    const registry = new Map();
    const spans: Array<Tracer.Span> = [];
    const logger = collectingLogger();
    const down = scriptedPort(attributeResolverPort, () => PortReply.fail("down"));
    const hung = scriptedPort(attributeResolverPort, () =>
      PortReply.after(Duration.hours(1), PortReply.answer(5)),
    );

    const outcome = yield* Effect.gen(function* () {
      const outerCache = yield* DecisionCache;
      const denial = yield* evaluate(P.hasRole("auditor")).pipe(Effect.provide(environmentOf(shadow)));
      const failing = yield* Effect.result(
        evaluate(needsLookup).pipe(
          Effect.provide(environmentOf(shadow, { AttributeResolver: down.layer })),
        ),
      );
      const timingOut = yield* Effect.forkChild(
        Effect.result(
          evaluate(needsLookup).pipe(
            Effect.provide(
              environmentOf(shadow, {
                AttributeResolver: attributeResolverTimingOut(Duration.millis(10))(hung.layer),
              }),
            ),
          ),
        ),
        { startImmediately: true },
      );
      yield* TestClock.adjust("10 millis");
      const timedOut = yield* Fiber.join(timingOut);
      return { denial, failing, timedOut, cacheSize: yield* outerCache.size };
    }).pipe(
      Effect.provide(
        Layer.mergeAll(
          log.layer,
          decisionCacheLayer(),
          collectingTracer(spans),
          logger.layer,
          Layer.succeed(References.MinimumLogLevel, "Debug"),
        ),
      ),
      Effect.provideService(Metric.MetricRegistry, registry),
    );

    // Before the read below: reading a series registers it, so the size is only the run's own until then.
    const registrySeries = registry.size;
    const denied = yield* Metric.value(decisionsTotal.Deny).pipe(
      Effect.provideService(Metric.MetricRegistry, registry),
    );
    return {
      ...outcome,
      records: (yield* log.snapshot).length,
      denied: denied.count,
      registrySeries,
      evaluateSpans: spans.filter((span) => span.name === "qadi.evaluate").length,
      spans: spans.length,
      lines: logger.lines.length,
    };
  });

describe("evaluationEnvironment", () => {
  it.effect("none leaves an outer sink and an outer cache in effect", () =>
    Effect.gen(function* () {
      const log = yield* makeDecisionLog({ environment: "Server" });
      const outcome = yield* Effect.gen(function* () {
        const outerCache = yield* DecisionCache;
        const both = yield* Effect.gen(function* () {
          const first = yield* evaluate(allowing);
          const second = yield* evaluate(allowing);
          return [first, second];
        }).pipe(Effect.provide(environmentOf("none")));
        return { both, outerCacheSize: yield* outerCache.size };
      }).pipe(Effect.provide(Layer.merge(log.layer, decisionCacheLayer())));

      const records = yield* log.snapshot;
      assert.deepStrictEqual(
        records.map((stored) => (stored.record._tag === "Decision" ? stored.record.cache : undefined)),
        ["miss", "hit"],
      );
      assert.strictEqual(outcome.outerCacheSize, 1);
    }));

  it.effect("sealed shadows the sink and the cache and still decides", () =>
    Effect.gen(function* () {
      const log = yield* makeDecisionLog({ environment: "Server" });
      const outcome = yield* Effect.gen(function* () {
        const outerCache = yield* DecisionCache;
        const both = yield* Effect.gen(function* () {
          const first = yield* evaluate(allowing);
          const second = yield* evaluate(allowing);
          return [first, second];
        }).pipe(Effect.provide(environmentOf("sealed")));
        return { both, outerCacheSize: yield* outerCache.size };
      }).pipe(Effect.provide(Layer.merge(log.layer, decisionCacheLayer())));

      assert.deepStrictEqual(
        outcome.both.map((decision) => decision._tag),
        ["Allow", "Allow"],
      );
      assert.deepStrictEqual(yield* log.snapshot, []);
      assert.strictEqual(outcome.outerCacheSize, 0);
    }));

  it.effect("the sink sealed installs discards what it is handed", () =>
    Effect.gen(function* () {
      const captured = yield* Ref.make<ReadonlyArray<SinkRecord>>([]);
      const capturing = Layer.succeed(DecisionSink, {
        record: (record) => Ref.update(captured, (records) => [...records, record]),
      });

      const underNone = evaluate(allowing).pipe(Effect.provide(environmentOf("none")));
      yield* underNone.pipe(Effect.provide(capturing));
      const [real] = yield* Ref.get(captured);
      assert.isDefined(real);
      if (real === undefined) return;
      const before = (yield* Ref.get(captured)).length;

      const record = Effect.gen(function* () {
        const sink = yield* DecisionSink;
        return yield* sink.record(real);
      }).pipe(Effect.provide(environmentOf("sealed")));
      const handed = yield* record.pipe(Effect.provide(capturing));

      assert.isUndefined(handed);
      assert.strictEqual((yield* Ref.get(captured)).length, before);
    }));

  it.effect("every build gets a private cache of its own", () =>
    Effect.gen(function* () {
      const shared = environmentOf("sealed");
      const sizeAfter = (policy: P.Policy) =>
        Effect.gen(function* () {
          yield* evaluate(policy);
          const cache = yield* DecisionCache;
          return yield* cache.size;
        }).pipe(Effect.provide(shared));

      yield* Effect.gen(function* () {
        const outerCache = yield* DecisionCache;
        const first = yield* sizeAfter(P.hasRole("admin"));
        const second = yield* sizeAfter(P.hasRole("auditor"));

        assert.deepStrictEqual([first, second], [1, 1]);
        assert.strictEqual(yield* outerCache.size, 0);
      }).pipe(Effect.provide(decisionCacheLayer()));
    }));

  it.effect("mints sequential ids from idPrefix, starting again on every build", () =>
    Effect.gen(function* () {
      const shared = environmentOf("none");
      const idsOf = Effect.gen(function* () {
        const first = yield* evaluate(allowing);
        const second = yield* evaluate(allowing);
        return [first.evaluationId, second.evaluationId];
      }).pipe(Effect.provide(shared));

      assert.deepStrictEqual(yield* idsOf, ["x-1", "x-2"]);
      assert.deepStrictEqual(yield* idsOf, ["x-1", "x-2"]);
    }));

  // `it.live` buys nothing for the `Context.get` reads: a built `Layer.empty` context has no `Clock`
  // entry, so the real default answers whichever clock the test fiber runs under. Those reads are
  // the layer's own contribution and carry the proof of determinism.
  it.live("the clock layer decides which clock an evaluation reads", () =>
    Effect.gen(function* () {
      const environment = (clock: Layer.Layer<never>) =>
        evaluationEnvironment({ ports: portsLayer(), idPrefix: "x", clock, shadow: "none" });

      const live = yield* Layer.build(environment(Layer.empty));
      assert.isAbove(Context.get(live, Clock.Clock).currentTimeMillisUnsafe(), 0);

      const deterministic = yield* Layer.build(environment(TestClock.layer()));
      assert.strictEqual(Context.get(deterministic, Clock.Clock).currentTimeMillisUnsafe(), 0);

      const decision = yield* evaluate(allowing).pipe(
        Effect.provide(
          Layer.merge(currentSubjectLayer(admin), environment(TestClock.layer())),
        ),
      );
      // A consequence of the clock asserted above, not a proof: a trivial in-memory evaluation also
      // measures 0 ms under a live clock, so this does not discriminate on its own.
      assert.strictEqual(decision.durationMillis, 0);
    }).pipe(Effect.scoped));

  it.effect("ports arrive built, and an unfed port fails closed", () =>
    Effect.gen(function* () {
      const policy = P.hasAttribute("seniority", M.gte(3));
      const under = (ports: ReturnType<typeof portsLayer>) =>
        evaluate(policy).pipe(
          Effect.provide(
            Layer.merge(
              currentSubjectLayer(admin),
              evaluationEnvironment({ ports, idPrefix: "x", clock: Layer.empty, shadow: "none" }),
            ),
          ),
        );

      assert.strictEqual((yield* under(portsLayer()))._tag, "Deny");
      const fed = portsLayer({ AttributeResolver: attributeResolverFromRecord({ seniority: 5 }) });
      assert.strictEqual((yield* under(fed))._tag, "Allow");
    }));

  it.effect("sealed leaves an outer sink, cache, registry, tracer and logger untouched, whatever the evaluation does", () =>
    Effect.gen(function* () {
      const seen = yield* probedRun("sealed");

      assert.strictEqual(seen.denial._tag, "Deny");
      assert.isTrue(Result.isFailure(seen.failing));
      assert.isTrue(Result.isFailure(seen.timedOut));
      assert.strictEqual(seen.records, 0);
      assert.strictEqual(seen.cacheSize, 0);
      assert.strictEqual(seen.denied, 0);
      assert.strictEqual(seen.registrySeries, 0);
      assert.strictEqual(seen.spans, 0);
      assert.strictEqual(seen.lines, 0);
    }));

  it.effect("none, the twin, writes to each of the same five probes", () =>
    Effect.gen(function* () {
      const seen = yield* probedRun("none");

      assert.strictEqual(seen.denial._tag, "Deny");
      assert.isTrue(Result.isFailure(seen.failing));
      assert.isTrue(Result.isFailure(seen.timedOut));
      assert.isAbove(seen.records, 0);
      assert.isAbove(seen.cacheSize, 0);
      assert.isAbove(seen.denied, 0);
      assert.isAbove(seen.registrySeries, 0);
      assert.isAbove(seen.evaluateSpans, 0);
      assert.isAbove(seen.lines, 0);
    }));
});
