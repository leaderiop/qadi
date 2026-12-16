/**
 * The one axe scan every Effect UI newsroom journey runs, inside the island's own shadow roots, at WCAG 2.0, 2.1 and 2.2 A
 * and AA (ADR-QD-242, DVISL-04; DVVER-02, INV-QD-517).
 *
 * A copy of the plain page's `e2e/support/Axe.ts`, because the examples share no package: the same `TAGS`, the same
 * `INCOMPLETE_ACCEPTED` rows, the same measured rules (the scroll-edge cut, an ancestor's edge through a node's text, text over a
 * background gradient measured from the drawn pixels, and the node scrolled into view and scanned there) and the same
 * `scanBoth`. Only the dock's host differs: the newsroom's dock is the island `devtoolsMount` draws into the element the app
 * renders as `[data-testid="devtools-host"]`, or in development beside the app as `[data-testid="devtools-apart-host"]`. The
 * lens overlay's and the sandbox banner's hosts are the island's own, on `body`. The two copies' judging (the sections between
 * `qadi-axe-judge` markers) is byte-identical, and `check-house-style.mjs` (`axe-judge-copies`) fails when they differ.
 *
 * `AxeBuilder.include({ fromShadowDom })` names a host and then a selector inside its open root, so the scan reads the
 * island and never the page around it. The rule set and the scope are the whole claim and neither is narrowed to make a state
 * pass. Each state is scanned in both colour schemes, because the light and the dark token sets each have to meet the contrast
 * rules.
 *
 * Axe also reports an `incomplete` result: a node it could not decide. An undecided node is not a pass, so each one fails the
 * scan unless `INCOMPLETE_ACCEPTED` names its rule, its target, axe's words and why a person has checked it instead, or a
 * measurement decides it.
 *
 * Not a spec file: Playwright's `testMatch` takes only `*.spec.ts` and `*.test.ts`.
 */
import AxeBuilder from "@axe-core/playwright";
import { expect } from "@playwright/test";
import type { Page } from "@playwright/test";

// qadi-axe-judge:begin — the judging below is byte-identical in the plain page and the Effect UI newsroom (`check-house-style.mjs`, axe-judge-copies)
export const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

/**
 * The `incomplete` results a person has checked and accepted: the rule, a fragment of the node's target, the
 * words axe gave for not deciding, and the reason. A row is added only with a reason a reviewer can read back,
 * and a result no row matches fails the scan.
 *
 * Measured with the island at `wcag22aa` on 2026-12-06: no violation, and these `incomplete` results and no
 * other, in both schemes.
 */
export const INCOMPLETE_ACCEPTED: ReadonlyArray<{
  readonly rule: string;
  readonly target: string;
  readonly summary: RegExp;
  /** Accepted only for a node that is not wholly clear (`obscuredIn`): one wholly in view is measured, never accepted by this row. */
  readonly unclear?: true;
  readonly reason: string;
}> = [
  {
    rule: "color-contrast",
    target: '[role="gridcell"]',
    summary: /partially obscured|overlapped/,
    reason:
      "A body row is absolutely positioned inside a scrolled rowgroup, so axe cannot resolve the background of a row whose box lies " +
      "outside the visible part of it and reports it overlapped or partially obscured. The dock's colour pairs, in both schemes, are " +
      "computed from its tokens by `packages/devtools-ui/test/styles/theme.contrast.test.ts`, and the rows in view are decided by this " +
      "same scan.",
  },
  {
    rule: "color-contrast",
    target: '[role="gridcell"]',
    summary: /too short to determine/,
    unclear: true,
    reason:
      "The case of the gridcell row above for the one- or two-digit milliseconds text, which axe will not judge and words as too " +
      "short rather than as obscured. It is accepted only for a cell that is not wholly clear (`obscuredIn`: cut by the grid's client " +
      "box, or covered at a sampled point by the sticky header, measured 2026-12-16 on rows 31 to 39 of the Log); a cell wholly in " +
      "view is measured from the drawn pixels like any other undecided text and fails below its ratio.",
  },
  {
    rule: "color-contrast",
    target: 'div[aria-describedby="log-title-',
    summary: /partially obscured|overlapped/,
    reason:
      "A described cell of a body row (its id or its cause), the case of the gridcell row above: axe names a cell that carries an " +
      "`aria-describedby` by that attribute, not by its role (measured 2026-12-15, J-LOG's segments test on Deny: the id cell of " +
      "row 1,427, which carries a trace, at y 346 to 364, wholly above the grid's client box at y 533 to 677). The grid is never scrolled by this scan, because " +
      "scrolling it moves the log's own position; the colour pairs are computed by `theme.contrast.test.ts`, and a row in view is " +
      "decided by this same scan.",
  },
  {
    rule: "color-contrast",
    target: 'button[data-focus="lens"] > span[aria-hidden="true"]',
    summary: /only non-text characters/,
    reason:
      "The Lens button's glyph is an `aria-hidden` icon with no words in it, so there is no text for a text ratio to judge; the " +
      "button's own name and its boundary are decided by the other rules of this scan.",
  },
  {
    rule: "color-contrast",
    target: ".qd-node-mark",
    summary: /only non-text characters/,
    reason:
      "A requirement's status mark is a one-character glyph (a tick, a cross or a dot) with no word in it, so there is no text for a " +
      "text ratio to judge, and its tone is one of the dock's token colours, whose pairs `theme.contrast.test.ts` computes.",
  },
  {
    rule: "label-content-name-mismatch",
    target: 'button[aria-label="Collapse to pill"]',
    summary: /visible text is part of the accessible name/,
    reason:
      "The button's visible content is the symbol \u2014, which carries no word for the name to contain; label in name (2.5.3) " +
      "is about a text label, and a symbol is not one.",
  },
  {
    rule: "color-contrast",
    target: '.qd-changed-change > span[aria-hidden="true"]',
    summary: /only non-text characters/,
    reason:
      "The arrow between a changed question's old and new verdict is an `aria-hidden` glyph with no word in it, so there is no text " +
      "for a text ratio to judge (measured 2026-12-14: the arrow, 22 by 14 px, wholly inside the Changes scroller and hit as itself " +
      "at all nine points); the two verdicts on either side of it are decided by this same scan.",
  },
  {
    rule: "color-contrast",
    target: ".qd-pair",
    summary: /partially obscured|overlapped/,
    reason:
      "A row's pair tag lives in a gridcell of an absolutely positioned row, the case of the gridcell row above: axe names the tag by " +
      "its own class, not by the cell (measured 2026-12-14: the tag at y -805, wholly above the grid's client box at y 533 to 677, " +
      "nothing hit at any of its points). The grid is never scrolled by this scan, because scrolling it moves the log's own " +
      "position; the tag's colour pair is computed by `theme.contrast.test.ts`, and a row in view is decided by this same scan.",
  },
];

/**
 * Text over a background gradient, decided by measuring it and never by naming a selector (owner decision, 2026-12-14, item 4).
 *
 * axe computes no colour under a gradient, so it leaves every node whose background is one undecided (R5's edge shade on
 * `.qd-tablist` and `.qd-subtabs` puts one under every tab that leaves its own background transparent, and under its count), and a
 * one-character count it words as too short to judge. Such a node is decided here: its text is made transparent through the
 * CSSOM, the page is captured, the text is put back, and every pixel under the part of each line of its text that is in view is
 * read. A pixel is what is drawn behind the text there, gradient stops, their blend and the base layer alike, so the worst
 * contrast of the text's own colour against those pixels is the contrast a person meets. The node is accepted only when that worst
 * contrast meets WCAG's 4.5:1, or 3:1 for large text (24 px, or 18.66 px at weight 700); a node with no text in view, or one
 * below its ratio, is not, on any selector.
 */
const MEASURED_CONTRAST = { rule: "color-contrast", summary: /background gradient|too short to determine/ } as const;

/** The worst contrast measured under a node's text in view, and the ratio its size needs; absent when no text of it is in view. */
export interface Measured {
  readonly worst: number;
  readonly needed: number;
}

/** One line of a node's text in view: its colour (`r, g, b, a`, 0 to 255 and 0 to 1) and its box in CSS pixels. */
interface LineInView {
  readonly target: number;
  readonly color: readonly [number, number, number, number];
  readonly needed: number;
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
}

/**
 * Measures, in the page, the worst contrast of each target's text (one selector per shadow level) against what is drawn behind
 * it. One capture serves every target: all their text is hidden at once, and put back whatever the capture did.
 */
export const measuredContrast = async (page: Page, targets: ReadonlyArray<ReadonlyArray<string>>): Promise<ReadonlyArray<Measured | undefined>> => {
  if (targets.length === 0) return [];
  const hidden = await page.evaluateHandle((all) => {
    const resolve = (selectors: ReadonlyArray<string>): Element | null => {
      let scope: Document | ShadowRoot | null = document;
      let found: Element | null = null;
      for (const selector of selectors) {
        found = scope === null ? null : scope.querySelector(selector);
        if (found === null) return null;
        scope = found.shadowRoot;
      }
      return found;
    };
    const parentOf = (element: Element): Element | null => {
      if (element.parentElement !== null) return element.parentElement;
      const root = element.getRootNode();
      return root instanceof ShadowRoot ? root.host : null;
    };
    // The boxes that clip a node: each scrolling ancestor's client box, and the viewport.
    const clipsOf = (element: Element) => {
      const boxes = [{ left: 0, top: 0, right: innerWidth, bottom: innerHeight }];
      for (let up = parentOf(element); up !== null; up = parentOf(up)) {
        const style = getComputedStyle(up);
        if (style.overflowX === "visible" && style.overflowY === "visible") continue;
        const rect = up.getBoundingClientRect();
        boxes.push({
          left: rect.left + up.clientLeft,
          top: rect.top + up.clientTop,
          right: rect.left + up.clientLeft + up.clientWidth,
          bottom: rect.top + up.clientTop + up.clientHeight,
        });
      }
      return boxes;
    };
    const rgba = (color: string): readonly [number, number, number, number] => {
      const parts = /rgba?\(([^)]+)\)/.exec(color)?.[1]?.split(",").map((part) => Number(part.trim())) ?? [];
      return [parts[0] ?? 0, parts[1] ?? 0, parts[2] ?? 0, parts[3] ?? 1];
    };
    const lines: Array<{
      target: number;
      color: readonly [number, number, number, number];
      needed: number;
      left: number;
      top: number;
      right: number;
      bottom: number;
    }> = [];
    const nodes: Array<Element> = [];
    all.forEach((selectors, target) => {
      const node = resolve(selectors);
      if (node === null) return;
      nodes.push(node);
      const clips = clipsOf(node);
      const texts = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
      for (let text = texts.nextNode(); text !== null; text = texts.nextNode()) {
        const owner = text.parentElement;
        if (owner === null || (text.textContent ?? "").trim() === "") continue;
        const style = getComputedStyle(owner);
        const size = Number.parseFloat(style.fontSize);
        const large = size >= 24 || (size >= 18.66 && Number(style.fontWeight) >= 700);
        const range = document.createRange();
        range.selectNodeContents(text);
        for (const line of Array.from(range.getClientRects())) {
          const part = clips.reduce(
            (box, clip) => ({
              left: Math.max(box.left, clip.left),
              top: Math.max(box.top, clip.top),
              right: Math.min(box.right, clip.right),
              bottom: Math.min(box.bottom, clip.bottom),
            }),
            { left: line.left, top: line.top, right: line.right, bottom: line.bottom },
          );
          if (part.right - part.left >= 1 && part.bottom - part.top >= 1) {
            lines.push({ target, color: rgba(style.color), needed: large ? 3 : 4.5, ...part });
          }
        }
      }
    });
    // Every element of every node, its own inline colour kept so it is put back exactly.
    const elements = [...new Set(nodes.flatMap((node) => [node, ...Array.from(node.querySelectorAll("*"))]))].filter(
      (element): element is HTMLElement | SVGElement => element instanceof HTMLElement || element instanceof SVGElement,
    );
    const kept = elements.map((element) => ({
      element,
      value: element.style.getPropertyValue("color"),
      priority: element.style.getPropertyPriority("color"),
    }));
    for (const element of elements) element.style.setProperty("color", "transparent", "important");
    return { lines, kept };
  }, targets);
  try {
    const lines = await hidden.evaluate((held): ReadonlyArray<LineInView> => held.lines);
    if (lines.length === 0) return targets.map(() => undefined);
    // One capture of the box that holds every line, so the image read is the strip the text sits in and not the whole page.
    const x = Math.floor(Math.min(...lines.map((line) => line.left)));
    const y = Math.floor(Math.min(...lines.map((line) => line.top)));
    const clip = {
      x,
      y,
      width: Math.ceil(Math.max(...lines.map((line) => line.right))) - x,
      height: Math.ceil(Math.max(...lines.map((line) => line.bottom))) - y,
    };
    const shot = await page.screenshot({ scale: "css", type: "png", clip });
    const worst = await page.evaluate(
      async ({ png, origin, lines: all }) => {
        const bytes = Uint8Array.from(atob(png), (char) => char.charCodeAt(0));
        const bitmap = await createImageBitmap(new Blob([bytes], { type: "image/png" }));
        const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
        const context = canvas.getContext("2d");
        if (context === null) throw new Error("no 2d context to read the capture");
        context.drawImage(bitmap, 0, 0);
        const pixels = context.getImageData(0, 0, bitmap.width, bitmap.height).data;
        const channel = (value: number): number => {
          const c = value / 255;
          return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
        };
        const luminance = (r: number, g: number, b: number): number => 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
        const found = new Map<number, { worst: number; needed: number }>();
        for (const line of all) {
          const [tr, tg, tb, ta] = line.color;
          let worst = Number.POSITIVE_INFINITY;
          // The whole pixels inside the line's box in view: a pixel on its edge is half something else.
          for (let y = Math.ceil(line.top); y < Math.floor(line.bottom); y += 1) {
            for (let x = Math.ceil(line.left); x < Math.floor(line.right); x += 1) {
              const at = ((y - origin.y) * bitmap.width + (x - origin.x)) * 4;
              const [r, g, b] = [pixels[at] ?? 0, pixels[at + 1] ?? 0, pixels[at + 2] ?? 0];
              // A translucent text colour is drawn blended over the pixel behind it.
              const text = luminance(tr * ta + r * (1 - ta), tg * ta + g * (1 - ta), tb * ta + b * (1 - ta));
              const back = luminance(r, g, b);
              worst = Math.min(worst, (Math.max(text, back) + 0.05) / (Math.min(text, back) + 0.05));
            }
          }
          if (worst === Number.POSITIVE_INFINITY) continue;
          const before = found.get(line.target);
          found.set(line.target, {
            worst: Math.min(before?.worst ?? Number.POSITIVE_INFINITY, worst),
            needed: Math.max(before?.needed ?? 0, line.needed),
          });
        }
        return [...found.entries()];
      },
      { png: shot.toString("base64"), origin: { x, y }, lines },
    );
    const byTarget = new Map(worst);
    return targets.map((_, index) => byTarget.get(index));
  } finally {
    await hidden.evaluate(({ kept }) => {
      for (const { element, value, priority } of kept) {
        if (value === "") element.style.removeProperty("color");
        else element.style.setProperty("color", value, priority);
      }
    });
    await hidden.dispose();
  }
};

/** Whether a measurement accepts its node: some text in view, and its worst contrast at or above the ratio its size needs. */
const meets = (measured: Measured | undefined): boolean => measured !== undefined && measured.worst >= measured.needed;

/** What a measurement found, for a failure line. */
const measuredWords = (measured: Measured | undefined): string =>
  measured === undefined ? "no text of it in view to measure" : `measured ${measured.worst.toFixed(2)}:1 against the ${String(measured.needed)}:1 it needs`;

/**
 * A scroll-edge cut, accepted by measuring it and never by naming a selector (owner decision, 2026-12-10).
 *
 * Where a scrolling area's edge (or the viewport edge) cuts a node, axe cannot hit-test the cut part and reports the node
 * `partially obscured`. The result is accepted only when the page confirms both halves of that reading for the node's own
 * target: its box straddles an edge of the client box of a scrolling ancestor, or of the viewport, and the element hit at
 * every sampled point of the node's part inside that box is the node, a descendant or one of its own ancestors (a scroll clip), so no
 * other element overlaps it. A node wholly inside every such box, wholly outside them, or covered by another element
 * still fails, on any selector. The dock's colour pairs, in both schemes, are computed from its tokens by
 * `theme.contrast.test.ts`, and the lines in view are decided by this same scan.
 */
const SCROLL_EDGE_CUT = { rule: "color-contrast", summary: /partially obscured/ } as const;

/** axe nests the selectors of one shadow chain in an array inside the target; flattened, each is resolved in the root of the one before. */
const selectorsOf = (target: ReadonlyArray<unknown>): ReadonlyArray<string> =>
  target.flatMap((part) => (Array.isArray(part) ? selectorsOf(part) : [String(part)]));

/**
 * Measures, in the page, whether each target (one selector per shadow level, as axe reports it) is a node a scroll edge
 * cuts and nothing overlaps. A target that cannot be resolved is not accepted.
 */
export const cutByScrollEdge = (page: Page, targets: ReadonlyArray<ReadonlyArray<string>>): Promise<ReadonlyArray<boolean>> =>
  page.evaluate((all) => {
    const resolve = (selectors: ReadonlyArray<string>): Element | null => {
      let scope: Document | ShadowRoot | null = document;
      let found: Element | null = null;
      for (const selector of selectors) {
        found = scope === null ? null : scope.querySelector(selector);
        if (found === null) return null;
        scope = found.shadowRoot;
      }
      return found;
    };
    const parentOf = (element: Element): Element | null => {
      if (element.parentElement !== null) return element.parentElement;
      const root = element.getRootNode();
      return root instanceof ShadowRoot ? root.host : null;
    };
    const isAncestor = (maybe: Element, element: Element): boolean => {
      for (let up = parentOf(element); up !== null; up = parentOf(up)) if (up === maybe) return true;
      return false;
    };
    const viewport = { left: 0, top: 0, right: innerWidth, bottom: innerHeight };
    // The client boxes that can cut a node: each scrolling ancestor's, and the viewport's.
    const edgesOf = (element: Element) => {
      const boxes = [viewport];
      for (let up = parentOf(element); up !== null; up = parentOf(up)) {
        const style = getComputedStyle(up);
        if (style.overflowX === "visible" && style.overflowY === "visible") continue;
        const rect = up.getBoundingClientRect();
        boxes.push({
          left: rect.left + up.clientLeft,
          top: rect.top + up.clientTop,
          right: rect.left + up.clientLeft + up.clientWidth,
          bottom: rect.top + up.clientTop + up.clientHeight,
        });
      }
      return boxes;
    };
    // The element a person would hit at a point: through each open shadow root down to the innermost one.
    const hitAt = (x: number, y: number): Element | null => {
      let top: Element | undefined = document.elementsFromPoint(x, y)[0];
      while (top?.shadowRoot) {
        const inner: Element | undefined = top.shadowRoot.elementsFromPoint(x, y)[0];
        if (inner === undefined) break;
        top = inner;
      }
      return top ?? null;
    };
    return all.map((selectors) => {
      const node = resolve(selectors);
      if (node === null) return false;
      const box = node.getBoundingClientRect();
      return edgesOf(node).some((edge) => {
        const part = {
          left: Math.max(box.left, edge.left),
          top: Math.max(box.top, edge.top),
          right: Math.min(box.right, edge.right),
          bottom: Math.min(box.bottom, edge.bottom),
        };
        if (part.right <= part.left || part.bottom <= part.top) return false;
        const straddles = box.top < edge.top || box.bottom > edge.bottom || box.left < edge.left || box.right > edge.right;
        if (!straddles) return false;
        // Nine points across the part, so an element over one corner of it is found as surely as one over its middle.
        return [0.1, 0.5, 0.9].every((fx) =>
          [0.1, 0.5, 0.9].every((fy) => {
            const hit = hitAt(part.left + (part.right - part.left) * fx, part.top + (part.bottom - part.top) * fy);
            // Nothing hit at all (a point past the document's last pixel) is nothing overlapping.
            return hit === null || node.contains(hit) || isAncestor(hit, node);
          }),
        );
      });
    });
  }, targets);


/**
 * Whether each target (one selector per shadow level) is a node that is not wholly clear: its box reaches past the client box of
 * a scrolling ancestor or the viewport, or at one of nine points across it the element a person would hit is neither the node,
 * what it holds nor one of its ancestors (a sticky header over a row, a popover). Such a node has no text wholly in view to
 * measure. A target the page no longer draws (a Log row the grid's window has moved past since axe read it) is not clear either;
 * only a row marked `unclear` reads that, and the measurement of any other node that is gone finds no text and fails.
 */
export const obscuredIn = (page: Page, targets: ReadonlyArray<ReadonlyArray<string>>): Promise<ReadonlyArray<boolean>> =>
  page.evaluate((all) => {
    const resolve = (selectors: ReadonlyArray<string>): Element | null => {
      let scope: Document | ShadowRoot | null = document;
      let found: Element | null = null;
      for (const selector of selectors) {
        found = scope === null ? null : scope.querySelector(selector);
        if (found === null) return null;
        scope = found.shadowRoot;
      }
      return found;
    };
    const parentOf = (element: Element): Element | null => {
      if (element.parentElement !== null) return element.parentElement;
      const root = element.getRootNode();
      return root instanceof ShadowRoot ? root.host : null;
    };
    const isAncestor = (maybe: Element, element: Element): boolean => {
      for (let up = parentOf(element); up !== null; up = parentOf(up)) if (up === maybe) return true;
      return false;
    };
    const hitAt = (x: number, y: number): Element | null => {
      let top: Element | undefined = document.elementsFromPoint(x, y)[0];
      while (top?.shadowRoot) {
        const inner: Element | undefined = top.shadowRoot.elementsFromPoint(x, y)[0];
        if (inner === undefined) break;
        top = inner;
      }
      return top ?? null;
    };
    return all.map((selectors) => {
      const node = resolve(selectors);
      if (node === null) return true;
      const box = node.getBoundingClientRect();
      if (box.width === 0 || box.height === 0) return true;
      if (box.top < -0.5 || box.left < -0.5 || box.bottom > innerHeight + 0.5 || box.right > innerWidth + 0.5) return true;
      for (let up = parentOf(node); up !== null; up = parentOf(up)) {
        const style = getComputedStyle(up);
        if (style.overflowX === "visible" && style.overflowY === "visible") continue;
        const rect = up.getBoundingClientRect();
        const top = rect.top + up.clientTop;
        const left = rect.left + up.clientLeft;
        if (box.top < top - 0.5 || box.left < left - 0.5 || box.bottom > top + up.clientHeight + 0.5 || box.right > left + up.clientWidth + 0.5) return true;
      }
      return ![0.1, 0.5, 0.9].every((fx) =>
        [0.1, 0.5, 0.9].every((fy) => {
          const hit = hitAt(box.left + box.width * fx, box.top + box.height * fy);
          return hit === null || node.contains(hit) || isAncestor(hit, node);
        }),
      );
    });
  }, targets);

/** Whether a row of `INCOMPLETE_ACCEPTED` accepts a node: its rule, a fragment of its target, axe's words, and, for a row that asks, that the node is obscured. */
const accepts = (row: (typeof INCOMPLETE_ACCEPTED)[number], rule: string, target: string, summary: string, obscured: boolean): boolean =>
  row.rule === rule && target.includes(row.target) && row.summary.test(summary) && (row.unclear !== true || obscured);

/**
 * An ancestor's box edge through a node's text, accepted by measuring it and never by naming a selector (owner decisions,
 * 2026-12-10 and 2026-12-14, item 4).
 *
 * A tab without a scroller of its own (Access), or a card taller than the log's box, overflows an ancestor that is not a
 * scrolling area, and the dock body scrolls the overflow. A node whose lines lie on both sides of such an ancestor's edge has
 * that ancestor under one line and not under the other, so axe finds two different element stacks under its text and reports
 * `partially overlaps other elements`, which no scroll can change. The result is accepted only when the page confirms, for the
 * node's own target, that this is all it is: the node is wholly in view; at the middle of every line of its text the element
 * hit is the node or a descendant, so nothing overlaps it; and the stacks under its lines differ only by ancestors of the node
 * that draw no background (a transparent colour and no image), so every line has the same background and the colour pair is the
 * one `theme.contrast.test.ts` computes. Anything else, on any selector, still fails.
 */
const ANCESTOR_EDGE_CUT = { rule: "color-contrast", summary: /partially overlaps other elements/ } as const;

/** Measures, in the page, whether each target (one selector per shadow level) is a node only a transparent ancestor's edge cuts. */
export const cutByAncestorEdge = (page: Page, targets: ReadonlyArray<ReadonlyArray<string>>): Promise<ReadonlyArray<boolean>> =>
  page.evaluate((all) => {
    const resolve = (selectors: ReadonlyArray<string>): Element | null => {
      let scope: Document | ShadowRoot | null = document;
      let found: Element | null = null;
      for (const selector of selectors) {
        found = scope === null ? null : scope.querySelector(selector);
        if (found === null) return null;
        scope = found.shadowRoot;
      }
      return found;
    };
    const parentOf = (element: Element): Element | null => {
      if (element.parentElement !== null) return element.parentElement;
      const root = element.getRootNode();
      return root instanceof ShadowRoot ? root.host : null;
    };
    const isAncestor = (maybe: Element, element: Element): boolean => {
      for (let up = parentOf(element); up !== null; up = parentOf(up)) if (up === maybe) return true;
      return false;
    };
    const drawsNothing = (element: Element): boolean => {
      const style = getComputedStyle(element);
      return style.backgroundImage === "none" && /^rgba\(\d+, \d+, \d+, 0\)$|^transparent$/.test(style.backgroundColor);
    };
    return all.map((selectors) => {
      const node = resolve(selectors);
      if (node === null) return false;
      const box = node.getBoundingClientRect();
      if (box.top < -0.5 || box.left < -0.5 || box.bottom > innerHeight + 0.5 || box.right > innerWidth + 0.5) return false;
      const root = node.getRootNode();
      const scope = root instanceof ShadowRoot || root instanceof Document ? root : document;
      const stacks: Array<ReadonlyArray<Element>> = [];
      const texts = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
      for (let text = texts.nextNode(); text !== null; text = texts.nextNode()) {
        const range = document.createRange();
        range.selectNodeContents(text);
        for (const line of Array.from(range.getClientRects())) {
          if (line.width === 0 || line.height === 0) continue;
          stacks.push(scope.elementsFromPoint(line.left + line.width / 2, line.top + line.height / 2));
        }
      }
      if (stacks.length < 2) return false;
      // Nothing overlaps: the node, or what it holds, is on top under every line.
      if (!stacks.every((stack) => stack[0] !== undefined && node.contains(stack[0]))) return false;
      const [first] = stacks;
      if (first === undefined) return false;
      // Every element under one line and not under another is an ancestor of the node that draws no background.
      const differing = new Set<Element>();
      for (const stack of stacks) {
        for (const element of stack) if (!first.includes(element)) differing.add(element);
        for (const element of first) if (!stack.includes(element)) differing.add(element);
      }
      return differing.size > 0 && [...differing].every((element) => isAncestor(element, node) && drawsNothing(element));
    });
  }, targets);

/**
 * A node a scrolling area has scrolled out of sight, or cut at its edge, decided in view rather than accepted (DVVER-02).
 *
 * axe treats the content of a scrolling area as visible, since a person can scroll to it, and leaves a colour-contrast result
 * undecided for a node the area has scrolled wholly or partly out of its client box (`partially obscured`, `partially overlaps
 * other elements`), because the part out of view has no drawn background to read. Such a node is not accepted: the scan scrolls it
 * into view (`scrollIntoView`, nearest edge, instantly), runs the same rules on it and on every other such node now wholly in view,
 * and puts every scroll position back. A node is decided when axe passes or fails it there; one that is still undecided, or that
 * will not come wholly into view, fails. axe does not read a node past the viewport's own edge at all (seen in `judges.spec.ts`:
 * a line below the viewport is in no result, a line a scroller holds above its box inside the viewport is undecided), so this
 * rule decides what a scroller hides inside the viewport, and a journey's steps bring the rest into view to be scanned. A node inside a grid that scrolls (the log) is never scrolled to, because scrolling that
 * grid moves the log's own position, and is left to the rows above; a node only the viewport cuts is not either, because the
 * page's scroll does not move the island.
 */
const IN_VIEW = { rule: "color-contrast" } as const;

/** Where a node stands against the client boxes of its scrolling ancestors and the viewport. */
type View = "in" | "cut" | "out" | "fixed";

/**
 * Each target's view: `in` wholly inside every scrolling ancestor's client box and the viewport; `out` wholly outside a scrolling
 * ancestor's; `cut` straddling one's edge; `fixed` when no scroll can bring it into view (it is inside a grid that scrolls, only
 * the viewport cuts it, or it cannot be found).
 */
const viewsOf = (page: Page, targets: ReadonlyArray<ReadonlyArray<string>>): Promise<ReadonlyArray<View>> =>
  page.evaluate((all) => {
    const resolve = (selectors: ReadonlyArray<string>): Element | null => {
      let scope: Document | ShadowRoot | null = document;
      let found: Element | null = null;
      for (const selector of selectors) {
        found = scope === null ? null : scope.querySelector(selector);
        if (found === null) return null;
        scope = found.shadowRoot;
      }
      return found;
    };
    const parentOf = (element: Element): Element | null => {
      if (element.parentElement !== null) return element.parentElement;
      const root = element.getRootNode();
      return root instanceof ShadowRoot ? root.host : null;
    };
    return all.map((selectors): "in" | "cut" | "out" | "fixed" => {
      const node = resolve(selectors);
      if (node === null) return "fixed";
      const box = node.getBoundingClientRect();
      let view: "in" | "cut" | "out" = "in";
      for (let up = parentOf(node); up !== null; up = parentOf(up)) {
        const style = getComputedStyle(up);
        const scrollsY = style.overflowY !== "visible" && up.scrollHeight > up.clientHeight;
        const scrollsX = style.overflowX !== "visible" && up.scrollWidth > up.clientWidth;
        if (!scrollsY && !scrollsX) continue;
        if (up.getAttribute("role") === "grid") return "fixed";
        const rect = up.getBoundingClientRect();
        const top = rect.top + up.clientTop;
        const left = rect.left + up.clientLeft;
        const bottom = top + up.clientHeight;
        const right = left + up.clientWidth;
        const outY = scrollsY && (box.bottom <= top || box.top >= bottom);
        const outX = scrollsX && (box.right <= left || box.left >= right);
        const cutY = scrollsY && (box.top < top - 0.5 || box.bottom > bottom + 0.5);
        const cutX = scrollsX && (box.left < left - 0.5 || box.right > right + 0.5);
        if (outY || outX) view = "out";
        else if ((cutY || cutX) && view === "in") view = "cut";
      }
      if (view !== "in") return view;
      const inViewport = box.top >= -0.5 && box.left >= -0.5 && box.bottom <= innerHeight + 0.5 && box.right <= innerWidth + 0.5;
      return inViewport ? "in" : "fixed";
    });
  }, targets);

/** Two axe targets name the same node when their flattened selectors are equal. */
const sameTarget = (target: ReadonlyArray<unknown>, selectors: ReadonlyArray<string>): boolean => {
  const flat = selectorsOf(target);
  return flat.length === selectors.length && flat.every((selector, index) => selector === selectors[index]);
};

/** Scrolls each node into view in turn and decides it there; answers the lines of the nodes that fail or stay undecided. */
const decidedInView = async (page: Page, nodes: ReadonlyArray<ReadonlyArray<string>>): Promise<ReadonlyArray<string>> => {
  const lines: Array<string> = [];
  let pending = nodes;
  while (pending.length > 0) {
    const [first] = pending;
    if (first === undefined) break;
    // Every scroll position the node's ancestors and the page hold, put back once it has been decided.
    const saved = await page.evaluateHandle((selectors) => {
      let scope: Document | ShadowRoot | null = document;
      let node: Element | null = null;
      for (const selector of selectors) {
        node = scope === null ? null : scope.querySelector(selector);
        if (node === null) break;
        scope = node.shadowRoot;
      }
      const positions: Array<{ readonly element: Element; readonly top: number; readonly left: number }> = [];
      const page = document.scrollingElement;
      if (page !== null) positions.push({ element: page, top: page.scrollTop, left: page.scrollLeft });
      const parentOf = (element: Element): Element | null => {
        if (element.parentElement !== null) return element.parentElement;
        const root = element.getRootNode();
        return root instanceof ShadowRoot ? root.host : null;
      };
      for (let up = node === null ? null : parentOf(node); up !== null; up = parentOf(up)) {
        positions.push({ element: up, top: up.scrollTop, left: up.scrollLeft });
      }
      node?.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "instant" });
      return positions;
    }, first);
    try {
      const views = await viewsOf(page, pending);
      const batch = pending.filter((_, index) => views[index] === "in");
      if (!batch.includes(first)) lines.push(`incomplete ${IN_VIEW.rule}: ${first.join(" >> ")} (it does not come wholly into view)`);
      const builder = new AxeBuilder({ page }).withTags(TAGS);
      for (const [host, inner, ...deeper] of batch) {
        // Every node the scan reads is inside an island root, so its target names a host and a selector in that root.
        if (host !== undefined && inner !== undefined) builder.include({ fromShadowDom: [host, inner, ...deeper] });
      }
      const results = batch.length === 0 ? undefined : await builder.analyze();
      for (const selectors of batch) {
        const where = selectors.join(" >> ");
        const of = (list: ReadonlyArray<{ readonly id: string; readonly nodes: ReadonlyArray<{ readonly target: ReadonlyArray<unknown>; readonly failureSummary?: string | undefined }> }>) =>
          list.filter((rule) => rule.id === IN_VIEW.rule).flatMap((rule) => rule.nodes.filter((node) => sameTarget(node.target, selectors)));
        const failed = of(results?.violations ?? []);
        const [obscured] = await obscuredIn(page, [selectors]);
        const unaccepted = of(results?.incomplete ?? []).filter(
          (node) => !INCOMPLETE_ACCEPTED.some((row) => accepts(row, IN_VIEW.rule, where, node.failureSummary ?? "", obscured === true)),
        );
        // In view, an ancestor's edge through the node's text, or a gradient under it, is an undecided reading a measurement decides.
        const [edgedInView] = unaccepted.some((node) => ANCESTOR_EDGE_CUT.summary.test(node.failureSummary ?? ""))
          ? await cutByAncestorEdge(page, [selectors])
          : [false];
        const [measuredInView] = unaccepted.some((node) => MEASURED_CONTRAST.summary.test(node.failureSummary ?? ""))
          ? await measuredContrast(page, [selectors])
          : [undefined];
        const undecided = unaccepted.filter(
          (node) =>
            !(edgedInView === true && ANCESTOR_EDGE_CUT.summary.test(node.failureSummary ?? "")) &&
            !(meets(measuredInView) && MEASURED_CONTRAST.summary.test(node.failureSummary ?? "")),
        );
        for (const node of failed) lines.push(`${IN_VIEW.rule} in view: ${where} (${node.failureSummary ?? ""})`);
        for (const node of undecided) {
          const measured = MEASURED_CONTRAST.summary.test(node.failureSummary ?? "") ? `; ${measuredWords(measuredInView)}` : "";
          lines.push(`incomplete ${IN_VIEW.rule} in view: ${where} (${node.failureSummary ?? ""}${measured})`);
        }
        // A node the measurement above accepted was read: it is undecided and accepted, not unread.
        if (failed.length === 0 && unaccepted.length === 0 && of(results?.passes ?? []).length === 0) {
          lines.push(`incomplete ${IN_VIEW.rule}: ${where} (not decided in view)`);
        }
      }
      pending = pending.filter((selectors) => selectors !== first && !batch.includes(selectors));
    } finally {
      await saved.evaluate((positions) => {
        for (const { element, top, left } of positions.reverse()) element.scrollTo({ top, left, behavior: "instant" });
      });
      await saved.dispose();
    }
  }
  return lines;
};
// qadi-axe-judge:end

/**
 * The dock's root: the island's host inside the element the app renders for it, then the element that holds everything in it. A
 * development build mounts the dock in a root of its own beside the app (`devtools-apart-host`, so a paused page does not hide
 * it), and a production build inside the app (`devtools-host`).
 */
export const DOCK_ROOT = [':is([data-testid="devtools-host"], [data-testid="devtools-apart-host"]) > *', ".qd-root"] as const;

/** The lens overlay's root, on `body`, outside the dock's. */
export const OVERLAY_ROOT = [".qd-lens-host", ".qd-lens-overlay"] as const;

/** The sandbox banner's root: its own host on `body`, outside the dock's and the overlay's, then the region it draws. */
export const BANNER_ROOT = [".qd-banner-host", ".qd-banner"] as const;

/** Every root the island draws, by the name a failure gives it. */
const ROOTS: ReadonlyArray<readonly [string, readonly [string, string]]> = [
  ["dock", DOCK_ROOT],
  ["lens", OVERLAY_ROOT],
  ["banner", BANNER_ROOT],
];

/** The hosts of every root, the ones the animation wait asks. */
const HOSTS = ROOTS.map(([, root]) => root[0]).join(", ");

/**
 * The violations and the undecided nodes in one root, as `rule: selector` lines so a failure names what broke.
 *
 * It waits for every running animation first: the dock fades in over 120 ms, and a colour read mid-fade is a blend
 * of the text and the page behind it, which axe then judges as if it were the colour the dock is drawn in.
 */
export const violationsIn = async (page: Page, root: readonly [string, string]): Promise<ReadonlyArray<string>> => {
  await page.evaluate(async (selector) => {
    // `document.getAnimations()` does not reach into a shadow root, so each root is asked for its own.
    const hosts = document.querySelectorAll(selector);
    const roots = Array.from(hosts, (host) => host.shadowRoot).filter((found) => found !== null);
    await Promise.all(roots.flatMap((found) => found.getAnimations()).map((animation) => animation.finished));
  }, `${HOSTS}, ${root[0]}`);
  // qadi-axe-judge:begin — the judging below is byte-identical in the plain page and the Effect UI newsroom (`check-house-style.mjs`, axe-judge-copies)
  const results = await new AxeBuilder({ page }).include({ fromShadowDom: [root[0], root[1]] }).withTags(TAGS).analyze();
  // A scan that checked nothing would pass vacuously.
  expect(results.passes.length, `axe checked rules in ${root.join(" >> ")}`).toBeGreaterThan(0);
  const violations = results.violations.flatMap((violation) =>
    violation.nodes.map((node) => `${violation.id}: ${node.target.join(" >> ")} (${node.failureSummary ?? ""})`),
  );
  const undecided: string[] = [];
  for (const incomplete of results.incomplete) {
    const obscured = await obscuredIn(
      page,
      incomplete.nodes.map((node) => selectorsOf(node.target)),
    );
    const open = incomplete.nodes.filter((node, index) => {
      const target = node.target.join(" >> ");
      return !INCOMPLETE_ACCEPTED.some((row) => accepts(row, incomplete.id, target, node.failureSummary ?? "", obscured[index] === true));
    });
    const cut =
      incomplete.id === SCROLL_EDGE_CUT.rule
        ? await cutByScrollEdge(
            page,
            open.map((node) => selectorsOf(node.target)),
          )
        : [];
    const uncut = open.filter((node, index) => !(cut[index] === true && SCROLL_EDGE_CUT.summary.test(node.failureSummary ?? "")));
    const edged =
      incomplete.id === ANCESTOR_EDGE_CUT.rule
        ? await cutByAncestorEdge(
            page,
            uncut.map((node) => selectorsOf(node.target)),
          )
        : [];
    const unedged = uncut.filter((node, index) => !(edged[index] === true && ANCESTOR_EDGE_CUT.summary.test(node.failureSummary ?? "")));
    const gradients = incomplete.id === MEASURED_CONTRAST.rule ? unedged.filter((node) => MEASURED_CONTRAST.summary.test(node.failureSummary ?? "")) : [];
    const measured = await measuredContrast(
      page,
      gradients.map((node) => selectorsOf(node.target)),
    );
    const left = unedged.filter((node) => {
      const at = gradients.indexOf(node);
      return at < 0 || !meets(measured[at]);
    });
    const views =
      incomplete.id === IN_VIEW.rule
        ? await viewsOf(
            page,
            left.map((node) => selectorsOf(node.target)),
          )
        : [];
    const toDecide: Array<ReadonlyArray<string>> = [];
    left.forEach((node, index) => {
      if (views[index] === "out" || views[index] === "cut") toDecide.push(selectorsOf(node.target));
      else {
        const at = gradients.indexOf(node);
        const words = at < 0 ? "" : `; ${measuredWords(measured[at])}`;
        undecided.push(`incomplete ${incomplete.id}: ${node.target.join(" >> ")} (${node.failureSummary ?? ""}${words})`);
      }
    });
    undecided.push(...(await decidedInView(page, toDecide)));
  }
  return [...violations, ...undecided];
  // qadi-axe-judge:end
};

/** Where {@link scanBoth} finds the dock's host when the page is not the newsroom's own. */
export interface ScanOptions {
  /** The dock's host selector (the island's host element), in place of the newsroom's: the CLI-served page mounts it on `body`. */
  readonly dockHost?: string;
}

/** The colour schemes every state is scanned in, in this order. */
const SCHEMES = ["light", "dark"] as const;

/**
 * Scans every root the island draws and the page shows (its inner element rendered: a root with nothing drawn has nothing for
 * axe to check) in the light and then the dark scheme, by `page.emulateMedia`, and puts the scheme the page had back. It fails
 * on any violation or unaccepted incomplete result, each line naming the root, the scheme, the rule and the target, and fails
 * when no root is drawn at all, so a state that lost the island cannot pass as scanned.
 */
export const scanBoth = async (page: Page, where: string, options?: ScanOptions): Promise<void> => {
  const dockHost = options?.dockHost;
  const roots: typeof ROOTS =
    dockHost === undefined ? ROOTS : ROOTS.map(([name, root]) => [name, name === "dock" ? ([dockHost, root[1]] as const) : root] as const);
  const drawn = await page.evaluate(
    (roots) =>
      roots.map(([, [host, inner]]) => {
        const element = document.querySelector(host)?.shadowRoot?.querySelector(inner);
        if (element === null || element === undefined) return false;
        // A `display: contents` element has no box of its own, so what it draws is read through its contents.
        const contents = document.createRange();
        contents.selectNodeContents(element);
        return element.getClientRects().length > 0 || contents.getClientRects().length > 0;
      }),
    roots,
  );
  const present = roots.filter((_, index) => drawn[index] === true);
  expect(present.length, `${where}: the island draws a root to scan`).toBeGreaterThan(0);
  const wasDark = await page.evaluate(() => matchMedia("(prefers-color-scheme: dark)").matches);
  const found: Array<string> = [];
  for (const colorScheme of SCHEMES) {
    await page.emulateMedia({ colorScheme });
    for (const [name, root] of present) {
      for (const line of await violationsIn(page, root)) found.push(`${name} root (${root.join(" >> ")}), ${colorScheme}: ${line}`);
    }
  }
  await page.emulateMedia({ colorScheme: wasDark ? "dark" : "light" });
  expect(found, `${where}: axe at the five tags in every root, both schemes`).toEqual([]);
};
