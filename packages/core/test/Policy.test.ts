import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import * as FastCheck from "fast-check";
import * as M from "../src/Matcher.ts";
import { Obligation, obligation, unionObligations } from "../src/Obligation.ts";
import { permission } from "../src/Permission.ts";
import * as P from "../src/Policy.ts";
import { MAX_DECODE_DEPTH } from "../src/UntrustedDecode.ts";
import { policyArbitrary, sharedPolicyArbitrary } from "./helpers.ts";

describe("Policy combinators", () => {
  it("allOf defaults to Intersection — least privilege for a conjunction", () => {
    const policy = P.allOf([P.hasRole("a"), P.hasRole("b")]);
    assert.strictEqual(policy._tag, "AllOf");
    if (policy._tag !== "AllOf") return;
    assert.strictEqual(policy.fieldStrategy, "Intersection");
  });

  it("anyOf defaults to First — short-circuiting", () => {
    const policy = P.anyOf([P.hasRole("a")]);
    assert.strictEqual(policy._tag, "AnyOf");
    if (policy._tag !== "AnyOf") return;
    assert.strictEqual(policy.fieldStrategy, "First");
  });

  it("explicit fieldStrategy overrides the default", () => {
    const policy = P.anyOf([P.hasRole("a")], { fieldStrategy: "Union" });
    assert.strictEqual(policy._tag, "AnyOf");
    if (policy._tag !== "AnyOf") return;
    assert.strictEqual(policy.fieldStrategy, "Union");
  });

  it("anyOfRoles builds an AnyOf of HasRole", () => {
    const policy = P.anyOfRoles(["admin", "editor"]);
    assert.strictEqual(policy._tag, "AnyOf");
    if (policy._tag !== "AnyOf") return;
    assert.strictEqual(policy.policies.length, 2);
    assert.deepStrictEqual(
      policy.policies.map((p) => (p._tag === "HasRole" ? p.role : "?")),
      ["admin", "editor"],
    );
  });

  it("allOfRoles builds an AllOf of HasRole — the allOf mirror of anyOfRoles", () => {
    const policy = P.allOfRoles(["admin", "editor"]);
    assert.strictEqual(policy._tag, "AllOf");
    if (policy._tag !== "AllOf") return;
    assert.strictEqual(policy.policies.length, 2);
    assert.deepStrictEqual(
      policy.policies.map((p) => (p._tag === "HasRole" ? p.role : "?")),
      ["admin", "editor"],
    );
  });

  it("labeled wraps a policy with a name", () => {
    const policy = P.labeled("four-eyes", P.hasRole("approver"));
    assert.strictEqual(policy._tag, "Labeled");
    if (policy._tag !== "Labeled") return;
    assert.strictEqual(policy.label, "four-eyes");
  });

  it("not wraps a policy", () => {
    const policy = P.not(P.hasRole("suspended"));
    assert.strictEqual(policy._tag, "Not");
  });

  it("hasAction carries the verb and fields", () => {
    const policy = P.hasAction("write", { fields: ["body"] });
    assert.strictEqual(policy._tag, "HasAction");
    if (policy._tag !== "HasAction") return;
    assert.strictEqual(policy.action, "write");
    assert.deepStrictEqual(policy.fields, ["body"]);
  });

  it("obliged wraps a policy with a duty", () => {
    const policy = P.obliged(obligation("log-access", { level: "audit" }), P.hasRole("a"));
    assert.strictEqual(policy._tag, "Obliged");
    if (policy._tag !== "Obliged") return;
    assert.strictEqual(policy.obligation.id, "log-access");
    assert.deepStrictEqual(policy.obligation.attributes, { level: "audit" });
    assert.isFalse(policy.obligation.advisory);
  });

  it("an obligation defaults to binding with no attributes", () => {
    // The safe default: a duty binds unless its author says it may be ignored.
    const o = obligation("notify");
    assert.deepStrictEqual(o, { id: "notify", attributes: {}, advisory: false });
    assert.isTrue(obligation("hint", {}, { advisory: true }).advisory);
  });

  it("history policies default to Resource scope", () => {
    const acted = P.hasActed("raised");
    const notActed = P.hasNotActed("raised", { scope: "Any" });
    assert.strictEqual(acted._tag, "HasActed");
    assert.strictEqual(notActed._tag, "HasNotActed");
    if (acted._tag !== "HasActed" || notActed._tag !== "HasNotActed") return;
    assert.strictEqual(acted.scope, "Resource");
    assert.strictEqual(notActed.scope, "Any");
  });

  it("hasNotActed is a distinct variant, not a Not wrapper", () => {
    // If this ever becomes `not(hasActed(...))`, the node and the reason a reader sees
    // for the negative question change — ADR-QD-020, as amended by ADR-QD-215 (both
    // refuse under an unwired port). The schema is what holds the distinction.
    assert.strictEqual(P.hasNotActed("raised")._tag, "HasNotActed");
    assert.notStrictEqual(P.hasNotActed("raised")._tag, "Not");
  });

  it("hasRole carries fields — RH-01: parity with its eight sibling leaf tags", () => {
    const policy = P.hasRole("approver", { fields: ["id"] });
    assert.strictEqual(policy._tag, "HasRole");
    if (policy._tag !== "HasRole") return;
    assert.strictEqual(policy.role, "approver");
    assert.deepStrictEqual(policy.fields, ["id"]);
  });

  it("hasRelationship carries depth and fields", () => {
    const policy = P.hasRelationship("owner", { depth: 3, fields: ["title"] });
    assert.strictEqual(policy._tag, "HasRelationship");
    if (policy._tag !== "HasRelationship") return;
    assert.strictEqual(policy.depth, 3);
    assert.deepStrictEqual(policy.fields, ["title"]);
  });

  it("hasCustom carries its name, params and fields", () => {
    const policy = P.hasCustom("isOwner", { threshold: 5 }, { fields: ["id"] });
    assert.strictEqual(policy._tag, "HasCustom");
    if (policy._tag !== "HasCustom") return;
    assert.strictEqual(policy.name, "isOwner");
    assert.deepStrictEqual(policy.params, { threshold: 5 });
    assert.deepStrictEqual(policy.fields, ["id"]);
  });

  it("hasCustom omits params rather than setting it to undefined", () => {
    // `fieldsKey`'s own reasoning applies here too: an omitted optional key
    // keeps encode/decode an exact identity, so a hand-built policy and one
    // that round-tripped through JSON are `deepStrictEqual`.
    const policy = P.hasCustom("isOwner");
    assert.isFalse(Object.hasOwn(policy, "params"));
  });
});

describe("Obligation", () => {
  it.effect("the Obligation schema rejects a malformed payload via decode", () =>
    Effect.gen(function* () {
      // CONFIRMED (empirically, against this Effect version): the *real*
      // `Schema.Struct({ id, attributes, advisory })` correctly rejects
      // malformed input on every case below. The passthrough ticket 02
      // described is a property of the *mutant* — `Schema.Struct({})`, the
      // empty struct a Stryker mutation substitutes for it — which does
      // accept anything object-shaped; the real schema does not. See the
      // "Answer" section of issue 15 for the full empirical trace.
      const missingId = yield* Effect.result(
        Schema.decodeUnknownEffect(Obligation)({ attributes: {}, advisory: false }),
      );
      assert.strictEqual(missingId._tag, "Failure");

      const wrongTypes = yield* Effect.result(
        Schema.decodeUnknownEffect(Obligation)({
          id: 123,
          attributes: "not a record",
          advisory: "yes",
        }),
      );
      assert.strictEqual(wrongTypes._tag, "Failure");

      const empty = yield* Effect.result(Schema.decodeUnknownEffect(Obligation)({}));
      assert.strictEqual(empty._tag, "Failure");

      // The positive control: a well-formed payload still decodes.
      const ok = yield* Effect.result(
        Schema.decodeUnknownEffect(Obligation)({ id: "x", attributes: {}, advisory: false }),
      );
      assert.strictEqual(ok._tag, "Success");
    }));

  it("unionObligations dedups by value across multi-element sets, not just 0-or-1-element ones", () => {
    // `out.some(...)` vs `out.every(...)` only disagree once `out` holds more
    // than one element with mixed match results — every existing exercise of
    // this merge (directly or through `AllOf`) used sets of size <= 1, where
    // `some` and `every` coincide.
    const p = obligation("p");
    const q = obligation("q");
    const r = obligation("r");

    // `q` is reached through both sides — a diamond — and must appear once.
    assert.deepStrictEqual(unionObligations([p, q], [q, r]), [p, q, r]);

    // Order matters for the same reason: `a`'s elements come first, and only
    // genuinely new elements of `b` are appended, in `b`'s order.
    assert.deepStrictEqual(unionObligations([r, q], [p, q]), [r, q, p]);
  });
});

describe("Policy serialization", () => {
  const roundTrip = (policy: P.Policy) =>
    Effect.flatMap(P.toJson(policy), (json) => P.fromJson(json));

  it.effect("REGRESSION: anyOf Union fieldStrategy survives a round trip", () =>
    Effect.gen(function* () {
      // The predecessor dropped fieldStrategy when serializing, so a policy
      // stored and reloaded silently narrowed visibility from ["title",
      // "author"] to ["title"]. This is the defect the schema-derived codec
      // exists to prevent.
      const policy = P.anyOf(
        [
          P.hasPermission(permission("doc", "read"), { fields: ["title"] }),
          P.hasPermission(permission("doc", "meta"), { fields: ["author"] }),
        ],
        { fieldStrategy: "Union" },
      );

      const restored = yield* roundTrip(policy);
      assert.deepStrictEqual(restored, policy);
      if (restored._tag !== "AnyOf") return;
      assert.strictEqual(restored.fieldStrategy, "Union");
    }));

  it.effect("round-trips a deeply nested tree", () =>
    Effect.gen(function* () {
      const policy = P.allOf(
        [
          P.labeled(
            "outer",
            P.not(
              P.anyOf([
                P.hasRole("admin"),
                P.hasAttribute("level", M.gte(3), { fields: ["a", "b"] }),
                P.hasResourceAttribute("state", M.eq(M.literal("open"))),
                P.hasRelationship("owner", { depth: 2 }),
                P.hasAction("write", { fields: ["body"] }),
                P.obliged(obligation("log", { who: "x" }), P.hasRole("auditor")),
                P.hasActed("raised", { scope: "Any" }),
                P.hasNotActed("approved", { fields: ["id"] }),
              ]),
            ),
          ),
          P.hasPermission(permission("doc", "write")),
        ],
        { fieldStrategy: "Union" },
      );

      assert.deepStrictEqual(yield* roundTrip(policy), policy);
    }));

  it.effect("round-trips an empty allOf/anyOf/rules — the property generator's minLength:1 never exercises these", () =>
    Effect.gen(function* () {
      const emptyAllOf = P.allOf([]);
      const restoredAllOf = yield* roundTrip(emptyAllOf);
      assert.deepStrictEqual(restoredAllOf, emptyAllOf);
      assert.strictEqual(restoredAllOf._tag, "AllOf");
      if (restoredAllOf._tag === "AllOf") {
        assert.deepStrictEqual(restoredAllOf.policies, []);
      }

      const emptyAnyOf = P.anyOf([]);
      const restoredAnyOf = yield* roundTrip(emptyAnyOf);
      assert.deepStrictEqual(restoredAnyOf, emptyAnyOf);
      assert.strictEqual(restoredAnyOf._tag, "AnyOf");
      if (restoredAnyOf._tag === "AnyOf") {
        assert.deepStrictEqual(restoredAnyOf.policies, []);
      }

      const emptyRules = P.rules([]);
      const restoredRules = yield* roundTrip(emptyRules);
      assert.deepStrictEqual(restoredRules, emptyRules);
      assert.strictEqual(restoredRules._tag, "Rules");
      if (restoredRules._tag === "Rules") {
        assert.deepStrictEqual(restoredRules.rules, []);
      }
    }));

  it.effect("round-trips a Rules table, including each row's condition and effect", () =>
    Effect.gen(function* () {
      // `RuleStruct` is the codec's one untagged struct (a `Rule` is a row, not
      // a policy variant), and unlike every other node's fields it had no
      // direct round-trip test — only the property generator reached it, by
      // chance rather than by name.
      const policy = P.rules(
        [
          P.denyWhen(P.hasRole("suspended")),
          P.permitWhen(P.hasPermission(permission("doc", "read"))),
        ],
        { combining: "DenyOverrides" },
      );

      const restored = yield* roundTrip(policy);
      assert.deepStrictEqual(restored, policy);
      if (restored._tag !== "Rules") return;
      assert.strictEqual(restored.rules.length, 2);
      assert.strictEqual(restored.rules[0]?.effect, "Deny");
      assert.deepStrictEqual(restored.rules[0]?.condition, P.hasRole("suspended"));
      assert.strictEqual(restored.rules[1]?.effect, "Permit");
      assert.deepStrictEqual(
        restored.rules[1]?.condition,
        P.hasPermission(permission("doc", "read")),
      );
    }));

  it.effect("hasRelationship omits depth — not `depth: undefined` — when none is given, and it survives either way through JSON", () =>
    Effect.gen(function* () {
      // The `fieldsKey` case (below, via `hasAction("write", { fields:
      // ["body"] })` elsewhere in this file) already gets a round trip; the
      // analogous `depthKey` omission never did. `depthKey`'s ternary
      // condition, mutated to always take the "else" branch, would spread
      // `{ depth: undefined }` into every `HasRelationship` unconditionally —
      // an own property present with value `undefined`, not an absent key.
      const withoutDepth = P.hasRelationship("owner");
      if (withoutDepth._tag !== "HasRelationship") return;
      assert.isFalse(Object.hasOwn(withoutDepth, "depth"));
      assert.deepStrictEqual(yield* roundTrip(withoutDepth), withoutDepth);

      const withDepth = P.hasRelationship("owner", { depth: 2 });
      if (withDepth._tag !== "HasRelationship") return;
      assert.isTrue(Object.hasOwn(withDepth, "depth"));
      assert.strictEqual(withDepth.depth, 2);
      assert.deepStrictEqual(yield* roundTrip(withDepth), withDepth);
    }));

  it.effect("round-trips HasSignature, with and without signerRole", () =>
    Effect.gen(function* () {
      // HasSignature had zero codec round-trip coverage anywhere in this
      // suite: the property generator's leaf cases omitted it entirely, so
      // neither a hand-written nor a generated test ever exercised
      // encode -> decode -> equals for this tag. `signerRole`'s omission
      // mirrors `hasRelationship`'s `depth` and `hasCustom`'s `params`: an
      // absent key, not a key set to `undefined`, is what must survive.
      const withoutSignerRole = P.hasSignature("approved");
      if (withoutSignerRole._tag !== "HasSignature") return;
      assert.isFalse(Object.hasOwn(withoutSignerRole, "signerRole"));
      assert.strictEqual(withoutSignerRole.scope, "Resource");
      assert.deepStrictEqual(yield* roundTrip(withoutSignerRole), withoutSignerRole);

      const withSignerRole = P.hasSignature("witnessed", {
        scope: "Any",
        signerRole: "quality-reviewer",
        fields: ["signedAt"],
      });
      if (withSignerRole._tag !== "HasSignature") return;
      assert.isTrue(Object.hasOwn(withSignerRole, "signerRole"));
      assert.strictEqual(withSignerRole.signerRole, "quality-reviewer");
      assert.strictEqual(withSignerRole.scope, "Any");
      assert.deepStrictEqual(yield* roundTrip(withSignerRole), withSignerRole);
    }));

  it.effect("round-trips every matcher variant", () =>
    Effect.gen(function* () {
      const matchers: ReadonlyArray<M.Matcher> = [
        M.eq(M.literal(1)),
        M.eq(M.subject("dept")),
        M.eq(M.subjectId()),
        M.eq(M.resource("owner")),
        M.eq(M.action()),
        M.dominates(M.subject("clearance")),
        M.neq(M.literal("x")),
        M.inArray([1, 2, 3]),
        M.exists(),
        M.gte(5),
        M.lt(10),
        M.contains("needle"),
        M.fieldMatch("nested", M.exists()),
        M.someMatch(M.gte(1)),
        M.everyMatch(M.lt(9)),
        M.size(M.gte(2)),
      ];

      for (const matcher of matchers) {
        const policy = P.hasAttribute("x", matcher);
        assert.deepStrictEqual(yield* roundTrip(policy), policy);
      }
    }));

  it.effect("rejects an unknown policy tag", () =>
    Effect.gen(function* () {
      const result = yield* Effect.result(P.fromJson(`{"_tag":"DropTables"}`));
      assert.strictEqual(result._tag, "Failure");
    }));

  describe("excess-property rejection — a typo'd field inside a known tag is a decode failure, not a silent drop", () => {
    // Effect v4 defaults `onExcessProperty` to `"ignore"`: without the strict
    // options `untrustedDecoder` fixes (UntrustedDecode.ts), a persisted policy carrying a
    // misspelled key — `{"_tag":"HasRole","rle":"admin"}` — would decode by
    // silently dropping the typo, not by rejecting it. `HasRole` still needs
    // its own required `role`, so that particular typo also fails on a
    // missing-field ground; the case below instead adds an unrecognized *extra*
    // key alongside every required field already present, which the v4 default
    // would decode successfully by stripping the extra key.

    it.effect("fromJson rejects an extra unrecognized key on an otherwise well-formed tag", () =>
      Effect.gen(function* () {
        const result = yield* Effect.result(
          P.fromJson(`{"_tag":"HasRole","role":"admin","rloe":"admin"}`),
        );
        assert.strictEqual(result._tag, "Failure");
      }));

    it.effect("fromJsonValue rejects the same excess key on an already-parsed value", () =>
      Effect.gen(function* () {
        const result = yield* Effect.result(
          P.fromJsonValue({ _tag: "HasRole", role: "admin", rloe: "admin" }),
        );
        assert.strictEqual(result._tag, "Failure");
      }));

    it.effect("rejects an excess key nested inside a composite policy's child", () =>
      Effect.gen(function* () {
        // The stance has to hold at every recursive position, not just the
        // top-level tag — `ParseOptions` propagating through `PolicyRef` is
        // exactly what makes that true rather than incidental.
        const result = yield* Effect.result(
          P.fromJson(
            `{"_tag":"AllOf","fieldStrategy":"Intersection","policies":[{"_tag":"HasRole","role":"admin","rloe":"admin"}]}`,
          ),
        );
        assert.strictEqual(result._tag, "Failure");
      }));

    it.effect("the positive control: the same tag with no excess key still decodes", () =>
      Effect.gen(function* () {
        const result = yield* Effect.result(P.fromJson(`{"_tag":"HasRole","role":"admin"}`));
        assert.strictEqual(result._tag, "Success");
      }));
  });

  it.effect("rejects a permission segment containing the key separator", () =>
    Effect.gen(function* () {
      // "a:b" as a resource would collide with resource "a", action "b:c".
      const result = yield* Effect.result(
        P.fromJson(`{"_tag":"HasPermission","permission":{"resource":"a:b","action":"c"}}`),
      );
      assert.strictEqual(result._tag, "Failure");
    }));

  it.effect("rejects an empty permission segment", () =>
    Effect.gen(function* () {
      const result = yield* Effect.result(
        P.fromJson(`{"_tag":"HasPermission","permission":{"resource":"","action":"c"}}`),
      );
      assert.strictEqual(result._tag, "Failure");
    }));

  it.effect("rejects malformed JSON", () =>
    Effect.gen(function* () {
      const result = yield* Effect.result(P.fromJson("{not json"));
      assert.strictEqual(result._tag, "Failure");
      if (result._tag === "Failure") assert.strictEqual(result.failure._tag, "PolicyNotJson");
      if (result._tag === "Failure" && result.failure._tag === "PolicyNotJson") {
        assert.notInclude(result.failure.message, "SyntaxError");
        assert.isAbove(result.failure.message.length, 0);
      }
    }));

  it.effect("rejects an unknown fieldStrategy value, rather than silently widening (MH-01)", () =>
    Effect.gen(function* () {
      // A fourth strategy cannot compile — `FieldLattice.ts`'s law table is
      // keyed by the closed union (TS2741), and an in-process value outside it
      // reads the table's fail-closed row, never "all fields", the top of the
      // field lattice. That claim is structural; this pins the runtime half of
      // the same guard, at the one boundary an
      // unknown strategy could actually arrive through: a persisted policy
      // decoded from untrusted JSON. `FieldStrategy` is a closed
      // `Schema.Literals(["Intersection", "Union", "First"])`, so a fourth
      // value MUST fail decode rather than reach `mergeFields` at all.
      const result = yield* Effect.result(
        P.fromJson(
          `{"_tag":"AllOf","fieldStrategy":"Xor","policies":[{"_tag":"HasRole","role":"admin"}]}`,
        ),
      );
      assert.strictEqual(result._tag, "Failure");
    }));

  describe("decode depth bound — stack-exhaustion refusal, not a defect", () => {
    const deeplyNestedNot = (n: number): string => {
      let json = "";
      for (let i = 0; i < n; i++) json += '{"_tag":"Not","policy":';
      json += '{"_tag":"HasRole","role":"x"}';
      json += "}".repeat(n);
      return json;
    };

    it.effect("fromJson refuses a policy nested past MAX_DECODE_DEPTH, naming the bound", () =>
      Effect.gen(function* () {
        const json = deeplyNestedNot(MAX_DECODE_DEPTH + 10);
        const result = yield* Effect.result(P.fromJson(json));
        assert.strictEqual(result._tag, "Failure");
        if (result._tag === "Failure") {
          assert.strictEqual(result.failure._tag, "PolicyDecodeTooDeep");
          if (result.failure._tag === "PolicyDecodeTooDeep") {
            assert.strictEqual(result.failure.maxDepth, MAX_DECODE_DEPTH);
          }
        }
      }));

    it.effect("fromJsonValue refuses an already-parsed policy nested past MAX_DECODE_DEPTH, naming the bound", () =>
      Effect.gen(function* () {
        const value: unknown = JSON.parse(deeplyNestedNot(MAX_DECODE_DEPTH + 10));
        const result = yield* Effect.result(P.fromJsonValue(value));
        assert.strictEqual(result._tag, "Failure");
        if (result._tag === "Failure") {
          assert.strictEqual(result.failure._tag, "PolicyDecodeTooDeep");
          if (result.failure._tag === "PolicyDecodeTooDeep") {
            assert.strictEqual(result.failure.maxDepth, MAX_DECODE_DEPTH);
          }
        }
      }));

    it.effect("fromJson accepts a policy nested well within MAX_DECODE_DEPTH", () =>
      Effect.gen(function* () {
        const json = deeplyNestedNot(4);
        const result = yield* Effect.result(P.fromJson(json));
        assert.strictEqual(result._tag, "Success");
      }));

    it.effect("a policy nested exactly to MAX_DECODE_DEPTH is not refused — the bound is inclusive", () =>
      Effect.gen(function* () {
        // deeplyNestedNot(n) reaches structural depth n + 1 (the leaf's own
        // fields sit one level past the last `Not`), so n = MAX_DECODE_DEPTH - 1
        // is the deepest input the `> maxDepth` check must still accept.
        const json = deeplyNestedNot(MAX_DECODE_DEPTH - 1);
        const result = yield* Effect.result(P.fromJson(json));
        assert.strictEqual(result._tag, "Success");
      }));

    it.effect("depth accumulates through array-valued nodes too, not only single-child ones", () =>
      Effect.gen(function* () {
        // `Not` nests through a plain object field; this nests through a
        // single-element array instead (the shape `AllOf`/`AnyOf` use), so a
        // depth-counting bug specific to the array-traversal branch would
        // slip past every other test here.
        let node: unknown = { leaf: true };
        for (let i = 0; i < MAX_DECODE_DEPTH; i++) node = { policies: [node] };
        const result = yield* Effect.result(P.fromJsonValue(node));
        assert.strictEqual(result._tag, "Failure");
        // Specifically the depth refusal, not some unrelated schema failure —
        // this shape isn't a valid `Policy` either, so a weaker "any failure"
        // assertion here would pass even if array depth were never counted.
        if (result._tag === "Failure") {
          assert.strictEqual(result.failure._tag, "PolicyDecodeTooDeep");
        }
      }));

    it.effect("a null nested inside the structure is walked without throwing", () =>
      Effect.gen(function* () {
        // `isPlainObject` excludes `null` on purpose — `typeof null` is
        // itself `"object"`. Without that exclusion, `Object.keys(null)`
        // throws a raw `TypeError` synchronously out of `fromJsonValue`,
        // which has no `try`/`catch` around the depth check the way
        // `fromJson` does around its own `JSON.parse`.
        let effect: Effect.Effect<P.Policy, unknown> | undefined;
        assert.doesNotThrow(() => {
          effect = P.fromJsonValue({ _tag: "Not", policy: null });
        });
        assert.isDefined(effect);
        if (effect === undefined) return;
        const result = yield* Effect.result(effect);
        assert.strictEqual(result._tag, "Failure");
      }));

    // The regression this guards: 60,000 levels of `Not` nesting previously
    // threw a raw `RangeError` out of `Schema.decodeUnknownEffect` — an
    // uncaught defect, not an `Effect` failure — before this depth check ran
    // ahead of it.
    it.effect("an extreme depth (60,000) fails through the Effect channel, never throws", () =>
      Effect.gen(function* () {
        const json = deeplyNestedNot(60_000);
        const result = yield* Effect.result(P.fromJson(json));
        assert.strictEqual(result._tag, "Failure");
        if (result._tag === "Failure") {
          assert.strictEqual(result.failure._tag, "PolicyDecodeTooDeep");
        }
      }),
      60_000,
    );

    // KT-02: when `JSON.parse` itself throws, `fromJson` reports `PolicyNotJson`
    // and stops: there is no fallthrough to a second, `Schema`-side parser any
    // more (ADR-QD-143), and the depth guard needs a parsed value, which this
    // path never has. Pins that the refusal stays inside the Effect channel even
    // when the syntax error sits behind 60,000 otherwise well-formed levels.
    it.effect(
      "a malformed 60,000-deep JSON string (missing final brace) fails through the Effect channel, never throws",
      () =>
        Effect.gen(function* () {
          const malformed = deeplyNestedNot(60_000).slice(0, -1);
          let effect: Effect.Effect<P.Policy, unknown> | undefined;
          assert.doesNotThrow(() => {
            effect = P.fromJson(malformed);
          });
          assert.isDefined(effect);
          if (effect === undefined) return;
          const result = yield* Effect.result(effect);
          assert.strictEqual(result._tag, "Failure");
          if (result._tag === "Failure") {
            assert.strictEqual(Reflect.get(Object(result.failure), "_tag"), "PolicyNotJson");
          }
        }),
      60_000,
    );
  });

  describe("branded ADT strings — role/event/relation/action/label", () => {
    // Every one of these five fields shares Permission's SEGMENT_PATTERN: not
    // empty, no `:`. One malformed-each-way pair per field is enough to prove
    // decode actually enforces the brand, not just tags the type.
    const cases: ReadonlyArray<readonly [string, string]> = [
      ['{"_tag":"HasRole","role":""}', "empty role"],
      ['{"_tag":"HasRole","role":"a:b"}', "role containing ':'"],
      ['{"_tag":"HasAction","action":""}', "empty action"],
      ['{"_tag":"HasAction","action":"a:b"}', "action containing ':'"],
      ['{"_tag":"HasRelationship","relation":""}', "empty relation"],
      [
        '{"_tag":"HasRelationship","relation":"a:b"}',
        "relation containing ':'",
      ],
      ['{"_tag":"HasActed","event":"","scope":"Resource"}', "empty event"],
      [
        '{"_tag":"HasActed","event":"a:b","scope":"Resource"}',
        "event containing ':'",
      ],
      [
        '{"_tag":"Labeled","label":"","policy":{"_tag":"HasRole","role":"x"}}',
        "empty label",
      ],
      [
        '{"_tag":"Labeled","label":"a:b","policy":{"_tag":"HasRole","role":"x"}}',
        "label containing ':'",
      ],
    ];

    for (const [json, description] of cases) {
      it.effect(`rejects ${description}`, () =>
        Effect.gen(function* () {
          const result = yield* Effect.result(P.fromJson(json));
          assert.strictEqual(result._tag, "Failure");
        }));
    }
  });

  describe("HasRelationship.depth — finite-integer bound at decode (BL-05, GB-02, MO-02, NW-02)", () => {
    // Matcher.ts's `Gte`/`Lt` reject a non-finite bound at decode via
    // `Schema.Finite` rather than deferring to a runtime guard; `depth` now
    // gets the same boundary-not-runtime treatment, plus an explicit
    // `[0, DEFAULT_MAX_DEPTH]` range since a depth outside it can never be
    // honored (`PortAccess.ts`'s `clampRelationshipDepth` would silently
    // rewrite it for an in-memory policy instead).
    const rejected: ReadonlyArray<readonly [string, string]> = [
      ['{"_tag":"HasRelationship","relation":"owner","depth":1e308}', "1e308"],
      ['{"_tag":"HasRelationship","relation":"owner","depth":-1}', "a negative depth"],
      ['{"_tag":"HasRelationship","relation":"owner","depth":2.5}', "a fractional depth"],
      [
        `{"_tag":"HasRelationship","relation":"owner","depth":${P.DEFAULT_MAX_DEPTH + 1}}`,
        "a depth one past DEFAULT_MAX_DEPTH",
      ],
    ];

    for (const [json, description] of rejected) {
      it.effect(`rejects ${description}`, () =>
        Effect.gen(function* () {
          const result = yield* Effect.result(P.fromJson(json));
          assert.strictEqual(result._tag, "Failure");
        }));
    }

    // NaN has no JSON literal, so it can only reach decode through the
    // already-parsed-value entry point, `fromJsonValue`.
    it.effect("rejects NaN via fromJsonValue", () =>
      Effect.gen(function* () {
        const result = yield* Effect.result(
          P.fromJsonValue({ _tag: "HasRelationship", relation: "owner", depth: Number.NaN }),
        );
        assert.strictEqual(result._tag, "Failure");
      }));

    const accepted: ReadonlyArray<number> = [0, P.DEFAULT_MAX_DEPTH];
    for (const depth of accepted) {
      it.effect(`accepts a depth of ${depth} — the bound is inclusive on both ends`, () =>
        Effect.gen(function* () {
          const json = `{"_tag":"HasRelationship","relation":"owner","depth":${depth}}`;
          const result = yield* Effect.result(P.fromJson(json));
          assert.strictEqual(result._tag, "Success");
        }));
    }

    it.effect("still accepts no depth at all — the resolver decides", () =>
      Effect.gen(function* () {
        const result = yield* Effect.result(
          P.fromJson('{"_tag":"HasRelationship","relation":"owner"}'),
        );
        assert.strictEqual(result._tag, "Success");
      }));
  });

  it.effect("round-trips through a plain JSON value", () =>
    Effect.gen(function* () {
      const policy = P.hasRole("admin");
      const value = yield* P.toJsonValue(policy);
      assert.deepStrictEqual(yield* P.fromJsonValue(value), policy);
    }));

  it.effect("PROPERTY: any generated policy survives a round trip", () =>
    Effect.gen(function* () {
      // Generates arbitrary trees rather than the shapes we happened to think
      // of. This is the standing guard against codec drift.
      //
      // `segment` matches Policy.ts's own `SEGMENT_PATTERN` (via Permission.ts):
      // non-empty, no `:`. `role`/`event`/`relation`/`action`/`label` are now
      // branded and validated against exactly that pattern, so a generator
      // feeding one of them an arbitrary, unconstrained string would fail the
      // round trip on the shape the brand is *supposed* to reject — same
      // sanitization `permission`'s own generator below already needed.
      const segment = (s: string) => s.replace(/:/g, "") || "x";

      const leaf: FastCheck.Arbitrary<P.Policy> = FastCheck.oneof(
        FastCheck.record({ r: FastCheck.string(), a: FastCheck.string() }).map(({ r, a }) =>
          P.hasPermission(permission(segment(r), segment(a))),
        ),
        FastCheck.string().map((s) => P.hasRole(segment(s))),
        // A dot-path/wildcard field spec is still just a `string` to the
        // codec (`FieldPath.ts` interprets it, `Fields` doesn't validate
        // it) — this leaf exists so the round-trip property says something
        // about that shape too, not only about flat field names.
        FastCheck.record({
          r: FastCheck.string(),
          a: FastCheck.string(),
          field: FastCheck.constantFrom("id", "address.street", "contact.*", "contact.**"),
        }).map(({ r, a, field }) =>
          P.hasPermission(permission(segment(r), segment(a)), { fields: [field] }),
        ),
        FastCheck.integer().map((n) => P.hasAttribute("lvl", M.gte(n))),
        // `HasResourceAttribute` was the one remaining leaf tag exercised only
        // by the single hand-written "round-trips a deeply nested tree" test,
        // never by this property (issue #67).
        FastCheck.integer().map((n) => P.hasResourceAttribute("lvl", M.gte(n))),
        FastCheck.string().map((s) => P.hasAction(segment(s))),
        // A matcher carrying an ActionRef: the variant lives in ValueRef rather
        // than in Policy, so a leaf that never nests one would leave it out of
        // the round-trip property entirely.
        FastCheck.constant(P.hasAttribute("op", M.eq(M.action()))),
        FastCheck.string().map((path) =>
          P.hasAttribute("clearance", M.dominates(M.resource(path))),
        ),
        // `Obligation` is a struct with a `Record(String, Unknown)` inside it,
        // so the generator has to reach nested arbitrary JSON for the property
        // to say anything about the obligation codec.
        FastCheck.tuple(FastCheck.string(), FastCheck.boolean()).map(([id, advisory]) =>
          P.obliged(
            obligation(id, { n: 1, deep: { s: "x" } }, { advisory }),
            P.hasRole(segment(id)),
          ),
        ),
        FastCheck.tuple(
          FastCheck.string(),
          FastCheck.constantFrom("Resource" as const, "Any" as const),
          FastCheck.boolean(),
        ).map(([event, scope, negated]) =>
          negated
            ? P.hasNotActed(segment(event), { scope })
            : P.hasActed(segment(event), { scope }),
        ),
        // `depthKey`'s omission is the same shape of invariant as
        // `fieldsKey`'s: generating both "no depth given" and "depth given"
        // sends the property through both branches of the ternary.
        //
        // `depth` is now bounded to `[0, DEFAULT_MAX_DEPTH]` at decode
        // (BL-05, GB-02, MO-02, NW-02), the same `segment()` sanitization
        // reasoning every branded field above already needs: this is a
        // round-trip property, not a decode-rejection one, so it generates
        // only depths `fromJson` will actually accept.
        FastCheck.tuple(
          FastCheck.string(),
          FastCheck.option(FastCheck.integer({ min: 0, max: P.DEFAULT_MAX_DEPTH })),
        ).map(([relation, depth]) =>
          P.hasRelationship(segment(relation), depth === null ? undefined : { depth }),
        ),
        // `params` is `Schema.Unknown`, so both branches of its own omission
        // ternary need a generator turn — the same reasoning `depth`'s
        // `FastCheck.option` above already needed.
        FastCheck.tuple(FastCheck.string(), FastCheck.option(FastCheck.string())).map(
          ([name, params]) => P.hasCustom(segment(name), params === null ? undefined : params),
        ),
        // `HasSignature` had zero codec round-trip coverage anywhere in this
        // suite before this case. `signerRole`'s omission is the same shape of
        // invariant as `depth`'s and `params`'s above — both branches of the
        // ternary need a generator turn — and `meaning` is deliberately left
        // an unconstrained `Schema.String` at the wire level (see `Policy.ts`'s
        // `HasSignature` comment), so it gets no `segment()` sanitization.
        FastCheck.tuple(
          FastCheck.string(),
          FastCheck.constantFrom("Resource" as const, "Any" as const),
          FastCheck.option(FastCheck.string()),
        ).map(([meaning, scope, signerRole]) =>
          P.hasSignature(meaning, signerRole === null ? { scope } : { scope, signerRole }),
        ),
      );

      const tree: FastCheck.Arbitrary<P.Policy> = FastCheck.letrec<{ node: P.Policy }>((tie) => ({
        node: FastCheck.oneof(
          { maxDepth: 4, withCrossShrink: true },
          leaf,
          FastCheck.tuple(
            FastCheck.array(tie("node"), {
              minLength: 1,
              maxLength: 3,
            }),
            FastCheck.constantFrom("Intersection" as const, "Union" as const, "First" as const),
          ).map(([ps, strategy]) => P.allOf(ps, { fieldStrategy: strategy })),
          FastCheck.tuple(
            FastCheck.array(tie("node"), {
              minLength: 1,
              maxLength: 3,
            }),
            FastCheck.constantFrom("Intersection" as const, "Union" as const, "First" as const),
          ).map(([ps, strategy]) => P.anyOf(ps, { fieldStrategy: strategy })),
          // A rule's condition is a full policy tree, and `Rule` is the only
          // untagged struct in the codec — INV-QD-003 is what makes this branch
          // mandatory in the same change that added the variant.
          FastCheck.tuple(
            FastCheck.array(
              FastCheck.tuple(tie("node"), FastCheck.boolean()).map(([condition, permits]) =>
                permits ? P.permitWhen(condition) : P.denyWhen(condition),
              ),
              { minLength: 1, maxLength: 3 },
            ),
            FastCheck.constantFrom(
              "FirstApplicable" as const,
              "DenyOverrides" as const,
              "PermitOverrides" as const,
            ),
          ).map(([rs, combining]) => P.rules(rs, { combining })),
          tie("node").map(P.not),
          // `Labeled` was reached only by the hand-written "round-trips a
          // deeply nested tree" test above, never by this generator — the
          // same standing-guard gap `HasSignature` had, just one level up
          // the tree rather than at a leaf.
          FastCheck.tuple(FastCheck.string(), tie("node")).map(([label, node]) =>
            P.labeled(segment(label), node),
          ),
        ),
      })).node;

      const samples = FastCheck.sample(tree, { numRuns: 60, seed: 1002 });
      for (const policy of samples) {
        const restored = yield* Effect.flatMap(P.toJson(policy), P.fromJson);
        assert.deepStrictEqual(restored, policy);
      }
    }));

  // GC-01: `Schema.Codec<Policy, PolicyEncoded>` only proves the schema never
  // produces a value outside the hand-written union — it cannot prove the
  // converse, that every tag in the union has a schema arm that actually
  // decodes it. `HasSignature` and the `Rules` row shape were both once
  // reached "by chance" by the FastCheck property above rather than by name
  // (see its own leaf-case comments). This test enumerates one minimal
  // sample per tag through a `Record<Policy["_tag"], Policy>` literal, so a
  // 17th tag added to the hand-written `Policy` union without a matching
  // sample here — and, if the schema arm is also missing, without a
  // decodable wire shape — fails to compile rather than merely going
  // untested.
  it.effect(
    "every Policy tag has explicit, compile-forced round-trip coverage",
    () =>
      Effect.gen(function* () {
        const leaf = P.hasRole("viewer");
        const samples: Record<P.Policy["_tag"], P.Policy> = {
          HasPermission: P.hasPermission(permission("doc", "read")),
          HasRole: P.hasRole("admin", { fields: ["id"] }),
          HasAttribute: P.hasAttribute("lvl", M.gte(1)),
          HasResourceAttribute: P.hasResourceAttribute("lvl", M.gte(1)),
          HasRelationship: P.hasRelationship("owner", { depth: 2, fields: ["title"] }),
          HasAction: P.hasAction("write"),
          HasActed: P.hasActed("submit"),
          HasNotActed: P.hasNotActed("submit"),
          HasCustom: P.hasCustom("isOwner", { threshold: 5 }),
          HasSignature: P.hasSignature("approve", { signerRole: "manager" }),
          AllOf: P.allOf([leaf]),
          AnyOf: P.anyOf([leaf]),
          Rules: P.rules([P.permitWhen(leaf), P.denyWhen(leaf)]),
          Not: P.not(leaf),
          Obliged: P.obliged(obligation("log-access", { level: "audit" }), leaf),
          Labeled: P.labeled("four-eyes", leaf),
        };

        for (const [tag, policy] of Object.entries(samples)) {
          const restored = yield* Effect.flatMap(P.toJson(policy), P.fromJson);
          assert.deepStrictEqual(restored, policy, `${tag} failed to round-trip`);
        }
      }),
  );
});

describe("structural facts (ARCH-02 T6)", () => {
  it("POLICY_TAGS has 16 unique entries", () => {
    assert.strictEqual(P.POLICY_TAGS.length, 16);
    assert.strictEqual(new Set(P.POLICY_TAGS).size, 16);
  });

  it("fieldsOf: leaves report their own fields, composites report undefined", () => {
    const fields = ["a"];
    const leaves: ReadonlyArray<P.Policy> = [
      P.hasPermission(permission("doc", "read"), { fields }),
      P.hasRole("r", { fields }),
      P.hasAttribute("x", M.exists(), { fields }),
      P.hasResourceAttribute("x", M.exists(), { fields }),
      P.hasRelationship("owner", { fields }),
      P.hasAction("read", { fields }),
      P.hasActed("e", { fields }),
      P.hasNotActed("e", { fields }),
      P.hasCustom("c", undefined, { fields }),
      P.hasSignature("s", { fields }),
    ];
    for (const leaf of leaves) assert.deepStrictEqual(P.fieldsOf(leaf), ["a"], leaf._tag);
    const inner = P.hasRole("r", { fields });
    const composites: ReadonlyArray<P.Policy> = [
      P.allOf([inner]),
      P.anyOf([inner]),
      P.rules([P.permitWhen(inner)]),
      P.not(inner),
      P.obliged(obligation("audit.log"), inner),
      P.labeled("l", inner),
    ];
    for (const composite of composites) {
      assert.isUndefined(P.fieldsOf(composite), composite._tag);
    }
    assert.deepStrictEqual(P.fieldsOf(P.hasRole("r", { fields: [] })), []);
    assert.isUndefined(P.fieldsOf(P.hasRole("r")));
  });

  it("foldPolicy counts the nodes a manual walk counts", () => {
    FastCheck.assert(
      FastCheck.property(policyArbitrary(), (policy) => {
        // Counted per occurrence by a manual walk; the fold shares by identity,
        // so it can only agree when the generated tree shares nothing.
        const distinct = new Set<P.Policy>();
        const stack: Array<P.Policy> = [policy];
        while (stack.length > 0) {
          const node = stack.pop();
          if (node === undefined) break;
          if (distinct.has(node)) continue;
          distinct.add(node);
          for (const child of P.childrenOf(node)) stack.push(child);
        }
        let combines = 0;
        P.foldPolicy<number>(policy, (_node, children) => {
          combines += 1;
          return children.length;
        });
        return combines === distinct.size;
      }),
      { seed: 2026100407, numRuns: 300 },
    );
  });

  it("policyDepth equals a manual recursive count, shared subtrees included", () => {
    const manual = (policy: P.Policy): number => {
      const children = P.childrenOf(policy);
      return children.length === 0 ? 0 : 1 + Math.max(...children.map(manual));
    };
    for (const [arbitrary, seed] of [
      [policyArbitrary(), 2026100408],
      [sharedPolicyArbitrary, 2026100409],
    ] as const) {
      FastCheck.assert(
        FastCheck.property(arbitrary, (policy) => P.policyDepth(policy) === manual(policy)),
        { seed, numRuns: 500 },
      );
    }
  });

  it("foldPolicy hands children to combine in childrenOf order, rows in row order", () => {
    const policy = P.rules([P.permitWhen(P.hasRole("a")), P.denyWhen(P.hasRole("b"))]);
    const seen = P.foldPolicy<string>(policy, (node, children) =>
      node._tag === "HasRole" ? node.role : `[${children.join(",")}]`,
    );
    assert.strictEqual(seen, "[a,b]");
  });

  it("foldPolicy throws on a cyclic policy instead of hanging", () => {
    const cycle: { _tag: "Not"; policy: P.Policy } = { _tag: "Not", policy: P.hasRole("a") };
    cycle.policy = cycle;
    assert.throws(() => P.foldPolicy<number>(cycle, () => 0), /cycle/);
  });
});

describe("policyArbitrary (ARCH-02 T1)", () => {
  it("reaches all 16 Policy tags", () => {
    const seen = new Set<string>();
    for (const policy of FastCheck.sample(policyArbitrary(), { numRuns: 500, seed: 2026100401 })) {
      const stack: Array<P.Policy> = [policy];
      while (stack.length > 0) {
        const node = stack.pop();
        if (node === undefined) break;
        seen.add(node._tag);
        for (const child of P.childrenOf(node)) stack.push(child);
      }
    }
    assert.strictEqual(seen.size, 16, `saw ${[...seen].join(",")}`);
  });
});

describe("foldPolicyCases (ARCH-17)", () => {
  // Every arm answers its own node, so the results an arm receives ARE the child
  // nodes: comparing them to `childrenOf(node)` by identity checks that the
  // dispatcher reads exactly what `childrenOf` lists, once each, in order.
  const sameObjects = (a: ReadonlyArray<P.Policy>, b: ReadonlyArray<P.Policy>): boolean =>
    a.length === b.length && a.every((item, i) => item === b[i]);

  const lockstepCases = (mismatches: Array<string>): P.PolicyCases<P.Policy> => {
    const wrap =
      (tag: string) =>
      (node: P.Policy, received: ReadonlyArray<P.Policy>): P.Policy => {
        if (!sameObjects(received, P.childrenOf(node))) mismatches.push(tag);
        return node;
      };
    return {
      ...P.leafCases((node) => node),
      AllOf: (node, children) => wrap("AllOf")(node, children),
      AnyOf: (node, children) => wrap("AnyOf")(node, children),
      Rules: (node, rows) => wrap("Rules")(node, rows.map((row) => row.result)),
      Not: (node, child) => wrap("Not")(node, [child]),
      Obliged: (node, child) => wrap("Obliged")(node, [child]),
      Labeled: (node, child) => wrap("Labeled")(node, [child]),
    };
  };

  it("reads exactly what childrenOf lists, in order, for every node", () => {
    for (const [arbitrary, seed] of [
      [policyArbitrary(), 2026101701],
      [sharedPolicyArbitrary, 2026101702],
    ] as const) {
      FastCheck.assert(
        FastCheck.property(arbitrary, (policy) => {
          const mismatches: Array<string> = [];
          const result = P.foldPolicyCases(policy, lockstepCases(mismatches));
          return result === policy && mismatches.length === 0;
        }),
        { seed, numRuns: 400 },
      );
    }
  });

  it("hands a Rules arm one { rule, result } per row, the node's own row, in row order", () => {
    const a = P.permitWhen(P.hasRole("a"));
    const b = P.denyWhen(P.hasRole("b"));
    const policy = P.rules([a, b]);
    const seen = P.foldPolicyCases<string>(policy, {
      ...P.leafCases((node) => (node._tag === "HasRole" ? node.role : node._tag)),
      AllOf: () => "",
      AnyOf: () => "",
      Not: (_n, child) => child,
      Obliged: (_n, child) => child,
      Labeled: (_n, child) => child,
      Rules: (node, rows) => {
        assert.strictEqual(rows[0]?.rule, node.rules[0]);
        assert.strictEqual(rows[1]?.rule, node.rules[1]);
        return rows.map((row) => `${row.rule.effect}:${row.result}`).join(",");
      },
    });
    assert.strictEqual(seen, "Permit:a,Deny:b");
  });

  it("combines the same number of nodes as foldPolicy", () => {
    FastCheck.assert(
      FastCheck.property(sharedPolicyArbitrary, (policy) => {
        let arrayForm = 0;
        P.foldPolicy<number>(policy, () => (arrayForm += 1));
        let caseForm = 0;
        const count = () => (caseForm += 1);
        P.foldPolicyCases<number>(policy, {
          ...P.leafCases(count),
          AllOf: count,
          AnyOf: count,
          Rules: count,
          Not: count,
          Obliged: count,
          Labeled: count,
        });
        return arrayForm === caseForm;
      }),
      { seed: 2026101703, numRuns: 300 },
    );
  });

  const depthCases: P.PolicyCases<number> = {
    ...P.leafCases(() => 0),
    AllOf: (_n, children) => children.length,
    AnyOf: (_n, children) => children.length,
    Rules: (_n, rows) => rows.length,
    Not: (_n, child) => child + 1,
    Obliged: (_n, child) => child + 1,
    Labeled: (_n, child) => child + 1,
  };

  it("folds a 100,000-deep not, a 100,000-row-deep rules and a 250,000-wide anyOf", () => {
    let nots: P.Policy = P.hasRole("a");
    let tables: P.Policy = P.hasRole("a");
    for (let i = 0; i < 100_000; i++) {
      nots = P.not(nots);
      tables = P.rules([P.permitWhen(tables)]);
    }
    assert.strictEqual(P.foldPolicyCases(nots, depthCases), 100_000);
    assert.isAbove(P.foldPolicyCases(tables, { ...depthCases, Rules: (_n, rows) => (rows[0]?.result ?? 0) + 1 }), 99_999);
    const wide = P.anyOf(Array.from({ length: 250_000 }, () => P.hasRole("a")));
    assert.strictEqual(P.foldPolicyCases(wide, depthCases), 250_000);
  }, 60_000);

  it("throws on a cyclic policy instead of hanging", () => {
    const cycle: { _tag: "Not"; policy: P.Policy } = { _tag: "Not", policy: P.hasRole("a") };
    cycle.policy = cycle;
    assert.throws(() => P.foldPolicyCases(cycle, depthCases), /cycle/);
  });

  it("leafCases routes each of the ten leaf tags to f", () => {
    const custom: P.Policy = { _tag: "HasCustom", name: "c" };
    const leaves: ReadonlyArray<P.Policy> = [
      P.hasPermission(permission("doc", "read")),
      P.hasRole("r"),
      P.hasAttribute("a", M.exists()),
      P.hasResourceAttribute("a", M.exists()),
      P.hasRelationship("owner"),
      P.hasAction("read"),
      P.hasActed("approved"),
      P.hasNotActed("approved"),
      custom,
      P.hasSignature("approved"),
    ];
    const tagLength = { ...depthCases, ...P.leafCases((node) => node._tag.length) };
    const seen = leaves.map((leaf) => P.foldPolicyCases(leaf, tagLength));
    assert.deepStrictEqual(
      seen,
      leaves.map((leaf) => leaf._tag.length),
    );
    assert.deepStrictEqual(Object.keys(P.leafCases(() => 0)).sort(), leaves.map((leaf) => leaf._tag).sort());
  });
});
