import type { Page } from "@playwright/test";
import { expectClears, measure, type Pair } from "./contrast.ts";
import { HEIGHT, WIDTHS, expect, test } from "./fixtures.ts";

/**
 * The hero's code panel in Chromium, Firefox and WebKit (the `CROSS_ENGINE` match in `playwright.config.ts`): every line
 * is one rendered row, the region scrolls sideways inside itself and never the page, the keyboard reaches it in the
 * order the contract states, and every token clears 4.5:1 in every walkthrough step and in the reduced-motion start
 * (SUX-02, D-10, D-11). Widths, line wrapping and token colour are all what an engine renders, so one engine proves
 * nothing about another.
 */
test.use({ viewport: { width: 1440, height: HEIGHT } });

const REGION = ".hero-code-region";

/** What the page says about each rendered line of the hero listing: its height against its line height. */
const lineRows = (page: Page) =>
  page.locator(".hero-code .line").evaluateAll((lines) =>
    lines.map((line) => ({
      height: line.getBoundingClientRect().height,
      lineHeight: Number.parseFloat(getComputedStyle(line).lineHeight),
    })),
  );

test("SUX-02: at every matrix width each hero line is one row, the region scrolls inside itself and the page does not", async ({ page, browserName }) => {
  const failing: Array<string> = [];
  let overflowed = 0;
  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: HEIGHT });
    await page.goto("/", { waitUntil: "load" });
    const rows = await lineRows(page);
    expect(rows.length, `${width}px: lines`).toBeGreaterThan(10);
    const wrapped = rows.filter((row) => row.height > row.lineHeight * 1.5).length;
    if (wrapped > 0) failing.push(`${width}px: ${wrapped} lines wrap`);

    const page_ = await page.evaluate(() => ({ scrollWidth: document.documentElement.scrollWidth, innerWidth }));
    if (page_.scrollWidth !== page_.innerWidth) failing.push(`${width}px: the page scrolls sideways (${page_.scrollWidth} > ${page_.innerWidth})`);

    const region = page.locator(REGION);
    const { scrollWidth, clientWidth } = await region.evaluate((element) => ({ scrollWidth: element.scrollWidth, clientWidth: element.clientWidth }));
    if (scrollWidth > clientWidth) {
      overflowed += 1;
      // Playwright's WebKit delivers no keyboard scrolling to any scroller (a bare `tabindex="0"` overflow div does
      // not move on ArrowRight either), so there the region is scrolled by the wheel; the keyboard reaches it in every
      // engine, which the tab-order test below proves.
      if (browserName === "webkit") {
        await region.hover();
        await page.mouse.wheel(60, 0);
      } else {
        await region.focus();
        for (let press = 0; press < 3; press += 1) await page.keyboard.press("ArrowRight");
      }
      try {
        await expect.poll(() => region.evaluate((element) => element.scrollLeft), { timeout: 2_000 }).toBeGreaterThan(0);
      } catch {
        failing.push(`${width}px: the region does not scroll`);
      }
    }
  }
  // The longest line is 67 characters, so a phone width must overflow: a run where nothing did would prove nothing.
  expect(overflowed, "widths where the region overflows").toBeGreaterThan(0);
  expect(failing).toStrictEqual([]);
});

test("SUX-02: the hero's tab order is Get started, Open the playground, GitHub, copy, Pause, the code region, then the four step buttons", async ({ page, browserName }) => {
  await page.goto("/", { waitUntil: "load" });
  // WebKit on macOS skips links on a plain Tab (Safari's "Press Tab to highlight each item" is off), so there the key is Option+Tab.
  const tab = browserName === "webkit" && process.platform === "darwin" ? "Alt+Tab" : "Tab";
  await page.locator(".hero-grid .btn-primary").focus();
  const order = [
    ".hero-grid .btn-outline",
    '.hero-grid a[href*="github"]',
    "#copy-install",
    '[data-pause-for="hero-walkthrough"]',
    REGION,
    '.step-dot[data-idx="0"]',
    '.step-dot[data-idx="1"]',
    '.step-dot[data-idx="2"]',
    '.step-dot[data-idx="3"]',
  ];
  for (const selector of order) {
    await page.keyboard.press(tab);
    await expect(page.locator(selector), selector).toBeFocused();
  }
});

/** One pair per token of the listing: its colour over the line's tint (lit lines), the panel and the page. */
const tokenPairs = async (page: Page): Promise<ReadonlyArray<Pair>> => {
  const lines = await page.locator(".hero-code .line").evaluateAll((elements) =>
    elements.map((line) => ({ tokens: line.querySelectorAll(":scope > span").length, lit: line.hasAttribute("data-lit") })),
  );
  const panel = ["#hero-walkthrough", "background-color"] as const;
  const body = ["body", "background-color"] as const;
  return lines.flatMap((line, i) =>
    Array.from({ length: line.tokens }, (_, j): Pair => {
      const row = `.hero-code .line:nth-of-type(${i + 1})`;
      return {
        name: `line ${i + 1} token ${j + 1}${line.lit ? " (lit)" : ""}`,
        fg: [`${row} > span:nth-of-type(${j + 1})`, "color"],
        layers: line.lit ? [[row, "background-color"], panel, body] : [panel, body],
        min: 4.5,
      };
    }),
  );
};

/** Waits for the lit tint's and rule's transition, so a token is rated over the colour a reader sees. */
const settled = (page: Page) => page.evaluate(() => Promise.all(document.getAnimations().map((animation) => animation.finished)));

test("SUX-02: every token clears 4.5:1 in each walkthrough step", async ({ page }) => {
  await page.goto("/", { waitUntil: "load" });
  const dots = page.locator(".step-dot");
  const count = await dots.count();
  expect(count).toBe(4);
  for (let step = 0; step < count; step += 1) {
    await dots.nth(step).click();
    await expect(dots.nth(step)).toHaveAttribute("aria-current", "step");
    await settled(page);
    const pairs = await tokenPairs(page);
    expect(pairs.length, `step ${step + 1}: tokens`).toBeGreaterThan(40);
    expect(pairs.some((pair) => pair.name.endsWith("(lit)")), `step ${step + 1}: a lit line`).toBe(true);
    expectClears(`hero step ${step + 1}`, await measure(page, pairs));
  }
});

test("SUX-02: every token clears 4.5:1 in the reduced-motion start", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/", { waitUntil: "load" });
  await expect(page.locator('.step-dot[data-idx="0"]')).toHaveAttribute("aria-current", "step");
  await settled(page);
  const pairs = await tokenPairs(page);
  expect(pairs.length, "tokens").toBeGreaterThan(40);
  expectClears("hero step reduced-motion start", await measure(page, pairs));
});
