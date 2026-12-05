import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Equal from "effect/Equal";
import * as Predicate from "effect/Predicate";
import * as Result from "effect/Result";
import * as FastCheck from "fast-check";
import { Allow, Deny, makeDecision } from "../src/Decision.ts";
import type { AllowingTrace, DenyingTrace } from "../src/Decision.ts";
import type { ObligationOutcome, SinkRecord, WithheldKept } from "../src/DecisionRecord.ts";
import {
  Decided,
  DecisionRecord,
  Failed,
  ObligationRecord,
  StoredRecord,
  Withheld,
} from "../src/DecisionRecord.ts";
import { makeDecisionLog } from "../src/DecisionLog.ts";
import { evaluate } from "../src/Evaluate.ts";
import type { CacheOutcome } from "../src/EvaluationMetrics.ts";
import { subjectWith, testLayer } from "./helpers.ts";
import { exceedsJsonDepth } from "../src/DecodeDepthGuard.ts";
import {
  AttributeResolveError,
  CustomPredicateError,
  DecisionHistoryUnavailable,
  ERROR_CODES,
  errorCode,
  MissingAction,
  MissingResource,
  MissingResourceId,
  PolicyTooDeep,
  RelationshipResolveError,
  SignatureHistoryUnavailable,
} from "../src/Errors.ts";
import { EncodeRefusal } from "../src/JsonRefusal.ts";
import { DecodeRefusal, WIRE_VERSIONS } from "../src/SinkWire.ts";
import { decisionHistoryPort } from "../src/DecisionHistory.ts";
import { signatureHistoryPort } from "../src/SignatureHistory.ts";
import { MAX_DECODE_DEPTH } from "../src/UntrustedDecode.ts";
import type { EvaluationError } from "../src/Errors.ts";
import { makeResourceId, makeSubjectId } from "../src/Identity.ts";
import * as M from "../src/Matcher.ts";
import { obligation } from "../src/Obligation.ts";
import type { Obligation } from "../src/Obligation.ts";
import { permission } from "../src/Permission.ts";
import * as P from "../src/Policy.ts";
import {
  decodeSinkRecord,
  decodeSinkRecordString,
  decodeSinkRecordWithJson,
  decodeStoredRecord,
  decodeStoredRecordString,
  encodeSinkRecord,
  encodeSinkRecordString,
  encodeStoredRecord,
  encodeStoredRecordString,
} from "../src/SinkCodec.ts";
import type { SinkRecordJson } from "../src/SinkCodec.ts";
import * as V2 from "./fixtures/sinkWireV2.ts";
import * as V3 from "./fixtures/sinkWireV3.ts";
import * as V4 from "./fixtures/sinkWireV4.ts";

/**
 * Pre-0.10 record bytes — wire version 1, no `version` key, the outcome as
 * `decided`/`failed` — as every `@qadi/core` before 0.10 wrote them. Read
 * until 0.11.0 and refused since (ADR-QD-096's 2026-10-06 amendment), so they
 * live here as the input of refusal tests only: nothing decodes them.
 */
const PRE_010 = {
  decidedAllow:
    '{"_tag":"Decision","evaluationId":"g","at":1,"subjectId":"u1","policy":{"_tag":"HasPermission","permission":{"resource":"doc","action":"read"}},"decided":{"_tag":"Allow","evaluationId":"g","subjectId":"u1","durationMillis":2,"trace":{"policyTag":"HasPermission","allowed":true,"children":[],"visibleFields":["id"],"obligations":[]},"visibleFields":["id"],"obligations":[{"id":"audit.log","attributes":{},"advisory":false}]}}',
  failedMissingResource:
    '{"_tag":"Decision","evaluationId":"g","at":1,"subjectId":"u1","policy":{"_tag":"HasPermission","permission":{"resource":"doc","action":"read"}},"failed":{"_tag":"MissingResource","attribute":"owner"}}',
  obligations: '{"_tag":"Obligations","evaluationId":"g","at":1,"outcome":"Discharged","obligationIds":["audit.log"]}',
  /** What `@qadi/audit` 0.3.x and 0.4.x persisted: the error still carries its `code`. */
  pre05FailedWithCode:
    '{"_tag":"Decision","evaluationId":"g","at":1,"subjectId":"u1","policy":{"_tag":"HasPermission","permission":{"resource":"doc","action":"read"}},"failed":{"_tag":"MissingResource","attribute":"owner","code":"ACL004"}}',
  /** A sender older than `subjectId`: 0.10 read it with a sentinel subject. */
  noSubject:
    '{"_tag":"Decision","evaluationId":"e","at":0,"policy":{"_tag":"HasRole","role":"x"},"failed":{"_tag":"MissingResource","attribute":"owner"}}',
  /** Both outcomes at once, which 0.10's version-1 reader refused as Malformed. */
  bothOutcomes:
    '{"_tag":"Decision","evaluationId":"g","at":1,"subjectId":"u1","policy":{"_tag":"HasRole","role":"x"},"decided":{"_tag":"Deny","evaluationId":"g","subjectId":"u1","durationMillis":2,"trace":{"policyTag":"HasRole","allowed":false,"reason":"no","children":[],"obligations":[]},"obligations":[],"reason":"no"},"failed":{"_tag":"MissingResource","attribute":"owner"}}',
} as const;

/** What any record without a read `version` is refused as — here, with no `version` at all. */
const UNVERSIONED = DecodeRefusal.UnsupportedVersion({ version: undefined, supported: WIRE_VERSIONS });

const read = permission("doc", "read");

/**
 * One factory per `EvaluationError` tag (ADR-QD-060) — `Record`, not an array,
 * so a tenth tag added to the union without a matching entry here is a
 * compile error (TS2741) rather than a fixture someone forgot to extend.
 */
const everyErrorFactory: Record<EvaluationError["_tag"], () => EvaluationError> = {
  MissingResource: () => new MissingResource({ attribute: "owner" }),
  MissingAction: () => new MissingAction({ expected: "read" }),
  AttributeResolveError: () =>
    new AttributeResolveError({ attribute: "clearance", cause: "store offline" }),
  RelationshipResolveError: () =>
    new RelationshipResolveError({
      relation: "owner",
      resourceId: makeResourceId("doc-1"),
      cause: "graph offline",
    }),
  MissingResourceId: () => new MissingResourceId({ relation: "owner" }),
  DecisionHistoryUnavailable: () =>
    new DecisionHistoryUnavailable({ event: "approved", cause: "history offline" }),
  PolicyTooDeep: () => new PolicyTooDeep({ maxDepth: 64 }),
  SignatureHistoryUnavailable: () =>
    new SignatureHistoryUnavailable({
      subjectId: makeSubjectId("u1"),
      resourceId: makeResourceId("doc-1"),
      cause: "signature store offline",
    }),
  CustomPredicateError: () => new CustomPredicateError({ name: "isOwner", reason: "unregistered" }),
};

/** Every `EvaluationError` variant, for tests that just need to iterate them. */
const everyError: ReadonlyArray<EvaluationError> = [
  ...Object.values(everyErrorFactory).map((make) => make()),
  // A second `MissingAction` with `expected: undefined` — the factory record
  // above is one-per-tag, but this tag has an internal absent/present split
  // worth covering twice.
  new MissingAction({ expected: undefined }),
];

/**
 * Optional fields are OMITTED rather than set to `undefined`.
 *
 * `Schema.optional` drops an absent key on decode, so a field written as
 * explicitly `undefined` comes back absent. The two read identically — both give
 * `undefined` — but `deepStrictEqual` distinguishes them, and the normalization
 * is asserted on its own below rather than smuggled into every fixture.
 */
const trace = (allowed: boolean) => ({
  policyTag: "HasPermission" as const,
  allowed,
  children: [],
  ...(allowed ? { visibleFields: ["id", "title"] } : {}),
  obligations: [],
});

/** A trace whose root allows; an `undefined` field set is omitted, as the codec reads it. */
const allowTrace = (
  visibleFields: ReadonlyArray<string> | undefined,
  obligations: ReadonlyArray<Obligation> = [],
): AllowingTrace => ({
  policyTag: "HasPermission",
  allowed: true,
  children: [],
  ...(visibleFields === undefined ? {} : { visibleFields }),
  obligations,
});

/** A trace whose root denies, with its reason. */
const denyTrace = (reason: string): DenyingTrace => ({
  policyTag: "HasPermission",
  allowed: false,
  reason,
  children: [],
  obligations: [],
});

const allowRecord: SinkRecord = new DecisionRecord({
  evaluationId: "eval-1",
  at: 1000,
  subjectId: makeSubjectId("u1"),
  policy: P.hasPermission(read),
  resource: { id: "doc-1", owner: "u1" },
  action: "read",
  cache: "miss",
  outcome: new Decided({
    decision: new Allow({
      evaluationId: "eval-1",
      subjectId: makeSubjectId("u1"),
      durationMillis: 3,
      trace: allowTrace(["id", "title"], [obligation("audit.log")]),
    }),
  }),
});

describe("a record survives the wire", () => {
  it.effect("an allow round-trips through validation", () =>
    Effect.gen(function* () {
      // Through the real operations, text and all: the wire form is decoded as
      // untrusted, so the test exercises the validating path a transport uses.
      const back = recordOf(stringOf(allowRecord));

      assert.deepStrictEqual(back, allowRecord);
    }));

  it.effect("a path-shaped, wildcarded field spec round-trips opaquely", () =>
    Effect.gen(function* () {
      // The wire codec never validates or interprets field-string content —
      // a dot-path or wildcard is just a string, exactly like a flat name.
      const record: SinkRecord = new DecisionRecord({
        evaluationId: "eval-fp",
        at: 5000,
        subjectId: makeSubjectId("u1"),
        policy: P.hasPermission(read, { fields: ["id", "contact.*"] }),
        outcome: new Decided({
          decision: new Allow({
            evaluationId: "eval-fp",
            subjectId: makeSubjectId("u1"),
            durationMillis: 0,
            trace: allowTrace(["id", "contact.*"]),
          }),
        }),
      });

      const back = recordOf(stringOf(record));
      assert.deepStrictEqual(back, record);
    }));

  it.effect("a denial keeps its reason", () =>
    Effect.gen(function* () {
      const denial: SinkRecord = new DecisionRecord({
        evaluationId: "eval-2",
        at: 2000,
        subjectId: makeSubjectId("u2"),
        policy: P.hasRole("editor"),
        outcome: new Decided({
          decision: new Deny({
            evaluationId: "eval-2",
            subjectId: makeSubjectId("u2"),
            durationMillis: 1,
            trace: { ...denyTrace("subject lacks role 'editor'"), policyTag: "HasRole" },
          }),
        }),
      });

      const back = recordOf(stringOf(denial));
      assert.deepStrictEqual(back, denial);
    }));

  it.effect("an obligation record round-trips", () =>
    Effect.gen(function* () {
      const record: SinkRecord = new ObligationRecord({
        evaluationId: "eval-3",
        at: 3000,
        outcome: "Refused",
        obligationIds: ["audit.log", "notify.owner"],
      });

      const back = recordOf(stringOf(record));
      assert.deepStrictEqual(back, record);
    }));

  it.effect("a nested policy and trace survive", () =>
    Effect.gen(function* () {
      const record: SinkRecord = new DecisionRecord({
        evaluationId: "eval-4",
        at: 4000,
        subjectId: makeSubjectId("u1"),
        policy: P.allOf([
          P.hasPermission(read),
          P.not(P.hasAttribute("clearance", M.gte(3))),
        ]),
        outcome: new Decided({
          decision: new Allow({
            evaluationId: "eval-4",
            subjectId: makeSubjectId("u1"),
            durationMillis: 7,
            trace: {
              policyTag: "AllOf",
              allowed: true,
              children: [allowTrace(["id", "title"]), { ...allowTrace(["id", "title"]), policyTag: "Not" }],
              obligations: [],
            },
          }),
        }),
      });

      const back = recordOf(stringOf(record));
      assert.deepStrictEqual(back, record);
    }));
});

describe("optional fields normalise", () => {
  it.effect("an explicitly-undefined optional arrives absent, and reads the same", () =>
    Effect.gen(function* () {
      const record: SinkRecord = new DecisionRecord({
        evaluationId: "e",
        at: 0,
        subjectId: makeSubjectId("u1"),
        policy: P.hasPermission(read),
        // Written explicitly, which is what a caller spreading an options object
        // ends up doing under `exactOptionalPropertyTypes`.
        resource: undefined,
        action: undefined,
        outcome: new Decided({
          decision: new Allow({
            evaluationId: "e",
            subjectId: makeSubjectId("u1"),
            durationMillis: 1,
            trace: allowTrace(undefined),
          }),
        }),
      });

      const back = recordOf(stringOf(record));

      assert.strictEqual(back._tag, "Decision");
      if (back._tag === "Decision") {
        // Absent, not present-and-undefined — and every read of it is the same.
        assert.isFalse(Object.hasOwn(back, "resource"));
        assert.isUndefined(back.resource);
        assert.isUndefined(back.action);
      }
    }));
});

describe("every error variant crosses, and its stable code is derivable from _tag", () => {
  it.effect("each one round-trips to the same tag and fields", () =>
    Effect.gen(function* () {
      for (const error of everyError) {
        const record: SinkRecord = new DecisionRecord({
          evaluationId: "e",
          at: 0,
          subjectId: makeSubjectId("u1"),
          policy: P.hasPermission(read),
          outcome: new Failed({ error }),
        });

        const back = recordOf(stringOf(record));

        // Narrow to a decision record first — `SinkRecord` is a union, and an
        // obligation record has no `outcome._tag`.
        assert.strictEqual(back._tag, "Decision");
        if (back._tag !== "Decision") continue;
        assert.strictEqual(back.outcome._tag, "Failed", error._tag);
        if (back.outcome._tag !== "Failed") continue;

        const rebuilt = back.outcome.error;
        assert.strictEqual(rebuilt._tag, error._tag);

        // Every field, not just the tag — asserting the tag alone would pass
        // even if the mapping scrambled every value it carries. `cause` is
        // included: `Schema.Defect()` round-trips a plain string (every
        // fixture's cause) unchanged, unlike the old hand-rendered version
        // this replaced (ADR-QD-060), which is why it no longer needs
        // excluding here.
        assert.deepStrictEqual(rebuilt, error, error._tag);

        // `ERROR_CODES`/`errorCode` exist, per their own comment, "for
        // logging and cross-process correlation" — derived from the decoded
        // `_tag`, not carried on the wire (ADR-QD-060).
        assert.strictEqual(errorCode(rebuilt), ERROR_CODES[error._tag]);
      }
    }));

  it.effect("an Error cause survives round-trip recognizably, via Schema.Defect", () =>
    Effect.gen(function* () {
      const record: SinkRecord = new DecisionRecord({
        evaluationId: "e",
        at: 0,
        subjectId: makeSubjectId("u1"),
        policy: P.hasPermission(read),
        outcome: new Failed({
          error: new AttributeResolveError({
            attribute: "clearance",
            cause: new Error("connection reset"),
          }),
        }),
      });

      const back = recordOf(stringOf(record));

      assert.strictEqual(back._tag, "Decision");
      if (back._tag === "Decision" && back.outcome._tag === "Failed") {
        const error = back.outcome.error;
        assert.strictEqual(error._tag, "AttributeResolveError");
        if (error._tag === "AttributeResolveError") {
          // `Schema.Defect()` reconstructs a real `Error`, not a plain string —
          // strictly more capable than the hand-rendered version it replaced.
          assert.instanceOf(error.cause, Error);
          if (error.cause instanceof Error) {
            assert.strictEqual(error.cause.message, "connection reset");
          }
        }
      }
    }));

  it.effect("a cause that cannot be JSON-represented does not take the record down", () =>
    Effect.gen(function* () {
      // A sink must never break the thing it observes, and that includes the
      // encoder a transport calls — `Schema.Defect()`'s own fallback (not a
      // hand-rolled one) is what is exercised here now (ADR-QD-060).
      const hostile = {
        toString() {
          throw new Error("no");
        },
      };

      const record: SinkRecord = new DecisionRecord({
        evaluationId: "e",
        at: 0,
        subjectId: makeSubjectId("u1"),
        policy: P.hasPermission(read),
        outcome: new Failed({
          error: new AttributeResolveError({ attribute: "x", cause: hostile }),
        }),
      });

      // Reached JSON at all — a hostile `cause` did not throw the encoder, and
      // was not a reason to refuse the record — and the text decodes back.
      const text = stringOf(record);
      assert.strictEqual(recordOf(text)._tag, "Decision");
    }));
});

describe("every literal the wire admits is exercised", () => {
  it.effect("each cache outcome round-trips", () =>
    Effect.gen(function* () {
      // A literal a test never sends is a literal a mutated schema could drop
      // without anything noticing.
      for (const cache of ["hit", "coalesced", "miss"] as const) {
        const record: SinkRecord = new DecisionRecord({ ...allowRecord, cache });
        const back = recordOf(stringOf(record));
        assert.strictEqual(back._tag, "Decision");
        if (back._tag === "Decision") assert.strictEqual(back.cache, cache);
      }
    }));

  it.effect("each obligation outcome round-trips", () =>
    Effect.gen(function* () {
      for (const outcome of [
        "Discharged",
        "HandlerFailed",
        "Refused",
        "NotRequired",
      ] as const) {
        const record: SinkRecord = new ObligationRecord({
          evaluationId: "e",
          at: 0,
          outcome,
          obligationIds: ["audit.log"],
        });
        const back = recordOf(stringOf(record));
        assert.strictEqual(back._tag, "Obligations");
        if (back._tag === "Obligations") assert.strictEqual(back.outcome, outcome);
      }
    }));

  it("an absent optional is absent from the JSON text, not written as undefined or null", () => {
    const parsed: unknown = JSON.parse(
      stringOf(
        new DecisionRecord({
          evaluationId: "e",
          at: 0,
          subjectId: makeSubjectId("u1"),
          policy: P.hasPermission(read),
          outcome: new Failed({ error: new PolicyTooDeep({ maxDepth: 8 }) }),
        }),
      ),
    );

    assert.isTrue(Predicate.isObject(parsed));
    if (Predicate.isObject(parsed)) {
      assert.isFalse(Object.hasOwn(parsed, "resource"));
      assert.isFalse(Object.hasOwn(parsed, "action"));
      assert.isFalse(Object.hasOwn(parsed, "cache"));
      assert.isFalse(Object.hasOwn(parsed, "decided"));
    }
  });

  it.effect("an absent MissingAction expectation is absent on the JSON wire", () =>
    Effect.gen(function* () {
      // `expected: undefined` is present-with-`undefined` on the `Schema.TaggedError`
      // instance itself (`Schema.UndefinedOr`, not an absent key) — the omission
      // this pins happens where it always has for every other optional field in
      // this file: `JSON.stringify` drops an `undefined`-valued key.
      const encoded = jsonOf(
        new DecisionRecord({
          evaluationId: "e",
          at: 0,
          subjectId: makeSubjectId("u1"),
          policy: P.hasPermission(read),
          outcome: new Failed({ error: new MissingAction({ expected: undefined }) }),
        }),
      );
      const json: unknown = JSON.parse(JSON.stringify(encoded));

      assert.strictEqual(encoded._tag, "Decision");
      const error: unknown =
        Predicate.hasProperty(json, "outcome") && Predicate.hasProperty(json.outcome, "error")
          ? json.outcome.error
          : undefined;
      assert.isTrue(Predicate.isObject(error));
      if (Predicate.isObject(error)) assert.isFalse(Object.hasOwn(error, "expected"));
    }));

  it.effect("a present MissingAction expectation is carried onto the JSON wire", () =>
    Effect.gen(function* () {
      const encoded = jsonOf(
        new DecisionRecord({
          evaluationId: "e",
          at: 0,
          subjectId: makeSubjectId("u1"),
          policy: P.hasPermission(read),
          outcome: new Failed({ error: new MissingAction({ expected: "read" }) }),
        }),
      );

      const error = wireErrorOf(encoded);
      assert.strictEqual(error?._tag, "MissingAction");
      if (error?._tag === "MissingAction") assert.strictEqual(error.expected, "read");
    }));
});

describe("the wire is untrusted", () => {
  it.effect("a malformed payload fails rather than half-building a record", () =>
    Effect.gen(function* () {
      const result = yield* Effect.result(decodeEffect({ _tag: "Decision", version: 2 }));
      assert.strictEqual(result._tag === "Failure" ? result.failure.refusal._tag : undefined, "Malformed");
    }));

  it.effect("an unknown tag is refused", () =>
    Effect.gen(function* () {
      const result = yield* Effect.result(decodeEffect({ _tag: "Whatever", version: 2 }));
      assert.strictEqual(result._tag === "Failure" ? result.failure.refusal._tag : undefined, "Malformed");
    }));

  it.effect("a pre-0.10 Decision record with no subjectId is UnsupportedVersion, never given a sentinel subject", () =>
    Effect.gen(function* () {
      // 0.10 read this as version 1 and filled in a sentinel subject id. 0.11.0
      // reads version 2 only, which requires `subjectId`, so there is nothing
      // left to fill in: the record is refused for its version, whole.
      const result = yield* Effect.result(
        decodeEffect({
          _tag: "Decision",
          evaluationId: "e",
          at: 0,
          policy: P.hasPermission(read),
          failed: { _tag: "MissingResource", attribute: "owner" },
        }),
      );
      assert.deepStrictEqual(result._tag === "Failure" ? result.failure.refusal : undefined, UNVERSIONED);
    }));

  it.effect("a policy that is not a policy is refused", () =>
    Effect.gen(function* () {
      // The policy travels as a real codec round-trip, so a hostile payload
      // cannot smuggle a shape the evaluator would then walk.
      const result = yield* Effect.result(
        decodeEffect({
          _tag: "Decision",
          version: 2,
          evaluationId: "e",
          at: 0,
          subjectId: "u1",
          policy: { _tag: "NotARealPolicy" },
          outcome: { _tag: "Failed", error: { _tag: "MissingResource", attribute: "owner" } },
        }),
      );
      assert.strictEqual(result._tag === "Failure" ? result.failure.refusal._tag : undefined, "Malformed");
    }));

  it.effect("a decode refuses an error payload missing a field its tag requires", () =>
    Effect.gen(function* () {
      // Pre-ADR-QD-060, one all-optional struct served all nine tags, so a
      // sender omitting a field a tag actually requires decoded to an empty
      // string via `?? ""` rather than failing. Each tag is now its own
      // precisely-typed `Schema.TaggedError`, so the same omission is a
      // decode failure instead — closer to what `decodeSinkRecord`'s own doc
      // comment already promises ("validates; does not cast").
      const payloads: ReadonlyArray<unknown> = [
        { _tag: "MissingResource" }, // missing `attribute`
        { _tag: "RelationshipResolveError", relation: "owner" }, // missing `resourceId`/`cause`
        { _tag: "DecisionHistoryUnavailable", event: "approved" }, // missing `cause`
        { _tag: "PolicyTooDeep" }, // missing `maxDepth`
        { _tag: "SignatureHistoryUnavailable" }, // missing `cause`
        { _tag: "AttributeResolveError", attribute: "x" }, // missing `cause`
      ];

      for (const error of payloads) {
        const result = yield* Effect.result(
          decodeEffect({
            _tag: "Decision",
            version: 2,
            evaluationId: "e",
            at: 0,
            subjectId: "u1",
            policy: P.hasPermission(read),
            outcome: { _tag: "Failed", error },
          }),
        );
        assert.strictEqual(
          result._tag === "Failure" ? result.failure.refusal._tag : undefined,
          "Malformed",
          JSON.stringify(error),
        );
      }
    }));

  it.effect("a Deny arriving with no reason is refused, not given an invented one", () =>
    Effect.gen(function* () {
      // `DecisionWire` is a tagged union, so a `Deny` without its sentence is not
      // a shape this module ever encodes. It used to decode to a made-up
      // "denied"; a sender that predates the field is a malformed record, not a
      // reason to put words in a denial's mouth.
      const result = yield* Effect.result(
        decodeEffect({
          _tag: "Decision",
          version: 2,
          evaluationId: "e",
          at: 0,
          subjectId: "u1",
          policy: P.hasPermission(read),
          outcome: {
            _tag: "Decided",
            decision: {
              _tag: "Deny",
              evaluationId: "e",
              subjectId: "u1",
              durationMillis: 1,
              trace: trace(false),
              obligations: [],
            },
          },
        }),
      );
      assert.strictEqual(result._tag === "Failure" ? result.failure.refusal._tag : undefined, "Malformed");
    }));

  it.effect("an Allow carrying a reason is refused", () =>
    Effect.gen(function* () {
      const result = yield* Effect.result(
        decodeEffect({
          _tag: "Decision",
          version: 2,
          evaluationId: "e",
          at: 0,
          subjectId: "u1",
          policy: P.hasPermission(read),
          outcome: {
            _tag: "Decided",
            decision: {
              _tag: "Allow",
              evaluationId: "e",
              subjectId: "u1",
              durationMillis: 1,
              trace: trace(true),
              obligations: [],
              reason: "a verdict that permits has nothing to refuse",
            },
          },
        }),
      );
      assert.strictEqual(result._tag === "Failure" ? result.failure.refusal._tag : undefined, "Malformed");
    }));
});

describe("the wire's recursive positions are depth-bounded before Schema recurses", () => {
  // Nests a policy `n` `Not`s deep, terminating in a leaf — the same shape
  // `Policy.test.ts` uses to pin `Policy.ts`'s own `fromJson`/`fromJsonValue`
  // guard, reused here because `decodeSinkRecord`'s guard must refuse at the
  // identical bound.
  const wireWithNestedPolicy = (depth: number): unknown => {
    let policy: unknown = { _tag: "HasRole", role: "x" };
    for (let i = 0; i < depth; i++) policy = { _tag: "Not", policy };
    return {
      _tag: "Decision",
      version: 2,
      evaluationId: "e",
      at: 0,
      subjectId: "u1",
      policy,
      outcome: { _tag: "Failed", error: { _tag: "MissingResource", attribute: "owner" } },
    };
  };

  // Nests a `Trace` `depth` deep through its own recursive `children` array —
  // the position `Policy.ts`'s guard was never asked to cover, since
  // `TraceSchema` does not exist there.
  const wireWithNestedTrace = (depth: number): unknown => {
    let trace: unknown = {
      policyTag: "HasRole",
      allowed: true,
      children: [],
      obligations: [],
    };
    for (let i = 0; i < depth; i++) {
      trace = { policyTag: "Not", allowed: true, children: [trace], obligations: [] };
    }
    return {
      _tag: "Decision",
      version: 2,
      evaluationId: "e",
      at: 0,
      subjectId: "u1",
      policy: { _tag: "HasRole", role: "x" },
      outcome: {
        _tag: "Decided",
        decision: {
          _tag: "Allow",
          evaluationId: "e",
          subjectId: "u1",
          durationMillis: 0,
          trace,
          obligations: [],
        },
      },
    };
  };

  it.effect("a policy nested past MAX_DECODE_DEPTH fails typed, naming the bound", () =>
    Effect.gen(function* () {
      const result = yield* Effect.result(
        decodeEffect(wireWithNestedPolicy(MAX_DECODE_DEPTH + 10)),
      );
      assert.strictEqual(result._tag, "Failure");
      if (result._tag === "Failure") {
        assert.strictEqual(result.failure._tag, "SinkRecordNotDecodable");
        assert.deepStrictEqual(result.failure.refusal, DecodeRefusal.TooDeep({ maxDepth: MAX_DECODE_DEPTH }));
      }
    }));

  it.effect("a trace nested past MAX_DECODE_DEPTH fails typed, naming the bound", () =>
    Effect.gen(function* () {
      const result = yield* Effect.result(
        decodeEffect(wireWithNestedTrace(MAX_DECODE_DEPTH + 10)),
      );
      assert.strictEqual(result._tag, "Failure");
      if (result._tag === "Failure") {
        assert.strictEqual(result.failure._tag, "SinkRecordNotDecodable");
        assert.deepStrictEqual(result.failure.refusal, DecodeRefusal.TooDeep({ maxDepth: MAX_DECODE_DEPTH }));
      }
    }));

  it.effect("a policy nested well within the bound still decodes", () =>
    Effect.gen(function* () {
      const result = yield* Effect.result(decodeEffect(wireWithNestedPolicy(4)));
      assert.strictEqual(result._tag, "Success");
    }));

  // The regression this guards: before this guard ran ahead of `Schema`, a
  // deeply-nested policy or trace on the wire raised a raw `RangeError` out
  // of `Schema.decodeUnknownEffect` — an uncaught defect, not a typed
  // `Effect` failure. Mirrors `Policy.test.ts`'s identical test for
  // `fromJson`.
  it.effect("an extreme depth (60,000) fails through the Effect channel, never as a defect", () =>
    Effect.gen(function* () {
      const result = yield* Effect.result(decodeEffect(wireWithNestedPolicy(60_000)));
      assert.strictEqual(result._tag, "Failure");
    }),
    60_000,
  );
});

describe("decodeSinkRecord rejects an excess property inside its embedded Policy, matching Policy.ts", () => {
  // The inbound decode used to run with no `ParseOptions` at all,
  // unlike every one of `Policy.ts`'s own untrusted entry points — so a wire
  // record whose embedded policy carried a typo'd field decoded successfully,
  // silently dropping the grant rather than reporting the typo. Threading
  // `UNTRUSTED_DECODE_OPTIONS` through closes it; this pins that it stays
  // closed the same way `Policy.test.ts`'s own excess-property suite does.
  it.effect("a typo'd field inside the embedded policy is a decode failure, not a silent drop", () =>
    Effect.gen(function* () {
      const result = yield* Effect.result(
        decodeEffect({
          _tag: "Decision",
          version: 2,
          evaluationId: "e",
          at: 0,
          subjectId: "u1",
          policy: { _tag: "HasRole", role: "admin", rloe: "admin" },
          outcome: { _tag: "Failed", error: { _tag: "MissingResource", attribute: "owner" } },
        }),
      );
      assert.strictEqual(result._tag === "Failure" ? result.failure.refusal._tag : undefined, "Malformed");
    }));

  it.effect("the positive control: the same embedded policy with no excess key still decodes", () =>
    Effect.gen(function* () {
      const result = yield* Effect.result(
        decodeEffect({
          _tag: "Decision",
          version: 2,
          evaluationId: "e",
          at: 0,
          subjectId: "u1",
          policy: { _tag: "HasRole", role: "admin" },
          outcome: { _tag: "Failed", error: { _tag: "MissingResource", attribute: "owner" } },
        }),
      );
      assert.strictEqual(result._tag, "Success");
    }));
});

/**
 * GH-01: a newer sender, mid rolling-deploy, may add envelope metadata an
 * older reader does not know. The envelope is lenient and the content strict
 * (ADR-QD-096): only a top-level key is ignored.
 */
describe("decodeSinkRecord ignores an unknown envelope key and refuses one anywhere nested", () => {
  const withEnvelopeKey = (text: string): string => JSON.stringify({ ...JSON.parse(text), traceparent: "00-abc" });

  it("a record with an unknown top-level key decodes, to the record without it (a newer sender)", () => {
    assert.deepStrictEqual(recordOf(withEnvelopeKey(V2.V2_DECIDED_ALLOW)), recordOf(V2.V2_DECIDED_ALLOW));
  });

  it("an obligation record with an unknown top-level key decodes", () => {
    assert.deepStrictEqual(recordOf(withEnvelopeKey(V2.V2_OBLIGATIONS)), recordOf(V2.V2_OBLIGATIONS));
  });

  it("an unknown key inside the decision is still refused", () => {
    const text = V2.V2_DECIDED_ALLOW.replace('"durationMillis":2', '"durationMillis":2,"ttl":60');
    assert.strictEqual(refusalOfText(text)?._tag, "Malformed");
  });

  it("an unknown key inside the error is still refused", () => {
    const text = V2.V2_FAILED_MISSING_RESOURCE.replace('"attribute":"owner"', '"attribute":"owner","retry":true');
    assert.strictEqual(refusalOfText(text)?._tag, "Malformed");
  });

  it("an unknown key inside the embedded policy is still refused, beside an ignored envelope key", () => {
    const text = withEnvelopeKey(V2.V2_DECIDED_ALLOW.replace('"action":"read"}}', '"action":"read"},"permision":"x"}'));
    assert.include(refusalOfText(text)?._tag === "Malformed" ? JSON.stringify(refusalOfText(text)) : "", "permision");
  });

  it("an array is not an envelope: refused, never projected into an empty record", () => {
    assert.strictEqual(refusalOfText("[1,2]")?._tag, "Malformed");
  });

  it("a stored `at` of 1e400 or -1e400 (which JSON.parse reads as ±Infinity) is Malformed: the inbound twin of wireHazard's NonFinite", () => {
    const text = stringOf(recordWith({}));
    assert.isTrue(text.includes('"at":1,'));
    assert.strictEqual(refusalOfText(text.replace('"at":1,', '"at":1e400,'))?._tag, "Malformed");
    assert.strictEqual(refusalOfText(text.replace('"at":1,', '"at":-1e400,'))?._tag, "Malformed");
  });

  it("an in-memory record with `at: NaN` is Malformed", () => {
    const json = jsonOf(recordWith({}));
    const result = decodeSinkRecord({ ...json, at: Number.NaN });
    assert.strictEqual(Result.isFailure(result) ? result.failure.refusal._tag : undefined, "Malformed");
  });
});

/** The text `encodeSinkRecordString` produces, failing the test on a refusal. */
const stringOf = (record: SinkRecord): string =>
  Result.match(encodeSinkRecordString(record), {
    onSuccess: (text) => text,
    onFailure: (error) => assert.fail(`refused: ${JSON.stringify(error.refusal)}`),
  });

/** The value `encodeSinkRecord` produces, failing the test on a refusal. */
const jsonOf = (record: SinkRecord): SinkRecordJson =>
  Result.match(encodeSinkRecord(record), {
    onSuccess: (json) => json,
    onFailure: (error) => assert.fail(`refused: ${JSON.stringify(error.refusal)}`),
  });

/** The error a `Failed` record's JSON carries. */
const wireErrorOf = (json: SinkRecordJson) =>
  json._tag === "Decision" && json.outcome._tag === "Failed" ? json.outcome.error : undefined;

/**
 * A record's version-2 text as a release before 0.10 carried it — no
 * `version`, a decision's outcome as `decided` or `failed` — built by hand, as
 * the input of the refusal property: nothing has written these bytes since
 * 0.10, and nothing reads them since 0.11.0 (ADR-QD-096's 2026-10-06
 * amendment).
 */
const asPre010Bytes = (v2: string): string => {
  const { version: _version, outcome, ...envelope } = JSON.parse(v2);
  return JSON.stringify(
    envelope._tag === "Decision"
      ? { ...envelope, ...(outcome._tag === "Decided" ? { decided: outcome.decision } : { failed: outcome.error }) }
      : { ...envelope, outcome },
  );
};

/** `decodeSinkRecord` lifted into `Effect`, for the generator-style tests above. */
const decodeEffect = (input: unknown) => Effect.fromResult(decodeSinkRecord(input));

/** The refusal `encodeSinkRecord` gives, or `undefined` when it accepts. */
const refusalOf = (record: SinkRecord): EncodeRefusal | undefined =>
  Result.match(encodeSinkRecord(record), {
    onSuccess: () => undefined,
    onFailure: (error) => error.refusal,
  });

/** A `Failed` record whose resolver error carries `cause`, and `resource` if given. */
const failedRecordWith = (cause: unknown, resource?: Record<string, unknown>): SinkRecord =>
  new DecisionRecord({
    evaluationId: "f",
    at: 1,
    subjectId: makeSubjectId("u1"),
    policy: P.hasPermission(read),
    ...(resource === undefined ? {} : { resource }),
    outcome: new Failed({ error: new AttributeResolveError({ attribute: "clearance", cause }) }),
  });

/** A record with a harmless outcome, carrying `resource` and `policy`. */
const recordWith = (options: { readonly resource?: Record<string, unknown>; readonly policy?: P.Policy }) =>
  new DecisionRecord({
    evaluationId: "r",
    at: 1,
    subjectId: makeSubjectId("u1"),
    policy: options.policy ?? P.hasPermission(read),
    ...(options.resource === undefined ? {} : { resource: options.resource }),
    outcome: new Failed({ error: new MissingResource({ attribute: "owner" }) }),
  });

/** The `cause` an encoded `Failed` record carries, read back from its JSON text. */
const causeOnTheWire = (record: SinkRecord): unknown => {
  const parsed: unknown = JSON.parse(stringOf(record));
  const error: unknown =
    Predicate.hasProperty(parsed, "outcome") && Predicate.hasProperty(parsed.outcome, "error")
      ? parsed.outcome.error
      : Predicate.hasProperty(parsed, "failed")
        ? parsed.failed
        : undefined;
  return Predicate.hasProperty(error, "cause") ? error.cause : "<absent>";
};

/** An axios-style HTTP client error: `config`/`request` reference each other. */
const httpClientError = (): Error => {
  const config: { url: string; request?: unknown } = { url: "https://attributes.internal/x" };
  const request = { config };
  config.request = request;
  return Object.assign(new Error("Request failed with status code 503"), { config, request });
};

const nestedAllOf = (levels: number): P.Policy => {
  let policy: P.Policy = P.hasPermission(read);
  for (let i = 0; i < levels; i++) policy = P.allOf([policy]);
  return policy;
};

const decidedWith = (policy: P.Policy, decisionTrace: AllowingTrace): SinkRecord =>
  new DecisionRecord({
    evaluationId: "d",
    at: 1,
    subjectId: makeSubjectId("u1"),
    policy,
    outcome: new Decided({
      decision: new Allow({
        evaluationId: "d",
        subjectId: makeSubjectId("u1"),
        durationMillis: 1,
        trace: decisionTrace,
      }),
    }),
  });

const nestedTrace = (levels: number): AllowingTrace => {
  let node: AllowingTrace = { policyTag: "HasPermission", allowed: true, children: [], obligations: [] };
  for (let i = 0; i < levels; i++) node = { policyTag: "AllOf", allowed: true, children: [node], obligations: [] };
  return node;
};

describe("encodeSinkRecord — the outbound operation (ARCH-09)", () => {
  describe("a resolver cause crosses through Schema.Defect(), never refused", () => {
    it("an Error cause becomes {name, message}", () => {
      assert.deepStrictEqual(causeOnTheWire(failedRecordWith(new Error("db down"))), {
        name: "Error",
        message: "db down",
      });
    });

    it("a cyclic cause is accepted with the cycle dropped", () => {
      const cyclic: Record<string, unknown> = { a: 1 };
      cyclic.self = cyclic;
      assert.deepStrictEqual(causeOnTheWire(failedRecordWith(cyclic)), { a: 1 });
    });

    it("a BigInt cause becomes \"10n\"", () => {
      assert.strictEqual(causeOnTheWire(failedRecordWith(10n)), "10n");
    });

    it("NaN in a cause becomes null", () => {
      assert.deepStrictEqual(causeOnTheWire(failedRecordWith({ n: Number.NaN })), { n: null });
    });

    it("the HTTP-client error becomes {name, message}", () => {
      assert.deepStrictEqual(causeOnTheWire(failedRecordWith(httpClientError())), {
        name: "Error",
        message: "Request failed with status code 503",
      });
    });
  });

  describe("a value that would not round-trip is refused, with its path", () => {
    it("a cyclic resource is Circular where the repeat is met", () => {
      // The walk runs over the encoded output, and the schema encode copies a
      // resource's top level into a fresh object: the copy's `self` is the
      // caller's object, whose own `self` is where the walk meets it again.
      const cyclic: Record<string, unknown> = { name: "doc-1" };
      cyclic.self = cyclic;
      assert.deepStrictEqual(
        refusalOf(recordWith({ resource: cyclic })),
        EncodeRefusal.Circular({ path: ["resource", "self", "self"] }),
      );
      const inner: Record<string, unknown> = { name: "inner" };
      inner.self = inner;
      assert.deepStrictEqual(
        refusalOf(recordWith({ resource: { inner } })),
        EncodeRefusal.Circular({ path: ["resource", "inner", "self"] }),
      );
    });

    it("a Set in the resource is Opaque Set", () => {
      assert.deepStrictEqual(
        refusalOf(recordWith({ resource: { tags: new Set(["finance"]) } })),
        EncodeRefusal.Opaque({ path: ["resource", "tags"], kind: "Set", brand: "Set" }),
      );
    });

    it("a Map, a RegExp, binary data, a Promise and a boxed primitive are each Opaque, by kind", () => {
      const kindOf = (value: unknown) => {
        const refusal = refusalOf(recordWith({ resource: { value } }));
        return refusal?._tag === "Opaque" ? refusal.kind : refusal?._tag;
      };
      assert.strictEqual(kindOf(new Map([["a", 1]])), "Map");
      assert.strictEqual(kindOf(new WeakMap()), "WeakMap");
      assert.strictEqual(kindOf(new WeakSet()), "WeakSet");
      assert.strictEqual(kindOf(/x/), "RegExp");
      assert.strictEqual(kindOf(new Uint8Array([1, 2])), "BinaryData");
      assert.strictEqual(kindOf(new ArrayBuffer(2)), "BinaryData");
      assert.strictEqual(kindOf(new DataView(new ArrayBuffer(2))), "BinaryData");
      assert.strictEqual(kindOf(Promise.resolve(1)), "Promise");
      assert.strictEqual(kindOf(Object(1)), "BoxedPrimitive");
      assert.strictEqual(kindOf(Object("s")), "BoxedPrimitive");
      assert.strictEqual(kindOf(Object(true)), "BoxedPrimitive");
    });

    it("a HasCustom.params holding a BigInt is Unrepresentable bigint under [policy, params]", () => {
      const refusal = refusalOf(recordWith({ policy: P.hasCustom("legalHold", { limit: 10n }) }));
      assert.deepStrictEqual(refusal, EncodeRefusal.Unrepresentable({ path: ["policy", "params", "limit"], kind: "bigint" }));
    });

    it("a function and a symbol are Unrepresentable, by kind", () => {
      assert.deepStrictEqual(
        refusalOf(recordWith({ resource: { handler: () => "nope" } })),
        EncodeRefusal.Unrepresentable({ path: ["resource", "handler"], kind: "function" }),
      );
      assert.deepStrictEqual(
        refusalOf(recordWith({ resource: { tag: Symbol("x") } })),
        EncodeRefusal.Unrepresentable({ path: ["resource", "tag"], kind: "symbol" }),
      );
    });

    it("an object with an enumerable symbol key is Unrepresentable symbol — JSON drops the key", () => {
      assert.deepStrictEqual(
        refusalOf(recordWith({ resource: { meta: { [Symbol("k")]: 1 } } })),
        EncodeRefusal.Unrepresentable({ path: ["resource", "meta"], kind: "symbol" }),
      );
    });

    it("NaN and the infinities in the resource are NonFinite", () => {
      assert.deepStrictEqual(
        refusalOf(recordWith({ resource: { score: Number.NaN } })),
        EncodeRefusal.NonFinite({ path: ["resource", "score"] }),
      );
      assert.deepStrictEqual(
        refusalOf(recordWith({ resource: { score: [1, Number.NEGATIVE_INFINITY] } })),
        EncodeRefusal.NonFinite({ path: ["resource", "score", 1] }),
      );
    });

    it("an invalid Date is NonFinite", () => {
      assert.deepStrictEqual(
        refusalOf(recordWith({ resource: { at: new Date(Number.NaN) } })),
        EncodeRefusal.NonFinite({ path: ["resource", "at"] }),
      );
    });

    it("an undefined array element is Unrepresentable undefined-element", () => {
      assert.deepStrictEqual(
        refusalOf(recordWith({ resource: { list: [1, undefined] } })),
        EncodeRefusal.Unrepresentable({ path: ["resource", "list", 1], kind: "undefined-element" }),
      );
    });

    it("a URL is Opaque CustomToJSON", () => {
      assert.deepStrictEqual(
        refusalOf(recordWith({ resource: { link: new URL("https://example.com/a") } })),
        EncodeRefusal.Opaque({ path: ["resource", "link"], kind: "CustomToJSON", brand: "URL" }),
      );
    });

    it("an Error inside the resource is Opaque Error", () => {
      assert.deepStrictEqual(
        refusalOf(recordWith({ resource: { last: new Error("x") } })),
        EncodeRefusal.Opaque({ path: ["resource", "last"], kind: "Error", brand: "Error" }),
      );
    });

    it("any other built-in is Opaque OtherBuiltIn", () => {
      const refusal = refusalOf(recordWith({ resource: { gen: (function* () {})() } }));
      assert.strictEqual(refusal?._tag === "Opaque" ? refusal.kind : undefined, "OtherBuiltIn");
    });

    it("a throwing getter is EncodeFailed, never a throw", () => {
      const hostile = {
        get boom(): unknown {
          throw new Error("getter exploded");
        },
      };
      const refusal = refusalOf(recordWith({ resource: { nested: hostile } }));
      assert.deepStrictEqual(refusal, EncodeRefusal.EncodeFailed({ message: "getter exploded" }));
    });

    it("a thrown value that cannot even be described is still EncodeFailed, never a throw", () => {
      const unprintable = {
        toString: () => {
          throw new Error("toString exploded");
        },
      };
      const hostile = {
        get boom(): unknown {
          throw unprintable;
        },
      };
      assert.deepStrictEqual(
        refusalOf(recordWith({ resource: { nested: hostile } })),
        EncodeRefusal.EncodeFailed({ message: "a value that could not be described" }),
      );
    });

    it("a thrown Error whose message is not a string is EncodeFailed with its string form", () => {
      const odd = Object.defineProperty(new Error("x"), "message", { value: 42 });
      const hostile = {
        get boom(): unknown {
          throw odd;
        },
      };
      assert.deepStrictEqual(
        refusalOf(recordWith({ resource: { nested: hostile } })),
        EncodeRefusal.EncodeFailed({ message: "Error: 42" }),
      );
    });

    it("the refusal names the record it refused", () => {
      const result = encodeSinkRecord(recordWith({ resource: { tags: new Set() } }));
      assert.isTrue(Result.isFailure(result));
      if (Result.isFailure(result)) {
        assert.strictEqual(result.failure._tag, "SinkRecordNotEncodable");
        assert.strictEqual(result.failure.recordTag, "Decision");
        assert.strictEqual(result.failure.evaluationId, "r");
        assert.strictEqual(errorCode(result.failure), "ACL019");
      }
    });
  });

  describe("what is accepted", () => {
    it("an undefined property arrives with the key absent", () => {
      const parsed: unknown = JSON.parse(stringOf(recordWith({ resource: { a: undefined, b: 1 } })));
      assert.deepStrictEqual(Predicate.hasProperty(parsed, "resource") ? parsed.resource : undefined, { b: 1 });
    });

    it("a valid Date arrives as its ISO string", () => {
      const parsed: unknown = JSON.parse(
        stringOf(recordWith({ resource: { at: new Date("2026-01-01T00:00:00.000Z") } })),
      );
      assert.deepStrictEqual(Predicate.hasProperty(parsed, "resource") ? parsed.resource : undefined, {
        at: "2026-01-01T00:00:00.000Z",
      });
    });

    it("a shared, non-cyclic child reached twice is accepted", () => {
      const shared = { street: "Main St" };
      assert.isUndefined(refusalOf(recordWith({ resource: { billing: shared, shipping: shared } })));
    });

    it("every finite number is accepted, zero and negatives included", () => {
      assert.isUndefined(
        refusalOf(recordWith({ resource: { a: 0, b: -0, c: -1.5, d: Number.MAX_SAFE_INTEGER, e: null } })),
      );
    });

    it("a HasCustom.params that is itself JSON-safe is accepted", () => {
      assert.isUndefined(refusalOf(recordWith({ policy: P.hasCustom("isOwner", { minClearance: 3 }) })));
    });

    it("an ObligationRecord is accepted as it is", () => {
      const record: SinkRecord = new ObligationRecord({
        evaluationId: "o",
        at: 1,
        outcome: "Discharged",
        obligationIds: ["audit.log"],
      });
      assert.strictEqual(
        stringOf(record),
        '{"_tag":"Obligations","version":4,"evaluationId":"o","at":1,"outcome":"Discharged","obligationIds":["audit.log"]}',
      );
    });
  });

  describe("depth is bounded by what a receiver accepts, and the encode cannot overflow", () => {
    it("a 5,000-deep policy is TooDeep at [policy], with no throw", () => {
      let deep: P.Policy = P.hasPermission(read);
      for (let i = 0; i < 5_000; i++) deep = P.not(deep);
      assert.deepStrictEqual(
        refusalOf(recordWith({ policy: deep })),
        EncodeRefusal.TooDeep({ path: ["policy"], maxDepth: MAX_DECODE_DEPTH }),
      );
    });

    it("a cyclic policy is Circular at [policy]", () => {
      const children: Array<P.Policy> = [];
      const cyclic = P.allOf(children);
      children.push(cyclic);
      assert.deepStrictEqual(refusalOf(recordWith({ policy: cyclic })), EncodeRefusal.Circular({ path: ["policy"] }));
    });

    it("a hand-built 300-deep trace is TooDeep at [outcome, decision, trace]", () => {
      assert.deepStrictEqual(
        refusalOf(decidedWith(P.hasPermission(read), nestedTrace(300))),
        EncodeRefusal.TooDeep({ path: ["outcome", "decision", "trace"], maxDepth: MAX_DECODE_DEPTH }),
      );
    });

    it("an allOf×130 record — one a receiver refuses — is TooDeep", () => {
      const refusal = refusalOf(decidedWith(nestedAllOf(130), nestedTrace(1)));
      assert.strictEqual(refusal?._tag, "TooDeep");
    });

    it("an allOf×90 record succeeds", () => {
      assert.isUndefined(refusalOf(decidedWith(nestedAllOf(90), nestedTrace(90))));
    });

    it("a deep resource is TooDeep at the first value past the bound", () => {
      let resource: Record<string, unknown> = { leaf: 1 };
      for (let i = 0; i < 300; i++) resource = { next: resource };
      const refusal = refusalOf(recordWith({ resource }));
      assert.strictEqual(refusal?._tag, "TooDeep");
      if (refusal?._tag === "TooDeep") assert.strictEqual(refusal.path.length, MAX_DECODE_DEPTH + 1);
    });

    it("a policy exactly MAX_DECODE_DEPTH deep is TooDeep at the path one past the bound", () => {
      assert.deepStrictEqual(
        refusalOf(recordWith({ policy: nestedAllOf(MAX_DECODE_DEPTH) })),
        EncodeRefusal.TooDeep({
          path: ["policy", ...Array.from({ length: MAX_DECODE_DEPTH / 2 }, () => ["policies", 0]).flat()],
          maxDepth: MAX_DECODE_DEPTH,
        }),
      );
    });

    it("a trace exactly MAX_DECODE_DEPTH deep is TooDeep at the path one past the bound", () => {
      assert.deepStrictEqual(
        refusalOf(decidedWith(P.hasPermission(read), nestedTrace(MAX_DECODE_DEPTH - 1))),
        EncodeRefusal.TooDeep({
          path: [
            "outcome",
            "decision",
            "trace",
            ...Array.from({ length: (MAX_DECODE_DEPTH - 2) / 2 }, () => ["children", 0]).flat(),
          ],
          maxDepth: MAX_DECODE_DEPTH,
        }),
      );
    });
  });

  describe("properties", () => {
    /** Anything a caller could put in a `resource`, a `params` or a `cause`. */
    const hostile: FastCheck.Arbitrary<unknown> = FastCheck.letrec<{ value: unknown }>((tie) => ({
      value: FastCheck.oneof(
        { maxDepth: 4 },
        FastCheck.jsonValue({ maxDepth: 2 }),
        FastCheck.constantFrom<unknown>(
          undefined,
          Number.NaN,
          Number.POSITIVE_INFINITY,
          10n,
          Symbol("s"),
          () => 1,
          new Date(Number.NaN),
          new Date(0),
          /x/,
          new Uint8Array([1]),
          new Error("e"),
          httpClientError(),
        ),
        FastCheck.array(tie("value"), { maxLength: 3 }).map((items) => new Set(items)),
        FastCheck.array(FastCheck.tuple(FastCheck.string(), tie("value")), { maxLength: 3 }).map(
          (entries) => new Map(entries),
        ),
        FastCheck.array(tie("value"), { maxLength: 3 }),
        FastCheck.dictionary(FastCheck.string(), tie("value"), { maxKeys: 3 }),
        tie("value").map((inner) => {
          const cyclic: Record<string, unknown> = { inner };
          cyclic.self = cyclic;
          return cyclic;
        }),
        FastCheck.constant({
          get boom(): unknown {
            throw new Error("getter");
          },
        }),
        FastCheck.constant({
          toString: () => {
            throw new Error("toString");
          },
        }),
      ),
    })).value;

    it("totality: encodeSinkRecord never throws, over hostile resources, params and causes (INV-QD-097)", () => {
      FastCheck.assert(
        FastCheck.property(hostile, hostile, hostile, (resource, params, cause) => {
          const record = new DecisionRecord({
            evaluationId: "h",
            at: 1,
            subjectId: makeSubjectId("u1"),
            policy: P.allOf([P.hasPermission(read), P.hasCustom("custom", params)]),
            resource: { value: resource },
            outcome: new Failed({ error: new AttributeResolveError({ attribute: "a", cause }) }),
          });
          encodeSinkRecord(record);
          encodeSinkRecordString(record);
        }),
        { numRuns: 300, seed: 9091 },
      );
    });

    it("agreement: a resource is TooDeep exactly when the receiver's depth guard would refuse the wire", () => {
      // Wraps a small JSON value in 240–270 container levels, so the record
      // lands either side of `MAX_DECODE_DEPTH`; the expected verdict is the
      // receiver's own guard over the same wire, hand-built.
      const nested = FastCheck.tuple(
        FastCheck.jsonValue({ maxDepth: 2 }),
        FastCheck.array(FastCheck.boolean(), { minLength: 240, maxLength: 270 }),
      ).map(([leaf, wrappers]) =>
        wrappers.reduce<unknown>((inner, asArray) => (asArray ? [inner] : { inner }), leaf),
      );
      FastCheck.assert(
        FastCheck.property(nested, (value) => {
          const record = recordWith({ resource: { value } });
          const wire = {
            _tag: "Decision",
            evaluationId: "r",
            at: 1,
            subjectId: "u1",
            policy: { _tag: "HasPermission", permission: { resource: "doc", action: "read" } },
            resource: { value },
            failed: { _tag: "MissingResource", attribute: "owner" },
          };
          return (refusalOf(record)?._tag === "TooDeep") === exceedsJsonDepth(wire, MAX_DECODE_DEPTH);
        }),
        { numRuns: 200, seed: 7319 },
      );
    });
  });
});

/** The refusal `decodeSinkRecordString` gives, or `undefined` when it accepts. */
const refusalOfText = (text: string): DecodeRefusal | undefined =>
  Result.match(decodeSinkRecordString(text), {
    onSuccess: () => undefined,
    onFailure: (error) => error.refusal,
  });

/** The record `decodeSinkRecordString` rebuilds, failing the test on a refusal. */
const recordOf = (text: string): SinkRecord =>
  Result.match(decodeSinkRecordString(text), {
    onSuccess: (record) => record,
    onFailure: (error) => assert.fail(`refused: ${JSON.stringify(error.refusal)}`),
  });

const deepPolicyJson = (levels: number): string =>
  `{"_tag":"Decision","version":2,"evaluationId":"e","at":0,"policy":${'{"_tag":"Not","policy":'.repeat(levels)}{"_tag":"HasRole","role":"x"}${"}".repeat(levels)}}`;

describe("decodeSinkRecord — the inbound operation (ARCH-09)", () => {
  describe("each reason", () => {
    it("text that does not parse is NotJson", () => {
      assert.deepStrictEqual(refusalOfText("{"), DecodeRefusal.NotJson());
    });

    it("a 60,000-deep input is TooDeep, naming the bound, and nothing throws", () => {
      assert.deepStrictEqual(refusalOfText(deepPolicyJson(60_000)), DecodeRefusal.TooDeep({ maxDepth: MAX_DECODE_DEPTH }));
    }, 60_000);

    it("an unknown tag is Malformed", () => {
      assert.strictEqual(refusalOfText('{"_tag":"Nope","version":2}')?._tag, "Malformed");
    });

    it("an input that is not an object is Malformed, not a version question", () => {
      for (const text of ["[1,2]", "null", "1", '"Decision"']) {
        assert.strictEqual(refusalOfText(text)?._tag, "Malformed", text);
      }
    });

    it("an object naming no version is UnsupportedVersion, with version undefined", () => {
      assert.deepStrictEqual(refusalOfText('{"_tag":"Nope"}'), UNVERSIONED);
      assert.deepStrictEqual(refusalOfText("{}"), UNVERSIONED);
    });

    it("a typo'd field inside the embedded policy is Malformed, not a silent drop (CCR-QD-139)", () => {
      const refusal = refusalOfText(
        V2.V2_FAILED_MISSING_RESOURCE.replace('"action":"read"}}', '"action":"read"},"rloe":"admin"}'),
      );
      assert.strictEqual(refusal?._tag, "Malformed");
    });

    it("a refusal is a SinkRecordNotDecodable with its own stable code", () => {
      const result = decodeSinkRecord({ _tag: "Nope" });
      assert.isTrue(Result.isFailure(result));
      if (Result.isFailure(result)) {
        assert.strictEqual(result.failure._tag, "SinkRecordNotDecodable");
        assert.strictEqual(errorCode(result.failure), "ACL020");
      }
    });

    it("the value form agrees with the text form", () => {
      assert.deepStrictEqual(
        Result.isFailure(decodeSinkRecord(JSON.parse('{"_tag":"Nope"}'))),
        refusalOfText('{"_tag":"Nope"}') !== undefined,
      );
    });
  });

  describe("what the receiver keeps doing", () => {
    it("a pre-0.10 Decision record with no subjectId is UnsupportedVersion, never given a sentinel subject", () => {
      assert.deepStrictEqual(refusalOfText(PRE_010.noSubject), UNVERSIONED);
    });

    it("a Deny with no reason is refused", () => {
      const text = JSON.stringify({
        _tag: "Decision",
        version: 2,
        evaluationId: "e",
        at: 0,
        subjectId: "u1",
        policy: { _tag: "HasRole", role: "x" },
        outcome: {
          _tag: "Decided",
          decision: { _tag: "Deny", evaluationId: "e", subjectId: "u1", durationMillis: 1, trace: trace(false), obligations: [] },
        },
      });
      assert.strictEqual(refusalOfText(text)?._tag, "Malformed");
    });

    it("an Allow carrying a reason is refused", () => {
      const text = JSON.stringify({
        _tag: "Decision",
        version: 2,
        evaluationId: "e",
        at: 0,
        subjectId: "u1",
        policy: { _tag: "HasRole", role: "x" },
        outcome: {
          _tag: "Decided",
          decision: {
            _tag: "Allow",
            evaluationId: "e",
            subjectId: "u1",
            durationMillis: 1,
            trace: trace(true),
            obligations: [],
            reason: "a verdict that permits has nothing to refuse",
          },
        },
      });
      assert.strictEqual(refusalOfText(text)?._tag, "Malformed");
    });

    it("a record naming no outcome is refused, not given an invented error (ticket 96)", () => {
      const refusal = refusalOfText(
        '{"_tag":"Decision","version":2,"evaluationId":"e","at":0,"subjectId":"u1","policy":{"_tag":"HasRole","role":"x"}}',
      );
      assert.strictEqual(refusal?._tag, "Malformed");
      assert.include(refusal?._tag === "Malformed" ? refusal.message : "", "outcome");
    });

    it("a pre-0.10 record naming both outcomes is refused, not silently given one (ticket 155)", () => {
      // Version 2 cannot say "both"; the version-1 bytes that could are refused
      // for their version before any outcome is read.
      assert.deepStrictEqual(refusalOfText(PRE_010.bothOutcomes), UNVERSIONED);
    });

    it("an Error cause comes back as an Error carrying its message", () => {
      const back = recordOf(stringOf(failedRecordWith(new Error("db down"))));
      const error = back._tag === "Decision" && back.outcome._tag === "Failed" ? back.outcome.error : undefined;
      const cause = error?._tag === "AttributeResolveError" ? error.cause : undefined;
      assert.instanceOf(cause, Error);
      assert.strictEqual(cause instanceof Error ? cause.message : undefined, "db down");
    });
  });

  describe("properties", () => {
    /** What a caller might put in `resource`, `params` or `cause`: JSON, and what JSON cannot carry. */
    const loose: FastCheck.Arbitrary<unknown> = FastCheck.oneof(
      FastCheck.jsonValue({ maxDepth: 3 }),
      FastCheck.constantFrom<unknown>(
        undefined,
        Number.NaN,
        10n,
        () => 1,
        new Date(0),
        new Date(Number.NaN),
        new Set([1]),
        new Error("e"),
        httpClientError(),
        { a: undefined, b: 1 },
        [1, undefined],
      ),
    );

    /**
     * One generator per `Policy` tag, keyed by tag so a new tag is a compile error here,
     * as `policyBuilders` in `helpers.ts` is. `HasCustom` carries the hostile `params`.
     */
    const builders = (
      node: FastCheck.Arbitrary<P.Policy>,
      params: FastCheck.Arbitrary<unknown>,
    ): Record<P.Policy["_tag"], FastCheck.Arbitrary<P.Policy>> => ({
      HasPermission: FastCheck.constant(P.hasPermission(read)),
      HasRole: FastCheck.constantFrom("editor", "admin").map((r) => P.hasRole(r)),
      HasAttribute: FastCheck.integer({ min: 0, max: 5 }).map((n) =>
        P.hasAttribute("clearance", M.gte(n)),
      ),
      HasResourceAttribute: FastCheck.constant(
        P.hasResourceAttribute("ownerId", M.eq(M.subjectId())),
      ),
      HasRelationship: FastCheck.constant(P.hasRelationship("owner")),
      HasAction: FastCheck.constant(P.hasAction("read")),
      HasActed: FastCheck.constant(P.hasActed("raised")),
      HasNotActed: FastCheck.constant(P.hasNotActed("approved", { scope: "Any" })),
      HasCustom: params.map((p) => P.hasCustom("custom", p)),
      HasSignature: FastCheck.constant(P.hasSignature("approved")),
      AllOf: FastCheck.array(node, { minLength: 1, maxLength: 3 }).map((ps) => P.allOf(ps)),
      AnyOf: FastCheck.array(node, { minLength: 1, maxLength: 3 }).map((ps) => P.anyOf(ps)),
      Rules: FastCheck.array(
        FastCheck.tuple(node, FastCheck.boolean()).map(([c, permits]) =>
          permits ? P.permitWhen(c) : P.denyWhen(c),
        ),
        { minLength: 1, maxLength: 3 },
      ).map((rs) => P.rules(rs)),
      Not: node.map((p) => P.not(p)),
      Obliged: node.map((p) => P.obliged(obligation("audit.log"), p)),
      Labeled: node.map((p) => P.labeled("audit", p)),
    });

    const tree = (params: FastCheck.Arbitrary<unknown>): FastCheck.Arbitrary<P.Policy> =>
      FastCheck.letrec<{ node: P.Policy }>((tie) => ({
        node: FastCheck.oneof({ maxDepth: 3 }, ...Object.values(builders(tie("node"), params))),
      })).node;

    /**
     * The generated outcome with its trace root naming the generated policy:
     * the codec refuses a record whose policy and trace root disagree (ARCH-32),
     * and the generators draw them independently.
     */
    const retagged = (result: Decided | Failed, policyTag: P.Policy["_tag"]): Decided | Failed =>
      result._tag === "Failed"
        ? result
        : new Decided({
            decision: makeDecision(
              {
                evaluationId: result.decision.evaluationId,
                subjectId: result.decision.subjectId,
                durationMillis: result.decision.durationMillis,
              },
              { ...result.decision.trace, policyTag },
            ),
          });

    const outcome: FastCheck.Arbitrary<Decided | Failed> = FastCheck.oneof(
      FastCheck.tuple(FastCheck.boolean(), FastCheck.string()).map(
        ([allowed, reason]) =>
          new Decided({
            decision: allowed
              ? new Allow({
                  evaluationId: "e",
                  subjectId: makeSubjectId("u1"),
                  durationMillis: 1,
                  trace: allowTrace(undefined, [obligation("audit.log")]),
                })
              : new Deny({
                  evaluationId: "e",
                  subjectId: makeSubjectId("u1"),
                  durationMillis: 1,
                  trace: denyTrace(reason),
                }),
          }),
      ),
      loose.map((cause) => new Failed({ error: new AttributeResolveError({ attribute: "a", cause }) })),
    );

    it("round trip: whatever encodeSinkRecordString emits, decodeSinkRecordString rebuilds, up to the named normalisations (INV-QD-096)", () => {
      FastCheck.assert(
        FastCheck.property(tree(loose), FastCheck.option(loose, { nil: undefined }), outcome, (policy, value, result) => {
          const record = new DecisionRecord({
            evaluationId: "e",
            at: 0,
            subjectId: makeSubjectId("u1"),
            policy,
            ...(value === undefined ? {} : { resource: { value } }),
            outcome: retagged(result, policy._tag),
          });
          const encoded = encodeSinkRecordString(record);
          if (Result.isFailure(encoded)) return true;
          const decoded = decodeSinkRecordString(encoded.success);
          if (Result.isFailure(decoded) || decoded.success._tag !== "Decision") return false;
          const back = decoded.success;
          // `resource` and `policy` normalise exactly as JSON does: a `Date`
          // becomes its ISO string and an `undefined` property is absent.
          const asJson = (input: unknown): unknown => (input === undefined ? undefined : JSON.parse(JSON.stringify(input)));
          assert.deepStrictEqual(back.resource, asJson(record.resource));
          assert.deepStrictEqual(asJson(back.policy), asJson(record.policy));
          assert.strictEqual(back.outcome._tag, record.outcome._tag);
          // The cause normalises through `Schema.Defect()`; re-encoding the
          // rebuilt record reproduces the same text, so nothing else moved.
          return Result.match(encodeSinkRecordString(back), {
            onSuccess: (again) => again === encoded.success,
            onFailure: () => false,
          });
        }),
        { numRuns: 300, seed: 6203 },
      );
    });

    /**
     * Every shape a sink record takes, both tags, every optional key (ARCH-71).
     *
     * The round trip above builds only `DecisionRecord`s and varies only
     * `resource`, so a field dropped from the projection or the rebuild of
     * `action`, `cache`, or any obligation key passed through it. Here each
     * optional key is independently absent, present, or present with the value
     * `undefined` (what `evaluate` hands a sink for a bare question), and a key
     * the original did not hold a value for must be absent after the trip, not
     * an `undefined`-valued one: `Equal.equals` tells the two apart.
     */
    describe("every record shape round-trips (ARCH-71)", () => {
      interface Slot<A> {
        readonly present: boolean;
        readonly value: A | undefined;
      }
      const slot = <A>(values: FastCheck.Arbitrary<A>): FastCheck.Arbitrary<Slot<A>> =>
        FastCheck.oneof(
          FastCheck.constant<Slot<A>>({ present: false, value: undefined }),
          FastCheck.constant<Slot<A>>({ present: true, value: undefined }),
          values.map((value): Slot<A> => ({ present: true, value })),
        );

      // `""` is a real action: an empty string is a value, not an absence.
      const actions = FastCheck.constantFrom("", "read", "approve", "a b");
      const resources = FastCheck.dictionary(
        FastCheck.constantFrom("id", "owner", "tags"),
        FastCheck.jsonValue({ maxDepth: 2 }),
      );
      const caches = FastCheck.constantFrom<CacheOutcome>("hit", "coalesced", "miss");
      const obligationOutcomes = FastCheck.constantFrom<ObligationOutcome>(
        "Discharged",
        "HandlerFailed",
        "Refused",
        "NotRequired",
      );

      const decisionRecords = FastCheck.tuple(
        tree(loose),
        outcome,
        slot(resources),
        slot(actions),
        slot(caches),
      ).map(
        ([policy, result, resource, action, cache]) =>
          new DecisionRecord({
            evaluationId: "e",
            at: 0,
            subjectId: makeSubjectId("u1"),
            policy,
            ...(resource.present ? { resource: resource.value } : {}),
            ...(action.present ? { action: action.value } : {}),
            ...(cache.present ? { cache: cache.value } : {}),
            outcome: retagged(result, policy._tag),
          }),
      );

      const obligationRecords = FastCheck.tuple(
        obligationOutcomes,
        FastCheck.array(FastCheck.constantFrom("audit.log", "notify.owner", "x"), { maxLength: 3 }),
        slot(FastCheck.constantFrom("u1", "u2").map(makeSubjectId)),
        slot(actions),
        slot(FastCheck.constantFrom("doc-1", "doc-2").map(makeResourceId)),
      ).map(
        ([how, obligationIds, subjectId, action, resourceId]) =>
          new ObligationRecord({
            evaluationId: "e",
            at: 0,
            outcome: how,
            obligationIds,
            ...(subjectId.present ? { subjectId: subjectId.value } : {}),
            ...(action.present ? { action: action.value } : {}),
            ...(resourceId.present ? { resourceId: resourceId.value } : {}),
          }),
      );

      const DECISION_OPTIONAL = ["resource", "action", "cache"] as const;
      const OBLIGATION_OPTIONAL = ["subjectId", "action", "resourceId"] as const;
      const asJson = (input: unknown): unknown => (input === undefined ? undefined : JSON.parse(JSON.stringify(input)));

      it("an optional key is present after the trip exactly when it held a value, and every envelope key survives", () => {
        let encodedCount = 0;
        const holds = (record: SinkRecord): boolean => {
          const encoded = encodeSinkRecordString(record);
          if (Result.isFailure(encoded)) return true;
          encodedCount += 1;
          const decoded = decodeSinkRecordString(encoded.success);
          if (Result.isFailure(decoded)) return false;
          const back = decoded.success;
          const again = Result.match(encodeSinkRecordString(back), {
            onSuccess: (text) => text === encoded.success,
            onFailure: () => false,
          });
          if (record._tag === "Decision") {
            if (back._tag !== "Decision") return false;
            assert.deepStrictEqual(back.resource, asJson(record.resource));
            return (
              DECISION_OPTIONAL.every((key) => Object.hasOwn(back, key) === (record[key] !== undefined)) &&
              Equal.equals(back.evaluationId, record.evaluationId) &&
              Equal.equals(back.at, record.at) &&
              Equal.equals(back.subjectId, record.subjectId) &&
              Equal.equals(back.action, record.action) &&
              Equal.equals(back.cache, record.cache) &&
              back.outcome._tag === record.outcome._tag &&
              again
            );
          }
          if (back._tag !== "Obligations") return false;
          assert.deepStrictEqual(back.obligationIds, record.obligationIds);
          return (
            OBLIGATION_OPTIONAL.every((key) => Object.hasOwn(back, key) === (record[key] !== undefined)) &&
            Equal.equals(back.evaluationId, record.evaluationId) &&
            Equal.equals(back.at, record.at) &&
            Equal.equals(back.outcome, record.outcome) &&
            Equal.equals(back.subjectId, record.subjectId) &&
            Equal.equals(back.action, record.action) &&
            Equal.equals(back.resourceId, record.resourceId) &&
            again
          );
        };
        FastCheck.assert(FastCheck.property(FastCheck.oneof(decisionRecords, obligationRecords), holds), {
          numRuns: 600,
          seed: 7101,
        });
        assert.isAtLeast(encodedCount, 300);
      });
    });

    it("one version: any record's pre-0.10 bytes are UnsupportedVersion, never upgraded into a record", () => {
      let checked = 0;
      FastCheck.assert(
        FastCheck.property(tree(loose), FastCheck.option(loose, { nil: undefined }), outcome, (policy, value, result) => {
          const record = new DecisionRecord({
            evaluationId: "e",
            at: 0,
            subjectId: makeSubjectId("u1"),
            policy,
            ...(value === undefined ? {} : { resource: { value } }),
            outcome: retagged(result, policy._tag),
          });
          const v2 = encodeSinkRecordString(record);
          if (Result.isFailure(v2)) return true;
          checked += 1;
          const pre010 = asPre010Bytes(v2.success);
          assert.notStrictEqual(pre010, v2.success);
          assert.deepStrictEqual(refusalOfText(pre010), UNVERSIONED);
          return true;
        }),
        { numRuns: 300, seed: 6204 },
      );
      assert.isAbove(checked, 100);
    });

    it("totality: decodeSinkRecordString never throws, over any string (INV-QD-097)", () => {
      FastCheck.assert(
        FastCheck.property(FastCheck.string(), (text) => {
          decodeSinkRecordString(text);
        }),
        { numRuns: 500, seed: 3117 },
      );
    });

    it("totality: decodeSinkRecord never throws, over any JSON value (INV-QD-097)", () => {
      FastCheck.assert(
        FastCheck.property(FastCheck.jsonValue(), (value) => {
          decodeSinkRecord(value);
          decodeSinkRecordString(JSON.stringify(value));
        }),
        { numRuns: 500, seed: 3118 },
      );
    });
  });
});

/** The `Failed` record the `Failed` goldens were captured from. */
const goldenFailed = (error: EvaluationError): SinkRecord =>
  new DecisionRecord({
    evaluationId: "g",
    at: 1,
    subjectId: makeSubjectId("u1"),
    policy: P.hasPermission(read),
    outcome: new Failed({ error }),
  });

/** The `Failed` record whose resolver error carries an `Error` cause, as the goldens hold it. */
const goldenFailedCause: SinkRecord = goldenFailed(
  new AttributeResolveError({ attribute: "clearance", cause: new Error("db down") }),
);

/** The obligation record `V2_OBLIGATIONS` describes. */
const goldenObligations: SinkRecord = new ObligationRecord({
  evaluationId: "g",
  at: 1,
  outcome: "Discharged",
  obligationIds: ["audit.log"],
});

/** The obligation record `V2_OBLIGATIONS_FULL_ENVELOPE` describes: its identity keys set. */
const goldenObligationsFull: SinkRecord = new ObligationRecord({
  evaluationId: "g",
  at: 1,
  outcome: "Discharged",
  obligationIds: ["audit.log"],
  subjectId: makeSubjectId("u1"),
  action: "approve",
  resourceId: makeResourceId("doc-1"),
});

/** The decision the full-envelope goldens describe: every optional envelope field set. */
const goldenFullEnvelope: SinkRecord = new DecisionRecord({
  evaluationId: "g",
  at: 1,
  subjectId: makeSubjectId("u1"),
  policy: P.hasPermission(read),
  resource: { id: "doc-1", owner: "u1" },
  action: "read",
  cache: "hit",
  outcome: new Decided({
    decision: new Allow({
      evaluationId: "g",
      subjectId: makeSubjectId("u1"),
      durationMillis: 2,
      trace: allowTrace(undefined),
    }),
  }),
});

/**
 * The bytes a record puts on the wire: version 4, the hand-written
 * `fixtures/sinkWireV3.ts` and `fixtures/sinkWireV2.ts` bytes with only the version
 * changed (a record with none of the version-4 keys writes the bytes of version 3,
 * which are version 2's for an established record, ADR-QD-214, ADR-QD-234).
 */
describe("v4 bytes: the writer writes the version-4 form of the earlier goldens", () => {
  const v4Of = stringOf;

  it("a decided record", () => {
    const record = new DecisionRecord({
      evaluationId: "g",
      at: 1,
      subjectId: makeSubjectId("u1"),
      policy: P.hasPermission(read),
      outcome: new Decided({
        decision: new Allow({
          evaluationId: "g",
          subjectId: makeSubjectId("u1"),
          durationMillis: 2,
          trace: allowTrace(["id"], [obligation("audit.log")]),
        }),
      }),
    });
    assert.strictEqual(v4Of(record), V4.asV4(V3.V3_DECIDED_ALLOW));
    assert.strictEqual(v4Of(record), V4.asV4(V2.V2_DECIDED_ALLOW));
  });

  it("a Failed record", () => {
    assert.strictEqual(v4Of(goldenFailed(new MissingResource({ attribute: "owner" }))), V4.asV4(V3.V3_FAILED_MISSING_RESOURCE));
    assert.strictEqual(V3.V3_FAILED_MISSING_RESOURCE, V3.asV3(V2.V2_FAILED_MISSING_RESOURCE));
  });

  it("a Failed record whose resolver cause is an Error", () => {
    assert.strictEqual(v4Of(goldenFailedCause), V4.asV4(V2.V2_FAILED_ATTRIBUTE_ERROR_CAUSE));
  });

  it("an obligation record", () => {
    assert.strictEqual(v4Of(goldenObligations), V4.asV4(V2.V2_OBLIGATIONS));
  });

  it("an obligation record carrying subjectId, action and resourceId", () => {
    assert.strictEqual(v4Of(goldenObligationsFull), V4.asV4(V2.V2_OBLIGATIONS_FULL_ENVELOPE));
  });

  it("a decision carrying resource, action and cache", () => {
    assert.strictEqual(v4Of(goldenFullEnvelope), V4.asV4(V2.V2_DECISION_FULL_ENVELOPE));
  });

  it("an established deny: the same bytes as version 2 with only the version changed (4)", () => {
    const record = new DecisionRecord({
      evaluationId: "g",
      at: 1,
      subjectId: makeSubjectId("u1"),
      policy: P.hasPermission(read),
      outcome: new Decided({
        decision: new Deny({
          evaluationId: "g",
          subjectId: makeSubjectId("u1"),
          durationMillis: 2,
          trace: denyTrace("no"),
        }),
      }),
    });
    assert.strictEqual(v4Of(record), V4.asV4(V3.V3_DECIDED_DENY));
    assert.strictEqual(V3.V3_DECIDED_DENY, V3.asV3(V2.V2_DECIDED_DENY));
  });
});

/**
 * Version 3 carries the trace's optional `undetermined` mark (ADR-QD-214): present, and
 * `true`, only on the denying node whose denial an unanswered question could have
 * turned into an allow, and written nowhere else.
 */
describe("wire version 3 carries the undetermined mark", () => {
  const markedTrace: DenyingTrace = {
    policyTag: "Rules",
    allowed: false,
    undetermined: true,
    reason: "rules[0] could not be established",
    children: [
      {
        policyTag: "HasRelationship",
        allowed: false,
        undetermined: true,
        reason: "no relationship resolver could confirm the 'owner' relation to 'doc-1'",
        children: [],
        obligations: [],
      },
    ],
    obligations: [],
  };
  const marked: SinkRecord = new DecisionRecord({
    evaluationId: "g",
    at: 1,
    subjectId: makeSubjectId("u1"),
    policy: P.rules([P.denyWhen(P.hasRelationship("owner"))]),
    outcome: new Decided({
      decision: new Deny({
        evaluationId: "g",
        subjectId: makeSubjectId("u1"),
        durationMillis: 2,
        trace: markedTrace,
      }),
    }),
  });

  it("a marked deny is written as version 4 with the key on the marked nodes only", () => {
    assert.strictEqual(stringOf(marked), V4.asV4(V3.V3_DECIDED_DENY_UNDETERMINED));
  });

  it("the written bytes decode back to the record, mark included", () => {
    assert.deepStrictEqual(recordOf(V3.V3_DECIDED_DENY_UNDETERMINED), recordOf(stringOf(marked)));
    const back = recordOf(V3.V3_DECIDED_DENY_UNDETERMINED);
    assert.strictEqual(back._tag, "Decision");
    if (back._tag !== "Decision" || back.outcome._tag !== "Decided") return;
    const trace = back.outcome.decision.trace;
    assert.strictEqual(trace.undetermined, true);
    assert.strictEqual(trace.children[0]?.undetermined, true);
  });

  it("an established trace carries no key at all, not a false one", () => {
    assert.notInclude(V3.V3_DECIDED_DENY, "undetermined");
    assert.notInclude(stringOf(recordOf(V3.V3_DECIDED_DENY)), "undetermined");
  });

  it("a mark whose value is not true is Malformed", () => {
    const text = V3.V3_DECIDED_DENY_UNDETERMINED.replace('"undetermined":true', '"undetermined":false');
    assert.strictEqual(refusalOfText(text)?._tag, "Malformed");
  });

  it("an allowing node that carries the mark is Malformed, nested or not", () => {
    const strayChild = V3.V3_DECIDED_DENY_UNDETERMINED.replace(
      '"policyTag":"HasRelationship","allowed":false,"undetermined":true',
      '"policyTag":"HasRelationship","allowed":true,"undetermined":true',
    );
    assert.notStrictEqual(strayChild, V3.V3_DECIDED_DENY_UNDETERMINED);
    const result = decodeSinkRecord(JSON.parse(strayChild));
    assert.isTrue(Result.isFailure(result));
    if (Result.isSuccess(result)) return;
    assert.strictEqual(result.failure.refusal._tag, "Malformed");

    const strayRoot = V3.V3_DECIDED_ALLOW.replace('"allowed":true', '"allowed":true,"undetermined":true');
    assert.notStrictEqual(strayRoot, V3.V3_DECIDED_ALLOW);
    assert.strictEqual(refusalOfText(strayRoot)?._tag, "Malformed");
  });

  it("each retained version-2 golden decodes to a record with no mark anywhere, and re-encodes as version 4", () => {
    for (const v2 of [
      V2.V2_DECIDED_ALLOW,
      V2.V2_DECIDED_ALLOW_ALL_FIELDS,
      V2.V2_DECIDED_DENY,
      V2.V2_FAILED_MISSING_RESOURCE,
      V2.V2_FAILED_ATTRIBUTE_ERROR_CAUSE,
      V2.V2_OBLIGATIONS,
      V2.V2_OBLIGATIONS_FULL_ENVELOPE,
      V2.V2_DECISION_FULL_ENVELOPE,
    ]) {
      const record = recordOf(v2);
      assert.notInclude(JSON.stringify(record), "undetermined");
      assert.strictEqual(stringOf(record), V4.asV4(v2));
    }
  });
});

/**
 * Versions 2 and 3 are the wire versions read (ADR-QD-096, its 2026-10-06
 * amendment, ADR-QD-214): `version` 2 or 3 and one tagged `outcome`. Each
 * version-2 golden decodes to the record the writer encoded. Version 1 — no `version` key, the outcome as
 * `decided`/`failed`, written before 0.10 — is refused as `UnsupportedVersion`.
 */
describe("decodeSinkRecord reads wire versions 2, 3 and 4, and only them", () => {
  const decided = (decision: Allow | Deny): SinkRecord =>
    new DecisionRecord({
      evaluationId: "g",
      at: 1,
      subjectId: makeSubjectId("u1"),
      policy: P.hasPermission(read),
      outcome: new Decided({ decision }),
    });
  const goldens: ReadonlyArray<readonly [string, string, SinkRecord]> = [
    [
      "an Allow with visibleFields and an obligation",
      V2.V2_DECIDED_ALLOW,
      decided(
        new Allow({
          evaluationId: "g",
          subjectId: makeSubjectId("u1"),
          durationMillis: 2,
          trace: allowTrace(["id"], [obligation("audit.log")]),
        }),
      ),
    ],
    [
      "an Allow with everything visible",
      V2.V2_DECIDED_ALLOW_ALL_FIELDS,
      decided(
        new Allow({
          evaluationId: "g",
          subjectId: makeSubjectId("u1"),
          durationMillis: 2,
          trace: allowTrace(undefined),
        }),
      ),
    ],
    [
      "a Deny",
      V2.V2_DECIDED_DENY,
      decided(
        new Deny({
          evaluationId: "g",
          subjectId: makeSubjectId("u1"),
          durationMillis: 2,
          trace: denyTrace("no"),
        }),
      ),
    ],
    [
      "a Failed record",
      V2.V2_FAILED_MISSING_RESOURCE,
      goldenFailed(new MissingResource({ attribute: "owner" })),
    ],
    [
      "a Failed record with an Error cause",
      V2.V2_FAILED_ATTRIBUTE_ERROR_CAUSE,
      goldenFailedCause,
    ],
    ["an obligation record", V2.V2_OBLIGATIONS, goldenObligations],
    ["an obligation record with identity keys", V2.V2_OBLIGATIONS_FULL_ENVELOPE, goldenObligationsFull],
    ["a full envelope", V2.V2_DECISION_FULL_ENVELOPE, goldenFullEnvelope],
  ];

  for (const [name, v2, original] of goldens) {
    it(`${name}: the v2 bytes decode to the record that was encoded`, () => {
      // Equal up to the named normalisations (INV-QD-096): what the writer's
      // own output decodes to.
      assert.deepStrictEqual(recordOf(v2), recordOf(stringOf(original)));
    });
  }

  it("a row written before the identity keys decodes with them absent, and re-encodes as version 4", () => {
    const decoded = recordOf(V2.V2_OBLIGATIONS);
    assert.strictEqual(decoded._tag, "Obligations");
    for (const key of ["subjectId", "action", "resourceId"]) {
      assert.isFalse(Object.hasOwn(decoded, key), key);
    }
    assert.strictEqual(stringOf(decoded), V4.asV4(V2.V2_OBLIGATIONS));
  });

  it("an obligation row's identity keys survive a round trip as typed values", () => {
    const decoded = recordOf(V2.V2_OBLIGATIONS_FULL_ENVELOPE);
    assert.strictEqual(decoded._tag, "Obligations");
    if (decoded._tag !== "Obligations") return;
    assert.strictEqual(decoded.subjectId, "u1");
    assert.strictEqual(decoded.action, "approve");
    assert.strictEqual(decoded.resourceId, "doc-1");
    assert.strictEqual(stringOf(decoded), V4.asV4(V2.V2_OBLIGATIONS_FULL_ENVELOPE));
  });

  it("a v2 record with an unknown top-level key decodes; a stray pre-0.10 `decided` beside `outcome` is one", () => {
    const text = JSON.stringify({ ...JSON.parse(V2.V2_FAILED_MISSING_RESOURCE), traceparent: "00-abc", decided: {} });
    assert.deepStrictEqual(recordOf(text), recordOf(V2.V2_FAILED_MISSING_RESOURCE));
  });

  describe("a malformed v2 outcome is Malformed", () => {
    const v2 = (outcome: unknown): string => JSON.stringify({ ...JSON.parse(V2.V2_FAILED_MISSING_RESOURCE), outcome });
    const decision = JSON.parse(V2.V2_DECIDED_DENY).outcome.decision;
    const cases: ReadonlyArray<readonly [string, string]> = [
      ["no outcome", JSON.stringify({ ...JSON.parse(V2.V2_FAILED_MISSING_RESOURCE), outcome: undefined })],
      ["Decided with no decision", v2({ _tag: "Decided" })],
      ["Failed with no error", v2({ _tag: "Failed" })],
      ["Failed carrying a stray decision", v2({ _tag: "Failed", error: { _tag: "MissingResource", attribute: "owner" }, decision })],
      ["an unknown outcome tag", v2({ _tag: "Skipped" })],
      ["an error carrying a code, which version 2 never had", v2({ _tag: "Failed", error: { _tag: "MissingResource", attribute: "owner", code: "ACL004" } })],
      ["an unknown key inside the decision", v2({ _tag: "Decided", decision: { ...decision, ttl: 60 } })],
    ];
    for (const [name, text] of cases) {
      it(name, () => {
        assert.strictEqual(refusalOfText(text)?._tag, "Malformed");
      });
    }

    it("no subjectId: required in versions 2, 3 and 4", () => {
      const text = JSON.stringify({ ...JSON.parse(V2.V2_FAILED_MISSING_RESOURCE), subjectId: undefined });
      assert.strictEqual(refusalOfText(text)?._tag, "Malformed");
    });
  });

  describe("any other version, or none, is UnsupportedVersion, naming what was sent and what is read", () => {
    const versions: ReadonlyArray<unknown> = [1, 5, "2", "3", null, 2.5, { major: 3 }];
    for (const version of versions) {
      it(`version: ${JSON.stringify(version)}`, () => {
        const text = JSON.stringify({ ...JSON.parse(V2.V2_FAILED_MISSING_RESOURCE), version });
        assert.deepStrictEqual(refusalOfText(text), DecodeRefusal.UnsupportedVersion({ version, supported: WIRE_VERSIONS }));
      });
    }

    it("no version key at all: version undefined", () => {
      const { version: _version, ...unversioned } = JSON.parse(V2.V2_FAILED_MISSING_RESOURCE);
      assert.deepStrictEqual(refusalOfText(JSON.stringify(unversioned)), UNVERSIONED);
    });

    it("the supported versions are 2, 3 and 4", () => {
      assert.deepStrictEqual(WIRE_VERSIONS, [2, 3, 4]);
    });
  });

  /**
   * The read set written out as `[2, 3, 4]`, not read back from `WIRE_VERSIONS`.
   *
   * The rows above compare `supported` with `WIRE_VERSIONS` itself, so a retyped version moves both
   * sides and still passes; these state `[2, 3, 4]` and the accepted `2`, `3` and `4` by hand (ADR-QD-096).
   */
  describe("the read set, written out: supported is [2, 3, 4], and versions 2, 3 and 4 decode", () => {
    const parsed = JSON.parse(V2.V2_FAILED_MISSING_RESOURCE);

    it("no version key: supported is [2, 3, 4], written out", () => {
      const { version: _version, ...unversioned } = parsed;
      assert.deepStrictEqual(
        refusalOfText(JSON.stringify(unversioned)),
        DecodeRefusal.UnsupportedVersion({ version: undefined, supported: [2, 3, 4] }),
      );
    });

    it("version 1: supported is [2, 3, 4], written out", () => {
      assert.deepStrictEqual(
        refusalOfText(JSON.stringify({ ...parsed, version: 1 })),
        DecodeRefusal.UnsupportedVersion({ version: 1, supported: [2, 3, 4] }),
      );
    });

    it("version 5: supported is [2, 3, 4], written out", () => {
      assert.deepStrictEqual(
        refusalOfText(JSON.stringify({ ...parsed, version: 5 })),
        DecodeRefusal.UnsupportedVersion({ version: 5, supported: [2, 3, 4] }),
      );
    });

    it("the string 2: supported is [2, 3, 4], written out", () => {
      assert.deepStrictEqual(
        refusalOfText(JSON.stringify({ ...parsed, version: "2" })),
        DecodeRefusal.UnsupportedVersion({ version: "2", supported: [2, 3, 4] }),
      );
    });

    it("versions 2, 3 and 4, written out, decode", () => {
      assert.strictEqual(refusalOfText(JSON.stringify({ ...parsed, version: 2 })), undefined);
      assert.strictEqual(refusalOfText(JSON.stringify({ ...parsed, version: 3 })), undefined);
      assert.strictEqual(refusalOfText(JSON.stringify({ ...parsed, version: 4 })), undefined);
    });

    // A version added to WIRE_VERSIONS without a schema would fail the strict decode as Malformed.
    for (const version of WIRE_VERSIONS) {
      it(`every version in the read set decodes: ${version}`, () => {
        assert.strictEqual(refusalOfText(JSON.stringify({ ...parsed, version })), undefined);
      });
    }
  });

  describe("pre-0.10 bytes (wire version 1) are refused whole, never upgraded (0.11.0)", () => {
    const cases: ReadonlyArray<readonly [string, string]> = [
      ["a decided record", PRE_010.decidedAllow],
      ["a failed record", PRE_010.failedMissingResource],
      ["an obligation record", PRE_010.obligations],
      ["a pre-0.5 failed record still carrying its code", PRE_010.pre05FailedWithCode],
      ["a record with no subjectId", PRE_010.noSubject],
      ["a record naming both outcomes", PRE_010.bothOutcomes],
    ];
    for (const [name, text] of cases) {
      it(`${name} is UnsupportedVersion, version undefined`, () => {
        assert.deepStrictEqual(refusalOfText(text), UNVERSIONED);
        assert.isTrue(Result.isFailure(decodeSinkRecord(JSON.parse(text))));
      });
    }

    it("the same record labelled version 1 is UnsupportedVersion, version 1", () => {
      const text = JSON.stringify({ ...JSON.parse(PRE_010.failedMissingResource), version: 1 });
      assert.deepStrictEqual(refusalOfText(text), DecodeRefusal.UnsupportedVersion({ version: 1, supported: WIRE_VERSIONS }));
    });
  });

  it("property: a v2 record naming no outcome, a malformed one, or an unknown nested key never decodes, and never throws (INV-QD-098)", () => {
    const base = JSON.parse(V2.V2_DECIDED_DENY);
    const decision = base.outcome.decision;
    const errorWire = { _tag: "MissingResource", attribute: "owner" };
    const malformed: FastCheck.Arbitrary<unknown> = FastCheck.oneof(
      FastCheck.constant({ ...base, outcome: undefined }),
      FastCheck.constant({ ...base, outcome: { _tag: "Decided", decision, error: errorWire } }),
      FastCheck.constant({ ...base, outcome: { _tag: "Failed", error: errorWire, decision } }),
      FastCheck.string({ minLength: 1 })
        .filter(
          (key) =>
            !["evaluationId", "subjectId", "durationMillis", "trace", "obligations", "reason", "_tag", "visibleFields", "__proto__"].includes(key),
        )
        .map((key) => ({ ...base, outcome: { _tag: "Decided", decision: { ...decision, [key]: 1 } } })),
      FastCheck.string({ minLength: 1 })
        .filter((key) => !["_tag", "attribute", "__proto__"].includes(key))
        .map((key) => ({ ...base, outcome: { _tag: "Failed", error: { ...errorWire, [key]: 1 } } })),
    );
    FastCheck.assert(
      FastCheck.property(malformed, (input) => Result.isFailure(decodeSinkRecord(JSON.parse(JSON.stringify(input))))),
      { numRuns: 300, seed: 1515 },
    );
  });
});

describe("the stored-record envelope (ARCH-11)", () => {
  const decision = (environment: string) =>
    new StoredRecord({
      environment,
      record: new DecisionRecord({
        evaluationId: "e-1",
        at: 1,
        subjectId: makeSubjectId("u1"),
        policy: P.hasPermission(read),
        outcome: new Decided({
          decision: new Allow({
            evaluationId: "e-1",
            subjectId: makeSubjectId("u1"),
            durationMillis: 2,
            trace: allowTrace(undefined),
          }),
        }),
      }),
    });
  const failed = (environment: string) =>
    new StoredRecord({
      environment,
      record: new DecisionRecord({
        evaluationId: "e-2",
        at: 2,
        subjectId: makeSubjectId("u1"),
        policy: P.hasPermission(read),
        outcome: new Failed({ error: new MissingResource({ attribute: "owner" }) }),
      }),
    });
  const obligations = (environment: string) =>
    new StoredRecord({
      environment,
      record: new ObligationRecord({ evaluationId: "e-3", at: 3, outcome: "Discharged", obligationIds: ["o"] }),
    });

  const roundTrip = (stored: ReturnType<typeof decision>) =>
    Result.flatMap(encodeStoredRecordString(stored), (text) =>
      Result.mapError(decodeStoredRecordString(text), (error) => error.refusal._tag));

  it("a decision, a failure and an obligation record round-trip with three labels", () => {
    for (const [stored, environment] of [
      [decision("Server"), "Server"],
      [failed("Client"), "Client"],
      [obligations("Edge"), "Edge"],
    ] as const) {
      const back = roundTrip(stored);
      assert.isTrue(Result.isSuccess(back), environment);
      if (Result.isSuccess(back)) {
        assert.strictEqual(back.success.environment, environment);
        assert.strictEqual(back.success.record._tag, stored.record._tag);
        assert.strictEqual(back.success.record.evaluationId, stored.record.evaluationId);
      }
    }
  });

  it("the rebuilt record keeps its class, and a failure's cause is preserved", () => {
    const back = Result.getOrThrow(decodeStoredRecordString(Result.getOrThrow(encodeStoredRecordString(failed("S")))));
    assert.instanceOf(back, StoredRecord);
    assert.instanceOf(back.record, DecisionRecord);
    assert.isTrue(back.record._tag === "Decision" && back.record.outcome._tag === "Failed");
    const withCause = Result.getOrThrow(
      decodeStoredRecord({ environment: "S", record: JSON.parse(V2.V2_FAILED_ATTRIBUTE_ERROR_CAUSE) }),
    );
    const error =
      withCause.record._tag === "Decision" && withCause.record.outcome._tag === "Failed"
        ? withCause.record.outcome.error
        : undefined;
    assert.strictEqual(error?._tag, "AttributeResolveError");
    if (error?._tag === "AttributeResolveError") {
      assert.instanceOf(error.cause, Error);
      assert.strictEqual(error.cause instanceof Error ? error.cause.message : "", "db down");
    }
    const ob = Result.getOrThrow(decodeStoredRecord(Result.getOrThrow(encodeStoredRecord(obligations("E")))));
    assert.instanceOf(ob, StoredRecord);
    assert.instanceOf(ob.record, ObligationRecord);
  });

  it("the environment is the producer's and survives unchanged, whatever it says", () => {
    for (const environment of ["Server", "", "édge ✓", "a\"b"]) {
      const back = roundTrip(obligations(environment));
      assert.strictEqual(Result.isSuccess(back) ? back.success.environment : "<refused>", environment);
    }
  });

  it("pins the encoded envelope", () => {
    assert.strictEqual(
      Result.getOrThrow(encodeStoredRecordString(obligations("Edge"))),
      '{"environment":"Edge","record":{"_tag":"Obligations","version":4,"evaluationId":"e-3","at":3,"outcome":"Discharged","obligationIds":["o"]}}',
    );
  });

  it("an unknown top-level envelope key is ignored, as on the record (ADR-QD-096)", () => {
    const back = decodeStoredRecord({ environment: "Edge", record: JSON.parse(V2.V2_OBLIGATIONS), cursor: "x" });
    assert.isTrue(Result.isSuccess(back));
  });

  it("an envelope with a bad environment or no record is Malformed", () => {
    for (const input of [
      { environment: 1, record: JSON.parse(V2.V2_OBLIGATIONS) },
      { record: JSON.parse(V2.V2_OBLIGATIONS) },
      { environment: "Edge" },
      "text",
      [1],
      null,
    ]) {
      const back = decodeStoredRecord(input);
      assert.isTrue(Result.isFailure(back) && back.failure.refusal._tag === "Malformed", JSON.stringify(input));
    }
  });

  it("each envelope refusal names its own reason", () => {
    const record = JSON.parse(V2.V2_OBLIGATIONS);
    const reasonOf = (input: unknown): string | undefined => {
      const back = decodeStoredRecord(input);
      return Result.isFailure(back) && back.failure.refusal._tag === "Malformed" ? back.failure.refusal.message : undefined;
    };
    for (const input of ["text", [1], null]) {
      assert.strictEqual(reasonOf(input), "Expected object");
    }
    for (const input of [{}, { cursor: "x" }, { record }]) {
      assert.strictEqual(reasonOf(input), 'Missing key\n  at ["environment"]');
    }
    assert.strictEqual(reasonOf({ environment: 1, record }), 'Expected string\n  at ["environment"]');
    assert.strictEqual(reasonOf({ environment: "Edge" }), 'Missing key\n  at ["record"]');
  });

  it("a record the envelope carries is decoded by decodeSinkRecord's rules", () => {
    const unsupported = decodeStoredRecord({ environment: "E", record: { ...JSON.parse(V2.V2_OBLIGATIONS), version: 5 } });
    assert.isTrue(Result.isFailure(unsupported) && unsupported.failure.refusal._tag === "UnsupportedVersion");
    const pre010 = decodeStoredRecord({ environment: "E", record: JSON.parse(PRE_010.obligations) });
    assert.deepStrictEqual(Result.isFailure(pre010) ? pre010.failure.refusal : undefined, UNVERSIONED);
    assert.isTrue(Result.isFailure(decodeStoredRecordString("{not json")));
    const notJson = decodeStoredRecordString("{not json");
    assert.isTrue(Result.isFailure(notJson) && notJson.failure.refusal._tag === "NotJson");
  });

  it("a bare record — what a server older than 0.10 sends — is refused as Malformed, never stamped", () => {
    for (const bare of [JSON.parse(V2.V2_OBLIGATIONS), JSON.parse(PRE_010.obligations)]) {
      const refused = decodeStoredRecord(bare);
      assert.isTrue(Result.isFailure(refused) && refused.failure.refusal._tag === "Malformed", JSON.stringify(bare));
      assert.include(
        Result.isFailure(refused) && refused.failure.refusal._tag === "Malformed" ? refused.failure.refusal.message : "",
        'Missing key\n  at ["environment"]',
      );
    }
    const viaText = decodeStoredRecordString(V2.V2_OBLIGATIONS);
    assert.isTrue(Result.isFailure(viaText) && viaText.failure.refusal._tag === "Malformed");
  });

  it("a non-JSON-safe resource is refused, not thrown", () => {
    const stored = new StoredRecord({
      environment: "Server",
      record: new DecisionRecord({
        evaluationId: "e-4",
        at: 4,
        subjectId: makeSubjectId("u1"),
        policy: P.hasPermission(read),
        resource: { id: "r", tags: new Set(["x"]) },
        outcome: new Failed({ error: new MissingResource({ attribute: "owner" }) }),
      }),
    });
    const refused = encodeStoredRecord(stored);
    assert.isTrue(Result.isFailure(refused) && refused.failure.refusal._tag === "Opaque");
  });

  // C7, flipped: a host's served backlog now decodes element by element.
  it.effect("a backlog served through the envelope decodes element by element", () =>
    Effect.gen(function* () {
      const log = yield* makeDecisionLog({ environment: "Server" });
      yield* evaluate(P.hasPermission(read)).pipe(Effect.provide(log.layer));
      yield* log.ingest(new ObligationRecord({ evaluationId: "x", at: 1, outcome: "Refused", obligationIds: [] }), "Edge");

      const served: ReadonlyArray<unknown> = JSON.parse(
        JSON.stringify((yield* log.snapshot).flatMap((stored) => {
          const json = encodeStoredRecord(stored);
          return Result.isSuccess(json) ? [json.success] : [];
        })),
      );
      assert.strictEqual(served.length, 2);
      const back = served.map((element) => decodeStoredRecord(element));
      assert.isTrue(back.every(Result.isSuccess));
      assert.deepStrictEqual(
        back.map((r) => (Result.isSuccess(r) ? r.success.environment : "")).sort(),
        ["Edge", "Server"],
      );
    }).pipe(Effect.provide(testLayer(subjectWith({ permissions: ["doc:read"] })))));
});

/**
 * The value `encodeSinkRecord` hands forwarding's `send`, the audit row and
 * `StoredRecordJson` keeps today's keys, in today's order, with no
 * `undefined`-valued own key (ARCH-71).
 *
 * The goldens above pin the text, where `JSON.stringify` drops an `undefined`
 * value; the value itself is what other code reads, and a schema-driven
 * projection would add the key back unless something removes it. The bare
 * question's records are what `evaluate` builds: every optional key passed, as
 * `undefined`.
 */
describe("ARCH-71: the encoded value keeps today's keys", () => {
  const DECISION_REQUIRED = ["_tag", "version", "evaluationId", "at", "subjectId", "policy"] as const;
  const bareFailed: SinkRecord = new DecisionRecord({
    evaluationId: "g",
    at: 1,
    subjectId: makeSubjectId("u1"),
    policy: P.hasPermission(read),
    resource: undefined,
    action: undefined,
    cache: undefined,
    outcome: new Failed({ error: new MissingResource({ attribute: "owner" }) }),
  });
  const bareDecided: SinkRecord = new DecisionRecord({
    evaluationId: "g",
    at: 1,
    subjectId: makeSubjectId("u1"),
    policy: P.hasPermission(read),
    resource: undefined,
    action: undefined,
    cache: undefined,
    outcome: new Decided({
      decision: new Allow({
        evaluationId: "g",
        subjectId: makeSubjectId("u1"),
        durationMillis: 2,
        trace: allowTrace(undefined),
      }),
    }),
  });
  const bareObligations: SinkRecord = new ObligationRecord({
    evaluationId: "g",
    at: 1,
    outcome: "Discharged",
    obligationIds: ["audit.log"],
    subjectId: undefined,
    action: undefined,
    resourceId: undefined,
  });
  const cases: ReadonlyArray<readonly [string, SinkRecord, ReadonlyArray<string>]> = [
    ["a Failed decision", goldenFailed(new MissingResource({ attribute: "owner" })), [...DECISION_REQUIRED, "outcome"]],
    ["a Failed decision with an Error cause", goldenFailedCause, [...DECISION_REQUIRED, "outcome"]],
    ["a bare question's Failed decision, every optional key passed as undefined", bareFailed, [...DECISION_REQUIRED, "outcome"]],
    ["a bare question's Decided decision, every optional key passed as undefined", bareDecided, [...DECISION_REQUIRED, "outcome"]],
    [
      "a decision with resource, action and cache",
      goldenFullEnvelope,
      [...DECISION_REQUIRED, "resource", "action", "cache", "outcome"],
    ],
    ["an obligation record", goldenObligations, ["_tag", "version", "evaluationId", "at", "outcome", "obligationIds"]],
    [
      "an obligation record with its identity keys passed as undefined",
      bareObligations,
      ["_tag", "version", "evaluationId", "at", "outcome", "obligationIds"],
    ],
    [
      "an obligation record with subjectId, action and resourceId",
      goldenObligationsFull,
      ["_tag", "version", "evaluationId", "at", "outcome", "obligationIds", "subjectId", "action", "resourceId"],
    ],
  ];
  for (const [name, record, keys] of cases) {
    it(`${name}: today's ordered keys, none undefined`, () => {
      const value = jsonOf(record);
      assert.deepStrictEqual(Object.keys(value), keys);
      assert.deepStrictEqual(
        Object.entries(value).filter(([, v]) => v === undefined),
        [],
      );
    });
  }
});

/**
 * Whole `Malformed` refusal messages `decodeSinkRecord` gives, written out by
 * hand from a run on the unchanged decoder.
 *
 * Devtools and audit show these messages, and the cases above check substrings
 * only. A change in how the record is walked (a wrapping schema, a second walk)
 * would show as a path prefix here first, before any substring check noticed.
 */
describe("the Malformed message decodeSinkRecord gives, written out", () => {
  const policy = { _tag: "HasPermission", permission: { resource: "doc", action: "read" } };
  const decision = {
    _tag: "Allow",
    evaluationId: "g",
    subjectId: "u1",
    durationMillis: 2,
    trace: { policyTag: "HasPermission", allowed: true, children: [], obligations: [] },
    obligations: [],
  };
  const outcome = { _tag: "Decided", decision };
  const record = { _tag: "Decision", version: 2, evaluationId: "g", at: 1, subjectId: "u1", policy, outcome };

  const refusalOf = (input: unknown) => {
    const result = decodeSinkRecord(input);
    return Result.isFailure(result) ? result.failure.refusal : undefined;
  };

  it("at is Infinity", () => {
    assert.deepStrictEqual(
      refusalOf({ ...record, at: Number.POSITIVE_INFINITY }),
      DecodeRefusal.Malformed({ message: "Expected a finite number\n  at [\"at\"]" }),
    );
  });

  it("at is NaN", () => {
    assert.deepStrictEqual(refusalOf({ ...record, at: Number.NaN }), DecodeRefusal.Malformed({ message: "Expected a finite number\n  at [\"at\"]" }));
  });

  it("an unknown decision _tag", () => {
    assert.deepStrictEqual(
      refusalOf({ ...record, outcome: { ...outcome, decision: { ...decision, _tag: "Maybe" } } }),
      DecodeRefusal.Malformed({ message: "Expected { readonly \"_tag\": \"Allow\", ... } | { readonly \"_tag\": \"Deny\", ... }\n  at [\"outcome\"][\"decision\"]" }),
    );
  });

  it("a subjectId that is not a string", () => {
    assert.deepStrictEqual(refusalOf({ ...record, subjectId: 1 }), DecodeRefusal.Malformed({ message: "Expected string\n  at [\"subjectId\"]" }));
  });

  it("no outcome", () => {
    const { outcome: _outcome, ...withoutOutcome } = record;
    assert.deepStrictEqual(refusalOf(withoutOutcome), DecodeRefusal.Malformed({ message: "Missing key\n  at [\"outcome\"]" }));
  });

  it("a stray second outcome", () => {
    assert.deepStrictEqual(
      refusalOf({ ...record, outcome: { ...outcome, error: { _tag: "MissingResource", attribute: "owner" } } }),
      DecodeRefusal.Malformed({ message: "Expected no excess property\n  at [\"outcome\"][\"error\"]" }),
    );
  });

  it("a typo inside the embedded policy", () => {
    assert.deepStrictEqual(
      refusalOf({ ...record, policy: { ...policy, permision: "x" } }),
      DecodeRefusal.Malformed({ message: "Expected no excess property\n  at [\"policy\"][\"permision\"]" }),
    );
  });
});

/**
 * The single decode's JSON form is the base's: what the writer's goldens say,
 * in schema key order, an explicit `undefined` optional field kept and an unknown
 * envelope key absent (ADR-QD-153).
 *
 * `decodeSinkRecordWithJson` is the decode audit persists from, so a `json` that
 * differed from what was validated (the input's key order, a kept unknown key, a
 * dropped `undefined` key) would store bytes no writer wrote.
 */
describe("decodeSinkRecordWithJson: the record and its JSON form from one decode", () => {
  const jsonOfText = (text: string, input: unknown = JSON.parse(text)): SinkRecordJson =>
    Result.match(decodeSinkRecordWithJson(input), {
      onSuccess: ({ json }) => json,
      onFailure: (error) => assert.fail(`refused: ${JSON.stringify(error.refusal)}`),
    });

  it("each version-2 golden reads to its record and to its own text", () => {
    for (const text of [
      V2.V2_DECIDED_ALLOW,
      V2.V2_DECIDED_ALLOW_ALL_FIELDS,
      V2.V2_DECIDED_DENY,
      V2.V2_FAILED_MISSING_RESOURCE,
      V2.V2_FAILED_ATTRIBUTE_ERROR_CAUSE,
      V2.V2_OBLIGATIONS,
      V2.V2_OBLIGATIONS_FULL_ENVELOPE,
      V2.V2_DECISION_FULL_ENVELOPE,
    ]) {
      const both = decodeSinkRecordWithJson(JSON.parse(text));
      assert.isTrue(Result.isSuccess(both));
      if (Result.isFailure(both)) return;
      assert.strictEqual(JSON.stringify(both.success.json), text);
      assert.deepStrictEqual(both.success.record, recordOf(text));
    }
  });

  it("an unknown envelope key is absent from the JSON form", () => {
    const json = jsonOfText("", { ...JSON.parse(V2.V2_DECIDED_ALLOW), traceparent: "00-abc" });
    assert.notProperty(json, "traceparent");
    assert.strictEqual(JSON.stringify(json), V2.V2_DECIDED_ALLOW);
  });

  it("a record whose keys are reversed gives its JSON form in schema order", () => {
    const reversed = Object.fromEntries(Object.entries(JSON.parse(V2.V2_DECIDED_ALLOW)).reverse());
    assert.deepStrictEqual(Object.keys(reversed).slice(0, 2), ["outcome", "policy"]);
    const json = jsonOfText("", reversed);
    assert.deepStrictEqual(Object.keys(json), [
      "_tag",
      "version",
      "evaluationId",
      "at",
      "subjectId",
      "policy",
      "outcome",
    ]);
    assert.strictEqual(JSON.stringify(json), V2.V2_DECIDED_ALLOW);
  });

  it("an explicit undefined optional field keeps its key", () => {
    const json = jsonOfText("", { ...JSON.parse(V2.V2_DECIDED_ALLOW), resource: undefined });
    assert.isTrue(Object.hasOwn(json, "resource"));
    assert.deepStrictEqual(Object.keys(json), [
      "_tag",
      "version",
      "evaluationId",
      "at",
      "subjectId",
      "policy",
      "resource",
      "outcome",
    ]);
  });

  it("it refuses exactly what decodeSinkRecord refuses", () => {
    let deep: unknown = { _tag: "HasRole", role: "x" };
    for (let i = 0; i < 60_000; i++) deep = { _tag: "Not", policy: deep };
    const base = JSON.parse(V2.V2_DECIDED_ALLOW);
    const { outcome: _outcome, ...noOutcome } = base;
    const { version: _version, ...unversioned } = base;
    for (const [input, refusal] of [
      [{ ...base, policy: deep }, DecodeRefusal.TooDeep({ maxDepth: MAX_DECODE_DEPTH })],
      [{ ...base, version: 5 }, DecodeRefusal.UnsupportedVersion({ version: 5, supported: WIRE_VERSIONS })],
      [unversioned, UNVERSIONED],
      [noOutcome, DecodeRefusal.Malformed({ message: 'Missing key\n  at ["outcome"]' })],
    ] as const) {
      const both = decodeSinkRecordWithJson(input);
      const alone = decodeSinkRecord(input);
      assert.isTrue(Result.isFailure(both) && Result.isFailure(alone));
      if (Result.isSuccess(both) || Result.isSuccess(alone)) return;
      assert.deepStrictEqual(both.failure.refusal, refusal);
      assert.deepStrictEqual(both.failure, alone.failure);
    }
  });
});

/**
 * A member the error could not fill is absent on the wire, not present as
 * `undefined` and not refused on decode: a signature read whose request the key
 * refuses fails with no subject id (BEH-QD-410), and its record is read back as
 * written.
 */
describe("an error member a refused request could not fill stays absent \
across the wire", () => {
  it.effect(
    "a SignatureHistoryUnavailable with no subject id round-trips \
without one",
    () =>
      Effect.gen(function* () {
        // `JSON.parse` returns `any`, which is what an untyped JavaScript caller
        // hands over (no `as`); a symbol is the one value it cannot carry.
        const refused = JSON.parse("{}");
        refused.subjectId = Symbol("alice");
        const error = signatureHistoryPort.failure([refused], "store down");
        const encoded = jsonOf(
          new DecisionRecord({
            evaluationId: "e",
            at: 0,
            subjectId: makeSubjectId("u1"),
            policy: P.hasPermission(read),
            outcome: new Failed({ error }),
          }),
        );
        const wire = wireErrorOf(encoded);
        assert.isTrue(Predicate.isObject(wire));
        if (Predicate.isObject(wire)) assert.isFalse(Object.hasOwn(wire, "subjectId"));

        const decoded = yield* decodeEffect(JSON.parse(JSON.stringify(encoded)));
        const failure =
          decoded._tag === "Decision" && decoded.outcome._tag === "Failed"
            ? decoded.outcome.error
            : undefined;
        assert.instanceOf(failure, SignatureHistoryUnavailable);
        if (failure instanceof SignatureHistoryUnavailable) {
          assert.isFalse(Object.hasOwn(failure, "subjectId"));
          assert.strictEqual(failure.cause, "store down");
        }
      }),
  );

  it.effect(
    "a DecisionHistoryUnavailable with no event round-trips \
without one",
    () =>
      Effect.gen(function* () {
        // `JSON.parse` returns `any`, which is what an untyped JavaScript caller
        // hands over (no `as`); a symbol is the one value it cannot carry.
        const refused = JSON.parse('{"subjectId":"alice"}');
        refused.event = Symbol("approved");
        const error = decisionHistoryPort.failure([refused], "store down");
        const encoded = jsonOf(
          new DecisionRecord({
            evaluationId: "e",
            at: 0,
            subjectId: makeSubjectId("u1"),
            policy: P.hasPermission(read),
            outcome: new Failed({ error }),
          }),
        );
        const wire = wireErrorOf(encoded);
        assert.isTrue(Predicate.isObject(wire));
        if (Predicate.isObject(wire)) assert.isFalse(Object.hasOwn(wire, "event"));

        const decoded = yield* decodeEffect(JSON.parse(JSON.stringify(encoded)));
        const failure =
          decoded._tag === "Decision" && decoded.outcome._tag === "Failed"
            ? decoded.outcome.error
            : undefined;
        assert.instanceOf(failure, DecisionHistoryUnavailable);
        if (failure instanceof DecisionHistoryUnavailable) {
          assert.isFalse(Object.hasOwn(failure, "event"));
          assert.strictEqual(failure.cause, "store down");
        }
      }),
  );

  it.effect(
    "a MissingResourceId with no relation round-trips without one",
    () =>
      Effect.gen(function* () {
        const encoded = jsonOf(
          new DecisionRecord({
            evaluationId: "e",
            at: 0,
            subjectId: makeSubjectId("u1"),
            policy: P.hasPermission(read),
            outcome: new Failed({ error: new MissingResourceId({}) }),
          }),
        );
        const wire = wireErrorOf(encoded);
        assert.isTrue(Predicate.isObject(wire));
        if (Predicate.isObject(wire)) assert.isFalse(Object.hasOwn(wire, "relation"));

        // What this codec wrote, and the bare payload a sender with no relation writes.
        const sent: ReadonlyArray<unknown> = [
          JSON.parse(JSON.stringify(encoded)),
          {
            _tag: "Decision",
            version: 2,
            evaluationId: "e",
            at: 0,
            subjectId: "u1",
            policy: P.hasPermission(read),
            outcome: { _tag: "Failed", error: { _tag: "MissingResourceId" } },
          },
        ];
        for (const input of sent) {
          const decoded = yield* decodeEffect(input);
          const failure =
            decoded._tag === "Decision" && decoded.outcome._tag === "Failed"
              ? decoded.outcome.error
              : undefined;
          assert.instanceOf(failure, MissingResourceId);
          if (failure instanceof MissingResourceId) {
            assert.isFalse(Object.hasOwn(failure, "relation"));
          }
        }
      }),
  );
});

/**
 * Wire version 4 adds the optional `traceId`, `spanId`, `policyRef` and `erased` keys
 * (ADR-QD-234, ADR-QD-235, BEH-QD-905): each absent unless set, in a stable place, and
 * `erased` a closed struct of counts.
 */
describe("wire version 4 carries the span, policy and erased keys (BEH-QD-905)", () => {
  const failed = (extra: Record<string, unknown>): SinkRecord =>
    new DecisionRecord({
      evaluationId: "g",
      at: 1,
      subjectId: makeSubjectId("u1"),
      policy: P.hasPermission(read),
      outcome: new Failed({ error: new MissingResource({ attribute: "owner" }) }),
      ...extra,
    });

  const allKeys: SinkRecord = failed({
    resource: { id: "doc-1" },
    action: "read",
    cache: "miss",
    traceId: "0af7651916cd43dd8448eb211c80319c",
    spanId: "b7ad6b7169203331",
    policyRef: "docs.read",
    erased: { resourceFields: 2, resourceId: 1, text: 3, paths: ["owner.email"], total: true },
  });

  it("a decision with every new key is written as version 4, the keys after cache", () => {
    assert.strictEqual(stringOf(allKeys), V4.V4_FAILED_ALL_KEYS);
  });

  it("the version-4 bytes decode back Equal to the record", () => {
    assert.isTrue(Equal.equals(recordOf(V4.V4_FAILED_ALL_KEYS), allKeys));
  });

  it("a decision with none of the new keys round-trips Equal, and writes no key for them", () => {
    const bare = failed({});
    assert.strictEqual(stringOf(bare), V4.V4_FAILED_NO_NEW_KEYS);
    assert.isTrue(Equal.equals(recordOf(V4.V4_FAILED_NO_NEW_KEYS), bare));
    for (const key of ["traceId", "spanId", "policyRef", "erased"]) {
      assert.notInclude(V4.V4_FAILED_NO_NEW_KEYS, key);
    }
  });

  it("a version-3 record still decodes, with no new key", () => {
    const back = recordOf(V3.V3_FAILED_MISSING_RESOURCE);
    assert.strictEqual(back._tag, "Decision");
    if (back._tag !== "Decision") return;
    assert.isUndefined(back.traceId);
    assert.isUndefined(back.erased);
  });

  it("an obligation record carries traceId, spanId and erased after resourceId", () => {
    const record: SinkRecord = new ObligationRecord({
      evaluationId: "o",
      at: 1,
      outcome: "Discharged",
      obligationIds: ["audit.log"],
      subjectId: makeSubjectId("u1"),
      action: "read",
      resourceId: makeResourceId("doc-1"),
      traceId: "0af7651916cd43dd8448eb211c80319c",
      spanId: "b7ad6b7169203331",
      erased: { text: 1 },
    });
    assert.strictEqual(stringOf(record), V4.V4_OBLIGATIONS_ALL_KEYS);
    assert.isTrue(Equal.equals(recordOf(V4.V4_OBLIGATIONS_ALL_KEYS), record));
  });

  describe("erased is a closed struct of counts", () => {
    const withErased = (erased: string): string =>
      V4.V4_FAILED_ALL_KEYS.replace(/"erased":\{[^}]*\}/, `"erased":${erased}`);

    it("a key it does not declare is Malformed", () => {
      assert.strictEqual(refusalOfText(withErased('{"extra":1}'))?._tag, "Malformed");
    });

    for (const bad of ['{"resourceFields":-1}', '{"resourceFields":1.5}', '{"total":false}', '{"paths":[1]}']) {
      it(`${bad} is Malformed`, () => {
        assert.strictEqual(refusalOfText(withErased(bad))?._tag, "Malformed");
      });
    }

    it("an empty erased is admitted", () => {
      assert.strictEqual(refusalOfText(withErased("{}")), undefined);
    });
  });

  it("version 5 is UnsupportedVersion with supported [2, 3, 4], written out", () => {
    assert.deepStrictEqual(
      refusalOfText(V4.V4_FAILED_NO_NEW_KEYS.replace('"version":4', '"version":5')),
      DecodeRefusal.UnsupportedVersion({ version: 5, supported: [2, 3, 4] }),
    );
  });
});

/**
 * A record outcome can be withheld (ADR-QD-234, ADR-QD-235, BEH-QD-909): a struct of
 * `kept` alone, closed on the wire, so a redacted record cannot carry text a reader
 * would show.
 */
describe("the Withheld outcome is on the version-4 wire (BEH-QD-909)", () => {
  const withheld = (kept: WithheldKept): SinkRecord =>
    new DecisionRecord({
      evaluationId: "g",
      at: 1,
      subjectId: makeSubjectId("u1"),
      policy: P.hasPermission(read),
      outcome: new Withheld({ kept }),
    });

  const withheldText = (outcome: string): string =>
    V4.V4_FAILED_NO_NEW_KEYS.replace(/"outcome":.*\}$/, `"outcome":${outcome}}`);

  it("a withheld Deny is written as the outcome {_tag, kept} and nothing more", () => {
    assert.strictEqual(
      stringOf(withheld("Deny")),
      withheldText('{"_tag":"Withheld","kept":"Deny"}'),
    );
  });

  it("the version-4 withheld goldens decode to a record whose outcome is Withheld", () => {
    for (const [text, kept] of [
      [V4.V4_WITHHELD_DENY, "Deny"],
      [V4.V4_WITHHELD_FAILURE, "MissingResource"],
    ] as const) {
      const record = recordOf(text);
      assert.strictEqual(record._tag, "Decision");
      if (record._tag !== "Decision") return;
      assert.isTrue(Equal.equals(record.outcome, new Withheld({ kept })));
      assert.strictEqual(stringOf(record), text);
    }
  });

  it("a withheld outcome decodes back Equal, whatever it kept", () => {
    const allKept: ReadonlyArray<WithheldKept> = [
      "Allow",
      "Deny",
      "AttributeResolveError",
      "RelationshipResolveError",
      "DecisionHistoryUnavailable",
      "CustomPredicateError",
      "SignatureHistoryUnavailable",
      "MissingAction",
      "MissingResource",
      "MissingResourceId",
      "PolicyTooDeep",
    ];
    for (const kept of allKept) {
      const record = withheld(kept);
      assert.isTrue(Equal.equals(recordOf(stringOf(record)), record), kept);
    }
  });

  it("a kept that is neither a verdict nor an evaluation error tag is Malformed", () => {
    for (const kept of ['"Maybe"', '"AccessDenied"', "1", "null"]) {
      assert.strictEqual(
        refusalOfText(withheldText(`{"_tag":"Withheld","kept":${kept}}`))?._tag,
        "Malformed",
        kept,
      );
    }
  });

  it("a Withheld with an extra key (a reason, a trace, a decision) is Malformed", () => {
    for (const extra of ['"reason":"x"', '"trace":{}', '"error":{}']) {
      assert.strictEqual(
        refusalOfText(withheldText(`{"_tag":"Withheld","kept":"Deny",${extra}}`))?._tag,
        "Malformed",
        extra,
      );
    }
  });

  it("a Withheld with no kept is Malformed", () => {
    assert.strictEqual(refusalOfText(withheldText('{"_tag":"Withheld"}'))?._tag, "Malformed");
  });

  it("Decided and Failed records still round-trip, unchanged", () => {
    const failed = recordOf(V4.V4_FAILED_NO_NEW_KEYS);
    assert.strictEqual(stringOf(failed), V4.V4_FAILED_NO_NEW_KEYS);
  });
});
