/**
 * The trace of one record: one value per record, built from the spans that served it, and the
 * sequence projection of that same value (ADR-QD-246, DVEXP-03, DVEXP-04).
 *
 * Every case runs a real evaluation under the port-call collector, so each number is one a span
 * carried; the delayed replies run under `TestClock`, so each is exact.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Deferred from "effect/Deferred";
import * as Duration from "effect/Duration";
import * as Effect from "effect/Effect";
import * as Fiber from "effect/Fiber";
import * as Layer from "effect/Layer";
import * as TestClock from "effect/testing/TestClock";
import * as FastCheck from "fast-check";
import {
  allOf,
  AttributeResolver,
  attributeResolverPort,
  AttributeResolverNone,
  currentSubjectLayer,
  CustomPredicateNone,
  decisionCacheLayer,
  DecisionHistoryUnknown,
  Decided,
  DecisionRecord,
  DecisionSink,
  evaluate,
  evaluationIdSequential,
  gte,
  hasAttribute,
  hasRelationship,
  makeSubject,
  ObligationRecord,
  Withheld,
  PortReply,
  portsLayer,
  RelationshipResolverNever,
  relationshipResolverPort,
  scriptedPort,
} from "@qadi/core";
import type { Policy } from "@qadi/core";
import { allow } from "../helpers.ts";
import { collectPortCalls, PortCallOutcome } from "../../src/model/PortCalls.ts";
import type { PortCall, PortCallLog, PortCallPort } from "../../src/model/PortCalls.ts";
import { TimelineDecision, TimelineOrphan } from "../../src/model/Timeline.ts";
import { SequenceMessage, sequenceOf, TraceView, traceView } from "../../src/model/TraceView.ts";
import type { TimedTrace, TraceCall } from "../../src/model/TraceView.ts";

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

const recordAt = (records: ReadonlyArray<DecisionRecord>, index: number): DecisionRecord => {
  const found = records[index];
  if (found === undefined) throw new Error(`no record at ${index} among ${records.length}`);
  return found;
};

/** The `Timed` member of a view, or a failure naming what was read instead. */
const timedOf = (view: TraceView): TimedTrace => {
  if (!TraceView.$is("Timed")(view)) throw new Error(`expected Timed, read ${view._tag}`);
  return view;
};

const turns = Effect.forEach(Array.from({ length: 20 }), () => Effect.yieldNow);

/** The attribute port answering after 20 ms and the relationship port failing after 5 ms. */
const delayedPorts = portsLayer({
  AttributeResolver: scriptedPort(attributeResolverPort, () =>
    PortReply.after(Duration.millis(20), PortReply.answer(5)),
  ).layer,
  RelationshipResolver: scriptedPort(relationshipResolverPort, () =>
    PortReply.after(Duration.millis(5), PortReply.fail("down")),
  ).layer,
  DecisionHistory: DecisionHistoryUnknown,
  CustomPredicate: CustomPredicateNone,
});

const plainPorts = portsLayer({
  AttributeResolver: AttributeResolverNone,
  RelationshipResolver: RelationshipResolverNever,
  DecisionHistory: DecisionHistoryUnknown,
  CustomPredicate: CustomPredicateNone,
});

const around = (records: Array<DecisionRecord>) =>
  Layer.mergeAll(currentSubjectLayer(alice), evaluationIdSequential("ev"), sinkInto(records));

/** A conjunction that reads the attribute port, then the relationship port. */
const twoReads: Policy = allOf([hasAttribute("tier", gte(3)), hasRelationship("owner")]);

/** Runs `twoReads` through both delayed ports and hands back the record and the collector's log. */
const runDelayed = Effect.gen(function* () {
  const records: Array<DecisionRecord> = [];
  const collector = collectPortCalls();
  const fiber = yield* Effect.forkChild(
    evaluate(twoReads, { resource: { id: "doc-1" } }).pipe(
      Effect.provide(Layer.mergeAll(delayedPorts, around(records), collector.layer)),
      Effect.exit,
    ),
  );
  yield* turns;
  yield* TestClock.adjust("20 millis");
  yield* turns;
  yield* TestClock.adjust("5 millis");
  yield* Fiber.join(fiber);
  return { record: recordAt(records, 0), log: yield* collector.snapshot };
});

describe("one evaluation end to end (DVEXP-03)", () => {
  /**
   * The attribute port answers after 20 ms and the relationship port fails after 5 ms, read in that
   * order by a conjunction, so the second call starts when the first one ends.
   */
  it.effect("two delayed ports read the exact offsets, durations and outcomes of their spans", () =>
    Effect.gen(function* () {
      const { record, log } = yield* runDelayed;
      const view = timedOf(traceView(timelineOf(record), log));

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

  it.effect("a call's fields are the port's own question, without who asked", () =>
    Effect.gen(function* () {
      const { record, log } = yield* runDelayed;
      const view = timedOf(traceView(timelineOf(record), log));

      assert.deepStrictEqual(view.calls[0]?.fields, { attribute: "tier" });
      assert.deepStrictEqual(view.calls[1]?.fields, { relation: "owner", resourceId: "doc-1" });
    }));
});

describe("the other states of a record's trace (DVEXP-03)", () => {
  it.effect("a withheld record keeps its verdict or its error's tag, and takes its time from the collector", () =>
    Effect.gen(function* () {
      const { record, log } = yield* runDelayed;
      const withheld = (kept: "Allow" | "Deny" | "AttributeResolveError") =>
        timedOf(
          traceView(timelineOf(new DecisionRecord({ ...record, outcome: new Withheld({ kept }) })), log),
        ).evaluate;

      assert.deepStrictEqual(withheld("Allow"), { durationMillis: 25, outcome: "Decided", cache: "none" });
      assert.deepStrictEqual(withheld("Deny"), { durationMillis: 25, outcome: "Decided", cache: "none" });
      assert.deepStrictEqual(withheld("AttributeResolveError"), {
        durationMillis: 25,
        outcome: "Failed",
        cache: "none",
      });
    }));

  it.effect("an evaluation the decision cache answered reads CacheHit with the cache word", () =>
    Effect.gen(function* () {
      const records: Array<DecisionRecord> = [];
      const collector = collectPortCalls();
      const policy = hasAttribute("tier", gte(3));
      yield* Effect.gen(function* () {
        yield* evaluate(policy);
        yield* evaluate(policy);
      }).pipe(
        Effect.provide(
          Layer.mergeAll(plainPorts, around(records), collector.layer, decisionCacheLayer()),
        ),
      );
      const log = yield* collector.snapshot;

      assert.deepStrictEqual(
        traceView(timelineOf(recordAt(records, 1)), log),
        TraceView.NotRetained({ reason: "CacheHit", cache: "hit" }),
      );
      assert.strictEqual(timedOf(traceView(timelineOf(recordAt(records, 0)), log)).evaluate.cache, "miss");
    }));

  it.effect("a waiter that shared an identical evaluation's answer reads Coalesced", () =>
    Effect.gen(function* () {
      const records: Array<DecisionRecord> = [];
      const collector = collectPortCalls();
      const gate = yield* Deferred.make<void>();
      const gated = Layer.succeed(AttributeResolver, {
        name: "gated",
        resolve: () => Deferred.await(gate).pipe(Effect.as(0)),
      });
      const policy = hasAttribute("second", gte(99));
      yield* Effect.gen(function* () {
        const first = yield* Effect.forkChild(evaluate(policy));
        const second = yield* Effect.forkChild(evaluate(policy));
        yield* turns;
        yield* Deferred.succeed(gate, undefined);
        yield* Fiber.join(first);
        yield* Fiber.join(second);
      }).pipe(
        Effect.provide(
          Layer.mergeAll(
            portsLayer({
              AttributeResolver: gated,
              RelationshipResolver: RelationshipResolverNever,
              DecisionHistory: DecisionHistoryUnknown,
              CustomPredicate: CustomPredicateNone,
            }),
            around(records),
            collector.layer,
            decisionCacheLayer(),
          ),
        ),
      );
      const log = yield* collector.snapshot;
      const waiter = records.find((record) => record.cache === "coalesced");
      if (waiter === undefined) throw new Error(`no coalesced record among ${records.length}`);

      assert.deepStrictEqual(
        traceView(timelineOf(waiter), log),
        TraceView.NotRetained({ reason: "Coalesced", cache: "coalesced" }),
      );
    }));

  it.effect("a record no collector saw reads NotCollected and still says what the cache did", () =>
    Effect.gen(function* () {
      const records: Array<DecisionRecord> = [];
      yield* evaluate(hasAttribute("tier", gte(3))).pipe(
        Effect.provide(Layer.mergeAll(plainPorts, around(records), decisionCacheLayer())),
      );
      const log = yield* collectPortCalls().snapshot;

      assert.deepStrictEqual(
        traceView(timelineOf(recordAt(records, 0)), log),
        TraceView.NotRetained({ reason: "NotCollected", cache: "miss" }),
      );
    }));

  it.effect("a record evaluated with no cache wired says no cache was consulted", () =>
    Effect.gen(function* () {
      const records: Array<DecisionRecord> = [];
      yield* evaluate(hasAttribute("tier", gte(3))).pipe(
        Effect.provide(Layer.mergeAll(plainPorts, around(records))),
      );

      assert.deepStrictEqual(
        traceView(timelineOf(recordAt(records, 0)), yield* collectPortCalls().snapshot),
        TraceView.NotRetained({ reason: "NotCollected", cache: "none" }),
      );
    }));

  it.effect("an evaluation that asked no port is Timed with no calls, not NotRetained", () =>
    Effect.gen(function* () {
      const records: Array<DecisionRecord> = [];
      const collector = collectPortCalls();
      yield* evaluate(allOf([])).pipe(
        Effect.provide(Layer.mergeAll(plainPorts, around(records), collector.layer)),
      );
      const view = timedOf(traceView(timelineOf(recordAt(records, 0)), yield* collector.snapshot));

      assert.deepStrictEqual(view.calls, []);
      assert.strictEqual(view.evaluate.outcome, "Decided");
    }));

  it.effect("an obligation outcome with no evaluation is NoEvaluation", () =>
    Effect.sync(() => {
      const orphan = new TimelineOrphan({
        evaluationId: "ev-1",
        environment: "server",
        at: 4,
        obligations: new ObligationRecord({
          evaluationId: "ev-1",
          at: 4,
          outcome: "Refused",
          obligationIds: ["audit"],
        }),
      });

      assert.deepStrictEqual(
        traceView(orphan, { calls: [], dropped: 0, capacity: 200 }),
        TraceView.NoEvaluation(),
      );
    }));

  it.effect("a call still in flight has neither a duration nor an outcome, and sequenceOf ends it with InFlight", () =>
    Effect.gen(function* () {
      const records: Array<DecisionRecord> = [];
      const collector = collectPortCalls();
      const fiber = yield* Effect.forkChild(
        evaluate(hasAttribute("tier", gte(3))).pipe(
          Effect.provide(Layer.mergeAll(delayedPorts, around(records), collector.layer)),
        ),
      );
      yield* turns;
      const midway = yield* collector.snapshot;
      yield* TestClock.adjust("20 millis");
      yield* Fiber.join(fiber);

      // The record arrives when the evaluation ends; the log is the one taken while the call ran.
      const view = timedOf(traceView(timelineOf(recordAt(records, 0)), midway));
      const [call] = view.calls;
      assert.strictEqual(view.calls.length, 1);
      assert.strictEqual(call?.offsetMillis, 0);
      assert.isUndefined(call?.durationMillis);
      assert.isUndefined(call?.outcome);
      assert.deepStrictEqual(sequenceOf(view), {
        lanes: ["evaluate", "AttributeResolver"],
        messages: [
          SequenceMessage.Call({ port: "AttributeResolver", atMillis: 0 }),
          SequenceMessage.InFlight({ port: "AttributeResolver" }),
        ],
      });
    }));
});

describe("the sequence projection (DVEXP-04)", () => {
  it.effect("the two delayed calls become a call and a return each, in time order", () =>
    Effect.gen(function* () {
      const { record, log } = yield* runDelayed;
      const sequence = sequenceOf(timedOf(traceView(timelineOf(record), log)));

      assert.deepStrictEqual(sequence.lanes, ["evaluate", "AttributeResolver", "RelationshipResolver"]);
      assert.deepStrictEqual(sequence.messages, [
        SequenceMessage.Call({ port: "AttributeResolver", atMillis: 0 }),
        SequenceMessage.Return({
          port: "AttributeResolver",
          atMillis: 20,
          durationMillis: 20,
          outcome: PortCallOutcome.Answered(),
        }),
        SequenceMessage.Call({ port: "RelationshipResolver", atMillis: 20 }),
        SequenceMessage.Return({
          port: "RelationshipResolver",
          atMillis: 25,
          durationMillis: 5,
          outcome: PortCallOutcome.Failed({ kind: "Error" }),
        }),
      ]);
    }));

  const timed = (calls: ReadonlyArray<TraceCall>): TimedTrace => ({
    _tag: "Timed",
    environment: "page",
    evaluate: { durationMillis: undefined, outcome: "Decided", cache: "none" },
    calls,
  });

  it("a call that returns the instant it was made keeps its call before its return", () => {
    const answered = PortCallOutcome.Answered();
    const { messages } = sequenceOf(
      timed([
        { port: "AttributeResolver", offsetMillis: 3, durationMillis: 0, outcome: answered, fields: {} },
      ]),
    );

    assert.strictEqual(messages.map((message) => message._tag).join(" then "), "Call then Return");
  });

  it("overlapping calls interleave by time, and a call in flight comes last", () => {
    const answered = PortCallOutcome.Answered();
    const { lanes, messages } = sequenceOf(
      timed([
        { port: "AttributeResolver", offsetMillis: 0, durationMillis: 20, outcome: answered, fields: {} },
        { port: "CustomPredicate", offsetMillis: 5, fields: {} },
        { port: "RelationshipResolver", offsetMillis: 5, durationMillis: 10, outcome: answered, fields: {} },
      ]),
    );

    assert.deepStrictEqual(lanes, ["evaluate", "AttributeResolver", "CustomPredicate", "RelationshipResolver"]);
    assert.deepStrictEqual(
      messages.map((message) => [message._tag, message.port, "atMillis" in message ? message.atMillis : undefined]),
      [
        ["Call", "AttributeResolver", 0],
        ["Call", "CustomPredicate", 5],
        ["Call", "RelationshipResolver", 5],
        ["Return", "RelationshipResolver", 15],
        ["Return", "AttributeResolver", 20],
        ["InFlight", "CustomPredicate", undefined],
      ],
    );
  });

  const ports: ReadonlyArray<PortCallPort> = [
    "AttributeResolver",
    "DecisionHistory",
    "RelationshipResolver",
    "CustomPredicate",
    "SignatureHistory",
  ];

  const outcomes = FastCheck.oneof(
    FastCheck.constant(PortCallOutcome.Answered()),
    FastCheck.constantFrom("Error", "Defect", "Interrupted").map((kind) => PortCallOutcome.Failed({ kind })),
  );

  const calls = FastCheck.array(
    FastCheck.record({
      port: FastCheck.constantFrom(...ports),
      offsetMillis: FastCheck.nat(1000),
      ended: FastCheck.option(FastCheck.record({ durationMillis: FastCheck.nat(1000), outcome: outcomes }), {
        nil: undefined,
      }),
    }),
    { maxLength: 12 },
  ).map((rows): ReadonlyArray<TraceCall> =>
    rows
      .map(({ port, offsetMillis, ended }): TraceCall => ({ port, offsetMillis, fields: {}, ...ended }))
      .sort((a, b) => a.offsetMillis - b.offsetMillis),
  );

  const ascending = (numbers: ReadonlyArray<number>): ReadonlyArray<number> =>
    [...numbers].sort((a, b) => a - b);

  it("the numbers the sequence carries are exactly the numbers the waterfall's value carries", () => {
    FastCheck.assert(
      FastCheck.property(calls, (generated) => {
        const view = timed(generated);
        const { messages } = sequenceOf(view);
        const ended = generated.flatMap((call) =>
          call.durationMillis === undefined ? [] : [{ ...call, durationMillis: call.durationMillis }],
        );

        const starts = messages.flatMap((message) => (message._tag === "Call" ? [message.atMillis] : []));
        const returns = messages.flatMap((message) => (message._tag === "Return" ? [message] : []));
        assert.deepStrictEqual(ascending(starts), ascending(generated.map((call) => call.offsetMillis)));
        assert.deepStrictEqual(
          ascending(returns.map((message) => message.durationMillis)),
          ascending(ended.map((call) => call.durationMillis)),
        );
        assert.deepStrictEqual(
          ascending(returns.map((message) => message.atMillis)),
          ascending(ended.map((call) => call.offsetMillis + call.durationMillis)),
        );
        assert.strictEqual(
          messages.filter((message) => message._tag === "InFlight").length,
          generated.length - ended.length,
        );
        assert.strictEqual(messages.length, generated.length + generated.length);
      }),
    );
  });

  it("messages never run backwards in time, and every call in flight is last", () => {
    FastCheck.assert(
      FastCheck.property(calls, (generated) => {
        const { messages } = sequenceOf(timed(generated));
        const times = messages.flatMap((message) => (message._tag === "InFlight" ? [] : [message.atMillis]));
        assert.deepStrictEqual(times, ascending(times));
        const firstInFlight = messages.findIndex((message) => message._tag === "InFlight");
        assert.isTrue(
          firstInFlight === -1 || messages.slice(firstInFlight).every((message) => message._tag === "InFlight"),
        );
      }),
    );
  });
});

describe("a trace built from calls written by hand (DVEXP-03, DVEXP-04)", () => {
  const handRecord = new DecisionRecord({
    evaluationId: "ev-hand",
    at: 100,
    subjectId: alice.id,
    policy: hasAttribute("tier", gte(3)),
    spanId: "span-1",
    outcome: new Withheld({ kept: "Allow" }),
  });

  const attributeCall = (
    over: Pick<PortCall, "spanId" | "at"> & Partial<Pick<PortCall, "durationMillis" | "outcome" | "attempts">>,
  ): PortCall => ({
    _tag: "AttributeResolver",
    span: "qadi.attribute",
    traceId: "trace-1",
    parentSpanId: "span-1",
    interpreter: "evaluate",
    subjectId: alice.id,
    attribute: "tier",
    resolved: true,
    durationMillis: undefined,
    ...over,
  });

  /** A log vouches for an evaluation only when it holds the row of the record's own span. */
  const vouching = [{ spanId: "span-1", at: 100 }];

  const handLog = (evaluations: PortCallLog["evaluations"]): PortCallLog => ({
    calls: [
      attributeCall({ spanId: "c1", at: 103, durationMillis: 2, outcome: PortCallOutcome.Answered(), attempts: 3 }),
      attributeCall({ spanId: "c2", at: 104 }),
      attributeCall({ spanId: "c3", at: 105, durationMillis: 1 }),
    ],
    dropped: 0,
    capacity: 200,
    evaluations,
  });

  const viewOf = (evaluations: PortCallLog["evaluations"] = vouching): TimedTrace =>
    timedOf(traceView(timelineOf(handRecord), handLog(evaluations)));

  it("a call's offset is its start minus the record's own start", () => {
    assert.deepStrictEqual(viewOf().calls.map((call) => call.offsetMillis), [3, 4, 5]);
  });

  it("a call whose span clock reads before the record's starts at zero, since no call precedes its evaluation", () => {
    const early = { ...handLog(vouching), calls: [attributeCall({ spanId: "c1", at: 99 })] };
    const view = timedOf(traceView(timelineOf(handRecord), early));
    assert.deepStrictEqual(view.calls.map((call) => call.offsetMillis), [0]);
  });

  it("a finished call carries its duration, outcome and attempts, and a call in flight carries none of the three", () => {
    const [finished, inFlight, partial] = viewOf().calls;
    assert.deepStrictEqual(finished?.durationMillis, 2);
    assert.deepStrictEqual(finished?.outcome, PortCallOutcome.Answered());
    assert.strictEqual(finished?.attempts, 3);
    for (const key of ["durationMillis", "outcome", "attempts"]) {
      assert.notProperty(inFlight ?? {}, key);
    }
    // A duration without an outcome has not returned: it is in flight in the waterfall as in the sequence.
    assert.notProperty(partial ?? {}, "durationMillis");
    assert.notProperty(partial ?? {}, "outcome");
    assert.notProperty(partial ?? {}, "attempts");
  });

  it("a decided record keeps its own duration, whatever the collector's row of its span says", () => {
    const decided = new DecisionRecord({
      ...handRecord,
      outcome: new Decided({ decision: allow({ durationMillis: 25 }) }),
    });

    const view = timedOf(traceView(timelineOf(decided), handLog([{ spanId: "span-1", at: 100, durationMillis: 99 }])));

    assert.strictEqual(view.evaluate.durationMillis, 25);
  });

  it("a call with an outcome and no duration is in flight too, in the waterfall and in the sequence", () => {
    const log: PortCallLog = {
      calls: [attributeCall({ spanId: "c4", at: 106, outcome: PortCallOutcome.Answered() })],
      dropped: 0,
      capacity: 200,
      evaluations: vouching,
    };
    const timed = timedOf(traceView(timelineOf(handRecord), log));

    assert.notProperty(timed.calls[0] ?? {}, "durationMillis");
    assert.notProperty(timed.calls[0] ?? {}, "outcome");
    assert.deepStrictEqual(sequenceOf(timed).messages, [
      SequenceMessage.Call({ port: "AttributeResolver", atMillis: 6 }),
      SequenceMessage.InFlight({ port: "AttributeResolver" }),
    ]);
  });

  it("a call's fields are the port's own question, never who asked or which interpreter", () => {
    assert.deepStrictEqual(viewOf().calls[0]?.fields, { attribute: "tier" });
  });

  it("an evaluation the record does not time takes its duration from the row of its own span", () => {
    const rows = [
      { spanId: "other", at: 1, durationMillis: 99 },
      { spanId: "span-1", at: 100, durationMillis: 7 },
    ];
    assert.strictEqual(viewOf(rows).evaluate.durationMillis, 7);
    assert.isUndefined(viewOf([{ spanId: "other", at: 1, durationMillis: 99 }, ...vouching]).evaluate.durationMillis);
    assert.isUndefined(viewOf().evaluate.durationMillis);
  });

  it("a call with a duration and no outcome has not returned: the sequence ends it with InFlight", () => {
    assert.deepStrictEqual(sequenceOf(viewOf()).messages, [
      SequenceMessage.Call({ port: "AttributeResolver", atMillis: 3 }),
      SequenceMessage.Call({ port: "AttributeResolver", atMillis: 4 }),
      SequenceMessage.Return({
        port: "AttributeResolver",
        atMillis: 5,
        durationMillis: 2,
        outcome: PortCallOutcome.Answered(),
      }),
      SequenceMessage.Call({ port: "AttributeResolver", atMillis: 5 }),
      SequenceMessage.InFlight({ port: "AttributeResolver" }),
      SequenceMessage.InFlight({ port: "AttributeResolver" }),
    ]);
  });
});
