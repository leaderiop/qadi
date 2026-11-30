/**
 * The entity being authorized.
 *
 * `permissions` is a pre-flattened set of `"resource:action"` keys so that a
 * `HasPermission` check is O(1) and needs no role traversal at evaluation time.
 * Role inheritance is resolved once, when the subject is built.
 */
import * as Equal from "effect/Equal";
import type * as Equivalence from "effect/Equivalence";
import { makeSubjectId } from "./Identity.ts";
import type { SubjectId } from "./Identity.ts";
import type { PermissionKey } from "./Permission.ts";
import { permissionKey } from "./Permission.ts";
import type { Permission } from "./Permission.ts";
import { makeRoleName } from "./Policy.ts";
import type { RoleName } from "./Policy.ts";
import type { Role } from "./Role.ts";
import { visitRoles } from "./RoleTraversal.ts";

// `subject.roles.has(policy.role)` (`Walk.ts`) compares against
// `policy.role`, which is branded `RoleName` and validated at `Policy`'s
// `Schema` decode boundary — non-empty, no `:` (`Policy.ts`'s
// `SEGMENT_PATTERN`). Before this brand, `subject.roles` stayed plain
// `string`, so a `RoleName`-typed comparison against it needed a cast at every
// call site. Branding here with `Policy.ts`'s own `makeRoleName` — the same
// total (non-throwing) conversion `hasRole` itself uses, not a second
// independent one — removes that cast: both sides are nominally `RoleName`,
// constructed the same way.
//
// `makeRoleName` is `Brand.nominal`, not `Brand.refined` — a total conversion
// with no runtime check, so this brands `subject.roles` without validating it.
// An identity provider that supplies a role string containing `:` still gets
// branded and stored here, and can never equal a decoded (SEGMENT_PATTERN-
// validated) `Policy.role` carrying the same characters — the mismatch this
// comment used to claim branding eliminated. What branding actually buys is
// nominal typing at the comparison site; catching a malformed IdP-supplied
// role name is a separate concern this file does not address.

export interface AuthSubject {
  readonly id: SubjectId;
  /** Every role name the subject holds, including inherited ones. */
  readonly roles: ReadonlySet<RoleName>;
  /** Pre-flattened `"resource:action"` keys. */
  readonly permissions: ReadonlySet<PermissionKey>;
  readonly attributes: Readonly<Record<string, unknown>>;
}

/**
 * Builds a subject from explicit permission keys.
 *
 * `roles` and `permissions` are already safe by construction — `new Set(...)`
 * copies the caller's iterable into a fresh `Set` at build time, so a caller
 * mutating whatever they passed in afterward cannot reach back into this
 * subject. `attributes` gets the same treatment explicitly: without the
 * spread, this stored the caller's own record by reference, so a caller
 * mutating that object after the call would silently change what this
 * "immutable" subject answers.
 *
 * **`roles` is branded, not validated.** Each string in `config.roles` is
 * wrapped with `makeRoleName` — a total, non-throwing conversion — not
 * checked against the segment shape a decoded `Policy.role` must satisfy (no
 * `:`, non-empty). An identity provider supplying a role name that violates
 * that shape still gets branded and stored, and can then never equal the
 * corresponding decoded `policy.role` it was meant to match, so `hasRole`
 * silently denies instead of failing loudly. Validate upstream, at the
 * identity-provider boundary, if role names are not already known to be
 * segment-shaped.
 */
export const makeSubject = (config: {
  readonly id: string;
  readonly roles?: Iterable<string>;
  readonly permissions?: Iterable<PermissionKey>;
  readonly attributes?: Readonly<Record<string, unknown>>;
}): AuthSubject => ({
  id: makeSubjectId(config.id),
  roles: new Set([...(config.roles ?? [])].map(makeRoleName)),
  permissions: new Set(config.permissions ?? []),
  attributes: { ...config.attributes },
});

/**
 * Builds a subject from roles, flattening inherited permissions and role names.
 *
 * Both the role set and the permission set are transitive, so a subject holding
 * `Admin` (which inherits `Editor`) satisfies `hasRole("Editor")` as well.
 *
 * A projection of the role walk, over every role in `config.roles` at once:
 * one walk with one visited set collects names and permission keys together,
 * so a role shared by two roots is walked once, not once per root and again
 * per set. The result is the union of `roleNames` and `flattenAll` over the
 * same roots, from the same visits.
 *
 * Every reached role's name is branded with `makeRoleName` the same way
 * `makeSubject` brands `config.roles` — a total conversion, not a validated
 * one. See `makeSubject`'s doc comment for what that means for a role name
 * that is not segment-shaped.
 */
export const fromRoles = (config: {
  readonly id: string;
  readonly roles: ReadonlyArray<Role>;
  readonly permissions?: ReadonlyArray<Permission>;
  readonly attributes?: Readonly<Record<string, unknown>>;
}): AuthSubject => {
  const names = new Set<RoleName>();
  const keys = new Set<PermissionKey>();
  visitRoles(config.roles, (role) => {
    names.add(makeRoleName(role.name));
    for (const p of role.permissions) keys.add(permissionKey(p));
  });
  for (const p of config.permissions ?? []) keys.add(permissionKey(p));

  return {
    id: makeSubjectId(config.id),
    roles: names,
    permissions: keys,
    // Copied for the same reason `makeSubject` copies it: stored by
    // reference, this would let a caller mutate the config object they
    // passed in and silently change what this subject answers afterward.
    attributes: { ...config.attributes },
  };
};

/** An unauthenticated subject holding nothing. */
export const anonymous: AuthSubject = {
  id: makeSubjectId("anonymous"),
  roles: new Set(),
  permissions: new Set(),
  attributes: {},
};

/**
 * Whether two subjects are the same subject, by structure.
 *
 * Ids compare by value, `roles` and `permissions` by content whatever order or
 * `Set` object holds them, and a nested attribute object by its own structure.
 *
 * `DecisionCache`'s key agrees with this rule on every subject it can read, and
 * refuses the rest: it holds the whole `AuthSubject` as text, and two subjects with
 * one key are equivalent
 * ([INV-QD-030](../../../spec/invariants.md#inv-qd-030-cache-key-uniqueness),
 * [INV-QD-033](../../../spec/invariants.md#inv-qd-033-a-cached-decision-belongs-to-the-grants-that-earned-it))
 * — named here so the library has one definition of "same subject" rather than
 * a cache that compares deeply and an atom that compared shallowly.
 */
export const subjectEquivalence: Equivalence.Equivalence<AuthSubject> = (a, b) =>
  Equal.equals(a, b);

/**
 * A copy of the subject with additional attributes merged in.
 *
 * Already safe against the reference-aliasing `makeSubject`/`fromRoles` guard
 * against: the merge spread builds a brand new record from `self.attributes`
 * and `attributes`'s own enumerable properties, so neither the caller's
 * `attributes` argument nor `self.attributes` is retained by reference on the
 * result.
 */
export const withAttributes = (
  self: AuthSubject,
  attributes: Readonly<Record<string, unknown>>,
): AuthSubject => ({
  ...self,
  attributes: { ...self.attributes, ...attributes },
});
