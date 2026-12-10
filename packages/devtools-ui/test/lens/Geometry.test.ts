/**
 * The lens's geometry: every DOM call the island makes to find a guard on the page and to draw
 * over it (DVISL-07, ADR-QD-242).
 *
 * The cases of `@qadi/devtools`'s `react/Lens.test.ts` are here with their titles and geometry
 * values unchanged (owner approval row 7, 2026-12-05); only where a case placed an overlay on
 * `document.body` through a style attribute string does it read the overlay root and its CSSOM
 * properties instead, and only where it stubbed `document.elementFromPoint` does it stub
 * `elementsFromPoint`, the call the island's hit test now makes. The summary of plan 122-13 lists
 * each change.
 *
 * happy-dom performs **no layout**, so every rect it reports is zero. What is asserted is the
 * *plumbing* (which elements are found, what is drawn, what is cleaned up, and which instance a
 * point resolves to), never a measured pixel. `boxOf` is exercised against a stub whose rect
 * returns numbers, the only way to assert the arithmetic without a browser.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Scope from "effect/Scope";
import { makeExternalStore } from "@qadi/devtools";
import { afterEach } from "vitest";
import {
  BANNER_BLOCK_PROPERTY,
  CLOSED_ROOT_REASON,
  HEADLESS_REASON,
  Locatability,
  bannerInsetOf,
  boxOf,
  boxesOf,
  gateIdAt,
  gateIdOfClick,
  isMeasurable,
  locatability,
  popoverPosition,
} from "../../src/lens/Geometry.ts";
import type { GateBox } from "../../src/lens/Geometry.ts";
import { acquireOverlay } from "../../src/lens/Overlay.ts";
import type { DrawnBox, Overlay } from "../../src/lens/Overlay.ts";
import type { ThemeChoice } from "../../src/Options.ts";
import { hitting, markerInShadow, measuring } from "../support/lensPage.ts";

afterEach(() => {
  document.body.innerHTML = "";
});

const box = (fields: Partial<GateBox>): GateBox => ({
  id: "g1",
  top: 0,
  left: 0,
  width: 10,
  height: 10,
  empty: false,
  ...fields,
});

const drawn = (fields: Partial<GateBox>): DrawnBox => ({
  box: box(fields),
  state: "Allowed",
  hovered: false,
  picked: false,
  flashing: false,
});

/** The overlay, acquired in a scope of its own that the test never needs to close. */
const acquired = (): Overlay =>
  Effect.runSync(
    acquireOverlay({ document, theme: makeExternalStore<ThemeChoice>("system"), nonce: undefined }).pipe(
      Scope.provide(Scope.makeUnsafe()),
    ),
  );

const boxesIn = (overlay: Overlay): ReadonlyArray<Element> => [...overlay.root.querySelectorAll("[data-qadi-lens]")];

/** A marker whose contents measure to a known rect, on the prototype, restored by the caller. */
const markerMeasuring = (rect: { top: number; left: number; width: number; height: number }) => {
  const element = document.createElement("span");
  document.body.appendChild(element);
  return { element, restore: measuring(rect) };
};

describe("isMeasurable", () => {
  it("accepts an element", () => {
    assert.isTrue(isMeasurable(document.createElement("span")));
  });

  it("rejects the absent element a hook carries", () => {
    // A hook has no node of its own, so this is the ordinary case rather than
    // a fault — the lens must skip it, not throw on it.
    assert.isFalse(isMeasurable(undefined));
    assert.isFalse(isMeasurable(null));
  });

  it("rejects a value that merely looks like one", () => {
    assert.isFalse(isMeasurable({ ownerDocument: null }));
    assert.isFalse(isMeasurable("span"));
  });
});

describe("boxOf", () => {
  it("measures the marker's CONTENTS, not the marker", () => {
    // The property the whole design rests on: `display: contents` generates no
    // box, so `element.getBoundingClientRect()` is zeros. A lens built on that
    // would draw every overlay in the top-left corner.
    const stub = markerMeasuring({ top: 40, left: 20, width: 100, height: 30 });
    try {
      const found = boxOf("g1", stub.element);
      assert.strictEqual(found?.top, 40);
      assert.strictEqual(found?.left, 20);
      assert.strictEqual(found?.width, 100);
      assert.strictEqual(found?.height, 30);
      assert.isFalse(found?.empty);
    } finally {
      stub.restore();
    }
  });

  it("adds scroll offsets, so a box stays with its element", () => {
    const stub = markerMeasuring({ top: 10, left: 5, width: 1, height: 1 });
    const view = window;
    const scrollX = Object.getOwnPropertyDescriptor(view, "scrollX");
    const scrollY = Object.getOwnPropertyDescriptor(view, "scrollY");
    Object.defineProperty(view, "scrollX", { value: 100, configurable: true });
    Object.defineProperty(view, "scrollY", { value: 200, configurable: true });

    try {
      const found = boxOf("g1", stub.element);
      // Document coordinates; the overlay subtracts the scroll again for its fixed boxes.
      assert.strictEqual(found?.top, 210);
      assert.strictEqual(found?.left, 105);
    } finally {
      if (scrollX !== undefined) Object.defineProperty(view, "scrollX", scrollX);
      if (scrollY !== undefined) Object.defineProperty(view, "scrollY", scrollY);
      stub.restore();
    }
  });

  it("REPORTS A GUARD THAT RENDERED NOTHING, rather than skipping it", () => {
    // The case the lens exists for. A zero-area rect is a place with no thing
    // in it, and pointing at it is the answer to "why is this button missing".
    const stub = markerMeasuring({ top: 12, left: 8, width: 0, height: 0 });
    try {
      const found = boxOf("g1", stub.element);
      assert.isTrue(found?.empty);
      assert.strictEqual(found?.top, 12);
    } finally {
      stub.restore();
    }
  });
});

describe("boxOf, the edges of what it measures", () => {
  it("measures a range over the marker's contents and no other node", () => {
    const element = document.createElement("span");
    document.body.appendChild(element);
    const selected: Array<Node> = [];
    const original = Range.prototype.selectNodeContents;
    Range.prototype.selectNodeContents = function (this: Range, node: Node): void {
      selected.push(node);
      original.call(this, node);
    };
    try {
      boxOf("g1", element);
    } finally {
      Range.prototype.selectNodeContents = original;
    }
    assert.deepStrictEqual(selected, [element]);
  });

  it("is empty only when both sides are zero: a line or a column is still a thing", () => {
    for (const [width, height, empty] of [
      [0, 0, true],
      [0, 5, false],
      [5, 0, false],
      [5, 5, false],
    ] as const) {
      const stub = markerMeasuring({ top: 0, left: 0, width, height });
      try {
        assert.strictEqual(boxOf("g1", stub.element)?.empty, empty, `${String(width)} by ${String(height)}`);
      } finally {
        stub.restore();
      }
    }
  });

  it("measures nothing for a node whose document has no window, and boxesOf skips it", () => {
    const detached = document.implementation.createHTMLDocument("");
    const element = detached.createElement("span");
    detached.body.appendChild(element);
    assert.isNull(detached.defaultView);
    assert.isUndefined(boxOf("g1", element));
    assert.deepStrictEqual(boxesOf([{ id: "g1", element }]), []);
  });
});

describe("boxesOf", () => {
  it("skips the instances it cannot measure", () => {
    const element = document.createElement("span");
    document.body.appendChild(element);

    const boxes = boxesOf([{ id: "a", element }, { id: "b" }, { id: "c", element: undefined }]);
    assert.deepStrictEqual(
      boxes.map((one) => one.id),
      ["a"],
    );
  });

  it("measures nothing for an empty list", () => {
    assert.deepStrictEqual(boxesOf([]), []);
  });
});

describe("drawing over the boxes", () => {
  it("draws one overlay per box", () => {
    const overlay = acquired();
    overlay.draw([drawn({ id: "a" }), drawn({ id: "b" })]);
    assert.strictEqual(boxesIn(overlay).length, 2);
  });

  it("never intercepts the page's own input", () => {
    // A lens that swallowed a click would change what it is debugging. The rule is the
    // stylesheet's (`Overlay.test.ts` pins its text); what is held here is that the box carries
    // the class the rule is on and no inline override of it.
    const overlay = acquired();
    overlay.draw([drawn({})]);
    const element = boxesIn(overlay)[0];
    assert.isTrue(element?.classList.contains("qd-lens-box"));
    assert.isFalse((element?.getAttribute("style") ?? "").includes("pointer-events"));
  });

  it("is scenery, so it is hidden from assistive technology", () => {
    const overlay = acquired();
    overlay.draw([drawn({})]);
    assert.strictEqual(boxesIn(overlay)[0]?.getAttribute("aria-hidden"), "true");
  });

  it("gives an empty guard a caret rather than a zero-sized box", () => {
    // A 0×0 overlay draws nothing at all, which would report "found it" and
    // show the reader the same blank space they were already looking at.
    const overlay = acquired();
    overlay.draw([drawn({ width: 0, height: 0, empty: true })]);
    const element = boxesIn(overlay)[0];
    const style = element instanceof HTMLElement ? element.style : undefined;

    assert.strictEqual(style?.getPropertyValue("--qd-w"), "2px");
    assert.strictEqual(style?.getPropertyValue("--qd-h"), "16px");
    // Distinguished by colour too: this is not the same finding as a box.
    assert.isTrue(element?.classList.contains("qd-lens-box--empty"));
  });

  it("REPLACES what it drew before, rather than stacking", () => {
    const overlay = acquired();
    overlay.draw([drawn({ id: "a" }), drawn({ id: "b" })]);
    overlay.draw([drawn({ id: "c" })]);

    const overlays = boxesIn(overlay);
    assert.strictEqual(overlays.length, 1);
    assert.strictEqual(overlays[0]?.getAttribute("data-qadi-lens"), "c");
  });

  it("clears with an empty list, so there is no separate teardown to forget", () => {
    const overlay = acquired();
    overlay.draw([drawn({})]);
    overlay.draw([]);
    assert.strictEqual(boxesIn(overlay).length, 0);
  });

  it("positions in the viewport, from the document coordinates the box holds", () => {
    const overlay = acquired();
    overlay.draw([drawn({ top: 40, left: 20, width: 100, height: 30 })]);
    const element = boxesIn(overlay)[0];
    const style = element instanceof HTMLElement ? element.style : undefined;

    assert.strictEqual(style?.getPropertyValue("--qd-y"), "40px");
    assert.strictEqual(style?.getPropertyValue("--qd-x"), "20px");
    assert.strictEqual(style?.getPropertyValue("--qd-w"), "100px");
    assert.strictEqual(style?.getPropertyValue("--qd-h"), "30px");
  });

  it("subtracts the scroll from the document coordinates, because a box is fixed to the viewport", () => {
    const overlay = acquired();
    const scrollX = Object.getOwnPropertyDescriptor(window, "scrollX");
    const scrollY = Object.getOwnPropertyDescriptor(window, "scrollY");
    Object.defineProperty(window, "scrollX", { value: 100, configurable: true });
    Object.defineProperty(window, "scrollY", { value: 200, configurable: true });
    try {
      overlay.draw([drawn({ top: 210, left: 105 })]);
      const element = boxesIn(overlay)[0];
      const style = element instanceof HTMLElement ? element.style : undefined;
      assert.strictEqual(style?.getPropertyValue("--qd-y"), "10px");
      assert.strictEqual(style?.getPropertyValue("--qd-x"), "5px");
    } finally {
      if (scrollX !== undefined) Object.defineProperty(window, "scrollX", scrollX);
      if (scrollY !== undefined) Object.defineProperty(window, "scrollY", scrollY);
    }
  });
});

describe("clearing the boxes", () => {
  it("removes every overlay", () => {
    const overlay = acquired();
    overlay.draw([drawn({ id: "a" }), drawn({ id: "b" })]);
    overlay.clear();
    assert.strictEqual(boxesIn(overlay).length, 0);
  });

  it("leaves the page's own elements alone", () => {
    const own = document.createElement("div");
    own.id = "app";
    document.body.appendChild(own);

    const overlay = acquired();
    overlay.draw([drawn({})]);
    overlay.clear();
    assert.isNotNull(document.getElementById("app"));
  });

  it("is safe when nothing was drawn", () => {
    const overlay = acquired();
    overlay.clear();
    assert.strictEqual(boxesIn(overlay).length, 0);
  });
});

describe("gateIdAt", () => {
  /** happy-dom has no hit testing, so the point lookup is stubbed. */
  const pointingAt = (element: Element | null) => hitting(document, element === null ? [] : [element]);

  it("finds the guard the point is inside", () => {
    const marker = document.createElement("span");
    const child = document.createElement("button");
    marker.appendChild(child);
    document.body.appendChild(marker);

    const restore = pointingAt(child);
    try {
      assert.strictEqual(gateIdAt(document, 1, 1, [{ id: "g1", element: marker }]), "g1");
    } finally {
      restore();
    }
  });

  it("MATCHES BY IDENTITY, not by the data attribute", () => {
    // The attribute is for a person reading the DOM. Making it the lookup would
    // put a string contract between two packages that do not import each other,
    // which is the silent failure ADR-QD-052 was written about. An element
    // carrying the attribute but not registered must not be found.
    const impostor = document.createElement("span");
    impostor.setAttribute("data-qadi-gate", "g1");
    document.body.appendChild(impostor);

    const restore = pointingAt(impostor);
    try {
      assert.isUndefined(gateIdAt(document, 1, 1, [{ id: "g1", element: undefined }]));
    } finally {
      restore();
    }
  });

  it("picks the NEAREST guard where they nest", () => {
    // The innermost is what decided whether this control is here, and is what
    // a reader pointing at it means.
    const outer = document.createElement("div");
    const inner = document.createElement("span");
    const leaf = document.createElement("button");
    inner.appendChild(leaf);
    outer.appendChild(inner);
    document.body.appendChild(outer);

    const restore = pointingAt(leaf);
    try {
      assert.strictEqual(
        gateIdAt(document, 1, 1, [
          { id: "outer", element: outer },
          { id: "inner", element: inner },
        ]),
        "inner",
      );
    } finally {
      restore();
    }
  });

  it("finds nothing where the point is outside every guard", () => {
    const stray = document.createElement("p");
    document.body.appendChild(stray);

    const restore = pointingAt(stray);
    try {
      assert.isUndefined(gateIdAt(document, 1, 1, [{ id: "g1", element: document.createElement("span") }]));
    } finally {
      restore();
    }
  });

  it("finds nothing where the point hits nothing at all", () => {
    const restore = pointingAt(null);
    try {
      assert.isUndefined(gateIdAt(document, 1, 1, [{ id: "g1", element: document.body }]));
    } finally {
      restore();
    }
  });
});

describe("hit testing through open shadow roots (DVISL-07)", () => {
  it("descends an open root with its own elementsFromPoint to the innermost element, and walks up through the host", () => {
    const { host, root, marker } = markerInShadow();
    const control = document.createElement("button");
    marker.appendChild(control);
    const undoDocument = hitting(document, [host, document.body]);
    const undoRoot = hitting(root, [control, marker]);
    try {
      assert.strictEqual(gateIdAt(document, 1, 1, [{ id: "inner", element: marker }]), "inner");
      // A guard that wraps the host in the page's own tree is found by the walk through the host.
      assert.strictEqual(gateIdAt(document, 1, 1, [{ id: "wrapper", element: document.body }]), "wrapper");
    } finally {
      undoRoot();
      undoDocument();
    }
  });

  it("descends two nested open roots", () => {
    const { host, root } = markerInShadow();
    const innerHost = document.createElement("div");
    root.appendChild(innerHost);
    const innerRoot = innerHost.attachShadow({ mode: "open" });
    const deep = document.createElement("i");
    innerRoot.appendChild(deep);
    const undo = [hitting(document, [host]), hitting(root, [innerHost]), hitting(innerRoot, [deep])];
    try {
      assert.strictEqual(gateIdAt(document, 1, 1, [{ id: "deep", element: deep }]), "deep");
    } finally {
      undo.forEach((restore) => restore());
    }
  });

  it("does not loop where a root answers its own host again", () => {
    const { host, root } = markerInShadow();
    const undo = [hitting(document, [host]), hitting(root, [host])];
    try {
      assert.strictEqual(gateIdAt(document, 1, 1, [{ id: "host", element: host }]), "host");
    } finally {
      undo.forEach((restore) => restore());
    }
  });

  it("finds the host where the point hits nothing inside its root", () => {
    const { host, root } = markerInShadow();
    const undo = [hitting(document, [host]), hitting(root, [])];
    try {
      assert.strictEqual(gateIdAt(document, 1, 1, [{ id: "host", element: host }]), "host");
    } finally {
      undo.forEach((restore) => restore());
    }
  });

  it("does not enter a closed root: the host answers", () => {
    const host = document.createElement("div");
    document.body.appendChild(host);
    const closed = host.attachShadow({ mode: "closed" });
    const inside = document.createElement("span");
    closed.appendChild(inside);
    const undo = hitting(document, [host]);
    try {
      assert.strictEqual(gateIdAt(document, 1, 1, [{ id: "inside", element: inside }]), undefined);
      assert.strictEqual(gateIdAt(document, 1, 1, [{ id: "host", element: host }]), "host");
    } finally {
      undo();
    }
  });

  it("answers nothing for a point over a skipped root, even when the dock sits inside a guard", () => {
    // A dock mounted inside a guarded subtree: a pointer over the dock must not pick that guard.
    const wrapper = document.createElement("div");
    document.body.appendChild(wrapper);
    const dockHost = document.createElement("div");
    wrapper.appendChild(dockHost);
    const dockRoot = dockHost.attachShadow({ mode: "open" });
    const undo = [hitting(document, [dockHost, wrapper, document.body]), hitting(dockRoot, [])];
    try {
      const instances = [{ id: "wrapper", element: wrapper }];
      assert.strictEqual(gateIdAt(document, 1, 1, instances), "wrapper");
      assert.isUndefined(gateIdAt(document, 1, 1, instances, [dockRoot]));
    } finally {
      undo.forEach((restore) => restore());
    }
  });
});

describe("gateIdOfClick through shadow roots", () => {
  it("places a keyboard click by composedPath()[0], the real target inside an open root, and not by its retargeted host", () => {
    const { host, marker } = markerInShadow();
    const control = document.createElement("button");
    marker.appendChild(control);
    const instances = [{ id: "g1", element: marker }];
    const click = { detail: 0, target: host, clientX: 0, clientY: 0, composedPath: () => [control, marker, host] };
    assert.strictEqual(gateIdOfClick(document, click, instances), "g1");
    assert.isUndefined(gateIdOfClick(document, { ...click, composedPath: () => [host] }, instances));
  });

  it("answers nothing for a keyboard click made inside a skipped root", () => {
    const wrapper = document.createElement("div");
    document.body.appendChild(wrapper);
    const dockHost = document.createElement("div");
    wrapper.appendChild(dockHost);
    const dockRoot = dockHost.attachShadow({ mode: "open" });
    const button = document.createElement("button");
    dockRoot.appendChild(button);
    const click = { detail: 0, target: dockHost, clientX: 0, clientY: 0, composedPath: () => [button, dockHost] };
    const instances = [{ id: "wrapper", element: wrapper }];
    assert.strictEqual(gateIdOfClick(document, click, instances), "wrapper");
    assert.isUndefined(gateIdOfClick(document, click, instances, [dockRoot]));
  });
});

describe("locatability", () => {
  it("is Locatable for a marker in the page and for one in an open shadow root", () => {
    const plain = document.createElement("span");
    document.body.appendChild(plain);
    const { marker } = markerInShadow();
    assert.isTrue(Locatability.$is("Locatable")(locatability({ element: plain })));
    assert.isTrue(Locatability.$is("Locatable")(locatability({ element: marker })));
  });

  it("is NotLocatable, headless, for a gate with no node of its own (a hook, or an Effect UI gate)", () => {
    const found = locatability({ element: undefined });
    assert.deepStrictEqual(found, Locatability.NotLocatable({ reason: HEADLESS_REASON }));
    assert.include(HEADLESS_REASON, "headless");
    assert.include(HEADLESS_REASON, "no node of its own");
    assert.deepStrictEqual(locatability({}), found);
  });

  it("is NotLocatable, with the closed-root reason, for a marker inside a closed shadow root, at any depth", () => {
    const host = document.createElement("div");
    document.body.appendChild(host);
    const closed = host.attachShadow({ mode: "closed" });
    const inside = document.createElement("span");
    closed.appendChild(inside);
    const nestedHost = document.createElement("div");
    closed.appendChild(nestedHost);
    const open = nestedHost.attachShadow({ mode: "open" });
    const nested = document.createElement("span");
    open.appendChild(nested);

    assert.strictEqual(CLOSED_ROOT_REASON, "not locatable: inside a closed shadow root");
    assert.deepStrictEqual(locatability({ element: inside }), Locatability.NotLocatable({ reason: CLOSED_ROOT_REASON }));
    assert.deepStrictEqual(locatability({ element: nested }), Locatability.NotLocatable({ reason: CLOSED_ROOT_REASON }));
  });

  it("gets no box for a gate inside a closed root, and one for its open neighbour", () => {
    const host = document.createElement("div");
    document.body.appendChild(host);
    const closed = host.attachShadow({ mode: "closed" });
    const inside = document.createElement("span");
    closed.appendChild(inside);
    const { marker } = markerInShadow();

    const boxes = boxesOf([
      { id: "closed", element: inside },
      { id: "open", element: marker },
    ]);
    assert.deepStrictEqual(
      boxes.map((one) => one.id),
      ["open"],
    );
  });
});

describe("popoverPosition", () => {
  const viewport = { width: 1000, height: 800 };
  const size = { width: 280, height: 200 };

  it("sits 8 px below the box, at its left edge", () => {
    assert.deepStrictEqual(popoverPosition({ top: 100, left: 50, width: 60, height: 20 }, size, viewport), {
      top: 128,
      left: 50,
      width: 280,
    });
  });

  it("flips above the box, 8 px clear of it, when below would overflow the viewport", () => {
    // Below would end at 700 + 20 + 8 + 200 = 928 > 792: above is 700 - 8 - 200.
    assert.deepStrictEqual(popoverPosition({ top: 700, left: 50, width: 60, height: 20 }, size, viewport), {
      top: 492,
      left: 50,
      width: 280,
    });
  });

  it("stays below when it just fits and flips when it overflows by one pixel", () => {
    // The viewport is 800 high and the bottom margin 8, so the last allowed bottom edge is 792.
    const fits = popoverPosition({ top: 564, left: 0, width: 10, height: 20 }, size, viewport);
    assert.strictEqual(fits.top, 592);
    const over = popoverPosition({ top: 565, left: 0, width: 10, height: 20 }, size, viewport);
    assert.strictEqual(over.top, 357);
  });

  it("clamps to 8 px from each viewport edge", () => {
    assert.deepStrictEqual(popoverPosition({ top: 100, left: -40, width: 10, height: 10 }, size, viewport), {
      top: 118,
      left: 8,
      width: 280,
    });
    assert.strictEqual(popoverPosition({ top: 100, left: 990, width: 10, height: 10 }, size, viewport).left, 712);
    // Above and still off the top: held 8 px from it.
    assert.strictEqual(popoverPosition({ top: 10, left: 0, width: 10, height: 10 }, { width: 280, height: 790 }, viewport).top, 8);
  });

  it("holds the popover below the banner's block size when one is on, 8 px under it", () => {
    // Above and still off the top: held 8 px under a 40 px banner, where it was 8 px from the top.
    assert.strictEqual(popoverPosition({ top: 10, left: 0, width: 10, height: 10 }, { width: 280, height: 700 }, viewport, 40).top, 48);
    // Below the box and clear of the banner: the inset moves nothing.
    assert.strictEqual(popoverPosition({ top: 100, left: 50, width: 60, height: 20 }, size, viewport, 40).top, 128);
  });

  it("holds a popover 8 px above the bottom edge when its gate is itself below the viewport", () => {
    // Below overflows, above is still under the fold: the bottom margin wins, 800 - 8 - 200.
    assert.strictEqual(popoverPosition({ top: 900, left: 0, width: 10, height: 10 }, size, viewport).top, 592);
  });

  it("clamps a popover wider than the viewport to 100vw - 16px", () => {
    const narrow = popoverPosition({ top: 0, left: 150, width: 10, height: 10 }, size, { width: 200, height: 800 });
    assert.strictEqual(narrow.width, 184);
    assert.strictEqual(narrow.left, 8);
  });
});

describe("bannerInsetOf", () => {
  it("reads the block size the banner wrote on the overlay's host, and zero with no host, no banner or a value that is no number", () => {
    const host = document.createElement("div");
    assert.strictEqual(bannerInsetOf(undefined), 0);
    assert.strictEqual(bannerInsetOf(host), 0);
    host.style.setProperty(BANNER_BLOCK_PROPERTY, "40px");
    assert.strictEqual(bannerInsetOf(host), 40);
    host.style.setProperty(BANNER_BLOCK_PROPERTY, "auto");
    assert.strictEqual(bannerInsetOf(host), 0);
  });
});
