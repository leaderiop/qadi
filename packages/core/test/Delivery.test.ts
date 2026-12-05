/**
 * Delivery: every record reaches every sink through `deliverRecord`, projected by the redaction
 * that sink declares (BEH-QD-906, ADR-QD-235).
 *
 * Each row drives a real evaluation under a real sink layer and reads what the sink was handed,
 * so a path that skipped the projection would show here and not only in `Redaction.test.ts`,
 * which judges the projection alone.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Result from "effect/Result";
import { isAllowed } from "../src/Decision.ts";
import { DecisionSink } from "../src/DecisionSink.ts";
import type { SinkRecord } from "../src/DecisionRecord.ts";
import { DecisionRecord, Withheld } from "../src/DecisionRecord.ts";
import { decisionSinkForwarding } from "../src/DecisionSinkForwarding.ts";
import { evaluate } from "../src/Evaluate.ts";
import { permission } from "../src/Permission.ts";
import * as P from "../src/Policy.ts";
import { redaction, ResourceRedaction } from "../src/Redaction.ts";
import { decodeSinkRecord } from "../src/SinkCodec.ts";
import { REDACTION_FAILED } from "../src/SinkEmit.ts";
import { collectingLogger, subjectWith, testLayer } from "./helpers.ts";

const read = permission("doc", "read");
const policy = P.hasPermission(read);
const denied = subjectWith({});
const titleOnly = redaction({ resource: ResourceRedaction.Paths({ paths: ["title"] }) });

/** A forwarding sink that keeps what `send` is handed, decoded back to a record. */
const forwardingInto = (sent: Array<SinkRecord>, options?: { readonly redaction?: typeof titleOnly }) =>
  decisionSinkForwarding({
    ...options,
    send: (encoded) =>
      Effect.sync(() => {
        const decoded = decodeSinkRecord(encoded);
        if (Result.isSuccess(decoded)) sent.push(decoded.success);
      }),
  });

const decisionRow = (sent: ReadonlyArray<SinkRecord>): DecisionRecord => {
  const [row] = sent;
  assert.instanceOf(row, DecisionRecord);
  if (!(row instanceof DecisionRecord)) throw new Error("not a decision row");
  return row;
};

describe("a record reaches a redacting forwarding sink projected (BEH-QD-906, INV-QD-467)", () => {
  it.effect("the sink gets the allowlisted resource and a stated erasure, the caller gets the full decision", () =>
    Effect.gen(function* () {
      const sent: Array<SinkRecord> = [];
      const decision = yield* evaluate(policy, {
        resource: { id: "doc-1", title: "Plan", clearance: "top" },
      }).pipe(Effect.provide(forwardingInto(sent, { redaction: titleOnly })));

      const row = decisionRow(sent);
      assert.deepStrictEqual(row.resource, { title: "Plan" });
      assert.isDefined(row.erased);
      // The caller is not a sink: its decision keeps its trace.
      assert.isFalse(isAllowed(decision));
      assert.isDefined(decision.trace);
    }).pipe(Effect.provide(testLayer(denied))));

  it.effect("a forwarding sink that declares nothing receives the record unchanged", () =>
    Effect.gen(function* () {
      const sent: Array<SinkRecord> = [];
      yield* evaluate(policy, {
        resource: { id: "doc-1", title: "Plan", clearance: "top" },
      }).pipe(Effect.provide(forwardingInto(sent)));

      const row = decisionRow(sent);
      assert.deepStrictEqual(row.resource, { id: "doc-1", title: "Plan", clearance: "top" });
      assert.isUndefined(row.erased);
    }).pipe(Effect.provide(testLayer(denied))));
});

describe("a failed projection delivers the minimal record and says so once (BEH-QD-909, INV-QD-468)", () => {
  it.effect("a throwing getter on a kept key sends the minimal record with one fixed report", () =>
    Effect.gen(function* () {
      const SECRET = "ZQSENTINEL-resource-text";
      const hostile = {
        id: SECRET,
        get title(): string {
          throw new Error(SECRET);
        },
      };
      const sent: Array<SinkRecord> = [];
      const logs = collectingLogger();

      yield* evaluate(policy, { resource: hostile }).pipe(
        Effect.provide(Layer.merge(forwardingInto(sent, { redaction: titleOnly }), logs.layer)),
      );

      const row = decisionRow(sent);
      assert.deepStrictEqual(row.outcome, new Withheld({ kept: "Deny" }));
      assert.isFalse("resource" in row);
      assert.deepStrictEqual(row.erased, { total: true });

      const reports = logs.lines.filter((line) => String(line.message).includes("redaction failed"));
      assert.strictEqual(reports.length, 1);
      assert.deepStrictEqual(reports[0]?.message, [REDACTION_FAILED]);
      assert.strictEqual(REDACTION_FAILED, "qadi: a record's redaction failed; the sink received the minimal record");
      assert.isFalse(JSON.stringify(logs.lines).includes(SECRET));
    }).pipe(Effect.provide(testLayer(denied))));

  it.effect("a sink whose declared redaction cannot be read is contained and the decision is unchanged", () =>
    Effect.gen(function* () {
      const handed: Array<SinkRecord> = [];
      const sink = Layer.succeed(DecisionSink, {
        get redaction(): typeof titleOnly {
          throw new Error("redaction getter");
        },
        record: (record) => Effect.sync(() => void handed.push(record)),
      });
      const logs = collectingLogger();

      const decision = yield* evaluate(policy).pipe(Effect.provide(Layer.merge(sink, logs.layer)));

      assert.isFalse(isAllowed(decision));
      assert.deepStrictEqual(handed, []);
      assert.strictEqual(logs.lines.length, 1);
    }).pipe(Effect.provide(testLayer(denied))));
});
