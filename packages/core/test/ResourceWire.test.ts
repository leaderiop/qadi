/**
 * A resource as canonical, bounded JSON: what it keeps, what it normalises and each reason it refuses.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Result from "effect/Result";
import * as FastCheck from "fast-check";
import { RESOURCE_WIRE_MAX_DEPTH, encodeResourceWire } from "../src/ResourceWire.ts";
import type { ResourceWireRefusal } from "../src/ResourceWire.ts";

const encoded = (resource: Readonly<Record<string, unknown>>) => {
  const result = encodeResourceWire(resource);
  return Result.isSuccess(result) ? result.success : assert.fail("expected the resource to encode");
};

const refused = (resource: Readonly<Record<string, unknown>>): ResourceWireRefusal => {
  const result = encodeResourceWire(resource);
  return Result.isFailure(result) ? result.failure : assert.fail("expected the resource to be refused");
};

/** One step into a value a test already knows is an object or an array. */
const into = (value: unknown, key: string | number): unknown =>
  typeof value === "object" && value !== null ? Reflect.get(value, key) : assert.fail("expected an object");

/** An empty object `levels` wrappers down, built without recursion. */
const nested = (levels: number): Readonly<Record<string, unknown>> => {
  let value: Readonly<Record<string, unknown>> = {};
  for (let i = 0; i < levels; i++) value = { inner: value };
  return value;
};

describe("encodeResourceWire keeps and normalises", () => {
  it("writes keys in code-unit order, omits an undefined property and writes -0 as 0", () => {
    const wire = encoded({ b: 1, a: undefined, c: -0 });
    assert.deepStrictEqual(Object.keys(wire), ["b", "c"]);
    assert.isTrue(Object.is(Reflect.get(wire, "c"), 0));
  });

  it("sorts nested keys too and keeps null, booleans, strings and arrays", () => {
    const wire = encoded({ z: { y: null, x: [true, "s", { b: 1, a: 2 }] }, m: "t" });
    assert.strictEqual(JSON.stringify(wire), '{"m":"t","z":{"x":[true,"s",{"a":2,"b":1}],"y":null}}');
  });

  it("writes -0 as 0 at any depth, and keeps large and tiny finite numbers", () => {
    const wire = encoded({ a: { b: [-0, { c: -0 }] }, big: Number.MAX_SAFE_INTEGER + 2, tiny: 5e-324, max: Number.MAX_VALUE });
    assert.strictEqual(JSON.stringify(wire), `{"a":{"b":[0,{"c":0}]},"big":${Number.MAX_SAFE_INTEGER + 2},"max":${Number.MAX_VALUE},"tiny":5e-324}`);
    assert.isTrue(Object.is(into(into(into(wire, "a"), "b"), 0), 0));
  });

  it("keeps an own __proto__ key as data and leaves the prototype alone", () => {
    const resource: Readonly<Record<string, unknown>> = JSON.parse('{"__proto__":{"x":1},"n":{"__proto__":{"y":2}}}');
    const wire = encoded(resource);
    assert.isTrue(Object.hasOwn(wire, "__proto__"));
    assert.strictEqual(Object.getPrototypeOf(wire), Object.prototype);
    assert.isUndefined(Reflect.get(wire, "x"));
    const inner = into(wire, "n");
    assert.isTrue(typeof inner === "object" && inner !== null && Object.hasOwn(inner, "__proto__"));
    assert.strictEqual(Object.getPrototypeOf(inner), Object.prototype);
  });

  it("encodes the same object reached twice, which is not a cycle", () => {
    const shared = { v: 1 };
    assert.strictEqual(JSON.stringify(encoded({ a: shared, b: shared })), '{"a":{"v":1},"b":{"v":1}}');
  });
});

describe("encodeResourceWire refuses with a typed reason", () => {
  it("a Date is refused where it sits", () => {
    assert.deepStrictEqual(refused({ at: new Date(0) }), { _tag: "Date", path: ["at"] });
  });

  it("a Map is an Instance with its brand, and so is a class instance", () => {
    const map = refused({ m: new Map() });
    assert.strictEqual(map._tag, "Instance");
    assert.strictEqual(Reflect.get(map, "brand"), "Map");
    assert.deepStrictEqual(Reflect.get(map, "path"), ["m"]);
    class Thing {
      readonly v = 1;
    }
    assert.strictEqual(refused({ t: new Thing() })._tag, "Instance");
  });

  it("a function, a symbol, a bigint and an undefined array element are Unrepresentable", () => {
    assert.deepStrictEqual(refused({ f: () => 1 }), { _tag: "Unrepresentable", path: ["f"], kind: "function" });
    assert.deepStrictEqual(refused({ s: Symbol("x") }), { _tag: "Unrepresentable", path: ["s"], kind: "symbol" });
    assert.deepStrictEqual(refused({ b: 1n }), { _tag: "Unrepresentable", path: ["b"], kind: "bigint" });
    assert.deepStrictEqual(refused({ xs: [1, undefined] }), {
      _tag: "Unrepresentable",
      path: ["xs", 1],
      kind: "undefined-element",
    });
  });

  it("NaN, Infinity and -Infinity are NonFinite", () => {
    for (const n of [Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY]) {
      assert.deepStrictEqual(refused({ a: { n } }), { _tag: "NonFinite", path: ["a", "n"] });
    }
  });

  it("a cycle is Circular, at the object that is its own ancestor", () => {
    const loop: Record<string, unknown> = { name: "x" };
    loop["self"] = loop;
    assert.deepStrictEqual(refused({ loop }), { _tag: "Circular", path: ["loop", "self"] });
  });

  it("a getter that throws is Unreadable, and so is a proxy whose keys throw", () => {
    const hostile = Object.defineProperty({}, "x", {
      enumerable: true,
      get: () => {
        throw new Error("boom");
      },
    });
    const getter = refused({ h: hostile });
    assert.strictEqual(getter._tag, "Unreadable");
    assert.deepStrictEqual(Reflect.get(getter, "path"), ["h", "x"]);
    const proxy = new Proxy(
      {},
      {
        ownKeys: () => {
          throw new Error("trap");
        },
      },
    );
    assert.strictEqual(refused({ p: proxy })._tag, "Unreadable");
  });
});

describe("encodeResourceWire depth boundary", () => {
  it("a resource nested exactly RESOURCE_WIRE_MAX_DEPTH deep encodes", () => {
    assert.isTrue(Result.isSuccess(encodeResourceWire(nested(RESOURCE_WIRE_MAX_DEPTH))));
  });

  it("one level deeper is TooDeep, with the path to the offending level", () => {
    const refusal = refused(nested(RESOURCE_WIRE_MAX_DEPTH + 1));
    assert.strictEqual(refusal._tag, "TooDeep");
    assert.strictEqual(Reflect.get(refusal, "maxDepth"), RESOURCE_WIRE_MAX_DEPTH);
    assert.deepStrictEqual(
      Reflect.get(refusal, "path"),
      Array.from({ length: RESOURCE_WIRE_MAX_DEPTH + 1 }, () => "inner"),
    );
  });
});

describe("encodeResourceWire size boundary", () => {
  it("an array claiming 2 ** 32 - 1 elements is TooLarge at once, not allocated", () => {
    const sparse = new Array<number>(2 ** 32 - 1);
    assert.deepStrictEqual(refused({ xs: sparse }), { _tag: "TooLarge", path: ["xs"], limit: 262144 });
  });

  it("a resource holding exactly the bound's worth of values encodes, one more is TooLarge", () => {
    // the root and the array are two nodes, so the array holds the bound minus two
    assert.isTrue(Result.isSuccess(encodeResourceWire({ xs: Array.from({ length: 262144 - 2 }, () => 1) })));
    const refusal = refused({ xs: Array.from({ length: 262144 - 1 }, () => 1) });
    assert.strictEqual(refusal._tag, "TooLarge");
    assert.deepStrictEqual(Reflect.get(refusal, "path"), ["xs", 262144 - 2]);
  });

  it("many small arrays are counted together, not one by one", () => {
    const rows = Array.from({ length: 300 }, () => Array.from({ length: 1000 }, () => 1));
    assert.strictEqual(refused({ rows })._tag, "TooLarge");
  });
});

describe("encodeResourceWire properties", () => {
  const jsonRecord = FastCheck.dictionary(FastCheck.string(), FastCheck.jsonValue());

  it("a missing key and a null key never encode to the same text", () => {
    FastCheck.assert(
      FastCheck.property(jsonRecord, FastCheck.string(), (resource, key) => {
        const missing = JSON.stringify(encoded({ ...resource, [key]: undefined }));
        const nulled = JSON.stringify(encoded({ ...resource, [key]: null }));
        assert.notStrictEqual(missing, nulled);
      }),
    );
  });

  it("a JSON-safe resource encodes to the same text as its own JSON round trip", () => {
    FastCheck.assert(
      FastCheck.property(jsonRecord, (resource) => {
        const direct = JSON.stringify(encoded(resource));
        const throughJson = JSON.stringify(encoded(JSON.parse(JSON.stringify(resource))));
        assert.strictEqual(direct, throughJson);
      }),
    );
  });
});
