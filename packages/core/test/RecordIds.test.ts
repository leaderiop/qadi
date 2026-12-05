import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import type * as Tracer from "effect/Tracer";
import { attributeResolverPort } from "../src/AttributeResolver.ts";
import type { SinkRecord } from "../src/DecisionRecord.ts";
import { DecisionSink } from "../src/DecisionSink.ts";
import { evaluate } from "../src/Evaluate.ts";
import * as M from "../src/Matcher.ts";
import { obligation } from "../src/Obligation.ts";
import { permission } from "../src/Permission.ts";
import * as P from "../src/Policy.ts";
import { declaredPolicies, definePolicies } from "../src/PolicyCatalog.ts";
import { PortReply } from "../src/PortDescription.ts";
import { scriptedPort } from "../src/PortDoubles.ts";
import * as Qadi from "../src/Qadi.ts";
import { collectingTracer, subjectWith, testLayer } from "./helpers.ts";

const read = permission("doc", "read");
const owner = subjectWith({ id: "u1", permissions: ["doc:read"] });
const stranger = subjectWith({ id: "u2" });
const audit = obligation("log-access", { channel: "audit" });

/** A real sink that collects every record it is handed. */
const collecting = () => {
  const rows: Array<SinkRecord> = [];
  const sink = Layer.succeed(DecisionSink, {
    record: (row) => Effect.sync(() => void rows.push(row)),
  });
  return { rows, sink };
};

const idsOf = (span: Tracer.Span | undefined) => ({
  traceId: span?.traceId,
  spanId: span?.spanId,
});

describe("a record names the span it was made under (BEH-QD-903)", () => {
  it.effect("a denial's decision record carries the evaluate span's trace and span ids", () =>
    Effect.gen(function* () {
      const { rows, sink } = collecting();
      const spans: Array<Tracer.Span> = [];
      yield* evaluate(P.hasPermission(read)).pipe(
        Effect.provide(Layer.mergeAll(sink, collectingTracer(spans), testLayer(stranger))),
      );
      const evaluateSpan = spans.find((s) => s.name === "qadi.evaluate");
      assert.isDefined(evaluateSpan);
      const [row] = rows;
      assert.strictEqual(row?._tag, "Decision");
      if (row?._tag !== "Decision") return;
      assert.strictEqual(row.outcome._tag, "Decided");
      assert.deepStrictEqual({ traceId: row.traceId, spanId: row.spanId }, idsOf(evaluateSpan));
    }));

  it.effect("a failed evaluation's record carries the same span's ids", () =>
    Effect.gen(function* () {
      const { rows, sink } = collecting();
      const spans: Array<Tracer.Span> = [];
      const broken = scriptedPort(attributeResolverPort, () => PortReply.fail("down")).layer;
      const result = yield* Effect.result(
        evaluate(P.hasAttribute("risk", M.gte(1))).pipe(
          Effect.provide(
            Layer.mergeAll(sink, collectingTracer(spans), testLayer(owner, { AttributeResolver: broken })),
          ),
        ),
      );
      assert.strictEqual(result._tag, "Failure");
      const [row] = rows;
      assert.strictEqual(row?._tag, "Decision");
      if (row?._tag !== "Decision") return;
      assert.strictEqual(row.outcome._tag, "Failed");
      const evaluateSpan = spans.find((s) => s.name === "qadi.evaluate");
      assert.deepStrictEqual({ traceId: row.traceId, spanId: row.spanId }, idsOf(evaluateSpan));
    }));

  it.effect("an obligation record carries the discharge span's ids, and its decision's evaluationId", () =>
    Effect.gen(function* () {
      const { rows, sink } = collecting();
      const spans: Array<Tracer.Span> = [];
      yield* Effect.void.pipe(
        Qadi.enforce(P.obliged(audit, P.hasPermission(read)), { onObligations: () => Effect.void }),
        Effect.provide(Layer.mergeAll(sink, collectingTracer(spans), testLayer(owner))),
      );
      const decision = rows.find((r) => r._tag === "Decision");
      const obligations = rows.find((r) => r._tag === "Obligations");
      assert.isDefined(decision);
      assert.isDefined(obligations);
      if (decision?._tag !== "Decision" || obligations?._tag !== "Obligations") return;
      const discharge = spans.find((s) => s.name === "qadi.discharge");
      assert.isDefined(discharge);
      assert.deepStrictEqual(
        { traceId: obligations.traceId, spanId: obligations.spanId },
        idsOf(discharge),
      );
      assert.strictEqual(obligations.evaluationId, decision.evaluationId);
      // The decision keeps the evaluate span's ids: the two records name two spans.
      assert.notStrictEqual(decision.spanId, obligations.spanId);
    }));

  it.effect("with the default tracer neither record has a traceId or spanId key", () =>
    Effect.gen(function* () {
      const { rows, sink } = collecting();
      yield* Effect.void.pipe(
        Qadi.enforce(P.obliged(audit, P.hasPermission(read)), { onObligations: () => Effect.void }),
        Effect.provide(Layer.mergeAll(sink, testLayer(owner))),
      );
      assert.strictEqual(rows.length, 2);
      for (const row of rows) {
        assert.isFalse(Object.hasOwn(row, "traceId"));
        assert.isFalse(Object.hasOwn(row, "spanId"));
      }
    }));

  it.effect("evaluationId is unchanged and the only id key besides the span ids", () =>
    Effect.gen(function* () {
      const { rows, sink } = collecting();
      const spans: Array<Tracer.Span> = [];
      const decided = yield* evaluate(P.hasPermission(read)).pipe(
        Effect.provide(Layer.mergeAll(sink, collectingTracer(spans), testLayer(owner))),
      );
      const [row] = rows;
      assert.strictEqual(row?._tag, "Decision");
      if (row?._tag !== "Decision") return;
      assert.strictEqual(row.evaluationId, decided.evaluationId);
      const idKeys = Object.keys(row).filter((k) => /id$/i.test(k) && k !== "subjectId");
      assert.deepStrictEqual(idKeys.sort(), ["evaluationId", "spanId", "traceId"]);
    }));
});

describe("a decision record names its policy only from declared catalogs (BEH-QD-904)", () => {
  // The policy the enforcing entry point decides is the obliged one, so that is what a catalog declares.
  const policy = P.obliged(audit, P.hasPermission(read));
  const catalog = definePolicies({ readDoc: policy });

  const recordsFor = (declared: ReturnType<typeof declaredPolicies> | undefined, subject = owner) =>
    Effect.gen(function* () {
      const { rows, sink } = collecting();
      yield* Effect.void.pipe(
        Qadi.enforce(policy, { onObligations: () => Effect.void }),
        Effect.provide(
          Layer.mergeAll(sink, testLayer(subject), ...(declared === undefined ? [] : [declared])),
        ),
      );
      return rows;
    });

  it.effect("a declared policy's decision record carries the catalog's ref, and the obligation record none", () =>
    Effect.gen(function* () {
      const rows = yield* recordsFor(declaredPolicies(catalog));
      const decision = rows.find((r) => r._tag === "Decision");
      const obligations = rows.find((r) => r._tag === "Obligations");
      assert.strictEqual(decision?._tag === "Decision" ? decision.policyRef : undefined, catalog.ref("readDoc"));
      assert.isDefined(obligations);
      assert.isFalse(Object.hasOwn(obligations ?? {}, "policyRef"));
    }));

  it.effect("with no DeclaredPolicies a decision record has no policyRef key", () =>
    Effect.gen(function* () {
      const rows = yield* recordsFor(undefined);
      assert.strictEqual(rows.length, 2);
      for (const row of rows) assert.isFalse(Object.hasOwn(row, "policyRef"));
    }));

  it.effect("an ambiguous declaration leaves the key off", () =>
    Effect.gen(function* () {
      const twice = definePolicies({ first: policy, second: policy });
      const rows = yield* recordsFor(declaredPolicies(twice));
      for (const row of rows) assert.isFalse(Object.hasOwn(row, "policyRef"));
    }));

  it.effect("a failed evaluation's record carries the ref as well", () =>
    Effect.gen(function* () {
      const { rows, sink } = collecting();
      const attribute = P.hasAttribute("risk", M.gte(1));
      const broken = scriptedPort(attributeResolverPort, () => PortReply.fail("down")).layer;
      const named = definePolicies({ risk: attribute });
      yield* Effect.result(
        evaluate(attribute).pipe(
          Effect.provide(
            Layer.mergeAll(sink, declaredPolicies(named), testLayer(owner, { AttributeResolver: broken })),
          ),
        ),
      );
      const [row] = rows;
      assert.strictEqual(row?._tag === "Decision" ? row.policyRef : undefined, named.ref("risk"));
    }));
});
