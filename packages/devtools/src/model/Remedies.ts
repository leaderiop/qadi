/**
 * The strengthenings: for each thing the policy asks for, an edit that supplies it.
 *
 * `Edits.ts` answers "which of my grants is load-bearing?" — the question a
 * reviewer holding an **allow** has. This answers the other one, and it is the
 * question a reviewer holding a **denial** has: *what would fix it?* Dropping
 * grants can never turn a denial into an allow, so on the screen where it
 * matters most the weakening sweep produces a table of rows that all say the
 * same nothing.
 *
 * Answering it needs the policy, which the weakenings do not: the candidates
 * are exactly the requirements the policy names.
 *
 * **The interesting part is attributes.** "Grant the `editor` role" is a name
 * lifted straight out of the ADT; "set `clearance` to something satisfying
 * `gte(5)`" means reading a matcher backwards to a witness. `satisfyingValue`
 * does that, and it says so when it cannot rather than inventing a value that
 * quietly fails to match — a remedy row that does not remedy is worse than an
 * absent one, because the reviewer reads it as "and even that would not help".
 */
import * as Match from "effect/Match";
import * as Result from "effect/Result";
import {
  actedOutcomeFromEvents,
  effectiveEffect,
  foldMatcherCases,
  foldPolicyCases,
  getByPath,
  isHeld,
  isSecurityLabel,
  judgeMatcher,
  makeSubjectId,
  permissionKey,
  resourceIdOf,
  signatureHistoryPort,
  signatureOutcomeFromSignatures,
  thrownMessage,
  tracePathKey,
  valueLabel,
} from "@qadi/core";
import type {
  DecisionHistoryUnavailable,
  LeafOf,
  Matcher,
  MatcherCases,
  MatcherContext,
  MissingResourceId,
  Permission,
  Policy,
  PolicyCases,
  ReadSite,
  SignatureHistoryUnavailable,
  ValueRef,
} from "@qadi/core";
import type { SimulationEdit } from "./SimulationEdit.ts";
import { NO_CUSTOM_PREDICATE_FIELD, fieldOps, grant } from "./SimulationFields.ts";
import { subjectOf } from "./SimulationInput.ts";
import type { SimulationInput } from "./SimulationInput.ts";

/**
 * A value that would satisfy a matcher, or why none could be produced.
 *
 * A union rather than `unknown | undefined`, because `undefined` is a value an
 * attribute can genuinely hold — it is what an absent one resolves to — so the
 * two would be indistinguishable exactly where the distinction matters.
 */
export type Synthesised =
  | { readonly _tag: "Value"; readonly value: unknown }
  | { readonly _tag: "Unsynthesisable"; readonly reason: string };

/** A requirement no remedy could be built for, and why — the panel says so rather than hiding it. */
export interface SkippedRemedy {
  readonly requirement: string;
  readonly reason: string;
}

export interface RemedySweep {
  readonly edits: ReadonlyArray<SimulationEdit>;
  readonly skipped: ReadonlyArray<SkippedRemedy>;
}

/**
 * One edit per requirement the policy names that the input does not already meet.
 *
 * "Does not already meet" is a **syntactic** check, and deliberately so for
 * roles, permissions and edges: those are set membership, and asking the
 * evaluator would cost one run per candidate to learn what a lookup answers.
 * For events and signatures it is core's outcome (`actedOutcomeFromEvents`,
 * `signatureOutcomeFromSignatures`), read through `isHeld`, because the leaf's
 * scope decides which row answers and that rule is the port's. A check the port
 * refuses is skipped with the port's refusal, never offered a row, and the two
 * agreement tests (`RemedySignatureConformance.test.ts`,
 * `RemedyActedConformance.test.ts`) compare the table with core's evaluation.
 * `remedyEdits` never throws, for any value a signature row, an event row, the
 * list of them, the form's subject or the form's resource holds: a requirement
 * whose form cannot be read is a skip naming what was thrown, whichever kind of
 * requirement it is. Attributes get no such check — a key present with the wrong
 * value is precisely the case worth a row — so a remedy that changes nothing is
 * offered, and the sweep reports it as *no change*. That is a finding too: it says
 * the attribute was never the problem.
 *
 * **`Not` is not descended into**, and neither is a `Rules` row whose `effect`
 * is `"Deny"`. Satisfying a requirement under a negation, or under a deny row's
 * condition, makes the enclosing node deny, so a remedy there is a removal —
 * and every removal expressible over a subject's own grants is already offered
 * by `singleEdits`. Descending would relabel anti-remedies as strengthenings,
 * which inverts the one thing this table is read for.
 */
export const remedyEdits = (policy: Policy, input: SimulationInput): RemedySweep => {
  const built = requirementsOf(policy)
    .map(({ requirement }) => remedyGuarded(requirement, input))
    .filter((one): one is Built => one !== undefined);

  return {
    // Partitioned rather than dispatched in one pass: each side then tests its
    // own tag, so mislabelling *either* one drops that side's rows and a test
    // notices. A single `if (_tag === "Skip") … else …` cannot see a broken
    // `"Edit"`, because everything that is not a skip falls into it.
    edits: dedupeBy(
      built.filter(isEdit).map((one) => one.edit),
      (edit) => edit.label,
    ),
    // Rebuilt rather than passed whole: `Built` carries a `_tag` to discriminate
    // it here, and `SkippedRemedy` declares two fields. Handing the wider value
    // on would ship a third that no consumer's type mentions.
    skipped: dedupeBy(
      built
        .filter(isSkip)
        .map((one) => ({ requirement: one.requirement, reason: one.reason })),
      (one) => one.requirement,
    ),
  };
};

const dedupeBy = <A>(items: ReadonlyArray<A>, key: (item: A) => string): ReadonlyArray<A> => {
  const seen = new Set<string>();
  return items.filter((item) => {
    if (seen.has(key(item))) return false;
    seen.add(key(item));
    return true;
  });
};

/**
 * A value that would make this matcher accept, read out of the matcher itself.
 *
 * Exported because it is the piece worth testing directly — a sweep exercises
 * it only through whichever matchers its policy happens to use, which is a poor
 * way to find out that `Size` produces an array of the wrong length.
 *
 * Every witness is built so the evaluator's own comparison succeeds on it:
 * `Eq` compares with `===`, so a literal object is passed through by reference
 * rather than copied; `Contains` and `SomeMatch` want the needle *inside* an
 * array; `Size` wants a value with a `length`.
 *
 * **And every leaf witness is checked, not just built** (BEH-QD-223,
 * ARCH-08). The arms below read each matcher backwards, which is a second belief
 * about what a comparison accepts — and that belief lagged the evaluator's:
 * `gte(Infinity)`, `eq(literal(NaN))` and `eq(literal(undefined))` all produced a
 * witness `judgeMatcher` rejects. So a leaf's witness is judged by
 * `judgeMatcher` itself before it is offered, and declined if it does not hold.
 * Only leaves are judged: a wrapper's witness holds exactly when its one child's
 * does, by construction of the wrapping (`{field: v}`, `[v]`, an array of length
 * `v`), so checking the leaf checks the whole — and judging a leaf never
 * recurses, so the fold stays stack-safe at any depth. Comparison semantics live
 * in the leaves, so whatever they do next, a remedy cannot lie about them.
 */
export const satisfyingValue = (matcher: Matcher, input: SimulationInput): Synthesised => {
  return foldMatcherCases(matcher, witnessCases(input, contextOf(input)));
};

/** The evaluator's view of a simulation input, so a witness is judged against what `evaluate` would see. */
const contextOf = (input: SimulationInput): MatcherContext => ({
  subject: input.subject.attributes ?? {},
  subjectId: makeSubjectId(input.subject.id),
  resource: input.resource,
  action: input.action,
});

/**
 * A leaf's witness, kept only if `judgeMatcher` holds it. Only the leaf arms
 * call it; a wrapper's witness passes through unjudged (see `satisfyingValue`).
 */
const checked = (node: Matcher, found: Synthesised, context: MatcherContext): Synthesised =>
  found._tag === "Value" && !isHeld(judgeMatcher(node, found.value, context))
    ? cannot("the synthesised value does not satisfy the matcher")
    : found;

const value = (v: unknown): Synthesised => ({ _tag: "Value", value: v });
const cannot = (reason: string): Synthesised => ({ _tag: "Unsynthesisable", reason });

const mapValue = (self: Synthesised, f: (v: unknown) => Synthesised): Synthesised =>
  self._tag === "Value" ? f(self.value) : self;

/**
 * A node's witness from its folded wrapped matcher, each arm receiving it in the
 * tag's own shape (`MatcherCases`): a wrapper its one child's witness, a leaf
 * only its node (ARCH-17).
 *
 * Built per call because the arms close over the simulation input and the
 * evaluator's view of it; every **leaf** arm goes through {@link checked}. The
 * recursive arms read their one folded child instead of calling back into
 * themselves, so `satisfyingValue` cannot overflow the stack on a deeply nested
 * matcher (ARCH-02 N2).
 */
const witnessCases = (input: SimulationInput, context: MatcherContext): MatcherCases<Synthesised> => ({
  Eq: (m) => checked(m, refValue(m.ref)(input), context),
  // Conservative on purpose. Where the reference does resolve, any distinct
  // value serves and `null` is distinct from everything except itself.
  // Where it does not, this declines rather than guessing: an unresolvable
  // reference reads as `undefined` at evaluation time, so `null` would in
  // fact match — but relying on that would make a remedy's correctness
  // depend on a coincidence between two modules.
  Neq: (m) =>
    checked(
      m,
      mapValue(refValue(m.ref)(input), (v) => value(v === null ? false : null)),
      context,
    ),
  Dominates: (m) =>
    checked(
      m,
      mapValue(refValue(m.ref)(input), (v) =>
        isSecurityLabel(v)
          ? // A label dominates itself, so the reference's own value is the
            // least witness — and the only one derivable without the lattice.
            value(v)
          : cannot("`dominates` compares security labels and this reference is not one"),
      ),
      context,
    ),
  In: (m) =>
    checked(
      m,
      m.values.length === 0 ? cannot("an empty `in` accepts nothing") : value(m.values[0]),
      context,
    ),
  Exists: (m) => checked(m, value(true), context),
  // The bound itself, when it is a finite number: a non-finite bound has no
  // value at or above it that `atLeastVerdict` accepts, so it declines with a
  // specific reason here rather than the leaf check's generic one — the
  // mirror of `Lt`'s guard below.
  Gte: (m) =>
    checked(
      m,
      Number.isFinite(m.value)
        ? value(m.value)
        : cannot(`no value at least ${String(m.value)} can be synthesised`),
      context,
    ),
  // `m.value - 1` is not a witness for every threshold: float rounding
  // swallows the subtraction once `m.value` is large enough (1e308 and its
  // own predecessor are the same float), and `Infinity`/`NaN` have no
  // predecessor at all — `Infinity - 1` is still `Infinity`, which does
  // not satisfy `lt`. The finiteness check and the strict-decrease check
  // together catch both: BEH-QD-223 requires a synthesised value to
  // actually satisfy the matcher, and declining beats a row that lies.
  Lt: (m) =>
    checked(
      m,
      Number.isFinite(m.value) && m.value - 1 < m.value
        ? value(m.value - 1)
        : cannot(`no value less than ${String(m.value)} can be synthesised`),
      context,
    ),
  Contains: (m) => checked(m, value([m.value]), context),
  FieldMatch: (m, child) => mapValue(child, (v) => value({ [m.field]: v })),
  SomeMatch: (_m, child) => mapValue(child, (v) => value([v])),
  // One element satisfies "every" as surely as it satisfies "some", and a
  // one-element array is the smallest witness of both.
  EveryMatch: (_m, child) => mapValue(child, (v) => value([v])),
  // Two refusals rather than one, because they are two different things
  // wrong with the policy: `size(eq(literal("two")))` compares a length
  // against a string and can never match anything, while `size(gte(1e6))`
  // is satisfiable and merely beyond what a panel should allocate.
  Size: (_m, child) =>
    mapValue(child, (v) => {
      if (typeof v !== "number") return cannot(`a size is a number, and ${render(v)} is not`);
      return Number.isInteger(v) && v >= 0 && v <= MAX_SYNTHESISED_LENGTH
        ? value(Array.from({ length: v }, () => null))
        : cannot(`no array of length ${String(v)} can be built`);
    }),
});

/**
 * The longest array a `Size` witness will build.
 *
 * `size(gte(1_000_000))` is a legal policy and building its witness would
 * allocate a million nulls inside a debug panel's render path. The cap is small
 * because a sweep is about *whether* a length matters, not about the length.
 */
const MAX_SYNTHESISED_LENGTH = 64;

/**
 * What a value reference points at, in the terms the input can supply.
 *
 * `SubjectRef` reads the subject's **attributes**, not the resolver's fixtures:
 * that is what `resolveRef` does, and a witness derived from a different source
 * than the comparison uses would be a second implementation of the same lookup.
 *
 * A `Match` rather than an if-chain, per AGENTS.md §5a: `ValueRef` is a
 * five-tag union, and an if-chain compiles a sixth tag as an unhandled
 * `undefined` instead of a build error. Built once at module scope, mirroring
 * `witness` above.
 */
const refValue: (ref: ValueRef) => (input: SimulationInput) => Synthesised = Match.type<ValueRef>().pipe(
  Match.tagsExhaustive({
    LiteralRef: (ref) => (_input: SimulationInput) => value(ref.value),
    SubjectIdRef: () => (input: SimulationInput) => value(input.subject.id),
    ActionRef: () => (input: SimulationInput) =>
      input.action === undefined ? cannot("the check names no action") : value(input.action),
    SubjectRef: (ref) => (input: SimulationInput) => {
      const found = getByPath(input.subject.attributes, ref.path);
      return found === undefined
        ? cannot(`nothing at subject path ${ref.path}`)
        : value(found);
    },
    ResourceRef: (ref) => (input: SimulationInput) => {
      const found = getByPath(input.resource, ref.path);
      return found === undefined
        ? cannot(`nothing at resource path ${ref.path}`)
        : value(found);
    },
  }),
);

// ---------------------------------------------------------------------------
// What the policy asks for
// ---------------------------------------------------------------------------

type Requirement =
  | { readonly _tag: "Role"; readonly role: string }
  | { readonly _tag: "Permission"; readonly permission: Permission }
  | { readonly _tag: "SubjectAttribute"; readonly attribute: string; readonly matcher: Matcher }
  | { readonly _tag: "ResourceAttribute"; readonly attribute: string; readonly matcher: Matcher }
  | { readonly _tag: "Relationship"; readonly relation: string }
  | { readonly _tag: "Action"; readonly action: string }
  | { readonly _tag: "Acted"; readonly leaf: LeafOf["HasActed"] }
  | { readonly _tag: "Signature"; readonly leaf: LeafOf["HasSignature"] }
  | { readonly _tag: "Custom"; readonly name: string };

/**
 * The way from a node down to one of its requirements, as the child indices core's trace paths
 * are made of, outermost first (`tracePathKey` reads them).
 *
 * A linked trail rather than an array or a string: a parent adds its own index in front of every
 * requirement its children found, and a trail makes that one allocation however long the way
 * below is, so the fold stays linear in the requirements it moves and stack-safe at any depth.
 */
type Trail = { readonly index: number; readonly rest: Trail } | undefined;

/** A requirement and where it sits below the node the fold is at. */
interface Located {
  readonly requirement: Requirement;
  readonly trail: Trail;
}

/** The requirement a leaf is, at the leaf itself. */
const atNode = (requirement: Requirement): ReadonlyArray<Located> => [{ requirement, trail: undefined }];

/**
 * A node's requirements from its children's, each child's index in front of the way below it.
 *
 * With a loop so a very wide node is never spread into arguments. A child that is
 * `[]` (a `Not`, a deny row) still takes its index, so the ones after it keep the position
 * the trace gives them.
 */
const belowChildren = (
  lists: Iterable<ReadonlyArray<Located>>,
): ReadonlyArray<Located> => {
  const joined: Array<Located> = [];
  let index = 0;
  for (const list of lists) {
    for (const { requirement, trail } of list) joined.push({ requirement, trail: { index, rest: trail } });
    index += 1;
  }
  return joined;
};

/**
 * One node's requirements, from its already-folded children, each arm receiving
 * them in the tag's own shape (`PolicyCases`): a wrapper its one child's list, a
 * `Rules` table one `{ rule, result }` per row (ARCH-17).
 *
 * Built once at module scope, per AGENTS.md §5a. `Not` ignores its folded child
 * and `Rules` keeps only the children of `Permit` rows: that is the
 * anti-remedy rule, now applied where the children arrive rather than by not
 * descending. Each requirement carries the way to it, so `remediesByPath` answers
 * where a requirement is from the same fold that finds it.
 */
const requirementCases: PolicyCases<ReadonlyArray<Located>> = {
  HasPermission: (p) => atNode({ _tag: "Permission" as const, permission: p.permission }),
  HasRole: (p) => atNode({ _tag: "Role" as const, role: p.role }),
  HasAttribute: (p) =>
    atNode({ _tag: "SubjectAttribute" as const, attribute: p.attribute, matcher: p.matcher }),
  HasResourceAttribute: (p) =>
    atNode({ _tag: "ResourceAttribute" as const, attribute: p.attribute, matcher: p.matcher }),
  HasRelationship: (p) => atNode({ _tag: "Relationship" as const, relation: p.relation }),
  HasAction: (p) => atNode({ _tag: "Action" as const, action: p.action }),
  // The node itself goes to core, which answers whether the form's events meet
  // it at the site (`actedOutcomeFromEvents`), so the remedy reads the port's scoping.
  HasActed: (p) => atNode({ _tag: "Acted" as const, leaf: p }),
  // The remedy for "has not acted" is to remove the event, which `singleEdits`
  // already offers for every event the fixtures list.
  HasNotActed: () => [],
  // Opaque, externally-registered logic: there is no matcher to read a witness
  // out of, no set membership to strengthen, and `SimulationInput` has no form
  // vocabulary for its answer (ADR-QD-055). It is *named* as skipped rather
  // than passed over, because a requirement no remedy could be built for must
  // be said so (BEH-QD-222).
  HasCustom: (p) => atNode({ _tag: "Custom" as const, name: p.name }),
  // The node itself goes to core, which answers whether the form's rows meet it
  // at the site, so the remedy reads the port's own scoping and match.
  HasSignature: (p) => atNode({ _tag: "Signature" as const, leaf: p }),
  AllOf: (_p, children) => belowChildren(children),
  AnyOf: (_p, children) => belowChildren(children),
  // Only `Permit` rows: a rule's `condition` is evaluated for applicability,
  // and satisfying a `Deny` row's condition makes *that* row apply, which
  // means denying, not allowing. Descending into it here would offer "grant
  // this" as a fix for exactly the thing that would trigger the deny — the
  // same anti-remedy `Not` is excluded for below, and for the same reason. The
  // row is read as evaluated (`effectiveEffect`, ADR-QD-213), so a value outside
  // the closed union is a `Deny` row here as it is to the evaluator.
  Rules: (_p, rows) =>
    belowChildren(
      rows.map(({ rule, result }) => (effectiveEffect(rule.effect) === "Permit" ? result : [])),
    ),
  Not: () => [],
  Obliged: (_p, child) => belowChildren([child]),
  Labeled: (_p, child) => belowChildren([child]),
};

/**
 * Every requirement in the tree, each with the way to it, outermost first.
 *
 * Duplicates are kept here and collapsed by label in `remedyEdits`: two nodes
 * asking for the same role are one remedy, but they are two requirements and
 * this function's job is to report the tree faithfully.
 *
 * Folded through `@qadi/core`'s `foldPolicyCases`, so a caller-held policy of any
 * nesting depth cannot overflow it: `remedyEdits` is reached from `sweepPlan` and
 * `whatIf` with no `maxDepth` to consult, and the old recursion crashed at about
 * 2,000 levels (256 for `Rules`) (ARCH-02 C7). Concatenation copies match the
 * old `flatMap` (O(leaves × nesting depth)), which is not a regression.
 */
const requirementsOf = (self: Policy): ReadonlyArray<Located> => foldPolicyCases(self, requirementCases);

/** The address of a trail below the root, in core's `tracePathKey` form. */
const keyOf = (trail: Trail): string => {
  const indices: Array<number> = [];
  for (let at = trail; at !== undefined; at = at.rest) indices.push(at.index);
  return tracePathKey(indices);
};

/**
 * What the sweep builds for one requirement, and where the requirement is.
 *
 * `path` is the key core's `tracePathKey` gives the leaf, the address `inspect` and `diffTraces`
 * use for it, so a caller holding a trace joins a requirement to its node without comparing
 * words. `Edit` is the row `remedyEdits` would offer, `Skip` the requirement it names as one no
 * remedy could be built for, and `Met` one the input already meets, which the sweep leaves out.
 * Package-private: the replay's seed is the one reader (ADR-QD-247).
 */
export type RemedyAt =
  | {
      readonly _tag: "Edit";
      readonly path: string;
      readonly requirement: string;
      readonly edit: SimulationEdit;
    }
  | {
      readonly _tag: "Skip";
      readonly path: string;
      readonly requirement: string;
      readonly reason: string;
    }
  | { readonly _tag: "Met"; readonly path: string; readonly requirement: string };

/**
 * Each requirement of the policy, outermost first, with its path and the edit or skip
 * `remedyEdits` builds for it over this input.
 *
 * The same requirements as `remedyEdits` (one fold finds both), the same guarded read of the
 * form and the same per-requirement builder, and none of its de-duplication: two leaves asking
 * for the same role are two entries here, because they are two nodes of the trace.
 */
export const remediesByPath = (policy: Policy, input: SimulationInput): ReadonlyArray<RemedyAt> =>
  requirementsOf(policy).map(({ requirement, trail }): RemedyAt => {
    const path = keyOf(trail);
    const label = requirementLabel(requirement);
    const built = remedyGuarded(requirement, input);
    if (built === undefined) return { _tag: "Met", path, requirement: label };
    return built._tag === "Edit"
      ? { _tag: "Edit", path, requirement: label, edit: built.edit }
      : { _tag: "Skip", path, requirement: label, reason: built.reason };
  });

// ---------------------------------------------------------------------------
// Requirement → edit
// ---------------------------------------------------------------------------

type BuiltEdit = { readonly _tag: "Edit"; readonly edit: SimulationEdit };
type BuiltSkip = { readonly _tag: "Skip" } & SkippedRemedy;
type Built = BuiltEdit | BuiltSkip;

const isEdit = (self: Built): self is BuiltEdit => self._tag === "Edit";
const isSkip = (self: Built): self is BuiltSkip => self._tag === "Skip";

const strengthen = (
  kind: SimulationEdit["kind"],
  label: string,
  apply: (self: SimulationInput) => SimulationInput,
): Built => ({ _tag: "Edit", edit: { kind, direction: "Strengthen", label, apply } });

const skip = (requirement: string, reason: string): Built => ({
  _tag: "Skip",
  requirement,
  reason,
});

const NO_RESOURCE_ID = "the check names no resource id";

/**
 * The sentence for a check that `who` refuses, so no added row would be answered.
 *
 * One sentence for every refusal, with the refuser and what it said in it. A check the
 * port refuses is refused whatever row were added, so the row would not remedy it,
 * and a remedy row that does not remedy is worse than an absent one (BEH-QD-222).
 */
const refusal = (who: string, cause: unknown): string =>
  `the ${who} refuses this check, so no added row would be answered: ` +
  thrownMessage(cause);

/**
 * A read of the form, or the skip reason its throw is.
 *
 * The form holds what a person typed and what a host handed over, so reading its
 * subject, its id or attributes, its resource, its id or attributes, its action or
 * any of its lists may throw (a getter, a proxy, a `null`). Every arm of
 * {@link remedyFor} reads the form, so every arm runs inside this one read, through
 * {@link remedyGuarded}: no arm reads the form outside it, and such a requirement is
 * skipped with what was thrown and never throws out of `remedyEdits`, which `whatIf`
 * calls from `derive`. The rows themselves reach core as they are, and core reads
 * them through its own guarded read.
 */
const readForm = <A>(read: () => A): Result.Result<A, string> =>
  Result.try({ try: read, catch: (thrown) => refusal("form", thrown) });

/** What a requirement is called in the sweep's skips, said once for arms and guard. */
const requirementLabel: (self: Requirement) => string = Match.type<Requirement>().pipe(
  Match.tagsExhaustive({
    Role: (self) => `role ${self.role}`,
    Permission: (self) => `permission ${permissionKey(self.permission)}`,
    Action: (self) => `action ${self.action}`,
    SubjectAttribute: (self) => `subject attribute ${self.attribute}`,
    ResourceAttribute: (self) => `resource attribute ${self.attribute}`,
    Relationship: (self) => `relationship ${self.relation}`,
    Acted: (self) => `event ${self.leaf.event}`,
    Signature: (self) => `signature ${self.leaf.meaning}`,
    Custom: (self) => `custom predicate ${self.name}`,
  }),
);

/**
 * The reason a check that core's fixture judgement failed for is skipped.
 *
 * Both judgements read this one dispatcher, each failing with `MissingResourceId` or
 * its own port's error, which carries the refusal of a form row or of the form's
 * subject the port's key cannot read.
 */
const skipReason: (
  failure: MissingResourceId | SignatureHistoryUnavailable | DecisionHistoryUnavailable,
) => string = Match.type<
  MissingResourceId | SignatureHistoryUnavailable | DecisionHistoryUnavailable
>().pipe(
  Match.tagsExhaustive({
    MissingResourceId: () => NO_RESOURCE_ID,
    SignatureHistoryUnavailable: (failure) => refusal("signature port", failure.cause),
    DecisionHistoryUnavailable: (failure) => refusal("history port", failure.cause),
  }),
);

/** Where the simulated check is made, as core's fixture judgements take it. */
const siteOf = (input: SimulationInput): ReadSite => ({
  subject: subjectOf(input.subject),
  resource: input.resource,
});

/** A built edit, for the arms that take a field's grant from the table. */
const edit = (self: SimulationEdit): Built => ({ _tag: "Edit", edit: self });

/**
 * `undefined` means *no row at all* — the input already meets this requirement,
 * so there is nothing to propose and nothing to explain. A `Skip` is the other
 * case: a remedy that ought to exist and could not be built, which the panel
 * shows.
 *
 * A `Match` rather than an if-chain, per AGENTS.md §5a: the last arm of the chain
 * this replaced was an implicit fall-through to `Acted`, so a new requirement
 * compiled into someone else's remedy (lost ARCH-48 `950977f`, T2). Built once
 * at module scope; each arm returns a function of the input. The held-field arms
 * take their lens, their presence test and their edit from the field table
 * (`SimulationFields.ts`); `Action` and `ResourceAttribute` change the
 * *question*, not a held field, and stay hand-written.
 */
const remedyFor: (self: Requirement) => (input: SimulationInput) => Built | undefined =
  Match.type<Requirement>().pipe(
    Match.tagsExhaustive({
      Role: (self) => (input: SimulationInput) =>
        fieldOps("roles").holds(input, self.role)
          ? undefined
          : edit(grant("roles", self.role, `with role ${self.role}`)),

      // Kept as a `Permission` all the way here rather than as its key, so the
      // key is derived once by the same function the evaluator's lookup uses.
      // Carrying the string and re-splitting it on a colon is exactly what the
      // predecessor's wire format did, and it mangled any segment containing one.
      Permission: (self) => (input: SimulationInput) => {
        const key = permissionKey(self.permission);
        return fieldOps("permissions").holds(input, key)
          ? undefined
          : edit(grant("permissions", key, `with permission ${key}`));
      },

      Action: (self) => (input: SimulationInput) =>
        input.action === self.action
          ? undefined
          : strengthen("SetAction", `with action ${self.action}`, (input_) => ({
              ...input_,
              action: self.action,
            })),

      SubjectAttribute: (self) => (input: SimulationInput) => {
        const witnessed = satisfyingValue(self.matcher, input);
        if (witnessed._tag === "Unsynthesisable") {
          return skip(requirementLabel(self), witnessed.reason);
        }
        return edit(
          grant(
            "subjectAttributes",
            [self.attribute, witnessed.value],
            `with subject attribute ${self.attribute} = ${render(witnessed.value)}`,
          ),
        );
      },

      ResourceAttribute: (self) => (input: SimulationInput) => {
        if (input.resource === undefined) {
          return skip(requirementLabel(self), "the check names no resource");
        }
        const witnessed = satisfyingValue(self.matcher, input);
        if (witnessed._tag === "Unsynthesisable") {
          return skip(requirementLabel(self), witnessed.reason);
        }
        return strengthen(
          "SetResourceAttribute",
          `with resource attribute ${self.attribute} = ${render(witnessed.value)}`,
          (input_) => ({
            ...input_,
            resource: { ...input_.resource, [self.attribute]: witnessed.value },
          }),
        );
      },

      Relationship: (self) => (input: SimulationInput) => {
        const resourceId = resourceIdOf(input.resource);
        if (resourceId === undefined) return skip(requirementLabel(self), NO_RESOURCE_ID);
        const edge = { subjectId: input.subject.id, relation: self.relation, resourceId };
        return fieldOps("relationships").holds(input, edge)
          ? undefined
          : edit(grant("relationships", edge, `with relationship ${self.relation} on ${resourceId}`));
      },

      // Met is core's outcome, so an `Any` leaf is met by the subject's event on any
      // resource. A refusal is skipped with `skipReason`. An unmet node needs the
      // site's resource id for its row, because an event record carries one and
      // `Any` widens the question, not the fixture.
      Acted: (self) => (input: SimulationInput) => {
        const { leaf } = self;
        const { event } = leaf;
        return Result.match(
          Result.gen(function* () {
            const site = siteOf(input);
            const rows = fieldOps("history").elements(input);
            const outcome = yield* Result.mapError(
              actedOutcomeFromEvents(rows, leaf, site),
              skipReason,
            );
            if (isHeld(outcome)) return undefined;
            const resourceId = resourceIdOf(input.resource);
            if (resourceId === undefined) return yield* Result.fail(NO_RESOURCE_ID);
            const row = { subjectId: site.subject.id, event, resourceId };
            return edit(grant("history", row, `with event ${event} on ${resourceId}`));
          }),
          {
            onFailure: (reason) => skip(requirementLabel(self), reason),
            onSuccess: (built) => built,
          },
        );
      },

      // Met is core's outcome for this node at this site over the form's rows, not
      // a restated match. An unmet node is one row whose resource id is the
      // request's own, so the row carries the id exactly when the question does.
      // A failure, a refusal included, is skipped with `skipReason`. The port's
      // match ignores `signedAt`, `algorithm` and `keyId` (ADR-QD-058), which is
      // why this is not `sameSignature`'s full equality, the form's duplicate check.
      Signature: (self) => (input: SimulationInput) => {
        const { leaf } = self;
        const { meaning, signerRole } = leaf;
        return Result.match(
          Result.gen(function* () {
            const site = siteOf(input);
            const rows = fieldOps("signatures").elements(input);
            const outcome = yield* Result.mapError(
              signatureOutcomeFromSignatures(rows, leaf, site),
              skipReason,
            );
            if (isHeld(outcome)) return undefined;
            const [{ resourceId }] = signatureHistoryPort.asks.HasSignature(leaf, site);
            const on = resourceId === undefined ? "" : ` on ${resourceId}`;
            const as = signerRole === undefined ? "" : ` as ${signerRole}`;
            return edit(
              grant(
                "signatures",
                {
                  subjectId: site.subject.id,
                  meaning,
                  ...(signerRole === undefined ? {} : { signerRole }),
                  ...(resourceId === undefined ? {} : { resourceId }),
                },
                `with signature ${meaning}${on}${as}`,
              ),
            );
          }),
          {
            onFailure: (reason) => skip(requirementLabel(self), reason),
            onSuccess: (built) => built,
          },
        );
      },

      Custom: (self) => () =>
        skip(requirementLabel(self), NO_CUSTOM_PREDICATE_FIELD.reason),
    }),
  );

/**
 * One requirement's remedy, with every read of the form inside {@link readForm}.
 *
 * The one place an arm of {@link remedyFor} is called, so a requirement whose form
 * cannot be read is a skip naming the form and what it threw, whatever its kind.
 */
const remedyGuarded = (self: Requirement, input: SimulationInput): Built | undefined =>
  Result.match(
    readForm(() => remedyFor(self)(input)),
    {
      onFailure: (reason) => skip(requirementLabel(self), reason),
      onSuccess: (built) => built,
    },
  );

/**
 * Short enough for a row label.
 *
 * A string is shown bare — `= low`, not `= "low"` — and everything else through
 * `@qadi/core`'s `valueLabel` (`= 10n`; the fixed words for a value with no JSON
 * form; `undefined`, the right label for a policy only an absent attribute satisfies).
 */
const render = (v: unknown): string => (typeof v === "string" ? v : valueLabel(v));
