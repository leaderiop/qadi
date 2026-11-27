/**
 * One test per value outside a closed union, per reader.
 *
 * A closed-union policy field that is read in process fails closed (ADR-QD-213): a rule
 * `effect` that is not `"Permit"` is a Deny and a leaf `scope` that is not `"Any"` is
 * `"Resource"`, the member that permits least, as `combining` (CCR-QD-174) and
 * `fieldStrategy` (ADR-QD-092) already are. Decode rejects every such value (ADR-QD-006), so
 * only a policy built in code carries one, and three readers meet it: `evaluate`,
 * `toPredicate` and `explain`. They must read the one normalised fact, so a table that holds
 * the value decides as the table that holds the member it is read as, in all three, and a
 * sentence about it names the value and what it is evaluated as.
 *
 * Every value is built through `JSON.parse`, never a cast.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Result from "effect/Result";
import { isAllowed } from "../src/Decision.ts";
import { decisionHistoryFromEvents } from "../src/DecisionHistory.ts";
import { PolicyNotTranslatable } from "../src/Errors.ts";
import { evaluate } from "../src/Evaluate.ts";
import { explain, renderExplanation } from "../src/Explanation.ts";
import * as M from "../src/Matcher.ts";
import * as P from "../src/Policy.ts";
import { isAnyActedLeaf } from "../src/PortAccess.ts";
import { evaluatePredicate, toPredicate } from "../src/Predicate.ts";
import { isHistoryScope, isResourceScoped } from "../src/ScopedLeaf.ts";
import { signatureHistoryFromSignatures } from "../src/SignatureHistory.ts";
import { leafOf, OUTSIDE_UNION, subjectWith, testLayer } from "./helpers.ts";
import type { OutsideUnion } from "./helpers.ts";

/** Applies to everyone. */
const always = P.allOf([]);

const named = (entry: OutsideUnion): string => entry.label ?? "undefined";

const entryOf = (json: string): OutsideUnion => ({ label: json, value: JSON.parse(json), shown: json });

/** The values an effect is tested over: the shared list and the near miss in the other case. */
const EFFECTS: ReadonlyArray<OutsideUnion> = [...OUTSIDE_UNION, entryOf('"permit"')];

/** The values a scope is tested over: the shared list and both near misses in the other case. */
const SCOPES: ReadonlyArray<OutsideUnion> = [
  ...OUTSIDE_UNION,
  entryOf('"any"'),
  entryOf('"resource"'),
];

const COMBININGS: ReadonlyArray<P.Combining> = [
  "FirstApplicable",
  "DenyOverrides",
  "PermitOverrides",
];

/** An `effect` of the type, from whatever the value is: an absent value stays absent. */
const effectOf = (value: unknown): P.RuleEffect => {
  const held: { readonly effect: P.RuleEffect } = JSON.parse(JSON.stringify({ effect: value }));
  return held.effect;
};

const oddRow = (condition: P.Policy, value: unknown): P.Rule => ({
  condition,
  effect: effectOf(value),
});

/** The three table shapes, each with the value in a row and with `Deny` there. */
const shapes = (
  value: unknown,
  condition: P.Policy,
): ReadonlyArray<{ readonly odd: ReadonlyArray<P.Rule>; readonly twin: ReadonlyArray<P.Rule> }> => [
  {
    odd: [P.permitWhen(condition), oddRow(condition, value)],
    twin: [P.permitWhen(condition), P.denyWhen(condition)],
  },
  {
    odd: [oddRow(condition, value), P.permitWhen(condition)],
    twin: [P.denyWhen(condition), P.permitWhen(condition)],
  },
  { odd: [oddRow(condition, value)], twin: [P.denyWhen(condition)] },
];

const editor = subjectWith({ id: "u1", roles: ["editor"] });

const run = (policy: P.Policy, options?: Parameters<typeof evaluate>[1]) =>
  evaluate(policy, options).pipe(Effect.provide(testLayer(editor)));

const translate = (policy: P.Policy) => toPredicate(policy).pipe(Effect.provide(testLayer(editor)));

const sealed = P.hasResourceAttribute("sealed", M.eq(M.literal(true)));
const SEALED_ROWS = [
  { id: "r1", sealed: true },
  { id: "r2", sealed: false },
];

describe("a rule effect outside its closed union is a Deny (ADR-QD-213)", () => {
  for (const entry of EFFECTS) {
    it.effect(`evaluate reads the effect ${named(entry)} as Deny, under every algorithm`, () =>
      Effect.gen(function* () {
        for (const combining of COMBININGS) {
          for (const { odd, twin } of shapes(entry.value, always)) {
            const decided = yield* run(P.rules(odd, { combining }));
            const reference = yield* run(P.rules(twin, { combining }));
            const where = `${named(entry)} under ${combining}`;
            assert.strictEqual(isAllowed(decided), isAllowed(reference), where);
            assert.deepStrictEqual(decided.trace, reference.trace, where);
          }
        }
      }),
    );

    it.effect(`under DenyOverrides a row with the effect ${named(entry)} outweighs an earlier Permit`, () =>
      Effect.gen(function* () {
        const decided = yield* run(
          P.rules([P.permitWhen(always), oddRow(always, entry.value)], {
            combining: "DenyOverrides",
          }),
        );
        assert.isFalse(isAllowed(decided), named(entry));
        assert.strictEqual(decided.trace.reason, "rules[1] denied", named(entry));
      }),
    );

    it.effect(`the literal answers of a table with the effect ${named(entry)}, so a twin cannot agree on a wrong one`, () =>
      Effect.gen(function* () {
        const firstApplicable = yield* run(P.rules([oddRow(always, entry.value)]));
        assert.isFalse(isAllowed(firstApplicable), named(entry));
        assert.strictEqual(firstApplicable.trace.reason, "rules[0] denied", named(entry));
        const permitOverrides = yield* run(
          P.rules([oddRow(always, entry.value), P.permitWhen(always)], {
            combining: "PermitOverrides",
          }),
        );
        assert.isTrue(isAllowed(permitOverrides), named(entry));
        assert.strictEqual(permitOverrides.trace.reason, "rules[1] permitted", named(entry));
      }),
    );

    it.effect(`a concurrent evaluation reads the effect ${named(entry)} as Deny too`, () =>
      Effect.gen(function* () {
        const policy = P.rules([P.permitWhen(always), oddRow(always, entry.value)], {
          combining: "DenyOverrides",
        });
        const sequential = yield* run(policy);
        const concurrent = yield* run(policy, { concurrency: "unbounded" });
        assert.isFalse(isAllowed(sequential), named(entry));
        assert.isFalse(isAllowed(concurrent), named(entry));
        assert.deepStrictEqual(concurrent.trace, sequential.trace, named(entry));
      }),
    );

    it.effect(`toPredicate reads the effect ${named(entry)} as Deny and agrees with evaluate`, () =>
      Effect.gen(function* () {
        for (const combining of COMBININGS) {
          for (const { odd, twin } of shapes(entry.value, sealed)) {
            const written = P.rules(odd, { combining });
            const predicate = yield* translate(written);
            const reference = yield* translate(P.rules(twin, { combining }));
            const where = `${named(entry)} under ${combining}`;
            assert.deepStrictEqual(predicate, reference, where);
            for (const row of SEALED_ROWS) {
              const decision = yield* run(written, { resource: row });
              assert.strictEqual(
                evaluatePredicate(predicate, row),
                isAllowed(decision),
                `${where} on ${JSON.stringify(row)}`,
              );
            }
          }
        }
      }),
    );

    it.effect(`toPredicate folds a table with the effect ${named(entry)} before a Permit to False`, () =>
      Effect.gen(function* () {
        const folded = yield* translate(
          P.rules([oddRow(P.hasRole("editor"), entry.value), P.permitWhen(P.hasRole("editor"))], {
            combining: "DenyOverrides",
          }),
        );
        assert.deepStrictEqual(folded, { _tag: "False" }, named(entry));
      }),
    );

    it(`explain keeps the effect ${named(entry)} and renderExplanation names it`, () => {
      const written = effectOf(entry.value);
      const explanation = explain(P.rules([{ condition: P.hasRole("editor"), effect: written }]));
      assert.strictEqual(explanation._tag, "Table");
      if (explanation._tag !== "Table") return;
      assert.deepStrictEqual(explanation.rows[0]?.effect, written, named(entry));
      assert.strictEqual(
        renderExplanation(explanation),
        "a rule table where the first row that applies decides, " +
          "and a deny row whose condition cannot be established applies: " +
          `[0] deny (the effect ${entry.shown} is outside the closed union and is evaluated as Deny) ` +
          "when requires role `editor`",
        named(entry),
      );
    });
  }
});

type ScopedTag = "HasActed" | "HasNotActed" | "HasSignature";
const SCOPED_TAGS: ReadonlyArray<ScopedTag> = ["HasActed", "HasNotActed", "HasSignature"];

/** A scoped leaf with `scope` as given: an absent value leaves the key out. */
const scopedLeaf = (tag: ScopedTag, scope: unknown): P.Policy => {
  const asks = tag === "HasSignature" ? { meaning: "approved" } : { event: "viewed" };
  return JSON.parse(JSON.stringify({ _tag: tag, ...asks, scope }));
};

/**
 * The subject viewed some other resource and holds a subject-wide signature, and nothing
 * about `r1`: a subject-wide read finds both, a read about `r1` finds neither.
 */
const scopedLayer = testLayer(subjectWith({ id: "u1" }), {
  DecisionHistory: decisionHistoryFromEvents([
    { subjectId: "u1", event: "viewed", resourceId: "elsewhere" },
  ]),
  SignatureHistory: signatureHistoryFromSignatures([{ subjectId: "u1", meaning: "approved" }]),
});

const ask = (leaf: P.Policy, resource: { readonly id?: string }) =>
  evaluate(leaf, { resource }).pipe(Effect.provide(scopedLayer));

/** What the leaf says about `r1` when it asks about `r1`: only `hasNotActed` holds. */
const ABOUT_THE_RESOURCE: Readonly<Record<ScopedTag, boolean>> = {
  HasActed: false,
  HasNotActed: true,
  HasSignature: false,
};

const RESOURCE_DETAIL: Readonly<Record<ScopedTag, string>> = {
  HasActed: "the subject has viewed this resource",
  HasNotActed: "the subject has not viewed this resource",
  HasSignature: "the subject has a signature meaning 'approved' for this resource",
};

describe("a leaf scope outside its closed union is Resource (ADR-QD-213)", () => {
  for (const entry of SCOPES) {
    for (const tag of SCOPED_TAGS) {
      it.effect(`evaluate reads the scope ${named(entry)} of ${tag} as Resource`, () =>
        Effect.gen(function* () {
          const decided = yield* ask(scopedLeaf(tag, entry.value), { id: "r1" });
          const reference = yield* ask(scopedLeaf(tag, "Resource"), { id: "r1" });
          assert.strictEqual(isAllowed(reference), ABOUT_THE_RESOURCE[tag]);
          assert.strictEqual(isAllowed(decided), isAllowed(reference), named(entry));
          assert.deepStrictEqual(decided.trace, reference.trace, named(entry));
        }),
      );

      it.effect(`the scope ${named(entry)} of ${tag} needs a resource id, as Resource does`, () =>
        Effect.gen(function* () {
          const failed = (leaf: P.Policy) =>
            Effect.map(Effect.result(ask(leaf, {})), (result) =>
              Result.isFailure(result) ? result.failure._tag : "answered",
            );
          assert.strictEqual(yield* failed(scopedLeaf(tag, "Resource")), "MissingResourceId");
          assert.strictEqual(yield* failed(scopedLeaf(tag, entry.value)), "MissingResourceId", named(entry));
        }),
      );

      it(`explain names the scope ${named(entry)} of ${tag} and what it is read as`, () => {
        const explanation = explain(scopedLeaf(tag, entry.value));
        assert.strictEqual(explanation._tag, "Requirement");
        if (explanation._tag !== "Requirement") return;
        assert.strictEqual(
          explanation.detail,
          `${RESOURCE_DETAIL[tag]} (the scope ${entry.shown} is outside the closed union and is read as "Resource")`,
          named(entry),
        );
        assert.isString(renderExplanation(explanation), named(entry));
      });
    }
  }
});

describe("a leaf scope test is one test: isAnyActedLeaf is the negation of isResourceScoped (ADR-QD-213)", () => {
  const VALUES: ReadonlyArray<OutsideUnion> = [...SCOPES, entryOf('"Any"'), entryOf('"Resource"')];
  for (const entry of VALUES) {
    it(`the two agree on the scope ${named(entry)} of both acted leaves`, () => {
      const acted = leafOf("HasActed", scopedLeaf("HasActed", entry.value));
      assert.strictEqual(isAnyActedLeaf(acted), !isResourceScoped(acted), `HasActed ${named(entry)}`);
      const notActed = leafOf("HasNotActed", scopedLeaf("HasNotActed", entry.value));
      assert.strictEqual(
        isAnyActedLeaf(notActed),
        !isResourceScoped(notActed),
        `HasNotActed ${named(entry)}`,
      );
    });
  }
});

describe("what a closed-union value already meant is kept (ADR-QD-213)", () => {
  it.effect("the scope Any reads the subject alone and Resource reads r1", () =>
    Effect.gen(function* () {
      for (const tag of SCOPED_TAGS) {
        const wide = yield* ask(scopedLeaf(tag, "Any"), { id: "r1" });
        const narrow = yield* ask(scopedLeaf(tag, "Resource"), { id: "r1" });
        assert.strictEqual(isAllowed(wide), !ABOUT_THE_RESOURCE[tag], tag);
        assert.strictEqual(isAllowed(narrow), ABOUT_THE_RESOURCE[tag], tag);
      }
    }),
  );

  it.effect("a Deny row wins under DenyOverrides and a Permit row under PermitOverrides", () =>
    Effect.gen(function* () {
      const deny = yield* run(
        P.rules([P.denyWhen(always), P.permitWhen(always)], { combining: "DenyOverrides" }),
      );
      assert.isFalse(isAllowed(deny));
      assert.strictEqual(deny.trace.reason, "rules[0] denied");
      const permit = yield* run(
        P.rules([P.permitWhen(always), P.denyWhen(always)], { combining: "PermitOverrides" }),
      );
      assert.isTrue(isAllowed(permit));
      assert.strictEqual(permit.trace.reason, "rules[0] permitted");
    }),
  );

  it.effect("an empty rule table denies, under every algorithm", () =>
    Effect.gen(function* () {
      for (const combining of COMBININGS) {
        const decided = yield* run(P.rules([], { combining }));
        assert.isFalse(isAllowed(decided), combining);
        assert.strictEqual(decided.trace.reason, "no rule applied", combining);
      }
    }),
  );

  it.effect("decode refuses every effect outside the union", () =>
    Effect.gen(function* () {
      const condition = yield* P.toJsonValue(always);
      for (const entry of EFFECTS) {
        const wire = { _tag: "Rules", rules: [{ condition, effect: entry.value }], combining: "FirstApplicable" };
        const decoded = yield* Effect.result(P.fromJsonValue(JSON.parse(JSON.stringify(wire))));
        assert.isTrue(Result.isFailure(decoded), named(entry));
      }
    }),
  );

  it.effect("decode refuses every scope outside the union", () =>
    Effect.gen(function* () {
      for (const entry of SCOPES) {
        for (const tag of SCOPED_TAGS) {
          const decoded = yield* Effect.result(P.fromJsonValue(JSON.parse(JSON.stringify(scopedLeaf(tag, entry.value)))));
          assert.isTrue(Result.isFailure(decoded), `${tag} ${named(entry)}`);
        }
      }
    }),
  );

  it.effect("toPredicate refuses a history leaf of any scope but Any, with Resource's own reason", () =>
    Effect.gen(function* () {
      const refusal = (policy: P.Policy) =>
        Effect.map(Effect.result(translate(policy)), (result) =>
          Result.isFailure(result) && result.failure instanceof PolicyNotTranslatable
            ? { policyTag: result.failure.policyTag, reason: result.failure.reason }
            : undefined,
        );
      for (const tag of SCOPED_TAGS) {
        const reference = yield* refusal(scopedLeaf(tag, "Resource"));
        assert.isDefined(reference, tag);
        for (const entry of SCOPES) {
          assert.deepStrictEqual(yield* refusal(scopedLeaf(tag, entry.value)), reference, `${tag} ${named(entry)}`);
        }
      }
    }),
  );
});

describe("isRuleEffect admits exactly Permit and Deny, and effectiveEffect reads every other value as Deny (ADR-QD-213)", () => {
  const stringifies = { toString: () => "Permit" };

  it("isRuleEffect is true for the two members only", () => {
    assert.isTrue(P.isRuleEffect("Permit"));
    assert.isTrue(P.isRuleEffect("Deny"));
    for (const entry of EFFECTS) assert.isFalse(P.isRuleEffect(entry.value), named(entry));
    assert.isFalse(P.isRuleEffect(Symbol("Permit")));
    assert.isFalse(P.isRuleEffect(stringifies));
    assert.isFalse(P.isRuleEffect("Permit "));
  });

  it("effectiveEffect keeps each member and reads every other value as Deny", () => {
    assert.strictEqual(P.effectiveEffect("Permit"), "Permit");
    assert.strictEqual(P.effectiveEffect("Deny"), "Deny");
    for (const entry of EFFECTS) {
      assert.strictEqual(P.effectiveEffect(effectOf(entry.value)), "Deny", named(entry));
    }
  });
});

describe("isHistoryScope admits exactly Resource and Any, and isResourceScoped reads every other value as Resource (ADR-QD-213)", () => {
  const stringifies = { toString: () => "Any" };
  const VALUES: ReadonlyArray<OutsideUnion> = [...SCOPES, entryOf('"Any"'), entryOf('"Resource"')];

  it("isHistoryScope is true for the two members only", () => {
    assert.isTrue(isHistoryScope("Resource"));
    assert.isTrue(isHistoryScope("Any"));
    for (const entry of SCOPES) assert.isFalse(isHistoryScope(entry.value), named(entry));
    assert.isFalse(isHistoryScope(Symbol("Any")));
    assert.isFalse(isHistoryScope(stringifies));
  });

  it("isResourceScoped is false for Any only", () => {
    for (const entry of VALUES) {
      assert.strictEqual(
        isResourceScoped(leafOf("HasActed", scopedLeaf("HasActed", entry.value))),
        entry.value !== "Any",
        named(entry),
      );
    }
  });
});
