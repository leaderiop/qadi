/**
 * Session coverage: which nodes of a policy the recorded decisions reached (ADR-QD-247, BEH-QD-1015,
 * INV-QD-496).
 *
 * A store fed by the timeline feed's accept step, so a record is counted when it arrives and a record
 * the timeline later evicts stays counted: recomputing from the retained timeline would un-reach nodes as
 * the ring turns. Nothing else feeds it. The Simulator, the pins, the diff and replay all go through
 * `simulate`, which writes no record, so a simulation can never claim traffic that did not happen (T-125-63).
 *
 * **Per policy identity and revision.** The identity is the policy's name (`policyNameOf`: the catalogue's
 * declared name, else a `labeled` root's label), else its hash, else its label; the revision is the hash
 * `policyHashOf` gives it. Two hashes under one name are two revisions, and every record of one hash adds
 * to one. Each revision keeps the node paths of its explanation tree (`inspect`, through core's
 * `foldAligned`) with how many decisions reached each, and how many of those allowed and denied it: a node
 * whose trace is absent was short-circuited and is not reached (INV-QD-005).
 *
 * **Bounded** (T-125-64): `COVERAGE_REVISION_BOUND` revisions, the least recently counted one dropped first
 * and counted in `omittedRevisions` (each revision once, however often it comes back and is dropped again), and
 * `COVERAGE_NODE_BOUND` nodes per revision, the rest counted in `omittedNodes`. A failed, a withheld and an
 * orphan record carry no trace to read and add nothing.
 *
 * **A window.** `reset` starts a new one: the counts drop to zero and its start is the `at` of the first
 * record counted after it, on the records' own clock, because the model reads no wall clock. The window
 * outlives a restart of the read, so what the reads lost is kept with it (`lost`): the feed hands each
 * ended read's ledger to `carry`, and a reading states the carried total with the read's own.
 *
 * **A second source.** `Pins` reads what the asserted pins' last runs reached instead, computed from the
 * pins' snapshot every time it changes and never accumulated, so a pin that is removed or edited stops
 * counting at once.
 *
 * **Never asked this session** (`neverAsked`, DVPOL-05): the catalogue's declared roles and permissions that no
 * reached leaf named, read from each leaf's kept requirement and never from its words. It says what this window's
 * decisions asked, never that a role or permission is unused: traffic of another session, or a decision the log
 * lost, may have asked it (INV-QD-496).
 *
 * `makeCoverageStore` and the two bounds are package-private (ADR-QD-099); the dock model builds the store
 * and exposes it without its `accept`.
 */
import * as Arr from "effect/Array";
import * as Data from "effect/Data";
import * as Effect from "effect/Effect";
import * as Equal from "effect/Equal";
import * as Option from "effect/Option";
import * as Order from "effect/Order";
import * as Result from "effect/Result";
import type * as Scope from "effect/Scope";
import { flattenPermissions, policyHashOf } from "@qadi/core";
import type { PermissionKey, Policy, RequirementKind, Role, StoredRecord, Trace } from "@qadi/core";
import { policyLabel, policyNameOf } from "./Catalogue.ts";
import { callAll, makeExternalStore } from "./ExternalStore.ts";
import type { ReadableStore } from "./ExternalStore.ts";
import { DropTotal, dropTotal } from "./DropLedger.ts";
import type { DropLedger } from "./DropLedger.ts";
import { flattenTree, inspect } from "./Inspect.ts";
import type { InspectNode } from "./Inspect.ts";
import type { PinsSnapshot } from "./PinSession.ts";

/** How many policy revisions a window keeps; the least recently counted goes first when another arrives. */
export const COVERAGE_REVISION_BOUND = 50;

/** How many nodes of one revision are tracked; the nodes of a larger policy beyond it are counted, not tracked. */
export const COVERAGE_NODE_BOUND = 2000;

/** What the counts come from: the recorded decisions, or the last runs of the asserted pins. */
export type CoverageSource = "Recorded" | "Pins";

/**
 * What one leaf asked for, read from the explanation's requirement and never from its words.
 *
 * `key` is the leaf's own text: a permission's is core's `permissionKey` of it, a role's the role name.
 */
export interface NodeRequirement {
  readonly kind: Capitalize<RequirementKind>;
  readonly key: string;
}

/**
 * One node of a revision: how many decisions reached it, and how many of those it allowed and denied.
 *
 * `requirement` is kept for a leaf some decision reached, so a leaf nothing reached carries none.
 */
export interface NodeCoverage {
  readonly reached: number;
  readonly allowed: number;
  readonly denied: number;
  readonly requirement?: NodeRequirement;
}

/**
 * One revision of one policy and what reached it.
 *
 * `nodes` is keyed by the node's path key (`$`, `$.0`, `$.0.1`), the `path` of the node
 * `inspect` gives it, and holds at most `COVERAGE_NODE_BOUND` of the `totalNodes` the policy has, the
 * first ones in pre-order; `omittedNodes` is the rest.
 */
export interface RevisionCoverage {
  readonly identity: string;
  /** `undefined` for a policy `policyHashOf` has no key for. */
  readonly hash: string | undefined;
  readonly policy: Policy;
  readonly nodes: ReadonlyMap<string, NodeCoverage>;
  readonly totalNodes: number;
  /** The decisions of this revision counted in the window. */
  readonly decisions: number;
  readonly omittedNodes: number;
}

/**
 * What the store shows: no decision yet, or the revisions counted.
 *
 * `NoDecision` is the reading before any record is counted, after `reset`, and for the `Pins` source while
 * no asserted pin has run. `windowStart` is the `at` of the window's first counted record, and absent for the
 * `Pins` source, which has no window. `lost` is what the window's reads lost, an earlier read's included, and
 * never a zero for a count that is unknown; the `Pins` source has no reads and says `Exact 0`. `omittedRevisions`
 * counts distinct revisions the bound shed and that are not tracked now. Constructors stay private; the type is
 * public (ADR-QD-247).
 */
export type Coverage = Data.TaggedEnum<{
  NoDecision: { readonly source: CoverageSource; readonly lost: DropTotal };
  Counted: {
    readonly source: CoverageSource;
    readonly windowStart: number | undefined;
    readonly revisions: ReadonlyArray<RevisionCoverage>;
    readonly omittedRevisions: number;
    readonly lost: DropTotal;
  };
}>;

export const Coverage = Data.taggedEnum<Coverage>();

/**
 * What the catalogue declares that the window's decisions never asked about.
 *
 * `NoDeclaredRoles` when the catalogue names no role, so there is nothing to compare, and `NoDecision` when
 * the coverage has counted none, so nothing has been asked yet; each is a different thing to say and neither
 * is an empty list. `Listed` holds the permissions (sorted keys) and the roles (sorted names, each with how
 * many permissions it grants, inheritance included) that no reached leaf named; two empty lists mean everything
 * declared was asked.
 */
export type NeverAsked = Data.TaggedEnum<{
  NoDeclaredRoles: {};
  NoDecision: {};
  Listed: {
    readonly permissions: ReadonlyArray<PermissionKey>;
    readonly roles: ReadonlyArray<{ readonly name: string; readonly permissions: number }>;
  };
}>;

export const NeverAsked = Data.taggedEnum<NeverAsked>();

/** The model's coverage: the reading, the window's reset and the choice of source. */
export interface CoverageStore extends ReadableStore<Coverage> {
  /** Starts a new window: the counts of the recorded source drop to zero, and the pins' reading is not touched. */
  readonly reset: () => void;
  readonly setSource: (source: CoverageSource) => void;
}

/** The store as the model builds it: what a host may call, and what only the timeline feed and the bounds may. */
export interface CoverageAccumulator extends CoverageStore {
  /** Counts the decisions of these records, which the timeline's fold admitted as new slots. */
  readonly accept: (records: ReadonlyArray<StoredRecord>) => void;
  /** Keeps the ledger of a read that has ended, so its losses stay in the window's `lost` when the next read begins. */
  readonly carry: (ledger: DropLedger) => void;
  /** What the recorded window holds now: its revisions, and the nodes of its largest. */
  readonly occupancy: () => { readonly revisions: number; readonly nodes: number };
}

/** What the store reads: the catalogue's declared names, the pins' own runs, and a call after a reset empties its window. */
export interface CoverageDeps {
  readonly declared: () => Readonly<Record<string, Policy>> | undefined;
  readonly pins: ReadableStore<PinsSnapshot>;
  /** The current read's ledger: its losses are part of the window's, and the read's end is told through `carry`. */
  readonly drops: ReadableStore<DropLedger>;
  readonly moved: () => void;
}

interface Counts {
  reached: number;
  allowed: number;
  denied: number;
  requirement: NodeRequirement | undefined;
}

/** One revision as it accumulates; `view` is what a read of it is, kept until the next count. */
interface Slot {
  readonly identity: string;
  readonly hash: string | undefined;
  readonly policy: Policy;
  readonly nodes: Map<string, Counts>;
  readonly totalNodes: number;
  decisions: number;
  /** When it was last counted, as a sequence number: the least recently counted slot is the one the bound drops. */
  touched: number;
  view: RevisionCoverage | undefined;
}

const KIND_WORD: Readonly<Record<RequirementKind, Capitalize<RequirementKind>>> = {
  permission: "Permission",
  role: "Role",
  attribute: "Attribute",
  relationship: "Relationship",
  action: "Action",
  history: "History",
  custom: "Custom",
  signature: "Signature",
};

const isRequirementKind = (word: string): word is RequirementKind => Object.hasOwn(KIND_WORD, word);

/** The leaf's kind and key, read from the explanation node; a node that is no leaf, or a kind outside the union, names none. */
const requirementOf = (node: InspectNode): NodeRequirement | undefined =>
  node.kind === "Requirement" && node.detail !== undefined && isRequirementKind(node.detail)
    ? { kind: KIND_WORD[node.detail], key: node.label }
    : undefined;

const nodeView = ({ reached, allowed, denied, requirement }: Counts): NodeCoverage =>
  requirement === undefined ? { reached, allowed, denied } : { reached, allowed, denied, requirement };

const viewOf = (slot: Slot): RevisionCoverage => {
  if (slot.view !== undefined) return slot.view;
  const nodes = new Map<string, NodeCoverage>();
  for (const [path, counts] of slot.nodes) nodes.set(path, nodeView(counts));
  slot.view = {
    identity: slot.identity,
    hash: slot.hash,
    policy: slot.policy,
    nodes,
    totalNodes: slot.totalNodes,
    decisions: slot.decisions,
    omittedNodes: slot.totalNodes - slot.nodes.size,
  };
  return slot.view;
};

/** The tree of one decision, or nothing when reading it threw: such a record counts for nothing. */
const flatTreeOf = (policy: Policy, trace: Trace): ReadonlyArray<InspectNode> | undefined =>
  Result.match(Result.try({ try: () => flattenTree(inspect(policy, trace)), catch: () => undefined }), {
    onFailure: () => undefined,
    onSuccess: (flat) => flat,
  });

/** How many shed revisions the window remembers, to count each once. */
const SHED_BOUND = 20 * COVERAGE_REVISION_BOUND;

const revisionKey = (identity: string, hash: string | undefined): string => `${identity}\u0000${hash ?? ""}`;

/** The sum of two drop totals: exact only while both are. */
const addTotals = (a: DropTotal, b: DropTotal): DropTotal =>
  DropTotal.$is("Exact")(a) && DropTotal.$is("Exact")(b)
    ? DropTotal.Exact({ count: a.count + b.count })
    : DropTotal.AtLeast({ count: a.count + b.count });

const NOTHING_LOST: DropTotal = DropTotal.Exact({ count: 0 });

/** One window of counts: the revisions, what the bound dropped, and `add` for one decision. */
const makeTally = (declared: () => Readonly<Record<string, Policy>> | undefined) => {
  const slots: Array<Slot> = [];
  // The revisions the bound shed and nothing tracks now: one entry each, so a revision that comes back and is shed again
  // is one revision. shortcut: past `SHED_BOUND` keys the oldest is forgotten, so a window that has shed more than that
  // counts the latest of them; upgrade when a host is shown to churn that many distinct revisions in one window.
  const shed = new Set<string>();
  let sequence = 0;

  const slotFor = (policy: Policy, flat: ReadonlyArray<InspectNode>): Slot => {
    const hash = Option.getOrUndefined(policyHashOf(policy));
    const identity = policyNameOf(declared(), policy) ?? hash ?? policyLabel(policy);
    // By hash when both have one; a policy with none is compared by value.
    const found = slots.find(
      (slot) =>
        slot.identity === identity &&
        (hash !== undefined && slot.hash !== undefined
          ? slot.hash === hash
          : slot.hash === hash && Equal.equals(slot.policy, policy)),
    );
    sequence += 1;
    if (found !== undefined) {
      found.touched = sequence;
      return found;
    }
    if (slots.length >= COVERAGE_REVISION_BOUND) {
      let leastRecent = 0;
      for (let index = 1; index < slots.length; index += 1) {
        if ((slots[index]?.touched ?? 0) < (slots[leastRecent]?.touched ?? 0)) leastRecent = index;
      }
      const [dropped] = slots.splice(leastRecent, 1);
      if (dropped !== undefined) {
        shed.add(revisionKey(dropped.identity, dropped.hash));
        if (shed.size > SHED_BOUND) {
          for (const oldest of shed) {
            shed.delete(oldest);
            break;
          }
        }
      }
    }
    shed.delete(revisionKey(identity, hash));
    const nodes = new Map<string, Counts>();
    for (const node of flat) {
      if (nodes.size >= COVERAGE_NODE_BOUND) break;
      nodes.set(node.path, { reached: 0, allowed: 0, denied: 0, requirement: undefined });
    }
    const made: Slot = { identity, hash, policy, nodes, totalNodes: flat.length, decisions: 0, touched: sequence, view: undefined };
    slots.push(made);
    return made;
  };

  return {
    /** Counts one decision; `false` when its tree could not be read. */
    add: (policy: Policy, trace: Trace): boolean => {
      const flat = flatTreeOf(policy, trace);
      if (flat === undefined) return false;
      const slot = slotFor(policy, flat);
      slot.decisions += 1;
      for (const node of flat) {
        const counts = slot.nodes.get(node.path);
        // A node beyond the bound is not tracked, and one with no trace node was never examined.
        if (counts === undefined || node.status === "NeverResolved") continue;
        counts.reached += 1;
        if (node.status === "Allowed") counts.allowed += 1;
        else counts.denied += 1;
        counts.requirement ??= requirementOf(node);
      }
      slot.view = undefined;
      return true;
    },
    clear: (): void => {
      slots.length = 0;
      shed.clear();
    },
    revisions: (): ReadonlyArray<RevisionCoverage> => slots.map(viewOf),
    omittedRevisions: (): number => shed.size,
    occupancy: () => ({ revisions: slots.length, nodes: slots.reduce((top, { nodes }) => Math.max(top, nodes.size), 0) }),
  };
};

/**
 * Builds the store in the caller's scope; closing the scope releases its subscription to the pins.
 *
 * The recorded window and the pins' reading are both kept current, and the source chooses which one the
 * snapshot shows, so switching source reads what the other would have shown at once.
 */
export const makeCoverageStore = Effect.fn("qadi.devtools.makeCoverageStore")(function* (
  deps: CoverageDeps,
): Effect.fn.Return<CoverageAccumulator, never, Scope.Scope> {
  let source: CoverageSource = "Recorded";
  const recorded = makeTally(deps.declared);
  let windowStart: number | undefined;
  let recordedReading: Coverage | undefined;
  // What the reads that have ended lost; the read in flight's ledger is the feed's, read when the reading is made.
  let carried: DropTotal = NOTHING_LOST;

  const recordedCoverage = (): Coverage => {
    if (recordedReading !== undefined) return recordedReading;
    const revisions = recorded.revisions();
    const lost = addTotals(carried, dropTotal(deps.drops.getSnapshot()));
    recordedReading =
      windowStart === undefined && revisions.length === 0
        ? Coverage.NoDecision({ source: "Recorded", lost })
        : Coverage.Counted({
            source: "Recorded",
            windowStart,
            revisions,
            omittedRevisions: recorded.omittedRevisions(),
            lost,
          });
    return recordedReading;
  };

  // Computed from the pins' snapshot and kept for as long as that snapshot is the one shown.
  let pinsCached: { readonly of: PinsSnapshot; readonly reading: Coverage } | undefined;
  const pinsCoverage = (): Coverage => {
    const now = deps.pins.getSnapshot();
    if (pinsCached?.of === now) return pinsCached.reading;
    const tally = makeTally(deps.declared);
    let counted = false;
    for (const { pin, lastPolicy, lastTrace } of now.rows) {
      // An unasserted pin states no expectation, so what it reached is not what a check exercises.
      if (pin.expectation === undefined || lastPolicy === undefined || lastTrace === undefined) continue;
      if (tally.add(lastPolicy, lastTrace)) counted = true;
    }
    const reading: Coverage = counted
      ? Coverage.Counted({
          source: "Pins",
          windowStart: undefined,
          revisions: tally.revisions(),
          omittedRevisions: tally.omittedRevisions(),
          lost: NOTHING_LOST,
        })
      : Coverage.NoDecision({ source: "Pins", lost: NOTHING_LOST });
    pinsCached = { of: now, reading };
    return reading;
  };

  const reading = (): Coverage => (source === "Recorded" ? recordedCoverage() : pinsCoverage());
  const store = makeExternalStore<Coverage>(reading());
  const publish = (): void => store.set(reading());

  const releases = [
    // Under `Recorded` the reading is held, so publishing it again changes nothing.
    deps.pins.subscribe(publish),
    // The read's own ledger moved: the reading is made again, and it is published only when its `lost` is not the one shown.
    deps.drops.subscribe(() => {
      recordedReading = undefined;
      if (source !== "Recorded") return;
      const next = recordedCoverage();
      const shown = store.getSnapshot();
      if (!Equal.equals(next.lost, shown.lost)) store.set(next);
      else recordedReading = shown;
    }),
  ];
  yield* Effect.addFinalizer(() =>
    Effect.sync(() => callAll(releases, "More than one of the coverage store's parent releases threw.")),
  );

  /** A reset is no batch the feed folds, so the bounds are read again here, and both steps run whatever a listener throws. */
  const afterReset = (): void => callAll([publish, deps.moved], "More than one step of the coverage store's reset threw.");

  return {
    subscribe: store.subscribe,
    getSnapshot: store.getSnapshot,
    accept: (records) => {
      // The timeline hands over only the records its fold admitted, so a backlog a reconnecting source sends again adds nothing.
      // shortcut: a record the ring no longer holds (a capacity change emptied it, or newer traffic evicted it) that a source sends
      // again is a new slot to the timeline and counts again; upgrade with a bounded set of counted slots and its `ModelBounds` row
      // when a host is shown to re-read a backlog after its ring has turned.
      let counted = false;
      for (const { record } of records) {
        if (record._tag !== "Decision" || record.outcome._tag !== "Decided") continue;
        if (!recorded.add(record.policy, record.outcome.decision.trace)) continue;
        windowStart ??= record.at;
        counted = true;
      }
      if (!counted) return;
      recordedReading = undefined;
      // The feed reads the bounds again after the fold, so a batch is one publish of them (BEH-QD-700).
      publish();
    },
    carry: (ledger) => {
      carried = addTotals(carried, dropTotal(ledger));
    },
    reset: () => {
      recorded.clear();
      carried = NOTHING_LOST;
      windowStart = undefined;
      recordedReading = undefined;
      afterReset();
    },
    setSource: (next) => {
      if (next === source) return;
      source = next;
      publish();
    },
    occupancy: recorded.occupancy,
  };
});

/**
 * The declared permissions and roles no reached leaf named.
 *
 * A permission is asked when a reached `HasPermission` leaf's requirement carries its key; a role is asked when
 * a reached `HasRole` leaf names it, or when any permission it grants, inheritance included, was asked. A leaf
 * that was reached and denied was still asked. Both lists are in code-unit order.
 */
export const neverAsked = (coverage: Coverage, roles: ReadonlyArray<Role>): NeverAsked => {
  if (roles.length === 0) return NeverAsked.NoDeclaredRoles();
  if (coverage._tag === "NoDecision") return NeverAsked.NoDecision();
  const askedPermissions = new Set<string>();
  const askedRoles = new Set<string>();
  for (const { nodes } of coverage.revisions) {
    for (const { requirement } of nodes.values()) {
      if (requirement?.kind === "Permission") askedPermissions.add(requirement.key);
      else if (requirement?.kind === "Role") askedRoles.add(requirement.key);
    }
  }
  const granted = roles.map((role) => ({ name: role.name, keys: flattenPermissions(role) }));
  const declared = new Set(granted.flatMap(({ keys }) => [...keys]));
  return NeverAsked.Listed({
    permissions: Arr.sort([...declared].filter((key) => !askedPermissions.has(key)), Order.String),
    roles: Arr.sort(
      granted
        .filter(({ name, keys }) => !askedRoles.has(name) && ![...keys].some((key) => askedPermissions.has(key)))
        .map(({ name, keys }) => ({ name, permissions: keys.size })),
      Order.mapInput(Order.String, ({ name }: { readonly name: string }) => name),
    ),
  });
};
