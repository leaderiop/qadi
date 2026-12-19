/**
 * The caused-by join (DVJOIN-02, INV-QD-516): a record's trace id names the Command that caused it, or says
 * plainly why none is named, and the answer reads nothing but the record's stamp and trace id.
 */
import { assert, describe, it } from "@effect/vitest";
import { COMMAND_INDEX_BOUND, CausedBy, causedBy, newestCommands } from "../../src/model/CommandIndex.ts";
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

  it("answers NotRecording for an unindexed trace whose stamp is not a time, which no index is shown to cover", () => {
    assert.deepStrictEqual(causedBy({ at: Number.NaN, traceId: "other" }, held), CausedBy.NotRecording());
    assert.deepStrictEqual(causedBy({ at: Number.NaN, traceId: "t1" }, held), CausedBy.Command({ name: "Publish", path: "Article/editor" }));
  });

  it("answers Untraced for a record with no trace, whatever the index covers: a fact about the record, never a miss of the index", () => {
    assert.deepStrictEqual(causedBy({ at: 2_000 }, held), CausedBy.Untraced());
    assert.deepStrictEqual(causedBy({ at: 0 }, held), CausedBy.Untraced());
    assert.deepStrictEqual(causedBy({ at: 2_000, traceId: undefined }, held), CausedBy.Untraced());
    assert.deepStrictEqual(causedBy({ at: 0, traceId: "" }, held), CausedBy.Untraced());
    assert.deepStrictEqual(causedBy({ at: Number.NaN }, index(Number.POSITIVE_INFINITY)), CausedBy.Untraced());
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

/** An index of `count` Commands, trace `t{n}` at seq `n`, in the order a host might list them. */
const commands = (count: number, coversFrom = 1_000): CommandIndex =>
  index(coversFrom, ...Array.from({ length: count }, (_, n) => [`t${n}`, `Command${n}`, `Page/${n}`] as const));

describe("newestCommands", () => {
  it("keeps an index at or within the bound as it is, the same object", () => {
    const one = commands(COMMAND_INDEX_BOUND - 1);
    const exact = commands(COMMAND_INDEX_BOUND);
    assert.strictEqual(newestCommands(one), one);
    assert.strictEqual(newestCommands(exact), exact);
    assert.strictEqual(newestCommands(commands(0)).byTrace.size, 0);
  });

  it("keeps the newest bound's worth by seq when an index is one past it, and drops the oldest", () => {
    const held = newestCommands(commands(COMMAND_INDEX_BOUND + 1));
    assert.strictEqual(held.byTrace.size, COMMAND_INDEX_BOUND);
    assert.isFalse(held.byTrace.has("t0"));
    assert.isTrue(held.byTrace.has("t1"));
    assert.isTrue(held.byTrace.has(`t${COMMAND_INDEX_BOUND}`));
  });

  it("keeps the newest by seq whatever order the host lists them in", () => {
    const listed = commands(COMMAND_INDEX_BOUND + 50);
    const shuffled: CommandIndex = { coversFrom: listed.coversFrom, byTrace: new Map([...listed.byTrace].reverse()) };
    const held = newestCommands(shuffled);
    assert.deepStrictEqual([...held.byTrace.keys()].sort(), [...newestCommands(listed).byTrace.keys()].sort());
    assert.isTrue(held.byTrace.has(`t${COMMAND_INDEX_BOUND + 49}`));
    assert.isFalse(held.byTrace.has("t49"));
    assert.isTrue(held.byTrace.has("t50"));
  });

  it("says a dropped Command's decision is not covered, and still names a kept one, because the model cannot date what it dropped", () => {
    const held = newestCommands(commands(COMMAND_INDEX_BOUND + 1));
    assert.deepStrictEqual(causedBy({ at: 2_000, traceId: "t0" }, held), CausedBy.NotRecording());
    assert.deepStrictEqual(causedBy({ at: 2_000, traceId: "t1" }, held), CausedBy.Command({ name: "Command1", path: "Page/1" }));
  });

  it("leaves coversFrom as the host stated it while the index is within the bound", () => {
    assert.strictEqual(newestCommands(commands(3, 77)).coversFrom, 77);
  });
});
