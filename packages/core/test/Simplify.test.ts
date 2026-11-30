import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Result from "effect/Result";
import * as FastCheck from "fast-check";
import { isAllowed } from "../src/Decision.ts";
import type { Trace } from "../src/Decision.ts";
import type { ActedResult } from "../src/DecisionHistory.ts";
import type { RelatedResult } from "../src/RelationshipResolver.ts";
import { evaluate } from "../src/Evaluate.ts";
import { explain, renderExplanation } from "../src/Explanation.ts";
import * as M from "../src/Matcher.ts";
import { obligation } from "../src/Obligation.ts";
import { permission } from "../src/Permission.ts";
import * as P from "../src/Policy.ts";
import { simplify } from "../src/Simplify.ts";
import {
  answerWorldArbitrary,
  answerWorldLayer,
  answerWorldResource,
  policyArbitrary,
  subjectWith,
  testLayer,
} from "./helpers.ts";

describe("simplify", () => {
  it("REFUSES to remove a double negation, because it is not one", () => {
    // `not(not(p))` is not `p` here. A negation carries `visibleFields: undefined`
    // — all fields — and no obligations, because knowing a policy did NOT hold says
    // nothing about which fields are safe (ADR-QD-019). The property below found
    // this; it is the rewrite every textbook lists as trivially safe.
    const doubled = P.not(P.not(P.hasRole("a")));
    assert.deepStrictEqual(simplify(doubled), doubled);
  });

  it.effect("the double negation it refuses to remove really does differ", () =>
    Effect.gen(function* () {
      // The counterexample, spelled out. Same verdict, different field set.
      const inner = P.hasPermission(permission("doc", "meta"), { fields: ["author"] });
      const subject = subjectWith({ id: "u-1", permissions: ["doc:meta"] });
      const run = (p: P.Policy) => evaluate(p).pipe(Effect.provide(testLayer(subject)));

      const direct = yield* run(inner);
      const doubled = yield* run(P.not(P.not(inner)));

      assert.isTrue(isAllowed(direct));
      assert.isTrue(isAllowed(doubled));
      if (!isAllowed(direct) || !isAllowed(doubled)) return;
      assert.deepStrictEqual(direct.visibleFields, ["author"]);
      // All fields, not `["author"]` — so eliminating the negation would have
      // narrowed what the caller may read.
      assert.isUndefined(doubled.visibleFields);
    }));

  it.effect("the double-negation guard holds identically for a path-shaped field", () =>
    Effect.gen(function* () {
      // Same counterexample as above, with a dot-path field spec instead of
      // a flat name — the guard keys off Not always setting
      // `visibleFields: undefined`, never off what the field strings
      // inside a restriction mean, so this must hold identically.
      const inner = P.hasPermission(permission("doc", "meta"), {
        fields: ["contact.email"],
      });
      const subject = subjectWith({ id: "u-1", permissions: ["doc:meta"] });
      const run = (p: P.Policy) => evaluate(p).pipe(Effect.provide(testLayer(subject)));

      const direct = yield* run(inner);
      const doubled = yield* run(P.not(P.not(inner)));

      assert.isTrue(isAllowed(direct));
      assert.isTrue(isAllowed(doubled));
      if (!isAllowed(direct) || !isAllowed(doubled)) return;
      assert.deepStrictEqual(direct.visibleFields, ["contact.email"]);
      assert.isUndefined(doubled.visibleFields);
    }));

  it("leaves every leaf variant exactly as it found it", () => {
    // All ten leaf variants have an arm, so all ten need exercising — an
    // unexercised leaf arm would be a variant `simplify` silently mishandles, and
    // the arms are one-liners precisely because nothing should happen in them.
    const leaves: ReadonlyArray<P.Policy> = [
      P.hasPermission(permission("doc", "read")),
      P.hasRole("a"),
      P.hasAttribute("x", M.gte(1)),
      P.hasResourceAttribute("y", M.exists()),
      P.hasRelationship("owner"),
      P.hasAction("read"),
      P.hasActed("raised"),
      P.hasNotActed("approved", { scope: "Any" }),
      P.hasCustom("weird-check", { threshold: 1 }),
      P.hasSignature("approved"),
    ];

    for (const leaf of leaves) {
      assert.deepStrictEqual(simplify(leaf), leaf, `changed ${leaf._tag}`);
    }
  });

  it("unwraps a single-child composite", () => {
    assert.deepStrictEqual(simplify(P.allOf([P.hasRole("a")])), P.hasRole("a"));
    assert.deepStrictEqual(simplify(P.anyOf([P.hasRole("a")])), P.hasRole("a"));
  });

  it("flattens a composite nested in the same composite", () => {
    assert.deepStrictEqual(
      simplify(P.allOf([P.hasRole("a"), P.allOf([P.hasRole("b"), P.hasRole("c")])])),
      P.allOf([P.hasRole("a"), P.hasRole("b"), P.hasRole("c")]),
    );
  });

  it("flattens a composite nested in the same composite — AnyOf", () => {
    // The `AllOf` case above and this one share the same `flatten` helper and
    // the same `absorbable` condition, but `AnyOf` had no direct unit test of
    // its own — only ever exercised incidentally via property tests.
    assert.deepStrictEqual(
      simplify(P.anyOf([P.hasRole("a"), P.anyOf([P.hasRole("b"), P.hasRole("c")])])),
      P.anyOf([P.hasRole("a"), P.hasRole("b"), P.hasRole("c")]),
    );
  });

  it("REFUSES to flatten across different field strategies", () => {
    // The correctness argument in one assertion. Both trees reach the same verdict
    // and expose DIFFERENT fields, so flattening unconditionally would be
    // verdict-preserving and disclosure-changing — it would widen or narrow what a
    // caller may read while every allow-or-deny test still passed.
    const nested = P.allOf(
      [
        P.hasRole("a"),
        P.allOf([P.hasRole("b"), P.hasRole("c")], { fieldStrategy: "Union" }),
      ],
      { fieldStrategy: "Intersection" },
    );
    assert.deepStrictEqual(simplify(nested), nested);
  });

  it("leaves an empty composite alone", () => {
    // Not redundant: one always allows and the other never does, so "simplifying"
    // either would be replacing it.
    assert.deepStrictEqual(simplify(P.allOf([])), P.allOf([]));
    assert.deepStrictEqual(simplify(P.anyOf([])), P.anyOf([]));
  });

  it("never removes a label, so attribution survives", () => {
    // A label is the only thing a denial can be attributed to. Dropping one would
    // silently change what a trace can say.
    const labelled = P.allOf([P.labeled("sod.role", P.allOf([P.hasRole("a")]))]);
    const result = simplify(labelled);
    assert.strictEqual(result._tag, "Labeled");
    assert.include(renderExplanation(explain(result)), "sod.role");
  });

  it("never reorders, merges or drops a rule table's rows", () => {
    // Row order is semantic and the deciding row is chosen by index, so a
    // simplifier that touched the list would change which duties are owed.
    const table = P.rules(
      [P.denyWhen(P.allOf([P.hasRole("a")])), P.permitWhen(P.hasRole("b"))],
      { combining: "DenyOverrides" },
    );
    const result = simplify(table);
    assert.strictEqual(result._tag, "Rules");
    if (result._tag !== "Rules") return;
    assert.strictEqual(result.rules.length, 2);
    const [rule] = result.rules;
    assert.isDefined(rule);
    if (rule === undefined) return;
    assert.strictEqual(rule.effect, "Deny");
    // The row's condition was simplified in place.
    assert.deepStrictEqual(rule.condition, P.hasRole("a"));
  });

  it("is idempotent", () => {
    const nested = P.allOf([P.allOf([P.allOf([P.hasRole("a")])])]);
    const once = simplify(nested);
    assert.deepStrictEqual(simplify(once), once);
    assert.deepStrictEqual(once, P.hasRole("a"));
  });

  it.effect("survives a round trip through JSON, because it produces ordinary policies", () =>
    Effect.gen(function* () {
      const simplified = simplify(
        P.allOf([P.hasRole("a"), P.allOf([P.hasPermission(permission("doc", "read"))])]),
      );
      const restored = yield* Effect.flatMap(P.toJson(simplified), P.fromJson);
      assert.deepStrictEqual(restored, simplified);
    }));

  // -------------------------------------------------------------------------
  // INV-QD-024
  // -------------------------------------------------------------------------

  const leaf: FastCheck.Arbitrary<P.Policy> = FastCheck.oneof(
    FastCheck.constantFrom("editor", "legal", "suspended").map((r) => P.hasRole(r)),
    FastCheck.constant(P.hasPermission(permission("doc", "read"))),
    FastCheck.constant(P.hasPermission(permission("doc", "read"), { fields: ["id"] })),
    FastCheck.constant(P.hasPermission(permission("doc", "meta"), { fields: ["author"] })),
    // A restriction three of the four subjects below hold, so the empty-child
    // cases (the `tree` arm marked ARCH-12 T9) reach an *allowing* outcome with
    // a restriction to lose.
    FastCheck.constant(P.hasRole("editor", { fields: ["id"] })),
    FastCheck.constantFrom("seniority", "absent").map((a) => P.hasAttribute(a, M.gte(1))),
    FastCheck.constant(P.hasResourceAttribute("ownerId", M.eq(M.subjectId()))),
    FastCheck.constant(P.hasRelationship("owner")),
  );

  const strategies = FastCheck.constantFrom(
    "First" as const,
    "Union" as const,
    "Intersection" as const,
  );

  const tree: FastCheck.Arbitrary<P.Policy> = FastCheck.letrec<{ node: P.Policy }>((tie) => ({
    node: FastCheck.oneof(
      { maxDepth: 4, withCrossShrink: true },
      leaf,
      FastCheck.tuple(
        FastCheck.array(tie("node"), { maxLength: 3 }),
        strategies,
      ).map(([ps, fieldStrategy]) => P.allOf(ps, { fieldStrategy })),
      FastCheck.tuple(
        FastCheck.array(tie("node"), { maxLength: 3 }),
        strategies,
      ).map(([ps, fieldStrategy]) => P.anyOf(ps, { fieldStrategy })),
      // ARCH-12 T9: a same-strategy composite holding an *empty* same-strategy
      // child, first or last. Absorbing that child is sound only where an empty
      // merge is the unit (`Intersection`), and the property never generated
      // the case on its own in 120 samples (ARCH-12 C4).
      FastCheck.tuple(strategies, FastCheck.array(tie("node"), { maxLength: 2 }), FastCheck.boolean()).map(
        ([fieldStrategy, rest, emptyFirst]) => {
          const empty = P.allOf([], { fieldStrategy });
          return P.allOf(emptyFirst ? [empty, ...rest] : [...rest, empty], { fieldStrategy });
        },
      ),
      FastCheck.tuple(strategies, FastCheck.array(tie("node"), { maxLength: 2 }), FastCheck.boolean()).map(
        ([fieldStrategy, rest, emptyFirst]) => {
          const empty = P.anyOf([], { fieldStrategy });
          return P.anyOf(emptyFirst ? [empty, ...rest] : [...rest, empty], { fieldStrategy });
        },
      ),
      tie("node").map(P.not),
      tie("node").map((p) => P.labeled("l", p)),
      tie("node").map((p) => P.obliged(obligation("audit.log"), p)),
      FastCheck.array(
        FastCheck.tuple(tie("node"), FastCheck.boolean()).map(([c, permits]) =>
          permits ? P.permitWhen(c) : P.denyWhen(c),
        ),
        { maxLength: 3 },
      ).map((rs) => P.rules(rs)),
    ),
  })).node;

  /** Whether `policy` contains a `Union`/`First` `allOf` holding an empty same-strategy `allOf` (C4's shape). */
  const holdsUnsafeEmptyChild: (policy: P.Policy) => boolean = (policy) =>
    P.foldPolicy<boolean>(policy, (node, children) =>
      children.some((holds) => holds) ||
      (node._tag === "AllOf" &&
        node.fieldStrategy !== "Intersection" &&
        node.policies.some(
          (child) =>
            child._tag === "AllOf" &&
            child.fieldStrategy === node.fieldStrategy &&
            child.policies.length === 0,
        )),
    );

  /** Four subjects, because a rewrite sound for one may not be sound for another. */
  const subjects = [
    subjectWith({ id: "u-1" }),
    subjectWith({ id: "u-1", roles: ["editor"] }),
    subjectWith({ id: "u-1", roles: ["editor", "suspended"], permissions: ["doc:read"] }),
    subjectWith({
      id: "u-1",
      roles: ["legal"],
      permissions: ["doc:read", "doc:meta"],
      attributes: { seniority: 5 },
    }),
  ];

  it.effect("PROPERTY: the verdict, the fields and the duties are unchanged", () =>
    Effect.gen(function* () {
      // Over policies AND subjects. A rewrite that preserved the verdict only for
      // the subjects a test happened to pick would be no guarantee at all — the
      // field-strategy trap in particular is invisible unless two branches allow
      // with different field sets.
      let shrunk = 0;
      let emptyChildCases = 0;
      const resource = { id: "doc-1", ownerId: "u-1" };

      for (const policy of FastCheck.sample(tree, { numRuns: 120, seed: 1030 })) {
        const simplified = simplify(policy);
        if (JSON.stringify(simplified) !== JSON.stringify(policy)) shrunk += 1;
        if (holdsUnsafeEmptyChild(policy)) emptyChildCases += 1;

        for (const subject of subjects) {
          const run = (p: P.Policy) =>
            evaluate(p, { resource }).pipe(Effect.provide(testLayer(subject)));

          const before = yield* run(policy);
          const after = yield* run(simplified);

          const where = `${JSON.stringify(policy)} for ${subject.id}`;
          assert.strictEqual(isAllowed(after), isAllowed(before), `verdict: ${where}`);

          if (isAllowed(before) && isAllowed(after)) {
            assert.deepStrictEqual(
              after.visibleFields,
              before.visibleFields,
              `fields: ${where}`,
            );
            assert.deepStrictEqual(
              after.obligations.map((o) => o.id).sort(),
              before.obligations.map((o) => o.id).sort(),
              `duties: ${where}`,
            );
          }
        }
      }

      // Vacuity guard. If nothing ever shrank, the property above would hold for a
      // `simplify` that returned its argument.
      //
      // The threshold is set below the MEASURED value (66 of 120 trees under
      // seed 1030, numRuns 120 — see the `FastCheck.sample` call above; it was
      // 17 until ARCH-12 T9 added the empty-child arms and the restricted
      // `editor` leaf, which gave the generator more to shrink)
      // rather than at a round number, because the sample is seeded: a guard
      // tuned to a lucky run is how a property test becomes flaky, which is worse
      // than a weak one. Widening the generator is the way to raise this, not
      // raising the number. (JH-06: recorded here, next to the threshold,
      // specifically so changing `tree`'s shape or either of the two numbers
      // above is a visible prompt to re-measure and re-justify `40`, rather
      // than a silently stale margin.)
      assert.isAbove(shrunk, 40, `only ${shrunk} of 120 trees shrank`);

      // Second vacuity guard (ARCH-12 T9): how many sampled trees hold the case
      // C4 was — a `Union`/`First` `allOf` with an empty same-strategy `allOf`
      // child. The generator could build one before T9 but did not, under
      // this seed, in a way an allowing subject reached — which is why the
      // property never found C4. Measured 30 of 120 after; the floor sits below
      // it for the reason the threshold above does.
      //
      // Checked once against the pre-T2 `absorbable` (the empty-child clause
      // removed, not committed): this property failed, seed 1030, on
      // `allOf([allOf([], Union), anyOf([hasPermission(doc:read, ["id"]),
      // anyOf([], Union)], Union)], Union)` for u-1 — simplified `["id"]`
      // against the original's `undefined` (every field).
      assert.isAbove(
        emptyChildCases,
        15,
        `only ${emptyChildCases} of 120 trees hold an empty Union/First child`,
      );
    }),
    60_000,
  );

  it.effect("PROPERTY: simplifying is idempotent on every generated tree", () =>
    Effect.gen(function* () {
      for (const policy of FastCheck.sample(tree, { numRuns: 200, seed: 1030 })) {
        const once = simplify(policy);
        assert.deepStrictEqual(
          simplify(once),
          once,
          `not idempotent: ${JSON.stringify(policy)}`,
        );
      }
    }));

  it(
    "a deep, programmatically-built tree (100k nested Not) does not overflow the call " +
      "stack (RP-01)",
    () => {
      // The same hazard `policyDepth` was fixed for (RolesAndDepth.test.ts's
      // matching regression test): nothing bounds recursion depth for a
      // policy assembled directly rather than decoded from JSON — the smart
      // constructors do not depth-check, so a loop of `not()` builds a tree
      // exactly as deep as the loop runs, and `simplify` is reachable
      // directly on a caller-held `Policy` with no prior decode step at all.
      // `simplify` now walks an explicit array-backed stack (via `Policy.ts`'s
      // `childrenOf`, the same one `policyDepth` uses) instead of native
      // recursion, so this must both return without throwing and produce the
      // correctly-simplified result — a single leaf under 100k `Not` wrappers
      // has no sibling structure for `simplify` to remove, so the shape is
      // unchanged; only the identity of the (already-simplified) leaf differs.
      const n = 100_000;
      let policy: P.Policy = P.hasPermission(permission("doc", "read"));
      for (let i = 0; i < n; i += 1) policy = P.not(policy);

      let result: P.Policy | undefined;
      assert.doesNotThrow(() => {
        result = simplify(policy);
      });
      assert.isDefined(result);
      if (result === undefined) return;
      assert.strictEqual(P.policyDepth(result), n);
    },
    60_000,
  );

  it("a wide tree (250k direct children) does not overflow the argument list", () => {
    // `simplify`'s width twin of the depth regression above — `flatten`
    // itself is `Array.prototype.flatMap`, already stack-safe regardless of
    // width, but the walk that feeds it children must not re-introduce a
    // per-child JS stack frame either.
    const children: ReadonlyArray<P.Policy> = Array.from({ length: 250_000 }, () =>
      P.hasPermission(permission("doc", "read")),
    );
    const wide = P.anyOf(children);
    let result: P.Policy | undefined;
    assert.doesNotThrow(() => {
      result = simplify(wide);
    });
    assert.isDefined(result);
    if (result === undefined) return;
    assert.strictEqual(result._tag, "AnyOf");
    if (result._tag !== "AnyOf") return;
    assert.strictEqual(result.policies.length, 250_000);
  }, 60_000);
});

describe("simplify folds through foldPolicy (ARCH-02)", () => {
  it("Rules children stay aligned with their rows", () => {
    const original = P.rules([
      P.permitWhen(P.hasRole("a")),
      P.denyWhen(P.not(P.not(P.hasRole("b")))),
      P.permitWhen(P.hasRole("c")),
    ]);
    const out = simplify(original);
    assert.strictEqual(out._tag, "Rules");
    if (out._tag !== "Rules") return;
    assert.deepStrictEqual(
      out.rules.map((r) => r.effect),
      ["Permit", "Deny", "Permit"],
    );
    // The middle row keeps its `Not`: double negation is not rewritten (ADR-QD-030).
    assert.deepStrictEqual(
      out.rules.map((r) => (r.condition._tag === "HasRole" ? r.condition.role : r.condition._tag)),
      ["a", "Not", "c"],
    );
  });

  it("a child shared by identity is rewritten once and shared in the result", () => {
    const shared = P.labeled("shared", P.not(P.hasRole("editor")));
    const out = simplify(P.allOf([shared, shared]));
    if (out._tag === "AllOf") assert.strictEqual(out.policies[0], out.policies[1]);
  });
});

describe("INV-QD-024 counterexamples (C4)", () => {
  /**
   * `simplify(p)` must disclose exactly what `p` does. An empty `allOf` allows
   * with `undefined` — the lattice's top — and top is `Intersection`'s unit but
   * `Union`'s *absorbing* element, and `First` has no unit at all, so absorbing
   * an empty same-strategy child is sound only under `Intersection`. A strategy
   * outside the union merges to `[]`, so unwrapping its one child widens from no
   * fields to that child's (CCR-QD-174, ARCH-12 C4).
   */
  const sameDisclosure = (policy: P.Policy, roles: ReadonlyArray<string>) =>
    Effect.gen(function* () {
      const layer = testLayer(subjectWith({ id: "u-1", roles: [...roles] }));
      const before = yield* evaluate(policy).pipe(Effect.provide(layer));
      const after = yield* evaluate(simplify(policy)).pipe(Effect.provide(layer));
      assert.strictEqual(isAllowed(after), isAllowed(before), "verdict");
      if (!isAllowed(before) || !isAllowed(after)) return;
      assert.deepStrictEqual(after.visibleFields, before.visibleFields, "fields");
    });

  const x = P.hasRole("editor", { fields: ["a"] });
  const xor: P.FieldStrategy = JSON.parse('"Xor"');

  it.effect("an empty Union allOf ahead of a restricting child is not absorbed", () =>
    sameDisclosure(
      P.allOf([P.allOf([], { fieldStrategy: "Union" }), x], { fieldStrategy: "Union" }),
      ["editor"],
    ));

  it.effect("an empty Union allOf after a restricting child is not absorbed", () =>
    sameDisclosure(
      P.allOf([x, P.allOf([], { fieldStrategy: "Union" })], { fieldStrategy: "Union" }),
      ["editor"],
    ));

  it.effect("an empty First allOf ahead of a restricting child is not absorbed", () =>
    sameDisclosure(
      P.allOf([P.allOf([], { fieldStrategy: "First" }), x], { fieldStrategy: "First" }),
      ["editor"],
    ));

  it.effect("an empty Intersection allOf is still absorbed: top is its unit", () =>
    Effect.gen(function* () {
      const policy = P.allOf([P.allOf([]), x]);
      yield* sameDisclosure(policy, ["editor"]);
      // Still a sound rewrite, so still taken.
      assert.deepStrictEqual(simplify(policy), x);
    }));

  it.effect("an empty nested anyOf denies and contributes no field set, so it is absorbed", () =>
    Effect.gen(function* () {
      for (const fieldStrategy of ["Intersection", "Union", "First"] as const) {
        const policy = P.anyOf([P.anyOf([], { fieldStrategy }), x], { fieldStrategy });
        yield* sameDisclosure(policy, ["editor"]);
        assert.deepStrictEqual(simplify(policy), x, fieldStrategy);
      }
    }));

  it.effect("a single-child allOf under a strategy outside the union is not unwrapped", () =>
    sameDisclosure(P.allOf([P.hasRole("a")], { fieldStrategy: xor }), ["a"]));

  it.effect("a single-child anyOf under a strategy outside the union is not unwrapped", () =>
    sameDisclosure(P.anyOf([P.hasRole("a")], { fieldStrategy: xor }), ["a"]));
});

describe("INV-QD-024 over (allowed, undetermined) (ADR-QD-214)", () => {
  // A rewrite that replaces a sub-policy which can be undetermined with a constant or a
  // determined form changes whether a refusal could have gone the other way, so `evaluate`
  // of a simplified policy must agree with `evaluate` of the original on the verdict and on
  // the root's mark. The policies draw leaves whose answers a world can leave open.
  const base = policyArbitrary({ draws: "answers", maxDepth: 3 });
  /** Leaves that read inside an array or an object, where an inner answer can be lost. */
  const compositePool = FastCheck.constantFrom(
    P.hasAttribute("clearance", M.someMatch(M.gte(3))),
    P.hasAttribute("clearance", M.everyMatch(M.eq(M.subject("manager")))),
    P.hasAttribute("clearance", M.size(M.eq(M.subject("manager")))),
    P.hasResourceAttribute("scores", M.someMatch(M.gte(3))),
    P.hasResourceAttribute("meta", M.fieldMatch("ownerId", M.eq(M.subject("manager")))),
  );
  const leafPool = FastCheck.oneof(
    FastCheck.constantFrom(
      P.hasRelationship("blocked"),
      P.hasActed("flagged", { scope: "Any" }),
      P.hasNotActed("cleared", { scope: "Any" }),
      P.hasAttribute("clearance", M.gte(3)),
      P.hasResourceAttribute("level", M.gte(3)),
      P.hasResourceAttribute("ownerId", M.eq(M.subject("manager"))),
      P.hasRole("member"),
      P.hasRole("admin"),
    ),
    compositePool,
  );
  /** Rows over one or two leaves, so an open answer usually sits in a row that decides. */
  const condition = FastCheck.oneof(
    leafPool,
    FastCheck.tuple(leafPool, leafPool).map(([a, b]) => P.allOf([a, b])),
    FastCheck.tuple(leafPool, leafPool).map(([a, b]) => P.anyOf([a, b])),
  );
  const table = FastCheck.tuple(
    FastCheck.array(
      FastCheck.tuple(condition, FastCheck.boolean()).map(([c, permits]) =>
        permits ? P.permitWhen(c) : P.denyWhen(c),
      ),
      { minLength: 1, maxLength: 3 },
    ),
    FastCheck.constantFrom<P.Combining>("FirstApplicable", "PermitOverrides", "DenyOverrides"),
  ).map(([rs, combining]) => P.rules(rs, { combining }));
  /** The shapes `simplify` rewrites (single-child and same-kind nesting) around such a table. */
  const wrapped = FastCheck.tuple(table, leafPool, compositePool).chain(([t, leaf, composite]) =>
    FastCheck.constantFrom(
      t,
      P.allOf([t]),
      P.anyOf([t]),
      P.allOf([P.allOf([t, leaf])]),
      P.anyOf([P.anyOf([leaf, t])]),
      P.labeled("l", P.allOf([t, leaf])),
      P.not(P.allOf([t])),
      P.not(leaf),
      P.allOf([P.not(composite), t]),
    ),
  );
  const answers = FastCheck.oneof(
    { weight: 1, arbitrary: base },
    { weight: 3, arbitrary: wrapped },
  );
  /** Half the worlds leave the relationship and the history unanswered, the commonest open case. */
  const worlds = FastCheck.oneof(
    answerWorldArbitrary,
    FastCheck.record({
      related: FastCheck.constant<RelatedResult>("Unknown"),
      acted: FastCheck.constant<ActedResult>("Unknown"),
    }),
  );
  const marked = (trace: Trace): boolean => trace.undetermined === true;
  /** The leaves whose answer a world can leave open: everything that reads a port or a value that may be absent. */
  const OPEN_TAGS: ReadonlySet<string> = new Set([
    "HasRelationship",
    "HasActed",
    "HasNotActed",
    "HasAttribute",
    "HasResourceAttribute",
    "HasSignature",
  ]);
  const COMPOSITE_TAGS: ReadonlySet<string> = new Set(["FieldMatch", "SomeMatch", "EveryMatch", "Size"]);
  interface Shape {
    /** The subtree holds a leaf that can be undetermined. */
    readonly open: boolean;
    /** Some `Not` in the subtree has such a leaf under it. */
    readonly notOverOpen: boolean;
    /** The subtree holds a composite matcher leaf. */
    readonly composite: boolean;
  }
  const shapeOf = (policy: P.Policy): Shape =>
    P.foldPolicy<Shape>(policy, (node, children) => {
      const open = OPEN_TAGS.has(node._tag) || children.some((c) => c.open);
      return {
        open,
        notOverOpen:
          (node._tag === "Not" && open) || children.some((c) => c.notOverOpen),
        composite:
          ((node._tag === "HasAttribute" || node._tag === "HasResourceAttribute") &&
            COMPOSITE_TAGS.has(node.matcher._tag)) ||
          children.some((c) => c.composite),
      };
    });
  /** Whether any node of the trace is marked, found without recursion. */
  const holdsMark = (trace: Trace): boolean => {
    const stack: Array<Trace> = [trace];
    for (let next = stack.pop(); next !== undefined; next = stack.pop()) {
      if (marked(next)) return true;
      stack.push(...next.children);
    }
    return false;
  };

  it.effect("simplify preserves the verdict and the mark", () =>
    Effect.gen(function* () {
      const seen = { marked: 0, rootMarked: 0, rewritten: 0, notOverOpen: 0, composite: 0 };
      yield* Effect.promise(() =>
        FastCheck.assert(
          FastCheck.asyncProperty(answers, worlds, (policy, world) =>
            Effect.runPromise(
              Effect.gen(function* () {
                const shape = shapeOf(policy);
                if (shape.notOverOpen) seen.notOverOpen += 1;
                if (shape.composite) seen.composite += 1;
                const simplified = simplify(policy);
                if (JSON.stringify(simplified) !== JSON.stringify(policy)) seen.rewritten += 1;
                const run = (p: P.Policy) =>
                  evaluate(p, { resource: answerWorldResource(world), action: "read" }).pipe(
                    Effect.provide(answerWorldLayer(world)),
                    Effect.result,
                  );
                const before = yield* run(policy);
                const after = yield* run(simplified);
                const where = `${JSON.stringify(policy)} in ${JSON.stringify(world)}`;
                if (Result.isFailure(before) || Result.isFailure(after)) {
                  assert.strictEqual(
                    Result.isFailure(after) ? after.failure._tag : "answered",
                    Result.isFailure(before) ? before.failure._tag : "answered",
                    `failure: ${where}`,
                  );
                  return;
                }
                assert.strictEqual(
                  isAllowed(after.success),
                  isAllowed(before.success),
                  `verdict: ${where}`,
                );
                assert.strictEqual(
                  marked(after.success.trace),
                  marked(before.success.trace),
                  `mark: ${where}`,
                );
                if (holdsMark(before.success.trace)) seen.marked += 1;
                if (marked(before.success.trace)) seen.rootMarked += 1;
              }),
            ),
          ),
          { seed: 4243, numRuns: 800 },
        ),
      );
      assert.isAtLeast(seen.marked, 300, "at least 300 samples hold a marked node");
      assert.isAtLeast(seen.rootMarked, 100, "and at least 100 are marked at the root");
      assert.isAbove(seen.rewritten, 0, "and simplify rewrote some of them");
      assert.isAtLeast(seen.notOverOpen, 100, "at least 100 samples hold a not over a leaf that can be undetermined");
      assert.isAtLeast(seen.composite, 250, "at least 250 samples hold a composite matcher leaf");
          }),
  );
});
