import { DropTotal } from "@qadi/devtools";
import { describe, expect, it } from "vitest";
import { pillView } from "../../src/state/Pill.ts";

const key = { code: "KeyQ", alt: true, shift: true };
const view = (drops: DropTotal, isMac = true, counts = { allowed: 12, denied: 3, failed: 0 }) =>
  pillView({ ...counts, drops, toggleKey: key, isMac });

describe("pillView (DVISL-02, ADR-QD-242)", () => {
  it("states the counts, the exact drop total and the hint in one accessible name", () => {
    const pill = view(DropTotal.Exact({ count: 1284 }));

    expect(pill).toEqual({
      allowed: "12",
      denied: "3",
      failed: "0",
      dropped: "1,284 dropped",
      hint: "⌥⇧Q",
      name: "Qadi devtools: 12 allowed, 3 denied, 0 failed, 1,284 dropped. Open with ⌥⇧Q.",
    });
  });

  it("omits the dropped clause and short form when exactly nothing was dropped", () => {
    const pill = view(DropTotal.Exact({ count: 0 }));

    expect(pill.dropped).toBeUndefined();
    expect(pill.name).toBe("Qadi devtools: 12 allowed, 3 denied, 0 failed. Open with ⌥⇧Q.");
  });

  it("says at least n when a gap is of unknown size", () => {
    const pill = view(DropTotal.AtLeast({ count: 1284 }));

    expect(pill.dropped).toBe("at least 1,284 dropped");
    expect(pill.name).toBe("Qadi devtools: 12 allowed, 3 denied, 0 failed, at least 1,284 dropped. Open with ⌥⇧Q.");
  });

  it("never says 0 dropped when the total is unknown", () => {
    const pill = view(DropTotal.AtLeast({ count: 0 }));

    expect(pill.dropped).toBe("dropped: unknown");
    expect(pill.name).toBe("Qadi devtools: 12 allowed, 3 denied, 0 failed, dropped: unknown. Open with ⌥⇧Q.");
    expect(`${pill.dropped ?? ""} ${pill.name}`).not.toContain("0 dropped");
  });

  it("reads the hint from the toggle key for the platform", () => {
    expect(view(DropTotal.Exact({ count: 0 }), true).hint).toBe("⌥⇧Q");
    expect(view(DropTotal.Exact({ count: 0 }), false).hint).toBe("Alt+Shift+Q");
  });

  it("ends the name with the host's own chord as the platform writes it", () => {
    const own = { code: "KeyD", ctrl: true };
    const drops = DropTotal.Exact({ count: 0 });

    expect(pillView({ allowed: 1, denied: 2, failed: 3, drops, toggleKey: own, isMac: false }).name).toBe(
      "Qadi devtools: 1 allowed, 2 denied, 3 failed. Open with Ctrl+D.",
    );
    expect(pillView({ allowed: 1, denied: 2, failed: 3, drops, toggleKey: own, isMac: true }).name).toBe(
      "Qadi devtools: 1 allowed, 2 denied, 3 failed. Open with ⌃D.",
    );
  });

  it("opens the name with the one word the button's text carries, so the visible label is in the name", () => {
    expect(view(DropTotal.Exact({ count: 0 })).name.startsWith("Qadi")).toBe(true);
  });

  it("groups thousands the same in every locale", () => {
    const pill = view(DropTotal.Exact({ count: 0 }), true, { allowed: 5000, denied: 1234567, failed: 1 });

    expect([pill.allowed, pill.denied, pill.failed]).toEqual(["5,000", "1,234,567", "1"]);
    expect(pill.name).toBe("Qadi devtools: 5,000 allowed, 1,234,567 denied, 1 failed. Open with ⌥⇧Q.");
  });
});
