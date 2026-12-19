import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as Scope from "effect/Scope";
import { describe, expect, it } from "vitest";
import { Decided, GapCount, MissingResource, Withheld, anyOf, hasRole } from "@qadi/core";
import type { StoredRecord } from "@qadi/core";
import {
  DropTotal,
  FAILURE_IS_NOT_A_DENIAL,
  TimelineDiff,
  emptyTimeline,
  entryKey,
  flattenTree,
  ingestAll,
  makeExternalStore,
  timelineDiffText,
  withheldSentence,
} from "@qadi/devtools";
import type { DropLedger, TabId, Timeline } from "@qadi/devtools";
import {
  ChangesView,
  Explanation,
  NO_COMPARISON,
  announcementOf,
  atPoints,
  changedCount,
  diffTreatment,
  explanationOf,
  makeChangesSession,
  policyNote,
  scopeLines,
} from "../../src/state/ChangesSession.ts";
import type { ShownDiff } from "../../src/state/ChangesSession.ts";
import { announcements, makePointsSession } from "../../src/state/PointsSession.ts";
import type { Points } from "../../src/state/PointsSession.ts";
import { evaluatedRecord } from "../support/denials.ts";
import { allow, decisionRecord, deny, failedRecord } from "../support/records.ts";
import { orphan } from "../support/timelines.ts";

const denied = (id: string, at: number, extras: Parameters<typeof decisionRecord>[0] = {}): StoredRecord =>
  decisionRecord({ evaluationId: id, at, outcome: new Decided({ decision: deny({ evaluationId: id }) }), ...extras });
const allowed = (id: string, at: number, extras: Parameters<typeof decisionRecord>[0] = {}): StoredRecord =>
  decisionRecord({ evaluationId: id, at, outcome: new Decided({ decision: allow({ evaluationId: id }) }), ...extras });

const timelineOf = (records: ReadonlyArray<StoredRecord>, capacity = 1000): Timeline =>
  ingestAll(emptyTimeline({ capacity }), records);

/** A ledger that lost `clientRing` records in the client ring and nothing elsewhere, every stage exact. */
const ledgerOf = (clientRing: number): DropLedger => ({
  serverQueue: GapCount.Exact({ count: 0 }),
  disconnectGap: GapCount.Exact({ count: 0 }),
  clientRing: GapCount.Exact({ count: clientRing }),
  backgrounded: GapCount.Exact({ count: 0 }),
});

/**
 * The timeline store's shape over two stores: `set` moves the shown and the live timeline together, as an
 * accept does while the Log is not paused, and `setLive` moves only the live one, as an accept does under a pause.
 */
const timelineStore = (start: Timeline) => {
  const shown = makeExternalStore<Timeline>(start);
  const live = makeExternalStore<Timeline>(start);
  return {
    subscribe: shown.subscribe,
    getSnapshot: shown.getSnapshot,
    live: { subscribe: live.subscribe, getSnapshot: live.getSnapshot },
    set: (next: Timeline) => {
      live.set(next);
      shown.set(next);
    },
    setLive: live.set,
    clear: () => {
      const empty = emptyTimeline({ capacity: live.getSnapshot().capacity });
      live.set(empty);
      shown.set(empty);
    },
    showLive: () => shown.set(live.getSnapshot()),
  };
};

/**
 * A session over a scripted model: the shown timeline and the ledger are stores the test sets, `tabs` records each
 * switch, and `points` is the real points session unless the test hands it a store of its own.
 */
const open = (start: Timeline = timelineOf([])) => {
  const timeline = timelineStore(start);
  const drops = makeExternalStore<DropLedger>(ledgerOf(0));
  const tabs: Array<TabId> = [];
  const scope = Scope.makeUnsafe();
  const points = Effect.runSync(makePointsSession().pipe(Scope.provide(scope)));
  const model = { timeline, drops, dock: { setTab: (tab: TabId) => void tabs.push(tab) } };
  const changes = Effect.runSync(makeChangesSession(model, points).pipe(Scope.provide(scope)));
  return { timeline, drops, tabs, points, changes, close: () => Effect.runSync(Scope.close(scope, Exit.void)) };
};

const keyOf = (timeline: Timeline, id: string): string => {
  const entry = timeline.entries.find((candidate) => candidate.evaluationId === id);
  if (entry === undefined) throw new Error(`no entry ${id}`);
  return entryKey(entry);
};

const cardTitle = (view: ChangesView): string | undefined => ChangesView.$match(view, { Card: ({ card }) => card.title, Diff: () => undefined });
const diffOf = (view: ChangesView): ShownDiff => {
  if (view._tag !== "Diff") throw new Error(`not a diff: ${cardTitle(view) ?? ""}`);
  return view.diff;
};

describe("the Changes view's cards (BEH-QD-988)", () => {
  it("reads `No comparison yet.` with no point, and then `Point A is marked.` naming the row with A alone", () => {
    const { changes, points, timeline } = open(timelineOf([denied("ev-a", 1, { action: "read", resource: { id: "doc-1" } })]));
    expect(changes.view.getSnapshot()).toEqual(ChangesView.Card({ card: NO_COMPARISON }));

    points.mark(keyOf(timeline.getSnapshot(), "ev-a"));

    const view = changes.view.getSnapshot();
    expect(cardTitle(view)).toBe("Point A is marked.");
    expect(view._tag === "Card" ? view.card.body : "").toBe("Point A is alice · read · doc-1, evaluation ev-a.");
    expect(view._tag === "Card" ? view.card.fix : "").toBe("Fix: select a later row in the Log and press c, or choose Compare with A.");
  });

  it("names an obligation outcome with no decision as what it is when it is point A", () => {
    const orphanOnly = timelineOf([orphan("ev-x", 1)]);
    const { changes, points } = open(orphanOnly);
    points.mark(keyOf(orphanOnly, "ev-x"));
    const view = changes.view.getSnapshot();
    expect(cardTitle(view)).toBe("Point A is marked.");
    expect(view._tag === "Card" ? view.card.body : "").toBe("Point A is an obligation outcome with no decision, evaluation ev-x.");
  });

  it("reads PointEvicted for point A once the timeline no longer holds it, with A alone and with both points", () => {
    const first = timelineOf([denied("ev-a", 1), allowed("ev-b", 2)], 2);
    const { changes, points, timeline } = open(first);
    const a = keyOf(first, "ev-a");
    points.mark(a);
    points.compare(keyOf(first, "ev-b"));
    expect(diffOf(changes.view.getSnapshot()).changed.length).toBe(1);

    timeline.set(ingestAll(first, [allowed("ev-c", 3)]));
    expect(cardTitle(changes.view.getSnapshot())).toBe("Point A has scrolled out of the log.");

    points.clear();
    points.mark(a);
    expect(cardTitle(changes.view.getSnapshot())).toBe("Point A has scrolled out of the log.");
  });

  it("reads PointEvicted for point B when only B has left the timeline", () => {
    const first = timelineOf([denied("ev-a", 1), allowed("ev-b", 2)], 2);
    const { changes, points, timeline } = open(first);
    // B is the older row, so the ring evicts it first.
    points.mark(keyOf(first, "ev-b"));
    points.compare(keyOf(first, "ev-a"));

    timeline.set(ingestAll(first, [allowed("ev-c", 3)]));

    expect(cardTitle(changes.view.getSnapshot())).toBe("Point B has scrolled out of the log.");
  });

  it("clears both points with the view, so the tab reads no comparison and not a log-bound card", () => {
    const first = timelineOf([denied("ev-a", 1), allowed("ev-b", 2)]);
    const { changes, points, timeline } = open(first);
    points.mark(keyOf(first, "ev-a"));
    points.compare(keyOf(first, "ev-b"));
    expect(diffOf(changes.view.getSnapshot()).changed.length).toBe(1);

    changes.clearView();

    expect(timeline.getSnapshot().entries).toEqual([]);
    expect(points.points.getSnapshot()).toEqual({ a: undefined, b: undefined });
    expect(changes.view.getSnapshot()).toEqual(ChangesView.Card({ card: NO_COMPARISON }));
  });

  it("says the view was cleared from `Clear view` until a record arrives, and a record ends it", () => {
    const first = timelineOf([denied("ev-a", 1)]);
    const { changes, timeline } = open(first);
    expect(changes.viewCleared.getSnapshot()).toBe(false);

    changes.clearView();
    expect(changes.viewCleared.getSnapshot()).toBe(true);

    timeline.set(ingestAll(emptyTimeline({ capacity: first.capacity }), [allowed("ev-b", 2)]));
    expect(changes.viewCleared.getSnapshot()).toBe(false);
  });

  it("reads SamePoint when both points are one row, which the session never makes but a store can hold", () => {
    const base = timelineOf([denied("ev-a", 1)]);
    const timeline = timelineStore(base);
    const pointStore = makeExternalStore<Points>({ a: keyOf(base, "ev-a"), b: keyOf(base, "ev-a") });
    const scope = Scope.makeUnsafe();
    const session = Effect.runSync(
      makeChangesSession(
        { timeline, drops: makeExternalStore(ledgerOf(0)), dock: { setTab: () => undefined } },
        {
          points: { subscribe: pointStore.subscribe, getSnapshot: pointStore.getSnapshot },
          mark: () => "",
          compare: () => undefined,
          clear: () => undefined,
        },
      ).pipe(Scope.provide(scope)),
    );

    expect(cardTitle(session.view.getSnapshot())).toBe("Both points are the same row.");
    expect(announcementOf(session.view.getSnapshot())).toBe("Both points are the same row.");
    expect(changedCount(session.view.getSnapshot())).toBeUndefined();
  });
});

describe("the diff the session holds (BEH-QD-988, DVEXP-05)", () => {
  it("lists the question whose verdict changed and announces its summary when B is compared", () => {
    const { changes, points, tabs, timeline } = open(timelineOf([denied("ev-a", 1), allowed("ev-b", 2)]));
    points.mark(keyOf(timeline.getSnapshot(), "ev-a"));

    const result = changes.compare(keyOf(timeline.getSnapshot(), "ev-b"));

    expect(result).toEqual({ text: "1 question changed between A and B.", opened: true });
    expect(tabs).toEqual(["changes"]);
    const diff = diffOf(changes.view.getSnapshot());
    expect(diff.changed.map((changed) => [changed.before, changed.after, changed.kind])).toEqual([["Deny", "Allow", "verdict"]]);
    expect(changedCount(changes.view.getSnapshot())).toBe(1);
  });

  it("refuses without point A and on point A with the compare button's own sentences, switching nothing", () => {
    const { changes, points, tabs, timeline } = open(timelineOf([denied("ev-a", 1), allowed("ev-b", 2)]));
    const a = keyOf(timeline.getSnapshot(), "ev-a");

    expect(changes.compare(a)).toEqual({ text: announcements.needsA, opened: false });
    points.mark(a);
    expect(changes.compare(a)).toEqual({ text: announcements.otherThanA, opened: false });
    expect(tabs).toEqual([]);
    expect(points.points.getSnapshot()).toEqual({ a, b: undefined });
  });

  it("reads a reversed pair by timeline order: `earlier` says B, the summary names B first, and the sides stay by point", () => {
    const { changes, points, timeline } = open(timelineOf([denied("ev-a", 1), allowed("ev-b", 2)]));
    points.mark(keyOf(timeline.getSnapshot(), "ev-b"));
    changes.compare(keyOf(timeline.getSnapshot(), "ev-a"));

    const diff = diffOf(changes.view.getSnapshot());
    expect(diff.earlier).toBe("B");
    expect(timelineDiffText.summary(diff)).toBe("1 question changed between B and A.");
    const [changed] = diff.changed;
    if (changed === undefined) throw new Error("no changed question");
    const sides = atPoints(diff, changed);
    expect([sides.a.entry.evaluationId, sides.a.verdict]).toEqual(["ev-b", "Allow"]);
    expect([sides.b.entry.evaluationId, sides.b.verdict]).toEqual(["ev-a", "Deny"]);
  });

  it("reads `No decision changed` for two adjacent points of one unchanged question, and the count is 0", () => {
    const { changes, points, timeline } = open(timelineOf([denied("ev-a", 1), denied("ev-b", 2)]));
    points.mark(keyOf(timeline.getSnapshot(), "ev-a"));
    changes.compare(keyOf(timeline.getSnapshot(), "ev-b"));

    expect(announcementOf(changes.view.getSnapshot())).toBe("No decision changed between A and B.");
    expect(changedCount(changes.view.getSnapshot())).toBe(0);
  });

  it("recomputes when the timeline moves and when the points clear", () => {
    const first = timelineOf([denied("ev-a", 1), allowed("ev-b", 2)]);
    const { changes, points, timeline } = open(first);
    points.mark(keyOf(first, "ev-a"));
    changes.compare(keyOf(first, "ev-b"));

    timeline.set(ingestAll(first, [denied("ev-c", 3)]));
    expect(diffOf(changes.view.getSnapshot()).changed.length).toBe(1);

    changes.clear();
    expect(changes.view.getSnapshot()).toEqual(ChangesView.Card({ card: NO_COMPARISON }));
  });

  it("clears both points and announces `Point A cleared.`", () => {
    const { changes, points, timeline } = open(timelineOf([denied("ev-a", 1), allowed("ev-b", 2)]));
    points.mark(keyOf(timeline.getSnapshot(), "ev-a"));

    expect(changes.clear()).toBe(announcements.cleared);
    expect(points.points.getSnapshot()).toEqual({ a: undefined, b: undefined });
  });

  it("reads a question whose allow changed only its visible fields as `visible fields changed`", () => {
    const records = [
      decisionRecord({ evaluationId: "ev-a", at: 1, outcome: new Decided({ decision: allow({ evaluationId: "ev-a", visibleFields: ["name"] }) }) }),
      decisionRecord({ evaluationId: "ev-b", at: 2, outcome: new Decided({ decision: allow({ evaluationId: "ev-b", visibleFields: ["name", "email"] }) }) }),
    ];
    const { changes, points, timeline } = open(timelineOf(records));
    points.mark(keyOf(timeline.getSnapshot(), "ev-a"));
    changes.compare(keyOf(timeline.getSnapshot(), "ev-b"));

    const [changed] = diffOf(changes.view.getSnapshot()).changed;
    expect(changed === undefined ? undefined : timelineDiffText.change(changed).kind).toBe("visible fields changed");
  });

  it("counts a record whose resource id was erased as unkeyable, in the scope, and never lists it", () => {
    const erased = { evaluationId: "ev-e", at: 2, erased: { resourceId: 1 } } as const;
    const { changes, points, timeline } = open(
      timelineOf([denied("ev-a", 1), denied("ev-e", 2, erased), allowed("ev-b", 3)]),
    );
    points.mark(keyOf(timeline.getSnapshot(), "ev-a"));
    changes.compare(keyOf(timeline.getSnapshot(), "ev-b"));

    const diff = diffOf(changes.view.getSnapshot());
    expect(diff.unkeyable).toBe(1);
    expect(scopeLines(diff).map((line) => line.text)).toContain(
      "1 record could not be keyed: its resource or policy could not be identified; it is counted, never matched.",
    );
    expect(diff.changed.map((changed) => changed.atEarlier.evaluationId)).not.toContain("ev-e");
  });

  it("lists the first 200 changed questions and says how many it left out, the tab counting all of them", () => {
    const count = 201;
    const records = [
      ...Array.from({ length: count }, (_, index) => denied(`d${String(index)}`, index, { subjectId: `s${String(index)}` })),
      ...Array.from({ length: count }, (_, index) => allowed(`a${String(index)}`, 1000 + index, { subjectId: `s${String(index)}` })),
    ];
    const { changes, points, timeline } = open(timelineOf(records));
    points.mark(keyOf(timeline.getSnapshot(), `d${String(count - 1)}`));
    changes.compare(keyOf(timeline.getSnapshot(), `a${String(count - 1)}`));

    const diff = diffOf(changes.view.getSnapshot());
    expect(diff.changed.length).toBe(200);
    expect(timelineDiffText.omitted(diff)).toBe("1 more changed question not listed.");
    expect(changedCount(changes.view.getSnapshot())).toBe(201);
    expect(announcementOf(changes.view.getSnapshot())).toBe("201 questions changed between A and B.");
  });
});

describe("what was dropped between the two points (BEH-QD-988, INV-QD-470)", () => {
  const run = (script: (steps: ReturnType<typeof open>) => void) => {
    const first = timelineOf([denied("ev-a", 1)]);
    const steps = open(first);
    script(steps);
    return steps;
  };

  it("stamps an entry held before the session started AtLeast, so a gap from it reads as a lower bound", () => {
    const steps = run(({ timeline, drops }) => {
      drops.set(ledgerOf(5));
      timeline.set(ingestAll(timeline.getSnapshot(), [allowed("ev-b", 2)]));
    });
    steps.points.mark(keyOf(steps.timeline.getSnapshot(), "ev-a"));
    steps.changes.compare(keyOf(steps.timeline.getSnapshot(), "ev-b"));

    const { dropped } = diffOf(steps.changes.view.getSnapshot());
    expect(dropped).toMatchObject({ _tag: "AtLeast", count: 5 });
    expect(scopeLines(diffOf(steps.changes.view.getSnapshot())).at(-1)).toEqual({
      text: "At least 5 records were dropped between the two points.",
      warn: true,
    });
  });

  it("is exact between two entries the dock held as they arrived: the later stamp less the earlier", () => {
    const steps = run(({ timeline, drops }) => {
      drops.set(ledgerOf(2));
      timeline.set(ingestAll(timeline.getSnapshot(), [allowed("ev-b", 2)]));
      drops.set(ledgerOf(7));
      timeline.set(ingestAll(timeline.getSnapshot(), [allowed("ev-c", 3)]));
    });
    steps.points.mark(keyOf(steps.timeline.getSnapshot(), "ev-b"));
    steps.changes.compare(keyOf(steps.timeline.getSnapshot(), "ev-c"));

    expect(diffOf(steps.changes.view.getSnapshot()).dropped).toMatchObject({ _tag: "Exact", count: 5 });
    expect(scopeLines(diffOf(steps.changes.view.getSnapshot())).at(-1)).toEqual({
      text: "5 records were dropped between the two points.",
      warn: true,
    });
  });

  it("reads the earlier point's stamp as the lower one whichever point it is", () => {
    const steps = run(({ timeline, drops }) => {
      drops.set(ledgerOf(3));
      timeline.set(ingestAll(timeline.getSnapshot(), [allowed("ev-b", 2)]));
      drops.set(ledgerOf(4));
      timeline.set(ingestAll(timeline.getSnapshot(), [allowed("ev-c", 3)]));
    });
    steps.points.mark(keyOf(steps.timeline.getSnapshot(), "ev-c"));
    steps.changes.compare(keyOf(steps.timeline.getSnapshot(), "ev-b"));

    const diff = diffOf(steps.changes.view.getSnapshot());
    expect(diff.earlier).toBe("B");
    expect(diff.dropped).toMatchObject({ _tag: "Exact", count: 1 });
  });

  it("stamps an entry that arrives under a paused Log when it arrives, so the loss between two rows is exact", () => {
    const steps = run(({ timeline, drops }) => {
      drops.set(ledgerOf(2));
      timeline.setLive(ingestAll(timeline.getSnapshot(), [allowed("ev-b", 2)]));
      drops.set(ledgerOf(7));
      timeline.setLive(ingestAll(timeline.live.getSnapshot(), [allowed("ev-c", 3)]));
      // Records are lost after both arrived, and then the Log is resumed: those are not lost between them.
      drops.set(ledgerOf(40));
      timeline.showLive();
    });
    steps.points.mark(keyOf(steps.timeline.getSnapshot(), "ev-b"));
    steps.changes.compare(keyOf(steps.timeline.getSnapshot(), "ev-c"));

    expect(diffOf(steps.changes.view.getSnapshot()).dropped).toMatchObject({ _tag: "Exact", count: 5 });
  });

  it("forgets the stamp of an entry the timeline evicted, so one held again is stamped afresh", () => {
    const steps = open(timelineOf([denied("ev-a", 1)]));
    const withB = ingestAll(steps.timeline.getSnapshot(), [allowed("ev-b", 2)]);
    steps.drops.set(ledgerOf(2));
    steps.timeline.set(withB);
    // ev-a leaves; the ledger moves on; ev-a returns. Its first stamp was `AtLeast`; a kept one would still read it.
    steps.timeline.set(timelineOf([allowed("ev-b", 2)]));
    steps.drops.set(ledgerOf(9));
    steps.timeline.set(withB);
    steps.points.mark(keyOf(withB, "ev-a"));
    steps.changes.compare(keyOf(withB, "ev-b"));

    const diff = diffOf(steps.changes.view.getSnapshot());
    expect(diff.dropped).toMatchObject({ _tag: "Exact", count: 0 });
    expect(scopeLines(diff).length).toBe(1);
  });

  it("stamps an arrival without reading any held entry's key: a stamp is its record's, by identity (128-25 profile)", () => {
    const first = timelineOf([denied("ev-a", 1), allowed("ev-b", 2)]);
    const steps = open(first);
    const next = ingestAll(first, [allowed("ev-c", 3)]);
    let reads = 0;
    // The fold above read what it needed; from here a read of a held entry's id is the per-update key walk.
    for (const entry of first.entries) {
      const id = entry.evaluationId;
      Object.defineProperty(entry, "evaluationId", {
        get: () => {
          reads += 1;
          return id;
        },
      });
    }

    steps.timeline.set(next);

    expect(reads).toBe(0);
    steps.points.mark(keyOf(next, "ev-b"));
    steps.changes.compare(keyOf(next, "ev-c"));
    // ev-b was held before the session started, so the gap from it is a lower bound.
    expect(diffOf(steps.changes.view.getSnapshot()).dropped).toMatchObject({ _tag: "AtLeast", count: 0 });
  });

  it("keeps a decision's stamp when its outcome merges into it, as the row it always was", () => {
    const steps = run(({ timeline, drops }) => {
      drops.set(ledgerOf(2));
      timeline.set(ingestAll(timeline.getSnapshot(), [allowed("ev-b", 2)]));
      drops.set(ledgerOf(6));
      timeline.set(ingestAll(timeline.getSnapshot(), [allowed("ev-c", 3)]));
      // ev-b's outcome arrives last: the row it merges into is still the one stamped at 2.
      drops.set(ledgerOf(50));
      timeline.set(ingestAll(timeline.getSnapshot(), [orphan("ev-b", 2)]));
    });
    const shown = steps.timeline.getSnapshot();
    expect(shown.entries.find((entry) => entry.evaluationId === "ev-b")?._tag).toBe("TimelineDecision");
    steps.points.mark(keyOf(shown, "ev-b"));
    steps.changes.compare(keyOf(shown, "ev-c"));

    expect(diffOf(steps.changes.view.getSnapshot()).dropped).toMatchObject({ _tag: "Exact", count: 4 });
  });

  it("warns on the dropped line unless the ledger was exact and lost nothing, whatever other lines it has", () => {
    const sample = (dropped: DropTotal, unkeyable: number): ReadonlyArray<boolean> =>
      scopeLines(
        TimelineDiff.Diff({ earlier: "A", changed: [], firstAskedAfter: 1, unkeyable, crossEnvironment: undefined, dropped, omitted: 0, bound: 200 }),
      ).map((line) => line.warn);

    expect(sample(DropTotal.Exact({ count: 0 }), 0)).toEqual([false, false]);
    expect(sample(DropTotal.Exact({ count: 3 }), 0)).toEqual([false, false, true]);
    expect(sample(DropTotal.AtLeast({ count: 0 }), 2)).toEqual([false, false, false, true]);
  });

  it("stops following the model when its scope closes", () => {
    const first = timelineOf([denied("ev-a", 1), allowed("ev-b", 2)]);
    const { changes, points, timeline, close } = open(first);
    points.mark(keyOf(first, "ev-a"));
    close();
    const before = changes.view.getSnapshot();

    timeline.set(ingestAll(first, [allowed("ev-c", 3)]));

    expect(changes.view.getSnapshot()).toBe(before);
  });
});

describe("the words the panel paints from real evaluations (BEH-QD-988)", () => {
  const compared = async (first: StoredRecord, second: StoredRecord) => {
    const steps = open(timelineOf([first, second]));
    steps.points.mark(keyOf(steps.timeline.getSnapshot(), first.record.evaluationId));
    steps.changes.compare(keyOf(steps.timeline.getSnapshot(), second.record.evaluationId));
    const diff = diffOf(steps.changes.view.getSnapshot());
    const [changed] = diff.changed;
    if (changed === undefined) throw new Error("no changed question");
    return { diff, changed };
  };

  it("names the node that flipped between two evaluations of one policy, and that node is in both trees", async () => {
    const policy = anyOf([hasRole("admin"), hasRole("editor")]);
    const { changed } = await compared(await evaluatedRecord(policy, [], 1), await evaluatedRecord(policy, ["admin"], 2));

    const note = policyNote(changed.comparison);
    expect(note.line?.startsWith("Flipped at: ")).toBe(true);
    expect(note.flippedPath).toBeDefined();
    for (const entry of [changed.atEarlier, changed.atLater]) {
      const explanation = explanationOf(entry);
      expect(explanation._tag).toBe("Tree");
      expect(explanation._tag === "Tree" ? flattenTree(explanation.node).map((node) => node.path) : []).toContain(note.flippedPath);
    }
  });

  it("says the policy changed, and marks no node, when the two evaluations are of two policies under one name", async () => {
    const { changed } = await compared(
      await evaluatedRecord(anyOf([hasRole("admin")]), [], 1, { policyRef: "docs#one" }),
      await evaluatedRecord(anyOf([hasRole("admin"), hasRole("editor")]), ["admin"], 2, { policyRef: "docs#two" }),
    );

    expect(policyNote(changed.comparison)).toEqual({
      line: "The policy changed: docs#one → docs#two. The explanations are of two different policies.",
      flippedPath: undefined,
    });
  });

  it("gives a failed evaluation and a withheld record a sentence in place of a tree", () => {
    const failed = ingestAll(emptyTimeline(), [failedRecord({ evaluationId: "ev-f", at: 1, error: new MissingResource({ attribute: "x" }) })]);
    const withheld = ingestAll(emptyTimeline(), [decisionRecord({ evaluationId: "ev-w", at: 1, outcome: new Withheld({ kept: "Deny" }) })]);
    const decision = (timeline: Timeline) => {
      const [entry] = timeline.entries;
      if (entry?._tag !== "TimelineDecision") throw new Error("no decision entry");
      return entry;
    };

    expect(explanationOf(decision(failed))).toEqual(Explanation.Note({ text: FAILURE_IS_NOT_A_DENIAL }));
    expect(explanationOf(decision(withheld))).toEqual(Explanation.Note({ text: withheldSentence("Deny") }));
  });

  it("draws a verdict as the log does, and a withheld record as no answer", () => {
    expect(diffTreatment("Allow")).toEqual({ label: "ALLOW", tone: "allow" });
    expect(diffTreatment("Deny")).toEqual({ label: "DENY", tone: "deny" });
    expect(diffTreatment("Error")).toEqual({ label: "ERROR", tone: "error" });
    expect(diffTreatment("Withheld")).toEqual({ label: "WITHHELD", tone: "none" });
  });
});
