/**
 * Which policies exist, and how each of them has been deciding.
 *
 * **Observed rather than registered**, and that is the whole design. Every
 * `DecisionRecord` already carries the `Policy` it evaluated
 * ([BEH-QD-183](../../../../spec/behaviors/24-decision-sink.md)), so the set of
 * policies an application actually uses is derivable from the timeline with no
 * new API, no registration call sites, and no service that exists only for a
 * debug view. The alternative — a `PolicyRegistry` on the `PermissionRegistry`
 * precedent — buys only the policies nobody has evaluated yet, and an optional
 * `Catalogue` supplies those at a fraction of the cost.
 *
 * The honest limit is stated rather than hidden: a rail built from observation
 * shows what has run. A policy that has never been evaluated appears only if the
 * application names it, and is marked as never evaluated when it does.
 */
import * as Equal from "effect/Equal";
import * as MutableHashMap from "effect/MutableHashMap";
import * as MutableHashSet from "effect/MutableHashSet";
import * as Option from "effect/Option";
import type { Policy, Role } from "@qadi/core";
import { inspect } from "./Inspect.ts";
import type { Timeline, TimelineEntry } from "./Timeline.ts";
import { verdictOf, type Verdict } from "./Verdict.ts";

/** Policies and roles an application names, whether or not they have run. */
export interface Catalogue {
  readonly policies?: Readonly<Record<string, Policy>>;
  readonly roles?: ReadonlyArray<Role>;
}

export interface PolicySighting {
  readonly policy: Policy;
  readonly label: string;
  /** Decisions made against this policy. Zero for a declared, never-evaluated one. */
  readonly count: number;
  readonly allows: number;
  readonly denies: number;
  readonly errors: number;
  /** When it last decided. Absent when it never has. */
  readonly lastAt: number | undefined;
  /**
   * When it first decided among the records the timeline holds. Absent when it never has.
   *
   * What orders two revisions of one name: a revision is earlier when it was seen earlier, never when it last
   * decided, so two revisions deciding alternately keep their order (ADR-QD-247, BEH-QD-1009).
   */
  readonly firstAt: number | undefined;
}

/**
 * A short name for a policy, for a list.
 *
 * Derived from `inspect` rather than from a second walk of the policy tree: the
 * root node of that tree already carries the phrasing for every variant —
 * `Labeled` yields the author's own name, a leaf yields its requirement — and
 * writing the same dispatch again here is the shape of duplication this codebase
 * treats as a defect ([INV-QD-018](../../../../spec/invariants.md)).
 *
 * **A label is a display string, never an identity.** Two different policies can
 * derive the same one, and they stay two entries.
 */
export const policyLabel = (policy: Policy): string => {
  const node = inspect(policy, undefined);
  // Arity only where it disambiguates: `all of (2)` says something, while
  // `not (1)` and `canPublish (1)` say nothing and cost a reader a glance.
  //
  // Nothing else is appended — an earlier version put the duty id on an
  // `obliged` label and needed a guard for a `detail` that is always present,
  // which the mutation gate reported as dead. The tree already names the duty,
  // and a caller who wants a distinct name in the rail has `labeled`.
  const branching = node.kind === "All" || node.kind === "Any" || node.kind === "Table";
  return branching ? `${node.label} (${node.children.length})` : node.label;
};

/**
 * Whether two sightings are the same policy.
 *
 * The one equality every screen holding a chosen policy compares with: by value
 * (`Equal.equals`), never by label or position. Counts and labels differ between
 * two sightings of one policy as the log grows, and neither is an identity.
 */
export const sameSighting = (a: PolicySighting, b: PolicySighting): boolean =>
  Equal.equals(a.policy, b.policy);

/**
 * The name the catalogue declares for an equal policy, and nothing else.
 *
 * The declared half of {@link policyNameOf}. A pin takes only this half: a pin's name is resolved back through
 * {@link policyNamed}, which reads declared policies alone, so a `Labeled` root's label is a name no pin can
 * follow and is never offered as one.
 */
export const declaredNameOf = (
  declared: Readonly<Record<string, Policy>> | undefined,
  policy: Policy,
): string | undefined => Object.entries(declared ?? {}).find(([, one]) => Equal.equals(one, policy))?.[0];

/**
 * The name a policy has: the catalogue's declared name for an equal policy, else a `labeled` root's label.
 *
 * The one reading of "this policy has a name", shared by the policy diff (two revisions of one name) and, through
 * its declared half {@link declaredNameOf}, by the pins (a named pin follows its name's newest revision), so the
 * two cannot disagree about a declared name (ADR-QD-247).
 */
export const policyNameOf = (
  declared: Readonly<Record<string, Policy>> | undefined,
  policy: Policy,
): string | undefined => declaredNameOf(declared, policy) ?? (policy._tag === "Labeled" ? policy.label : undefined);

/**
 * The policy the catalogue declares under `name`: the inverse of {@link policyNameOf}'s declared half.
 *
 * The one resolution a named pin takes (its badge, its export and its replay), so the three cannot disagree
 * about what a name means (ADR-QD-247). An own-property lookup, so a name such as `toString` is never an
 * inherited member.
 */
export const policyNamed = (
  declared: Readonly<Record<string, Policy>> | undefined,
  name: string,
): Policy | undefined => (declared !== undefined && Object.hasOwn(declared, name) ? declared[name] : undefined);

/**
 * The sighting to hold for a chosen policy.
 *
 * The listed element when the rail has one (the list's own object, so its tally
 * is current), else a policy the rail does not list, held as chosen: a zero
 * tally under its derived label. Choosing by value means a policy that has left
 * the rail is still a legitimate choice.
 */
export const sightingFor = (
  sightings: ReadonlyArray<PolicySighting>,
  policy: Policy,
): PolicySighting =>
  sightings.find((one) => Equal.equals(one.policy, policy)) ?? {
    policy,
    label: policyLabel(policy),
    count: 0,
    allows: 0,
    denies: 0,
    errors: 0,
    lastAt: undefined,
    firstAt: undefined,
  };

/**
 * Each policy {@link policiesSeen} has matched, to the policy that stands for its shape: the first equal one a walk met.
 *
 * Keyed weakly, so it keeps nothing a timeline has let go, and a stand-in lives as long as a policy that maps to it. It
 * only remembers a comparison already made: what a walk answers is what a walk with an empty map answers.
 */
const standIns = new WeakMap<Policy, Policy>();

/**
 * Every policy the timeline has seen, most recently decided first.
 *
 * Grouped by `Equal.equals`, which is **structural** for plain objects in
 * Effect v4 — the same property `Atom.family` relies on to share one atom
 * between two independently constructed but equal policies, and one that
 * `packages/react/test/v4-reactivity-smoke.test.ts` pins precisely because a
 * change either way would be silent and serious. Two components building the
 * same policy inline therefore contribute to one row, which is what a reader
 * expects and what the evaluator already does.
 *
 * `MutableHashMap` rather than a linear scan with `Equal.equals`: the scan is
 * what `pairedEntries` does and is fine there, where the comparison is two
 * strings. Here it is a deep walk of a policy tree per pair, and a bounded
 * timeline of 500 rows against fifty distinct policies would do twenty-five
 * thousand of them per render.
 *
 * And each policy is matched **once**, not once per walk. The rail is
 * recomputed over every held record whenever the log moves, and a walk that
 * matched every record's policy afresh compared each held policy with the walk's
 * own first key, which is the newest record's and so new on every frame. That was
 * a deep comparison per held record per frame, and Effect's equality cache kept
 * every pair it compared for as long as both policies lived: on a 10,000-record
 * log at 500 records/s, most of the dock's frame and about 27 MB the large-feed
 * benchmark found still held after the run (ADR-QD-251). A matched policy's
 * stand-in is kept in {@link standIns}, so the walk after it compares nothing for
 * it, and a new policy is matched against the stand-ins of the records before it,
 * which the walk before used too.
 */
export const policiesSeen = (self: Timeline): ReadonlyArray<PolicySighting> => {
  // Oldest first: a new record is matched against the keys of the records before it, never against itself.
  const shapes = MutableHashMap.empty<Policy, Policy>();
  const keys = new Map<Policy, Policy>();
  const keyOf = (policy: Policy): Policy => {
    const known = standIns.get(policy);
    const standIn = known ?? policy;
    const kept = keys.get(standIn);
    const key = kept ?? Option.getOrUndefined(MutableHashMap.get(shapes, standIn)) ?? standIn;
    if (kept === undefined) {
      if (key === standIn) MutableHashMap.set(shapes, standIn, standIn);
      keys.set(standIn, key);
    }
    if (known !== key) standIns.set(policy, key);
    return key;
  };
  // An orphan is an obligation outcome; it carries no policy, so there is
  // nothing here to attribute.
  const decisions = self.entries.flatMap((entry) =>
    entry._tag === "TimelineDecision" ? [{ entry, key: keyOf(entry.decision.policy) }] : [],
  );

  // Walked **newest first**, so the map's insertion order is already
  // most-recently-decided first and there is no comparator here at all.
  //
  // That is not a micro-optimisation, it is the avoidance of a second ordering
  // rule: the timeline is already totally ordered, `at` and all
  // ([INV-QD-039](../../../../spec/invariants.md)), so borrowing its order
  // means this screen cannot disagree with the log about which decision came
  // last. A comparator here would also have had to re-solve `NaN`, which the
  // timeline already solved once. Every key is one object per shape by now, so
  // the grouping is by identity.
  const grouped = new Map<Policy, Mutable>();
  for (const { entry, key } of decisions.reverse()) {
    const tally = grouped.get(key) ?? fresh(key, entry);
    grouped.set(key, tally);
    record(tally, entry);
  }

  return [...grouped.values()].map(seal);
};

/**
 * The observed policies, plus any the application named that have not run.
 *
 * A declared policy that *has* run is not duplicated — it is matched
 * structurally, exactly as two observed occurrences are — but it does take the
 * declared name, since a name someone chose beats a structural summary. Two
 * structurally equal *declared* policies are one entry too
 * ([BEH-QD-211](../../../../spec/behaviors/28-devtools-screens.md)), under the
 * first declared name — whether or not either has run.
 */
export const catalogueOf = (
  self: Timeline,
  declared?: Catalogue,
): ReadonlyArray<PolicySighting> => {
  const seen = policiesSeen(self);
  const named = Object.entries(declared?.policies ?? {});

  const relabelled = seen.map((sighting) => {
    const match = named.find(([, policy]) => Equal.equals(policy, sighting.policy));
    return match === undefined ? sighting : { ...sighting, label: match[0] };
  });

  // Declared duplicates collapse like observed ones: the first declared name
  // wins, here exactly as `relabelled` lets it win for a policy that ran.
  const claimed = MutableHashSet.empty<Policy>();
  for (const sighting of seen) MutableHashSet.add(claimed, sighting.policy);
  const unseen: Array<PolicySighting> = [];
  for (const [label, policy] of named) {
    if (MutableHashSet.has(claimed, policy)) continue;
    MutableHashSet.add(claimed, policy);
    unseen.push({
      policy,
      label,
      count: 0,
      allows: 0,
      denies: 0,
      errors: 0,
      lastAt: undefined,
      firstAt: undefined,
    });
  }

  // Declared-but-unrun after the observed ones: a reader opening this screen is
  // looking at what their application is doing, not at what it could do.
  return [...relabelled, ...unseen];
};

/**
 * A tally under construction.
 *
 * `lastAt` is a plain number here where `PolicySighting` allows it to be
 * absent, and the difference is the point: a tally exists only because an entry
 * created it, so it always has a time — while a *declared* sighting has never
 * decided and genuinely has none.
 *
 * Counts are a record keyed by verdict rather than three fields behind three
 * `if`s. An orphan never reaches here, so the `Unknown` bucket stays empty —
 * but writing that as `else { errors += 1 }` would have been a branch no test
 * could distinguish from the truth, which is exactly what the mutation gate
 * reported.
 */
interface Mutable {
  readonly policy: Policy;
  readonly label: string;
  readonly byVerdict: Record<Verdict, number>;
  count: number;
  readonly lastAt: number;
  /** Set by every record, and the walk is newest-first, so the last write is the earliest decision. */
  firstAt: number;
}

const fresh = (policy: Policy, entry: TimelineEntry): Mutable => ({
  policy,
  // Once per distinct policy rather than once per record: the label walks the
  // policy tree, and a busy timeline holds five hundred rows.
  label: policyLabel(policy),
  byVerdict: { Allow: 0, Deny: 0, Error: 0, Unknown: 0 },
  count: 0,
  // The walk is newest-first, so the entry that creates the tally is the latest
  // one — and nothing after it may overwrite this.
  lastAt: entry.at,
  firstAt: entry.at,
});

const record = (tally: Mutable, entry: TimelineEntry): void => {
  tally.count += 1;
  tally.firstAt = entry.at;
  tally.byVerdict[verdictOf(entry)] += 1;
};

const seal = (tally: Mutable): PolicySighting => ({
  policy: tally.policy,
  label: tally.label,
  count: tally.count,
  allows: tally.byVerdict.Allow,
  denies: tally.byVerdict.Deny,
  errors: tally.byVerdict.Error,
  lastAt: tally.lastAt,
  firstAt: tally.firstAt,
});
