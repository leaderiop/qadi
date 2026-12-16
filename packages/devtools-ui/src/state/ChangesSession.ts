/**
 * What the Changes tab shows, as view state: the diff of the two marked points, the drop stamps it reads, and the
 * words and rules the panel paints (BEH-QD-988, DVEXP-05, ADR-QD-246).
 *
 * The session reads the points, the shown timeline and the drop ledger and holds one `ChangesView`: a card (no
 * point, point A alone, a point that left the log, the same row twice) or a `Diff`. The diff itself is
 * `@qadi/devtools`' `timelineDiff`, and every sentence is `timelineDiffText`'s; nothing here walks a policy or
 * a trace, writes the timeline or a sink, or matches a record the diff left unkeyed (T-124-43, T-124-44). The
 * session imports neither React nor Effect UI.
 *
 * **What the diff says was dropped.** A reading of the ledger is taken when an entry arrives: each entry the live
 * timeline newly holds is stamped with the ledger's total at that moment, whether or not the Log is paused, so the
 * records lost between two points is the later stamp less the earlier (`dropsBetween`). An entry the dock already
 * held when the session started is stamped `AtLeast` the count then, because what was lost before it is not known.
 * Stamps are kept only for entries the live or the shown timeline still holds, so they are bounded by the timeline
 * and not by how long the dock stays open.
 */
import * as Data from "effect/Data";
import * as Effect from "effect/Effect";
import * as Match from "effect/Match";
import {
  DropTotal,
  FAILURE_IS_NOT_A_DENIAL,
  TimelineDiff,
  dockText,
  dropTotal,
  dropsBetween,
  entryKey,
  inspect,
  makeExternalStore,
  timelineDiff,
  timelineDiffText,
  withheldSentence,
} from "@qadi/devtools";
import type {
  ChangedQuestion,
  DiffVerdict,
  DropLedger,
  InspectNode,
  PolicyComparison,
  ReadableStore,
  TabId,
  Timeline,
  TimelineDecision,
  TimelineEntry,
  TimelineStore,
} from "@qadi/devtools";
import { announcements } from "./PointsSession.ts";
import type { PointsSession } from "./PointsSession.ts";
import { treatmentOf } from "./VerdictTreatment.ts";
import type { Treatment } from "./VerdictTreatment.ts";
import { resourceText } from "./Words.ts";

/** A card: what is true, why, and what to do next, in `timelineDiffText`'s shape. */
export interface ChangesCard {
  readonly title: string;
  readonly body: string;
  readonly fix: string;
}

/** The diff a comparison of two points made, with the changed questions it lists. */
export type ShownDiff = Extract<TimelineDiff, { readonly _tag: "Diff" }>;

/** What the tab shows: a card, or a diff. */
export type ChangesView = Data.TaggedEnum<{
  Card: { readonly card: ChangesCard };
  Diff: { readonly diff: ShownDiff };
}>;

/** Constructors, guards and `$match` for {@link ChangesView}. */
export const ChangesView = Data.taggedEnum<ChangesView>();

/** What the panel draws with no point A marked. */
export const NO_COMPARISON: ChangesCard = dockText.changes.noComparison;

/** The word a flipped node carries beside its row, in both trees. */
export const FLIPPED_WORD = dockText.changes.flipped;

const NO_DIFF_CARD = ChangesView.Card({ card: NO_COMPARISON });

/** The question a row names, `{subject} · {action} · {resource}`, or what an outcome record without a decision is. */
const rowWords = (entry: TimelineEntry): string => {
  if (entry._tag === "TimelineOrphan") return dockText.changes.orphanRow;
  const { subjectId, action, resource } = entry.decision;
  return dockText.views.rows.question(subjectId, action ?? dockText.views.rows.noAction, resource === undefined ? dockText.views.rows.none : resourceText(resource));
};

/** The card that says point A is marked and what it is. */
const markedCard = (entry: TimelineEntry): ChangesCard => dockText.changes.marked(rowWords(entry), entry.evaluationId);

const cardOf: (diff: Exclude<TimelineDiff, ShownDiff>) => ChangesCard = Match.type<
  Exclude<TimelineDiff, ShownDiff>
>().pipe(
  Match.tagsExhaustive({
    SamePoint: () => timelineDiffText.samePoint(),
    PointEvicted: ({ point }) => timelineDiffText.pointEvicted(point),
  }),
);

/** What the polite region says of a view: a diff's summary, or a card's title. */
export const announcementOf: (view: ChangesView) => string = ChangesView.$match({
  Card: ({ card }) => card.title,
  Diff: ({ diff }) => timelineDiffText.summary(diff),
});

/** How many questions a shown diff changed, the tab's count: `undefined` with no diff. */
export const changedCount: (view: ChangesView) => number | undefined = ChangesView.$match({
  Card: () => undefined,
  Diff: ({ diff }) => diff.changed.length + diff.omitted,
});

/** One line of what a diff covers, and whether it is the one that states a loss. */
export interface ScopeLine {
  readonly text: string;
  readonly warn: boolean;
}

/**
 * What a diff covers, line by line, the dropped-records line marked for the warn ink.
 *
 * That line is the last one `timelineDiffText.scope` writes, and it is there unless the ledger was exact and
 * lost nothing, so an exact zero is the one reading that leaves nothing to warn about.
 */
export const scopeLines = (diff: ShownDiff): ReadonlyArray<ScopeLine> => {
  const lines = timelineDiffText.scope(diff);
  const lostNothing = diff.dropped._tag === "Exact" && diff.dropped.count === 0;
  return lines.map((text, index) => ({ text, warn: !lostNothing && index === lines.length - 1 }));
};

/** The decision each point holds in a changed question, and the verdict it reads there. */
export interface AtPoints {
  readonly a: { readonly entry: TimelineDecision; readonly verdict: DiffVerdict };
  readonly b: { readonly entry: TimelineDecision; readonly verdict: DiffVerdict };
}

/** A changed question's two sides by point: the diff names them by time, and `earlier` says which mark is the earlier one. */
export const atPoints = (diff: ShownDiff, changed: ChangedQuestion): AtPoints => {
  const earlier = { entry: changed.atEarlier, verdict: changed.before };
  const later = { entry: changed.atLater, verdict: changed.after };
  return diff.earlier === "A" ? { a: earlier, b: later } : { a: later, b: earlier };
};

/** How a diff verdict looks: the three verdicts as the log shows them, and a withheld record as no answer. */
export const diffTreatment = (verdict: DiffVerdict): Treatment =>
  verdict === "Withheld" ? Object.freeze({ label: "WITHHELD", tone: "none" }) : treatmentOf(verdict);

/** What a card says under its question line about the two policies: a line and the path of the node to mark in both trees. */
export interface PolicyNote {
  readonly line: string | undefined;
  readonly flippedPath: string | undefined;
}

/** The flipped line and the node to mark, or the policy-changed line and no node. */
export const policyNote: (comparison: PolicyComparison) => PolicyNote = Match.type<PolicyComparison>().pipe(
  Match.tagsExhaustive({
    SamePolicy: ({ flipped }): PolicyNote => ({
      line: flipped === undefined ? undefined : timelineDiffText.flipped(flipped.label),
      flippedPath: flipped?.path,
    }),
    PolicyChanged: (changed): PolicyNote => ({ line: timelineDiffText.policyChanged(changed), flippedPath: undefined }),
  }),
);

/** What an entry's explanation is: its tree, or the sentence that says why it has none. */
export type Explanation = Data.TaggedEnum<{
  Tree: { readonly node: InspectNode };
  Note: { readonly text: string };
}>;

/** Constructors, guards and `$match` for {@link Explanation}. */
export const Explanation = Data.taggedEnum<Explanation>();

/**
 * The explanation a decision at a point has.
 *
 * A failed evaluation or a withheld record has no tree, and an empty one would read as "no requirements", which
 * reads as "allowed" (INV-QD-006): each says what it is instead.
 */
export const explanationOf = (entry: TimelineDecision): Explanation =>
  Match.value(entry.decision.outcome).pipe(
    Match.tagsExhaustive({
      Decided: ({ decision }) => Explanation.Tree({ node: inspect(entry.decision.policy, decision.trace) }),
      Failed: () => Explanation.Note({ text: FAILURE_IS_NOT_A_DENIAL }),
      Withheld: ({ kept }) => Explanation.Note({ text: withheldSentence(kept) }),
    }),
  );

/** What a compare did: the words for the polite region, and whether it opened the Changes tab. */
export interface CompareResult {
  readonly text: string;
  readonly opened: boolean;
}

/**
 * What the session reads of the dock model: the shown timeline, the drop ledger and the tab it switches.
 *
 * The model satisfies it as it is; naming only these three keeps a test from building a whole model to
 * script a ledger. The timeline's live store is where a stamp is taken, so a row that arrives under a paused Log
 * is stamped when it arrives.
 */
export interface ChangesModel {
  readonly timeline: Pick<TimelineStore, "clear" | "getSnapshot" | "live" | "subscribe">;
  readonly drops: ReadableStore<DropLedger>;
  readonly dock: { readonly setTab: (tab: TabId) => void };
}

/** What a renderer reads and commands. */
export interface ChangesSession {
  readonly view: ReadableStore<ChangesView>;
  /**
   * Sets point B, as `PointsSession.compare` does, and on success switches to the Changes tab and answers what to
   * announce. A refusal answers its sentence and changes nothing, so the key and the button share one rule.
   */
  readonly compare: (key: string) => CompareResult;
  /** Clears both points and answers what to announce. */
  readonly clear: () => string;
  /**
   * Empties the Log's view and the two points with it: a point names a row of the view, so a cleared view leaves
   * none, and the tab reads `No comparison yet.` and not a card that blames the log's bound for a row the reader removed.
   */
  readonly clearView: () => void;
  /** Whether the viewer emptied the Log's view and no record has arrived since, so an empty Log is not one that never held a record. */
  readonly viewCleared: ReadableStore<boolean>;
}

/**
 * Builds the session in the caller's scope; closing the scope removes its subscriptions.
 *
 * `model.timeline` is the shown timeline (paused, the frozen view), so a diff is of what the Log shows.
 */
export const makeChangesSession = Effect.fn("qadi.devtoolsUi.makeChangesSession")(function* (
  model: ChangesModel,
  points: PointsSession,
) {
  // A stamp per record, by identity, never by an entry key: an outcome that merges into its decision keeps the decision's
  // record, so the row keeps the stamp it took, and a record that leaves and comes back is a new arrival. `seen` is the walk
  // that last found the record held, so a record no timeline holds is forgotten without building a key or a set per entry.
  const stamps = new Map<object, { readonly total: DropTotal; seen: number }>();
  let walk = 0;
  let stampedLive: Timeline | undefined;
  let stampedShown: Timeline | undefined;

  const recordOf = (entry: TimelineEntry): object => (entry._tag === "TimelineDecision" ? entry.decision : entry.obligations);

  // Marks every record of `timeline` held in this walk, stamping one not seen before with `stamp`; answers how many it marked.
  const mark = (timeline: Timeline, stamp: DropTotal): number => {
    let marked = 0;
    for (const entry of timeline.entries) {
      const record = recordOf(entry);
      const held = stamps.get(record);
      if (held === undefined) stamps.set(record, { total: stamp, seen: walk });
      else if (held.seen !== walk) held.seen = walk;
      else continue;
      marked += 1;
    }
    return marked;
  };

  // Stamps the entries of the live timeline not yet stamped with the ledger's total now, and keeps a stamp for the
  // entries the live or the shown timeline holds: a row the paused Log still shows keeps its stamp. Each timeline is walked
  // once per snapshot, so the shown timeline's publish after the live one's adds no walk.
  const stampAll = (held: boolean): void => {
    const live = model.timeline.live.getSnapshot();
    const shown = model.timeline.getSnapshot();
    if (live === stampedLive && shown === stampedShown) return;
    stampedLive = live;
    stampedShown = shown;
    const total = dropTotal(model.drops.getSnapshot());
    // Held before the session started: what was lost before it is not known, so the stamp is a lower bound.
    const stamp = held ? DropTotal.AtLeast({ count: total.count }) : total;
    walk += 1;
    const marked = mark(live, stamp) + (shown === live ? 0 : mark(shown, stamp));
    // Map order is arrival order, so the records the bound evicted are found first.
    let excess = stamps.size - marked;
    for (const [record, { seen }] of stamps) {
      if (excess === 0) break;
      if (seen === walk) continue;
      stamps.delete(record);
      excess -= 1;
    }
  };
  stampAll(true);

  const stampOf = (timeline: Timeline, key: string): DropTotal => {
    const entry = timeline.entries.find((candidate) => entryKey(candidate) === key);
    return (entry === undefined ? undefined : stamps.get(recordOf(entry))?.total) ?? DropTotal.AtLeast({ count: 0 });
  };

  const diffOf = (timeline: Timeline, a: string, b: string): TimelineDiff => {
    const first = timelineDiff(timeline, a, b, DropTotal.Exact({ count: 0 }));
    if (first._tag !== "Diff") return first;
    // The diff says which mark is earlier; the loss between them is read from those two stamps.
    const [earlier, later] = first.earlier === "A" ? [a, b] : [b, a];
    return TimelineDiff.Diff({ ...first, dropped: dropsBetween(stampOf(timeline, earlier), stampOf(timeline, later)) });
  };

  const viewOf = (): ChangesView => {
    const { a, b } = points.points.getSnapshot();
    if (a === undefined) return NO_DIFF_CARD;
    const timeline = model.timeline.getSnapshot();
    if (b === undefined) {
      const entry = timeline.entries.find((candidate) => entryKey(candidate) === a);
      return ChangesView.Card({
        card: entry === undefined ? timelineDiffText.pointEvicted("A") : markedCard(entry),
      });
    }
    const diff = diffOf(timeline, a, b);
    return diff._tag === "Diff" ? ChangesView.Diff({ diff }) : ChangesView.Card({ card: cardOf(diff) });
  };

  const store = makeExternalStore<ChangesView>(viewOf());
  const cleared = makeExternalStore(false);
  const refresh = (): void => store.set(viewOf());
  const releases = [
    // An arrival is stamped as it happens, shown or not; the shown timeline moving is what the diff is redrawn for.
    model.timeline.live.subscribe(() => stampAll(false)),
    model.timeline.subscribe(() => {
      stampAll(false);
      refresh();
      if (model.timeline.getSnapshot().entries.length > 0) cleared.set(false);
    }),
    points.points.subscribe(refresh),
  ];
  yield* Effect.addFinalizer(() => Effect.sync(() => releases.forEach((release) => release())));

  const session: ChangesSession = {
    view: { subscribe: store.subscribe, getSnapshot: store.getSnapshot },
    compare: (key) => {
      const refusal = points.compare(key);
      if (refusal !== undefined) return { text: refusal, opened: false };
      model.dock.setTab("changes");
      return { text: announcementOf(store.getSnapshot()), opened: true };
    },
    clear: () => {
      points.clear();
      return announcements.cleared;
    },
    clearView: () => {
      // The points first, so no refresh reads a point whose row is gone.
      points.clear();
      model.timeline.clear();
      cleared.set(true);
    },
    viewCleared: { subscribe: cleared.subscribe, getSnapshot: cleared.getSnapshot },
  };
  return session;
});
