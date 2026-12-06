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
import { adoptIslandStyles } from "../styles/Stylesheet.ts";
import { bindTheme } from "../styles/Theme.ts";
import type { GateBox } from "./Geometry.ts";

/** What one gate's box says: its line style's class, and the word on its label chip. */
interface VerdictLook {
  readonly className: string;
  readonly label: string;
}

/** A closed row per gate state, so a sixth state is a compile error here and not a box with no look. */
const LOOKS: { readonly [S in GateState]: VerdictLook } = {
  Allowed: { className: "qd-lens-box--allowed", label: "Allowed" },
  Denied: { className: "qd-lens-box--denied", label: "Denied" },
  Pending: { className: "qd-lens-box--checking", label: "Checking" },
  Rechecking: { className: "qd-lens-box--checking", label: "Checking" },
  Failed: { className: "qd-lens-box--failed", label: "Failed" },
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
}

const LEGEND_TEXT =
  "Lens on. Hover a guard to outline it, click to pick. Esc exits. Allowed: solid. Denied: dashed. Checking: dotted. Failed: double.";

/** A box this close to the top of the viewport has no room for its chip above it. */
const CHIP_ROOM = 24;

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
    const draw = (drawn: ReadonlyArray<DrawnBox>): void => {
      const view = document.defaultView;
      const scrollX = view?.scrollX ?? 0;
      const scrollY = view?.scrollY ?? 0;
      const present = new Set(drawn.map(({ box }) => box.id));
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
        writeRect(
          element,
          box.left - scrollX,
          y,
          Math.max(box.width, box.empty ? 2 : 0),
          Math.max(box.height, box.empty ? 16 : 0),
        );
        element.replaceChildren();
        if (one.hovered) {
          const chip = document.createElement("span");
          chip.className = y < CHIP_ROOM ? "qd-lens-chip qd-lens-chip--below" : "qd-lens-chip";
          chip.textContent = LOOKS[one.state].label;
          element.append(chip);
        }
      }
    };

    return { host, root, draw, clear: () => draw([]), legend, popover };
  });
