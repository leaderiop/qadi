/**
 * A store call that never settles must not stall the decision that recorded it.
 *
 * Before `storeCallTimeout`, `AuditDecisionSinkLive` ran `stage`, `write` and
 * `commit` with no time limit, and `evaluate` awaits `DecisionSink.record`
 * inline (`SinkEmit.ts`'s `sinkEmitter`): a hung store hung the evaluation, and
 * the breaker never counted it. Each hung call here is observed only through a
 * `TestClock`-driven `Effect.timeoutOption`, so a regression fails fast rather
 * than timing the suite out.
 *
 * This file keeps the sink's ordering, wiring and sink-level deadline cases. The
 * deadline matrix and the rows for a probe's bound live in `GuardedStoreCall.test.ts`,
 * and what each store call answers, seen from the sink, in
 * `StoreCallOutcomes.characterisation.test.ts`.
 *
 * Every hung store is a scripted double answering `AuditPortReply.Never`.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Cause from "effect/Cause";
import * as Duration from "effect/Duration";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as Fiber from "effect/Fiber";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as TestClock from "effect/testing/TestClock";
import {
  currentSubjectLayer,
  DecisionSink,
  evaluate,
  EvaluationServicesNone,
  hasPermission,
  makeSubject,
} from "@qadi/core";
import type { SinkRecord } from "@qadi/core";
import { AuditDecisionSinkLive } from "../src/AuditDecisionSinkLive.ts";
import type { AuditDecisionSinkOptions } from "../src/AuditDecisionSinkLive.ts";
import { AuditPortReply } from "../src/AuditPortReply.ts";
import type { AuditTrailScript } from "../src/AuditPortReply.ts";
import { AuditStagingPortTest } from "../src/AuditStagingPortTest.ts";
import type { AuditStagingPortTestOptions } from "../src/AuditStagingPortTest.ts";
import type { AuditTrailPort } from "../src/AuditTrailPort.ts";
import { InvalidAuditSinkOption } from "../src/InvalidAuditSinkOption.ts";
import { AuditTrailPortTest } from "../src/AuditTrailPortTest.ts";
import type { AuditWriteOutcome } from "../src/AuditWriteOutcome.ts";
import { decisionRecord, read } from "./helpers.ts";

const alice = makeSubject({ id: "alice", permissions: ["doc:read"] });

/** Long enough that only a hang reaches it: the bound a test observes a record through. */
const OBSERVE = "1 hour";

/** Past a 5 s deadline, well inside the 30 s reset timeout. */
const PAST_DEADLINE = "6 seconds";

/** An outcome and its staging in one comparable string, e.g. "Written/Committed". */
const describeOutcome = (outcome: AuditWriteOutcome): string =>
  "staging" in outcome ? `${outcome._tag}/${outcome.staging._tag}` : outcome._tag;

/** A trail answering `write` from `script`, counting attempts. */
const trailBy = (script: AuditTrailScript) => {
  const { layer, calls } = AuditTrailPortTest({ write: script });
  return { layer, attempts: () => calls().length };
};

/** A sink over `ports`, with every outcome collected in order. */
const sinkOver = (
  ports: Layer.Layer<AuditTrailPort>,
  options?: Omit<AuditDecisionSinkOptions, "onOutcome">,
) => {
  const raw: Array<AuditWriteOutcome> = [];
  const layer = Layer.provide(AuditDecisionSinkLive({ ...options, onOutcome: (o) => raw.push(o) }), ports);
  return { layer, outcomes: () => raw.map(describeOutcome), raw: () => raw };
};

/** Forks `record` bounded by {@link OBSERVE}, so the test can advance the clock past it. */
const forkRecord = (sinkRecord: SinkRecord) =>
  DecisionSink.use((sink) => Effect.forkChild(Effect.timeoutOption(sink.record(sinkRecord), OBSERVE)));

describe("AuditDecisionSinkLive — a store call that never settles", () => {
  it.effect("a trail write that never settles does not stall evaluate", () =>
    Effect.gen(function* () {
      const policy = hasPermission(read);
      const subject = currentSubjectLayer(alice);
      const unsunk = yield* evaluate(policy).pipe(Effect.provide(Layer.merge(EvaluationServicesNone, subject)));

      const trail = trailBy(() => AuditPortReply.Never());
      const sink = Layer.provide(AuditDecisionSinkLive(), trail.layer);
      const fiber = yield* Effect.forkChild(
        evaluate(policy).pipe(
          Effect.provide(Layer.mergeAll(EvaluationServicesNone, subject, sink)),
          Effect.timeoutOption(OBSERVE),
        ),
      );
      yield* TestClock.adjust(OBSERVE);
      const settled = yield* Fiber.join(fiber);

      assert.strictEqual(trail.attempts(), 1, "the sink was reached");
      assert.strictEqual(
        Option.getOrUndefined(settled)?._tag,
        unsunk._tag,
        "evaluate settled with the decision it gives without a sink (INV-QD-035)",
      );
    }));

  const stagingWith = (script: Pick<AuditStagingPortTestOptions, "stage" | "commit">) => {
    const { layer: trail, written } = AuditTrailPortTest();
    const sink = sinkOver(Layer.merge(trail, AuditStagingPortTest(script).layer));
    return { sink, written };
  };

  it.effect("a hung stage settles as StageFailed and the write still happens", () =>
    Effect.gen(function* () {
      const { sink, written } = stagingWith({ stage: () => AuditPortReply.Never() });

      yield* Effect.gen(function* () {
        const fiber = yield* forkRecord(decisionRecord());
        yield* TestClock.adjust(PAST_DEADLINE);
        assert.deepStrictEqual(sink.outcomes(), ["Written/StageFailed"]);
        assert.strictEqual(written().length, 1);
        yield* TestClock.adjust(OBSERVE);
        yield* Fiber.join(fiber);
      }).pipe(Effect.provide(sink.layer));
    }));

  for (const [label, options] of [
    ["the default deadline", undefined],
    ["a one-millisecond deadline", { storeCallTimeout: "1 millis" }],
  ] as const) {
    it.effect(`a healthy store under ${label} is Written and Committed`, () =>
      Effect.gen(function* () {
        const trail = AuditTrailPortTest();
        const sink = sinkOver(Layer.merge(trail.layer, AuditStagingPortTest().layer), options);
        yield* DecisionSink.use((s) => s.record(decisionRecord())).pipe(Effect.provide(sink.layer));
        assert.deepStrictEqual(sink.outcomes(), ["Written/Committed"]);
        assert.strictEqual(trail.written().length, 1);
      }));
  }

  it.effect("a hung commit settles as CommitFailed after a successful write", () =>
    Effect.gen(function* () {
      const { sink, written } = stagingWith({ commit: () => AuditPortReply.Never() });

      yield* Effect.gen(function* () {
        const fiber = yield* forkRecord(decisionRecord());
        yield* TestClock.adjust(PAST_DEADLINE);
        assert.deepStrictEqual(sink.outcomes(), ["Written/CommitFailed"]);
        assert.strictEqual(written().length, 1);
        yield* TestClock.adjust(OBSERVE);
        yield* Fiber.join(fiber);
      }).pipe(Effect.provide(sink.layer));
    }));
});

describe("AuditDecisionSinkLive — the deadline's boundaries", () => {
  it.effect("storeCallTimeout: Duration.zero is refused when the layer is built", () =>
    Effect.gen(function* () {
      const trail = trailBy(() => AuditPortReply.Ok());
      const sink = sinkOver(trail.layer, { storeCallTimeout: Duration.zero });

      const exit = yield* DecisionSink.use((s) => s.record(decisionRecord())).pipe(Effect.provide(sink.layer), Effect.exit);
      assert.isTrue(Exit.isFailure(exit));
      const error = Exit.isFailure(exit) ? Cause.findErrorOption(exit.cause) : Option.none();
      assert.isTrue(Option.isSome(error) && error.value instanceof InvalidAuditSinkOption);
      if (Option.isSome(error) && error.value instanceof InvalidAuditSinkOption) {
        assert.strictEqual(error.value.option, "storeCallTimeout");
        assert.isTrue(Object.is(error.value.received, Duration.zero));
      }
      assert.strictEqual(trail.attempts(), 0);
      assert.deepStrictEqual(sink.outcomes(), []);
    }));

  for (const [label, script, outcome, shed] of [
    ["stage", { stage: (_entry: unknown, call: number) => (call === 0 ? AuditPortReply.Never() : undefined) }, "Written/StageFailed", "Written/StageShed"],
    ["commit", { commit: (_h: unknown, _e: unknown, call: number) => (call === 0 ? AuditPortReply.Never() : undefined) }, "Written/CommitFailed", "Written/CommitShed"],
  ] as const) {
    it.effect(`a ${label} past the deadline changes only the staging status and does not move the breaker`, () =>
      Effect.gen(function* () {
        const trail = AuditTrailPortTest();
        const sink = sinkOver(Layer.merge(trail.layer, AuditStagingPortTest(script).layer), { failureThreshold: 1 });

        yield* Effect.gen(function* () {
          const fiber = yield* forkRecord(decisionRecord({ evaluationId: "hung" }));
          yield* TestClock.adjust(PAST_DEADLINE);
          yield* Fiber.join(fiber);
          yield* DecisionSink.use((s) => s.record(decisionRecord({ evaluationId: "next" })));
          // The breaker the first staging timeout counted against, the stage's or the commit's, opened at threshold 1, so the next record's call of that kind is shed; the trail breaker stayed Closed.
          assert.deepStrictEqual(sink.outcomes(), [outcome, shed]);
          assert.strictEqual(trail.written().length, 2, "the breaker stayed Closed");
        }).pipe(Effect.provide(sink.layer));
      }));
  }
});

describe("a record does not wait on a staging store its breaker has shed (ADR-QD-219)", () => {
  /** Yields ten times without moving the clock, then answers whether the fiber has settled; an unsettled one is interrupted. */
  const settledWithoutTheClock = (fiber: Fiber.Fiber<Option.Option<void>>) =>
    Effect.gen(function* () {
      for (let turn = 0; turn < 10; turn++) yield* Effect.yieldNow;
      const settled = fiber.pollUnsafe() !== undefined;
      if (!settled) yield* Fiber.interrupt(fiber);
      return settled;
    });

  it.effect("a hung stage: once the staging breaker is open, a record with the trail breaker open settles without waiting", () =>
    Effect.gen(function* () {
      // On the base the second record stages under no breaker of its own, so it waits the store's deadline; with the fix
      // the stage breaker opened at the first timeout sheds that call.
      const trail = trailBy((_entry, call) => (call === 0 ? AuditPortReply.Fail({ cause: "offline" }) : undefined));
      const staging = AuditStagingPortTest({ stage: () => AuditPortReply.Never() });
      const sink = sinkOver(Layer.merge(trail.layer, staging.layer), { failureThreshold: 1 });

      yield* Effect.gen(function* () {
        const first = yield* forkRecord(decisionRecord({ evaluationId: "trips-both" }));
        yield* TestClock.adjust(PAST_DEADLINE);
        yield* Fiber.join(first);
        const fiber = yield* forkRecord(decisionRecord({ evaluationId: "after" }));
        assert.isTrue(yield* settledWithoutTheClock(fiber), "the record waited on the staging store");
        yield* Fiber.join(fiber);
        assert.deepStrictEqual(sink.outcomes(), ["WriteFailed/StageFailed", "Skipped/StageShed"]);
        assert.strictEqual(staging.stageCalls().length, 1, "the shed record never reached the staging store");
      }).pipe(Effect.provide(sink.layer));
    }));

  it.effect("a hung commit: once the commit breaker is open, a record settles without waiting on commit", () =>
    Effect.gen(function* () {
      // On the base the second record commits under no breaker of its own, so it waits the store's deadline; with the fix
      // the commit breaker opened at the first commit timeout sheds the second record's commit.
      const trail = AuditTrailPortTest();
      const staging = AuditStagingPortTest({ commit: () => AuditPortReply.Never() });
      const sink = sinkOver(Layer.merge(trail.layer, staging.layer), { failureThreshold: 1 });

      yield* Effect.gen(function* () {
        const first = yield* forkRecord(decisionRecord({ evaluationId: "hung-commit" }));
        yield* TestClock.adjust(PAST_DEADLINE);
        yield* Fiber.join(first);
        const fiber = yield* forkRecord(decisionRecord({ evaluationId: "after" }));
        assert.isTrue(yield* settledWithoutTheClock(fiber), "the record waited on the staging store");
        yield* Fiber.join(fiber);
        assert.deepStrictEqual(sink.outcomes(), ["Written/CommitFailed", "Written/CommitShed"]);
        assert.strictEqual(trail.written().length, 2);
        assert.strictEqual(staging.stageCalls().length, 2);
        assert.strictEqual(staging.commitCalls().length, 1);
      }).pipe(Effect.provide(sink.layer));
    }));

  it.effect("a hung commit at the default failureThreshold: once the commit breaker is open, later records settle without waiting on commit", () =>
    Effect.gen(function* () {
      // With one breaker for both staging calls, each record's successful stage reset the count its failed commit had just
      // raised, so above a threshold of one a hung commit never opened a breaker and every record waited the deadline; with
      // a breaker of its own five commit failures open it at 29 s (the fifth commit started at 24 s), inside the 30 s reset.
      const trail = AuditTrailPortTest();
      const staging = AuditStagingPortTest({ commit: () => AuditPortReply.Never() });
      const sink = sinkOver(Layer.merge(trail.layer, staging.layer));

      yield* Effect.gen(function* () {
        for (const evaluationId of ["hung-1", "hung-2", "hung-3", "hung-4", "hung-5"]) {
          const fiber = yield* forkRecord(decisionRecord({ evaluationId }));
          yield* TestClock.adjust(PAST_DEADLINE);
          yield* Fiber.join(fiber);
        }
        for (const evaluationId of ["after-1", "after-2"]) {
          const fiber = yield* forkRecord(decisionRecord({ evaluationId }));
          assert.isTrue(yield* settledWithoutTheClock(fiber), "the record waited on the staging store");
          yield* Fiber.join(fiber);
        }
        assert.deepStrictEqual(sink.outcomes(), [
          "Written/CommitFailed",
          "Written/CommitFailed",
          "Written/CommitFailed",
          "Written/CommitFailed",
          "Written/CommitFailed",
          "Written/CommitShed",
          "Written/CommitShed",
        ]);
        assert.strictEqual(staging.stageCalls().length, 7, "the stage breaker stayed closed");
        assert.strictEqual(staging.commitCalls().length, 5, "the shed commits never reached the staging store");
        assert.strictEqual(trail.written().length, 7);
      }).pipe(Effect.provide(sink.layer));
    }));
});
