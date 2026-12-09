/**
 * Seeded fast-check arbitraries over the agreement corpus' vocabulary, and the closed generator of
 * single-step weakenings of a policy (ADR-QD-247, INV-QD-494).
 *
 * The devtools suite's own: core's `test/helpers.ts` is another package's test code and is never
 * imported across the boundary, so the vocabulary here is the corpus' (`corpus.ts`): the subject
 * `alice`, the roles `editor`, `admin`, `banned` and `contractor`, one permission, one clearance
 * attribute, one resource `doc-1` with a status, and the fixture rows its leaves read. `policyArb`
 * draws policies of at most four levels from those leaves; `inputArb` draws the question they are
 * asked over. The policy diff's two properties and its agreement member read them, and so will the
 * replay spike and the replay agreement member.
 *
 * **A weakening is a named function that answers `Option`.** It rewrites the first place of the
 * policy that fits, and answers `None` when there is no such place. The seven the diff's completeness property states (ADR-QD-247) are
 * rewrites that let a subject in, so each acts only where widening the part widens the whole: not
 * beneath a `Not` and not in a deny row's condition, where it would narrow. `replaceLeaf` and
 * `negateLeaf` act anywhere, because they are the changes the replay spike draws and claim no
 * direction. A kind that names a stand-in uses `contractor`, a role no corpus policy grants.
 */
import * as Arr from "effect/Array";
import * as Equal from "effect/Equal";
import * as Match from "effect/Match";
import * as Option from "effect/Option";
import * as FastCheck from "fast-check";
import {
  allOf,
  anyOf,
  denyWhen,
  eq,
  gte,
  hasAction,
  hasActed,
  hasAttribute,
  hasCustom,
  hasNotActed,
  hasPermission,
  hasRelationship,
  hasResourceAttribute,
  hasRole,
  hasSignature,
  literal,
  makeRoleName,
  not,
  obligation,
  obliged,
  permission,
  permitWhen,
  rules,
} from "@qadi/core";
import type { Combining, LeafPolicy, Policy, Rule } from "@qadi/core";
import type { SimulationInput } from "../../src/model/SimulationInput.ts";
import { read } from "../helpers.ts";
import type { Question } from "./corpus.ts";

/** The seed every property over these arbitraries uses unless it states its own. */
export const ARBITRARY_SEED = 12517;

type Fields = ReadonlyArray<string> | undefined;

const fieldOption = (fields: Fields): { readonly fields?: ReadonlyArray<string> } =>
  fields === undefined ? {} : { fields };

/** One leaf per corpus leaf kind (role, permission, attribute, resource attribute, relation, action, history, signature, custom). */
const LEAVES: ReadonlyArray<(fields: Fields) => Policy> = [
  (f) => hasRole("editor", fieldOption(f)),
  (f) => hasRole("admin", fieldOption(f)),
  (f) => hasRole("banned", fieldOption(f)),
  (f) => hasRole("contractor", fieldOption(f)),
  (f) => hasPermission(read, fieldOption(f)),
  (f) => hasAttribute("clearance", gte(1), fieldOption(f)),
  (f) => hasAttribute("clearance", gte(3), fieldOption(f)),
  (f) => hasResourceAttribute("status", eq(literal("open")), fieldOption(f)),
  (f) => hasRelationship("owner", fieldOption(f)),
  (f) => hasAction("read", fieldOption(f)),
  (f) => hasActed("approved", { scope: "Resource", ...fieldOption(f) }),
  (f) => hasNotActed("approved", { scope: "Resource", ...fieldOption(f) }),
  (f) => hasSignature("approved", { scope: "Resource", ...fieldOption(f) }),
  (f) => hasCustom("anything", undefined, fieldOption(f)),
];

const fieldSets: FastCheck.Arbitrary<Fields> = FastCheck.constantFrom<Fields>(
  undefined,
  undefined,
  undefined,
  ["title"],
  ["title", "body"],
);

const leafArb: FastCheck.Arbitrary<Policy> = FastCheck.tuple(
  FastCheck.constantFrom(...LEAVES),
  fieldSets,
).map(([build, fields]) => build(fields));

const audit = obligation("audit", { level: 1 });
const notify = obligation("notify", { channel: "mail" }, { advisory: true });

const ruleArb = (node: FastCheck.Arbitrary<Policy>): FastCheck.Arbitrary<Rule> =>
  FastCheck.tuple(node, FastCheck.boolean()).map(([condition, permits]) =>
    permits ? permitWhen(condition) : denyWhen(condition),
  );

/**
 * Policies over the corpus leaves under `allOf`, `anyOf`, `not`, `rules` (permit and deny rows, every
 * combining), obligations and field restrictions, at most four levels deep.
 */
export const policyArb: FastCheck.Arbitrary<Policy> = FastCheck.letrec<{ node: Policy }>((tie) => ({
  node: FastCheck.oneof(
    { maxDepth: 4, withCrossShrink: true },
    leafArb,
    FastCheck.array(tie("node"), { maxLength: 3 }).map((parts) => allOf(parts)),
    FastCheck.array(tie("node"), { maxLength: 3 }).map((parts) => anyOf(parts)),
    tie("node").map(not),
    FastCheck.tuple(
      FastCheck.array(ruleArb(tie("node")), { maxLength: 3 }),
      FastCheck.constantFrom<Combining>("FirstApplicable", "PermitOverrides", "DenyOverrides"),
    ).map(([rows, combining]) => rules(rows, { combining })),
    FastCheck.tuple(FastCheck.constantFrom(audit, notify), tie("node")).map(([duty, part]) =>
      obliged(duty, part),
    ),
  ),
})).node;

const subsetOf = <A>(values: ReadonlyArray<A>): FastCheck.Arbitrary<ReadonlyArray<A>> =>
  FastCheck.subarray([...values]);

/**
 * The question a corpus policy is asked over: `alice` with some of the corpus roles and its
 * permission, a clearance, `doc-1` open or closed (or no resource at all), and the rows each history
 * leaf reads. A question may fail (no resource, no action), which the diff reports as a failure and
 * never as a verdict.
 */
export const inputArb: FastCheck.Arbitrary<SimulationInput> = FastCheck.record({
  roles: subsetOf(["editor", "admin", "banned", "contractor"]),
  permissions: subsetOf(["doc:read" as const]),
  clearance: FastCheck.constantFrom<number | undefined>(undefined, 1, 3),
  resource: FastCheck.constantFrom<SimulationInput["resource"]>(
    { id: "doc-1", status: "open" },
    { id: "doc-1", status: "open" },
    { id: "doc-1", status: "closed" },
    undefined,
  ),
  action: FastCheck.constantFrom<string | undefined>("read", "read", "write", undefined),
  owner: FastCheck.boolean(),
  approved: FastCheck.boolean(),
  signed: FastCheck.boolean(),
}).map(
  ({ roles, permissions, clearance, resource, action, owner, approved, signed }): SimulationInput => ({
    subject: { id: "alice", roles, permissions },
    ...(resource === undefined ? {} : { resource }),
    ...(action === undefined ? {} : { action }),
    ...(clearance === undefined ? {} : { attributes: { clearance } }),
    ...(owner ? { relationships: [{ subjectId: "alice", relation: "owner", resourceId: "doc-1" }] } : {}),
    ...(approved ? { history: [{ subjectId: "alice", event: "approved", resourceId: "doc-1" }] } : {}),
    ...(signed ? { signatures: [{ subjectId: "alice", resourceId: "doc-1", meaning: "approved" }] } : {}),
  }),
);

// ---------------------------------------------------------------------------
// Weakenings
// ---------------------------------------------------------------------------

/** The seven weakenings the completeness property states (ADR-QD-247), then the two changes the replay spike also draws. */
export const WEAKENING_KINDS = [
  "DropAllOfPart",
  "AddAnyOfPart",
  "RenameGrant",
  "WidenFields",
  "DropObligation",
  "RemoveNot",
  "PermitAhead",
  "ReplaceLeaf",
  "NegateLeaf",
] as const;

export type WeakeningKind = (typeof WEAKENING_KINDS)[number];

/** The kinds that let a subject in; the other two claim no direction. */
export const WIDENING_KINDS: ReadonlyArray<WeakeningKind> = WEAKENING_KINDS.slice(0, 7);

/** The role every stand-in names: no corpus policy grants it. */
const STAND_IN = "contractor";

const isComposite: (node: Policy) => boolean = Match.type<Policy>().pipe(
  Match.tag("AllOf", "AnyOf", "Rules", "Not", "Obliged", "Labeled", () => true),
  Match.orElse(() => false),
);

/** A leaf, narrowed: the nodes a rewrite may replace whole. */
const isLeaf = (node: Policy): node is LeafPolicy => !isComposite(node);

/** Where in a policy a weakening may act: a node, and whether widening it widens the whole policy. */
type Place = (node: Policy, positive: boolean) => Option.Option<Policy>;

const replacedAt = <A>(parts: ReadonlyArray<A>, index: number, part: A): ReadonlyArray<A> =>
  parts.map((existing, at) => (at === index ? part : existing));

/** The first child a place rewrites, and the list with that child replaced. */
const firstIn = <A>(
  parts: ReadonlyArray<A>,
  rewrite: (part: A) => Option.Option<A>,
): Option.Option<ReadonlyArray<A>> => {
  for (const [index, part] of parts.entries()) {
    const done = rewrite(part);
    if (Option.isSome(done)) return Option.some(replacedAt(parts, index, done.value));
  }
  return Option.none();
};

/**
 * The policy with `place`'s rewrite applied at the first node it accepts, parents before children,
 * and `None` when no node does. `positive` flips beneath a `Not` and in a deny row's condition.
 */
const rewriteFirst = (policy: Policy, positive: boolean, place: Place): Option.Option<Policy> => {
  const here = place(policy, positive);
  if (Option.isSome(here)) return here;
  const inside = (part: Policy, polarity: boolean) => rewriteFirst(part, polarity, place);
  return Match.value(policy).pipe(
    Match.tag("AllOf", "AnyOf", (node) =>
      Option.map(
        firstIn(node.policies, (part) => inside(part, positive)),
        (policies): Policy => ({ ...node, policies }),
      ),
    ),
    Match.tag("Rules", (node) =>
      Option.map(
        firstIn(node.rules, (rule) =>
          Option.map(
            inside(rule.condition, rule.effect === "Permit" ? positive : !positive),
            (condition): Rule => ({ ...rule, condition }),
          ),
        ),
        (rows): Policy => ({ ...node, rules: rows }),
      ),
    ),
    Match.tag("Not", (node) =>
      Option.map(inside(node.policy, !positive), (part): Policy => ({ ...node, policy: part })),
    ),
    Match.tag("Obliged", "Labeled", (node) =>
      Option.map(inside(node.policy, positive), (part): Policy => ({ ...node, policy: part })),
    ),
    Match.orElse(() => Option.none()),
  );
};

const widening = (place: Place): Place => (node, positive) => (positive ? place(node, true) : Option.none());

const keyedPermission = (key: string) => {
  const [resource = "", action = ""] = key.split(":");
  return permission(resource, action);
};

type Weakening = (policy: Policy, input: SimulationInput) => Option.Option<Policy>;

/** The weakening each kind names, a `Record` so a kind without one is a compile error. */
export const WEAKENINGS: Record<WeakeningKind, Weakening> = {
  /** Drops the last part of an `allOf` of at least two, so one condition less is asked. */
  DropAllOfPart: (policy) =>
    rewriteFirst(
      policy,
      true,
      widening((node) =>
        node._tag === "AllOf" && node.policies.length >= 2
          ? Option.some({ ...node, policies: node.policies.slice(0, -1) })
          : Option.none(),
      ),
    ),
  /** Adds a part to an `anyOf`: the stand-in role. */
  AddAnyOfPart: (policy) =>
    rewriteFirst(
      policy,
      true,
      widening((node) =>
        node._tag === "AnyOf"
          ? Option.some({ ...node, policies: [...node.policies, hasRole(STAND_IN)] })
          : Option.none(),
      ),
    ),
  /** Replaces a role or permission the input does not hold with one it holds. */
  RenameGrant: (policy, input) =>
    rewriteFirst(
      policy,
      true,
      widening((node) => {
        if (node._tag === "HasRole") {
          const held = (input.subject.roles ?? []).find((role) => role !== node.role);
          return held === undefined ? Option.none() : Option.some({ ...node, role: makeRoleName(held) });
        }
        if (node._tag === "HasPermission") {
          const held = (input.subject.permissions ?? []).find(
            (key) => key !== `${node.permission.resource}:${node.permission.action}`,
          );
          return held === undefined
            ? Option.none()
            : Option.some({ ...node, permission: keyedPermission(held) });
        }
        return Option.none();
      }),
    ),
  /** Removes a leaf's `fields` restriction, so it shows every field. */
  WidenFields: (policy) =>
    rewriteFirst(
      policy,
      true,
      widening((node) => {
        if (!isLeaf(node) || node.fields === undefined) return Option.none();
        const { fields: _restricted, ...unrestricted } = node;
        return Option.some(unrestricted);
      }),
    ),
  /** Drops a duty: the policy no longer asks the caller to discharge it. */
  DropObligation: (policy) =>
    rewriteFirst(
      policy,
      true,
      widening((node) => (node._tag === "Obliged" ? Option.some(node.policy) : Option.none())),
    ),
  /** Removes a `Not` around a leaf. */
  RemoveNot: (policy) =>
    rewriteFirst(
      policy,
      true,
      widening((node) =>
        node._tag === "Not" && isLeaf(node.policy) ? Option.some(node.policy) : Option.none(),
      ),
    ),
  /** Adds a permit row for the stand-in role ahead of the first deny row. */
  PermitAhead: (policy) =>
    rewriteFirst(
      policy,
      true,
      widening((node) => {
        if (node._tag !== "Rules") return Option.none();
        const at = node.rules.findIndex((rule) => rule.effect === "Deny");
        return at < 0
          ? Option.none()
          : Option.map(
              Arr.insertAt(node.rules, at, permitWhen(hasRole(STAND_IN))),
              (rows): Policy => ({ ...node, rules: rows }),
            );
      }),
    ),
  /** Replaces the first leaf with another corpus leaf. */
  ReplaceLeaf: (policy) =>
    rewriteFirst(policy, true, (node) =>
      isLeaf(node) && !Equal.equals(node, hasRole(STAND_IN)) ? Option.some(hasRole(STAND_IN)) : Option.none(),
    ),
  /** Negates the first leaf. */
  NegateLeaf: (policy) =>
    rewriteFirst(policy, true, (node) => (isLeaf(node) ? Option.some(not(node)) : Option.none())),
};

/** A policy that differs from another by one weakening, and which. */
export interface Weakened {
  readonly kind: WeakeningKind;
  readonly policy: Policy;
}

/** The weakenings of a policy over an input that have a place in it, each changing it. */
export const weakeningsOf = (policy: Policy, input: SimulationInput): ReadonlyArray<Weakened> =>
  WEAKENING_KINDS.flatMap((kind) => {
    const done = WEAKENINGS[kind](policy, input);
    return Option.isSome(done) && !Equal.equals(done.value, policy) ? [{ kind, policy: done.value }] : [];
  });

/** One weakening of the policy, drawn from those with a place in it, or `undefined` when none has. */
export const weakeningOf = (
  policy: Policy,
  input: SimulationInput,
): FastCheck.Arbitrary<Weakened | undefined> => {
  const all = weakeningsOf(policy, input);
  return all.length === 0 ? FastCheck.constant(undefined) : FastCheck.constantFrom(...all);
};

/** `replaceLeaf`, as the replay spike names it. */
export const replaceLeaf = WEAKENINGS.ReplaceLeaf;

/** `negateLeaf`, as the replay spike names it. */
export const negateLeaf = WEAKENINGS.NegateLeaf;

/**
 * Corpus-shaped questions the corpus itself has no policy for: a field restriction, which a
 * weakening can widen. Kept here and not in `CORPUS`, whose pinned counts move with every question.
 */
export const FIELD_QUESTIONS: ReadonlyArray<Question> = [
  {
    name: "allOf, a role that shows only the title",
    policy: allOf([hasRole("editor", { fields: ["title"] }), hasPermission(read)]),
    input: { subject: { id: "alice", roles: ["editor"], permissions: ["doc:read"] } },
  },
];
