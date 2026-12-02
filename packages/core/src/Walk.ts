/**
 * The interpreter: walks a policy for one `Question`.
 *
 * Internal (not in the barrel) because it decides without an id, a record or a
 * metric. Callers that need a decision use `evaluate`; the one other caller is
 * the readiness probe, which asks the ports and is not a decision
 * (ARCH-16, ADR-QD-100).
 */
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as Record from "effect/Record";
import * as Result from "effect/Result";
import type { Concurrency } from "effect/Types";
import { admit } from "./Admission.ts";
import type { Admitted } from "./Admission.ts";
import type { AuthSubject } from "./AuthSubject.ts";
import type { Trace } from "./Decision.ts";
import type { ActedOutcome } from "./DecisionHistory.ts";
import type { EvaluationError } from "./Errors.ts";
import { PolicyTooDeep } from "./Errors.ts";
import type { VisibleFields } from "./FieldLattice.ts";
import { mergeFields } from "./FieldLattice.ts";
import type { Matcher, Verdict } from "./Matcher.ts";
import { LEAF_VERDICTS, absenceOf, errorOf } from "./LeafNeeds.ts";
import type {
  BinaryOutcome,
  HeldJudgement,
  LeafJudgement,
  LeafOutcome,
  RelationshipOutcome,
} from "./LeafNeeds.ts";
import type { Obligation } from "./Obligation.ts";
import { unionObligations } from "./Obligation.ts";
import { ownValue } from "./Operand.ts";
import { permissionKey } from "./Permission.ts";
import type { PortServices } from "./Ports.ts";
import { readLeaf } from "./PortAccess.ts";
import { effectiveEffect } from "./Policy.ts";
import type { LeafPolicy, Policy, Rule, RuleEffect } from "./Policy.ts";
import type { Resource } from "./Resource.ts";
import { resourceIdOf } from "./Resource.ts";
import { anyOfStopsAtAllow, rulesDecisiveEffect } from "./ShortCircuit.ts";
import type { SignatureOutcome } from "./SignatureMatch.ts";
import type { Question } from "./Question.ts";

/**
 * What a recursive call passes through unchanged: the walk environment admission
 * built (`Admitted`), and the one setting of how the walk is performed that is
 * not a fact about the question.
 *
 * With the depth bound in the environment, recursion passes
 * `(policy, request, depth)`: one number, so a depth cannot land where the bound
 * belongs and still compile (`WalkEnvironment.tst.ts`, ADR-QD-172). Before,
 * `depth` and `maxDepth` were two adjacent positional numbers at every
 * recursive call, and a slip between them typechecked.
 *
 * `concurrency` is deliberately here and not in `Admitted` (nor in
 * `MatcherContext`): it is a property of the evaluation, never a value a matcher
 * can compare against.
 */
interface Evaluation {
  readonly admitted: Admitted<"asked">;
  readonly concurrency: Concurrency | undefined;
}

const NO_OBLIGATIONS: ReadonlyArray<Obligation> = [];
const NO_RESOURCE: Resource = {};
/** Shared empty children array for leaf verdicts — mirrors `NO_OBLIGATIONS`. */
const NO_CHILDREN: ReadonlyArray<Trace> = [];

/** A trace that allows. */
type AllowingTrace = Trace & { readonly allowed: true };

/** A denial of a condition that was established: it carries no mark. */
type EstablishedDenial = Trace & {
  readonly allowed: false;
  readonly undetermined?: undefined;
};

/** A denial of a condition that could not be established: it carries the mark. */
type MarkedDenial = Trace & { readonly allowed: false; readonly undetermined: true };

const allow = (
  policyTag: Policy["_tag"],
  fields: VisibleFields,
  children: ReadonlyArray<Trace> = NO_CHILDREN,
  label?: string,
  obligations: ReadonlyArray<Obligation> = NO_OBLIGATIONS,
): AllowingTrace => ({
  policyTag,
  label,
  allowed: true,
  reason: undefined,
  children,
  visibleFields: fields,
  obligations,
});

/**
 * The tags of the nodes that are not leaves.
 *
 * A composite node's denial may carry a mark from its children, so it is built by the deny
 * family below; a leaf's denial is built only by `LEAF_TRACE`, which chooses the mark
 * from the leaf's judgement.
 */
type CompositeTag = Exclude<Policy["_tag"], LeafPolicy["_tag"]>;

/**
 * A denial of a composite node, unmarked: the shape every denial shares.
 *
 * Takes only a composite's tag, so a leaf's denial cannot be built here with or without
 * its mark; that choice belongs to {@link LEAF_TRACE}.
 */
const deny = (
  policyTag: CompositeTag,
  reason: string,
  children: ReadonlyArray<Trace> = NO_CHILDREN,
  label?: string,
): Trace => ({
  policyTag,
  label,
  allowed: false,
  reason,
  children,
  visibleFields: undefined,
  // A denial permits nothing, so it conditions nothing.
  obligations: NO_OBLIGATIONS,
});

/** A composite's denial whose condition could not be established: {@link deny}'s shape plus the mark. */
const denyMarked = (
  policyTag: CompositeTag,
  reason: string,
  children: ReadonlyArray<Trace> = NO_CHILDREN,
  label?: string,
): Trace => ({ ...deny(policyTag, reason, children, label), undetermined: true });

/** A denial that wraps a denying child: marked exactly when that child's refusal was. */
const denyOver = (
  child: Trace,
  policyTag: CompositeTag,
  reason: string,
  children: ReadonlyArray<Trace>,
): Trace =>
  child.undetermined === true ? denyMarked(policyTag, reason, children) : deny(policyTag, reason, children);

/**
 * The trace of a leaf, one entry per kind of judgement.
 *
 * A held leaf allows, a refused one is an established denial and an undetermined one
 * is the same denial with the mark (ADR-QD-214). Indexed by the judgement's own tag,
 * a tag this code wrote, so it needs no `Match` and no own-property read
 * (AGENTS.md section 5a). A leaf's denial is built only here: a builder that took any
 * tag and any mark would be a second way to build one.
 */
const LEAF_TRACE: {
  readonly Held: (policyTag: LeafPolicy["_tag"], fields: VisibleFields) => AllowingTrace;
  readonly Refused: (policyTag: LeafPolicy["_tag"], reason: string) => EstablishedDenial;
  readonly Undetermined: (policyTag: LeafPolicy["_tag"], reason: string) => MarkedDenial;
} = {
  Held: (policyTag, fields) => allow(policyTag, fields),
  Refused: (policyTag, reason) => ({
    policyTag,
    label: undefined,
    allowed: false,
    reason,
    children: NO_CHILDREN,
    visibleFields: undefined,
    obligations: NO_OBLIGATIONS,
  }),
  Undetermined: (policyTag, reason) => ({
    ...LEAF_TRACE.Refused(policyTag, reason),
    undetermined: true,
  }),
};

/** Whether a judgement denies, narrowing out the one that allows. */
const isDenial = <J extends LeafJudgement<LeafOutcome>>(
  judgement: J,
): judgement is Exclude<J, HeldJudgement> => judgement._tag !== "Held";

/**
 * A leaf's trace from its judgement: the allow, or the denial whose sentence the
 * outcome earns, marked exactly when the judgement is undetermined.
 */
const leafTrace = <J extends LeafJudgement<LeafOutcome>>(
  policyTag: LeafPolicy["_tag"],
  fields: VisibleFields,
  judgement: J,
  sentence: (outcome: Exclude<J, HeldJudgement>["outcome"]) => string,
): Trace =>
  isDenial(judgement)
    ? LEAF_TRACE[judgement._tag](policyTag, sentence(judgement.outcome))
    : LEAF_TRACE.Held(policyTag, fields);

/**
 * Why an attribute policy refused, read from the matcher's `Verdict`.
 *
 * One sentence per way a comparison can deny, so an absent attribute, an absent
 * reference, an incomparable value and a genuine mismatch — four problems with
 * four different fixes — are never reported as one another. "did not match" is
 * reserved for a comparison that ran and came out false: saying it of one that
 * never ran is the claim INV-QD-029 and BEH-QD-045 forbid. The value itself is
 * never printed; the attribute *name* is in the sentence, its contents are the
 * subject's data and stay out of a reason that reaches logs and, through
 * `AccessDenied`, error handlers.
 *
 * **`Neq` inverts the mismatch sentence.** A bare `Neq` denies with `NotHeld`
 * exactly when the value *equals* the excluded reference, so "did not match"
 * would claim the opposite of what happened; it reads "matched an excluded
 * value" instead (`Qadi.guard`'s INV-QD-032 test exercises that shape).
 *
 * **A composite carries an inner open answer out.** `matcher` is what
 * `HasAttribute`/`HasResourceAttribute` was given, and `judgeMatcher` reports a
 * composite's own absence and shape, and otherwise an inner `ReferenceAbsent` or
 * `Incomparable` as its own verdict (ADR-QD-215): `someMatch(eq(subject("missing")))`
 * that denies reads "has no reference value to compare against". The sentence
 * names only the leaf's attribute, never the inner reference, which the composite
 * did not resolve for every element (INV-QD-029). An inner `ValueAbsent` is an
 * answer and still reads "did not match".
 *
 * History: before CCR-QD-112 `Neq`'s absent-operand case matched rather than
 * failed; after it, the reason re-derived which operand was absent from the
 * boolean `evaluateMatcher` returned, through a second `ValueRef` dispatcher
 * kept in step with `resolveRef` by comment (ED-03's former entry 2), and only for
 * `Neq` — so `eq(subject("missing"))` and `dominates(…)` against an absent
 * reference still read "did not match", and `gte(3)` against `Infinity` or `"5"`
 * hid that the value was not comparable at all. The verdict says which, once
 * (ARCH-08, CCR-QD-173).
 */
const DENIAL_TEXT: Record<Exclude<Verdict, "Held">, (matcher: Matcher) => string> = {
  NotHeld: (matcher) => (matcher._tag === "Neq" ? "matched an excluded value" : "did not match"),
  ValueAbsent: () => "has no value",
  ReferenceAbsent: () => "has no reference value to compare against",
  Incomparable: () => "is not a value this matcher can compare",
};

const attributeReason = (
  side: "subject" | "resource",
  attribute: string,
  verdict: Exclude<Verdict, "Held">,
  matcher: Matcher,
): string => `${side} attribute '${attribute}' ${DENIAL_TEXT[verdict](matcher)}`;

// ---------------------------------------------------------------------------
// The port-reading arms. The reads themselves — question, span, metric and
// defect mapping — live in `PortAccess.ts`, shared with `toPredicate`; what is
// left here is the verdict sentence each answer earns. Plain functions, not
// `Effect.fn`: the span now belongs to the read, and a second named wrapper
// would double it.
// ---------------------------------------------------------------------------

/**
 * The sentence each way an acted leaf denies, keyed by the outcome that says which.
 *
 * `Performed` and `NotPerformed` are the answers opposite to the leaf's own: a
 * `HasNotActed` leaf meeting an event that happened, a `HasActed` leaf meeting one
 * that did not.
 */
const ACTED_DENIAL: Record<
  Exclude<ActedOutcome, "Held">,
  (subject: AuthSubject, event: string) => string
> = {
  Unknown: (_subject, event) => `no history is available for '${event}'`,
  Performed: (subject, event) => `subject '${subject.id}' has already performed '${event}'`,
  NotPerformed: (subject, event) => `subject '${subject.id}' has not performed '${event}'`,
};

/**
 * `HasActed`/`HasNotActed`'s arm.
 *
 * The two share every line: the row for the leaf's tag decides what the answer
 * means (`LEAF_VERDICTS`, ARCH-101), so there is nothing left for the two case
 * labels in `evaluateNode` to differ on. This arm chooses the sentence the outcome
 * earns. Extracted for the same reason `evaluateAllOf` and friends are:
 * `switch (policy._tag)` keeps dispatching in one glance, and what a given tag
 * actually *does* moves to a name instead of living inline in the arm.
 */
const evaluateActed = (
  policy: Extract<Policy, { _tag: "HasActed" | "HasNotActed" }>,
  subject: AuthSubject,
  resource: Resource | undefined,
) =>
  Effect.map(readLeaf("evaluate", subject, policy, resource), (answer) => {
    // An `Unknown` answer is `Held` under neither row, so both polarities deny
    // under an unwired port (ADR-QD-020).
    return leafTrace(
      policy._tag,
      policy.fields,
      LEAF_VERDICTS[policy._tag](answer),
      (outcome) => ACTED_DENIAL[outcome](subject, policy.event),
    );
  });

/**
 * The sentences of the three binary leaves, each keyed by the outcome that says why it denied.
 *
 * A binary leaf has one way to deny, `NotHeld`, and states it in a record keyed by the outcome
 * all the same, so every leaf's sentence is chosen the same way.
 */
const PERMISSION_DENIAL: Record<
  Exclude<BinaryOutcome, "Held">,
  (policy: Extract<Policy, { _tag: "HasPermission" }>) => string
> = {
  NotHeld: (policy) => `subject lacks permission '${permissionKey(policy.permission)}'`,
};

const ROLE_DENIAL: Record<
  Exclude<BinaryOutcome, "Held">,
  (policy: Extract<Policy, { _tag: "HasRole" }>) => string
> = {
  NotHeld: (policy) => `subject lacks role '${policy.role}'`,
};

const ACTION_DENIAL: Record<
  Exclude<BinaryOutcome, "Held">,
  (policy: Extract<Policy, { _tag: "HasAction" }>, action: string | undefined) => string
> = {
  NotHeld: (policy, action) => `action is '${action}', not '${policy.action}'`,
};

/**
 * The sentence each way a relationship leaf denies, keyed by the outcome that says which.
 *
 * Not "has no relation" for `Unknown`: nothing confirmed one. `"Unknown"` does not
 * mean "unwired" specifically — `RelationshipResolverNever` is the common source,
 * but a wired resolver may answer it too (a graph store with no namespace for this
 * relation, say; `RelationshipResolver.ts`'s `RelatedResult` doc says so). The port
 * cannot tell the two apart, so the sentence does not claim wiring is the cause —
 * that would be exactly the kind of unverified claim about a store INV-QD-029
 * forbids, the same defect this arm was added to fix in the first place
 * (BEH-QD-045).
 */
const RELATIONSHIP_DENIAL: Record<
  Exclude<RelationshipOutcome, "Held">,
  (
    subject: AuthSubject,
    policy: Extract<Policy, { _tag: "HasRelationship" }>,
    resourceId: string | undefined,
  ) => string
> = {
  Unrelated: (subject, policy, resourceId) =>
    `subject '${subject.id}' has no '${policy.relation}' relation to '${resourceId}'`,
  Unknown: (_subject, policy, resourceId) =>
    `no relationship resolver could confirm the '${policy.relation}' relation to '${resourceId}'`,
};

/**
 * The sentence each way a signature leaf denies, keyed by the outcome that says which.
 *
 * The two are told apart at no extra cost, since the port returns the full list
 * before the leaf's row matches it.
 */
const SIGNATURE_DENIAL: Record<
  Exclude<SignatureOutcome, "Held">,
  (subject: AuthSubject, policy: Extract<Policy, { _tag: "HasSignature" }>) => string
> = {
  NoneOnFile: (subject) => `no signatures are on file for subject '${subject.id}'`,
  NoneMatching: (subject, policy) =>
    `subject '${subject.id}' has no signature matching meaning '${policy.meaning}'` +
    (policy.signerRole === undefined ? "" : ` and signer role '${policy.signerRole}'`),
};

/** `HasRelationship`'s arm, extracted for the same reason `evaluateActed` is. */
const evaluateHasRelationship = (
  policy: Extract<Policy, { _tag: "HasRelationship" }>,
  subject: AuthSubject,
  resource: Resource | undefined,
) => {
  const resourceId = resourceIdOf(resource);
  return Effect.map(readLeaf("evaluate", subject, policy, resource), (related) =>
    leafTrace("HasRelationship", policy.fields, LEAF_VERDICTS.HasRelationship(related), (outcome) =>
      RELATIONSHIP_DENIAL[outcome](subject, policy, resourceId),
    ),
  );
};

/** The sentence a custom leaf denies with, keyed by the outcome that says why. */
const CUSTOM_DENIAL: Record<
  Exclude<BinaryOutcome, "Held">,
  (policy: Extract<Policy, { _tag: "HasCustom" }>) => string
> = {
  NotHeld: (policy) => `custom predicate '${policy.name}' returned false`,
};

/**
 * `HasCustom`'s arm, extracted for the same reason `evaluateActed` and
 * `evaluateHasRelationship` are.
 */
const evaluateHasCustom = (
  policy: Extract<Policy, { _tag: "HasCustom" }>,
  subject: AuthSubject,
  resource: Resource | undefined,
) =>
  Effect.map(readLeaf("evaluate", subject, policy, resource), (allowed) =>
    leafTrace("HasCustom", policy.fields, LEAF_VERDICTS.HasCustom(allowed), (outcome) =>
      CUSTOM_DENIAL[outcome](policy),
    ),
  );

/**
 * `HasSignature`'s arm, extracted for the same reason `evaluateActed`,
 * `evaluateHasRelationship` and `evaluateHasCustom` are.
 *
 * The row says whether a signature was found, and if not whether any were on file
 * at all; this arm chooses the sentence.
 */
const evaluateHasSignature = (
  policy: Extract<Policy, { _tag: "HasSignature" }>,
  subject: AuthSubject,
  resource: Resource | undefined,
) =>
  Effect.map(readLeaf("evaluate", subject, policy, resource), (signatures) =>
    leafTrace("HasSignature", policy.fields, LEAF_VERDICTS.HasSignature(policy, signatures), (outcome) =>
      SIGNATURE_DENIAL[outcome](subject, policy),
    ),
  );

/**
 * Dispatches a single policy node to its verdict, recursing into composites.
 *
 * The bound is read from the walk environment, so the only number a recursive
 * call passes is `depth`. Exported from this package-private module only so
 * `WalkEnvironment.tst.ts` can pin its parameters; it is not in the barrel
 * (ADR-QD-099, ADR-QD-172).
 *
 * `depth > maxDepth` is the per-node guard (BEH-QD-038), kept as defense in depth:
 * the root `evaluate` has already rejected any policy whose `policyDepth`
 * exceeds `maxDepth` before the first node, so `policyDepth(p) <= n` exactly
 * when `evaluate(p, { maxDepth: n })` does not raise `PolicyTooDeep`
 * (`RolesAndDepth.test.ts` asserts the agreement in both directions).
 *
 * Not `Effect.suspend`-wrapped as a whole: a leaf tag's real comparison
 * (its `LEAF_VERDICTS` row) runs immediately, as part of
 * building the `Effect.succeed(...)` this returns, rather than lazily when
 * that `Effect` is later run. A wrapper's *child*, though, is suspended
 * (`Not`/`Obliged`/`Labeled`): building the child's effect eagerly recursed
 * natively once per wrapper level, so a deep chain under a large `maxDepth`
 * overflowed the stack and became a defect (ARCH-02 C3e). The root
 * `evaluate`'s cache path defends itself against the leaf case with its own
 * `Effect.suspend` around the call; a future caller
 * that memoizes or races calls to this function directly needs the same
 * defense.
 */
export const evaluateNode = (
  policy: Policy,
  request: Evaluation,
  depth: number,
): Effect.Effect<Trace, EvaluationError, PortServices> => {
  const { admitted } = request;
  const { maxDepth } = admitted;
  if (depth > maxDepth) return Effect.fail(new PolicyTooDeep({ maxDepth }));

  const { subject, supplied, matcherContext } = admitted;
  const { action, resource } = matcherContext;

  switch (policy._tag) {
    case "HasPermission":
      return Effect.succeed(
        leafTrace(
          "HasPermission",
          policy.fields,
          LEAF_VERDICTS.HasPermission(policy, subject),
          (outcome) => PERMISSION_DENIAL[outcome](policy),
        ),
      );

    case "HasRole":
      return Effect.succeed(
        leafTrace(
          "HasRole",
          policy.fields,
          LEAF_VERDICTS.HasRole(policy, subject),
          (outcome) => ROLE_DENIAL[outcome](policy),
        ),
      );

    case "HasAttribute": {
      const absent = absenceOf(policy, supplied);
      if (absent !== undefined) return Effect.fail(errorOf(absent));
      return Effect.map(readLeaf("evaluate", subject, policy, undefined), (value) => {
        // One judgement gives both the decision and, on a denial, its reason.
        return leafTrace(
          "HasAttribute",
          policy.fields,
          LEAF_VERDICTS.HasAttribute(policy, value, matcherContext),
          (outcome) => attributeReason("subject", policy.attribute, outcome, policy.matcher),
        );
      });
    }

    case "HasResourceAttribute": {
      const absent = absenceOf(policy, supplied);
      if (absent !== undefined) return Effect.fail(errorOf(absent));
      // `absenceOf` has ruled out an absent resource; the `??` is the type's.
      const row = resource ?? NO_RESOURCE;
      const value = ownValue(row, policy.attribute);
      return Effect.succeed(
        leafTrace(
          "HasResourceAttribute",
          policy.fields,
          LEAF_VERDICTS.HasResourceAttribute(policy, value, matcherContext),
          (outcome) => attributeReason("resource", policy.attribute, outcome, policy.matcher),
        ),
      );
    }

    case "HasRelationship":
      return evaluateHasRelationship(policy, subject, resource);

    case "HasAction": {
      const absent = absenceOf(policy, supplied);
      if (absent !== undefined) return Effect.fail(errorOf(absent));
      return Effect.succeed(
        leafTrace(
          "HasAction",
          policy.fields,
          LEAF_VERDICTS.HasAction(policy, action),
          (outcome) => ACTION_DENIAL[outcome](policy, action),
        ),
      );
    }

    case "HasActed":
    case "HasNotActed":
      return evaluateActed(policy, subject, resource);

    case "HasCustom":
      return evaluateHasCustom(policy, subject, resource);

    case "HasSignature":
      return evaluateHasSignature(policy, subject, resource);

    case "AllOf":
      return evaluateAllOf(policy, request, depth);

    case "AnyOf":
      return evaluateAnyOf(policy, request, depth);

    case "Rules":
      return evaluateRules(policy, request, depth);

    case "Not":
      return Effect.map(
        Effect.suspend(() =>
          evaluateNode(policy.policy, request, depth + 1),
        ),
        (child) =>
          child.allowed
            ? deny("Not", "negated policy allowed", [child])
            : child.undetermined === true
              ? // A refusal that could not be established is no "did not hold": not(U)
                // is U, so the mark is carried, never inverted into an allow
                // (ADR-QD-215).
                denyMarked("Not", "negated policy could not be established", [child])
              : // Negation carries no field visibility of its own: knowing a
                // policy did *not* hold says nothing about which fields are safe.
                // It carries no obligations either, and needs no rule to say so:
                // the child denied, so it contributed none (ADR-QD-019).
                allow("Not", undefined, [child]),
      );

    case "Obliged":
      return Effect.map(
        Effect.suspend(() =>
          evaluateNode(policy.policy, request, depth + 1),
        ),
        (child) =>
          child.allowed
            ? // The duty attaches only to a permission that was granted.
              allow(
                "Obliged",
                child.visibleFields,
                [child],
                undefined,
                unionObligations([policy.obligation], child.obligations),
              )
            : denyOver(child, "Obliged", child.reason ?? "the obliged policy denied", [child]),
      );

    case "Labeled":
      return Effect.map(
        Effect.suspend(() =>
          evaluateNode(policy.policy, request, depth + 1),
        ),
        (child): Trace => {
          const labeled: Trace = {
            policyTag: "Labeled",
            label: policy.label,
            allowed: child.allowed,
            reason: child.reason,
            children: [child],
            visibleFields: child.visibleFields,
            obligations: child.obligations,
          };
          // An established node never carries the key at all.
          return child.undetermined === true ? { ...labeled, undetermined: true } : labeled;
        },
      );
  }
};

/**
 * The accumulator both `AllOf` paths drive, and the reason concurrency cannot
 * change an answer.
 *
 * The decision rules live in `stepAllOf`/`finishAllOf` and nowhere else. The
 * sequential path steps one child at a time and stops evaluating the moment a
 * step returns a verdict; the concurrent path evaluates every child and then
 * steps over the results **in declaration order**, stopping at the same index.
 * Same fold, same input order, same output — including the shape of
 * `Trace.children`, which is public and is what a reviewer reads.
 */
interface AllOfFold {
  readonly children: Array<Trace>;
  readonly fieldSets: Array<VisibleFields>;
  obligations: ReadonlyArray<Obligation>;
}

const beginAllOf = (): AllOfFold => ({
  children: [],
  fieldSets: [],
  obligations: NO_OBLIGATIONS,
});

/**
 * Returns a verdict once one child settles the question, `undefined` while
 * open. Short-circuits on the first *denying* child — `AllOf` needs every
 * child to allow, so one denial already decides it and nothing later runs.
 */
const stepAllOf = (fold: AllOfFold, trace: Trace): Trace | undefined => {
  fold.children.push(trace);
  if (!trace.allowed) {
    // The denying child's mark is the node's: it refused only because a question stayed open.
    return denyOver(trace, "AllOf", trace.reason ?? "a required policy denied", fold.children);
  }
  fold.fieldSets.push(trace.visibleFields);
  // Every child allowed, so every child's duties apply. Union, never
  // intersection — dropping one a branch required would be a quiet grant.
  fold.obligations = unionObligations(fold.obligations, trace.obligations);
  return undefined;
};

const finishAllOf = (
  policy: Extract<Policy, { _tag: "AllOf" }>,
  fold: AllOfFold,
): Trace =>
  allow(
    "AllOf",
    mergeFields(policy.fieldStrategy, fold.fieldSets),
    fold.children,
    undefined,
    fold.obligations,
  );

/**
 * `Effect.fnUntraced`, not `Effect.fn("qadi.allOf")` — the one composite
 * dispatcher of the three this ticket (#102) converts that has its own fold
 * logic in `stepAllOf`/`finishAllOf` above.
 *
 * Ticket #101's `EffectFn.bench.ts` measured what the named `Effect.fn` form
 * costs on exactly this call shape — one wrapped call per composite node,
 * recursing through `evaluateNode` — and found ≈2.7–2.9 µs/call go to a
 * second `Error()` capture, a span allocation and a `CurrentStackFrame`
 * record, none of which `Effect.fnUntraced` performs. Put in proportion
 * against `Evaluate.bench.ts`'s real numbers, that is an estimated ≈30–43% of
 * a matcher-heavy or wide evaluation and ≈54–66% of a ten-level-deep one —
 * `evaluateAllOf`/`evaluateAnyOf`/`evaluateRules` are exactly the functions
 * that pay this cost once per policy node, on every evaluation this library
 * performs, which is why the boundary is drawn at these three and not
 * elsewhere in this file. AGENTS.md §5 records the exception and the exact
 * function list; `scripts/check-house-style.mjs`'s `UNTRACED_BUDGET` enforces
 * it.
 *
 * The port reads (`PortAccess.ts`'s `LEAF_READS`: each scoped and custom entry
 * its port's own `Effect.fn`, the attribute entry a plain function whose miss
 * calls `resolveAttribute`, the attribute port's) and the root `evaluate` all stay traced — ADR-QD-051 ("a span
 * says what was asked, and a tracer is what reads it back") is product
 * observability a caller wires a real tracer to consume, not incidental cost,
 * and none of them runs once per policy *node* the way these three do. `requireScopedResourceId`
 * was a small helper called from inside `evaluateActed`, not a per-node dispatch
 * point, and stayed traced — converting it was considered and rejected as out of
 * scope (issue #102). ARCH-70 removed it: the check is `requireResourceId`
 * (`ScopedLeaf.ts`), called from `PortAccess.ts`'s `readScoped`, which opens no
 * span of its own (ADR-QD-134).
 *
 * The behavior this does **not** change: `Trace.children`/`policyTag`/
 * `reason`/`visibleFields`/`obligations` are built by `allow`/`deny`/
 * `stepAllOf`/`finishAllOf` themselves, independent of whatever wraps this
 * generator, so the evaluator's structure remains fully reconstructable from
 * `decision.trace` with no `qadi.allOf` span to read it from — proven in
 * `Evaluate.test.ts`'s "observability" suite, not just asserted here or in
 * ADR-QD-073.
 */
const evaluateAllOf = Effect.fnUntraced(function* (
  policy: Extract<Policy, { _tag: "AllOf" }>,
  request: Evaluation,
  depth: number,
) {
  const fold = beginAllOf();

  if (request.concurrency === undefined) {
    for (const child of policy.policies) {
      const verdict = stepAllOf(
        fold,
        yield* evaluateNode(child, request, depth + 1),
      );
      if (verdict !== undefined) return verdict;
    }
  } else {
    // `Effect.exit` per child, not a bare `evaluateNode` — `Effect.forEach`'s
    // default (fail-fast) error mode would abort the whole dispatch the
    // instant any child failed, so a later-indexed sibling's failure could
    // pre-empt an earlier-indexed sibling's `Deny` that a sequential walk
    // would have already returned. Exiting every child instead means every
    // child still runs (losing nothing the concurrent path evaluated before),
    // and the exits arrive in input order regardless of completion order, so
    // walking them below reproduces the sequential fold exactly: the first
    // index that is either a `Deny` or a failure wins, matching what
    // sequential evaluation would have reached that index with (ADR-QD-026).
    // Children after the decisive index are dropped either way: the work was
    // speculative, and keeping it would make the trace (or which error
    // surfaces) depend on a performance switch.
    const exits = yield* Effect.forEach(
      policy.policies,
      (child) => Effect.exit(evaluateNode(child, request, depth + 1)),
      { concurrency: request.concurrency },
    );
    for (const exit of exits) {
      if (Exit.isFailure(exit)) {
        return yield* Effect.failCause(exit.cause);
      }
      const verdict = stepAllOf(fold, exit.value);
      if (verdict !== undefined) return verdict;
    }
  }

  return finishAllOf(policy, fold);
});

/**
 * `AnyOf`'s counterpart to `AllOfFold` — same contract, mirrored: the decision
 * rules live in `stepAnyOf`/`finishAnyOf` and nowhere else, the sequential path
 * stops at the first step that returns a verdict, and the concurrent path
 * evaluates every child before folding the results **in declaration order**,
 * stopping at the same index. What differs from `AllOf` is *which* child
 * settles it — an allowing one, not a denying one — and that `exhaustive`
 * exists at all: `First` can return the instant it has a winner, but `Union`
 * and `Intersection` must see every allowing child to merge their field sets,
 * so the fold cannot short-circuit under those two the way `AllOf`'s always can.
 */
interface AnyOfFold {
  readonly children: Array<Trace>;
  readonly allowingFieldSets: Array<VisibleFields>;
  /** `First` may stop at the first allowing child; the others must see them all. */
  readonly exhaustive: boolean;
  obligations: ReadonlyArray<Obligation>;
  lastReason: string | undefined;
  /** A denied child could not be established, so the node's denial is not an established one. */
  undetermined: boolean;
}

const beginAnyOf = (policy: Extract<Policy, { _tag: "AnyOf" }>): AnyOfFold => ({
  children: [],
  allowingFieldSets: [],
  exhaustive: !anyOfStopsAtAllow(policy.fieldStrategy),
  obligations: NO_OBLIGATIONS,
  lastReason: undefined,
  undetermined: false,
});

/**
 * Returns a verdict once one child settles the question, `undefined` while
 * open. Short-circuits on the first *allowing* child under `First`
 * (`!fold.exhaustive`) — `AnyOf` needs only one child to allow, so a winner
 * already decides it there; `Union`/`Intersection` never return early here and
 * settle only in `finishAnyOf`, once every child has been folded in.
 */
const stepAnyOf = (fold: AnyOfFold, trace: Trace): Trace | undefined => {
  fold.children.push(trace);

  if (trace.allowed) {
    fold.allowingFieldSets.push(trace.visibleFields);
    fold.obligations = unionObligations(fold.obligations, trace.obligations);
    if (!fold.exhaustive) {
      // Under `First` the obligations are the winning branch's, so the set
      // depends on the order the author wrote the branches in. Accepted, and
      // stated: collecting from every branch would force exhaustive
      // evaluation and repeal INV-QD-005 for any tree carrying a duty.
      //
      // Returning `trace.visibleFields` *is* the merge: `!exhaustive` means
      // `FieldLattice.ts`'s `decidedByFirst` law holds, so `merge(sets)` is
      // `sets[0]`. Not a `mergeFields` call — that would allocate a one-element
      // array on the hot path for the same answer.
      return allow("AnyOf", trace.visibleFields, fold.children, undefined, fold.obligations);
    }
  } else {
    fold.lastReason = trace.reason;
    if (trace.undetermined === true) fold.undetermined = true;
  }
  return undefined;
};

const finishAnyOf = (
  policy: Extract<Policy, { _tag: "AnyOf" }>,
  fold: AnyOfFold,
): Trace => {
  if (fold.allowingFieldSets.length > 0) {
    return allow(
      "AnyOf",
      mergeFields(policy.fieldStrategy, fold.allowingFieldSets),
      fold.children,
      undefined,
      fold.obligations,
    );
  }
  const reason = fold.lastReason ?? "no alternative policy allowed";
  return fold.undetermined
    ? denyMarked("AnyOf", reason, fold.children)
    : deny("AnyOf", reason, fold.children);
};

/**
 * Short-circuits on the first allowing child — except under `Union`, which must
 * see every child to merge their field sets.
 *
 * `Intersection` on an `anyOf` is honoured rather than silently downgraded to
 * `First`, which is what the predecessor did.
 *
 * `Effect.fnUntraced` — see `evaluateAllOf`'s doc comment above for why this
 * and `evaluateRules` join it: the same measured per-call cost (issue #101),
 * the same boundary (composite dispatchers only, ADR-QD-051's port calls and
 * root `evaluate` excluded), the same AGENTS.md §5 / `UNTRACED_BUDGET`
 * bookkeeping, and the same proof that `Trace` fidelity does not depend on it.
 */
const evaluateAnyOf = Effect.fnUntraced(function* (
  policy: Extract<Policy, { _tag: "AnyOf" }>,
  request: Evaluation,
  depth: number,
) {
  const fold = beginAnyOf(policy);

  if (request.concurrency === undefined) {
    for (const child of policy.policies) {
      const verdict = stepAnyOf(
        fold,
        yield* evaluateNode(child, request, depth + 1),
      );
      if (verdict !== undefined) return verdict;
    }
  } else {
    // `Effect.exit` per child — see `evaluateAllOf`'s matching branch above for
    // why: `Effect.forEach`'s default fail-fast mode would let a later-indexed
    // sibling's failure pre-empt an earlier-indexed sibling's decisive `Allow`
    // (under `First`) that a sequential walk would already have returned. The
    // exits arrive in input order regardless of completion order, and walking
    // them below reproduces the sequential fold exactly: the first index that
    // is either decisive or a failure wins (ADR-QD-026).
    const exits = yield* Effect.forEach(
      policy.policies,
      (child) => Effect.exit(evaluateNode(child, request, depth + 1)),
      { concurrency: request.concurrency },
    );
    for (const exit of exits) {
      if (Exit.isFailure(exit)) {
        return yield* Effect.failCause(exit.cause);
      }
      const verdict = stepAnyOf(fold, exit.value);
      if (verdict !== undefined) return verdict;
    }
  }

  return finishAnyOf(policy, fold);
});

/**
 * Walks an ordered rule table.
 *
 * Exactly one rule decides, and the walk stops at the first rule that cannot be
 * overridden (INV-QD-017). `FirstApplicable` stops at the first rule that
 * applies at all; the overrides stop at the first rule carrying the effect
 * nothing later can beat, and must otherwise ask every rule — which inverts the
 * cost profile of the rest of the library, where allowing is the cheap outcome.
 *
 * `Effect.fnUntraced` — see `evaluateAllOf`'s doc comment above for why this
 * and `evaluateAnyOf` join it: the same measured per-call cost (issue #101),
 * the same boundary (composite dispatchers only, ADR-QD-051's port calls and
 * root `evaluate` excluded), the same AGENTS.md §5 / `UNTRACED_BUDGET`
 * bookkeeping, and the same proof that `Trace` fidelity does not depend on it.
 */
const evaluateRules = Effect.fnUntraced(function* (
  policy: Extract<Policy, { _tag: "Rules" }>,
  request: Evaluation,
  depth: number,
) {
  const children: Array<Trace> = [];

  /** The effect that ends the walk. `undefined` under `FirstApplicable`,
   *  where the first rule to apply at all is already final. */
  const decisiveEffect: RuleEffect | undefined = rulesDecisiveEffect(policy.combining);

  interface Applied {
    readonly index: number;
    readonly rule: Rule;
    readonly trace: Trace;
    /** The condition denied and could not be established: the row applies as a refusal. */
    readonly undetermined: boolean;
  }
  let firstApplying: Applied | undefined;
  let firstDecisive: Applied | undefined;
  /** The lowest index of an evaluated Permit row whose condition could not be established. */
  let firstUndeterminedPermit: number | undefined;

  /**
   * Folds one condition result at index `index`. Returns `true` when the walk is
   * settled and no later rule can change the outcome.
   *
   * Shared by both paths so the **deciding rule** is selected identically. Under
   * the overrides it is the first applying row of the winning effect *by index* —
   * selecting by arrival would make two runs of the same table owe different
   * duties, which is the constraint E3 contributed (ADR-QD-023).
   */
  // Takes `rule` alongside `index` rather than looking it up by indexing
  // `policy.rules[index]` — under `noUncheckedIndexedAccess` that access types
  // as possibly-`undefined` no matter how provably in-bounds the loop is, and
  // AGENTS.md §6 bans asserting past that with `!`. Both call sites below
  // already have `rule` in hand from iterating the array directly, so passing
  // it through costs nothing.
  const step = (index: number, rule: Rule, trace: Trace): boolean => {
    children.push(trace);
    // The row as evaluated: an out-of-union row is a Deny, so it is decisive under
    // `DenyOverrides` (reading only the deciding branch would let an earlier Permit win).
    const effect = effectiveEffect(rule.effect);
    // The mark is read as a fact on the trace, never from its reason (ADR-QD-214).
    const undetermined = !trace.allowed && trace.undetermined === true;
    // A Deny row that could not be asked applies as a refusal (ADR-QD-023, ADR-QD-214); a
    // Permit row that could not be asked does not apply, and is remembered so a later
    // refusal that only stood because of it is marked.
    if (!trace.allowed && !(undetermined && effect === "Deny")) {
      if (undetermined) firstUndeterminedPermit ??= index;
      return false;
    }

    const applied: Applied = { index, rule, trace, undetermined: !trace.allowed };
    firstApplying ??= applied;
    if (decisiveEffect === undefined) return true;
    if (effect === decisiveEffect) {
      firstDecisive = applied;
      return true;
    }
    return false;
  };

  if (request.concurrency === undefined) {
    for (const [index, rule] of policy.rules.entries()) {
      // The condition answers *does this rule apply*, never *is this permitted*.
      const trace = yield* evaluateNode(rule.condition, request, depth + 1);
      if (step(index, rule, trace)) break;
    }
  } else {
    // `Effect.exit` per child, not a bare `Effect.map` — see `evaluateAllOf`'s
    // matching branch above for why: `Effect.forEach`'s default fail-fast
    // error mode would abort the whole dispatch the instant any rule's
    // condition failed, so a later-indexed rule's failure could pre-empt an
    // earlier-indexed rule's already-decisive verdict that a sequential walk
    // would have already returned. Exiting every child instead means every
    // condition still runs (losing nothing the concurrent path evaluated
    // before), and the exits arrive in input order regardless of completion
    // order, so walking them below reproduces the sequential fold exactly:
    // the first index that is either decisive or a failure wins (ADR-QD-026).
    // `rule` and `index` still travel with the trace from the same `forEach`
    // that produced it, rather than being re-associated afterward by indexing
    // a second array — the same reasoning as `compile`'s rule table in
    // Predicate.ts.
    const exits = yield* Effect.forEach(
      policy.rules,
      (rule, index) =>
        Effect.exit(
          Effect.map(
            evaluateNode(rule.condition, request, depth + 1),
            (trace) => ({ index, rule, trace }),
          ),
        ),
      { concurrency: request.concurrency },
    );
    for (const exit of exits) {
      if (Exit.isFailure(exit)) {
        return yield* Effect.failCause(exit.cause);
      }
      const { index, rule, trace } = exit.value;
      if (step(index, rule, trace)) break;
    }
  }

  // Under the overrides, an applying rule of the other effect decides only
  // because nothing decisive was found — which is knowable solely by asking all.
  const decidingRule = firstDecisive ?? firstApplying;

  if (decidingRule === undefined) {
    // An unasked Permit row might have applied, so the refusal is not an established one.
    return firstUndeterminedPermit === undefined
      ? deny("Rules", "no rule applied", children)
      : denyMarked("Rules", "no rule applied", children);
  }

  if (decidingRule.undetermined) {
    return denyMarked("Rules", `rules[${decidingRule.index}] could not be established`, children);
  }

  if (effectiveEffect(decidingRule.rule.effect) === "Deny") {
    // `Not`'s rule: a refusal permits nothing, so it carries neither fields nor
    // obligations — whatever its own condition's trace holds (ADR-QD-023).
    const reason = `rules[${decidingRule.index}] denied`;
    // Marked when an unasked Permit row the walk evaluated could have beaten this refusal:
    // any such row under `PermitOverrides`, one at a lower index under `FirstApplicable`.
    const beatable =
      firstUndeterminedPermit !== undefined &&
      (decisiveEffect === "Permit" ||
        (decisiveEffect === undefined && firstUndeterminedPermit < decidingRule.index));
    return beatable ? denyMarked("Rules", reason, children) : deny("Rules", reason, children);
  }

  return {
    policyTag: "Rules" as const,
    allowed: true,
    // The only allowing node in the library that carries a reason. A rule
    // table's first question is *which row hit*, and it is asked in both
    // directions.
    reason: `rules[${decidingRule.index}] permitted`,
    children,
    visibleFields: decidingRule.trace.visibleFields,
    obligations: decidingRule.trace.obligations,
  };
});

/**
 * Answers a question by walking its policy.
 *
 * No id, no cache, no record, no span of its own: those are the lifecycle's
 * (`evaluate`). A plain function returning `Effect.suspend`, neither traced
 * nor in the `fnUntraced` budget: it runs once per evaluation and the root
 * span is `evaluate`'s (ADR-QD-073).
 *
 * `Effect.suspend`, not a direct call: `evaluateNode` is a plain switch, not
 * an `Effect.gen`, so for a leaf tag (HasRole, HasPermission, …) calling it
 * reads its verdict row (`LEAF_VERDICTS`) —
 * immediately, as part of building the `Effect.succeed(...)` it returns,
 * not lazily when that Effect later runs. Calling it unconditionally, before
 * the cache-hit check, would pay that cost on every ask whether or not the
 * cache already had the answer — exactly the "resolving forty fields forty
 * times" cost `DecisionCache`'s own doc comment exists to avoid.
 * `Effect.suspend` defers the call itself to when the walk is actually run,
 * so a cache hit never invokes `evaluateNode` at all — and, by the same
 * reasoning, never runs `admit` either, so the walk environment is built only
 * for a walk that runs.
 */
export const walk = (
  question: Question,
  concurrency: Concurrency | undefined,
): Effect.Effect<Trace, EvaluationError, PortServices> =>
  Effect.suspend(() => {
    // Admission is shared with `toPredicate` (`Admission.ts`): the depth gate,
    // judged on the policy before any node, and the walk environment, built once.
    const admitted = admit(question, "asked");
    if (Result.isFailure(admitted)) return Effect.fail(admitted.failure);
    return evaluateNode(admitted.success.policy, { admitted: admitted.success, concurrency }, 0);
  });
