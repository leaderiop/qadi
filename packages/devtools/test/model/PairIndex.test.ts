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
import { pairedEntries } from "../../src/model/Pairing.ts";
import { makeTimelineStore } from "../../src/model/TimelineStore.ts";
import { allow, decisionRecord, deny } from "../helpers.ts";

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
});
