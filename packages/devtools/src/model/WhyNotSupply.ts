/**
 * What a run's answer rests on: the input fields it needed that nothing supplied.
 *
 * A decision record names its subject by id only (`unseededByReplay`), so a run on request over a bare record
 * reads an empty subject and empty ports. An answer that rests on such a field is the simulator's and not the
 * policy's, whichever way it came out, so `evaluateAllBranches` counts it neither as denied nor as allowed and
 * `verifyRemedies` reports it as neither verified nor insufficient (ADR-QD-246, INV-QD-486).
 *
 * An answer rests only on what decided it: a denied `allOf` on a denied part, an allowed `anyOf` on an allowed
 * one, a table on the row that won and the rows of the other effect that would have beaten it. A field is
 * supplied when the input **before** the edit lists it, an empty list included, and a port's field also when the
 * source answers that port itself. A leaf needs nothing more when the edit is what satisfied it, or when the
 * record asked it, got the same answer, and the edit changed nothing the leaf reads. Nothing is evaluated here:
 * the trace is the one `simulate` returned.
 */
import * as Match from "effect/Match";
import { explain, foldAligned, foldMatcher } from "@qadi/core";
import type { Explanation, Matcher, Policy, RuleEffect, Trace } from "@qadi/core";
import { flattenTree, isNeverResolved } from "./Inspect.ts";
import type { InspectNode } from "./Inspect.ts";
import { remedyEdits } from "./Remedies.ts";
import { nodesByPath } from "./ReplaySeed.ts";
import { FIELD_ORDER, SIMULATION_FIELDS } from "./SimulationFields.ts";
import type { SimulationField } from "./SimulationFields.ts";
import type { SimulationInput } from "./SimulationInput.ts";
import type { SimulationSource } from "./SimulationSource.ts";

/** A field the form can supply, or what a custom predicate reads, which no field holds. */
type Need = SimulationField | "custom";

const none: ReadonlyArray<Need> = [];
const subjectAttribute: ReadonlyArray<Need> = ["subjectAttributes"];
const eitherAttribute: ReadonlyArray<Need> = ["subjectAttributes", "attributes"];

/** The subject's attributes, for a matcher that compares against one of them. */
const matcherNeeds = (matcher: Matcher): ReadonlyArray<Need> =>
  foldMatcher<boolean>(
    matcher,
    (node, children) => ("ref" in node && node.ref._tag === "SubjectRef") || children.includes(true),
  )
    ? subjectAttribute
    : none;

const isSupplied = (field: SimulationField, input: SimulationInput, source: SimulationSource): boolean => {
  const { answeredBy, read } = SIMULATION_FIELDS[field];
  return (answeredBy._tag === "Port" && source._tag !== "Fixtures") || read(input) !== undefined;
};

type Reads = (input: SimulationInput, source: SimulationSource) => ReadonlyArray<Need>;

/** A leaf that reads the same whatever the input holds. */
const reads =
  (...needs: ReadonlyArray<Need>) =>
  (): Reads =>
  () =>
    needs;

/**
 * What one evaluated requirement reads. An action, and a resource against a literal, are the record's own.
 *
 * An attribute the form's subject does not own is asked of the resolver (the walk's own rule). Over fixtures either
 * field can then supply it, so both are named until one is. Any other source answers the resolver itself and cannot
 * know what the real subject owns, which the walk reads first, so the subject's attributes are still the form's to
 * list. A composite reads nothing of its own.
 */
const needsOf: (leaf: Policy) => Reads = Match.type<Policy>().pipe(
  Match.tagsExhaustive({
    HasRole: reads("roles"),
    HasPermission: reads("permissions"),
    HasAttribute:
      (leaf): Reads =>
      (input, source) => [
        ...(Object.hasOwn(input.subject.attributes ?? {}, leaf.attribute)
          ? none
          : source._tag !== "Fixtures"
            ? subjectAttribute
            : isSupplied("attributes", input, source)
              ? none
              : eitherAttribute),
        ...matcherNeeds(leaf.matcher),
      ],
    HasResourceAttribute:
      (leaf): Reads =>
      () =>
        matcherNeeds(leaf.matcher),
    HasRelationship: reads("relationships"),
    HasActed: reads("history"),
    HasNotActed: reads("history"),
    HasSignature: reads("signatures"),
    // Over fixtures a predicate is answered by its default. Any other source runs the host's own, which reads the
    // whole subject.
    HasCustom:
      (): Reads =>
      (_input, source) =>
        source._tag === "Fixtures" ? ["custom"] : ["roles", "permissions", "subjectAttributes"],
    HasAction: reads(),
    AllOf: reads(),
    AnyOf: reads(),
    Rules: reads(),
    Not: reads(),
    Obliged: reads(),
    Labeled: reads(),
  }),
);

/** One position of a run: how it answered, and the fields its answer rests on. */
interface Basis {
  readonly status: "Allowed" | "Denied" | "NeverAsked";
  readonly effect: RuleEffect | undefined;
  readonly precedence: number;
  /** As a table row: its condition held, or it is a `Deny` row that could not be established. */
  readonly applies: boolean;
  readonly missing: ReadonlyArray<Need>;
}

const every = (parts: ReadonlyArray<Basis>): ReadonlyArray<Need> => parts.flatMap((part) => part.missing);

/** One of the parts that answered `status` is enough, so the answer rests on the one that needs least. */
const surest = (parts: ReadonlyArray<Basis>, status: Basis["status"]): ReadonlyArray<Need> => {
  const answered = parts.filter((part) => part.status === status);
  return (answered.find((part) => part.missing.length === 0) ?? answered[0])?.missing ?? none;
};

type Rests = (status: Basis["status"], parts: ReadonlyArray<Basis>) => ReadonlyArray<Need>;

const restsBy: { readonly [K in Explanation["_tag"]]: Rests } = {
  Requirement: () => none,
  All: (status, parts) => (status === "Allowed" ? every(parts) : surest(parts, "Denied")),
  Any: (status, parts) => (status === "Allowed" ? surest(parts, "Allowed") : every(parts)),
  Negated: (_status, parts) => every(parts),
  Named: (_status, parts) => every(parts),
  Owing: (_status, parts) => every(parts),
  // With no row applying the table denies by default, so every Permit row had to stay shut.
  Table: (_status, rows) => {
    const [decider] = rows.filter((row) => row.applies).sort((a, b) => a.precedence - b.precedence);
    const rivals = rows.filter(
      (row) =>
        row.effect !== (decider?.effect ?? "Deny") && row.precedence < (decider?.precedence ?? Number.POSITIVE_INFINITY),
    );
    return [...(decider?.missing ?? none), ...every(rivals)];
  },
};

/** Whether the input still lacks something the leaf asks for, by the rule the remedies are built by. */
const isUnmet = (leaf: Policy, input: SimulationInput): boolean => {
  const { edits, skipped } = remedyEdits(leaf, input);
  return edits.length + skipped.length > 0;
};

/**
 * Whether the edit left alone everything the leaf reads beside the fields it lacks. A role and a permission are
 * read from the subject's own lists. Anything else may read the action or the resource, and a custom predicate
 * or a matcher against the subject reads the subject whole.
 */
const readsSame = (leaf: Policy, before: SimulationInput, edited: SimulationInput): boolean =>
  (leaf._tag === "HasRole" ||
    leaf._tag === "HasPermission" ||
    (edited.action === before.action && edited.resource === before.resource)) &&
  (edited.subject === before.subject ||
    !(leaf._tag === "HasCustom" || ("matcher" in leaf && matcherNeeds(leaf.matcher).length > 0)));

/** One run to judge. An evaluate-all run has no edit, so `edited` is `before`, and no `recorded` answer to keep. */
export interface Run {
  readonly policy: Policy;
  readonly trace: Trace;
  readonly before: SimulationInput;
  readonly edited: SimulationInput;
  readonly source: SimulationSource;
  readonly recorded: InspectNode | undefined;
}

/**
 * The captions of the fields the answer of a run rests on that nothing supplied, in the form's order; empty when
 * only a custom predicate's inputs are missing, and `undefined` when the answer rests on nothing missing.
 */
export const restsOn = ({ policy, trace, before, edited, source, recorded }: Run): ReadonlyArray<string> | undefined => {
  const nodes = nodesByPath(policy);
  const answered = new Map((recorded === undefined ? [] : flattenTree(recorded)).map((node) => [node.path, node]));
  const asRecorded = (path: string, at: Trace): boolean => {
    const was = answered.get(path);
    return (
      was !== undefined &&
      !isNeverResolved(was) &&
      (was.status === "Allowed") === at.allowed &&
      was.undetermined === (!at.allowed && at.undetermined === true)
    );
  };
  const missingAt = (path: string, at: Trace): ReadonlyArray<Need> => {
    const leaf = nodes.get(path);
    // A path the policy does not have is not an answer to trust.
    if (leaf === undefined) return ["custom"];
    const missing = needsOf(leaf)(edited, source).filter(
      (need) => need === "custom" || !isSupplied(need, before, source),
    );
    if (missing.length === 0 || (isUnmet(leaf, before) && !isUnmet(leaf, edited))) return none;
    return asRecorded(path, at) && readsSame(leaf, before, edited) ? none : missing;
  };
  const { missing } = foldAligned<Basis>(explain(policy), trace, (node, parts) => {
    const at = node.trace;
    const status = at === undefined ? "NeverAsked" : at.allowed ? "Allowed" : "Denied";
    return {
      status,
      effect: node.effect,
      precedence: node.precedence ?? 0,
      applies: at !== undefined && (at.allowed || (node.effect === "Deny" && at.undetermined === true)),
      missing:
        at === undefined
          ? none
          : node.explanation._tag === "Requirement"
            ? missingAt(node.key, at)
            : restsBy[node.explanation._tag](status, parts),
    };
  });
  return missing.length === 0
    ? undefined
    : FIELD_ORDER.filter((field) => missing.includes(field)).map((field) => SIMULATION_FIELDS[field].label);
};

/** `restsOn` for a run of `part` over the input as it stands. */
export const unsuppliedBy = (
  part: Policy,
  trace: Trace,
  input: SimulationInput,
  source: SimulationSource,
): ReadonlyArray<string> | undefined =>
  restsOn({ policy: part, trace, before: input, edited: input, source, recorded: undefined });
