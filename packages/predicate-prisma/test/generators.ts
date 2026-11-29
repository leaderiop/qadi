/**
 * Predicate generators shared by this package's agreement property
 * (`EngineAgreement.test.ts`).
 *
 * Every leaf is type-consistent with the fixture table (`tenantId` and `tag` are
 * text, `level` an integer, `sealed` a boolean, `score` a float that may hold
 * `±Infinity`), which is what lets a real
 * engine be the oracle: a literal whose JS type differs from its column's is
 * the accepted N2 limitation, characterised separately.
 */
import * as FastCheck from "fast-check";
import {
  allOf,
  anyOf,
  denyWhen,
  eq,
  everyMatch,
  fieldMatch,
  foldPolicy,
  gte,
  hasAttribute,
  hasResourceAttribute,
  hasRole,
  lt,
  not,
  permitWhen,
  rules,
  size,
  someMatch,
  subject,
} from "@qadi/core";
import type { Policy, Predicate } from "@qadi/core";

/** Only safe-value shapes: an unsafe value is `compilePrismaWhere`'s refusal path, tested separately. */
export const leaf: FastCheck.Arbitrary<Predicate> = FastCheck.oneof(
  FastCheck.constant<Predicate>({ _tag: "True" }),
  FastCheck.constant<Predicate>({ _tag: "False" }),
  FastCheck.constantFrom("t-1", "t-2").map(
    (v): Predicate => ({ _tag: "Compare", column: "tenantId", op: "Eq", value: v }),
  ),
  FastCheck.constantFrom("t-1", "t-2").map(
    (v): Predicate => ({ _tag: "Compare", column: "tenantId", op: "Neq", value: v }),
  ),
  FastCheck.integer({ min: 0, max: 5 }).map(
    (n): Predicate => ({ _tag: "Compare", column: "level", op: "Gte", value: n }),
  ),
  FastCheck.integer({ min: 0, max: 5 }).map(
    (n): Predicate => ({ _tag: "Compare", column: "level", op: "Lt", value: n }),
  ),
  FastCheck.constant<Predicate>({ _tag: "Compare", column: "sealed", op: "Eq", value: true }),
  // (No leaf over an absent column: a table has no absent columns, and the
  // engine model refuses an unknown field the way Prisma's validator does.
  // `Predicate.test.ts` keeps covering `undefined`.)
  FastCheck.subarray(["red", "blue", "green"]).map(
    (vs): Predicate => ({ _tag: "MemberOf", column: "tag", values: vs }),
  ),
  FastCheck.constantFrom("red", "blue").map(
    (v): Predicate => ({ _tag: "Compare", column: "tag", op: "Eq", value: v }),
  ),
  FastCheck.constantFrom("red", "blue").map(
    (v): Predicate => ({ _tag: "Compare", column: "tag", op: "Neq", value: v }),
  ),
  FastCheck.constant<Predicate>({ _tag: "MemberOf", column: "tag", values: [] }),
  // `level` can be `null` in a generated row (above) — these leaves are what
  // caught INV-QD-048's original NULL-handling defect. Neither the retired `matchesPrismaWhere`
  // reader nor the reference interpreter could find that class of bug without a
  // predicate whose OWN value is null, or whose column can be, compared with
  // Eq/Neq/MemberOf specifically.
  FastCheck.constant<Predicate>({ _tag: "Compare", column: "level", op: "Eq", value: null }),
  FastCheck.constant<Predicate>({ _tag: "Compare", column: "level", op: "Neq", value: null }),
  FastCheck.integer({ min: 0, max: 5 }).map(
    (n): Predicate => ({ _tag: "Compare", column: "level", op: "Eq", value: n }),
  ),
  FastCheck.integer({ min: 0, max: 5 }).map(
    (n): Predicate => ({ _tag: "Compare", column: "level", op: "Neq", value: n }),
  ),
  FastCheck.subarray([0, 1, 2, null]).map(
    (vs): Predicate => ({ _tag: "MemberOf", column: "level", values: vs }),
  ),
  // `score` is the `Float` column, the only one that can hold an infinity
  // (CCR-QD-172). Only the leaves Prisma can render on it: a range on a
  // declared-floating column is refused (`NonFiniteColumn`), which P6 pins.
  FastCheck.constantFrom(0, 3, 5).map(
    (v): Predicate => ({ _tag: "Compare", column: "score", op: "Eq", value: v }),
  ),
  FastCheck.constantFrom(0, 3, 5).map(
    (v): Predicate => ({ _tag: "Compare", column: "score", op: "Neq", value: v }),
  ),
  FastCheck.subarray([0, 3, 5]).map(
    (vs): Predicate => ({ _tag: "MemberOf", column: "score", values: vs }),
  ),
);

export const treeOf = (node: FastCheck.Arbitrary<Predicate>): FastCheck.Arbitrary<Predicate> =>
  FastCheck.letrec<{ node: Predicate }>((tie) => ({
    node: FastCheck.oneof(
      { maxDepth: 4, withCrossShrink: true },
      node,
      FastCheck.array(tie("node"), { maxLength: 3 }).map(
        (predicates): Predicate => ({ _tag: "And", predicates }),
      ),
      FastCheck.array(tie("node"), { maxLength: 3 }).map(
        (predicates): Predicate => ({ _tag: "Or", predicates }),
      ),
      tie("node").map((predicate): Predicate => ({ _tag: "Negate", predicate })),
    ),
  })).node;

const undeterminedLeaf: FastCheck.Arbitrary<Policy> = FastCheck.oneof(
  FastCheck.constantFrom("member", "admin").map((name) => hasRole(name)),
  FastCheck.integer({ min: 0, max: 5 }).map((n) => hasResourceAttribute("level", gte(n))),
  FastCheck.integer({ min: 0, max: 5 }).map((n) => hasResourceAttribute("level", lt(n))),
  // A reference some subjects do not carry: every row's comparison has no answer for them.
  FastCheck.constant(hasResourceAttribute("tenantId", eq(subject("manager")))),
  // Composites over the caller's own array and object (`undeterminedSubjects`): the inner reference
  // is answered for the caller that carries a `manager` and cannot be established for the others,
  // and `mixed` holds an element `gte` cannot compare for one caller. A resource-side composite is
  // refused by `toPredicate`, so only the subject side is drawn.
  {
    weight: 3,
    arbitrary: FastCheck.constantFrom(
      hasAttribute("scores", someMatch(eq(subject("manager")))),
      hasAttribute("scores", everyMatch(gte(3))),
      hasAttribute("scores", size(eq(subject("manager")))),
      hasAttribute("mixed", someMatch(gte(3))),
      hasAttribute("mixed", everyMatch(gte(0))),
      hasAttribute("profile", fieldMatch("level", eq(subject("manager")))),
    ),
  },
);

/**
 * The attributes the composite leaves above read, and who carries what: only `u-1` has a
 * `manager`, and only `u-2` has an element in `mixed` that cannot be compared.
 */
export const undeterminedAttributes = {
  "u-1": { manager: "t-1", scores: [4, 5], mixed: [1, 5], profile: { level: 4 } },
  "u-2": { scores: [4, 5], mixed: [1, null], profile: { level: 4 } },
  "u-3": { scores: [4, 5], mixed: [1, 5], profile: { level: 4 } },
} as const;

const COMPOSITE_TAGS: ReadonlySet<string> = new Set(["FieldMatch", "SomeMatch", "EveryMatch", "Size"]);

/** Whether the policy holds a `Not`, so a sample that stops drawing one fails its floor. */
export const holdsNot = (policy: Policy): boolean =>
  foldPolicy<boolean>(policy, (node, children) => node._tag === "Not" || children.some((hit) => hit));

/** Whether the policy holds a composite matcher leaf. */
export const holdsComposite = (policy: Policy): boolean =>
  foldPolicy<boolean>(
    policy,
    (node, children) =>
      (node._tag === "HasAttribute" && COMPOSITE_TAGS.has(node.matcher._tag)) ||
      children.some((hit) => hit),
  );

const undeterminedCondition: FastCheck.Arbitrary<Policy> = FastCheck.letrec<{ node: Policy }>(
  (tie) => ({
    node: FastCheck.oneof(
      { maxDepth: 2, withCrossShrink: true },
      undeterminedLeaf,
      FastCheck.array(tie("node"), { minLength: 1, maxLength: 2 }).map((ps) => allOf(ps)),
      FastCheck.array(tie("node"), { minLength: 1, maxLength: 2 }).map((ps) => anyOf(ps)),
      tie("node").map((p) => not(p)),
    ),
  }),
).node;

/**
 * Rule tables under the three algorithms whose rows draw conditions a row filter cannot
 * take for granted (ADR-QD-214): a `level` that is `null` or beyond a bound, and a
 * reference to a `manager` the subject may not carry. Over the fixture table a `Deny`
 * row over such a leaf applies as a refusal, and the filter must agree.
 */
export const undeterminedPolicyArbitrary: FastCheck.Arbitrary<Policy> = FastCheck.tuple(
  FastCheck.array(FastCheck.tuple(undeterminedCondition, FastCheck.boolean()), {
    minLength: 1,
    maxLength: 3,
  }),
  FastCheck.constantFrom("DenyOverrides" as const, "PermitOverrides" as const, "FirstApplicable" as const),
).map(([conditions, combining]) =>
  rules(
    conditions.map(([condition, deny]) => (deny ? denyWhen(condition) : permitWhen(condition))),
    { combining },
  ),
);

