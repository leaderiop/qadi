import { assert, describe, it } from "@effect/vitest";
import * as Cause from "effect/Cause";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as Fiber from "effect/Fiber";
import * as FastCheck from "fast-check";
import * as TestClock from "effect/testing/TestClock";
import * as Layer from "effect/Layer";
import * as Metric from "effect/Metric";
import * as References from "effect/References";
import * as Schedule from "effect/Schedule";
import * as Tracer from "effect/Tracer";
import {
  AttributeResolver,
  attributeResolverPort,
  attributeResolverRetrying,
} from "../src/AttributeResolver.ts";
import { isAllowed } from "../src/Decision.ts";
import { DecisionCache, decisionCacheLayer } from "../src/DecisionCache.ts";
import type { SinkRecord } from "../src/DecisionRecord.ts";
import { DecisionSink } from "../src/DecisionSink.ts";
import { customPredicateFromRecord, customPredicatePort } from "../src/CustomPredicate.ts";
import {
  DecisionHistory,
  DecisionHistoryUnknown,
  decisionHistoryFromEvents,
  decisionHistoryPort,
} from "../src/DecisionHistory.ts";
import {
  AttributeResolveError,
  CustomPredicateError,
  DecisionHistoryUnavailable,
  RelationshipResolveError,
  SignatureHistoryUnavailable,
} from "../src/Errors.ts";
import { evaluate } from "../src/Evaluate.ts";
import { denialEvent, evaluateSpan } from "../src/EvaluationSpan.ts";
import { decisionsTotal, denialsByPolicyTagTotal, evaluationDurationMillis } from "../src/EvaluationMetrics.ts";
import * as M from "../src/Matcher.ts";
import { obligation } from "../src/Obligation.ts";
import { permission } from "../src/Permission.ts";
import * as P from "../src/Policy.ts";
import {
  RelationshipResolver,
  relationshipResolverFromEdges,
  relationshipResolverPort,
} from "../src/RelationshipResolver.ts";
import { signatureHistoryFromSignatures, signatureHistoryPort } from "../src/SignatureHistory.ts";
import {
  chain,
  allAttributesOf,
  attributesOf,
  collectingLogger,
  collectingTracer,
  hostile,
  hostileError,
  isolatedMetrics,
  subjectWith,
  testLayer,
} from "./helpers.ts";
import { scriptedPort } from "../src/PortDoubles.ts";
import { PortReply } from "../src/PortDescription.ts";
import { decodeSpan, encodeSpan, logAnnotations } from "../src/PortSpanEncode.ts";

const read = permission("doc", "read");
const write = permission("doc", "write");

describe("leaf policies", () => {
  it.effect("HasPermission allows when the key is present, with an empty trace", () =>
    Effect.gen(function* () {
      const d = yield* evaluate(P.hasPermission(read));
      assert.isTrue(isAllowed(d));
      assert.strictEqual(d.trace.policyTag, "HasPermission");
      assert.deepStrictEqual(d.trace.children, []);
    }).pipe(Effect.provide(testLayer(subjectWith({ permissions: ["doc:read"] })))));

  it.effect("HasPermission denies with a reason naming the key, and an empty trace", () =>
    Effect.gen(function* () {
      const d = yield* evaluate(P.hasPermission(write));
      assert.isFalse(isAllowed(d));
      assert.strictEqual(d.trace.policyTag, "HasPermission");
      assert.deepStrictEqual(d.trace.children, []);
      if (d._tag !== "Deny") return;
      assert.strictEqual(d.reason, "subject lacks permission 'doc:write'");
    }).pipe(Effect.provide(testLayer(subjectWith({})))));

  it.effect("HasRole matches inherited role names", () =>
    Effect.gen(function* () {
      const d = yield* evaluate(P.hasRole("editor"));
      assert.isTrue(isAllowed(d));
    }).pipe(Effect.provide(testLayer(subjectWith({ roles: ["admin", "editor"] })))));

  it.effect("HasAttribute reads from the subject without a resolver", () =>
    Effect.gen(function* () {
      const d = yield* evaluate(P.hasAttribute("level", M.gte(3)));
      assert.isTrue(isAllowed(d));
      assert.strictEqual(d.trace.policyTag, "HasAttribute");
      assert.deepStrictEqual(d.trace.children, []);
    }).pipe(Effect.provide(testLayer(subjectWith({ attributes: { level: 5 } })))));

  it.effect("HasAttribute denies with a reason naming the attribute", () =>
    Effect.gen(function* () {
      const d = yield* evaluate(P.hasAttribute("level", M.gte(3)));
      assert.isFalse(isAllowed(d));
      assert.strictEqual(d.trace.policyTag, "HasAttribute");
      if (d._tag !== "Deny") return;
      assert.strictEqual(d.reason, "subject attribute 'level' did not match");
    }).pipe(Effect.provide(testLayer(subjectWith({ attributes: { level: 1 } })))));

  it.effect("AN ABSENT ATTRIBUTE SAYS SO, rather than 'did not match'", () =>
    Effect.gen(function* () {
      // "did not match" is *true* of an unresolved attribute — every matcher
      // fails `undefined` — so this was never a wrong answer, only a withheld
      // diagnosis. A misconfigured or unwired `AttributeResolver` produces this
      // case exclusively, and the two sentences are what tell them apart.
      const d = yield* evaluate(P.hasAttribute("level", M.gte(3)));
      assert.isFalse(isAllowed(d));
      if (d._tag !== "Deny") return;
      assert.strictEqual(d.reason, "subject attribute 'level' has no value");
    }).pipe(Effect.provide(testLayer(subjectWith({ attributes: {} })))));

  it.effect("A Neq DENIAL SAYS THE VALUE MATCHED, not 'did not match'", () =>
    Effect.gen(function* () {
      // `judgeMatcher`'s `Neq` arm is `differsVerdict`, so a `Neq` denial with
      // both operands present fires exactly when the two values are EQUAL — the
      // opposite direction from every other matcher, where denial means no
      // match was found. "did not match" would claim the reverse of what
      // happened; `Qadi.test.ts`'s "EVALUATES THE POLICY AGAINST THE GUARDED
      // RESOURCE" exercises the same shape (INV-QD-032).
      const d = yield* evaluate(P.hasAttribute("homeTenant", M.neq(M.literal("evil"))));
      assert.isFalse(isAllowed(d));
      if (d._tag !== "Deny") return;
      assert.strictEqual(d.reason, "subject attribute 'homeTenant' matched an excluded value");
    }).pipe(Effect.provide(testLayer(subjectWith({ attributes: { homeTenant: "evil" } })))));

  it.effect(
    "the Neq mirror holds for a resource attribute too",
    () =>
      Effect.gen(function* () {
        const policy = P.hasResourceAttribute("tenant", M.neq(M.literal("evil")));
        const d = yield* evaluate(policy, { resource: { tenant: "evil" } });
        assert.isFalse(isAllowed(d));
        if (d._tag !== "Deny") return;
        assert.strictEqual(d.reason, "resource attribute 'tenant' matched an excluded value");
      }).pipe(Effect.provide(testLayer(subjectWith({})))),
  );

  it.effect(
    "a Neq DENIAL WITH AN UNRESOLVED REFERENCE does not claim a match (INV-QD-029)",
    () =>
      Effect.gen(function* () {
        // `value` ("known") is defined, so the old `value === undefined` guard
        // alone would fall through to "matched an excluded value" — but the
        // matcher's reference side, `M.subject("missingPath")`, resolves to
        // `undefined` because the subject has no such attribute. Nothing was
        // actually compared: `evaluateMatcher`'s `Neq` arm denies on an
        // unresolved operand from either side (CCR-QD-112), so this denial
        // must not assert that the two values matched.
        const policy = P.hasAttribute("homeTenant", M.neq(M.subject("missingPath")));
        const d = yield* evaluate(policy);
        assert.isFalse(isAllowed(d));
        if (d._tag !== "Deny") return;
        assert.notInclude(d.reason, "matched an excluded value");
        assert.strictEqual(
          d.reason,
          "subject attribute 'homeTenant' has no reference value to compare against",
        );
      }).pipe(Effect.provide(testLayer(subjectWith({ attributes: { homeTenant: "known" } })))),
  );

  it.effect(
    "a Neq NESTED under someMatch reads the generic sentence, not the excluded-value one",
    () =>
      Effect.gen(function* () {
        // `attributeReason` only special-cases a BARE `Neq` at the policy's
        // top level (issue #67): `matcher` here is `someMatch(...)`, not the
        // `neq(...)` nested inside it, so this denial reads "did not match"
        // even though what actually happened is that every tag equaled the
        // excluded value. Imprecise, not backwards — the composite genuinely
        // did not match, plural, over its elements — so this pins the current
        // behavior rather than asserting the (also true, but unclaimed)
        // excluded-value phrasing.
        const policy = P.hasAttribute("tags", M.someMatch(M.neq(M.literal("blocked"))));
        const d = yield* evaluate(policy);
        assert.isFalse(isAllowed(d));
        if (d._tag !== "Deny") return;
        assert.strictEqual(d.reason, "subject attribute 'tags' did not match");
      }).pipe(
        Effect.provide(testLayer(subjectWith({ attributes: { tags: ["blocked", "blocked"] } }))),
      ),
  );

  it.effect("a Neq ALLOW is unaffected — only the denial sentence changed", () =>
    Effect.gen(function* () {
      const d = yield* evaluate(P.hasAttribute("homeTenant", M.neq(M.literal("evil"))));
      assert.isTrue(isAllowed(d));
    }).pipe(Effect.provide(testLayer(subjectWith({ attributes: { homeTenant: "good" } })))));

  it.effect("an absent resource attribute says so too", () =>
    Effect.gen(function* () {
      const policy = P.hasResourceAttribute("state", M.eq(M.literal("open")));
      const d = yield* evaluate(policy, { resource: { id: "doc-1" } });
      assert.isFalse(isAllowed(d));
      if (d._tag !== "Deny") return;
      assert.strictEqual(d.reason, "resource attribute 'state' has no value");
    }).pipe(Effect.provide(testLayer(subjectWith({})))));

  // ARCH-08 (ADR-QD-091): the reason reads `judgeMatcher`'s `Verdict`, so the
  // unresolved-reference sentence `Neq` had since CCR-QD-112 now covers `Eq`
  // and `Dominates` too, and a value the matcher cannot compare says so.
  it.effect("An Eq against an unresolved reference says so, not 'did not match'", () =>
    Effect.gen(function* () {
      // `tenant` is present; `subject("missing")` resolves to nothing, so no
      // comparison ran and "did not match" would assert one that did.
      const d = yield* evaluate(P.hasAttribute("tenant", M.eq(M.subject("missing"))));
      assert.isFalse(isAllowed(d));
      if (d._tag !== "Deny") return;
      assert.strictEqual(d.reason, "subject attribute 'tenant' has no reference value to compare against");
    }).pipe(Effect.provide(testLayer(subjectWith({ attributes: { tenant: "t-1" } })))));

  it.effect("A Dominates against an unresolved reference says so too", () =>
    Effect.gen(function* () {
      const policy = P.hasAttribute("clearance", M.dominates(M.resource("classification")));
      const d = yield* evaluate(policy, { resource: { id: "doc-1" } });
      assert.isFalse(isAllowed(d));
      if (d._tag !== "Deny") return;
      assert.strictEqual(
        d.reason,
        "subject attribute 'clearance' has no reference value to compare against",
      );
    }).pipe(
      Effect.provide(testLayer(subjectWith({ attributes: { clearance: { level: 2, compartments: [] } } }))),
    ));

  it.effect("A non-finite or wrong-typed value is named incomparable", () =>
    Effect.gen(function* () {
      for (const level of [Number.POSITIVE_INFINITY, "5"]) {
        const d = yield* evaluate(P.hasResourceAttribute("level", M.gte(3)), { resource: { level } });
        assert.isFalse(isAllowed(d));
        if (d._tag !== "Deny") continue;
        assert.strictEqual(
          d.reason,
          "resource attribute 'level' is not a value this matcher can compare",
          String(level),
        );
      }
    }).pipe(Effect.provide(testLayer(subjectWith({})))));

  it.effect("a composite over an unresolved reference reads 'has no reference value to compare against'", () =>
    Effect.gen(function* () {
      // `someMatch` carries its inner matcher's absent reference out, so the reason is
      // the bare `Neq` sentence above, naming the leaf's attribute and not the reference.
      const policy = P.hasAttribute("tags", M.someMatch(M.eq(M.subject("missing"))));
      const d = yield* evaluate(policy);
      assert.isFalse(isAllowed(d));
      if (d._tag !== "Deny") return;
      assert.strictEqual(d.reason, "subject attribute 'tags' has no reference value to compare against");
    }).pipe(Effect.provide(testLayer(subjectWith({ attributes: { tags: ["a", "b"] } })))));

  it.effect("A PRESENT-BUT-UNDEFINED VALUE IS STILL 'has no value'", () =>
    Effect.gen(function* () {
      // `readAttribute` consults `Object.hasOwn` first, so this path reaches the
      // matcher without touching the resolver — and the sentence has to be true
      // of it too. "has no value" covers both readings; "is not set" would have
      // been a claim about the record's shape, which this is not.
      const d = yield* evaluate(P.hasAttribute("level", M.exists()));
      assert.isFalse(isAllowed(d));
      if (d._tag !== "Deny") return;
      assert.strictEqual(d.reason, "subject attribute 'level' has no value");
    }).pipe(Effect.provide(testLayer(subjectWith({ attributes: { level: undefined } })))));

  it.effect("a matcher referencing action() allows once an action is supplied", () =>
    Effect.gen(function* () {
      // The positive half of `action === undefined && referencesAction(...)`:
      // supplying an action must actually let evaluation proceed to the match,
      // not merely avoid the MissingAction failure.
      const policy = P.hasAttribute("allowedOp", M.eq(M.action()));
      const d = yield* evaluate(policy, { action: "approve" });
      assert.isTrue(isAllowed(d));
    }).pipe(
      Effect.provide(testLayer(subjectWith({ attributes: { allowedOp: "approve" } }))),
    ));

  it.effect(
    "a HasAttribute matcher referencing the resource fails, rather than denies, without one",
    () =>
      Effect.gen(function* () {
        // The `HasResourceAttribute` mirror of "a matcher referencing action()
        // without one fails rather than denying": `evaluateMatcher` is total,
        // so without the pre-check the `resource(...)` reference would resolve
        // to `undefined`, compare false, and read as an ordinary denial rather
        // than the caller error INV-QD-011 asks for.
        const policy = P.hasAttribute("op", M.eq(M.resource("requiredOp")));
        const r = yield* Effect.result(evaluate(policy));
        assert.strictEqual(r._tag, "Failure");
        if (r._tag !== "Failure") return;
        assert.strictEqual(r.failure._tag, "MissingResource");
        if (r.failure._tag !== "MissingResource") return;
        assert.strictEqual(r.failure.attribute, "op");
      }).pipe(Effect.provide(testLayer(subjectWith({ attributes: { op: "approve" } })))),
  );

  it.effect(
    "a HasAttribute matcher referencing the resource allows once one is supplied",
    () =>
      Effect.gen(function* () {
        // The positive half: supplying a resource must actually let evaluation
        // proceed to the match, not merely avoid the MissingResource failure.
        const policy = P.hasAttribute("op", M.eq(M.resource("requiredOp")));
        const d = yield* evaluate(policy, { resource: { requiredOp: "approve" } });
        assert.isTrue(isAllowed(d));
      }).pipe(Effect.provide(testLayer(subjectWith({ attributes: { op: "approve" } })))),
  );

  it.effect("HasResourceAttribute matches against the resource", () =>
    Effect.gen(function* () {
      const policy = P.hasResourceAttribute("state", M.eq(M.literal("open")));
      const d = yield* evaluate(policy, { resource: { state: "open" } });
      assert.isTrue(isAllowed(d));
      assert.strictEqual(d.trace.policyTag, "HasResourceAttribute");
      assert.deepStrictEqual(d.trace.children, []);
    }).pipe(Effect.provide(testLayer(subjectWith({})))));

  it.effect("HasResourceAttribute denies with a reason naming the attribute", () =>
    Effect.gen(function* () {
      const policy = P.hasResourceAttribute("state", M.eq(M.literal("open")));
      const d = yield* evaluate(policy, { resource: { state: "closed" } });
      assert.isFalse(isAllowed(d));
      assert.strictEqual(d.trace.policyTag, "HasResourceAttribute");
      if (d._tag !== "Deny") return;
      assert.strictEqual(d.reason, "resource attribute 'state' did not match");
    }).pipe(Effect.provide(testLayer(subjectWith({})))));

  it.effect("HasResourceAttribute does not resolve an inherited prototype member", () =>
    Effect.gen(function* () {
      // A decoded policy's `attribute` is untrusted input. Without an
      // `Object.hasOwn` guard, naming a prototype-chain key such as
      // `toString` resolves `Object.prototype.toString` — a function — as
      // though the resource carried it, rather than reporting absence the
      // way every other missing attribute does.
      const policy = P.hasResourceAttribute("toString", M.exists());
      const d = yield* evaluate(policy, { resource: { id: "doc-1" } });
      assert.isFalse(isAllowed(d));
      if (d._tag !== "Deny") return;
      assert.strictEqual(d.reason, "resource attribute 'toString' has no value");
    }).pipe(Effect.provide(testLayer(subjectWith({})))));

  it.effect("HasResourceAttribute fails when no resource is in context", () =>
    Effect.gen(function* () {
      const policy = P.hasResourceAttribute("state", M.eq(M.literal("open")));
      const r = yield* Effect.result(evaluate(policy));
      assert.strictEqual(r._tag, "Failure");
      if (r._tag !== "Failure") return;
      assert.strictEqual(r.failure._tag, "MissingResource");
      if (r.failure._tag !== "MissingResource") return;
      assert.strictEqual(r.failure.attribute, "state");
    }).pipe(Effect.provide(testLayer(subjectWith({})))));

  it.effect("HasRelationship consults the resolver", () =>
    Effect.gen(function* () {
      const d = yield* evaluate(P.hasRelationship("owner"), {
        resource: { id: "doc-1" },
      });
      assert.isTrue(isAllowed(d));
      assert.strictEqual(d.trace.policyTag, "HasRelationship");
    }).pipe(
      Effect.provide(
        testLayer(subjectWith({ id: "u1" }), {
          RelationshipResolver: relationshipResolverFromEdges([
            { subjectId: "u1", relation: "owner", resourceId: "doc-1" },
          ]),
        }),
      ),
    ));

  it.effect("HasRelationship denies when the edge is absent", () =>
    Effect.gen(function* () {
      const d = yield* evaluate(P.hasRelationship("owner"), {
        resource: { id: "doc-2" },
      });
      assert.isFalse(isAllowed(d));
      assert.strictEqual(d.trace.policyTag, "HasRelationship");
      if (d._tag !== "Deny") return;
      // A *wired* store looked and found nothing, so naming the missing edge is
      // correct here. The unwired case gets a different sentence — see below.
      assert.strictEqual(d.reason, "subject 'u1' has no 'owner' relation to 'doc-2'");
    }).pipe(
      Effect.provide(
        testLayer(subjectWith({ id: "u1" }), {
          RelationshipResolver: relationshipResolverFromEdges([
            { subjectId: "u1", relation: "owner", resourceId: "doc-1" },
          ]),
        }),
      ),
    ));

  it.effect("AN UNWIRED RESOLVER NAMES ITSELF rather than the missing edge", () =>
    Effect.gen(function* () {
      // The defect this replaced: under `RelationshipResolverNever` the denial
      // read "subject 'u1' has no 'owner' relation to 'doc-1'" — a claim about
      // the contents of a graph nobody had connected, which sends a reader to
      // audit their edges instead of their wiring (INV-QD-029).
      const d = yield* evaluate(P.hasRelationship("owner"), {
        resource: { id: "doc-1" },
      });
      assert.isFalse(isAllowed(d));
      if (d._tag !== "Deny") return;
      assert.strictEqual(
        d.reason,
        "no relationship resolver could confirm the 'owner' relation to 'doc-1'",
      );
      // Still a denial, not an error: an unwired port is a structural absence,
      // and INV-QD-007 has it fail closed rather than fail loud.
      assert.strictEqual(d.trace.policyTag, "HasRelationship");
      // `testLayer` defaults to RelationshipResolverNever, which is the point —
      // this is what a caller who wired nothing actually gets.
    }).pipe(Effect.provide(testLayer(subjectWith({ id: "u1" })))));

  it.effect(
    "A WIRED RESOLVER answering Unknown gets the same sentence, not a false wiring claim",
    () =>
      Effect.gen(function* () {
        // BEH-QD-045's drift: the denial used to read "no relationship resolver
        // is wired" whenever the port answered `"Unknown"`, which is true under
        // `RelationshipResolverNever` but not in general — `RelatedResult`'s own
        // doc says a wired resolver may answer `"Unknown"` too (a graph store
        // with no namespace for this relation, say). A resolver that IS wired,
        // named, and answers `"Unknown"` must not get a sentence claiming
        // nothing is wired.
        const d = yield* evaluate(P.hasRelationship("owner"), {
          resource: { id: "doc-1" },
        }).pipe(
          Effect.provide(
            Layer.succeed(RelationshipResolver, {
              name: "aGraphStoreWithNoNamespaceForThisRelation",
              check: () => Effect.succeed("Unknown"),
            }),
          ),
        );
        assert.isFalse(isAllowed(d));
        if (d._tag !== "Deny") return;
        assert.strictEqual(
          d.reason,
          "no relationship resolver could confirm the 'owner' relation to 'doc-1'",
        );
        assert.notInclude(d.reason, "is wired");
      }).pipe(Effect.provide(testLayer(subjectWith({ id: "u1" })))),
  );

  it.effect(
    "a hostile depth is clamped before it reaches the resolver as traversal fuel",
    () =>
      Effect.gen(function* () {
        // `Policy.ts`'s wire schema now rejects a non-integer, negative, or
        // out-of-range `depth` at decode (finite-integer `[0, DEFAULT_MAX_DEPTH]`,
        // the same boundary-not-runtime treatment `Matcher.ts`'s `Gte`/`Lt` give
        // their bound). But `hasRelationship` is a deliberately total smart
        // constructor that never crosses that schema, so a policy built directly
        // in memory — exactly what this test does — can still carry `1e308`, a
        // negative number, or `NaN`/`Infinity`. This proves `clampRelationshipDepth`
        // still catches all of those before they reach the resolver as traversal
        // fuel, by recording exactly what `askRelationship` forwards to
        // the port rather than what the policy claimed.
        const depths: Array<number | undefined> = [];
        const recordingResolver = Layer.succeed(RelationshipResolver, {
          check: (request) =>
            Effect.sync(() => {
              depths.push(request.depth);
              return "Related";
            }),
        });

        for (const depth of [
          1e308,
          -5,
          Number.NaN,
          Number.POSITIVE_INFINITY,
          Number.NEGATIVE_INFINITY,
          0,
          3.9,
        ]) {
          yield* evaluate(P.hasRelationship("owner", { depth }), {
            resource: { id: "doc-1" },
          }).pipe(
            Effect.provide(
              testLayer(subjectWith({ id: "u1" }), { RelationshipResolver: recordingResolver }),
            ),
          );
        }
        // No `depth` at all still means "the resolver decides" — clamping must
        // not invent a bound where the caller asked for none.
        yield* evaluate(P.hasRelationship("owner"), { resource: { id: "doc-1" } }).pipe(
          Effect.provide(
            testLayer(subjectWith({ id: "u1" }), { RelationshipResolver: recordingResolver }),
          ),
        );

        assert.deepStrictEqual(depths, [64, 0, 0, 64, 0, 0, 3, undefined]);
      }),
  );

  it.effect("HasRelationship fails without resource.id, naming the relation", () =>
    Effect.gen(function* () {
      const r = yield* Effect.result(
        evaluate(P.hasRelationship("owner"), { resource: { name: "x" } }),
      );
      assert.strictEqual(r._tag, "Failure");
      if (r._tag !== "Failure") return;
      assert.strictEqual(r.failure._tag, "MissingResourceId");
      if (r.failure._tag !== "MissingResourceId") return;
      assert.strictEqual(r.failure.relation, "owner");
    }).pipe(Effect.provide(testLayer(subjectWith({})))));

  it.effect("HasRelationship fails when there is no resource at all", () =>
    Effect.gen(function* () {
      // `resource?.["id"]` (not `resource["id"]`): a policy with no resource in
      // context at all must fail typed, not throw on an unguarded index.
      const r = yield* Effect.result(evaluate(P.hasRelationship("owner")));
      assert.strictEqual(r._tag, "Failure");
      if (r._tag !== "Failure") return;
      assert.strictEqual(r.failure._tag, "MissingResourceId");
    }).pipe(Effect.provide(testLayer(subjectWith({})))));

  it.effect("the default relationship resolver fails closed", () =>
    Effect.gen(function* () {
      const d = yield* evaluate(P.hasRelationship("owner"), {
        resource: { id: "doc-1" },
      });
      assert.isFalse(isAllowed(d));
    }).pipe(Effect.provide(testLayer(subjectWith({})))));

  it.effect("HasSignature allows when a matching signature is on file", () =>
    Effect.gen(function* () {
      const d = yield* evaluate(P.hasSignature("approved"), {
        resource: { id: "doc-1" },
      });
      assert.isTrue(isAllowed(d));
      assert.strictEqual(d.trace.policyTag, "HasSignature");
    }).pipe(
      Effect.provide(
        testLayer(subjectWith({ id: "u1" }), {
          SignatureHistory: signatureHistoryFromSignatures([
            { subjectId: "u1", resourceId: "doc-1", meaning: "approved" },
          ]),
        }),
      ),
    ));

  it.effect(
    "HasSignature never compares signedAt to the clock — an ancient signature matches identically to a fresh one (INV-QD-057)",
    () =>
      Effect.gen(function* () {
        // `hasSignature` is trust-on-presence (`Signature.ts`'s own doc
        // comment on `signedAt`): `askSignature` never reads the
        // clock and never compares `signedAt` to anything. Advancing
        // `TestClock` far past the signature's `signedAt` must not change
        // the verdict or the trace — if a freshness comparison were added
        // later, this is the test that fails first, loudly, rather than
        // silently changing every deployment's behavior.
        const layer = testLayer(subjectWith({ id: "u1" }), {
          SignatureHistory: signatureHistoryFromSignatures([
            { subjectId: "u1", resourceId: "doc-1", meaning: "approved", signedAt: 0 },
          ]),
        });
        const ask = () =>
          evaluate(P.hasSignature("approved"), { resource: { id: "doc-1" } }).pipe(
            Effect.provide(layer),
          );

        const before = yield* ask();
        yield* TestClock.adjust("3650 days");
        const after = yield* ask();

        assert.isTrue(isAllowed(before));
        assert.isTrue(isAllowed(after));
        assert.deepStrictEqual(before.trace, after.trace);
      }),
  );

  it.effect("HasSignature matches signerRole when specified, and denies when it doesn't", () =>
    Effect.gen(function* () {
      const layer = testLayer(subjectWith({ id: "u1" }), {
        SignatureHistory: signatureHistoryFromSignatures([
          { subjectId: "u1", resourceId: "doc-1", meaning: "approved", signerRole: "manager" },
        ]),
      });

      const matches = yield* evaluate(
        P.hasSignature("approved", { signerRole: "manager" }),
        { resource: { id: "doc-1" } },
      ).pipe(Effect.provide(layer));
      assert.isTrue(isAllowed(matches));

      const wrongRole = yield* evaluate(
        P.hasSignature("approved", { signerRole: "director" }),
        { resource: { id: "doc-1" } },
      ).pipe(Effect.provide(layer));
      assert.isFalse(isAllowed(wrongRole));
    }));

  it.effect("HasSignature denies, naming the subject, when no signatures are on file at all", () =>
    Effect.gen(function* () {
      const d = yield* evaluate(P.hasSignature("approved"), {
        resource: { id: "doc-1" },
      });
      assert.isFalse(isAllowed(d));
      if (d._tag !== "Deny") return;
      assert.strictEqual(d.reason, "no signatures are on file for subject 'u1'");
    }).pipe(Effect.provide(testLayer(subjectWith({ id: "u1" })))));

  it.effect(
    "HasSignature denies, naming the meaning, when signatures exist but none match",
    () =>
      Effect.gen(function* () {
        const d = yield* evaluate(P.hasSignature("approved"), {
          resource: { id: "doc-1" },
        });
        assert.isFalse(isAllowed(d));
        if (d._tag !== "Deny") return;
        assert.strictEqual(
          d.reason,
          "subject 'u1' has no signature matching meaning 'approved'",
        );
      }).pipe(
        Effect.provide(
          testLayer(subjectWith({ id: "u1" }), {
            SignatureHistory: signatureHistoryFromSignatures([
              { subjectId: "u1", resourceId: "doc-1", meaning: "rejected" },
            ]),
          }),
        ),
      ),
  );

  it.effect("HasSignature's denial names the signer role it required and says it was a HasSignature one", () =>
    Effect.gen(function* () {
      const d = yield* evaluate(P.hasSignature("approved", { signerRole: "director" }), {
        resource: { id: "doc-1" },
      });
      assert.isFalse(isAllowed(d));
      if (d._tag !== "Deny") return;
      assert.strictEqual(
        d.reason,
        "subject 'u1' has no signature matching meaning 'approved' and signer role 'director'",
      );
      assert.strictEqual(d.trace.policyTag, "HasSignature");
    }).pipe(
      Effect.provide(
        testLayer(subjectWith({ id: "u1" }), {
          SignatureHistory: signatureHistoryFromSignatures([
            { subjectId: "u1", resourceId: "doc-1", meaning: "approved", signerRole: "manager" },
          ]),
        }),
      ),
    ));

  it.effect("HasCustom's denial is a HasCustom one in the trace", () =>
    Effect.gen(function* () {
      const d = yield* evaluate(P.hasCustom("isOwner")).pipe(
        Effect.provide(
          testLayer(subjectWith({}), {
            CustomPredicate: customPredicateFromRecord({ isOwner: () => Effect.succeed(false) }),
          }),
        ),
      );
      assert.isFalse(isAllowed(d));
      if (d._tag !== "Deny") return;
      assert.strictEqual(d.trace.policyTag, "HasCustom");
    }));

  it.effect("HasSignature scope: 'Any' matches a subject-global signature with no resource", () =>
    Effect.gen(function* () {
      const d = yield* evaluate(P.hasSignature("approved", { scope: "Any" }));
      assert.isTrue(isAllowed(d));
    }).pipe(
      Effect.provide(
        testLayer(subjectWith({ id: "u1" }), {
          SignatureHistory: signatureHistoryFromSignatures([
            { subjectId: "u1", meaning: "approved" },
          ]),
        }),
      ),
    ));

  it.effect("HasSignature fails without resource.id, naming the meaning", () =>
    Effect.gen(function* () {
      const r = yield* Effect.result(
        evaluate(P.hasSignature("approved"), { resource: { name: "x" } }),
      );
      assert.strictEqual(r._tag, "Failure");
      if (r._tag !== "Failure") return;
      assert.strictEqual(r.failure._tag, "MissingResourceId");
      if (r.failure._tag !== "MissingResourceId") return;
      assert.strictEqual(r.failure.relation, "approved");
    }).pipe(Effect.provide(testLayer(subjectWith({})))));

  it.effect("HasSignature fails when there is no resource at all", () =>
    Effect.gen(function* () {
      const r = yield* Effect.result(evaluate(P.hasSignature("approved")));
      assert.strictEqual(r._tag, "Failure");
      if (r._tag !== "Failure") return;
      assert.strictEqual(r.failure._tag, "MissingResourceId");
    }).pipe(Effect.provide(testLayer(subjectWith({})))));

  it.effect("HasSignature propagates a wired-but-unreachable store as a typed failure", () =>
    Effect.gen(function* () {
      const layer = scriptedPort(
        signatureHistoryPort,
        () => PortReply.fail("store offline"),
        "broken",
      ).layer;

      const r = yield* Effect.result(
        evaluate(P.hasSignature("approved"), { resource: { id: "doc-1" } }).pipe(
          Effect.provide(testLayer(subjectWith({ id: "u1" }), { SignatureHistory: layer })),
        ),
      );
      assert.strictEqual(r._tag, "Failure");
      if (r._tag !== "Failure") return;
      assert.strictEqual(r.failure._tag, "SignatureHistoryUnavailable");
    }));

  it.effect("the default signature history fails closed", () =>
    Effect.gen(function* () {
      const d = yield* evaluate(P.hasSignature("approved"), {
        resource: { id: "doc-1" },
      });
      assert.isFalse(isAllowed(d));
    }).pipe(Effect.provide(testLayer(subjectWith({})))));

  // `askCustom` (`PortAccess.ts`) had no direct test in this package's
  // own suite — `@qadi/testing`'s `TestLayers.test.ts` covers deny/allow/fail
  // from the policy side, but core's own `stryker` run (`vitest.dir:
  // packages/core`) cannot see that package, so the whole arm was
  // `NoCoverage` here despite a comment in `CustomPredicate.test.ts` claiming
  // otherwise.
  it.effect("HasCustom denies when no registry is wired", () =>
    Effect.gen(function* () {
      const d = yield* evaluate(P.hasCustom("isOwner"));
      assert.isFalse(isAllowed(d));
    }).pipe(Effect.provide(testLayer(subjectWith({})))));

  it.effect("HasCustom allows when the registered predicate answers true", () =>
    Effect.gen(function* () {
      const registry = customPredicateFromRecord({
        isOwner: () => Effect.succeed(true),
      });
      const d = yield* evaluate(P.hasCustom("isOwner")).pipe(
        Effect.provide(testLayer(subjectWith({}), { CustomPredicate: registry })),
      );
      assert.isTrue(isAllowed(d));
    }));

  it.effect("HasCustom denies, naming the predicate, when it answers false", () =>
    Effect.gen(function* () {
      const registry = customPredicateFromRecord({
        isOwner: () => Effect.succeed(false),
      });
      const d = yield* evaluate(P.hasCustom("isOwner")).pipe(
        Effect.provide(testLayer(subjectWith({}), { CustomPredicate: registry })),
      );
      assert.isFalse(isAllowed(d));
      if (d._tag !== "Deny") return;
      assert.strictEqual(d.reason, "custom predicate 'isOwner' returned false");
    }));

  it.effect("HasCustom fails, rather than denies, when the name is unregistered in a populated table", () =>
    Effect.gen(function* () {
      const registry = customPredicateFromRecord({});
      const r = yield* Effect.result(
        evaluate(P.hasCustom("isOwner")).pipe(
          Effect.provide(testLayer(subjectWith({}), { CustomPredicate: registry })),
        ),
      );
      assert.strictEqual(r._tag, "Failure");
      if (r._tag !== "Failure") return;
      assert.instanceOf(r.failure, CustomPredicateError);
    }));
});

describe("composites", () => {
  const allow = P.hasRole("a");
  const denyP = P.hasRole("zzz");

  it.effect("AllOf denies if any child denies", () =>
    Effect.gen(function* () {
      const d = yield* evaluate(P.allOf([allow, denyP]));
      assert.isFalse(isAllowed(d));
      assert.strictEqual(d.trace.policyTag, "AllOf");
    }).pipe(Effect.provide(testLayer(subjectWith({ roles: ["a"] })))));

  it.effect("AllOf allows when every child allows", () =>
    Effect.gen(function* () {
      const d = yield* evaluate(P.allOf([allow, P.hasRole("b")]));
      assert.isTrue(isAllowed(d));
      assert.strictEqual(d.trace.policyTag, "AllOf");
      assert.strictEqual(d.trace.children.length, 2);
    }).pipe(Effect.provide(testLayer(subjectWith({ roles: ["a", "b"] })))));

  it.effect("AnyOf allows if any child allows", () =>
    Effect.gen(function* () {
      const d = yield* evaluate(P.anyOf([denyP, allow]));
      assert.isTrue(isAllowed(d));
      // The winning child allowed under `First`, so this is `stepAnyOf`'s early
      // return, not `finishAnyOf`'s.
      assert.strictEqual(d.trace.policyTag, "AnyOf");
      assert.strictEqual(d.trace.children.length, 2);
    }).pipe(Effect.provide(testLayer(subjectWith({ roles: ["a"] })))));

  it.effect("AnyOf denies when every child denies, with the last child's reason", () =>
    Effect.gen(function* () {
      const d = yield* evaluate(P.anyOf([denyP, P.hasRole("yyy")]));
      assert.isFalse(isAllowed(d));
      assert.strictEqual(d.trace.policyTag, "AnyOf");
      assert.strictEqual(d.trace.children.length, 2);
      if (d._tag !== "Deny") return;
      // The exact denial reason, not the generic "no alternative policy
      // allowed" fallback — that text is only for an AnyOf with NO children at
      // all (see the empty-AnyOf test below). A `?? -> &&` swap on the
      // fallback would replace this with the generic text even though the
      // last child's own reason is present.
      assert.strictEqual(d.reason, "subject lacks role 'yyy'");
    }).pipe(Effect.provide(testLayer(subjectWith({})))));

  it.effect("an AnyOf with no children denies with the generic fallback reason", () =>
    Effect.gen(function* () {
      // Here there is no child to supply a reason, so the fallback text is the
      // real behavior rather than a mutant swapping away a real one.
      const d = yield* evaluate(P.anyOf([]));
      assert.isFalse(isAllowed(d));
      assert.strictEqual(d.trace.policyTag, "AnyOf");
      assert.deepStrictEqual(d.trace.children, []);
      if (d._tag !== "Deny") return;
      assert.strictEqual(d.reason, "no alternative policy allowed");
    }).pipe(Effect.provide(testLayer(subjectWith({})))));

  it.effect("Not inverts a denial into an allow, keeping the child in its trace", () =>
    Effect.gen(function* () {
      const d = yield* evaluate(P.not(denyP));
      assert.isTrue(isAllowed(d));
      assert.strictEqual(d.trace.policyTag, "Not");
      assert.strictEqual(d.trace.children.length, 1);
      assert.strictEqual(d.trace.children[0]?.policyTag, "HasRole");
    }).pipe(Effect.provide(testLayer(subjectWith({})))));

  it.effect("Not inverts an allow into a denial, keeping the child in its trace", () =>
    Effect.gen(function* () {
      const d = yield* evaluate(P.not(allow));
      assert.isFalse(isAllowed(d));
      assert.strictEqual(d.trace.policyTag, "Not");
      assert.strictEqual(d.trace.children.length, 1);
    }).pipe(Effect.provide(testLayer(subjectWith({ roles: ["a"] })))));

  it.effect("Labeled surfaces its label in the trace, and keeps the child", () =>
    Effect.gen(function* () {
      const d = yield* evaluate(P.labeled("four-eyes", allow));
      assert.strictEqual(d.trace.label, "four-eyes");
      assert.strictEqual(d.trace.policyTag, "Labeled");
      assert.strictEqual(d.trace.children.length, 1);
      assert.strictEqual(d.trace.children[0]?.policyTag, "HasRole");
    }).pipe(Effect.provide(testLayer(subjectWith({ roles: ["a"] })))));

  it.effect("rejects a tree deeper than maxDepth, carrying the configured limit", () =>
    Effect.gen(function* () {
      let policy: P.Policy = P.hasRole("a");
      for (let i = 0; i < 10; i++) policy = P.not(policy);
      const r = yield* Effect.result(evaluate(policy, { maxDepth: 3 }));
      assert.strictEqual(r._tag, "Failure");
      if (r._tag !== "Failure") return;
      assert.strictEqual(r.failure._tag, "PolicyTooDeep");
      if (r.failure._tag !== "PolicyTooDeep") return;
      assert.strictEqual(r.failure.maxDepth, 3);
    }).pipe(Effect.provide(testLayer(subjectWith({ roles: ["a"] })))));

  /**
   * `depth + 1` is threaded through every recursive call in `evaluateNode` —
   * `Not`, `Obliged`, `Labeled`, and both the sequential and concurrent paths of
   * `AllOf`/`AnyOf`/`Rules`. A mutant turning any one of those into `depth - 1`
   * makes recursion effectively unbounded through that combinator: not a
   * cosmetic gap but a stack-overflow/DoS exposure, so every combinator that
   * recurses gets its own exact-boundary check here rather than relying on the
   * `Not`-chain case above to stand in for all of them.
   */
  const depthLimitCombinators: ReadonlyArray<{
    readonly name: string;
    readonly wrap: (child: P.Policy) => P.Policy;
    readonly concurrency?: "unbounded";
  }> = [
    { name: "Not", wrap: P.not },
    { name: "Obliged", wrap: (child) => P.obliged(obligation("o"), child) },
    { name: "Labeled", wrap: (child) => P.labeled("l", child) },
    { name: "AllOf (sequential)", wrap: (child) => P.allOf([child]) },
    {
      name: "AllOf (concurrent)",
      wrap: (child) => P.allOf([child]),
      concurrency: "unbounded",
    },
    { name: "AnyOf (sequential)", wrap: (child) => P.anyOf([child]) },
    {
      name: "AnyOf (concurrent)",
      wrap: (child) => P.anyOf([child]),
      concurrency: "unbounded",
    },
    { name: "Rules (sequential)", wrap: (child) => P.rules([P.permitWhen(child)]) },
    {
      name: "Rules (concurrent)",
      wrap: (child) => P.rules([P.permitWhen(child)]),
      concurrency: "unbounded",
    },
  ];

  for (const { name, wrap, concurrency } of depthLimitCombinators) {
    it.effect(`${name} evaluates at exactly maxDepth and fails one level deeper`, () =>
      Effect.gen(function* () {
        // The check is success-vs-failure, not the resulting allow/deny — the
        // boundary is about depth counting, not about which polarity `Not`
        // leaves the leaf at.
        const nest = (levels: number): P.Policy => {
          let policy: P.Policy = P.hasRole("a");
          for (let i = 0; i < levels; i++) policy = wrap(policy);
          return policy;
        };
        const options = (maxDepth: number) => ({
          maxDepth,
          ...(concurrency === undefined ? {} : { concurrency }),
        });

        const atLimit = yield* Effect.result(evaluate(nest(2), options(2)));
        assert.strictEqual(atLimit._tag, "Success");

        const overLimit = yield* Effect.result(evaluate(nest(3), options(2)));
        assert.strictEqual(overLimit._tag, "Failure");
        if (overLimit._tag !== "Failure") return;
        assert.strictEqual(overLimit.failure._tag, "PolicyTooDeep");
        if (overLimit.failure._tag !== "PolicyTooDeep") return;
        assert.strictEqual(overLimit.failure.maxDepth, 2);
      }).pipe(Effect.provide(testLayer(subjectWith({ roles: ["a"] })))));
  }
});

describe("short-circuiting", () => {
  /** Counts resolver calls so we can prove unused branches cost nothing. */
  const countingResolver = (counter: { calls: number }) =>
    Layer.succeed(AttributeResolver, {
      resolve: (_id: string, attribute: string) =>
        Effect.sync(() => {
          counter.calls += 1;
          return attribute === "cheap" ? 10 : 0;
        }),
    });

  it.effect("AnyOf/First stops at the first allowing child", () =>
    Effect.gen(function* () {
      const counter = { calls: 0 };
      const policy = P.anyOf([
        P.hasRole("a"),
        P.hasAttribute("expensive", M.gte(1)),
        P.hasAttribute("alsoExpensive", M.gte(1)),
      ]);

      const d = yield* evaluate(policy).pipe(
        Effect.provide(
          testLayer(subjectWith({ roles: ["a"] }), {
            AttributeResolver: countingResolver(counter),
          }),
        ),
      );

      assert.isTrue(isAllowed(d));
      // The predecessor resolved every attribute in the tree up front, so this
      // would have been 2.
      assert.strictEqual(counter.calls, 0);
    }));

  it.effect("AllOf stops at the first denying child", () =>
    Effect.gen(function* () {
      const counter = { calls: 0 };
      const policy = P.allOf([P.hasRole("nope"), P.hasAttribute("expensive", M.gte(1))]);

      const d = yield* evaluate(policy).pipe(
        Effect.provide(
          testLayer(subjectWith({}), { AttributeResolver: countingResolver(counter) }),
        ),
      );

      assert.isFalse(isAllowed(d));
      assert.strictEqual(counter.calls, 0);
    }));

  it.effect("AnyOf/Union evaluates every child by design", () =>
    Effect.gen(function* () {
      const counter = { calls: 0 };
      const policy = P.anyOf(
        [P.hasAttribute("cheap", M.gte(1)), P.hasAttribute("other", M.gte(1))],
        { fieldStrategy: "Union" },
      );

      yield* evaluate(policy).pipe(
        Effect.provide(
          testLayer(subjectWith({}), { AttributeResolver: countingResolver(counter) }),
        ),
      );

      assert.strictEqual(counter.calls, 2);
    }));

  it.effect("attribute resolution errors propagate rather than denying", () =>
    Effect.gen(function* () {
      // A broken lookup must not be silently reported as "not authorized" —
      // that would mask an outage as a permissions problem.
      const failing = scriptedPort(attributeResolverPort, () => PortReply.fail("boom")).layer;

      const r = yield* Effect.result(
        evaluate(P.hasAttribute("x", M.exists())).pipe(
          Effect.provide(testLayer(subjectWith({}), { AttributeResolver: failing })),
        ),
      );
      assert.strictEqual(r._tag, "Failure");
    }));

  /**
   * Records the queries a resolver was actually asked, so an unevaluated branch
   * can be shown to cost nothing — not merely to be absent from the decision.
   *
   * A relationship lookup is the expensive one: it is the branch most likely to
   * cross a network. Counting attribute calls proved the rule for the cheap
   * case only, which is why these mirror the tests above.
   */
  const recordingRelationships = (calls: Array<string>) =>
    Layer.succeed(RelationshipResolver, {
      check: (request) =>
        Effect.sync(() => {
          calls.push(`${request.subjectId} ${request.relation} ${request.resourceId}`);
          return request.relation === "owner" ? "Related" : "Unrelated";
        }),
    });

  const doc = { resource: { id: "doc-1" } };

  it.effect("AnyOf/First performs no relationship lookup once a child allows", () =>
    Effect.gen(function* () {
      const calls: Array<string> = [];
      const policy = P.anyOf([P.hasRole("a"), P.hasRelationship("owner")]);

      const d = yield* evaluate(policy, doc).pipe(
        Effect.provide(
          testLayer(subjectWith({ roles: ["a"] }), {
            RelationshipResolver: recordingRelationships(calls),
          }),
        ),
      );

      assert.isTrue(isAllowed(d));
      assert.deepStrictEqual(calls, []);
    }));

  it.effect("AllOf performs no relationship lookup once a child denies", () =>
    Effect.gen(function* () {
      const calls: Array<string> = [];
      const policy = P.allOf([P.hasRole("nope"), P.hasRelationship("owner")]);

      const d = yield* evaluate(policy, doc).pipe(
        Effect.provide(
          testLayer(subjectWith({}), {
            RelationshipResolver: recordingRelationships(calls),
          }),
        ),
      );

      assert.isFalse(isAllowed(d));
      assert.deepStrictEqual(calls, []);
    }));

  it.effect("AnyOf/Union performs every relationship lookup by design", () =>
    Effect.gen(function* () {
      const calls: Array<string> = [];
      const policy = P.anyOf(
        [P.hasRelationship("owner"), P.hasRelationship("editor")],
        { fieldStrategy: "Union" },
      );

      const d = yield* evaluate(policy, doc).pipe(
        Effect.provide(
          testLayer(subjectWith({}), {
            RelationshipResolver: recordingRelationships(calls),
          }),
        ),
      );

      assert.isTrue(isAllowed(d));
      assert.deepStrictEqual(calls, ["u1 owner doc-1", "u1 editor doc-1"]);
    }));

  it.effect("relationship resolution errors propagate rather than denying", () =>
    Effect.gen(function* () {
      // Same rule as the attribute case: an unreachable relationship store is
      // an outage, not a decision that the subject lacks the relationship.
      const failing = scriptedPort(relationshipResolverPort, () => PortReply.fail("boom")).layer;

      const r = yield* Effect.result(
        evaluate(P.hasRelationship("owner"), doc).pipe(
          Effect.provide(testLayer(subjectWith({}), { RelationshipResolver: failing })),
        ),
      );
      assert.strictEqual(r._tag, "Failure");
    }));
});

describe("field visibility", () => {
  it.effect("AllOf/Intersection keeps only fields every child allows", () =>
    Effect.gen(function* () {
      const policy = P.allOf([
        P.hasPermission(read, { fields: ["a", "b"] }),
        P.hasPermission(write, { fields: ["b", "c"] }),
      ]);
      const d = yield* evaluate(policy);
      assert.isTrue(isAllowed(d));
      if (d._tag !== "Allow") return;
      assert.deepStrictEqual(d.visibleFields, ["b"]);
    }).pipe(
      Effect.provide(testLayer(subjectWith({ permissions: ["doc:read", "doc:write"] }))),
    ));

  it.effect("AnyOf/Union merges the fields of all allowing children", () =>
    Effect.gen(function* () {
      const policy = P.anyOf(
        [
          P.hasPermission(read, { fields: ["title"] }),
          P.hasPermission(write, { fields: ["author"] }),
        ],
        { fieldStrategy: "Union" },
      );
      const d = yield* evaluate(policy);
      // `Union` cannot short-circuit on the first allowing child (unlike
      // `First`), so this exercises `finishAnyOf`'s allow branch rather than
      // `stepAnyOf`'s early return.
      assert.strictEqual(d.trace.policyTag, "AnyOf");
      if (d._tag !== "Allow") return;
      assert.deepStrictEqual([...(d.visibleFields ?? [])].sort(), ["author", "title"]);
    }).pipe(
      Effect.provide(testLayer(subjectWith({ permissions: ["doc:read", "doc:write"] }))),
    ));

  it.effect("a strategy outside the union grants no fields (CM-07)", () =>
    Effect.gen(function* () {
      // Unreachable from TS and from decoded JSON (`Schema.Literals` rejects an
      // unknown strategy at the boundary), but reachable from a hand-built,
      // in-process `Policy` — the same vector CM-07 raises for `resolveRef`
      // (`Matcher.ts`). `mergeFields` was a switch whose `default` arm this
      // pinned; it is `FieldLattice.ts`'s fail-closed row now (ARCH-12). Built via `JSON.parse` rather than `as`
      // (AGENTS.md §6 bans type assertions, enforced in tests too, via
      // `no-type-assertion`): its `any` return needs no cast to assign into a
      // `FieldStrategy`-typed option.
      const bogusStrategy: P.FieldStrategy = JSON.parse('"BogusStrategy"');
      const policy = P.allOf([P.hasRole("editor")], { fieldStrategy: bogusStrategy });
      const d = yield* evaluate(policy);
      assert.isTrue(isAllowed(d));
      if (d._tag !== "Allow") return;
      // `undefined` is this lattice's TOP (every field visible) — the
      // fail-closed row must NOT answer it. `[]` denies every field, the fail-closed
      // direction a field-strategy bug must never fail in (ADR-QD-034).
      assert.deepStrictEqual(d.visibleFields, []);
    }).pipe(Effect.provide(testLayer(subjectWith({ roles: ["editor"] })))));

  it.effect("an anyOf whose strategy names an Object.prototype member grants no fields (C3)", () =>
    Effect.gen(function* () {
      // A plain `Record` lookup on the strategy reads an inherited member for
      // these keys — a function or an object, truthy — and an `anyOf` then
      // stopped at its first allow and returned that child's `undefined`, the
      // lattice's top (ARCH-12 C3). Built via `JSON.parse`, as CM-07's test is.
      for (const raw of ["toString", "constructor", "__proto__", "hasOwnProperty"]) {
        const bogus: P.FieldStrategy = JSON.parse(JSON.stringify(raw));
        const d = yield* evaluate(
          P.anyOf([P.hasRole("a"), P.hasRole("b", { fields: ["x"] })], { fieldStrategy: bogus }),
        );
        assert.isTrue(isAllowed(d), raw);
        if (d._tag !== "Allow") return;
        assert.deepStrictEqual(d.visibleFields, [], raw);
        assert.strictEqual(d.trace.children.length, 2, `${raw}: must see every child`);
      }
    }).pipe(Effect.provide(testLayer(subjectWith({ roles: ["a", "b"] })))));

  it.effect("an unrestricted child means all fields", () =>
    Effect.gen(function* () {
      const policy = P.allOf([
        P.hasPermission(read),
        P.hasPermission(write, { fields: ["b"] }),
      ]);
      const d = yield* evaluate(policy);
      if (d._tag !== "Allow") return;
      // undefined is the top of the lattice, so intersecting leaves ["b"].
      assert.deepStrictEqual(d.visibleFields, ["b"]);
    }).pipe(
      Effect.provide(testLayer(subjectWith({ permissions: ["doc:read", "doc:write"] }))),
    ));

  it.effect("AnyOf honours an explicit Intersection instead of downgrading", () =>
    Effect.gen(function* () {
      // The predecessor silently treated anything that was not "union" as
      // "first", so an explicit intersection was ignored.
      const policy = P.anyOf(
        [
          P.hasPermission(read, { fields: ["a", "b"] }),
          P.hasPermission(write, { fields: ["b", "c"] }),
        ],
        { fieldStrategy: "Intersection" },
      );
      const d = yield* evaluate(policy);
      if (d._tag !== "Allow") return;
      assert.deepStrictEqual(d.visibleFields, ["b"]);
    }).pipe(
      Effect.provide(testLayer(subjectWith({ permissions: ["doc:read", "doc:write"] }))),
    ));

  it.effect("AllOf/Intersection merges path-shaped fields through mergeFields unchanged", () =>
    Effect.gen(function* () {
      // mergeFields dispatches on FieldStrategy alone, never on field-string
      // content — this pins that it needs no changes now that a field can be
      // a dot-path: a broader path-aware spec intersected with a narrower
      // one still yields the narrower one, through the real evaluator.
      const policy = P.allOf([
        P.hasPermission(read, { fields: ["contact.**"] }),
        P.hasPermission(write, { fields: ["contact.street"] }),
      ]);
      const d = yield* evaluate(policy);
      assert.isTrue(isAllowed(d));
      if (d._tag !== "Allow") return;
      assert.deepStrictEqual(d.visibleFields, ["contact.street"]);
    }).pipe(
      Effect.provide(testLayer(subjectWith({ permissions: ["doc:read", "doc:write"] }))),
    ));

  it.effect("Not carries no field visibility of its own", () =>
    Effect.gen(function* () {
      const d = yield* evaluate(P.not(P.hasPermission(write, { fields: ["secret"] })));
      if (d._tag !== "Allow") return;
      assert.strictEqual(d.visibleFields, undefined);
    }).pipe(Effect.provide(testLayer(subjectWith({})))));
});

describe("decision metadata", () => {
  it.effect("identifiers come from the service, so they are deterministic", () =>
    Effect.gen(function* () {
      const first = yield* evaluate(P.hasRole("a"));
      const second = yield* evaluate(P.hasRole("a"));
      assert.strictEqual(first.evaluationId, "eval-1");
      assert.strictEqual(second.evaluationId, "eval-2");
    }).pipe(Effect.provide(testLayer(subjectWith({ roles: ["a"] })))));

  it.effect("the decision carries the subject id and a duration", () =>
    Effect.gen(function* () {
      const d = yield* evaluate(P.hasRole("a"));
      assert.strictEqual(d.subjectId, "u1");
      assert.isAtLeast(d.durationMillis, 0);
    }).pipe(Effect.provide(testLayer(subjectWith({ roles: ["a"] })))));

  it.effect("the trace records children of a composite", () =>
    Effect.gen(function* () {
      const d = yield* evaluate(P.allOf([P.hasRole("a"), P.hasRole("b")]));
      assert.strictEqual(d.trace.children.length, 2);
    }).pipe(Effect.provide(testLayer(subjectWith({ roles: ["a", "b"] })))));

  it.effect("durationMillis is the clock's actual elapsed time, not a sum", () =>
    Effect.gen(function* () {
      // The existing "at least 0" assertion above cannot distinguish
      // `end - startedAt` from `end + startedAt` when `TestClock` starts at 0:
      // `startedAt` is 0 either way, so `end - 0` and `end + 0` are the same
      // value — `+` survived exactly this way the first time this test was
      // written. Advancing the clock *before* `evaluate` runs, not just
      // during it, makes `startedAt` nonzero, so the two arithmetic mutants
      // genuinely diverge: `-` reads the 10ms actually elapsed during
      // resolution; `+` would read `startedAt` (1000) plus `end` (1010) = 2010.
      yield* TestClock.adjust("1 second");

      const slow = Layer.succeed(AttributeResolver, {
        resolve: () =>
          Effect.gen(function* () {
            yield* TestClock.adjust("10 millis");
            return 5;
          }),
      });

      const d = yield* evaluate(P.hasAttribute("x", M.gte(1))).pipe(
        Effect.provide(testLayer(subjectWith({}), { AttributeResolver: slow })),
      );

      assert.isTrue(isAllowed(d));
      assert.strictEqual(d.durationMillis, 10);
    }));

  it.effect(
    "decides correctly with no DecisionCache wired, exercising every field the cache key would otherwise carry",
    () =>
      Effect.gen(function* () {
        // The cache key — subject, policy, resource, action, maxDepth — is now
        // built only inside the `Option.isSome(cache)` branch of `evaluate`,
        // rather than unconditionally before the cache-hit check. This asks a
        // question that touches every one of those fields (a resource, an
        // action, and a non-default `maxDepth`) with no `DecisionCache`
        // provided at all, so a mistake that made the no-cache path depend on
        // the now-conditional key would show up as a wrong answer here rather
        // than merely as a skipped allocation.
        const policy = P.allOf([
          P.hasResourceAttribute("owner", M.eq(M.subjectId())),
          P.hasAction("approve"),
        ]);
        const d = yield* evaluate(policy, {
          resource: { owner: "u1" },
          action: "approve",
          maxDepth: 5,
        });
        assert.isTrue(isAllowed(d));
      }).pipe(Effect.provide(testLayer(subjectWith({ id: "u1" })))),
  );
});

describe("subject identity references", () => {
  // "the resource's owner is me" is the archetypal relational rule, and until
  // now it was inexpressible: `subject("id")` reads the subject's *attributes*,
  // where `id` is normally absent, so the comparison silently denied.
  const ownsIt = P.hasResourceAttribute("owner", M.eq(M.subjectId()));

  it.effect("allows when the resource attribute equals the subject id", () =>
    Effect.gen(function* () {
      const d = yield* evaluate(ownsIt, { resource: { owner: "u1" } });
      assert.isTrue(isAllowed(d));
    }).pipe(Effect.provide(testLayer(subjectWith({ id: "u1" })))));

  it.effect("denies when the resource belongs to someone else", () =>
    Effect.gen(function* () {
      const d = yield* evaluate(ownsIt, { resource: { owner: "u2" } });
      assert.isFalse(isAllowed(d));
    }).pipe(Effect.provide(testLayer(subjectWith({ id: "u1" })))));

  it.effect("leaves subject(\"id\") meaning the attribute named id", () =>
    Effect.gen(function* () {
      // Adding a way in must not quietly change an existing meaning. A subject
      // carrying an `id` attribute distinct from its identity proves the two
      // references stay separate rather than one shadowing the other.
      const byAttribute = P.hasResourceAttribute("owner", M.eq(M.subject("id")));
      const d = yield* evaluate(byAttribute, { resource: { owner: "from-attribute" } });
      assert.isTrue(isAllowed(d));
    }).pipe(
      Effect.provide(
        testLayer(subjectWith({ id: "u1", attributes: { id: "from-attribute" } })),
      ),
    ));
});

describe("the action dimension", () => {
  // A permission is a grant the subject holds; an action is a property of the
  // request. `doc:write` means "may write"; action "write" means "is writing".
  // Read-down/write-up rules need both, and ADR-QD-018 refuses to derive one
  // from the other.
  const anyone = subjectWith({ id: "u1" });

  it.effect("HasAction allows when the caller is performing it", () =>
    Effect.gen(function* () {
      const d = yield* evaluate(P.hasAction("write"), { action: "write" });
      assert.isTrue(isAllowed(d));
      assert.strictEqual(d.trace.policyTag, "HasAction");
    }).pipe(Effect.provide(testLayer(anyone))));

  it.effect("HasAction denies a different action, naming both", () =>
    Effect.gen(function* () {
      const d = yield* evaluate(P.hasAction("write"), { action: "read" });
      assert.isFalse(isAllowed(d));
      assert.strictEqual(d.trace.policyTag, "HasAction");
      if (d._tag !== "Deny") return;
      assert.include(d.reason, "'read'");
      assert.include(d.reason, "'write'");
    }).pipe(Effect.provide(testLayer(anyone))));

  it.effect("holding the permission is not performing the action", () =>
    Effect.gen(function* () {
      // The whole point of the separation: a subject who may write is not
      // thereby writing. If these ever collapsed into one notion, this
      // evaluation would allow.
      const d = yield* evaluate(P.hasAction("write"), { action: "read" });
      assert.isFalse(isAllowed(d));
    }).pipe(
      Effect.provide(testLayer(subjectWith({ id: "u1", permissions: ["doc:write"] }))),
    ));

  it.effect("an absent action is an error, not a denial", () =>
    Effect.gen(function* () {
      // The MissingResource precedent. Reporting a forgotten argument as "not
      // authorized" sends an engineer to audit permissions — INV-QD-011.
      const r = yield* Effect.result(evaluate(P.hasAction("write")));
      assert.strictEqual(r._tag, "Failure");
      if (r._tag !== "Failure") return;
      assert.strictEqual(r.failure._tag, "MissingAction");
      if (r.failure._tag !== "MissingAction") return;
      assert.strictEqual(r.failure.expected, "write");
    }).pipe(Effect.provide(testLayer(anyone))));

  it.effect("a matcher may compare the action against subject data", () =>
    Effect.gen(function* () {
      // Bell-LaPadula in miniature: the verb decides which comparison runs.
      const policy = P.hasAttribute("allowedOps", M.contains("write"));
      const d = yield* evaluate(policy, { action: "write" });
      assert.isTrue(isAllowed(d));
    }).pipe(
      Effect.provide(testLayer(subjectWith({ id: "u1", attributes: { allowedOps: ["write"] } }))),
    ));

  it.effect("action() resolves inside a matcher", () =>
    Effect.gen(function* () {
      const policy = P.hasResourceAttribute("requiredOp", M.eq(M.action()));
      const d = yield* evaluate(policy, {
        resource: { requiredOp: "approve" },
        action: "approve",
      });
      assert.isTrue(isAllowed(d));
    }).pipe(Effect.provide(testLayer(anyone))));

  it.effect("a matcher referencing action() without one fails rather than denying", () =>
    Effect.gen(function* () {
      // `evaluateMatcher` is total, so without the pre-check the reference
      // would resolve to undefined, compare false, and read as a denial.
      const policy = P.hasResourceAttribute("requiredOp", M.eq(M.action()));
      const r = yield* Effect.result(evaluate(policy, { resource: { requiredOp: "approve" } }));
      assert.strictEqual(r._tag, "Failure");
      if (r._tag !== "Failure") return;
      assert.strictEqual(r.failure._tag, "MissingAction");
      // Nothing was required, only compared, so there is no expected verb.
      if (r.failure._tag !== "MissingAction") return;
      assert.isUndefined(r.failure.expected);
    }).pipe(Effect.provide(testLayer(anyone))));

  it.effect("a missing resource wins over a missing action on HasResourceAttribute", () =>
    Effect.gen(function* () {
      // Without a resource the attribute is unreadable whatever the action, so
      // the resource guard runs first and the caller's first omission is reported.
      const policy = P.hasResourceAttribute("owner", M.eq(M.action()));
      const r = yield* Effect.result(evaluate(policy));
      assert.strictEqual(r._tag, "Failure");
      if (r._tag !== "Failure") return;
      assert.strictEqual(r.failure._tag, "MissingResource");
      if (r.failure._tag !== "MissingResource") return;
      assert.strictEqual(r.failure.attribute, "owner");
    }).pipe(Effect.provide(testLayer(anyone))));

  it.effect("the same rule holds for a subject attribute matcher", () =>
    Effect.gen(function* () {
      const r = yield* Effect.result(
        evaluate(P.hasAttribute("op", M.eq(M.action()))),
      );
      assert.strictEqual(r._tag, "Failure");
      if (r._tag !== "Failure") return;
      assert.strictEqual(r.failure._tag, "MissingAction");
    }).pipe(Effect.provide(testLayer(subjectWith({ id: "u1", attributes: { op: "x" } })))));

  it.effect("the action reaches every depth of the tree", () =>
    Effect.gen(function* () {
      const policy = P.allOf([P.hasRole("editor"), P.not(P.hasAction("delete"))]);
      const d = yield* evaluate(policy, { action: "write" });
      assert.isTrue(isAllowed(d));
    }).pipe(Effect.provide(testLayer(subjectWith({ id: "u1", roles: ["editor"] })))));

  it.effect(
    "subject, resource and action references all resolve correctly through Not/Rules/Labeled",
    () =>
      Effect.gen(function* () {
        // `matcherContext` is built once by `admit`, in `evaluate`'s
        // `Effect.suspend`, and read from the walk environment
        // (`request.admitted`) at every node rather than rebuilt inside every
        // `evaluateNode` call. This exercises every shape that reading has
        // to survive in one tree: two nested `Not`s (each a `depth + 1`
        // recursive call), a `Rules` table's sequential walk, and `Labeled`'s
        // wrapper — with a leaf under each reading a different one of
        // `subject()`/`resource()`/`action()`. A mis-threaded parameter at any
        // one of those call sites would make its leaf compare against stale
        // or wrong data.
        const policy = P.allOf([
          P.not(P.not(P.hasResourceAttribute("owner", M.eq(M.subjectId())))),
          P.rules([P.permitWhen(P.hasAttribute("op", M.eq(M.action())))]),
          P.labeled("action-check", P.hasResourceAttribute("requiredOp", M.eq(M.action()))),
        ]);

        const d = yield* evaluate(policy, {
          resource: { owner: "u1", requiredOp: "approve" },
          action: "approve",
        });
        assert.isTrue(isAllowed(d));
      }).pipe(
        Effect.provide(
          testLayer(subjectWith({ id: "u1", attributes: { op: "approve" } })),
        ),
      ),
  );

  it.effect("read-down and write-up are expressible in one stored policy", () =>
    Effect.gen(function* () {
      // The rule eight models were blocked on: the verb selects the comparison,
      // and both arms live in a single serializable tree.
      const readDown = P.allOf([
        P.hasAction("read"),
        P.hasResourceAttribute("level", M.lt(3)),
      ]);
      const writeUp = P.allOf([
        P.hasAction("write"),
        P.hasResourceAttribute("level", M.gte(3)),
      ]);
      const starProperty = P.anyOf([readDown, writeUp]);

      const restored = yield* Effect.flatMap(P.toJson(starProperty), P.fromJson);

      const reading = yield* evaluate(restored, { action: "read", resource: { level: 1 } });
      const writingUp = yield* evaluate(restored, { action: "write", resource: { level: 5 } });
      const writingDown = yield* evaluate(restored, { action: "write", resource: { level: 1 } });

      assert.isTrue(isAllowed(reading));
      assert.isTrue(isAllowed(writingUp));
      assert.isFalse(isAllowed(writingDown));
    }).pipe(Effect.provide(testLayer(subjectWith({ id: "u1" })))));

  it.effect("an unevaluated action branch is still not consulted", () =>
    Effect.gen(function* () {
      // HasAction is cheap, but it sits in trees beside lookups that are not.
      const calls: Array<string> = [];
      const policy = P.anyOf([P.hasAction("read"), P.hasRelationship("owner")]);

      const d = yield* evaluate(policy, { action: "read", resource: { id: "doc-1" } }).pipe(
        Effect.provide(
          testLayer(subjectWith({ id: "u1" }), {
            RelationshipResolver: Layer.succeed(RelationshipResolver, {
              check: (request) =>
                Effect.sync(() => {
                  calls.push(request.relation);
                  return "Related";
                }),
            }),
          }),
        ),
      );

      assert.isTrue(isAllowed(d));
      assert.deepStrictEqual(calls, []);
    }));
});

describe("the label lattice", () => {
  // Bell-LaPadula as one stored policy: no read up, no write down. Before E1 and
  // E4 this took `n x 2^c` transcribed rungs whose ordering was itself a trap —
  // the permitted sets shrink as clearance rises, so descending rungs are right
  // for reads and wrong for writes.
  const label = (level: number, ...compartments: ReadonlyArray<string>) => ({
    level,
    compartments,
  });

  const blp = P.anyOf([
    P.allOf([
      P.hasAction("read"),
      P.hasAttribute("clearance", M.dominates(M.resource("label"))),
    ]),
    P.allOf([
      P.hasAction("write"),
      P.hasResourceAttribute("label", M.dominates(M.subject("clearance"))),
    ]),
  ]);

  const cleared = (l: ReturnType<typeof label>) =>
    subjectWith({ id: "u1", attributes: { clearance: l } });

  const decide = (
    subjectLabel: ReturnType<typeof label>,
    action: string,
    resourceLabel: ReturnType<typeof label>,
  ) =>
    evaluate(blp, { action, resource: { id: "doc", label: resourceLabel } }).pipe(
      Effect.provide(testLayer(cleared(subjectLabel))),
      Effect.map(isAllowed),
    );

  it.effect("reads down, refuses to read up", () =>
    Effect.gen(function* () {
      assert.isTrue(yield* decide(label(2), "read", label(1)));
      assert.isTrue(yield* decide(label(1), "read", label(1)));
      assert.isFalse(yield* decide(label(1), "read", label(2)));
    }));

  it.effect("writes up, refuses to write down", () =>
    Effect.gen(function* () {
      assert.isTrue(yield* decide(label(1), "write", label(2)));
      assert.isTrue(yield* decide(label(1), "write", label(1)));
      assert.isFalse(yield* decide(label(2), "write", label(1)));
    }));

  it.effect("refuses across incomparable compartments, where a scalar would allow", () =>
    Effect.gen(function* () {
      // Read as numbers both labels are 2 and each reads the other. This is the
      // case the enumeration approach gets WRONG, not merely approximately.
      const crypto = label(2, "CRYPTO");
      const bio = label(2, "BIO");
      assert.isFalse(yield* decide(crypto, "read", bio));
      assert.isFalse(yield* decide(bio, "read", crypto));
      assert.isFalse(yield* decide(crypto, "write", bio));
    }));

  it.effect("a broader clearance reads a narrower document at the same level", () =>
    Effect.gen(function* () {
      assert.isTrue(yield* decide(label(2, "CRYPTO", "BIO"), "read", label(2, "CRYPTO")));
      assert.isFalse(yield* decide(label(2, "CRYPTO"), "read", label(2, "CRYPTO", "BIO")));
    }));

  it.effect("the whole rule survives a round trip through JSON", () =>
    Effect.gen(function* () {
      const restored = yield* Effect.flatMap(P.toJson(blp), P.fromJson);
      assert.deepStrictEqual(restored, blp);

      const d = yield* evaluate(restored, {
        action: "read",
        resource: { id: "doc", label: label(1) },
      }).pipe(Effect.provide(testLayer(cleared(label(2)))));
      assert.isTrue(isAllowed(d));
    }));

  it.effect("a subject with no clearance is denied, not errored", () =>
    Effect.gen(function* () {
      // Resolved data, not a caller argument: an absent label denies the way an
      // absent attribute always has. ADR-QD-021 states why this differs from
      // MissingAction.
      const d = yield* evaluate(blp, {
        action: "read",
        resource: { id: "doc", label: label(0) },
      }).pipe(Effect.provide(testLayer(subjectWith({ id: "u1" }))));
      assert.isFalse(isAllowed(d));
    }));

  it.effect("dominates without an action still fails rather than denying", () =>
    Effect.gen(function* () {
      // `referencesAction` has to know about the new matcher, or a policy
      // comparing against `action()` would deny instead of failing.
      const r = yield* Effect.result(
        evaluate(P.hasAttribute("clearance", M.dominates(M.action()))).pipe(
          Effect.provide(testLayer(cleared(label(1)))),
        ),
      );
      assert.strictEqual(r._tag, "Failure");
      if (r._tag !== "Failure") return;
      assert.strictEqual(r.failure._tag, "MissingAction");
    }));
});

describe("the integrity lattice", () => {
  // Biba, which is the block above with both operands exchanged and nothing else
  // added. Reading is the interesting direction: strict Biba forbids reading DOWN,
  // which is the ordinary case rather than the exceptional one.
  const label = (level: number, ...compartments: ReadonlyArray<string>) => ({
    level,
    compartments,
  });

  const biba = P.anyOf([
    P.allOf([
      P.hasAction("read"),
      // The object dominates the subject, not the other way round.
      P.hasResourceAttribute("label", M.dominates(M.subject("integrity"))),
    ]),
    P.allOf([
      P.hasAction("write"),
      P.hasAttribute("integrity", M.dominates(M.resource("label"))),
    ]),
  ]);

  const decide = (
    subjectLabel: ReturnType<typeof label>,
    action: string,
    resourceLabel: ReturnType<typeof label>,
  ) =>
    evaluate(biba, { action, resource: { id: "artefact", label: resourceLabel } }).pipe(
      Effect.provide(
        testLayer(subjectWith({ id: "u1", attributes: { integrity: subjectLabel } })),
      ),
      Effect.map(isAllowed),
    );

  it.effect("the dual: the same two labels reverse both answers", () =>
    Effect.gen(function* () {
      // Bell-LaPadula above reads (2, 1) and refuses (1, 2). Biba does the
      // reverse, from one matcher. If either assertion here passed alongside the
      // corresponding one in the block above, the operands would not be exchanged.
      assert.isFalse(yield* decide(label(2), "read", label(1)));
      assert.isTrue(yield* decide(label(1), "read", label(2)));

      assert.isTrue(yield* decide(label(2), "write", label(1)));
      assert.isFalse(yield* decide(label(1), "write", label(2)));
    }));

  it.effect("dominance is reflexive, so acting at your own level is permitted", () =>
    Effect.gen(function* () {
      assert.isTrue(yield* decide(label(2), "read", label(2)));
      assert.isTrue(yield* decide(label(2), "write", label(2)));
    }));

  it.effect("incomparable compartments refuse a write a scalar would allow", () =>
    Effect.gen(function* () {
      assert.isFalse(yield* decide(label(3, "CRYPTO"), "write", label(2, "BIO")));
      assert.isTrue(yield* decide(label(3, "CRYPTO"), "write", label(2, "CRYPTO")));
    }));

  it.effect("the whole rule survives a round trip through JSON", () =>
    Effect.gen(function* () {
      const restored = yield* Effect.flatMap(P.toJson(biba), P.fromJson);
      assert.deepStrictEqual(restored, biba);

      const d = yield* evaluate(restored, {
        action: "read",
        resource: { id: "artefact", label: label(2) },
      }).pipe(
        Effect.provide(
          testLayer(subjectWith({ id: "u1", attributes: { integrity: label(1) } })),
        ),
      );
      assert.isTrue(isAllowed(d));
    }));

  // Low-water-mark Biba. MOD-QD-028 forecast this needed the decision history port
  // (E5); it does not. `hasActed` answers a membership question about one named
  // event and returns no value, and a water mark is a MINIMUM over everything read.
  // The aggregate is the caller's, resolved live, which is E4 alone.
  const lowWaterMark = P.allOf([
    P.hasAction("write"),
    P.hasAttribute("effectiveIntegrity", M.dominates(M.resource("label"))),
  ]);

  const resolvingMark = (calls: Array<string>, mark: ReturnType<typeof label>) =>
    Layer.succeed(AttributeResolver, {
      resolve: (_id: string, attribute: string) =>
        Effect.sync(() => {
          calls.push(attribute);
          return mark;
        }),
    });

  it.effect("a lowered mark refuses the write an intact one allows", () =>
    Effect.gen(function* () {
      const write = (mark: ReturnType<typeof label>) =>
        evaluate(lowWaterMark, {
          action: "write",
          resource: { id: "manifest", label: label(3) },
        }).pipe(
          Effect.provide(
            testLayer(subjectWith({ id: "u1", attributes: { integrity: label(3) } }), {
              AttributeResolver: resolvingMark([], mark),
            }),
          ),
          Effect.map(isAllowed),
        );

      assert.isTrue(yield* write(label(3)));
      assert.isFalse(yield* write(label(1)));
    }));

  it.effect("a static attribute shadows the mark, and the refusal becomes a grant", () =>
    Effect.gen(function* () {
      // BEH-QD-034 in its dangerous reading. `HasAttribute` reads the subject's
      // own attributes first and calls the resolver ONLY on a miss, so a caller
      // who maintains a water mark and also carries the attribute on the subject
      // gets the static value — and the resolver is never asked at all.
      //
      // BDD cannot express the second half: that the lookup does not happen is
      // invisible in a decision, and it is the half that proves WHY the grant
      // occurs rather than merely that it does.
      const shadowed: Array<string> = [];
      const granted = yield* evaluate(lowWaterMark, {
        action: "write",
        resource: { id: "manifest", label: label(3) },
      }).pipe(
        Effect.provide(
          testLayer(
            subjectWith({
              id: "u1",
              attributes: { integrity: label(3), effectiveIntegrity: label(3) },
            }),
            { AttributeResolver: resolvingMark(shadowed, label(1)) },
          ),
        ),
      );

      assert.isTrue(isAllowed(granted));
      assert.deepStrictEqual(shadowed, []);

      // Naming an attribute the subject does not carry is the whole of the fix.
      const consulted: Array<string> = [];
      const denied = yield* evaluate(lowWaterMark, {
        action: "write",
        resource: { id: "manifest", label: label(3) },
      }).pipe(
        Effect.provide(
          testLayer(subjectWith({ id: "u1", attributes: { integrity: label(3) } }), {
            AttributeResolver: resolvingMark(consulted, label(1)),
          }),
        ),
      );

      assert.isFalse(isAllowed(denied));
      assert.deepStrictEqual(consulted, ["effectiveIntegrity"]);
    }));
});

describe("decision history", () => {
  // The port is three-valued because a boolean cannot fail closed under
  // negation: whichever way an unwired default answers, it grants under one of
  // `hasActed`/`hasNotActed`. ADR-QD-020.
  const clerk = subjectWith({ id: "u1" });
  const invoice = { resource: { id: "inv-1" } };

  const raisedIt = decisionHistoryFromEvents([
    { subjectId: "u1", event: "raised", resourceId: "inv-1" },
  ]);

  it.effect("hasActed allows when the event is recorded", () =>
    Effect.gen(function* () {
      const d = yield* evaluate(P.hasActed("raised"), invoice).pipe(
        Effect.provide(testLayer(clerk, { DecisionHistory: raisedIt })),
      );
      assert.isTrue(isAllowed(d));
      assert.strictEqual(d.trace.policyTag, "HasActed");
    }));

  it.effect("hasActed denies with a reason naming the event, when it was not", () =>
    Effect.gen(function* () {
      // The "has not" half of the reason sentence — distinct from the
      // "no history is available" branch below, which fires only under an
      // unwired (`Unknown`-answering) port.
      const d = yield* evaluate(P.hasActed("approved"), invoice).pipe(
        Effect.provide(testLayer(clerk, { DecisionHistory: raisedIt })),
      );
      assert.isFalse(isAllowed(d));
      assert.strictEqual(d.trace.policyTag, "HasActed");
      if (d._tag !== "Deny") return;
      assert.strictEqual(d.reason, "subject 'u1' has not performed 'approved'");
    }));

  it.effect("hasNotActed denies when the event is recorded", () =>
    Effect.gen(function* () {
      // "approve this invoice, unless you raised it" — the whole of dynamic
      // separation of duty.
      const d = yield* evaluate(P.hasNotActed("raised"), invoice).pipe(
        Effect.provide(testLayer(clerk, { DecisionHistory: raisedIt })),
      );
      assert.isFalse(isAllowed(d));
      assert.strictEqual(d.trace.policyTag, "HasNotActed");
      if (d._tag !== "Deny") return;
      assert.strictEqual(d.reason, "subject 'u1' has already performed 'raised'");
    }));

  it.effect("hasNotActed allows when a closed store says it did not happen", () =>
    Effect.gen(function* () {
      const d = yield* evaluate(P.hasNotActed("raised"), {
        resource: { id: "inv-2" },
      }).pipe(Effect.provide(testLayer(clerk, { DecisionHistory: raisedIt })));
      assert.isTrue(isAllowed(d));
      assert.strictEqual(d.trace.policyTag, "HasNotActed");
    }));

  it.effect("BOTH polarities deny under an unwired port", () =>
    Effect.gen(function* () {
      // The trap the matrix recorded, and the reason for the third value. A
      // boolean default grants under one of these whichever way it answers.
      const acted = yield* evaluate(P.hasActed("raised"), invoice);
      const notActed = yield* evaluate(P.hasNotActed("raised"), invoice);
      assert.isFalse(isAllowed(acted));
      assert.isFalse(isAllowed(notActed));
      assert.strictEqual(acted.trace.policyTag, "HasActed");
      assert.strictEqual(notActed.trace.policyTag, "HasNotActed");
      if (acted._tag !== "Deny" || notActed._tag !== "Deny") return;
      // Exact text, and identical for both polarities — the mismatch is what
      // makes "Unknown" three-valued rather than boolean.
      assert.strictEqual(acted.reason, "no history is available for 'raised'");
      assert.strictEqual(notActed.reason, "no history is available for 'raised'");
    }).pipe(Effect.provide(testLayer(clerk, { DecisionHistory: DecisionHistoryUnknown }))));

  it.effect("hasNotActed is not not(hasActed) — both refuse under an unwired port, with their own nodes and reasons", () =>
    Effect.gen(function* () {
      // `hasNotActed` is the negative question's own node, so its trace and reason
      // name what was asked. Under an unwired port `hasActed` cannot be answered, so
      // `not` keeps that refusal (ADR-QD-215) and both refuse: neither is a way back
      // to "unknown means allow". They stay different nodes, so anyone "simplifying"
      // one into the other changes the trace a reader sees.
      const viaNot = yield* evaluate(P.not(P.hasActed("raised")), invoice);
      const viaVariant = yield* evaluate(P.hasNotActed("raised"), invoice);

      assert.isFalse(isAllowed(viaNot), "not(hasActed) denies under an unwired port");
      assert.isFalse(isAllowed(viaVariant), "hasNotActed denies under an unwired port");
      assert.strictEqual(viaNot.trace.policyTag, "Not");
      assert.strictEqual(viaNot.trace.reason, "negated policy could not be established");
      assert.strictEqual(viaVariant.trace.policyTag, "HasNotActed");
      assert.strictEqual(viaVariant.trace.reason, "no history is available for 'raised'");
    }).pipe(Effect.provide(testLayer(clerk))));

  it.effect("scope Any asks without a resource and needs none", () =>
    Effect.gen(function* () {
      const everRaised = decisionHistoryFromEvents([
        { subjectId: "u1", event: "raised", resourceId: "inv-9" },
      ]);
      const d = yield* evaluate(P.hasActed("raised", { scope: "Any" })).pipe(
        Effect.provide(testLayer(clerk, { DecisionHistory: everRaised })),
      );
      assert.isTrue(isAllowed(d));
    }));

  it.effect("scope Any strips resourceId from the query even when a resource IS present", () =>
    Effect.gen(function* () {
      // The test above proves `scope: "Any"` needs no resource; this proves
      // the stronger claim — that it ignores one it's given. A request
      // carrying a resource but asking "Any" must still ask the port an
      // unscoped question, or "ever, at all" silently narrows to "at this
      // resource" the moment a caller happens to have one in context.
      const queries: Array<string | undefined> = [];
      const recording = Layer.succeed(DecisionHistory, {
        hasActed: (query) =>
          Effect.sync(() => {
            queries.push(query.resourceId);
            return "NotActed";
          }),
      });

      yield* evaluate(P.hasActed("raised", { scope: "Any" }), invoice).pipe(
        Effect.provide(testLayer(clerk, { DecisionHistory: recording })),
      );

      assert.deepStrictEqual(queries, [undefined]);
    }));

  it.effect("scope Resource without resource.id is an error, not a denial", () =>
    Effect.gen(function* () {
      const r = yield* Effect.result(evaluate(P.hasActed("raised")));
      assert.strictEqual(r._tag, "Failure");
      if (r._tag !== "Failure") return;
      assert.strictEqual(r.failure._tag, "MissingResourceId");
      if (r.failure._tag !== "MissingResourceId") return;
      assert.strictEqual(r.failure.relation, "raised");
    }).pipe(Effect.provide(testLayer(clerk, { DecisionHistory: raisedIt }))));

  it.effect("an unreachable store is an error, not a denial", () =>
    Effect.gen(function* () {
      // The strongest temptation in the library: for a separation-of-duty check
      // a denial *feels* safe. It makes an outage look like "you raised this".
      const failing = scriptedPort(decisionHistoryPort, () => PortReply.fail("boom")).layer;
      const r = yield* Effect.result(
        evaluate(P.hasNotActed("raised"), invoice).pipe(
          Effect.provide(testLayer(clerk, { DecisionHistory: failing })),
        ),
      );
      assert.strictEqual(r._tag, "Failure");
      if (r._tag !== "Failure") return;
      assert.strictEqual(r.failure._tag, "DecisionHistoryUnavailable");
    }));

  it.effect("an unevaluated history branch performs no lookup", () =>
    Effect.gen(function* () {
      const calls: Array<string> = [];
      const recording = Layer.succeed(DecisionHistory, {
        hasActed: (query) =>
          Effect.sync(() => {
            calls.push(query.event);
            return "NotActed";
          }),
      });

      const policy = P.allOf([P.hasRole("nobody"), P.hasNotActed("raised")]);
      const d = yield* evaluate(policy, invoice).pipe(
        Effect.provide(testLayer(clerk, { DecisionHistory: recording })),
      );

      assert.isFalse(isAllowed(d));
      assert.deepStrictEqual(calls, []);
    }));

  it.effect("a history policy survives a round trip", () =>
    Effect.gen(function* () {
      const policy = P.hasNotActed("raised", { scope: "Any", fields: ["id"] });
      const restored = yield* Effect.flatMap(P.toJson(policy), P.fromJson);
      assert.deepStrictEqual(restored, policy);
    }));

  it.effect("Chinese Wall is expressible without a bespoke port", () =>
    Effect.gen(function* () {
      // Brewer-Nash from two questions the boolean-shaped port already answers.
      // 30 — Chinese Wall proposed an `Engagement` tagged union for this; it
      // turns out not to be needed.
      const withinWall = (conflictClass: string) =>
        P.anyOf([
          P.hasNotActed(conflictClass, { scope: "Any" }),
          P.hasActed(conflictClass, { scope: "Resource" }),
        ]);

      const engagedWithShell = decisionHistoryFromEvents([
        { subjectId: "u1", event: "oil", resourceId: "shell" },
      ]);
      const wall = withinWall("oil");
      const provide = Effect.provide(testLayer(clerk, { DecisionHistory: engagedWithShell }));

      // Same company: allowed. Competitor: refused.
      assert.isTrue(isAllowed(yield* evaluate(wall, { resource: { id: "shell" } }).pipe(provide)));
      assert.isFalse(isAllowed(yield* evaluate(wall, { resource: { id: "bp" } }).pipe(provide)));

      // An analyst with no engagement anywhere may take a free first access.
      const fresh = Effect.provide(
        testLayer(clerk, { DecisionHistory: decisionHistoryFromEvents([]) }),
      );
      assert.isTrue(isAllowed(yield* evaluate(wall, { resource: { id: "bp" } }).pipe(fresh)));
    }));

  it.effect("an unwired port seals every wall rather than opening it", () =>
    Effect.gen(function* () {
      // The failure `not(hasActed(...))` used to produce: with no store, the first
      // branch would allow and the analyst would reach every company. `not` now refuses
      // there too (ADR-QD-215), but `hasNotActed` is the spelling that names the question.
      const withinWall = P.anyOf([
        P.hasNotActed("oil", { scope: "Any" }),
        P.hasActed("oil", { scope: "Resource" }),
      ]);
      const d = yield* evaluate(withinWall, { resource: { id: "bp" } });
      assert.isFalse(isAllowed(d));
    }).pipe(Effect.provide(testLayer(clerk))));
});

describe("separation of duty as a control", () => {
  // The dynamic half is the history port above. This is the other two forms
  // MOD-QD-024 names, and neither needs a construct of its own: they are
  // compositions of `allOf`, `not`, `labeled` and `subjectId()`.
  const sodRole = P.labeled("sod.role", P.hasRole("approve-payment"));
  const sodStatic = P.labeled(
    "sod.static",
    P.not(P.allOf([P.hasRole("raise-payment"), P.hasRole("approve-payment")])),
  );
  const notSelfRaised = P.not(P.hasResourceAttribute("raisedBy", M.eq(M.subjectId())));

  const fourEyes = P.allOf([sodRole, sodStatic, P.labeled("sod.object", notSelfRaised)]);

  const hardened = P.allOf([
    sodRole,
    sodStatic,
    P.labeled(
      "sod.object",
      P.allOf([P.hasResourceAttribute("raisedBy", M.exists()), notSelfRaised]),
    ),
  ]);

  const conflicted = subjectWith({
    id: "u-clerk",
    roles: ["raise-payment", "approve-payment"],
  });
  const approver = subjectWith({ id: "u-approver", roles: ["approve-payment"] });
  const raiser = subjectWith({ id: "u-raiser", roles: ["raise-payment"] });

  const raisedByOther = { resource: { id: "pay-1", raisedBy: "u-other" } };

  it.effect("a subject holding both conflicting roles is refused", () =>
    Effect.gen(function* () {
      // Detection, not prevention: the invalid grant already exists by the time
      // a subject reaches evaluation, and Qadi never saw it made.
      const d = yield* evaluate(fourEyes, raisedByOther);
      assert.isFalse(isAllowed(d));
    }).pipe(Effect.provide(testLayer(conflicted))));

  it.effect("the refusal is attributable to the branch, and the reason is not", () =>
    Effect.gen(function* () {
      const d = yield* evaluate(fourEyes, raisedByOther);
      assert.isFalse(isAllowed(d));
      if (d._tag !== "Deny") return;

      // A label never reaches the reason. `Labeled` copies its child's sentence
      // verbatim into a separate field, `Not` passes no label at all, and
      // `AllOf` propagates the child's — so this sentence names the negation and
      // never the branch it sat in.
      assert.strictEqual(d.reason, "negated policy allowed");
      assert.strictEqual(d.trace.children[1]?.label, "sod.static");

      // `AllOf` short-circuits, so the object branch was never evaluated. Its
      // absence from the trace is evidence in its own right.
      assert.strictEqual(d.trace.children.length, 2);
    }).pipe(Effect.provide(testLayer(conflicted))));

  it.effect("holding one role of the pair is not a conflict", () =>
    Effect.gen(function* () {
      // `not(allOf([a, b]))` allows whenever either is missing, which is what
      // mutual exclusion means. The raiser is refused by the role branch.
      const d = yield* evaluate(fourEyes, raisedByOther);
      assert.isFalse(isAllowed(d));
      if (d._tag !== "Deny") return;
      assert.include(d.reason, "approve-payment");
      assert.strictEqual(d.trace.children.length, 1);
    }).pipe(Effect.provide(testLayer(raiser))));

  it.effect("nobody approves what they raised", () =>
    Effect.gen(function* () {
      const d = yield* evaluate(fourEyes, {
        resource: { id: "pay-2", raisedBy: "u-approver" },
      });
      assert.isFalse(isAllowed(d));
      assert.isTrue(
        isAllowed(yield* evaluate(fourEyes, { resource: { id: "pay-3", raisedBy: "x" } })),
      );
    }).pipe(Effect.provide(testLayer(approver))));

  it.effect("an absent raisedBy GRANTS self-approval, and exists() closes it", () =>
    Effect.gen(function* () {
      // The hazard, and the opposite of what MOD-QD-024 forecast. `eq` against
      // an absent field is false, so the negation allows — and a payment row
      // with no raiser recorded is what a data migration leaves behind.
      const unrecorded = { resource: { id: "pay-4" } };
      assert.isTrue(isAllowed(yield* evaluate(fourEyes, unrecorded)));
      assert.isFalse(isAllowed(yield* evaluate(hardened, unrecorded)));
    }).pipe(Effect.provide(testLayer(approver))));
});

describe("task-based access control", () => {
  // The consumable permission — "approve this invoice, once, while the step is
  // open". MOD-QD-033 called usage counting the whole of its E5 dependency; it
  // turned out to be one conjunct, and `scope` defaults to exactly the keyed
  // question it wanted.
  const approver = subjectWith({ id: "u-amina", roles: ["approver"] });
  const openStep = {
    resource: { id: "invoice-1041", state: "awaiting-approval", raisedBy: "u-clerk" },
  };

  const assigned = relationshipResolverFromEdges([
    { subjectId: "u-amina", relation: "assigned-task", resourceId: "invoice-1041" },
  ]);

  const canApprove = P.allOf([
    P.labeled("task.role", P.hasRole("approver")),
    P.labeled(
      "task.open",
      P.hasResourceAttribute("state", M.eq(M.literal("awaiting-approval"))),
    ),
    P.labeled(
      "task.not-raiser",
      P.allOf([
        P.hasResourceAttribute("raisedBy", M.exists()),
        P.not(P.hasResourceAttribute("raisedBy", M.eq(M.subjectId()))),
      ]),
    ),
    P.labeled("task.assigned", P.hasRelationship("assigned-task")),
    P.labeled("task.once", P.hasNotActed("approved")),
  ]);

  it.effect("a spent approval is refused, and nothing else changed", () =>
    Effect.gen(function* () {
      // The same policy, subject, resource and assignment. Only the recorded
      // event differs, which is the whole of "transient and consumable".
      const unspent = testLayer(approver, {
        RelationshipResolver: assigned,
        DecisionHistory: decisionHistoryFromEvents([
          { subjectId: "u-amina", event: "approved", resourceId: "invoice-1040" },
        ]),
      });
      const spent = testLayer(approver, {
        RelationshipResolver: assigned,
        DecisionHistory: decisionHistoryFromEvents([
          { subjectId: "u-amina", event: "approved", resourceId: "invoice-1041" },
        ]),
      });

      assert.isTrue(
        isAllowed(yield* evaluate(canApprove, openStep).pipe(Effect.provide(unspent))),
      );
      assert.isFalse(
        isAllowed(yield* evaluate(canApprove, openStep).pipe(Effect.provide(spent))),
      );
    }));

  it.effect("the role gate spares both the resolver and the port", () =>
    Effect.gen(function* () {
      // What the acceptance scenarios cannot assert: not merely that the later
      // branches are absent from the trace, but that neither dependency was
      // *called* (INV-QD-005). Two recording layers, one policy.
      const edges: Array<string> = [];
      const events: Array<string> = [];

      const recordingEdges = Layer.succeed(RelationshipResolver, {
        check: (request) =>
          Effect.sync(() => {
            edges.push(request.relation);
            return "Related";
          }),
      });
      const recordingEvents = Layer.succeed(DecisionHistory, {
        hasActed: (query) =>
          Effect.sync(() => {
            events.push(query.event);
            return "NotActed";
          }),
      });

      const d = yield* evaluate(canApprove, openStep).pipe(
        Effect.provide(
          testLayer(subjectWith({ id: "u-amina" }), {
            RelationshipResolver: recordingEdges,
            DecisionHistory: recordingEvents,
          }),
        ),
      );

      assert.isFalse(isAllowed(d));
      assert.deepStrictEqual(edges, []);
      assert.deepStrictEqual(events, []);
    }));
});

describe("rule tables", () => {
  // `evaluateRules`'s two denial arms — "no rule applied" and "rules[N]
  // denied" — are covered elsewhere for their reason text (via the concurrent
  // evaluation tests' `rules[0] permitted`) but not for `trace.policyTag`,
  // which every other combinator gets a dedicated check for above.
  it.effect("denies with 'no rule applied' when no rule's condition holds", () =>
    Effect.gen(function* () {
      const policy = P.rules([P.permitWhen(P.hasRole("nobody"))]);
      const d = yield* evaluate(policy);
      assert.isFalse(isAllowed(d));
      assert.strictEqual(d.trace.policyTag, "Rules");
      if (d._tag !== "Deny") return;
      assert.strictEqual(d.reason, "no rule applied");
    }).pipe(Effect.provide(testLayer(subjectWith({})))));

  it.effect("an empty rule table denies with 'no rule applied'", () =>
    Effect.gen(function* () {
      const d = yield* evaluate(P.rules([]));
      assert.isFalse(isAllowed(d));
      assert.strictEqual(d.trace.policyTag, "Rules");
      assert.deepStrictEqual(d.trace.children, []);
    }).pipe(Effect.provide(testLayer(subjectWith({})))));

  it.effect("denies naming the deciding row under DenyOverrides", () =>
    Effect.gen(function* () {
      const policy = P.rules(
        [P.permitWhen(P.hasRole("editor")), P.denyWhen(P.hasRole("suspended"))],
        { combining: "DenyOverrides" },
      );
      const d = yield* evaluate(policy);
      assert.isFalse(isAllowed(d));
      assert.strictEqual(d.trace.policyTag, "Rules");
      if (d._tag !== "Deny") return;
      assert.strictEqual(d.reason, "rules[1] denied");
    }).pipe(Effect.provide(testLayer(subjectWith({ roles: ["editor", "suspended"] })))));

  it.effect("allows naming the deciding row", () =>
    Effect.gen(function* () {
      const policy = P.rules([P.permitWhen(P.hasRole("editor"))]);
      const d = yield* evaluate(policy);
      assert.isTrue(isAllowed(d));
      assert.strictEqual(d.trace.policyTag, "Rules");
      assert.strictEqual(d.trace.reason, "rules[0] permitted");
    }).pipe(Effect.provide(testLayer(subjectWith({ roles: ["editor"] })))));
});

describe("obligations", () => {
  // An obligation is a condition on permission, so a decision carries those
  // contributed by the allow it returned — ADR-QD-019. Every rule below follows
  // from that one sentence, including `Not`, which needs no rule.
  const logIt = obligation("log-access", { channel: "audit" });
  const notify = obligation("notify-dpo");
  const advice = obligation("prefer-redacted", {}, { advisory: true });

  const holder = subjectWith({ id: "u1", roles: ["auditor"], permissions: ["doc:read"] });

  it.effect("an allow carries the obligation attached to it", () =>
    Effect.gen(function* () {
      const d = yield* evaluate(P.obliged(logIt, P.hasRole("auditor")));
      assert.isTrue(isAllowed(d));
      assert.strictEqual(d.trace.policyTag, "Obliged");
      assert.strictEqual(d.trace.children.length, 1);
      assert.strictEqual(d.trace.children[0]?.policyTag, "HasRole");
      if (d._tag !== "Allow") return;
      assert.deepStrictEqual(d.obligations, [logIt]);
    }).pipe(Effect.provide(testLayer(holder))));

  it.effect("a denial carries none — it permits nothing, so it conditions nothing", () =>
    Effect.gen(function* () {
      const d = yield* evaluate(P.obliged(logIt, P.hasRole("nobody")));
      assert.isFalse(isAllowed(d));
      assert.strictEqual(d.trace.policyTag, "Obliged");
      assert.strictEqual(d.trace.children.length, 1);
      // `Deny` has no obligations field at all. The trace node records none
      // either, because the inner policy never allowed.
      assert.deepStrictEqual(d.trace.obligations, []);
      // The exact denial reason must be the child's own — `child.reason ??
      // "the obliged policy denied"` — never the generic fallback, which only
      // applies when the child carries no reason at all (it always does).
      // A `?? -> &&` swap here would silently replace this with the fallback
      // text even though `child.reason` is present.
      if (d._tag !== "Deny") return;
      assert.strictEqual(d.reason, "subject lacks role 'nobody'");
    }).pipe(Effect.provide(testLayer(holder))));

  it.effect("an evaluation with no obligation reports an empty set, not undefined", () =>
    Effect.gen(function* () {
      const d = yield* evaluate(P.hasRole("auditor"));
      if (d._tag !== "Allow") return;
      assert.deepStrictEqual(d.obligations, []);
    }).pipe(Effect.provide(testLayer(holder))));

  it.effect("AllOf unions every child's obligations", () =>
    Effect.gen(function* () {
      const policy = P.allOf([
        P.obliged(logIt, P.hasRole("auditor")),
        P.obliged(notify, P.hasPermission(read)),
      ]);
      const d = yield* evaluate(policy);
      if (d._tag !== "Allow") return;
      assert.deepStrictEqual(d.obligations, [logIt, notify]);
    }).pipe(Effect.provide(testLayer(holder))));

  it.effect("the same obligation reached twice appears once", () =>
    Effect.gen(function* () {
      // Identity is the whole value, not the id — a diamond must not double a
      // duty. Two duties sharing an id with different attributes are two duties
      // and both survive; that is the next assertion.
      const policy = P.allOf([
        P.obliged(logIt, P.hasRole("auditor")),
        P.obliged(logIt, P.hasPermission(read)),
      ]);
      const d = yield* evaluate(policy);
      if (d._tag !== "Allow") return;
      assert.deepStrictEqual(d.obligations, [logIt]);
    }).pipe(Effect.provide(testLayer(holder))));

  it.effect("two duties sharing an id but not their attributes both survive", () =>
    Effect.gen(function* () {
      const toAudit = obligation("log", { channel: "audit" });
      const toSiem = obligation("log", { channel: "siem" });
      const policy = P.allOf([
        P.obliged(toAudit, P.hasRole("auditor")),
        P.obliged(toSiem, P.hasPermission(read)),
      ]);
      const d = yield* evaluate(policy);
      if (d._tag !== "Allow") return;
      assert.deepStrictEqual(d.obligations, [toAudit, toSiem]);
    }).pipe(Effect.provide(testLayer(holder))));

  it.effect("AllOf that denies carries none", () =>
    Effect.gen(function* () {
      const policy = P.allOf([
        P.obliged(logIt, P.hasRole("auditor")),
        P.hasRole("nobody"),
      ]);
      const d = yield* evaluate(policy);
      assert.isFalse(isAllowed(d));
    }).pipe(Effect.provide(testLayer(holder))));

  it.effect("AnyOf/First takes the winning branch's obligations only", () =>
    Effect.gen(function* () {
      // Order-dependent by design: collecting from every branch would force
      // exhaustive evaluation and repeal INV-QD-005 for any tree with a duty.
      const policy = P.anyOf([
        P.obliged(logIt, P.hasRole("auditor")),
        P.obliged(notify, P.hasPermission(read)),
      ]);
      const d = yield* evaluate(policy);
      if (d._tag !== "Allow") return;
      assert.deepStrictEqual(d.obligations, [logIt]);
    }).pipe(Effect.provide(testLayer(holder))));

  it.effect("AnyOf/Union takes every allowing branch's obligations", () =>
    Effect.gen(function* () {
      const policy = P.anyOf(
        [
          P.obliged(logIt, P.hasRole("auditor")),
          P.obliged(notify, P.hasPermission(read)),
          P.obliged(advice, P.hasRole("nobody")),
        ],
        { fieldStrategy: "Union" },
      );
      const d = yield* evaluate(policy);
      if (d._tag !== "Allow") return;
      // The third branch denied, so its duty never attached.
      assert.deepStrictEqual(d.obligations, [logIt, notify]);
    }).pipe(Effect.provide(testLayer(holder))));

  it.effect("Not carries no obligation in either direction", () =>
    Effect.gen(function* () {
      // The question three model documents called undecidable. It needs no rule:
      // the inner policy denied, so it contributed nothing to negate.
      const d = yield* evaluate(P.not(P.obliged(logIt, P.hasRole("nobody"))));
      assert.isTrue(isAllowed(d));
      if (d._tag !== "Allow") return;
      assert.deepStrictEqual(d.obligations, []);
    }).pipe(Effect.provide(testLayer(holder))));

  it.effect("a negated obligation is discarded from the decision but kept in the trace", () =>
    Effect.gen(function* () {
      // This is what makes dropping defensible rather than silent. The reviewer
      // asking "was there a duty on that branch?" reads the trace.
      const d = yield* evaluate(P.not(P.obliged(logIt, P.hasRole("auditor"))));
      assert.isFalse(isAllowed(d));
      assert.deepStrictEqual(d.trace.obligations, []);
      assert.deepStrictEqual(d.trace.children[0]?.obligations, [logIt]);
    }).pipe(Effect.provide(testLayer(holder))));

  it.effect("Labeled passes its child's obligations through", () =>
    Effect.gen(function* () {
      const d = yield* evaluate(P.labeled("audited", P.obliged(logIt, P.hasRole("auditor"))));
      if (d._tag !== "Allow") return;
      assert.deepStrictEqual(d.obligations, [logIt]);
    }).pipe(Effect.provide(testLayer(holder))));

  it.effect("Obliged passes its child's field visibility through", () =>
    Effect.gen(function* () {
      // A duty restricts nothing on its own; it must not silently widen or
      // narrow what the wrapped policy exposes.
      const d = yield* evaluate(
        P.obliged(logIt, P.hasPermission(read, { fields: ["title"] })),
      );
      if (d._tag !== "Allow") return;
      assert.deepStrictEqual(d.visibleFields, ["title"]);
    }).pipe(Effect.provide(testLayer(holder))));

  it.effect("an obligation survives a round trip through JSON", () =>
    Effect.gen(function* () {
      const policy = P.obliged(logIt, P.hasRole("auditor"));
      const restored = yield* Effect.flatMap(P.toJson(policy), P.fromJson);
      const d = yield* evaluate(restored);
      if (d._tag !== "Allow") return;
      assert.deepStrictEqual(d.obligations, [logIt]);
    }).pipe(Effect.provide(testLayer(holder))));

  it.effect("an unevaluated obliged branch performs no lookup", () =>
    Effect.gen(function* () {
      // Obligations must not quietly force exhaustive evaluation.
      const calls: Array<string> = [];
      const policy = P.anyOf([
        P.hasRole("auditor"),
        P.obliged(notify, P.hasRelationship("owner")),
      ]);

      const d = yield* evaluate(policy, { resource: { id: "doc-1" } }).pipe(
        Effect.provide(
          testLayer(holder, {
            RelationshipResolver: Layer.succeed(RelationshipResolver, {
              check: (request) =>
                Effect.sync(() => {
                  calls.push(request.relation);
                  return "Related";
                }),
            }),
          }),
        ),
      );

      assert.isTrue(isAllowed(d));
      assert.deepStrictEqual(calls, []);
      if (d._tag !== "Allow") return;
      assert.deepStrictEqual(d.obligations, []);
    }));
});

describe("observability", () => {
  const named = (spans: ReadonlyArray<Tracer.Span>, name: string) =>
    spans.find((s) => s.name === name);

  it.effect("an allow annotates qadi.evaluate with the whole decision", () =>
    Effect.gen(function* () {
      const spans: Array<Tracer.Span> = [];

      yield* evaluate(P.hasRole("editor")).pipe(
        Effect.provide(
          Layer.mergeAll(
            testLayer(subjectWith({ id: "u1", roles: ["editor"] })),
            collectingTracer(spans),
          ),
        ),
      );

      // The identifier is deterministic because EvaluationId is a service —
      // ADR-QD-012. Under crypto.randomUUID this assertion could not exist.
      assert.deepStrictEqual(attributesOf(spans, evaluateSpan.name), {
        ...encodeSpan(evaluateSpan.question, {
          subjectId: "u1",
          evaluationId: "eval-1",
          policyTag: "HasRole",
        }),
        ...encodeSpan(evaluateSpan.answer, { outcome: "Allow" }),
      });
    }));

  it.effect("a denial is reported as Deny, not as an absent span", () =>
    Effect.gen(function* () {
      const spans: Array<Tracer.Span> = [];

      yield* evaluate(P.hasPermission(write)).pipe(
        Effect.provide(
          Layer.mergeAll(
            testLayer(subjectWith({ id: "u2" })),
            collectingTracer(spans),
          ),
        ),
      );

      assert.deepStrictEqual(attributesOf(spans, evaluateSpan.name), {
        ...encodeSpan(evaluateSpan.question, {
          subjectId: "u2",
          evaluationId: "eval-1",
          policyTag: "HasPermission",
        }),
        ...encodeSpan(evaluateSpan.answer, { outcome: "Deny" }),
      });
    }));

  it.effect("a denial's reason never reaches a span event, even at Debug under the default loggers", () =>
    Effect.gen(function* () {
      // effect's default `tracerLogger` copies a log line's message and annotations onto
      // the current span as an event, which an OTel exporter ships; the denial line runs
      // inside qadi.evaluate, so only the minimum log level used to keep it off.
      const spans: Array<Tracer.Span> = [];

      const decision = yield* evaluate(P.hasPermission(write)).pipe(
        Effect.provide(
          Layer.mergeAll(testLayer(subjectWith({ id: "u2" })), collectingTracer(spans)),
        ),
        Effect.provideService(References.MinimumLogLevel, "Debug"),
      );

      assert.strictEqual(decision._tag, "Deny");
      const events = spans.flatMap((s) => (s instanceof Tracer.NativeSpan ? s.events : []));
      assert.deepStrictEqual(events, []);
    }));

  it.effect(
    "a failed evaluation annotates qadi.evaluate with its question and error tag",
    () =>
      Effect.gen(function* () {
        // The question is on the span, not only the failure: a trace tells a failed
        // evaluation from one still running, and says by whom it was asked.
        const spans: Array<Tracer.Span> = [];
        const down = scriptedPort(attributeResolverPort, () =>
          PortReply.fail("down"),
        ).layer;

        yield* Effect.result(evaluate(P.hasAttribute("clearance", M.gte(1)))).pipe(
          Effect.provide(
            Layer.mergeAll(
              testLayer(subjectWith({ id: "u3" }), { AttributeResolver: down }),
              collectingTracer(spans),
            ),
          ),
        );

        assert.deepStrictEqual(attributesOf(spans, evaluateSpan.name), {
          ...encodeSpan(evaluateSpan.question, {
            subjectId: "u3",
            evaluationId: "eval-1",
            policyTag: "HasAttribute",
          }),
          ...encodeSpan(evaluateSpan.answer, {
            outcome: "Failed",
            errorTag: "AttributeResolveError",
          }),
        });
      }),
  );

  it.effect("an interrupted evaluation carries its question and no outcome", () =>
    Effect.gen(function* () {
      // A caller's timeout around a port that never answers: no answer is written, so
      // the span is the question alone, and its status says it was interrupted.
      const spans: Array<Tracer.Span> = [];
      const silent = Layer.succeed(AttributeResolver, { resolve: () => Effect.never });

      yield* Effect.gen(function* () {
        const clearance = P.hasAttribute("clearance", M.gte(1));
        const fiber = yield* Effect.forkChild(
          evaluate(clearance).pipe(Effect.timeout("1 second")),
        );
        yield* TestClock.adjust("1 second");
        yield* Fiber.await(fiber);
      }).pipe(
        Effect.provide(
          Layer.mergeAll(
            testLayer(subjectWith({ id: "u3" }), { AttributeResolver: silent }),
            collectingTracer(spans),
          ),
        ),
      );

      assert.deepStrictEqual(
        attributesOf(spans, evaluateSpan.name),
        encodeSpan(evaluateSpan.question, {
          subjectId: "u3",
          evaluationId: "eval-1",
          policyTag: "HasAttribute",
        }),
      );
      const span = named(spans, evaluateSpan.name);
      assert.strictEqual(span?.status._tag, "Ended");
      if (span?.status._tag !== "Ended") return;
      assert.isTrue(Exit.hasInterrupts(span.status.exit));
    }));

  it.effect("a defected evaluation carries its question and no outcome", () =>
    Effect.gen(function* () {
      // A host cache that dies: a defect is no typed failure, so no answer is written,
      // and the span's status carries the defect.
      const spans: Array<Tracer.Span> = [];
      const broken = Layer.succeed(
        DecisionCache,
        DecisionCache.of({
          getOrCompute: () => Effect.die("a broken cache"),
          size: Effect.succeed(0),
          clear: Effect.void,
        }),
      );

      const exit = yield* Effect.exit(evaluate(P.hasRole("editor"))).pipe(
        Effect.provide(
          Layer.mergeAll(
            testLayer(subjectWith({ id: "u1", roles: ["editor"] })),
            broken,
            collectingTracer(spans),
          ),
        ),
      );

      assert.isTrue(Exit.hasDies(exit));
      assert.deepStrictEqual(
        attributesOf(spans, evaluateSpan.name),
        encodeSpan(evaluateSpan.question, {
          subjectId: "u1",
          evaluationId: "eval-1",
          policyTag: "HasRole",
        }),
      );
      const span = named(spans, evaluateSpan.name);
      assert.strictEqual(span?.status._tag, "Ended");
      if (span?.status._tag !== "Ended") return;
      assert.isTrue(Exit.hasDies(span.status.exit));
    }));

  it.effect(
    "a cache hit's span carries its question and outcome, and its record says hit",
    () =>
      Effect.gen(function* () {
        // The second evaluation is served from the cache, which its record shows; its
        // span is the same question and outcome a miss writes.
        const spans: Array<Tracer.Span> = [];
        const records: Array<SinkRecord> = [];
        const sink = Layer.succeed(DecisionSink, {
          record: (record) =>
            Effect.sync(() => {
              records.push(record);
            }),
        });

        yield* Effect.gen(function* () {
          yield* evaluate(P.hasRole("editor"));
          yield* evaluate(P.hasRole("editor"));
        }).pipe(
          Effect.provide(
            Layer.mergeAll(
              testLayer(subjectWith({ id: "u1", roles: ["editor"] })),
              decisionCacheLayer(),
              sink,
              collectingTracer(spans),
            ),
          ),
        );

        const decided = records.flatMap((r) => (r._tag === "Decision" ? [r] : []));
        assert.deepStrictEqual(decided.map((r) => r.cache), ["miss", "hit"]);
        assert.deepStrictEqual(allAttributesOf(spans, evaluateSpan.name)[1], {
          ...encodeSpan(evaluateSpan.question, {
            subjectId: "u1",
            evaluationId: "eval-2",
            policyTag: "HasRole",
          }),
          ...encodeSpan(evaluateSpan.answer, { outcome: "Allow" }),
        });
      }),
  );

  it.effect("the action appears on the span only when one was supplied", () =>
    Effect.gen(function* () {
      // Two evaluations of the same policy differing only in what the caller
      // was doing were indistinguishable in a trace until this existed.
      const spans: Array<Tracer.Span> = [];

      yield* evaluate(P.hasAction("write"), { action: "write" }).pipe(
        Effect.provide(
          Layer.mergeAll(
            testLayer(subjectWith({ id: "u1" })),
            collectingTracer(spans),
          ),
        ),
      );

      assert.deepStrictEqual(attributesOf(spans, evaluateSpan.name), {
        ...encodeSpan(evaluateSpan.question, {
          subjectId: "u1",
          evaluationId: "eval-1",
          policyTag: "HasAction",
          action: "write",
        }),
        ...encodeSpan(evaluateSpan.answer, { outcome: "Allow" }),
      });
    }));

  it.effect("an evaluation with no action carries no action attribute", () =>
    Effect.gen(function* () {
      // Absence must stay absent rather than becoming the string "undefined",
      // and every span predating the action dimension must be unchanged.
      const spans: Array<Tracer.Span> = [];

      yield* evaluate(P.hasRole("editor")).pipe(
        Effect.provide(
          Layer.mergeAll(
            testLayer(subjectWith({ id: "u1", roles: ["editor"] })),
            collectingTracer(spans),
          ),
        ),
      );

      assert.notProperty(
        attributesOf(spans, evaluateSpan.name),
        evaluateSpan.question.keys.action,
      );
    }));

  it.effect("obligations are reported on the span, by id, only when present", () =>
    Effect.gen(function* () {
      // Reported, never run. The evaluator invoking an obligation would give
      // evaluation side effects and INV-QD-009 would be gone.
      const spans: Array<Tracer.Span> = [];

      const policy = P.allOf([
        P.obliged(obligation("log-access"), P.hasRole("auditor")),
        P.obliged(obligation("notify-dpo"), P.hasRole("auditor")),
      ]);

      yield* evaluate(policy).pipe(
        Effect.provide(
          Layer.mergeAll(
            testLayer(subjectWith({ id: "u1", roles: ["auditor"] })),
            collectingTracer(spans),
          ),
        ),
      );

      const span = named(spans, evaluateSpan.name);
      assert.isDefined(span);
      if (span === undefined) return;
      assert.strictEqual(
        decodeSpan(evaluateSpan.answer, span.attributes).obligations,
        "log-access,notify-dpo",
      );
    }));

  it.effect("an evaluation owing nothing carries no obligations attribute", () =>
    Effect.gen(function* () {
      const spans: Array<Tracer.Span> = [];

      yield* evaluate(P.hasRole("editor")).pipe(
        Effect.provide(
          Layer.mergeAll(
            testLayer(subjectWith({ id: "u1", roles: ["editor"] })),
            collectingTracer(spans),
          ),
        ),
      );

      assert.notProperty(
        attributesOf(spans, evaluateSpan.name),
        evaluateSpan.answer.keys.obligations,
      );
    }));

  /**
   * Was "combinators emit their own spans beneath the evaluation", asserting
   * `qadi.allOf`/`qadi.anyOf` spans existed. Ticket #102 converted
   * `evaluateAllOf`/`evaluateAnyOf`/`evaluateRules` to `Effect.fnUntraced`
   * (ADR-QD-073, AGENTS.md §5) — those spans no longer exist, by design, and
   * this test now asserts their absence instead of their presence. Only
   * `qadi.evaluate` (the root, still a named `Effect.fn` per ADR-QD-051) and
   * the port-call spans remain.
   */
  it.effect("combinators no longer emit their own spans beneath the evaluation", () =>
    Effect.gen(function* () {
      const spans: Array<Tracer.Span> = [];

      const policy = P.allOf([
        P.hasRole("a"),
        P.anyOf([P.hasRole("b"), P.hasRole("c")]),
        P.rules([P.permitWhen(P.hasRole("a"))]),
      ]);
      yield* evaluate(policy).pipe(
        Effect.provide(
          Layer.mergeAll(
            testLayer(subjectWith({ roles: ["a", "b"] })),
            collectingTracer(spans),
          ),
        ),
      );

      assert.isDefined(named(spans, evaluateSpan.name));
      assert.isUndefined(named(spans, "qadi.allOf"));
      assert.isUndefined(named(spans, "qadi.anyOf"));
      assert.isUndefined(named(spans, "qadi.rules"));
    }));

  /**
   * The claim ADR-QD-073 rests on, proven rather than asserted: with the span
   * gone, the `Trace` tree `stepAllOf`/`finishAllOf`/`stepAnyOf`/`finishAnyOf`/
   * `evaluateRules` itself build is application data, constructed the same way
   * regardless of what wraps the generator — so the evaluator's structure
   * (which node was which combinator, what each one decided, why, which
   * fields and obligations it carried) is still fully reconstructable from
   * `decision.trace` alone. A policy that drives all three converted
   * dispatchers at once, each under a fold that actually merges something
   * (`Intersection`/`Union` field strategies, `PermitOverrides` combining, a
   * carried obligation), checked against a literal expected tree byte for
   * byte.
   */
  it.effect(
    "a policy driving allOf/anyOf/rules reconstructs fully from the trace alone, with no per-combinator span",
    () =>
      Effect.gen(function* () {
        const spans: Array<Tracer.Span> = [];
        const audited = obligation("audit.log");

        const policy = P.allOf(
          [
            P.hasPermission(read, { fields: ["id", "title", "body"] }),
            P.anyOf(
              [P.hasRole("zzz"), P.hasPermission(write, { fields: ["id", "title"] })],
              { fieldStrategy: "Union" },
            ),
            P.rules(
              [
                P.permitWhen(
                  P.obliged(audited, P.hasAttribute("tier", M.gte(3), { fields: ["id"] })),
                ),
              ],
              { combining: "PermitOverrides" },
            ),
          ],
          { fieldStrategy: "Intersection" },
        );

        const decision = yield* evaluate(policy).pipe(
          Effect.provide(
            Layer.mergeAll(
              testLayer(
                subjectWith({
                  roles: ["a"],
                  permissions: ["doc:read", "doc:write"],
                  attributes: { tier: 5 },
                }),
              ),
              collectingTracer(spans),
            ),
          ),
        );

        // No span for any of the three combinators this ticket converted —
        // only the root, which stays traced per ADR-QD-051.
        assert.isDefined(named(spans, evaluateSpan.name));
        assert.isUndefined(named(spans, "qadi.allOf"));
        assert.isUndefined(named(spans, "qadi.anyOf"));
        assert.isUndefined(named(spans, "qadi.rules"));

        assert.isTrue(isAllowed(decision));
        assert.deepStrictEqual(decision.trace, {
          policyTag: "AllOf",
          label: undefined,
          allowed: true,
          reason: undefined,
          visibleFields: ["id"],
          obligations: [audited],
          children: [
            {
              policyTag: "HasPermission",
              label: undefined,
              allowed: true,
              reason: undefined,
              visibleFields: ["id", "title", "body"],
              obligations: [],
              children: [],
            },
            {
              policyTag: "AnyOf",
              label: undefined,
              allowed: true,
              reason: undefined,
              visibleFields: ["id", "title"],
              obligations: [],
              children: [
                {
                  policyTag: "HasRole",
                  label: undefined,
                  allowed: false,
                  reason: "subject lacks role 'zzz'",
                  visibleFields: undefined,
                  obligations: [],
                  children: [],
                },
                {
                  policyTag: "HasPermission",
                  label: undefined,
                  allowed: true,
                  reason: undefined,
                  visibleFields: ["id", "title"],
                  obligations: [],
                  children: [],
                },
              ],
            },
            {
              // No `label` key at all here — unlike every other node, the
              // allowing branch of `evaluateRules` returns a raw object
              // literal rather than going through the `allow()` helper, so it
              // never sets `label: undefined` the way the rest of the tree
              // does. `assert.deepStrictEqual` treats an absent key and one
              // explicitly set to `undefined` as different, so this is not a
              // trimming choice — it is the real shape.
              policyTag: "Rules",
              allowed: true,
              reason: "rules[0] permitted",
              visibleFields: ["id"],
              obligations: [audited],
              children: [
                {
                  policyTag: "Obliged",
                  label: undefined,
                  allowed: true,
                  reason: undefined,
                  visibleFields: ["id"],
                  obligations: [audited],
                  children: [
                    {
                      policyTag: "HasAttribute",
                      label: undefined,
                      allowed: true,
                      reason: undefined,
                      visibleFields: ["id"],
                      obligations: [],
                      children: [],
                    },
                  ],
                },
              ],
            },
          ],
        });
      }),
  );

  /**
   * JOB 1's ledger — the port spans.
   *
   * The load-bearing one is the last: a span attribute goes to whatever backend
   * is wired, so what may appear in one is a disclosure decision rather than a
   * formatting one (INV-QD-044).
   */
  const resolverOf = (record: Readonly<Record<string, unknown>>) =>
    Layer.succeed(AttributeResolver, {
      name: "record",
      resolve: (_subjectId, attribute: string) => Effect.succeed(record[attribute]),
    });

  // E1.1 — the commonest branch. A subject hit asks no port, so it emits
  // nothing: the span and `portCallsTotal` agree about what happened.
  it.effect("an attribute the subject carries emits no span", () =>
    Effect.gen(function* () {
      const spans: Array<Tracer.Span> = [];

      yield* evaluate(P.hasAttribute("tier", M.gte(3))).pipe(
        Effect.provide(
          Layer.mergeAll(
            testLayer(subjectWith({ attributes: { tier: 5 } })),
            collectingTracer(spans),
          ),
        ),
      );

      assert.isUndefined(named(spans, "qadi.attribute"));
    }));

  // E1.2 / E1.3
  it.effect("a resolved attribute names itself and says a value came back", () =>
    Effect.gen(function* () {
      const spans: Array<Tracer.Span> = [];

      yield* evaluate(P.hasAttribute("tier", M.gte(3))).pipe(
        Effect.provide(
          Layer.mergeAll(
            testLayer(subjectWith({ id: "u1" }), { AttributeResolver: resolverOf({ tier: 5 }) }),
            collectingTracer(spans),
          ),
        ),
      );

      assert.deepStrictEqual(attributesOf(spans, "qadi.attribute"), {
        "qadi.attribute": "tier",
        "qadi.subject_id": "u1",
        "qadi.interpreter": "evaluate",
        "qadi.resolved": true,
      });
    }));

  // C5 — the per-call retry count reaches the port span in a real evaluation.
  it.effect("a retried read records its attempts on the port span", () =>
    Effect.gen(function* () {
      const spans: Array<Tracer.Span> = [];
      let n = 0;
      const flaky = scriptedPort(attributeResolverPort, () =>
        n++ < 2 ? PortReply.fail("down") : PortReply.answer(5),
      ).layer;

      yield* evaluate(P.hasAttribute("tier", M.gte(3))).pipe(
        Effect.provide(
          Layer.mergeAll(
            testLayer(subjectWith({ id: "u1" }), {
              AttributeResolver: attributeResolverRetrying(Schedule.recurs(3))(flaky),
            }),
            collectingTracer(spans),
          ),
        ),
      );

      assert.deepStrictEqual(attributesOf(spans, "qadi.attribute"), {
        "qadi.attribute": "tier",
        "qadi.subject_id": "u1",
        "qadi.interpreter": "evaluate",
        "qadi.attempts": 3,
        "qadi.resolved": true,
      });
    }));

  // A resource id that is not a string is not recorded as one: the span says
  // what was asked, and a numeric id was never a usable question (BEH-QD-227).
  it.effect("a resource id that is not a string never reaches a span", () =>
    Effect.gen(function* () {
      const spans: Array<Tracer.Span> = [];
      const policies = [
        P.hasActed("raised"),
        P.hasRelationship("owner"),
        P.hasSignature("approve"),
      ];

      for (const policy of policies) {
        yield* Effect.result(
          evaluate(policy, { resource: { id: 42 } }).pipe(
            Effect.provide(Layer.mergeAll(testLayer(subjectWith({ id: "u1" })), collectingTracer(spans))),
          ),
        );
      }

      for (const name of ["qadi.acted", "qadi.hasRelationship", "qadi.hasSignature"]) {
        assert.isFalse(Object.hasOwn(attributesOf(spans, name), "qadi.resource_id"));
      }
    }));

  it.effect("an attribute the resolver does not have says so, without inventing one", () =>
    Effect.gen(function* () {
      const spans: Array<Tracer.Span> = [];

      yield* evaluate(P.hasAttribute("tier", M.gte(3))).pipe(
        Effect.provide(
          Layer.mergeAll(
            testLayer(subjectWith({ id: "u1" }), { AttributeResolver: resolverOf({}) }),
            collectingTracer(spans),
          ),
        ),
      );

      assert.strictEqual(attributesOf(spans, "qadi.attribute")["qadi.resolved"], false);
    }));

  // E1.4 — the question is annotated before the call precisely so this holds.
  it.effect("a resolver that fails still leaves a span saying what it was asked", () =>
    Effect.gen(function* () {
      const spans: Array<Tracer.Span> = [];

      yield* Effect.result(
        evaluate(P.hasAttribute("tier", M.gte(3))).pipe(
          Effect.provide(Layer.mergeAll(testLayer(subjectWith({ id: "u1" }), {
              AttributeResolver: scriptedPort(attributeResolverPort, () => PortReply.fail("down"), "broken").layer,
            }), collectingTracer(spans))),
        ),
      );

      const span = named(spans, "qadi.attribute");
      assert.deepStrictEqual(attributesOf(spans, "qadi.attribute"), {
        "qadi.attribute": "tier",
        "qadi.subject_id": "u1",
        "qadi.interpreter": "evaluate",
      });
      // No answer to record, and the span must still close or a failing
      // dependency would leave traces open.
      assert.notStrictEqual(span?.status._tag, "Started");
    }));

  // E1.5 — INV-QD-005 is unchanged by any of this: a branch never reached
  // performs no lookup, and now emits no span either.
  it.effect("a short-circuited attribute branch emits no span", () =>
    Effect.gen(function* () {
      const spans: Array<Tracer.Span> = [];

      yield* evaluate(
        P.anyOf([P.hasRole("editor"), P.hasAttribute("tier", M.gte(3))]),
      ).pipe(
        Effect.provide(
          Layer.mergeAll(
            testLayer(subjectWith({ roles: ["editor"] }), { AttributeResolver: resolverOf({ tier: 5 }) }),
            collectingTracer(spans),
          ),
        ),
      );

      assert.isUndefined(named(spans, "qadi.attribute"));
    }));

  // E1.6 — an `Any`-scoped question asks about no resource even where the
  // request carries one, so the span says what was asked.
  it.effect("qadi.acted names the question, and omits a resource it did not ask about", () =>
    Effect.gen(function* () {
      const spans: Array<Tracer.Span> = [];

      yield* evaluate(P.hasActed("raised", { scope: "Any" }), {
        resource: { id: "doc-1" },
      }).pipe(
        Effect.provide(Layer.mergeAll(testLayer(subjectWith({ id: "u1" }), {
            DecisionHistory: decisionHistoryFromEvents([
              { subjectId: "u1", event: "raised", resourceId: "doc-9" },
            ]),
          }), collectingTracer(spans))),
      );

      assert.deepStrictEqual(attributesOf(spans, "qadi.acted"), {
        "qadi.subject_id": "u1",
        "qadi.interpreter": "evaluate",
        "qadi.event": "raised",
        "qadi.scope": "Any",
        "qadi.answer": "Acted",
      });
    }));

  it.effect("a resource-scoped qadi.acted carries the resource it asked about", () =>
    Effect.gen(function* () {
      const spans: Array<Tracer.Span> = [];

      yield* evaluate(P.hasActed("raised"), { resource: { id: "doc-1" } }).pipe(
        Effect.provide(
          Layer.mergeAll(
            testLayer(subjectWith({ id: "u1" })),
            collectingTracer(spans),
          ),
        ),
      );

      assert.deepStrictEqual(attributesOf(spans, "qadi.acted"), {
        "qadi.subject_id": "u1",
        "qadi.interpreter": "evaluate",
        "qadi.event": "raised",
        "qadi.scope": "Resource",
        "qadi.resource_id": "doc-1",
        // Unwired, so three-valued rather than a denial's boolean (ADR-QD-020).
        "qadi.answer": "Unknown",
      });
    }));

  /**
   * The other half of E1.6, and the case that makes annotating *before* the
   * guard cost something: `scoped` is true and there is no id to report, so the
   * key must still be absent. Writing `qadi.resource_id: undefined` would put a
   * field on the span whose value is the word nobody meant — the same failure
   * the decision log avoids by rendering an absent column blank.
   */
  it.effect("a resource-scoped qadi.acted with no resource id reports no resource", () =>
    Effect.gen(function* () {
      const spans: Array<Tracer.Span> = [];

      yield* Effect.result(
        evaluate(P.hasActed("raised"), { resource: { name: "no id" } }).pipe(
          Effect.provide(
            Layer.mergeAll(
              testLayer(subjectWith({ id: "u1" })),
              collectingTracer(spans),
            ),
          ),
        ),
      );

      const span = named(spans, "qadi.acted");
      assert.deepStrictEqual(attributesOf(spans, "qadi.acted"), {
        "qadi.subject_id": "u1",
        "qadi.interpreter": "evaluate",
        "qadi.event": "raised",
        "qadi.scope": "Resource",
      });
      assert.notStrictEqual(span?.status._tag, "Started");
    }));

  // E1.7
  it.effect("qadi.hasRelationship omits a depth the policy did not set", () =>
    Effect.gen(function* () {
      const spans: Array<Tracer.Span> = [];

      yield* evaluate(P.hasRelationship("owner"), { resource: { id: "doc-1" } }).pipe(
        Effect.provide(Layer.mergeAll(testLayer(subjectWith({ id: "u1" }), {
            RelationshipResolver: relationshipResolverFromEdges([
              { subjectId: "u1", relation: "owner", resourceId: "doc-1" },
            ]),
          }), collectingTracer(spans))),
      );

      assert.deepStrictEqual(attributesOf(spans, "qadi.hasRelationship"), {
        "qadi.subject_id": "u1",
        "qadi.interpreter": "evaluate",
        "qadi.relation": "owner",
        "qadi.resource_id": "doc-1",
        "qadi.answer": "Related",
      });
    }));

  it.effect("a depth the policy did set is carried", () =>
    Effect.gen(function* () {
      const spans: Array<Tracer.Span> = [];

      yield* evaluate(P.hasRelationship("owner", { depth: 3 }), {
        resource: { id: "doc-1" },
      }).pipe(
        Effect.provide(
          Layer.mergeAll(
            testLayer(subjectWith({ id: "u1" })),
            collectingTracer(spans),
          ),
        ),
      );

      assert.strictEqual(attributesOf(spans, "qadi.hasRelationship")["qadi.depth"], 3);
    }));

  // E1.8 — a wiring error should still say what it wanted a resource id for.
  it.effect("a missing resource id leaves a span naming the relation", () =>
    Effect.gen(function* () {
      const spans: Array<Tracer.Span> = [];

      yield* Effect.result(
        evaluate(P.hasRelationship("owner"), { resource: { name: "no id" } }).pipe(
          Effect.provide(
            Layer.mergeAll(
              testLayer(subjectWith({ id: "u1" })),
              collectingTracer(spans),
            ),
          ),
        ),
      );

      const span = named(spans, "qadi.hasRelationship");
      assert.deepStrictEqual(attributesOf(spans, "qadi.hasRelationship"), {
        "qadi.subject_id": "u1",
        "qadi.interpreter": "evaluate",
        "qadi.relation": "owner",
      });
      assert.notStrictEqual(span?.status._tag, "Started");
    }));

  // The custom-predicate and signature spans: the other two port-touching leaves
  // whose question, interpreter and answer were never pinned in this package, only
  // in the devtools model that reads them back (BEH-QD-227).
  it.effect("qadi.hasCustom names the predicate, the subject and the interpreter, and records the answer", () =>
    Effect.gen(function* () {
      const spans: Array<Tracer.Span> = [];
      const registry = customPredicateFromRecord({ isOwner: () => Effect.succeed(true) });

      yield* evaluate(P.hasCustom("isOwner")).pipe(
        Effect.provide(
          Layer.mergeAll(
            testLayer(subjectWith({ id: "u1" }), { CustomPredicate: registry }),
            collectingTracer(spans),
          ),
        ),
      );

      assert.deepStrictEqual(attributesOf(spans, "qadi.hasCustom"), {
        "qadi.custom_predicate": "isOwner",
        "qadi.subject_id": "u1",
        "qadi.interpreter": "evaluate",
        "qadi.answer": true,
      });
    }));

  it.effect("a resource-scoped qadi.hasSignature carries the signer role and the resource it asked about", () =>
    Effect.gen(function* () {
      const spans: Array<Tracer.Span> = [];

      yield* evaluate(P.hasSignature("approved", { signerRole: "manager" }), {
        resource: { id: "doc-1" },
      }).pipe(
        Effect.provide(
          Layer.mergeAll(
            testLayer(subjectWith({ id: "u1" }), {
              SignatureHistory: signatureHistoryFromSignatures([
                { subjectId: "u1", resourceId: "doc-1", meaning: "approved", signerRole: "manager" },
              ]),
            }),
            collectingTracer(spans),
          ),
        ),
      );

      assert.deepStrictEqual(attributesOf(spans, "qadi.hasSignature"), {
        "qadi.subject_id": "u1",
        "qadi.meaning": "approved",
        "qadi.scope": "Resource",
        "qadi.signer_role": "manager",
        "qadi.resource_id": "doc-1",
        "qadi.interpreter": "evaluate",
        "qadi.matched": true,
      });
    }));

  it.effect("a resource-scoped qadi.hasSignature with no resource id still names what it asked", () =>
    Effect.gen(function* () {
      const spans: Array<Tracer.Span> = [];

      const r = yield* Effect.result(
        evaluate(P.hasSignature("approved"), { resource: { name: "no id" } }).pipe(
          Effect.provide(Layer.mergeAll(testLayer(subjectWith({ id: "u1" })), collectingTracer(spans))),
        ),
      );

      assert.strictEqual(r._tag, "Failure");
      if (r._tag !== "Failure") return;
      assert.strictEqual(r.failure._tag, "MissingResourceId");
      // The question is on the span, and no resource id is invented for it.
      assert.deepStrictEqual(attributesOf(spans, "qadi.hasSignature"), {
        "qadi.subject_id": "u1",
        "qadi.meaning": "approved",
        "qadi.scope": "Resource",
        "qadi.interpreter": "evaluate",
      });
    }));

  it.effect("an Any-scoped qadi.hasSignature names no resource and no signer role it was not asked about", () =>
    Effect.gen(function* () {
      const spans: Array<Tracer.Span> = [];

      yield* evaluate(P.hasSignature("approved", { scope: "Any" }), {
        resource: { id: "doc-1" },
      }).pipe(
        Effect.provide(
          Layer.mergeAll(
            testLayer(subjectWith({ id: "u1" }), {
              SignatureHistory: signatureHistoryFromSignatures([
                { subjectId: "u1", meaning: "approved", signerRole: "anyone" },
              ]),
            }),
            collectingTracer(spans),
          ),
        ),
      );

      // Matched although the signature carries a role the policy never named:
      // an unspecified signer role accepts any.
      assert.deepStrictEqual(attributesOf(spans, "qadi.hasSignature"), {
        "qadi.subject_id": "u1",
        "qadi.meaning": "approved",
        "qadi.scope": "Any",
        "qadi.interpreter": "evaluate",
        "qadi.matched": true,
      });
    }));

  it.effect("a signature with the right meaning and the wrong signer role does not match", () =>
    Effect.gen(function* () {
      const d = yield* evaluate(P.hasSignature("approved", { signerRole: "manager" }), {
        resource: { id: "doc-1" },
      }).pipe(
        Effect.provide(
          testLayer(subjectWith({ id: "u1" }), {
            SignatureHistory: signatureHistoryFromSignatures([
              { subjectId: "u1", resourceId: "doc-1", meaning: "approved", signerRole: "intern" },
            ]),
          }),
        ),
      );

      assert.isFalse(isAllowed(d));
    }));

  /**
   * E1.9 — the one that would be a defect rather than a shortfall.
   *
   * `hasActed` and `hasRelationship` answer with closed enums; an attribute
   * resolves to arbitrary data. A span attribute reaches whatever backend is
   * wired, so the value must not appear in one — asserted against **every**
   * span the evaluation emitted, not only the attribute's own, because the
   * question is where the value could leak rather than where it was meant to.
   */
  it.effect("a resolved attribute's value never reaches any span", () =>
    Effect.gen(function* () {
      const spans: Array<Tracer.Span> = [];
      const secret = "sentinel-8f21-do-not-disclose";

      yield* evaluate(P.hasAttribute("clearance", M.eq(M.literal(secret)))).pipe(
        Effect.provide(Layer.mergeAll(testLayer(subjectWith({ id: "u1" }), {
            AttributeResolver: resolverOf({ clearance: secret }),
          }), collectingTracer(spans))),
      );

      const rendered = spans
        .flatMap((span) => [...span.attributes.values()])
        .map((value) => String(value))
        .join(" ");
      assert.notInclude(rendered, secret);
    }));

  it.effect("a failed evaluation still ends its span", () =>
    Effect.gen(function* () {
      const spans: Array<Tracer.Span> = [];

      // A missing resource.id is an error, not a denial — INV-QD-006. The span
      // must close regardless, or a failing dependency would leave traces open.
      yield* Effect.result(
        evaluate(P.hasRelationship("owner"), { resource: { name: "no id" } }).pipe(
          Effect.provide(Layer.mergeAll(testLayer(subjectWith({})), collectingTracer(spans))),
        ),
      );

      const span = named(spans, evaluateSpan.name);
      assert.isDefined(span);
      if (span === undefined) return;
      assert.notStrictEqual(span.status._tag, "Started");
    }));
});

describe("qadi_decisions_total / qadi_denials_by_policy_tag_total", () => {
  it.effect("tags an allow and a deny under separate outcome series", () =>
    Effect.gen(function* () {
      // Two allows, one deny — deliberately asymmetric. Equal counts (one of
      // each) would still read as "correct" even if `evaluate` attributed
      // outcomes to the wrong series entirely, as long as it did so
      // consistently; only different counts prove which series is which.
      const { allow, deny } = yield* isolatedMetrics(
        Effect.gen(function* () {
          yield* evaluate(P.hasRole("editor")).pipe(
            Effect.provide(testLayer(subjectWith({ id: "u1", roles: ["editor"] }))),
          );
          yield* evaluate(P.hasRole("editor")).pipe(
            Effect.provide(testLayer(subjectWith({ id: "u1", roles: ["editor"] }))),
          );
          yield* evaluate(P.hasPermission(write)).pipe(
            Effect.provide(testLayer(subjectWith({ id: "u2" }))),
          );
          return {
            allow: yield* Metric.value(decisionsTotal.Allow),
            deny: yield* Metric.value(decisionsTotal.Deny),
          };
        }),
      );

      assert.strictEqual(allow.count, 2);
      assert.strictEqual(deny.count, 1);
    }));

  it.effect("does not count a failed evaluation as either outcome", () =>
    Effect.gen(function* () {
      // A missing resource.id is an error, not a decision (INV-QD-006) — it
      // must not inflate either series.
      const { allow, deny } = yield* isolatedMetrics(
        Effect.gen(function* () {
          const failed = yield* Effect.result(
            evaluate(P.hasRelationship("owner"), { resource: { name: "no id" } }).pipe(
              Effect.provide(testLayer(subjectWith({}))),
            ),
          );
          assert.isTrue(failed._tag === "Failure");
          return {
            allow: yield* Metric.value(decisionsTotal.Allow),
            deny: yield* Metric.value(decisionsTotal.Deny),
          };
        }),
      );

      assert.strictEqual(allow.count, 0);
      assert.strictEqual(deny.count, 0);
    }));

  it.effect("records the top-level policy's tag in the frequency", () =>
    Effect.gen(function* () {
      // The top-level policy `evaluate` was asked to decide, not whichever
      // node deep in its tree actually produced the denial, and not the
      // free-text reason either: `evaluateActed`/`evaluateHasRelationship`
      // both build theirs from caller-supplied identifiers, which would make
      // a frequency keyed on the raw sentence grow one entry per distinct
      // (subject, resource) pair ever denied — see the doc comment on
      // `denialsByPolicyTagTotal` in `EvaluationMetrics.ts`.
      const denials = yield* isolatedMetrics(
        evaluate(P.hasPermission(write))
          .pipe(Effect.provide(testLayer(subjectWith({ id: "u2" }))))
          .pipe(Effect.flatMap(() => Metric.value(denialsByPolicyTagTotal))),
      );

      assert.strictEqual(denials.occurrences.get("HasPermission"), 1);
    }));

  it.effect("an allow adds nothing to the denial frequency", () =>
    Effect.gen(function* () {
      const denials = yield* isolatedMetrics(
        evaluate(P.hasRole("editor"))
          .pipe(Effect.provide(testLayer(subjectWith({ id: "u1", roles: ["editor"] }))))
          .pipe(Effect.flatMap(() => Metric.value(denialsByPolicyTagTotal))),
      );

      assert.deepStrictEqual(
        [...denials.occurrences.values()].filter((n) => n !== 0),
        [],
      );
    }));
});

describe("qadi_evaluation_duration_millis", () => {
  it.effect("records one observation per evaluate call, allow or deny alike", () =>
    Effect.gen(function* () {
      const duration = yield* isolatedMetrics(
        Effect.gen(function* () {
          yield* evaluate(P.hasRole("editor")).pipe(
            Effect.provide(testLayer(subjectWith({ id: "u1", roles: ["editor"] }))),
          );
          yield* evaluate(P.hasPermission(write)).pipe(
            Effect.provide(testLayer(subjectWith({ id: "u2" }))),
          );
          return yield* Metric.value(evaluationDurationMillis);
        }),
      );

      assert.strictEqual(duration.count, 2, "one allow and one deny both contribute a sample");
    }));

  it.effect("does not record a sample for a failed evaluation", () =>
    Effect.gen(function* () {
      const duration = yield* isolatedMetrics(
        Effect.gen(function* () {
          yield* Effect.result(
            evaluate(P.hasRelationship("owner"), { resource: { name: "no id" } }).pipe(
              Effect.provide(testLayer(subjectWith({}))),
            ),
          );
          return yield* Metric.value(evaluationDurationMillis);
        }),
      );

      assert.strictEqual(duration.count, 0);
    }));
});

describe("qadi.evaluate Debug log on denial", () => {
  it.effect("logs the policy tag, subject and reason", () =>
    Effect.gen(function* () {
      const { lines: logs, layer: logger } = collectingLogger();

      yield* evaluate(P.hasPermission(write)).pipe(
        Effect.provide(testLayer(subjectWith({ id: "u2" }))),
        Effect.provideService(References.MinimumLogLevel, "Debug"),
        Effect.provide(logger),
      );

      assert.strictEqual(logs.length, 1);
      // `Effect.log*` is variadic (`...message`), so a single-argument call
      // still arrives as a one-element array.
      assert.deepStrictEqual(logs[0]?.message, ["qadi: policy denied"]);
      assert.deepStrictEqual(
        logs[0]?.annotations,
        logAnnotations(denialEvent, {
          policyTag: "HasPermission",
          subjectId: "u2",
          reason: "subject lacks permission 'doc:write'",
        }),
      );
    }));

  it.effect("an allow logs nothing", () =>
    Effect.gen(function* () {
      const { lines: logs, layer: logger } = collectingLogger();

      yield* evaluate(P.hasRole("editor")).pipe(
        Effect.provide(testLayer(subjectWith({ id: "u1", roles: ["editor"] }))),
        Effect.provideService(References.MinimumLogLevel, "Debug"),
        Effect.provide(logger),
      );

      assert.strictEqual(logs.length, 0);
    }));
});

describe("concurrent evaluation", () => {
  // ADR-QD-026: turning concurrency on changes which lookups happen and how long
  // they take. It must not change the decision or the trace.
  const label = (level: number, ...compartments: ReadonlyArray<string>) => ({
    level,
    compartments,
  });

  const subject = subjectWith({
    id: "u-1",
    roles: ["editor"],
    permissions: ["doc:read"],
    attributes: { seniority: 5, clearance: label(2, "CRYPTO") },
  });

  const resource = { id: "doc-1", ownerId: "u-1", tenantId: "t-1", label: label(1) };

  /** Counts every attribute and relationship lookup an evaluation performs. */
  const counting = (calls: Array<string>) => ({
    AttributeResolver: Layer.succeed(AttributeResolver, {
      resolve: (_id: string, attribute: string) =>
        Effect.sync(() => {
          calls.push(`attr:${attribute}`);
          return attribute === "riskScore" ? 10 : undefined;
        }),
    }),
    RelationshipResolver: Layer.succeed(RelationshipResolver, {
      check: (request: { readonly relation: string }) =>
        Effect.sync(() => {
          calls.push(`rel:${request.relation}`);
          return request.relation === "owner" ? "Related" : "Unrelated";
        }),
    }),
  });

  const run = (policy: P.Policy, concurrency: number | "unbounded" | undefined) =>
    Effect.gen(function* () {
      const calls: Array<string> = [];
      const decision = yield* evaluate(policy, {
        resource,
        action: "read",
        ...(concurrency === undefined ? {} : { concurrency }),
      }).pipe(Effect.provide(testLayer(subject, counting(calls))));
      return { decision, calls };
    });

  it.effect("the decision and the whole trace are identical either way", () =>
    Effect.gen(function* () {
      // A tree with a denying branch mid-way, so short-circuiting is observable:
      // sequential stops at `hasRole("legal")`, concurrent evaluates past it and
      // must then discard what it learned.
      const policy = P.allOf([
        P.hasPermission(permission("doc", "read")),
        P.hasRole("legal"),
        P.hasRelationship("owner"),
        P.hasAttribute("riskScore", M.gte(1)),
      ]);

      const sequential = yield* run(policy, undefined);
      const concurrent = yield* run(policy, "unbounded");

      assert.isFalse(isAllowed(sequential.decision));
      assert.isFalse(isAllowed(concurrent.decision));
      // Deep equality over the trace, which includes `children` — the shape a
      // reviewer reads and the thing a naive implementation would change.
      assert.deepStrictEqual(concurrent.decision.trace, sequential.decision.trace);
      assert.strictEqual(concurrent.decision.trace.children.length, 2);
    }));

  it.effect("concurrency performs MORE lookups, or it is doing nothing", () =>
    Effect.gen(function* () {
      // The equality test above would pass if `concurrency` were ignored
      // entirely. This is the half that proves it is not.
      const policy = P.allOf([
        P.hasRole("legal"),
        P.hasRelationship("owner"),
        P.hasAttribute("riskScore", M.gte(1)),
      ]);

      const sequential = yield* run(policy, undefined);
      const concurrent = yield* run(policy, "unbounded");

      // `hasRole` denies from the subject in hand, so sequential asks nothing.
      assert.deepStrictEqual(sequential.calls, []);
      assert.deepStrictEqual(concurrent.calls.toSorted(), ["attr:riskScore", "rel:owner"]);
      assert.deepStrictEqual(concurrent.decision.trace, sequential.decision.trace);
    }));

  it.effect("AnyOf: concurrency performs MORE lookups, or it is doing nothing", () =>
    Effect.gen(function* () {
      // Mirrors the AllOf test above, but AnyOf short-circuits on the first
      // ALLOWING child rather than the first denying one: `hasRole` allows
      // from the subject already in hand, so sequential evaluation never asks
      // the relationship/attribute resolvers at all. Concurrency evaluates
      // every child before folding — under `First` the fold still settles on
      // the same winning child and trace (`beginAnyOf`/`stepAnyOf`'s own
      // header comment), so only `calls` should differ, not the decision.
      const policy = P.anyOf([
        P.hasRole("editor"),
        P.hasRelationship("owner"),
        P.hasAttribute("riskScore", M.gte(1)),
      ]);

      const sequential = yield* run(policy, undefined);
      const concurrent = yield* run(policy, "unbounded");

      assert.isTrue(isAllowed(sequential.decision));
      assert.isTrue(isAllowed(concurrent.decision));
      assert.deepStrictEqual(sequential.calls, []);
      assert.deepStrictEqual(concurrent.calls.toSorted(), ["attr:riskScore", "rel:owner"]);
      assert.deepStrictEqual(concurrent.decision.trace, sequential.decision.trace);
    }));

  it.effect("Rules: concurrency performs MORE lookups, or it is doing nothing", () =>
    Effect.gen(function* () {
      // Same shape again for `Rules` under the default `FirstApplicable`
      // combining: the walk stops at the first rule whose condition applies
      // at all, so a `hasRole` row the subject already satisfies means
      // sequential evaluation never reaches the later rows' resolvers.
      const policy = P.rules([
        P.permitWhen(P.hasRole("editor")),
        P.permitWhen(P.hasRelationship("owner")),
        P.permitWhen(P.hasAttribute("riskScore", M.gte(1))),
      ]);

      const sequential = yield* run(policy, undefined);
      const concurrent = yield* run(policy, "unbounded");

      assert.isTrue(isAllowed(sequential.decision));
      assert.isTrue(isAllowed(concurrent.decision));
      assert.deepStrictEqual(sequential.calls, []);
      assert.deepStrictEqual(concurrent.calls.toSorted(), ["attr:riskScore", "rel:owner"]);
      assert.deepStrictEqual(concurrent.decision.trace, sequential.decision.trace);
    }));

  it.effect("an allowing anyOf under First keeps the first branch's fields", () =>
    Effect.gen(function* () {
      // The interaction the roadmap named: under `First` the order of allowing
      // children decides the field set, so concurrency must fold by declaration
      // order rather than by which fiber finished first.
      const policy = P.anyOf([
        P.hasRelationship("owner", { fields: ["id", "title"] }),
        P.hasPermission(permission("doc", "read"), { fields: ["id", "title", "body"] }),
      ]);

      const sequential = yield* run(policy, undefined);
      const concurrent = yield* run(policy, "unbounded");

      assert.strictEqual(sequential.decision._tag, "Allow");
      assert.strictEqual(concurrent.decision._tag, "Allow");
      if (sequential.decision._tag !== "Allow" || concurrent.decision._tag !== "Allow") return;
      assert.deepStrictEqual(sequential.decision.visibleFields, ["id", "title"]);
      assert.deepStrictEqual(concurrent.decision.visibleFields, ["id", "title"]);
      assert.deepStrictEqual(concurrent.decision.trace, sequential.decision.trace);
    }));

  it.effect("the deciding rule is selected by index, not by arrival", () =>
    Effect.gen(function* () {
      // E3's constraint. Under DenyOverrides the verdict is order-independent but
      // the DECIDING ROW is not, and it supplies the field set and obligations.
      const audited = obligation("audit.log");
      const policy = P.rules(
        [
          P.permitWhen(P.hasRelationship("owner")),
          P.permitWhen(P.obliged(audited, P.hasRole("editor"))),
          P.denyWhen(P.hasRole("suspended")),
        ],
        { combining: "DenyOverrides" },
      );

      const sequential = yield* run(policy, undefined);
      const concurrent = yield* run(policy, "unbounded");

      assert.isTrue(isAllowed(sequential.decision));
      assert.strictEqual(sequential.decision.trace.reason, "rules[0] permitted");
      assert.strictEqual(concurrent.decision.trace.reason, "rules[0] permitted");
      // Row 0 carries no duty; row 1 does. Selecting by arrival could pick row 1
      // and the decision would owe an obligation the sequential run does not.
      assert.strictEqual(concurrent.decision._tag, "Allow");
      if (concurrent.decision._tag !== "Allow") return;
      assert.deepStrictEqual(concurrent.decision.obligations, []);
      assert.deepStrictEqual(concurrent.decision.trace, sequential.decision.trace);
    }));

  it.effect("a nested tree agrees at every depth", () =>
    Effect.gen(function* () {
      const policy = P.allOf([
        P.anyOf([P.hasRole("nobody"), P.hasRelationship("owner")]),
        P.anyOf(
          [P.hasAttribute("riskScore", M.gte(1)), P.hasPermission(permission("doc", "read"))],
          { fieldStrategy: "Union" },
        ),
        P.not(P.hasRole("suspended")),
      ]);

      const sequential = yield* run(policy, undefined);
      const concurrent = yield* run(policy, 2);

      assert.isTrue(isAllowed(sequential.decision));
      assert.deepStrictEqual(concurrent.decision.trace, sequential.decision.trace);
    }));

  it.effect("BEH-QD-134: a failure before any decisive child still fails, matching sequential", () =>
    Effect.gen(function* () {
      // INV-QD-006 under concurrency: a resolver failure is an error, and it must
      // not be swallowed into a denial just because a sibling denies later. Here
      // nothing decides before index 1 — `hasRole("editor")` allows, which is
      // not decisive for `AllOf` — so a sequential walk reaches the failing
      // resolver too, and concurrent evaluation must fail with the same error.
      const policy = P.allOf([P.hasRole("editor"), P.hasAttribute("boom", M.gte(1))]);

      const failing = scriptedPort(attributeResolverPort, () => PortReply.fail("down")).layer;

      const sequential = yield* Effect.result(
        evaluate(policy, { resource }).pipe(Effect.provide(testLayer(subject, { AttributeResolver: failing }))),
      );
      const concurrent = yield* Effect.result(
        evaluate(policy, { resource, concurrency: "unbounded" }).pipe(
          Effect.provide(testLayer(subject, { AttributeResolver: failing })),
        ),
      );

      assert.strictEqual(sequential._tag, "Failure");
      assert.strictEqual(concurrent._tag, "Failure");
      if (sequential._tag !== "Failure" || concurrent._tag !== "Failure") return;
      assert.deepStrictEqual(concurrent.failure, sequential.failure);
    }));

  it.effect(
    "BEH-QD-134: a failure past the decisive index is discarded, matching sequential (CCR-QD-152)",
    () =>
      Effect.gen(function* () {
        // The gap this fix closed: `hasRole("legal")` denies at index 0, which
        // IS decisive for `AllOf`, so a sequential walk never reaches index 1's
        // resolver at all. `Effect.forEach`'s fail-fast default previously let
        // index 1's failure abort the whole concurrent dispatch regardless of
        // that, surfacing a `Failure` where sequential evaluation reaches a
        // `Deny` — the exact non-determinism this ticket fixed. Now both agree.
        const policy = P.allOf([P.hasRole("legal"), P.hasAttribute("boom", M.gte(1))]);

        const failing = scriptedPort(attributeResolverPort, () => PortReply.fail("down")).layer;

        const sequential = yield* Effect.result(
          evaluate(policy, { resource }).pipe(
            Effect.provide(testLayer(subject, { AttributeResolver: failing })),
          ),
        );
        const concurrent = yield* Effect.result(
          evaluate(policy, { resource, concurrency: "unbounded" }).pipe(
            Effect.provide(testLayer(subject, { AttributeResolver: failing })),
          ),
        );

        assert.strictEqual(sequential._tag, "Success");
        assert.strictEqual(concurrent._tag, "Success");
        if (sequential._tag !== "Success" || concurrent._tag !== "Success") return;
        assert.strictEqual(sequential.success._tag, "Deny");
        assert.deepStrictEqual(concurrent.success.trace, sequential.success.trace);
      }),
  );

  it.effect("AnyOf: a failure before any decisive child still fails, matching sequential", () =>
    Effect.gen(function* () {
      // `AnyOf`'s mirror of the `AllOf` case above. `hasRole("suspended")`
      // denies at index 0, which is NOT decisive under `AnyOf`'s default
      // `First` strategy — one denial does not settle it — so a sequential
      // walk still reaches index 1's failing resolver.
      const policy = P.anyOf([P.hasRole("suspended"), P.hasAttribute("boom", M.gte(1))]);

      const failing = scriptedPort(attributeResolverPort, () => PortReply.fail("down")).layer;

      const sequential = yield* Effect.result(
        evaluate(policy, { resource }).pipe(Effect.provide(testLayer(subject, { AttributeResolver: failing }))),
      );
      const concurrent = yield* Effect.result(
        evaluate(policy, { resource, concurrency: "unbounded" }).pipe(
          Effect.provide(testLayer(subject, { AttributeResolver: failing })),
        ),
      );

      assert.strictEqual(sequential._tag, "Failure");
      assert.strictEqual(concurrent._tag, "Failure");
      if (sequential._tag !== "Failure" || concurrent._tag !== "Failure") return;
      assert.deepStrictEqual(concurrent.failure, sequential.failure);
    }));

  it.effect(
    "AnyOf: a failure past the decisive allowing index is discarded, matching sequential",
    () =>
      Effect.gen(function* () {
        // `hasRole("editor")` allows at index 0, which IS decisive under
        // `AnyOf`'s default `First` strategy, so a sequential walk never
        // reaches index 1's resolver. Concurrent evaluation must agree
        // (CCR-QD-152).
        const policy = P.anyOf([P.hasRole("editor"), P.hasAttribute("boom", M.gte(1))]);

        const failing = scriptedPort(attributeResolverPort, () => PortReply.fail("down")).layer;

        const sequential = yield* Effect.result(
          evaluate(policy, { resource }).pipe(
            Effect.provide(testLayer(subject, { AttributeResolver: failing })),
          ),
        );
        const concurrent = yield* Effect.result(
          evaluate(policy, { resource, concurrency: "unbounded" }).pipe(
            Effect.provide(testLayer(subject, { AttributeResolver: failing })),
          ),
        );

        assert.strictEqual(sequential._tag, "Success");
        assert.strictEqual(concurrent._tag, "Success");
        if (sequential._tag !== "Success" || concurrent._tag !== "Success") return;
        assert.strictEqual(sequential.success._tag, "Allow");
        assert.deepStrictEqual(concurrent.success.trace, sequential.success.trace);
      }),
  );

  it.effect("PROPERTY: both paths agree on every generated tree", () =>
    Effect.gen(function* () {
      // The same shape of evidence INV-QD-018 needed for predicates: two ways of
      // producing one answer, compared rather than argued about. Here the two are
      // not two interpreters but two schedules over one interpreter, so agreement
      // is a claim about the fold rather than about the semantics.
      const leaf: FastCheck.Arbitrary<P.Policy> = FastCheck.oneof(
        FastCheck.constantFrom("editor", "legal", "suspended").map((r) => P.hasRole(r)),
        FastCheck.constant(P.hasPermission(permission("doc", "read"))),
        FastCheck.constant(P.hasPermission(permission("doc", "delete"))),
        FastCheck.constantFrom("owner", "viewer").map((r) => P.hasRelationship(r)),
        FastCheck.constantFrom("riskScore", "seniority", "absent").map((a) =>
          P.hasAttribute(a, M.gte(1)),
        ),
        FastCheck.constant(P.hasResourceAttribute("ownerId", M.eq(M.subjectId()))),
      );

      const strategies = FastCheck.constantFrom(
        "First" as const,
        "Union" as const,
        "Intersection" as const,
      );

      const tree: FastCheck.Arbitrary<P.Policy> = FastCheck.letrec<{ node: P.Policy }>((tie) => ({
        node: FastCheck.oneof(
          { maxDepth: 3, withCrossShrink: true },
          leaf,
          FastCheck.tuple(
            FastCheck.array(tie("node"), { maxLength: 3 }),
            strategies,
          ).map(([ps, fieldStrategy]) => P.allOf(ps, { fieldStrategy })),
          FastCheck.tuple(
            FastCheck.array(tie("node"), { maxLength: 3 }),
            strategies,
          ).map(([ps, fieldStrategy]) => P.anyOf(ps, { fieldStrategy })),
          tie("node").map(P.not),
          FastCheck.tuple(
            FastCheck.array(
              FastCheck.tuple(tie("node"), FastCheck.boolean()).map(([c, permits]) =>
                permits ? P.permitWhen(c) : P.denyWhen(c),
              ),
              { maxLength: 3 },
            ),
            FastCheck.constantFrom(
              "FirstApplicable" as const,
              "DenyOverrides" as const,
              "PermitOverrides" as const,
            ),
          ).map(([rs, combining]) => P.rules(rs, { combining })),
        ),
      })).node;

      let composites = 0;
      for (const policy of FastCheck.sample(tree, { numRuns: 150, seed: 1026 })) {
        const sequential = yield* run(policy, undefined);
        const concurrent = yield* run(policy, "unbounded");
        const bounded = yield* run(policy, 2);

        assert.deepStrictEqual(
          concurrent.decision.trace,
          sequential.decision.trace,
          `unbounded disagreed on ${JSON.stringify(policy)}`,
        );
        assert.deepStrictEqual(
          bounded.decision.trace,
          sequential.decision.trace,
          `bounded disagreed on ${JSON.stringify(policy)}`,
        );
        if (concurrent.calls.length > sequential.calls.length) composites += 1;
      }

      // Vacuity guard, the lesson INV-QD-018 cost: if no generated tree ever had
      // a branch the sequential path skipped, every assertion above would hold
      // for a `concurrency` option that did nothing at all. Threshold `10` is
      // set below the measured count under seed 1026, numRuns 150 (see the
      // `FastCheck.sample` call above) — recorded here (JH-06) so changing
      // either number, or the generator's shape, is a visible prompt to
      // re-measure rather than a silently stale margin.
      assert.isAbove(composites, 10);
    }));

  it.effect(
    "PROPERTY: sequential and concurrent agree on decision or failure, by declaration order (CCR-QD-152)",
    () =>
      Effect.gen(function* () {
        // The property `INV-QD-020`'s original property test could not state:
        // every leaf below is a fixed allow, a fixed deny, or a *distinctly
        // tagged* failure, so the assertion can check not just that both
        // schedules land on the same kind of outcome but — when it is a
        // failure — that it is the SAME failure, i.e. the same declaration-order
        // index decided it under both schedules. `Effect.forEach`'s fail-fast
        // default let a later-indexed child's failure pre-empt an
        // earlier-indexed child's already-decisive verdict; this is the fault
        // injection the hand-picked tests above could not generalize on their
        // own.
        const leaf: FastCheck.Arbitrary<P.Policy> = FastCheck.oneof(
          FastCheck.constant(P.hasRole("editor")), // subject has it: always allows
          FastCheck.constant(P.hasRole("suspended")), // subject lacks it: always denies
          FastCheck.integer({ min: 0, max: 9 }).map((id) =>
            // Distinctly tagged so a comparison of `r.failure.attribute` proves
            // WHICH node's failure won, not merely that some failure did.
            P.hasAttribute(`fail-${id}`, M.gte(1)),
          ),
        );

        const tree: FastCheck.Arbitrary<P.Policy> = FastCheck.letrec<{ node: P.Policy }>(
          (tie) => ({
            node: FastCheck.oneof(
              { maxDepth: 3, withCrossShrink: true },
              leaf,
              FastCheck.array(tie("node"), { minLength: 1, maxLength: 3 }).map((ps) =>
                P.allOf(ps),
              ),
              FastCheck.array(tie("node"), { minLength: 1, maxLength: 3 }).map((ps) =>
                P.anyOf(ps),
              ),
              tie("node").map(P.not),
              FastCheck.tuple(
                FastCheck.array(
                  FastCheck.tuple(tie("node"), FastCheck.boolean()).map(([c, permits]) =>
                    permits ? P.permitWhen(c) : P.denyWhen(c),
                  ),
                  { minLength: 1, maxLength: 3 },
                ),
                FastCheck.constantFrom(
                  "FirstApplicable" as const,
                  "DenyOverrides" as const,
                  "PermitOverrides" as const,
                ),
              ).map(([rs, combining]) => P.rules(rs, { combining })),
            ),
          }),
        ).node;

        // Fails every `fail-*` attribute lookup, distinguishably by name; never
        // touches `hasRole`, which reads the subject directly and never calls
        // this resolver at all.
        const faultyAttributes = scriptedPort(attributeResolverPort, (_id, attribute) =>
          attribute.startsWith("fail-") ? PortReply.fail("boom") : undefined,
        ).layer;

        const runWith = (policy: P.Policy, concurrency: number | "unbounded" | undefined) =>
          Effect.result(
            evaluate(policy, {
              resource,
              ...(concurrency === undefined ? {} : { concurrency }),
            }).pipe(Effect.provide(testLayer(subject, { AttributeResolver: faultyAttributes }))),
          );

        let sawFailure = false;
        for (const policy of FastCheck.sample(tree, { numRuns: 150, seed: 2026 })) {
          const sequential = yield* runWith(policy, undefined);
          const concurrent = yield* runWith(policy, "unbounded");
          const bounded = yield* runWith(policy, 2);

          assert.strictEqual(
            concurrent._tag,
            sequential._tag,
            `unbounded disagreed on outcome kind for ${JSON.stringify(policy)}`,
          );
          assert.strictEqual(
            bounded._tag,
            sequential._tag,
            `bounded disagreed on outcome kind for ${JSON.stringify(policy)}`,
          );

          if (sequential._tag === "Failure") {
            sawFailure = true;
            if (concurrent._tag === "Failure") {
              assert.deepStrictEqual(
                concurrent.failure,
                sequential.failure,
                `unbounded disagreed on which failure for ${JSON.stringify(policy)}`,
              );
            }
            if (bounded._tag === "Failure") {
              assert.deepStrictEqual(
                bounded.failure,
                sequential.failure,
                `bounded disagreed on which failure for ${JSON.stringify(policy)}`,
              );
            }
          } else if (concurrent._tag === "Success" && bounded._tag === "Success") {
            assert.deepStrictEqual(
              concurrent.success.trace,
              sequential.success.trace,
              `unbounded disagreed on the trace for ${JSON.stringify(policy)}`,
            );
            assert.deepStrictEqual(
              bounded.success.trace,
              sequential.success.trace,
              `bounded disagreed on the trace for ${JSON.stringify(policy)}`,
            );
          }
        }

        // Vacuity guard, the lesson INV-QD-018 cost, applied to this property's
        // own new axis: without at least one generated tree that actually
        // failed, every assertion above concerning failures would hold
        // vacuously.
        assert.isTrue(sawFailure);
      }),
  );
});

/**
 * The five bare `yield*` calls into `AttributeResolver`, `DecisionHistory`,
 * `RelationshipResolver`, `CustomPredicate` and `SignatureHistory` had no
 * `catchCause` wrapper: a port that *dies* — throws out of its own Effect
 * construction, or `Effect.die`s deliberately — passed the defect straight
 * through `Effect.retry`, which only ever inspects the typed error channel,
 * and reached `@qadi/http` as a bare 500 rather than the taxonomy's 502
 * (issue #100). Each test below proves the fix at one call site: a dying
 * port surfaces as the port's own typed `EvaluationError`, indistinguishable
 * in shape from a well-behaved `Effect.fail`, never as an unrecoverable
 * defect — and the last test proves `Effect.retry` can actually see and
 * retry it.
 */
describe("port defects become typed errors", () => {
  it.effect("a dying AttributeResolver surfaces as AttributeResolveError", () =>
    Effect.gen(function* () {
      const dying = scriptedPort(attributeResolverPort, () => PortReply.die(new Error("boom"))).layer;

      const r = yield* Effect.result(
        evaluate(P.hasAttribute("x", M.exists())).pipe(
          Effect.provide(testLayer(subjectWith({}), { AttributeResolver: dying })),
        ),
      );

      assert.strictEqual(r._tag, "Failure");
      if (r._tag !== "Failure") return;
      assert.instanceOf(r.failure, AttributeResolveError);
      if (!(r.failure instanceof AttributeResolveError)) return;
      assert.strictEqual(r.failure.attribute, "x");
    }));

  it.effect("a dying DecisionHistory surfaces as DecisionHistoryUnavailable", () =>
    Effect.gen(function* () {
      const dying = scriptedPort(decisionHistoryPort, () => PortReply.die(new Error("boom"))).layer;

      const r = yield* Effect.result(
        evaluate(P.hasActed("raised"), { resource: { id: "inv-1" } }).pipe(
          Effect.provide(testLayer(subjectWith({}), { DecisionHistory: dying })),
        ),
      );

      assert.strictEqual(r._tag, "Failure");
      if (r._tag !== "Failure") return;
      assert.instanceOf(r.failure, DecisionHistoryUnavailable);
      if (!(r.failure instanceof DecisionHistoryUnavailable)) return;
      assert.strictEqual(r.failure.event, "raised");
    }));

  it.effect("a dying RelationshipResolver surfaces as RelationshipResolveError", () =>
    Effect.gen(function* () {
      const dying = scriptedPort(relationshipResolverPort, () => PortReply.die(new Error("boom"))).layer;

      const r = yield* Effect.result(
        evaluate(P.hasRelationship("owner"), { resource: { id: "doc-1" } }).pipe(
          Effect.provide(testLayer(subjectWith({}), { RelationshipResolver: dying })),
        ),
      );

      assert.strictEqual(r._tag, "Failure");
      if (r._tag !== "Failure") return;
      assert.instanceOf(r.failure, RelationshipResolveError);
      if (!(r.failure instanceof RelationshipResolveError)) return;
      assert.strictEqual(r.failure.relation, "owner");
    }));

  it.effect("a dying CustomPredicate surfaces as CustomPredicateError", () =>
    Effect.gen(function* () {
      const dying = scriptedPort(customPredicatePort, () => PortReply.die(new Error("boom"))).layer;

      const r = yield* Effect.result(
        evaluate(P.hasCustom("isOwner")).pipe(
          Effect.provide(testLayer(subjectWith({}), { CustomPredicate: dying })),
        ),
      );

      assert.strictEqual(r._tag, "Failure");
      if (r._tag !== "Failure") return;
      assert.instanceOf(r.failure, CustomPredicateError);
      if (!(r.failure instanceof CustomPredicateError)) return;
      assert.strictEqual(r.failure.name, "isOwner");
      // The reason renders the defect rather than staying silent about it,
      // matching this tag's other failure mode ("no predicate is registered
      // under this name") — a string a reader can act on, not a fresh shape
      // invented for the defect case.
      assert.match(r.failure.reason, /boom/);
    }));

  it.effect("a CustomPredicate that dies with a value whose toString and message cannot be read surfaces as CustomPredicateError", () =>
    Effect.gen(function* () {
      for (const thrown of [hostile, hostileError]) {
        const dying = scriptedPort(customPredicatePort, () => PortReply.die(thrown)).layer;

        const r = yield* Effect.result(
          evaluate(P.hasCustom("isOwner")).pipe(
            Effect.provide(testLayer(subjectWith({}), { CustomPredicate: dying })),
          ),
        );

        assert.strictEqual(r._tag, "Failure");
        if (r._tag !== "Failure") return;
        assert.instanceOf(r.failure, CustomPredicateError);
        if (!(r.failure instanceof CustomPredicateError)) return;
        assert.strictEqual(r.failure.name, "isOwner");
        assert.strictEqual(r.failure.reason, "a value that could not be described");
      }
    }));

  it.effect("a dying SignatureHistory surfaces as SignatureHistoryUnavailable", () =>
    Effect.gen(function* () {
      const dying = scriptedPort(signatureHistoryPort, () => PortReply.die(new Error("boom"))).layer;

      const r = yield* Effect.result(
        evaluate(P.hasSignature("approved"), { resource: { id: "doc-1" } }).pipe(
          Effect.provide(testLayer(subjectWith({ id: "u1" }), { SignatureHistory: dying })),
        ),
      );

      assert.strictEqual(r._tag, "Failure");
      if (r._tag !== "Failure") return;
      assert.instanceOf(r.failure, SignatureHistoryUnavailable);
      if (!(r.failure instanceof SignatureHistoryUnavailable)) return;
      assert.strictEqual(r.failure.subjectId, "u1");
    }));

  it.effect("a port's own typed failure is not re-wrapped as a second layer", () =>
    Effect.gen(function* () {
      // `catchCause` intercepts every cause, including an already-typed
      // `Fail` — this proves it is not double-wrapping the one case that
      // must reach the caller exactly as the port raised it.
      const original = new AttributeResolveError({ attribute: "x", cause: "down" });
      const failing = Layer.succeed(AttributeResolver, {
        resolve: () => Effect.fail(original),
      });

      const r = yield* Effect.result(
        evaluate(P.hasAttribute("x", M.exists())).pipe(
          Effect.provide(testLayer(subjectWith({}), { AttributeResolver: failing })),
        ),
      );

      assert.strictEqual(r._tag, "Failure");
      if (r._tag !== "Failure") return;
      assert.strictEqual(r.failure, original);
    }));

  it.effect(
    "Effect.retry sees a typed, retryable failure even when the port dies",
    () =>
      Effect.gen(function* () {
        // Before this fix, a dying port's defect passed straight through
        // `Effect.retry` — which only ever inspects the typed error channel
        // — so a caller wrapping `evaluate` in a retry schedule could never
        // recover from an adapter that threw instead of failing. A resolver
        // that dies twice and then succeeds is retried exactly as one that
        // *fails* twice and then succeeds would be (mirrors
        // `PortConformance.test.ts`'s retrying proof, one layer up:
        // `Effect.retry` here wraps `evaluate` itself, not the port layer).
        let attempt = 0;
        const flaky = scriptedPort(attributeResolverPort, () =>
          ++attempt <= 2 ? PortReply.die(new Error("boom")) : PortReply.answer(9),
        );

        const decision = yield* evaluate(P.hasAttribute("x", M.gte(5))).pipe(
          Effect.provide(testLayer(subjectWith({}), { AttributeResolver: flaky.layer })),
          Effect.retry(Schedule.recurs(2)),
        );

        assert.strictEqual(flaky.calls.length, 3);
        assert.isTrue(isAllowed(decision));
      }),
  );

  it.effect(
    "Effect.retry exhausts and still surfaces the typed error, not the defect",
    () =>
      Effect.gen(function* () {
        const alwaysDies = scriptedPort(attributeResolverPort, () => PortReply.die(new Error("boom")));

        const r = yield* Effect.result(
          evaluate(P.hasAttribute("x", M.gte(5))).pipe(
            Effect.provide(testLayer(subjectWith({}), { AttributeResolver: alwaysDies.layer })),
            Effect.retry(Schedule.recurs(2)),
          ),
        );

        // 1 initial call + 2 retries = 3 attempts, matching
        // `attributeResolverRetrying`'s own exhaustion test.
        assert.strictEqual(alwaysDies.calls.length, 3);
        assert.strictEqual(r._tag, "Failure");
        if (r._tag !== "Failure") return;
        assert.instanceOf(r.failure, AttributeResolveError);
      }),
  );
});

describe("nesting depth is a property of the policy (ARCH-02)", () => {
  it.effect("PolicyTooDeep is reported identically for subjects with different roles", () =>
    Effect.gen(function* () {
      // `anyOf([allowing, deep])` used to succeed for the subject the first child
      // allowed (evaluation never descended into `deep`) and fail for the other.
      const policy = P.anyOf([P.hasRole("editor"), chain(P.not, 5, P.hasRole("x"))]);
      const tooDeep = (roles: ReadonlyArray<string>) =>
        Effect.result(evaluate(policy, { maxDepth: 2 })).pipe(
          Effect.provide(testLayer(subjectWith({ roles }))),
        );
      const allowed = yield* tooDeep(["editor"]);
      const denied = yield* tooDeep([]);
      assert.strictEqual(allowed._tag, "Failure");
      assert.deepStrictEqual(allowed, denied);
      if (allowed._tag !== "Failure") return;
      assert.strictEqual(allowed.failure._tag, "PolicyTooDeep");
    }),
  );

  it.effect("a 100k-deep matcher fails with PolicyTooDeep, not a defect (ARCH-02)", () =>
    Effect.gen(function* () {
      // `evaluateMatcher` recurses natively through the matcher; matcher nesting
      // now counts toward `maxDepth`, so the root check refuses it first.
      const policy = P.hasAttribute("x", chain(M.someMatch, 100_000, M.eq(M.literal(1))));
      const exit = yield* Effect.exit(evaluate(policy));
      assert.strictEqual(exit._tag, "Failure");
      if (exit._tag !== "Failure") return;
      assert.isFalse(Cause.hasDies(exit.cause));
      assert.isTrue(Cause.hasFails(exit.cause));
      const failed = yield* Effect.result(evaluate(policy));
      assert.strictEqual(failed._tag === "Failure" ? failed.failure._tag : failed._tag, "PolicyTooDeep");
    }).pipe(Effect.provide(testLayer(subjectWith({ attributes: { x: 1 } })))),
    60_000,
  );

  it.effect("matcher nesting counts toward maxDepth exactly", () =>
    Effect.gen(function* () {
      const policy = P.not(P.hasAttribute("x", M.someMatch(M.someMatch(M.eq(M.literal(1))))));
      // `not` is one level and the matcher adds two.
      assert.strictEqual(P.policyDepth(policy), 3);
      const at = yield* Effect.result(evaluate(policy, { maxDepth: 3 }));
      const below = yield* Effect.result(evaluate(policy, { maxDepth: 2 }));
      assert.strictEqual(at._tag, "Success");
      assert.strictEqual(below._tag, "Failure");
    }).pipe(Effect.provide(testLayer(subjectWith({ attributes: { x: [[1]] } })))),
  );

  const wrappers = [
    ["labeled", (p: P.Policy) => P.labeled("l", p)],
    ["not", P.not],
    ["obliged", (p: P.Policy) => P.obliged(obligation("audit.log"), p)],
  ] as const;

  for (const [name, wrap] of wrappers) {
    it.effect(`a 100k-deep ${name} chain evaluates with maxDepth: Infinity, not a defect`, () =>
      Effect.gen(function* () {
        const n = 100_000;
        const exit = yield* Effect.exit(
          evaluate(chain(wrap, n, P.hasRole("editor")), { maxDepth: Infinity }),
        );
        assert.strictEqual(exit._tag, "Success", `${name} chain did not succeed`);
        if (exit._tag !== "Success") return;
        // Walked iteratively: the trace is as deep as the policy.
        let depth = 0;
        let node = exit.value.trace;
        while (node.children[0] !== undefined) {
          depth += 1;
          node = node.children[0];
        }
        assert.strictEqual(depth, n);
      }).pipe(Effect.provide(testLayer(subjectWith({ roles: ["editor"] })))),
      60_000,
    );
  }
});

/**
 * A ref path reads own keys only: a name the prototype chain supplies is
 * absent, and an own `__proto__` from JSON.parse is a real key. The inherited
 * cases use `neq`, which an inherited function would satisfy (it differs from
 * the id) while an absent value fails closed, so a regressed guard flips them.
 * Pinned before the readers move to `Operand.ts` and kept through it (ADR-QD-166).
 */
describe("a ref path that names an inherited member reads as absent", () => {
  type Row = Readonly<Record<string, unknown>>;
  const cases: ReadonlyArray<readonly [string, P.Policy, Row, boolean]> = [
    [
      "resource('constructor') is inherited",
      P.hasResourceAttribute("id", M.neq(M.resource("constructor"))),
      { id: "r1" },
      false,
    ],
    [
      "resource('a.constructor') is inherited below an own key",
      P.hasResourceAttribute("id", M.neq(M.resource("a.constructor"))),
      { id: "r1", a: {} },
      false,
    ],
    [
      "resource('__proto__.x') reads an own __proto__ key",
      P.hasResourceAttribute("id", M.eq(M.resource("__proto__.x"))),
      JSON.parse('{"id":"r1","__proto__":{"x":"r1"}}'),
      true,
    ],
    [
      "subject('toString') is inherited",
      P.hasResourceAttribute("id", M.neq(M.subject("toString"))),
      { id: "r1" },
      false,
    ],
  ];

  it.effect("ResourceRef and SubjectRef paths read own keys only", () =>
    Effect.gen(function* () {
      for (const [label, policy, resource, allowed] of cases) {
        const decision = yield* evaluate(policy, { resource });
        assert.strictEqual(isAllowed(decision), allowed, label);
      }
    }).pipe(Effect.provide(testLayer(subjectWith({})))));
});
