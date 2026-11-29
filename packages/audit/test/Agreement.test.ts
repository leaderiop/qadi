/**
 * The one genuine differential property this package has (ticket #10's
 * resolution): staging-present and staging-absent configurations of the same
 * `AuditDecisionSinkLive` pipeline, driven by the same sequence of
 * `SinkRecord`s and the same scripted write outcomes, must produce identical
 * *committed* `AuditEntry` sequences. Staging must be provably non-observable
 * in the happy path — only additive to recoverability, per ticket #5.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Metric from "effect/Metric";
import * as FastCheck from "fast-check";
import { DecisionSink } from "@qadi/core";
import { collectingLogger, isolatedMetrics } from "@qadi/testing";
import { AuditDecisionSinkLive } from "../src/AuditDecisionSinkLive.ts";
import { AuditPortReply } from "../src/AuditPortReply.ts";
import { AuditTrailPortTest } from "../src/AuditTrailPortTest.ts";
import { AuditStagingPortTest } from "../src/AuditStagingPortTest.ts";
import { durabilityOf } from "../src/AuditWriteOutcome.ts";
import type { AuditWriteOutcome } from "../src/AuditWriteOutcome.ts";
import { LOST_COUNTERS, WRITES_COUNTERS } from "../src/AuditWriteReport.ts";
import type { InvalidAuditSinkOption } from "../src/InvalidAuditSinkOption.ts";
import { decisionRecord, obligationRecord } from "./helpers.ts";
import type { SinkRecord } from "@qadi/core";

const records: FastCheck.Arbitrary<SinkRecord> = FastCheck.oneof(
  FastCheck.tuple(FastCheck.string({ minLength: 1, maxLength: 8 }), FastCheck.integer({ min: 0, max: 10_000 })).map(
    ([evaluationId, at]) => decisionRecord({ evaluationId, at }),
  ),
  FastCheck.tuple(FastCheck.string({ minLength: 1, maxLength: 8 }), FastCheck.integer({ min: 0, max: 10_000 })).map(
    ([evaluationId, at]) => obligationRecord({ evaluationId, at }),
  ),
);

const runPipeline = (
  sequence: ReadonlyArray<SinkRecord>,
  wireStaging: boolean,
): Effect.Effect<ReadonlyArray<{ readonly evaluationId: string; readonly _tag: string }>, InvalidAuditSinkOption> =>
  Effect.gen(function* () {
    const { layer: trail, written } = AuditTrailPortTest();
    const staging = AuditStagingPortTest();

    const program = Effect.gen(function* () {
      const sink = yield* DecisionSink;
      for (const record of sequence) yield* sink.record(record);
    }).pipe(Effect.provide(Layer.provideMerge(AuditDecisionSinkLive(), trail)));

    yield* (wireStaging ? program.pipe(Effect.provide(staging.layer)) : program);
    return written().map((entry) => ({
      evaluationId: entry.record.evaluationId,
      _tag: entry.record._tag,
    }));
  });

describe("PROPERTY: staging is non-observable in the happy path", () => {
  it.effect("the same sequence of evaluations produces the same committed rows, staged or not", () =>
    Effect.gen(function* () {
      const sequences = FastCheck.sample(FastCheck.array(records, { minLength: 0, maxLength: 12 }), {
        numRuns: 30,
        seed: 4096,
      });

      for (const sequence of sequences) {
        const withoutStaging = yield* runPipeline(sequence, false);
        const withStaging = yield* runPipeline(sequence, true);
        assert.deepStrictEqual(
          withStaging,
          withoutStaging,
          JSON.stringify({ sequence: sequence.map((r) => r._tag) }),
        );
      }
    }));
});

type Reply = "ok" | "fail";

interface Step {
  readonly id: number;
  readonly stage: Reply;
  readonly write: Reply;
  readonly commit: Reply;
}

interface Run {
  readonly wired: boolean;
  readonly failureThreshold: 1 | 2;
  readonly steps: ReadonlyArray<Step>;
}

const reply: FastCheck.Arbitrary<Reply> = FastCheck.constantFrom("ok", "fail");

const runs: FastCheck.Arbitrary<Run> = FastCheck.record({
  wired: FastCheck.boolean(),
  failureThreshold: FastCheck.constantFrom(1, 2),
  steps: FastCheck.array(
    FastCheck.record({ id: FastCheck.integer({ min: 0, max: 4 }), stage: reply, write: reply, commit: reply }),
    { minLength: 0, maxLength: 12 },
  ),
});

const answer = (r: Reply | undefined): AuditPortReply | undefined =>
  r === "fail" ? AuditPortReply.Fail({ cause: "property" }) : undefined;

const sum = (counts: ReadonlyArray<number>): number => counts.reduce((total, n) => total + n, 0);

/** Sends one run's records through the real sink and returns everything the host could observe. */
const observe = (run: Run) =>
  Effect.gen(function* () {
    const outcomes: Array<AuditWriteOutcome> = [];
    // The first step carrying an id supplies the replies every record of that id gets.
    const replies = new Map<string, Step>();
    for (const step of run.steps) if (!replies.has(`r${step.id}`)) replies.set(`r${step.id}`, step);
    const repliesOf = (evaluationId: string) => replies.get(evaluationId);

    const trail = AuditTrailPortTest({ write: (entry) => answer(repliesOf(entry.record.evaluationId)?.write) });
    const staging = AuditStagingPortTest({
      stage: (entry) => answer(repliesOf(entry.record.evaluationId)?.stage),
      commit: (_handle, entry) => answer(repliesOf(entry.record.evaluationId)?.commit),
    });
    const { lines, layer: logger } = collectingLogger();
    const sinkLayer = Layer.provideMerge(
      AuditDecisionSinkLive({ failureThreshold: run.failureThreshold, onOutcome: (o) => void outcomes.push(o) }),
      Layer.mergeAll(trail.layer, run.wired ? staging.layer : Layer.empty, logger),
    );
    const counts = yield* isolatedMetrics(
      Effect.gen(function* () {
        const sink = yield* DecisionSink;
        for (const step of run.steps) yield* sink.record(decisionRecord({ evaluationId: `r${step.id}` }));
        const count = (series: Metric.Counter<number>) => Effect.map(Metric.value(series), (v) => v.count);
        return {
          writes: sum(yield* Effect.forEach(Object.values(WRITES_COUNTERS), count)),
          lost: sum(
            yield* Effect.forEach(
              [...Object.values(LOST_COUNTERS.write_failed), ...Object.values(LOST_COUNTERS.skipped_open)],
              count,
            ),
          ),
        };
      }).pipe(Effect.provide(sinkLayer)),
    );
    return { outcomes, counts, written: trail.written(), lines };
  });

const idOf = (outcome: AuditWriteOutcome): string =>
  outcome._tag === "Refused" ? outcome.refusal.evaluationId : outcome.entry.record.evaluationId;

describe("PROPERTY: a record is never silently dropped (ADR-QD-219)", () => {
  it.effect("every record is reported once with its entry, and is in the trail or counted and warned as lost", () =>
    Effect.gen(function* () {
      const sampled = FastCheck.sample(runs, { numRuns: 40, seed: 2026 });
      assert.strictEqual(sampled.length, 40);

      for (const run of sampled) {
        const shape = JSON.stringify(run);
        const { outcomes, counts, written, lines } = yield* observe(run);
        const ids = run.steps.map((step) => `r${step.id}`);

        // One call of the hook per record, in order, carrying that record's entry.
        assert.deepStrictEqual(outcomes.map(idOf), ids, shape);
        // The writes total moved once per record.
        assert.strictEqual(counts.writes, run.steps.length, shape);
        // The trail holds exactly the records reported as written.
        assert.deepStrictEqual(
          written.map((entry) => entry.record.evaluationId),
          outcomes.filter((o) => o._tag === "Written").map(idOf),
          shape,
        );
        // The lost total is the lost outcomes, and each has a warning naming its record.
        const lost = outcomes.filter((o) => durabilityOf(o) === "Lost");
        assert.strictEqual(counts.lost, lost.length, shape);
        assert.deepStrictEqual(
          lines
            .filter((l) => l.level === "Warn" && String(l.message).startsWith("audit entry dropped"))
            .map((l) => l.annotations["evaluationId"]),
          lost.map(idOf),
          shape,
        );
      }
    }));

  it.effect("a sequence of zero records reports nothing", () =>
    Effect.gen(function* () {
      const { outcomes, counts, written, lines } = yield* observe({ wired: true, failureThreshold: 1, steps: [] });
      assert.deepStrictEqual([outcomes.length, counts.writes, counts.lost, written.length, lines.length], [0, 0, 0, 0, 0]);
    }));
});
