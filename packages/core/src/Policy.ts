/**
 * The policy algebraic data type.
 *
 * The type and the schema are a single definition, not two maintained
 * independently: `Policy`/`PolicyEncoded` are hand-written first — a
 * recursive type needs a named declaration to close the `Schema.suspend`
 * loop — and the `Schema.TaggedStruct` variants below are then built and
 * type-asserted against them, so the JSON codec cannot drift from the type.
 * This is the central design decision of the library (ADR-QD-002).
 *
 * The predecessor maintained the type in one file and a hand-written
 * serializer/deserializer in two others. They drifted: `fieldStrategy` was
 * never written to JSON, so a policy stored and reloaded silently narrowed
 * field-level visibility. Deriving both artefacts from one definition makes
 * that class of defect unrepresentable.
 *
 * `fieldStrategy` is therefore **required**, not optional — an omitted optional
 * field is exactly what went missing before.
 */
import * as Brand from "effect/Brand";
import * as Data from "effect/Data";
import * as Effect from "effect/Effect";
import * as Match from "effect/Match";
import * as Schema from "effect/Schema";
import { Matcher, matcherDepth } from "./Matcher.ts";
import { Obligation } from "./Obligation.ts";
import type { Permission } from "./Permission.ts";
import { PermissionSchema, SEGMENT_PATTERN } from "./Permission.ts";
import type { Arity, ChildArms, POLICY_ARITY } from "./PolicyArity.ts";
import type { SignatureMeaning } from "./Signature.ts";
import { foldTree, foldTreeBy } from "./TreeFold.ts";
import type { UntrustedRefusal, UntrustedValueRefusal } from "./UntrustedDecode.ts";
import { untrustedDecoder } from "./UntrustedDecode.ts";

/**
 * The default recursion bound for walking a `Policy` tree, shared by both
 * interpreters — `Walk.ts`'s `evaluateNode` and `Predicate.ts`'s
 * `compile` — rather than each declaring its own copy of the same
 * literal. `Predicate.ts`'s own header comment calls "the two interpreters
 * must agree" load-bearing (INV-QD-018); a `maxDepth` default that could
 * silently drift between them would be exactly the kind of disagreement
 * that property is meant to rule out.
 */
export const DEFAULT_MAX_DEPTH = 64;

// ---------------------------------------------------------------------------
// Field visibility strategy
// ---------------------------------------------------------------------------

/**
 * How a composite policy merges the visible-field sets of its children.
 *
 * `undefined` field sets mean "all fields", the top of the lattice, so
 * intersecting with them is identity.
 *
 * - `Intersection` — visible in *every* allowing child (least privilege)
 * - `Union` — visible in *any* allowing child; forces full evaluation
 * - `First` — the first allowing child's set; short-circuits
 *
 * What each value *means* — its merge, and the laws `ShortCircuit.ts` and
 * `Simplify.ts` read — is one row of `FieldLattice.ts`'s law table, and a
 * value outside the union (in-process only; decode rejects it) grants no
 * fields (ADR-QD-092).
 */
export const FieldStrategy = Schema.Literals(["Intersection", "Union", "First"]);
export type FieldStrategy = typeof FieldStrategy.Type;

/**
 * Which past events a history policy asks about.
 *
 * - `Resource` — this subject, this event, *this resource*. Needs `resource.id`.
 * - `Any` — this subject, this event, ever, whatever the resource.
 *
 * Required rather than optional for the reason `fieldStrategy` is: an omitted
 * optional field is exactly what went missing in the predecessor, and the
 * difference between the two here is the difference between "you approved this
 * invoice" and "you have ever approved anything".
 */
export const HistoryScope = Schema.Literals(["Resource", "Any"]);
export type HistoryScope = typeof HistoryScope.Type;

// ---------------------------------------------------------------------------
// Rule lists
// ---------------------------------------------------------------------------

/**
 * How a rule list resolves the rules that applied.
 *
 * Exactly one rule decides under each (ADR-QD-023):
 *
 * - `FirstApplicable` — the first rule that applies
 * - `DenyOverrides` — the first applying `Deny`; failing that, the first
 *   applying `Permit`
 * - `PermitOverrides` — the first applying `Permit`; failing that, the first
 *   applying `Deny`
 */
export const Combining = Schema.Literals([
  "FirstApplicable",
  "DenyOverrides",
  "PermitOverrides",
]);
export type Combining = typeof Combining.Type;

/** What it means for a rule to apply. */
export const RuleEffect = Schema.Literals(["Permit", "Deny"]);
export type RuleEffect = typeof RuleEffect.Type;

const RULE_EFFECTS: Record<RuleEffect, true> = { Permit: true, Deny: true };

/**
 * Whether `value` is one of the closed union's rule effects.
 *
 * A bare lookup reads an inherited member for a key `Object.prototype` supplies
 * (`"toString"`, `"constructor"`), so membership goes through `Object.hasOwn`
 * over the module's own table, the idiom `isCombining` follows (CCR-QD-174). A
 * value that is not a string at all is outside the union too. `Explanation.ts`
 * reads it to name an out-of-union effect rather than lower-case it.
 */
export const isRuleEffect = (value: unknown): value is RuleEffect =>
  typeof value === "string" && Object.hasOwn(RULE_EFFECTS, value);

/**
 * The effect a rule row is evaluated as: `Permit` for `"Permit"`, `Deny` for any
 * other value.
 *
 * Decode rejects such a value (ADR-QD-006), so only a policy built in process
 * carries one. `Deny` is the member that cannot permit what the author's lost
 * value might have refused, the rule `effectiveCombining` and the field
 * lattice's fail-closed row already follow (CCR-QD-174, ADR-QD-092, ADR-QD-213).
 * Strict equality against one literal is already safe for prototype keys and
 * non-strings, so it needs no table. The walk's two comparisons, `toPredicate`'s
 * plan, `explain`, `foldAligned` and `@qadi/devtools`' remedies read it, which is
 * why it is public while `effectiveCombining` stays package-private (devtools
 * reads effects and `AlignedNode.precedence`, never the combining).
 */
export const effectiveEffect = (effect: RuleEffect): RuleEffect =>
  effect === "Permit" ? "Permit" : "Deny";

/**
 * One row of a rule table.
 *
 * The `condition` is evaluated for **applicability**, not outcome: allowing
 * means "this rule applies", and `effect` says what applying means. That second
 * bit is the whole of E3 — boolean composition has one bit per child and so
 * cannot distinguish "did not apply" from "applied, and said no".
 */
export interface Rule {
  readonly condition: Policy;
  readonly effect: RuleEffect;
}

// ---------------------------------------------------------------------------
// Branded domain strings
// ---------------------------------------------------------------------------

/**
 * `role`, `event`, `relation`, `action`, and `label` were plain, mutually
 * interchangeable `string`s — `hasRole("doc:write")` type-checked. `Permission`
 * alone was structured. Each gets its own brand here, validated the same way
 * `Permission`'s segments are (non-empty, no `:` — {@link SEGMENT_PATTERN}),
 * so a malformed value is rejected when a `Policy` is decoded from untrusted
 * JSON, not just when one is hand-constructed in already-typechecked source.
 *
 * `Schema.brand` adds no runtime check by itself — the `.check` before it is
 * what makes this real validation, not just a compile-time tag.
 *
 * `HasAttribute`/`HasResourceAttribute`'s `attribute` is **deliberately not
 * branded here**, unlike its five siblings above. Each of those names a
 * closed-ish, policy-authored vocabulary — a fixed set of roles, actions,
 * events, relations, labels a deployment defines — so nominal, colon-free
 * validation genuinely constrains it. `attribute` names a key into an open,
 * caller-defined namespace resolved through `AttributeResolver` or a
 * resource's own record; qadi has no basis for judging one attribute name
 * valid and another not, so `SEGMENT_PATTERN` would reject legitimate
 * attribute names (a `:`-containing namespaced key, say) for no real safety
 * gain. Left as plain `string` on purpose, not by omission.
 */
/**
 * The schema every brand below shares — only the tag differs. Each brand applies
 * `Schema.brand` to this with its own string literal: since effect 4.0.0 the tag must be a single
 * literal the compiler can see (`EnsureSingleBrandKey`), which a generic helper parameter cannot
 * prove.
 */
const segmentSchema = Schema.String.check(Schema.isPattern(SEGMENT_PATTERN));

export const RoleName = segmentSchema.pipe(Schema.brand("RoleName"));
export type RoleName = typeof RoleName.Type;

export const ActionName = segmentSchema.pipe(Schema.brand("ActionName"));
export type ActionName = typeof ActionName.Type;

export const EventName = segmentSchema.pipe(Schema.brand("EventName"));
export type EventName = typeof EventName.Type;

export const RelationName = segmentSchema.pipe(Schema.brand("RelationName"));
export type RelationName = typeof RelationName.Type;

export const LabelName = segmentSchema.pipe(Schema.brand("LabelName"));
export type LabelName = typeof LabelName.Type;

/**
 * Total, non-validating constructor for `RoleName` — exported, unlike its
 * four siblings below, because `AuthSubject.ts` needs the identical
 * construction.
 *
 * Every smart constructor below (`hasRole`, `hasAction`, …) stays **total**,
 * exactly like `permission()` in `Permission.ts`: it accepts a plain `string`
 * and never fails. `Schema`'s own `.make()` on a checked-and-branded schema
 * *does* run the check and can throw — confirmed empirically, not assumed —
 * so it is the wrong tool for a constructor that must not throw.
 * `Brand.nominal` is: it performs no validation at all and just tags the
 * value, which is exactly the guarantee a smart constructor calling it can
 * keep. Real validation still happens, just only at the `Schema` decode
 * boundary these brands are also wired into above.
 *
 * `subject.roles.has(policy.role)` (`Walk.ts`) only type-checks as a
 * comparison of the same brand on both sides if subject role names are
 * constructed the same way `hasRole` builds `policy.role`. A second,
 * independent `Brand.nominal<RoleName>()` call in `AuthSubject.ts` would
 * behave identically today (the constructor performs no validation, so there
 * is nothing for two calls to disagree on) but would give a future change to
 * how `RoleName` is constructed no compiler-enforced reason to reach both
 * call sites.
 */
export const makeRoleName = Brand.nominal<RoleName>();
const makeActionName = Brand.nominal<ActionName>();
const makeEventName = Brand.nominal<EventName>();
const makeRelationName = Brand.nominal<RelationName>();
const makeLabelName = Brand.nominal<LabelName>();

// ---------------------------------------------------------------------------
// The policy union
// ---------------------------------------------------------------------------

export type Policy =
  | {
      readonly _tag: "HasPermission";
      readonly permission: Permission;
      readonly fields?: ReadonlyArray<string> | undefined;
    }
  | {
      readonly _tag: "HasRole";
      readonly role: RoleName;
      readonly fields?: ReadonlyArray<string> | undefined;
    }
  | {
      readonly _tag: "HasAttribute";
      readonly attribute: string;
      readonly matcher: Matcher;
      readonly fields?: ReadonlyArray<string> | undefined;
    }
  | {
      readonly _tag: "HasResourceAttribute";
      readonly attribute: string;
      readonly matcher: Matcher;
      readonly fields?: ReadonlyArray<string> | undefined;
    }
  | {
      readonly _tag: "HasRelationship";
      readonly relation: RelationName;
      readonly depth?: number | undefined;
      readonly fields?: ReadonlyArray<string> | undefined;
    }
  | {
      readonly _tag: "HasAction";
      readonly action: ActionName;
      readonly fields?: ReadonlyArray<string> | undefined;
    }
  | {
      readonly _tag: "HasActed";
      readonly event: EventName;
      readonly scope: HistoryScope;
      readonly fields?: ReadonlyArray<string> | undefined;
    }
  | {
      readonly _tag: "HasNotActed";
      readonly event: EventName;
      readonly scope: HistoryScope;
      readonly fields?: ReadonlyArray<string> | undefined;
    }
  | {
      readonly _tag: "HasCustom";
      readonly name: string;
      readonly params?: unknown;
      readonly fields?: ReadonlyArray<string> | undefined;
    }
  | {
      readonly _tag: "HasSignature";
      readonly meaning: string;
      readonly signerRole?: string | undefined;
      readonly scope: HistoryScope;
      readonly fields?: ReadonlyArray<string> | undefined;
    }
  | {
      readonly _tag: "AllOf";
      readonly policies: ReadonlyArray<Policy>;
      readonly fieldStrategy: FieldStrategy;
    }
  | {
      readonly _tag: "AnyOf";
      readonly policies: ReadonlyArray<Policy>;
      readonly fieldStrategy: FieldStrategy;
    }
  | {
      readonly _tag: "Rules";
      readonly rules: ReadonlyArray<Rule>;
      readonly combining: Combining;
    }
  | { readonly _tag: "Not"; readonly policy: Policy }
  | { readonly _tag: "Obliged"; readonly obligation: Obligation; readonly policy: Policy }
  | { readonly _tag: "Labeled"; readonly label: LabelName; readonly policy: Policy };

/**
 * The wire shape of a {@link Rule} — `condition` is a {@link PolicyEncoded},
 * not a `Policy`, for the same reason `PolicyEncoded` exists at all.
 */
export interface RuleEncoded {
  readonly condition: PolicyEncoded;
  readonly effect: RuleEffect;
}

/**
 * {@link Policy}'s JSON wire shape — identical except that `role`, `event`,
 * `relation`, `action`, and `label` are plain `string`, not the branded types
 * `Policy` carries in memory. A brand is compile-time-only type metadata; it
 * cannot and does not survive a JSON round trip, so `Schema.Codec`'s encoded
 * type parameter has to say so explicitly rather than claim (wrongly) that
 * decoding a `Policy` back out of JSON produces the exact same type as the
 * one that was encoded.
 */
export type PolicyEncoded =
  | {
      readonly _tag: "HasPermission";
      readonly permission: Permission;
      readonly fields?: ReadonlyArray<string> | undefined;
    }
  | {
      readonly _tag: "HasRole";
      readonly role: string;
      readonly fields?: ReadonlyArray<string> | undefined;
    }
  | {
      readonly _tag: "HasAttribute";
      readonly attribute: string;
      readonly matcher: Matcher;
      readonly fields?: ReadonlyArray<string> | undefined;
    }
  | {
      readonly _tag: "HasResourceAttribute";
      readonly attribute: string;
      readonly matcher: Matcher;
      readonly fields?: ReadonlyArray<string> | undefined;
    }
  | {
      readonly _tag: "HasRelationship";
      readonly relation: string;
      readonly depth?: number | undefined;
      readonly fields?: ReadonlyArray<string> | undefined;
    }
  | {
      readonly _tag: "HasAction";
      readonly action: string;
      readonly fields?: ReadonlyArray<string> | undefined;
    }
  | {
      readonly _tag: "HasActed";
      readonly event: string;
      readonly scope: HistoryScope;
      readonly fields?: ReadonlyArray<string> | undefined;
    }
  | {
      readonly _tag: "HasNotActed";
      readonly event: string;
      readonly scope: HistoryScope;
      readonly fields?: ReadonlyArray<string> | undefined;
    }
  | {
      readonly _tag: "HasCustom";
      readonly name: string;
      readonly params?: unknown;
      readonly fields?: ReadonlyArray<string> | undefined;
    }
  | {
      readonly _tag: "HasSignature";
      readonly meaning: string;
      readonly signerRole?: string | undefined;
      readonly scope: HistoryScope;
      readonly fields?: ReadonlyArray<string> | undefined;
    }
  | {
      readonly _tag: "AllOf";
      readonly policies: ReadonlyArray<PolicyEncoded>;
      readonly fieldStrategy: FieldStrategy;
    }
  | {
      readonly _tag: "AnyOf";
      readonly policies: ReadonlyArray<PolicyEncoded>;
      readonly fieldStrategy: FieldStrategy;
    }
  | {
      readonly _tag: "Rules";
      readonly rules: ReadonlyArray<RuleEncoded>;
      readonly combining: Combining;
    }
  | { readonly _tag: "Not"; readonly policy: PolicyEncoded }
  | { readonly _tag: "Obliged"; readonly obligation: Obligation; readonly policy: PolicyEncoded }
  | { readonly _tag: "Labeled"; readonly label: string; readonly policy: PolicyEncoded };

/** Single suspended self-reference shared by every recursive position. */
const PolicyRef = Schema.suspend((): Schema.Codec<Policy, PolicyEncoded> => Policy);

const Fields = Schema.optional(Schema.Array(Schema.String));

const HasPermission = Schema.TaggedStruct("HasPermission", {
  permission: PermissionSchema,
  fields: Fields,
});

const HasRole = Schema.TaggedStruct("HasRole", { role: RoleName, fields: Fields });

const HasAttribute = Schema.TaggedStruct("HasAttribute", {
  attribute: Schema.String,
  matcher: Matcher,
  fields: Fields,
});

const HasResourceAttribute = Schema.TaggedStruct("HasResourceAttribute", {
  attribute: Schema.String,
  matcher: Matcher,
  fields: Fields,
});

/**
 * `HasRelationship.depth`'s wire type: a non-negative integer, capped at
 * {@link DEFAULT_MAX_DEPTH}.
 *
 * `Schema.Int`, not `Schema.Number`, for the same trust-boundary reason
 * `Matcher.ts`'s `Gte`/`Lt` use `Schema.Finite` over `Schema.Number`: a
 * decoded policy is untrusted JSON (§7, ADR-QD-002), and a bare `Number`
 * would let `1e308`, a negative value, or — through `fromJsonValue`'s
 * plain-value path — `NaN`/`Infinity` all decode successfully, deferring
 * entirely to `RelationshipResolver.ts`'s runtime `clampRelationshipDepth`.
 * `Schema.Int` rejects non-finite and fractional depths at the boundary instead;
 * the `isBetween` bound rejects out-of-range ones the same way. Reusing
 * `DEFAULT_MAX_DEPTH` rather than inventing a second bound: nothing argues a
 * relationship graph should be walked deeper than a policy tree is ever
 * allowed to be — `RelationshipResolver.ts`'s own `MAX_RELATIONSHIP_DEPTH`
 * already reuses it for the identical reason.
 *
 * `clampRelationshipDepth` stays in `RelationshipResolver.ts` as
 * defense-in-depth: this schema only runs on the decode path, so a policy built
 * in memory through `hasRelationship("owner", { depth: -5 })` (the smart
 * constructors are deliberately total, per `makeRoleName`'s comment above)
 * never reaches this check and still needs a runtime guard before it becomes
 * resolver fuel.
 */
export const RelationshipDepth = Schema.Int.check(
  Schema.isBetween({ minimum: 0, maximum: DEFAULT_MAX_DEPTH }),
);

const HasRelationship = Schema.TaggedStruct("HasRelationship", {
  relation: RelationName,
  depth: Schema.optional(RelationshipDepth),
  fields: Fields,
});

const HasAction = Schema.TaggedStruct("HasAction", {
  action: ActionName,
  fields: Fields,
});

const HasActed = Schema.TaggedStruct("HasActed", {
  event: EventName,
  scope: HistoryScope,
  fields: Fields,
});

const HasNotActed = Schema.TaggedStruct("HasNotActed", {
  event: EventName,
  scope: HistoryScope,
  fields: Fields,
});

/**
 * A named, externally-registered predicate — the escape hatch for logic the
 * matchers above cannot express (ADR-QD-055). `name` is deliberately plain,
 * unbranded `string`, for the same reason `attribute` is on `HasAttribute`:
 * it names a key into an open, caller-defined registry, not a closed
 * vocabulary this library defines.
 */
const HasCustom = Schema.TaggedStruct("HasCustom", {
  name: Schema.String,
  params: Schema.optional(Schema.Unknown),
  fields: Fields,
});

/**
 * The subject has an on-file signature matching `meaning` (and `signerRole`,
 * if given). `meaning` stays an open `Schema.String` at the wire level — the
 * same open-namespace treatment `HasCustom.name` and `HasAttribute.attribute`
 * get — even though the smart constructor below narrows the TypeScript
 * parameter to `string | SignatureMeaning` for editor autocomplete.
 *
 * `signerRole` is unbranded for a different reason than `meaning`, not the
 * same one. It is not a closed, policy-authored vocabulary like `HasRole.role`
 * — the signature read (`PortAccess.ts`'s `LEAF_READS.HasSignature`) never checks it against
 * `subject.roles`, the `Set<RoleName>` `HasRole` matches against. It is
 * compared, by plain equality, only to `Signature.signerRole` (`Signature.ts`),
 * a field an external signature-capture flow populates (typically
 * `@qadi/audit`'s `SignatureCapturePort`; ADR-QD-057, ADR-QD-058) and which is
 * itself deliberately left an open `string` for the same reason. Branding this
 * side of that comparison would constrain nothing the capture flow's own,
 * unbranded field doesn't already let through.
 */
const HasSignature = Schema.TaggedStruct("HasSignature", {
  meaning: Schema.String,
  signerRole: Schema.optional(Schema.String),
  scope: HistoryScope,
  fields: Fields,
});

const AllOf = Schema.TaggedStruct("AllOf", {
  policies: Schema.Array(PolicyRef),
  fieldStrategy: FieldStrategy,
});

const AnyOf = Schema.TaggedStruct("AnyOf", {
  policies: Schema.Array(PolicyRef),
  fieldStrategy: FieldStrategy,
});

/** Untagged: a rule is a row of a table, not a member of the policy union. */
const RuleStruct = Schema.Struct({
  condition: PolicyRef,
  effect: RuleEffect,
});

const Rules = Schema.TaggedStruct("Rules", {
  rules: Schema.Array(RuleStruct),
  combining: Combining,
});

const Not = Schema.TaggedStruct("Not", { policy: PolicyRef });

const Obliged = Schema.TaggedStruct("Obliged", {
  obligation: Obligation,
  policy: PolicyRef,
});

const Labeled = Schema.TaggedStruct("Labeled", {
  label: LabelName,
  policy: PolicyRef,
});

const PolicyUnion = Schema.Union([
  HasPermission,
  HasRole,
  HasAttribute,
  HasResourceAttribute,
  HasRelationship,
  HasAction,
  HasActed,
  HasNotActed,
  HasCustom,
  HasSignature,
  AllOf,
  AnyOf,
  Rules,
  Not,
  Obliged,
  Labeled,
]).pipe(Schema.toTaggedUnion("_tag"));

export const Policy: Schema.Codec<Policy, PolicyEncoded> = PolicyUnion;

/**
 * Every `Policy` tag, in the union's declaration order.
 *
 * Derived from the schema union itself rather than restated, so the tag list is
 * not a fifth hand-maintained site beside the type, the encoded type, the
 * structs and the union (ADR-QD-002's spirit: one definition). It replaces two
 * byte-for-byte exhaustive tag records that `Decision.ts` and
 * `Evaluate.ts` each kept (ARCH-02 C5). The element type is exactly
 * `Policy["_tag"]`, which `Policy.tst.ts` proves.
 */
export const POLICY_TAGS = PolicyUnion.discriminants;

// ---------------------------------------------------------------------------
// Combinators
// ---------------------------------------------------------------------------

export interface FieldOptions {
  /** Restricts the fields visible when this policy allows. Omitted means all. */
  readonly fields?: ReadonlyArray<string>;
}

export interface CombinatorOptions {
  /** Defaults to `Intersection` for `allOf` and `First` for `anyOf`. */
  readonly fieldStrategy?: FieldStrategy;
}

/**
 * Optional keys are *omitted* rather than set to `undefined`.
 *
 * `Schema.optional` drops absent keys on decode, so writing `fields: undefined`
 * would make a constructed policy structurally different from the same policy
 * after a round trip — and `deepStrictEqual` would see the difference. Omitting
 * keeps encode/decode an exact identity.
 *
 * One monomorphic helper per key rather than a single one generic over the key
 * name: a generic computed property `{ [key]: value }` only ever type-checks
 * as an index signature, `{ [x: string]: V }`, not the precise `Record<K, V>`
 * — closing that gap needs either a cast or a same-shaped but untyped
 * implementation signature underneath the generic, and both just move the
 * unsoundness rather than remove it. Two ordinary, fully-typed functions have
 * no such gap to close.
 */
const fieldsKey = (
  fields: ReadonlyArray<string> | undefined,
): Readonly<{ fields?: ReadonlyArray<string> }> => (fields === undefined ? {} : { fields });

const depthKey = (depth: number | undefined): Readonly<{ depth?: number }> =>
  depth === undefined ? {} : { depth };

/** The subject holds the given permission. */
export const hasPermission = (
  permission: Permission,
  options?: FieldOptions,
): Policy => ({
  _tag: "HasPermission",
  permission,
  ...fieldsKey(options?.fields),
});

/**
 * The subject holds the given role, directly or by inheritance.
 *
 * Takes {@link FieldOptions} like every other leaf tag — `HasRole` used to be
 * the one exception, with no documented reason for it, which made a
 * role-gated grant unable to narrow visibility directly (the only workaround
 * was composing under an `allOf` with a field-bearing sibling under
 * `Intersection`). There is nothing role-specific about field narrowing, so
 * the omission was closed rather than documented as deliberate.
 */
export const hasRole = (role: string, options?: FieldOptions): Policy => ({
  _tag: "HasRole",
  role: makeRoleName(role),
  ...fieldsKey(options?.fields),
});

/** A subject attribute satisfies the matcher. */
export const hasAttribute = (
  attribute: string,
  matcher: Matcher,
  options?: FieldOptions,
): Policy => ({
  _tag: "HasAttribute",
  attribute,
  matcher,
  ...fieldsKey(options?.fields),
});

/** A resource attribute satisfies the matcher. */
export const hasResourceAttribute = (
  attribute: string,
  matcher: Matcher,
  options?: FieldOptions,
): Policy => ({
  _tag: "HasResourceAttribute",
  attribute,
  matcher,
  ...fieldsKey(options?.fields),
});

/** The subject has the named relationship to the resource. */
export const hasRelationship = (
  relation: string,
  options?: FieldOptions & { readonly depth?: number },
): Policy => ({
  _tag: "HasRelationship",
  relation: makeRelationName(relation),
  ...depthKey(options?.depth),
  ...fieldsKey(options?.fields),
});

/**
 * The call being authorized is the named action.
 *
 * This is the *request's* verb, not a grant: `hasAction("write")` asks whether
 * the caller is writing, where `hasPermission(permission("doc", "write"))` asks
 * whether they are allowed to. Read-down/write-up rules need both, and
 * conflating them is the failure ADR-QD-018 refuses.
 */
export const hasAction = (action: string, options?: FieldOptions): Policy => ({
  _tag: "HasAction",
  action: makeActionName(action),
  ...fieldsKey(options?.fields),
});

export interface HistoryOptions extends FieldOptions {
  /** Defaults to `"Resource"`. */
  readonly scope?: HistoryScope;
}

/**
 * The subject has already performed the named event.
 *
 * Reads the caller's history through `DecisionHistory`. An unwired port answers
 * `"Unknown"`, and this denies.
 */
export const hasActed = (event: string, options?: HistoryOptions): Policy => ({
  _tag: "HasActed",
  event: makeEventName(event),
  scope: options?.scope ?? "Resource",
  ...fieldsKey(options?.fields),
});

/**
 * The subject has **not** performed the named event — "approve, unless you
 * raised it".
 *
 * **This is the negative question's own node, not `not(hasActed(e))`, though the
 * two now decide alike.** The port is three-valued: an unwired one answers
 * `"Unknown"`, under which `hasActed`, `hasNotActed` and `not(hasActed(e))` all
 * refuse, the last because `not` keeps a refusal that could not be established
 * ([ADR-QD-215](../../../spec/decisions/215-not-and-a-composite-matcher-keep-an-open-answer-open.md)).
 * For every answer the port gives they allow and deny alike; what differs is the
 * trace and the reason, which here name what was asked, so it is not to be
 * rewritten as `not(hasActed(e))`. Anyone tempted to collapse the two should
 * read [ADR-QD-020](../../../spec/decisions/020-decision-history-port.md) first.
 */
export const hasNotActed = (event: string, options?: HistoryOptions): Policy => ({
  _tag: "HasNotActed",
  event: makeEventName(event),
  scope: options?.scope ?? "Resource",
  ...fieldsKey(options?.fields),
});

/**
 * The named, externally-registered predicate returns `true`.
 *
 * `name` is resolved by a `CustomPredicate` layer at evaluation time — the
 * logic itself is never in `params` or anywhere else on the policy, only the
 * name that finds it. This is the deliberate escape hatch for a condition
 * that does not reduce to `hasAttribute`/`hasResourceAttribute`'s matchers,
 * and it costs the properties those matchers buy: opaque to `explain()`
 * beyond naming the check, and refused by `toPredicate` rather than compiled
 * (ADR-QD-055).
 */
export const hasCustom = (
  name: string,
  params?: unknown,
  options?: FieldOptions,
): Policy => ({
  _tag: "HasCustom",
  name,
  ...(params === undefined ? {} : { params }),
  ...fieldsKey(options?.fields),
});

export interface SignatureOptions extends FieldOptions {
  /** Defaults to `"Resource"`. */
  readonly scope?: HistoryScope;
  readonly signerRole?: string;
}

/**
 * The subject has an on-file signature matching `meaning` (and `signerRole`,
 * if given).
 *
 * Reads through `SignatureHistory`. An unwired port answers with an empty
 * list, and this denies — trust-on-presence, no live re-validation of the
 * signature itself (settled during this map's charting; see wayfinder
 * ticket #14's resolution).
 *
 * Trust-on-presence means exactly this: the signature read (`readLeaf`'s
 * `HasSignature` entry) matches on
 * `meaning` and, when given, `signerRole` — nothing else. `Signature`'s
 * `algorithm` and `keyId` fields are captured for audit and downstream
 * verification (`@qadi/audit`'s capture flow), but this evaluation never
 * inspects them — an on-file signature with an unrecognized `algorithm` or a
 * `keyId` that no longer resolves to a valid key still matches. `signedAt` is
 * likewise never compared against anything: an arbitrarily old signature
 * matches exactly as well as one made a second ago, since this leaf has no
 * expiry or freshness concept. A deployment needing algorithm/key validity or
 * signature freshness must enforce it before the signature reaches
 * `SignatureHistory`, or reject it at capture time — not rely on this leaf to
 * catch it.
 */
export const hasSignature = (
  meaning: string | SignatureMeaning,
  options?: SignatureOptions,
): Policy => ({
  _tag: "HasSignature",
  meaning,
  scope: options?.scope ?? "Resource",
  ...(options?.signerRole === undefined ? {} : { signerRole: options.signerRole }),
  ...fieldsKey(options?.fields),
});

/**
 * What `fieldStrategy` a bare `allOf`/`anyOf` call defaults to absent an
 * explicit override.
 *
 * Exported so `Explanation.ts` reads the one place this default is decided
 * rather than restating it in its own words: "Intersection is allOf's
 * default; First is anyOf's" used to be encoded here (in `allOf`/`anyOf`
 * themselves) and, separately, in `Explanation.ts`'s `isDefaultFieldStrategy`
 * — two places agreeing by convention rather than by reference (EK-04).
 * Because `fieldStrategy` is required and always encoded (ADR-QD-006),
 * enforcement never depended on this knowledge, but a future default change
 * would have silently misrendered explanations, claiming a non-default
 * strategy is the default and violating INV-QD-031's
 * two-non-equivalent-policies-render-differently requirement with no
 * compile-time complaint. `Walk.ts`'s `exhaustive`
 * (`!anyOfStopsAtAllow(policy.fieldStrategy)`) check is semantic rather than
 * default-tracking — `First` is the
 * only short-circuiting strategy, not merely the default — and deliberately
 * stays independent of this function.
 */
export const defaultFieldStrategy = (kind: "AllOf" | "AnyOf"): FieldStrategy =>
  kind === "AllOf" ? "Intersection" : "First";

/**
 * Every child must allow.
 *
 * Defaults to `Intersection`: a subject may see only the fields every branch
 * agrees on. Least privilege is the safe default for a conjunction.
 */
export const allOf = (
  policies: ReadonlyArray<Policy>,
  options?: CombinatorOptions,
): Policy => ({
  _tag: "AllOf",
  policies,
  fieldStrategy: options?.fieldStrategy ?? defaultFieldStrategy("AllOf"),
});

/**
 * At least one child must allow.
 *
 * Defaults to `First`, which short-circuits. Pass `Union` to evaluate every
 * child and merge their field sets — useful when several grants each expose a
 * different slice of a record.
 */
export const anyOf = (
  policies: ReadonlyArray<Policy>,
  options?: CombinatorOptions,
): Policy => ({
  _tag: "AnyOf",
  policies,
  fieldStrategy: options?.fieldStrategy ?? defaultFieldStrategy("AnyOf"),
});

/**
 * A rule that permits when its condition applies.
 *
 * Named `permitWhen` rather than `permit` because `Deny` is already a decision
 * class, and a bare `deny` in scope beside it would be read as producing one.
 */
export const permitWhen = (condition: Policy): Rule => ({ condition, effect: "Permit" });

/** A rule that refuses when its condition applies — the explicit deny row. */
export const denyWhen = (condition: Policy): Rule => ({ condition, effect: "Deny" });

/**
 * An ordered rule table, walked from the top.
 *
 * Exactly one rule decides, and the decision's field set and obligations are
 * that rule's alone (ADR-QD-023). No rule applying is a denial, and so is an
 * empty list: there is no default-permit spelling, and a caller wanting one
 * writes `permitWhen(allOf([]))` as the final row.
 *
 * Defaults to `FirstApplicable`, the cheapest of the three — the overrides
 * cannot short-circuit in the direction that used to be cheap.
 */
export const rules = (
  rules: ReadonlyArray<Rule>,
  options?: { readonly combining?: Combining },
): Policy => ({
  _tag: "Rules",
  rules,
  combining: options?.combining ?? "FirstApplicable",
});

/**
 * Inverts a decision. Carries no field visibility of its own.
 *
 * A child that was refused because its condition could not be established is not
 * inverted: `not` refuses too, marked, with `negated policy could not be established`
 * ([ADR-QD-215](../../../spec/decisions/215-not-and-a-composite-matcher-keep-an-open-answer-open.md)).
 *
 * `not` is a verdict inverter, not a lattice operation: it flips
 * allow/deny and drops everything else the child carried, so `not(not(p))`
 * is **not** `p` — an allowing `not(not(p))` carries `visibleFields:
 * undefined` (the top of the field lattice, "all fields") and no
 * obligations, regardless of what `p` itself would have exposed or owed.
 * Stacking two negations therefore widens disclosure rather than restoring
 * it. This is normative at BEH-QD-155
 * (`spec/behaviors/20-simplification.md`), discovered by property test, and
 * `Simplify.ts`'s own comment on the same non-involution calls it "a finding
 * rather than an omission" (ADR-QD-030).
 */
export const not = (policy: Policy): Policy => ({ _tag: "Not", policy });

/**
 * Attaches a duty the caller must discharge if this policy allows.
 *
 * "Permit, provided the access is logged" — the thing `fields` cannot say,
 * because it restricts what comes back rather than what the caller owes.
 *
 * The obligation reaches the decision only when the wrapped policy **allows**.
 * That single rule is why `not` needs no special case: negating an obliged
 * policy either denies (permitting nothing, so conditioning nothing) or allows
 * because the inner policy denied (contributing no obligation either way). The
 * discarded obligation is still on the trace node it arose from
 * ([ADR-QD-019](../../../spec/decisions/019-obligations.md)).
 */
export const obliged = (obligation: Obligation, policy: Policy): Policy => ({
  _tag: "Obliged",
  obligation,
  policy,
});

/** Attaches a human-readable label, surfaced in the evaluation trace. */
export const labeled = (label: string, policy: Policy): Policy => ({
  _tag: "Labeled",
  label: makeLabelName(label),
  policy,
});

/**
 * Any of the given roles.
 *
 * `roles.map((role) => hasRole(role))`, not `roles.map(hasRole)`: now that
 * `hasRole` takes an optional second `FieldOptions` parameter, `Array.map`
 * would pass its own `index` argument through as `hasRole`'s `options`
 * parameter — the same shape of hazard `parseInt` is famous for with `map`.
 */
export const anyOfRoles = (roles: ReadonlyArray<string>): Policy =>
  anyOf(roles.map((role) => hasRole(role)));

/**
 * All of the given roles.
 *
 * The `allOf` mirror of {@link anyOfRoles} — the DSL's other combinator
 * sugar (`permitWhen`/`denyWhen`, `obliged`, `labeled`) is symmetric, and this
 * one was not: a policy author who reached for `anyOfRoles` and needed its
 * conjunction had no equally-named counterpart to reach for next.
 */
export const allOfRoles = (roles: ReadonlyArray<string>): Policy =>
  allOf(roles.map((role) => hasRole(role)));

// ---------------------------------------------------------------------------
// Serialization — derived, never hand-written
// ---------------------------------------------------------------------------

/** Encode-only: decoding goes through `policyDecoder` (`UntrustedDecode.ts`), never this codec. */
const policyJsonString = Schema.fromJsonString(Policy);

/**
 * Encodes a policy to a JSON string.
 *
 * Encode does not re-run the checks decode enforces: `Schema`'s checks (the
 * `SEGMENT_PATTERN` pattern behind `segmentSchema`, the `HasRelationship.depth`
 * bound) validate untrusted input on the way *in*, and a value already typed
 * as `Policy` is not untrusted input on the way *out*. So a policy built
 * through a smart constructor with an invalid segment — `hasRole("a:b")`,
 * say, which `makeRoleName`'s comment above documents as unvalidated —
 * encodes here without error. The resulting JSON then fails `fromJson`, so
 * `toJson(p)` succeeding is not a guarantee that `fromJson(toJson(p))` will:
 * BEH-QD-058's round-trip guarantee holds for policies whose segment-shaped
 * and depth fields already satisfy the checks decode enforces, which is
 * every policy the FastCheck round-trip property generates but not
 * necessarily every `Policy` value the type admits.
 */
export const toJson = Schema.encodeEffect(policyJsonString);

/**
 * The raw JSON handed to {@link fromJson}/{@link fromJsonValue} nested deeper
 * than `MAX_DECODE_DEPTH` (`UntrustedDecode.ts`). Distinct from `Errors.ts`'s
 * `PolicyTooDeep` (which bounds a *decoded* policy at evaluation time) rather
 * than imported from there, because `Errors.ts` already depends on this module
 * transitively (via `Decision.ts`) and importing back would be circular.
 */
export class PolicyDecodeTooDeep extends Data.TaggedError("PolicyDecodeTooDeep")<{
  readonly maxDepth: number;
}> {}

/**
 * The text handed to {@link fromJson} is not JSON.
 *
 * `message` is the parser's own text (its `SyntaxError`'s `message`), so a paste
 * box can show where the text broke; it echoes part of the caller's own input
 * back to the caller. Before ADR-QD-143 this was reported as a `Schema.SchemaError`
 * though nothing about the schema was wrong.
 */
export class PolicyNotJson extends Data.TaggedError("PolicyNotJson")<{
  readonly message: string;
}> {}

const policyDecoder = untrustedDecoder(Policy, { unknownKeys: "refuse" });

/** Text refusals, as `fromJson` reports them. */
const textFailure = Match.type<UntrustedRefusal>().pipe(
  Match.tagsExhaustive({
    NotJson: ({ message }) => new PolicyNotJson({ message }),
    TooDeep: ({ maxDepth }) => new PolicyDecodeTooDeep({ maxDepth }),
    Malformed: ({ error }) => error,
  }),
);

/** Value refusals, as `fromJsonValue` reports them. */
const valueFailure = Match.type<UntrustedValueRefusal>().pipe(
  Match.tagsExhaustive({
    TooDeep: ({ maxDepth }) => new PolicyDecodeTooDeep({ maxDepth }),
    Malformed: ({ error }) => error,
  }),
);

/**
 * Decodes a policy from an untrusted JSON string.
 *
 * Refuses, in this order: text that is not JSON ({@link PolicyNotJson}), JSON
 * nested deeper than the decode bound ({@link PolicyDecodeTooDeep}, checked
 * before `Schema` recurses into it), then anything the strict decode rejects
 * (`Schema.SchemaError`, issue tree kept) — including an unrecognized field
 * inside an otherwise-valid tag, which is refused rather than silently dropped.
 *
 * Decodes through `UntrustedDecode.ts` and nothing else, and never catches a
 * throw from the decode itself: one past the guard would be a library defect.
 */
export const fromJson = (
  json: string,
): Effect.Effect<Policy, PolicyDecodeTooDeep | PolicyNotJson | Schema.SchemaError> =>
  Effect.suspend(() => Effect.fromResult(policyDecoder.decodeText(json))).pipe(
    Effect.mapError(textFailure),
  );

/**
 * Encodes a policy to a plain JSON value.
 *
 * Same encode/decode asymmetry as {@link toJson}: encode does not re-check
 * branded segments or the `HasRelationship.depth` bound, only decode does.
 */
export const toJsonValue = Schema.encodeEffect(Policy);

/**
 * Decodes a policy from an untrusted plain JSON value.
 *
 * Refuses, in this order, as {@link fromJson} does, minus the text step: nesting
 * past the decode bound ({@link PolicyDecodeTooDeep}), then anything the strict
 * decode rejects (`Schema.SchemaError`). The same stack-exhaustion risk applies
 * to an already-parsed value handed in directly, which is why the guard runs
 * first, and a throw past it is a library defect, never caught here.
 */
export const fromJsonValue = (
  value: unknown,
): Effect.Effect<Policy, PolicyDecodeTooDeep | Schema.SchemaError> =>
  Effect.suspend(() => Effect.fromResult(policyDecoder.decode(value))).pipe(
    Effect.mapError(valueFailure),
  );

// ---------------------------------------------------------------------------
// Structural queries
// ---------------------------------------------------------------------------

/**
 * A node's immediate children, in the order {@link policyDepth} counts them:
 * `AllOf`/`AnyOf`'s `policies`, `Rules`'s row conditions, `Not`/`Obliged`/
 * `Labeled`'s wrapped policy, and `[]` for every leaf.
 *
 * The per-tag fact {@link foldPolicy} folds over: `Match.tagsExhaustive` makes a
 * new `Policy` tag a compile error here rather than a silently-empty child
 * list. Exported for a caller that needs one level of structure; a caller that
 * walks the whole tree should fold through {@link foldPolicy} instead of writing
 * its own traversal, so a caller-held policy (which has no `MAX_DECODE_DEPTH`
 * bound) cannot overflow the call stack with a raw `RangeError`, a defect rather
 * than a typed failure.
 *
 * Each arm's return type is the one its tag's arity in `PolicyArity.ts` allows, so
 * moving a tag's arity without its arm, or an arm without the record, does not
 * compile (ARCH-98).
 */
export const childrenOf: (self: Policy) => ReadonlyArray<Policy> = Match.type<Policy>().pipe(
  Match.tagsExhaustive({
    HasPermission: () => [],
    HasRole: () => [],
    HasAttribute: () => [],
    HasResourceAttribute: () => [],
    HasRelationship: () => [],
    HasAction: () => [],
    HasActed: () => [],
    HasNotActed: () => [],
    HasCustom: () => [],
    HasSignature: () => [],
    AllOf: (p) => p.policies,
    AnyOf: (p) => p.policies,
    Rules: (p) => p.rules.map((r) => r.condition),
    Not: (p) => [p.policy],
    Obliged: (p) => [p.policy],
    Labeled: (p) => [p.policy],
  } satisfies ChildArms<Policy, typeof POLICY_ARITY>),
);

/**
 * The field restriction this node itself carries — never its children's;
 * `undefined` means it narrows nothing.
 *
 * The per-tag fact "which tags carry `fields`", owned here beside the ADT so a
 * walker asking "does anything in this tree restrict visible fields?" does not
 * list ten leaves of its own (ARCH-02 C4). `Match.tagsExhaustive` is deliberate:
 * a new tag is a compile error here, so its author must *decide* whether it
 * narrows visibility — field visibility is this library's central concern, and a
 * structural `"fields" in p` check would count a tag that forgot `fields` as
 * "never restricts", which widens it silently.
 *
 * A leaf with `fields: []` returns `[]`, not `undefined`: an empty list is a
 * restriction to nothing, which is the opposite of no restriction.
 */
export const fieldsOf: (self: Policy) => ReadonlyArray<string> | undefined = Match.type<Policy>().pipe(
  Match.tagsExhaustive({
    HasPermission: (p) => p.fields,
    HasRole: (p) => p.fields,
    HasAttribute: (p) => p.fields,
    HasResourceAttribute: (p) => p.fields,
    HasRelationship: (p) => p.fields,
    HasAction: (p) => p.fields,
    HasActed: (p) => p.fields,
    HasNotActed: (p) => p.fields,
    HasCustom: (p) => p.fields,
    HasSignature: (p) => p.fields,
    AllOf: () => undefined,
    AnyOf: () => undefined,
    Rules: () => undefined,
    Not: () => undefined,
    Obliged: () => undefined,
    Labeled: () => undefined,
  }),
);

/**
 * Folds a policy bottom-up, without native recursion.
 *
 * `combine` receives a node and the results for its children, in
 * {@link childrenOf} order (`Rules` rows in row order). A subtree shared by
 * identity folds once, and every parent receives the same result reference. The
 * fold is stack-safe for any nesting depth or width, and a cyclic policy — which
 * only in-process mutation can build — throws rather than hanging.
 *
 * The seam `policyDepth`, `simplify`, `explain` and the other whole-tree walkers
 * share, so each keeps only its per-tag semantics and none re-states traversal
 * order or the stack (ARCH-02). A thin adapter over the internal `TreeFold.ts`.
 *
 * Use this for a fold that treats children alike (count, max, any). A fold that
 * reads a child by position — a `Not`'s one child, a `Rules` row's condition —
 * belongs on {@link foldPolicyCases}, where that arity is a type rather than a
 * runtime check (ARCH-17).
 */
export const foldPolicy = <R>(
  self: Policy,
  combine: (node: Policy, children: ReadonlyArray<R>) => R,
): R => foldTree(self, childrenOf, combine);

type PolicyOf<T extends Policy["_tag"]> = Extract<Policy, { readonly _tag: T }>;

type ArityRecord = { readonly [K in Policy["_tag"]]: Arity };

/**
 * The tags of record `R` with arity `A`; `R` defaults to the record, and must name
 * every `Policy` tag and no other, so a record missing one or naming a stray does
 * not compile.
 */
type TagsOfArity<
  A extends Arity,
  R extends ArityRecord & { readonly [K in Exclude<keyof R, Policy["_tag"]>]: never } =
    typeof POLICY_ARITY,
> = { [K in keyof R]: R[K] extends A ? K : never }[keyof R];

/** The `Policy` tags the arity record calls Leaf: the ones with no children. */
export type LeafPolicy = Extract<Policy, { readonly _tag: TagsOfArity<"Leaf"> }>;

/** One `Rules` row paired with its condition's result, in row order. */
export interface RuleResult<R> {
  readonly rule: Rule;
  readonly result: R;
}

/**
 * One arm per `Policy` tag, each receiving its children's results in the shape
 * the tag gives them.
 *
 * A wrapper (`Not`/`Obliged`/`Labeled`) receives its one child as `R`, a
 * combinator (`AllOf`/`AnyOf`) a `ReadonlyArray<R>`, a `Rules` table one
 * {@link RuleResult} per row, and a leaf only its node. The arity is the type: a
 * missing arm is TS2741 and an arm that treats a wrapper's child as an array is
 * TS2339 (ARCH-17).
 */
export interface PolicyCases<R> {
  readonly HasPermission: (node: PolicyOf<"HasPermission">) => R;
  readonly HasRole: (node: PolicyOf<"HasRole">) => R;
  readonly HasAttribute: (node: PolicyOf<"HasAttribute">) => R;
  readonly HasResourceAttribute: (node: PolicyOf<"HasResourceAttribute">) => R;
  readonly HasRelationship: (node: PolicyOf<"HasRelationship">) => R;
  readonly HasAction: (node: PolicyOf<"HasAction">) => R;
  readonly HasActed: (node: PolicyOf<"HasActed">) => R;
  readonly HasNotActed: (node: PolicyOf<"HasNotActed">) => R;
  readonly HasCustom: (node: PolicyOf<"HasCustom">) => R;
  readonly HasSignature: (node: PolicyOf<"HasSignature">) => R;
  readonly AllOf: (node: PolicyOf<"AllOf">, children: ReadonlyArray<R>) => R;
  readonly AnyOf: (node: PolicyOf<"AnyOf">, children: ReadonlyArray<R>) => R;
  readonly Rules: (node: PolicyOf<"Rules">, rows: ReadonlyArray<RuleResult<R>>) => R;
  readonly Not: (node: PolicyOf<"Not">, child: R) => R;
  readonly Obliged: (node: PolicyOf<"Obliged">, child: R) => R;
  readonly Labeled: (node: PolicyOf<"Labeled">, child: R) => R;
}

/**
 * The ten leaf arms of {@link PolicyCases}, every one computed by `f`.
 *
 * For a consumer whose leaves are uniform: spread it and write only the six
 * composite arms. A new leaf tag is a compile error here (TS2741), so it cannot
 * be forgotten in every consumer that spreads it.
 */
export const leafCases = <R>(f: (node: LeafPolicy) => R): Pick<PolicyCases<R>, LeafPolicy["_tag"]> => ({
  HasPermission: f,
  HasRole: f,
  HasAttribute: f,
  HasResourceAttribute: f,
  HasRelationship: f,
  HasAction: f,
  HasActed: f,
  HasNotActed: f,
  HasCustom: f,
  HasSignature: f,
});

type PolicyStep = <R>(cases: PolicyCases<R>, resultOf: (child: Policy) => R) => R;

/**
 * Reads exactly what {@link childrenOf} lists, in the shape each tag gives it.
 *
 * Built once at module scope; each arm returns a generic step so the cases'
 * result type is restored at the call. It is the partner of `childrenOf`: a child
 * this reads that `childrenOf` does not list throws in `foldTreeBy`, and a child
 * `childrenOf` lists that this never reads is silent — `Policy.test.ts`'s
 * lockstep property fails on either.
 */
const policyStep: (node: Policy) => PolicyStep = Match.type<Policy>().pipe(
  Match.tagsExhaustive({
    HasPermission: (p): PolicyStep => (cases) => cases.HasPermission(p),
    HasRole: (p): PolicyStep => (cases) => cases.HasRole(p),
    HasAttribute: (p): PolicyStep => (cases) => cases.HasAttribute(p),
    HasResourceAttribute: (p): PolicyStep => (cases) => cases.HasResourceAttribute(p),
    HasRelationship: (p): PolicyStep => (cases) => cases.HasRelationship(p),
    HasAction: (p): PolicyStep => (cases) => cases.HasAction(p),
    HasActed: (p): PolicyStep => (cases) => cases.HasActed(p),
    HasNotActed: (p): PolicyStep => (cases) => cases.HasNotActed(p),
    HasCustom: (p): PolicyStep => (cases) => cases.HasCustom(p),
    HasSignature: (p): PolicyStep => (cases) => cases.HasSignature(p),
    AllOf: (p): PolicyStep => (cases, resultOf) => cases.AllOf(p, p.policies.map(resultOf)),
    AnyOf: (p): PolicyStep => (cases, resultOf) => cases.AnyOf(p, p.policies.map(resultOf)),
    Rules: (p): PolicyStep => (cases, resultOf) =>
      cases.Rules(
        p,
        p.rules.map((rule) => ({ rule, result: resultOf(rule.condition) })),
      ),
    Not: (p): PolicyStep => (cases, resultOf) => cases.Not(p, resultOf(p.policy)),
    Obliged: (p): PolicyStep => (cases, resultOf) => cases.Obliged(p, resultOf(p.policy)),
    Labeled: (p): PolicyStep => (cases, resultOf) => cases.Labeled(p, resultOf(p.policy)),
  }),
);

/**
 * Folds a policy bottom-up with one arm per tag, each receiving its children in
 * the tag's own shape.
 *
 * The same loop as {@link foldPolicy} — stack-safe, shared subtrees fold once,
 * a cycle throws — but a wrapper's child arrives as `R` and a `Rules` row as a
 * {@link RuleResult}, so a consumer that needs a child by position has no
 * one-child check to write and no misalignment to guard
 * (ARCH-17).
 *
 * Use {@link foldPolicy} for a fold that treats children alike (count, max, any).
 */
export const foldPolicyCases = <R>(self: Policy, cases: PolicyCases<R>): R =>
  foldTreeBy<Policy, R>(self, childrenOf, (node, resultOf) => policyStep(node)(cases, resultOf));

/**
 * The matcher a node itself carries: `HasAttribute` and `HasResourceAttribute`
 * hold one, every other tag does not.
 *
 * The third per-tag structural fact beside {@link childrenOf} and
 * {@link fieldsOf}. A matcher nests (`someMatch`, `fieldMatch`, …) and the
 * evaluator recurses through it natively, so its nesting counts toward
 * {@link policyDepth} (ARCH-02).
 */
const matcherOf: (self: Policy) => Matcher | undefined = Match.type<Policy>().pipe(
  Match.tagsExhaustive({
    HasAttribute: (p) => p.matcher,
    HasResourceAttribute: (p) => p.matcher,
    HasPermission: () => undefined,
    HasRole: () => undefined,
    HasRelationship: () => undefined,
    HasAction: () => undefined,
    HasActed: () => undefined,
    HasNotActed: () => undefined,
    HasCustom: () => undefined,
    HasSignature: () => undefined,
    AllOf: () => undefined,
    AnyOf: () => undefined,
    Rules: () => undefined,
    Not: () => undefined,
    Obliged: () => undefined,
    Labeled: () => undefined,
  }),
);

/** What a childless node contributes: its matcher's nesting, or `0`. */
const leafNesting = (node: Policy): number => {
  const matcher = matcherOf(node);
  return matcher === undefined ? 0 : matcherDepth(matcher);
};

const maxOf = (values: ReadonlyArray<number>): number => {
  let max = 0;
  for (const value of values) if (value > max) max = value;
  return max;
};

/**
 * How deeply a policy nests, counted the way the evaluator counts.
 *
 * A leaf is `0`; each recursive position adds one, and a leaf that carries a
 * matcher (`HasAttribute`, `HasResourceAttribute`) contributes the matcher's own
 * nesting (`matcherDepth`), because the evaluator recurses through it too. So
 * `policyDepth(p) <= n` is
 * the condition under which `evaluate(p, { maxDepth: n })` will not raise
 * `PolicyTooDeep`; `RolesAndDepth.test.ts` asserts that agreement in both
 * directions rather than asserting a number.
 *
 * That agreement is the whole point, and the reason this lives beside the ADT
 * rather than in a caller. `maxDepth` is an evaluation *input* with a default of
 * {@link DEFAULT_MAX_DEPTH}; nothing on a `Policy` records how deep it actually
 * is, so a caller wanting to know — a tool rendering a tree, or one deciding
 * whether a decoded policy will evaluate at all — had to walk it themselves and
 * guess at the convention. A second walk that miscounted by one would report a
 * policy as safe that the evaluator then refuses.
 *
 * An empty `allOf`, `anyOf` or `rules` is depth `0`, not `1`: it has no
 * children, so the evaluator never descends, and the bound is about descent.
 *
 * Folds through {@link foldPolicy}, so it cannot overflow the stack: a decoded
 * policy's nesting is already bounded by `MAX_DECODE_DEPTH`, but a policy
 * assembled programmatically never crosses that boundary — the smart
 * constructors do not depth-check, so a loop of `not()` builds a tree exactly as
 * deep as the loop runs — and this function is advertised as the check a tool
 * runs to decide whether a policy "will evaluate at all"; that check must not
 * itself be able to overflow the stack on the input it exists to validate.
 */
export const policyDepth = (self: Policy): number => {
  const known = depthMemo.get(self);
  if (known !== undefined) return known;
  const depth = foldPolicy<number>(self, (node, children) => {
    // Asked of every node, though only a childless one can carry a matcher:
    // `matcherOf` is exhaustive by tag, and asking it everywhere keeps that
    // true of what runs, not only of what compiles.
    const own = leafNesting(node);
    return children.length === 0 ? own : 1 + maxOf(children);
  });
  depthMemo.set(self, depth);
  return depth;
};

/**
 * `policyDepth`'s answer per policy object.
 *
 * A policy is an immutable value, and `evaluate` asks its depth before every
 * uncached evaluation (ARCH-02), so the answer is remembered per object
 * rather than re-walked. Weakly held: a policy nothing references is collected
 * with its entry. Only the root a caller passed is remembered; subtrees fold
 * within one call.
 */
const depthMemo = new WeakMap<Policy, number>();

