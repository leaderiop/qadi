import { assert, describe, it } from "@effect/vitest";
import * as Result from "effect/Result";
import { Deny } from "../src/Decision.ts";
import type { DenyingTrace, Trace } from "../src/Decision.ts";
import { Decided, DecisionRecord, Failed, ObligationRecord, Withheld } from "../src/DecisionRecord.ts";
import type { SinkRecord } from "../src/DecisionRecord.ts";
import {
  AttributeResolveError,
  CustomPredicateError,
  DecisionHistoryUnavailable,
  MissingAction,
  MissingResource,
  RelationshipResolveError,
  SignatureHistoryUnavailable,
} from "../src/Errors.ts";
import type { EvaluationError } from "../src/Errors.ts";
import { makeResourceId, makeSubjectId } from "../src/Identity.ts";
import * as M from "../src/Matcher.ts";
import { permission } from "../src/Permission.ts";
import * as P from "../src/Policy.ts";
import {
  ERASED_TEXT,
  NO_REDACTION,
  ResourceRedaction,
  erasesResourceId,
  minimalRecord,
  redactPortRow,
  redactRecord,
  redaction,
  tryRedact,
  unionErased,
} from "../src/Redaction.ts";
import { decodeSinkRecordString, encodeSinkRecordString } from "../src/SinkCodec.ts";

const read = permission("doc", "read");

const document = { id: "doc-1", title: "T", ssn: "S" };

const titleOnly = redaction({ resource: ResourceRedaction.Paths({ paths: ["title"] }) });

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

/** A decision record over `resource` with a chosen policy and outcome. */
const recordOf = (parts: {
  readonly resource?: Readonly<Record<string, unknown>>;
  readonly policy?: P.Policy;
  readonly outcome: DecisionRecord["outcome"];
  readonly erased?: DecisionRecord["erased"];
}): DecisionRecord =>
  new DecisionRecord({
    evaluationId: "eval-1",
    at: 1000,
    subjectId: makeSubjectId("u1"),
    policy: parts.policy ?? P.hasPermission(read),
    ...(parts.resource === undefined ? {} : { resource: parts.resource }),
    action: "read",
    ...(parts.erased === undefined ? {} : { erased: parts.erased }),
    outcome: parts.outcome,
  });

/** A record whose evaluation failed with `error`. */
const failedRecord = (
  error: EvaluationError,
  resource: Readonly<Record<string, unknown>> = document,
): DecisionRecord => recordOf({ resource, outcome: new Failed({ error }) });

/** The decision record `redactRecord` gives, failing the test on any other kind. */
const decisionOf = (redacted: SinkRecord): DecisionRecord => {
  assert.strictEqual(redacted._tag, "Decision");
  if (redacted._tag !== "Decision") return assert.fail("not a decision record");
  return redacted;
};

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

describe("text is rewritten by provenance (BEH-QD-908, BEH-QD-907)", () => {
  const relationReason = "subject 'u1' has no 'owner' relation to 'doc-1'";
  const relationNode: Trace = {
    policyTag: "HasRelationship",
    allowed: false,
    reason: relationReason,
    children: [],
    obligations: [],
  };
  const relationDenial = (id: string, reason: string): DecisionRecord => {
    const node: Trace = { ...relationNode, reason };
    return recordOf({
      resource: { id, title: "T" },
      outcome: new Decided({
        decision: new Deny({
          evaluationId: "eval-1",
          subjectId: makeSubjectId("u1"),
          durationMillis: 1,
          trace: { policyTag: "AllOf", allowed: false, reason, children: [node], obligations: [] },
        }),
      }),
    });
  };
  const reasonsOf = (redacted: DecisionRecord): ReadonlyArray<string | undefined> => {
    assert.strictEqual(redacted.outcome._tag, "Decided");
    if (redacted.outcome._tag !== "Decided") return [];
    const decision = redacted.outcome.decision;
    return [
      decision._tag === "Deny" ? decision.reason : undefined,
      decision.trace.reason,
      ...decision.trace.children.map((child) => child.reason),
    ];
  };

  it("a relationship denial's reason, and every trace node's, lose the erased id and count each position", () => {
    const redacted = decisionOf(redactRecord(titleOnly, relationDenial("doc-1", relationReason)));
    const expected = "subject 'u1' has no 'owner' relation to '[erased]'";
    assert.deepStrictEqual(reasonsOf(redacted), [expected, expected, expected]);
    assert.deepStrictEqual(redacted.erased, { resourceFields: 1, resourceId: 1, text: 3 });
  });

  it("the subject id and the policy are never erased", () => {
    const redacted = decisionOf(redactRecord(titleOnly, relationDenial("doc-1", relationReason)));
    assert.strictEqual(redacted.subjectId, "u1");
    assert.deepStrictEqual(redacted.policy, P.hasPermission(read));
  });

  it("an empty resource id replaces nothing in text", () => {
    const redacted = decisionOf(redactRecord(titleOnly, relationDenial("", relationReason)));
    assert.deepStrictEqual(reasonsOf(redacted), [relationReason, relationReason, relationReason]);
    assert.isUndefined(redacted.erased?.text);
  });

  it("a short resource id is replaced wherever it occurs in Qadi text, over-redacting toward safety", () => {
    const redacted = decisionOf(
      redactRecord(titleOnly, relationDenial("a", "subject 'u1' has no 'owner' relation to 'a'")),
    );
    const expected = "subject 'u1' h[erased]s no 'owner' rel[erased]tion to '[erased]'";
    assert.deepStrictEqual(reasonsOf(redacted), [expected, expected, expected]);
  });

  it("an id the allowlist keeps is not erased from text", () => {
    const keepsId = redaction({ resource: ResourceRedaction.Paths({ paths: ["id"] }) });
    const redacted = decisionOf(redactRecord(keepsId, relationDenial("doc-1", relationReason)));
    assert.deepStrictEqual(reasonsOf(redacted), [relationReason, relationReason, relationReason]);
  });

  it("a text position already holding the erased marker is not counted again", () => {
    const once = redactRecord(titleOnly, relationDenial("doc-1", relationReason));
    const twice = redactRecord(titleOnly, once);
    assert.deepStrictEqual(twice, once);
  });
});

describe("host-authored text is replaced whole (BEH-QD-908)", () => {
  const SENTINEL = "ZQSENTINEL-cause";

  it("an attribute error's cause is replaced, its attribute and tag kept", () => {
    const redacted = decisionOf(
      redactRecord(titleOnly, failedRecord(new AttributeResolveError({ attribute: "dept", cause: SENTINEL }))),
    );
    assert.strictEqual(redacted.outcome._tag, "Failed");
    if (redacted.outcome._tag !== "Failed") return;
    const error = redacted.outcome.error;
    assert.strictEqual(error._tag, "AttributeResolveError");
    if (error._tag !== "AttributeResolveError") return;
    assert.strictEqual(error.attribute, "dept");
    assert.strictEqual(error.cause, ERASED_TEXT);
    assert.deepStrictEqual(redacted.erased, { resourceFields: 2, resourceId: 1, text: 1 });
  });

  it("a redaction that keeps the whole resource still replaces host text, and nothing else", () => {
    const original = failedRecord(new AttributeResolveError({ attribute: "dept", cause: SENTINEL }));
    const redacted = decisionOf(redactRecord(redaction({ subjectAttributes: "Dropped" }), original));
    assert.strictEqual(redacted.resource, original.resource);
    assert.deepStrictEqual(redacted.erased, { text: 1 });
  });

  it("under NO_REDACTION a failed record is untouched", () => {
    const original = failedRecord(new AttributeResolveError({ attribute: "dept", cause: SENTINEL }));
    assert.strictEqual(redactRecord(NO_REDACTION, original), original);
  });

  it("every error that carries host text loses it, and keeps its structural parts", () => {
    const cases: ReadonlyArray<readonly [EvaluationError, (error: EvaluationError) => unknown]> = [
      [
        new RelationshipResolveError({
          relation: "owner",
          resourceId: makeResourceId("doc-1"),
          cause: SENTINEL,
        }),
        (error) => error._tag === "RelationshipResolveError" && [error.relation, error.cause, error.resourceId],
      ],
      [
        new DecisionHistoryUnavailable({ event: "approved", cause: SENTINEL }),
        (error) => error._tag === "DecisionHistoryUnavailable" && [error.event, error.cause],
      ],
      [
        new SignatureHistoryUnavailable({
          subjectId: makeSubjectId("u1"),
          resourceId: makeResourceId("doc-1"),
          cause: SENTINEL,
        }),
        (error) =>
          error._tag === "SignatureHistoryUnavailable" && [error.subjectId, error.resourceId, error.cause],
      ],
      [
        new CustomPredicateError({ name: "isOwner", reason: SENTINEL }),
        (error) => error._tag === "CustomPredicateError" && [error.name, error.reason],
      ],
    ];
    const expected = [
      ["owner", ERASED_TEXT, ERASED_TEXT],
      ["approved", ERASED_TEXT],
      ["u1", undefined, ERASED_TEXT],
      ["isOwner", ERASED_TEXT],
    ];
    cases.forEach(([error, parts], index) => {
      const redacted = decisionOf(redactRecord(titleOnly, failedRecord(error)));
      assert.strictEqual(redacted.outcome._tag, "Failed");
      if (redacted.outcome._tag !== "Failed") return;
      assert.strictEqual(redacted.outcome.error._tag, error._tag);
      assert.deepStrictEqual(parts(redacted.outcome.error), expected[index], error._tag);
    });
  });

  it("an error with no host text passes through unchanged", () => {
    for (const error of [new MissingResource({ attribute: "owner" }), new MissingAction({ expected: "read" })]) {
      const redacted = decisionOf(redactRecord(titleOnly, failedRecord(error)));
      assert.strictEqual(redacted.outcome._tag, "Failed");
      if (redacted.outcome._tag !== "Failed") return;
      assert.strictEqual(redacted.outcome.error, error);
    }
  });
});

describe("an obligation record loses an erased resource id (BEH-QD-908)", () => {
  const obligations = new ObligationRecord({
    evaluationId: "eval-1",
    at: 1000,
    outcome: "Discharged",
    obligationIds: ["audit.log"],
    subjectId: makeSubjectId("u1"),
    action: "read",
    resourceId: makeResourceId("doc-1"),
  });

  it("drops resourceId and counts it when the allowlist erases the id", () => {
    const redacted = redactRecord(titleOnly, obligations);
    assert.strictEqual(redacted._tag, "Obligations");
    if (redacted._tag !== "Obligations") return;
    assert.isFalse("resourceId" in redacted);
    assert.strictEqual(redacted.subjectId, "u1");
    assert.deepStrictEqual(redacted.erased, { resourceId: 1 });
  });

  it("is untouched under IdOnly, which keeps the id", () => {
    assert.strictEqual(redactRecord(redaction({ resource: ResourceRedaction.IdOnly() }), obligations), obligations);
  });
});

describe("erased names a path only where the record's policy reads it (BEH-QD-907)", () => {
  const wide = { id: "doc-1", title: "T", ssn: "S", dept: "D", secret: "X" };
  const reads = (...attributes: ReadonlyArray<string>) =>
    P.allOf(attributes.map((name) => P.hasResourceAttribute(name, M.eq(M.literal("v")))));
  const denied = new Deny({
    evaluationId: "eval-1",
    subjectId: makeSubjectId("u1"),
    durationMillis: 1,
    trace: denyTrace("no"),
  });

  it("names ssn and dept, sorted, and not the secret the policy never reads", () => {
    const redacted = decisionOf(
      redactRecord(
        titleOnly,
        recordOf({ resource: wide, policy: reads("ssn", "dept"), outcome: new Decided({ decision: denied }) }),
      ),
    );
    assert.deepStrictEqual(redacted.erased, {
      resourceFields: 4,
      resourceId: 1,
      paths: ["dept", "ssn"],
    });
  });

  it("names nothing when the policy reads no resource key", () => {
    const redacted = decisionOf(
      redactRecord(titleOnly, recordOf({ resource: wide, outcome: new Decided({ decision: denied }) })),
    );
    assert.isUndefined(redacted.erased?.paths);
  });

  it("names nothing when the policy reads the whole resource", () => {
    const redacted = decisionOf(
      redactRecord(
        titleOnly,
        recordOf({ resource: wide, policy: P.hasCustom("anything"), outcome: new Decided({ decision: denied }) }),
      ),
    );
    assert.isUndefined(redacted.erased?.paths);
    assert.strictEqual(redacted.erased?.resourceFields, 4);
  });
});

describe("a projection is idempotent and unions with what a record already states (BEH-QD-907, BEH-QD-910)", () => {
  it("projecting an already projected record with the same redaction adds no count", () => {
    const once = redactRecord(titleOnly, record(document));
    assert.deepStrictEqual(redactRecord(titleOnly, once), once);
  });

  const nested = { id: "doc-1", meta: { owner: "ann", ssn: "S" }, title: "T" };

  it("a nested-path allowlist states each erasure once however often it projects", () => {
    const paths = redaction({ resource: ResourceRedaction.Paths({ paths: ["meta.owner", "title"] }) });
    const once = decisionOf(redactRecord(paths, record(nested)));
    const twice = decisionOf(redactRecord(paths, once));
    assert.deepStrictEqual(once.erased, { resourceFields: 2, resourceId: 1 });
    assert.deepStrictEqual(twice.erased, once.erased);
  });

  it("a bare star states each erasure once however often it projects", () => {
    const star = redaction({ resource: ResourceRedaction.Paths({ paths: ["*"] }) });
    const once = decisionOf(redactRecord(star, record(nested)));
    const twice = decisionOf(redactRecord(star, once));
    assert.deepStrictEqual(twice.erased, once.erased);
  });

  it("a wider allowlist over a projected resource counts nothing new", () => {
    const narrow = redaction({ resource: ResourceRedaction.Paths({ paths: ["meta.owner"] }) });
    const wide = redaction({ resource: ResourceRedaction.Paths({ paths: ["meta.owner", "meta.ssn", "title"] }) });
    const once = decisionOf(redactRecord(narrow, record(nested)));
    assert.deepStrictEqual(decisionOf(redactRecord(wide, once)).erased, once.erased);
  });

  it("a record that already carries erased keeps it, unioned with the new counts", () => {
    const upstream = recordOf({
      resource: document,
      erased: { resourceFields: 1, text: 2, paths: ["zzz"] },
      outcome: new Decided({
        decision: new Deny({
          evaluationId: "eval-1",
          subjectId: makeSubjectId("u1"),
          durationMillis: 1,
          trace: denyTrace("no"),
        }),
      }),
    });
    const redacted = decisionOf(redactRecord(titleOnly, upstream));
    assert.deepStrictEqual(redacted.erased, {
      resourceFields: 3,
      resourceId: 1,
      text: 2,
      paths: ["zzz"],
    });
  });
});

describe("a projection that fails yields the minimal record (BEH-QD-909)", () => {
  const SENTINEL = "ZQSENTINEL-hostile";

  /** The Withheld outcome and total erasure a failed projection must give. */
  const assertMinimal = (redacted: SinkRecord, original: DecisionRecord): void => {
    const decision = decisionOf(redacted);
    assert.deepStrictEqual(decision.outcome, new Withheld({ kept: "Deny" }));
    assert.deepStrictEqual(decision.erased, { total: true });
    assert.strictEqual(decision.policy, original.policy);
    assert.isFalse("resource" in decision);
    assert.notStrictEqual(redacted, original);
  };

  const denied = new Decided({
    decision: new Deny({
      evaluationId: "eval-1",
      subjectId: makeSubjectId("u1"),
      durationMillis: 1,
      trace: denyTrace(`reason ${SENTINEL}`),
    }),
  });

  it("a getter on a kept key that throws", () => {
    const hostile = {
      id: "doc-1",
      get title(): string {
        throw new Error(SENTINEL);
      },
    };
    const original = recordOf({ resource: hostile, outcome: denied });
    assertMinimal(redactRecord(titleOnly, original), original);
  });

  it("a revoked proxy as the resource", () => {
    const { proxy, revoke } = Proxy.revocable<Record<string, unknown>>({ id: "doc-1" }, {});
    revoke();
    const original = recordOf({ resource: proxy, outcome: denied });
    assertMinimal(redactRecord(titleOnly, original), original);
  });

  it("a cycle under a kept key", () => {
    const cycle: Record<string, unknown> = { note: SENTINEL };
    cycle["self"] = cycle;
    const original = recordOf({ resource: { id: "doc-1", title: cycle }, outcome: denied });
    assertMinimal(redactRecord(titleOnly, original), original);
  });

  it("the minimal record encodes, and carries none of the hostile text", () => {
    const { proxy, revoke } = Proxy.revocable<Record<string, unknown>>({ id: "doc-1" }, {});
    revoke();
    const redacted = redactRecord(titleOnly, recordOf({ resource: proxy, outcome: denied }));
    const text = Result.match(encodeSinkRecordString(redacted), {
      onSuccess: (written) => written,
      onFailure: (error) => assert.fail(`refused: ${JSON.stringify(error.refusal)}`),
    });
    assert.include(text, '"outcome":{"_tag":"Withheld","kept":"Deny"}');
    assert.include(text, '"erased":{"total":true}');
    assert.notInclude(text, SENTINEL);
  });
});

describe("the minimal record and tryRedact (BEH-QD-909)", () => {
  const denied = new Decided({
    decision: new Deny({
      evaluationId: "eval-1",
      subjectId: makeSubjectId("u1"),
      durationMillis: 1,
      trace: denyTrace("no"),
    }),
  });
  const stamped = new DecisionRecord({
    evaluationId: "eval-1",
    at: 1000,
    subjectId: makeSubjectId("u1"),
    policy: P.hasPermission(read),
    resource: document,
    action: "read",
    cache: "miss",
    traceId: "trace-1",
    spanId: "span-1",
    policyRef: "docs/read",
    outcome: denied,
  });

  it("a decision's minimal record carries the Qadi-minted keys, the policy by reference and Withheld", () => {
    const minimal = minimalRecord(stamped);
    assert.deepStrictEqual(Object.keys(minimal).sort(), [
      "_tag",
      "at",
      "erased",
      "evaluationId",
      "outcome",
      "policy",
      "policyRef",
      "spanId",
      "subjectId",
      "traceId",
    ]);
    const decision = decisionOf(minimal);
    assert.strictEqual(decision.policy, stamped.policy);
    assert.deepStrictEqual(decision.outcome, new Withheld({ kept: "Deny" }));
    assert.deepStrictEqual(decision.erased, { total: true });
  });

  it("a failed record's minimal record keeps only the failure's tag", () => {
    const minimal = decisionOf(
      minimalRecord(failedRecord(new AttributeResolveError({ attribute: "dept", cause: "ZQSENTINEL" }))),
    );
    assert.deepStrictEqual(minimal.outcome, new Withheld({ kept: "AttributeResolveError" }));
  });

  it("an obligation's minimal record keeps its identity and outcome and no resource id or action", () => {
    const minimal = minimalRecord(
      new ObligationRecord({
        evaluationId: "eval-1",
        at: 1000,
        outcome: "Refused",
        obligationIds: ["audit.log"],
        subjectId: makeSubjectId("u1"),
        action: "read",
        resourceId: makeResourceId("doc-1"),
        traceId: "trace-1",
        spanId: "span-1",
      }),
    );
    assert.deepStrictEqual(Object.keys(minimal).sort(), [
      "_tag",
      "at",
      "erased",
      "evaluationId",
      "obligationIds",
      "outcome",
      "spanId",
      "subjectId",
      "traceId",
    ]);
    assert.deepStrictEqual(minimal.erased, { total: true });
  });

  it("tryRedact reports a failed projection as the failure value, the minimal record", () => {
    const { proxy, revoke } = Proxy.revocable<Record<string, unknown>>({ id: "doc-1" }, {});
    revoke();
    const hostile = new DecisionRecord({ ...stamped, resource: proxy });
    const result = tryRedact(titleOnly, hostile);
    assert.isTrue(Result.isFailure(result));
    if (Result.isFailure(result)) assert.deepStrictEqual(result.failure, minimalRecord(hostile));
  });

  it("tryRedact succeeds with the projection, and with the record itself under NO_REDACTION", () => {
    const projected = tryRedact(titleOnly, stamped);
    assert.isTrue(Result.isSuccess(projected));
    const identity = tryRedact(NO_REDACTION, stamped);
    assert.isTrue(Result.isSuccess(identity));
    if (Result.isSuccess(identity)) assert.strictEqual(identity.success, stamped);
  });
});

describe("unionErased and erasesResourceId (BEH-QD-907, BEH-QD-910)", () => {
  it("counts add, paths union sorted without duplicates, and total holds when either has it", () => {
    assert.deepStrictEqual(
      unionErased(
        { resourceFields: 1, text: 2, paths: ["b", "a"] },
        { resourceFields: 2, resourceId: 1, paths: ["c", "a"], total: true },
      ),
      { resourceFields: 3, resourceId: 1, text: 2, paths: ["a", "b", "c"], total: true },
    );
  });

  it("an absent side is the other side, and two absent sides are absent", () => {
    assert.deepStrictEqual(unionErased(undefined, { text: 1 }), { text: 1 });
    assert.deepStrictEqual(unionErased({ text: 1 }, undefined), { text: 1 });
    assert.isUndefined(unionErased(undefined, undefined));
  });

  it("only an allowlist that does not grant `id` erases the id", () => {
    const erases = (resource: ResourceRedaction) => erasesResourceId(redaction({ resource }));
    assert.isFalse(erases(ResourceRedaction.Whole()));
    assert.isFalse(erases(ResourceRedaction.IdOnly()));
    assert.isTrue(erases(ResourceRedaction.Paths({ paths: [] })));
    assert.isTrue(erases(ResourceRedaction.Paths({ paths: ["title"] })));
    assert.isFalse(erases(ResourceRedaction.Paths({ paths: ["id"] })));
    assert.isFalse(erases(ResourceRedaction.Paths({ paths: ["*"] })));
    assert.isFalse(erases(ResourceRedaction.Paths({ paths: ["**"] })));
  });
});

describe("redactPortRow drops a row's resource id with the same redaction (BEH-QD-908)", () => {
  const row: { span: string; relation: string; resourceId?: string } = {
    span: "qadi.relationship.check",
    relation: "owner",
    resourceId: "doc-1",
  };

  it("drops resourceId when the redaction erases the id", () => {
    const redacted = redactPortRow(titleOnly, row);
    assert.deepStrictEqual(redacted, { span: "qadi.relationship.check", relation: "owner" });
    assert.isFalse("resourceId" in redacted);
    assert.strictEqual(row.resourceId, "doc-1");
  });

  it("drops resourceId, and does not throw, when the redaction's allowlist cannot be read", () => {
    const hostile = new Proxy(titleOnly, {
      get: () => {
        throw new Error("unreadable redaction");
      },
    });
    assert.deepStrictEqual(redactPortRow(hostile, row), { span: "qadi.relationship.check", relation: "owner" });
  });

  it("keeps the row identical when the redaction keeps the id, or the row has none", () => {
    assert.strictEqual(redactPortRow(redaction({ resource: ResourceRedaction.IdOnly() }), row), row);
    assert.strictEqual(redactPortRow(NO_REDACTION, row), row);
    const noId = { span: "qadi.attribute.resolve", attribute: "dept" };
    assert.strictEqual(redactPortRow(titleOnly, noId), noId);
  });
});
