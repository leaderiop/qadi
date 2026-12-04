/**
 * A subject's wire form: grants as sorted arrays, a strict decode and the boundaries on either side.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Result from "effect/Result";
import { makeSubject, subjectEquivalence } from "../src/AuthSubject.ts";
import { decodeAuthSubject, encodeAuthSubject } from "../src/AuthSubjectWire.ts";
import { MAX_DECODE_DEPTH } from "../src/UntrustedDecode.ts";

const encoded = (subject: Parameters<typeof encodeAuthSubject>[0]) => {
  const result = encodeAuthSubject(subject);
  return Result.isSuccess(result) ? result.success : assert.fail("expected the subject to encode");
};

const decoded = (input: unknown) => {
  const result = decodeAuthSubject(input);
  return Result.isSuccess(result) ? result.success : assert.fail("expected the input to decode");
};

const refusal = (input: unknown) => {
  const result = decodeAuthSubject(input);
  return Result.isFailure(result) ? result.failure : assert.fail("expected the input to be refused");
};

const overTheWire = (value: unknown): unknown => JSON.parse(JSON.stringify(value));

describe("encodeAuthSubject", () => {
  it("writes roles and permissions sorted by code unit, whatever the Sets' insertion order", () => {
    const one = makeSubject({ id: "u1", roles: ["b", "a", "B"], permissions: ["z:read", "a:write", "a:read"] });
    const two = makeSubject({ id: "u1", roles: ["B", "a", "b"], permissions: ["a:read", "a:write", "z:read"] });
    const wire = encoded(one);
    assert.deepStrictEqual(wire.roles, ["B", "a", "b"]);
    assert.deepStrictEqual(wire.permissions, ["a:read", "a:write", "z:read"]);
    assert.strictEqual(JSON.stringify(wire), JSON.stringify(encoded(two)));
  });

  it("a subject with no roles, no permissions and no attributes encodes empty and decodes back", () => {
    const subject = makeSubject({ id: "u1" });
    const wire = encoded(subject);
    assert.deepStrictEqual(wire.roles, []);
    assert.deepStrictEqual(wire.permissions, []);
    assert.deepStrictEqual(wire.attributes, {});
    assert.isTrue(subjectEquivalence(decoded(overTheWire(wire)), subject));
  });

  it("attribute numbers survive the JSON round trip exactly, and -0 is written as 0", () => {
    const attributes = { max: Number.MAX_VALUE, tiny: 5e-324, big: 2 ** 53 + 2, neg: -0 };
    const subject = makeSubject({ id: "u1", attributes });
    const back = decoded(overTheWire(encoded(subject)));
    assert.strictEqual(back.attributes["max"], Number.MAX_VALUE);
    assert.strictEqual(back.attributes["tiny"], 5e-324);
    assert.strictEqual(back.attributes["big"], 2 ** 53 + 2);
    assert.isTrue(Object.is(back.attributes["neg"], 0));
  });

  it("an attribute with no JSON form is refused, never thrown", () => {
    const result = encodeAuthSubject(makeSubject({ id: "u1", attributes: { at: new Date(0) } }));
    assert.isTrue(Result.isFailure(result));
    assert.strictEqual(Result.isFailure(result) ? result.failure._tag : "", "Date");
  });
});

describe("decodeAuthSubject", () => {
  it("round trips a subject with roles, permissions and attributes", () => {
    const subject = makeSubject({
      id: "u1",
      roles: ["editor", "admin"],
      permissions: ["post:read", "post:write"],
      attributes: { team: "x", level: 3, tags: ["a", "b"], nested: { ok: true, none: null } },
    });
    const back = decoded(overTheWire(encoded(subject)));
    assert.isTrue(subjectEquivalence(back, subject));
    assert.strictEqual(back.id, subject.id);
  });

  it("refuses a permission with no colon as Malformed", () => {
    const wire = { id: "u1", roles: [], permissions: ["read"], attributes: {} };
    assert.strictEqual(refusal(wire)._tag, "Malformed");
  });

  it("refuses an undeclared key and a value that is not an object", () => {
    assert.strictEqual(refusal({ id: "u1", roles: [], permissions: [], attributes: {}, extra: 1 })._tag, "Malformed");
    for (const input of [null, 1, "u1", []]) assert.strictEqual(refusal(input)._tag, "Malformed");
  });

  it("keeps an own __proto__ attribute as data and leaves the prototype alone", () => {
    const wire: unknown = JSON.parse('{"id":"u1","roles":[],"permissions":[],"attributes":{"__proto__":{"admin":true}}}');
    const subject = decoded(wire);
    assert.strictEqual(Object.getPrototypeOf(subject.attributes), Object.prototype);
    assert.isUndefined(Reflect.get(subject.attributes, "admin"));
  });
});

describe("decodeAuthSubject depth boundary", () => {
  const withAttribute = (levels: number): unknown => {
    let leaf: Readonly<Record<string, unknown>> = {};
    for (let i = 0; i < levels; i++) leaf = { inner: leaf };
    return { id: "u1", roles: [], permissions: [], attributes: { leaf } };
  };

  it("a value at exactly MAX_DECODE_DEPTH is decoded on its merits, one deeper is TooDeep", () => {
    // `attributes` is at depth 1 and `leaf` at 2, so `levels` wrappers put the deepest object at 2 + levels.
    assert.isTrue(Result.isSuccess(decodeAuthSubject(withAttribute(MAX_DECODE_DEPTH - 2))));
    const past = refusal(withAttribute(MAX_DECODE_DEPTH - 1));
    assert.strictEqual(past._tag, "TooDeep");
    assert.strictEqual(Reflect.get(past, "maxDepth"), MAX_DECODE_DEPTH);
  });
});
