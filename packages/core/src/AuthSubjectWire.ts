/**
 * A subject's wire form: grants as sorted arrays, an id and its attributes as JSON.
 *
 * A `Set` is not JSON, and an array in insertion order makes two subjects with the
 * same grants encode to different text, so `roles` and `permissions` are written
 * sorted by UTF-16 code unit, the order `DecisionCache`'s key uses
 * ([INV-QD-033](../../../spec/invariants.md#inv-qd-033-a-cached-decision-belongs-to-the-grants-that-earned-it)).
 * The attributes are written by `ResourceWire.ts`'s walk and refused with its union.
 *
 * Decoding goes only through `untrustedDecoder` (ADR-QD-143), which refuses an
 * undeclared key and a permission that is not `resource:action`, and the subject
 * is rebuilt with `makeSubject`. It holds no counted token of
 * `UNTRUSTED_DECODE_BUDGET`: the plain struct needs no `Schema.decodeTo`. A server
 * never evaluates for a subject a client sent; this codec only carries one.
 *
 * No `"use client"`: this must also run under a server render.
 */
import * as Result from "effect/Result";
import * as Schema from "effect/Schema";
import type { AuthSubject } from "./AuthSubject.ts";
import { makeSubject } from "./AuthSubject.ts";
import { SubjectIdSchema } from "./Identity.ts";
import { encodeResourceWire, ResourceWire } from "./ResourceWire.ts";
import type { ResourceWireRefusal } from "./ResourceWire.ts";
import { untrustedDecoder } from "./UntrustedDecode.ts";
import type { UntrustedValueRefusal } from "./UntrustedDecode.ts";

/** A subject as JSON: its id, its grants as sorted arrays, and its attributes. */
export const AuthSubjectWire = Schema.Struct({
  id: SubjectIdSchema,
  roles: Schema.Array(Schema.String),
  permissions: Schema.Array(Schema.TemplateLiteral([Schema.String, ":", Schema.String])),
  attributes: ResourceWire,
});
export type AuthSubjectWire = typeof AuthSubjectWire.Type;

/**
 * A subject as its wire form, or the reason an attribute has none. Never throws.
 *
 * Equal subjects encode to identical JSON text whatever order their `Set`s were
 * filled in.
 */
export const encodeAuthSubject = (
  subject: AuthSubject,
): Result.Result<AuthSubjectWire, ResourceWireRefusal> =>
  Result.map(encodeResourceWire(subject.attributes), (attributes) => ({
    id: subject.id,
    roles: [...subject.roles].sort(),
    permissions: [...subject.permissions].sort(),
    attributes,
  }));

const decoder = untrustedDecoder(AuthSubjectWire, { unknownKeys: "refuse" });

/**
 * Untrusted input as a subject, or the reason it is not one. Never throws.
 *
 * The depth guard first, then a strict decode, then `makeSubject`.
 */
export const decodeAuthSubject = (input: unknown): Result.Result<AuthSubject, UntrustedValueRefusal> =>
  Result.map(decoder.decode(input), (wire) => makeSubject(wire));
