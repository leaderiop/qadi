import { describe, expect, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Mac from "effect/crypto/Mac";
import * as CryptoError from "effect/crypto/CryptoError";
import * as SecureRandom from "effect/crypto/SecureRandom";
import { mintSecret, secretCheck, secretMatches } from "../../src/devtools/Secret.ts";

const Crypto = Mac.layerWebCrypto.pipe(Layer.provideMerge(SecureRandom.layerWebCrypto));

/** A `Mac` that mints keys as the platform does and fails every `sign`. */
const SigningFails = Layer.effect(
  Mac.Mac,
  Effect.map(Mac.Mac, (mac) => ({
    ...mac,
    sign: () =>
      Effect.fail(
        new CryptoError.CryptoError({
          module: "Mac",
          method: "sign",
          reason: new CryptoError.Unsupported({ description: "no signing here" }),
        }),
      ),
  })),
).pipe(Layer.provide(Crypto));

const generated = Effect.flatMap(Mac.Mac, (mac) => mac.generateKey(Mac.hmacSha256)).pipe(Effect.orDie);

describe("mintSecret", () => {
  it.effect("is 43 base64url characters: 32 bytes, unpadded", () =>
    Effect.gen(function* () {
      const secret = yield* mintSecret;
      expect(secret).toMatch(/^[A-Za-z0-9_-]{43}$/);
    }).pipe(Effect.provide(Crypto)),
  );

  it.effect("is a different value each time", () =>
    Effect.gen(function* () {
      const secrets = yield* Effect.all(Array.from({ length: 20 }, () => mintSecret));
      expect(new Set(secrets).size).toBe(20);
    }).pipe(Effect.provide(Crypto)),
  );
});

describe("secretMatches", () => {
  it.effect("matches the whole secret and nothing else", () =>
    Effect.gen(function* () {
      const key = yield* generated;
      const secret = yield* mintSecret;
      const lastOther = secret.endsWith("A") ? "B" : "A";
      expect(yield* secretMatches(key, secret, secret)).toBe(true);
      expect(yield* secretMatches(key, secret, secret.slice(0, -1))).toBe(false);
      expect(yield* secretMatches(key, secret, `${secret}A`)).toBe(false);
      expect(yield* secretMatches(key, secret, `${secret.slice(0, -1)}${lastOther}`)).toBe(false);
      expect(yield* secretMatches(key, secret, "")).toBe(false);
      expect(yield* secretMatches(key, secret, undefined)).toBe(false);
    }).pipe(Effect.provide(Crypto)),
  );

  it.effect("refuses an absent header even when the expected secret is empty", () =>
    Effect.gen(function* () {
      const key = yield* generated;
      expect(yield* secretMatches(key, "", undefined)).toBe(false);
      expect(yield* secretMatches(key, "", "")).toBe(true);
    }).pipe(Effect.provide(Crypto)),
  );

  it.effect("refuses, rather than failing, when the key cannot sign", () =>
    Effect.gen(function* () {
      const key = yield* generated;
      const secret = yield* mintSecret;
      expect(yield* secretMatches(key, secret, secret).pipe(Effect.provide(SigningFails))).toBe(false);
      const holds = yield* secretCheck(key, secret).pipe(Effect.provide(SigningFails));
      expect(yield* holds(secret)).toBe(false);
    }).pipe(Effect.provide(Crypto)),
  );

  it.effect("refuses a secret of another run", () =>
    Effect.gen(function* () {
      const key = yield* generated;
      const first = yield* mintSecret;
      const second = yield* mintSecret;
      expect(yield* secretMatches(key, first, second)).toBe(false);
    }).pipe(Effect.provide(Crypto)),
  );
});

describe("secretCheck", () => {
  it.effect("is secretMatches with the key and secret held", () =>
    Effect.gen(function* () {
      const key = yield* generated;
      const secret = yield* mintSecret;
      const holds = yield* secretCheck(key, secret);
      expect(yield* holds(secret)).toBe(true);
      expect(yield* holds(undefined)).toBe(false);
      expect(yield* holds("x")).toBe(false);
    }).pipe(Effect.provide(Crypto)),
  );
});
