/**
 * The caused-by join (DVJOIN-02, INV-QD-516): a record's trace id names the Command that caused it, or says
 * plainly why none is named, and the answer reads nothing but the record's stamp and trace id.
 */
import { assert, describe, it } from "@effect/vitest";
import { COMMAND_INDEX_BOUND, CausedBy, causedBy } from "../../src/model/CommandIndex.ts";
import type { CommandIndex } from "../../src/model/CommandIndex.ts";

const index = (coversFrom: number, ...traces: ReadonlyArray<readonly [string, string, string]>): CommandIndex => ({
  coversFrom,
  byTrace: new Map(traces.map(([trace, name, path], seq) => [trace, { name, path, seq }] as const)),
});

const held = index(1_000, ["t1", "Publish", "Article/editor"], ["t2", "SignIn", "Header"]);

describe("causedBy", () => {
  it("names the Command an indexed trace belongs to", () => {
    assert.deepStrictEqual(causedBy({ at: 2_000, traceId: "t1" }, held), CausedBy.Command({ name: "Publish", path: "Article/editor" }));
    assert.deepStrictEqual(causedBy({ at: 2_000, traceId: "t2" }, held), CausedBy.Command({ name: "SignIn", path: "Header" }));
  });

  it("names the Command even for a record older than the index's start, because the index holds the trace", () => {
    assert.deepStrictEqual(causedBy({ at: 10, traceId: "t1" }, held), CausedBy.Command({ name: "Publish", path: "Article/editor" }));
  });

  it("answers NoCommandRecorded for an unindexed trace the index covers, at its first instant included", () => {
    assert.deepStrictEqual(causedBy({ at: 2_000, traceId: "other" }, held), CausedBy.NoCommandRecorded());
    assert.deepStrictEqual(causedBy({ at: 1_000, traceId: "other" }, held), CausedBy.NoCommandRecorded());
  });

  it("answers NotRecording for an unindexed trace older than the index, one millisecond before its start included", () => {
    assert.deepStrictEqual(causedBy({ at: 999, traceId: "other" }, held), CausedBy.NotRecording());
    assert.deepStrictEqual(causedBy({ at: 0, traceId: "other" }, held), CausedBy.NotRecording());
  });

  it("answers NoCommandRecorded for a record with no trace, whatever the index covers", () => {
    assert.deepStrictEqual(causedBy({ at: 2_000 }, held), CausedBy.NoCommandRecorded());
    assert.deepStrictEqual(causedBy({ at: 0 }, held), CausedBy.NoCommandRecorded());
    assert.deepStrictEqual(causedBy({ at: 2_000, traceId: undefined }, held), CausedBy.NoCommandRecorded());
    assert.deepStrictEqual(causedBy({ at: 0, traceId: "" }, held), CausedBy.NoCommandRecorded());
  });

  it("answers an empty index NoCommandRecorded for a later record and NotRecording for an earlier one", () => {
    assert.deepStrictEqual(causedBy({ at: 5, traceId: "t1" }, index(10)), CausedBy.NotRecording());
    assert.deepStrictEqual(causedBy({ at: 10, traceId: "t1" }, index(10)), CausedBy.NoCommandRecorded());
  });

  it("reads the trace and the stamp only: a record's other fields change nothing", () => {
    const record = { at: 2_000, traceId: "t1", subjectId: "alice", action: "read" };
    assert.deepStrictEqual(causedBy(record, held), causedBy({ at: 2_000, traceId: "t1" }, held));
  });

  it("holds the index's bound at five hundred", () => {
    assert.strictEqual(COMMAND_INDEX_BOUND, 500);
  });
});
