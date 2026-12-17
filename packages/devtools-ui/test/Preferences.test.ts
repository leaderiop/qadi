import * as Effect from "effect/Effect";
import { describe, expect, it } from "vitest";
import { pageStorage, PREFERENCES_KEY, readPreferences, writePreferences } from "../src/Preferences.ts";
import type { StorageLike } from "../src/Preferences.ts";

/** A storage that holds `text` under the island's key. */
const holding = (text: string | null): StorageLike => ({
  getItem: (key) => (key === PREFERENCES_KEY ? text : null),
  setItem: () => undefined,
});

const throwing: StorageLike = {
  getItem: () => {
    throw new Error("storage is blocked");
  },
  setItem: () => {
    throw new Error("storage is blocked");
  },
};

const read = (storage: StorageLike | undefined) => Effect.runSync(readPreferences(storage));

const VALID = '{"v":1,"placement":"right","size":400,"theme":"light"}';

describe("readPreferences (DVISL-02, ADR-QD-242)", () => {
  it("reads a stored value back as its three fields", () => {
    expect(read(holding(VALID))).toEqual({ placement: "right", size: 400, theme: "light" });
  });

  it("reads nothing when the key is absent or there is no storage", () => {
    expect(read(holding(null))).toBeUndefined();
    expect(read(undefined)).toBeUndefined();
  });

  it("reads nothing for text that is not JSON", () => {
    expect(read(holding("{not json"))).toBeUndefined();
    expect(read(holding(""))).toBeUndefined();
  });

  it("reads nothing for a value nested past the depth bound", () => {
    const nested = `${'{"a":'.repeat(300)}1${"}".repeat(300)}`;

    expect(read(holding(nested))).toBeUndefined();
  });

  it("reads nothing for another version, an unknown key, an unknown placement or theme, or a size that is not a finite number", () => {
    const refused = [
      '{"v":2,"placement":"right","size":400,"theme":"light"}',
      '{"placement":"right","size":400,"theme":"light"}',
      '{"v":1,"placement":"right","size":400,"theme":"light","open":true}',
      '{"v":1,"placement":"left","size":400,"theme":"light"}',
      '{"v":1,"placement":"right","size":400,"theme":"sepia"}',
      '{"v":1,"placement":"right","size":"400","theme":"light"}',
      '{"v":1,"placement":"right","size":1e999,"theme":"light"}',
      '{"v":1,"placement":"right","size":null,"theme":"light"}',
      "[1]",
      "null",
    ];
    for (const text of refused) expect(read(holding(text)), text).toBeUndefined();
  });

  it("reads nothing, and does not throw, when the storage throws", () => {
    expect(read(throwing)).toBeUndefined();
  });
});

describe("writePreferences (DVISL-02, ADR-QD-242)", () => {
  it("stores exactly the keys v, placement, size and theme under the preferences key", () => {
    const writes: Array<[string, string]> = [];
    const storage: StorageLike = { getItem: () => null, setItem: (key, value) => void writes.push([key, value]) };
    // A caller handing more than three fields must not leak the rest into storage.
    const crowded = { placement: "bottom", size: 320, theme: "dark", open: true, subject: "u1" } as const;

    Effect.runSync(writePreferences(storage, crowded));

    expect(writes.length).toBe(1);
    expect(writes[0]?.[0]).toBe("qadi:devtools-ui:preferences");
    expect(Object.keys(JSON.parse(writes[0]?.[1] ?? "{}")).sort()).toEqual(["placement", "size", "theme", "v"]);
    expect(JSON.parse(writes[0]?.[1] ?? "{}")).toEqual({ v: 1, placement: "bottom", size: 320, theme: "dark" });
  });

  it("round-trips through a read", () => {
    let held: string | null = null;
    const storage: StorageLike = {
      getItem: () => held,
      setItem: (_key, value) => {
        held = value;
      },
    };

    Effect.runSync(writePreferences(storage, { placement: "right", size: 512, theme: "system" }));

    expect(read(storage)).toEqual({ placement: "right", size: 512, theme: "system" });
  });

  it("ignores a storage that throws or is absent", () => {
    expect(() => Effect.runSync(writePreferences(throwing, { placement: "bottom", size: 320, theme: "dark" }))).not.toThrow();
    expect(() => Effect.runSync(writePreferences(undefined, { placement: "bottom", size: 320, theme: "dark" }))).not.toThrow();
  });
});

describe("pageStorage (ADR-QD-242)", () => {
  it("is the page's localStorage when it works, and undefined when reaching it throws", () => {
    expect(Effect.runSync(pageStorage)).toBe(globalThis.localStorage);

    const descriptor = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
    Object.defineProperty(globalThis, "localStorage", {
      configurable: true,
      get: () => {
        throw new Error("SecurityError");
      },
    });
    try {
      expect(Effect.runSync(pageStorage)).toBeUndefined();
    } finally {
      if (descriptor === undefined) Reflect.deleteProperty(globalThis, "localStorage");
      else Object.defineProperty(globalThis, "localStorage", descriptor);
    }
  });
});
