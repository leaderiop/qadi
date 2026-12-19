/**
 * The island's pin storage over a page's storage (ADR-QD-247, INV-QD-490): the backend each mode reaches, the key,
 * the value read once at the mount, and what a write, a hold and a clear answer.
 */
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as Scope from "effect/Scope";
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

  it("reads the key at the mount, and a later change to it is seen only through the storage event for that key", () => {
    const first = made("Browser");
    const heard = vi.fn();
    first.changed(heard);
    localStorage.setItem(PINS_KEY, '{"v":1,"pins":[]}');

    expect(first.read()._tag).toBe("Empty");
    expect(heard).not.toHaveBeenCalled();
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

/** The event a browser fires in the other tabs of an origin after one tab changed `key` of its `localStorage`. */
const storageEvent = (key: string | null, area: Storage = localStorage): StorageEvent => new StorageEvent("storage", { key, storageArea: area });

describe("two tabs of one origin converge on the pins (WR-A-06, T-125-90)", () => {
  /** A store as one tab's mount builds it, listening for as long as the returned scope is open. */
  const tab = (mode: "Browser" | "Tab" = "Browser") =>
    Effect.runSync(
      Effect.gen(function* () {
        const scope = yield* Scope.make();
        const storage = yield* makePinStorage(mode);
        yield* storage.follow.pipe(Scope.provide(scope));
        return { storage, close: () => Effect.runSync(Scope.close(scope, Exit.void)) };
      }),
    );
  const pin = aPin();

  it("re-reads the key after another tab's write, answers the new list and tells the model; the tab that wrote hears nothing", () => {
    const a = tab();
    const b = tab();
    const heardA = vi.fn();
    const heardB = vi.fn();
    a.storage.changed(heardA);
    b.storage.changed(heardB);

    b.storage.write([pin]);
    window.dispatchEvent(storageEvent(PINS_KEY));

    expect(heardA).toHaveBeenCalledTimes(1);
    expect(heardB).not.toHaveBeenCalled();
    expect(a.storage.read()).toMatchObject({ _tag: "Stored", pins: [{ id: pin.id }] });
    expect(a.storage.held()).toEqual([pin]);
    a.close();
    b.close();
  });

  it("an event for another key, another area, or one that changed nothing is not a change", () => {
    const a = tab();
    const heard = vi.fn();
    a.storage.changed(heard);

    window.dispatchEvent(storageEvent("another-key"));
    sessionStorage.setItem(PINS_KEY, encodeStoredPins([pin]));
    window.dispatchEvent(storageEvent(PINS_KEY, sessionStorage));
    window.dispatchEvent(storageEvent(PINS_KEY));

    expect(heard).not.toHaveBeenCalled();
    expect(a.storage.read()._tag).toBe("Empty");
    a.close();
  });

  it("an event with no key, the other tab clearing the whole area, reads the key again", () => {
    const a = tab();
    a.storage.write([pin]);
    const heard = vi.fn();
    a.storage.changed(heard);

    localStorage.clear();
    window.dispatchEvent(storageEvent(null));

    expect(heard).toHaveBeenCalledTimes(1);
    expect(a.storage.read()._tag).toBe("Empty");
    expect(a.storage.held()).toEqual([]);
    a.close();
  });

  it("a value another tab wrote that this build cannot read stops this tab's writes, and a readable one after it lifts that", () => {
    const a = tab();
    localStorage.setItem(PINS_KEY, '{"v":2,"pins":[]}');
    window.dispatchEvent(storageEvent(PINS_KEY));

    expect(a.storage.read()._tag).toBe("Unreadable");
    expect(a.storage.write([pin])._tag).toBe("Unreadable");
    expect(localStorage.getItem(PINS_KEY)).toBe('{"v":2,"pins":[]}');

    localStorage.setItem(PINS_KEY, encodeStoredPins([]));
    window.dispatchEvent(storageEvent(PINS_KEY));
    expect(a.storage.read()._tag).toBe("Stored");
    a.close();
  });

  it("stops listening when the scope closes", () => {
    const a = tab();
    const heard = vi.fn();
    a.storage.changed(heard);
    a.close();

    localStorage.setItem(PINS_KEY, encodeStoredPins([pin]));
    window.dispatchEvent(storageEvent(PINS_KEY));

    expect(heard).not.toHaveBeenCalled();
  });

  it("two mounted docks: a pin made in one reaches the other on the event, and the other's next pin keeps it", () => {
    const models = watchModels();
    const mount = () => {
      const element = document.createElement("div");
      document.body.appendChild(element);
      const handle = mountDevtools(element, {});
      return { model: models.latest(), release: () => {
        handle.unmount();
        element.remove();
      } };
    };
    const first = mount();
    const second = mount();

    const made = pinOne(first.model);
    if (made?._tag !== "Pinned") throw new Error("the pin was refused");
    expect(second.model.pins.getSnapshot().rows).toEqual([]);

    window.dispatchEvent(storageEvent(PINS_KEY));

    expect(second.model.pins.getSnapshot().rows.map(({ pin: held }) => held.id)).toEqual([made.pin.id]);
    expect(pinOne(second.model)?._tag).toBe("Pinned");
    const stored = decodeStoredPins(localStorage.getItem(PINS_KEY));
    expect(stored._tag === "Stored" ? stored.pins.map(({ id }) => id) : []).toEqual([made.pin.id, made.pin.id + 1]);
    first.release();
    second.release();
  });

  it("an unmounted dock hears no change, so a later event leaves its model as it was", () => {
    const models = watchModels();
    const element = document.createElement("div");
    document.body.appendChild(element);
    const handle = mountDevtools(element, {});
    const model = models.latest();
    handle.unmount();
    element.remove();

    localStorage.setItem(PINS_KEY, encodeStoredPins([pin]));
    window.dispatchEvent(storageEvent(PINS_KEY));

    expect(model.pins.getSnapshot().rows).toEqual([]);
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
