/**
 * The island's pin storage over a page's storage (ADR-QD-247, INV-QD-490): the backend each mode reaches, the key,
 * the value read once at the mount, and what a write, a hold and a clear answer.
 */
import * as Effect from "effect/Effect";
import { afterEach, describe, expect, it } from "vitest";
import { decodeStoredPins } from "@qadi/devtools";
import { makePinStorage, PINS_KEY } from "../src/PinStorage.ts";

afterEach(() => {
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

  it("clear removes the key and answers Empty", () => {
    const browser = made("Browser");
    browser.write([]);

    expect(browser.clear()._tag).toBe("Empty");
    expect(localStorage.getItem(PINS_KEY)).toBeNull();
  });
});
