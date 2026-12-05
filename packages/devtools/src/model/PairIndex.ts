/**
 * The pairing of a timeline, kept as an index the timeline store updates in the step that
 * changes the timeline (DVMOD-01).
 *
 * `pairedEntries` once scanned the whole timeline per entry, and the dock re-ran it on every
 * publish, so the dock slowed as the timeline filled. The index is keyed by evaluation id and
 * holds each family in timeline order with its `disagrees`, so adding or removing an entry
 * recomputes only that entry's family, and the rows of a whole timeline are one lookup per
 * entry.
 *
 * **An immutable value and pure functions**, so the store swaps it by reference in the same
 * step as the entries it describes: a publish between the two would show a pair whose partner
 * is gone. The map is a persistent `HashMap`, so a change costs the changed family and not the
 * size of the timeline.
 *
 * Package-private (ADR-QD-099, ADR-QD-241): the store and the pairing rule are its only
 * callers, and no barrel names it.
 */
import * as HashMap from "effect/HashMap";
import * as Option from "effect/Option";
import { entryKey, isAfter, type Timeline, type TimelineEntry } from "./Timeline.ts";
import { verdictOf } from "./Verdict.ts";

/**
 * `Alone` is the common case and gets no badge at all — not an "unpaired" one.
 * A column full of "unpaired" says nothing and costs a glance per row.
 */
export type PairRole = "Alone" | "Origin" | "Continuation";

/**
 * A plain interface, not a `Data.TaggedClass`: this is one shape rather than a
 * member of a union, so a `_tag` on it would be a field nothing reads. The
 * mutation gate is what noticed — the tag's own literal was the one mutant in
 * this package with no test covering it at all.
 */
export interface PairedEntry {
  readonly entry: TimelineEntry;
  readonly role: PairRole;
  /** The other rows for this evaluation, in timeline order. Empty when `Alone`. */
  readonly partners: ReadonlyArray<TimelineEntry>;
  /**
   * The partners do not agree on the verdict.
   *
   * The single most interesting thing this tool can show: a server `Allow` that
   * no longer holds client-side is a hydration mismatch, and the reviewer wants
   * it to be impossible to miss. An `Error` disagrees with a verdict — one row
   * decided something and the other never got to — but not with another
   * `Error`, since both say the same thing happened.
   */
  readonly disagrees: boolean;
}

/** One evaluation's rows in timeline order, and whether their verdicts differ. */
interface Family {
  readonly entries: ReadonlyArray<TimelineEntry>;
  readonly disagrees: boolean;
}

export interface PairIndex {
  readonly families: HashMap.HashMap<string, Family>;
}

export const emptyPairIndex: PairIndex = { families: HashMap.empty() };

/**
 * A family of rows, with the one fact the rows share.
 *
 * Compared across the whole family rather than pairwise: three replicas where one disagrees
 * is a disagreement on every row, not on two of them. An `Error` disagrees with a verdict but
 * not with another `Error`, since both say the same thing happened.
 */
const familyOf = (entries: ReadonlyArray<TimelineEntry>): Family => ({
  entries,
  disagrees: new Set(entries.map(verdictOf)).size > 1,
});

const familyIn = (index: PairIndex, evaluationId: string): ReadonlyArray<TimelineEntry> =>
  Option.match(HashMap.get(index.families, evaluationId), {
    onNone: () => [],
    onSome: (family) => family.entries,
  });

/** Sets one family, or removes it when no row is left. */
const withFamily = (
  index: PairIndex,
  evaluationId: string,
  entries: ReadonlyArray<TimelineEntry>,
): PairIndex => ({
  families:
    entries.length === 0
      ? HashMap.remove(index.families, evaluationId)
      : HashMap.set(index.families, evaluationId, familyOf(entries)),
});

/**
 * The index of rows already in timeline order: one grouping pass.
 *
 * The one place a whole timeline is grouped, so `pairedEntries` and the store's own start
 * read the same rule.
 */
export const pairIndexOf = (entries: ReadonlyArray<TimelineEntry>): PairIndex => {
  const groups = new Map<string, Array<TimelineEntry>>();
  for (const entry of entries) {
    const group = groups.get(entry.evaluationId);
    if (group === undefined) groups.set(entry.evaluationId, [entry]);
    else group.push(entry);
  }
  return {
    families: HashMap.fromIterable(
      Array.from(groups, ([evaluationId, group]) => [evaluationId, familyOf(group)] as const),
    ),
  };
};

/**
 * Places each entry in its family where the timeline placed it in the whole: before the first
 * row that must come after it, so a tie lands after its equals.
 *
 * The timeline is sorted, so "must come after" is monotone along it and the position in a
 * family is the position in the whole, projected.
 */
export const addEntries = (index: PairIndex, entries: ReadonlyArray<TimelineEntry>): PairIndex =>
  entries.reduce((self, entry) => {
    const family = familyIn(self, entry.evaluationId);
    const at = family.findIndex((existing) => isAfter(existing, entry));
    return withFamily(
      self,
      entry.evaluationId,
      at === -1 ? [...family, entry] : [...family.slice(0, at), entry, ...family.slice(at)],
    );
  }, index);

/** Takes each entry out of its family, by identity. The next row of a family whose first left becomes its first. */
export const removeEntries = (index: PairIndex, entries: ReadonlyArray<TimelineEntry>): PairIndex =>
  entries.reduce((self, entry) => {
    const family = familyIn(self, entry.evaluationId);
    return family.includes(entry)
      ? withFamily(
          self,
          entry.evaluationId,
          family.filter((existing) => existing !== entry),
        )
      : self;
  }, index);

/**
 * Swaps each old entry for its new one **in place**.
 *
 * An obligation outcome merged into its decision keeps the decision's position in the
 * timeline, so a remove and an add would move it behind a row it ties with.
 */
export const replaceEntries = (
  index: PairIndex,
  pairs: ReadonlyArray<readonly [TimelineEntry, TimelineEntry]>,
): PairIndex =>
  pairs.reduce((self, [old, next]) => {
    const family = familyIn(self, old.evaluationId);
    return family.includes(old)
      ? withFamily(
          self,
          old.evaluationId,
          family.map((existing) => (existing === old ? next : existing)),
        )
      : self;
  }, index);

/**
 * The index of `next`, from the index of `prev`: the entries that left, the ones that came
 * and the ones replaced, found by identity, each touching only its family.
 *
 * What the timeline's own fold did is read off the two timelines rather than reported by it,
 * so a fold that gains a way to add, evict or merge needs no change here.
 */
export const reindex = (index: PairIndex, prev: Timeline, next: Timeline): PairIndex => {
  const before = new Set(prev.entries);
  const after = new Set(next.entries);
  const removed = prev.entries.filter((entry) => !after.has(entry));
  const added = next.entries.filter((entry) => !before.has(entry));
  const addedByKey = new Map(added.map((entry) => [entryKey(entry), entry] as const));
  const replaced: Array<readonly [TimelineEntry, TimelineEntry]> = [];
  const gone: Array<TimelineEntry> = [];
  for (const entry of removed) {
    const successor = addedByKey.get(entryKey(entry));
    if (successor === undefined) gone.push(entry);
    else replaced.push([entry, successor]);
  }
  const successors = new Set(replaced.map(([, successor]) => successor));
  return addEntries(
    removeEntries(replaceEntries(index, replaced), gone),
    added.filter((entry) => !successors.has(entry)),
  );
};

/**
 * What a row says of its family: the first row of a family started the story and the rest
 * continue it, and a family of one is `Alone`.
 *
 * The one rule for a row, so the incremental path and `pairedEntries` cannot disagree.
 *
 * A family is in timeline order, so "first" is "earliest" — and where two rows genuinely
 * share an instant, whichever reached the reader first. That tie is arbitrary and it is
 * *supposed* to be: two processes claiming the same millisecond have no fact between them
 * that could decide it, and picking one deterministically beats rendering the pair
 * differently on every reload.
 */
const rowOf = (entry: TimelineEntry, family: Family): PairedEntry => ({
  entry,
  role: family.entries.length < 2 ? "Alone" : family.entries[0] === entry ? "Origin" : "Continuation",
  partners: family.entries.filter((other) => other !== entry),
  disagrees: family.disagrees,
});

/** The rows of one family, in timeline order. Costs the family, not the timeline. */
export const familyRows = (index: PairIndex, evaluationId: string): ReadonlyArray<PairedEntry> =>
  Option.match(HashMap.get(index.families, evaluationId), {
    onNone: () => [],
    onSome: (family) => family.entries.map((entry) => rowOf(entry, family)),
  });

/**
 * Every entry of the timeline, told what else shares its evaluation, in timeline order.
 *
 * An entry the index does not hold reads as alone, never as a pair with rows it cannot show.
 */
export const pairedRows = (index: PairIndex, timeline: Timeline): ReadonlyArray<PairedEntry> =>
  timeline.entries.map((entry) =>
    rowOf(
      entry,
      Option.getOrElse(HashMap.get(index.families, entry.evaluationId), () => familyOf([entry])),
    ),
  );
