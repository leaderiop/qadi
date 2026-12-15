/**
 * The overlay outside the dock's root, and the stylesheet rules that make it harmless to the page
 * (DVISL-07, ADR-QD-242, T-122-33).
 *
 * happy-dom computes no layout and applies no adopted sheet to computed styles, so each visual
 * contract is held two ways: the text `ISLAND_CSS` ships is read through `declarationsOf`, and the
 * element is asserted to carry the class that rule is on. The computed values in a real browser
 * are plan 28's Chromium check.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as Scope from "effect/Scope";
import { makeExternalStore } from "@qadi/devtools";
import { afterEach, vi } from "vitest";
import { acquireOverlay } from "../../src/lens/Overlay.ts";
import type { DrawnBox, Overlay } from "../../src/lens/Overlay.ts";
import type { ThemeChoice } from "../../src/Options.ts";
import { ISLAND_CSS } from "../../src/styles/Stylesheet.ts";
import { declarationsOf } from "../styles/cssRule.ts";

afterEach(() => {
  vi.restoreAllMocks();
  document.body.innerHTML = "";
});

const one = (fields: Partial<DrawnBox> = {}): DrawnBox => ({
  box: { id: "g1", top: 100, left: 20, width: 40, height: 30, empty: false },
  state: "Allowed",
  hovered: false,
  picked: false,
  flashing: false,
  ...fields,
});

const acquire = (theme = makeExternalStore<ThemeChoice>("system")) => {
  const scope = Scope.makeUnsafe();
  const overlay = Effect.runSync(
    acquireOverlay({ document, theme, nonce: undefined }).pipe(Scope.provide(scope)),
  );
  return { overlay, theme, close: () => Effect.runSync(Scope.close(scope, Exit.void)) };
};

const boxOf = (overlay: Overlay, id = "g1"): Element | null => overlay.root.querySelector(`[data-qadi-lens="${id}"]`);

const rule = (selector: string, media?: string) => declarationsOf(ISLAND_CSS, selector, media === undefined ? {} : { media });

describe("the overlay host", () => {
  it("is one host on body with its own open root, the island's sheet and a container carrying qd-lens-overlay", () => {
    const { overlay } = acquire();

    assert.strictEqual(overlay.host.parentElement, document.body);
    assert.isTrue(overlay.host.classList.contains("qd-lens-host"));
    assert.strictEqual(overlay.host.shadowRoot, overlay.root);
    assert.strictEqual(overlay.root.adoptedStyleSheets.length, 1);
    const container = overlay.root.querySelector(".qd-lens-overlay");
    assert.isNotNull(container);
    assert.isTrue(container?.contains(overlay.popover));
    assert.isTrue(container?.contains(overlay.legend));
  });

  it("carries the dock's data-theme and follows it, and system leaves it absent", () => {
    const { overlay, theme } = acquire(makeExternalStore<ThemeChoice>("dark"));
    assert.strictEqual(overlay.host.getAttribute("data-theme"), "dark");
    theme.set("light");
    assert.strictEqual(overlay.host.getAttribute("data-theme"), "light");
    theme.set("system");
    assert.isFalse(overlay.host.hasAttribute("data-theme"));
  });

  it("falls back to position: fixed with the maximum z-index where the platform has no popover", () => {
    const { overlay } = acquire();
    assert.isTrue(overlay.root.querySelector(".qd-lens-overlay")?.classList.contains("qd-lens-overlay--fallback"));
    assert.isFalse(overlay.host.hasAttribute("popover"));
  });

  it("is shown as a manual popover in the top layer where the platform has one, and then needs no fallback", () => {
    const shown = vi.fn();
    Object.defineProperty(HTMLElement.prototype, "showPopover", { value: shown, configurable: true });
    try {
      const { overlay } = acquire();
      assert.strictEqual(overlay.host.getAttribute("popover"), "manual");
      assert.strictEqual(shown.mock.calls.length, 1);
      assert.isFalse(overlay.root.querySelector(".qd-lens-overlay")?.classList.contains("qd-lens-overlay--fallback"));
    } finally {
      Reflect.deleteProperty(HTMLElement.prototype, "showPopover");
    }
  });

  it("is removed from body, with its root, when its scope closes", () => {
    const { overlay, close } = acquire();
    overlay.draw([one()]);
    close();
    assert.isFalse(document.body.contains(overlay.host));
    assert.strictEqual(document.body.querySelectorAll(".qd-lens-host").length, 0);
  });

  it("has a hidden aria-hidden legend and a popover container carrying their classes", () => {
    const { overlay } = acquire();
    assert.isTrue(overlay.legend.classList.contains("qd-lens-legend"));
    assert.isTrue(overlay.legend.hidden);
    assert.strictEqual(overlay.legend.getAttribute("aria-hidden"), "true");
    assert.include(overlay.legend.textContent, "Esc exits");
    assert.isTrue(overlay.popover.classList.contains("qd-lens-popover"));
  });
});

describe("a box's classes", () => {
  it("carries qd-lens-box and exactly one verdict class: Pending and Rechecking read as one", () => {
    const { overlay } = acquire();
    const expected: ReadonlyArray<readonly [DrawnBox["state"], string]> = [
      ["Allowed", "qd-lens-box--allowed"],
      ["Denied", "qd-lens-box--denied"],
      ["Pending", "qd-lens-box--checking"],
      ["Rechecking", "qd-lens-box--checking"],
      ["Failed", "qd-lens-box--failed"],
    ];
    for (const [state, verdict] of expected) {
      overlay.draw([one({ state })]);
      assert.deepStrictEqual([...(boxOf(overlay)?.classList ?? [])], ["qd-lens-box", verdict], state);
    }
  });

  it("adds hovered, picked, flash and empty only for what is so, and a chip only for the hovered box", () => {
    const { overlay } = acquire();
    overlay.draw([one({ hovered: true, picked: true, flashing: true, state: "Denied" })]);
    const marked = boxOf(overlay);
    assert.deepStrictEqual(
      [...(marked?.classList ?? [])],
      ["qd-lens-box", "qd-lens-box--denied", "qd-lens-box--hovered", "qd-lens-box--picked", "qd-lens-box--flash"],
    );
    assert.strictEqual(marked?.querySelector(".qd-lens-chip")?.textContent, "Denied");

    overlay.draw([one({ box: { id: "g1", top: 0, left: 0, width: 0, height: 0, empty: true } })]);
    const plain = boxOf(overlay);
    assert.deepStrictEqual([...(plain?.classList ?? [])], ["qd-lens-box", "qd-lens-box--allowed", "qd-lens-box--empty"]);
    assert.isNull(plain?.querySelector(".qd-lens-chip"));
  });

  it("words the chip by the verdict and moves it below a box with no room above", () => {
    const { overlay } = acquire();
    overlay.draw([one({ hovered: true, state: "Rechecking" })]);
    assert.strictEqual(boxOf(overlay)?.querySelector(".qd-lens-chip")?.textContent, "Checking");
    assert.isFalse(boxOf(overlay)?.querySelector(".qd-lens-chip")?.classList.contains("qd-lens-chip--below"));

    overlay.draw([one({ hovered: true, state: "Failed", box: { id: "g1", top: 10, left: 0, width: 5, height: 5, empty: false } })]);
    assert.strictEqual(boxOf(overlay)?.querySelector(".qd-lens-chip")?.textContent, "Failed");
    assert.isTrue(boxOf(overlay)?.querySelector(".qd-lens-chip")?.classList.contains("qd-lens-chip--below"));
  });

  it("draws a gate again after it was removed, in a new element", () => {
    const { overlay } = acquire();
    overlay.draw([one()]);
    overlay.draw([]);
    assert.isNull(boxOf(overlay));
    overlay.draw([one()]);
    assert.isNotNull(boxOf(overlay));
    assert.strictEqual(overlay.root.querySelectorAll("[data-qadi-lens]").length, 1);
  });

  it("puts the chip above a box 24 px or more from the top and below one nearer", () => {
    const { overlay } = acquire();
    const at = (top: number) =>
      overlay.draw([one({ hovered: true, box: { id: "g1", top, left: 0, width: 5, height: 5, empty: false } })]);
    at(24);
    assert.isFalse(boxOf(overlay)?.querySelector(".qd-lens-chip")?.classList.contains("qd-lens-chip--below"));
    at(23);
    assert.isTrue(boxOf(overlay)?.querySelector(".qd-lens-chip")?.classList.contains("qd-lens-chip--below"));
  });

  it("draws in a document that has no window, with no scroll to subtract", () => {
    const detached = document.implementation.createHTMLDocument("");
    const scope = Scope.makeUnsafe();
    const overlay = Effect.runSync(
      acquireOverlay({ document: detached, theme: makeExternalStore<ThemeChoice>("system"), nonce: undefined }).pipe(
        Scope.provide(scope),
      ),
    );
    overlay.draw([one()]);
    const element = overlay.root.querySelector("[data-qadi-lens]");
    assert.strictEqual(element instanceof HTMLElement && element.style.getPropertyValue("--qd-y"), "100px");
    Effect.runSync(Scope.close(scope, Exit.void));
  });

  it("moves the shown legend down to the page's bottom edge while the top centre would cover an outlined box, and back once none does (NEW-17)", () => {
    const dockElement = document.createElement("div");
    const scope = Scope.makeUnsafe();
    const overlay = Effect.runSync(
      acquireOverlay({ document, theme: makeExternalStore<ThemeChoice>("system"), nonce: undefined, dock: () => dockElement }).pipe(Scope.provide(scope)),
    );
    overlay.legend.hidden = false;
    const { innerWidth: width, innerHeight: height } = window;
    // The chip is 32 px tall, 8 px down at the top centre; low, it sits where the overlay wrote its top.
    vi.spyOn(overlay.legend, "getBoundingClientRect").mockImplementation(() => {
      const low = overlay.legend.classList.contains("qd-lens-legend--low");
      const y = low ? parseFloat(overlay.legend.style.getPropertyValue("--qd-legend-top")) : 8;
      return DOMRect.fromRect({ x: 100, y, width: width - 200, height: 32 });
    });
    // A bottom dock 320 px tall, across the whole width.
    let dockRect = DOMRect.fromRect({ x: 0, y: height - 320, width, height: 320 });
    vi.spyOn(dockElement, "getBoundingClientRect").mockImplementation(() => dockRect);
    const box = (id: string, top: number): DrawnBox => one({ box: { id, top, left: width / 2, width: 60, height: 30, empty: false } });
    const under = box("under", 20);

    overlay.draw([under, box("aside", height / 2 - 100)]);
    assert.isTrue(overlay.legend.classList.contains("qd-lens-legend--low"));
    assert.strictEqual(overlay.legend.style.getPropertyValue("--qd-legend-top"), `${String(height - 320 - 8 - 32)}px`);
    overlay.draw([box("aside", height / 2 - 100)]);
    assert.isFalse(overlay.legend.classList.contains("qd-lens-legend--low"));
    assert.strictEqual(overlay.legend.style.getPropertyValue("--qd-legend-top"), "");
    // A box at the low place too keeps the legend at the top, where the contract puts it.
    overlay.draw([under, box("low", height - 360)]);
    assert.isFalse(overlay.legend.classList.contains("qd-lens-legend--low"));
    // A side dock leaves the bottom of the viewport free.
    dockRect = DOMRect.fromRect({ x: width - 300, y: 0, width: 300, height });
    overlay.draw([under]);
    assert.strictEqual(overlay.legend.style.getPropertyValue("--qd-legend-top"), `${String(height - 8 - 32)}px`);
    // A hidden legend covers nothing and is not moved.
    overlay.legend.hidden = true;
    overlay.draw([under]);
    assert.isFalse(overlay.legend.classList.contains("qd-lens-legend--low"));
    Effect.runSync(Scope.close(scope, Exit.void));
  });

  it("the moved legend's top is the height the overlay wrote, through the CSSOM (NEW-17)", () => {
    assert.strictEqual(rule(".qd-lens-legend--low").get("top"), "var(--qd-legend-top)");
  });

  it("keeps the element of a gate that stays, so a running flash is not restarted by a redraw", () => {
    const { overlay } = acquire();
    overlay.draw([one({ flashing: true })]);
    const before = boxOf(overlay);
    overlay.draw([one({ flashing: true, box: { id: "g1", top: 5, left: 5, width: 40, height: 30, empty: false } })]);
    assert.strictEqual(boxOf(overlay), before);
  });
});

describe("the lens rules in ISLAND_CSS (T-122-33: nothing but the popover takes a pointer)", () => {
  it("the overlay container is fixed over the viewport and takes no pointer; the fallback holds the maximum z-index", () => {
    const container = rule(".qd-lens-overlay");
    assert.strictEqual(container.get("position"), "fixed");
    assert.strictEqual(container.get("inset"), "0");
    assert.strictEqual(container.get("pointer-events"), "none");
    assert.strictEqual(rule(".qd-lens-overlay--fallback").get("z-index"), "2147483647");
  });

  it("a box is fixed, placed by the four custom properties, takes no pointer, and has a 2px outline 2px out with a halo ring", () => {
    const box = rule(".qd-lens-box");
    assert.strictEqual(box.get("position"), "fixed");
    assert.strictEqual(box.get("left"), "var(--qd-x)");
    assert.strictEqual(box.get("top"), "var(--qd-y)");
    assert.strictEqual(box.get("width"), "var(--qd-w)");
    assert.strictEqual(box.get("height"), "var(--qd-h)");
    assert.strictEqual(box.get("pointer-events"), "none");
    assert.strictEqual(box.get("outline-width"), "2px");
    assert.strictEqual(box.get("outline-offset"), "2px");
    assert.strictEqual(box.get("box-shadow"), "inset 0 0 0 1px var(--qd-halo)");
  });

  it("each verdict has its line style and colour: solid allow, dashed deny, dotted warn, double 3px warn", () => {
    const allowed = rule(".qd-lens-box--allowed");
    assert.strictEqual(allowed.get("outline-style"), "solid");
    assert.strictEqual(allowed.get("outline-color"), "var(--qd-allow)");
    const denied = rule(".qd-lens-box--denied");
    assert.strictEqual(denied.get("outline-style"), "dashed");
    assert.strictEqual(denied.get("outline-color"), "var(--qd-deny)");
    const checking = rule(".qd-lens-box--checking");
    assert.strictEqual(checking.get("outline-style"), "dotted");
    assert.strictEqual(checking.get("outline-color"), "var(--qd-warn)");
    const failed = rule(".qd-lens-box--failed");
    assert.strictEqual(failed.get("outline-style"), "double");
    assert.strictEqual(failed.get("outline-width"), "3px");
    assert.strictEqual(failed.get("outline-color"), "var(--qd-warn)");
  });

  it("the hovered and the picked box are 1px thicker, and a failed one stays 1px thicker than its own 3px", () => {
    assert.strictEqual(rule(".qd-lens-box--hovered").get("outline-width"), "3px");
    assert.strictEqual(rule(".qd-lens-box--picked").get("outline-width"), "3px");
    assert.strictEqual(rule(".qd-lens-box--failed.qd-lens-box--hovered").get("outline-width"), "4px");
    assert.strictEqual(rule(".qd-lens-box--failed.qd-lens-box--picked").get("outline-width"), "4px");
  });

  it("a caret box is filled with the verdict colour, the same line colour as a box", () => {
    assert.strictEqual(rule(".qd-lens-box--empty").get("background"), "var(--qd-verdict)");
    assert.strictEqual(rule(".qd-lens-box--allowed").get("--qd-verdict"), "var(--qd-allow)");
  });

  it("the label chip is 11px, 600, the surface fill, a 1px border in the verdict colour", () => {
    const chip = rule(".qd-lens-chip");
    assert.strictEqual(chip.get("font-size"), "11px");
    assert.strictEqual(chip.get("font-weight"), "600");
    assert.strictEqual(chip.get("background"), "var(--qd-surface)");
    assert.strictEqual(chip.get("border"), "1px solid var(--qd-verdict)");
    assert.strictEqual(chip.get("color"), "var(--qd-text)");
  });

  it("the legend chip is raised, with a 1px strong border, 8px by 12px padding, 12px text, 90vw wide at most and the shadow", () => {
    const legend = rule(".qd-lens-legend");
    assert.strictEqual(legend.get("background"), "var(--qd-raised)");
    assert.strictEqual(legend.get("border"), "1px solid var(--qd-border-strong)");
    assert.strictEqual(legend.get("padding"), "var(--qd-space-sm) var(--qd-space-md)");
    assert.strictEqual(legend.get("font-size"), "12px");
    assert.strictEqual(legend.get("max-width"), "90vw");
    assert.strictEqual(legend.get("box-shadow"), "var(--qd-shadow)");
    assert.strictEqual(legend.get("pointer-events"), "none");
  });

  it("only the popover container takes pointer events", () => {
    assert.strictEqual(rule(".qd-lens-popover").get("pointer-events"), "auto");
    for (const selector of [".qd-lens-overlay", ".qd-lens-box", ".qd-lens-legend"]) {
      assert.strictEqual(rule(selector).get("pointer-events"), "none", selector);
    }
  });

  it("under forced colours the outline colours are CanvasText or Highlight and the line styles are kept", () => {
    const forced = "(forced-colors: active)";
    const styles = {
      ".qd-lens-box--allowed": "solid",
      ".qd-lens-box--denied": "dashed",
      ".qd-lens-box--checking": "dotted",
      ".qd-lens-box--failed": "double",
    };
    for (const [selector, style] of Object.entries(styles)) {
      const declared = rule(selector, forced);
      assert.include(["CanvasText", "Highlight"], declared.get("outline-color"), selector);
      assert.strictEqual(declared.get("outline-style"), style, selector);
    }
  });
});
