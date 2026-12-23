/**
 * Which input fields a leaf's run read that nothing supplied.
 *
 * A decision record names its subject by id only (`unseededByReplay`), so a run on request over a bare record
 * reads an empty subject and empty ports. What it answers then is the simulator's and not the policy's, whichever
 * way it came out, so `evaluateAllBranches` counts such an answer neither as denied nor as allowed (ADR-QD-246,
 * INV-QD-486).
 *
 * Only requirements the run evaluated count: a part it short-circuited past asked nothing. A field is supplied
 * when the input lists it, an empty list included, and a port's field also when the source answers that port
 * itself. Nothing is evaluated here: the trace is the one `simulate` returned.
 */
import * as Match from "effect/Match";
import { foldMatcher } from "@qadi/core";
import type { Matcher, Policy, Trace } from "@qadi/core";
import { inspect, isNeverResolved } from "./Inspect.ts";
import { leavesWhere } from "./ReplaySeed.ts";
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
    HasCustom: reads("custom"),
    HasAction: reads(),
    AllOf: reads(),
    AnyOf: reads(),
    Rules: reads(),
    Not: reads(),
    Obliged: reads(),
    Labeled: reads(),
  }),
);

/**
 * The captions of the fields the run of `part` read that nothing supplied, in the form's order; empty when only a
 * custom predicate's inputs are missing, and `undefined` when the answer rests on nothing missing.
 */
export const unsuppliedBy = (
  part: Policy,
  trace: Trace,
  input: SimulationInput,
  source: SimulationSource,
): ReadonlyArray<string> | undefined => {
  const missing = leavesWhere(part, inspect(part, trace), (node) => !isNeverResolved(node))
    .flatMap((leaf) => needsOf(leaf)(input, source))
    .filter((need) => (need === "custom" ? source._tag === "Fixtures" : !isSupplied(need, input, source)));
  return missing.length === 0
    ? undefined
    : FIELD_ORDER.filter((field) => missing.includes(field)).map((field) => SIMULATION_FIELDS[field].label);
};
