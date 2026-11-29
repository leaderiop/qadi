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
 * Every hung store is a scripted double answering `AuditPortReply.Never`.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Cause from "effect/Cause";
import * as Duration from "effect/Duration";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as Fiber from "effect/Fiber";
import * as Latch from "effect/Latch";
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
import { AuditStagingError } from "../src/AuditStagingPort.ts";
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

  it.effect("with failureThreshold 1, the first hung write opens the breaker and later records are Skipped", () =>
    Effect.gen(function* () {
      const trail = trailBy(() => AuditPortReply.Never());
      const sink = sinkOver(trail.layer, { failureThreshold: 1 });

      yield* Effect.gen(function* () {
        const fibers: Array<Fiber.Fiber<Option.Option<void>>> = [];
        for (const evaluationId of ["hung", "after-1", "after-2"]) {
          fibers.push(yield* forkRecord(decisionRecord({ evaluationId })));
          yield* TestClock.adjust(PAST_DEADLINE);
        }
        assert.deepStrictEqual(sink.outcomes(), ["WriteFailed/NotWired", "Skipped/NotWired", "Skipped/NotWired"]);
        assert.strictEqual(trail.attempts(), 1, "only the first record reached the store");
        yield* TestClock.adjust(OBSERVE);
        yield* Fiber.joinAll(fibers);
      }).pipe(Effect.provide(sink.layer));
    }));

  it.effect("a hung half-open probe settles and reopens the breaker", () =>
    Effect.gen(function* () {
      const failureThreshold = 1;
      const trail = trailBy((_entry, call) =>
        call < failureThreshold ? AuditPortReply.Fail({ cause: "offline" }) : AuditPortReply.Never(),
      );
      const sink = sinkOver(trail.layer, { failureThreshold });

      yield* Effect.gen(function* () {
        const opened = yield* forkRecord(decisionRecord({ evaluationId: "opens" }));
        yield* TestClock.adjust("30 seconds"); // past resetTimeoutMs: the next record is the probe
        const probe = yield* forkRecord(decisionRecord({ evaluationId: "probe" }));
        yield* TestClock.adjust(PAST_DEADLINE);
        assert.deepStrictEqual(sink.outcomes(), ["WriteFailed/NotWired", "WriteFailed/NotWired"]);

        const later = yield* forkRecord(decisionRecord({ evaluationId: "inside-the-reset-window" }));
        yield* TestClock.adjust(PAST_DEADLINE);
        assert.deepStrictEqual(sink.outcomes().slice(2), ["Skipped/NotWired"]);
        assert.strictEqual(trail.attempts(), 2, "the reopened breaker attempted no further write");
        yield* TestClock.adjust(OBSERVE);
        yield* Fiber.joinAll([opened, probe, later]);
      }).pipe(Effect.provide(sink.layer));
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

  it.effect("a hung commit's cause is the staging error for its entry, carrying a TimeoutError", () =>
    Effect.gen(function* () {
      const trail = AuditTrailPortTest();
      const staging = AuditStagingPortTest({ commit: () => AuditPortReply.Never() });
      const sink = sinkOver(Layer.merge(trail.layer, staging.layer), { storeCallTimeout: "2 seconds" });

      yield* Effect.gen(function* () {
        const fiber = yield* forkRecord(decisionRecord());
        yield* TestClock.adjust("2 seconds");
        const [outcome] = sink.raw();
        assert.strictEqual(outcome?._tag, "Written");
        const staged = outcome?._tag === "Written" ? outcome.staging : undefined;
        assert.strictEqual(staged?._tag, "CommitFailed");
        const error = staged?._tag === "CommitFailed" ? Cause.squash(staged.cause) : undefined;
        assert.instanceOf(error, AuditStagingError);
        assert.strictEqual(error instanceof AuditStagingError ? error.entry : undefined, staging.stageCalls()[0]);
        const cause = error instanceof AuditStagingError ? error.cause : undefined;
        assert.isTrue(Cause.isTimeoutError(cause), "the deadline is the cause");
        assert.strictEqual(
          Cause.isTimeoutError(cause) ? cause.message : undefined,
          "audit store call did not settle within 2s",
        );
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
  it.effect("a caller interrupting a write before the deadline is not a store failure (BEH-QD-251)", () =>
    Effect.gen(function* () {
      const arrived = yield* Latch.make();
      const trail = trailBy((_entry, call) => (call === 0 ? AuditPortReply.Latch({ latch: arrived }) : undefined));
      const sink = sinkOver(trail.layer, { failureThreshold: 1 });

      yield* Effect.gen(function* () {
        const fiber = yield* forkRecord(decisionRecord({ evaluationId: "interrupted" }));
        yield* arrived.await;
        yield* TestClock.adjust("4 seconds"); // inside the 5 s deadline
        yield* Fiber.interrupt(fiber);
        yield* DecisionSink.use((s) => s.record(decisionRecord({ evaluationId: "next" })));
        assert.deepStrictEqual(sink.outcomes(), ["Written/NotWired"], "the breaker is still Closed");
        assert.strictEqual(trail.attempts(), 2);
      }).pipe(Effect.provide(sink.layer));
    }));

  it.effect("a caller interrupting a half-open probe releases the claim: a later record is the probe", () =>
    Effect.gen(function* () {
      const arrived = yield* Latch.make();
      const trail = trailBy((_entry, call) =>
        call === 0
          ? AuditPortReply.Fail({ cause: "offline" })
          : call === 1
            ? AuditPortReply.Latch({ latch: arrived })
            : undefined,
      );
      const sink = sinkOver(trail.layer, { failureThreshold: 1 });

      yield* Effect.gen(function* () {
        const record = (evaluationId: string) =>
          DecisionSink.use((s) => s.record(decisionRecord({ evaluationId })));
        yield* record("opens");
        yield* TestClock.adjust("30 seconds");
        const probe = yield* forkRecord(decisionRecord({ evaluationId: "probe" }));
        yield* arrived.await;
        yield* Fiber.interrupt(probe);
        yield* record("reopened");
        yield* TestClock.adjust("30 seconds");
        yield* record("second-probe");
        assert.deepStrictEqual(sink.outcomes(), ["WriteFailed/NotWired", "Skipped/NotWired", "Written/NotWired"]);
        assert.strictEqual(trail.attempts(), 3, "the interrupted probe and the second probe both reached the store");
      }).pipe(Effect.provide(sink.layer));
    }));

  it.effect("a write that interrupts itself is a failed attempt: WriteFailed, then Skipped", () =>
    Effect.gen(function* () {
      const trail = trailBy(() => AuditPortReply.Interrupt());
      const sink = sinkOver(trail.layer, { failureThreshold: 1 });

      yield* Effect.gen(function* () {
        yield* DecisionSink.use((s) => s.record(decisionRecord({ evaluationId: "self-interrupts" })));
        yield* DecisionSink.use((s) => s.record(decisionRecord({ evaluationId: "after" })));
        assert.deepStrictEqual(sink.outcomes(), ["WriteFailed/NotWired", "Skipped/NotWired"]);
        assert.strictEqual(trail.attempts(), 1);
      }).pipe(Effect.provide(sink.layer));
    }));

  it.effect("storeCallTimeout: Duration.infinity opts out: a hung write is still pending after an hour", () =>
    Effect.gen(function* () {
      const trail = trailBy(() => AuditPortReply.Never());
      const sink = sinkOver(trail.layer, { storeCallTimeout: Duration.infinity });

      yield* Effect.gen(function* () {
        const fiber = yield* forkRecord(decisionRecord());
        yield* TestClock.adjust(OBSERVE);
        const settled = yield* Fiber.join(fiber);
        assert.isTrue(Option.isNone(settled), "only the test's own one-hour bound ended it");
        assert.deepStrictEqual(sink.outcomes(), []);
        assert.strictEqual(trail.attempts(), 1);
      }).pipe(Effect.provide(sink.layer));
    }));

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

describe("a live probe is not abandoned at the reset timeout (ADR-QD-158)", () => {
  it.effect("a probe still running when the reset timeout passes settles, and its success closes the breaker", () =>
    Effect.gen(function* () {
      // The trail write itself is the slow probe: it is held from 5 s until the test lets it answer at 10 s, after the
      // reset timeout passed and before its own 11 s deadline, so the probe outlives the reset and its success closes the breaker.
      const started = yield* Latch.make();
      const release = yield* Latch.make();
      const trail = AuditTrailPortTest({
        write: (_entry, call) =>
          call === 0 ? AuditPortReply.Fail({ cause: "offline" }) : AuditPortReply.Held({ started, release }),
      });
      const staging = AuditStagingPortTest();
      const sink = sinkOver(Layer.merge(trail.layer, staging.layer), {
        failureThreshold: 1,
        resetTimeoutMs: 5000,
        storeCallTimeout: "6 seconds",
      });

      yield* Effect.gen(function* () {
        yield* DecisionSink.use((s) => s.record(decisionRecord({ evaluationId: "opens" })));
        yield* TestClock.adjust("5 seconds");
        const probe = yield* forkRecord(decisionRecord({ evaluationId: "probe" }));
        yield* started.await;
        yield* TestClock.adjust("5 seconds");
        yield* DecisionSink.use((s) => s.record(decisionRecord({ evaluationId: "while-the-probe-runs" })));
        yield* release.open;
        yield* Fiber.join(probe);
        yield* DecisionSink.use((s) => s.record(decisionRecord({ evaluationId: "after" })));
        assert.deepStrictEqual(
          sink.outcomes(),
          ["WriteFailed/Staged", "Skipped/Staged", "Written/Committed", "Written/Committed"],
          "the probe's success closed the breaker",
        );
        assert.strictEqual(trail.written().length, 2);
      }).pipe(Effect.provide(sink.layer));
    }));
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

describe("the probe's bound comes from the sink (ADR-QD-158)", () => {
  it.effect("with staging wired, a claimed window is kept for one deadline, the write's", () =>
    Effect.gen(function* () {
      // The window begins at 1 s and is kept one deadline past the reset, to 8 s. The probe's write cannot be interrupted, so
      // it outlives its 7 s deadline and still holds its claim; a window kept two deadlines would still be the probe's at 8 s,
      // so the probe's late failure would reopen the breaker at 8.5 s and 9 s would be refused.
      const probeStarted = yield* Latch.make();
      const release = yield* Latch.make();
      const trail = AuditTrailPortTest({
        write: (_entry, call) =>
          call === 0
            ? AuditPortReply.Fail({ cause: "offline" })
            : call === 1
              ? AuditPortReply.HeldUninterruptibly({ started: probeStarted, release })
              : undefined,
      });
      const staging = AuditStagingPortTest();
      const sink = sinkOver(Layer.merge(trail.layer, staging.layer), {
        failureThreshold: 1,
        resetTimeoutMs: 1000,
        storeCallTimeout: "6 seconds",
      });

      yield* Effect.gen(function* () {
        const record = (evaluationId: string) =>
          DecisionSink.use((s) => s.record(decisionRecord({ evaluationId })));
        yield* record("opens");
        yield* TestClock.adjust("1 second");
        const probe = yield* forkRecord(decisionRecord({ evaluationId: "probe" }));
        yield* probeStarted.await;
        yield* TestClock.adjust("7 seconds"); // 8 s: the probe's deadline has passed, its write still runs
        yield* record("at-one-deadline");
        yield* TestClock.adjust("500 millis"); // 8.5 s
        yield* release.open;
        yield* Fiber.join(probe); // the probe's failure is for a window already reopened, and moves nothing
        yield* TestClock.adjust("499 millis"); // 8.999 s
        yield* record("just-inside-the-reopened-reset");
        yield* TestClock.adjust("1 milli"); // 9 s
        yield* record("next-probe");
        assert.deepStrictEqual(sink.outcomes(), [
          "WriteFailed/Staged",
          "Skipped/Staged",
          "WriteFailed/Staged",
          "Skipped/Staged",
          "Written/Committed",
        ]);
      }).pipe(Effect.ensuring(release.open), Effect.provide(sink.layer));
    }));

  /**
   * The trail row's scene with the held, uninterruptible call on the staging store instead: call 0 of the scripted leg
   * fails and opens its breaker at 0 s, call 1 is the 1 s probe, held from its 7 s deadline until 8.5 s. A window kept two
   * deadlines would still be the probe's at 8 s, so its late failure would reopen the breaker at 8.5 s and 9 s would be
   * shed; kept one, the breaker reopened at 8 s and 9 s is the next probe, which commits.
   */
  const heldStagingProbe = (
    leg: (reply: (call: number) => AuditPortReply | undefined) => AuditStagingPortTestOptions,
    expected: ReadonlyArray<string>,
  ) =>
    Effect.gen(function* () {
      const probeStarted = yield* Latch.make();
      const release = yield* Latch.make();
      const reply = (call: number) =>
        call === 0
          ? AuditPortReply.Fail({ cause: "offline" })
          : call === 1
            ? AuditPortReply.HeldUninterruptibly({ started: probeStarted, release })
            : undefined;
      const staging = AuditStagingPortTest(leg(reply));
      const sink = sinkOver(Layer.merge(AuditTrailPortTest().layer, staging.layer), {
        failureThreshold: 1,
        resetTimeoutMs: 1000,
        storeCallTimeout: "6 seconds",
      });

      yield* Effect.gen(function* () {
        const record = (evaluationId: string) =>
          DecisionSink.use((s) => s.record(decisionRecord({ evaluationId })));
        yield* record("opens");
        yield* TestClock.adjust("1 second");
        const probe = yield* forkRecord(decisionRecord({ evaluationId: "probe" }));
        yield* probeStarted.await;
        yield* TestClock.adjust("7 seconds"); // 8 s: the probe's deadline has passed, its call still runs
        yield* record("at-one-deadline");
        yield* TestClock.adjust("500 millis"); // 8.5 s
        yield* release.open;
        yield* Fiber.join(probe); // the probe's failure is for a window already reopened, and moves nothing
        yield* TestClock.adjust("499 millis"); // 8.999 s
        yield* record("just-inside-the-reopened-reset");
        yield* TestClock.adjust("1 milli"); // 9 s
        yield* record("next-probe");
        assert.deepStrictEqual(sink.outcomes(), expected);
      }).pipe(Effect.ensuring(release.open), Effect.provide(sink.layer));
    });

  it.effect("a held stage probe's claimed window is kept for one deadline, the stage's", () =>
    heldStagingProbe(
      (reply) => ({ stage: (_entry, call) => reply(call) }),
      ["Written/StageFailed", "Written/StageShed", "Written/StageFailed", "Written/StageShed", "Written/Committed"],
    ));

  it.effect("a held commit probe's claimed window is kept for one deadline, the commit's", () =>
    heldStagingProbe(
      (reply) => ({ commit: (_handle, _entry, call) => reply(call) }),
      ["Written/CommitFailed", "Written/CommitShed", "Written/CommitFailed", "Written/CommitShed", "Written/Committed"],
    ));

  it.effect("with staging wired, a claimed window is not aged out before one deadline", () =>
    Effect.gen(function* () {
      // A window aged out before one deadline would have reopened at 7.999 s, so 9.499 s would be the next probe.
      const probeStarted = yield* Latch.make();
      const release = yield* Latch.make();
      const trail = AuditTrailPortTest({
        write: (_entry, call) =>
          call === 0
            ? AuditPortReply.Fail({ cause: "offline" })
            : call === 1
              ? AuditPortReply.HeldUninterruptibly({ started: probeStarted, release })
              : undefined,
      });
      const staging = AuditStagingPortTest();
      const sink = sinkOver(Layer.merge(trail.layer, staging.layer), {
        failureThreshold: 1,
        resetTimeoutMs: 1000,
        storeCallTimeout: "6 seconds",
      });

      yield* Effect.gen(function* () {
        const record = (evaluationId: string) =>
          DecisionSink.use((s) => s.record(decisionRecord({ evaluationId })));
        yield* record("opens");
        yield* TestClock.adjust("1 second");
        const probe = yield* forkRecord(decisionRecord({ evaluationId: "probe" }));
        yield* probeStarted.await;
        yield* TestClock.adjust("6999 millis"); // 7.999 s
        yield* record("inside-the-window");
        yield* TestClock.adjust("501 millis"); // 8.5 s
        yield* release.open;
        yield* Fiber.join(probe); // the probe's failure is its own window's, and reopens the breaker at 8.5 s
        yield* TestClock.adjust("999 millis"); // 9.499 s
        yield* record("just-inside-the-reopened-reset");
        yield* TestClock.adjust("1 milli"); // 9.5 s
        yield* record("next-probe");
        assert.deepStrictEqual(sink.outcomes(), [
          "WriteFailed/Staged",
          "Skipped/Staged",
          "WriteFailed/Staged",
          "Skipped/Staged",
          "Written/Committed",
        ]);
      }).pipe(Effect.ensuring(release.open), Effect.provide(sink.layer));
    }));

  it.effect("with no deadline, a hung probe's window is kept one more cooldown, and the next probe writes", () =>
    Effect.gen(function* () {
      const probeStarted = yield* Latch.make();
      const trail = trailBy((_entry, call) =>
        call === 0
          ? AuditPortReply.Fail({ cause: "offline" })
          : call === 1
            ? AuditPortReply.Latch({ latch: probeStarted })
            : undefined,
      );
      const sink = sinkOver(trail.layer, {
        failureThreshold: 1,
        resetTimeoutMs: 5000,
        storeCallTimeout: Duration.infinity,
      });

      yield* Effect.gen(function* () {
        const record = (evaluationId: string) =>
          DecisionSink.use((s) => s.record(decisionRecord({ evaluationId })));
        yield* record("opens");
        yield* TestClock.adjust("5 seconds");
        const probe = yield* forkRecord(decisionRecord({ evaluationId: "hung-probe" }));
        yield* probeStarted.await;
        yield* TestClock.adjust("9999 millis"); // 14.999 s
        yield* record("just-inside-the-window");
        yield* TestClock.adjust("1 milli"); // 15 s: the claimed window has aged out
        yield* record("at-the-limit");
        yield* TestClock.adjust("4999 millis"); // 19.999 s
        yield* record("just-inside-the-reopened-reset");
        yield* TestClock.adjust("1 milli"); // 20 s
        yield* record("next-probe");
        yield* Fiber.interrupt(probe);
        yield* record("after-the-hung-probe-is-gone");
        assert.deepStrictEqual(sink.outcomes(), [
          "WriteFailed/NotWired",
          "Skipped/NotWired",
          "Skipped/NotWired",
          "Skipped/NotWired",
          "Written/NotWired",
          "Written/NotWired",
        ]);
        assert.strictEqual(trail.attempts(), 4);
      }).pipe(Effect.provide(sink.layer));
    }));
});
