/**
 * The subject key's schema: the text a branded key may take (ADR-QD-228, T-116-10).
 */
import { assert, describe, expect, it } from "@effect/vitest";
import * as CryptoError from "effect/crypto/CryptoError";
import * as Digest from "effect/crypto/Digest";
import * as Mac from "effect/crypto/Mac";
import * as SecureRandom from "effect/crypto/SecureRandom";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Result from "effect/Result";
import * as Schema from "effect/Schema";
import * as FastCheck from "fast-check";
import { anonymous } from "../src/AuthSubject.ts";
import type { AuthSubject } from "../src/AuthSubject.ts";
import { canonicalKey } from "../src/PortKey.ts";
import { SubjectKey, subjectKeyOf } from "../src/SubjectKey.ts";
import { subjectWith } from "./helpers.ts";

const cryptoLayer = Layer.mergeAll(
  Digest.layerWebCrypto,
  Mac.layerWebCrypto.pipe(Layer.provide(SecureRandom.layerWebCrypto)),
);
const hmacKey = (text: string) => Mac.key(Mac.hmacSha256, new TextEncoder().encode(text));

/** The unkeyed key and the key under `secret`, for one subject. */
const keysOf = (subject: AuthSubject, secret = "secret") =>
  Effect.gen(function* () {
    return [yield* subjectKeyOf(subject), yield* subjectKeyOf(subject, yield* hmacKey(secret))] as const;
  });

/** Runs a property whose body is an Effect over the web-crypto layers. */
const assertEffectProperty = <T>(
  arbitrary: FastCheck.Arbitrary<T>,
  body: (value: T) => Effect.Effect<void, unknown, Digest.Digest | Mac.Mac>,
) =>
  Effect.promise(() =>
    FastCheck.assert(
      FastCheck.asyncProperty(arbitrary, (value) =>
        Effect.runPromise(body(value).pipe(Effect.provide(cryptoLayer))),
      ),
      { numRuns: 60 },
    ),
  );

const roleArbitrary = FastCheck.stringMatching(/^[a-z]{1,6}$/);
const permissionArbitrary = FastCheck.tuple(
  FastCheck.stringMatching(/^[a-z]{1,5}$/),
  FastCheck.stringMatching(/^[a-z]{1,5}$/),
).map(([resource, action]) => `${resource}:${action}` as const);
const attributeEntries = FastCheck.uniqueArray(
  FastCheck.tuple(
    FastCheck.stringMatching(/^[a-z]{1,4}$/),
    FastCheck.oneof(
      FastCheck.string(),
      FastCheck.integer(),
      FastCheck.double({ noNaN: true }),
      FastCheck.boolean(),
      FastCheck.constant(null),
    ),
  ),
  { selector: ([name]) => name, maxLength: 5 },
);
const grants = FastCheck.record({
  roles: FastCheck.uniqueArray(roleArbitrary, { maxLength: 5 }),
  permissions: FastCheck.uniqueArray(permissionArbitrary, { maxLength: 5 }),
  entries: attributeEntries,
});
const shuffled = <T>(items: ReadonlyArray<T>) =>
  FastCheck.shuffledSubarray([...items], { minLength: items.length, maxLength: items.length });

const accepts = Schema.is(SubjectKey);
const decodes = Schema.decodeUnknownResult(SubjectKey);

describe("SubjectKey", () => {
  it("accepts an id, a `#` and a 43-character base64url digest", () => {
    expect(decodes(`u1#${"A".repeat(43)}`)._tag).toBe("Success");
    expect(decodes(`u1#${"a-_9Z".repeat(8)}abc`)._tag).toBe("Success");
  });

  it("accepts an id that itself contains a `#`", () => {
    expect(decodes(`team#u1#${"A".repeat(43)}`)._tag).toBe("Success");
  });

  it("refuses a 42-character or a 44-character digest", () => {
    expect(decodes(`u1#${"A".repeat(42)}`)._tag).toBe("Failure");
    expect(decodes(`u1#${"A".repeat(44)}`)._tag).toBe("Failure");
  });

  it("refuses a padding character and text with no `#`", () => {
    expect(decodes(`u1#${"A".repeat(42)}=`)._tag).toBe("Failure");
    expect(decodes("A".repeat(43))._tag).toBe("Failure");
    expect(decodes("")._tag).toBe("Failure");
  });

  it("refuses a non-string", () => {
    expect(decodes(42)._tag).toBe("Failure");
    expect(accepts(undefined)).toBe(false);
  });
});

describe("subjectKeyOf", () => {
  const subject = subjectWith({
    id: "u1",
    roles: ["editor", "admin"],
    permissions: ["doc:read"],
    attributes: { team: "blue" },
  });

  it.effect("makes a branded key, `${id}#` and a 43-character digest, unkeyed and keyed", () =>
    Effect.gen(function* () {
      const unkeyed = yield* subjectKeyOf(subject);
      const keyed = yield* subjectKeyOf(subject, yield* hmacKey("secret"));
      for (const key of [unkeyed, keyed]) {
        expect(decodes(key)._tag).toBe("Success");
        expect(key.startsWith("u1#")).toBe(true);
        expect(key.length).toBe("u1".length + 44);
      }
      expect(keyed).not.toBe(unkeyed);
    }).pipe(Effect.provide(cryptoLayer)),
  );
});

describe("subjectKeyOf properties", () => {
  it.effect("insertion order of roles, permissions and attributes never shows in the key", () =>
    assertEffectProperty(
      grants.chain((g) =>
        FastCheck.tuple(
          FastCheck.constant(g),
          shuffled(g.roles),
          shuffled(g.permissions),
          shuffled(g.entries),
        ),
      ),
      ([g, roles, permissions, entries]) =>
        Effect.gen(function* () {
          const a = subjectWith({ roles: g.roles, permissions: g.permissions, attributes: Object.fromEntries(g.entries) });
          const b = subjectWith({ roles, permissions, attributes: Object.fromEntries(entries) });
          assert.deepStrictEqual(yield* keysOf(b), yield* keysOf(a));
        }),
    ),
  );

  it.effect("changing, adding or removing one attribute, role or permission changes the key", () =>
    assertEffectProperty(grants, (g) =>
      Effect.gen(function* () {
        const attributes = Object.fromEntries(g.entries);
        const base = { roles: g.roles, permissions: g.permissions, attributes };
        const variants: Array<[string, AuthSubject]> = [
          ["add role", subjectWith({ ...base, roles: [...g.roles, "ZZ"] })],
          ["add permission", subjectWith({ ...base, permissions: [...g.permissions, "ZZ:read"] })],
          ["add attribute", subjectWith({ ...base, attributes: { ...attributes, ZZ: 1 } })],
        ];
        const [firstRole, ...restRoles] = g.roles;
        if (firstRole !== undefined) variants.push(["remove role", subjectWith({ ...base, roles: restRoles })]);
        const [firstPermission, ...restPermissions] = g.permissions;
        if (firstPermission !== undefined) {
          variants.push(["remove permission", subjectWith({ ...base, permissions: restPermissions })]);
        }
        const [firstEntry, ...restEntries] = g.entries;
        if (firstEntry !== undefined) {
          variants.push(["remove attribute", subjectWith({ ...base, attributes: Object.fromEntries(restEntries) })]);
          variants.push([
            "change attribute",
            subjectWith({ ...base, attributes: { ...attributes, [firstEntry[0]]: { wrapped: firstEntry[1] } } }),
          ]);
        }
        const [unkeyed, keyed] = yield* keysOf(subjectWith(base));
        for (const [name, variant] of variants) {
          const [variantUnkeyed, variantKeyed] = yield* keysOf(variant);
          assert.notStrictEqual(variantUnkeyed, unkeyed, `unkeyed: ${name}`);
          assert.notStrictEqual(variantKeyed, keyed, `keyed: ${name}`);
        }
      }),
    ),
  );

  it.effect("the unkeyed key and the keyed key differ, and so do two HMAC keys", () =>
    assertEffectProperty(grants, (g) =>
      Effect.gen(function* () {
        const subject = subjectWith({
          roles: g.roles,
          permissions: g.permissions,
          attributes: Object.fromEntries(g.entries),
        });
        const [unkeyed, first] = yield* keysOf(subject, "one");
        const [, second] = yield* keysOf(subject, "two");
        assert.notStrictEqual(first, unkeyed);
        assert.notStrictEqual(second, unkeyed);
        assert.notStrictEqual(second, first);
      }),
    ),
  );
});

describe("subjectKeyOf edges", () => {
  class Point {
    readonly x = 1;
  }
  const cycle: Record<string, unknown> = {};
  cycle["self"] = cycle;
  const refused: ReadonlyArray<readonly [string, unknown]> = [
    ["a function", () => 1],
    ["a class instance", new Point()],
    ["a cycle", cycle],
  ];

  it.effect("an attribute canonicalKey refuses fails with that KeyRefusal, keyed and unkeyed", () =>
    Effect.gen(function* () {
      const key = yield* hmacKey("secret");
      for (const [name, value] of refused) {
        const subject = subjectWith({ attributes: { bad: value } });
        const expected = canonicalKey({
          id: subject.id,
          roles: subject.roles,
          permissions: subject.permissions,
          attributes: subject.attributes,
        });
        assert.isTrue(Result.isFailure(expected), name);
        if (Result.isFailure(expected)) {
          expect(yield* Effect.flip(subjectKeyOf(subject))).toStrictEqual(expected.failure);
          expect(yield* Effect.flip(subjectKeyOf(subject, key))).toStrictEqual(expected.failure);
          // a refusal is never remembered as a key
          expect(yield* Effect.flip(subjectKeyOf(subject))).toStrictEqual(expected.failure);
        }
      }
    }).pipe(Effect.provide(cryptoLayer)),
  );

  it.effect("the digest part is 43 characters, so a key is the id's length plus 44", () =>
    Effect.gen(function* () {
      const tiny = yield* Mac.key(Mac.hmacSha256, new Uint8Array([7]));
      for (const id of ["", "u", "a-much-longer-subject-identifier", "é☃"]) {
        const subject = subjectWith({ id });
        const unkeyed = yield* subjectKeyOf(subject);
        const keyed = yield* subjectKeyOf(subject, tiny);
        for (const key of [unkeyed, keyed]) {
          expect(key.length).toBe(id.length + 44);
          expect(key.slice(id.length)).toMatch(/^#[A-Za-z0-9_-]{43}$/);
        }
      }
    }).pipe(Effect.provide(cryptoLayer)),
  );

  it.effect("a subject past the request-key bound fails with TooLarge, keyed and unkeyed", () =>
    Effect.gen(function* () {
      const key = yield* hmacKey("secret");
      const huge = subjectWith({ attributes: { blob: Array.from({ length: 300_000 }, () => 1) } });
      for (const refusal of [yield* Effect.flip(subjectKeyOf(huge)), yield* Effect.flip(subjectKeyOf(huge, key))]) {
        assert.strictEqual(refusal._tag, "TooLarge");
      }
    }).pipe(Effect.provide(cryptoLayer)),
  );

  it.effect("a key of any HMAC algorithm but SHA-256 fails with an InvalidKey CryptoError", () =>
    Effect.gen(function* () {
      const bytes = new TextEncoder().encode("secret");
      for (const algorithm of [Mac.hmacSha1, Mac.hmacSha384, Mac.hmacSha512]) {
        const refusal = yield* Effect.flip(subjectKeyOf(subjectWith({}), yield* Mac.key(algorithm, bytes)));
        assert.isTrue(CryptoError.isCryptoError(refusal), algorithm.name);
        if (CryptoError.isCryptoError(refusal)) assert.strictEqual(refusal.reason._tag, "InvalidKey");
      }
    }).pipe(Effect.provide(cryptoLayer)),
  );

  it.effect("an empty HMAC secret is refused by Mac.key, before subjectKeyOf", () =>
    Effect.gen(function* () {
      const refusal = yield* Effect.flip(Mac.key(Mac.hmacSha256, new Uint8Array(0)));
      assert.strictEqual(refusal._tag, "CryptoError");
    }),
  );

  it.effect("grants that concatenate alike differ, equal subjects agree, a `#` in an id is kept", () =>
    Effect.gen(function* () {
      const split = yield* keysOf(subjectWith({ roles: ["a", "b"] }));
      const joined = yield* keysOf(subjectWith({ roles: ["ab"] }));
      assert.notStrictEqual(joined[0], split[0]);
      assert.notStrictEqual(joined[1], split[1]);

      const one = yield* keysOf(subjectWith({ roles: ["a"], attributes: { n: 1 } }));
      const two = yield* keysOf(subjectWith({ roles: ["a"], attributes: { n: 1 } }));
      assert.deepStrictEqual(two, one);

      for (const key of yield* keysOf(subjectWith({ id: "a#b" }))) {
        assert.strictEqual(key.slice(0, key.lastIndexOf("#")), "a#b");
        expect(decodes(key)._tag).toBe("Success");
      }
    }).pipe(Effect.provide(cryptoLayer)),
  );

  it.effect("a subject holding nothing, anonymous and an empty id each get a schema-valid key", () =>
    Effect.gen(function* () {
      for (const subject of [subjectWith({}), anonymous, subjectWith({ id: "" })]) {
        for (const key of yield* keysOf(subject)) expect(decodes(key)._tag).toBe("Success");
      }
    }).pipe(Effect.provide(cryptoLayer)),
  );

  it.effect("numbers that differ in the last bit give different keys", () =>
    Effect.gen(function* () {
      const sum = yield* keysOf(subjectWith({ attributes: { n: 0.1 + 0.2 } }));
      const literal = yield* keysOf(subjectWith({ attributes: { n: 0.3 } }));
      assert.notStrictEqual(sum[0], literal[0]);
      assert.notStrictEqual(sum[1], literal[1]);
    }).pipe(Effect.provide(cryptoLayer)),
  );
});

describe("subjectKeyOf memo", () => {
  const countingDigest = (counter: { calls: number }) =>
    Layer.effect(
      Digest.Digest,
      Effect.gen(function* () {
        const inner = yield* Digest.Digest;
        return {
          digest: (algorithm, data) =>
            Effect.suspend(() => {
              counter.calls += 1;
              return inner.digest(algorithm, data);
            }),
          digestHex: inner.digestHex,
        };
      }),
    ).pipe(Layer.provide(Digest.layerWebCrypto));

  const countingMac = (counter: { calls: number }) =>
    Layer.effect(
      Mac.Mac,
      Effect.gen(function* () {
        const inner = yield* Mac.Mac;
        return {
          ...inner,
          sign: (key, data) =>
            Effect.suspend(() => {
              counter.calls += 1;
              return inner.sign(key, data);
            }),
        };
      }),
    ).pipe(Layer.provide(Mac.layerWebCrypto), Layer.provide(SecureRandom.layerWebCrypto));

  it.effect("digests once per subject object, and once more for an equal subject in another object", () => {
    const counter = { calls: 0 };
    return Effect.gen(function* () {
      const subject = subjectWith({ roles: ["memo"] });
      const first = yield* subjectKeyOf(subject);
      const second = yield* subjectKeyOf(subject);
      assert.strictEqual(second, first);
      assert.strictEqual(counter.calls, 1);
      const equal = yield* subjectKeyOf(subjectWith({ roles: ["memo"] }));
      assert.strictEqual(equal, first);
      assert.strictEqual(counter.calls, 2);
    }).pipe(Effect.provide(countingDigest(counter)));
  });

  it.effect("signs once per key and subject object, and again for a different key", () => {
    const counter = { calls: 0 };
    return Effect.gen(function* () {
      const subject = subjectWith({ roles: ["memo"] });
      const one = yield* hmacKey("one");
      const two = yield* hmacKey("two");
      const first = yield* subjectKeyOf(subject, one);
      assert.strictEqual(yield* subjectKeyOf(subject, one), first);
      assert.strictEqual(counter.calls, 1);
      const other = yield* subjectKeyOf(subject, two);
      assert.notStrictEqual(other, first);
      assert.strictEqual(counter.calls, 2);
      assert.strictEqual(yield* subjectKeyOf(subject, two), other);
      assert.strictEqual(counter.calls, 2);
    }).pipe(Effect.provide(countingMac(counter)));
  });
});
