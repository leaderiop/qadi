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
import * as Predicate from "effect/Predicate";
import * as Result from "effect/Result";
import { isAllowed } from "../src/Decision.ts";
import { decisionCacheLayer } from "../src/DecisionCache.ts";
import { makeDecisionLog } from "../src/DecisionLog.ts";
import { DecisionSink } from "../src/DecisionSink.ts";
import type { SinkRecord } from "../src/DecisionRecord.ts";
import { DecisionRecord, Withheld } from "../src/DecisionRecord.ts";
import { decisionSinkAll, decisionSinkForwarding } from "../src/DecisionSinkForwarding.ts";
import { evaluate } from "../src/Evaluate.ts";
import * as M from "../src/Matcher.ts";
import { permission } from "../src/Permission.ts";
import * as P from "../src/Policy.ts";
import { NO_REDACTION, redaction, ResourceRedaction } from "../src/Redaction.ts";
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

/** A sink with a declared redaction that keeps every record it is handed. */
const keeping = (handed: Array<SinkRecord>, declared?: typeof titleOnly) =>
  Layer.succeed(DecisionSink, {
    ...(declared === undefined ? {} : { redaction: declared }),
    record: (record) => Effect.sync(() => void handed.push(record)),
  });

const idOnly = redaction({ resource: ResourceRedaction.IdOnly() });
const wholeResource = { id: "doc-1", title: "Plan", clearance: "top" };

describe("a composite delivers per member, composite redaction first (BEH-QD-906, INV-QD-467)", () => {
  it.effect("each member receives the composite's projection projected again by its own, erasures counted once", () =>
    Effect.gen(function* () {
      const audit: Array<SinkRecord> = [];
      const devtools: Array<SinkRecord> = [];

      yield* evaluate(policy, { resource: wholeResource }).pipe(
        Effect.provide(decisionSinkAll([keeping(audit), keeping(devtools, titleOnly)], { redaction: idOnly })),
      );

      const forAudit = decisionRow(audit);
      assert.deepStrictEqual(forAudit.resource, { id: "doc-1" });
      assert.deepStrictEqual(forAudit.erased, { resourceFields: 2 });

      const forDevtools = decisionRow(devtools);
      assert.deepStrictEqual(forDevtools.resource ?? {}, {});
      // The composite's two lost fields, not counted again, plus the id this member erases,
      // which `Redaction` counts as a field and as the resource id (BEH-QD-907).
      assert.deepStrictEqual(forDevtools.erased, { resourceFields: 3, resourceId: 1 });
    }).pipe(Effect.provide(testLayer(denied))));

  it.effect("a member with the composite's own nested allowlist adds no erasure", () =>
    Effect.gen(function* () {
      const nested = redaction({ resource: ResourceRedaction.Paths({ paths: ["meta.owner", "title"] }) });
      const resource = { id: "doc-1", meta: { owner: "ann", ssn: "S" }, title: "Plan" };
      const alone: Array<SinkRecord> = [];
      const composed: Array<SinkRecord> = [];

      yield* evaluate(policy, { resource }).pipe(Effect.provide(keeping(alone, nested)));
      yield* evaluate(policy, { resource }).pipe(
        Effect.provide(decisionSinkAll([keeping(composed, nested)], { redaction: nested })),
      );

      assert.deepStrictEqual(decisionRow(composed).erased, decisionRow(alone).erased);
    }).pipe(Effect.provide(testLayer(denied))));

  it.effect("a member whose record dies does not stop the members after it, and they still get projections", () =>
    Effect.gen(function* () {
      const after: Array<SinkRecord> = [];
      const dying = Layer.succeed(DecisionSink, { record: () => Effect.die(new Error("member defect")) });

      yield* evaluate(policy, { resource: wholeResource }).pipe(
        Effect.provide(decisionSinkAll([dying, keeping(after, titleOnly)])),
      );

      assert.deepStrictEqual(decisionRow(after).resource, { title: "Plan" });
    }).pipe(Effect.provide(testLayer(denied))));

  it.effect("a composite whose own projection fails hands every member the minimal record and reports once", () =>
    Effect.gen(function* () {
      const hostile = {
        id: "doc-1",
        get title(): string {
          throw new Error("hostile getter");
        },
      };
      const plain: Array<SinkRecord> = [];
      const redacting: Array<SinkRecord> = [];
      const logs = collectingLogger();

      yield* evaluate(policy, { resource: hostile }).pipe(
        Effect.provide(
          Layer.merge(
            decisionSinkAll([keeping(plain), keeping(redacting, titleOnly)], { redaction: titleOnly }),
            logs.layer,
          ),
        ),
      );

      for (const handed of [plain, redacting]) {
        const row = decisionRow(handed);
        assert.deepStrictEqual(row.outcome, new Withheld({ kept: "Deny" }));
        assert.deepStrictEqual(row.erased, { total: true });
      }
      const reports = logs.lines.filter((line) => String(line.message).includes("redaction failed"));
      assert.strictEqual(reports.length, 1);
    }).pipe(Effect.provide(testLayer(denied))));

  it.effect("two concurrent evaluations deliver their own projection to one redacting sink", () =>
    Effect.gen(function* () {
      const handed: Array<SinkRecord> = [];
      yield* Effect.all(
        [
          evaluate(policy, { resource: { id: "a", title: "first", clearance: "x" } }),
          evaluate(policy, { resource: { id: "b", title: "second", clearance: "y" } }),
        ],
        { concurrency: 2 },
      ).pipe(Effect.provide(keeping(handed, titleOnly)));

      const resources = handed.map((record) => (record instanceof DecisionRecord ? record.resource : undefined));
      assert.sameDeepMembers(resources, [{ title: "first" }, { title: "second" }]);
    }).pipe(Effect.provide(testLayer(denied))));
});

describe("a decision log stores what its redaction allows (BEH-QD-906, BEH-QD-910)", () => {
  it.effect("the log's own layer stores projected records, and exposes the redaction it was made with", () =>
    Effect.gen(function* () {
      const log = yield* makeDecisionLog({ environment: "Server", redaction: titleOnly });
      assert.strictEqual(log.redaction, titleOnly);

      yield* evaluate(policy, { resource: wholeResource }).pipe(Effect.provide(log.layer));

      const stored = yield* log.snapshot;
      assert.strictEqual(stored.length, 1);
      assert.deepStrictEqual(decisionRow(stored.map((entry) => entry.record)).resource, { title: "Plan" });
    }).pipe(Effect.provide(testLayer(denied))));

  it.effect("a log made with no redaction reports NO_REDACTION", () =>
    Effect.gen(function* () {
      const log = yield* makeDecisionLog({ environment: "Server" });
      assert.strictEqual(log.redaction, NO_REDACTION);
    }));
});

describe("the evaluator and the cache read the real question (INV-QD-469)", () => {
  const needsClearance = P.hasResourceAttribute("clearance", M.eq(M.literal("top")));

  it.effect("a policy reading an erased field still decides on it, and a cached second ask answers the same", () =>
    Effect.gen(function* () {
      const log = yield* makeDecisionLog({ environment: "Server", redaction: titleOnly });

      const [first, second, other] = yield* Effect.gen(function* () {
        const first = yield* evaluate(needsClearance, { resource: wholeResource });
        const second = yield* evaluate(needsClearance, { resource: wholeResource });
        const other = yield* evaluate(needsClearance, { resource: { ...wholeResource, clearance: "low" } });
        return [first, second, other] as const;
      }).pipe(Effect.provide(Layer.mergeAll(log.layer, decisionCacheLayer())));

      assert.isTrue(isAllowed(first));
      assert.isTrue(isAllowed(second));
      assert.isFalse(isAllowed(other));

      const stored = yield* log.snapshot;
      assert.strictEqual(stored.length, 3);
      for (const entry of stored) {
        const resource = entry.record instanceof DecisionRecord ? entry.record.resource : undefined;
        assert.isFalse(Predicate.hasProperty(resource, "clearance"));
      }
    }).pipe(Effect.provide(testLayer(denied))));
});
