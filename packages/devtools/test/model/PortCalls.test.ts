/**
 * JOB 2 ledger — E2.1 … E2.6.
 *
 * Every row here comes out of a **real evaluation**. The whole claim of this
 * module is that the spans the evaluator emits carry enough to answer "was my
 * store asked, and about what" — and a hand-built span would prove only that the
 * decoder agrees with whatever this file assumed the evaluator writes.
 *
 * The load-bearing case is the first: a collector that shadowed the host's
 * tracer would silently turn off an application's tracing for as long as the
 * dock was mounted, and nothing else in the suite would notice.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Cause from "effect/Cause";
import * as Deferred from "effect/Deferred";
import * as Duration from "effect/Duration";
import * as Effect from "effect/Effect";
import * as Fiber from "effect/Fiber";
import * as Layer from "effect/Layer";
import * as Schedule from "effect/Schedule";
import * as Tracer from "effect/Tracer";
import * as TestClock from "effect/testing/TestClock";
import {
  anyOf,
  AttributeResolver,
  AttributeResolverNone,
  currentSubjectLayer,
  CustomPredicate,
  DEFAULT_LOG_CAPACITY,
  decisionCacheLayer,
  DecisionRecord,
  DecisionSink,
  customPredicateFromRecord,
  CustomPredicateNone,
  decisionHistoryFromEvents,
  DecisionHistory,
  DecisionHistoryUnknown,
  evaluate,
  evaluationIdSequential,
  gte,
  hasActed,
  hasAttribute,
  hasCustom,
  hasRelationship,
  hasRole,
  hasSignature,
  SignatureHistory,
  signatureHistoryFromSignatures,
  attributeResolverRetrying,
  makeSubject,
  RelationshipResolver,
  RelationshipResolverNever,
  relationshipResolverFromEdges,
  toPredicate,
  scriptedPort,
  PortReply,
  attributeResolverPort,
  portsLayer,
} from "@qadi/core";
import type { Policy } from "@qadi/core";
import { collectingTracer } from "@qadi/testing";
import {
  DEFAULT_PORT_CALL_CAPACITY,
  RecordCalls,
  callsOf,
  collectPortCalls,
} from "../../src/model/PortCalls.ts";
import type { ActedCall, AttributeCall, CustomPredicateCall, PortCall, RelationshipCall } from "../../src/model/PortCalls.ts";

const alice = makeSubject({ id: "alice", roles: ["editor"], permissions: [], attributes: {} });

interface Overrides {
  readonly attributes?: Layer.Layer<AttributeResolver>;
  readonly relationships?: Layer.Layer<RelationshipResolver>;
  readonly history?: Layer.Layer<DecisionHistory>;
  readonly customPredicate?: Layer.Layer<CustomPredicate>;
  readonly signatures?: Layer.Layer<SignatureHistory>;
}

const services = (overrides?: Overrides) =>
  Layer.mergeAll(
    portsLayer({
      AttributeResolver: overrides?.attributes ?? AttributeResolverNone,
      RelationshipResolver: overrides?.relationships ?? RelationshipResolverNever,
      DecisionHistory: overrides?.history ?? DecisionHistoryUnknown,
      CustomPredicate: overrides?.customPredicate ?? CustomPredicateNone,
      ...(overrides?.signatures === undefined ? {} : { SignatureHistory: overrides.signatures }),
    }),
    currentSubjectLayer(alice),
    evaluationIdSequential("ev"),
  );

const resolverOf = (record: Readonly<Record<string, unknown>>) =>
  Layer.succeed(AttributeResolver, {
    name: "record",
    resolve: (_subjectId: string, attribute: string) => Effect.succeed(record[attribute]),
  });

/** Runs one evaluation under a collector and hands back what it recorded. */
const watch = (
  policy: Policy,
  options?: {
    readonly resource?: Record<string, unknown>;
    readonly layers?: Overrides;
    readonly capacity?: number;
  },
) =>
  Effect.gen(function* () {
    const collector = collectPortCalls(
      options?.capacity === undefined ? undefined : { capacity: options.capacity },
    );

    yield* Effect.result(
      evaluate(policy, options?.resource === undefined ? {} : { resource: options.resource }).pipe(
        Effect.provide(Layer.mergeAll(services(options?.layers), collector.layer)),
      ),
    );

    return yield* collector.snapshot;
  });

const only = <A extends PortCall["_tag"]>(
  calls: ReadonlyArray<PortCall>,
  tag: A,
): Extract<PortCall, { _tag: A }> => {
  const found = calls.filter((call): call is Extract<PortCall, { _tag: A }> => call._tag === tag);
  const first = found[0];
  if (first === undefined) throw new Error(`no ${tag} call among ${calls.length}`);
  return first;
};

describe("the collector wraps rather than replaces", () => {
  /**
   * E2.1's other half, and the one that would be a defect: a host that wired
   * its own tracer keeps it. Asserted by wiring one *outside* the collector and
   * checking it still saw every span, port and otherwise.
   */
  it.effect("the host's tracer still sees every span", () =>
    Effect.gen(function* () {
      const hostSaw: Array<Tracer.Span> = [];
      const collector = collectPortCalls();

      yield* evaluate(hasAttribute("tier", gte(3))).pipe(
        // The collector is inside, so it is the tracer the evaluation sees —
        // and it must hand every span on to the one outside it.
        Effect.provide(
          Layer.mergeAll(
            services({ attributes: resolverOf({ tier: 5 }) }),
            Layer.provideMerge(collector.layer, collectingTracer(hostSaw)),
          ),
        ),
      );

      const hostSawNames = hostSaw.map((span) => span.name);
      assert.include(hostSawNames, "qadi.evaluate");
      assert.include(hostSawNames, "qadi.attribute");
      assert.strictEqual((yield* collector.snapshot).calls.length, 1);
    }));
});

describe("what a row says", () => {
  it.effect("an attribute call names the attribute and whether a value came back", () =>
    Effect.gen(function* () {
      const log = yield* watch(hasAttribute("tier", gte(3)), {
        layers: { attributes: resolverOf({ tier: 5 }) },
      });

      const call: AttributeCall = only(log.calls, "AttributeResolver");
      assert.strictEqual(call.span, "qadi.attribute");
      assert.strictEqual(call.attribute, "tier");
      assert.strictEqual(call.subjectId, "alice");
      assert.strictEqual(call.resolved, true);
      // The value itself is never on the row — INV-QD-044.
      assert.notProperty(call, "value");
    }));

  it.effect("an attribute the resolver did not have says so", () =>
    Effect.gen(function* () {
      const log = yield* watch(hasAttribute("tier", gte(3)), {
        layers: { attributes: resolverOf({}) },
      });

      assert.strictEqual(only(log.calls, "AttributeResolver").resolved, false);
    }));

  it.effect("a history call names the event, the scope and the answer", () =>
    Effect.gen(function* () {
      const log = yield* watch(hasActed("raised"), {
        resource: { id: "doc-1" },
        layers: {
          history: decisionHistoryFromEvents([
            { subjectId: "alice", event: "raised", resourceId: "doc-1" },
          ]),
        },
      });

      const call: ActedCall = only(log.calls, "DecisionHistory");
      assert.strictEqual(call.event, "raised");
      assert.strictEqual(call.scope, "Resource");
      assert.strictEqual(call.resourceId, "doc-1");
      assert.strictEqual(call.answer, "Acted");
    }));

  it.effect("a relationship call names the relation, the resource and the answer", () =>
    Effect.gen(function* () {
      const log = yield* watch(hasRelationship("owner"), {
        resource: { id: "doc-1" },
        layers: {
          relationships: relationshipResolverFromEdges([
            { subjectId: "alice", relation: "owner", resourceId: "doc-1" },
          ]),
        },
      });

      const call: RelationshipCall = only(log.calls, "RelationshipResolver");
      assert.strictEqual(call.relation, "owner");
      assert.strictEqual(call.resourceId, "doc-1");
      assert.strictEqual(call.answer, "Related");
      // E2.5 — the policy set no depth, so the field reads as not recorded
      // rather than as a fabricated default.
      assert.isUndefined(call.depth);
    }));

  it.effect("a custom predicate call names the check and the answer", () =>
    Effect.gen(function* () {
      const log = yield* watch(hasCustom("isOwner"), {
        layers: {
          customPredicate: customPredicateFromRecord({
            isOwner: () => Effect.succeed(true),
          }),
        },
      });

      const call: CustomPredicateCall = only(log.calls, "CustomPredicate");
      assert.strictEqual(call.span, "qadi.hasCustom");
      assert.strictEqual(call.name, "isOwner");
      assert.strictEqual(call.answer, true);
    }));

  it.effect("a depth the policy set is carried", () =>
    Effect.gen(function* () {
      const log = yield* watch(hasRelationship("owner", { depth: 3 }), {
        resource: { id: "doc-1" },
      });

      assert.strictEqual(only(log.calls, "RelationshipResolver").depth, 3);
    }));

  /**
   * E2.5 — a call the evaluator abandoned before asking still produces a row.
   * The alternative is that a wiring error is invisible in the one table a
   * reader opens to find out whether their store was asked.
   */
  it.effect("a call that failed before it was made renders, with its blanks", () =>
    Effect.gen(function* () {
      const log = yield* watch(hasRelationship("owner"), { resource: { name: "no id" } });

      const call: RelationshipCall = only(log.calls, "RelationshipResolver");
      assert.strictEqual(call.relation, "owner");
      assert.isUndefined(call.resourceId);
      assert.isUndefined(call.answer);
    }));

  it.effect("a broken resolver still leaves a row saying what was asked", () =>
    Effect.gen(function* () {
      const log = yield* watch(hasAttribute("tier", gte(3)), {
        layers: {
          attributes: scriptedPort(attributeResolverPort, () => PortReply.fail("down"), "broken").layer,
        },
      });

      const call: AttributeCall = only(log.calls, "AttributeResolver");
      assert.strictEqual(call.attribute, "tier");
      assert.isUndefined(call.resolved);
    }));

  it.effect("a resource-scoped signature call names its scope and the resource", () =>
    Effect.gen(function* () {
      const log = yield* watch(hasSignature("approve"), {
        resource: { id: "doc-1" },
        layers: {
          signatures: signatureHistoryFromSignatures([
            { subjectId: "alice", meaning: "approve", resourceId: "doc-1" },
          ]),
        },
      });

      const call = only(log.calls, "SignatureHistory");
      assert.strictEqual(call.scope, "Resource");
      assert.strictEqual(call.resourceId, "doc-1");
    }));

  it.effect("an Any-scoped signature call names no resource", () =>
    Effect.gen(function* () {
      const log = yield* watch(hasSignature("approve", { scope: "Any" }), {
        resource: { id: "doc-1" },
      });

      const call = only(log.calls, "SignatureHistory");
      assert.strictEqual(call.scope, "Any");
      assert.isUndefined(call.resourceId);
    }));

  it.effect("a call through a retrying wrapper carries its attempt count", () =>
    Effect.gen(function* () {
      let n = 0;
      const flaky = scriptedPort(
        attributeResolverPort,
        () => (n++ < 2 ? PortReply.fail("down") : PortReply.answer(5)),
        "flaky",
      ).layer;
      const log = yield* watch(hasAttribute("tier", gte(3)), {
        layers: { attributes: attributeResolverRetrying(Schedule.recurs(3))(flaky) },
      });

      assert.strictEqual(only(log.calls, "AttributeResolver").attempts, 3);
    }));

  it.effect("a call with no retrying wrapper carries no attempt count", () =>
    Effect.gen(function* () {
      const log = yield* watch(hasAttribute("tier", gte(3)), {
        layers: { attributes: resolverOf({ tier: 5 }) },
      });

      assert.isUndefined(only(log.calls, "AttributeResolver").attempts);
    }));

  // E2.4 — a finished call reports a real duration; the in-flight case is below.
  it.effect("a finished call reports how long it took", () =>
    Effect.gen(function* () {
      const log = yield* watch(hasAttribute("tier", gte(3)), {
        layers: { attributes: resolverOf({ tier: 5 }) },
      });

      const call = only(log.calls, "AttributeResolver");
      assert.isNumber(call.durationMillis);
      assert.isAtLeast(call.durationMillis ?? -1, 0);
      // Zero, and reproducibly so: `it.effect` supplies a `TestClock`, and `at`
      // follows the `Clock` for the reason `DecisionRecord.at` does.
      assert.strictEqual(call.at, 0);
    }));

  /**
   * `it.live`, because the thing that could actually be wrong here is the
   * conversion: a span's times are **nanoseconds** as a `bigint`, and a row
   * reports epoch millis. Off by a factor of a million, `at` would still be a
   * number and still sort correctly — and would place every call in 1970 or in
   * the year 33658.
   */
  it.live("reports a real epoch, converted from the span's nanoseconds", () =>
    Effect.gen(function* () {
      const log = yield* watch(hasAttribute("tier", gte(3)), {
        layers: { attributes: resolverOf({ tier: 5 }) },
      });

      const at = only(log.calls, "AttributeResolver").at;
      assert.isAbove(at, 1_600_000_000_000);
      assert.isBelow(at, 4_000_000_000_000);
    }));
});

/**
 * The decoder's own edges, reached through real spans rather than hand-built
 * ones — `Effect.withSpan` plus `annotateCurrentSpan` is all it takes, and it is
 * exactly what a *different* producer writing into the `qadi.` span namespace
 * would look like from here.
 */
describe("decoding a span this evaluator did not write", () => {
  // E2.5 — a wrong-typed attribute reads the same as an absent one. Coercing it
  // would put a number's `String()` where a name belongs.
  it.effect("ignores an attribute whose type is not the one the field expects", () =>
    Effect.gen(function* () {
      const collector = collectPortCalls();

      yield* Effect.annotateCurrentSpan({
        "qadi.attribute": 42,
        "qadi.subject_id": true,
        "qadi.resolved": "yes",
      }).pipe(Effect.withSpan("qadi.attribute"), Effect.provide(collector.layer));

      const call: AttributeCall = only((yield* collector.snapshot).calls, "AttributeResolver");
      assert.isUndefined(call.attribute);
      assert.isUndefined(call.subjectId);
      assert.isUndefined(call.resolved);
    }));

  it.effect("ignores a depth that is not a number", () =>
    Effect.gen(function* () {
      const collector = collectPortCalls();

      yield* Effect.annotateCurrentSpan({ "qadi.depth": "three" }).pipe(
        Effect.withSpan("qadi.hasRelationship"),
        Effect.provide(collector.layer),
      );

      assert.isUndefined(only((yield* collector.snapshot).calls, "RelationshipResolver").depth);
    }));

  /**
   * E2.4 — a call still in flight has no duration, and must not be given one.
   * Reached by reading the log from **inside** the resolver, at which point the
   * `qadi.attribute` span around it is open.
   */
  it.effect("reports a call still in flight as having no duration", () =>
    Effect.gen(function* () {
      const collector = collectPortCalls();
      let midFlight: PortCall | undefined;

      yield* evaluate(hasAttribute("tier", gte(3))).pipe(
        Effect.provide(Layer.mergeAll(services({
            attributes: Layer.succeed(AttributeResolver, {
              name: "observing",
              resolve: () =>
                Effect.gen(function* () {
                  midFlight = (yield* collector.snapshot).calls[0];
                  return 5;
                }),
            }),
          }), collector.layer)),
      );

      assert.isDefined(midFlight);
      assert.strictEqual(midFlight?.span, "qadi.attribute");
      // Not zero. A zero is a call that finished instantly, and this one has
      // not finished at all.
      assert.isUndefined(midFlight?.durationMillis);

      // And once it has, the same row reports a real one.
      assert.isNumber(only((yield* collector.snapshot).calls, "AttributeResolver").durationMillis);
    }));

  /**
   * The conversion, bounded from both sides. A span's times are nanoseconds as
   * a `bigint`; a row reports milliseconds. Multiplied instead of divided, an
   * in-process call would report hours, and adding the two timestamps instead
   * of subtracting them would report about forty thousand years.
   */
  it.live("converts a duration from nanoseconds, not to them", () =>
    Effect.gen(function* () {
      const log = yield* watch(hasAttribute("tier", gte(3)), {
        layers: { attributes: resolverOf({ tier: 5 }) },
      });

      const duration = only(log.calls, "AttributeResolver").durationMillis ?? -1;
      assert.isAtLeast(duration, 0);
      assert.isBelow(duration, 1_000);
    }));
});

describe("what the collector keeps", () => {
  // E2.2 — every other span is delegated and not recorded, or the table would
  // fill with rows whose every field is blank.
  it.effect("records only the three port spans", () =>
    Effect.gen(function* () {
      const log = yield* watch(anyOf([hasRole("nobody"), hasAttribute("tier", gte(3))]), {
        layers: { attributes: resolverOf({ tier: 5 }) },
      });

      assert.deepStrictEqual(
        log.calls.map((call) => call.span),
        ["qadi.attribute"],
      );
    }));

  it.effect("records nothing when no port was touched", () =>
    Effect.gen(function* () {
      const log = yield* watch(hasRole("editor"));

      assert.deepStrictEqual(log.calls, []);
      assert.strictEqual(log.dropped, 0);
    }));

  // E2.6 — start order, which never reorders a row already on screen.
  it.effect("keeps calls in the order they started", () =>
    Effect.gen(function* () {
      const log = yield* watch(
        anyOf([
          hasAttribute("first", gte(99)),
          hasAttribute("second", gte(99)),
          hasAttribute("third", gte(99)),
        ]),
        { layers: { attributes: resolverOf({}) } },
      );

      assert.deepStrictEqual(
        log.calls.map((call) => (call._tag === "AttributeResolver" ? call.attribute : undefined)),
        ["first", "second", "third"],
      );
    }));

  // E2.3 — a full ring looks exactly like a quiet one unless it says otherwise.
  it.effect("drops the oldest past its capacity, and says how many", () =>
    Effect.gen(function* () {
      const log = yield* watch(
        anyOf([
          hasAttribute("first", gte(99)),
          hasAttribute("second", gte(99)),
          hasAttribute("third", gte(99)),
        ]),
        { layers: { attributes: resolverOf({}) }, capacity: 2 },
      );

      assert.strictEqual(log.calls.length, 2);
      assert.strictEqual(log.dropped, 1);
      assert.strictEqual(log.capacity, 2);
      assert.deepStrictEqual(
        log.calls.map((call) => (call._tag === "AttributeResolver" ? call.attribute : undefined)),
        ["second", "third"],
      );
    }));

  it.effect("a capacity of zero keeps nothing and counts everything", () =>
    Effect.gen(function* () {
      const log = yield* watch(hasAttribute("tier", gte(3)), {
        layers: { attributes: resolverOf({ tier: 5 }) },
        capacity: 0,
      });

      assert.deepStrictEqual(log.calls, []);
      assert.strictEqual(log.dropped, 1);
    }));

  it("refuses a capacity that is not a count", () => {
    assert.throws(() => collectPortCalls({ capacity: -1 }), /non-negative integer/);
    assert.throws(() => collectPortCalls({ capacity: 1.5 }), /non-negative integer/);
  });

  it("defaults to the documented capacity", () => {
    assert.strictEqual(DEFAULT_PORT_CALL_CAPACITY, 200);
  });

  it.effect("one collector provided twice shares one log", () =>
    Effect.gen(function* () {
      const collector = collectPortCalls();
      const run = evaluate(hasAttribute("tier", gte(3))).pipe(
        Effect.provide(
          Layer.mergeAll(
            services({ attributes: resolverOf({ tier: 5 }) }),
            collector.layer,
          ),
        ),
      );

      yield* run;
      yield* run;

      assert.strictEqual((yield* collector.snapshot).calls.length, 2);
    }));
});

describe("which interpreter asked", () => {
  const read = hasAttribute("tier", gte(3));

  it.effect("a translation's read is marked toPredicate and an evaluation's evaluate", () =>
    Effect.gen(function* () {
      const collector = collectPortCalls();
      const layer = Layer.mergeAll(
        services({ attributes: resolverOf({ tier: 5 }) }),
        collector.layer,
      );

      yield* toPredicate(read).pipe(Effect.provide(layer));
      yield* evaluate(read).pipe(Effect.provide(layer));

      const { calls } = yield* collector.snapshot;
      assert.deepStrictEqual(
        calls.map((call) => call.interpreter),
        ["toPredicate", "evaluate"],
      );
    }));

  it.effect("an unannotated span, or an unexpected value, reads as not recorded", () =>
    Effect.gen(function* () {
      const collector = collectPortCalls();

      yield* Effect.void.pipe(
        Effect.withSpan("qadi.attribute"),
        Effect.andThen(
          Effect.void.pipe(
            Effect.withSpan("qadi.attribute", { attributes: { "qadi.interpreter": "bogus" } }),
          ),
        ),
        Effect.provide(collector.layer),
      );

      const { calls } = yield* collector.snapshot;
      assert.deepStrictEqual(
        calls.map((call) => call.interpreter),
        [undefined, undefined],
      );
    }));
});

/**
 * Joining a call to its decision (BEH-QD-917): evaluations here run under a collector and a
 * sink, so the record carries the `spanId` of the span the collector saw, and each port row
 * names that span as its parent.
 */
type Collector = ReturnType<typeof collectPortCalls>;

/** A sink that keeps each decision record it is handed. */
const sinkInto = (records: Array<DecisionRecord>) =>
  Layer.succeed(DecisionSink, {
    record: (record) =>
      Effect.sync(() => {
        if (record instanceof DecisionRecord) records.push(record);
      }),
  });

/** Evaluates `policy` once under `collector` and a sink keeping each decision record. */
const evaluateUnder = (
  policy: Policy,
  collector: Collector,
  records: Array<DecisionRecord>,
  layers?: Overrides,
) =>
  evaluate(policy).pipe(
    Effect.provide(Layer.mergeAll(services(layers), collector.layer, sinkInto(records))),
  );

const recordAt = (records: ReadonlyArray<DecisionRecord>, index: number): DecisionRecord => {
  const found = records[index];
  if (found === undefined) throw new Error(`no record at ${index} among ${records.length}`);
  return found;
};

describe("a record's calls, joined by span (beh-portcall-join)", () => {
  it.effect("a port row names its own span and its parent, the record's evaluate span", () =>
    Effect.gen(function* () {
      const records: Array<DecisionRecord> = [];
      const collector = collectPortCalls();
      yield* evaluateUnder(hasAttribute("tier", gte(3)), collector, records, {
        attributes: resolverOf({ tier: 5 }),
      });
      const log = yield* collector.snapshot;

      const call = only(log.calls, "AttributeResolver");
      const record = recordAt(records, 0);
      assert.isAbove(call.traceId.length, 0);
      assert.isAbove(call.spanId.length, 0);
      assert.strictEqual(call.parentSpanId, record.spanId);
      assert.strictEqual(call.traceId, record.traceId);
    }));

  it.effect("callsOf joins the record to its one call", () =>
    Effect.gen(function* () {
      const records: Array<DecisionRecord> = [];
      const collector = collectPortCalls();
      yield* evaluateUnder(hasAttribute("tier", gte(3)), collector, records, {
        attributes: resolverOf({ tier: 5 }),
      });
      const log = yield* collector.snapshot;

      const answer = callsOf(recordAt(records, 0), log);
      assert.deepStrictEqual(answer, RecordCalls.Calls({ calls: log.calls }));
      assert.strictEqual(log.calls.length, 1);
    }));

  it.effect("an evaluation that read no port is Calls with none, not a missing answer", () =>
    Effect.gen(function* () {
      const records: Array<DecisionRecord> = [];
      const collector = collectPortCalls();
      yield* evaluateUnder(hasRole("editor"), collector, records);

      assert.deepStrictEqual(
        callsOf(recordAt(records, 0), yield* collector.snapshot),
        RecordCalls.Calls({ calls: [] }),
      );
    }));

  it.effect("a record this collector never saw is not collected, not empty", () =>
    Effect.gen(function* () {
      const records: Array<DecisionRecord> = [];
      yield* evaluateUnder(hasRole("editor"), collectPortCalls(), records);

      assert.deepStrictEqual(
        callsOf(recordAt(records, 0), yield* collectPortCalls().snapshot),
        RecordCalls.NotRetained({ reason: "NotCollected" }),
      );
    }));

  it.effect("a record evaluated with no collector wired has no span and is not collected", () =>
    Effect.gen(function* () {
      const records: Array<DecisionRecord> = [];
      yield* evaluate(hasRole("editor")).pipe(
        Effect.provide(Layer.mergeAll(services(), sinkInto(records))),
      );
      const record = recordAt(records, 0);

      assert.isUndefined(record.spanId);
      assert.deepStrictEqual(
        callsOf(record, yield* collectPortCalls().snapshot),
        RecordCalls.NotRetained({ reason: "NotCollected" }),
      );
    }));

  // INV-QD-473: capacity 1 and three calls in the first evaluation push two out, and the
  // second evaluation's own call pushes the third out, all at the same instant as the first.
  it.effect("a record that started at the newest evicted call's time is Evicted, adjacency included", () =>
    Effect.gen(function* () {
      const records: Array<DecisionRecord> = [];
      const collector = collectPortCalls({ capacity: 1 });
      const three = anyOf([
        hasAttribute("first", gte(99)),
        hasAttribute("second", gte(99)),
        hasAttribute("third", gte(99)),
      ]);
      yield* evaluateUnder(three, collector, records, { attributes: resolverOf({}) });
      const log = yield* collector.snapshot;

      assert.strictEqual(log.evictedThrough, recordAt(records, 0).at);
      assert.deepStrictEqual(
        callsOf(recordAt(records, 0), log),
        RecordCalls.NotRetained({ reason: "Evicted" }),
      );
    }));

  it.effect("a later record with its own retained call is Calls, past the eviction", () =>
    Effect.gen(function* () {
      const records: Array<DecisionRecord> = [];
      const collector = collectPortCalls({ capacity: 1 });
      const two = anyOf([hasAttribute("first", gte(99)), hasAttribute("second", gte(99))]);
      yield* evaluateUnder(two, collector, records, { attributes: resolverOf({}) });
      yield* TestClock.adjust("10 millis");
      yield* evaluateUnder(hasAttribute("later", gte(99)), collector, records, {
        attributes: resolverOf({}),
      });
      const log = yield* collector.snapshot;

      assert.strictEqual(log.evictedThrough, 0);
      assert.deepStrictEqual(
        callsOf(recordAt(records, 0), log),
        RecordCalls.NotRetained({ reason: "Evicted" }),
      );
      const later = callsOf(recordAt(records, 1), log);
      assert.deepStrictEqual(later, RecordCalls.Calls({ calls: log.calls }));
      assert.strictEqual(log.calls.length, 1);
    }));

  it.effect("a log that evicted nothing states no evictedThrough", () =>
    Effect.gen(function* () {
      const records: Array<DecisionRecord> = [];
      const collector = collectPortCalls();
      yield* evaluateUnder(hasAttribute("tier", gte(3)), collector, records, {
        attributes: resolverOf({ tier: 5 }),
      });

      assert.isUndefined((yield* collector.snapshot).evictedThrough);
    }));

  it.effect("an evaluation the decision cache answered reads CacheHit, never an empty list", () =>
    Effect.gen(function* () {
      const records: Array<DecisionRecord> = [];
      const collector = collectPortCalls();
      const policy = hasAttribute("tier", gte(3));

      yield* Effect.gen(function* () {
        yield* evaluate(policy);
        yield* evaluate(policy);
      }).pipe(
        Effect.provide(
          Layer.mergeAll(
            services({ attributes: resolverOf({ tier: 5 }) }),
            collector.layer,
            sinkInto(records),
            decisionCacheLayer(),
          ),
        ),
      );
      const log = yield* collector.snapshot;

      assert.deepStrictEqual(
        records.map((record) => record.cache),
        ["miss", "hit"],
      );
      assert.deepStrictEqual(callsOf(recordAt(records, 0), log), RecordCalls.Calls({ calls: log.calls }));
      assert.strictEqual(log.calls.length, 1);
      assert.deepStrictEqual(
        callsOf(recordAt(records, 1), log),
        RecordCalls.NotRetained({ reason: "CacheHit" }),
      );
    }));
});

/**
 * The coalesced path (BEH-QD-917): two concurrent identical evaluations under one cache share
 * one compute, and that compute runs under the claimant's span, so the waiter's own span has
 * no calls to show. Which fiber claims is the scheduler's business, so each record is told by
 * its `cache` field rather than by the order it was forked in.
 */
describe("a coalesced waiter's calls are the claimant's (BEH-QD-917, INV-QD-473)", () => {
  const twoAsks = (policy: Policy, joinAfterFirstRead: boolean) =>
    Effect.gen(function* () {
      const records: Array<DecisionRecord> = [];
      const collector = collectPortCalls();
      const gate = yield* Deferred.make<void>();
      const gated = Layer.succeed(AttributeResolver, {
        name: "gated",
        resolve: (_subjectId: string, attribute: string) =>
          attribute === "second" ? Deferred.await(gate).pipe(Effect.as(0)) : Effect.succeed(0),
      });
      const turns = Effect.forEach(Array.from({ length: 20 }), () => Effect.yieldNow);

      yield* Effect.gen(function* () {
        const first = yield* Effect.forkChild(evaluate(policy));
        // After the claimant's first read the second is parked on the gate, so the waiter
        // joins a compute that has already made a call; otherwise it joins an unstarted one.
        if (joinAfterFirstRead) yield* turns;
        const second = yield* Effect.forkChild(evaluate(policy));
        yield* turns;
        yield* Deferred.succeed(gate, undefined);
        yield* Fiber.join(first);
        yield* Fiber.join(second);
      }).pipe(
        Effect.provide(
          Layer.mergeAll(
            services({ attributes: gated }),
            collector.layer,
            sinkInto(records),
            decisionCacheLayer(),
          ),
        ),
      );
      return { records, log: yield* collector.snapshot };
    });

  const settled = (records: ReadonlyArray<DecisionRecord>) => {
    const claimant = records.find((record) => record.cache === "miss");
    const waiter = records.find((record) => record.cache === "coalesced");
    if (claimant === undefined || waiter === undefined) {
      throw new Error(`expected one miss and one coalesced, saw ${records.map((r) => r.cache).join()}`);
    }
    return { claimant, waiter };
  };

  const arrivals = [
    ["before the claimant's first read", false, hasAttribute("second", gte(99))],
    [
      "after the claimant's first read",
      true,
      anyOf([hasAttribute("first", gte(99)), hasAttribute("second", gte(99))]),
    ],
  ] as const;

  for (const [title, joinAfterFirstRead, policy] of arrivals) {
    it.effect(`a waiter arriving ${title} reads Coalesced and the claimant keeps every call`, () =>
      Effect.gen(function* () {
        const { records, log } = yield* twoAsks(policy, joinAfterFirstRead);
        const { claimant, waiter } = settled(records);

        const mine = callsOf(claimant, log);
        assert.strictEqual(mine._tag, "Calls");
        if (mine._tag === "Calls") {
          assert.isAbove(mine.calls.length, 0);
          assert.isTrue(mine.calls.every((call) => call.parentSpanId === claimant.spanId));
        }
        assert.isFalse(log.calls.some((call) => call.parentSpanId === waiter.spanId));
        assert.deepStrictEqual(callsOf(waiter, log), RecordCalls.NotRetained({ reason: "Coalesced" }));
      }));
  }
});

/**
 * How a port call and an evaluation ended, read from each span's `Exit` (ADR-QD-246, DVEXP-03).
 *
 * The delayed replies run under `TestClock`, so every duration here is an exact number rather than
 * a range.
 */
describe("how a call and an evaluation ended (ADR-QD-246, DVEXP-03)", () => {
  /** The attribute port replying `reply` after `delay`, as one scripted double. */
  const attributesReplying = (reply: ReturnType<typeof PortReply.after<number>>) =>
    scriptedPort(attributeResolverPort, () => reply, "delayed").layer;

  /** Runs one evaluation of `tier >= 3` to completion, whatever it ends with, and snapshots the collector. */
  const finish = (attributes: Layer.Layer<AttributeResolver>) =>
    Effect.gen(function* () {
      const collector = collectPortCalls();
      yield* Effect.exit(
        evaluate(hasAttribute("tier", gte(3))).pipe(
          Effect.provide(Layer.mergeAll(services({ attributes }), collector.layer)),
        ),
      );
      return yield* collector.snapshot;
    });

  /** The kind a failed outcome names, or the tag of one that did not fail. */
  const kindOf = (outcome: { readonly _tag: string; readonly kind?: string } | undefined): string | undefined =>
    outcome === undefined ? undefined : outcome._tag === "Failed" ? outcome.kind : outcome._tag;

  it.effect("a port that answers is Answered, and so is the evaluation", () =>
    Effect.gen(function* () {
      const log = yield* finish(resolverOf({ tier: 5 }));

      assert.strictEqual(kindOf(only(log.calls, "AttributeResolver").outcome), "Answered");
      assert.strictEqual(kindOf(log.evaluations?.[0]?.outcome), "Answered");
    }));

  it.effect("a port that fails is Failed with the kind Error", () =>
    Effect.gen(function* () {
      const log = yield* finish(scriptedPort(attributeResolverPort, () => PortReply.fail("down")).layer);

      assert.strictEqual(kindOf(only(log.calls, "AttributeResolver").outcome), "Error");
      assert.strictEqual(kindOf(log.evaluations?.[0]?.outcome), "Error");
    }));

  it.effect("a port that dies reaches its span as the evaluator's typed failure, the kind Error", () =>
    Effect.gen(function* () {
      const log = yield* finish(scriptedPort(attributeResolverPort, () => PortReply.die("boom")).layer);

      assert.strictEqual(kindOf(only(log.calls, "AttributeResolver").outcome), "Error");
    }));

  /** One span the collector keeps, ended by `body`, with the log it leaves. */
  const spanEndingWith = (body: Effect.Effect<unknown, unknown>) =>
    Effect.gen(function* () {
      const collector = collectPortCalls();
      yield* Effect.exit(body.pipe(Effect.withSpan("qadi.attribute"), Effect.provide(collector.layer)));
      return yield* collector.snapshot;
    });

  it.effect("a defect that escapes the span is Failed with the kind Defect", () =>
    Effect.gen(function* () {
      const log = yield* spanEndingWith(Effect.die("boom"));

      assert.strictEqual(kindOf(log.calls[0]?.outcome), "Defect");
    }));

  it.effect("a cause holding both a failure and a defect reads as the defect, the more severe", () =>
    Effect.gen(function* () {
      const log = yield* spanEndingWith(
        Effect.failCause(Cause.combine(Cause.fail("down"), Cause.die("boom"))),
      );

      assert.strictEqual(kindOf(log.calls[0]?.outcome), "Defect");
    }));

  it.effect("an outcome carries a tag and a kind and no text from the failure", () =>
    Effect.gen(function* () {
      const log = yield* spanEndingWith(Effect.die("planted-defect-text"));

      assert.deepStrictEqual(Object.keys(log.calls[0]?.outcome ?? {}).sort(), ["_tag", "kind"]);
      assert.notInclude(JSON.stringify(log), "planted-defect-text");
    }));

  it.effect("a call still in flight has neither a duration nor an outcome, and nor does its evaluation", () =>
    Effect.gen(function* () {
      const collector = collectPortCalls();
      const fiber = yield* Effect.forkChild(
        evaluate(hasAttribute("tier", gte(3))).pipe(
          Effect.provide(
            Layer.mergeAll(
              services({
                attributes: attributesReplying(PortReply.after(Duration.millis(20), PortReply.answer(5))),
              }),
              collector.layer,
            ),
          ),
        ),
      );
      yield* Effect.forEach(Array.from({ length: 20 }), () => Effect.yieldNow);

      const midway = yield* collector.snapshot;
      const call = only(midway.calls, "AttributeResolver");
      assert.isUndefined(call.durationMillis);
      assert.isUndefined(call.outcome);
      assert.isUndefined(midway.evaluations?.[0]?.durationMillis);
      assert.isUndefined(midway.evaluations?.[0]?.outcome);

      yield* TestClock.adjust("20 millis");
      yield* Fiber.join(fiber);
      const done = yield* collector.snapshot;
      assert.strictEqual(only(done.calls, "AttributeResolver").durationMillis, 20);
      assert.strictEqual(kindOf(only(done.calls, "AttributeResolver").outcome), "Answered");
      assert.strictEqual(done.evaluations?.[0]?.durationMillis, 20);
    }));

  it.effect("an evaluation interrupted while its call is in flight ends Failed with the kind Interrupted", () =>
    Effect.gen(function* () {
      const collector = collectPortCalls();
      const fiber = yield* Effect.forkChild(
        evaluate(hasAttribute("tier", gte(3))).pipe(
          Effect.provide(
            Layer.mergeAll(
              services({
                attributes: attributesReplying(PortReply.after(Duration.millis(20), PortReply.answer(5))),
              }),
              collector.layer,
            ),
          ),
        ),
      );
      yield* Effect.forEach(Array.from({ length: 20 }), () => Effect.yieldNow);
      yield* Fiber.interrupt(fiber);

      const log = yield* collector.snapshot;
      assert.strictEqual(kindOf(only(log.calls, "AttributeResolver").outcome), "Interrupted");
      assert.strictEqual(kindOf(log.evaluations?.[0]?.outcome), "Interrupted");
    }));

  it.effect("a call that fails after a delay reads its exact offset, duration and failure", () =>
    Effect.gen(function* () {
      const collector = collectPortCalls();
      const fiber = yield* Effect.forkChild(
        evaluate(hasAttribute("tier", gte(3))).pipe(
          Effect.provide(
            Layer.mergeAll(
              services({
                attributes: attributesReplying(PortReply.after(Duration.millis(5), PortReply.fail("down"))),
              }),
              collector.layer,
            ),
          ),
          Effect.exit,
        ),
      );
      yield* Effect.forEach(Array.from({ length: 20 }), () => Effect.yieldNow);
      yield* TestClock.adjust("5 millis");
      yield* Fiber.join(fiber);

      const log = yield* collector.snapshot;
      const call = only(log.calls, "AttributeResolver");
      assert.deepStrictEqual([call.at, call.durationMillis, kindOf(call.outcome)], [0, 5, "Error"]);
    }));

  it.effect("the evaluation rows are bounded at the log's capacity, oldest shed first", () =>
    Effect.gen(function* () {
      const records: Array<DecisionRecord> = [];
      const collector = collectPortCalls();
      for (let i = 0; i <= DEFAULT_LOG_CAPACITY; i += 1) {
        yield* evaluateUnder(hasRole("editor"), collector, records);
      }
      const log = yield* collector.snapshot;

      assert.strictEqual(log.evaluations?.length, DEFAULT_LOG_CAPACITY);
      assert.isFalse(log.evaluations?.some((row) => row.spanId === recordAt(records, 0).spanId));
      assert.isTrue(
        log.evaluations?.some((row) => row.spanId === recordAt(records, DEFAULT_LOG_CAPACITY).spanId),
      );
      assert.deepStrictEqual(
        callsOf(recordAt(records, 0), log),
        RecordCalls.NotRetained({ reason: "NotCollected" }),
      );
    }));
});
