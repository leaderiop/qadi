/**
 * A seed's wire form: the allow-list, the round trip over every verdict shape, and what the decoder refuses
 * (ADR-QD-228, ADR-QD-157, ADR-QD-143).
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Equal from "effect/Equal";
import * as Result from "effect/Result";
import * as Schema from "effect/Schema";
import * as FastCheck from "fast-check";
import {
  ALLOW_CARRIED,
  DENY_CARRIED,
  decodeClientDecision,
  encodeClientDecision,
  encodeKeylessDecision,
} from "../src/ClientDecisionWire.ts";
import { Allow, Deny, isAllowed } from "../src/Decision.ts";
import type { AllowingTrace, DenyingTrace } from "../src/Decision.ts";
import { DecisionWireAllow, DecisionWireDeny, encodeDecision } from "../src/DecisionWire.ts";
import { evaluate } from "../src/Evaluate.ts";
import { makeSubjectId } from "../src/Identity.ts";
import {
  ALLOW_WITHHELD,
  DENY_WITHHELD,
  SeededAllow,
  SeededDeny,
  permits,
  seedEntryOf,
  seededDecisionOf,
} from "../src/SeededDecision.ts";
import type { SeededDecision } from "../src/SeededDecision.ts";
import { SubjectKey } from "../src/SubjectKey.ts";
import { MAX_DECODE_DEPTH } from "../src/UntrustedDecode.ts";
import { answerWorldArbitrary, answerWorldLayer, answerWorldResource, policyArbitrary } from "./helpers.ts";

const subjectId = makeSubjectId("u1");
const key = Schema.decodeUnknownSync(SubjectKey)(`u1#${"A".repeat(43)}`);

const success = <A, E>(result: Result.Result<A, E>): A =>
  Result.isSuccess(result) ? result.success : assert.fail("expected a success");
const failure = <A, E>(result: Result.Result<A, E>): E =>
  Result.isFailure(result) ? result.failure : assert.fail("expected a failure");

const allowingTrace = (visibleFields: ReadonlyArray<string> | undefined): AllowingTrace => ({
  policyTag: "HasRole",
  allowed: true,
  children: [],
  ...(visibleFields === undefined ? {} : { visibleFields }),
  obligations: [],
});

const denyingTrace: DenyingTrace = {
  policyTag: "HasRole",
  allowed: false,
  reason: "no",
  children: [],
  obligations: [],
};

const allow = (visibleFields: ReadonlyArray<string> | undefined, durationMillis = 4) =>
  new Allow({ evaluationId: "e1", subjectId, durationMillis, trace: allowingTrace(visibleFields) });

const deny = (durationMillis = 1) =>
  new Deny({ evaluationId: "e2", subjectId, durationMillis, trace: denyingTrace });

const seedOf = (
  decision: Allow | Deny,
  includeTrace: boolean,
  subjectKey?: typeof key,
): SeededDecision => seededDecisionOf(seedEntryOf(encodeDecision(decision), includeTrace), subjectId, subjectKey);

/** The wire form of a seed as plain JSON, and back: what a server's response and a client's read do. */
const overTheWire = (seed: SeededDecision): unknown => JSON.parse(JSON.stringify(success(encodeClientDecision(seed))));

const verdictShapes: ReadonlyArray<readonly [string, () => Allow | Deny]> = [
  ["allow, visibleFields absent", () => allow(undefined)],
  ["allow, visibleFields empty", () => allow([])],
  ["allow, visibleFields named", () => allow(["name", "email"])],
  ["deny", () => deny()],
];

describe("ClientDecisionWire field classification", () => {
  const classified = (
    fields: Readonly<Record<string, unknown>>,
    carried: ReadonlyArray<string>,
    withheld: ReadonlyArray<string>,
  ): ReadonlyArray<string> =>
    Object.keys(fields).filter((name) => name !== "_tag" && !carried.includes(name) && !withheld.includes(name));

  it("every DecisionWireAllow field is carried or withheld, never neither", () => {
    assert.deepStrictEqual(classified(DecisionWireAllow.fields, ALLOW_CARRIED, ALLOW_WITHHELD), []);
  });

  it("every DecisionWireDeny field is carried or withheld, never neither", () => {
    assert.deepStrictEqual(classified(DecisionWireDeny.fields, DENY_CARRIED, DENY_WITHHELD), []);
  });

  it("the trace and a denial's reason are not top-level keys of either arm", () => {
    const lists: ReadonlyArray<ReadonlyArray<string>> = [ALLOW_CARRIED, DENY_CARRIED];
    for (const carried of lists) {
      assert.isFalse(carried.includes("trace"));
      assert.isFalse(carried.includes("reason"));
    }
    for (const [, build] of verdictShapes) {
      const keys = Object.keys(success(encodeClientDecision(seedOf(build(), true, key))));
      assert.isFalse(keys.includes("trace"));
      assert.isFalse(keys.includes("reason"));
      assert.isTrue(keys.includes("disclosure"));
    }
  });

  it("a withheld seed's wire carries no trace and no reason anywhere", () => {
    for (const [, build] of verdictShapes) {
      const text = JSON.stringify(success(encodeClientDecision(seedOf(build(), false, key))));
      assert.notInclude(text, "trace");
      assert.notInclude(text, "reason");
    }
  });
});

describe("ClientDecisionWire round trip", () => {
  it("every verdict shape, withheld and disclosed, keyed and keyless, decodes to an equal seed", () => {
    for (const [name, build] of verdictShapes) {
      for (const includeTrace of [false, true]) {
        for (const subjectKey of [undefined, key]) {
          const seed = seedOf(build(), includeTrace, subjectKey);
          const decoded = success(decodeClientDecision(overTheWire(seed)));
          assert.isTrue(Equal.equals(decoded, seed), `${name} trace=${includeTrace} key=${subjectKey !== undefined}`);
          assert.strictEqual(decoded._tag, seed._tag);
          assert.strictEqual(decoded.subjectKey, subjectKey);
        }
      }
    }
  });

  it.effect("a decided decision, as a seed, survives JSON and keeps its verdict", () =>
    Effect.gen(function* () {
      yield* Effect.promise(() =>
        FastCheck.assert(
          FastCheck.asyncProperty(
            policyArbitrary(),
            answerWorldArbitrary,
            FastCheck.boolean(),
            FastCheck.boolean(),
            (policy, world, includeTrace, keyed) =>
              Effect.runPromise(
                Effect.gen(function* () {
                  const decision = yield* evaluate(policy, {
                    resource: answerWorldResource(world),
                    action: "read",
                  }).pipe(Effect.provide(answerWorldLayer(world)));
                  const seed = seededDecisionOf(
                    seedEntryOf(encodeDecision(decision), includeTrace),
                    decision.subjectId,
                    keyed ? key : undefined,
                  );
                  const decoded = success(decodeClientDecision(overTheWire(seed)));
                  // An evaluated trace holds `label: undefined` and `visibleFields: undefined` as own keys, which
                  // JSON cannot carry, so a disclosed seed is compared by its wire text and a withheld one, which
                  // has no trace, by `Equal`.
                  if (includeTrace) {
                    assert.strictEqual(
                      JSON.stringify(success(encodeClientDecision(decoded))),
                      JSON.stringify(success(encodeClientDecision(seed))),
                    );
                  } else {
                    assert.isTrue(Equal.equals(decoded, seed));
                  }
                  assert.strictEqual(decoded._tag, seed._tag);
                  assert.strictEqual(permits(decoded), isAllowed(decision));
                }),
              ),
          ),
        ),
      );
    }), 60_000);

  it("an Allow wire and a Deny wire with identical common fields stay an allow and a denial", () => {
    const common = {
      evaluationId: "e",
      subjectId: "u1",
      durationMillis: 3,
      disclosure: { _tag: "Withheld" },
    };
    const allowed = success(decodeClientDecision({ _tag: "Allow", ...common, obligations: [] }));
    const denied = success(decodeClientDecision({ _tag: "Deny", ...common }));
    assert.isTrue(allowed instanceof SeededAllow);
    assert.isTrue(denied instanceof SeededDeny);
    assert.isFalse(Equal.equals(allowed, denied));
  });

  it("two equal seeds encode to identical JSON text", () => {
    const first = seedOf(allow(["a"]), true, key);
    if (!(first instanceof SeededAllow)) return assert.fail("expected an allow seed");
    // The same fields, written in the opposite order.
    const second = new SeededAllow({
      subjectKey: key,
      subjectId,
      disclosure: first.disclosure,
      obligations: first.obligations,
      visibleFields: first.visibleFields,
      durationMillis: first.durationMillis,
      evaluationId: first.evaluationId,
    });
    assert.isTrue(Equal.equals(first, second));
    assert.strictEqual(
      JSON.stringify(success(encodeClientDecision(first))),
      JSON.stringify(success(encodeClientDecision(second))),
    );
  });

  it("empty values stay empty and absent ones stay absent", () => {
    const absent = success(encodeClientDecision(seedOf(allow(undefined), false)));
    const empty = success(encodeClientDecision(seedOf(allow([]), false)));
    assert.isFalse("visibleFields" in absent);
    assert.deepStrictEqual(Reflect.get(empty, "visibleFields"), []);
    assert.deepStrictEqual(Reflect.get(absent, "obligations"), []);
    assert.isFalse("subjectKey" in absent);
  });

  it("durationMillis survives the JSON round trip exactly", () => {
    for (const durationMillis of [Number.MAX_VALUE, 5e-324, 2 ** 53 + 2, 0]) {
      const seed = seedOf(allow(undefined, durationMillis), false);
      const decoded = success(decodeClientDecision(overTheWire(seed)));
      assert.strictEqual(decoded.durationMillis, durationMillis);
    }
  });
});

describe("decodeClientDecision refusals", () => {
  const goodAllow = {
    _tag: "Allow",
    evaluationId: "e",
    subjectId: "u1",
    durationMillis: 1,
    obligations: [],
    disclosure: { _tag: "Withheld" },
  };

  it("a disclosed trace that disagrees with the carried fields is Malformed, never a seed", () => {
    const forged = { ...goodAllow, disclosure: { _tag: "Disclosed", trace: denyingTrace } };
    assert.strictEqual(failure(decodeClientDecision(forged))._tag, "Malformed");
    const wrongFields = { ...goodAllow, visibleFields: ["a"], disclosure: { _tag: "Disclosed", trace: allowingTrace(["b"]) } };
    assert.strictEqual(failure(decodeClientDecision(wrongFields))._tag, "Malformed");
  });

  it("an undeclared top-level key is refused, and so is a field a verdict does not carry", () => {
    assert.strictEqual(failure(decodeClientDecision({ ...goodAllow, extra: 1 }))._tag, "Malformed");
    assert.strictEqual(failure(decodeClientDecision({ ...goodAllow, trace: allowingTrace(undefined) }))._tag, "Malformed");
    const denial = { _tag: "Deny", evaluationId: "e", subjectId: "u1", durationMillis: 1, disclosure: { _tag: "Withheld" } };
    assert.strictEqual(failure(decodeClientDecision({ ...denial, obligations: [] }))._tag, "Malformed");
    assert.strictEqual(failure(decodeClientDecision({ ...denial, reason: "no" }))._tag, "Malformed");
  });

  it("a subject key that fails the brand pattern is refused", () => {
    assert.strictEqual(failure(decodeClientDecision({ ...goodAllow, subjectKey: "u1#short" }))._tag, "Malformed");
    assert.isTrue(Result.isSuccess(decodeClientDecision({ ...goodAllow, subjectKey: key })));
  });

  it("a value that is not an object is Malformed", () => {
    for (const input of [null, 1, "Allow", [], { _tag: "Other" }]) {
      assert.strictEqual(failure(decodeClientDecision(input))._tag, "Malformed");
    }
  });
});

describe("decodeClientDecision depth boundary", () => {
  /** An empty object `levels` wrappers down, so its depth is `levels` from where it hangs. */
  const nested = (levels: number): unknown => {
    let value: unknown = {};
    for (let i = 0; i < levels; i++) value = { inner: value };
    return value;
  };

  type TraceJson = {
    readonly policyTag: "Not";
    readonly allowed: true;
    readonly children: ReadonlyArray<TraceJson>;
    readonly obligations: ReadonlyArray<never>;
  };
  const traceChain = (levels: number): TraceJson => {
    let node: TraceJson = { policyTag: "Not", allowed: true, children: [], obligations: [] };
    for (let i = 0; i < levels; i++) node = { ...node, children: [node] };
    return node;
  };

  const base = {
    _tag: "Allow",
    evaluationId: "e",
    subjectId: "u1",
    durationMillis: 1,
    obligations: [],
  };

  it("a value at exactly MAX_DECODE_DEPTH is judged on its merits, one deeper is TooDeep", () => {
    const atLimit = { ...base, disclosure: { _tag: "Withheld" }, extra: nested(MAX_DECODE_DEPTH - 1) };
    const past = { ...base, disclosure: { _tag: "Withheld" }, extra: nested(MAX_DECODE_DEPTH) };
    assert.strictEqual(failure(decodeClientDecision(atLimit))._tag, "Malformed");
    const refusal = failure(decodeClientDecision(past));
    assert.strictEqual(refusal._tag, "TooDeep");
    assert.strictEqual(Reflect.get(refusal, "maxDepth"), MAX_DECODE_DEPTH);
  });

  it("a disclosed trace the guard admits decodes, and one level deeper is TooDeep", () => {
    // Each trace level adds an object and a `children` array, so the deepest empty array sits at 3 + 2 * levels.
    // The arm is depth 0, `disclosure` 1 and the root trace 2, so `levels` below it put the deepest array at
    // 3 + 2 * levels: 255 for the last depth the guard admits, 257 for the first it refuses.
    const admitted = { ...base, disclosure: { _tag: "Disclosed", trace: traceChain((MAX_DECODE_DEPTH - 4) / 2) } };
    const past = { ...base, disclosure: { _tag: "Disclosed", trace: traceChain((MAX_DECODE_DEPTH - 2) / 2) } };
    assert.isTrue(Result.isSuccess(decodeClientDecision(admitted)));
    assert.strictEqual(failure(decodeClientDecision(past))._tag, "TooDeep");
  });
});

describe("ClientDecisionWireKeyless encode", () => {
  it("a keyless seed encodes as its keyed wire form does, and a keyed seed is refused", () => {
    for (const [name, build] of verdictShapes) {
      const keyless = seedOf(build(), false, undefined);
      assert.deepStrictEqual(success(encodeKeylessDecision(keyless)), success(encodeClientDecision(keyless)), name);
      assert.isTrue(Result.isFailure(encodeKeylessDecision(seedOf(build(), false, key))), name);
    }
  });
});
