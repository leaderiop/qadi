/**
 * The pair index the timeline store keeps, and the dock session that reads it (DVMOD-01).
 *
 * The first test is the tracer: two records of one evaluation reach the store from two
 * environments and the dock session shows them paired, through the store's own rows and not a
 * re-pairing in the session. The rest pin the index's edges against the whole-timeline rule
 * `pairedEntries`, which is what every path must agree with.
 */
import { assert, describe, it } from "@effect/vitest";
import { Decided } from "@qadi/core";
import { makeDockSession } from "../../src/model/DockSession.ts";
import {
  addEntries,
  emptyPairIndex,
  familyRows,
  pairedRows,
  pairIndexOf,
  removeEntries,
  replaceEntries,
} from "../../src/model/PairIndex.ts";
import { pairedEntries } from "../../src/model/Pairing.ts";
import { emptyTimeline, ingestAll } from "../../src/model/Timeline.ts";
import { makeTimelineStore } from "../../src/model/TimelineStore.ts";
import { allow, decisionRecord, deny, obligationRecord } from "../helpers.ts";

const decided = (evaluationId: string, at: number, environment: string, denied = false) =>
  decisionRecord({
    evaluationId,
    at,
    environment,
    outcome: new Decided({ decision: denied ? deny({ evaluationId }) : allow({ evaluationId }) }),
  });

describe("the pair index (DVMOD-01)", () => {
  it("records accepted into the store show their partner in the dock session, with the Origin on the earlier one", () => {
    const store = makeTimelineStore();
    const session = makeDockSession({
      timeline: store.getSnapshot(),
      paired: store.paired(),
      simulation: { replay: () => {} },
    });
    store.subscribe(() => session.setTimeline(store.getSnapshot(), store.paired()));

    store.accept(decided("story", 100, "Server"));
    store.accept(decided("story", 200, "Client"));

    const rows = session.getSnapshot().rows;
    assert.deepStrictEqual(
      rows.map((row) => [row.entry.environment, row.role, row.partners.length]),
      [
        ["Server", "Origin", 1],
        ["Client", "Continuation", 1],
      ],
    );
    assert.deepStrictEqual(rows, pairedEntries(store.getSnapshot()));
    // No publish between the two reads: the same rows, by reference.
    assert.strictEqual(store.paired(), store.paired());
  });

  it("an evicted Origin hands the role to the next row, as pairing the shortened timeline decides", () => {
    const store = makeTimelineStore({ capacity: 3 });
    for (const [at, environment] of [[100, "Server"], [200, "Client"], [300, "Edge"]] as const) {
      store.accept(decided("story", at, environment));
    }
    store.accept(decided("other", 400, "Server"));

    const story = store.paired().filter((row) => row.entry.evaluationId === "story");
    assert.deepStrictEqual(
      story.map((row) => [row.entry.environment, row.role]),
      [
        ["Client", "Origin"],
        ["Edge", "Continuation"],
      ],
    );
    assert.deepStrictEqual(store.paired(), pairedEntries(store.getSnapshot()));
  });

  it("a family whose verdicts become uniform after an eviction stops disagreeing", () => {
    const store = makeTimelineStore({ capacity: 3 });
    store.accept(decided("story", 100, "Server", true));
    store.accept(decided("story", 200, "Client"));
    store.accept(decided("story", 300, "Edge"));
    assert.isTrue(store.paired().every((row) => row.disagrees));

    store.accept(decided("other", 400, "Server"));
    const story = store.paired().filter((row) => row.entry.evaluationId === "story");
    assert.strictEqual(story.length, 2);
    assert.isTrue(story.every((row) => !row.disagrees));
    assert.deepStrictEqual(store.paired(), pairedEntries(store.getSnapshot()));
  });

  it("a clear and a resize empty the rows with the entries, and the next record starts a fresh family", () => {
    const store = makeTimelineStore({ capacity: 4 });
    store.accept(decided("story", 100, "Server"));
    store.accept(decided("story", 200, "Client"));

    store.clear();
    assert.deepStrictEqual(store.paired(), []);
    store.accept(decided("story", 300, "Edge"));
    assert.deepStrictEqual(
      store.paired().map((row) => row.role),
      ["Alone"],
    );

    assert.isTrue(store.resize(2));
    assert.deepStrictEqual(store.paired(), []);
    store.accept(decided("story", 400, "Server"));
    store.accept(decided("story", 500, "Client"));
    store.accept(decided("story", 600, "Edge"));
    assert.deepStrictEqual(store.paired(), pairedEntries(store.getSnapshot()));
    assert.strictEqual(store.paired().length, 2);
  });

  it("paused, the rows are the frozen view's while the index follows the live timeline", () => {
    const store = makeTimelineStore();
    store.accept(decided("story", 100, "Server"));
    store.setPaused(true);
    const frozen = store.getSnapshot();
    const frozenRows = store.paired();

    store.accept(decided("story", 200, "Client"));
    assert.strictEqual(store.getSnapshot(), frozen);
    assert.strictEqual(store.paired(), frozenRows);
    assert.deepStrictEqual(store.paired(), pairedEntries(frozen));

    store.setPaused(false);
    assert.strictEqual(store.getSnapshot().entries.length, 2);
    assert.deepStrictEqual(store.paired(), pairedEntries(store.getSnapshot()));
    assert.deepStrictEqual(
      store.paired().map((row) => row.role),
      ["Origin", "Continuation"],
    );
  });

  it("an outcome merged into one of two rows that tie keeps both in place", () => {
    const store = makeTimelineStore();
    store.accept(decided("story", 100, "Server"));
    store.accept(decided("story", 100, "Client"));
    store.accept(obligationRecord({ evaluationId: "story", at: 101, environment: "Server" }));

    const rows = store.paired();
    assert.deepStrictEqual(
      rows.map((row) => [row.entry.environment, row.role]),
      [
        ["Server", "Origin"],
        ["Client", "Continuation"],
      ],
    );
    assert.strictEqual(rows[0]?.entry._tag === "TimelineDecision" ? rows[0].entry.obligations?.at : undefined, 101);
    assert.deepStrictEqual(rows, pairedEntries(store.getSnapshot()));
  });

  it("an orphan outcome leaves its family when its decision arrives", () => {
    const store = makeTimelineStore();
    store.accept(obligationRecord({ evaluationId: "story", at: 101, environment: "Server" }));
    assert.deepStrictEqual(
      store.paired().map((row) => row.entry._tag),
      ["TimelineOrphan"],
    );

    store.accept(decided("story", 100, "Server"));
    assert.deepStrictEqual(
      store.paired().map((row) => [row.entry._tag, row.role]),
      [["TimelineDecision", "Alone"]],
    );
    assert.deepStrictEqual(store.paired(), pairedEntries(store.getSnapshot()));
  });
});

describe("the index functions (DVMOD-01)", () => {
  const timeline = ingestAll(emptyTimeline(), [
    decided("story", 100, "Server", true),
    decided("story", 200, "Client"),
    decided("solo", 300, "Server"),
  ]);
  const [first, second, solo] = timeline.entries;
  if (first === undefined || second === undefined || solo === undefined) throw new Error("expected entries");

  it("the index of a whole timeline and the index built by adding its entries one at a time give the same rows", () => {
    const grouped = pairIndexOf(timeline.entries);
    const added = addEntries(emptyPairIndex, timeline.entries);
    assert.deepStrictEqual(pairedRows(grouped, timeline), pairedRows(added, timeline));
    assert.deepStrictEqual(pairedRows(grouped, timeline), pairedEntries(timeline));
  });

  it("a family's rows are answered alone, and an evaluation the index lacks has none", () => {
    const index = pairIndexOf(timeline.entries);
    assert.deepStrictEqual(
      familyRows(index, "story").map((row) => [row.entry, row.role, row.disagrees]),
      [
        [first, "Origin", true],
        [second, "Continuation", true],
      ],
    );
    assert.deepStrictEqual(familyRows(index, "unknown"), []);
  });

  it("an entry the index does not hold reads as alone, never as a pair with rows it cannot show", () => {
    const rows = pairedRows(emptyPairIndex, timeline);
    assert.deepStrictEqual(
      rows.map((row) => [row.entry, row.role, row.partners.length, row.disagrees]),
      timeline.entries.map((entry) => [entry, "Alone", 0, false]),
    );
  });

  it("adding and removing return new indexes and leave the one they were given as it was", () => {
    const index = pairIndexOf([first, solo]);
    const added = addEntries(index, [second]);
    assert.deepStrictEqual(familyRows(index, "story").length, 1);
    assert.deepStrictEqual(familyRows(added, "story").length, 2);

    const removed = removeEntries(added, [first]);
    assert.deepStrictEqual(
      familyRows(removed, "story").map((row) => [row.entry, row.role]),
      [[second, "Alone"]],
    );
    assert.deepStrictEqual(familyRows(added, "story").length, 2);
    // The last row of a family takes the family with it.
    assert.deepStrictEqual(familyRows(removeEntries(removed, [second]), "story"), []);
  });

  it("removing or replacing an entry the index does not hold changes nothing", () => {
    const index = pairIndexOf([first, solo]);
    assert.strictEqual(removeEntries(index, [second]), index);
    assert.strictEqual(replaceEntries(index, [[second, first]]), index);
  });
});
