/**
 * The branded key naming one subject's identity and grants.
 *
 * A seed carries one, so a waiting seed is read as its verdict only for the
 * subject it was decided for
 * ([ADR-QD-228](../../../spec/decisions/228-the-decision-readers-are-cores-and-a-waiting-seed-is-read-by-its-subject-key.md),
 * INV-QD-463). The text is `${id}#${digest}`, the digest a 43-character
 * unpadded base64url string, parsed at the last `#` because an id may hold one.
 *
 * The digest is SHA-256 of the UTF-8 text of `requestKey` (`canonicalKey` under
 * `PORT_KEY_BOUND`) over the subject's `{ id, roles, permissions, attributes }`
 * (its `Set` handling sorts roles and
 * permissions, so insertion order never shows), taken through `effect/crypto`:
 * `Digest.sha256` unkeyed, `Mac.hmacSha256` under a caller-built `Mac.Key` keyed. An
 * unkeyed digest of grants an attacker can guess is guessable offline, so a deployment
 * that cannot accept that passes a key. An attribute `requestKey` refuses, or a subject whose
 * text passes `PORT_KEY_BOUND` (`TooLarge`), fails with its `KeyRefusal`, never with a key and
 * never as a defect, so a subject that is too large to walk cannot burn a request's CPU. The result is
 * remembered per subject object, and for the keyed form per key then subject, in
 * `const` `WeakMap`s that hold successes only.
 *
 * No span, no log: a key is not an observability event, and an attribute on one would
 * be a place for the key or the subject to leak.
 *
 * A leaf over `effect`, `AuthSubject.ts` (a type) and `PortKey.ts`'s walker, so any
 * module may import it without a cycle (ADR-QD-037). No `"use client"`: a server
 * render reads it too.
 */
import * as Brand from "effect/Brand";
import * as CryptoError from "effect/crypto/CryptoError";
import * as Digest from "effect/crypto/Digest";
import * as Mac from "effect/crypto/Mac";
import * as Effect from "effect/Effect";
import * as Base64Url from "effect/encoding/Base64Url";
import * as Result from "effect/Result";
import * as Schema from "effect/Schema";
import type { AuthSubject } from "./AuthSubject.ts";
import type { KeyRefusal } from "./PortDescription.ts";
import { requestKey } from "./PortKey.ts";

/** One subject's key: its id, a `#`, and a 43-character base64url digest of its grants. */
export type SubjectKey = string & Brand.Brand<"SubjectKey">;

/** Module-private: a key is built only in this file, so no other module can mint one. */
const brandSubjectKey = Brand.nominal<SubjectKey>();

/** The schema of a {@link SubjectKey}: any text ending in `#` and a 43-character base64url digest. */
export const SubjectKey = Schema.String.check(Schema.isPattern(/#[A-Za-z0-9_-]{43}$/)).pipe(
  Schema.fromBrand("SubjectKey", brandSubjectKey),
);

const encoder = new TextEncoder();

/** The bytes the digest is taken of, or the reason the subject has none. */
const keyText = (subject: AuthSubject): Result.Result<Uint8Array, KeyRefusal> =>
  Result.map(
    requestKey({
      id: subject.id,
      roles: subject.roles,
      permissions: subject.permissions,
      attributes: subject.attributes,
    }),
    (text) => encoder.encode(text),
  );

const render = (id: string, digest: Uint8Array): SubjectKey =>
  brandSubjectKey(`${id}#${Base64Url.encode(digest)}`);

const unkeyedMemo = new WeakMap<AuthSubject, SubjectKey>();
const keyedMemo = new WeakMap<Mac.Key, WeakMap<AuthSubject, SubjectKey>>();

const unkeyedKeyOf = Effect.fn(function* (subject: AuthSubject) {
  const remembered = unkeyedMemo.get(subject);
  if (remembered !== undefined) return remembered;
  const bytes = yield* Effect.fromResult(keyText(subject));
  const { digest } = yield* Digest.Digest;
  const made = render(subject.id, yield* digest(Digest.sha256, bytes));
  unkeyedMemo.set(subject, made);
  return made;
});

const keyedKeyOf = Effect.fn(function* (subject: AuthSubject, key: Mac.Key) {
  // Only SHA-256 gives the 43-character digest `SubjectKey` requires; any other algorithm would mint a key the schema refuses.
  if (key.algorithm.name !== "hmacSha256") {
    return yield* new CryptoError.CryptoError({
      module: "SubjectKey",
      method: "subjectKeyOf",
      reason: new CryptoError.InvalidKey({ description: "a subject key is HMAC-SHA-256" }),
    });
  }
  const remembered = keyedMemo.get(key)?.get(subject);
  if (remembered !== undefined) return remembered;
  const bytes = yield* Effect.fromResult(keyText(subject));
  const { sign } = yield* Mac.Mac;
  const made = render(subject.id, yield* sign(key, bytes));
  const forKey = keyedMemo.get(key) ?? new WeakMap<AuthSubject, SubjectKey>();
  forKey.set(subject, made);
  keyedMemo.set(key, forKey);
  return made;
});

/**
 * A subject's key: `${id}#${digest}` over its id, roles, permissions and attributes.
 *
 * Without a key the digest is SHA-256 and the effect needs `Digest.Digest`; with a
 * `Mac.Key` (built once by the caller with `Mac.key(Mac.hmacSha256, bytes)`) it is
 * HMAC-SHA-256, the effect needs `Mac.Mac` and can also fail with a `CryptoError`: an
 * `InvalidKey` for a key of any other HMAC algorithm, whose digest is not 43 characters.
 * Either fails with a `KeyRefusal` for an attribute `requestKey` refuses or a subject past the bound.
 */
export function subjectKeyOf(subject: AuthSubject): Effect.Effect<SubjectKey, KeyRefusal, Digest.Digest>;
export function subjectKeyOf(
  subject: AuthSubject,
  key: Mac.Key,
): Effect.Effect<SubjectKey, KeyRefusal | CryptoError.CryptoError, Mac.Mac>;
export function subjectKeyOf(subject: AuthSubject, key?: Mac.Key) {
  return key === undefined ? unkeyedKeyOf(subject) : keyedKeyOf(subject, key);
}
