/**
 * `recordedAt`: the page state a time-travel pause paints, read from the log at a position (BEH-QD-992,
 * ADR-QD-246). Each test builds a log by hand, so the state it expects is the one its entries name.
 */
import { assert, describe, it } from "@effect/vitest";
import type { MessageLog } from "effect/ui";
import { recordedAt } from "../../src/effect-ui/Recorded.ts";
import { Counter } from "./counter.ts";

const base = (seq: number, path: string, instance: number) => ({ seq, at: 0, session: "s", path, instance, component: Counter });

const mounted = (seq: number, path: string, instance: number, model: unknown, props: unknown, queries?: { readonly [n: string]: unknown }): MessageLog.Entry => ({
  ...base(seq, path, instance),
  _tag: "Mounted",
  props,
  model,
  queries,
  commands: [],
  events: [],
  adopted: false,
});

const updated = (seq: number, path: string, instance: number, model: unknown): MessageLog.Entry => ({
  ...base(seq, path, instance),
  _tag: "Update",
  source: { _tag: "Dispatch" },
  message: "m",
  props: undefined,
  model,
  commands: [],
  events: [],
  lists: [],
  sends: [],
});

const propsChanged = (seq: number, path: string, instance: number, props: unknown): MessageLog.Entry => ({
  ...base(seq, path, instance),
  _tag: "PropsChanged",
  props,
});

const queryChanged = (seq: number, path: string, instance: number, name: string, result: unknown): MessageLog.Entry => ({
  ...base(seq, path, instance),
  _tag: "QueryChanged",
  name,
  result,
});

const unmounted = (seq: number, path: string, instance: number): MessageLog.Entry => ({ ...base(seq, path, instance), _tag: "Unmounted" });

describe("recordedAt", () => {
  it("answers a path's Model as its last Mounted or Update at or before the position", () => {
    const log = [mounted(1, "/A", 1, { n: 0 }, {}), updated(2, "/A", 1, { n: 1 }), updated(3, "/A", 1, { n: 2 })];
    assert.deepStrictEqual(recordedAt(log, 1)("/A")?.model, { n: 0 });
    assert.deepStrictEqual(recordedAt(log, 2)("/A")?.model, { n: 1 });
    assert.deepStrictEqual(recordedAt(log, 3)("/A")?.model, { n: 2 });
    assert.deepStrictEqual(recordedAt(log, 99)("/A")?.model, { n: 2 });
  });

  it("answers props as the last Mounted or PropsChanged, and queries as the mount's then each change by name", () => {
    const log = [
      mounted(1, "/A", 1, {}, { p: 1 }, { a: "a0" }),
      queryChanged(2, "/A", 1, "b", "b1"),
      propsChanged(3, "/A", 1, { p: 2 }),
      queryChanged(4, "/A", 1, "a", "a1"),
    ];
    assert.deepStrictEqual(recordedAt(log, 1)("/A"), { model: {}, props: { p: 1 }, queries: { a: "a0" } });
    assert.deepStrictEqual(recordedAt(log, 2)("/A")?.queries, { a: "a0", b: "b1" });
    assert.deepStrictEqual(recordedAt(log, 3)("/A")?.props, { p: 2 });
    assert.deepStrictEqual(recordedAt(log, 4)("/A")?.queries, { a: "a1", b: "b1" });
  });

  it("answers a path with no query as having none", () => {
    assert.isUndefined(recordedAt([mounted(1, "/A", 1, {}, {})], 1)("/A")?.queries);
  });

  it("answers nothing for an instance unmounted at or before the position, and its state before it", () => {
    const log = [mounted(1, "/A", 1, "m", {}), unmounted(2, "/A", 1)];
    assert.isDefined(recordedAt(log, 1)("/A"));
    assert.isUndefined(recordedAt(log, 2)("/A"));
    assert.isUndefined(recordedAt(log, 3)("/A"));
  });

  it("answers the later instance of a path that mounted again, and ignores a late entry of the one it replaced", () => {
    const log = [
      mounted(1, "/A", 1, "old", {}),
      mounted(2, "/A", 2, "new", {}),
      updated(3, "/A", 1, "stale"),
      unmounted(4, "/A", 1),
      propsChanged(5, "/A", 1, "stale"),
      queryChanged(6, "/A", 1, "q", "stale"),
    ];
    assert.deepStrictEqual(recordedAt(log, 6)("/A"), { model: "new", props: {}, queries: undefined });
  });

  it("keeps each path apart and answers nothing for a path never logged", () => {
    const log = [mounted(1, "/A", 1, "a", {}), mounted(2, "/A/B", 2, "b", {})];
    const at = recordedAt(log, 2);
    assert.strictEqual(at("/A")?.model, "a");
    assert.strictEqual(at("/A/B")?.model, "b");
    assert.isUndefined(at("/C"));
  });

  it("ignores an entry about an instance it never saw mount, and an entry kind it does not read", () => {
    const log: ReadonlyArray<MessageLog.Entry> = [
      updated(1, "/A", 1, "x"),
      propsChanged(2, "/A", 1, "x"),
      queryChanged(3, "/A", 1, "q", "x"),
      unmounted(4, "/A", 1),
      { ...base(5, "/A", 1), _tag: "Unplaced" },
    ];
    assert.isUndefined(recordedAt(log, 9)("/A"));
  });

  it("answers nothing for every path of an empty log", () => {
    assert.isUndefined(recordedAt([], 5)("/A"));
  });
});
