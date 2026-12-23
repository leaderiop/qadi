/**
 * Records with a sentinel planted in every position a redaction can take out, for the test that calls every MCP tool under
 * every `--redact` form and finds no sentinel the form does not admit (DVMCP-02, T-127-89).
 *
 * A sentinel is a distinct ASCII word, so JSON escaping cannot hide it and no sentinel is a part of another. The records are
 * real decisions: {@link SentinelRecord.decide} is what `FixtureUpstream.decide` is called with, so the upstream serves
 * what core's `evaluate` made of them and the tool reads them from its own wire. What each form admits is stated here once,
 * as a model of the resource projection (`admittedBy`), which the tests compare with the answers; it is not a second
 * projection, because it reads names and never computes a record.
 */
import { eq, hasAttribute, hasCustom, hasRole, literal, ResourceRedaction } from "@qadi/core";
import type { Policy } from "@qadi/core";
import * as Match from "effect/Match";
import * as FastCheck from "fast-check";
import type { ToolName } from "../../src/mcp/ToolGrant.ts";
import type { DecideOptions } from "./FixtureUpstream.ts";

/** Where a sentinel sits in a record. */
export type SentinelPosition =
  | "subject"
  | "action"
  | "resourceId"
  | "resourceKey"
  | "resourceValue"
  | "policy"
  | "attribute";

/** One planted word and where it sits. */
export interface Planted {
  readonly text: string;
  readonly position: SentinelPosition;
}

/** A decision to make, with every sentinel it carries. */
export interface SentinelRecord {
  /** The decision's evaluation id, which `explain` is asked for. */
  readonly evaluationId: string;
  readonly decide: DecideOptions;
  readonly planted: ReadonlyArray<Planted>;
  /** The resource's own fields, id included when it has one. */
  readonly resource: Readonly<Record<string, unknown>>;
}

const AT = Date.UTC(2026, 11, 10, 10, 2, 14, 311);

type PolicyKind = "role held" | "role missing" | "custom" | "attribute";

interface Shape {
  readonly hasId: boolean;
  readonly fields: number;
  readonly kind: PolicyKind;
}

const shapeArb: FastCheck.Arbitrary<Shape> = FastCheck.record({
  hasId: FastCheck.boolean(),
  fields: FastCheck.integer({ min: 0, max: 3 }),
  kind: FastCheck.constantFrom<PolicyKind>("role held", "role missing", "custom", "attribute"),
});

/** The word for `position` of record `index` of run `run`: unique among every word of every record, and never a part of another. */
const word = (position: string, run: number, index: number, part = 0): string =>
  `ZQ${position}R${String(run)}N${String(index)}P${String(part)}Z`;

/** The policy a shape asks, and what the decision's subject holds for it to be answered as the shape says. */
interface PolicyPlan {
  readonly policy: Policy;
  readonly extras: Partial<DecideOptions>;
}

/** The record one shape makes: a sentinel in each position the shape has. */
const plant = (shape: Shape, run: number, index: number): SentinelRecord => {
  const planted: Array<Planted> = [];
  const note = (position: SentinelPosition, part = 0): string => {
    const text = word(position.toUpperCase(), run, index, part);
    planted.push({ text, position });
    return text;
  };
  const resource: Record<string, unknown> = {
    ...(shape.hasId ? { id: note("resourceId") } : {}),
    ...Object.fromEntries(
      Array.from({ length: shape.fields }, (_, part): readonly [string, unknown] => [
        note("resourceKey", part),
        note("resourceValue", part),
      ]),
    ),
  };
  const subject = note("subject");
  const action = note("action");
  const policy = Match.value(shape.kind).pipe(
    Match.when("role held", (): PolicyPlan => {
      const role = note("policy");
      return { policy: hasRole(role), extras: { roles: [role] } };
    }),
    Match.when("role missing", (): PolicyPlan => ({ policy: hasRole(note("policy")), extras: {} })),
    Match.when("custom", (): PolicyPlan => ({ policy: hasCustom(note("policy")), extras: {} })),
    Match.when("attribute", (): PolicyPlan => {
      const attribute = note("policy", 0);
      return {
        policy: hasAttribute(attribute, eq(literal(note("policy", 1)))),
        extras: { attributes: { [attribute]: note("attribute") } },
      };
    }),
    Match.exhaustive,
  );
  const evaluationId = `ev-r${String(run)}-n${String(index)}`;
  return {
    evaluationId,
    decide: { subject, action, at: AT + index, evaluationId, resource, policy: policy.policy, ...policy.extras },
    planted,
    resource,
  };
};

/**
 * Between one and three records, each with a sentinel in every position its shape has: a resource id, resource field names and
 * values, host-authored policy text, a subject attribute, and the subject and action.
 *
 * The subject and the action are shown by design (an agent is told who asked what, fenced); every other position is one a
 * redaction or the tool's own shape keeps out.
 */
export const sentinelRecords: FastCheck.Arbitrary<ReadonlyArray<SentinelRecord>> = FastCheck.tuple(
  FastCheck.integer({ min: 0, max: 9999 }),
  FastCheck.array(shapeArb, { minLength: 1, maxLength: 3 }),
).map(([run, shapes]) => shapes.map((shape, index) => plant(shape, run, index)));

/** The top-level names of a record's resource that are not its id, in the order they were planted. */
export const fieldNamesOf = (record: SentinelRecord): ReadonlyArray<string> =>
  Object.keys(record.resource).filter((name) => name !== "id");

/** The words that name a field of `form`'s allowlist that `record` has, and whether it keeps the id. */
const keptOf = (form: ResourceRedaction, record: SentinelRecord): { readonly names: ReadonlyArray<string>; readonly id: boolean } => {
  const names = fieldNamesOf(record);
  const hasId = Object.hasOwn(record.resource, "id");
  return ResourceRedaction.$match(form, {
    Whole: () => ({ names, id: hasId }),
    IdOnly: () => ({ names: [], id: hasId }),
    Paths: ({ paths }) => ({ names: names.filter((name) => paths.includes(name)), id: hasId && paths.includes("id") }),
  });
};

/**
 * The resource text a row shows for `record` under `form`: the id if the form keeps it, else the names of the fields it keeps.
 *
 * This is what the dock's own `logLine` says a resource is, and it never holds a field's value.
 */
export const resourceNamesUnder = (form: ResourceRedaction, record: SentinelRecord): ReadonlyArray<string> => {
  const kept = keptOf(form, record);
  return kept.id ? [String(record.resource["id"])] : kept.names;
};

/** Whether `form` takes any field of `record`'s resource out, which its row must then say (`erased`). */
export const erasesUnder = (form: ResourceRedaction, record: SentinelRecord): boolean => {
  const kept = keptOf(form, record);
  return kept.names.length + (kept.id ? 1 : 0) < Object.keys(record.resource).length;
};

/**
 * Whether a tool's answer holds the host-authored text of a policy, which no redaction touches (ADR-QD-235).
 *
 * `list_decisions` names a policy by its ref and says nothing of its body; `explain` is the policy's requirement tree, so its labels,
 * why-not and remedies say what the policy asks. A new tool states which it is, or this table does not compile.
 */
export const showsPolicyText: { readonly [T in ToolName]: boolean } = {
  list_decisions: false,
  explain: true,
  // The answer of `check` is a verdict, what an allow permits and owes, and the root of the tree, which is the policy's own
  // label, so the policy's words are shown by design.
  check: true,
  simulate: true,
  // Its rows name the candidates it was given and the labels of the policy's own path, which are the policy's words.
  who_can: true,
  // Its failures name a pin by the label its file wrote and the dock's word for what it got, which is no word of the server's records.
  run_assertions: false,
  // Its rows are the dock's sentences about the policies' branches and the witness questions: the policy's own words and the
  // subject, action and resource a held record asked.
  diff_policy: true,
  // The draft tools answer how many drafts the overlay holds and whether a fixture draft is held: no record and no policy text.
  draft_policy: false,
  draft_fixtures: false,
  draft_clear: false,
};

/**
 * The sentinels an answer about `records` may hold under `form`: the subject and action always, the resource names the row shows,
 * and the policy's own words when the tool shows them (`showsPolicyText`).
 */
export const admittedBy = (
  form: ResourceRedaction,
  records: ReadonlyArray<SentinelRecord>,
  policyText: boolean,
): ReadonlySet<string> =>
  new Set(
    records.flatMap((record) => [
      ...record.planted
        .filter((p) => p.position === "subject" || p.position === "action" || (policyText && p.position === "policy"))
        .map((p) => p.text),
      ...resourceNamesUnder(form, record),
    ]),
  );

/** The three tools only `--dev-writes` registers: they take no record and answer a count, so no sentinel can reach their answer. */
type DraftToolName = "draft_policy" | "draft_fixtures" | "draft_clear";

/** What a call of each read tool is made with, for one set of records; a tool's plan adds its row, and a missing row is a compile error. */
export type ToolArguments = (records: ReadonlyArray<SentinelRecord>) => ReadonlyArray<Readonly<Record<string, unknown>>>;

/**
 * The calls the sentinel test makes of each tool, which every later tool's plan fills in.
 *
 * A call carries each planted word of a position a form may erase as its filter text too, because an agent that cannot read an
 * erased value must not be able to find it by asking whether a record holds it.
 */
export const toolArguments: { readonly [T in Exclude<ToolName, DraftToolName>]: ToolArguments } = {
  list_decisions: (records) => [
    {},
    { limit: 1 },
    { verdict: "Deny" },
    ...records.flatMap((record) =>
      record.planted
        .filter((p) => p.position !== "subject" && p.position !== "action")
        .map((p) => ({ text: p.text })),
    ),
  ],
  // A held id, then each planted word as an id: an agent that asks for a word as a decision must be told no more than that it is
  // not held, so the answer to a word is never an echo of it.
  explain: (records) => [
    ...records.map((record) => ({ decision: record.evaluationId })),
    ...records.flatMap((record) => record.planted.map((p) => ({ decision: p.text }))),
  ],
  // The policy is named by no planted word, so the call reads the backlog for a ref and finds none: the resource it is asked about
  // is a held record's whole resource, and the answer must hold no word of the server's records that the form erases.
  check: (records) =>
    records.map((record) => ({
      policy: "no-such-policy",
      subject: JSON.stringify({ id: "nobody" }),
      action: "docs.read",
      resource: JSON.stringify(record.resource),
    })),
  // The same call with the record's resource as a fixture row too: a row an agent gives is its own text and is never an answer.
  simulate: (records) =>
    records.map((record) => ({
      policy: "no-such-policy",
      subject: JSON.stringify({ id: "nobody" }),
      action: "docs.read",
      resource: JSON.stringify(record.resource),
      fixtures: JSON.stringify({ attributes: record.resource }),
    })),
  // The record's resource as the resource asked about and each planted word of a position a form may erase as a typed candidate's
  // id and attribute: what an agent gives is its own text, and the answer must hold no word of the server's records the form erases.
  // It is asked about each record's own policy, which the client's catalogue names, so the answer holds rows and their blockers.
  who_can: (records) =>
    records.map((record) => ({
      policy: record.evaluationId,
      action: "docs.read",
      resource: JSON.stringify(record.resource),
      candidates: JSON.stringify([{ id: "nobody", attributes: record.resource }]),
    })),
  // It takes no parameter: what it runs is the pins file the client was built with, which the property's client carries.
  run_assertions: () => [{}],
  // A name no record holds, and the same with explicit refs no catalogue names: the refusal echoes only what the agent gave, fenced.
  diff_policy: () => [{ policy: "no-such-policy" }, { policy: "no-such-policy", from: "no-such-policy#00000000", to: "no-such-policy#11111111" }],
};

/** The forms the sentinel test tries, as `--redact` writes them, for a set of records: each admits something different of it. */
export const formsFor = (records: ReadonlyArray<SentinelRecord>): ReadonlyArray<string> => {
  const names = records.flatMap(fieldNamesOf);
  return [
    "id",
    "whole",
    "paths:id",
    ...(names.length === 0 ? [] : [`paths:${names[0] ?? ""}`, `paths:id,${names.join(",")}`, `paths:${names.join(",")}`]),
  ];
};
