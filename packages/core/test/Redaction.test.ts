import { assert, describe, it } from "@effect/vitest";
import * as Result from "effect/Result";
import { Deny } from "../src/Decision.ts";
import type { DenyingTrace } from "../src/Decision.ts";
import { Decided, DecisionRecord } from "../src/DecisionRecord.ts";
import type { SinkRecord } from "../src/DecisionRecord.ts";
import { makeSubjectId } from "../src/Identity.ts";
import { permission } from "../src/Permission.ts";
import * as P from "../src/Policy.ts";
import {
  ERASED_TEXT,
  NO_REDACTION,
  ResourceRedaction,
  redactRecord,
  redaction,
} from "../src/Redaction.ts";
import { decodeSinkRecordString, encodeSinkRecordString } from "../src/SinkCodec.ts";

const read = permission("doc", "read");

/** A denying trace with one root reason. */
const denyTrace = (reason: string): DenyingTrace => ({
  policyTag: "HasPermission",
  allowed: false,
  reason,
  children: [],
  obligations: [],
});

/** A decision record over `resource`, denied with `reason`. */
const record = (
  resource: Readonly<Record<string, unknown>> | undefined,
  reason = "subject lacks permission 'doc:read'",
): DecisionRecord =>
  new DecisionRecord({
    evaluationId: "eval-1",
    at: 1000,
    subjectId: makeSubjectId("u1"),
    policy: P.hasPermission(read),
    ...(resource === undefined ? {} : { resource }),
    action: "read",
    outcome: new Decided({
      decision: new Deny({
        evaluationId: "eval-1",
        subjectId: makeSubjectId("u1"),
        durationMillis: 1,
        trace: denyTrace(reason),
      }),
    }),
  });

/** The decision record `redactRecord` gives, failing the test on any other kind. */
const decisionOf = (redacted: SinkRecord): DecisionRecord => {
  assert.strictEqual(redacted._tag, "Decision");
  if (redacted._tag !== "Decision") return assert.fail("not a decision record");
  return redacted;
};

const document = { id: "doc-1", title: "T", ssn: "S" };

describe("redaction(...) validates at construction (BEH-QD-906)", () => {
  it("an empty path, an empty segment and a duplicate path throw an error naming redaction", () => {
    for (const paths of [[""], ["a..b"], [".a"], ["a."], ["a", "a"]]) {
      assert.throws(
        () => redaction({ resource: ResourceRedaction.Paths({ paths }) }),
        /^redaction: /,
        JSON.stringify(paths),
      );
    }
  });

  it("a valid allowlist builds, and `Paths([])` is valid", () => {
    assert.doesNotThrow(() =>
      redaction({ resource: ResourceRedaction.Paths({ paths: ["title", "owner.name", "tags.*"] }) }),
    );
    assert.doesNotThrow(() => redaction({ resource: ResourceRedaction.Paths({ paths: [] }) }));
  });

  it("an allowlist is copied, so editing the host's array later cannot widen it", () => {
    const paths = ["title"];
    const built = redaction({ resource: ResourceRedaction.Paths({ paths }) });
    paths.push("ssn");
    const redacted = decisionOf(redactRecord(built, record(document)));
    assert.deepStrictEqual(redacted.resource, { title: "T" });
  });
});

describe("a record's resource is cut to an allowlist and counts what it lost (BEH-QD-906, BEH-QD-907)", () => {
  it("`Paths([title])` keeps title, drops id and ssn, and counts both fields and the id", () => {
    const redacted = decisionOf(
      redactRecord(redaction({ resource: ResourceRedaction.Paths({ paths: ["title"] }) }), record(document)),
    );
    assert.deepStrictEqual(redacted.resource, { title: "T" });
    assert.deepStrictEqual(redacted.erased, { resourceFields: 2, resourceId: 1 });
  });

  it("`IdOnly` keeps the id and nothing else", () => {
    const redacted = decisionOf(
      redactRecord(redaction({ resource: ResourceRedaction.IdOnly() }), record(document)),
    );
    assert.deepStrictEqual(redacted.resource, { id: "doc-1" });
    assert.deepStrictEqual(redacted.erased, { resourceFields: 2 });
  });

  it("`Whole` with `Kept` returns the same record object", () => {
    const original = record(document);
    assert.strictEqual(redactRecord(redaction(), original), original);
  });

  it("NO_REDACTION returns the record itself", () => {
    const original = record(document);
    assert.strictEqual(redactRecord(NO_REDACTION, original), original);
  });

  it("`Paths([])` keeps no field and erases the id", () => {
    const redacted = decisionOf(
      redactRecord(redaction({ resource: ResourceRedaction.Paths({ paths: [] }) }), record(document)),
    );
    assert.deepStrictEqual(redacted.resource, {});
    assert.deepStrictEqual(redacted.erased, { resourceFields: 3, resourceId: 1 });
  });

  it("`id` is kept only when it is listed", () => {
    const redacted = decisionOf(
      redactRecord(
        redaction({ resource: ResourceRedaction.Paths({ paths: ["id", "title"] }) }),
        record(document),
      ),
    );
    assert.deepStrictEqual(redacted.resource, { id: "doc-1", title: "T" });
    assert.deepStrictEqual(redacted.erased, { resourceFields: 1 });
  });

  it("a nested path reduces its top-level key, which counts as a field erased", () => {
    const redacted = decisionOf(
      redactRecord(
        redaction({ resource: ResourceRedaction.Paths({ paths: ["owner.name"] }) }),
        record({ owner: { name: "N", phone: "P" } }),
      ),
    );
    assert.deepStrictEqual(redacted.resource, { owner: { name: "N" } });
    assert.deepStrictEqual(redacted.erased, { resourceFields: 1 });
  });

  it("a resource with nothing to erase states no `erased`", () => {
    const redacted = decisionOf(
      redactRecord(
        redaction({ resource: ResourceRedaction.Paths({ paths: ["id", "title", "ssn"] }) }),
        record(document),
      ),
    );
    assert.deepStrictEqual(redacted.resource, document);
    assert.isUndefined(redacted.erased);
    assert.isFalse("erased" in redacted);
  });

  it("a record with no resource is left as it is", () => {
    const original = record(undefined);
    const redacted = decisionOf(
      redactRecord(redaction({ resource: ResourceRedaction.Paths({ paths: [] }) }), original),
    );
    assert.isUndefined(redacted.resource);
    assert.isUndefined(redacted.erased);
  });

  it("the projection is fresh data: the host's resource is never the record's", () => {
    const host = { id: "doc-1", tags: ["a"] };
    const redacted = decisionOf(
      redactRecord(
        redaction({ resource: ResourceRedaction.Paths({ paths: ["id", "tags"] }) }),
        record(host),
      ),
    );
    assert.deepStrictEqual(redacted.resource, host);
    assert.notStrictEqual(redacted.resource, host);
    assert.notStrictEqual(redacted.resource?.["tags"], host.tags);
  });

  it("the projected record encodes and decodes back to itself, with `erased` present", () => {
    const redacted = redactRecord(
      redaction({ resource: ResourceRedaction.Paths({ paths: ["title"] }) }),
      record(document),
    );
    const text = Result.match(encodeSinkRecordString(redacted), {
      onSuccess: (written) => written,
      onFailure: (error) => assert.fail(`refused: ${JSON.stringify(error.refusal)}`),
    });
    assert.include(text, '"erased":{"resourceFields":2,"resourceId":1}');
    assert.notInclude(text, "doc-1");
    assert.notInclude(text, "ssn");
    const back = Result.match(decodeSinkRecordString(text), {
      onSuccess: (decoded) => decoded,
      onFailure: (error) => assert.fail(`refused: ${JSON.stringify(error.refusal)}`),
    });
    assert.deepStrictEqual(back, redacted);
  });

  it("the erased marker is the typed placeholder, spelled once", () => {
    assert.strictEqual(ERASED_TEXT, "[erased]");
  });
});
