/**
 * The island's pin storage over a page's storage (ADR-QD-247, INV-QD-490): the backend each mode reaches, the key,
 * the value read once at the mount, and what a write, a hold and a clear answer.
 */
import * as Effect from "effect/Effect";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { decodeStoredPins, encodeStoredPins } from "@qadi/devtools";
import type { DockModel } from "@qadi/devtools";
import { mountDevtools } from "../src/mount/Eager.ts";
import { makePinStorage, PINS_KEY } from "../src/PinStorage.ts";
import { aPin, pinOne, watchModels } from "./support/pinFixtures.ts";

afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
  sessionStorage.clear();
});

const made = (mode: "Browser" | "Tab") => Effect.runSync(makePinStorage(mode));

describe("makePinStorage (ADR-QD-247)", () => {
  it("the key is the island's own, apart from the preferences key", () => {
    expect(PINS_KEY).toBe("qadi:devtools-ui:pins");
  });

  it("Browser reaches localStorage and Tab reaches sessionStorage, each reading Empty while the key is absent", () => {
    expect(made("Browser").mode).toBe("Browser");
    expect(made("Browser").read()._tag).toBe("Empty");
    expect(made("Tab").mode).toBe("Tab");
    expect(made("Tab").read()._tag).toBe("Empty");
  });

  it("writes the list under the key in the backend of its mode only, and reads it back as Stored", () => {
    const tab = made("Tab");

    const answer = tab.write([]);

    expect(answer._tag).toBe("Stored");
    expect(decodeStoredPins(sessionStorage.getItem(PINS_KEY))._tag).toBe("Stored");
    expect(localStorage.getItem(PINS_KEY)).toBeNull();
    expect(tab.read()._tag).toBe("Stored");
  });

  it("reads the stored value once: a later change to the page's key is not seen", () => {
    const first = made("Browser");
    localStorage.setItem(PINS_KEY, '{"v":1,"pins":[]}');

    expect(first.read()._tag).toBe("Empty");
    expect(made("Browser").read()._tag).toBe("Stored");
  });

  it("a write after a refused read changes nothing in the page and holds the list in the mount", () => {
    const newer = '{"v":2,"pins":[]}';
    localStorage.setItem(PINS_KEY, newer);
    const browser = made("Browser");

    const answer = browser.write([]);

    expect(answer._tag).toBe("Unreadable");
    expect(localStorage.getItem(PINS_KEY)).toBe(newer);
    expect(browser.held()).toEqual([]);
  });

  it("a write the page rejects answers Unavailable and still holds the list", () => {
    vi.stubGlobal("localStorage", {
      getItem: () => null,
      setItem: () => {
        throw new Error("QuotaExceededError");
      },
      removeItem: () => undefined,
    });
    const browser = made("Browser");
    const pin = aPin();

    const answer = browser.write([pin]);

    expect(answer).toMatchObject({ _tag: "Unavailable", detail: "QuotaExceededError" });
    expect(browser.held()).toEqual([pin]);
  });

  it("clear removes the key and answers Empty", () => {
    const browser = made("Browser");
    browser.write([]);

    expect(browser.clear()._tag).toBe("Empty");
    expect(localStorage.getItem(PINS_KEY)).toBeNull();
  });
});

describe("a hostile, newer or blocked store at the island (INV-QD-490, T-125-33, T-125-34)", () => {
  let models: ReturnType<typeof watchModels>;
  beforeEach(() => {
    models = watchModels();
  });

  /** Mounts the eager dock, whose pins live in `localStorage`, and answers the model it was handed. */
  const mounted = (): DockModel => {
    const element = document.createElement("div");
    document.body.appendChild(element);
    const handle = mountDevtools(element, {});
    cleanup.push(() => {
      handle.unmount();
      element.remove();
    });
    return models.latest();
  };
  const cleanup: Array<() => void> = [];
  afterEach(() => {
    for (const release of cleanup.splice(0)) release();
  });

  /** Pins, renames, expects and unpins, the changes a viewer makes. */
  const changeEverything = (model: DockModel): void => {
    const made = pinOne(model);
    if (made?._tag !== "Pinned") throw new Error("the pin was refused");
    model.pins.rename(made.pin.id, "renamed");
    model.pins.expect(made.pin.id, "Allow");
    model.pins.unpin(made.pin.id);
    pinOne(model);
  };

  it("a version-2 value written by a later dock stays byte-identical until the viewer clears it, and the next pin writes version 1", () => {
    const newer = '{"v":2,"pins":[]}';
    localStorage.setItem(PINS_KEY, newer);
    const model = mounted();

    expect(model.pins.getSnapshot().storage._tag).toBe("Unreadable");
    changeEverything(model);

    expect(localStorage.getItem(PINS_KEY)).toBe(newer);
    expect(model.pins.getSnapshot().rows.length).toBe(1);
    model.pins.clearStored();
    expect(localStorage.getItem(PINS_KEY)).toBeNull();
    pinOne(model);
    expect(localStorage.getItem(PINS_KEY)?.startsWith('{"v":1,')).toBe(true);
  });

  it("a forged __proto__ pin, a value over the text bound and a list over the pin bound each read as Unreadable and are kept as they were", () => {
    const first = mounted();
    const made = pinOne(first);
    if (made?._tag !== "Pinned") throw new Error("the pin was refused");
    const forged = [
      '{"v":1,"pins":[{"__proto__":{"x":1}}]}',
      "x".repeat(1_000_001),
      encodeStoredPins(Array.from({ length: 201 }, () => made.pin)),
    ];
    for (const text of forged) {
      for (const release of cleanup.splice(0)) release();
      localStorage.setItem(PINS_KEY, text);
      const model = mounted();

      expect(model.pins.getSnapshot().storage._tag, text.slice(0, 40)).toBe("Unreadable");
      changeEverything(model);

      expect(localStorage.getItem(PINS_KEY) === text, text.slice(0, 40)).toBe(true);
    }
  });

  it("a setItem that throws (a full store) turns the state Unavailable, keeps the pins held and leaves the dock working", () => {
    vi.stubGlobal("localStorage", {
      getItem: () => null,
      setItem: () => {
        throw new Error("QuotaExceededError");
      },
      removeItem: () => undefined,
    });
    const model = mounted();

    const made = pinOne(model);

    expect(made?._tag).toBe("Pinned");
    expect(model.pins.getSnapshot().storage).toMatchObject({ _tag: "Unavailable", detail: "QuotaExceededError" });
    expect(model.pins.getSnapshot().rows.length).toBe(1);
    if (made?._tag === "Pinned") expect(model.pins.rename(made.pin.id, "still works")?._tag).toBe("Pinned");
    expect(model.pins.getSnapshot().rows[0]?.pin.label).toBe("still works");
  });

  it("a localStorage getter that throws reads as Unavailable, and a pin made then is kept for the mount", () => {
    const own = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
    Object.defineProperty(globalThis, "localStorage", {
      configurable: true,
      get: () => {
        throw new Error("SecurityError");
      },
    });
    try {
      const model = mounted();

      expect(model.pins.getSnapshot().storage).toMatchObject({ _tag: "Unavailable", detail: "SecurityError" });
      expect(pinOne(model)?._tag).toBe("Pinned");
      expect(model.pins.getSnapshot().rows.length).toBe(1);
      expect(model.pins.getSnapshot().storage._tag).toBe("Unavailable");
    } finally {
      for (const release of cleanup.splice(0)) release();
      if (own === undefined) Reflect.deleteProperty(globalThis, "localStorage");
      else Object.defineProperty(globalThis, "localStorage", own);
    }
  });

  it("an absent sessionStorage reads as Unavailable and the pin is held", () => {
    const element = document.createElement("div");
    document.body.appendChild(element);
    vi.stubGlobal("sessionStorage", undefined);

    const storage = Effect.runSync(makePinStorage("Tab"));

    expect(storage.read()).toMatchObject({ _tag: "Unavailable" });
    expect(storage.write([])._tag).toBe("Unavailable");
    expect(storage.clear()._tag).toBe("Unavailable");
    element.remove();
  });

  it("a removeItem that throws leaves the state Unavailable and the held list empty", () => {
    vi.stubGlobal("localStorage", {
      getItem: () => null,
      setItem: () => undefined,
      removeItem: () => {
        throw new Error("blocked");
      },
    });
    const browser = made("Browser");

    expect(browser.clear()).toMatchObject({ _tag: "Unavailable", detail: "blocked" });
    expect(browser.held()).toEqual([]);
  });
});
