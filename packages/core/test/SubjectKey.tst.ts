/**
 * Type-level test: what each `subjectKeyOf` overload needs and how it fails.
 *
 * The unkeyed form needs `Digest` and fails only with a `KeyRefusal`; the keyed form needs
 * `Mac` and can also fail with a `CryptoError`. Both succeed with a `SubjectKey`.
 */
import type * as CryptoError from "effect/crypto/CryptoError";
import type * as Digest from "effect/crypto/Digest";
import type * as Mac from "effect/crypto/Mac";
import type * as Effect from "effect/Effect";
import { expect, test } from "tstyche";
import type { AuthSubject } from "../src/AuthSubject.ts";
import type { KeyRefusal } from "../src/PortDescription.ts";
import type { SubjectKey } from "../src/SubjectKey.ts";
import { subjectKeyOf } from "../src/SubjectKey.ts";

declare const subject: AuthSubject;
declare const key: Mac.Key;

const unkeyed = subjectKeyOf(subject);
const keyed = subjectKeyOf(subject, key);

test("the unkeyed overload needs Digest and fails with a KeyRefusal", () => {
  expect<Effect.Success<typeof unkeyed>>().type.toBe<SubjectKey>();
  expect<Effect.Services<typeof unkeyed>>().type.toBe<Digest.Digest>();
  expect<Effect.Error<typeof unkeyed>>().type.toBe<KeyRefusal>();
});

test("the keyed overload needs Mac and fails with a KeyRefusal or a CryptoError", () => {
  expect<Effect.Success<typeof keyed>>().type.toBe<SubjectKey>();
  expect<Effect.Services<typeof keyed>>().type.toBe<Mac.Mac>();
  expect<Effect.Error<typeof keyed>>().type.toBe<KeyRefusal | CryptoError.CryptoError>();
});
