/**
 * Hostile stored text, every refusal by value (ADR-QD-247, INV-QD-490, T-125-25).
 *
 * Page storage is text any script on the origin can write. `decodeStoredPins` answers pins or one
 * named refusal for any of it, and never throws, so a refused store can be shown and left alone.
 */
import { assert, describe, it } from "@effect/vitest";
import { hasPermission, MAX_DECODE_DEPTH, permission } from "@qadi/core";
import {
  PIN_BOUND,
  PIN_TEXT_BOUND,
  PinOrigin,
  PinStorageRead,
  PinStorageRefusal,
  decodeStoredPins,
  encodeStoredPins,
  makePin,
} from "../../src/model/Pins.ts";
import type { Pin, PinStorageRead as Read } from "../../src/model/Pins.ts";
import { thrownBy } from "../helpers.ts";

const pinOf = (id: number): Pin => {
  const made = makePin(
    id,
    {
      policy: hasPermission(permission("doc", "read")),
      input: { subject: { id: "alice" }, action: "read", resource: { id: "doc-1" } },
      source: "Fixtures",
      name: "canRead",
      origin: PinOrigin.Simulator(),
      unseeded: undefined,
    },
    0,
  );
  if (made._tag !== "Pinned") throw new Error(`expected Pinned, got ${made._tag}`);
  return made.pin;
};

const unreadable = (reason: PinStorageRefusal): Read => PinStorageRead.Unreadable({ reason });

const pinText = JSON.stringify(JSON.parse(encodeStoredPins([pinOf(1)])).pins[0]);
const envelope = (pins: string, rest = '"v":1'): string => `{${rest},"pins":[${pins}]}`;
const nested = (depth: number): string => "[".repeat(depth) + "]".repeat(depth);

const read = (text: string | null): Read => {
  const { threw, thrown } = thrownBy(() => decodeStoredPins(text));
  if (threw) throw new Error(`decodeStoredPins threw: ${String(thrown)}`);
  return decodeStoredPins(text);
};

describe("decodeStoredPins", () => {
  it("reads null as Empty and its own text back as Stored", () => {
    assert.deepStrictEqual(read(null), PinStorageRead.Empty());
    assert.deepStrictEqual(read(encodeStoredPins([pinOf(1), pinOf(2)])), PinStorageRead.Stored({ pins: [pinOf(1), pinOf(2)] }));
    assert.deepStrictEqual(read(encodeStoredPins([])), PinStorageRead.Stored({ pins: [] }));
  });

  it("refuses text that is not JSON as NotJson", () => {
    assert.deepStrictEqual(read(""), unreadable(PinStorageRefusal.NotJson()));
    assert.deepStrictEqual(read("{"), unreadable(PinStorageRefusal.NotJson()));
  });

  it("refuses a value nested past MAX_DECODE_DEPTH as TooDeep, without a RangeError", () => {
    const tooDeep = unreadable(PinStorageRefusal.TooDeep());

    assert.deepStrictEqual(read(nested(MAX_DECODE_DEPTH + 50)), tooDeep);
    assert.deepStrictEqual(read(`{"v":1,"pins":[${nested(MAX_DECODE_DEPTH + 50)}]}`), tooDeep);
  });

  it("refuses a version other than 1 as OtherVersion, even when its pins are shaped otherwise", () => {
    const otherVersion = unreadable(PinStorageRefusal.OtherVersion());

    assert.deepStrictEqual(read('{"v":2,"pins":[]}'), otherVersion);
    assert.deepStrictEqual(read('{"v":0,"pins":[]}'), otherVersion);
    assert.deepStrictEqual(read('{"v":2,"pins":[{"shape":"from a newer build"}]}'), otherVersion);
  });

  it("refuses an unknown key, a wrong type and a wrong shape as Malformed", () => {
    const malformed = unreadable(PinStorageRefusal.Malformed());

    assert.deepStrictEqual(read('{"v":1,"pins":[],"extra":1}'), malformed);
    assert.deepStrictEqual(read(envelope(pinText.replace("{", '{"extra":1,'))), malformed);
    assert.deepStrictEqual(read('{"v":"1","pins":[]}'), malformed);
    assert.deepStrictEqual(read('{"pins":[]}'), malformed);
    assert.deepStrictEqual(read("null"), malformed);
    assert.deepStrictEqual(read("[]"), malformed);
    assert.deepStrictEqual(read("7"), malformed);
    assert.deepStrictEqual(read(envelope(pinText.replace('"Named"', '"Other"'))), malformed);
    assert.deepStrictEqual(read(envelope(pinText.replace('"read"', "1"))), malformed);
    assert.deepStrictEqual(read(envelope(pinText.replace('"id":1', '"id":"1"'))), malformed);
  });

  it("refuses a permission that is not a resource:action key as Malformed", () => {
    const bad = pinText.replace('"input":{"subject":{"id":"alice"', '"input":{"subject":{"permissions":["nocolon"],"id":"alice"');

    assert.notStrictEqual(bad, pinText);
    assert.deepStrictEqual(read(envelope(bad)), unreadable(PinStorageRefusal.Malformed()));
  });

  it("refuses a list that holds an id twice, and an id the counter could not have written, as Malformed", () => {
    const malformed = unreadable(PinStorageRefusal.Malformed());
    const withId = (id: string): string => pinText.replace('"id":1', `"id":${id}`);

    assert.deepStrictEqual(read(encodeStoredPins([pinOf(1), pinOf(1)])), malformed);
    assert.deepStrictEqual(read(envelope(`${pinText},${withId("2")},${pinText}`)), malformed);
    // 2^53 + 1 is read as 2^53: `max + 1` would round onto a held id.
    for (const id of ["9007199254740992", "9007199254740993", "4503599627370497", "1.5", "0", "-1"]) {
      assert.deepStrictEqual(read(envelope(withId(id))), malformed, id);
    }
    assert.deepStrictEqual(read(envelope(withId("4503599627370496"))), PinStorageRead.Stored({ pins: [{ ...pinOf(1), id: 4503599627370496 }] }));
  });

  it("refuses text over PIN_TEXT_BOUND as TooLong before it is parsed", () => {
    // Not JSON past its first character: only a length check before the parse can answer TooLong.
    const long = `{${"x".repeat(PIN_TEXT_BOUND)}`;

    assert.strictEqual(long.length, PIN_TEXT_BOUND + 1);
    assert.deepStrictEqual(read(long), unreadable(PinStorageRefusal.TooLong({ bound: 1_000_000 })));
    // Exactly the bound is read, and is not JSON.
    assert.deepStrictEqual(read(long.slice(1)), unreadable(PinStorageRefusal.NotJson()));
  });

  it("refuses more than PIN_BOUND pins as TooMany, and holds PIN_BOUND of them", () => {
    const pins = (count: number) => Array.from({ length: count }, (_, index) => pinOf(index + 1));

    assert.deepStrictEqual(read(encodeStoredPins(pins(PIN_BOUND + 1))), unreadable(PinStorageRefusal.TooMany({ bound: 200 })));
    assert.deepStrictEqual(read(encodeStoredPins(pins(PIN_BOUND))), PinStorageRead.Stored({ pins: pins(PIN_BOUND) }));
  });

  it("refuses __proto__ and constructor keys in a pin as Malformed and leaves Object.prototype alone", () => {
    const malformed = unreadable(PinStorageRefusal.Malformed());
    const before = Object.getOwnPropertyNames(Object.prototype).sort();

    assert.deepStrictEqual(read(envelope(pinText.replace("{", '{"__proto__":{"polluted":true},'))), malformed);
    assert.deepStrictEqual(read(envelope(pinText.replace("{", '{"constructor":{"prototype":{"polluted":true}},'))), malformed);
    assert.deepStrictEqual(read(envelope(pinText.replace("{", '{"__proto__":{"polluted":true},'), '"v":1,"__proto__":{"polluted":true}')), malformed);

    assert.deepStrictEqual(Object.getOwnPropertyNames(Object.prototype).sort(), before);
    assert.isFalse(Reflect.has({}, "polluted"));
  });

  it("leaves Object.prototype alone for a __proto__ key inside a resource value", () => {
    const hostile = pinText.replace('"resource":{"id":"doc-1"}', '"resource":{"id":"doc-1","__proto__":{"polluted":true}}');

    assert.notStrictEqual(hostile, pinText);
    read(envelope(hostile));
    assert.isFalse(Reflect.has({}, "polluted"));
  });
});
