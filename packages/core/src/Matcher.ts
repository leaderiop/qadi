/**
 * The matcher DSL used by attribute policies.
 *
 * Like {@link Policy}, the `Matcher` type is hand-written first — recursive
 * types need a named declaration to close the `Schema.suspend` loop — and
 * the `Schema.TaggedStruct` variants below are then built and type-asserted
 * against it, so the wire format and the type cannot drift.
 *
 * Matchers compare an attribute value against a literal, another field of the
 * subject or resource, or a nested structure. They are pure data: no closures,
 * so a matcher survives serialization.
 */
import * as Match from "effect/Match";
import * as Schema from "effect/Schema";
import type { SubjectId } from "./Identity.ts";
import {
  atLeastVerdict,
  belowVerdict,
  differsVerdict,
  dominatesVerdict,
  equalsVerdict,
  holds,
  memberVerdict,
  VERDICT_UNDETERMINED,
} from "./Compare.ts";
import type { Verdict } from "./Compare.ts";
import { getByPath, ownValue } from "./Operand.ts";
import { foldTree, foldTreeBy } from "./TreeFold.ts";

// ---------------------------------------------------------------------------
// Value references
// ---------------------------------------------------------------------------

const SubjectRef = Schema.TaggedStruct("SubjectRef", { path: Schema.String });
const SubjectIdRef = Schema.TaggedStruct("SubjectIdRef", {});
const ResourceRef = Schema.TaggedStruct("ResourceRef", { path: Schema.String });
const ActionRef = Schema.TaggedStruct("ActionRef", {});
const LiteralRef = Schema.TaggedStruct("LiteralRef", { value: Schema.Unknown });

export const ValueRef = Schema.Union([
  SubjectRef,
  SubjectIdRef,
  ResourceRef,
  ActionRef,
  LiteralRef,
]);
export type ValueRef = typeof ValueRef.Type;

/**
 * References a field of the subject's **attributes** by dot-path.
 *
 * Identity is not reachable this way: `subject("id")` means the attribute named
 * `id`, which is normally absent. Use {@link subjectId} for the subject's own
 * identifier.
 */
export const subject = (path: string): ValueRef => ({ _tag: "SubjectRef", path });
/**
 * References the subject's own identifier.
 *
 * A distinct variant rather than a reserved path, so that an attribute happening
 * to be called `id` can never shadow it — or be shadowed by it.
 */
export const subjectId = (): ValueRef => ({ _tag: "SubjectIdRef" });
/** References a field of the resource by dot-path. */
export const resource = (path: string): ValueRef => ({ _tag: "ResourceRef", path });
/**
 * References the action the caller is performing.
 *
 * The action is a property of the *request*, not a grant the subject holds —
 * it is never derived from a permission token's action segment, and comparing
 * the two would conflate "may write" with "is writing" (ADR-QD-018).
 */
export const action = (): ValueRef => ({ _tag: "ActionRef" });
/** A constant value. */
export const literal = (value: unknown): ValueRef => ({ _tag: "LiteralRef", value });

// ---------------------------------------------------------------------------
// Matcher expressions
// ---------------------------------------------------------------------------

export type Matcher =
  | { readonly _tag: "Eq"; readonly ref: ValueRef }
  | { readonly _tag: "Neq"; readonly ref: ValueRef }
  | { readonly _tag: "Dominates"; readonly ref: ValueRef }
  | { readonly _tag: "In"; readonly values: ReadonlyArray<unknown> }
  | { readonly _tag: "Exists" }
  | { readonly _tag: "Gte"; readonly value: number }
  | { readonly _tag: "Lt"; readonly value: number }
  | { readonly _tag: "Contains"; readonly value: unknown }
  | { readonly _tag: "FieldMatch"; readonly field: string; readonly matcher: Matcher }
  | { readonly _tag: "SomeMatch"; readonly matcher: Matcher }
  | { readonly _tag: "EveryMatch"; readonly matcher: Matcher }
  | { readonly _tag: "Size"; readonly matcher: Matcher };

/**
 * Single suspended self-reference, shared by every recursive position.
 * Factoring it out is the documented v4 idiom for recursive unions.
 */
const MatcherRef = Schema.suspend((): Schema.Codec<Matcher> => Matcher);

const Eq = Schema.TaggedStruct("Eq", { ref: ValueRef });
const Neq = Schema.TaggedStruct("Neq", { ref: ValueRef });
const Dominates = Schema.TaggedStruct("Dominates", { ref: ValueRef });
const In = Schema.TaggedStruct("In", { values: Schema.Array(Schema.Unknown) });
const Exists = Schema.TaggedStruct("Exists", {});
// `Schema.Finite`, not `Schema.Number`: a decoded policy is untrusted JSON
// (§7, ADR-QD-002), and JSON has no literal spelling for `Infinity` but
// `1e400` still decodes to it (see `gte`'s doc comment below). `Schema.Number`
// would let that bound through decode and defer entirely to the runtime
// finite check (`Compare.ts`'s `atLeastVerdict`/`belowVerdict`); `Schema.Finite`
// rejects it at the trust boundary instead, the same boundary-not-runtime
// preference `isSecurityLabel` (`SecurityLabel.ts`) makes for `level`. The
// runtime guard stays regardless — it is still what catches a *resolved
// attribute value* that decoded to `Infinity`, which this schema cannot see.
const Gte = Schema.TaggedStruct("Gte", { value: Schema.Finite });
const Lt = Schema.TaggedStruct("Lt", { value: Schema.Finite });
const Contains = Schema.TaggedStruct("Contains", { value: Schema.Unknown });
const FieldMatch = Schema.TaggedStruct("FieldMatch", {
  field: Schema.String,
  matcher: MatcherRef,
});
const SomeMatch = Schema.TaggedStruct("SomeMatch", { matcher: MatcherRef });
const EveryMatch = Schema.TaggedStruct("EveryMatch", { matcher: MatcherRef });
const Size = Schema.TaggedStruct("Size", { matcher: MatcherRef });

export const Matcher: Schema.Codec<Matcher> = Schema.Union([
  Eq,
  Neq,
  Dominates,
  In,
  Exists,
  Gte,
  Lt,
  Contains,
  FieldMatch,
  SomeMatch,
  EveryMatch,
  Size,
]);

// ---------------------------------------------------------------------------
// Constructors
// ---------------------------------------------------------------------------

/**
 * Attribute equals the referenced value.
 *
 * Compares with `===`, so an attribute resolved to `NaN` never equals
 * anything — including another `NaN`. `inArray` below compares with
 * `Array.prototype.includes` (SameValueZero), under which `NaN` DOES match
 * itself, so `inArray([x])` is not a drop-in replacement for `eq(literal(x))`
 * when `x` is `NaN`. Left as `===` deliberately rather than unified with
 * `inArray`: `predicate-sql` compiles `Eq` to SQL `=`, whose own NaN
 * comparison is likewise always false, and switching to SameValueZero here
 * would decouple in-process evaluation from what the compiled query actually
 * does. Pinned in `Matcher.test.ts`, not fixed.
 *
 * `===` also means object-valued operands compare by reference, not
 * structurally: two structurally equal but distinct objects are never
 * `eq`-equal. That is fail-closed for `Eq` (it simply never matches such a
 * pair), but the mirror-image `Neq` ALLOWS such a pair — a policy denying
 * `neq(literal({ id: "x" }))` matches every subject whose attribute is a
 * distinct object with the same shape, since `Neq` only guards `undefined`
 * (see `neq`'s doc comment below), not object identity. Left this way
 * deliberately, for the same SQL-parity reason as the `NaN` case above:
 * `predicate-sql` cannot render an object operand at all (`isSafeValue`,
 * INV-QD-047), so there is no compiled query for a structural comparison to
 * stay consistent with, and reference identity is what plain `===` already
 * gives for free. Both directions pinned in `Matcher.test.ts`.
 */
export const eq = (ref: ValueRef): Matcher => ({ _tag: "Eq", ref });
/**
 * Attribute does not equal the referenced value.
 *
 * `eq` and `neq` are both total: a `ValueRef` that cannot be resolved (a
 * typo'd `subject`/`resource` path, most commonly) resolves to `undefined`
 * rather than failing, the same way an unresolved `dominates` operand above
 * resolves to "not a `SecurityLabel`" rather than failing.
 *
 * Both now fail closed on that, symmetrically: `eq`/`neq` require **both**
 * resolved operands to be defined before comparing, so an absent operand —
 * on either side, including a genuinely missing attribute value, not only
 * an unresolved ref — denies rather than participating in the comparison.
 *
 * This was not always true for `neq`. `neq(ref)` against an unresolved `ref`
 * used to compare `value !== undefined`, which is `true` for every attribute
 * value that isn't itself `undefined` — a typo'd path ALLOWED.
 * `hasAttribute("state", neq(subject("stae")))` read as "state is not stae"
 * and was actually "always true" (CCR-QD-112). This supersedes an earlier
 * call (commit `dab09bc`, ".scratch/qadi-audit-fix/issues/118-eq-neq-unresolved-ref-asymmetry.md")
 * to document and pin the fail-open behavior as intentional rather than fix
 * it — that reasoning considered only the ref-resolution case ("no
 * resolution failure to surface... nothing for `neq` to deny because of")
 * and not BEH-QD-026's general "a reference that resolves to nothing
 * denies" requirement, `INV-QD-007`'s evidence claim (which this behavior
 * already contradicted), or `INV-QD-032`'s prior record of the identical
 * fail-open shape reaching production in `@qadi/http` (see
 * https://github.com/leaderiop/qadi/issues/36 for the fuller reasoning).
 * `Eq` had a milder version of the same gap: two absent operands compared
 * `undefined === undefined` and matched, treating two unknowns as equal to
 * each other. `exists()` is this DSL's purpose-built way to test for
 * absence; `Eq` no longer doubles as an implicit second one, so
 * `eq(literal(undefined))` no longer matches an absent value either. Pinned
 * in both directions in `Matcher.test.ts`.
 *
 * `null` is not `undefined` here: unlike `exists()`, which treats `null` as
 * absent, `eq`/`neq` guard only against `undefined` and compare `null` as an
 * ordinary operand — `eq(literal(null))` matches a `null` attribute, and
 * `neq(literal(null))` denies it. Deliberate: `exists()` answers "is this
 * present", `eq`/`neq` answer "does this equal that", and `null` is a
 * perfectly good answer to the second question even where it fails the first.
 */
export const neq = (ref: ValueRef): Matcher => ({ _tag: "Neq", ref });
/**
 * The attribute's security label **dominates** the referenced one — at least as
 * high, and at least as broad.
 *
 * The first matcher beyond `eq`/`neq` to take a `ValueRef`, and that is the
 * point: dominance relates two *live* values, which the numeric matchers cannot
 * do because `gte` and `lt` take a plain number.
 *
 * Both rules of Bell–LaPadula are this one comparison with the operands
 * exchanged — never a negation, which is why a boolean answer is safe here:
 *
 * ```ts
 * hasAttribute("clearance", dominates(resource("label")))        // no read up
 * hasResourceAttribute("label", dominates(subject("clearance"))) // no write down
 * ```
 *
 * Denies when either side is not a `SecurityLabel`. That is resolved data
 * behaving as resolved data always has — `gte(3)` on `undefined` is false too —
 * and not the missing-caller-argument case that `MissingAction` covers.
 */
export const dominates = (ref: ValueRef): Matcher => ({ _tag: "Dominates", ref });
/** Attribute is one of the listed values. */
export const inArray = (values: ReadonlyArray<unknown>): Matcher => ({ _tag: "In", values });
/**
 * Attribute is present and not null.
 *
 * `exists()` is this DSL's purpose-built absence test, and it treats `null`
 * as absence deliberately: `value !== undefined && value !== null`. `eq`/`neq`
 * do NOT extend that treatment to themselves — they guard only `undefined`
 * (an unresolved ref or a genuinely missing attribute), so a `null` attribute
 * is a real, comparable operand there, matchable by `eq(literal(null))` the
 * same as any other value. The two DSL primitives answer different questions
 * ("is this present" vs "does this equal that") and split on `null`
 * accordingly, rather than `exists()`'s notion of absence leaking into every
 * other matcher. Both directions pinned in `Matcher.test.ts`.
 */
export const exists = (): Matcher => ({ _tag: "Exists" });
/**
 * Numeric attribute is >= value.
 *
 * The bound is rejected at the schema boundary: {@link Gte}'s `value` field is
 * `Schema.Finite`, so a decoded `Matcher` can never carry a non-finite bound
 * in the first place, mirroring `SecurityLabel.isSecurityLabel`'s rejection of
 * `Infinity`/`NaN` levels. A `Matcher` crosses the same untrusted-JSON trust
 * boundary a `Policy` does (§7 of AGENTS.md, ADR-QD-002): JSON has no literal
 * spelling for `Infinity`, but `1e400` still decodes to it, so a bound built
 * by hand (as this constructor does, bypassing the schema) is exactly as
 * reachable as a `SecurityLabel` level is. The **resolved attribute value**
 * cannot be schema-checked this way — it comes back from an arbitrary
 * `AttributeResolver`, not from decoding a `Matcher` — so it is still checked
 * for finiteness at evaluation time (`Compare.ts`'s `atLeastVerdict`, which
 * `judgeMatcher`'s `Gte` arm applies). Left unguarded there, an `Infinity`-valued attribute would dominate
 * every finite bound via `>=` — the failure mode CCR-QD-116 closed (the value
 * side was unguarded until then, so an `Infinity`-valued attribute satisfied
 * every `gte(...)` bound regardless of the bound itself).
 */
export const gte = (value: number): Matcher => ({ _tag: "Gte", value });
/**
 * Numeric attribute is < value.
 *
 * See {@link gte} — both operands are checked the same way, for the same
 * reason.
 */
export const lt = (value: number): Matcher => ({ _tag: "Lt", value });
/**
 * Array or string attribute contains the value.
 *
 * String containment requires a same-kind (string) needle: `contains(1)`
 * against the string attribute `"1"` denies, with no numeric-to-string
 * coercion the way `Array.prototype.includes` doesn't require type matching
 * against array elements. See `containsValue` below.
 */
export const contains = (value: unknown): Matcher => ({ _tag: "Contains", value });
/** Applies a matcher to a nested field of an object attribute. */
export const fieldMatch = (field: string, matcher: Matcher): Matcher => ({
  _tag: "FieldMatch",
  field,
  matcher,
});
/** At least one element of an array attribute satisfies the matcher. */
export const someMatch = (matcher: Matcher): Matcher => ({ _tag: "SomeMatch", matcher });
/**
 * Every element of an array attribute satisfies the matcher.
 *
 * A present but empty array ALLOWS: `[].every(...)` is vacuously `true` in
 * JS regardless of the predicate, and `everyMatch` inherits that rather than
 * special-casing it away. This is the same vacuous-truth convention `allOf`
 * uses elsewhere in this codebase for an empty conjunction — deliberate, not
 * an oversight, though the two are NOT interchangeable: `everyMatch` still
 * DENIES an *absent* attribute (`Array.isArray(undefined)` is `false`, which
 * short-circuits before "every" gets a chance to be vacuous), so a present
 * `tags: []` and a missing `tags` are not equivalent inputs the way a reader
 * might expect. Pinned in `Matcher.test.ts`, both directions.
 */
export const everyMatch = (matcher: Matcher): Matcher => ({ _tag: "EveryMatch", matcher });
/** Applies a matcher to the length of an array or string attribute. */
export const size = (matcher: Matcher): Matcher => ({ _tag: "Size", matcher });

// ---------------------------------------------------------------------------
// Evaluation
// ---------------------------------------------------------------------------

/** True for a non-null object. Arrays included — `Size`/`SomeMatch` need them. */
const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null;

const lengthOf = (value: unknown): number | undefined => {
  if (Array.isArray(value)) return value.length;
  if (typeof value === "string") return value.length;
  return undefined;
};

const containsValue = (value: unknown, needle: unknown): boolean => {
  if (Array.isArray(value)) return value.includes(needle);
  if (typeof value === "string" && typeof needle === "string") return value.includes(needle);
  return false;
};

/**
 * How one comparison came out — `judgeMatcher`'s answer. Declared in `Compare.ts`
 * (internal), re-exported here as its public home so `judgeMatcher`'s signature
 * is nameable.
 */
export type { Verdict } from "./Compare.ts";

/**
 * Reads a dot-path out of a value. Declared in `Operand.ts` (internal),
 * re-exported here as its public home so `getByPath` stays where it always was.
 */
export { getByPath } from "./Operand.ts";

/** The subject, resource and action a matcher may reference. */
export interface MatcherContext {
  /** The subject's attributes. Its identity is `subjectId`, kept separate. */
  readonly subject: Readonly<Record<string, unknown>>;
  readonly subjectId: SubjectId;
  readonly resource: Readonly<Record<string, unknown>> | undefined;
  /** What the caller is doing. `undefined` when none was supplied. */
  readonly action: string | undefined;
}

/**
 * Known `ValueRef` dispatch sites (ED-03), so a fifth one is a deliberate,
 * reviewed addition rather than an accidental one nothing else names. Every
 * entry is exhaustive today — a new `ValueRef` tag is a compile error at all
 * four simultaneously — but that safety property says nothing about whether
 * a *new* dispatcher should exist; this ledger is what makes that a
 * conscious question instead of a silent accretion, the same discipline
 * `SWITCH_BUDGET` gives the four budgeted switches:
 *
 *   1. `resolveRef` below (this file) — evaluates a ref against live context.
 *   2. `refText` (`Explanation.ts`) — renders a ref for a human-readable
 *      explanation.
 *   3. the predicate translator's ref folder (`Predicate.ts`) — folds a ref
 *      to a SQL-independent constant or column reference.
 *   4. `refValue` (`@qadi/devtools`'s `Remedies.ts`) — synthesizes a witness
 *      value for a ref during remediation.
 *
 * A fifth, `refIsUnresolved` (`Evaluate.ts`), re-derived after the fact
 * whether a ref had resolved, so the denial reason could say which operand was
 * absent; `judgeMatcher`'s `Verdict` now says so directly, and it was deleted
 * (ARCH-08 T12). Update this list — and only this list, not the count anywhere
 * else — when adding one.
 */
const resolveRef = (ref: ValueRef, context: MatcherContext): unknown => {
  switch (ref._tag) {
    case "SubjectRef":
      return getByPathLocal(context.subject, ref.path);
    case "SubjectIdRef":
      return context.subjectId;
    case "ResourceRef":
      return getByPathLocal(context.resource, ref.path);
    case "ActionRef":
      return context.action;
    case "LiteralRef":
      return ref.value;
    default: {
      // Unreachable from TypeScript and from decoded JSON (`Schema.Union`
      // rejects an unknown tag at the boundary), but not merely decorative:
      // a hand-built, in-process `ValueRef` can still reach it (the vector
      // `Predicate.ts` itself calls out as real), and `const exhaustive: never
      // = ref` alone does NOT make that safe — `never`-typing a `const`
      // changes nothing about what it holds at runtime, so `return exhaustive`
      // would return the bogus `ref` object itself: truthy and never
      // `undefined`. `Eq`/`Neq`'s absent-operand guard (CCR-QD-112) checks
      // `other !== undefined`, which that object always satisfies — so
      // `Neq` would ALLOW for any resolved value that wasn't that exact
      // object, the identical fail-open shape CCR-QD-112 closed for an
      // unresolved *known* ref, reopened for an unrecognized one. Found by a
      // test forcing this branch (CM-07), not by inspection: the `never`
      // typing reads as a runtime guarantee it isn't. `void`ing the
      // exhaustiveness check and explicitly returning `undefined` keeps the
      // ONE thing `never`-typing genuinely buys — a new `ValueRef` tag still
      // fails to compile here — while making the actual runtime fallback
      // match what every doc comment on this function already claims it is.
      const exhaustive: never = ref;
      void exhaustive;
      return undefined;
    }
  }
};

/**
 * A matcher node's immediate children: the one wrapped matcher of
 * `FieldMatch`/`SomeMatch`/`EveryMatch`/`Size`, and none for the other eight.
 *
 * The per-tag structural fact {@link foldMatcher} folds over, and the one place
 * a new `Matcher` tag has to say whether it nests — `Match.tagsExhaustive`
 * makes a missed arm a compile error, so `referencesAction`,
 * `referencesResource` and `matcherDepth` stay in lockstep by construction
 * (SM-04/WZ-04).
 */
const matcherChildrenOf: (self: Matcher) => ReadonlyArray<Matcher> = Match.type<Matcher>().pipe(
  Match.tagsExhaustive({
    FieldMatch: (m) => [m.matcher],
    SomeMatch: (m) => [m.matcher],
    EveryMatch: (m) => [m.matcher],
    Size: (m) => [m.matcher],
    Eq: () => [],
    Neq: () => [],
    Dominates: () => [],
    In: () => [],
    Exists: () => [],
    Gte: () => [],
    Lt: () => [],
    Contains: () => [],
  }),
);

/** The value reference a matcher node itself carries, if its tag carries one. */
const refOf: (self: Matcher) => ValueRef | undefined = Match.type<Matcher>().pipe(
  Match.tagsExhaustive({
    Eq: (m) => m.ref,
    Neq: (m) => m.ref,
    Dominates: (m) => m.ref,
    FieldMatch: () => undefined,
    SomeMatch: () => undefined,
    EveryMatch: () => undefined,
    Size: () => undefined,
    In: () => undefined,
    Exists: () => undefined,
    Gte: () => undefined,
    Lt: () => undefined,
    Contains: () => undefined,
  }),
);

/**
 * Folds a matcher bottom-up, without native recursion.
 *
 * `combine` receives a node and the results for its children, in
 * `matcherChildrenOf` order. The `Matcher` twin of `foldPolicy`: a thin adapter
 * over the internal `TreeFold.ts`. A matcher assembled in process has no decode
 * bound either, and every walker over one used to recurse natively — so
 * `referencesAction(size^10000(eq(action())))` threw a raw `RangeError`
 * (ARCH-02 N2).
 *
 * Use this for a fold that treats children alike (count, max, any); a fold that
 * reads a wrapper's one child by position belongs on {@link foldMatcherCases}.
 */
export const foldMatcher = <R>(
  self: Matcher,
  combine: (node: Matcher, children: ReadonlyArray<R>) => R,
): R => foldTree(self, matcherChildrenOf, combine);

type MatcherOf<T extends Matcher["_tag"]> = Extract<Matcher, { readonly _tag: T }>;

/** The eight `Matcher` tags that wrap nothing. */
export type LeafMatcher = Exclude<
  Matcher,
  { readonly _tag: "FieldMatch" | "SomeMatch" | "EveryMatch" | "Size" }
>;

/**
 * One arm per `Matcher` tag: a leaf receives its node, a wrapper
 * (`FieldMatch`/`SomeMatch`/`EveryMatch`/`Size`) its node and its one wrapped
 * matcher's result as `R`.
 *
 * The `Matcher` twin of `PolicyCases` (`Policy.ts`): the arity is the type, so a
 * missing arm is TS2741 and a wrapper arm that treats its child as an array is
 * TS2339 (ARCH-17).
 */
export interface MatcherCases<R> {
  readonly Eq: (node: MatcherOf<"Eq">) => R;
  readonly Neq: (node: MatcherOf<"Neq">) => R;
  readonly Dominates: (node: MatcherOf<"Dominates">) => R;
  readonly In: (node: MatcherOf<"In">) => R;
  readonly Exists: (node: MatcherOf<"Exists">) => R;
  readonly Gte: (node: MatcherOf<"Gte">) => R;
  readonly Lt: (node: MatcherOf<"Lt">) => R;
  readonly Contains: (node: MatcherOf<"Contains">) => R;
  readonly FieldMatch: (node: MatcherOf<"FieldMatch">, child: R) => R;
  readonly SomeMatch: (node: MatcherOf<"SomeMatch">, child: R) => R;
  readonly EveryMatch: (node: MatcherOf<"EveryMatch">, child: R) => R;
  readonly Size: (node: MatcherOf<"Size">, child: R) => R;
}

/**
 * The eight leaf arms of {@link MatcherCases}, every one computed by `f`.
 *
 * For a consumer whose leaves are uniform; a new leaf tag is a compile error
 * here (TS2741).
 */
export const leafMatcherCases = <R>(
  f: (node: LeafMatcher) => R,
): Pick<MatcherCases<R>, LeafMatcher["_tag"]> => ({
  Eq: f,
  Neq: f,
  Dominates: f,
  In: f,
  Exists: f,
  Gte: f,
  Lt: f,
  Contains: f,
});

type MatcherStep = <R>(cases: MatcherCases<R>, resultOf: (child: Matcher) => R) => R;

/**
 * Reads exactly what `matcherChildrenOf` lists, in the shape each tag gives it.
 *
 * The partner of `matcherChildrenOf`; `Matcher.test.ts`'s lockstep property keeps
 * the two in agreement.
 */
const matcherStep: (node: Matcher) => MatcherStep = Match.type<Matcher>().pipe(
  Match.tagsExhaustive({
    Eq: (m): MatcherStep => (cases) => cases.Eq(m),
    Neq: (m): MatcherStep => (cases) => cases.Neq(m),
    Dominates: (m): MatcherStep => (cases) => cases.Dominates(m),
    In: (m): MatcherStep => (cases) => cases.In(m),
    Exists: (m): MatcherStep => (cases) => cases.Exists(m),
    Gte: (m): MatcherStep => (cases) => cases.Gte(m),
    Lt: (m): MatcherStep => (cases) => cases.Lt(m),
    Contains: (m): MatcherStep => (cases) => cases.Contains(m),
    FieldMatch: (m): MatcherStep => (cases, resultOf) => cases.FieldMatch(m, resultOf(m.matcher)),
    SomeMatch: (m): MatcherStep => (cases, resultOf) => cases.SomeMatch(m, resultOf(m.matcher)),
    EveryMatch: (m): MatcherStep => (cases, resultOf) => cases.EveryMatch(m, resultOf(m.matcher)),
    Size: (m): MatcherStep => (cases, resultOf) => cases.Size(m, resultOf(m.matcher)),
  }),
);

/**
 * Folds a matcher bottom-up with one arm per tag, each wrapper receiving its one
 * wrapped matcher's result as `R`.
 *
 * The same loop as {@link foldMatcher} — stack-safe, shared subtrees fold once,
 * a cycle throws — with the arity checked by the compiler rather than by an
 * one-child throw (ARCH-17). Use {@link foldMatcher} for a
 * fold that treats children alike.
 */
export const foldMatcherCases = <R>(self: Matcher, cases: MatcherCases<R>): R =>
  foldTreeBy<Matcher, R>(self, matcherChildrenOf, (node, resultOf) =>
    matcherStep(node)(cases, resultOf),
  );

const isTrue = (value: boolean): boolean => value;

/**
 * How deeply a matcher nests: a leaf is `0` and each wrapper adds one.
 *
 * Counted the way {@link evaluateMatcher} recurses — one level per
 * `FieldMatch`/`SomeMatch`/`EveryMatch`/`Size` — so the number bounds the
 * evaluator's native recursion over the matcher. `policyDepth` adds it for a
 * matcher-bearing leaf (ARCH-02 D-02-f).
 */
export const matcherDepth = (self: Matcher): number =>
  foldMatcher<number>(self, (_node, children) => {
    let deepest = 0;
    for (const depth of children) if (depth > deepest) deepest = depth;
    return children.length === 0 ? 0 : 1 + deepest;
  });

/**
 * Builds a "does this matcher reference `leafTag` anywhere within it" walker.
 *
 * `referencesAction` and `referencesResource` below are this walker applied to
 * `"ActionRef"` and `"ResourceRef"` respectively — the two vary together by
 * construction (SM-04/WZ-04: every new `Matcher` tag needs an arm in both, in
 * lockstep, forever), so one parameterized tree walk replaces two copies that
 * could only ever drift by accident. Built once per call, at module scope
 * below — `matcherChildrenOf` and `refOf` make a missed tag a compile error for
 * both resulting walkers, and folding through {@link foldMatcher} makes them
 * stack-safe.
 */
const referencesRef =
  (leafTag: "ActionRef" | "ResourceRef"): ((self: Matcher) => boolean) =>
  (self) =>
    foldMatcher<boolean>(self, (node, children) => refOf(node)?._tag === leafTag || children.some(isTrue));

/**
 * True when a matcher reads the action anywhere within it.
 *
 * The evaluator asks this *before* running the matcher. `evaluateMatcher` is
 * total — it cannot fail — so an absent action would otherwise resolve to
 * `undefined`, match nothing, and be reported as a denial. A caller who forgot
 * to pass the action would then read that as "not authorized" rather than as
 * the wiring error it is (INV-QD-011).
 */
export const referencesAction: (self: Matcher) => boolean = referencesRef("ActionRef");

/**
 * True when a matcher reads the resource anywhere within it.
 *
 * Asked by the predicate translator rather than the evaluator, and for the
 * mirror-image reason. A matcher that reads the resource compares against a
 * *column*, and a translator that folded it against the absent resource would
 * emit a filter built from `undefined` — a silent widening or narrowing with no
 * error to announce it (ADR-QD-024).
 */
export const referencesResource: (self: Matcher) => boolean = referencesRef("ResourceRef");

/**
 * Every resource path a matcher reads, in walk order and with repeats.
 *
 * The same walk as {@link referencesResource}, collecting each `ResourceRef`'s `path`
 * instead of answering a boolean. Package-private: `ResourceProjection.ts` reads it
 * to say which keys of a resource a policy can see, and a path is not a public
 * vocabulary.
 */
export const resourcePathsOf = (self: Matcher): ReadonlyArray<string> =>
  foldMatcher<ReadonlyArray<string>>(self, (node, children) => {
    const ref = refOf(node);
    return ref?._tag === "ResourceRef" ? [ref.path, ...children.flat()] : children.flat();
  });

/*
 * Module-local bindings of `Compare.ts`'s verdicts and `Operand.ts`'s reads, read
 * once at load. The matcher switch runs once per node per evaluation, and under a module runner
 * that turns each imported binding into a getter (vitest's, which `pnpm bench`
 * uses) a direct call paid that getter on every node: `Compare.bench.ts`
 * measured `judgeMatcher` at ~2.4x the old `evaluateMatcher` per leaf until these
 * were added (ARCH-08 T8, D-08-c). They are the same function objects, so the
 * rules still have one definition.
 */
const equalsLocal = equalsVerdict;
const differsLocal = differsVerdict;
const dominatesLocal = dominatesVerdict;
const memberLocal = memberVerdict;
const atLeastLocal = atLeastVerdict;
const belowLocal = belowVerdict;
const holdsLocal = holds;
const undeterminedLocal = VERDICT_UNDETERMINED;
const getByPathLocal = getByPath;
const ownValueLocal = ownValue;

/**
 * How a matcher came out against a value: a `Verdict`, not just whether it held.
 *
 * The leaf arms (`Eq`, `Neq`, `Dominates`, `In`, `Gte`, `Lt`) are `Compare.ts`'s
 * verdicts, the one statement of what each comparison means, shared with
 * `evaluatePredicate` — so a primitive matcher and its predicate leaf are one
 * function (INV-QD-091). The structural arms say only what they themselves know:
 * `ValueAbsent` when their own value is `undefined`, `Incomparable` when it is the
 * wrong shape. Otherwise a composite carries an inner `ReferenceAbsent` or
 * `Incomparable` out as its own verdict, so a `FieldMatch` over a missing reference
 * is `ReferenceAbsent`, and reads an inner `ValueAbsent` (a missing field or
 * element) as `NotHeld`: that one is an answer (ADR-QD-215).
 *
 * The evaluator calls this once per matcher-bearing leaf and reads both the
 * decision and the denial reason from the verdict, rather than re-deriving which
 * operand was missing after a boolean came back (ADR-QD-091).
 *
 * Pure and synchronous: matchers never perform I/O, so they need no Effect.
 * Attribute *resolution* may be effectful, but that happens before this point.
 */
export const judgeMatcher = (self: Matcher, value: unknown, context: MatcherContext): Verdict => {
  // Budgeted switch #4 of 4 (AGENTS.md §5a, SWITCH_BUDGET in
  // scripts/check-house-style.mjs) — a per-node dispatch, so `Match` costs
  // 1.6-2.4x more here (ADR-QD-034). No `default: never` guard: the `Verdict`
  // return type already makes a missed arm TS2366 (see `resolveRef` above for
  // the sibling case where the return type can't do that and the guard is
  // load-bearing instead).
  switch (self._tag) {
    // Every primitive rule — absent operands (CCR-QD-112), finite operands on
    // both sides of a range (CCR-QD-116, CCR-QD-120, CCR-QD-172), strict versus
    // SameValueZero equality — is `Compare.ts`'s, stated once there.
    case "Eq":
      return equalsLocal(value, resolveRef(self.ref, context));
    case "Neq":
      return differsLocal(value, resolveRef(self.ref, context));
    case "Dominates":
      return dominatesLocal(value, resolveRef(self.ref, context));
    case "In":
      return memberLocal(value, self.values);
    case "Exists":
      return value === undefined ? "ValueAbsent" : value === null ? "NotHeld" : "Held";
    case "Gte":
      return atLeastLocal(value, self.value);
    case "Lt":
      return belowLocal(value, self.value);
    case "Contains":
      return value === undefined
        ? "ValueAbsent"
        : !Array.isArray(value) && typeof value !== "string"
          ? "Incomparable"
          : containsValue(value, self.value)
            ? "Held"
            : "NotHeld";
    case "FieldMatch":
      return value === undefined
        ? "ValueAbsent"
        : !isObject(value)
          ? "Incomparable"
          : carryOut(judgeMatcher(self.matcher, ownValueLocal(value, self.field), context));
    case "SomeMatch":
      return value === undefined
        ? "ValueAbsent"
        : !Array.isArray(value)
          ? "Incomparable"
          : someVerdict(self.matcher, value, context);
    case "EveryMatch":
      return value === undefined
        ? "ValueAbsent"
        : !Array.isArray(value)
          ? "Incomparable"
          : everyVerdict(self.matcher, value, context);
    case "Size": {
      if (value === undefined) return "ValueAbsent";
      const length = lengthOf(value);
      return length === undefined
        ? "Incomparable"
        : carryOut(judgeMatcher(self.matcher, length, context));
    }
  }
};

/**
 * A composite's verdict from its one inner verdict: an open one carries out, any
 * other is `Held` or `NotHeld`, so an inner `ValueAbsent` is an answer (ADR-QD-215).
 */
const carryOut = (inner: Verdict): Verdict =>
  undeterminedLocal[inner] ? inner : holdsLocal(inner) ? "Held" : "NotHeld";

/**
 * `someMatch` over an array: `Held` at the first held element, otherwise the first
 * open verdict in element order, otherwise `NotHeld` (so `[]` is `NotHeld`).
 *
 * An indexed loop and not `Array.prototype.some`: it must say which verdict decided,
 * and it runs once per element on the per-node path, where a closure per call cost
 * what the module-local bindings above exist to avoid. No installed `effect` helper
 * keeps the first open verdict while stopping at the first held one in a single pass
 * (`Array.findFirst` allocates an `Option`; `Array.some` returns a boolean).
 */
const someVerdict = (matcher: Matcher, values: ReadonlyArray<unknown>, context: MatcherContext): Verdict => {
  let open: Verdict = "NotHeld";
  // No hole guard: a hole reads `undefined`, every arm answers that `ValueAbsent`, and
  // `ValueAbsent` neither holds nor opens, so a hole is skipped as `Array.prototype.some` did.
  for (let i = 0; i < values.length; i++) {
    const verdict = judgeMatcher(matcher, values[i], context);
    if (holdsLocal(verdict)) return "Held";
    if (open === "NotHeld" && undeterminedLocal[verdict]) open = verdict;
  }
  return open;
};

/**
 * `everyMatch` over an array: `NotHeld` at the first established non-holding
 * element, otherwise the first open verdict in element order, otherwise `Held` (so
 * `[]` is `Held`). An indexed loop for the reason {@link someVerdict} gives.
 */
const everyVerdict = (matcher: Matcher, values: ReadonlyArray<unknown>, context: MatcherContext): Verdict => {
  let open: Verdict = "Held";
  // `!==` and not `<`: behind the hole guard, a bound of `<=` would read one index past
  // the end as a hole and skip it, a change no test could see.
  for (let i = 0; i !== values.length; i++) {
    if (!(i in values)) continue; // a hole is not an element: `Array.prototype.every` skipped it
    const verdict = judgeMatcher(matcher, values[i], context);
    if (undeterminedLocal[verdict]) {
      if (open === "Held") open = verdict;
    } else if (!holdsLocal(verdict)) return "NotHeld";
  }
  return open;
};

/**
 * Evaluates a matcher against a value: whether {@link judgeMatcher}'s verdict
 * holds.
 *
 * Pure and synchronous: matchers never perform I/O, so they need no Effect.
 * Attribute *resolution* may be effectful, but that happens before this point.
 */
export const evaluateMatcher = (self: Matcher, value: unknown, context: MatcherContext): boolean =>
  holdsLocal(judgeMatcher(self, value, context));
