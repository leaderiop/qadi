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
import {
  AttributeResolver,
  currentSubjectLayer,
  evaluate,
  evaluationIdSequential,
  gte,
  hasAttribute,
  makeSubject,
  portsLayer,
  RelationshipResolverNever,
  CustomPredicateNone,
  DecisionHistoryUnknown,
} from "@qadi/core";
import type { Policy } from "@qadi/core";
import {
  decodeDiagnostics,
  makeDiagnosticsRead,
  type DiagnosticsWire,
} from "../../src/model/DiagnosticsWire.ts";
import { collectPortCalls } from "../../src/model/PortCalls.ts";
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
