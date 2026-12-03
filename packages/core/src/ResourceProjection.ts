/**
 * Which part of a resource can change a policy's decision.
 *
 * A decision query is keyed, and a resource sent, by only what the policy reads, so a
 * change to an unrelated field neither refetches nor leaves the browser. The projection
 * is derived, never listed: a leaf's reads come from its own fields, from
 * `resourcePathsOf` over its matcher and from `LEAF_NEEDS`' `resourceId` column, so a
 * new leaf cannot be forgotten (its `LEAF_NEEDS` row and its arm in
 * `foldPolicyCases` are compile errors until written).
 *
 * The rule when unsure is `Whole`: `HasCustom` is an opaque predicate that may read
 * anything, and a `ResourceRef` with the empty path reads the whole resource
 * (`getByPath` returns its input for `""`). A nested path (`owner.id`) projects its whole
 * top-level key (`owner`), so a projected resource is never narrower than what a leaf
 * reads. A leaf that asks a port about one resource adds `id`, whatever its scope,
 * which keeps more than the minimum and is always safe. A projection that dropped a key
 * a policy reads would serve one resource's cached answer for another.
 *
 * A leaf over `LeafNeeds.ts`, `Matcher.ts` and `Policy.ts`; no `"use client"`, because a
 * server render builds the same key.
 */
import * as Data from "effect/Data";
import { LEAF_NEEDS } from "./LeafNeeds.ts";
import type { Matcher } from "./Matcher.ts";
import { resourcePathsOf } from "./Matcher.ts";
import type { LeafPolicy, Policy } from "./Policy.ts";
import { foldPolicyCases } from "./Policy.ts";
import type { Resource } from "./Resource.ts";

/**
 * What of a resource a policy reads.
 *
 * - `None`: nothing; the resource cannot change the decision.
 * - `Paths`: these top-level keys, unique and in code-unit order.
 * - `Whole`: all of it, or a read that cannot be bounded.
 *
 * Closed: a fourth case is a compile error in every `$match` over it.
 */
export type ResourceProjection = Data.TaggedEnum<{
  None: {};
  Paths: { readonly keys: ReadonlyArray<string> };
  Whole: {};
}>;

/** Constructors, guards and `$match` for {@link ResourceProjection}. */
export const ResourceProjection = Data.taggedEnum<ResourceProjection>();

const NONE: ResourceProjection = ResourceProjection.None();
const WHOLE: ResourceProjection = ResourceProjection.Whole();

/** `Paths` over `keys`, unique and sorted by UTF-16 code unit (the default sort). */
const pathsOf = (keys: Iterable<string>): ResourceProjection =>
  ResourceProjection.Paths({ keys: [...new Set(keys)].sort() });

/** The top-level key a dot-path reads: the text before its first `.`, or all of it. */
const topKeyOf = (path: string): string => {
  const dot = path.indexOf(".");
  return dot === -1 ? path : path.slice(0, dot);
};

/** Both reads together: `Whole` absorbs, `Paths` unions, `None` is the identity. */
const combine = (left: ResourceProjection, right: ResourceProjection): ResourceProjection =>
  ResourceProjection.$match(left, {
    Whole: () => left,
    None: () => right,
    Paths: (l) =>
      ResourceProjection.$match(right, {
        Whole: () => right,
        None: () => left,
        Paths: (r) => pathsOf([...l.keys, ...r.keys]),
      }),
  });

const combineAll = (projections: ReadonlyArray<ResourceProjection>): ResourceProjection =>
  projections.reduce(combine, NONE);

/**
 * One leaf's reads: its own attribute key, its matcher's resource paths, and `id`
 * when `LEAF_NEEDS` says it asks a port about a resource; `None` when it reads no key.
 *
 * `ownKeys` are literal keys (`ownValue` reads an own key, never a path); a matcher
 * path is cut to its top-level key, and the empty path reads the whole resource.
 */
const leaf = (
  tag: LeafPolicy["_tag"],
  ownKeys: ReadonlyArray<string>,
  matcher: Matcher | undefined,
): ResourceProjection => {
  const paths = matcher === undefined ? [] : resourcePathsOf(matcher);
  if (paths.includes("")) return WHOLE;
  const keys = [
    ...ownKeys,
    ...paths.map(topKeyOf),
    ...(LEAF_NEEDS[tag].resourceId === "Never" ? [] : ["id"]),
  ];
  return keys.length === 0 ? NONE : pathsOf(keys);
};

/**
 * The part of a resource `policy` can read, folded over the whole policy.
 *
 * Composites combine their children; `HasCustom` is `Whole`.
 */
export const resourceKeyProjection = (policy: Policy): ResourceProjection =>
  foldPolicyCases<ResourceProjection>(policy, {
    HasPermission: (p) => leaf(p._tag, [], undefined),
    HasRole: (p) => leaf(p._tag, [], undefined),
    HasAttribute: (p) => leaf(p._tag, [], p.matcher),
    HasResourceAttribute: (p) => leaf(p._tag, [p.attribute], p.matcher),
    HasRelationship: (p) => leaf(p._tag, [], undefined),
    HasAction: (p) => leaf(p._tag, [], undefined),
    HasActed: (p) => leaf(p._tag, [], undefined),
    HasNotActed: (p) => leaf(p._tag, [], undefined),
    HasCustom: () => WHOLE,
    HasSignature: (p) => leaf(p._tag, [], undefined),
    AllOf: (_, children) => combineAll(children),
    AnyOf: (_, children) => combineAll(children),
    Rules: (_, rows) => combineAll(rows.map((row) => row.result)),
    Not: (_, child) => child,
    Obliged: (_, child) => child,
    Labeled: (_, child) => child,
  });

/**
 * The resource a policy's decision sees, cut to its projection.
 *
 * `None` gives `undefined` and `Whole` gives the resource itself. `Paths` keeps only the
 * keys the resource owns, so a present resource holding none of them is `{}`, never
 * `undefined`: an absent resource is a different input (a read of it is
 * `MissingResource`), and a projection must not turn one into the other.
 */
export const projectResource = (
  projection: ResourceProjection,
  resource: Resource | undefined,
): Resource | undefined =>
  ResourceProjection.$match(projection, {
    None: () => undefined,
    Whole: () => resource,
    Paths: ({ keys }) =>
      resource === undefined
        ? undefined
        : Object.fromEntries(keys.filter((key) => Object.hasOwn(resource, key)).map((key) => [key, resource[key]])),
  });
