/**
 * The diagnostics wire: a reading that crosses as JSON and decodes back through core's
 * untrusted decoder (BEH-QD-915).
 *
 * Every call row comes out of a real evaluation under a real collector, so the wire is judged
 * against what the evaluator writes and not against what this file assumes it writes.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Result from "effect/Result";
import * as FastCheck from "fast-check";
import {
  AttributeResolver,
  currentSubjectLayer,
  evaluate,
  evaluationIdSequential,
  gte,
  hasAttribute,
  hasRelationship,
  makeSubject,
  MAX_DECODE_DEPTH,
  NO_REDACTION,
  portsLayer,
  redaction,
  relationshipResolverFromEdges,
  ResourceRedaction,
  RelationshipResolverNever,
  CustomPredicateNone,
  DecisionHistoryUnknown,
} from "@qadi/core";
import type { Policy, Redaction } from "@qadi/core";
import {
  decodeDiagnostics,
  makeDiagnosticsRead,
  type DiagnosticsWire,
} from "../../src/model/DiagnosticsWire.ts";
import { collectPortCalls } from "../../src/model/PortCalls.ts";
import { PortCallOutcome } from "../../src/model/PortCalls.ts";
import type {
  EvaluationRow,
  PortCallCollector,
  PortCallLog,
  RelationshipCall,
} from "../../src/model/PortCalls.ts";
import { portActivity } from "../../src/model/Wiring.ts";

const alice = makeSubject({ id: "alice", roles: ["editor"], permissions: [], attributes: {} });

const resolver = Layer.succeed(AttributeResolver, {
  name: "record",
  resolve: (_subjectId: string, attribute: string) =>
    Effect.succeed(attribute === "tier" ? 5 : undefined),
});

/** The services an evaluation needs, with a real attribute resolver. */
const services = Layer.mergeAll(
  portsLayer({
    AttributeResolver: resolver,
    RelationshipResolver: RelationshipResolverNever,
    DecisionHistory: DecisionHistoryUnknown,
    CustomPredicate: CustomPredicateNone,
  }),
  currentSubjectLayer(alice),
  evaluationIdSequential("ev"),
);

/** Runs one evaluation under a fresh collector and returns the collector. */
const collected = (policy: Policy) =>
  Effect.gen(function* () {
    const collector = collectPortCalls();
    yield* Effect.result(evaluate(policy).pipe(Effect.provide(Layer.mergeAll(services, collector.layer))));
    return collector;
  });

/** What the read served, as the text a route would send. */
const bodyOf = (read: Effect.Effect<unknown>) => Effect.map(read, (json) => JSON.stringify(json));

const decoded = (text: string): DiagnosticsWire => {
  const result = decodeDiagnostics(text);
  if (Result.isFailure(result)) throw new Error(`the body did not decode: ${result.failure._tag}`);
  return result.success;
};

describe("a reading crosses the wire and decodes back (BEH-QD-915)", () => {
  it.effect("a built layer, a collected call and no redaction decode to the report, the activity and the call", () =>
    Effect.gen(function* () {
      const collector = yield* collected(hasAttribute("tier", gte(3)));
      const read = yield* makeDiagnosticsRead({ layer: services, collector });

      const body = decoded(yield* bodyOf(read));

      assert.strictEqual(body.wiring._tag, "Read");
      if (body.wiring._tag !== "Read") return;
      const attributePort = body.wiring.report.ports.find((row) => row.port === "AttributeResolver");
      assert.strictEqual(attributePort?.name, "record");
      assert.strictEqual(attributePort?.present, true);
      assert.deepStrictEqual(body.activity, yield* portActivity);

      const calls = body.portCalls?.calls ?? [];
      assert.strictEqual(calls.length, 1);
      const call = calls[0];
      assert.strictEqual(call?._tag, "AttributeResolver");
      assert.strictEqual(call?.span, "qadi.attribute");
      assert.isString(call?.traceId);
      assert.isString(call?.spanId);
      assert.strictEqual(call?.fields["attribute"], "tier");
      assert.strictEqual(call?.fields["resolved"], true);
      assert.strictEqual(body.portCalls?.dropped, 0);
      assert.notProperty(body.portCalls ?? {}, "evictedThrough");
    }));

  it.effect("with no layer the wiring is NotHanded, and with no collector there is no portCalls key", () =>
    Effect.gen(function* () {
      const read = yield* makeDiagnosticsRead();

      const body = decoded(yield* bodyOf(read));

      assert.deepStrictEqual(body.wiring, { _tag: "NotHanded" });
      assert.notProperty(body, "portCalls");
    }));

  it.effect("a log identity crosses as the environment and epoch keys and decodes back (ADR-QD-245, DVPRE-01)", () =>
    Effect.gen(function* () {
      const read = yield* makeDiagnosticsRead({ log: { environment: "Server", epoch: 1234 } });

      const body = decoded(yield* bodyOf(read));

      assert.strictEqual(body.environment, "Server");
      assert.strictEqual(body.epoch, 1234);
    }));

  it.effect("a deployment option crosses as the deployment key, and with none the body has no such key (ADR-QD-249)", () =>
    Effect.gen(function* () {
      for (const name of ["development", "production"] as const) {
        const read = yield* makeDiagnosticsRead({ deployment: name });
        assert.strictEqual(decoded(yield* bodyOf(read)).deployment, name);
      }
      const none = decoded(yield* bodyOf(yield* makeDiagnosticsRead()));
      assert.notProperty(none, "deployment");
    }));

  it.effect("with no log option the body has neither identity key (ADR-QD-245, DVPRE-01)", () =>
    Effect.gen(function* () {
      const read = yield* makeDiagnosticsRead();

      const body = decoded(yield* bodyOf(read));

      assert.notProperty(body, "environment");
      assert.notProperty(body, "epoch");
    }));

  it.effect("the layer is built once across three reads", () =>
    Effect.gen(function* () {
      let builds = 0;
      const counting = Layer.effectDiscard(
        Effect.sync(() => {
          builds += 1;
        }),
      );
      const read = yield* makeDiagnosticsRead({ layer: counting });

      yield* read;
      yield* read;
      yield* read;

      assert.strictEqual(builds, 1);
    }));

  it.effect("each read samples the collector afresh", () =>
    Effect.gen(function* () {
      const collector = collectPortCalls();
      const read = yield* makeDiagnosticsRead({ collector });
      const before = decoded(yield* bodyOf(read));

      yield* Effect.result(
        evaluate(hasAttribute("tier", gte(3))).pipe(
          Effect.provide(Layer.mergeAll(services, collector.layer)),
        ),
      );
      const after = decoded(yield* bodyOf(read));

      assert.strictEqual(before.portCalls?.calls.length, 0);
      assert.strictEqual(after.portCalls?.calls.length, 1);
    }));
});

/** A relationship evaluation over `resourceId`, collected: the call that carries a resource id. */
const collectedRelationship = (resourceId: string) =>
  Effect.gen(function* () {
    const collector = collectPortCalls();
    yield* Effect.result(
      evaluate(hasRelationship("owner"), { resource: { id: resourceId } }).pipe(
        Effect.provide(
          Layer.mergeAll(
            portsLayer({
              AttributeResolver: resolver,
              RelationshipResolver: relationshipResolverFromEdges([
                { subjectId: "alice", relation: "owner", resourceId },
              ]),
              DecisionHistory: DecisionHistoryUnknown,
              CustomPredicate: CustomPredicateNone,
            }),
            currentSubjectLayer(alice),
            evaluationIdSequential("ev"),
            collector.layer,
          ),
        ),
      ),
    );
    return collector;
  });

const bodyUnder = (collector: PortCallCollector, audience: Redaction | undefined) =>
  Effect.flatMap(makeDiagnosticsRead({ collector, redaction: audience }), bodyOf);

const SENTINEL_ID = "ZQSENTINELID";

describe("a port-call row is projected before it is encoded (BEH-QD-915, BEH-QD-908, INV-QD-467)", () => {
  it.effect("an id the redaction erases is not in the body, and one it keeps is", () =>
    Effect.gen(function* () {
      const collector = yield* collectedRelationship(SENTINEL_ID);
      const paths = redaction({ resource: ResourceRedaction.Paths({ paths: ["title"] }) });
      const idOnly = redaction({ resource: ResourceRedaction.IdOnly() });

      const erased = yield* bodyUnder(collector, paths);
      const kept = yield* bodyUnder(collector, idOnly);
      const whole = yield* bodyUnder(collector, NO_REDACTION);
      const unstated = yield* bodyUnder(collector, undefined);

      assert.notInclude(erased, SENTINEL_ID);
      // The allowlisted values survive: the port's name and the relation asked.
      assert.include(erased, "RelationshipResolver");
      assert.include(erased, "owner");
      assert.include(kept, SENTINEL_ID);
      assert.include(whole, SENTINEL_ID);
      // No redaction stated is the whole row.
      assert.include(unstated, SENTINEL_ID);
    }));

  it.effect("the erased row is still one call, and it decodes", () =>
    Effect.gen(function* () {
      const collector = yield* collectedRelationship(SENTINEL_ID);

      const body = decoded(
        yield* bodyUnder(collector, redaction({ resource: ResourceRedaction.Paths({ paths: [] }) })),
      );

      assert.strictEqual(body.portCalls?.calls.length, 1);
      assert.notProperty(body.portCalls?.calls[0]?.fields ?? {}, "resourceId");
      assert.strictEqual(body.portCalls?.calls[0]?.fields["relation"], "owner");
    }));
});

describe("a failed wiring build crosses with no words (BEH-QD-915)", () => {
  const BUILD_SENTINEL = "ZQSENTINELBUILD";

  it.effect("a layer that fails with text reads as Failed and the text is not in the body", () =>
    Effect.gen(function* () {
      const failing = Layer.effectDiscard(Effect.fail(`${BUILD_SENTINEL} postgres://user:pw@host/db`));
      const read = yield* makeDiagnosticsRead({ layer: failing });

      const text = yield* bodyOf(read);

      assert.notInclude(text, BUILD_SENTINEL);
      assert.notInclude(text, "postgres");
      assert.deepStrictEqual(JSON.parse(text).wiring, { _tag: "Failed" });
      assert.deepStrictEqual(decoded(text).wiring, { _tag: "Failed" });
    }));

  it.effect("a layer that dies reads as Failed too, and the other reads carry on", () =>
    Effect.gen(function* () {
      const collector = collectPortCalls();
      const dying = Layer.effectDiscard(Effect.die(new Error(BUILD_SENTINEL)));
      const read = yield* makeDiagnosticsRead({ layer: dying, collector });

      const text = yield* bodyOf(read);

      assert.notInclude(text, BUILD_SENTINEL);
      assert.deepStrictEqual(decoded(text).wiring, { _tag: "Failed" });
      assert.strictEqual(decoded(text).portCalls?.calls.length, 0);
    }));
});

/** One call row with the given outcome, in the shape a collector writes it. */
const callWith = (spanId: string, extra: Partial<RelationshipCall>): RelationshipCall => ({
  _tag: "RelationshipResolver",
  span: "qadi.relationship",
  traceId: "trace",
  spanId,
  at: 10,
  durationMillis: 4,
  subjectId: "alice",
  relation: "owner",
  ...extra,
});

describe("a call's outcome and the evaluation rows cross the wire (ADR-QD-246, DVEXP-03)", () => {
  const log: PortCallLog = {
    calls: [
      callWith("answered", { outcome: PortCallOutcome.Answered() }),
      callWith("error", { outcome: PortCallOutcome.Failed({ kind: "Error" }) }),
      callWith("defect", { outcome: PortCallOutcome.Failed({ kind: "Defect" }) }),
      callWith("interrupted", { outcome: PortCallOutcome.Failed({ kind: "Interrupted" }) }),
      // In flight: no duration and no outcome.
      callWith("inflight", { durationMillis: undefined }),
    ],
    dropped: 0,
    capacity: 10,
    evaluations: [
      { spanId: "ev-done", at: 10, durationMillis: 7, outcome: PortCallOutcome.Answered() },
      { spanId: "ev-failed", at: 20, durationMillis: 3, outcome: PortCallOutcome.Failed({ kind: "Error" }) },
      { spanId: "ev-open", at: 30 },
    ],
  };
  const collectorOf = (one: PortCallLog): PortCallCollector => ({
    layer: Layer.empty,
    snapshot: Effect.succeed(one),
  });

  it.effect("the body is exactly the outcome tags and kinds, the timing and nothing else", () =>
    Effect.gen(function* () {
      const read = yield* makeDiagnosticsRead({ collector: collectorOf(log) });

      const portCalls = JSON.parse(yield* bodyOf(read)).portCalls;

      const base = { _tag: "RelationshipResolver", span: "qadi.relationship", at: 10, traceId: "trace" };
      const fields = { subjectId: "alice", relation: "owner" };
      assert.deepStrictEqual(portCalls, {
        calls: [
          { ...base, durationMillis: 4, outcome: { _tag: "Answered" }, spanId: "answered", fields },
          { ...base, durationMillis: 4, outcome: { _tag: "Failed", kind: "Error" }, spanId: "error", fields },
          { ...base, durationMillis: 4, outcome: { _tag: "Failed", kind: "Defect" }, spanId: "defect", fields },
          { ...base, durationMillis: 4, outcome: { _tag: "Failed", kind: "Interrupted" }, spanId: "interrupted", fields },
          { ...base, spanId: "inflight", fields },
        ],
        evaluations: [
          { spanId: "ev-done", at: 10, durationMillis: 7, outcome: { _tag: "Answered" } },
          { spanId: "ev-failed", at: 20, durationMillis: 3, outcome: { _tag: "Failed", kind: "Error" } },
          { spanId: "ev-open", at: 30 },
        ],
        dropped: 0,
        capacity: 10,
      });
    }));

  it.effect("a log no collector made has no evaluations key", () =>
    Effect.gen(function* () {
      const { evaluations: _, ...bare } = log;
      const read = yield* makeDiagnosticsRead({ collector: collectorOf(bare) });

      assert.notProperty(JSON.parse(yield* bodyOf(read)).portCalls, "evaluations");
    }));

  it.effect("what the body carries decodes back to the same rows", () =>
    Effect.gen(function* () {
      const read = yield* makeDiagnosticsRead({ collector: collectorOf(log) });

      const body = decoded(yield* bodyOf(read));

      assert.deepStrictEqual(
        body.portCalls?.calls.map((call) => call.outcome),
        [
          { _tag: "Answered" },
          { _tag: "Failed", kind: "Error" },
          { _tag: "Failed", kind: "Defect" },
          { _tag: "Failed", kind: "Interrupted" },
          undefined,
        ],
      );
      assert.strictEqual(body.portCalls?.evaluations?.length, 3);
    }));

  const withPortCalls = (inside: string): string =>
    `{"wiring":{"_tag":"NotHanded"},"activity":[],"portCalls":{"calls":[],"dropped":0,"capacity":1${inside}}}`;
  const failedCall = (outcome: string): string =>
    `"calls":[{"_tag":"AttributeResolver","span":"s","at":1,"traceId":"t","spanId":"i","outcome":${outcome},"fields":{}}]`;

  it("an outcome whose kind is outside the three is Malformed", () => {
    const body = `{"wiring":{"_tag":"NotHanded"},"activity":[],"portCalls":{${failedCall('{"_tag":"Failed","kind":"Timeout"}')},"dropped":0,"capacity":1}}`;

    const result = decodeDiagnostics(body);

    assert.isTrue(Result.isFailure(result));
    if (Result.isFailure(result)) assert.strictEqual(result.failure._tag, "Malformed");
  });

  it("an outcome that carries text is Malformed", () => {
    const body = `{"wiring":{"_tag":"NotHanded"},"activity":[],"portCalls":{${failedCall('{"_tag":"Failed","kind":"Error","message":"boom"}')},"dropped":0,"capacity":1}}`;

    const result = decodeDiagnostics(body);

    assert.isTrue(Result.isFailure(result));
    if (Result.isFailure(result)) assert.strictEqual(result.failure._tag, "Malformed");
  });

  it("an evaluation row with an extra key is Malformed", () => {
    const result = decodeDiagnostics(withPortCalls(',"evaluations":[{"spanId":"e","at":1,"extra":true}]'));

    assert.isTrue(Result.isFailure(result));
    if (Result.isFailure(result)) assert.strictEqual(result.failure._tag, "Malformed");
  });

  it("an evaluation row with an outcome kind outside the three is Malformed", () => {
    const result = decodeDiagnostics(
      withPortCalls(',"evaluations":[{"spanId":"e","at":1,"outcome":{"_tag":"Failed","kind":"Timeout"}}]'),
    );

    assert.isTrue(Result.isFailure(result));
    if (Result.isFailure(result)) assert.strictEqual(result.failure._tag, "Malformed");
  });

  it("an evaluation row that states its timing and outcome decodes", () => {
    const result = decodeDiagnostics(
      withPortCalls(',"evaluations":[{"spanId":"e","at":1,"durationMillis":2,"outcome":{"_tag":"Answered"}}]'),
    );

    assert.isTrue(Result.isSuccess(result));
  });
});

describe("a body the wire does not state is refused, never thrown (BEH-QD-915)", () => {
  const valid = '{"wiring":{"_tag":"NotHanded"},"activity":[]}';

  it("a valid body decodes", () => {
    assert.isTrue(Result.isSuccess(decodeDiagnostics(valid)));
  });

  it("text that is not JSON is NotJson", () => {
    const result = decodeDiagnostics("{not json");

    assert.isTrue(Result.isFailure(result));
    if (Result.isFailure(result)) assert.strictEqual(result.failure._tag, "NotJson");
  });

  it("a body nested past the decode bound is TooDeep", () => {
    const deep = "[".repeat(MAX_DECODE_DEPTH + 1) + "0" + "]".repeat(MAX_DECODE_DEPTH + 1);

    const result = decodeDiagnostics(deep);

    assert.isTrue(Result.isFailure(result));
    if (Result.isFailure(result)) assert.strictEqual(result.failure._tag, "TooDeep");
  });

  it("an undeclared top-level key is Malformed", () => {
    const result = decodeDiagnostics('{"wiring":{"_tag":"NotHanded"},"activity":[],"extra":1}');

    assert.isTrue(Result.isFailure(result));
    if (Result.isFailure(result)) assert.strictEqual(result.failure._tag, "Malformed");
  });

  it.each([["development"], ["production"]] as const)("a body naming the deployment %s decodes to that key (ADR-QD-249)", (name) => {
    const result = decodeDiagnostics(`{"wiring":{"_tag":"NotHanded"},"activity":[],"deployment":"${name}"}`);

    assert.isTrue(Result.isSuccess(result));
    if (Result.isSuccess(result)) assert.strictEqual(result.success.deployment, name);
  });

  it.each([['"deployment":"staging"'], ['"deployment":1'], ['"deployment":null'], ['"deployment":"Development"']])(
    "a body whose deployment is not development or production is Malformed: %s (ADR-QD-249)",
    (key) => {
      const result = decodeDiagnostics(`{"wiring":{"_tag":"NotHanded"},"activity":[],${key}}`);

      assert.isTrue(Result.isFailure(result));
      if (Result.isFailure(result)) assert.strictEqual(result.failure._tag, "Malformed");
    },
  );

  it("a body with a valid deployment and one undeclared key is still Malformed (ADR-QD-249)", () => {
    const result = decodeDiagnostics('{"wiring":{"_tag":"NotHanded"},"activity":[],"deployment":"development","stage":"x"}');

    assert.isTrue(Result.isFailure(result));
    if (Result.isFailure(result)) assert.strictEqual(result.failure._tag, "Malformed");
  });

  it("a body with both identity keys decodes, and one with neither still does (ADR-QD-245, DVPRE-01)", () => {
    const both = decodeDiagnostics('{"wiring":{"_tag":"NotHanded"},"activity":[],"environment":"Server","epoch":7}');

    assert.isTrue(Result.isSuccess(both));
    assert.isTrue(Result.isSuccess(decodeDiagnostics(valid)));
  });

  it.each([
    ['"environment":1'],
    ['"epoch":"x"'],
    ['"epoch":null'],
  ])("an identity key of the wrong type, %s, is Malformed (ADR-QD-245, DVPRE-01)", (key) => {
    const result = decodeDiagnostics(`{"wiring":{"_tag":"NotHanded"},"activity":[],${key}}`);

    assert.isTrue(Result.isFailure(result));
    if (Result.isFailure(result)) assert.strictEqual(result.failure._tag, "Malformed");
  });

  it("a Failed that carries a reason is Malformed", () => {
    const result = decodeDiagnostics('{"wiring":{"_tag":"Failed","reason":"boom"},"activity":[]}');

    assert.isTrue(Result.isFailure(result));
    if (Result.isFailure(result)) assert.strictEqual(result.failure._tag, "Malformed");
  });

  it("a call whose field is not a span value is Malformed", () => {
    const call =
      '{"_tag":"AttributeResolver","span":"s","at":1,"traceId":"t","spanId":"i","fields":{"value":{"a":1}}}';
    const body = `{"wiring":{"_tag":"NotHanded"},"activity":[],"portCalls":{"calls":[${call}],"dropped":0,"capacity":1}}`;

    const result = decodeDiagnostics(body);

    assert.isTrue(Result.isFailure(result));
    if (Result.isFailure(result)) assert.strictEqual(result.failure._tag, "Malformed");
  });
});

describe("the body holds no planted id, for generated rows (BEH-QD-915, INV-QD-467)", () => {
  const rowOf = (
    resourceId: string,
    relation: string,
    outcome?: PortCallOutcome,
  ): RelationshipCall => ({
    _tag: "RelationshipResolver",
    span: "qadi.relationship",
    traceId: "trace",
    spanId: "span",
    at: 1,
    durationMillis: 1,
    ...(outcome === undefined ? {} : { outcome }),
    subjectId: "alice",
    relation,
    resourceId,
  });
  const logOf = (
    rows: ReadonlyArray<RelationshipCall>,
    evaluations?: ReadonlyArray<EvaluationRow>,
  ): PortCallLog => ({
    calls: rows,
    dropped: 0,
    capacity: 10,
    ...(evaluations === undefined ? {} : { evaluations }),
  });
  const collectorOf = (log: PortCallLog): PortCallCollector => ({
    layer: Layer.empty,
    snapshot: Effect.succeed(log),
  });
  const bodyOfLog = (log: PortCallLog, audience: Redaction): string =>
    Effect.runSync(Effect.scoped(bodyUnder(collectorOf(log), audience)));

  const relations = FastCheck.stringMatching(/^[a-z]{1,12}$/);
  const ids = FastCheck.stringMatching(/^[0-9a-f]{4,16}$/).map((hex) => `ZQSENTINEL${hex}`);
  const audiences = FastCheck.constantFrom(
    redaction({ resource: ResourceRedaction.Paths({ paths: ["title"] }) }),
    redaction({ resource: ResourceRedaction.Paths({ paths: [] }) }),
  );
  /** An outcome, or none: a call in flight has none. */
  const outcomes = FastCheck.option(
    FastCheck.oneof(
      FastCheck.constant(PortCallOutcome.Answered()),
      FastCheck.constantFrom("Error", "Defect", "Interrupted").map((kind) => PortCallOutcome.Failed({ kind })),
    ),
    { nil: undefined },
  );
  const evaluationRows = FastCheck.array(
    FastCheck.record({
      spanId: FastCheck.stringMatching(/^span-[0-9a-f]{4,16}$/),
      at: FastCheck.nat(),
      outcome: outcomes,
      durationMillis: FastCheck.option(FastCheck.nat(), { nil: undefined }),
    }),
    { maxLength: 6 },
  );

  it("no planted id is in a body whose rows and evaluation rows carry outcomes, and every span id and relation is", () => {
    FastCheck.assert(
      FastCheck.property(
        FastCheck.array(FastCheck.tuple(ids, relations, outcomes), { minLength: 1, maxLength: 6 }),
        evaluationRows,
        audiences,
        (triples, evaluations, audience) => {
          const text = bodyOfLog(
            logOf(
              triples.map(([id, relation, outcome]) => rowOf(id, relation, outcome)),
              evaluations,
            ),
            audience,
          );
          return (
            triples.every(([id]) => !text.includes(id)) &&
            triples.every(([, relation]) => text.includes(relation)) &&
            evaluations.every((row) => text.includes(row.spanId))
          );
        },
      ),
      { numRuns: 100 },
    );
  });

  it("no generated resource id is in the body, and every relation name is", () => {
    FastCheck.assert(
      FastCheck.property(
        FastCheck.array(FastCheck.tuple(ids, relations), { minLength: 1, maxLength: 6 }),
        audiences,
        (pairs, audience) => {
          const text = bodyOfLog(
            logOf(pairs.map(([id, relation]) => rowOf(id, relation))),
            audience,
          );
          return (
            pairs.every(([id]) => !text.includes(id)) &&
            pairs.every(([, relation]) => text.includes(relation))
          );
        },
      ),
      { numRuns: 100 },
    );
  });

  it("the same rows under IdOnly carry every id: the check above is not vacuous", () => {
    FastCheck.assert(
      FastCheck.property(
        FastCheck.array(FastCheck.tuple(ids, relations), { minLength: 1, maxLength: 6 }),
        (pairs) => {
          const text = bodyOfLog(
            logOf(pairs.map(([id, relation]) => rowOf(id, relation))),
            redaction({ resource: ResourceRedaction.IdOnly() }),
          );
          return pairs.every(([id]) => text.includes(id));
        },
      ),
      { numRuns: 100 },
    );
  });
});
