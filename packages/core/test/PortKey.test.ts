/**
 * The request key's law: two values key alike exactly when `Equal.equals` says they are equal.
 *
 * The leaf pool is chosen so that a JSON-based key collides: a `Date` and its ISO string, the
 * non-finite numbers and `null`, an `undefined`-valued key and an absent one, a `Set` or `Map`
 * and the array JSON writes it as, and a `bigint`, which JSON cannot write at all. The key must
 * also be total: a cycle, a bigint and a very deep value each get an answer, never a throw.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Equal from "effect/Equal";
import * as Hash from "effect/Hash";
import * as Result from "effect/Result";
import * as FastCheck from "fast-check";
import { vi } from "vitest";
import { makeSubject } from "../src/AuthSubject.ts";
import { attributeResolverPort } from "../src/AttributeResolver.ts";
import type { AuthSubject } from "../src/AuthSubject.ts";
import { customPredicatePort } from "../src/CustomPredicate.ts";
import { describeKeyRefusal, KeyRefusal } from "../src/PortDescription.ts";
import { hasCustom } from "../src/Policy.ts";
import type { WirePath } from "../src/JsonRefusal.ts";
import { byCodeUnit, canonicalKey, decimalLongerThan, PORT_KEY_BOUND, walkKey } from "../src/PortKey.ts";
import { requestKey } from "../src/PortKey.ts";
import { QUESTION_KEY_BOUND } from "../src/Question.ts";
import { questionKey, questionOf } from "../src/Question.ts";
import { unnamedInstance } from "./fixtureJudgement.ts";
import { hostile, hostileError } from "./helpers.ts";
import {
  claimedLength,
  lengthReads,
  lyingMap,
  lyingSet,
  objectClaimChain,
  setClaimChain,
} from "./hostileKeys.ts";

/** Why the key refused `v`, asserting it did. */
const refusalOf = (v: unknown): KeyRefusal => {
  const key = canonicalKey(v);
  if (Result.isSuccess(key)) return assert.fail(`keyed as ${key.success}`);
  return key.failure;
};

/** The key's text, asserting the value is inside the key's domain. */
const keyText = (v: unknown): string => {
  const key = canonicalKey(v);
  if (Result.isFailure(key)) return assert.fail(`refused: ${key.failure._tag}`);
  return key.success;
};

const leaf: FastCheck.Arbitrary<unknown> = FastCheck.constantFrom(
  new Date(0),
  "1970-01-01T00:00:00.000Z",
  Number.NaN,
  Number.POSITIVE_INFINITY,
  Number.NEGATIVE_INFINITY,
  null,
  undefined,
  0,
  -0,
  1,
  "1",
  "",
  true,
  1n,
);

const value: FastCheck.Arbitrary<unknown> = FastCheck.letrec<{ value: unknown }>((tie) => ({
  value: FastCheck.oneof(
    { maxDepth: 3, withCrossShrink: true },
    leaf,
    FastCheck.array(tie("value"), { maxLength: 3 }),
    FastCheck.dictionary(FastCheck.constantFrom("a", "b"), tie("value"), {
      maxKeys: 2,
      noNullPrototype: true,
    }),
    FastCheck.array(tie("value"), { maxLength: 3 }).map((members) => new Set(members)),
    FastCheck.array(FastCheck.tuple(tie("value"), tie("value")), { maxLength: 3 }).map(
      (entries) => new Map(entries),
    ),
  ),
})).value;

/** `v` rebuilt equal: object keys, Set members and Map entries in reverse order, each Date a new instance. */
const rebuilt = (v: unknown): unknown => {
  if (v instanceof Date) return new Date(v.getTime());
  if (v instanceof Set) return new Set(Array.from(v, rebuilt).toReversed());
  if (v instanceof Map) {
    return new Map(Array.from(v, ([k, x]): [unknown, unknown] => [rebuilt(k), rebuilt(x)]).toReversed());
  }
  if (Array.isArray(v)) return v.map(rebuilt);
  if (typeof v === "object" && v !== null) {
    return Object.fromEntries(
      Object.entries(v)
        .toReversed()
        .map(([k, x]) => [k, rebuilt(x)]),
    );
  }
  return v;
};

describe("canonicalKey — the key law (ARCH-65)", () => {
  it("agrees with Equal.equals over values chosen to collide", () => {
    FastCheck.assert(
      FastCheck.property(FastCheck.tuple(value, value), ([a, b]) => {
        assert.strictEqual(
          keyText(a) === keyText(b),
          Equal.equals(a, b),
          "key equality must be Equal.equals",
        );
      }),
      { numRuns: 1000 },
    );
  });

  it("an equal value rebuilt in another order keys alike", () => {
    FastCheck.assert(
      FastCheck.property(value, (v) => {
        const twin = rebuilt(v);
        assert.isTrue(Equal.equals(v, twin), "the rebuilt value is Equal.equals to the original");
        assert.strictEqual(keyText(v), keyText(twin));
      }),
      { numRuns: 500 },
    );
  });

  it("a Date keys apart from its ISO string", () => {
    assert.notStrictEqual(keyText(new Date(0)), keyText("1970-01-01T00:00:00.000Z"));
  });

  it("NaN, Infinity and -Infinity key apart from null and from each other", () => {
    const keys = [Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY, null].map(keyText);
    assert.strictEqual(new Set(keys).size, 4, keys.join(" | "));
  });

  it("an undefined-valued key keys apart from an absent one", () => {
    assert.notStrictEqual(keyText({ a: undefined }), keyText({}));
  });

  it("a Set keys apart from the array of its members", () => {
    assert.notStrictEqual(keyText(new Set([1])), keyText([1]));
  });

  it("a Map keys apart from the array of its entries", () => {
    assert.notStrictEqual(keyText(new Map([[1, 2]])), keyText([[1, 2]]));
  });

  it("[undefined] keys apart from [null]", () => {
    assert.notStrictEqual(keyText([undefined]), keyText([null]));
  });

  it("-0 keys like 0, as Equal.equals has them equal", () => {
    assert.strictEqual(keyText(-0), keyText(0));
  });
});

describe("canonicalKey — totality (ARCH-65)", () => {
  it("answers a cyclic object without throwing", () => {
    const cyclic: { self?: unknown } = {};
    cyclic.self = cyclic;
    assert.doesNotThrow(() => canonicalKey(cyclic));
  });

  it("answers a bigint without throwing", () => {
    assert.doesNotThrow(() => canonicalKey(1n));
  });

  it("answers an array nested 100,000 levels deep without throwing", () => {
    let deep: unknown = [];
    for (let i = 0; i < 100_000; i++) deep = [deep];
    assert.doesNotThrow(() => canonicalKey(deep));
  });
});

describe("canonicalKey — the refusals (ARCH-65)", () => {
  it("refuses a cycle, naming where it closes", () => {
    const cyclic: { self?: unknown } = {};
    cyclic.self = cyclic;
    assert.deepStrictEqual(refusalOf(cyclic), KeyRefusal.Circular({ path: ["self"] }));
  });

  it("keys a shared, acyclic reference at each place it occurs", () => {
    const shared = { a: 1 };
    assert.strictEqual(keyText([shared, shared]), '[{"a":d1;},{"a":d1;}]');
  });

  it("refuses a function, a symbol and a symbol key", () => {
    assert.deepStrictEqual(
      refusalOf({ f: () => 1 }),
      KeyRefusal.Unkeyable({ path: ["f"], kind: "function", brand: "Function" }),
    );
    assert.deepStrictEqual(
      refusalOf(Symbol("x")),
      KeyRefusal.Unkeyable({ path: [], kind: "symbol", brand: "Symbol" }),
    );
    assert.deepStrictEqual(
      refusalOf({ [Symbol("k")]: 1 }),
      KeyRefusal.Unkeyable({ path: [], kind: "symbol-key", brand: "Object" }),
    );
  });

  it("refuses a class instance, a boxed primitive and binary data by constructor name", () => {
    class Point {
      x = 1;
    }
    const brands = [new Number(1), new Uint8Array([1]), new Point()].map((v) => {
      const refusal = refusalOf(v);
      return refusal._tag === "Unkeyable" ? `${refusal.kind}:${refusal.brand}` : refusal._tag;
    });
    assert.deepStrictEqual(brands, ["instance:Number", "instance:Uint8Array", "instance:Point"]);
  });

  it("names an anonymous or constructor-less instance by its toString brand", () => {
    const anonymous = new (class {})();
    const orphan: object = Object.create(Object.create(null));
    assert.deepStrictEqual(
      [refusalOf(anonymous), refusalOf(orphan)],
      [
        KeyRefusal.Unkeyable({ path: [], kind: "instance", brand: "Object" }),
        KeyRefusal.Unkeyable({ path: [], kind: "instance", brand: "Object" }),
      ],
    );
  });

  it("names an instance whose class name is not a string by its toString brand", () => {
    const odd = {
      toString: () => {
        throw new Error("ts");
      },
    };
    assert.deepStrictEqual(
      [
        refusalOf(unnamedInstance(Symbol("odd"))),
        refusalOf(unnamedInstance(odd)),
        refusalOf(unnamedInstance(5)),
      ],
      [
        KeyRefusal.Unkeyable({ path: [], kind: "instance", brand: "Object" }),
        KeyRefusal.Unkeyable({ path: [], kind: "instance", brand: "Object" }),
        KeyRefusal.Unkeyable({ path: [], kind: "instance", brand: "Object" }),
      ],
    );
  });

  it("refuses a value implementing Equal itself, even an array", () => {
    class Tagged extends Array<number> {
      [Equal.symbol](that: unknown): boolean {
        return this === that;
      }
      [Hash.symbol](): number {
        return 0;
      }
    }
    assert.deepStrictEqual(
      refusalOf([Tagged.from([1])]),
      KeyRefusal.Unkeyable({ path: [0], kind: "instance", brand: "Tagged" }),
    );
  });

  it("refuses a getter that throws, with its message and where it sits", () => {
    const throwing = {
      get x(): number {
        throw new Error("boom");
      },
    };
    const throwingText = {
      get y(): number {
        throw "plain";
      },
    };
    assert.deepStrictEqual(refusalOf({ a: throwing }), KeyRefusal.Unreadable({ path: ["a", "x"], message: "boom" }));
    assert.deepStrictEqual(refusalOf(throwingText), KeyRefusal.Unreadable({ path: ["y"], message: "plain" }));
  });

  it("refuses a getter that throws a value whose toString and message cannot be read, with the placeholder", () => {
    for (const thrown of [hostile, hostileError]) {
      const holder = {
        get boom(): unknown {
          throw thrown;
        },
      };
      assert.deepStrictEqual(
        refusalOf({ a: holder }),
        KeyRefusal.Unreadable({ path: ["a", "boom"], message: "a value that could not be described" }),
      );
    }
  });

  it("names the path through arrays, objects, Sets and Maps, past finished siblings", () => {
    const f = () => 1;
    assert.deepStrictEqual(refusalOf([{ a: 1, b: [0, { c: [] }, f] }]), KeyRefusal.Unkeyable({
      path: [0, "b", 2],
      kind: "function",
      brand: "Function",
    }));
    assert.deepStrictEqual(
      refusalOf(new Set([1, f])),
      KeyRefusal.Unkeyable({ path: [1], kind: "function", brand: "Function" }),
    );
    assert.deepStrictEqual(
      refusalOf(new Map<unknown, unknown>([[1, 1], [2, 2], [3, f]])),
      KeyRefusal.Unkeyable({ path: [2], kind: "function", brand: "Function" }),
    );
  });

  it("keys an array nested 100,000 levels deep", () => {
    let deep: unknown = [];
    for (let i = 0; i < 100_000; i++) deep = [deep];
    const key = keyText(deep);
    assert.strictEqual(key.length, 200_002);
    assert.isTrue(key.startsWith("[[[") && key.endsWith("]]]"));
  });

  it("reads a non-enumerable own key, as Equal does", () => {
    const hidden = Object.defineProperty({}, "h", { value: 1 });
    assert.isFalse(Equal.equals(hidden, {}));
    assert.strictEqual(keyText(hidden), '{"h":d1;}');
  });
});

describe("describeKeyRefusal", () => {
  it("names where and what kind, never the value", () => {
    assert.deepStrictEqual(
      [
        KeyRefusal.Circular({ path: ["params", 0] }),
        KeyRefusal.Unkeyable({ path: [], kind: "instance", brand: "Point" }),
        KeyRefusal.Unreadable({ path: ["x"], message: "boom" }),
      ].map(describeKeyRefusal),
      [
        "params.0: a circular reference has no request key",
        "the request: an unkeyable instance (Point) has no request key",
        "x: reading it threw: boom",
      ],
    );
  });
});

describe("canonicalKey — the format (ARCH-65)", () => {
  const nullProto: { a?: number } = Object.create(null);
  nullProto.a = 1;
  class Stamp extends Date {}
  const rows: ReadonlyArray<readonly [string, unknown, string]> = [
    ["a tuple", [1, "a", undefined], '[d1;,s"a",u]'],
    ["null", null, "n"],
    ["true", true, "t"],
    ["false", false, "f"],
    ["NaN", Number.NaN, "dNaN;"],
    ["-0", -0, "d0;"],
    ["Infinity", Number.POSITIVE_INFINITY, "dInfinity;"],
    ["-Infinity", Number.NEGATIVE_INFINITY, "d-Infinity;"],
    ["a fraction", 1.5, "d1.5;"],
    ["a bigint", 10n, "b10;"],
    ["a negative bigint", -3n, "b-3;"],
    ["a string", 'q"', 's"q\\""'],
    ["a Date", new Date(0), "D0;"],
    ["an invalid Date", new Date(Number.NaN), "DNaN;"],
    ["a Date subclass", new Stamp(0), "D0;"],
    ["a RegExp", /a/g, 'R"/a/g"'],
    ["an empty array", [], "[]"],
    // oxlint-disable-next-line no-sparse-arrays
    ["a hole", [, 1], "[u,d1;]"],
    ["an object, keys sorted", { b: 1, a: undefined }, '{"a":u,"b":d1;}'],
    ["a null-prototype object", nullProto, '{"a":d1;}'],
    ["a Set, members sorted", new Set([2, 1]), "S{d1;,d2;}"],
    ["a Set of two equal members", new Set([{ a: 1 }, { a: 1 }]), 'S{{"a":d1;},{"a":d1;}}'],
    ["a Map, entries sorted", new Map<unknown, unknown>([[2, "b"], [1, "a"]]), 'M{d1;=s"a",d2;=s"b"}'],
    ["a nested Map", new Map([[[1], new Map([[2, 3]])]]), "M{[d1;]=M{d2;=d3;}}"],
  ];
  for (const [name, value, text] of rows) {
    it(`${name} keys as ${text}`, () => {
      assert.strictEqual(keyText(value), text);
    });
  }
});

/** A wider pool than the collision law's: RegExps, invalid Dates, bigints, null-prototype objects. */
const wideLeaf: FastCheck.Arbitrary<unknown> = FastCheck.constantFrom(
  /a/g,
  /a/i,
  new Date(Number.NaN),
  new Date(0),
  1n,
  2n,
  "a",
  'a"',
  0,
  Number.NaN,
  undefined,
);

const wideValue: FastCheck.Arbitrary<unknown> = FastCheck.letrec<{ value: unknown }>((tie) => ({
  value: FastCheck.oneof(
    { maxDepth: 3, withCrossShrink: true },
    wideLeaf,
    FastCheck.array(tie("value"), { maxLength: 3 }),
    FastCheck.dictionary(FastCheck.constantFrom("a", "b", "a\"b"), tie("value"), { maxKeys: 2 }),
    FastCheck.array(tie("value"), { maxLength: 3 }).map((members) => new Set(members)),
    FastCheck.array(FastCheck.tuple(tie("value"), tie("value")), { maxLength: 3 }).map(
      (entries) => new Map(entries),
    ),
  ),
})).value;

describe("canonicalKey — the key law over the wider domain (ARCH-65)", () => {
  it("agrees with Equal.equals", () => {
    FastCheck.assert(
      FastCheck.property(FastCheck.tuple(wideValue, wideValue), ([a, b]) => {
        assert.strictEqual(keyText(a) === keyText(b), Equal.equals(a, b), "key equality must be Equal.equals");
      }),
      { numRuns: 1000 },
    );
  });
});

/** The overflow a test budget raises: a tagged literal that carries where the walk was. */
interface Over {
  readonly _tag: "Over";
  readonly path: WirePath;
}

const over = (path: WirePath): Over => ({ _tag: "Over", path });

const budgeted = (v: unknown, limit: number, root: WirePath = []) => walkKey(v, root, { limit, overflow: over });

/** A value that has no key, and one that is its own ancestor, for the law to meet a refusal. */
const cyclic: { self?: unknown } = {};
cyclic.self = cyclic;

const budgetLeaf: FastCheck.Arbitrary<unknown> = FastCheck.oneof(
  { arbitrary: wideLeaf, weight: 8 },
  { arbitrary: FastCheck.constant("z".repeat(50)), weight: 2 },
  { arbitrary: FastCheck.constantFrom(() => 1, Symbol("s"), new Number(1), cyclic), weight: 1 },
);

const budgetValue: FastCheck.Arbitrary<unknown> = FastCheck.letrec<{ value: unknown }>((tie) => ({
  value: FastCheck.oneof(
    { maxDepth: 3, withCrossShrink: true },
    budgetLeaf,
    FastCheck.array(tie("value"), { maxLength: 4 }),
    FastCheck.dictionary(FastCheck.constantFrom("a", "bb", "a\"b"), tie("value"), { maxKeys: 3 }),
    FastCheck.array(tie("value"), { maxLength: 4 }).map((members) => new Set(members)),
    FastCheck.array(FastCheck.tuple(tie("value"), tie("value")), { maxLength: 3 }).map(
      (entries) => new Map(entries),
    ),
  ),
})).value;

describe("walkKey — the budget (ADR-QD-216)", () => {
  it("succeeds exactly when the key fits, with canonicalKey's text, and refuses as canonicalKey does", () => {
    const seen = { fits: 0, overflowed: 0, refused: 0 };
    FastCheck.assert(
      FastCheck.property(budgetValue, FastCheck.integer({ min: 0, max: 120 }), (v, limit) => {
        const full = canonicalKey(v);
        const got = budgeted(v, limit);
        if (Result.isSuccess(got)) {
          seen.fits++;
          assert.isTrue(Result.isSuccess(full), "a key within the limit is a key");
          assert.strictEqual(got.success, Result.isSuccess(full) ? full.success : undefined);
          assert.isAtMost(got.success.length, limit);
        } else if (got.failure._tag === "Over") {
          seen.overflowed++;
          assert.isTrue(Result.isFailure(full) || full.success.length > limit, "overflow only past the limit");
        } else {
          seen.refused++;
          assert.deepStrictEqual(Result.isFailure(full) ? full.failure : undefined, got.failure);
        }
        if (Result.isSuccess(full) && full.success.length <= limit) {
          assert.isTrue(Result.isSuccess(got), "a text within the limit is never refused");
        }
      }),
      { numRuns: 2000 },
    );
    // A property whose generator never draws a case proves nothing about it.
    assert.isAtLeast(seen.fits, 100, "keys within the limit drawn");
    assert.isAtLeast(seen.overflowed, 100, "keys past the limit drawn");
    assert.isAtLeast(seen.refused, 20, "values with no key drawn");
  });

  it("is exact at the boundary: one under the key's length overflows, its length and one over succeed", () => {
    const v = { a: [1, "two", new Set([3n])], b: new Map([["k", /r/g]]) };
    const text = keyText(v);
    assert.deepStrictEqual(budgeted(v, text.length - 1), Result.fail(over([])));
    assert.deepStrictEqual(budgeted(v, text.length), Result.succeed(text));
    assert.deepStrictEqual(budgeted(v, text.length + 1), Result.succeed(text));
  });

  it("names the path in the whole by its root, for a refusal and for an overflow", () => {
    assert.deepStrictEqual(budgeted(cyclic, 100, [7]), Result.fail(KeyRefusal.Circular({ path: [7, "self"] })));
    assert.deepStrictEqual(budgeted(["abcdefgh"], 4, [7, 1]), Result.fail(over([7, 1, 0])));
    assert.deepStrictEqual(budgeted("abcdefgh", 4, [7, 1]), Result.fail(over([7, 1])));
  });

  it("refuses a proxied array that reports 2^32 - 1 elements, without throwing", () => {
    const huge = new Proxy([], {
      get: (target, key, receiver) => (key === "length" ? 2 ** 32 - 1 : Reflect.get(target, key, receiver)),
    });
    assert.deepStrictEqual(budgeted(huge, 1000), Result.fail(over([])));
  });

  it("refuses a million-element array after reading at most `limit` of its elements", () => {
    const reads = { indexes: 0 };
    const counted = (members: ReadonlyArray<unknown>) =>
      new Proxy(members, {
        get: (target, key, receiver) => {
          if (typeof key === "string" && /^\d+$/.test(key)) reads.indexes++;
          return Reflect.get(target, key, receiver);
        },
      });
    const million = counted(Array.from({ length: 1_000_000 }, () => 1));
    assert.deepStrictEqual(budgeted(million, 1000), Result.fail(over([])));
    assert.isAtMost(reads.indexes, 1000);
    // A length the pre-check lets through still stops the walk once the elements outgrow the limit.
    reads.indexes = 0;
    const long = counted(Array.from({ length: 400 }, () => "0123456789"));
    assert.deepStrictEqual(budgeted(long, 1000), Result.fail(over([76])));
    assert.isAbove(reads.indexes, 0);
    assert.isAtMost(reads.indexes, 1000);
  });

  it("refuses a Set of 100,000 members without iterating one", () => {
    class CountingSet extends Set<number> {
      iterated = 0;
      override [Symbol.iterator](): SetIterator<number> {
        this.iterated++;
        return super[Symbol.iterator]();
      }
    }
    const members = Array.from({ length: 100_000 }, (_, i) => i);
    const refused = new CountingSet(members);
    assert.deepStrictEqual(budgeted(refused, 1000), Result.fail(over([])));
    assert.strictEqual(refused.iterated, 0);
    // The control: the same set, walked unbudgeted, is iterated, so the counter can see.
    const walked = new CountingSet(members);
    assert.isTrue(Result.isSuccess(canonicalKey(walked)));
    assert.strictEqual(walked.iterated, 1);
  });

  it("refuses a Map whose entries alone would outgrow the limit without iterating one", () => {
    class CountingMap extends Map<number, number> {
      iterated = 0;
      override [Symbol.iterator](): MapIterator<[number, number]> {
        this.iterated++;
        return super[Symbol.iterator]();
      }
    }
    const refused = new CountingMap(Array.from({ length: 100_000 }, (_, i): [number, number] => [i, i]));
    assert.deepStrictEqual(budgeted(refused, 1000), Result.fail(over([])));
    assert.strictEqual(refused.iterated, 0);
  });

  it("refuses an object of 100,000 keys and a very long string and RegExp before building a token", () => {
    const wide = Object.fromEntries(Array.from({ length: 100_000 }, (_, i) => [`k${i}`, 1]));
    assert.deepStrictEqual(budgeted(wide, 1000), Result.fail(over([])));
    assert.deepStrictEqual(budgeted("x".repeat(1_000_000), 1000), Result.fail(over([])));
    assert.deepStrictEqual(budgeted(new RegExp("x".repeat(1_000_000)), 1000), Result.fail(over([])));
    assert.deepStrictEqual(budgeted({ ["k".repeat(1_000_000)]: 1 }, 1000), Result.fail(over(["k".repeat(1_000_000)])));
  });

  it("measures a string and a RegExp against the limit before it writes either", () => {
    const stringify = vi.spyOn(JSON, "stringify");
    try {
      const written = (v: unknown, limit: number): number => {
        const before = stringify.mock.calls.length;
        budgeted(v, limit);
        return stringify.mock.calls.length - before;
      };
      // `s"abcdefgh"` is 11 code units; `R"/abcdefgh/g"` is 14, and its least is 12.
      assert.strictEqual(written("abcdefgh", 10), 0);
      assert.strictEqual(written("abcdefgh", 11), 1);
      assert.strictEqual(written(/abcdefgh/g, 11), 0);
      assert.strictEqual(written(/abcdefgh/g, 12), 1);
      assert.strictEqual(written(/abcdefgh/, 10), 0);
      assert.strictEqual(written(/abcdefgh/, 11), 1);
    } finally {
      stringify.mockRestore();
    }
  });

  it("refuses a value with no key as such, even when no room is left to count it", () => {
    assert.deepStrictEqual(
      budgeted(() => 1, 1),
      Result.fail(KeyRefusal.Unkeyable({ path: [], kind: "function", brand: "Function" })),
    );
    const symbol = Symbol("s");
    assert.deepStrictEqual(
      budgeted(symbol, 1),
      Result.fail(KeyRefusal.Unkeyable({ path: [], kind: "symbol", brand: "Symbol" })),
    );
  });

  it("names where the walk was when it counted the last entry in, and where a key was counted", () => {
    const record = { abcde: 1 };
    // `{"abcde":d1;}` is 13 code units; the walk has counted 11 of them (the braces, `abcde` and one, `d1;`).
    assert.deepStrictEqual(budgeted(record, 10, [7]), Result.fail(over([7, "abcde"])));
    assert.deepStrictEqual(budgeted(record, 12, [7]), Result.fail(over([7])));
    assert.deepStrictEqual(budgeted(record, 13, [7]), Result.succeed('{"abcde":d1;}'));
  });

  it("refuses a sub-object shared at each of 20 levels after at most twice `limit` reads", () => {
    const reads = { count: 0 };
    let level: unknown = 1;
    for (let depth = 0; depth < 20; depth++) {
      const below = level;
      const read = {
        enumerable: true,
        get: () => {
          reads.count++;
          return below;
        },
      };
      level = Object.defineProperties({}, { a: read, b: read });
    }
    const got = budgeted(level, QUESTION_KEY_BOUND);
    assert.isTrue(Result.isFailure(got) && got.failure._tag === "Over");
    assert.isAbove(reads.count, 0);
    assert.isAtMost(reads.count, 2 * QUESTION_KEY_BOUND);
  });

  it("refuses a throwing getter and a throwing trap as Unreadable, as unbudgeted", () => {
    const getter = {
      get a(): number {
        throw new Error("boom");
      },
    };
    const trap = new Proxy(
      {},
      {
        ownKeys: () => {
          throw new Error("no keys");
        },
      },
    );
    for (const hostileValue of [getter, trap]) {
      const full = canonicalKey(hostileValue);
      assert.isTrue(Result.isFailure(full) && full.failure._tag === "Unreadable");
      assert.deepStrictEqual(budgeted(hostileValue, 1000), full);
    }
    assert.deepStrictEqual(budgeted(getter, 1000), Result.fail(KeyRefusal.Unreadable({ path: ["a"], message: "boom" })));
  });
});

describe("a port request key walks under a budget", () => {
  const KEYED = "the request was keyed in full: no budget refused it";
  const REREAD = "a size was read more than once";
  const OVERREAD = "the refusal read more than its bound";
  const alice = makeSubject({ id: "alice", roles: [], permissions: [], attributes: {} });
  const ask = (params: unknown) => customPredicatePort.key(["p", alice, undefined, params]);
  const outcome = (key: Result.Result<string, KeyRefusal>): string => (Result.isSuccess(key) ? "keyed" : key.failure._tag);
  const limitOf = (key: Result.Result<string, KeyRefusal>): unknown =>
    Result.isFailure(key) ? Reflect.get(key.failure, "limit") : undefined;
  const textOf = (key: Result.Result<string, KeyRefusal>): string =>
    Result.isSuccess(key) ? key.success : assert.fail(`refused: ${key.failure._tag}`);

  it(
    "a request holding a million-element array is refused after reading at most the bound of its elements",
    () => {
      const reads = { indexes: 0 };
      const counted = new Proxy(Array.from({ length: 1_000_000 }, () => 1), {
        get: (target, key, receiver) => {
          if (typeof key === "string" && /^\d+$/.test(key)) reads.indexes++;
          return Reflect.get(target, key, receiver);
        },
      });
      const got = ask(counted);
      assert.strictEqual(outcome(got), "TooLarge", KEYED);
      assert.strictEqual(limitOf(got), PORT_KEY_BOUND);
      assert.isAtMost(reads.indexes, PORT_KEY_BOUND, OVERREAD);
    },
    60_000,
  );

  it(
    "a request holding a Set of 100,000 members is refused after reading at most the bound of its members",
    () => {
      const { set, counts } = lyingSet(100_000, 100_000);
      const got = ask(set);
      assert.strictEqual(outcome(got), "TooLarge", KEYED);
      assert.strictEqual(limitOf(got), PORT_KEY_BOUND);
      assert.isAtMost(counts.nexts, PORT_KEY_BOUND, OVERREAD);
    },
    60_000,
  );

  it(
    "a request holding a Map of 100,000 entries is refused after reading at most the bound of its entries",
    () => {
      const { map, counts } = lyingMap(100_000, 100_000);
      const got = ask(map);
      assert.strictEqual(outcome(got), "TooLarge", KEYED);
      assert.strictEqual(limitOf(got), PORT_KEY_BOUND);
      assert.isAtMost(counts.nexts, PORT_KEY_BOUND, OVERREAD);
    },
    60_000,
  );

  it(
    "a request holding a Set that claims 100,000 members and yields ten times the bound is refused after reading at most the bound of its members",
    () => {
      const { set, counts } = lyingSet(100_000, 10 * PORT_KEY_BOUND);
      const got = ask(set);
      assert.strictEqual(outcome(got), "TooLarge", KEYED);
      assert.isAtMost(counts.nexts, PORT_KEY_BOUND, OVERREAD);
    },
    60_000,
  );

  it(
    "a request holding a Map that claims 100,000 entries and yields ten times the bound is refused after reading at most the bound of its entries",
    () => {
      const { map, counts } = lyingMap(100_000, 10 * PORT_KEY_BOUND);
      const got = ask(map);
      assert.strictEqual(outcome(got), "TooLarge", KEYED);
      assert.isAtMost(counts.nexts, PORT_KEY_BOUND, OVERREAD);
    },
    60_000,
  );

  it(
    "a request holding a Set of 300,000 members is refused without iterating one",
    () => {
      const { set, counts } = lyingSet(300_000, 300_000);
      const got = ask(set);
      assert.strictEqual(outcome(got), "TooLarge", KEYED);
      assert.strictEqual(limitOf(got), PORT_KEY_BOUND);
      assert.strictEqual(counts.iterated, 0, OVERREAD);
    },
    60_000,
  );

  it(
    "a request holding a Map of 150,000 entries is refused without iterating one",
    () => {
      const { map, counts } = lyingMap(150_000, 150_000);
      const got = ask(map);
      assert.strictEqual(outcome(got), "TooLarge", KEYED);
      assert.strictEqual(limitOf(got), PORT_KEY_BOUND);
      assert.strictEqual(counts.iterated, 0, OVERREAD);
    },
    60_000,
  );

  it(
    "a request holding objects nested 100,000 deep is refused",
    () => {
      let nested: unknown = 1;
      for (let depth = 0; depth < 100_000; depth++) nested = { a: nested };
      const got = ask(nested);
      assert.strictEqual(outcome(got), "TooLarge", KEYED);
      assert.strictEqual(limitOf(got), PORT_KEY_BOUND);
    },
    60_000,
  );

  it(
    "a request holding arrays nested 300,000 deep is refused",
    () => {
      let nested: unknown = 1;
      for (let depth = 0; depth < 300_000; depth++) nested = [nested];
      const got = ask(nested);
      assert.strictEqual(outcome(got), "TooLarge", KEYED);
      assert.strictEqual(limitOf(got), PORT_KEY_BOUND);
    },
    60_000,
  );

  it(
    "a request reads each array length once",
    () => {
      const { array, reads } = lengthReads([1, 2, 3]);
      const text = textOf(ask(array));
      assert.strictEqual(reads.count, 1, REREAD);
      assert.strictEqual(text, textOf(ask([1, 2, 3])));
    },
    60_000,
  );

  it(
    "a request holding a chain of objects that each claim 30,000 keys is refused after entering at most the bound of levels",
    () => {
      const { root, entered } = objectClaimChain(40, 30_000);
      const got = ask(root);
      // The bound holds whether the walk's slot tally refuses past the limit or past twice it.
      assert.isAtMost(entered.count, Math.ceil((2 * PORT_KEY_BOUND) / 30_000) + 2, OVERREAD);
      assert.strictEqual(outcome(got), "TooLarge", KEYED);
    },
    60_000,
  );

  it(
    "a request holding a chain of Sets that each yield 30,000 members is refused after entering at most the bound of levels",
    () => {
      const { root, entered } = setClaimChain(40, 30_000);
      const got = ask(root);
      // The bound holds whether the walk's slot tally refuses past the limit or past twice it.
      assert.isAtMost(entered.count, Math.ceil((2 * PORT_KEY_BOUND) / 30_000) + 2, OVERREAD);
      assert.strictEqual(outcome(got), "TooLarge", KEYED);
    },
    60_000,
  );
});

describe("a port request key keeps the text canonicalKey gives within the bound", () => {
  const alice = makeSubject({ id: "alice", roles: [], permissions: [], attributes: {} });
  const ask = (params: unknown) => customPredicatePort.key(["p", alice, undefined, params]);
  const tupleKey = (params: unknown) =>
    canonicalKey([
      alice.id,
      "p",
      params,
      undefined,
      { roles: alice.roles, permissions: alice.permissions, attributes: alice.attributes },
    ]);

  it("a custom request keys as canonicalKey keys its tuple, for every value the law draws", () => {
    FastCheck.assert(
      FastCheck.property(value, (v) => {
        assert.deepStrictEqual(ask(v), tupleKey(v));
      }),
      { numRuns: 500 },
    );
  });

  it("an empty array, Set, Map and object key as canonicalKey keys them", () => {
    const empties: ReadonlyArray<readonly [unknown, string]> = [
      [[], "[]"],
      [new Set(), "S{}"],
      [new Map(), "M{}"],
      [{}, "{}"],
      [claimedLength(0), "[]"],
    ];
    for (const [empty, token] of empties) {
      assert.deepStrictEqual(ask(empty), tupleKey(empty));
      assert.deepStrictEqual(
        ask(empty),
        Result.succeed(`[s"alice",s"p",${token},u,{"attributes":{},"permissions":S{},"roles":S{}}]`),
      );
    }
  });
});

describe("a bigint is refused with the refusal its decimal text gives", () => {
  const textOf = (key: Result.Result<string, KeyRefusal>): string =>
    Result.isSuccess(key) ? key.success : assert.fail(`refused: ${key.failure._tag}`);
  /** What the walk answers for `n` at the root: its token when that fits `limit`, else the overflow at the root. */
  const atRoot = (n: bigint, limit: number) => {
    const token = `b${String(n)};`;
    return token.length <= limit ? Result.succeed(token) : Result.fail(over([]));
  };
  /** The same for `[n]`: the array is two code units and one slot, and the bigint sits at index 0. */
  const inArray = (n: bigint, limit: number) => {
    const token = `b${String(n)};`;
    if (3 > limit) return Result.fail(over([]));
    return 2 + token.length <= limit ? Result.succeed(`[${token}]`) : Result.fail(over([0]));
  };
  /** Bigints on both sides of every power of ten and of two, the two bases the bound and the text are written in. */
  const edges = (): ReadonlyArray<bigint> => {
    const found = new Set<bigint>([0n]);
    for (let k = 0; k <= 40; k++) {
      for (const base of [10n ** BigInt(k), 2n ** BigInt(k)]) {
        for (const near of [base - 1n, base, base + 1n]) {
          found.add(near);
          found.add(-near);
        }
      }
    }
    return [...found];
  };

  it("gives at every limit, for every bigint near a power of ten or two, what its written text would give", () => {
    for (const n of edges()) {
      for (let limit = 0; limit <= 50; limit++) {
        assert.deepStrictEqual(budgeted(n, limit), atRoot(n, limit), `${n} at ${limit}`);
        assert.deepStrictEqual(budgeted([n], limit), inArray(n, limit), `[${n}] at ${limit}`);
      }
    }
  });

  describe("a bigint of 2^28 bits, whose text takes seconds to write, is refused without writing it", () => {
    // Nothing here is timed: a walk that wrote this text first would answer the same, after about 25 s, and the
    // runner's own timeout is what fails it, the way the child-process rows' deadline does for the largest bigint.
    const huge = 1n << (2n ** 28n - 1n);
    const hugeNegative = -huge;

    it.each([
      ["a request", huge],
      ["a negative bigint", hugeNegative],
    ])("%s at the root is refused at the root", (_name, n) => {
      assert.deepStrictEqual(requestKey(n), Result.fail(KeyRefusal.TooLarge({ path: [], limit: PORT_KEY_BOUND })));
    });

    it("a bigint after other values is refused at its own index", () => {
      assert.deepStrictEqual(
        requestKey(["alice", { n: huge }]),
        Result.fail(KeyRefusal.TooLarge({ path: [1, "n"], limit: PORT_KEY_BOUND })),
      );
    });

    it("a bigint is refused at any limit, the limit's overflow and not a throw", () => {
      for (const limit of [1, 100, 2 ** 20]) assert.deepStrictEqual(budgeted(huge, limit), Result.fail(over([])));
    });
  });

  describe("at the bound a request has", () => {
    // The room a bigint at the root has: its token is `b`, its digits with any sign, and `;`.
    const ROOM = PORT_KEY_BOUND - 2;
    const tooLarge = Result.fail(KeyRefusal.TooLarge({ path: [], limit: PORT_KEY_BOUND }));

    it("a bigint whose written token is exactly the bound is keyed, as canonicalKey keys it", () => {
      const fits = 10n ** BigInt(ROOM) - 1n;
      assert.deepStrictEqual(requestKey(fits), canonicalKey(fits));
      assert.strictEqual(textOf(requestKey(fits)).length, PORT_KEY_BOUND);
    });

    it("the next bigint, one digit longer, is refused", () => {
      assert.deepStrictEqual(requestKey(10n ** BigInt(ROOM)), tooLarge);
    });

    it("a negative bigint counts its sign: its token is exactly the bound, or one over", () => {
      const fits = -(10n ** BigInt(ROOM - 1) - 1n);
      assert.deepStrictEqual(requestKey(fits), canonicalKey(fits));
      assert.strictEqual(textOf(requestKey(fits)).length, PORT_KEY_BOUND);
      assert.deepStrictEqual(requestKey(-(10n ** BigInt(ROOM - 1))), tooLarge);
    });

    it("a bigint inside an array has two code units less room, and is refused at its index", () => {
      const fits = 10n ** BigInt(ROOM - 2) - 1n;
      assert.strictEqual(textOf(requestKey([fits])).length, PORT_KEY_BOUND);
      assert.deepStrictEqual(
        requestKey([10n ** BigInt(ROOM - 2)]),
        Result.fail(KeyRefusal.TooLarge({ path: [0], limit: PORT_KEY_BOUND })),
      );
    });
  });
});

describe("decimalLongerThan", () => {
  /** The smallest power of two the bound refuses at `limit`: at least 10^limit, and one more doubling for rounding. */
  const power = (limit: number): bigint => 2n ** BigInt(Math.ceil(limit * Math.log2(10)) + 1);

  it.each([1, 2, 3, 10, 100, 1000, 262_144])("at limit %i it refuses its power of two, a negative one past it, and nothing under either", (limit) => {
    assert.isTrue(decimalLongerThan(power(limit), limit));
    assert.isTrue(decimalLongerThan(-(power(limit) + 1n), limit));
    assert.isFalse(decimalLongerThan(power(limit) - 1n, limit));
    // A negative power of two is where an arithmetic shift leaves -1, as it does for every smaller magnitude, so it proves nothing.
    assert.isFalse(decimalLongerThan(-power(limit), limit));
  });

  it("never refuses a bigint whose text fits, at any limit", () => {
    for (let limit = 1; limit <= 300; limit++) {
      // `limit` digits, and a negative one with `limit - 1` digits and its sign.
      assert.isFalse(decimalLongerThan(10n ** BigInt(limit) - 1n, limit), `${limit} digits`);
      assert.isFalse(decimalLongerThan(-(10n ** BigInt(limit - 1) - 1n), limit), `${limit - 1} digits and a sign`);
    }
  });

  it("refuses every bigint at a limit under one, which holds no text", () => {
    assert.isTrue(decimalLongerThan(0n, 0));
    assert.isTrue(decimalLongerThan(5n, -3));
    assert.isFalse(decimalLongerThan(0n, 1));
  });

  it("proves nothing at a limit that is not a size", () => {
    assert.isFalse(decimalLongerThan(10n ** 400n, Number.NaN));
    assert.isFalse(decimalLongerThan(10n ** 400n, Number.POSITIVE_INFINITY));
    assert.isFalse(decimalLongerThan(10n ** 400n, 2 ** 60));
    assert.isTrue(decimalLongerThan(10n ** 400n, 399));
  });
});

describe("the budgeted walk at its edges", () => {
  const tagOf = (key: Result.Result<string, KeyRefusal>): string => (Result.isSuccess(key) ? "keyed" : key.failure._tag);
  const pathOf = (key: Result.Result<string, KeyRefusal>): WirePath =>
    Result.isFailure(key) ? key.failure.path : assert.fail("the request was keyed");
  const textOf = (key: Result.Result<string, KeyRefusal>): string =>
    Result.isSuccess(key) ? key.success : assert.fail(`refused: ${key.failure._tag}`);
  const customRequest = (subject: AuthSubject) => customPredicatePort.key(["p", subject, undefined, { x: 1 }]);

  /** `levels` arrays nested through index 0, each of 20 slots but the deepest, which has `last`. */
  const chain = (levels: number, last: number): Array<unknown> => {
    let level: Array<unknown> = Array.from<unknown>({ length: last });
    for (let depth = 1; depth < levels; depth++) {
      const above = Array.from<unknown>({ length: 20 });
      above[0] = level;
      level = above;
    }
    return level;
  };
  // The tally refuses past the limit itself, not past twice it, so its threshold is the limit of 100.
  const THRESHOLD = 100;

  it("an endless Set is refused at the request root after the bound less one member reads", () => {
    const { set, counts } = lyingSet(0, Infinity);
    const got = requestKey(set);
    assert.strictEqual(tagOf(got), "TooLarge");
    assert.deepStrictEqual(pathOf(got), []);
    assert.strictEqual(counts.nexts, PORT_KEY_BOUND - 1);
    assert.strictEqual(counts.iterated, 1);
    assert.strictEqual(counts.returns, 0);
  });

  it("an endless Map is refused at the request root after half the bound entry reads", () => {
    const { map, counts } = lyingMap(0, Infinity);
    const got = requestKey(map);
    assert.strictEqual(tagOf(got), "TooLarge");
    assert.deepStrictEqual(pathOf(got), []);
    assert.strictEqual(counts.nexts, Math.floor((PORT_KEY_BOUND - 2) / 2) + 1);
    assert.strictEqual(counts.iterated, 1);
    assert.strictEqual(counts.returns, 0);
  });

  it("the walk refuses one child slot past its threshold and not at it", () => {
    const refusedAt = (value: unknown): WirePath => {
      const got = walkKey(value, [], { limit: 100, overflow: over });
      return Result.isFailure(got) && got.failure._tag === "Over" ? got.failure.path : assert.fail("not refused as over");
    };
    const deepest = Array<number>(THRESHOLD / 20 - 1).fill(0);
    // At the threshold the tally holds; the text is what refuses, later in the walk.
    assert.deepStrictEqual(refusedAt(chain(THRESHOLD / 20, 20)), [14]);
    // One slot more and the tally refuses at the array that passed it.
    assert.deepStrictEqual(refusedAt(chain(THRESHOLD / 20, 21)), deepest);
  });

  it("a length that coerces to NaN leaves the slot tally counting", () => {
    const got = walkKey([claimedLength(Number.NaN), chain(THRESHOLD / 20, 21)], [], { limit: 100, overflow: over });
    assert.deepStrictEqual(Result.isFailure(got) ? got.failure : undefined, over([1, 0, 0, 0, 0]));
  });

  it("a string of the bound less three code units is keyed and one more is refused at the request root", () => {
    const keyed = requestKey("x".repeat(PORT_KEY_BOUND - 3));
    assert.strictEqual(textOf(keyed).length, PORT_KEY_BOUND);
    const refused = requestKey("x".repeat(PORT_KEY_BOUND - 2));
    assert.strictEqual(tagOf(refused), "TooLarge");
    assert.deepStrictEqual(pathOf(refused), []);
  });

  it("a key name is counted as it is written, so one that escapes past the bound is refused at that key", () => {
    // `JSON.stringify` writes each U+0000 as six code units, so this name alone writes 300,002.
    const name = "\u0000".repeat(50_000);
    const got = requestKey({ [name]: "x" });
    assert.strictEqual(tagOf(got), "TooLarge");
    assert.deepStrictEqual(pathOf(got), [name]);
  });

  it("a key is spent at its own length before its name is written, so one too long to write is refused at that key", () => {
    // Its written name would pass the engine's longest string; its own length alone passes the bound.
    const name = "\u0000".repeat(90_000_000);
    const got = requestKey({ [name]: 1 });
    assert.strictEqual(tagOf(got), "TooLarge");
    const path = pathOf(got);
    // Compared by identity, so a failure does not print a 90,000,000 code unit diff.
    assert.strictEqual(path.length, 1);
    assert.isTrue(path[0] === name, "refused at the key");
  });

  it("the bound counts UTF-16 code units, so an astral character counts two", () => {
    const astral = (count: number) => requestKey("\u{1F600}".repeat(count));
    const fits = (PORT_KEY_BOUND - 4) / 2;
    assert.strictEqual(tagOf(astral(fits)), "keyed");
    assert.strictEqual(tagOf(astral(fits + 1)), "TooLarge");
  });

  it(
    "arrays nested 100,000 deep are keyed with the text canonicalKey gives",
    () => {
      let nested: unknown = 1;
      for (let depth = 0; depth < 100_000; depth++) nested = [nested];
      const got = requestKey(nested);
      assert.isTrue(Result.isSuccess(got));
      assert.deepStrictEqual(got, canonicalKey(nested));
    },
    60_000,
  );

  it("a length is taken as an array's own would be: a fraction is cut, and one at or under zero is empty", () => {
    const claiming = (length: number) =>
      new Proxy<Array<unknown>>(["a", "b", "c"], {
        get: (target, key, receiver) => (key === "length" ? length : Reflect.get(target, key, receiver)),
      });
    assert.deepStrictEqual(canonicalKey(claiming(2.5)), Result.succeed('[s"a",s"b"]'));
    assert.deepStrictEqual(requestKey(claiming(2.5)), Result.succeed('[s"a",s"b"]'));
    assert.deepStrictEqual(requestKey(claiming(1e-9)), Result.succeed("[]"));
    assert.deepStrictEqual(requestKey(claiming(-1)), Result.succeed("[]"));
  });

  it("a length that is a bigint is unreadable, as ToLength refuses it, rather than keyed as a number", () => {
    const claiming = (length: unknown) =>
      new Proxy<Array<unknown>>([], {
        get: (target, key, receiver) => (key === "length" ? length : Reflect.get(target, key, receiver)),
      });
    assert.strictEqual(tagOf(requestKey(claiming(5n))), "Unreadable");
    assert.strictEqual(tagOf(canonicalKey(claiming(5n))), "Unreadable");
    assert.strictEqual(tagOf(requestKey(claiming({ [Symbol.toPrimitive]: () => 3n }))), "Unreadable");
    // What the bigint length would have claimed to equal.
    assert.deepStrictEqual(requestKey(Array.from({ length: 5 })), Result.succeed("[u,u,u,u,u]"));
  });

  it("a length is read once through requestKey, a budgeted walk and canonicalKey", () => {
    const requested = lengthReads([1, 2, 3]);
    assert.isTrue(Result.isSuccess(requestKey(requested.array)));
    const walked = lengthReads([1, 2, 3]);
    assert.isTrue(Result.isSuccess(walkKey(walked.array, [], { limit: 1000, overflow: over })));
    const plain = lengthReads([1, 2, 3]);
    assert.isTrue(Result.isSuccess(canonicalKey(plain.array)));
    assert.deepStrictEqual([requested.reads.count, walked.reads.count, plain.reads.count], [1, 1, 1]);
  });

  it("a getter, an index, a size and an iterator are each read once", () => {
    const getter = { reads: 0 };
    const object = {
      get x(): number {
        getter.reads++;
        return 1;
      },
    };
    assert.isTrue(Result.isSuccess(requestKey(object)));
    assert.strictEqual(getter.reads, 1);

    const indexes = new Map<string, number>();
    const proxied = new Proxy([1, 2, 3], {
      get: (target, key, receiver) => {
        if (typeof key === "string" && /^\d+$/.test(key)) indexes.set(key, (indexes.get(key) ?? 0) + 1);
        return Reflect.get(target, key, receiver);
      },
    });
    assert.isTrue(Result.isSuccess(requestKey(proxied)));
    assert.deepStrictEqual([...indexes], [
      ["0", 1],
      ["1", 1],
      ["2", 1],
    ]);

    const { set, counts } = lyingSet(3, 3);
    assert.isTrue(Result.isSuccess(requestKey(set)));
    assert.deepStrictEqual(counts, { sizes: 1, iterated: 1, nexts: 3, returns: 0 });
  });

  it("a Map's entries are read by index, so no entry's own iterator runs", () => {
    const calls = { count: 0 };
    const entry = [1, 2];
    Object.defineProperty(entry, Symbol.iterator, {
      value: () => {
        calls.count++;
        return [1, 2].values();
      },
    });
    const map = new Map<number, number>();
    Object.defineProperty(map, "size", { value: 1 });
    Object.defineProperty(map, Symbol.iterator, { value: () => [entry].values() });
    assert.deepStrictEqual(requestKey(map), Result.succeed("M{d1;=d2;}"));
    assert.strictEqual(calls.count, 0);
    // An entry that is not an array has no key and value to read, so it is refused rather than keyed as `u=u`.
    const notEntries = new Map<number, number>();
    Object.defineProperty(notEntries, Symbol.iterator, { value: () => [1].values() });
    assert.deepStrictEqual(
      requestKey([notEntries]),
      Result.fail(KeyRefusal.Unreadable({ path: [0], message: "a Map entry is not an array" })),
    );
  });

  it("a Set or Map keys alike whatever order its members were inserted in", () => {
    assert.deepStrictEqual(requestKey(new Set([3, 1, 2])), requestKey(new Set([1, 2, 3])));
    assert.deepStrictEqual(
      requestKey(
        new Map([
          [2, "b"],
          [1, "a"],
        ]),
      ),
      requestKey(
        new Map([
          [1, "a"],
          [2, "b"],
        ]),
      ),
    );
  });

  it("a Set whose size disagrees with the members its iterator yields is refused, as Equal compares size first", () => {
    const honest = requestKey(new Set([0, 1, 2]));
    assert.isTrue(Result.isSuccess(honest));
    const refused = Result.fail(KeyRefusal.Unkeyable({ path: [], kind: "instance", brand: "Set" }));
    assert.deepStrictEqual(requestKey(lyingSet(0, 3).set), refused);
    assert.deepStrictEqual(requestKey(lyingSet(5, 3).set), refused);
  });

  it("a Map whose size disagrees with the entries its iterator yields is refused, as Equal compares size first", () => {
    const honest = requestKey(new Map([[0, 0], [1, 1], [2, 2]]));
    assert.isTrue(Result.isSuccess(honest));
    const refused = Result.fail(KeyRefusal.Unkeyable({ path: [], kind: "instance", brand: "Map" }));
    assert.deepStrictEqual(requestKey(lyingMap(0, 3).map), refused);
    assert.deepStrictEqual(requestKey(lyingMap(5, 3).map), refused);
  });

  it("a Set or Map whose size disagrees with its members is refused at its place, through every entry", () => {
    const set = lyingSet(5, 3);
    const map = lyingMap(5, 3);
    assert.deepStrictEqual(
      requestKey({ held: [set.set] }),
      Result.fail(KeyRefusal.Unkeyable({ path: ["held", 0], kind: "instance", brand: "Set" })),
    );
    assert.deepStrictEqual(
      requestKey([map.map]),
      Result.fail(KeyRefusal.Unkeyable({ path: [0], kind: "instance", brand: "Map" })),
    );
    // Its size is read once and its members once, and the iterator runs to its end, so nothing is abandoned half read.
    assert.deepStrictEqual(set.counts, { sizes: 1, iterated: 1, nexts: 3, returns: 0 });
    assert.deepStrictEqual(map.counts, { sizes: 1, iterated: 1, nexts: 3, returns: 0 });
    assert.strictEqual(tagOf(canonicalKey(lyingSet(0, 3).set)), "Unkeyable");
    assert.strictEqual(tagOf(canonicalKey(lyingMap(0, 3).map)), "Unkeyable");
  });

  it("a Set or Map whose size is the number of its members keys as a real one does", () => {
    assert.deepStrictEqual(requestKey(lyingSet(3, 3).set), requestKey(new Set([0, 1, 2])));
    assert.deepStrictEqual(requestKey(lyingMap(3, 3).map), requestKey(new Map([[0, 0], [1, 1], [2, 2]])));
    assert.deepStrictEqual(requestKey(new Set([0, 1, 2])), Result.succeed("S{d0;,d1;,d2;}"));
    assert.deepStrictEqual(requestKey(new Map([[0, 0], [1, 1], [2, 2]])), Result.succeed("M{d0;=d0;,d1;=d1;,d2;=d2;}"));
  });

  it("a Set that reports the bound in members is refused by its size without iterating", () => {
    const { set, counts } = lyingSet(PORT_KEY_BOUND, PORT_KEY_BOUND);
    assert.strictEqual(tagOf(requestKey(set)), "TooLarge");
    assert.strictEqual(counts.iterated, 0);
  });

  it("an object whose key listing claims 2^32 - 1 keys is unreadable, not thrown", () => {
    const keys: ArrayLike<string> = { length: 2 ** 32 - 1 };
    const claimed = new Proxy<object>({}, { ownKeys: () => keys });
    assert.doesNotThrow(() => requestKey(claimed));
    assert.strictEqual(tagOf(requestKey(claimed)), "Unreadable");
  });

  it("an object's own keys are listed once, so its symbol check and its key read one answer", () => {
    const symbol = Symbol("s");
    /** A proxy over `{ a: 1, [symbol]: 2 }` whose `ownKeys` answers `first` on its first call and `later` after. */
    const listing = (first: Array<string | symbol>, later: Array<string | symbol>) => {
      const calls = { count: 0 };
      const value = new Proxy<object>({ a: 1, [symbol]: 2 }, { ownKeys: () => (calls.count++ === 0 ? first : later) });
      return { value, calls };
    };
    const hidden = listing(["a"], ["a", symbol]);
    assert.deepStrictEqual(requestKey(hidden.value), Result.succeed('{"a":d1;}'));
    assert.strictEqual(hidden.calls.count, 1);
    // The named residual: `Equal` lists again and sees the symbol, so it does not grant the equality this text
    // shares with a plain `{ a: 1 }`. No key can agree with a listing that changes between calls.
    // A second listing that holds only the symbol would key the object as `{}`.
    const swapped = listing(["a"], [symbol]);
    assert.deepStrictEqual(requestKey(swapped.value), Result.succeed('{"a":d1;}'));
    assert.strictEqual(swapped.calls.count, 1);
  });

  it("a Date whose time is not a number is refused, so it cannot forge the tokens after it", () => {
    const forged = new Date(0);
    Object.defineProperty(forged, "getTime", { value: () => "1;,d2" });
    assert.deepStrictEqual(
      requestKey([forged]),
      Result.fail(KeyRefusal.Unkeyable({ path: [0], kind: "instance", brand: "Date" })),
    );
    assert.deepStrictEqual(requestKey([new Date(1), 2]), Result.succeed("[D1;,d2;]"));
    assert.deepStrictEqual(requestKey(new Date(Number.NaN)), Result.succeed("DNaN;"));
  });

  it("a Date keys only when its own getTime and toISOString agree with its time, as Equal reads both", () => {
    const refused = Result.fail(KeyRefusal.Unkeyable({ path: [], kind: "instance", brand: "Date" }));
    const lyingTime = new Date(0);
    Object.defineProperty(lyingTime, "getTime", { value: () => 5 });
    assert.deepStrictEqual(requestKey(lyingTime), refused);
    assert.deepStrictEqual(requestKey(new Date(5)), Result.succeed("D5;"));
    const lyingText = new Date(0);
    Object.defineProperty(lyingText, "toISOString", { value: () => new Date(5).toISOString() });
    assert.deepStrictEqual(requestKey(lyingText), refused);
    // A real Date, valid or invalid, keys by its time as before.
    assert.deepStrictEqual(requestKey(new Date(0)), Result.succeed("D0;"));
    assert.deepStrictEqual(requestKey(new Date(Number.NaN)), Result.succeed("DNaN;"));
  });

  it("the refusal sentence names where and the limit, never the value", () => {
    const root = requestKey("x".repeat(300_000));
    assert.strictEqual(
      Result.isFailure(root) ? describeKeyRefusal(root.failure) : "keyed",
      "the request: too large to key within 262144 code units",
    );
    const secret = "s3cr3t".repeat(50_000);
    const nested = customRequest(makeSubject({ id: "alice", attributes: { secret } }));
    const path = pathOf(nested);
    const sentence = Result.isFailure(nested) ? describeKeyRefusal(nested.failure) : "keyed";
    assert.strictEqual(sentence, `${path.join(".")}: too large to key within 262144 code units`);
    assert.strictEqual(path[0], 4);
    assert.include(path, "secret");
    assert.notInclude(sentence, "s3cr3t");
  });

  it("the shipped bounds are 262,144 for a port request and four times the question key's", () => {
    assert.strictEqual(PORT_KEY_BOUND, 262_144);
    assert.strictEqual(PORT_KEY_BOUND, 4 * QUESTION_KEY_BOUND);
  });

  it("the port bound is four times the question key's, so at least twice it", () => {
    // The rule the bound keeps whatever its multiple; the exact multiple is the row above's.
    assert.isAtLeast(PORT_KEY_BOUND, 2 * QUESTION_KEY_BOUND);
  });

  describe("a question just within its bound", () => {
    const policy = hasCustom("p", { x: 1 });
    /** The subject `fill` builds at the largest size whose question still keys, and that key's length. */
    const sized = (fill: (n: number) => AuthSubject) => {
      const keyed = (n: number) => questionKey(questionOf(fill(n), policy));
      let low = 0;
      let high = QUESTION_KEY_BOUND + 1;
      while (high - low > 1) {
        const mid = Math.floor((low + high) / 2);
        if (Result.isSuccess(keyed(mid))) low = mid;
        else high = mid;
      }
      return { subject: fill(low), length: textOf(keyed(low)).length };
    };

    it.each([
      ["a long subject id", (n: number) => makeSubject({ id: "a".repeat(n) })],
      ["a long subject attribute", (n: number) => makeSubject({ id: "alice", attributes: { big: "a".repeat(n) } })],
    ])("has its custom and attribute requests keyed within half the port bound through %s", (_name, fill) => {
      const { subject, length } = sized(fill);
      assert.isAtLeast(length, QUESTION_KEY_BOUND - 64);
      assert.isAtMost(length, QUESTION_KEY_BOUND);
      assert.isAtMost(textOf(customRequest(subject)).length, PORT_KEY_BOUND / 2);
      assert.isAtMost(textOf(attributeResolverPort.key([subject.id, "big"])).length, PORT_KEY_BOUND / 2);
    });
  });
});

describe("the budgeted walk refuses a container by its count, at the container", () => {
  it("an array whose slots would pass the limit is refused at the array, before any element is read", () => {
    assert.deepStrictEqual(budgeted(Array.from<unknown>({ length: 5 }), 6), Result.fail(over([])));
  });

  it("an object whose keys would pass the limit is refused at the object, before any value is read", () => {
    const keyed = Object.fromEntries(["a", "b", "c", "d", "e"].map((name) => [name, undefined]));
    assert.deepStrictEqual(budgeted(keyed, 6), Result.fail(over([])));
  });
});

describe("the budgeted walk and an array that claims a length", () => {
  /** An array claiming `length` elements whose first is a symbol, so a walk that goes on is refused at once. */
  const claimingWithSymbol = (length: number): Array<unknown> =>
    new Proxy<Array<unknown>>([], {
      get: (target, key, receiver) => {
        if (key === "length") return length;
        return key === "0" ? Symbol("first") : Reflect.get(target, key, receiver);
      },
    });

  it("refuses a length no array can have as unreadable with the engine's own words, at any limit", () => {
    const unreadable = Result.fail(KeyRefusal.Unreadable({ path: [], message: "Invalid array length" }));
    assert.deepStrictEqual(walkKey(claimingWithSymbol(2 ** 32), [], undefined), unreadable);
    assert.deepStrictEqual(walkKey(claimingWithSymbol(2 ** 32), [], { limit: 2 ** 40, overflow: over }), unreadable);
  });

  it("keys the longest length an array can have, as far as its elements go", () => {
    assert.deepStrictEqual(
      walkKey(claimingWithSymbol(2 ** 32 - 1), [], { limit: 2 ** 40, overflow: over }),
      Result.fail(KeyRefusal.Unkeyable({ path: [0], kind: "symbol", brand: "Symbol" })),
    );
  });
});

describe("the object frame's order of names", () => {
  it("byCodeUnit orders two names as less, greater and equal, in code-unit order", () => {
    assert.strictEqual(byCodeUnit('"a"', '"b"'), -1);
    assert.strictEqual(byCodeUnit('"b"', '"a"'), 1);
    assert.strictEqual(byCodeUnit('"a"', '"a"'), 0);
    // Code-unit order, not locale order: an upper-case letter sorts before every lower-case one.
    assert.strictEqual(byCodeUnit('"B"', '"a"'), -1);
  });

  it("an object whose keys are in reverse order keys them sorted", () => {
    assert.deepStrictEqual(requestKey({ c: 1, b: 2, a: 3 }), Result.succeed('{"a":d3;,"b":d2;,"c":d1;}'));
  });
});
