/**
 * The branded key naming one subject's identity and grants.
 *
 * A seed carries one, so a waiting seed is read as its verdict only for the
 * subject it was decided for
 * ([ADR-QD-228](../../../spec/decisions/228-the-decision-readers-are-cores-and-a-waiting-seed-is-read-by-its-subject-key.md),
 * INV-QD-463). The text is `${id}#${digest}`, the digest a 43-character
 * unpadded base64url string, parsed at the last `#` because an id may hold one.
 *
 * A leaf: it imports only `effect`, so any module may import it without a cycle
 * (ADR-QD-037). No `"use client"`: a server render reads it too.
 */
import * as Brand from "effect/Brand";
import * as Schema from "effect/Schema";

/** One subject's key: its id, a `#`, and a 43-character base64url digest of its grants. */
export type SubjectKey = string & Brand.Brand<"SubjectKey">;

/** Module-private: a key is built only in this file, so no other module can mint one. */
const brandSubjectKey = Brand.nominal<SubjectKey>();

/** The schema of a {@link SubjectKey}: any text ending in `#` and a 43-character base64url digest. */
export const SubjectKey = Schema.String.check(Schema.isPattern(/#[A-Za-z0-9_-]{43}$/)).pipe(
  Schema.fromBrand("SubjectKey", brandSubjectKey),
);
