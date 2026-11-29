import { assert, describe, it } from "@effect/vitest";
import * as Cause from "effect/Cause";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as Layer from "effect/Layer";
import * as Metric from "effect/Metric";
import * as Option from "effect/Option";
import * as Schedule from "effect/Schedule";
import type * as Tracer from "effect/Tracer";
import * as FastCheck from "fast-check";
import { AttributeResolver, attributeResolverPort } from "../src/AttributeResolver.ts";
import type { Decision } from "../src/Decision.ts";
import { isAllowed } from "../src/Decision.ts";
import type { ActedResult } from "../src/DecisionHistory.ts";
import {
  DecisionHistory,
  decisionHistoryFromEvents,
  decisionHistoryPort,
} from "../src/DecisionHistory.ts";
import {
  AttributeResolveError,
  DecisionHistoryUnavailable,
  MissingAction,
  PolicyNotTranslatable,
} from "../src/Errors.ts";
import { evaluate } from "../src/Evaluate.ts";
import { predicatesTranslatedTotal } from "../src/EvaluationMetrics.ts";
import { toPredicateSpan } from "../src/EvaluationSpan.ts";
import * as M from "../src/Matcher.ts";
import { obligation } from "../src/Obligation.ts";
import { permission } from "../src/Permission.ts";
import * as P from "../src/Policy.ts";
import type { Predicate } from "../src/Predicate.ts";
import { evaluatePredicate, toPredicate } from "../src/Predicate.ts";
import {
  attributesOf,
  chain,
  collectingTracer,
  isolatedMetrics,
  OUTSIDE_UNION,
  subjectWith,
  testLayer,
} from "./helpers.ts";
import { scriptedPort } from "../src/PortDoubles.ts";
import { PortReply } from "../src/PortDescription.ts";
import { encodeSpan } from "../src/PortSpanEncode.ts";
import { signatureHistoryFromSignatures } from "../src/SignatureHistory.ts";

const tenant = subjectWith({
  id: "u-1",
  roles: ["editor"],
  permissions: ["doc:read"],
  // `scores` holds and `mixed` carries an element that cannot be compared (`null`): the arrays and the
  // object the INV-QD-018 property reads with the composite matchers.
  attributes: {
    tenantId: "t-1",
    seniority: 4,
    scores: [4, 5],
    mixed: [1, null],
    profile: { level: 4 },
  },
});

/** Resolved rather than held, so translation has to reach the resolver. */
const resolving = Layer.succeed(AttributeResolver, {
  resolve: (_id: string, attribute: string) =>
    Effect.sync(() => (attribute === "riskScore" ? 20 : undefined)),
});

const acted = Layer.succeed(DecisionHistory, {
  hasActed: (query) => Effect.succeed(query.event === "onboarded" ? "Acted" : "NotActed"),
});

const layer = testLayer(tenant, { AttributeResolver: resolving, DecisionHistory: acted });

const translate = (policy: P.Policy, options?: { readonly action?: string }) =>
  toPredicate(policy, options).pipe(Effect.provide(layer));

const failure = (policy: P.Policy) =>
  Effect.map(Effect.result(translate(policy)), (r) =>
    r._tag === "Failure" ? r.failure : undefined,
  );

describe("evaluatePredicate — the reference semantics", () => {
  const row = { tenantId: "t-1", level: 3, tag: "red" };

  it("decides each node kind", () => {
    const cases: ReadonlyArray<readonly [Predicate, boolean]> = [
      [{ _tag: "True" }, true],
      [{ _tag: "False" }, false],
      [{ _tag: "Compare", column: "tenantId", op: "Eq", value: "t-1" }, true],
      [{ _tag: "Compare", column: "tenantId", op: "Neq", value: "t-1" }, false],
      [{ _tag: "Compare", column: "level", op: "Gte", value: 3 }, true],
      [{ _tag: "Compare", column: "level", op: "Lt", value: 3 }, false],
      [{ _tag: "MemberOf", column: "tag", values: ["red", "blue"] }, true],
      [{ _tag: "MemberOf", column: "tag", values: ["blue"] }, false],
      [{ _tag: "Negate", predicate: { _tag: "False" } }, true],
      [{ _tag: "And", predicates: [{ _tag: "True" }, { _tag: "False" }] }, false],
      [{ _tag: "Or", predicates: [{ _tag: "True" }, { _tag: "False" }] }, true],
    ];
    for (const [predicate, expected] of cases) {
      assert.strictEqual(evaluatePredicate(predicate, row), expected, predicate._tag);
    }
  });

  it("an ordered comparison against a non-number is false, as in the matcher", () => {
    // A divergence here is a row the evaluator would have refused, so it must
    // mirror `Gte`/`Lt` exactly rather than coerce.
    const gte: Predicate = { _tag: "Compare", column: "tag", op: "Gte", value: 1 };
    assert.isFalse(evaluatePredicate(gte, row));
    assert.isFalse(evaluatePredicate(gte, {}));
  });

  it("a NUMERIC STRING is not a number, and this is where coercion would hide", () => {
    // The discriminator. `"red" >= 1` is false under coercion too, so the test
    // above cannot tell a faithful comparison from `Number(v) >= Number(w)`.
    // A text column holding "3" can: coercion admits the row, the evaluator
    // refuses it, and a mutation coercing here survived until this existed.
    const gte: Predicate = { _tag: "Compare", column: "level", op: "Gte", value: 3 };
    const lt: Predicate = { _tag: "Compare", column: "level", op: "Lt", value: 9 };
    assert.isFalse(evaluatePredicate(gte, { level: "3" }));
    assert.isFalse(evaluatePredicate(lt, { level: "3" }));
    assert.isFalse(evaluatePredicate(gte, { level: null }));
    assert.isTrue(evaluatePredicate(gte, { level: 3 }));
  });

  it("an absent column is undefined, not an error", () => {
    assert.isFalse(
      evaluatePredicate({ _tag: "Compare", column: "nope", op: "Eq", value: "x" }, row),
    );
    // Denies rather than matching (CCR-QD-112): an absent column is unknown,
    // not "not equal to x". Before the fix this was `isTrue` — the same
    // fail-open H2 found in `evaluateMatcher`'s `Neq`, mirrored here because
    // `evaluatePredicate` is a second interpreter over the same semantics.
    assert.isFalse(
      evaluatePredicate({ _tag: "Compare", column: "nope", op: "Neq", value: "x" }, row),
    );
  });

  it("a Compare against an undefined constant always denies, on either op (CCR-QD-112)", () => {
    assert.isFalse(
      evaluatePredicate({ _tag: "Compare", column: "level", op: "Eq", value: undefined }, row),
    );
    assert.isFalse(
      evaluatePredicate({ _tag: "Compare", column: "level", op: "Neq", value: undefined }, row),
    );
  });

  it("an ordered comparison is false when the target is not a number, even though the row value is", () => {
    // The test above falsifies the first `typeof` guard by giving a non-number
    // row value; this falsifies the second by giving a non-number target while
    // the row value is a genuine number.
    const gte: Predicate = { _tag: "Compare", column: "level", op: "Gte", value: "not-a-number" };
    const lt: Predicate = { _tag: "Compare", column: "level", op: "Lt", value: "not-a-number" };
    assert.isFalse(evaluatePredicate(gte, { level: 5 }));
    assert.isFalse(evaluatePredicate(lt, { level: 5 }));
  });

  it("the target's typeof guard is load-bearing, not redundant with the operator itself", () => {
    // The test above's "not-a-number" target coerces to NaN either way, so
    // `value >= NaN`/`value < NaN` are false regardless of whether the guard
    // ran — a mutant that deletes the guard survives it. A target that
    // coerces to something the raw operator would accept is the case that
    // actually needs the guard: `5 >= ""` is `true` under native `>=`
    // (`""` coerces to `0`), and `5 < "10"` is `true` under native `<`
    // (`"10"` coerces to `10`) — both must still read as `false` here,
    // since neither target is typeof `"number"`.
    const gte: Predicate = { _tag: "Compare", column: "level", op: "Gte", value: "" };
    const lt: Predicate = { _tag: "Compare", column: "level", op: "Lt", value: "10" };
    assert.isFalse(evaluatePredicate(gte, { level: 5 }));
    assert.isFalse(evaluatePredicate(lt, { level: 5 }));
  });
});

describe("the subject side folds to a constant", () => {
  it.effect("a role the subject holds becomes True", () =>
    Effect.gen(function* () {
      assert.deepStrictEqual(yield* translate(P.hasRole("editor")), { _tag: "True" });
      assert.deepStrictEqual(yield* translate(P.hasRole("admin")), { _tag: "False" });
    }));

  it.effect("a permission folds", () =>
    Effect.gen(function* () {
      const held = yield* translate(P.hasPermission(permission("doc", "read")));
      const not = yield* translate(P.hasPermission(permission("doc", "delete")));
      assert.strictEqual(held._tag, "True");
      assert.strictEqual(not._tag, "False");
    }));

  it.effect("an attribute on the subject folds without a lookup", () =>
    Effect.gen(function* () {
      const p = yield* translate(P.hasAttribute("seniority", M.gte(3)));
      assert.strictEqual(p._tag, "True");
    }));

  it.effect("an attribute the resolver answers folds too", () =>
    Effect.gen(function* () {
      // One call per translation, not one per row — which is the whole reason a
      // subject-keyed lookup can fold and a row-keyed one cannot.
      const p = yield* translate(P.hasAttribute("riskScore", M.lt(50)));
      assert.strictEqual(p._tag, "True");
    }));

  it.effect("the action folds, because it is a property of the request", () =>
    Effect.gen(function* () {
      const p = yield* translate(P.hasAction("read"), { action: "read" });
      assert.strictEqual(p._tag, "True");
    }));

  it.effect("a mismatched action folds to False, not to an unconditional True", () =>
    Effect.gen(function* () {
      const p = yield* translate(P.hasAction("write"), { action: "read" });
      assert.strictEqual(p._tag, "False");
    }));

  it.effect("a history question scoped to Any folds", () =>
    Effect.gen(function* () {
      // The scope is what decides this: `Any` asks about the subject.
      const p = yield* translate(P.hasActed("onboarded", { scope: "Any" }));
      assert.strictEqual(p._tag, "True");
      const n = yield* translate(P.hasNotActed("onboarded", { scope: "Any" }));
      assert.strictEqual(n._tag, "False");
    }));

  it.effect("HasNotActed folds to True when the subject truly has not acted", () =>
    Effect.gen(function* () {
      // The test above only ever sees `NotActed` fold to `False`; this is the
      // other side, where the answer actually agrees with what was asked.
      const p = yield* translate(P.hasNotActed("unrelated-event", { scope: "Any" }));
      assert.strictEqual(p._tag, "True");
    }));

  it.effect("HasAttribute's matcher folds against a supplied action rather than failing", () =>
    Effect.gen(function* () {
      const matches = yield* translate(P.hasAttribute("tenantId", M.eq(M.action())), {
        action: "t-1",
      });
      assert.strictEqual(matches._tag, "True");
      const mismatches = yield* translate(P.hasAttribute("tenantId", M.eq(M.action())), {
        action: "t-2",
      });
      assert.strictEqual(mismatches._tag, "False");
    }));
});

describe("the resource side becomes a column", () => {
  it.effect("a literal comparison", () =>
    Effect.gen(function* () {
      assert.deepStrictEqual(
        yield* translate(P.hasResourceAttribute("tenantId", M.eq(M.literal("t-1")))),
        { _tag: "Compare", column: "tenantId", op: "Eq", value: "t-1" },
      );
    }));

  it.effect("a subject attribute on the other side is a constant", () =>
    Effect.gen(function* () {
      // The multi-tenant sentence, and the shape every request for row-level
      // security actually asks for.
      assert.deepStrictEqual(
        yield* translate(P.hasResourceAttribute("tenantId", M.eq(M.subject("tenantId")))),
        { _tag: "Compare", column: "tenantId", op: "Eq", value: "t-1" },
      );
    }));

  it.effect("the subject's own id is a constant", () =>
    Effect.gen(function* () {
      assert.deepStrictEqual(
        yield* translate(P.hasResourceAttribute("ownerId", M.eq(M.subjectId()))),
        { _tag: "Compare", column: "ownerId", op: "Eq", value: "u-1" },
      );
    }));

  it.effect("the action is a constant on the column's other side", () =>
    Effect.gen(function* () {
      // "rows whose stage equals what I am doing" — the action is a property of
      // the request, so it folds to a value even in column position.
      assert.deepStrictEqual(
        yield* translate(P.hasResourceAttribute("stage", M.eq(M.action())), {
          action: "review",
        }),
        { _tag: "Compare", column: "stage", op: "Eq", value: "review" },
      );
    }));

  it.effect("ordered and membership comparisons", () =>
    Effect.gen(function* () {
      assert.deepStrictEqual(yield* translate(P.hasResourceAttribute("level", M.gte(3))), {
        _tag: "Compare",
        column: "level",
        op: "Gte",
        value: 3,
      });
      assert.deepStrictEqual(
        yield* translate(P.hasResourceAttribute("tag", M.inArray(["red", "blue"]))),
        { _tag: "MemberOf", column: "tag", values: ["red", "blue"] },
      );
    }));
});

describe("untranslatable fails loudly and never widens", () => {
  const reasonFor = (policy: P.Policy) =>
    Effect.map(failure(policy), (f) => {
      assert.strictEqual(f?._tag, "PolicyNotTranslatable");
      return f?._tag === "PolicyNotTranslatable" ? f : undefined;
    });

  it.effect("a relationship cannot fold", () =>
    Effect.gen(function* () {
      // Keyed by the row's id, so folding it would cost one lookup per row —
      // exactly what a predicate exists to avoid.
      const f = yield* reasonFor(P.hasRelationship("owner"));
      assert.strictEqual(f?.policyTag, "HasRelationship");
    }));

  it.effect("a custom predicate cannot fold — it is opaque, registered logic", () =>
    Effect.gen(function* () {
      const f = yield* reasonFor(P.hasCustom("isOwner"));
      assert.strictEqual(f?.policyTag, "HasCustom");
    }));

  it.effect("a signature lookup cannot fold — it is looked up through an external port", () =>
    Effect.gen(function* () {
      const f = yield* reasonFor(P.hasSignature("approved"));
      assert.strictEqual(f?.policyTag, "HasSignature");
    }));

  it.effect("a resource-scoped history question cannot fold", () =>
    Effect.gen(function* () {
      const f = yield* reasonFor(P.hasActed("raised"));
      assert.strictEqual(f?.policyTag, "HasActed");
    }));

  it.effect("a resource-scoped HasNotActed cannot fold either", () =>
    Effect.gen(function* () {
      // `hasNotActed` defaults to `Resource` scope too, and had zero coverage
      // of its own — only `HasActed`'s resource-scoped path was exercised.
      const f = yield* reasonFor(P.hasNotActed("raised"));
      assert.strictEqual(f?.policyTag, "HasNotActed");
    }));

  it.effect("an obligation has no channel in a predicate", () =>
    Effect.gen(function* () {
      // INV-QD-013 reaching a construct it could not otherwise reach: rows
      // selected by this would be handed over with a duty nobody was told about.
      const f = yield* reasonFor(P.obliged(obligation("log"), P.hasRole("editor")));
      assert.strictEqual(f?.policyTag, "Obliged");
    }));

  it.effect("a matcher with no predicate form", () =>
    Effect.gen(function* () {
      for (const matcher of [
        M.exists(),
        M.contains("x"),
        M.someMatch(M.gte(1)),
        M.everyMatch(M.gte(1)),
        M.size(M.gte(1)),
        M.fieldMatch("a", M.gte(1)),
        M.dominates(M.subject("clearance")),
      ]) {
        const f = yield* reasonFor(P.hasResourceAttribute("x", matcher));
        assert.strictEqual(f?.policyTag, "HasResourceAttribute");
      }
    }));

  it.effect("column against column", () =>
    Effect.gen(function* () {
      // The one comparison `Predicate` cannot express.
      const f = yield* reasonFor(
        P.hasResourceAttribute("ownerId", M.eq(M.resource("createdBy"))),
      );
      assert.strictEqual(f?.policyTag, "HasResourceAttribute");
    }));

  it.effect("a subject matcher reaching for a column", () =>
    Effect.gen(function* () {
      // Folding this against the absent resource would build a filter out of
      // `undefined` with no error to announce it.
      const f = yield* reasonFor(P.hasAttribute("clearance", M.eq(M.resource("label"))));
      assert.strictEqual(f?.policyTag, "HasAttribute");
    }));

  it.effect("an untranslatable node buried in a translatable tree still fails", () =>
    Effect.gen(function* () {
      // The failure mode that makes this feature worse than its absence is a
      // node quietly rendered as True, so nesting must not soften it.
      const f = yield* failure(
        P.anyOf([
          P.hasResourceAttribute("tenantId", M.eq(M.literal("t-1"))),
          P.hasRelationship("owner"),
        ]),
      );
      assert.strictEqual(f?._tag, "PolicyNotTranslatable");
    }));

  it.effect("a fields restriction anywhere in the tree is refused", () =>
    Effect.gen(function* () {
      const f = yield* failure(
        P.allOf([
          P.hasResourceAttribute("tenantId", M.eq(M.literal("t-1"))),
          P.hasRole("editor"),
          P.hasPermission(permission("doc", "read"), { fields: ["id"] }),
        ]),
      );
      assert.strictEqual(f?._tag, "PolicyNotTranslatable");
      if (f?._tag !== "PolicyNotTranslatable") return;
      assert.include(f.reason, "restricts visible fields");
    }));

  it.effect("the check is conservative: a discarded field set still refuses", () =>
    Effect.gen(function* () {
      // `Not` drops its child's field set, so this one could not have leaked.
      // A precise check would mean reproducing `mergeFields` in the translator,
      // which is a third implementation of a rule two already share.
      const f = yield* failure(P.not(P.hasRole("editor")));
      assert.isUndefined(f);
      const g = yield* failure(
        P.not(P.hasPermission(permission("doc", "read"), { fields: ["id"] })),
      );
      assert.strictEqual(g?._tag, "PolicyNotTranslatable");
    }));

  it.effect("INV-QD-006: a broken lookup fails rather than folding to False", () =>
    Effect.gen(function* () {
      const broken = scriptedPort(attributeResolverPort, () => PortReply.fail("down")).layer;
      const r = yield* Effect.result(
        toPredicate(P.hasAttribute("riskScore", M.lt(50))).pipe(
          Effect.provide(testLayer(tenant, { AttributeResolver: broken })),
        ),
      );
      assert.strictEqual(r._tag, "Failure");
      if (r._tag !== "Failure") return;
      assert.strictEqual(r.failure._tag, "AttributeResolveError");
    }));

  it.effect("INV-QD-011: reading an absent action fails", () =>
    Effect.gen(function* () {
      // Three routes to the same rule: the node that names an action, and a
      // matcher that references one on either side of the fold. All three fail
      // rather than resolving `undefined` and quietly matching nothing.
      for (const policy of [
        P.hasAction("read"),
        P.hasAttribute("lastOp", M.eq(M.action())),
        P.hasResourceAttribute("stage", M.eq(M.action())),
      ]) {
        const r = yield* Effect.result(translate(policy));
        assert.strictEqual(r._tag, "Failure", policy._tag);
        if (r._tag !== "Failure") return;
        assert.strictEqual(r.failure._tag, "MissingAction");
      }
    }));

  it.effect("HasAction's MissingAction carries the action it named", () =>
    Effect.gen(function* () {
      const r = yield* Effect.result(translate(P.hasAction("publish")));
      assert.strictEqual(r._tag, "Failure");
      if (r._tag !== "Failure") return;
      assert.strictEqual(r.failure._tag, "MissingAction");
      if (r.failure._tag !== "MissingAction") return;
      assert.strictEqual(r.failure.expected, "publish");
    }));

  it.effect("D-08a: an action absence that names no action carries no expected key, in both interpreters", () =>
    Effect.gen(function* () {
      // The three cells where toPredicate built `expected: undefined` and evaluate
      // omitted the key: a matcher that references the action, with no action given.
      const policies: ReadonlyArray<readonly [string, P.Policy]> = [
        ["HasAttribute[ref action]", P.hasAttribute("department", M.eq(M.action()))],
        [
          "HasAttribute[nested ref action]",
          P.hasAttribute("department", M.fieldMatch("x", M.eq(M.action()))),
        ],
        ["HasResourceAttribute[ref action]", P.hasResourceAttribute("owner", M.eq(M.action()))],
      ];
      for (const [label, policy] of policies) {
        const translated = yield* Effect.result(translate(policy));
        assert.strictEqual(translated._tag, "Failure", `toPredicate ${label}`);
        if (translated._tag !== "Failure") return;
        assert.strictEqual(translated.failure._tag, "MissingAction", `toPredicate ${label}`);
        assert.isFalse(Object.hasOwn(translated.failure, "expected"), `toPredicate ${label}`);

        const evaluated = yield* Effect.result(
          evaluate(policy, { resource: { owner: "u-1" } }).pipe(Effect.provide(layer)),
        );
        assert.strictEqual(evaluated._tag, "Failure", `evaluate ${label}`);
        if (evaluated._tag !== "Failure") return;
        assert.strictEqual(evaluated.failure._tag, "MissingAction", `evaluate ${label}`);
        assert.isFalse(Object.hasOwn(evaluated.failure, "expected"), `evaluate ${label}`);
      }
    }));

  it.effect("a tree deeper than the bound fails", () =>
    Effect.gen(function* () {
      let policy: P.Policy = P.hasRole("editor");
      for (let i = 0; i < 10; i += 1) policy = P.not(policy);
      const r = yield* Effect.result(
        toPredicate(policy, { maxDepth: 3 }).pipe(Effect.provide(layer)),
      );
      assert.strictEqual(r._tag, "Failure");
    }));

  it.effect("a tree exactly as deep as the bound still translates", () =>
    Effect.gen(function* () {
      // Only the "too deep" side was ever tested; this pins the boundary
      // itself, `depth === maxDepth`, as the last depth that still succeeds.
      let policy: P.Policy = P.hasRole("editor");
      for (let i = 0; i < 3; i += 1) policy = P.not(policy);
      const p = yield* toPredicate(policy, { maxDepth: 3 }).pipe(Effect.provide(layer));
      // hasRole("editor") folds to True for this tenant; three negations flip
      // it three times: True -> False -> True -> False.
      assert.deepStrictEqual(p, { _tag: "False" });
    }));

  it.effect("one node past the bound fails, unlike the exact boundary, and carries it", () =>
    Effect.gen(function* () {
      let policy: P.Policy = P.hasRole("editor");
      for (let i = 0; i < 4; i += 1) policy = P.not(policy);
      const r = yield* Effect.result(
        toPredicate(policy, { maxDepth: 3 }).pipe(Effect.provide(layer)),
      );
      assert.strictEqual(r._tag, "Failure");
      if (r._tag !== "Failure") return;
      assert.strictEqual(r.failure._tag, "PolicyTooDeep");
      if (r.failure._tag !== "PolicyTooDeep") return;
      assert.strictEqual(r.failure.maxDepth, 3);
    }));

  it.effect("an extremely deep, hand-built tree fails with PolicyTooDeep, not a stack overflow", () =>
    Effect.gen(function* () {
      // `restrictsFields` runs before `compile`
      // and, unlike it, is plain synchronous recursion rather than
      // Effect-trampolined — so it has to bound its own recursion before
      // reaching a depth this deep, or the call stack overflows first with a
      // raw RangeError instead of this typed failure (ticket 135).
      let policy: P.Policy = P.hasRole("editor");
      for (let i = 0; i < 100_000; i += 1) policy = P.not(policy);
      const r = yield* Effect.result(translate(policy));
      assert.strictEqual(r._tag, "Failure");
      if (r._tag !== "Failure") return;
      assert.strictEqual(r.failure._tag, "PolicyTooDeep");
    }),
    60_000,
  );
});

describe("toPredicate is stack-safe for any maxDepth the caller sets (ARCH-02 D-02-g)", () => {
  const deepTranslate = (policy: P.Policy) =>
    Effect.result(toPredicate(policy, { maxDepth: 200_000 })).pipe(Effect.provide(layer));

  it.effect("a 100k-deep not chain translates without a defect", () =>
    Effect.gen(function* () {
      // 100,000 negations of a constant fold back to the constant, an even count
      // leaving it unchanged: `hasRole("editor")` is `True` for this tenant.
      const r = yield* deepTranslate(chain(P.not, 100_000, P.hasRole("editor")));
      assert.strictEqual(r._tag, "Success");
      if (r._tag !== "Success") return;
      assert.deepStrictEqual(r.success, { _tag: "True" });
      const odd = yield* deepTranslate(chain(P.not, 100_001, P.hasRole("editor")));
      assert.deepStrictEqual(odd._tag === "Success" ? odd.success : undefined, { _tag: "False" });
    }),
    60_000,
  );

  it.effect("a 100k-deep labeled chain translates without a defect", () =>
    Effect.gen(function* () {
      const r = yield* deepTranslate(chain((p) => P.labeled("l", p), 100_000, P.hasRole("editor")));
      assert.deepStrictEqual(r._tag === "Success" ? r.success : undefined, { _tag: "True" });
    }),
    60_000,
  );

  it.effect("a 10k-deep chain over a column predicate nests Negate and stays intact", () =>
    Effect.gen(function* () {
      const column = P.hasResourceAttribute("ownerId", M.eq(M.literal("u-1")));
      const r = yield* deepTranslate(chain(P.not, 10_000, column));
      assert.strictEqual(r._tag, "Success");
      if (r._tag !== "Success") return;
      // Walked iteratively: ten thousand negations, then the comparison.
      let depth = 0;
      let node: Predicate = r.success;
      while (node._tag === "Negate") {
        depth += 1;
        node = node.predicate;
      }
      assert.strictEqual(depth, 10_000);
      assert.strictEqual(node._tag, "Compare");
    }),
    60_000,
  );

  it.effect("a 250k-wide allOf with one restricting leaf at the end is refused as untranslatable", () =>
    Effect.gen(function* () {
      const leaves: Array<P.Policy> = Array.from({ length: 250_000 }, () => P.hasRole("editor"));
      leaves.push(P.hasRole("editor", { fields: ["a"] }));
      const r = yield* Effect.result(translate(P.allOf(leaves)));
      assert.strictEqual(r._tag, "Failure");
      if (r._tag !== "Failure") return;
      assert.strictEqual(r.failure._tag, "PolicyNotTranslatable");
    }),
    60_000,
  );

  it.effect("a policy both too deep and field-restricting is PolicyTooDeep in either order", () =>
    Effect.gen(function* () {
      const restricting = P.hasRole("editor", { fields: ["a"] });
      const deep = chain(P.not, 5, P.hasRole("x"));
      for (const policy of [P.allOf([restricting, deep]), P.allOf([deep, restricting])]) {
        const r = yield* Effect.result(toPredicate(policy, { maxDepth: 2 })).pipe(
          Effect.provide(layer),
        );
        assert.strictEqual(r._tag === "Failure" ? r.failure._tag : r._tag, "PolicyTooDeep");
      }
    }),
    60_000,
  );
});

describe("restrictsFields protects every tag, not just HasPermission and Not", () => {
  it.effect("HasAttribute", () =>
    Effect.gen(function* () {
      const f = yield* failure(
        P.hasAttribute("seniority", M.gte(3), { fields: ["seniority"] }),
      );
      assert.strictEqual(f?._tag, "PolicyNotTranslatable");
      if (f?._tag !== "PolicyNotTranslatable") return;
      assert.include(f.reason, "restricts visible fields");
    }));

  it.effect("HasResourceAttribute", () =>
    Effect.gen(function* () {
      const f = yield* failure(
        P.hasResourceAttribute("tenantId", M.eq(M.literal("t-1")), { fields: ["tenantId"] }),
      );
      assert.strictEqual(f?._tag, "PolicyNotTranslatable");
      if (f?._tag !== "PolicyNotTranslatable") return;
      assert.include(f.reason, "restricts visible fields");
    }));

  it.effect("HasRelationship — the boolean is fully invertible", () =>
    Effect.gen(function* () {
      // Without `fields`, HasRelationship is untranslatable for an entirely
      // different reason (it cannot fold at all, regardless of fields). The
      // reason text is what pins the exact boolean rather than merely "it
      // failed" — a mutant flipping the condition either way changes which
      // reason comes back.
      const unrestricted = yield* failure(P.hasRelationship("owner"));
      assert.strictEqual(unrestricted?._tag, "PolicyNotTranslatable");
      if (unrestricted?._tag !== "PolicyNotTranslatable") return;
      assert.include(unrestricted.reason, "keyed by the row's id");

      const restricted = yield* failure(
        P.hasRelationship("owner", { fields: ["owner"] }),
      );
      assert.strictEqual(restricted?._tag, "PolicyNotTranslatable");
      if (restricted?._tag !== "PolicyNotTranslatable") return;
      assert.include(restricted.reason, "restricts visible fields");
    }));

  it.effect("HasAction", () =>
    Effect.gen(function* () {
      const f = yield* failure(P.hasAction("read", { fields: ["id"] }));
      assert.strictEqual(f?._tag, "PolicyNotTranslatable");
      if (f?._tag !== "PolicyNotTranslatable") return;
      assert.include(f.reason, "restricts visible fields");
    }));

  it.effect("HasActed", () =>
    Effect.gen(function* () {
      const f = yield* failure(
        P.hasActed("onboarded", { scope: "Any", fields: ["id"] }),
      );
      assert.strictEqual(f?._tag, "PolicyNotTranslatable");
      if (f?._tag !== "PolicyNotTranslatable") return;
      assert.include(f.reason, "restricts visible fields");
    }));

  it.effect("HasNotActed", () =>
    Effect.gen(function* () {
      const f = yield* failure(
        P.hasNotActed("onboarded", { scope: "Any", fields: ["id"] }),
      );
      assert.strictEqual(f?._tag, "PolicyNotTranslatable");
      if (f?._tag !== "PolicyNotTranslatable") return;
      assert.include(f.reason, "restricts visible fields");
    }));

  it.effect("AnyOf — only AllOf was tested before", () =>
    Effect.gen(function* () {
      const f = yield* failure(
        P.anyOf([
          P.hasRole("editor"),
          P.hasPermission(permission("doc", "read"), { fields: ["id"] }),
        ]),
      );
      assert.strictEqual(f?._tag, "PolicyNotTranslatable");
      if (f?._tag !== "PolicyNotTranslatable") return;
      assert.include(f.reason, "restricts visible fields");
    }));

  it.effect("Rules — a restricted rule condition propagates up", () =>
    Effect.gen(function* () {
      const f = yield* failure(
        P.rules([
          P.permitWhen(P.hasPermission(permission("doc", "read"), { fields: ["id"] })),
        ]),
      );
      assert.strictEqual(f?._tag, "PolicyNotTranslatable");
      if (f?._tag !== "PolicyNotTranslatable") return;
      assert.include(f.reason, "restricts visible fields");
    }));

  it.effect("Obliged", () =>
    Effect.gen(function* () {
      // Obliged is untranslatable on its own regardless of fields (INV-QD-013),
      // so the reason is what tells the two apart: this one must read as a
      // fields restriction, not "cannot carry an obligation".
      const f = yield* failure(
        P.obliged(
          obligation("log"),
          P.hasPermission(permission("doc", "read"), { fields: ["id"] }),
        ),
      );
      assert.strictEqual(f?._tag, "PolicyNotTranslatable");
      if (f?._tag !== "PolicyNotTranslatable") return;
      assert.include(f.reason, "restricts visible fields");
    }));

  it.effect("Labeled", () =>
    Effect.gen(function* () {
      const f = yield* failure(
        P.labeled("x", P.hasPermission(permission("doc", "read"), { fields: ["id"] })),
      );
      assert.strictEqual(f?._tag, "PolicyNotTranslatable");
      if (f?._tag !== "PolicyNotTranslatable") return;
      assert.include(f.reason, "restricts visible fields");
    }));
});

describe("folding simplifies, and False means do not run the query", () => {
  const tenancy = P.hasResourceAttribute("tenantId", M.eq(M.subject("tenantId")));

  it.effect("a satisfied conjunct disappears", () =>
    Effect.gen(function* () {
      const p = yield* translate(P.allOf([P.hasRole("editor"), tenancy]));
      // Not `And([True, Compare])`. An unsimplified predicate compiles to junk.
      assert.deepStrictEqual(p, {
        _tag: "Compare",
        column: "tenantId",
        op: "Eq",
        value: "t-1",
      });
    }));

  it.effect("a failed conjunct collapses the whole filter", () =>
    Effect.gen(function* () {
      const p = yield* translate(P.allOf([P.hasRole("admin"), tenancy]));
      // The result worth naming: the caller can skip the round trip entirely
      // rather than sending a `WHERE false`.
      assert.deepStrictEqual(p, { _tag: "False" });
    }));

  it.effect("a satisfied disjunct absorbs the filter", () =>
    Effect.gen(function* () {
      const p = yield* translate(P.anyOf([P.hasRole("editor"), tenancy]));
      assert.deepStrictEqual(p, { _tag: "True" });
    }));

  it.effect("negation folds the constants", () =>
    Effect.gen(function* () {
      assert.deepStrictEqual(yield* translate(P.not(P.hasRole("editor"))), {
        _tag: "False",
      });
      assert.deepStrictEqual(yield* translate(P.not(P.hasRole("admin"))), { _tag: "True" });
    }));

  it.effect("an empty conjunction is True and an empty disjunction is False", () =>
    Effect.gen(function* () {
      assert.deepStrictEqual(yield* translate(P.allOf([])), { _tag: "True" });
      assert.deepStrictEqual(yield* translate(P.anyOf([])), { _tag: "False" });
    }));

  it.effect("a label is transparent", () =>
    Effect.gen(function* () {
      // A predicate has no trace to put it on.
      assert.deepStrictEqual(yield* translate(P.labeled("tenancy", tenancy)), {
        _tag: "Compare",
        column: "tenantId",
        op: "Eq",
        value: "t-1",
      });
    }));
});

describe("a rule table becomes a set-based formula", () => {
  const owned = P.hasResourceAttribute("ownerId", M.eq(M.subjectId()));
  const sealed = P.hasResourceAttribute("sealed", M.eq(M.literal(true)));

  it.effect("PermitOverrides is the disjunction of the permits", () =>
    Effect.gen(function* () {
      const p = yield* translate(
        P.rules([P.denyWhen(sealed), P.permitWhen(owned)], {
          combining: "PermitOverrides",
        }),
      );
      assert.deepStrictEqual(p, {
        _tag: "Compare",
        column: "ownerId",
        op: "Eq",
        value: "u-1",
      });
    }));

  it.effect("DenyOverrides excludes the denies", () =>
    Effect.gen(function* () {
      const p = yield* translate(
        P.rules([P.denyWhen(sealed), P.permitWhen(owned)], { combining: "DenyOverrides" }),
      );
      assert.deepStrictEqual(p, {
        _tag: "And",
        predicates: [
          {
            _tag: "Negate",
            predicate: { _tag: "Compare", column: "sealed", op: "Eq", value: true },
          },
          { _tag: "Compare", column: "ownerId", op: "Eq", value: "u-1" },
        ],
      });
    }));

  it.effect("FirstApplicable makes each permit exclude every row above it", () =>
    Effect.gen(function* () {
      // The O(n^2) shape the ADR names as this algorithm's honest cost: pushing
      // an ordered walk into an engine that has no order.
      const p = yield* translate(
        P.rules([P.permitWhen(owned), P.denyWhen(sealed), P.permitWhen(P.allOf([]))]),
      );
      const isOwner: Predicate = {
        _tag: "Compare",
        column: "ownerId",
        op: "Eq",
        value: "u-1",
      };
      const isSealed: Predicate = {
        _tag: "Compare",
        column: "sealed",
        op: "Eq",
        value: true,
      };
      assert.deepStrictEqual(p, {
        _tag: "Or",
        predicates: [
          isOwner,
          {
            _tag: "And",
            predicates: [
              { _tag: "Negate", predicate: isOwner },
              { _tag: "Negate", predicate: isSealed },
            ],
          },
        ],
      });
    }));

  it.effect("an unknown combining translates as DenyOverrides, as the evaluator decides (C9)", () =>
    Effect.gen(function* () {
      // `formulaFor`'s `Match.exhaustive` threw a `MatchError` on a value
      // outside the union, and the walk's stop rule read a prototype member.
      // Both now read `effectiveCombining` (CCR-QD-174).
      const rs = [P.permitWhen(owned), P.denyWhen(sealed)];
      const reference = yield* translate(P.rules(rs, { combining: "DenyOverrides" }));
      for (const raw of ["Xor", "toString", "__proto__"]) {
        const bogus: P.Combining = JSON.parse(JSON.stringify(raw));
        assert.deepStrictEqual(yield* translate(P.rules(rs, { combining: bogus })), reference, raw);
      }
    }));

  it.effect("the algorithms disagree, and the formulas do too", () =>
    Effect.gen(function* () {
      const rs = [P.permitWhen(owned), P.denyWhen(sealed)];
      const first = yield* translate(P.rules(rs, { combining: "FirstApplicable" }));
      const denies = yield* translate(P.rules(rs, { combining: "DenyOverrides" }));
      // Under FirstApplicable an owner is admitted even on a sealed row; under
      // DenyOverrides the seal wins wherever it is written.
      const sealedOwn = { ownerId: "u-1", sealed: true };
      assert.isTrue(evaluatePredicate(first, sealedOwn));
      assert.isFalse(evaluatePredicate(denies, sealedOwn));
    }));

  it.effect("an empty table is False under every algorithm", () =>
    Effect.gen(function* () {
      for (const combining of [
        "FirstApplicable" as const,
        "DenyOverrides" as const,
        "PermitOverrides" as const,
      ]) {
        assert.deepStrictEqual(yield* translate(P.rules([], { combining })), {
          _tag: "False",
        });
      }
    }));
});

describe("INV-QD-018: a predicate admits exactly the rows the evaluator allows", () => {
  type Row = Record<string, unknown>;

  /**
   * `JSON.stringify` with the non-finite numbers spelled out.
   *
   * Plain `JSON.stringify` prints `-Infinity` and `NaN` as `null`, so a failure
   * on a `-Infinity` row would report `"level":null` — the one value it is not.
   */
  const show = (u: unknown): string =>
    JSON.stringify(u, (_key, value: unknown) =>
      typeof value === "number" && !Number.isFinite(value) ? String(value) : value,
    );

  const rows: FastCheck.Arbitrary<Row> = FastCheck.record({
    tenantId: FastCheck.constantFrom("t-1", "t-2"),
    ownerId: FastCheck.constantFrom("u-1", "u-2"),
    // Not just integers. A well-typed column never exercises the path where two
    // interpreters diverge, and a real text column holding "3" is exactly where
    // a coercing comparison admits a row the evaluator refuses. A non-finite
    // row value, like a numeric string, is where the two interpreters diverged
    // (CCR-QD-172): a float column can hold `±Infinity` and `NaN`.
    level: FastCheck.oneof(
      FastCheck.integer({ min: 0, max: 5 }),
      FastCheck.constantFrom("3", "0"),
      FastCheck.constant(null),
      FastCheck.constantFrom(Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY, Number.NaN),
    ),
    tag: FastCheck.constantFrom("red", "blue", "green"),
    sealed: FastCheck.boolean(),
  });

  /** Only translatable shapes: an untranslatable one has nothing to compare. */
  const leaf: FastCheck.Arbitrary<P.Policy> = FastCheck.oneof(
    FastCheck.constantFrom("editor", "admin").map((r) => P.hasRole(r)),
    FastCheck.constant(P.hasPermission(permission("doc", "read"))),
    FastCheck.constant(P.hasPermission(permission("doc", "delete"))),
    FastCheck.constantFrom("seniority", "riskScore", "absent").map((a) =>
      P.hasAttribute(a, M.gte(3)),
    ),
    FastCheck.constantFrom("t-1", "t-2").map((v) =>
      P.hasResourceAttribute("tenantId", M.eq(M.literal(v))),
    ),
    FastCheck.constant(P.hasResourceAttribute("tenantId", M.eq(M.subject("tenantId")))),
    FastCheck.constant(P.hasResourceAttribute("ownerId", M.eq(M.subjectId()))),
    FastCheck.constant(P.hasResourceAttribute("ownerId", M.neq(M.subjectId()))),
    // The `tenant` subject carries no `manager`, so this reference cannot be resolved.
    FastCheck.constant(P.hasResourceAttribute("ownerId", M.eq(M.subject("manager")))),
    FastCheck.integer({ min: 0, max: 5 }).map((n) =>
      P.hasResourceAttribute("level", M.gte(n)),
    ),
    FastCheck.integer({ min: 0, max: 5 }).map((n) => P.hasResourceAttribute("level", M.lt(n))),
    // Not just finite integers (CCR-QD-120). `Matcher.ts`'s `gte`/`lt` guard
    // their bound with `Number.isFinite` because a bound arrives from
    // untrusted JSON, where `1e400` decodes to `Infinity`; `compare` in
    // `Predicate.ts` did not, so `M.gte(-Infinity)` admitted every numeric row
    // through `toPredicate` while `evaluate` denied every one — this property
    // stated exactly that disagreement and never sampled the value that shows
    // it. `-Infinity`/`NaN` are the two that mattered: `-Infinity` is the
    // dominating bound for `Gte` (and `Infinity` for `Lt`), `NaN` is false
    // under the raw operator either way and so pins the guard is not
    // redundant with `>=`/`<` themselves.
    FastCheck.constantFrom(
      Number.POSITIVE_INFINITY,
      Number.NEGATIVE_INFINITY,
      Number.NaN,
    ).map((n) => P.hasResourceAttribute("level", M.gte(n))),
    FastCheck.constantFrom(
      Number.POSITIVE_INFINITY,
      Number.NEGATIVE_INFINITY,
      Number.NaN,
    ).map((n) => P.hasResourceAttribute("level", M.lt(n))),
    // Eq/Neq against NaN: `===`/`!==` on both sides, so the two interpreters
    // already agree — sampled so a future change to either one that special-
    // cases NaN (SameValueZero, say, which `inArray` genuinely does use — see
    // Matcher.test.ts's "eq vs inArray" block) breaks this property instead
    // of shipping.
    FastCheck.constant(P.hasResourceAttribute("level", M.eq(M.literal(Number.NaN)))),
    FastCheck.constant(P.hasResourceAttribute("level", M.neq(M.literal(Number.NaN)))),
    // The subject side folds to a constant before a Compare is ever built, so
    // a non-finite bound there exercises `translateMatcher`'s other branch.
    FastCheck.constantFrom(Number.POSITIVE_INFINITY, Number.NaN).map((n) =>
      P.hasAttribute("riskScore", M.gte(n)),
    ),
    FastCheck.subarray(["red", "blue", "green"]).map((vs) =>
      P.hasResourceAttribute("tag", M.inArray(vs)),
    ),
    FastCheck.constant(P.hasResourceAttribute("sealed", M.eq(M.literal(true)))),
    // Absent columns matter: both interpreters must read `undefined` the same way.
    FastCheck.constant(P.hasResourceAttribute("missing", M.eq(M.literal("x")))),
    FastCheck.constantFrom("onboarded", "never").map((e) =>
      P.hasActed(e, { scope: "Any" }),
    ),
    // Composites over the subject's own arrays and object, whose inner answer is open: the
    // `tenant` carries no `manager` (a reference that cannot be resolved), and `mixed` holds a
    // `null` that `gte` cannot compare. These are what a composite can lose from the leaf
    // that holds it. They are weighted up, because a policy drawn from them is rare otherwise.
    {
      weight: 6,
      arbitrary: FastCheck.constantFrom(
        P.hasAttribute("scores", M.someMatch(M.gte(3))),
        P.hasAttribute("scores", M.everyMatch(M.gte(5))),
        P.hasAttribute("mixed", M.someMatch(M.gte(3))),
        P.hasAttribute("mixed", M.everyMatch(M.gte(0))),
        P.hasAttribute("scores", M.someMatch(M.eq(M.subject("manager")))),
        P.hasAttribute("scores", M.size(M.eq(M.subject("manager")))),
        P.hasAttribute("profile", M.fieldMatch("level", M.eq(M.subject("manager")))),
      ),
    },
  );

  /** What the sampled policies hold, so a generator that stops drawing a shape fails the property. */
  interface Shape {
    /** The subtree holds an attribute leaf, which a row or a subject can leave without an answer. */
    readonly open: boolean;
    /** The subtree holds a composite matcher leaf. */
    readonly composite: boolean;
    /** Some `Not` has an attribute leaf under it. */
    readonly notOverOpen: boolean;
    /** Some `Not` has a composite matcher leaf under it. */
    readonly notOverComposite: boolean;
  }
  const COMPOSITE_TAGS: ReadonlySet<string> = new Set(["FieldMatch", "SomeMatch", "EveryMatch", "Size"]);
  const shapeOf = (policy: P.Policy): Shape =>
    P.foldPolicy<Shape>(policy, (node, children) => {
      const attribute = node._tag === "HasAttribute" || node._tag === "HasResourceAttribute";
      const open = attribute || children.some((c) => c.open);
      const composite =
        ((node._tag === "HasAttribute" || node._tag === "HasResourceAttribute") &&
          COMPOSITE_TAGS.has(node.matcher._tag)) ||
        children.some((c) => c.composite);
      return {
        open,
        composite,
        notOverOpen: (node._tag === "Not" && open) || children.some((c) => c.notOverOpen),
        notOverComposite: (node._tag === "Not" && composite) || children.some((c) => c.notOverComposite),
      };
    });

  /** An `effect` of the type, from any value: an absent value stays absent. Built through `JSON.parse`, never a cast. */
  const effectOf = (value: unknown): P.RuleEffect => {
    const held: { readonly effect: P.RuleEffect } = JSON.parse(JSON.stringify({ effect: value }));
    return held.effect;
  };

  /** Every value an effect is drawn from outside the union (ADR-QD-213): the shared list, as rows. */
  const OUTSIDE_EFFECTS: ReadonlyArray<P.RuleEffect> = OUTSIDE_UNION.map(({ value }) =>
    effectOf(value),
  );

  /**
   * A rule row's effect: the two members half the time, a value outside the union the other
   * half, so the property meets the shape a rule table can hold in process and not only
   * the one decode admits (INV-QD-018 was broken three times by a generator that did not
   * draw the failing shape).
   */
  const ruleEffect: FastCheck.Arbitrary<P.RuleEffect> = FastCheck.oneof(
    FastCheck.constantFrom<P.RuleEffect>("Permit", "Deny"),
    FastCheck.constantFrom(...OUTSIDE_EFFECTS),
  );

  const tree: FastCheck.Arbitrary<P.Policy> = FastCheck.letrec<{ node: P.Policy }>((tie) => ({
    node: FastCheck.oneof(
      { maxDepth: 4, withCrossShrink: true },
      leaf,
      FastCheck.array(tie("node"), {
        maxLength: 3,
      }).map((ps) => P.allOf(ps)),
      FastCheck.array(tie("node"), {
        maxLength: 3,
      }).map((ps) => P.anyOf(ps)),
      tie("node").map(P.not),
      tie("node").map((p) => P.labeled("l", p)),
      FastCheck.tuple(
        FastCheck.array(
          FastCheck.tuple(tie("node"), ruleEffect).map(([condition, effect]): P.Rule => ({
            condition,
            effect,
          })),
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

  it.effect("PROPERTY: the two interpreters agree, row by row", () =>
    Effect.gen(function* () {
      // The only evidence that makes a second interpreter over the same tree
      // trustworthy rather than merely plausible. It is obtainable at all only
      // because the predicate is executable (ADR-QD-024).
      const policies = FastCheck.sample(tree, { numRuns: 120, seed: 1024 });
      const sample = FastCheck.sample(rows, { numRuns: 12, seed: 1024 });
      const shapes = policies.map(shapeOf);
      const notOverOpen = shapes.filter((shape) => shape.notOverOpen).length;
      const notOverComposite = shapes.filter((shape) => shape.notOverComposite).length;
      assert.isAtLeast(notOverOpen, 15, "at least 15 sampled policies hold a not over a leaf that can be undetermined");
      assert.isAtLeast(notOverComposite, 5, "at least 5 sampled policies hold a not over a composite matcher");

      for (const policy of policies) {
        const predicate = yield* translate(policy);
        for (const row of sample) {
          const admitted = evaluatePredicate(predicate, row);
          const decision = yield* evaluate(policy, { resource: row }).pipe(
            Effect.provide(layer),
          );
          assert.strictEqual(
            admitted,
            isAllowed(decision),
            `disagreement on ${show({ policy, row, predicate })}`,
          );
        }
      }
    }),
    60_000,
  );

  describe("an out-of-union value reads as the member that permits least (ADR-QD-213)", () => {
    /** A policy as written and the policy the written one must not be told apart from. */
    type Pair = readonly [P.Policy, P.Policy];
    type RowEffects = readonly [P.RuleEffect, P.RuleEffect];

    const same = (policy: P.Policy): Pair => [policy, policy];

    /**
     * Pairs of a written tree and its twin, built together so the two have one shape. The
     * twin values are written out where the pair is drawn, not computed from the code
     * under test: the test states the rule, `Deny` for an effect and `Resource` for a scope.
     */
    const pairs = (
      edge: FastCheck.Arbitrary<Pair>,
      rowEffects: FastCheck.Arbitrary<RowEffects>,
    ): FastCheck.Arbitrary<Pair> =>
      FastCheck.letrec<{ node: Pair }>((tie) => ({
        node: FastCheck.oneof(
          { maxDepth: 4, withCrossShrink: true },
          edge,
          FastCheck.array(tie("node"), { maxLength: 3 }).map((ps): Pair => [
            P.allOf(ps.map(([written]) => written)),
            P.allOf(ps.map(([, twin]) => twin)),
          ]),
          FastCheck.array(tie("node"), { maxLength: 3 }).map((ps): Pair => [
            P.anyOf(ps.map(([written]) => written)),
            P.anyOf(ps.map(([, twin]) => twin)),
          ]),
          tie("node").map(([written, twin]): Pair => [P.not(written), P.not(twin)]),
          tie("node").map(([written, twin]): Pair => [P.labeled("l", written), P.labeled("l", twin)]),
          FastCheck.tuple(
            FastCheck.array(FastCheck.tuple(tie("node"), rowEffects), { maxLength: 3 }),
            FastCheck.constantFrom<P.Combining>("FirstApplicable", "DenyOverrides", "PermitOverrides"),
          ).map(([rs, combining]): Pair => [
            P.rules(
              rs.map(([[condition], [effect]]): P.Rule => ({ condition, effect })),
              { combining },
            ),
            P.rules(
              rs.map(([[, condition], [, effect]]): P.Rule => ({ condition, effect })),
              { combining },
            ),
          ]),
        ),
      })).node;

    const memberEffects: FastCheck.Arbitrary<RowEffects> = FastCheck.constantFrom<RowEffects>(
      ["Permit", "Permit"],
      ["Deny", "Deny"],
    );
    const outsideEffects: FastCheck.Arbitrary<RowEffects> = FastCheck.constantFrom(
      ...OUTSIDE_EFFECTS.map((written): RowEffects => [written, "Deny"]),
    );

    type ScopedTag = "HasActed" | "HasNotActed" | "HasSignature";
    type ScopePair = readonly [unknown, unknown];

    /** A scoped leaf with `scope` as given: an absent value leaves the key out. */
    const scopedLeaf = (tag: ScopedTag, asked: string, scope: unknown): P.Policy =>
      JSON.parse(
        JSON.stringify({
          _tag: tag,
          ...(tag === "HasSignature" ? { meaning: asked } : { event: asked }),
          scope,
        }),
      );

    const scopePairs: FastCheck.Arbitrary<ScopePair> = FastCheck.oneof(
      FastCheck.constantFrom<ScopePair>(["Any", "Any"], ["Resource", "Resource"]),
      FastCheck.constantFrom(...OUTSIDE_UNION.map(({ value }): ScopePair => [value, "Resource"])),
    );

    const scopedLeafPairs: FastCheck.Arbitrary<Pair> = FastCheck.tuple(
      FastCheck.constantFrom<readonly [ScopedTag, string]>(
        ["HasActed", "onboarded"],
        ["HasActed", "never"],
        ["HasNotActed", "onboarded"],
        ["HasNotActed", "never"],
        ["HasSignature", "approved"],
        ["HasSignature", "never"],
      ),
      scopePairs,
    ).map(([[tag, asked], [written, twin]]): Pair => [
      scopedLeaf(tag, asked, written),
      scopedLeaf(tag, asked, twin),
    ]);

    const environment = testLayer(tenant, {
      AttributeResolver: resolving,
      DecisionHistory: decisionHistoryFromEvents([
        { subjectId: "u-1", event: "onboarded", resourceId: "r1" },
      ]),
      SignatureHistory: signatureHistoryFromSignatures([
        { subjectId: "u-1", meaning: "approved" },
        { subjectId: "u-1", resourceId: "r2", meaning: "approved" },
      ]),
    });

    const base = { tenantId: "t-1", ownerId: "u-1", level: 3, tag: "red" };
    const TWIN_ROWS: ReadonlyArray<Row> = [
      { id: "r1", ...base, sealed: false },
      { id: "r2", ...base, sealed: true },
      { ...base, sealed: true },
    ];

    const translation = (policy: P.Policy) =>
      Effect.map(Effect.result(toPredicate(policy).pipe(Effect.provide(environment))), (r) =>
        r._tag === "Failure"
          ? `refused:${r.failure._tag}:${
              r.failure instanceof PolicyNotTranslatable
                ? `${r.failure.policyTag}:${r.failure.reason}`
                : ""
            }`
          : JSON.stringify(r.success),
      );

    const evaluation = (policy: P.Policy, row: Row) =>
      Effect.map(
        Effect.result(evaluate(policy, { resource: row }).pipe(Effect.provide(environment))),
        (r) =>
          r._tag === "Failure"
            ? `failed:${r.failure._tag}`
            : `${isAllowed(r.success)}:${JSON.stringify(r.success.trace)}`,
      );

    /**
     * Samples `arbitrary`, asserts the sample holds enough pairs that differ in the value
     * under test, and compares both interpreters on each pair.
     */
    const indistinguishable = (
      arbitrary: FastCheck.Arbitrary<Pair>,
      sampling: { readonly numRuns: number; readonly seed: number },
    ) =>
      Effect.gen(function* () {
        const sample = FastCheck.sample(arbitrary, sampling);
        const differing = sample.filter(([written, twin]) => show(written) !== show(twin));
        assert.isAtLeast(differing.length, 20, "the sample carries too few out-of-union pairs");
        for (const [written, twin] of sample) {
          const shown = `${show(written)} against ${show(twin)}`;
          assert.strictEqual(yield* translation(written), yield* translation(twin), `translation of ${shown}`);
          for (const row of TWIN_ROWS) {
            assert.strictEqual(
              yield* evaluation(written, row),
              yield* evaluation(twin, row),
              `evaluation of ${shown} on ${show(row)}`,
            );
          }
        }
      });

    it.effect(
      "PROPERTY: a rule effect outside its closed union is indistinguishable from Deny, to both interpreters",
      () =>
        indistinguishable(pairs(leaf.map(same), FastCheck.oneof(memberEffects, outsideEffects)), {
          numRuns: 150,
          seed: 213,
        }),
      60_000,
    );

    it.effect(
      "PROPERTY: a leaf scope outside its closed union is indistinguishable from Resource, to both interpreters",
      () =>
        indistinguishable(pairs(FastCheck.oneof(leaf.map(same), scopedLeafPairs), memberEffects), {
          numRuns: 150,
          seed: 213,
        }),
      60_000,
    );
  });

  // OPND-01, T-53-04: `row[p.column]` read an inherited member, so a column
  // named after one made the predicate admit a row `evaluate` denies. The
  // evaluator reads the row's own keys only.
  it.effect("a prototype-named column denies on both sides", () =>
    Effect.gen(function* () {
      const policy = P.hasResourceAttribute("constructor", M.neq(M.literal("x")));
      const row = { id: "r1" };
      const predicate = yield* translate(policy);
      const decision = yield* evaluate(policy, { resource: row }).pipe(Effect.provide(layer));
      assert.isFalse(isAllowed(decision));
      assert.isFalse(evaluatePredicate(predicate, row));
    }));

  // OPND-04 (D-11): the agreement property again, over the five names every
  // object inherits, as columns, subject attributes, ref paths and field names,
  // own and inherited. Fixtures are built with JSON.parse, which makes an own
  // `__proto__` key without touching the real prototype (an object literal with
  // a `__proto__` key sets the prototype instead). The leaves are enumerated,
  // not sampled, so every name is compared; the tree samples combinations.
  const PROTOTYPE_NAMES = ["constructor", "toString", "__proto__", "hasOwnProperty", "valueOf"] as const;
  const names: ReadonlyArray<string> = [...PROTOTYPE_NAMES, "tenantId", "level", "missing"];
  const paths: ReadonlyArray<string> = [
    ...PROTOTYPE_NAMES,
    "a.constructor",
    "__proto__.x",
    "a.b",
    "tenantId",
  ];
  const columnMatchers: ReadonlyArray<M.Matcher> = [
    M.neq(M.literal("x")),
    M.eq(M.literal("x")),
    M.inArray(["x", "t-1"]),
    M.gte(0),
    M.lt(5),
  ];

  /** Each reaches a column, a folded constant or an `AskAttribute`: translatable. */
  const protoLeaves: ReadonlyArray<P.Policy> = [
    ...names.flatMap((n) => [
      ...columnMatchers.map((m) => P.hasResourceAttribute(n, m)),
      P.hasAttribute(n, M.neq(M.literal("x"))),
      P.hasAttribute("profile", M.fieldMatch(n, M.neq(M.literal("x")))),
    ]),
    ...paths.flatMap((p) => [
      P.hasResourceAttribute("tenantId", M.eq(M.subject(p))),
      P.hasResourceAttribute("tenantId", M.neq(M.subject(p))),
    ]),
  ];

  /** A second column and a field of a resource attribute have no predicate form (RESEARCH Q5). */
  const refusedLeaves: ReadonlyArray<P.Policy> = [
    ...paths.map((p) => P.hasResourceAttribute("tenantId", M.eq(M.resource(p)))),
    ...names.map((n) => P.hasResourceAttribute("meta", M.fieldMatch(n, M.eq(M.literal("x"))))),
  ];

  const protoTree: FastCheck.Arbitrary<P.Policy> = FastCheck.letrec<{ node: P.Policy }>((tie) => ({
    node: FastCheck.oneof(
      { maxDepth: 2, withCrossShrink: true },
      FastCheck.constantFrom(...protoLeaves),
      FastCheck.array(tie("node"), { maxLength: 3 }).map((ps) => P.allOf(ps)),
      FastCheck.array(tie("node"), { maxLength: 3 }).map((ps) => P.anyOf(ps)),
      tie("node").map(P.not),
    ),
  })).node;

  const protoRows: ReadonlyArray<Row> = [
    JSON.parse('{"id":"r1"}'),
    JSON.parse('{"id":"r1","tenantId":"t-1","level":3}'),
    JSON.parse(
      '{"id":"r1","constructor":"x","toString":"x","__proto__":"x","hasOwnProperty":"x","valueOf":"x"}',
    ),
    JSON.parse(
      '{"id":"r1","tenantId":"t-1","constructor":3,"__proto__":{"x":"t-1"},"a":{"b":"t-1"},"meta":{"constructor":"x"}}',
    ),
  ];

  const protoSubject = subjectWith({
    attributes: JSON.parse(
      '{"constructor":"x","toString":"x","hasOwnProperty":"x","valueOf":"x","__proto__":{"x":"t-1"},"tenantId":"t-1","a":{"b":"t-1"},"profile":{"constructor":"x","level":3}}',
    ),
  });
  // No `HasActed` leaf is enumerated, so this environment needs no history store.
  const protoLayer = testLayer(protoSubject, { AttributeResolver: resolving });
  const environments = [layer, protoLayer];

  /** A refusal answers `undefined`; any other failure is a defect in the test's own premise. */
  const translateOrRefuse = (policy: P.Policy, environment: (typeof environments)[number]) =>
    Effect.gen(function* () {
      const result = yield* Effect.result(toPredicate(policy).pipe(Effect.provide(environment)));
      if (result._tag === "Success") return result.success;
      if (result.failure instanceof PolicyNotTranslatable) return undefined;
      return assert.fail(`translation failed on ${show(policy)}: ${String(result.failure)}`);
    });

  it.effect(
    "PROPERTY: the two interpreters agree on prototype names, row by row",
    () =>
      Effect.gen(function* () {
        // Non-vacuity first: every leaf translates (or is refused) the way the
        // sets above claim, and every prototype name reached a column.
        const translated: Array<readonly [P.Policy, (typeof environments)[number], Predicate]> = [];
        const shown: Array<string> = [];
        for (const environment of environments) {
          for (const policy of protoLeaves) {
            const predicate = yield* translateOrRefuse(policy, environment);
            if (predicate === undefined) return assert.fail(`a leaf was refused: ${show(policy)}`);
            translated.push([policy, environment, predicate]);
            shown.push(show(predicate));
          }
          for (const policy of refusedLeaves) {
            const predicate = yield* translateOrRefuse(policy, environment);
            assert.isUndefined(predicate, `a refused leaf translated: ${show(policy)}`);
          }
        }
        for (const name of PROTOTYPE_NAMES) {
          assert.isTrue(
            shown.some((s) => s.includes(`"column":"${name}"`)),
            `no translated leaf reads the column ${name}`,
          );
        }

        let skipped = 0;
        for (const policy of FastCheck.sample(protoTree, { numRuns: 150, seed: 53 })) {
          for (const environment of environments) {
            const predicate = yield* translateOrRefuse(policy, environment);
            if (predicate === undefined) skipped += 1;
            else translated.push([policy, environment, predicate]);
          }
        }
        assert.strictEqual(skipped, 0, "a sampled tree of translatable leaves was refused");

        for (const [policy, environment, predicate] of translated) {
          for (const row of protoRows) {
            const decision = yield* evaluate(policy, { resource: row }).pipe(
              Effect.provide(environment),
            );
            assert.strictEqual(
              evaluatePredicate(predicate, row),
              isAllowed(decision),
              `disagreement on ${show({ policy, row, predicate })}`,
            );
          }
        }
      }),
    60_000,
  );

  // The named case the property above now samples, kept as its own test
  // because a seeded sample is not evidence a reader can check by eye
  // (CCR-QD-120, issue #65). Before the `Number.isFinite` guard in `compare`,
  // `toPredicate` on this policy admitted every row with a numeric `level`
  // while `evaluate` on the identical policy denied every one — the exact
  // failure mode ADR-QD-024 warns would make `toPredicate` worse than not
  // having it, since a filter that admits everything is a silent bypass.
  it.effect("a non-finite Gte/Lt bound denies on both sides, never admits on one", () =>
    Effect.gen(function* () {
      const row = { level: 3 };
      const cases = [
        P.hasResourceAttribute("level", M.gte(Number.NEGATIVE_INFINITY)),
        P.hasResourceAttribute("level", M.gte(Number.POSITIVE_INFINITY)),
        P.hasResourceAttribute("level", M.gte(Number.NaN)),
        P.hasResourceAttribute("level", M.lt(Number.POSITIVE_INFINITY)),
        P.hasResourceAttribute("level", M.lt(Number.NEGATIVE_INFINITY)),
        P.hasResourceAttribute("level", M.lt(Number.NaN)),
      ];
      for (const policy of cases) {
        const predicate = yield* translate(policy);
        const decision = yield* evaluate(policy, { resource: row }).pipe(Effect.provide(layer));
        assert.isFalse(isAllowed(decision));
        assert.isFalse(evaluatePredicate(predicate, row));
      }
    }));

  // D-08-h: membership follows the absent-operand rule. A column absent from the
  // row is `undefined`, and `[undefined].includes(undefined)` is true, so before
  // this both interpreters admitted the row — agreeing, and both wrong by the
  // rule every other comparison follows (INV-QD-092).
  it.effect("a MemberOf on an absent column denies, even when its values hold undefined", () =>
    Effect.gen(function* () {
      const policy = P.hasResourceAttribute("missing", M.inArray([undefined, "x"]));
      const predicate = yield* translate(policy);
      const row = { level: 3 };
      const decision = yield* evaluate(policy, { resource: row }).pipe(Effect.provide(layer));
      assert.isFalse(isAllowed(decision));
      assert.isFalse(evaluatePredicate(predicate, row));
      assert.isFalse(evaluatePredicate({ _tag: "MemberOf", column: "missing", values: [undefined] }, row));
    }));

  // The row side of the same rule (CCR-QD-172). Before it, `gte(3)` admitted an
  // `Infinity` row and `lt(3)` a `-Infinity` row through `toPredicate` while
  // `evaluate` denied both — ADR-QD-024's worst case, a filter wider than the
  // evaluator. `not(…)` is the mirror: there the predicate under-admitted.
  it.effect("a non-finite row value denies on both sides, never admits on one", () =>
    Effect.gen(function* () {
      const cases = [
        P.hasResourceAttribute("level", M.gte(3)),
        P.hasResourceAttribute("level", M.lt(3)),
        P.not(P.hasResourceAttribute("level", M.gte(3))),
        P.not(P.hasResourceAttribute("level", M.lt(3))),
      ];
      for (const policy of cases) {
        const predicate = yield* translate(policy);
        for (const level of [Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY, Number.NaN]) {
          const row = { level };
          const decision = yield* evaluate(policy, { resource: row }).pipe(Effect.provide(layer));
          assert.strictEqual(evaluatePredicate(predicate, row), isAllowed(decision), show({ policy, level }));
        }
      }
    }));

  // -------------------------------------------------------------------------
  // INV-QD-058 — translation fails only as evaluation would. The properties
  // above sample well-behaved ports; these sample *faulty* ones, because a
  // property is only as strong as the untidiness of its data (see this
  // invariant's own lesson, INV-QD-018). Each port answers, fails typed, dies,
  // or throws synchronously, and every call is logged, so the two interpreters
  // are compared on *what they asked* as well as on what they concluded.
  // -------------------------------------------------------------------------

  // Each port's behaviour is a `PortReply` (`PortDescription.ts`): answer, fail
  // with the port's own error, die, or throw synchronously while building the
  // effect — the four things `scriptedPort` can do with one request.
  interface PortWorld {
    readonly riskScore: PortReply<number | undefined>;
    readonly absent: PortReply<number | undefined>;
    readonly onboarded: PortReply<ActedResult>;
    readonly never: PortReply<ActedResult>;
  }

  type PortCallKey = "attr:riskScore" | "attr:absent" | "acted:onboarded" | "acted:never";

  /** ~70% an answer, ~10% each fault, so most trees still translate. */
  const behavior = <A>(answer: FastCheck.Arbitrary<A>): FastCheck.Arbitrary<PortReply<A>> =>
    FastCheck.oneof(
      { arbitrary: answer.map((value) => PortReply.answer(value)), weight: 7 },
      { arbitrary: FastCheck.constant<PortReply<A>>(PortReply.fail("down")), weight: 1 },
      { arbitrary: FastCheck.constant<PortReply<A>>(PortReply.die(new Error("die"))), weight: 1 },
      { arbitrary: FastCheck.constant<PortReply<A>>(PortReply.throw(new Error("throw"))), weight: 1 },
    );

  const acted: FastCheck.Arbitrary<ActedResult> = FastCheck.constantFrom(
    "Acted",
    "NotActed",
    "Unknown",
  );

  const worlds: FastCheck.Arbitrary<PortWorld> = FastCheck.record({
    riskScore: behavior(FastCheck.oneof(FastCheck.integer({ min: 0, max: 5 }), FastCheck.constant(undefined))),
    absent: behavior(FastCheck.constant(undefined)),
    onboarded: behavior(acted),
    never: behavior(acted),
  });

  const noDeaths = <A>(b: PortReply<A>): PortReply<A> =>
    b._tag === "Die" || b._tag === "Throw" ? PortReply.fail("down") : b;

  const withoutDeaths = (world: PortWorld): PortWorld => ({
    riskScore: noDeaths(world.riskScore),
    absent: noDeaths(world.absent),
    onboarded: noDeaths(world.onboarded),
    never: noDeaths(world.never),
  });

  /**
   * Ports driven by `world`, appending to `log` before honouring each call. A
   * scripted port consults its script synchronously at the call, so `Throw`
   * throws while *building* the effect, as a careless adapter would.
   */
  const worldLayer = (world: PortWorld, log: Array<PortCallKey>) =>
    testLayer(tenant, {
      AttributeResolver: scriptedPort(attributeResolverPort, (_id, attribute) => {
        const key = attribute === "riskScore" ? "riskScore" : "absent";
        log.push(key === "riskScore" ? "attr:riskScore" : "attr:absent");
        return world[key];
      }).layer,
      DecisionHistory: scriptedPort(decisionHistoryPort, (query) => {
        const key = query.event === "onboarded" ? "onboarded" : "never";
        log.push(key === "onboarded" ? "acted:onboarded" : "acted:never");
        return world[key];
      }).layer,
    });

  /** A failure as the label two interpreters must agree on — tag plus what it names. */
  const labelOfError = (error: unknown): string => {
    if (error instanceof AttributeResolveError) return `AttributeResolveError:${error.attribute}`;
    if (error instanceof DecisionHistoryUnavailable) {
      return `DecisionHistoryUnavailable:${error.event}`;
    }
    if (error instanceof MissingAction) return `MissingAction:${String(error.expected)}`;
    return typeof error === "object" && error !== null && "_tag" in error
      ? `other:${String(error._tag)}`
      : "unknown";
  };

  const labelOfCause = (cause: Cause.Cause<unknown>): string =>
    Cause.hasDies(cause) ? "DEFECT" : labelOfError(Cause.squash(cause));

  const labelOfEvaluation = (exit: Exit.Exit<Decision, unknown>): string =>
    Exit.isSuccess(exit) ? (isAllowed(exit.value) ? "allow" : "deny") : labelOfCause(exit.cause);

  const labelOfTranslation = (exit: Exit.Exit<Predicate, unknown>): string => {
    if (Exit.isFailure(exit)) return labelOfCause(exit.cause);
    if (exit.value._tag === "True") return "allow";
    return exit.value._tag === "False" ? "deny" : `predicate:${exit.value._tag}`;
  };

  /** Resource-free trees: nothing a column could make row-dependent. */
  const freeLeaf: FastCheck.Arbitrary<P.Policy> = FastCheck.oneof(
    FastCheck.constantFrom("editor", "admin").map((r) => P.hasRole(r)),
    FastCheck.constant(P.hasPermission(permission("doc", "read"))),
    FastCheck.constant(P.hasPermission(permission("doc", "delete"))),
    FastCheck.constantFrom("seniority", "riskScore", "absent").map((a) =>
      P.hasAttribute(a, M.gte(3)),
    ),
    FastCheck.constantFrom("onboarded", "never").map((e) => P.hasActed(e, { scope: "Any" })),
    FastCheck.constantFrom("onboarded", "never").map((e) => P.hasNotActed(e, { scope: "Any" })),
    FastCheck.constantFrom("read", "write").map((a) => P.hasAction(a)),
  );

  const strategy = FastCheck.constantFrom(
    "First" as const,
    "Intersection" as const,
    "Union" as const,
  );

  const freeTree: FastCheck.Arbitrary<P.Policy> = FastCheck.letrec<{ node: P.Policy }>((tie) => ({
    node: FastCheck.oneof(
      { maxDepth: 4, withCrossShrink: true },
      freeLeaf,
      FastCheck.array(tie("node"), { maxLength: 3 }).map((ps) => P.allOf(ps)),
      FastCheck.tuple(FastCheck.array(tie("node"), { maxLength: 3 }), strategy).map(
        ([ps, fieldStrategy]) => P.anyOf(ps, { fieldStrategy }),
      ),
      tie("node").map(P.not),
      tie("node").map((p) => P.labeled("l", p)),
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

  const actions = FastCheck.constantFrom<string | undefined>(undefined, "read", "write");

  it.effect("PROPERTY: on resource-free trees the two interpreters make the same port calls and end the same way", () =>
    Effect.gen(function* () {
      // INV-QD-058 (2). The strongest statement available: not merely "the
      // same answer" but "asked the same stores, in the same order" — so a
      // translation that asks a port the evaluator would have skipped, or
      // fails where the evaluator decided, is a counterexample.
      const cases = FastCheck.sample(FastCheck.tuple(freeTree, worlds, actions), {
        numRuns: 200,
        seed: 2048,
      });

      for (const [policy, world, action] of cases) {
        const evalLog: Array<PortCallKey> = [];
        const predLog: Array<PortCallKey> = [];
        const evaluated = yield* Effect.exit(
          evaluate(policy, {
            resource: { id: "r" },
            ...(action === undefined ? {} : { action }),
          }).pipe(Effect.provide(worldLayer(world, evalLog))),
        );
        const translated = yield* Effect.exit(
          toPredicate(policy, action === undefined ? undefined : { action }).pipe(
            Effect.provide(worldLayer(world, predLog)),
          ),
        );

        const where = JSON.stringify({ policy, world, action });
        assert.deepStrictEqual(predLog, evalLog, `different port calls on ${where}`);
        assert.strictEqual(
          labelOfTranslation(translated),
          labelOfEvaluation(evaluated),
          `different outcome on ${where}`,
        );
      }
    }));

  it.effect("PROPERTY: a translation that succeeds agrees with the evaluator on every row, and a failure is typed", () =>
    Effect.gen(function* () {
      // INV-QD-058 (1) and (3), over full trees with columns.
      const cases = FastCheck.sample(FastCheck.tuple(tree, worlds), { numRuns: 120, seed: 4096 });
      const sample = FastCheck.sample(rows, { numRuns: 12, seed: 4096 });

      for (const [policy, world] of cases) {
        const predLog: Array<PortCallKey> = [];
        const translated = yield* Effect.exit(
          toPredicate(policy).pipe(Effect.provide(worldLayer(world, predLog))),
        );
        const where = JSON.stringify({ policy, world });

        if (Exit.isFailure(translated)) {
          assert.isFalse(Cause.hasDies(translated.cause), `a defect on ${where}`);
          assert.match(
            labelOfCause(translated.cause),
            /^(AttributeResolveError|DecisionHistoryUnavailable|MissingAction):/,
            `an unexpected failure on ${where}`,
          );
          continue;
        }

        for (const row of sample) {
          const rowLog: Array<PortCallKey> = [];
          const verdict = yield* Effect.exit(
            evaluate(policy, { resource: row }).pipe(Effect.provide(worldLayer(world, rowLog))),
          );
          assert.isTrue(Exit.isSuccess(verdict), `the evaluator failed on a row where translation succeeded: ${where}`);
          if (!Exit.isSuccess(verdict)) continue;
          assert.strictEqual(
            evaluatePredicate(translated.value, row),
            isAllowed(verdict.value),
            `disagreement on ${show({ policy, world, row })}`,
          );
          for (const key of rowLog) {
            assert.include(predLog, key, `the evaluator asked ${key}, which translation never did: ${where}`);
          }
        }
      }
    }),
    60_000,
  );

  it.effect("PROPERTY: a port that dies reads as a port that fails, through both interpreters", () =>
    Effect.gen(function* () {
      // INV-QD-058 (1), stated as an equivalence: replacing every death with
      // the port's own typed failure changes nothing either interpreter says.
      const cases = FastCheck.sample(FastCheck.tuple(tree, worlds), { numRuns: 120, seed: 8192 });
      const row = { tenantId: "t-1", ownerId: "u-1", level: 3, tag: "red", sealed: false };

      for (const [policy, world] of cases) {
        const tame = withoutDeaths(world);
        const where = JSON.stringify({ policy, world });

        const translatedBy = (w: PortWorld) =>
          Effect.exit(toPredicate(policy).pipe(Effect.provide(worldLayer(w, []))));
        const evaluatedBy = (w: PortWorld) =>
          Effect.exit(
            evaluate(policy, { resource: row }).pipe(Effect.provide(worldLayer(w, []))),
          );

        const [dyingT, tameT] = [yield* translatedBy(world), yield* translatedBy(tame)];
        assert.strictEqual(labelOfTranslation(dyingT), labelOfTranslation(tameT), `translation on ${where}`);
        if (Exit.isSuccess(dyingT) && Exit.isSuccess(tameT)) {
          assert.deepStrictEqual(dyingT.value, tameT.value, `predicate on ${where}`);
        }

        const [dyingE, tameE] = [yield* evaluatedBy(world), yield* evaluatedBy(tame)];
        assert.strictEqual(labelOfEvaluation(dyingE), labelOfEvaluation(tameE), `evaluation on ${where}`);
      }
    }));
});

describe("qadi_predicates_translated_total", () => {
  it.effect("counts a successful translation", () =>
    Effect.gen(function* () {
      const counter = yield* isolatedMetrics(
        translate(P.hasRole("editor")).pipe(
          Effect.flatMap(() => Metric.value(predicatesTranslatedTotal)),
        ),
      );

      assert.strictEqual(counter.count, 1);
    }));

  it.effect("does not count a translation that fails", () =>
    Effect.gen(function* () {
      const counter = yield* isolatedMetrics(
        Effect.gen(function* () {
          const failed = yield* Effect.result(
            translate(P.hasPermission(permission("doc", "read"), { fields: ["id"] })),
          );
          assert.isTrue(failed._tag === "Failure");
          return yield* Metric.value(predicatesTranslatedTotal);
        }),
      );

      assert.strictEqual(counter.count, 0);
    }));
});

/**
 * A port that *dies* — throws out of its own Effect construction, or
 * `Effect.die`s — must reach a caller of `toPredicate` as the port's own typed
 * error, exactly as it does through `evaluate` (issue #100, BEH-QD-261). A
 * defect would sail past `Effect.retry` and `Effect.catchTag`, which only ever
 * see the typed channel.
 */
describe("BEH-QD-264: a defecting port fails translation typed, not dead", () => {
  const riskPolicy = P.hasAttribute("riskScore", M.lt(50));
  const actedPolicy = P.hasActed("onboarded", { scope: "Any" });

  const run = (policy: P.Policy, overrides: Parameters<typeof testLayer>[1]) =>
    Effect.result(
      toPredicate(policy).pipe(Effect.provide(testLayer(subjectWith({}), overrides))),
    );

  it.effect("a dying AttributeResolver surfaces as AttributeResolveError", () =>
    Effect.gen(function* () {
      const dying = scriptedPort(attributeResolverPort, () => PortReply.die(new Error("boom"))).layer;
      const r = yield* run(riskPolicy, { AttributeResolver: dying });
      assert.strictEqual(r._tag, "Failure");
      if (r._tag !== "Failure") return;
      assert.instanceOf(r.failure, AttributeResolveError);
      if (!(r.failure instanceof AttributeResolveError)) return;
      assert.strictEqual(r.failure.attribute, "riskScore");
    }));

  it.effect("a synchronously throwing AttributeResolver surfaces as AttributeResolveError", () =>
    Effect.gen(function* () {
      const throwing = scriptedPort(attributeResolverPort, () =>
        PortReply.throw(new Error("boom")),
      ).layer;
      const r = yield* run(riskPolicy, { AttributeResolver: throwing });
      assert.strictEqual(r._tag, "Failure");
      if (r._tag !== "Failure") return;
      assert.instanceOf(r.failure, AttributeResolveError);
    }));

  it.effect("a dying DecisionHistory surfaces as DecisionHistoryUnavailable", () =>
    Effect.gen(function* () {
      const dying = scriptedPort(decisionHistoryPort, () => PortReply.die(new Error("boom"))).layer;
      const r = yield* run(actedPolicy, { DecisionHistory: dying });
      assert.strictEqual(r._tag, "Failure");
      if (r._tag !== "Failure") return;
      assert.instanceOf(r.failure, DecisionHistoryUnavailable);
      if (!(r.failure instanceof DecisionHistoryUnavailable)) return;
      assert.strictEqual(r.failure.event, "onboarded");
    }));

  it.effect("a port's own typed failure is the same instance after translation", () =>
    Effect.gen(function* () {
      const original = new AttributeResolveError({ attribute: "riskScore", cause: "down" });
      const failing = Layer.succeed(AttributeResolver, {
        resolve: () => Effect.fail(original),
      });
      const r = yield* run(riskPolicy, { AttributeResolver: failing });
      assert.strictEqual(r._tag, "Failure");
      if (r._tag !== "Failure") return;
      assert.strictEqual(r.failure, original);
    }));

  it.effect("an interrupting port is never converted into a retryable error", () =>
    Effect.gen(function* () {
      const interrupting = Layer.succeed(AttributeResolver, {
        resolve: () => Effect.interrupt,
      });
      const exit = yield* Effect.exit(
        toPredicate(riskPolicy).pipe(
          Effect.provide(testLayer(subjectWith({}), { AttributeResolver: interrupting })),
        ),
      );
      assert.isTrue(Exit.isFailure(exit));
      if (!Exit.isFailure(exit)) return;
      assert.isTrue(Cause.hasInterruptsOnly(exit.cause));
    }));

  it.effect("Effect.retry sees a defecting port, and a later answer translates", () =>
    Effect.gen(function* () {
      let attempt = 0;
      const flaky = scriptedPort(attributeResolverPort, () =>
        ++attempt <= 2 ? PortReply.die(new Error("boom")) : PortReply.answer(9),
      );
      const predicate = yield* toPredicate(P.hasAttribute("riskScore", M.gte(5))).pipe(
        Effect.provide(testLayer(subjectWith({}), { AttributeResolver: flaky.layer })),
        Effect.retry(Schedule.recurs(2)),
      );
      assert.deepStrictEqual(predicate, { _tag: "True" });
      assert.strictEqual(flaky.calls.length, 3);
    }));
});

/**
 * `toPredicate`'s port reads are spans too (ADR-QD-051, BEH-QD-267): the same
 * `qadi.attribute`/`qadi.acted` the evaluator emits, under `qadi.toPredicate`,
 * annotated `qadi.interpreter: "toPredicate"` so a trace reader can tell a
 * translation's read from an evaluation's.
 */
describe("BEH-QD-267: translation's port reads are spans", () => {
  const named = (spans: ReadonlyArray<Tracer.Span>, name: string) =>
    spans.find((s) => s.name === name);

  const resolver = Layer.succeed(AttributeResolver, {
    name: "record",
    resolve: (_id: string, attribute: string) => Effect.succeed(attribute === "riskScore" ? 20 : undefined),
  });

  // INV-QD-044 under the other interpreter (C9): no span carries the value.
  it.effect("a resolved attribute's value never reaches any span under toPredicate", () =>
    Effect.gen(function* () {
      const spans: Array<Tracer.Span> = [];
      const secret = "sentinel-8f21-do-not-disclose";
      yield* toPredicate(P.hasAttribute("clearance", M.eq(M.literal(secret)))).pipe(
        Effect.provide(
          Layer.mergeAll(
            testLayer(subjectWith({ id: "u9" }), {
              AttributeResolver: Layer.succeed(AttributeResolver, {
                name: "record",
                resolve: (_id: string, attribute: string) =>
                  Effect.succeed(attribute === "clearance" ? secret : undefined),
              }),
            }),
            collectingTracer(spans),
          ),
        ),
      );

      assert.isDefined(named(spans, "qadi.attribute"));
      const rendered = spans
        .flatMap((span) => [...span.attributes.values()])
        .map((value) => String(value))
        .join(" ");
      assert.notInclude(rendered, secret);
    }));

  it.effect("a resolved attribute spans under qadi.toPredicate and records no value", () =>
    Effect.gen(function* () {
      const spans: Array<Tracer.Span> = [];
      yield* toPredicate(P.hasAttribute("riskScore", M.lt(50))).pipe(
        Effect.provide(
          Layer.mergeAll(
            testLayer(subjectWith({ id: "u9" }), { AttributeResolver: resolver }),
            collectingTracer(spans),
          ),
        ),
      );

      const span = named(spans, "qadi.attribute");
      const root = named(spans, toPredicateSpan.name);
      assert.isDefined(span);
      assert.isDefined(root);
      assert.deepStrictEqual(attributesOf(spans, "qadi.attribute"), {
        "qadi.attribute": "riskScore",
        "qadi.subject_id": "u9",
        "qadi.interpreter": "toPredicate",
        "qadi.resolved": true,
      });
      // The parent is the translation, not some ambient span.
      assert.deepStrictEqual(
        Option.map(span?.parent ?? Option.none(), (p) => p.spanId),
        Option.some(root?.spanId),
      );
    }));

  it.effect("an attribute the subject carries emits no span", () =>
    Effect.gen(function* () {
      const spans: Array<Tracer.Span> = [];
      yield* toPredicate(P.hasAttribute("riskScore", M.lt(50))).pipe(
        Effect.provide(
          Layer.mergeAll(
            testLayer(subjectWith({ attributes: { riskScore: 20 } }), { AttributeResolver: resolver }),
            collectingTracer(spans),
          ),
        ),
      );

      assert.isUndefined(named(spans, "qadi.attribute"));
    }));

  it.effect("a failing port's span still carries the question", () =>
    Effect.gen(function* () {
      const spans: Array<Tracer.Span> = [];
      const failing = scriptedPort(attributeResolverPort, () => PortReply.fail("down")).layer;
      yield* Effect.result(
        toPredicate(P.hasAttribute("riskScore", M.lt(50))).pipe(
          Effect.provide(
            Layer.mergeAll(
              testLayer(subjectWith({ id: "u9" }), { AttributeResolver: failing }),
              collectingTracer(spans),
            ),
          ),
        ),
      );

      assert.deepStrictEqual(attributesOf(spans, "qadi.attribute"), {
        "qadi.attribute": "riskScore",
        "qadi.subject_id": "u9",
        "qadi.interpreter": "toPredicate",
      });
    }));

  it.effect("a history question spans as qadi.acted, scoped to Any", () =>
    Effect.gen(function* () {
      const spans: Array<Tracer.Span> = [];
      yield* toPredicate(P.hasActed("onboarded", { scope: "Any" })).pipe(
        Effect.provide(
          Layer.mergeAll(
            testLayer(subjectWith({ id: "u9" }), { DecisionHistory: acted }),
            collectingTracer(spans),
          ),
        ),
      );

      assert.deepStrictEqual(attributesOf(spans, "qadi.acted"), {
        "qadi.subject_id": "u9",
        "qadi.event": "onboarded",
        "qadi.scope": "Any",
        "qadi.interpreter": "toPredicate",
        "qadi.answer": "Acted",
      });
    }));
});

/**
 * A refusal depends on the tree alone (BEH-QD-266). Each case is the shape
 * ARCH-01's E8 found diverging from the evaluator, kept as a named test because a
 * seeded property sample is not evidence a reader can check by eye. Translation
 * asking no port a constant has already decided (BEH-QD-265) is stated against
 * both interpreters at once in `ShortCircuit.test.ts`.
 */
describe("BEH-QD-266: a refusal depends on the tree alone", () => {
  const throwing = scriptedPort(attributeResolverPort, () => PortReply.fail("down")).layer;

  const outcomeFor = (
    policy: P.Policy,
    subject: ReturnType<typeof subjectWith>,
    options?: { readonly action?: string },
  ) =>
    Effect.result(
      toPredicate(policy, options).pipe(
        Effect.provide(testLayer(subject, { AttributeResolver: throwing })),
      ),
    );

  it.effect("an untranslatable node refuses for the subject a constant would have decided", () =>
    Effect.gen(function* () {
      // For an editor the role alone decides this anyOf, so a walk that pruned
      // before it refused would translate it. It must refuse for everyone.
      const policy = P.anyOf([P.hasRole("editor"), P.hasRelationship("owner")]);
      for (const subject of [tenant, subjectWith({})]) {
        const r = yield* outcomeFor(policy, subject);
        assert.strictEqual(r._tag, "Failure");
        if (r._tag !== "Failure") return;
        assert.instanceOf(r.failure, PolicyNotTranslatable);
        if (!(r.failure instanceof PolicyNotTranslatable)) return;
        assert.strictEqual(r.failure.policyTag, "HasRelationship");
      }
    }));

  it.effect("a refusal anywhere wins over a port fault earlier in the tree", () =>
    Effect.gen(function* () {
      const policy = P.allOf([P.hasAttribute("riskScore", M.gte(1)), P.hasCustom("x")]);
      const r = yield* outcomeFor(policy, tenant);
      assert.strictEqual(r._tag, "Failure");
      if (r._tag !== "Failure") return;
      assert.instanceOf(r.failure, PolicyNotTranslatable);
      if (!(r.failure instanceof PolicyNotTranslatable)) return;
      assert.strictEqual(r.failure.policyTag, "HasCustom");
    }));

  it.effect("a missing action is raised on reach, not statically", () =>
    Effect.gen(function* () {
      // Not reached: a constant already decided, so no action was needed.
      const unreached = yield* outcomeFor(
        P.anyOf([P.hasRole("editor"), P.hasAction("read")]),
        tenant,
      );
      assert.deepStrictEqual(unreached._tag === "Success" ? unreached.success : undefined, {
        _tag: "True",
      });
      const alsoUnreached = yield* outcomeFor(
        P.allOf([P.hasRole("admin"), P.hasAction("read")]),
        tenant,
      );
      assert.deepStrictEqual(alsoUnreached._tag === "Success" ? alsoUnreached.success : undefined, {
        _tag: "False",
      });

      // Reached: nothing decided first, so the evaluator fails here too.
      const reached = yield* outcomeFor(
        P.allOf([P.hasRole("editor"), P.hasAction("read")]),
        tenant,
      );
      assert.strictEqual(reached._tag, "Failure");
      if (reached._tag !== "Failure") return;
      assert.instanceOf(reached.failure, MissingAction);
      if (!(reached.failure instanceof MissingAction)) return;
      assert.strictEqual(reached.failure.expected, "read");
    }));
});

/**
 * The refusal's *reason* is part of what a caller reads when a policy cannot
 * become a filter (BEH-QD-123), and the plan/run split moved every sentence out of
 * the walk and into `compile`. Pinned verbatim, with the tag, so a rewording is a
 * deliberate edit and not a silent one.
 */
describe("BEH-QD-123: each refusal names its node and says why", () => {
  const refusal = (policy: P.Policy) =>
    Effect.map(Effect.result(translate(policy)), (r) => {
      if (r._tag !== "Failure" || !(r.failure instanceof PolicyNotTranslatable)) {
        throw new Error("expected a PolicyNotTranslatable failure");
      }
      return { policyTag: r.failure.policyTag, reason: r.failure.reason };
    });

  const cases: ReadonlyArray<readonly [string, P.Policy, string, string]> = [
    [
      "a matcher that reads the resource",
      P.hasAttribute("owner", M.eq(M.resource("ownerId"))),
      "HasAttribute",
      "the matcher compares against the resource, which is a column",
    ],
    [
      "a resource matcher with no predicate form",
      P.hasResourceAttribute("name", M.exists()),
      "HasResourceAttribute",
      "matcher 'Exists' on column 'name' has no predicate form",
    ],
    [
      "a resource-scoped acted question",
      P.hasActed("approved", { scope: "Resource" }),
      "HasActed",
      "a resource-scoped history question is keyed by the row",
    ],
    [
      "a resource-scoped not-acted question",
      P.hasNotActed("approved", { scope: "Resource" }),
      "HasNotActed",
      "a resource-scoped history question is keyed by the row",
    ],
    [
      "a relationship",
      P.hasRelationship("owner"),
      "HasRelationship",
      "a relationship is keyed by the row's id and cannot fold",
    ],
    [
      "a custom predicate",
      P.hasCustom("isOwner"),
      "HasCustom",
      "'isOwner' is opaque, externally-registered logic and cannot be reduced to a resource-independent expression",
    ],
    [
      "a signature",
      P.hasSignature("approved"),
      "HasSignature",
      "a signature is looked up through an external port and cannot fold into a resource-independent expression",
    ],
    [
      "an obligation",
      P.obliged(obligation("log", { channel: "audit" }), P.hasRole("editor")),
      "Obliged",
      "a predicate cannot carry an obligation, and rows would be handed over with it unmet",
    ],
    [
      "a field restriction",
      P.hasPermission(permission("doc", "read"), { fields: ["id"] }),
      "HasPermission",
      "the policy restricts visible fields, and a predicate selects rows rather than columns",
    ],
  ];

  for (const [name, policy, policyTag, reason] of cases) {
    it.effect(`${name} refuses with the ${policyTag} tag and its reason`, () =>
      Effect.gen(function* () {
        assert.deepStrictEqual(yield* refusal(policy), { policyTag, reason });
      }));
  }

  it.effect("a refusal inside not, a label, or a rule table is still that node's refusal", () =>
    Effect.gen(function* () {
      for (const policy of [
        P.not(P.hasRelationship("owner")),
        P.labeled("l", P.hasRelationship("owner")),
        P.rules([P.permitWhen(P.hasRelationship("owner"))]),
        P.allOf([P.hasRole("editor"), P.hasRelationship("owner")]),
        P.anyOf([P.hasRole("editor"), P.hasRelationship("owner")]),
      ]) {
        const r = yield* refusal(policy);
        assert.strictEqual(r.policyTag, "HasRelationship");
      }
    }));

  it.effect("the first refusal in declaration order wins", () =>
    Effect.gen(function* () {
      const r = yield* refusal(P.allOf([P.hasCustom("a"), P.hasRelationship("owner")]));
      assert.strictEqual(r.policyTag, "HasCustom");
      const s = yield* refusal(
        P.rules([P.permitWhen(P.hasRelationship("owner")), P.denyWhen(P.hasCustom("a"))]),
      );
      assert.strictEqual(s.policyTag, "HasRelationship");
    }));
});

describe("qadi.toPredicate names the translation it was asked", () => {
  it.effect("annotates the subject, the policy tag and the predicate it produced", () =>
    Effect.gen(function* () {
      const spans: Array<Tracer.Span> = [];
      yield* toPredicate(P.hasRole("editor")).pipe(
        Effect.provide(Layer.mergeAll(testLayer(subjectWith({ id: "u9", roles: ["editor"] })), collectingTracer(spans))),
      );

      assert.deepStrictEqual(attributesOf(spans, toPredicateSpan.name), {
        ...encodeSpan(toPredicateSpan.question, {
          subjectId: "u9",
          policyTag: "HasRole",
        }),
        ...encodeSpan(toPredicateSpan.answer, { predicateTag: "True" }),
      });
    }));
});

describe("translation carries a deny row that cannot be established (ADR-QD-214)", () => {
  const member = subjectWith({ id: "u-1", roles: ["member"] });
  const memberPermit = P.permitWhen(P.hasRole("member"));
  /** An acted question the default history cannot answer: `Unknown`, so a deny row over it is unestablished. */
  const flagged = P.hasActed("flagged", { scope: "Any" });
  const COMBININGS: ReadonlyArray<P.Combining> = ["DenyOverrides", "FirstApplicable", "PermitOverrides"];

  const translated = (policy: P.Policy) =>
    toPredicate(policy).pipe(Effect.provide(testLayer(member)));

  it.effect("an unestablished deny row settles a table to False under the algorithms that deny first", () =>
    Effect.gen(function* () {
      for (const combining of ["DenyOverrides", "FirstApplicable"] as const) {
        const predicate = yield* translated(P.rules([P.denyWhen(flagged), memberPermit], { combining }));
        assert.deepStrictEqual(predicate, { _tag: "False" }, combining);
      }
    }));

  it.effect("under PermitOverrides the permit row still wins", () =>
    Effect.gen(function* () {
      const predicate = yield* translated(
        P.rules([P.denyWhen(flagged), memberPermit], { combining: "PermitOverrides" }),
      );
      assert.deepStrictEqual(predicate, { _tag: "True" });
    }));

  it.effect("not over an unestablished answer stays unestablished: it refuses, as evaluate does", () =>
    Effect.gen(function* () {
      const table = P.rules([P.permitWhen(P.not(flagged))]);
      const predicate = yield* translated(table);
      assert.deepStrictEqual(predicate, { _tag: "False" });
      const decision = yield* evaluate(table, { resource: { id: "r1" } }).pipe(
        Effect.provide(testLayer(member)),
      );
      assert.isFalse(isAllowed(decision));
    }));

  /** A history that records every question it is asked and answers `Unknown`. */
  const countingHistory = (asked: Array<string>) =>
    testLayer(member, {
      DecisionHistory: scriptedPort(decisionHistoryPort, (query) => {
        asked.push(query.event);
        return PortReply.answer("Unknown" as const);
      }).layer,
    });

  const tables: ReadonlyArray<(combining: P.Combining) => P.Policy> = [
    (combining) =>
      P.rules(
        [P.denyWhen(P.hasActed("never", { scope: "Any" })), P.denyWhen(P.hasNotActed("never", { scope: "Any" }))],
        { combining },
      ),
    (combining) => P.rules([P.denyWhen(flagged), memberPermit], { combining }),
    (combining) =>
      P.rules([memberPermit, P.permitWhen(flagged), P.denyWhen(P.hasActed("other", { scope: "Any" }))], { combining }),
    (combining) =>
      P.rules([P.permitWhen(flagged), P.denyWhen(P.hasActed("other", { scope: "Any" })), memberPermit], { combining }),
  ];

  it.effect("translation asks the history exactly as often as the walk does", () =>
    Effect.gen(function* () {
      for (const make of tables) {
        for (const combining of COMBININGS) {
          const policy = make(combining);
          const translatedAsked: Array<string> = [];
          yield* toPredicate(policy).pipe(Effect.provide(countingHistory(translatedAsked)));
          const evaluatedAsked: Array<string> = [];
          yield* evaluate(policy, { resource: { id: "r1" } }).pipe(
            Effect.provide(countingHistory(evaluatedAsked)),
          );
          assert.deepStrictEqual(translatedAsked, evaluatedAsked, `${combining}: ${JSON.stringify(policy)}`);
        }
      }
    }));

  /** One cell of the `level` column, or no `level` key at all. */
  const cell = (level: unknown): Readonly<Record<string, unknown>> => ({ id: "r1", ownerId: "u-2", level });
  const withoutLevel: Readonly<Record<string, unknown>> = { id: "r1", ownerId: "u-2" };

  /** Asserts, per row, that the translation admits exactly what `evaluate` allows and what is written here. */
  const admitsAs = (
    policy: P.Policy,
    expected: ReadonlyArray<readonly [name: string, row: Readonly<Record<string, unknown>>, admits: boolean]>,
  ) =>
    Effect.gen(function* () {
      const predicate = yield* translated(policy);
      for (const [name, row, admits] of expected) {
        assert.strictEqual(evaluatePredicate(predicate, row), admits, `predicate on ${name}`);
        const decision = yield* evaluate(policy, { resource: row }).pipe(Effect.provide(testLayer(member)));
        assert.strictEqual(isAllowed(decision), admits, `evaluate on ${name}`);
      }
    });

  const denyLevel = (matcher: M.Matcher) =>
    P.rules([P.denyWhen(P.hasResourceAttribute("level", matcher)), memberPermit], {
      combining: "DenyOverrides",
    });

  it.effect("a cell that cannot be compared to a finite bound refuses a deny row, and a missing key does not", () =>
    admitsAs(denyLevel(M.gte(3)), [
      ["level 1", cell(1), true],
      ["no level key", withoutLevel, true],
      ["level 4", cell(4), false],
      ["level null", cell(null), false],
      ['level "3"', cell("3"), false],
      ["level NaN", cell(Number.NaN), false],
    ]));

  it.effect("the same holds over lt", () =>
    admitsAs(denyLevel(M.lt(3)), [
      ["level 1", cell(1), false],
      ["no level key", withoutLevel, true],
      ["level 4", cell(4), true],
      ["level null", cell(null), false],
      ['level "3"', cell("3"), false],
      ["level NaN", cell(Number.NaN), false],
    ]));

  it.effect("no cell is undetermined under eq: a value that differs only does not apply", () =>
    admitsAs(denyLevel(M.eq(M.literal(3))), [
      ["level 3", cell(3), false],
      ["level 4", cell(4), true],
      ["level null", cell(null), true],
      ['level "3"', cell("3"), true],
      ["no level key", withoutLevel, true],
    ]));

  it.effect("a reference the subject does not carry makes every present cell undetermined", () =>
    admitsAs(
      P.rules([P.denyWhen(P.hasResourceAttribute("ownerId", M.eq(M.subject("manager")))), memberPermit], {
        combining: "DenyOverrides",
      }),
      [
        ["an owner", { id: "r1", ownerId: "u-2" }, false],
        ["a null owner", { id: "r1", ownerId: null }, false],
        ["no owner key", { id: "r1" }, true],
      ],
    ));

  it.effect("a non-finite bound makes every present cell undetermined", () =>
    Effect.gen(function* () {
      for (const matcher of [M.gte(Number.NaN), M.gte(Number.POSITIVE_INFINITY), M.lt(Number.NEGATIVE_INFINITY)]) {
        yield* admitsAs(denyLevel(matcher), [
          ["level 1", cell(1), false],
          ["level null", cell(null), false],
          ["no level key", withoutLevel, true],
        ]);
      }
    }));

  it.effect("at the bound: a cell equal to gte(3) is held, one equal to lt(3) is not", () =>
    Effect.gen(function* () {
      yield* admitsAs(denyLevel(M.gte(3)), [["level 3", cell(3), false]]);
      yield* admitsAs(denyLevel(M.lt(3)), [["level 3", cell(3), true]]);
    }));

  it.effect("precision: cells beside the bound agree with evaluate", () =>
    admitsAs(denyLevel(M.gte(3)), [
      ["2.9999999", cell(2.9999999), true],
      ["-0", cell(-0), true],
      ["Number.MAX_VALUE", cell(Number.MAX_VALUE), false],
      ["NaN", cell(Number.NaN), false],
      ["Infinity", cell(Number.POSITIVE_INFINITY), false],
    ]));

  it.effect("a permit row that cannot be established does not apply, and stays false", () =>
    admitsAs(P.rules([P.permitWhen(P.hasResourceAttribute("level", M.gte(3)))]), [
      ["level 4", cell(4), true],
      ["level 1", cell(1), false],
      ["level null", cell(null), false],
      ["no level key", withoutLevel, false],
    ]));
});

describe("a table's formulas admit exactly the rows evaluate allows, cell by cell (ADR-QD-214)", () => {
  const member = subjectWith({ id: "u-1", roles: ["member"] });
  const COMBININGS: ReadonlyArray<P.Combining> = ["DenyOverrides", "FirstApplicable", "PermitOverrides"];
  /** Held, not held, and not comparable to `gte(3)`: the three answers a column cell can give. */
  const CELL_VALUES: ReadonlyArray<unknown> = [4, 1, null];
  const column = (index: number): string => `c${index}`;
  const over = (index: number) => P.hasResourceAttribute(column(index), M.gte(3));

  /** Every assignment of the three cell values to `width` columns. */
  const assignments = (width: number): ReadonlyArray<ReadonlyArray<unknown>> =>
    Array.from({ length: width }, (_, i) => i).reduce<ReadonlyArray<ReadonlyArray<unknown>>>(
      (heads) => heads.flatMap((head) => CELL_VALUES.map((value) => [...head, value])),
      [[]],
    );

  const rowOf = (values: ReadonlyArray<unknown>): Readonly<Record<string, unknown>> =>
    Object.fromEntries([["id", "r1"], ...values.map((value, i) => [column(i), value] as const)]);

  /** Both readers over every assignment; returns how many rows were admitted and refused. */
  const agree = (policy: P.Policy, width: number, label: string) =>
    Effect.gen(function* () {
      const predicate = yield* toPredicate(policy).pipe(Effect.provide(testLayer(member)));
      let admitted = 0;
      let refused = 0;
      for (const values of assignments(width)) {
        const row = rowOf(values);
        const decision = yield* evaluate(policy, { resource: row }).pipe(Effect.provide(testLayer(member)));
        const admits = evaluatePredicate(predicate, row);
        assert.strictEqual(admits, isAllowed(decision), `${label} on ${JSON.stringify(values)}`);
        if (admits) admitted += 1;
        else refused += 1;
      }
      return { admitted, refused };
    });

  it.effect("four rows of every effect order, under every combining", () =>
    Effect.gen(function* () {
      let admitted = 0;
      let refused = 0;
      for (const combining of COMBININGS) {
        for (let mask = 0; mask < 16; mask += 1) {
          const rows = [0, 1, 2, 3].map((i) =>
            (mask >> i) % 2 === 1 ? P.denyWhen(over(i)) : P.permitWhen(over(i)),
          );
          const result = yield* agree(P.rules(rows, { combining }), 4, `${combining} ${mask.toString(2)}`);
          admitted += result.admitted;
          refused += result.refused;
        }
      }
      assert.isAbove(admitted, 0, "some rows are admitted");
      assert.isAbove(refused, 0, "some rows are refused");
    }));

  // A table's `cannot` is read only by what it is nested in, so a root table never shows it.
  it.effect("a table that cannot be established, inside a deny row, refuses as evaluate does", () =>
    Effect.gen(function* () {
      for (const inner of COMBININGS) {
        for (let mask = 0; mask < 8; mask += 1) {
          const rows = [0, 1, 2].map((i) =>
            (mask >> i) % 2 === 1 ? P.denyWhen(over(i)) : P.permitWhen(over(i)),
          );
          const nested = P.rules(rows, { combining: inner });
          // Beside a fourth cell, so the table is one conjunct whose own answer can differ from the whole's.
          for (const [shape, condition] of [
            ["alone", nested],
            ["allOf", P.allOf([nested, over(3)])],
          ] as const) {
            const table = P.rules([P.denyWhen(condition), P.permitWhen(P.hasRole("member"))], {
              combining: "DenyOverrides",
            });
            yield* agree(table, 4, `${inner} ${mask.toString(2)} ${shape} inside a deny row`);
          }
        }
      }
    }));

  it.effect("a deny row over anyOf or allOf of two cells, under every combining", () =>
    Effect.gen(function* () {
      for (const combining of COMBININGS) {
        for (const [name, condition] of [
          ["anyOf", P.anyOf([over(0), over(1)])],
          ["allOf", P.allOf([over(0), over(1)])],
        ] as const) {
          yield* agree(
            P.rules([P.denyWhen(condition), P.permitWhen(P.hasRole("member"))], { combining }),
            2,
            `${combining} ${name}`,
          );
        }
      }
    }));

  /** Every bound a range comparison (`Gte`, `Lt`) in the formula carries. */
  const comparedValues = (predicate: Predicate): ReadonlyArray<unknown> =>
    predicate._tag === "Compare"
      ? predicate.op === "Gte" || predicate.op === "Lt"
        ? [predicate.value]
        : []
      : "predicates" in predicate
        ? predicate.predicates.flatMap(comparedValues)
        : "predicate" in predicate
          ? comparedValues(predicate.predicate)
          : [];

  it.effect("a range bound that is not a finite number never reaches the formula", () =>
    Effect.gen(function* () {
      for (const matcher of [M.gte(Number.NaN), M.gte(Number.POSITIVE_INFINITY), M.lt(Number.NEGATIVE_INFINITY)]) {
        const policy = P.rules(
          [P.denyWhen(P.hasResourceAttribute("c0", matcher)), P.permitWhen(P.hasRole("member"))],
          { combining: "DenyOverrides" },
        );
        const predicate = yield* toPredicate(policy).pipe(Effect.provide(testLayer(member)));
        for (const value of comparedValues(predicate)) {
          assert.isTrue(Number.isFinite(value), `a range bound ${String(value)}`);
        }
      }
    }));
});
