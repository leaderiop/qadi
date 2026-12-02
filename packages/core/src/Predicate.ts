/**
 * Predicate output — a policy compiled into a row filter.
 *
 * The evaluator answers a question about a resource *in hand*. Row-level
 * security must decide about rows not yet loaded, so this is a **second
 * interpreter over the same tree**, returning a different type under a different
 * contract (ADR-QD-024).
 *
 * Two interpreters must agree, and nothing structural makes them. What makes
 * them here is that the predicate is executable: `evaluatePredicate` is the
 * reference semantics, so the agreement is a property that can be *run* rather
 * than an argument that is made (INV-QD-018). It is also what lets a caller
 * differential-test the SQL compiler they wrote against what Qadi meant.
 */
import * as Effect from "effect/Effect";
import * as Match from "effect/Match";
import * as Metric from "effect/Metric";
import * as Result from "effect/Result";
import { admit } from "./Admission.ts";
import type { Admitted } from "./Admission.ts";
import type { AttributeResolver } from "./AttributeResolver.ts";
import { compareVerdict, holds, isFiniteNumber, memberVerdict } from "./Compare.ts";
import type { CompareOp } from "./Compare.ts";
import type { AuthSubject } from "./AuthSubject.ts";
import { CurrentSubject } from "./CurrentSubject.ts";
import type { DecisionHistory } from "./DecisionHistory.ts";
import type { AttributeResolveError, DecisionHistoryUnavailable } from "./Errors.ts";
import type { MissingAction } from "./Errors.ts";
import { PolicyNotTranslatable } from "./Errors.ts";
import { predicatesTranslatedTotal } from "./EvaluationMetrics.ts";
import { askedOf, toPredicateSpan } from "./EvaluationSpan.ts";
import type { Matcher, MatcherContext, ValueRef } from "./Matcher.ts";
import { referencesResource } from "./Matcher.ts";
import { getByPath, ownValue } from "./Operand.ts";
import { LEAF_UNDETERMINED, LEAF_VERDICTS, absenceOf, errorOf, isHeld } from "./LeafNeeds.ts";
import type { ActionAbsence, LeafJudgement, LeafOutcome } from "./LeafNeeds.ts";
import { effectiveEffect, fieldsOf, foldPolicy, foldPolicyCases } from "./Policy.ts";
import { isAnyActedLeaf, readLeaf } from "./PortAccess.ts";
import type { AnyActedLeaf } from "./PortAccess.ts";
import type { LeafOf } from "./PortDescription.ts";
import { annotateAsked, annotateSpan } from "./PortSpanEncode.ts";
import { questionOf } from "./Question.ts";
import type { Question, QuestionOptions } from "./Question.ts";
import type { Combining, Policy, PolicyCases, RuleEffect } from "./Policy.ts";
import { anyOfStopsAtAllow, effectiveCombining, rulesDecisiveEffect } from "./ShortCircuit.ts";

// ---------------------------------------------------------------------------
// The predicate
// ---------------------------------------------------------------------------

/**
 * The comparison operators a `Compare` leaf carries. Declared in `Compare.ts`,
 * which owns what each one means; this is its public home.
 */
export type { CompareOp } from "./Compare.ts";

/**
 * A filter over rows. No SQL, no dialect, no database dependency.
 *
 * Hand-written with **no `Schema`**, unlike `Policy`. That is the ADR-QD-002
 * boundary applied rather than forgotten: a policy is persisted and re-parsed
 * from untrusted JSON, and a predicate is produced and consumed in the same
 * process — like `Decision` and `Trace`, which carry no codec either.
 */
export type Predicate =
  | { readonly _tag: "True" }
  | { readonly _tag: "False" }
  | {
      readonly _tag: "Compare";
      readonly column: string;
      readonly op: CompareOp;
      readonly value: unknown;
    }
  | {
      readonly _tag: "MemberOf";
      readonly column: string;
      readonly values: ReadonlyArray<unknown>;
    }
  | { readonly _tag: "And"; readonly predicates: ReadonlyArray<Predicate> }
  | { readonly _tag: "Or"; readonly predicates: ReadonlyArray<Predicate> }
  | { readonly _tag: "Negate"; readonly predicate: Predicate };

type True = Extract<Predicate, { readonly _tag: "True" }>;
type False = Extract<Predicate, { readonly _tag: "False" }>;

const TRUE: True = { _tag: "True" };
const FALSE: False = { _tag: "False" };

/**
 * Conjunction, simplifying as it builds.
 *
 * Not tidiness. Every subject-side node folds to a constant, so an unsimplified
 * result is mostly `True`, and the one outcome worth naming falls out of this:
 * a policy that reduces to `False` means **do not run the query**.
 */
const and = (predicates: ReadonlyArray<Predicate>): Predicate => {
  const kept: Array<Predicate> = [];
  for (const p of predicates) {
    if (p._tag === "False") return FALSE;
    if (p._tag === "True") continue;
    kept.push(p);
  }
  const first = kept[0];
  if (first === undefined) return TRUE;
  return kept.length === 1 ? first : { _tag: "And", predicates: kept };
};

const or = (predicates: ReadonlyArray<Predicate>): Predicate => {
  const kept: Array<Predicate> = [];
  for (const p of predicates) {
    if (p._tag === "True") return TRUE;
    if (p._tag === "False") continue;
    kept.push(p);
  }
  const first = kept[0];
  if (first === undefined) return FALSE;
  return kept.length === 1 ? first : { _tag: "Or", predicates: kept };
};

const negate = (predicate: Predicate): Predicate => {
  if (predicate._tag === "True") return FALSE;
  if (predicate._tag === "False") return TRUE;
  return { _tag: "Negate", predicate };
};

/**
 * What a node answers under translation: when it holds, and when it is a denial that
 * could not be established.
 *
 * Two formulas rather than one, because the walk reads them differently (ADR-QD-214):
 * a `Deny` row applies when its condition holds *or* cannot be established, while `Not`
 * keeps a denial that could not be established undetermined, so it still denies
 * (ADR-QD-215). `cannot` is a formula of its own and never a `False` constant that
 * `negate` could turn into an allow. Private to this module and out of the barrel
 * (AGENTS.md §9).
 */
interface Judged {
  readonly holds: Predicate;
  readonly cannot: Predicate;
}

/** A condition that was established, whether it held or not. */
const established = <H extends Predicate>(holds: H): { readonly holds: H; readonly cannot: False } => ({
  holds,
  cannot: FALSE,
});

/** A leaf translation could not ask: it does not hold, and it cannot be established. */
const UNDETERMINED: Judged = { holds: FALSE, cannot: TRUE };

/**
 * One leaf's answer: undetermined exactly when `LEAF_UNDETERMINED` says its outcome is, so
 * the table `Walk.ts` reads stays the only statement of which outcomes those are.
 */
const answered = (outcome: LeafOutcome): Judged =>
  LEAF_UNDETERMINED[outcome] ? UNDETERMINED : established(isHeld(outcome) ? TRUE : FALSE);

/**
 * What each kind of leaf judgement folds to, one entry per kind.
 *
 * A held leaf is the constant `True`, a refused one the constant `False`, and an
 * undetermined one holds nowhere and cannot be established, so `Not` keeps it
 * denying (ADR-QD-215). The undetermined entry's type is `{ holds: False; cannot: True }`,
 * so folding an open answer as an established `False`, which `Not` would turn into an
 * allow, does not compile. Indexed by the judgement's own tag, as `Walk.ts`'s trace
 * table is (AGENTS.md section 5a).
 */
const LEAF_JUDGED: {
  readonly Held: { readonly holds: True; readonly cannot: False };
  readonly Refused: { readonly holds: False; readonly cannot: False };
  readonly Undetermined: { readonly holds: False; readonly cannot: True };
} = {
  Held: established(TRUE),
  Refused: established(FALSE),
  Undetermined: { holds: FALSE, cannot: TRUE },
};

/** One leaf's fold, from its judgement. */
const judged = (judgement: LeafJudgement<LeafOutcome>): Judged => LEAF_JUDGED[judgement._tag];

/*
 * Module-local bindings of `Compare.ts`'s verdicts and `Operand.ts`'s own-property
 * read, read once at load: `evaluatePredicate` runs once per node per row, and
 * under a module runner that turns imported bindings into getters a direct call
 * pays one per leaf per row (the same measurement that put them in `Matcher.ts`,
 * ARCH-08 T8).
 */
const compareLocal = compareVerdict;
const memberLocal = memberVerdict;
const holdsLocal = holds;
const ownValueLocal = ownValue;

/**
 * The reference semantics of a predicate, applied to one row.
 *
 * This is what makes a second interpreter trustworthy rather than merely
 * plausible. Callers compiling to SQL should differential-test against it.
 *
 * A `Compare` or `MemberOf` leaf is `Compare.ts`'s verdict for the row's cell —
 * the same function `judgeMatcher` applies to a resolved value — so the leaves
 * of the two interpreters cannot disagree by construction (INV-QD-091). Before
 * ARCH-08 they were two hand-kept copies, and the row half of the finite rule
 * was missing here (CCR-QD-172).
 *
 * Dispatches through a `Match.type<Predicate>()` built once at module scope,
 * per AGENTS.md §5a's guidance for a per-row, per-node hot path — this
 * replaces a `Match.value(self)` that was rebuilt on every call, the form a
 * naive conversion produces and the one §5a measures as 3.5–7.7x slower at
 * the dispatch site. `row` is call-time state a matcher built once at module
 * scope cannot see, so — exactly like the four house-style-budgeted switches
 * this is *not* one of — each arm returns a closure over `row` rather than
 * reading it directly. Matcher.ts's `referencesAction`/`referencesResource`
 * (imported below, used further down) need no such closure because they take
 * no second argument; `restrictsFields` (below) is a fold over `Policy.ts`'s
 * `fieldsOf` and dispatches on nothing here.
 */
type Row = Readonly<Record<string, unknown>>;

const dispatchPredicate: (self: Predicate) => (row: Row) => boolean = Match.type<Predicate>().pipe(
  Match.tagsExhaustive({
    True: () => (_row: Row) => true,
    False: () => (_row: Row) => false,
    Compare: (p) => (row: Row) => holdsLocal(compareLocal(p.op, ownValueLocal(row, p.column), p.value)),
    MemberOf: (p) => (row: Row) => holdsLocal(memberLocal(ownValueLocal(row, p.column), p.values)),
    And: (p) => (row: Row) => p.predicates.every((inner) => evaluatePredicate(inner, row)),
    Or: (p) => (row: Row) => p.predicates.some((inner) => evaluatePredicate(inner, row)),
    Negate: (p) => (row: Row) => !evaluatePredicate(p.predicate, row),
  }),
);

export const evaluatePredicate = (
  self: Predicate,
  row: Readonly<Record<string, unknown>>,
): boolean => dispatchPredicate(self)(row);

// ---------------------------------------------------------------------------
// Translation
// ---------------------------------------------------------------------------

/**
 * What translation needs.
 *
 * Narrower than `EvaluationServices` and listed rather than derived: the set is
 * chosen by *what folds to a constant*, not by subtraction. `RelationshipResolver`
 * is absent because a relationship is keyed by `resourceId` and cannot fold, and
 * `EvaluationId` because no decision is produced.
 */
export type PredicateServices = CurrentSubject | AttributeResolver | DecisionHistory;

/**
 * What `toPredicate` is asked: {@link QuestionOptions} without `resource`.
 *
 * Derived rather than listed, so an option that can change `evaluate`'s answer
 * reaches translation by this type and cannot be silently ignored by it
 * (INV-QD-018, ARCH-41). `resource` is absent by design: a predicate filters
 * rows not yet loaded (ADR-QD-024). `Question.test.ts` classifies every key.
 */
export type PredicateOptions = Omit<QuestionOptions, "resource">;

const untranslatable = (
  policyTag: string,
  reason: string,
): Effect.Effect<never, PolicyNotTranslatable> =>
  Effect.fail(new PolicyNotTranslatable({ policyTag, reason }));

type Folded = { readonly value: unknown } | undefined;

/**
 * Resolves the constant side of a comparison, or reports that there is none.
 *
 * Mirrors the matcher's `resolveRef`, which is private to that module. The
 * duplication is four lines and the alternative is exporting a helper whose
 * whole meaning is "the evaluator's internals"; what matters is that both read
 * the same four cases the same way, and the agreement property is what says
 * they do.
 */
const constantRef = (ref: ValueRef, context: MatcherContext): Folded =>
  Match.value(ref).pipe(
    Match.tagsExhaustive({
      SubjectRef: (r): Folded => ({ value: getByPath(context.subject, r.path) }),
      SubjectIdRef: (): Folded => ({ value: context.subjectId }),
      ActionRef: (): Folded => ({ value: context.action }),
      LiteralRef: (r): Folded => ({ value: r.value }),
      // A second column. `column op column` is the one comparison `Predicate`
      // cannot express, and a dotted path names a column no schema has.
      ResourceRef: (): Folded => undefined,
    }),
  );

/**
 * Translates a resource-attribute matcher into a column comparison.
 *
 * This maps a matcher tag to a `CompareOp` (or `MemberOf`) and nothing more:
 * what each operator *means* is `Compare.ts`'s, which both `judgeMatcher` and
 * `evaluatePredicate` apply, so the mapping cannot carry a second copy of a rule.
 */
const columnPredicate = (
  column: string,
  matcher: Matcher,
  context: MatcherContext,
): Predicate | undefined => {
  /** `Eq` and `Neq` are the only matchers whose other side may be a column. */
  const comparison = (op: "Eq" | "Neq", ref: ValueRef): Predicate | undefined => {
    const other = constantRef(ref, context);
    return other === undefined ? undefined : { _tag: "Compare", column, op, value: other.value };
  };
  return Match.value(matcher).pipe(
    Match.tagsExhaustive({
      Eq: (m) => comparison("Eq", m.ref),
      Neq: (m) => comparison("Neq", m.ref),
      Gte: (m): Predicate => ({ _tag: "Compare", column, op: "Gte", value: m.value }),
      Lt: (m): Predicate => ({ _tag: "Compare", column, op: "Lt", value: m.value }),
      In: (m): Predicate => ({ _tag: "MemberOf", column, values: m.values }),
      Dominates: () => undefined,
      Exists: () => undefined,
      Contains: () => undefined,
      FieldMatch: () => undefined,
      SomeMatch: () => undefined,
      EveryMatch: () => undefined,
      Size: () => undefined,
    }),
  );
};

/**
 * `cell !== undefined`, written in existing tags: `column = value OR column <> value`.
 *
 * `evaluatePredicate` reads an absent key as `ValueAbsent`, which neither comparison
 * holds for, so only a present cell satisfies it. Without it a missing key would read
 * as undetermined, and a deny row over a column a row does not carry would refuse
 * where `evaluate` says the rule does not apply (an absent value is established,
 * ADR-QD-214). `value` is any literal of the column's type; `null` is the one that
 * needs no type.
 */
const presentWith = (column: string, value: unknown): Predicate =>
  or([
    { _tag: "Compare", column, op: "Eq", value },
    { _tag: "Compare", column, op: "Neq", value },
  ]);

/**
 * The answer of a column leaf: when it holds, and for which rows `evaluate` could not
 * establish it (ADR-QD-214).
 *
 * `cannot` mirrors `Compare.ts`'s verdicts for a *present* cell: a reference that
 * resolved absent, or a range bound that is not finite, makes every present cell
 * undetermined; a finite range bound does so for a cell that is neither at least nor
 * below it (a string, `null`, `NaN`, an infinity). `Eq`, `Neq` and membership never are
 * (`Compare.ts` gives them only `Held` and `NotHeld` for a present cell). The formula
 * is written with the same two comparisons `evaluatePredicate` applies, so a cell the
 * reference calls incomparable is exactly one neither comparison holds for.
 */
const columnJudged = (leaf: Predicate): Judged => {
  if (leaf._tag !== "Compare") return established(leaf);
  const { column, op, value } = leaf;
  const range = op === "Gte" || op === "Lt";
  if (value === undefined || (range && !isFiniteNumber(value))) {
    // Every present cell is `ReferenceAbsent` or `Incomparable`, so the leaf never holds.
    return { holds: FALSE, cannot: presentWith(column, null) };
  }
  return range
    ? {
        holds: leaf,
        cannot: and([
          presentWith(column, value),
          negate({ _tag: "Compare", column, op: "Gte", value }),
          negate({ _tag: "Compare", column, op: "Lt", value }),
        ]),
      }
    : established(leaf);
};

const isTrue = (value: boolean): boolean => value;

/**
 * True when any node in the tree restricts visible fields.
 *
 * `toPredicate` calls this *before* `compile` (which demands the proof it feeds),
 * over a policy already shown to be within `maxDepth`. A plain fold over
 * `Policy.ts`'s `fieldsOf` — which tags carry `fields` is that module's fact, not
 * a list kept here (ARCH-02 C4) — so a new tag that narrows visibility is a
 * compile error there rather than a silent `false` here. Stack-safe through
 * `foldPolicy`, which matters because the caller chooses `maxDepth`: the guard
 * used to be only as good as that number, and `toPredicate(not^1000(…), {
 * maxDepth: 1e9 })` threw a raw `RangeError` from the old native recursion.
 */
const restrictsFields = (policy: Policy): boolean =>
  foldPolicy<boolean>(
    policy,
    (node, children) => fieldsOf(node) !== undefined || children.some(isTrue),
  );

/**
 * What a translation can fail with once it is running — a port that failed, or
 * an action nobody supplied. Refusals and depth are decided before anything runs
 * (see {@link compileTree}), so `PolicyNotTranslatable` and `PolicyTooDeep` are not
 * in this set.
 */
type RunError = AttributeResolveError | DecisionHistoryUnavailable | MissingAction;

/**
 * A translation, planned.
 *
 * What `compile` produces and `run` walks. Closed, so `run` is exhaustive over
 * it: a node that cannot be translated is not a member, and `run` never meets
 * one — the refusal is `compile`'s output, not an arm `run` could reach.
 */
type Plan =
  // A leaf the subject and the request settle: carries the fold of its judgement.
  | { readonly _tag: "Constant"; readonly judged: Judged }
  | { readonly _tag: "Column"; readonly judged: Judged }
  | { readonly _tag: "AskAttribute"; readonly leaf: LeafOf["HasAttribute"] }
  | { readonly _tag: "AskActed"; readonly leaf: AnyActedLeaf }
  | { readonly _tag: "NeedAction"; readonly absence: ActionAbsence }
  | { readonly _tag: "Conjunction"; readonly plans: ReadonlyArray<Plan> }
  | {
      readonly _tag: "Disjunction";
      readonly plans: ReadonlyArray<Plan>;
      readonly stopsAtTrue: boolean;
    }
  | { readonly _tag: "Negation"; readonly plan: Plan }
  | {
      readonly _tag: "RuleTable";
      readonly rules: ReadonlyArray<{ readonly effect: RuleEffect; readonly plan: Plan }>;
      readonly combining: Combining;
    };

/**
 * A node `compile` refuses: outside the translatable subset
 * (`PolicyNotTranslatable`). A class rather than a tagged object so that telling
 * a refusal from a plan is an `instanceof`, with no discriminant literal on the
 * plan side that nothing would ever read.
 */
class Refusal {
  constructor(
    readonly policyTag: string,
    readonly reason: string,
  ) {}
}

type Compiled = Plan | Refusal;

/** Widens a plan to {@link Compiled}, so a literal's `_tag` is not re-inferred as `string`. */
const planned = (plan: Plan): Compiled => plan;

const refused = (policyTag: string, reason: string): Compiled => new Refusal(policyTag, reason);

/**
 * Plans one `Policy` tree — or refuses it. Pure and synchronous.
 *
 * Every property of the *tree* is decided here: whether a node is in the
 * translatable subset (`PolicyNotTranslatable`, BEH-QD-123) and, by the
 * {@link Admitted} proof it demands (which carries the policy it admitted, and
 * this walks that one), whether it is too deep. None of it
 * depends on the subject's attributes, the action, or what any port answers, so
 * a policy that refuses for one caller refuses for all of them — it cannot work
 * for an admin in development and fail in production. The first refusal in
 * depth-first declaration order wins.
 *
 * What is *not* decided here is what depends on the request and the stores: an
 * absent action becomes a `NeedAction` node and fails only if `run` reaches it
 * (INV-QD-011), exactly as the evaluator fails only on reach.
 *
 * It reads the walk environment admission built for a row (`Admitted<"row">`): the
 * row is the resource, so it is supplied by type rather than by a literal here
 * (ADR-QD-172).
 */
const compileTree = (admitted: Admitted<"row">): Compiled => {
  const { subject, supplied, matcherContext: context } = admitted;
  const { action } = context;

  /** Plans every folded child in order, stopping at the first refusal. */
  const plansOf = (folded: ReadonlyArray<Compiled>): ReadonlyArray<Plan> | Refusal => {
    const plans: Array<Plan> = [];
    for (const compiled of folded) {
      if (compiled instanceof Refusal) return compiled;
      plans.push(compiled);
    }
    return plans;
  };

  /**
   * The scope is what decides a history question. `"Any"` asks about the
   * subject and folds; `"Resource"` asks once per row, which is the cost a
   * predicate exists to avoid.
   */
  const history = (leaf: LeafOf["HasActed"] | LeafOf["HasNotActed"]): Compiled =>
    isAnyActedLeaf(leaf)
      ? planned({ _tag: "AskActed", leaf })
      : refused(leaf._tag, "a resource-scoped history question is keyed by the row");

  /**
   * One node's plan, from its already-compiled children, each arm receiving
   * them in the tag's own shape (`PolicyCases`): a wrapper its one child, a
   * `Rules` table one `{ rule, result }` per row (ARCH-17). Built per call
   * because the arms close over the subject, the action and the matcher context.
   */
  const cases: PolicyCases<Compiled> = {
    HasRole: (p) => planned({ _tag: "Constant", judged: judged(LEAF_VERDICTS.HasRole(p, subject)) }),

    HasPermission: (p) =>
      planned({ _tag: "Constant", judged: judged(LEAF_VERDICTS.HasPermission(p, subject)) }),

    HasAction: (p) => {
      const absent = absenceOf(p, supplied);
      return absent !== undefined
        ? planned({ _tag: "NeedAction", absence: absent })
        : planned({ _tag: "Constant", judged: judged(LEAF_VERDICTS.HasAction(p, action)) });
    },

    HasAttribute: (p) => {
      // Folds against the subject — but only if it does not reach for a column
      // on the other side of the comparison.
      if (referencesResource(p.matcher)) {
        return refused(
          "HasAttribute",
          "the matcher compares against the resource, which is a column",
        );
      }
      const absent = absenceOf(p, supplied);
      if (absent !== undefined) return planned({ _tag: "NeedAction", absence: absent });
      return planned({ _tag: "AskAttribute", leaf: p });
    },

    HasResourceAttribute: (p) => {
      const absent = absenceOf(p, supplied);
      if (absent !== undefined) return planned({ _tag: "NeedAction", absence: absent });
      const column = columnPredicate(p.attribute, p.matcher, context);
      return column === undefined
        ? refused(
            "HasResourceAttribute",
            `matcher '${p.matcher._tag}' on column '${p.attribute}' has no predicate form`,
          )
        : planned({ _tag: "Column", judged: columnJudged(column) });
    },

    HasActed: history,
    HasNotActed: history,

    HasRelationship: () =>
      refused("HasRelationship", "a relationship is keyed by the row's id and cannot fold"),

    // Opaque, externally-registered logic — there is nothing here to fold,
    // and approximating it would be exactly the failure mode ADR-QD-024
    // refuses (ADR-QD-055).
    HasCustom: (p) =>
      refused(
        "HasCustom",
        `'${p.name}' is opaque, externally-registered logic and cannot be reduced to a resource-independent expression`,
      ),

    // Looked up through an external port (SignatureHistory), keyed by
    // subject/resource — not a column any row carries, the same reason
    // HasRelationship refuses rather than HasCustom's opacity reason
    // (INV-QD-056).
    HasSignature: () =>
      refused(
        "HasSignature",
        "a signature is looked up through an external port and cannot fold into a resource-independent expression",
      ),

    // INV-QD-013 reaching a construct it could not otherwise reach: a
    // predicate has no channel to carry a duty, so rows selected by one would
    // be handed over with a condition nobody was told about.
    Obliged: () =>
      refused(
        "Obliged",
        "a predicate cannot carry an obligation, and rows would be handed over with it unmet",
      ),

    AllOf: (_p, folded) => {
      const plans = plansOf(folded);
      return plans instanceof Refusal ? plans : planned({ _tag: "Conjunction", plans });
    },

    AnyOf: (p, folded) => {
      const plans = plansOf(folded);
      return plans instanceof Refusal
        ? plans
        : planned({
            _tag: "Disjunction",
            plans,
            stopsAtTrue: anyOfStopsAtAllow(p.fieldStrategy),
          });
    },

    Not: (_p, plan) => (plan instanceof Refusal ? plan : planned({ _tag: "Negation", plan })),

    // Transparent. The label survives only in the caller's own logging; a
    // predicate has no trace to put it on.
    Labeled: (_p, plan) => plan,

    Rules: (p, rows) => {
      // Walks the rows once, in row order: the first refusal wins, and each
      // plan is carried with its own row's effect, so a reorder-one-without-the-
      // other bug is unrepresentable rather than merely unlikely.
      const rules: Array<{ readonly effect: RuleEffect; readonly plan: Plan }> = [];
      for (const { rule, result } of rows) {
        if (result instanceof Refusal) return result;
        // Each row is planned with the effect it is evaluated as, so `formulaFor` and
        // the run's stop test see only `Permit` or `Deny` (ADR-QD-213).
        rules.push({ effect: effectiveEffect(rule.effect), plan: result });
      }
      // The effective algorithm, not the raw field: a value outside the union
      // walks and translates as `DenyOverrides`, as the evaluator decides it
      // (`ShortCircuit.ts`), rather than reaching `formulaFor`'s
      // `Match.exhaustive` and throwing (CCR-QD-174).
      return planned({ _tag: "RuleTable", rules, combining: effectiveCombining(p.combining) });
    },
  };

  // Folded through `foldPolicyCases`, not recursed natively: a caller-held policy has
  // no decode bound and `maxDepth` is the caller's to set arbitrarily high. Every
  // child is compiled before its parent, which is harmless because compiling is
  // pure, and the first refusal in declaration order still wins because
  // `plansOf` takes the first one it meets in `childrenOf`'s order.
  return foldPolicyCases(admitted.policy, cases);
};

/**
 * One rule row `run` asked: what its condition answered, and whether the row applies.
 *
 * A `Deny` row applies when its condition holds or cannot be established; a `Permit`
 * row only when it holds (ADR-QD-214). The effect is the one the row is evaluated as.
 */
interface TableRow {
  readonly effect: RuleEffect;
  readonly holds: Predicate;
  readonly cannot: Predicate;
  readonly applies: Predicate;
}

/**
 * A rule table as a set-based formula, over the rows `run` asked: when it holds, and when
 * its refusal could not be established.
 *
 * The overrides do not depend on position, so each is a few lines. `FirstApplicable`
 * does, and pays for it: every `Permit` row must exclude every row above it, so
 * an n-row table becomes O(n²) conjuncts. That is the honest cost of pushing an
 * ordered walk into an engine that has no order.
 *
 * `cannot` mirrors the walk's mark (`Walk.ts`, ADR-QD-214): the table's refusal is
 * unestablished when the first applying `Deny` row is, or when no row applied and a
 * `Permit` row could not be asked. It is a formula over the same rows as `holds`, so
 * the two cannot disagree about which row decided.
 */
const formulaFor = (combining: Combining, rows: ReadonlyArray<TableRow>): Judged => {
  const permits = rows.filter(({ effect }) => effect === "Permit");
  const denies = rows.filter(({ effect }) => effect === "Deny");
  const permitHolds = or(permits.map(({ holds }) => holds));
  const anyPermitCannot = or(permits.map(({ cannot }) => cannot));
  const anyDenyApplies = or(denies.map(({ applies }) => applies));
  // The first applying Deny row, by index among the Deny rows, is the one that cannot be established.
  const firstDenyCannot = or(
    denies.map(({ cannot }, k) =>
      and([cannot, ...denies.slice(0, k).map(({ applies }) => negate(applies))]),
    ),
  );
  const above = (index: number): ReadonlyArray<Predicate> =>
    rows.slice(0, index).map(({ applies }) => negate(applies));

  return Match.value(combining).pipe(
    // A Permit anywhere decides; otherwise a Deny does, or nothing applied.
    // Both remaining cases refuse.
    Match.when("PermitOverrides", (): Judged => ({
      holds: permitHolds,
      cannot: and([negate(permitHolds), or([firstDenyCannot, anyPermitCannot])]),
    })),
    Match.when("DenyOverrides", (): Judged => ({
      holds: and([negate(anyDenyApplies), permitHolds]),
      cannot: or([
        firstDenyCannot,
        and([negate(anyDenyApplies), negate(permitHolds), anyPermitCannot]),
      ]),
    })),
    Match.when("FirstApplicable", (): Judged => ({
      holds: or(
        rows.map(({ effect, holds }, index) =>
          effect === "Permit" ? and([...above(index), holds]) : FALSE,
        ),
      ),
      // A refusal at row `i` stands unestablished when the row is, or when an unasked Permit row above could have beaten it.
      cannot: or([
        ...rows.map(({ effect, applies, cannot }, index) =>
          effect === "Deny"
            ? and([
                ...above(index),
                applies,
                // An earlier Deny row's `cannot` implies its `applies`, which `above` already negates, so only a Permit row's can add here.
                or([cannot, ...rows.slice(0, index).map((earlier) => earlier.cannot)]),
              ])
            : FALSE,
        ),
        and([...above(rows.length), anyPermitCannot]),
      ]),
    })),
    Match.exhaustive,
  );
};

/**
 * Walks a {@link Plan}, asking ports through `PortAccess.ts`, and stops where the
 * evaluator stops.
 *
 * Answers a {@link Judged} pair, built from existing `Predicate` tags only: a leaf the
 * walk could not ask is `{ holds: False, cannot: True }`, and `Not` reads both, so a
 * negated unestablished denial stays undetermined and denies, as `evaluate` does
 * (ADR-QD-215). `toPredicate` returns the root's `holds`.
 *
 * A composite stops at the first child that runs to a *constant* that settles it
 * under the evaluator's own rule (`ShortCircuit.ts`): a `False` `holds` for `allOf`
 * (an undetermined child is one), a `True` for an `anyOf` that may stop at an allow,
 * and for a rule table the row whose *applies* formula is `True` with the effect
 * nothing later can beat (INV-QD-017). A `Deny` row applies when it holds or cannot be
 * established, so the stop moves with the walk's. So translation asks no port the
 * evaluator would not, and fails on no port the evaluator would not reach
 * (INV-QD-058).
 *
 * **Pruning never changes a successful predicate**, which is why it is safe to
 * stop early and what Stryker cannot tell a reader. A pruned `Conjunction` child
 * could only have been `and`-ed with a `False`, so `holds` is `False` regardless, and
 * the pruned child's `cannot` sits behind that `False` prefix. A pruned `Disjunction`
 * child could only have been `or`-ed with a `True`, so `holds` is `True` regardless.
 * A pruned `RuleTable` suffix contributes only `False` terms: every later formula
 * conjoins the negation of the settled `True` applies formula, and under
 * `PermitOverrides` a `True` permit leaves nothing for `cannot` to say. Pruning
 * therefore removes port calls and failures the evaluator would also never reach, and
 * nothing else.
 *
 * Sequential on purpose: a concurrent translation would ask ports past the evaluator's
 * stop (INV-QD-017), and `Effect.forEach` has no way to stop at a settling child.
 *
 * A plain function, not `Effect.fn`: it runs once per translation, not per row,
 * and a port read inside it owns its own span.
 */
const run = (
  plan: Plan,
  subject: AuthSubject,
  context: MatcherContext,
): Effect.Effect<Judged, RunError, AttributeResolver | DecisionHistory> =>
  Match.value(plan).pipe(
    Match.tagsExhaustive({
      Constant: (p) => Effect.succeed(p.judged),
      Column: (p) => Effect.succeed(p.judged),
      AskAttribute: (p) =>
        Effect.map(readLeaf("toPredicate", subject, p.leaf, undefined), (value) =>
          answered(LEAF_VERDICTS.HasAttribute(p.leaf, value, context)),
        ),
      AskActed: (p) =>
        Effect.map(readLeaf("toPredicate", subject, p.leaf, undefined), (answer) =>
          judged(LEAF_VERDICTS[p.leaf._tag](answer)),
        ),
      NeedAction: (p) => Effect.fail(errorOf(p.absence)),
      // Suspended: building the child eagerly recursed natively once per `Not`
      // level, so a deep chain under a large `maxDepth` overflowed the stack.
      Negation: (p) =>
        // `cannot` implies `negate(holds)`, so a child that cannot be established stays
        // undetermined and denies, and an established denial still allows (ADR-QD-215).
        Effect.map(Effect.suspend(() => run(p.plan, subject, context)), ({ holds, cannot }) => ({
          holds: and([negate(holds), negate(cannot)]),
          cannot,
        })),
      Conjunction: (p) =>
        Effect.gen(function* () {
          const holding: Array<Predicate> = [];
          const cannots: Array<Predicate> = [];
          for (const inner of p.plans) {
            const result = yield* run(inner, subject, context);
            // A child is the first denial only if every one before it held.
            cannots.push(and([...holding, result.cannot]));
            holding.push(result.holds);
            // `False` settles an `and`: nothing after it can matter.
            if (result.holds._tag === "False") break;
          }
          return { holds: and(holding), cannot: or(cannots) };
        }),
      Disjunction: (p) =>
        Effect.gen(function* () {
          const holding: Array<Predicate> = [];
          const cannots: Array<Predicate> = [];
          for (const inner of p.plans) {
            const result = yield* run(inner, subject, context);
            holding.push(result.holds);
            cannots.push(result.cannot);
            if (p.stopsAtTrue && result.holds._tag === "True") break;
          }
          // The denial is unestablished when some child's was and none held.
          return { holds: or(holding), cannot: and([or(cannots), negate(or(holding))]) };
        }),
      RuleTable: (p) =>
        Effect.gen(function* () {
          const decisive = rulesDecisiveEffect(p.combining);
          const rows: Array<TableRow> = [];
          for (const rule of p.rules) {
            const { holds, cannot } = yield* run(rule.plan, subject, context);
            const applies = rule.effect === "Deny" ? or([holds, cannot]) : holds;
            rows.push({ effect: rule.effect, holds, cannot, applies });
            // A row that applies to every row settles the walk when the evaluator
            // would stop there: any applying rule under `FirstApplicable`, the
            // overriding effect under the others.
            if (applies._tag === "True" && (decisive === undefined || rule.effect === decisive)) {
              break;
            }
          }
          return formulaFor(p.combining, rows);
        }),
    }),
  );

/**
 * Annotates a failed translation's span with the error's tag, and fails unchanged.
 *
 * `toPredicate`'s pipeable: `Effect.fn` runs it inside the span, so it covers every
 * way a translation fails, too deep, fields, untranslatable or a port.
 */
const answerFailure = <A, E extends { readonly _tag: string }, R>(
  translation: Effect.Effect<A, E, R>,
): Effect.Effect<A, E, R> =>
  Effect.tapError(translation, (error) =>
    annotateSpan(toPredicateSpan.answer, { errorTag: error._tag }),
  );

/**
 * Compiles a policy into a filter over rows the caller has not loaded.
 *
 * Fails rather than approximates. A node outside the translatable subset
 * rendered as `True` would return rows the policy denies — the one failure mode
 * that makes this feature worse than its absence (ADR-QD-024).
 *
 * `options.action` is a property of the request, so it folds — but a policy
 * that reads it without one supplied fails, exactly as in the evaluator
 * (INV-QD-011). `options.maxDepth` bounds recursion on hostile decoded input.
 *
 * Answers **which rows**, never which columns: a policy carrying a `fields`
 * restriction is refused, because a row filter alone would let a caller select
 * columns the policy withheld. Narrow the page with this, then judge the columns
 * with `decide` and `project`.
 *
 * Its span (`toPredicateSpan`, `EvaluationSpan.ts`) says what was asked before
 * translating and, when translation fails, the error's tag (ADR-QD-188). The tag
 * is written by {@link answerFailure}, a pipeable `Effect.fn` runs inside the span.
 */
export const toPredicate = Effect.fn(toPredicateSpan.name)(function* (
  policy: Policy,
  options?: PredicateOptions,
) {
  const subject = yield* CurrentSubject;
  // Translation answers for rows not yet loaded, so its question has no
  // resource — explicitly, even if a caller's untyped options carried one.
  const question: Question = { ...questionOf(subject, policy, options), resource: undefined };
  yield* annotateAsked(toPredicateSpan.question, askedOf(question));
  // Admission first, and from the policy alone: a policy that is both too deep
  // and field-restricting is always `PolicyTooDeep`, independent of child order
  // (ARCH-02 D-02-e, N4; INV-QD-037). Shared with `walk` (`Admission.ts`).
  const admitted = admit(question, "row");
  if (Result.isFailure(admitted)) return yield* Effect.fail(admitted.failure);
  if (restrictsFields(policy)) {
    return yield* untranslatable(
      policy._tag,
      "the policy restricts visible fields, and a predicate selects rows rather than columns",
    );
  }

  // Refusals first, and from the tree alone: they cannot depend on the subject
  // or on what any port answers (BEH-QD-266). Only then does anything run.
  const compiled = compileTree(admitted.success);
  if (compiled instanceof Refusal) {
    return yield* untranslatable(compiled.policyTag, compiled.reason);
  }
  const { holds: predicate } = yield* run(compiled, subject, admitted.success.matcherContext);

  yield* annotateSpan(toPredicateSpan.answer, { predicateTag: predicate._tag });

  yield* Metric.update(predicatesTranslatedTotal, 1);

  return predicate;
}, answerFailure);
