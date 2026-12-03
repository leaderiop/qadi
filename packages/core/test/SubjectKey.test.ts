/**
 * The subject key's schema: the text a branded key may take (ADR-QD-228, T-116-10).
 */
import { describe, expect, it } from "@effect/vitest";
import * as Digest from "effect/crypto/Digest";
import * as Mac from "effect/crypto/Mac";
import * as SecureRandom from "effect/crypto/SecureRandom";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Schema from "effect/Schema";
import { SubjectKey, subjectKeyOf } from "../src/SubjectKey.ts";
import { subjectWith } from "./helpers.ts";

const cryptoLayer = Layer.mergeAll(
  Digest.layerWebCrypto,
  Mac.layerWebCrypto.pipe(Layer.provide(SecureRandom.layerWebCrypto)),
);
const hmacKey = (text: string) => Mac.key(Mac.hmacSha256, new TextEncoder().encode(text));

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
