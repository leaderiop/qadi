/**
 * Pins `makePairWriter`, the one rule for a snapshot made of two parts: a new snapshot is
 * built and set only when a part moved, each part compared by identity with the held one.
 *
 * Each row runs the writer over a store of a two-field snapshot with a counting `build`,
 * so a snapshot built on an unchanged pair, a part compared by value and a notification
 * that `set` would have dropped are each seen.
 */
import { assert, describe, it } from "@effect/vitest";
import { makeExternalStore, makePairWriter } from "../../src/model/ExternalStore.ts";
import { thrownBy } from "../helpers.ts";

interface Pair {
  readonly status: string;
  readonly reading: { readonly value: number };
}

const firstReading = { value: 1 };
const initial: Pair = { status: "off", reading: firstReading };

const setup = () => {
  const store = makeExternalStore<Pair>(initial);
  const built: Array<readonly [string, { readonly value: number }]> = [];
  const write = makePairWriter(store, "status", "reading", (status, reading) => {
    built.push([status, reading]);
    return { status, reading };
  });
  let heard = 0;
  store.subscribe(() => {
    heard += 1;
  });
  return { store, built, write, heard: () => heard };
};

describe("makePairWriter", () => {
  it("PW1 an unchanged pair notifies no listener, keeps the snapshot and builds nothing", () => {
    const { store, built, write, heard } = setup();
    write("off", firstReading);
    assert.strictEqual(store.getSnapshot(), initial);
    assert.strictEqual(heard(), 0);
    assert.strictEqual(built.length, 0);
  });

  it("PW2 a moved first part sets once and builds once with the two parts", () => {
    const { store, built, write, heard } = setup();
    write("live", firstReading);
    assert.deepStrictEqual(store.getSnapshot(), { status: "live", reading: firstReading });
    assert.strictEqual(heard(), 1);
    assert.strictEqual(built.length, 1);
    assert.strictEqual(built[0]?.[0], "live");
    assert.strictEqual(built[0]?.[1], firstReading);
  });

  it("PW3 a moved second part sets once and builds once with the two parts", () => {
    const { store, built, write, heard } = setup();
    const next = { value: 2 };
    write("off", next);
    assert.deepStrictEqual(store.getSnapshot(), { status: "off", reading: next });
    assert.strictEqual(store.getSnapshot().reading, next);
    assert.strictEqual(heard(), 1);
    assert.strictEqual(built.length, 1);
    assert.strictEqual(built[0]?.[0], "off");
    assert.strictEqual(built[0]?.[1], next);
  });

  it("PW4 both parts moved set once and build once", () => {
    const { store, built, write, heard } = setup();
    const next = { value: 2 };
    write("live", next);
    assert.deepStrictEqual(store.getSnapshot(), { status: "live", reading: next });
    assert.strictEqual(heard(), 1);
    assert.strictEqual(built.length, 1);
  });

  it("PW5 a fresh part equal by value to the held one is a change", () => {
    const { store, built, write, heard } = setup();
    const equal = { value: 1 };
    write("off", equal);
    assert.strictEqual(store.getSnapshot().reading, equal);
    assert.strictEqual(heard(), 1);
    assert.strictEqual(built.length, 1);
  });

  it("PW6 a listener that throws on the set is rethrown to the writer's caller and the new snapshot is held", () => {
    const { store, write } = setup();
    const failure = new Error("a listener failed");
    store.subscribe(() => {
      throw failure;
    });
    const outcome = thrownBy(() => write("live", firstReading));
    assert.isTrue(outcome.threw);
    assert.strictEqual(outcome.thrown, failure);
    assert.deepStrictEqual(store.getSnapshot(), { status: "live", reading: firstReading });
  });

  it("PW7 a build that returns the held snapshot notifies no listener, since the write goes through set", () => {
    const { store, heard } = setup();
    const write = makePairWriter(store, "status", "reading", () => store.getSnapshot());
    write("live", firstReading);
    assert.strictEqual(store.getSnapshot(), initial);
    assert.strictEqual(heard(), 0);
  });
});
