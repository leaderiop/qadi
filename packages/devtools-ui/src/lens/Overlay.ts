/**
 * The lens overlay: a second host on the page's `body`, outside the dock's root, that draws a box
 * over each located guard (DVISL-07).
 *
 * The host has its own open shadow root holding the island's stylesheet and the dock's
 * `data-theme`, so the boxes read the same tokens as the dock. Where the platform has the Popover
 * API the host is shown with `popover="manual"` and `showPopover()`, which puts it in the top
 * layer above any `z-index` the host page uses; elsewhere the container takes `position: fixed`
 * and the maximum `z-index`. Everything in it takes no pointer events except the popover
 * container, and every box is `aria-hidden` scenery: the lens never adds a node to the host's
 * accessibility tree.
 *
 * A box's rect travels as custom properties written with `style.setProperty`, never as a style
 * attribute string, so a strict `style-src` does not govern it (the same rule the dock's size
 * follows). The rules those properties feed are `ISLAND_CSS`'s.
 */
import * as Effect from "effect/Effect";
import type * as Scope from "effect/Scope";
import type { GateState } from "@qadi/core";
import type { ReadableStore } from "@qadi/devtools";
import type { ThemeChoice } from "../Options.ts";
import { stateWordOf } from "../state/GuardsView.ts";
import { adoptIslandStyles } from "../styles/Stylesheet.ts";
import { bindTheme } from "../styles/Theme.ts";
import { SPACING } from "../styles/Tokens.ts";
import type { GateBox } from "./Geometry.ts";

/** What one gate's box says: its line style's class. The word on its label chip is `stateWordOf`'s. */
interface VerdictLook {
  readonly className: string;
}

/** A closed row per gate state, so a sixth state is a compile error here and not a box with no look. */
const LOOKS: { readonly [S in GateState]: VerdictLook } = {
  Allowed: { className: "qd-lens-box--allowed" },
  Denied: { className: "qd-lens-box--denied" },
  Pending: { className: "qd-lens-box--checking" },
  Rechecking: { className: "qd-lens-box--checking" },
  Failed: { className: "qd-lens-box--failed" },
};

/** One gate to draw: where it is, what it renders, and how it is marked. */
export interface DrawnBox {
  readonly box: GateBox;
  readonly state: GateState;
  /** The pointer is over it, or a panel row names it: one pixel thicker, with its label chip. */
  readonly hovered: boolean;
  /** The reader's pick, whose popover is open: one pixel thicker. */
  readonly picked: boolean;
  /** It was re-decided within the last 600 ms. */
  readonly flashing: boolean;
}

/** What the overlay answers once acquired. */
export interface Overlay {
  /** The host element on `body`; the page's own document holds nothing else of the overlay. */
  readonly host: HTMLElement;
  readonly root: ShadowRoot;
  /** Draws exactly these boxes, reusing the element of a gate that stays so its flash is not restarted. */
  readonly draw: (boxes: ReadonlyArray<DrawnBox>) => void;
  /** Draws nothing. */
  readonly clear: () => void;
  /** The one-line legend, hidden until the caller shows it. */
  readonly legend: HTMLElement;
  /** The one element that takes pointer events: the renderer draws the pick popover into it. */
  readonly popover: HTMLElement;
}

/** What `acquireOverlay` needs from the mount. */
export interface OverlayInput {
  readonly document: Document;
  readonly theme: ReadableStore<ThemeChoice>;
  readonly nonce: string | undefined;
  /** The dock's element, whose top the legend keeps above when the dock lies across the page's bottom. */
  readonly dock?: () => Element | null;
}

const LEGEND_TEXT =
  "Lens on. Hover a guard to outline it, click to pick. Esc exits. Allowed: solid. Denied: dashed. Checking: dotted. Failed: double.";

/** A box this close to the top of the viewport has no room for its chip above it. */
const CHIP_ROOM = 24;

/**
 * The class that moves the legend from the top centre down to the page's bottom edge, `--qd-space-sm` above the dock when the
 * dock lies across the bottom, at the height `--qd-legend-top` the overlay writes.
 */
const LEGEND_LOW = "qd-lens-legend--low";

/** How far a box's outline and halo reach past its rectangle: a 2 px line 2 px out, then a 1 px ring. */
const OUTLINE_REACH = 5;

interface Rect {
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
}

const overlaps = (a: Rect, b: Rect): boolean => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

const div = (document: Document, className: string): HTMLElement => {
  const element = document.createElement("div");
  element.className = className;
  return element;
};

const writeRect = (element: HTMLElement, x: number, y: number, width: number, height: number): void => {
  element.style.setProperty("--qd-x", `${String(x)}px`);
  element.style.setProperty("--qd-y", `${String(y)}px`);
  element.style.setProperty("--qd-w", `${String(width)}px`);
  element.style.setProperty("--qd-h", `${String(height)}px`);
};

const flag = (on: boolean, name: string): ReadonlyArray<string> => (on ? [name] : []);

const classesOf = ({ box, state, hovered, picked, flashing }: DrawnBox): string =>
  [
    "qd-lens-box",
    LOOKS[state].className,
    ...flag(box.empty, "qd-lens-box--empty"),
    ...flag(hovered, "qd-lens-box--hovered"),
    ...flag(picked, "qd-lens-box--picked"),
    ...flag(flashing, "qd-lens-box--flash"),
  ].join(" ");

/**
 * Appends the overlay host to `body` and shows it, for as long as the scope stays open.
 *
 * The release removes the host, which takes its root, its boxes and its popover with it, and the
 * theme binding and the adopted sheet go with the scope.
 */
export const acquireOverlay = (input: OverlayInput): Effect.Effect<Overlay, never, Scope.Scope> =>
  Effect.gen(function* () {
    const { document } = input;
    const host = yield* Effect.acquireRelease(
      Effect.sync(() => {
        const created = div(document, "qd-lens-host");
        document.body.appendChild(created);
        return created;
      }),
      (created) => Effect.sync(() => created.remove()),
    );
    const root = host.attachShadow({ mode: "open" });
    yield* adoptIslandStyles(root, input.nonce);
    yield* bindTheme(host, input.theme);

    const container = div(document, "qd-lens-overlay");
    const legend = div(document, "qd-lens-legend");
    legend.setAttribute("aria-hidden", "true");
    legend.hidden = true;
    legend.textContent = LEGEND_TEXT;
    const popover = div(document, "qd-lens-popover");
    container.append(legend, popover);
    root.append(container);

    if ("showPopover" in host) {
      host.popover = "manual";
      host.showPopover();
    } else container.classList.add("qd-lens-overlay--fallback");

    const boxes = new Map<string, HTMLElement>();

    // The legend stays at the top centre unless it would cover an outlined box there and, at the page's bottom edge above a
    // bottom dock, would cover none (NEW-17). The width a 90vw chip takes leaves no room beside it on the top edge.
    const placeLegend = (outlined: ReadonlyArray<Rect>): void => {
      legend.classList.remove(LEGEND_LOW);
      legend.style.removeProperty("--qd-legend-top");
      const view = document.defaultView;
      if (legend.hidden || view === null) return;
      const top = legend.getBoundingClientRect();
      const covers = (at: Rect): boolean => outlined.some((rect) => overlaps(rect, at));
      if (!covers(top)) return;
      const dock = input.dock?.()?.getBoundingClientRect();
      const acrossTheBottom = dock !== undefined && dock.top > 0 && dock.left <= 0 && dock.right >= view.innerWidth;
      const lowTop = (acrossTheBottom ? dock.top : view.innerHeight) - SPACING.sm - top.height;
      if (lowTop <= top.bottom || covers({ left: top.left, right: top.right, top: lowTop, bottom: lowTop + top.height })) return;
      legend.style.setProperty("--qd-legend-top", `${String(lowTop)}px`);
      legend.classList.add(LEGEND_LOW);
    };

    const draw = (drawn: ReadonlyArray<DrawnBox>): void => {
      const view = document.defaultView;
      const scrollX = view?.scrollX ?? 0;
      const scrollY = view?.scrollY ?? 0;
      const present = new Set(drawn.map(({ box }) => box.id));
      const outlined: Array<Rect> = [];
      for (const [id, element] of boxes) {
        if (present.has(id)) continue;
        element.remove();
        boxes.delete(id);
      }
      for (const one of drawn) {
        const { box } = one;
        const element = boxes.get(box.id) ?? div(document, "");
        if (!boxes.has(box.id)) {
          element.setAttribute("aria-hidden", "true");
          // For a person reading the DOM; the lens finds a gate by element identity and never by this.
          element.setAttribute("data-qadi-lens", box.id);
          boxes.set(box.id, element);
          container.insertBefore(element, legend);
        }
        element.className = classesOf(one);
        const y = box.top - scrollY;
        const x = box.left - scrollX;
        const width = Math.max(box.width, box.empty ? 2 : 0);
        const height = Math.max(box.height, box.empty ? 16 : 0);
        writeRect(element, x, y, width, height);
        outlined.push({
          left: x - OUTLINE_REACH,
          top: y - OUTLINE_REACH,
          right: x + width + OUTLINE_REACH,
          bottom: y + height + OUTLINE_REACH,
        });
        element.replaceChildren();
        if (one.hovered) {
          const chip = document.createElement("span");
          chip.className = y < CHIP_ROOM ? "qd-lens-chip qd-lens-chip--below" : "qd-lens-chip";
          chip.textContent = stateWordOf(one.state);
          element.append(chip);
        }
      }
      placeLegend(outlined);
    };

    return { host, root, draw, clear: () => draw([]), legend, popover };
  });
