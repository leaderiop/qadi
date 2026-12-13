import { CausedBy, causedBy, dockText, emptyTimeline, ingestAll, pairedEntries } from "@qadi/devtools";
import type { CommandIndex, TimelineEntry } from "@qadi/devtools";
import { describe, expect, it } from "vitest";
import { joins as live } from "../../src/joins/JoinsLive.ts";
import { joins as off } from "../../src/joins/JoinsOff.ts";
import { causeCell, causeSegments, joinRead } from "../../src/state/CauseView.ts";
import type { JoinRead } from "../../src/state/CauseView.ts";
import { headerLines } from "../../src/state/InspectorView.ts";
import { logRowView } from "../../src/state/LogRow.ts";
import { decisionRecord } from "../support/records.ts";

const command = CausedBy.Command({ name: "test/Publish", path: "/Article" });
const states: ReadonlyArray<CausedBy> = [command, CausedBy.NoCommandRecorded(), CausedBy.NotRecording(), CausedBy.Untraced()];

const index: CommandIndex = { coversFrom: 100, byTrace: new Map([["t-1", { name: "test/Publish", path: "/Article", seq: 0 }]]) };
const join: JoinRead = { causeOf: causedBy, index };

const entryOf = (record: ReturnType<typeof decisionRecord>): TimelineEntry => {
  const [entry] = ingestAll(emptyTimeline({ capacity: 10 }), [record]).entries;
  if (entry === undefined) throw new Error("expected an entry");
  return entry;
};

describe("the caused-by join as state (BEH-QD-1074, INV-QD-516)", () => {
  it("is made only where the build has a join and the model holds an index", () => {
    const read = joinRead(live, { commands: () => index });
    expect(read?.causeOf).toBe(live.causeOf);
    expect(read?.index).toBe(index);
    expect(joinRead(live, { commands: () => undefined })).toBeUndefined();
    expect(joinRead(off, { commands: () => index })).toBeUndefined();
    expect(joinRead(off, { commands: () => undefined })).toBeUndefined();
  });

  it("words a cell and its description from dockText.joins, and no state is blank or says `no cause`", () => {
    for (const state of states) {
      const view = causeCell(state);
      expect(view).toEqual({ cell: dockText.joins.cell(state), description: dockText.joins.description(state) });
      expect(view.cell).not.toBe("");
      expect(view.description).not.toBe("");
      expect(`${view.cell} ${view.description}`.toLowerCase()).not.toContain("no cause");
    }
    expect(causeCell(command).cell).toBe("test/Publish (/Article)");
  });

  it("splits the Inspector's line into stretches that read, joined, as the description, a Command's name and path in code", () => {
    for (const state of states) {
      expect(causeSegments(state).map((segment) => segment.text).join("")).toBe(dockText.joins.description(state));
    }
    expect(causeSegments(command)).toEqual([
      { text: "caused by Command ", code: false },
      { text: "test/Publish", code: true },
      { text: " (", code: false },
      { text: "/Article", code: true },
      { text: ")", code: false },
    ]);
    expect(causeSegments(CausedBy.NoCommandRecorded())).toEqual([{ text: dockText.joins.description(CausedBy.NoCommandRecorded()), code: false }]);
    expect(causeSegments(CausedBy.NotRecording()).every((segment) => !segment.code)).toBe(true);
    expect(causeSegments(CausedBy.Untraced())).toEqual([{ text: dockText.joins.description(CausedBy.Untraced()), code: false }]);
  });
});

describe("a row and a header with a join (BEH-QD-1074)", () => {
  const records = [
    decisionRecord({ evaluationId: "a", at: 200, traceId: "t-1" }),
    decisionRecord({ evaluationId: "b", at: 210, traceId: "t-2" }),
    decisionRecord({ evaluationId: "c", at: 220 }),
    decisionRecord({ evaluationId: "d", at: 50, traceId: "t-3" }),
  ];
  const rows = pairedEntries(ingestAll(emptyTimeline({ capacity: 10 }), records));

  it("has no cause without a join, and the four states with one", () => {
    expect(rows.map((row) => logRowView(row).cause)).toEqual([undefined, undefined, undefined, undefined]);
    expect(rows.map((row) => logRowView(row, join).cause?.cell)).toEqual(["not covered", "test/Publish (/Article)", "none recorded", "no trace"]);
  });

  it("changes no other cell of a row", () => {
    for (const row of rows) {
      const { cause: _with, ...withJoin } = logRowView(row, join);
      const { cause: _without, ...without } = logRowView(row);
      expect(withJoin).toEqual(without);
    }
  });

  it("gives the Inspector's header a line only with a join, and changes no other line", () => {
    const entry = entryOf(decisionRecord({ evaluationId: "a", at: 200, traceId: "t-1", policyRef: "docs#abc" }));
    const without = headerLines(entry);
    const joined = headerLines(entry, join);

    expect(without.cause).toBeUndefined();
    expect(joined.cause).toEqual(causeSegments(command));
    expect({ ...joined, cause: undefined }).toEqual(without);
  });

  it("reads a record with no trace id as untraced, whatever the index covers, never as a miss of the index", () => {
    const lines = headerLines(entryOf(decisionRecord({ at: 5 })), join);
    expect(lines.cause?.map((segment) => segment.text).join("")).toBe(dockText.joins.description(CausedBy.Untraced()));
  });
});
