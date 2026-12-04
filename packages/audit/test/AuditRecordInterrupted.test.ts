/**
 * A caller's interruption of `record` reports the record once, as the store call it stopped
 * (BEH-QD-901, UF-1): one `qadi_audit_writes_total` count, its staging series, one log line naming
 * the `evaluationId`, and the `onOutcome` hook, and nothing on any breaker.
 *
 * Phase 106's security audit found an interrupted record reported nothing at all, against
 * BEH-QD-251's "every record record() receives MUST be counted exactly once".
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Fiber from "effect/Fiber";
import * as Latch from "effect/Latch";
import * as Layer from "effect/Layer";
import * as Metric from "effect/Metric";
import { DecisionSink } from "@qadi/core";
import { collectingLogger, isolatedMetrics } from "@qadi/testing";
import { AuditDecisionSinkLive } from "../src/AuditDecisionSinkLive.ts";
import { AuditPortReply } from "../src/AuditPortReply.ts";
import { AuditStagingPortTest } from "../src/AuditStagingPortTest.ts";
import type { AuditStagingPortTestOptions } from "../src/AuditStagingPortTest.ts";
import { AuditTrailPortTest } from "../src/AuditTrailPortTest.ts";
import type { AuditWriteOutcome } from "../src/AuditWriteOutcome.ts";
import { durabilityOf } from "../src/AuditWriteOutcome.ts";
import { LOST_COUNTERS, STAGING_COUNTERS, WRITES_COUNTERS } from "../src/AuditWriteReport.ts";
import { decisionRecord } from "./helpers.ts";

type Leg = "stage" | "write" | "commit";

/** Holds `leg`'s call open until the test interrupts the record, then reads what the sink reported. */
const interruptDuring = (leg: Leg, stagingWired: boolean) =>
  Effect.gen(function* () {
    const arrived = yield* Latch.make();
    const held = AuditPortReply.Latch({ latch: arrived });
    const outcomes: Array<AuditWriteOutcome> = [];
    const trail = AuditTrailPortTest({ write: () => (leg === "write" ? held : undefined) });
    const stagingOptions: AuditStagingPortTestOptions = {
      stage: () => (leg === "stage" ? held : undefined),
      commit: () => (leg === "commit" ? held : undefined),
    };
    const staging = AuditStagingPortTest(stagingOptions);
    const { lines, layer: logger } = collectingLogger();
    const sink = Layer.provide(
      AuditDecisionSinkLive({ onOutcome: (outcome) => void outcomes.push(outcome) }),
      Layer.mergeAll(trail.layer, stagingWired ? staging.layer : Layer.empty),
    );
    return yield* isolatedMetrics(
      Effect.gen(function* () {
        const fiber = yield* Effect.forkChild(
          DecisionSink.use((s) => s.record(decisionRecord({ evaluationId: "interrupted" }))),
        );
        yield* arrived.await;
        yield* Fiber.interrupt(fiber);
        const count = (series: Metric.Counter<number>) => Effect.map(Metric.value(series), (v) => v.count);
        const writes = {
          interrupted: yield* count(WRITES_COUNTERS.interrupted),
          written: yield* count(WRITES_COUNTERS.written),
          write_failed: yield* count(WRITES_COUNTERS.write_failed),
          skipped_open: yield* count(WRITES_COUNTERS.skipped_open),
          encode_failed: yield* count(WRITES_COUNTERS.encode_failed),
        };
        const staged = {
          staged: yield* count(STAGING_COUNTERS.staged),
          stage_interrupted: yield* count(STAGING_COUNTERS.stage_interrupted),
          commit_interrupted: yield* count(STAGING_COUNTERS.commit_interrupted),
        };
        const lost = yield* count(LOST_COUNTERS.write_failed.not_wired);
        return { outcomes, writes, staged, lost, lines: lines.map((l) => ({ level: l.level, message: l.message, annotations: l.annotations })) };
      }).pipe(Effect.provide(Layer.merge(sink, logger))),
    );
  });

const durabilityOfFirst = (outcomes: ReadonlyArray<AuditWriteOutcome>): string => {
  const first = outcomes[0];
  return first === undefined ? "none" : durabilityOf(first);
};

const pathOf = (outcome: AuditWriteOutcome | undefined): string =>
  outcome === undefined ? "none" : "staging" in outcome ? `${outcome._tag}.${outcome.staging._tag}` : outcome._tag;

describe("a caller interrupting record reports the record once (BEH-QD-901)", () => {
  it.effect("interrupted while staging: Interrupted.StageUnanswered, durability unknown, counted, warned", () =>
    Effect.gen(function* () {
      const seen = yield* interruptDuring("stage", true);
      assert.deepStrictEqual(seen.outcomes.map(pathOf), ["Interrupted.StageUnanswered"]);
      assert.strictEqual(durabilityOfFirst(seen.outcomes), "Unknown");
      assert.deepStrictEqual(seen.writes, { interrupted: 1, written: 0, write_failed: 0, skipped_open: 0, encode_failed: 0 });
      assert.deepStrictEqual(seen.staged, { staged: 0, stage_interrupted: 1, commit_interrupted: 0 });
      assert.strictEqual(seen.lines.length, 1);
      assert.strictEqual(seen.lines[0]?.annotations["evaluationId"], "interrupted");
    }));

  it.effect("interrupted while writing a staged entry: Interrupted.Staged, held by staging", () =>
    Effect.gen(function* () {
      const seen = yield* interruptDuring("write", true);
      assert.deepStrictEqual(seen.outcomes.map(pathOf), ["Interrupted.Staged"]);
      assert.strictEqual(durabilityOfFirst(seen.outcomes), "StagingOnly");
      assert.deepStrictEqual(seen.writes, { interrupted: 1, written: 0, write_failed: 0, skipped_open: 0, encode_failed: 0 });
      assert.deepStrictEqual(seen.staged, { staged: 1, stage_interrupted: 0, commit_interrupted: 0 });
      assert.strictEqual(seen.lines.length, 1);
      assert.strictEqual(seen.lines[0]?.annotations["evaluationId"], "interrupted");
    }));

  it.effect("interrupted while writing with no staging: Interrupted.NotWired, not counted lost", () =>
    Effect.gen(function* () {
      const seen = yield* interruptDuring("write", false);
      assert.deepStrictEqual(seen.outcomes.map(pathOf), ["Interrupted.NotWired"]);
      assert.strictEqual(durabilityOfFirst(seen.outcomes), "Unknown");
      assert.strictEqual(seen.writes.interrupted, 1);
      assert.strictEqual(seen.lost, 0);
      assert.strictEqual(seen.lines.length, 1);
    }));

  it.effect("interrupted while committing: Written.CommitInterrupted, durable in the trail", () =>
    Effect.gen(function* () {
      const seen = yield* interruptDuring("commit", true);
      assert.deepStrictEqual(seen.outcomes.map(pathOf), ["Written.CommitInterrupted"]);
      assert.strictEqual(durabilityOfFirst(seen.outcomes), "Trail");
      assert.deepStrictEqual(seen.writes, { interrupted: 0, written: 1, write_failed: 0, skipped_open: 0, encode_failed: 0 });
      assert.deepStrictEqual(seen.staged, { staged: 1, stage_interrupted: 0, commit_interrupted: 1 });
      assert.strictEqual(seen.lines.length, 1);
      assert.strictEqual(seen.lines[0]?.level, "Warn");
    }));
});
