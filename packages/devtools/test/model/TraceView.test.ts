/**
 * The trace of one record: one value per record, built from the spans that served it (ADR-QD-246,
 * DVEXP-03, DVEXP-04).
 *
 * Every case runs a real evaluation under the port-call collector, so each number is one a span
 * carried; the delayed replies run under `TestClock`, so each is exact.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Duration from "effect/Duration";
import * as Effect from "effect/Effect";
import * as Fiber from "effect/Fiber";
import * as Layer from "effect/Layer";
import * as TestClock from "effect/testing/TestClock";
import {
  allOf,
  attributeResolverPort,
  AttributeResolverNone,
  currentSubjectLayer,
  DecisionHistoryUnknown,
  CustomPredicateNone,
  DecisionRecord,
  DecisionSink,
  evaluate,
  evaluationIdSequential,
  gte,
  hasAttribute,
  hasRelationship,
  makeSubject,
  PortReply,
  portsLayer,
  relationshipResolverPort,
  scriptedPort,
} from "@qadi/core";
import type { Policy } from "@qadi/core";
import { collectPortCalls } from "../../src/model/PortCalls.ts";
import { TimelineDecision } from "../../src/model/Timeline.ts";
import { TraceView, traceView } from "../../src/model/TraceView.ts";

const alice = makeSubject({ id: "alice", roles: [], permissions: [], attributes: {} });

/** A sink that keeps each decision record it is handed. */
const sinkInto = (records: Array<DecisionRecord>) =>
  Layer.succeed(DecisionSink, {
    record: (record) =>
      Effect.sync(() => {
        if (record instanceof DecisionRecord) records.push(record);
      }),
  });

const timelineOf = (record: DecisionRecord): TimelineDecision =>
  new TimelineDecision({
    evaluationId: record.evaluationId,
    environment: "page",
    at: record.at,
    decision: record,
    obligations: undefined,
  });

/** The `Timed` member of a view, or a failure naming what was read instead. */
const timedOf = (view: TraceView): Extract<TraceView, { readonly _tag: "Timed" }> => {
  if (!TraceView.$is("Timed")(view)) throw new Error(`expected Timed, read ${view._tag}`);
  return view;
};

describe("one evaluation end to end (DVEXP-03)", () => {
  /**
   * The attribute port answers after 20 ms and the relationship port fails after 5 ms, read in that
   * order by a conjunction, so the second call starts when the first one ends.
   */
  it.effect("two delayed ports read the exact offsets, durations and outcomes of their spans", () =>
    Effect.gen(function* () {
      const records: Array<DecisionRecord> = [];
      const collector = collectPortCalls();
      const policy: Policy = allOf([hasAttribute("tier", gte(3)), hasRelationship("owner")]);
      const ports = portsLayer({
        AttributeResolver: scriptedPort(
          attributeResolverPort,
          () => PortReply.after(Duration.millis(20), PortReply.answer(5)),
        ).layer,
        RelationshipResolver: scriptedPort(
          relationshipResolverPort,
          () => PortReply.after(Duration.millis(5), PortReply.fail("down")),
        ).layer,
        DecisionHistory: DecisionHistoryUnknown,
        CustomPredicate: CustomPredicateNone,
      });
      const fiber = yield* Effect.forkChild(
        evaluate(policy, { resource: { id: "doc-1" } }).pipe(
          Effect.provide(
            Layer.mergeAll(
              ports,
              currentSubjectLayer(alice),
              evaluationIdSequential("ev"),
              collector.layer,
              sinkInto(records),
            ),
          ),
          Effect.exit,
        ),
      );
      yield* Effect.forEach(Array.from({ length: 20 }), () => Effect.yieldNow);
      yield* TestClock.adjust("20 millis");
      yield* Effect.forEach(Array.from({ length: 20 }), () => Effect.yieldNow);
      yield* TestClock.adjust("5 millis");
      yield* Fiber.join(fiber);

      const record = records[0];
      if (record === undefined) throw new Error("the sink saw no record");
      const view = timedOf(traceView(timelineOf(record), yield* collector.snapshot));

      assert.strictEqual(view.environment, "page");
      assert.deepStrictEqual(
        view.calls.map((call) => [call.port, call.offsetMillis, call.durationMillis]),
        [
          ["AttributeResolver", 0, 20],
          ["RelationshipResolver", 20, 5],
        ],
      );
      assert.strictEqual(view.calls[0]?.offsetMillis, 0);
      assert.strictEqual(view.calls[1]?.offsetMillis, 20);
      assert.strictEqual(view.calls[0]?.durationMillis, 20);
      assert.strictEqual(view.calls[1]?.durationMillis, 5);
      assert.strictEqual(view.calls[0]?.outcome?._tag, "Answered");
      const second = view.calls[1]?.outcome;
      assert.strictEqual(second?._tag === "Failed" ? second.kind : second?._tag, "Error");
      // The relationship port failing is no verdict: the record is a failure, and its duration is
      // the collector's evaluation row's.
      assert.strictEqual(view.evaluate.outcome, "Failed");
      assert.strictEqual(view.evaluate.durationMillis, 25);
      assert.strictEqual(view.evaluate.cache, "none");
    }));
});
