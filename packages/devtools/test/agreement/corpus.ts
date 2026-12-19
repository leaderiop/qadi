/**
 * The questions every verdict-producing devtools feature is run against.
 *
 * A question is a policy and the input it is asked over: a subject, an action, a resource and
 * the fixture data the ports answer from. `ports`, when present, replaces the fixtures with a
 * layer of its own, which is how a question on a failing port is stated (`scriptedPort`, never a
 * hand-built layer, `PORT_DOUBLE_BUDGET`).
 *
 * `LEAF_QUESTIONS` is a `Record` over core's `LeafPolicy` tags, so a leaf kind added to core
 * without a question here does not compile. The corpus runs in the order it is declared, so a
 * failure names the same question on every run. A feature that joins later adds to this
 * file, never beside it.
 */
import {
  allOf,
  anyOf,
  attributeResolverPort,
  denyWhen,
  eq,
  fixturePortsLayer,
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
  literal,
  hasSignature,
  labeled,
  not,
  obligation,
  obliged,
  permitWhen,
  PortReply,
  rules,
  scriptedPort,
} from "@qadi/core";
import type { LeafPolicy, Policy, PortServices } from "@qadi/core";
import type * as Layer from "effect/Layer";
import type { SimulationInput } from "../../src/model/SimulationInput.ts";
import { asker, SITES, unkeyableSubject } from "../remedyAgreement.ts";
import { read } from "../helpers.ts";

export interface Question {
  readonly name: string;
  readonly policy: Policy;
  readonly input: SimulationInput;
  /** Ports that replace the input's fixtures. */
  readonly ports?: Layer.Layer<PortServices>;
  /** The subject id is no string, so no logged record can carry it. */
  readonly unkeyable?: true;
}

const alice: SimulationInput["subject"] = { id: "alice", roles: ["editor"], permissions: ["doc:read"] };
const doc = { id: "doc-1", status: "open" };

/** One question per leaf kind: a `Record`, so a kind without one is a compile error. */
export const LEAF_QUESTIONS: { readonly [K in LeafPolicy["_tag"]]: Question } = {
  HasPermission: {
    name: "hasPermission doc:read, held",
    policy: hasPermission(read),
    input: { subject: alice },
  },
  HasRole: {
    name: "hasRole editor, held",
    policy: hasRole("editor"),
    input: { subject: alice },
  },
  HasAttribute: {
    name: "hasAttribute clearance, answered by the resolver",
    policy: hasAttribute("clearance", gte(1)),
    input: { subject: { id: "alice" }, attributes: { clearance: 3 } },
  },
  HasResourceAttribute: {
    name: "hasResourceAttribute status, open",
    policy: hasResourceAttribute("status", eq(literal("open"))),
    input: { subject: alice, resource: doc },
  },
  HasRelationship: {
    name: "hasRelationship owner, held",
    policy: hasRelationship("owner"),
    input: {
      subject: alice,
      resource: doc,
      relationships: [{ subjectId: "alice", relation: "owner", resourceId: "doc-1" }],
    },
  },
  HasAction: {
    name: "hasAction read, asked to write",
    policy: hasAction("read"),
    input: { subject: alice, action: "write" },
  },
  HasActed: {
    name: "hasActed approved, no history",
    policy: hasActed("approved", { scope: "Resource" }),
    input: { subject: asker, resource: SITES.withId, history: [] },
  },
  HasNotActed: {
    name: "hasNotActed approved, after approving",
    policy: hasNotActed("approved", { scope: "Resource" }),
    input: {
      subject: asker,
      resource: SITES.withId,
      history: [{ subjectId: "alice", event: "approved", resourceId: "doc-1" }],
    },
  },
  HasCustom: {
    name: "hasCustom with no predicate registered",
    policy: hasCustom("anything"),
    input: { subject: alice },
  },
  HasSignature: {
    name: "hasSignature approved, none on file",
    policy: hasSignature("approved", { scope: "Resource" }),
    input: { subject: asker, resource: SITES.withId, signatures: [] },
  },
};

const audit = obligation("audit", { level: 1 });
const notify = obligation("notify", { channel: "mail" }, { advisory: true });

const hasEditor = hasRole("editor");
const holdsRead = hasPermission(read);

/** The composites, and the node kinds that carry duties and labels. */
const COMPOSITES: ReadonlyArray<Question> = [
  {
    name: "allOf, both held",
    policy: allOf([hasEditor, holdsRead]),
    input: { subject: alice },
  },
  {
    name: "allOf, one missing",
    policy: allOf([hasEditor, hasRole("admin")]),
    input: { subject: alice },
  },
  {
    name: "anyOf, the second holds",
    policy: anyOf([hasRole("admin"), holdsRead]),
    input: { subject: alice },
  },
  {
    name: "not, of a held role",
    policy: not(hasEditor),
    input: { subject: alice },
  },
  {
    name: "rules, a deny row before a permit row",
    policy: rules([denyWhen(hasRole("banned")), permitWhen(hasEditor)]),
    input: { subject: alice },
  },
  {
    name: "labeled, around a held role",
    policy: labeled("editors", hasEditor),
    input: { subject: alice },
  },
];

/** The same policy twice, with and without the duty: the pair `Agreement.test.ts` keeps apart. */
export const OWES = {
  with: {
    name: "obliged audit, held",
    policy: obliged(audit, hasEditor),
    input: { subject: alice },
  },
  without: {
    name: "the same role, owing nothing",
    policy: hasEditor,
    input: { subject: alice },
  },
} satisfies Record<string, Question>;

/** Two duties from two branches, in the order `evaluate` produces them. */
export const OWES_TWICE: Question = {
  name: "two obligations from two branches",
  policy: allOf([obliged(audit, hasEditor), obliged(notify, holdsRead)]),
  input: { subject: alice },
};

/** A denial: the half of the Deny against failure pair that is a verdict. */
export const DENIED: Question = LEAF_QUESTIONS.HasAction;

/** A failure: the attribute port is down, so nothing could be decided. */
export const FAILED: Question = {
  name: "hasAttribute on a failing port",
  policy: hasAttribute("clearance", gte(1)),
  input: { subject: { id: "alice" } },
  ports: fixturePortsLayer({
    AttributeResolver: {
      layer: scriptedPort(attributeResolverPort, () => PortReply.fail("the store is down")).layer,
    },
  }),
};

/** A subject id no request key admits: the history port refuses it, and nothing is decided. */
export const UNKEYABLE: Question = {
  name: "hasActed, a subject id no key admits",
  policy: hasActed("approved", { scope: "Any" }),
  input: { subject: unkeyableSubject(), resource: SITES.withId, history: [] },
  unkeyable: true,
};

/**
 * The two blockers `CORPUS` has no denial for, so the why-not member reads all three kinds
 * (`not, of a held role` is the third, `NegatedHeld`). Kept out of `CORPUS` because another
 * feature's pinned count would move with every question added there.
 */
export const BLOCKER_QUESTIONS: ReadonlyArray<Question> = [
  {
    name: "rules, a deny row that matched",
    policy: rules([denyWhen(hasRole("banned")), permitWhen(hasEditor)]),
    input: { subject: { ...alice, roles: ["editor", "banned"] } },
  },
  {
    // No relationships are given, so the deny row's condition cannot be established and the table
    // refuses before its permit row runs.
    name: "rules, a deny row that could not be established",
    policy: rules([denyWhen(hasRelationship("blocked")), permitWhen(hasEditor)]),
    input: { subject: alice, resource: doc },
  },
];

export const CORPUS: ReadonlyArray<Question> = [
  ...Object.values(LEAF_QUESTIONS),
  ...COMPOSITES,
  OWES.with,
  OWES_TWICE,
  FAILED,
  UNKEYABLE,
];
