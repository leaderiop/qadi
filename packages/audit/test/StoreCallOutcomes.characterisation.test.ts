/**
 * Pins what each audit store call answers, seen from the sink: for `write`, `stage` and `commit`,
 * the outcome of a refused call, a call past its deadline, a store failure, a defect, a self
 * interruption, a success and a caller's interruption, and the bound of a half-open probe.
 *
 * It drives `AuditDecisionSinkLive` only, through the scripted trail and staging doubles, so it runs
 * unchanged whichever module guards the calls. Every row is a literal table of what the sink
 * answered (`outcomes`), how many times each breaker opened (`opened`) and how many calls each store
 * received (`calls`), and the tables are never edited: only the adapter below (the helpers) may
 * change. Every row runs under `isolatedMetrics`, so the three transitions metrics read only that row.
 * The one owner-approved edit: a caller's interruption, which once reported nothing, now reports the
 * record as the call it stopped (UF-1, BEH-QD-901, CCR-QD-523), so those rows gained that outcome.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Duration from "effect/Duration";
import * as Effect from "effect/Effect";
import * as Fiber from "effect/Fiber";
import * as Latch from "effect/Latch";
import * as Layer from "effect/Layer";
import * as Metric from "effect/Metric";
import * as TestClock from "effect/testing/TestClock";
import { DecisionSink } from "@qadi/core";
import type { SinkRecord } from "@qadi/core";
import { isolatedMetrics } from "@qadi/testing";
import { AuditDecisionSinkLive } from "../src/AuditDecisionSinkLive.ts";
import type { AuditDecisionSinkOptions } from "../src/AuditDecisionSinkLive.ts";
import { AuditPortReply } from "../src/AuditPortReply.ts";
import { AuditStagingPortTest } from "../src/AuditStagingPortTest.ts";
import type { AuditStagingPortTestOptions } from "../src/AuditStagingPortTest.ts";
import { AuditTrailPortTest } from "../src/AuditTrailPortTest.ts";
import type { AuditTrailPortTestOptions } from "../src/AuditTrailPortTest.ts";
import type { AuditWriteOutcome } from "../src/AuditWriteOutcome.ts";
import {
  commitBreakerTransitionsTotal,
  stageBreakerTransitionsTotal,
  trailBreakerTransitionsTotal,
} from "../src/CircuitBreaker.ts";
import { decisionRecord } from "./helpers.ts";

/** Long enough that only a hang reaches it: the bound a test observes a record through. */
const OBSERVE = "1 hour";

/** The options of every matrix row: one failure opens a breaker, and it stays open for the whole row. */
const MATRIX_OPTIONS: Omit<AuditDecisionSinkOptions, "onOutcome"> = {
  failureThreshold: 1,
  resetTimeoutMs: 60_000,
  storeCallTimeout: "2 seconds",
};

/** The options of the held-probe rows: a 1 s reset and a 6 s deadline. */
const HELD_OPTIONS: Omit<AuditDecisionSinkOptions, "onOutcome"> = {
  failureThreshold: 1,
  resetTimeoutMs: 1000,
  storeCallTimeout: "6 seconds",
};

/** The options of the no-deadline rows: a 5 s reset and no limit on a call. */
const NO_DEADLINE_OPTIONS: Omit<AuditDecisionSinkOptions, "onOutcome"> = {
  failureThreshold: 1,
  resetTimeoutMs: 5000,
  storeCallTimeout: Duration.infinity,
};

/** An outcome and its staging in one comparable string, e.g. "Written/Committed". */
const describeOutcome = (outcome: AuditWriteOutcome): string =>
  "staging" in outcome ? `${outcome._tag}/${outcome.staging._tag}` : outcome._tag;

/** Forks `record` bounded by {@link OBSERVE}, so the test can advance the clock past it. */
const forkRecord = (sinkRecord: SinkRecord) =>
  DecisionSink.use((sink) => Effect.forkChild(Effect.timeoutOption(sink.record(sinkRecord), OBSERVE)));

const record = (evaluationId: string) => DecisionSink.use((sink) => sink.record(decisionRecord({ evaluationId })));

/** What the scripted leg answers: its call 0 gets `reply`, every later call is ok. */
const firstCall =
  (reply: AuditPortReply) =>
  (call: number): AuditPortReply | undefined =>
    call === 0 ? reply : undefined;

/** The scripts of the two doubles; the leg a row scripts is the only one set. */
interface Legs {
  readonly trail?: AuditTrailPortTestOptions;
  readonly staging?: AuditStagingPortTestOptions;
}

const onWrite = (reply: (call: number) => AuditPortReply | undefined): Legs => ({
  trail: { write: (_entry, call) => reply(call) },
});
const onStage = (reply: (call: number) => AuditPortReply | undefined): Legs => ({
  staging: { stage: (_entry, call) => reply(call) },
});
const onCommit = (reply: (call: number) => AuditPortReply | undefined): Legs => ({
  staging: { commit: (_handle, _entry, call) => reply(call) },
});

const opened = (breaker: typeof trailBreakerTransitionsTotal) =>
  Effect.map(Metric.value(breaker), (frequency) => frequency.occurrences.get("Open") ?? 0);

/**
 * Runs `body` against a sink over the scripted doubles and reads back what the sink answered, how
 * many times each breaker opened, and how many calls each store received.
 */
const sceneOf = (
  legs: Legs,
  body: Effect.Effect<unknown, never, DecisionSink>,
  options: Omit<AuditDecisionSinkOptions, "onOutcome"> = MATRIX_OPTIONS,
  stagingWired = true,
) => {
  const trail = AuditTrailPortTest(legs.trail);
  const staging = AuditStagingPortTest(legs.staging);
  const raw: Array<AuditWriteOutcome> = [];
  const ports = stagingWired ? Layer.merge(trail.layer, staging.layer) : trail.layer;
  const sink = Layer.provide(AuditDecisionSinkLive({ ...options, onOutcome: (outcome) => raw.push(outcome) }), ports);
  return isolatedMetrics(
    Effect.gen(function* () {
      yield* body;
      return {
        outcomes: raw.map(describeOutcome),
        opened: {
          trail: yield* opened(trailBreakerTransitionsTotal),
          stage: yield* opened(stageBreakerTransitionsTotal),
          commit: yield* opened(commitBreakerTransitionsTotal),
        },
        calls: {
          stage: staging.stageCalls().length,
          write: trail.calls().length,
          commit: staging.commitCalls().length,
        },
      };
    }).pipe(Effect.provide(sink)),
  );
};

/** Records one record per id, one after the other. */
const sequentially = (ids: ReadonlyArray<string>) => Effect.forEach(ids, (id) => record(id), { discard: true });

/** The first record's call never settles: it is forked, the clock passes the 2 s deadline, then one more record. */
const hungThenNext = Effect.gen(function* () {
  const hung = yield* forkRecord(decisionRecord({ evaluationId: "hung" }));
  yield* TestClock.adjust("3 seconds");
  yield* Fiber.join(hung);
  yield* record("next");
});

/** The caller interrupts the first record inside the 2 s deadline, once its call has started, then one more record. */
const callerInterrupts = (arrived: Latch.Latch) =>
  Effect.gen(function* () {
    const fiber = yield* forkRecord(decisionRecord({ evaluationId: "interrupted" }));
    yield* arrived.await;
    yield* TestClock.adjust("1 second");
    yield* Fiber.interrupt(fiber);
    yield* record("next");
  });

describe("what the sink answers for a trail write", () => {
  it.effect("a write refused by its open breaker is shed, and only the trail breaker opened", () =>
    Effect.gen(function* () {
      const seen = yield* sceneOf(
        onWrite(firstCall(AuditPortReply.Fail({ cause: "offline" }))),
        sequentially(["first", "second", "third", "fourth"]),
      );
      assert.deepStrictEqual(seen, {
        outcomes: ["WriteFailed/Staged", "Skipped/Staged", "Skipped/Staged", "Skipped/Staged"],
        opened: { trail: 1, stage: 0, commit: 0 },
        calls: { stage: 4, write: 1, commit: 0 },
      });
    }));

  it.effect("a write past its deadline is a failed attempt, and only the trail breaker opened", () =>
    Effect.gen(function* () {
      const seen = yield* sceneOf(onWrite(firstCall(AuditPortReply.Never())), hungThenNext);
      assert.deepStrictEqual(seen, {
        outcomes: ["WriteFailed/Staged", "Skipped/Staged"],
        opened: { trail: 1, stage: 0, commit: 0 },
        calls: { stage: 2, write: 1, commit: 0 },
      });
    }));

  it.effect("a write the store fails is a failed attempt, and only the trail breaker opened", () =>
    Effect.gen(function* () {
      const seen = yield* sceneOf(
        onWrite(firstCall(AuditPortReply.Fail({ cause: "offline" }))),
        sequentially(["first", "second"]),
      );
      assert.deepStrictEqual(seen, {
        outcomes: ["WriteFailed/Staged", "Skipped/Staged"],
        opened: { trail: 1, stage: 0, commit: 0 },
        calls: { stage: 2, write: 1, commit: 0 },
      });
    }));

  it.effect("a write that defects is a failed attempt, and only the trail breaker opened", () =>
    Effect.gen(function* () {
      const seen = yield* sceneOf(
        onWrite(firstCall(AuditPortReply.Die({ defect: "boom" }))),
        sequentially(["first", "second"]),
      );
      assert.deepStrictEqual(seen, {
        outcomes: ["WriteFailed/Staged", "Skipped/Staged"],
        opened: { trail: 1, stage: 0, commit: 0 },
        calls: { stage: 2, write: 1, commit: 0 },
      });
    }));

  it.effect("a write that interrupts itself is a failed attempt, and only the trail breaker opened", () =>
    Effect.gen(function* () {
      const seen = yield* sceneOf(onWrite(firstCall(AuditPortReply.Interrupt())), sequentially(["first", "second"]));
      assert.deepStrictEqual(seen, {
        outcomes: ["WriteFailed/Staged", "Skipped/Staged"],
        opened: { trail: 1, stage: 0, commit: 0 },
        calls: { stage: 2, write: 1, commit: 0 },
      });
    }));

  it.effect("a write that succeeds counts nothing on any breaker", () =>
    Effect.gen(function* () {
      const seen = yield* sceneOf(onWrite(firstCall(AuditPortReply.Ok())), sequentially(["only"]));
      assert.deepStrictEqual(seen, {
        outcomes: ["Written/Committed"],
        opened: { trail: 0, stage: 0, commit: 0 },
        calls: { stage: 1, write: 1, commit: 1 },
      });
    }));

  it.effect("a caller interrupting a write before its deadline counts nothing on a breaker, is reported, and the next record is admitted", () =>
    Effect.gen(function* () {
      const arrived = yield* Latch.make();
      const seen = yield* sceneOf(
        onWrite(firstCall(AuditPortReply.Latch({ latch: arrived }))),
        callerInterrupts(arrived),
      );
      assert.deepStrictEqual(seen, {
        outcomes: ["Interrupted/Staged", "Written/Committed"],
        opened: { trail: 0, stage: 0, commit: 0 },
        calls: { stage: 2, write: 2, commit: 1 },
      });
    }));
});

describe("what the sink answers for a staging stage", () => {
  it.effect("a stage refused by its open breaker is shed, and only the stage breaker opened", () =>
    Effect.gen(function* () {
      const seen = yield* sceneOf(
        onStage(firstCall(AuditPortReply.Fail({ cause: "offline" }))),
        sequentially(["first", "second", "third", "fourth"]),
      );
      assert.deepStrictEqual(seen, {
        outcomes: ["Written/StageFailed", "Written/StageShed", "Written/StageShed", "Written/StageShed"],
        opened: { trail: 0, stage: 1, commit: 0 },
        calls: { stage: 1, write: 4, commit: 0 },
      });
    }));

  it.effect("a stage past its deadline is a failed attempt, and only the stage breaker opened", () =>
    Effect.gen(function* () {
      const seen = yield* sceneOf(onStage(firstCall(AuditPortReply.Never())), hungThenNext);
      assert.deepStrictEqual(seen, {
        outcomes: ["Written/StageFailed", "Written/StageShed"],
        opened: { trail: 0, stage: 1, commit: 0 },
        calls: { stage: 1, write: 2, commit: 0 },
      });
    }));

  it.effect("a stage the store fails is a failed attempt, and only the stage breaker opened", () =>
    Effect.gen(function* () {
      const seen = yield* sceneOf(
        onStage(firstCall(AuditPortReply.Fail({ cause: "offline" }))),
        sequentially(["first", "second"]),
      );
      assert.deepStrictEqual(seen, {
        outcomes: ["Written/StageFailed", "Written/StageShed"],
        opened: { trail: 0, stage: 1, commit: 0 },
        calls: { stage: 1, write: 2, commit: 0 },
      });
    }));

  it.effect("a stage that defects is a failed attempt, and only the stage breaker opened", () =>
    Effect.gen(function* () {
      const seen = yield* sceneOf(
        onStage(firstCall(AuditPortReply.Die({ defect: "boom" }))),
        sequentially(["first", "second"]),
      );
      assert.deepStrictEqual(seen, {
        outcomes: ["Written/StageFailed", "Written/StageShed"],
        opened: { trail: 0, stage: 1, commit: 0 },
        calls: { stage: 1, write: 2, commit: 0 },
      });
    }));

  it.effect("a stage that interrupts itself is a failed attempt, and only the stage breaker opened", () =>
    Effect.gen(function* () {
      const seen = yield* sceneOf(onStage(firstCall(AuditPortReply.Interrupt())), sequentially(["first", "second"]));
      assert.deepStrictEqual(seen, {
        outcomes: ["Written/StageFailed", "Written/StageShed"],
        opened: { trail: 0, stage: 1, commit: 0 },
        calls: { stage: 1, write: 2, commit: 0 },
      });
    }));

  it.effect("a stage that succeeds counts nothing on any breaker", () =>
    Effect.gen(function* () {
      const seen = yield* sceneOf(onStage(firstCall(AuditPortReply.Ok())), sequentially(["only"]));
      assert.deepStrictEqual(seen, {
        outcomes: ["Written/Committed"],
        opened: { trail: 0, stage: 0, commit: 0 },
        calls: { stage: 1, write: 1, commit: 1 },
      });
    }));

  it.effect("a caller interrupting a stage before its deadline counts nothing on a breaker, is reported, and the next record is admitted", () =>
    Effect.gen(function* () {
      const arrived = yield* Latch.make();
      const seen = yield* sceneOf(
        onStage(firstCall(AuditPortReply.Latch({ latch: arrived }))),
        callerInterrupts(arrived),
      );
      assert.deepStrictEqual(seen, {
        outcomes: ["Interrupted/StageUnanswered", "Written/Committed"],
        opened: { trail: 0, stage: 0, commit: 0 },
        calls: { stage: 2, write: 1, commit: 1 },
      });
    }));
});

describe("what the sink answers for a staging commit", () => {
  it.effect("a commit refused by its open breaker is shed, and only the commit breaker opened", () =>
    Effect.gen(function* () {
      const seen = yield* sceneOf(
        onCommit(firstCall(AuditPortReply.Fail({ cause: "offline" }))),
        sequentially(["first", "second", "third", "fourth"]),
      );
      assert.deepStrictEqual(seen, {
        outcomes: ["Written/CommitFailed", "Written/CommitShed", "Written/CommitShed", "Written/CommitShed"],
        opened: { trail: 0, stage: 0, commit: 1 },
        calls: { stage: 4, write: 4, commit: 1 },
      });
    }));

  it.effect("a commit past its deadline is a failed attempt, and only the commit breaker opened", () =>
    Effect.gen(function* () {
      const seen = yield* sceneOf(onCommit(firstCall(AuditPortReply.Never())), hungThenNext);
      assert.deepStrictEqual(seen, {
        outcomes: ["Written/CommitFailed", "Written/CommitShed"],
        opened: { trail: 0, stage: 0, commit: 1 },
        calls: { stage: 2, write: 2, commit: 1 },
      });
    }));

  it.effect("a commit the store fails is a failed attempt, and only the commit breaker opened", () =>
    Effect.gen(function* () {
      const seen = yield* sceneOf(
        onCommit(firstCall(AuditPortReply.Fail({ cause: "offline" }))),
        sequentially(["first", "second"]),
      );
      assert.deepStrictEqual(seen, {
        outcomes: ["Written/CommitFailed", "Written/CommitShed"],
        opened: { trail: 0, stage: 0, commit: 1 },
        calls: { stage: 2, write: 2, commit: 1 },
      });
    }));

  it.effect("a commit that defects is a failed attempt, and only the commit breaker opened", () =>
    Effect.gen(function* () {
      const seen = yield* sceneOf(
        onCommit(firstCall(AuditPortReply.Die({ defect: "boom" }))),
        sequentially(["first", "second"]),
      );
      assert.deepStrictEqual(seen, {
        outcomes: ["Written/CommitFailed", "Written/CommitShed"],
        opened: { trail: 0, stage: 0, commit: 1 },
        calls: { stage: 2, write: 2, commit: 1 },
      });
    }));

  it.effect("a commit that interrupts itself is a failed attempt, and only the commit breaker opened", () =>
    Effect.gen(function* () {
      const seen = yield* sceneOf(onCommit(firstCall(AuditPortReply.Interrupt())), sequentially(["first", "second"]));
      assert.deepStrictEqual(seen, {
        outcomes: ["Written/CommitFailed", "Written/CommitShed"],
        opened: { trail: 0, stage: 0, commit: 1 },
        calls: { stage: 2, write: 2, commit: 1 },
      });
    }));

  it.effect("a commit that succeeds counts nothing on any breaker", () =>
    Effect.gen(function* () {
      const seen = yield* sceneOf(onCommit(firstCall(AuditPortReply.Ok())), sequentially(["only"]));
      assert.deepStrictEqual(seen, {
        outcomes: ["Written/Committed"],
        opened: { trail: 0, stage: 0, commit: 0 },
        calls: { stage: 1, write: 1, commit: 1 },
      });
    }));

  it.effect("a caller interrupting a commit before its deadline counts nothing on a breaker, is reported, and the next record is admitted", () =>
    Effect.gen(function* () {
      const arrived = yield* Latch.make();
      const seen = yield* sceneOf(
        onCommit(firstCall(AuditPortReply.Latch({ latch: arrived }))),
        callerInterrupts(arrived),
      );
      assert.deepStrictEqual(seen, {
        outcomes: ["Written/CommitInterrupted", "Written/Committed"],
        opened: { trail: 0, stage: 0, commit: 0 },
        calls: { stage: 2, write: 2, commit: 2 },
      });
    }));
});

describe("the bound of a half-open probe, per store call", () => {
  /**
   * The leg's call 0 fails and opens its breaker at 0 s, call 1 is the probe at 1 s, held and uninterruptible from its
   * 7 s deadline until the test releases it at 8.5 s. The three steps are the clock's moves between the records.
   */
  const heldProbe = (
    onLeg: (reply: (call: number) => AuditPortReply | undefined) => Legs,
    steps: readonly [Duration.Input, Duration.Input, Duration.Input],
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
      return yield* sceneOf(
        onLeg(reply),
        Effect.gen(function* () {
          yield* record("opens");
          yield* TestClock.adjust("1 second");
          const probe = yield* forkRecord(decisionRecord({ evaluationId: "probe" }));
          yield* probeStarted.await;
          yield* TestClock.adjust(steps[0]);
          yield* record("inside-the-window");
          yield* TestClock.adjust(steps[1]);
          yield* release.open;
          yield* Fiber.join(probe);
          yield* TestClock.adjust(steps[2]);
          yield* record("just-inside-the-reopened-reset");
          yield* TestClock.adjust("1 milli");
          yield* record("next-probe");
        }).pipe(Effect.ensuring(release.open)),
        HELD_OPTIONS,
      );
    });

  /** A window kept to 8 s: the probe's late failure at 8.5 s is for a window already reopened, and moves nothing. */
  const KEPT_ONE_DEADLINE = ["7 seconds", "500 millis", "499 millis"] as const;

  /** A window not aged out at 7.999 s: the probe's failure at 8.5 s reopens the breaker, so 9.499 s is still inside it. */
  const NOT_AGED_OUT = ["6999 millis", "501 millis", "999 millis"] as const;

  it.effect("a claimed window of the write breaker is kept for one deadline", () =>
    Effect.gen(function* () {
      const seen = yield* heldProbe(onWrite, KEPT_ONE_DEADLINE);
      assert.deepStrictEqual(seen.outcomes, [
        "WriteFailed/Staged",
        "Skipped/Staged",
        "WriteFailed/Staged",
        "Skipped/Staged",
        "Written/Committed",
      ]);
    }));

  it.effect("a claimed window of the stage breaker is kept for one deadline", () =>
    Effect.gen(function* () {
      const seen = yield* heldProbe(onStage, KEPT_ONE_DEADLINE);
      assert.deepStrictEqual(seen.outcomes, [
        "Written/StageFailed",
        "Written/StageShed",
        "Written/StageFailed",
        "Written/StageShed",
        "Written/Committed",
      ]);
    }));

  it.effect("a claimed window of the commit breaker is kept for one deadline", () =>
    Effect.gen(function* () {
      const seen = yield* heldProbe(onCommit, KEPT_ONE_DEADLINE);
      assert.deepStrictEqual(seen.outcomes, [
        "Written/CommitFailed",
        "Written/CommitShed",
        "Written/CommitFailed",
        "Written/CommitShed",
        "Written/Committed",
      ]);
    }));

  it.effect("a claimed window of the write breaker is not aged out before one deadline", () =>
    Effect.gen(function* () {
      const seen = yield* heldProbe(onWrite, NOT_AGED_OUT);
      assert.deepStrictEqual(seen.outcomes, [
        "WriteFailed/Staged",
        "Skipped/Staged",
        "WriteFailed/Staged",
        "Skipped/Staged",
        "Written/Committed",
      ]);
    }));

  it.effect("a claimed window of the stage breaker is not aged out before one deadline", () =>
    Effect.gen(function* () {
      const seen = yield* heldProbe(onStage, NOT_AGED_OUT);
      assert.deepStrictEqual(seen.outcomes, [
        "Written/StageFailed",
        "Written/StageShed",
        "Written/StageFailed",
        "Written/StageShed",
        "Written/Committed",
      ]);
    }));

  it.effect("a claimed window of the commit breaker is not aged out before one deadline", () =>
    Effect.gen(function* () {
      const seen = yield* heldProbe(onCommit, NOT_AGED_OUT);
      assert.deepStrictEqual(seen.outcomes, [
        "Written/CommitFailed",
        "Written/CommitShed",
        "Written/CommitFailed",
        "Written/CommitShed",
        "Written/Committed",
      ]);
    }));

  /**
   * With no deadline the leg's call 1 is a probe that never settles: its window is kept one more reset (5 s to 15 s),
   * the breaker reopens at 15 s, and the next probe at 20 s is the leg's third call.
   */
  const hungProbeWithNoDeadline = (
    onLeg: (reply: (call: number) => AuditPortReply | undefined) => Legs,
    stagingWired: boolean,
  ) =>
    Effect.gen(function* () {
      const probeStarted = yield* Latch.make();
      const reply = (call: number) =>
        call === 0
          ? AuditPortReply.Fail({ cause: "offline" })
          : call === 1
            ? AuditPortReply.Latch({ latch: probeStarted })
            : undefined;
      return yield* sceneOf(
        onLeg(reply),
        Effect.gen(function* () {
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
        }),
        NO_DEADLINE_OPTIONS,
        stagingWired,
      );
    });

  it.effect("with no deadline, a hung write probe's window is kept one more cooldown, and the next probe writes", () =>
    Effect.gen(function* () {
      const seen = yield* hungProbeWithNoDeadline(onWrite, false);
      assert.deepStrictEqual(seen.outcomes, [
        "WriteFailed/NotWired",
        "Skipped/NotWired",
        "Skipped/NotWired",
        "Skipped/NotWired",
        "Written/NotWired",
        "Interrupted/NotWired",
        "Written/NotWired",
      ]);
      assert.strictEqual(seen.calls.write, 4);
    }));

  it.effect("with no deadline, a hung stage probe's window is kept one more cooldown, and the next probe stages", () =>
    Effect.gen(function* () {
      const seen = yield* hungProbeWithNoDeadline(onStage, true);
      assert.deepStrictEqual(seen.outcomes, [
        "Written/StageFailed",
        "Written/StageShed",
        "Written/StageShed",
        "Written/StageShed",
        "Written/Committed",
        "Interrupted/StageUnanswered",
        "Written/Committed",
      ]);
      assert.strictEqual(seen.calls.stage, 4);
    }));

  it.effect("with no deadline, a hung commit probe's window is kept one more cooldown, and the next probe commits", () =>
    Effect.gen(function* () {
      const seen = yield* hungProbeWithNoDeadline(onCommit, true);
      assert.deepStrictEqual(seen.outcomes, [
        "Written/CommitFailed",
        "Written/CommitShed",
        "Written/CommitShed",
        "Written/CommitShed",
        "Written/Committed",
        "Written/CommitInterrupted",
        "Written/Committed",
      ]);
      assert.strictEqual(seen.calls.commit, 4);
    }));
});
