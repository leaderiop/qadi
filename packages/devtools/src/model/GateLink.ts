/**
 * A gate's link to the decision it renders, the top of that decision's explanation, and the flash
 * on a re-decision (DVISL-07).
 *
 * All three are pure functions of what the registry and the timeline already hold, so the island
 * paints them and decides nothing. The join is the decision's `evaluationId`, the key pairing uses,
 * and never `gateKeyOf` against records: a redacted resource changes its canonical key, and a
 * same-verdict re-decision would not show (ADR-QD-243).
 *
 * A gate with no decision id says why, in the words `gateLinkReason` gives. The owner amended the
 * rule on 2026-12-06 so that a settled seed answers its own `evaluationId`, which is why "seeded from
 * the server" is not a reason here: a hydrated seed links when the log holds its record and reads
 * `NotInLog` when it does not.
 */
import * as Data from "effect/Data";
import * as Match from "effect/Match";
import * as Option from "effect/Option";
import { gateKeyOf } from "@qadi/core";
import type { GateInstance, GateState } from "@qadi/core";
import { inspectEntry } from "./Inspect.ts";
import type { InspectNode, NodeStatus } from "./Inspect.ts";
import { entryKey } from "./Timeline.ts";
import type { Timeline, TimelineEntry } from "./Timeline.ts";

/**
 * What a gate's decision id says about the log, as a closed union.
 *
 * `Linked` and `NotInLog` hold the id. The rest are the reasons a gate has none: `Pending` has never
 * been answered, `Rechecking` had an answer it no longer trusts (ADR-QD-017) and `Failed` holds no
 * decision. `Unreported` is a settled gate whose writer gave no id at all, which only a registry
 * writer outside the two bindings can produce.
 */
export type GateDecisionLink = Data.TaggedEnum<{
  /** The timeline holds the decision, under this entry. */
  Linked: { readonly evaluationId: string; readonly entryKey: string };
  /** The gate names a decision the timeline does not hold: evicted, or not yet arrived. */
  NotInLog: { readonly evaluationId: string };
  Pending: {};
  Rechecking: {};
  Failed: {};
  Unreported: {};
}>;

export const GateDecisionLink = Data.taggedEnum<GateDecisionLink>();

/**
 * The no-id cases, one row per gate state, so a sixth `GateState` is a compile error here and not a silent
 * `Unreported`.
 *
 * A settled state has no id only when its writer gave none, which is `Unreported`. A state outside the
 * union, from a registry of a newer core than this reader (the same skew `displayOfGateState` meets),
 * reads as `Unreported` too, through an own-property read: the row cannot be reached from the type, and
 * it is the fail-closed one.
 */
const WITHOUT_ID: { readonly [S in GateState]: () => GateDecisionLink } = {
  Pending: () => GateDecisionLink.Pending(),
  Rechecking: () => GateDecisionLink.Rechecking(),
  Failed: () => GateDecisionLink.Failed(),
  Allowed: () => GateDecisionLink.Unreported(),
  Denied: () => GateDecisionLink.Unreported(),
};

const withoutId = (state: GateState): GateDecisionLink =>
  Object.hasOwn(WITHOUT_ID, state) ? WITHOUT_ID[state]() : GateDecisionLink.Unreported();

/**
 * Where a gate's decision stands in a timeline.
 *
 * Only a decision entry is a link: an orphan holds an obligation outcome and no explanation, so an
 * id that only an orphan carries is `NotInLog`.
 */
export const gateDecisionLink = (instance: GateInstance, timeline: Timeline): GateDecisionLink => {
  const evaluationId = instance.decisionId;
  if (evaluationId === undefined) return withoutId(instance.state);
  const entry = timeline.entries.find(
    (candidate) => candidate._tag === "TimelineDecision" && candidate.evaluationId === evaluationId,
  );
  return entry === undefined
    ? GateDecisionLink.NotInLog({ evaluationId })
    : GateDecisionLink.Linked({ evaluationId, entryKey: entryKey(entry) });
};

/** The words a gate with no link shows, and `undefined` for `Linked`. */
export const gateLinkReason: (link: GateDecisionLink) => string | undefined = Match.type<GateDecisionLink>().pipe(
  Match.tagsExhaustive({
    Linked: () => undefined,
    NotInLog: () => "not in this log: evicted or not yet arrived",
    Pending: () => "waiting for its first decision",
    Rechecking: () => "re-checking",
    Failed: () => "failed",
    Unreported: () => "this gate reported no decision id",
  }),
);

/** How many first-level lines the popover shows. */
const TOP_LINES = 3;

const STATUS_WORDS: { readonly [K in NodeStatus]: string } = {
  Allowed: "Allowed",
  Denied: "Denied",
  NeverResolved: "Not reached",
};

const lineOf = (node: InspectNode): string =>
  `${STATUS_WORDS[node.status]}: ${node.label}${node.detail === undefined ? "" : ` (${node.detail})`}`;

/**
 * The first level of a decision's explanation as one line each, at most three, and how many more
 * there are.
 *
 * A tree with a single node is its own first level. An entry with no tree (an orphan, a failure, a
 * withheld record) answers no lines and no more, never an empty tree that would read as "no
 * requirements" (INV-QD-006). A line holds a node's status, label and qualifier and never a
 * reason, a subject or a resource.
 */
export const explanationTopOf = (
  entry: TimelineEntry,
): { readonly lines: ReadonlyArray<string>; readonly more: number } => {
  const root = inspectEntry(entry);
  if (root === undefined) return { lines: [], more: 0 };
  const level = root.children.length > 0 ? root.children : [root];
  return { lines: level.slice(0, TOP_LINES).map(lineOf), more: Math.max(0, level.length - TOP_LINES) };
};

/**
 * What the flash memory holds a gate under: its stable key, and for a gate with none its instance id.
 *
 * An Effect UI gate re-registers under a new instance id whenever its decision changes (ADR-QD-240),
 * so the instance id cannot say "the same gate". `gateKeyOf` can: it holds the policy's identity and the
 * resource and neither changes with a decision. The two spellings are prefixed so one never reads as the
 * other. An unkeyable gate has only its instance id, so it flashes only where that id survives a
 * re-decision, which a React guard's does.
 */
const memoryKey = (instance: GateInstance): string =>
  Option.match(gateKeyOf(instance.policy, instance.resource), {
    onNone: () => `id:${instance.id}`,
    onSome: (key) => `key:${key}`,
  });

/**
 * The gates a snapshot re-decided, with the memory the next call reads.
 *
 * The memory holds, per gate key (owner-approved on 2026-12-06, so an Effect UI gate that re-registers
 * under a new instance id still flashes), the decision ids its present gates held. A gate flashes when
 * it holds a decision id its key's memory does not hold: a first decision does not flash, a
 * same-verdict re-decision does, and an interlude with no id (a re-check) keeps the earlier ids, so the
 * id after it flashes. A set and not one id, because two guards on one policy and resource share a key
 * and may hold different ids, and one id would flash both on every call. The memory holds only gates
 * present now, so it is bounded by the live gates, and reading the same instances again flashes
 * nothing. `flashed` names instance ids, which is what a render finds a gate by.
 */
export const redecidedGates = (
  last: ReadonlyMap<string, ReadonlySet<string>>,
  instances: ReadonlyArray<GateInstance>,
): {
  readonly flashed: ReadonlySet<string>;
  readonly last: ReadonlyMap<string, ReadonlySet<string>>;
} => {
  const flashed = new Set<string>();
  const next = new Map<string, Set<string>>();
  for (const instance of instances) {
    const key = memoryKey(instance);
    const before = last.get(key);
    const held = next.get(key) ?? new Set<string>();
    if (instance.decisionId === undefined) {
      for (const earlier of before ?? []) held.add(earlier);
    } else {
      if (before !== undefined && !before.has(instance.decisionId)) flashed.add(instance.id);
      held.add(instance.decisionId);
    }
    if (held.size > 0) next.set(key, held);
  }
  return { flashed, last: next };
};
