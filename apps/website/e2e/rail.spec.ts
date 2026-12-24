import type { Locator, Page } from "@playwright/test";
import { HEIGHT, SHORT, WIDTHS, expect, test } from "./fixtures.ts";

/**
 * The section rail and its label in Chromium, Firefox and WebKit (the `CROSS_ENGINE` match in `playwright.config.ts`):
 * where the rail shows is one mobile-first rule, and neither it nor its label ever covers content (SUX-01, D-08, D-09).
 * Three engines because 134 found WebKit hiding the rail at exactly 960px, where a `(width < 60rem)` query read a
 * classic scrollbar into the width.
 */

/** A rectangle in viewport pixels. */
interface Box {
  readonly left: number;
  readonly right: number;
  readonly top: number;
  readonly bottom: number;
  /** What the box belongs to, for a failure message. */
  readonly what: string;
}

/** The viewport's width in px at which the label starts to show: 118rem, the widest label's room (see `landing.css`). */
const LABEL_FROM = 118 * 16;

/**
 * The boxes of the page's content inside `main`: every element that is not `aria-hidden` (nor inside an `aria-hidden`
 * subtree) and is one of: an element with a direct non-whitespace text node, `pre`, `code`, `[role="region"]`,
 * `table`, `figure`, `img`, `svg`, `button`, `a`, or a card (a class ending in `card`). Section and landmark
 * containers, the decorative hero pattern, the dividers and the watermark digits are not content. A box is clipped
 * by every ancestor that clips its overflow, because a long line inside a scrolling region is not under the rail.
 * An element inside an `svg` is part of that `svg`'s box.
 */
const contentBoxes = (page: Page): Promise<ReadonlyArray<Box>> =>
  page.evaluate(() => {
    const main = document.querySelector("main");
    if (main === null) throw new Error("the page has no main");
    const containers = new Set(["SECTION", "HEADER", "FOOTER", "NAV", "MAIN", "ASIDE", "ARTICLE"]);
    const kinds = "pre, code, [role='region'], table, figure, img, svg, button, a";
    const isCard = (element: Element) => [...element.classList].some((name) => name.endsWith("card"));
    const hasOwnText = (element: Element) =>
      [...element.childNodes].some((node) => node.nodeType === Node.TEXT_NODE && (node.textContent ?? "").trim() !== "");
    const clipped = (element: Element) => {
      const rect = element.getBoundingClientRect();
      let { left, right, top, bottom } = rect;
      for (let parent = element.parentElement; parent !== null; parent = parent.parentElement) {
        const style = getComputedStyle(parent);
        const clipsX = style.overflowX !== "visible";
        const clipsY = style.overflowY !== "visible";
        if (!clipsX && !clipsY) continue;
        const box = parent.getBoundingClientRect();
        if (clipsX) {
          left = Math.max(left, box.left);
          right = Math.min(right, box.right);
        }
        if (clipsY) {
          top = Math.max(top, box.top);
          bottom = Math.min(bottom, box.bottom);
        }
      }
      return { left, right, top, bottom };
    };
    const found: Array<Box> = [];
    for (const element of main.querySelectorAll("*")) {
      if (element.closest("[aria-hidden='true'], .section-rail") !== null) continue;
      if (element.parentElement?.closest("svg") != null) continue;
      if (containers.has(element.tagName) && !isCard(element)) continue;
      if (!(hasOwnText(element) || element.matches(kinds) || isCard(element))) continue;
      const box = clipped(element);
      if (box.right - box.left <= 0 || box.bottom - box.top <= 0) continue;
      const name = `${element.tagName.toLowerCase()}${element.className && typeof element.className === "string" ? `.${element.className.split(" ")[0]}` : ""}`;
      found.push({ ...box, what: `${name} "${(element.textContent ?? "").trim().slice(0, 30)}"` });
    }
    return found;
  });

/** The box of a rail dot's label (its `::after`), from the dot's rect and the pseudo-element's own computed size and placement. */
const labelBox = (dot: Locator): Promise<Box> =>
  dot.evaluate((element) => {
    const style = getComputedStyle(element, "::after");
    const px = (value: string) => Number.parseFloat(value);
    const width = px(style.width) + px(style.paddingLeft) + px(style.paddingRight) + px(style.borderLeftWidth) + px(style.borderRightWidth);
    const height = px(style.height) + px(style.paddingTop) + px(style.paddingBottom) + px(style.borderTopWidth) + px(style.borderBottomWidth);
    const rect = element.getBoundingClientRect();
    const right = rect.right - px(style.right);
    const top = rect.top + px(style.top) - height / 2;
    return { left: right - width, right, top, bottom: top + height, what: `label "${element.getAttribute("data-tip")}"` };
  });

/** Layout rounds to 1/60px in Firefox, so an edge that should touch can overshoot by a few millionths of a pixel. */
const EPSILON = 0.05;

/**
 * The boxes `box` covers, by horizontal extent alone. The rail is fixed and travels the whole page, so what matters
 * is whether content ever reaches the rail's column or the label's, not whether it does at one scroll position: a
 * box touching the content edge is disjoint, and an overlap under `EPSILON` is rounding, not an overlap.
 */
const covered = (box: Box, content: ReadonlyArray<Box>): ReadonlyArray<string> =>
  content
    .filter((other) => box.left < other.right - EPSILON && other.left < box.right - EPSILON)
    .map((other) => other.what);

/** The rail's own box. */
const railBox = (page: Page): Promise<Box> =>
  page.locator(".section-rail").evaluate((element) => {
    const { left, right, top, bottom } = element.getBoundingClientRect();
    return { left, right, top, bottom, what: "the rail" };
  });

/** A label's computed `display`, `visibility` and `opacity`. */
const labelState = (dot: Locator) =>
  dot.evaluate((element) => {
    const style = getComputedStyle(element, "::after");
    return { display: style.display, visibility: style.visibility, opacity: style.opacity };
  });

test("SUX-01: the rail is hidden at 959px and 1280x560, and shown at 960px and 961px", async ({ page }) => {
  await page.setViewportSize({ width: 959, height: HEIGHT });
  await page.goto("/", { waitUntil: "load" });
  await expect(page.locator(".section-rail")).toBeHidden();
  for (const width of [960, 961]) {
    await page.setViewportSize({ width, height: HEIGHT });
    await expect(page.locator(".section-rail"), `${width}px`).toBeVisible();
  }
  await page.setViewportSize(SHORT);
  await expect(page.locator(".section-rail")).toBeHidden();
});

test("SUX-01: at every matrix width where the rail shows, its box is disjoint from every content box", async ({ page }) => {
  const failing: Array<string> = [];
  for (const width of WIDTHS.filter((w) => w >= 960)) {
    await page.setViewportSize({ width, height: HEIGHT });
    await page.goto("/", { waitUntil: "load" });
    const content = await contentBoxes(page);
    expect(content.length, `${width}px: content found`).toBeGreaterThan(40);
    const hit = covered(await railBox(page), content);
    if (hit.length > 0) failing.push(`${width}px: ${[...new Set(hit)].slice(0, 5).join(", ")}`);
  }
  expect(failing).toStrictEqual([]);
});

test("SUX-01: at 118rem and at 1920px each dot's label, focused in turn, shows and is disjoint from every content box", async ({ page }) => {
  const failing: Array<string> = [];
  for (const width of [LABEL_FROM, 1920]) {
    await page.setViewportSize({ width, height: HEIGHT });
    await page.goto("/", { waitUntil: "load" });
    const content = await contentBoxes(page);
    const dots = page.locator(".section-rail-dot");
    const count = await dots.count();
    expect(count).toBe(10);
    // A key press first, so a script's `focus()` counts as keyboard focus in every engine.
    await page.keyboard.press("Shift");
    for (let index = 0; index < count; index += 1) {
      const dot = dots.nth(index);
      await dot.focus();
      await expect(dot).toBeFocused();
      await page.evaluate(() => Promise.all(document.getAnimations().map((animation) => animation.finished)));
      expect((await labelState(dot)).visibility, `${width}px, dot ${index}`).toBe("visible");
      const hit = covered(await labelBox(dot), content);
      if (hit.length > 0) failing.push(`${width}px, dot ${index}: ${[...new Set(hit)].slice(0, 3).join(", ")}`);
    }
  }
  expect(failing).toStrictEqual([]);
});

test("SUX-01: the label shows only from 118rem, never at rest, and is not rendered below it even when focused", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: HEIGHT });
  await page.goto("/", { waitUntil: "load" });
  const dot = page.locator(".section-rail-dot").first();
  await page.keyboard.press("Shift");
  await dot.focus();
  await expect(dot).toBeFocused();
  expect((await labelState(dot)).display, "1440px, focused").toBe("none");
  await dot.hover();
  expect((await labelState(dot)).display, "1440px, hovered").toBe("none");

  await page.setViewportSize({ width: LABEL_FROM - 1, height: HEIGHT });
  expect((await labelState(dot)).display, `${LABEL_FROM - 1}px`).toBe("none");

  await page.setViewportSize({ width: LABEL_FROM, height: HEIGHT });
  await page.mouse.move(0, 0);
  await page.locator("#api").scrollIntoViewIfNeeded();
  await expect(page.locator('.section-rail-dot[data-section="api"]')).toHaveAttribute("aria-current", "true");
  const current = page.locator('.section-rail-dot[data-section="api"]');
  expect((await labelState(current)).visibility, "the current section at rest").toBe("hidden");
  expect((await labelState(current)).display, `${LABEL_FROM}px`).toBe("block");
  await current.focus();
  expect((await labelState(current)).visibility, "the current section focused").toBe("visible");
  await current.blur();
  expect((await labelState(current)).visibility, "the current section after blur").toBe("hidden");
  const first = page.locator(".section-rail-dot").first();
  await first.hover();
  expect((await labelState(first)).visibility, "hovered").toBe("visible");
});

test("SUX-01: the overlap check can fail: a label shown at rest at 1440px is reported over content", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: HEIGHT });
  await page.goto("/", { waitUntil: "load" });
  await page.addStyleTag({
    content: `.section-rail-dot[aria-current="true"][data-tip]::after { display: block !important; opacity: 1 !important; visibility: visible !important; }`,
  });
  await page.locator("#api").scrollIntoViewIfNeeded();
  const current = page.locator('.section-rail-dot[data-section="api"]');
  await expect(current).toHaveAttribute("aria-current", "true");
  expect((await labelState(current)).visibility).toBe("visible");
  const hit = covered(await labelBox(current), await contentBoxes(page));
  expect(hit.length, "the planted label's overlaps").toBeGreaterThan(0);
});
