/**
 * The one test of whether a policy leaf asks about one resource, and the one
 * failure of asking about one without an id for it.
 *
 * It is shared by what a port's `asks` puts in the request, the read that
 * answers it and the fixture judgements that answer what the read would.
 *
 * `DecisionHistory` and `SignatureHistory` leave `resourceId` optional in their
 * request (an `Any`-scoped question has none), so nothing in the types stops a
 * `Resource`-scoped request reaching the port without one. What does is that
 * `asks` reads the id through {@link scopedResourceIdOf} and the read routes on
 * its port's `"ByScope"` need through {@link isResourceScoped}, which the first
 * calls: the request's id and the route cannot disagree on the leaf's `scope`
 * (INV-QD-288, ADR-QD-134). `"Any"` is the one wide value; any other value, in the
 * closed union or outside it, is a resource-scoped question (ADR-QD-213).
 * {@link requireResourceId} is the check that a resource-scoped request has its id:
 * `readScoped` (`PortAccess.ts`) and both judgements (`actedOutcomeFromEvents`,
 * `signatureOutcomeFromSignatures`) call it, so the three cannot disagree on when a
 * request is missing one or on what that fails as. It builds `MissingResourceId`
 * here, and not through `LeafNeeds.ts`, because that module's imports of the
 * port modules would close a cycle through them. The name the error carries is
 * the port description's own (`ScopedName`), taken by type alone, so this
 * module imports no port module.
 *
 * Deliberately out of the barrel (AGENTS.md §9): scaffolding for the port
 * modules and `PortAccess.ts`, not importable from outside `@qadi/core`.
 */
import * as Result from "effect/Result";
import * as Schema from "effect/Schema";
import { MissingResourceId } from "./Errors.ts";
import type { ResourceId } from "./Identity.ts";
import type { ScopedName } from "./PortDescription.ts";
import { resourceIdOf } from "./Resource.ts";
import type { Resource } from "./Resource.ts";

/** Whether a leaf's name is one `MissingResourceId.relation` admits. */
const isName = Schema.is(Schema.String);

/** A policy leaf that says whether it asks about one resource or the subject alone. */
interface ScopedLeaf {
  readonly scope: "Resource" | "Any";
}

/**
 * Whether a leaf's question is about one resource: every `scope` but `"Any"`.
 *
 * `"Any"` is the one wide value. A value outside the closed union (only a policy
 * built in code carries one; decode refuses it, ADR-QD-006) is read as the narrower
 * `"Resource"`, which needs an id, so it cannot widen a question (ADR-QD-213).
 * `isAnyActedLeaf` (`PortAccess.ts`) is its negation for history leaves, pinned by
 * a test.
 */
export const isResourceScoped = (leaf: ScopedLeaf): boolean => leaf.scope !== "Any";

/** The closed table {@link isHistoryScope} reads: one row per member of the union. */
const HISTORY_SCOPES: Record<ScopedLeaf["scope"], true> = { Resource: true, Any: true };

/**
 * Whether a value is a member of the leaf scope's closed union.
 *
 * Membership is a separate question from {@link isResourceScoped}: `Explanation.ts`
 * reads it to name an out-of-union scope. A string check comes first, because
 * `Object.hasOwn` coerces its key and an object whose `toString` returns `"Any"`
 * would otherwise be a member (CCR-QD-174). Typed through `ScopedLeaf["scope"]`, so
 * this module imports nothing from the policy module.
 */
export const isHistoryScope = (value: unknown): value is ScopedLeaf["scope"] =>
  typeof value === "string" && Object.hasOwn(HISTORY_SCOPES, value);

/**
 * The id a leaf's request carries: the site's resource id for a leaf whose scope is
 * not `"Any"` (a `"Resource"` leaf and any out-of-union value; `undefined` when the
 * site has none, which the read refuses) and none for an `"Any"` one.
 */
export const scopedResourceIdOf = (
  leaf: ScopedLeaf,
  resource: Resource | undefined,
): ResourceId | undefined => (isResourceScoped(leaf) ? resourceIdOf(resource) : undefined);

/**
 * The id a request about one resource carries, or `MissingResourceId` naming the
 * leaf when the request asks about one resource and has none.
 *
 * `scoped` decides whether an id is needed: the `"Any"`-scoped leaf asks about the
 * subject alone, so it needs no id and the answer is `undefined`; every other leaf
 * needs one, and for a value whose `scope` is `"Resource"` the answer is the id, so a
 * caller holding one (`readScoped`) has it without a second test. `named` is the
 * port's description, whose `leafName` states the event, the relation or the meaning
 * `leaf` asks about; it is called only when the request is refused, so a request with
 * its id does no work for the name. The error carries the name exactly when it is a
 * string, so a leaf an untyped caller built with any other name still fails as
 * `MissingResourceId`, never as a throw or a defect.
 */
export function requireResourceId<L>(
  scoped: { readonly scope: "Resource" },
  resourceId: ResourceId | undefined,
  named: ScopedName<L>,
  leaf: L,
): Result.Result<ResourceId, MissingResourceId>;
export function requireResourceId<L>(
  scoped: ScopedLeaf,
  resourceId: ResourceId | undefined,
  named: ScopedName<L>,
  leaf: L,
): Result.Result<ResourceId | undefined, MissingResourceId>;
export function requireResourceId<L>(
  scoped: ScopedLeaf,
  resourceId: ResourceId | undefined,
  named: ScopedName<L>,
  leaf: L,
): Result.Result<ResourceId | undefined, MissingResourceId> {
  if (isResourceScoped(scoped) && resourceId === undefined) {
    const name = named.leafName(leaf);
    return Result.fail(new MissingResourceId(isName(name) ? { relation: name } : {}));
  }
  return Result.succeed(resourceId);
}
