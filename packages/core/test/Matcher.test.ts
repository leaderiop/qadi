import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import * as FastCheck from "fast-check";
import { makeSubjectId } from "../src/Identity.ts";
import * as M from "../src/Matcher.ts";
import { chain, matcherArbitrary, sparseArray } from "./helpers.ts";
import {
  compareLabels,
  isSecurityLabel,
  join,
  labelDominates,
  meet,
  type SecurityLabel,
} from "../src/SecurityLabel.ts";

const ctx: M.MatcherContext = {
  subject: { dept: "eng", nested: { deep: 7 } },
  subjectId: makeSubjectId("u1"),
  resource: { owner: "eng", tags: ["a", "b"] },
  action: "write",
};

const run = (matcher: M.Matcher, value: unknown) => M.evaluateMatcher(matcher, value, ctx);
const judge = (matcher: M.Matcher, value: unknown) => M.judgeMatcher(matcher, value, ctx);

describe("matchers", () => {
  it("eq compares against a literal", () => {
    assert.isTrue(run(M.eq(M.literal(1)), 1));
    assert.isFalse(run(M.eq(M.literal(1)), 2));
  });

  it("eq resolves a subject reference", () => {
    assert.isTrue(run(M.eq(M.subject("dept")), "eng"));
  });

  it("eq resolves a resource reference", () => {
    assert.isTrue(run(M.eq(M.resource("owner")), "eng"));
  });

  it("eq resolves the action reference", () => {
    assert.isTrue(run(M.eq(M.action()), "write"));
    assert.isFalse(run(M.eq(M.action()), "read"));
  });

  it("neq inverts eq", () => {
    assert.isTrue(run(M.neq(M.literal(1)), 2));
    assert.isFalse(run(M.neq(M.literal(1)), 1));
  });

  it("eq/neq treat null as an ordinary operand, unlike exists() (RD-06)", () => {
    // `exists()` treats `null` as absent; `eq`/`neq` guard only `undefined`
    // and compare `null` like any other value — a deliberate split pinned
    // here, not the same "absent" test duplicated.
    assert.isTrue(run(M.eq(M.literal(null)), null));
    assert.isFalse(run(M.neq(M.literal(null)), null));
    assert.isFalse(run(M.eq(M.literal(null)), undefined));
  });

  it("in tests membership", () => {
    assert.isTrue(run(M.inArray([1, 2]), 2));
    assert.isFalse(run(M.inArray([1, 2]), 3));
  });

  it("exists rejects null and undefined but accepts falsy values", () => {
    assert.isTrue(run(M.exists(), 0));
    assert.isTrue(run(M.exists(), ""));
    assert.isFalse(run(M.exists(), null));
    assert.isFalse(run(M.exists(), undefined));
  });

  it.effect(
    "the Matcher schema rejects a non-finite Gte/Lt bound at decode, not only at evaluation",
    () =>
      Effect.gen(function* () {
        // Item 3, core-adoption-sweep (issue #107): `Schema.Finite` replaced
        // `Schema.Number` on `Gte`/`Lt`'s `value` field, so a bound of
        // `Infinity`/`NaN` — reachable from untrusted JSON via `1e400`, per
        // `gte`'s doc comment — now fails to decode at all rather than
        // decoding into a `Matcher` that only fails closed once evaluated.
        const infiniteGte = yield* Effect.result(
          Schema.decodeUnknownEffect(M.Matcher)({
            _tag: "Gte",
            value: Number.POSITIVE_INFINITY,
          }),
        );
        assert.strictEqual(infiniteGte._tag, "Failure");

        const nanLt = yield* Effect.result(
          Schema.decodeUnknownEffect(M.Matcher)({ _tag: "Lt", value: Number.NaN }),
        );
        assert.strictEqual(nanLt._tag, "Failure");

        // The positive control: a finite bound still decodes.
        const finiteGte = yield* Effect.result(
          Schema.decodeUnknownEffect(M.Matcher)({ _tag: "Gte", value: 3 }),
        );
        assert.strictEqual(finiteGte._tag, "Success");
      }),
  );

  it.effect(
    "the Matcher schema rejects an unrecognized ValueRef tag, rather than silently " +
      "widening (MH-01)",
    () =>
      Effect.gen(function* () {
        // `resolveRef`'s own default arm says an unknown ref tag would compile
        // and return `undefined` silently, which denies everything — the safe
        // direction, but only because that switch happens to be exhaustive by
        // construction (AGENTS.md §5a). This pins the earlier boundary: a
        // `ValueRef` is a closed `Schema.Union` of five tagged structs, so an
        // unrecognized sixth tag must fail decode before `resolveRef` is ever
        // reached, the same as an unknown `fieldStrategy` must fail before
        // `mergeFields` is reached.
        const result = yield* Effect.result(
          Schema.decodeUnknownEffect(M.Matcher)({
            _tag: "Eq",
            ref: { _tag: "NopeRef" },
          }),
        );
        assert.strictEqual(result._tag, "Failure");
      }),
  );

  it("contains works on arrays and strings only", () => {
    assert.isTrue(run(M.contains("a"), ["a", "b"]));
    assert.isTrue(run(M.contains("ell"), "hello"));
    assert.isFalse(run(M.contains("a"), 42));
    assert.isFalse(run(M.contains(1), "1"));
  });

  it("fieldMatch descends into an object", () => {
    assert.isTrue(run(M.fieldMatch("deep", M.gte(7)), { deep: 7 }));
    assert.isFalse(run(M.fieldMatch("deep", M.gte(7)), "not an object"));
  });

  it("fieldMatch refuses a NON-OBJECT whose property would have matched", () => {
    // A mutation survivor found this. Every existing case used a non-object whose
    // property was `undefined`, so `isObject(v) && …` and `isObject(v) || …` agreed
    // by accident — both false. A string has a real `length`, so the two disagree:
    // the guard denies, and dropping it would read the property off a primitive.
    //
    // `"hello".length` is 5, which satisfies `gte(3)`. The answer must still be
    // false, because a string is not an object with a `length` field the policy
    // author meant to address.
    assert.isFalse(run(M.fieldMatch("length", M.gte(3)), "hello"));
    // An array IS an object, so this one legitimately matches — which is the
    // contrast that makes the string case meaningful rather than incidental.
    assert.isTrue(run(M.fieldMatch("length", M.gte(3)), [1, 2, 3]));
  });

  it("someMatch and everyMatch quantify over arrays", () => {
    assert.isTrue(run(M.someMatch(M.gte(3)), [1, 5]));
    assert.isFalse(run(M.someMatch(M.gte(3)), [1, 2]));
    assert.isTrue(run(M.everyMatch(M.gte(1)), [1, 5]));
    assert.isFalse(run(M.everyMatch(M.gte(3)), [1, 5]));
    assert.isFalse(run(M.everyMatch(M.gte(1)), "not an array"));
  });

  it("size applies a matcher to a length", () => {
    assert.isTrue(run(M.size(M.gte(2)), ["a", "b"]));
    assert.isTrue(run(M.size(M.gte(2)), "ab"));
    assert.isFalse(run(M.size(M.gte(2)), 42));
  });

  it("size denies rather than throwing against null or undefined", () => {
    // `lengthOf` reads `.length` off arrays and strings only; `null`/`undefined`
    // have neither, and unlike `42` (which merely has no `.length`, so reading
    // it is `undefined` without throwing) they throw on property access if the
    // `Array.isArray`/`typeof ... === "string"` guards are ever bypassed.
    assert.isFalse(run(M.size(M.gte(2)), null));
    assert.isFalse(run(M.size(M.gte(2)), undefined));
  });

  it("size short-circuits on an unmeasurable value rather than running the child matcher against `undefined`", () => {
    // No matcher is true on `undefined` any more (INV-QD-092, D-08-h — the
    // last one was `inArray([undefined])`), so the boolean cannot tell whether
    // `Size` handed its child the unmeasurable length. The verdict can: a value
    // with no length is `Incomparable`, where running the child against
    // `undefined` would have come back `NotHeld`.
    assert.isFalse(run(M.size(M.inArray([undefined])), 42));
    assert.strictEqual(judge(M.size(M.inArray([undefined])), 42), "Incomparable");
    assert.strictEqual(judge(M.size(M.exists()), 42), "Incomparable");
  });
});

// What `judgeMatcher` reports, beyond whether a matcher held (ARCH-08).
// The primitive comparisons' verdicts are `Compare.ts`'s and are pinned in
// `Compare.test.ts` over every operand class; these pin what the structural
// arms add on top: their own absence and shape, and an inner open verdict
// carried out.
describe("judgeMatcher: the verdict a matcher reports (BEH-QD-305)", () => {
  it("evaluateMatcher is exactly whether judgeMatcher's verdict holds", () => {
    const matchers = FastCheck.sample(matcherArbitrary(3), { numRuns: 200, seed: 7 });
    const values: ReadonlyArray<unknown> = [undefined, null, 0, 3, "eng", ["a"], { level: 3 }, Number.NaN];
    for (const matcher of matchers) {
      for (const value of values) {
        assert.strictEqual(run(matcher, value), judge(matcher, value) === "Held", JSON.stringify(matcher));
      }
    }
  });

  it("a composite's verdict is the rule over its elements, for every nesting and value", () => {
    const open = (verdict: M.Verdict): boolean => verdict === "ReferenceAbsent" || verdict === "Incomparable";
    // The inner verdict as the composite reads it: an open one carries out, and `ValueAbsent` is an answer.
    const answered = (verdict: M.Verdict): M.Verdict => (open(verdict) || verdict === "Held" ? verdict : "NotHeld");
    const firstOpen = (verdicts: ReadonlyArray<M.Verdict>): M.Verdict | undefined => verdicts.find(open);
    const referenceComposite = (matcher: M.Matcher, value: unknown): M.Verdict => {
      if (
        matcher._tag !== "FieldMatch" &&
        matcher._tag !== "SomeMatch" &&
        matcher._tag !== "EveryMatch" &&
        matcher._tag !== "Size"
      ) {
        return judge(matcher, value);
      }
      if (value === undefined) return "ValueAbsent";
      const inner = (v: unknown): M.Verdict => referenceComposite(matcher.matcher, v);
      if (matcher._tag === "FieldMatch") {
        if (typeof value !== "object" || value === null) return "Incomparable";
        return answered(inner(Object.hasOwn(value, matcher.field) ? Reflect.get(value, matcher.field) : undefined));
      }
      if (matcher._tag === "Size") {
        if (typeof value !== "string" && !Array.isArray(value)) return "Incomparable";
        return answered(inner(value.length));
      }
      if (!Array.isArray(value)) return "Incomparable";
      const verdicts = value.map(inner);
      if (matcher._tag === "SomeMatch") {
        return verdicts.includes("Held") ? "Held" : (firstOpen(verdicts) ?? "NotHeld");
      }
      // `everyMatch`: an established non-holding element decides before any open one does.
      return verdicts.some((v) => !open(v) && v !== "Held") ? "NotHeld" : (firstOpen(verdicts) ?? "Held");
    };
    const elements: ReadonlyArray<unknown> = [4, 1, null, "3", undefined, { a: 4 }, { a: 1 }, { a: null }, {}];
    const arrays: ReadonlyArray<unknown> = [
      [],
      ...elements.map((e) => [e]),
      ...elements.flatMap((e) => elements.map((f) => [e, f])),
    ];
    const values: ReadonlyArray<unknown> = [...elements, ...arrays, "abc", 42, true];
    const matchers = FastCheck.sample(matcherArbitrary(3), { numRuns: 300, seed: 11 });
    const seen = new Set<M.Verdict>();
    for (const matcher of matchers) {
      for (const value of values) {
        const verdict = judge(matcher, value);
        assert.strictEqual(verdict, referenceComposite(matcher, value), `${JSON.stringify(matcher)} over ${JSON.stringify(value)}`);
        assert.strictEqual(run(matcher, value), verdict === "Held", JSON.stringify(matcher));
        if (matcher._tag !== "Eq" && matcher._tag !== "Neq") seen.add(verdict);
      }
    }
    // Not vacuous: the draws reach every verdict, the two open ones included.
    assert.sameMembers([...seen], ["Held", "NotHeld", "ValueAbsent", "ReferenceAbsent", "Incomparable"]);
  });

  it("a leaf reports the comparison's verdict, from Compare.ts", () => {
    assert.strictEqual(judge(M.gte(3), 5), "Held");
    assert.strictEqual(judge(M.gte(3), 2), "NotHeld");
    assert.strictEqual(judge(M.gte(3), undefined), "ValueAbsent");
    assert.strictEqual(judge(M.gte(3), Number.POSITIVE_INFINITY), "Incomparable");
    assert.strictEqual(judge(M.lt(3), Number.NEGATIVE_INFINITY), "Incomparable");
    assert.strictEqual(judge(M.lt(3), "2"), "Incomparable");
    assert.strictEqual(judge(M.eq(M.literal("eng")), "eng"), "Held");
    assert.strictEqual(judge(M.eq(M.subject("missing")), "eng"), "ReferenceAbsent");
    assert.strictEqual(judge(M.neq(M.literal("eng")), "eng"), "NotHeld");
    assert.strictEqual(judge(M.inArray(["a"]), "b"), "NotHeld");
    assert.strictEqual(judge(M.dominates(M.literal({ level: 1, compartments: [] })), "x"), "Incomparable");
  });

  it("exists: absent is ValueAbsent, null is NotHeld", () => {
    assert.strictEqual(judge(M.exists(), undefined), "ValueAbsent");
    assert.strictEqual(judge(M.exists(), null), "NotHeld");
    assert.strictEqual(judge(M.exists(), 0), "Held");
  });

  it("contains: absent is ValueAbsent, a non-array non-string is Incomparable", () => {
    assert.strictEqual(judge(M.contains("a"), undefined), "ValueAbsent");
    assert.strictEqual(judge(M.contains("a"), 5), "Incomparable");
    assert.strictEqual(judge(M.contains("a"), ["b"]), "NotHeld");
    assert.strictEqual(judge(M.contains("ell"), "hello"), "Held");
  });

  it("a composite reports its own absence and shape, and carries an inner open verdict out", () => {
    const inner = M.eq(M.subject("missing"));
    for (const composite of [M.fieldMatch("f", inner), M.someMatch(inner), M.everyMatch(inner), M.size(inner)]) {
      assert.strictEqual(judge(composite, undefined), "ValueAbsent", composite._tag);
      assert.strictEqual(judge(composite, 42), "Incomparable", composite._tag);
    }
    // The inner reference is absent, and the composite says so rather than that it did not hold.
    assert.strictEqual(judge(M.fieldMatch("f", inner), { f: "x" }), "ReferenceAbsent");
    assert.strictEqual(judge(M.someMatch(inner), ["x"]), "ReferenceAbsent");
    assert.strictEqual(judge(M.size(inner), "abc"), "ReferenceAbsent");
    // `everyMatch` over an empty array is vacuously held, and `someMatch` over one is not, whatever the inner matcher.
    assert.strictEqual(judge(M.everyMatch(inner), []), "Held");
    assert.strictEqual(judge(M.someMatch(inner), []), "NotHeld");
    assert.strictEqual(judge(M.fieldMatch("f", M.eq(M.literal("x"))), { f: "x" }), "Held");
  });
});

describe("a hole in a sparse array is not an element", () => {
  // `Array.prototype.some` and `.every` skip a hole, and so does the verdict loop. An explicit
  // `undefined` is an element, and a missing one.
  it("everyMatch holds over holes, and over an array whose other elements hold", () => {
    assert.strictEqual(judge(M.everyMatch(M.gte(3)), sparseArray(2, [[1, 4]])), "Held");
    assert.strictEqual(judge(M.everyMatch(M.gte(3)), sparseArray(2)), "Held");
    assert.strictEqual(judge(M.everyMatch(M.gte(3)), sparseArray(3, [[0, 4], [2, 1]])), "NotHeld");
  });

  it("someMatch holds past a hole, and does not hold over holes alone", () => {
    assert.strictEqual(judge(M.someMatch(M.gte(3)), sparseArray(2, [[1, 4]])), "Held");
    assert.strictEqual(judge(M.someMatch(M.gte(3)), sparseArray(2)), "NotHeld");
  });

  it("an explicit undefined is still a missing element", () => {
    assert.strictEqual(judge(M.everyMatch(M.gte(3)), [undefined, 4]), "NotHeld");
    assert.strictEqual(judge(M.someMatch(M.gte(3)), [undefined, 4]), "Held");
  });
});

describe("a composite judges each element of an array once", () => {
  // The reference an element is compared against is read when the element is judged, so a
  // reader that counts those reads sees how many elements a composite looked at. This leans on
  // `Eq` resolving its reference once per element; the cases further down count the reads of the
  // elements themselves, which does not.
  const readsOver = (matcher: (inner: M.Matcher) => M.Matcher, elements: ReadonlyArray<unknown>) => {
    let reads = 0;
    const subject = {
      get tier() {
        reads += 1;
        return 1;
      },
    };
    const verdict = M.judgeMatcher(matcher(M.eq(M.subject("tier"))), elements, { ...ctx, subject });
    return { verdict, reads };
  };

  it("someMatch judges every element and no more when none holds", () => {
    assert.deepStrictEqual(readsOver(M.someMatch, [2, 3, 4]), { verdict: "NotHeld", reads: 3 });
    assert.deepStrictEqual(readsOver(M.someMatch, []), { verdict: "NotHeld", reads: 0 });
  });

  it("someMatch stops at the first element that holds", () => {
    assert.deepStrictEqual(readsOver(M.someMatch, [2, 1, 3]), { verdict: "Held", reads: 2 });
  });

  it("everyMatch judges every element and no more when all hold", () => {
    assert.deepStrictEqual(readsOver(M.everyMatch, [1, 1, 1]), { verdict: "Held", reads: 3 });
  });

  it("everyMatch stops at the first established element that does not hold", () => {
    assert.deepStrictEqual(readsOver(M.everyMatch, [1, 2, 1]), { verdict: "NotHeld", reads: 2 });
  });
});

describe("an open element does not stop the scan of an array", () => {
  // An element whose `v` is read when it is judged, so the reads are how far the scan went.
  const scan = (matcher: (inner: M.Matcher) => M.Matcher, values: ReadonlyArray<unknown>) => {
    let reads = 0;
    const elements = values.map((v) => ({
      get v() {
        reads += 1;
        return v;
      },
    }));
    const verdict = judge(matcher(M.fieldMatch("v", M.gte(3))), elements);
    return { verdict, reads };
  };

  it("someMatch goes on past an Incomparable element and holds at a later one", () => {
    assert.deepStrictEqual(scan(M.someMatch, ["x", 4, 5]), { verdict: "Held", reads: 2 });
  });

  it("someMatch past an open element with none holding reads them all and reports the open one", () => {
    assert.deepStrictEqual(scan(M.someMatch, ["x", 1, 2]), { verdict: "Incomparable", reads: 3 });
  });

  it("everyMatch goes on past an Incomparable element and stops at a later one that does not hold", () => {
    assert.deepStrictEqual(scan(M.everyMatch, ["x", 4, 1, 5]), { verdict: "NotHeld", reads: 3 });
  });

  it("everyMatch past an open element with all the rest holding reads them all and reports the open one", () => {
    assert.deepStrictEqual(scan(M.everyMatch, ["x", 4, 5]), { verdict: "Incomparable", reads: 3 });
  });
});

describe("empty-collection boundaries", () => {
  // None of this is a bug: it is standard JS `Array.prototype.every`/`.some`
  // semantics, applied to a matcher whose input array can itself be absent.
  // Pinned because the two facts compound into something a policy author
  // could easily get backwards, and nothing was asserting either half.
  it("everyMatch on a present but empty array is vacuously true (ALLOWS)", () => {
    // "every element of tags matches X" has no counterexample when `tags` is
    // `[]` — `[].every(...)` is `true` regardless of the predicate.
    assert.isTrue(run(M.everyMatch(M.eq(M.literal("nonexistent"))), []));
  });

  it("everyMatch DENIES an absent attribute, unlike the present-but-empty array above", () => {
    // `Array.isArray(undefined)` is `false`, so the `&&` short-circuits to
    // `false` before "every" gets to be vacuously true over anything. A
    // present `tags: []` and an absent `tags` are therefore NOT
    // interchangeable under `everyMatch`, even though a reader might expect
    // "nothing to check" to mean the same thing in both cases.
    assert.isFalse(run(M.everyMatch(M.eq(M.literal("nonexistent"))), undefined));
  });

  it("someMatch on a present but empty array is false, not vacuously true", () => {
    // The mirror of everyMatch: "at least one element matches" has no witness
    // when there are no elements, so `[].some(...)` is `false`.
    assert.isFalse(run(M.someMatch(M.exists()), []));
  });

  it("someMatch on an absent attribute is also false", () => {
    // Same `Array.isArray` short-circuit as everyMatch's absent case, but
    // here it agrees with (rather than contradicts) the present-empty-array
    // result — both deny.
    assert.isFalse(run(M.someMatch(M.exists()), undefined));
  });

  it("inArray never matches an absent value, even when its list holds undefined (D-08-h)", () => {
    assert.isFalse(run(M.inArray([undefined]), undefined));
    assert.strictEqual(judge(M.inArray([undefined, "a"]), undefined), "ValueAbsent");
  });

  it("inArray with an empty candidate list matches nothing, including undefined", () => {
    // `values` here is the matcher's OWN literal list (from `inArray(...)`),
    // not the attribute under test. `inArray([])` is therefore a matcher that
    // can never allow, for any resolved value — `[].includes(x)` is `false`
    // for every `x`.
    assert.isFalse(run(M.inArray([]), "anything"));
    assert.isFalse(run(M.inArray([]), undefined));
  });
});

describe("eq/neq against an unresolved reference (H2, CCR-QD-112)", () => {
  // `subject("stae")` is a typo for `subject("dept")` — no such attribute
  // exists on `ctx.subject`, so it resolves to `undefined` (see `getByPath`,
  // which is total). `eq` and `neq` are both total over that, and now both
  // fail closed on it symmetrically: see the doc comments on `eq`/`neq` in
  // `Matcher.ts`.
  it("eq denies against an unresolved reference — fails safe", () => {
    assert.isFalse(run(M.eq(M.subject("stae")), "eng"));
    // And says why: the comparison never ran (ARCH-08 D-08-d).
    assert.strictEqual(judge(M.eq(M.subject("stae")), "eng"), "ReferenceAbsent");
  });

  it("neq now ALSO denies against an unresolved reference, rather than matching everything", () => {
    // `hasAttribute("state", neq(subject("stae")))` reads like "state is not
    // stae" and used to be "always true": `value !== undefined` was true for
    // every attribute value that itself isn't `undefined`. An unresolved
    // reference is unknown, not "not equal to anything" — this is the exact
    // H2 fail-open (https://github.com/leaderiop/qadi/issues/36).
    assert.isFalse(run(M.neq(M.subject("stae")), "eng"));
    assert.isFalse(run(M.neq(M.subject("stae")), "anything at all"));
    assert.isFalse(run(M.neq(M.subject("stae")), undefined));
    assert.strictEqual(judge(M.neq(M.subject("stae")), "eng"), "ReferenceAbsent");
    // An absent value is reported first, ahead of the absent reference.
    assert.strictEqual(judge(M.neq(M.subject("stae")), undefined), "ValueAbsent");
  });

  it("neq denies rather than matching when the ref resolves to nothing, across every ref kind", () => {
    // The literal H2 shape: `hasResourceAttribute("raisedBy", neq(subjectId()))`
    // on a record missing `raisedBy` used to grant — `undefined !== "u1"` was
    // `true`. BEH-QD-026: a reference that resolves to nothing denies.
    assert.isFalse(run(M.neq(M.subjectId()), undefined));
    assert.isFalse(run(M.neq(M.subject("missing")), "eng"));
    assert.isFalse(run(M.neq(M.resource("missing")), "eng"));
  });

  it("eq denies rather than matching when both operands are absent", () => {
    // Before the fix, `undefined === undefined` made two unknowns compare
    // equal. An absent value is unknown, not "equal to nothing" — `Eq`/`Neq`
    // can't assert anything about an unknown operand, including against
    // another unknown, or against an explicit `literal(undefined)`.
    assert.isFalse(run(M.eq(M.subject("missing")), undefined));
    assert.isFalse(run(M.eq(M.literal(undefined)), undefined));
  });
});

describe("resolveRef's default arm against an unrecognized ValueRef tag (CM-07)", () => {
  // `resolveRef`'s `default: { const exhaustive: never = ref; ... }` is
  // unreachable from TS and from decoded JSON (`Schema.Union` rejects an
  // unknown tag at the boundary) — but reachable from a hand-built,
  // in-process `ValueRef`, exactly the vector `Predicate.ts` itself calls out
  // as real. Built via `JSON.parse` rather than `as` (AGENTS.md §6 bans type
  // assertions, enforced in tests too, via `no-type-assertion`): its `any`
  // return needs no cast to assign into a `ValueRef`-typed const.
  const bogusRef: M.ValueRef = JSON.parse('{"_tag":"BogusRef"}');

  it("eq denies against an unrecognized ref tag — fails safe", () => {
    assert.isFalse(run(M.eq(bogusRef), "anything"));
  });

  it("neq ALSO denies against an unrecognized ref tag, not just against undefined", () => {
    // Before this was fixed, the `default` arm returned `ref` itself (the
    // bogus `ValueRef` object) rather than `undefined` — `never`-typing a
    // `const` doesn't change what it holds at runtime. `other` was therefore
    // always a truthy, non-`undefined` object, so `Neq`'s `other !== undefined`
    // guard (CCR-QD-112) never caught it, and `value !== other` was `true` for
    // any resolved value that wasn't that exact object — the same fail-open
    // shape CCR-QD-112 closed for an unresolved *known* ref, reopened for an
    // unrecognized one.
    assert.isFalse(run(M.neq(bogusRef), "anything"));
    assert.isFalse(run(M.neq(bogusRef), "eng"));
    assert.isFalse(run(M.neq(bogusRef), undefined));
  });
});

describe("eq vs inArray: NaN diverges under === vs SameValueZero", () => {
  it("eq never matches NaN, even against itself — === defines NaN unequal to NaN", () => {
    assert.isFalse(run(M.eq(M.literal(Number.NaN)), Number.NaN));
  });

  it("inArray DOES match NaN — Array.prototype.includes uses SameValueZero, not ===", () => {
    // For a single element, `inArray([x])` looks like it should be
    // equivalent to `eq(literal(x))`. It is, for every `x` except `NaN`.
    assert.isTrue(run(M.inArray([Number.NaN]), Number.NaN));
    assert.isFalse(run(M.eq(M.literal(Number.NaN)), Number.NaN));
  });
});

describe("eq/neq compare object operands by reference (CE-01)", () => {
  it("eq never matches two structurally equal but distinct objects", () => {
    assert.isFalse(run(M.eq(M.literal({ id: "x" })), { id: "x" }));
  });

  it("neq ALLOWS two structurally equal but distinct objects — the mirror-image gap", () => {
    // `===` is reference identity for objects, so `Neq`'s `value !== other`
    // is `true` for this pair even though they are meaning-equal. Deliberate
    // (see `eq`'s doc comment) rather than a CCR-QD-112-style regression:
    // both operands ARE defined here, so the absent-operand guard doesn't
    // apply — this is reference vs. structural equality, a different axis.
    assert.isTrue(run(M.neq(M.literal({ id: "x" })), { id: "x" }));
  });

  it("eq DOES match the exact same object reference", () => {
    const shared = { id: "x" };
    assert.isTrue(run(M.eq(M.literal(shared)), shared));
    assert.isFalse(run(M.neq(M.literal(shared)), shared));
  });
});

describe("isObject / getByPath against null", () => {
  it("getByPath denies rather than throwing when the root is null", () => {
    // `isObject`'s guard is `typeof v === "object" && v !== null` — `typeof
    // null` is itself `"object"`, so the `v !== null` half is the only thing
    // standing between this and indexing into `null`.
    assert.isUndefined(M.getByPath(null, "a"));
    assert.isUndefined(M.getByPath(null, "a.b"));
  });

  it("fieldMatch denies rather than throwing when the value is null", () => {
    assert.isFalse(run(M.fieldMatch("x", M.gte(1)), null));
  });
});

describe("getByPath / fieldMatch refuse the prototype chain", () => {
  // `path`/`field` come off a `SubjectRef`/`ResourceRef` or a `FieldMatch` in
  // a decoded `Policy` — both attacker-writable in untrusted JSON. Without an
  // own-property guard, `__proto__.constructor` (or any inherited member name)
  // would resolve prototype-chain values instead of reporting the field
  // absent, breaking the isolation every other branch here assumes.
  it("getByPath does not resolve __proto__ or constructor off a plain object", () => {
    const input = { a: { b: 1 } };
    assert.isUndefined(M.getByPath(input, "__proto__"));
    assert.isUndefined(M.getByPath(input, "constructor"));
    assert.isUndefined(M.getByPath(input, "constructor.prototype"));
    assert.isUndefined(M.getByPath(input, "a.__proto__"));
    assert.isUndefined(M.getByPath(input, "a.constructor"));
    assert.isUndefined(M.getByPath(input, "toString"));
  });

  it("getByPath still reads a real own property literally named __proto__", () => {
    // An object built with `Object.create(null, ...)` or one whose own
    // enumerable key genuinely is the string "__proto__" (not the accessor)
    // should still read through — the guard is "own property", not "any key
    // that looks suspicious".
    const input: Record<string, unknown> = Object.defineProperty({}, "__proto__", {
      value: "not-a-prototype",
      enumerable: true,
      writable: true,
      configurable: true,
    });
    assert.strictEqual(M.getByPath(input, "__proto__"), "not-a-prototype");
  });

  it("fieldMatch does not resolve an inherited member as the field's value", () => {
    // `Object.prototype.toString` is a function; a matcher asking whether the
    // field `exists` must not see it as a resolved (and therefore existing)
    // value.
    assert.isFalse(run(M.fieldMatch("toString", M.exists()), { a: 1 }));
    assert.isFalse(run(M.fieldMatch("constructor", M.exists()), { a: 1 }));
  });

  it("fieldMatch still evaluates the inner matcher against undefined for a genuinely missing own field", () => {
    // The __proto__/constructor fix must not change behavior for the
    // ordinary "field absent" case — only for names that resolve on the
    // prototype chain. A missing own field reaches the inner matcher as
    // `undefined`, which no matcher accepts (INV-QD-092), so the composite does
    // not hold — and says `NotHeld`, not the inner `ValueAbsent`, which is an answer. The
    // prototype case is the one that must not hold: `constructor` would
    // resolve `Object.prototype.constructor`, which `exists()` accepts.
    assert.strictEqual(judge(M.fieldMatch("missing", M.exists()), { a: 1 }), "NotHeld");
    assert.isFalse(run(M.fieldMatch("constructor", M.exists()), { a: 1 }));
    assert.isTrue(run(M.fieldMatch("a", M.exists()), { a: 1 }));
  });
});

describe("security labels", () => {
  const label = (level: number, ...compartments: ReadonlyArray<string>): SecurityLabel => ({
    level,
    compartments,
  });

  it("a total order behaves like one", () => {
    assert.strictEqual(compareLabels(label(2), label(1)), "Dominates");
    assert.strictEqual(compareLabels(label(1), label(2)), "DominatedBy");
    assert.strictEqual(compareLabels(label(1), label(1)), "Equal");
  });

  it("compartments make the order PARTIAL — the whole reason E4 exists", () => {
    // (Secret, {CRYPTO}) and (Secret, {BIO}) are incomparable: neither may read
    // the other. Read as scalars both are level 2 and each reads the other,
    // which allows exactly where dominance denies.
    const crypto = label(2, "CRYPTO");
    const bio = label(2, "BIO");
    assert.strictEqual(compareLabels(crypto, bio), "Incomparable");
    assert.strictEqual(compareLabels(bio, crypto), "Incomparable");
    assert.isFalse(labelDominates(crypto, bio));
    assert.isFalse(labelDominates(bio, crypto));
  });

  it("breadth is required as well as height", () => {
    // Higher level, narrower compartments: still not dominant.
    assert.strictEqual(compareLabels(label(3), label(1, "CRYPTO")), "Incomparable");
    assert.strictEqual(compareLabels(label(3, "CRYPTO", "BIO"), label(1, "CRYPTO")), "Dominates");
  });

  it("Equal is distinguishable from Dominates, which is why there are four values", () => {
    assert.strictEqual(compareLabels(label(2, "A"), label(2, "A")), "Equal");
    assert.strictEqual(compareLabels(label(2, "A", "B"), label(2, "A")), "Dominates");
    // Both are `labelDominates`; only `compareLabels` tells them apart.
    assert.isTrue(labelDominates(label(2, "A"), label(2, "A")));
  });

  it("compartment order is irrelevant", () => {
    assert.strictEqual(compareLabels(label(1, "A", "B"), label(1, "B", "A")), "Equal");
  });

  it("the empty compartment set is dominated by every label at or below its level", () => {
    assert.strictEqual(compareLabels(label(1, "A"), label(1)), "Dominates");
    assert.strictEqual(compareLabels(label(0), label(0)), "Equal");
  });

  it("recognises labels in untrusted data and rejects everything else", () => {
    assert.isTrue(isSecurityLabel({ level: 1, compartments: [] }));
    assert.isFalse(isSecurityLabel({ level: "1", compartments: [] }));
    assert.isFalse(isSecurityLabel({ level: 1, compartments: [2] }));
    assert.isFalse(isSecurityLabel({ level: 1 }));
    assert.isFalse(isSecurityLabel(null));
    assert.isFalse(isSecurityLabel(2));
    assert.isFalse(isSecurityLabel(undefined));
  });

  it("rejects a non-finite level, so Infinity cannot dominate every label", () => {
    // `typeof === "number"` alone admits both; Infinity would otherwise
    // dominate every finite level via `>=` (compareLabels), and an attacker
    // controlling untrusted subject/resource data should not be able to
    // manufacture a label that beats every comparison it enters.
    assert.isFalse(isSecurityLabel({ level: Number.POSITIVE_INFINITY, compartments: [] }));
    assert.isFalse(isSecurityLabel({ level: Number.NEGATIVE_INFINITY, compartments: [] }));
    assert.isFalse(isSecurityLabel({ level: Number.NaN, compartments: [] }));

    assert.strictEqual(
      compareLabels(
        { level: Number.POSITIVE_INFINITY, compartments: [] },
        label(1000000),
      ),
      "Dominates",
    );
  });

  it("OVERLAPPING compartment sets are incomparable, not merely disjoint ones", () => {
    // The shape of incomparability the suite did not have. Every other case here
    // is either disjoint singletons (`{CRYPTO}` vs `{BIO}`) or a strict superset;
    // this is the canonical partial-order case, where the sets SHARE a
    // compartment and still neither contains the other.
    //
    // It is coverage of a case a reviewer would expect rather than a mutant
    // nothing else catches — `length <=` and `some` in place of `every` are both
    // killed by the tests above as well.
    assert.strictEqual(compareLabels(label(2, "A", "B"), label(2, "A", "C")), "Incomparable");
    assert.strictEqual(compareLabels(label(2, "A", "C"), label(2, "A", "B")), "Incomparable");
    assert.strictEqual(compareLabels(label(3, "A", "B"), label(1, "A", "C")), "Incomparable");
  });

  // -------------------------------------------------------------------------
  // The order laws (INV-QD-019)
  //
  // Both MOD-QD-027 and MOD-QD-029 asked for these and neither got them; the
  // laws were stated in prose and asserted only by example. They matter because
  // the guarantee the star-property exists to give — that no sequence of
  // permitted reads and writes moves information downwards — is TRANSITIVITY,
  // and nothing tested that dominance composes.
  //
  // Honest about what they are: with `>=` on levels and containment on
  // compartments the laws hold STRUCTURALLY, and no mutation tried against
  // `covers` or `compareLabels` broke one of them without also breaking an
  // example test. So these are regression protection, not bug-finders — and the
  // change they protect against is a named one. MOD-QD-029 asks for `join`, and
  // a configurable lattice or a compartment hierarchy is exactly where a
  // structurally-emergent transitivity stops being emergent.
  // -------------------------------------------------------------------------

  // Three compartments over four levels. Deliberately small: a wide alphabet
  // makes overlapping-incomparable pairs vanishingly rare in a sample, and
  // those are the pairs where these laws can fail.
  const labels: FastCheck.Arbitrary<SecurityLabel> = FastCheck.record({
    level: FastCheck.integer({ min: 0, max: 3 }),
    compartments: FastCheck.subarray(["A", "B", "C"]),
  });

  const sameSet = (a: ReadonlyArray<string>, b: ReadonlyArray<string>) =>
    a.length === b.length && a.every((c) => b.includes(c));

  it("PROPERTY: dominance is reflexive and antisymmetric", () => {
    for (const a of FastCheck.sample(labels, { numRuns: 200, seed: 1029 })) {
      assert.strictEqual(compareLabels(a, a), "Equal", `reflexivity: ${JSON.stringify(a)}`);
      assert.isTrue(labelDominates(a, a));
    }

    for (const [a, b] of FastCheck.sample(FastCheck.tuple(labels, labels), { numRuns: 400, seed: 1029 })) {
      // Antisymmetry as the IMPLICATION, not as an example: mutual dominance
      // must force equality. Asserting `Equal` on a pair built to be equal
      // proves nothing about the pairs that are not.
      if (labelDominates(a, b) && labelDominates(b, a)) {
        assert.strictEqual(a.level, b.level);
        assert.isTrue(sameSet(a.compartments, b.compartments));
      }
    }
  });

  it("PROPERTY: dominance is transitive", () => {
    let witnesses = 0;
    for (const [a, b, c] of FastCheck.sample(FastCheck.tuple(labels, labels, labels), { numRuns: 2000, seed: 1029 })) {
      if (labelDominates(a, b) && labelDominates(b, c)) {
        witnesses += 1;
        assert.isTrue(
          labelDominates(a, c),
          `transitivity: ${JSON.stringify([a, b, c])}`,
        );
      }
    }
    // A vacuous property passes. Assert the antecedent actually fired, or a
    // `labelDominates` that always returned false would satisfy this test.
    // Only about one triple in sixteen forms a chain, so the sample has to be
    // large for the guard to mean anything — measured, not guessed.
    assert.isAbove(witnesses, 80);
  });

  it("PROPERTY: no permitted read-then-write moves information downwards", () => {
    // The composite property MOD-QD-027 named, in the terms it named it: a
    // subject may READ `source` when it dominates it, and WRITE `sink` when the
    // sink dominates the subject. Information then flows source -> sink, and
    // confidentiality requires the sink to dominate the source.
    //
    // It reduces to transitivity above, which is the point worth recording: the
    // star-property's guarantee is not an extra rule the evaluator enforces, it
    // is a consequence of the order being an order.
    let flows = 0;
    for (const [source, subject, sink] of FastCheck.sample(
      FastCheck.tuple(labels, labels, labels),
      { numRuns: 2000, seed: 1029 },
    )) {
      const mayRead = labelDominates(subject, source);
      const mayWrite = labelDominates(sink, subject);
      if (mayRead && mayWrite) {
        flows += 1;
        assert.isTrue(
          labelDominates(sink, source),
          `leak: ${JSON.stringify({ source, subject, sink })}`,
        );
      }
    }
    assert.isAbove(flows, 80);
  });

  it("join is the label of something derived from both", () => {
    // The worked case from ADR-QD-029: max of the levels, UNION of the
    // compartments.
    assert.deepStrictEqual(join(label(3, "CRYPTO"), label(1, "BIO")), {
      level: 3,
      compartments: ["CRYPTO", "BIO"],
    });
    // Idempotent, commutative on content, and duplicate-free.
    assert.deepStrictEqual(join(label(2, "A"), label(2, "A")), { level: 2, compartments: ["A"] });
  });

  it("THE MISTAKE join exists to prevent under-classifies", () => {
    // Taking the higher level and carrying ITS compartments is the natural error.
    const wrong = { level: 3, compartments: ["CRYPTO"] };
    const right = join(label(3, "CRYPTO"), label(1, "BIO"));

    // The correct label strictly dominates the mistaken one, which is what makes
    // the mistake dangerous rather than merely wrong: the derived document is
    // labelled LOWER than its contents.
    assert.strictEqual(compareLabels(right, wrong), "Dominates");

    // And here is the consequence, spelled out. A reader cleared for
    // (3, {CRYPTO}) may read the mistakenly-labelled document, and may not read
    // the correctly-labelled one — while every comparison behaves correctly.
    const reader = label(3, "CRYPTO");
    assert.isTrue(labelDominates(reader, wrong));
    assert.isFalse(labelDominates(reader, right));
  });

  it("meet is the most that two labels both admit", () => {
    assert.deepStrictEqual(meet(label(3, "CRYPTO", "BIO"), label(1, "BIO")), {
      level: 1,
      compartments: ["BIO"],
    });
    assert.deepStrictEqual(meet(label(2, "A"), label(2, "B")), { level: 2, compartments: [] });
  });

  it("PROPERTY: join is the LEAST upper bound", () => {
    // MOD-QD-029's Verification rows 4 and 5, unstatable until now.
    for (const [a, b, c] of FastCheck.sample(
      FastCheck.tuple(labels, labels, labels),
      { numRuns: 600, seed: 1029 },
    )) {
      const j = join(a, b);
      assert.isTrue(labelDominates(j, a), `not an upper bound of a: ${JSON.stringify([a, b])}`);
      assert.isTrue(labelDominates(j, b), `not an upper bound of b: ${JSON.stringify([a, b])}`);

      // Least: anything above both is above the join.
      if (labelDominates(c, a) && labelDominates(c, b)) {
        assert.isTrue(labelDominates(c, j), `not least: ${JSON.stringify([a, b, c])}`);
      }
    }
  });

  it("PROPERTY: meet is the GREATEST lower bound", () => {
    for (const [a, b, c] of FastCheck.sample(
      FastCheck.tuple(labels, labels, labels),
      { numRuns: 600, seed: 1029 },
    )) {
      const m = meet(a, b);
      assert.isTrue(labelDominates(a, m), `not a lower bound of a: ${JSON.stringify([a, b])}`);
      assert.isTrue(labelDominates(b, m), `not a lower bound of b: ${JSON.stringify([a, b])}`);

      if (labelDominates(a, c) && labelDominates(b, c)) {
        assert.isTrue(labelDominates(m, c), `not greatest: ${JSON.stringify([a, b, c])}`);
      }
    }
  });

  it("PROPERTY: the absorption laws hold, so this is a lattice and not two functions", () => {
    // join(a, meet(a, b)) = a and meet(a, join(a, b)) = a. The pair of laws that
    // distinguishes a lattice from any two operators that happen to produce
    // bounds — and the ones a future compartment hierarchy would break first.
    for (const [a, b] of FastCheck.sample(FastCheck.tuple(labels, labels), { numRuns: 400, seed: 1029 })) {
      assert.strictEqual(
        compareLabels(join(a, meet(a, b)), a),
        "Equal",
        `absorption failed: ${JSON.stringify([a, b])}`,
      );
      assert.strictEqual(
        compareLabels(meet(a, join(a, b)), a),
        "Equal",
        `absorption failed: ${JSON.stringify([a, b])}`,
      );
    }
  });

  it("PROPERTY: compareLabels is total, and its two strict values mirror", () => {
    for (const [a, b] of FastCheck.sample(FastCheck.tuple(labels, labels), { numRuns: 400, seed: 1029 })) {
      const forward = compareLabels(a, b);
      assert.include(["Equal", "Dominates", "DominatedBy", "Incomparable"], forward);

      // Swapping the operands must swap the answer, never change its kind. Both
      // rules of every label model are asked by swapping operands, so an
      // asymmetry here would make one direction of the rule silently wrong.
      const reverse = compareLabels(b, a);
      const mirrored =
        forward === "Dominates"
          ? "DominatedBy"
          : forward === "DominatedBy"
            ? "Dominates"
            : forward;
      assert.strictEqual(reverse, mirrored, `mirror: ${JSON.stringify([a, b])}`);
    }
  });
});

describe("the dominates matcher", () => {
  const ctxWith = (
    subject: Readonly<Record<string, unknown>>,
    resource: Readonly<Record<string, unknown>> | undefined,
  ): M.MatcherContext => ({ subject, subjectId: makeSubjectId("u1"), resource, action: undefined });

  const secret = { level: 2, compartments: ["CRYPTO"] };
  const internal = { level: 1, compartments: [] };
  const bio = { level: 2, compartments: ["BIO"] };

  it("allows a read down and refuses a read up", () => {
    const context = ctxWith({}, { label: internal });
    assert.isTrue(M.evaluateMatcher(M.dominates(M.resource("label")), secret, context));

    const up = ctxWith({}, { label: secret });
    assert.isFalse(M.evaluateMatcher(M.dominates(M.resource("label")), internal, up));
  });

  it("refuses across incomparable compartments in both directions", () => {
    assert.isFalse(
      M.evaluateMatcher(M.dominates(M.resource("label")), secret, ctxWith({}, { label: bio })),
    );
    assert.isFalse(
      M.evaluateMatcher(M.dominates(M.resource("label")), bio, ctxWith({}, { label: secret })),
    );
  });

  it("denies rather than throwing when either side is not a label", () => {
    // The quiet failure mode: a policy written against the wrong attribute name
    // looks like a working least-privilege rule. `evaluateMatcher` is total, so
    // it cannot complain — these cases are pinned instead.
    const context = ctxWith({}, { label: internal, notALabel: 7 });
    assert.isFalse(M.evaluateMatcher(M.dominates(M.resource("label")), 2, context));
    assert.isFalse(M.evaluateMatcher(M.dominates(M.resource("label")), undefined, context));
    assert.isFalse(M.evaluateMatcher(M.dominates(M.resource("notALabel")), secret, context));
    assert.isFalse(M.evaluateMatcher(M.dominates(M.resource("missing")), secret, context));
  });

  it("dominance is reflexive, so acting at your own level is permitted", () => {
    assert.isTrue(
      M.evaluateMatcher(M.dominates(M.resource("label")), secret, ctxWith({}, { label: secret })),
    );
  });
});

describe("subjectId() is isolated from subject()", () => {
  // `subjectId()` is a distinct `ValueRef` variant precisely so that an
  // attribute happening to be named `id` can never shadow the subject's real
  // identifier, or be shadowed by it (see the doc comment on `subjectId` in
  // `Matcher.ts`). Nothing exercised that through an actual evaluation: every
  // other test referencing `M.subjectId()` only asserts it inside
  // `referencesAction`/`referencesResource`'s negative lists, never resolves
  // it via `evaluateMatcher`.
  const context: M.MatcherContext = {
    subject: { id: "attacker-controlled", dept: "eng" },
    subjectId: makeSubjectId("real-u1"),
    resource: undefined,
    action: undefined,
  };

  it("resolves to the subject's own identifier, not an attribute named 'id'", () => {
    assert.isTrue(M.evaluateMatcher(M.eq(M.subjectId()), makeSubjectId("real-u1"), context));
    assert.isFalse(M.evaluateMatcher(M.eq(M.subjectId()), "attacker-controlled", context));
  });

  it("stays isolated from subject('id'), which reads the attribute instead", () => {
    assert.isTrue(M.evaluateMatcher(M.eq(M.subject("id")), "attacker-controlled", context));
    assert.isFalse(M.evaluateMatcher(M.eq(M.subject("id")), makeSubjectId("real-u1"), context));
  });
});

describe("referencesAction", () => {
  // The evaluator asks this before running a matcher, because the matcher
  // itself cannot fail: an absent action would resolve to undefined, match
  // nothing, and be reported as a denial rather than as the caller's mistake.
  it("sees a bare action reference under eq and neq", () => {
    assert.isTrue(M.referencesAction(M.eq(M.action())));
    assert.isTrue(M.referencesAction(M.neq(M.action())));
    assert.isTrue(M.referencesAction(M.dominates(M.action())));
  });

  it("sees one nested at any depth", () => {
    assert.isTrue(M.referencesAction(M.fieldMatch("op", M.eq(M.action()))));
    assert.isTrue(M.referencesAction(M.someMatch(M.eq(M.action()))));
    assert.isTrue(M.referencesAction(M.everyMatch(M.neq(M.action()))));
    assert.isTrue(M.referencesAction(M.size(M.eq(M.action()))));
  });

  it("is false for every matcher that cannot name it", () => {
    const withoutAction: ReadonlyArray<M.Matcher> = [
      M.eq(M.subjectId()),
      M.neq(M.resource("owner")),
      M.dominates(M.resource("label")),
      M.inArray([1]),
      M.exists(),
      M.gte(1),
      M.lt(1),
      M.contains("a"),
      M.fieldMatch("x", M.exists()),
      M.someMatch(M.gte(1)),
      M.everyMatch(M.lt(1)),
      M.size(M.gte(1)),
    ];
    for (const matcher of withoutAction) {
      assert.isFalse(M.referencesAction(matcher), matcher._tag);
    }
  });
});

describe("referencesResource", () => {
  // The mirror image, asked by the predicate translator rather than the
  // evaluator: a matcher reading the resource compares against a *column*, and
  // folding it against the absent resource would build a filter out of
  // `undefined` with no error to announce it (ADR-QD-024).
  it("sees a bare resource reference under every comparison", () => {
    assert.isTrue(M.referencesResource(M.eq(M.resource("owner"))));
    assert.isTrue(M.referencesResource(M.neq(M.resource("owner"))));
    assert.isTrue(M.referencesResource(M.dominates(M.resource("label"))));
  });

  it("sees one nested at any depth", () => {
    assert.isTrue(M.referencesResource(M.fieldMatch("a", M.eq(M.resource("x")))));
    assert.isTrue(M.referencesResource(M.someMatch(M.neq(M.resource("x")))));
    assert.isTrue(M.referencesResource(M.everyMatch(M.eq(M.resource("x")))));
    assert.isTrue(M.referencesResource(M.size(M.eq(M.resource("x")))));
  });

  it("is false for every matcher that cannot name it", () => {
    // Every arm, not a sample: `Match.tagsExhaustive` makes each arm its own
    // function, so an unexercised one is visible as a coverage gap rather than
    // hidden inside a single switch.
    const withoutResource: ReadonlyArray<M.Matcher> = [
      M.eq(M.subjectId()),
      M.neq(M.subject("tenantId")),
      M.dominates(M.subject("clearance")),
      M.inArray([1]),
      M.exists(),
      M.gte(1),
      M.lt(1),
      M.contains("a"),
      M.fieldMatch("x", M.exists()),
      M.someMatch(M.gte(1)),
      M.everyMatch(M.lt(1)),
      M.size(M.contains("a")),
    ];
    for (const matcher of withoutResource) {
      assert.isFalse(M.referencesResource(matcher), matcher._tag);
    }
  });
});

describe("resourcePathsOf", () => {
  // The same walk as `referencesResource`, collecting each path instead of answering a boolean.
  it("reads the path of a bare resource reference under every comparison", () => {
    assert.deepStrictEqual(M.resourcePathsOf(M.eq(M.resource("owner"))), ["owner"]);
    assert.deepStrictEqual(M.resourcePathsOf(M.neq(M.resource("a.b"))), ["a.b"]);
    assert.deepStrictEqual(M.resourcePathsOf(M.dominates(M.resource("label"))), ["label"]);
  });

  it("reads every path nested at any depth, in walk order and with repeats", () => {
    assert.deepStrictEqual(
      M.resourcePathsOf(M.fieldMatch("a", M.someMatch(M.eq(M.resource("x"))))),
      ["x"],
    );
    assert.deepStrictEqual(M.resourcePathsOf(M.everyMatch(M.neq(M.resource("y")))), ["y"]);
    assert.deepStrictEqual(M.resourcePathsOf(M.size(M.eq(M.resource("")))), [""]);
    assert.deepStrictEqual(
      M.resourcePathsOf(M.fieldMatch("a", M.fieldMatch("b", M.size(M.eq(M.resource("z")))))),
      ["z"],
    );
  });

  it("is empty for a subject reference, a literal, an action and every matcher with no reference", () => {
    const withoutResource: ReadonlyArray<M.Matcher> = [
      M.eq(M.subjectId()),
      M.neq(M.subject("tenantId")),
      M.dominates(M.literal("l")),
      M.eq(M.action()),
      M.inArray([1]),
      M.exists(),
      M.gte(1),
      M.lt(1),
      M.contains("a"),
      M.someMatch(M.eq(M.subject("s"))),
    ];
    for (const matcher of withoutResource) {
      assert.deepStrictEqual(M.resourcePathsOf(matcher), [], matcher._tag);
    }
  });

  it("agrees with referencesResource on whether there is a path at all", () => {
    FastCheck.assert(
      FastCheck.property(matcherArbitrary(4), (matcher) => {
        assert.strictEqual(M.resourcePathsOf(matcher).length > 0, M.referencesResource(matcher));
      }),
      { numRuns: 200 },
    );
  });
});

describe("evaluateMatcher, one row per arm (pinned across ARCH-02)", () => {
  const label = (level: number): { level: number; compartments: ReadonlyArray<string> } => ({
    level,
    compartments: [],
  });

  const table: ReadonlyArray<readonly [string, M.Matcher, unknown, boolean]> = [
    ["Eq literal match", M.eq(M.literal(1)), 1, true],
    ["Eq literal miss", M.eq(M.literal(1)), 2, false],
    ["Eq absent value", M.eq(M.literal(1)), undefined, false],
    ["Eq absent operand", M.eq(M.resource("missing")), 1, false],
    ["Eq subject ref", M.eq(M.subject("dept")), "eng", true],
    ["Eq subject id", M.eq(M.subjectId()), "u1", true],
    ["Eq action", M.eq(M.action()), "write", true],
    ["Neq differs", M.neq(M.literal(1)), 2, true],
    ["Neq same", M.neq(M.literal(1)), 1, false],
    ["Neq absent operand", M.neq(M.resource("missing")), 1, false],
    ["Dominates non-label", M.dominates(M.literal(label(1))), "x", false],
    ["In hit", M.inArray([1, 2]), 2, true],
    ["In miss", M.inArray([1, 2]), 3, false],
    ["Exists value", M.exists(), 0, true],
    ["Exists null", M.exists(), null, false],
    ["Exists undefined", M.exists(), undefined, false],
    ["Gte ok", M.gte(3), 3, true],
    ["Gte low", M.gte(3), 2, false],
    ["Gte infinity", M.gte(3), Infinity, false],
    ["Gte non-number", M.gte(3), "9", false],
    ["Lt ok", M.lt(3), 2, true],
    ["Lt high", M.lt(3), 3, false],
    ["Contains array", M.contains("x"), ["x", "y"], true],
    ["Contains miss", M.contains("z"), ["x", "y"], false],
    ["FieldMatch own", M.fieldMatch("a", M.eq(M.literal(1))), { a: 1 }, true],
    ["FieldMatch absent", M.fieldMatch("a", M.exists()), {}, false],
    ["FieldMatch __proto__", M.fieldMatch("__proto__", M.exists()), {}, false],
    ["FieldMatch constructor", M.fieldMatch("constructor", M.exists()), {}, false],
    ["FieldMatch non-object", M.fieldMatch("a", M.exists()), 3, false],
    ["SomeMatch hit", M.someMatch(M.eq(M.literal(2))), [1, 2], true],
    ["SomeMatch empty", M.someMatch(M.exists()), [], false],
    ["SomeMatch non-array", M.someMatch(M.exists()), "ab", false],
    ["EveryMatch all", M.everyMatch(M.gte(1)), [1, 2], true],
    ["EveryMatch one miss", M.everyMatch(M.gte(2)), [1, 2], false],
    ["EveryMatch empty", M.everyMatch(M.gte(2)), [], true],
    ["Size array", M.size(M.eq(M.literal(2))), [1, 2], true],
    ["Size string", M.size(M.eq(M.literal(2))), "ab", true],
    ["Size no length", M.size(M.exists()), 5, false],
  ];

  for (const [name, matcher, value, expected] of table) {
    it(name, () => {
      assert.strictEqual(run(matcher, value), expected);
    });
  }
});

describe("stack-safe matcher walkers (ARCH-02 N2)", () => {
  const n = 100_000;

  it("referencesAction finds an ActionRef 100k wrappers down", () => {
    const deep = chain(M.size, n, M.eq(M.action()));
    assert.isTrue(M.referencesAction(deep));
    assert.isFalse(M.referencesResource(deep));
  }, 60_000);

  it("referencesResource finds a ResourceRef 100k wrappers down", () => {
    const deep = chain(M.someMatch, n, M.neq(M.resource("owner")));
    assert.isTrue(M.referencesResource(deep));
    assert.isFalse(M.referencesAction(deep));
  }, 60_000);

  it("matcherDepth counts wrappers, not leaves", () => {
    assert.strictEqual(M.matcherDepth(M.eq(M.literal(1))), 0);
    assert.strictEqual(M.matcherDepth(chain(M.size, n, M.eq(M.literal(1)))), n);
    assert.strictEqual(
      M.matcherDepth(M.fieldMatch("a", M.everyMatch(M.someMatch(M.exists())))),
      3,
    );
  }, 60_000);

  it("the walkers agree with a manual recursive walk over every matcher shape", () => {
    const hasRef = (m: M.Matcher, tag: "ActionRef" | "ResourceRef"): boolean =>
      m._tag === "Eq" || m._tag === "Neq" || m._tag === "Dominates"
        ? m.ref._tag === tag
        : m._tag === "FieldMatch" ||
            m._tag === "SomeMatch" ||
            m._tag === "EveryMatch" ||
            m._tag === "Size"
          ? hasRef(m.matcher, tag)
          : false;
    const depth = (m: M.Matcher): number =>
      m._tag === "FieldMatch" ||
      m._tag === "SomeMatch" ||
      m._tag === "EveryMatch" ||
      m._tag === "Size"
        ? 1 + depth(m.matcher)
        : 0;
    FastCheck.assert(
      FastCheck.property(matcherArbitrary(8), (m) => {
        assert.strictEqual(M.referencesAction(m), hasRef(m, "ActionRef"));
        assert.strictEqual(M.referencesResource(m), hasRef(m, "ResourceRef"));
        assert.strictEqual(M.matcherDepth(m), depth(m));
        return true;
      }),
      { seed: 2026100410, numRuns: 500 },
    );
  });

  it("foldMatcher folds a wrapper's child before the wrapper, once per shared node", () => {
    const shared = M.exists();
    const seen: Array<string> = [];
    M.foldMatcher<number>(M.fieldMatch("a", M.size(shared)), (node) => {
      seen.push(node._tag);
      return 0;
    });
    assert.deepStrictEqual(seen, ["Exists", "Size", "FieldMatch"]);
  });
});

describe("foldMatcherCases (ARCH-17)", () => {
  // Every arm answers its own node, so what a wrapper arm receives IS its child
  // node: identity against `foldMatcher`'s array form checks the dispatcher reads
  // exactly the one matcher `matcherChildrenOf` lists.
  const lockstep = (mismatches: Array<string>): M.MatcherCases<M.Matcher> => {
    const wrapper =
      (tag: "FieldMatch" | "SomeMatch" | "EveryMatch" | "Size") =>
      (node: M.Matcher, child: M.Matcher): M.Matcher => {
        if (!("matcher" in node) || node.matcher !== child) mismatches.push(tag);
        return node;
      };
    return {
      ...M.leafMatcherCases((node) => node),
      FieldMatch: wrapper("FieldMatch"),
      SomeMatch: wrapper("SomeMatch"),
      EveryMatch: wrapper("EveryMatch"),
      Size: wrapper("Size"),
    };
  };

  it("hands each wrapper arm exactly its wrapped matcher, for every node", () => {
    FastCheck.assert(
      FastCheck.property(matcherArbitrary(4), (matcher) => {
        const mismatches: Array<string> = [];
        const result = M.foldMatcherCases(matcher, lockstep(mismatches));
        return result === matcher && mismatches.length === 0;
      }),
      { seed: 2026101711, numRuns: 400 },
    );
  });

  it("combines the same number of nodes as foldMatcher", () => {
    FastCheck.assert(
      FastCheck.property(matcherArbitrary(4), (matcher) => {
        let arrayForm = 0;
        M.foldMatcher<number>(matcher, () => (arrayForm += 1));
        let caseForm = 0;
        const count = () => (caseForm += 1);
        M.foldMatcherCases<number>(matcher, {
          ...M.leafMatcherCases(count),
          FieldMatch: count,
          SomeMatch: count,
          EveryMatch: count,
          Size: count,
        });
        return arrayForm === caseForm;
      }),
      { seed: 2026101712, numRuns: 300 },
    );
  });

  it("folds a 100,000-deep size without overflowing the stack, and throws on a cycle", () => {
    const depthCases: M.MatcherCases<number> = {
      ...M.leafMatcherCases(() => 0),
      FieldMatch: (_n, child) => child + 1,
      SomeMatch: (_n, child) => child + 1,
      EveryMatch: (_n, child) => child + 1,
      Size: (_n, child) => child + 1,
    };
    assert.strictEqual(M.foldMatcherCases(chain(M.size, 100_000, M.exists()), depthCases), 100_000);

    const cycle: { _tag: "Size"; matcher: M.Matcher } = { _tag: "Size", matcher: M.exists() };
    cycle.matcher = cycle;
    assert.throws(() => M.foldMatcherCases(cycle, depthCases), /cycle/);
  }, 60_000);

  it("leafMatcherCases routes each of the eight leaf tags to f", () => {
    const leaves: ReadonlyArray<M.Matcher> = [
      M.eq(M.literal(1)),
      M.neq(M.literal(1)),
      M.dominates(M.literal("x")),
      M.inArray([1]),
      M.exists(),
      M.gte(1),
      M.lt(1),
      M.contains(1),
    ];
    const cases: M.MatcherCases<string> = {
      ...M.leafMatcherCases((node) => node._tag),
      FieldMatch: () => "",
      SomeMatch: () => "",
      EveryMatch: () => "",
      Size: () => "",
    };
    assert.deepStrictEqual(
      leaves.map((leaf) => M.foldMatcherCases(leaf, cases)),
      ["Eq", "Neq", "Dominates", "In", "Exists", "Gte", "Lt", "Contains"],
    );
  });
});
