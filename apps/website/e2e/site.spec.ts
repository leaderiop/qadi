import type { Locator, Page } from "@playwright/test";
import { curatedModels } from "../src/data/landing-content.js";
import { expectClears, measure, type Pair } from "./contrast.ts";
import { expect, test } from "./fixtures.ts";

/**
 * LAND-01 to LAND-06 across the pages no single plan owns: contrast of the landing and the new pages, the landing's
 * type ramp, the 320px width and the UI backstops. Every check reads the built page. The walkthrough is paused by
 * reduced motion, so a lit step is the same step for every measurement.
 */

const VOID: Pair["fg"] = { css: "var(--ink-void)" };
const body: Pair["fg"] = ["body", "background-color"];
const FIX = { reducedMotion: "reduce" } as const;

const SIZES_320 = { width: 320, height: 700 } as const;

test.describe("contrast", () => {
  test.use(FIX);

  test("LAND-01: the landing's pairs clear 4.5:1 for text and 3:1 for cues, with a comment line lit", async ({ page }) => {
    await page.goto("/", { waitUntil: "load" });
    // Step 2 lights a comment line, so the lit comment is rated over its tint.
    await page.locator('.step-dot[data-idx="1"]').click();
    // The lit tint and rule fade in over a transition; they are rated once it has finished.
    await page.evaluate(() => Promise.all(document.getAnimations().map((animation) => animation.finished)));
    const lit = ".hero-code .line[data-lit]";
    // The first lit line is the step's comment; a later lit line is code.
    const litCode = `${lit} ~ .line[data-lit]`;
    const unlit = ".hero-code .line:not([data-lit])";
    const panel = ["#hero-walkthrough", "background-color"] as const;
    const tint = [lit, "background-color"] as const;
    const litLayers = [tint, panel, body] as const;
    const panelLayers = [panel, body] as const;
    expectClears("landing hero", await measure(page, [
      { name: "h1 on ink", fg: ["h1.hero-title", "color"], min: 4.5 },
      { name: "h1 accent word on ink", fg: ["h1.hero-title span", "color"], min: 4.5 },
      { name: "lead on ink", fg: ["p.d2", "color"], min: 4.5 },
      { name: "requirements line on ink", fg: ["p.mono.d4", "color"], min: 4.5 },
      { name: "install line on void", fg: ["div.mono.d4 span:nth-child(2)", "color"], min: 4.5 },
      { name: "version badge on ink", fg: ["div.d5", "color"], bg: body, min: 4.5 },
      { name: "Get started on its fill", fg: [".btn-primary", "color"], min: 4.5 },
      { name: "Open the playground on ink", fg: [".btn-outline", "color"], layers: [[".btn-outline", "background-color"], body], min: 4.5 },
      { name: "outline button border (non-text) on ink", fg: [".btn-outline", "border-top-color"], bg: body, min: 3 },
      { name: "GitHub link on ink", fg: [".hero-grid a.mono", "color"], bg: body, min: 4.5 },
      { name: "lit code line on its tint", fg: [`${litCode} span`, "color"], layers: litLayers, min: 4.5 },
      { name: "unlit code line on the panel", fg: [`${unlit} span`, "color"], layers: panelLayers, min: 4.5 },
      { name: "lit comment line on its tint", fg: [`${lit} span`, "color"], layers: litLayers, min: 4.5 },
      { name: "lit rule (non-text) on the panel", fg: [lit, "border-left-color"], layers: panelLayers, min: 3 },
      { name: "step bar, lit (non-text) on void", fg: ['.step-dot[aria-current="step"]::after', "background-color"], bg: VOID, min: 3 },
      { name: "step bar, unlit (non-text) on void", fg: [".step-dot:not([aria-current])::after", "background-color"], bg: VOID, min: 3 },
      { name: "caption body on the panel", fg: ["#cap-body", "color"], layers: panelLayers, min: 4.5 },
      { name: "caption title on the panel", fg: ["#cap-title", "color"], layers: panelLayers, min: 4.5 },
      { name: "pause control on the panel", fg: ['[data-pause-for="hero-walkthrough"]', "color"], layers: panelLayers, min: 4.5 },
    ]));
  });

  test("LAND-03: the landing's sections, cards, chips, pills and footer clear their bars", async ({ page }) => {
    await page.goto("/", { waitUntil: "load" });
    expectClears("landing sections", await measure(page, [
      { name: "eyebrow on ink", fg: [".landing-section .eyebrow", "color"], min: 4.5 },
      { name: "section heading on ink", fg: [".landing-section h2", "color"], min: 4.5 },
      { name: "section lede on ink", fg: [".section-lede", "color"], min: 4.5 },
      { name: "problem card title", fg: [".problem-card h3", "color"], min: 4.5 },
      { name: "problem card text", fg: [".problem-card p", "color"], min: 4.5 },
      { name: "problem card link", fg: [".problem-card a", "color"], min: 4.5 },
      { name: "surface label", fg: [".surface-label", "color"], min: 4.5 },
      { name: "panel code on its region", fg: [".code-region span", "color"], min: 4.5 },
      { name: "SQL fragment", fg: [".surface-sql", "color"], min: 4.5 },
      { name: "surface note", fg: [".surface-note", "color"], min: 4.5 },
      { name: "feature chip", fg: [".ship-chip", "color"], min: 4.5 },
      { name: "feature title link", fg: [".ship-card h3 a", "color"], min: 4.5 },
      { name: "feature description", fg: [".ship-desc", "color"], min: 4.5 },
      { name: "feature demo line", fg: [".ship-demo", "color"], min: 4.5 },
      { name: "model pill", fg: [".model-pills .pill", "color"], min: 4.5 },
      { name: "All N link", fg: [".index-link", "color"], min: 4.5 },
      { name: "package name link", fg: [".pkgcard h3 a", "color"], min: 4.5 },
      { name: "package description", fg: [".pkgcard p", "color"], min: 4.5 },
      { name: "package tag", fg: [".pkg-tag", "color"], min: 4.5 },
      { name: "footer link", fg: [".footer-link", "color"], min: 4.5 },
      { name: "footer note", fg: ["footer p", "color"], min: 4.5 },
    ]));
  });

  test("LAND-03: the index pages' text and cues clear their bars", async ({ page }) => {
    await page.goto("/features/", { waitUntil: "load" });
    expectClears("/features/", await measure(page, [
      { name: "eyebrow", fg: [".eyebrow", "color"], min: 4.5 },
      { name: "h1", fg: ["h1", "color"], min: 4.5 },
      { name: "lede", fg: [".lede", "color"], min: 4.5 },
      { name: "principle title on a card", fg: [".principle-title", "color"], min: 4.5 },
      { name: "card text", fg: [".card:not(.feature) p:last-child", "color"], min: 4.5 },
      { name: "api chip", fg: [".card.feature .chip", "color"], min: 4.5 },
      { name: "feature title", fg: [".card.feature h2", "color"], min: 4.5 },
      { name: "feature description", fg: [".card.feature p", "color"], min: 4.5 },
      { name: "demo line", fg: [".card.feature .demo", "color"], min: 4.5 },
      { name: "page footer", fg: ["footer.site-footer", "color"], min: 4.5 },
    ]));
    await page.goto("/models/", { waitUntil: "load" });
    expectClears("/models/", await measure(page, [
      { name: "group title", fg: [".group-title", "color"], min: 4.5 },
      { name: "term", fg: [".models-dl dt", "color"], min: 4.5 },
      { name: "definition", fg: [".models-dl dd", "color"], min: 4.5 },
      { name: "partial-model footnote", fg: [".footnote", "color"], min: 4.5 },
      { name: "group mark, shipped (non-text)", fg: [".model-group.shipped svg", "color"], min: 3 },
      { name: "group mark, wiring (non-text)", fg: [".model-group.wiring svg", "color"], min: 3 },
      { name: "group mark, excluded (non-text)", fg: [".model-group.excluded svg", "color"], min: 3 },
      { name: "DAG edge (non-text) on the page", fg: [".dag-edge", "stroke"], layers: [[".dag-svg-wrap", "background-color"], body], min: 3 },
      { name: "DAG node label", fg: [".dag-label", "fill"], layers: [[".dag-node", "fill"], [".dag-svg-wrap", "background-color"], body], min: 4.5 },
      { name: "DAG node border (non-text)", fg: [".dag-node", "stroke"], layers: [[".dag-svg-wrap", "background-color"], body], min: 3 },
      { name: "roles code", fg: [".roles-code div span:last-child", "color"], min: 4.5 },
      { name: "models reference link", fg: [".dag-section a", "color"], min: 4.5 },
    ]));
    await page.goto("/packages/", { waitUntil: "load" });
    expectClears("/packages/", await measure(page, [
      { name: "lede", fg: [".lede", "color"], min: 4.5 },
      { name: "package name link", fg: [".card h2 a", "color"], min: 4.5 },
      { name: "tag pill", fg: [".pill:not(.gold)", "color"], min: 4.5 },
      { name: "card text", fg: [".card p:not(.peer)", "color"], min: 4.5 },
      { name: "install line", fg: [".install", "color"], min: 4.5 },
      ...((await page.locator(".pill.gold").count()) > 0
        ? [{ name: "not-yet-on-npm pill", fg: [".pill.gold", "color"] as const, min: 4.5 as const }]
        : []),
      ...((await page.locator(".peer").count()) > 0
        ? [{ name: "peer line", fg: [".peer", "color"] as const, min: 4.5 as const }]
        : []),
    ]));
  });

  test("LAND-05: the comparison's Qadi column, labels, marks and notes clear their bars", async ({ page }) => {
    await page.goto("/compare/", { waitUntil: "load" });
    const column = [["td.qadi", "background-color"], ["td:not(.qadi)", "background-color"], body] as const;
    expectClears("/compare/", await measure(page, [
      { name: "lede", fg: [".lede", "color"], min: 4.5 },
      { name: "checked line", fg: [".checked-line", "color"], min: 4.5 },
      { name: "Qadi column header on its tint", fg: ["th.tool.qadi a", "color"], layers: [["th.tool.qadi", "background-color"], body], min: 4.5 },
      { name: "tool header link", fg: ["th.tool:not(.qadi) a", "color"], layers: [["th.tool:not(.qadi)", "background-color"], body], min: 4.5 },
      { name: "group header", fg: ["th.group", "color"], layers: [["th.group", "background-color"], body], min: 4.5 },
      { name: "value word in the Qadi column", fg: ["td.qadi .word", "color"], layers: [["td.qadi", "background-color"], ["td:not(.qadi)", "background-color"], body], min: 4.5 },
      { name: "note reference in the Qadi column", fg: ["td.qadi .fnref", "color"], layers: [["td.qadi", "background-color"], ["td:not(.qadi)", "background-color"], body], min: 4.5 },
      { name: "value word outside the column", fg: ["td:not(.qadi) .word", "color"], min: 4.5 },
      { name: "row label", fg: ["tbody th.row-label", "color"], min: 4.5 },
      { name: "value mark (non-text) in the Qadi column", fg: ["td.qadi .val svg", "color"], layers: column, min: 3 },
      { name: "value mark (non-text) outside it", fg: ["td:not(.qadi) .val svg", "color"], min: 3 },
      { name: "Qadi column border (non-text)", fg: ["td.qadi", "border-left-color"], layers: [["td:not(.qadi)", "background-color"], body], min: 3 },
      { name: "note text", fg: [".notes li p", "color"], min: 4.5 },
      { name: "note for line", fg: [".note-for", "color"], min: 4.5 },
      { name: "source link", fg: [".sources a", "color"], min: 4.5 },
      { name: "source rows", fg: [".source-rows", "color"], min: 4.5 },
      { name: "situation", fg: [".situation", "color"], min: 4.5 },
      { name: "better fit", fg: [".fit", "color"], min: 4.5 },
      { name: "better fit link", fg: [".fit a", "color"], min: 4.5 },
    ]));
  });

  test("the measurement refuses a colour the canvas cannot parse instead of rating it as black", async ({ page }) => {
    await page.goto("/", { waitUntil: "load" });
    const pair = (css: string): Pair => ({ name: "planted", fg: { css }, bg: { css: "#ffffff" }, min: 4.5 });
    // Controls: a hex and a modern colour space parse, so the guard is seen to pass for the reason it names.
    expect(await measure(page, [pair("#000000")])).toEqual([{ name: "planted", min: 4.5, ratio: 21 }]);
    await measure(page, [pair("oklch(0.2 0.02 250)")]);
    await expect(measure(page, [pair("not-a-colour")])).rejects.toThrow(/cannot parse the colour "not-a-colour"/);
  });
});

test.describe("type ramp", () => {
  test.use(FIX);

  /** Every size and weight of every text node in the hero, `main` and the footer, with the element that sets it. */
  const typeOf = (page: Page) =>
    page.evaluate(() => {
      const found: Array<{
        tag: string;
        heading: string;
        watermark: boolean;
        size: number;
        weight: string;
        ar: boolean;
        in: string;
        text: string;
      }> = [];
      const roots = [...document.querySelectorAll("main, footer")];
      for (const root of roots) {
        const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
        for (let node = walker.nextNode(); node !== null; node = walker.nextNode()) {
          const text = (node.textContent ?? "").trim();
          const element = node.parentElement;
          if (text === "" || element === null) continue;
          if (element.closest("script, style, noscript") !== null) continue;
          const style = getComputedStyle(element);
          if (style.display === "none") continue;
          found.push({
            tag: element.tagName.toLowerCase(),
            // A span inside a heading (the accent word) is set by the heading.
            heading: element.closest("h1, h2")?.tagName.toLowerCase() ?? "",
            watermark: element.closest(".sec-num") !== null,
            size: Number.parseFloat(style.fontSize),
            weight: style.fontWeight,
            // The Arabic wordmark run is the one 500 (SUX-04).
            ar: element.closest('[lang="ar"]') !== null,
            in: element.closest("footer") !== null ? "footer" : "main",
            text: text.slice(0, 30),
          });
        }
      }
      return found;
    });

  /**
   * The four roles and the closed exceptions: Body 15 and Small 13, Heading 36 (28 to 36 under 40rem), Display 36 to 58,
   * the 130px watermark digit, and the footer wordmark, the logotype `SiteNav` also draws at 21px.
   */
  const outsideRamp = (rows: Awaited<ReturnType<typeof typeOf>>) =>
    rows
      .filter((row) => {
      if (row.size === 13 || row.size === 15 || row.size === 130) return false;
      if (row.heading === "h1") return !(row.size >= 36 && row.size <= 58.01);
      if (row.heading === "h2") return !(row.size >= 28 && row.size <= 36);
      // The watermark digit is 130px, and 64px under 60rem where the page shrinks it out of the heading's way.
      if (row.watermark) return !(row.size === 130 || row.size === 64);
      if (row.in === "footer" && row.size === 21 && row.text === "qadi") return false;
      return true;
    })
      // One line per size, tag and sample, so a failure names the rule to fix and not 300 text nodes.
      .map((row) => `${row.size}px <${row.tag}> in ${row.in}: "${row.text}"`)
      .filter((line, i, all) => all.indexOf(line) === i);

  /** The weights in use, each with one element that carries it: 400 and 600, and 500 only on the Arabic run (SUX-04). */
  const weightsOf = (rows: Awaited<ReturnType<typeof typeOf>>) =>
    rows
      .filter((row) => (row.ar ? row.weight !== "500" : row.weight !== "400" && row.weight !== "600"))
      .map((row) => `${row.weight} <${row.tag}> in ${row.in}: "${row.text}"`)
      .filter((line, i, all) => all.indexOf(line) === i);

  for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }, SIZES_320]) {
    test(`LAND-03: the landing's font sizes are the four roles and its weights 400 and 600 at ${viewport.width}px`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await page.goto("/", { waitUntil: "load" });
      const rows = await typeOf(page);
      expect(rows.length).toBeGreaterThan(100);
      expect(outsideRamp(rows)).toEqual([]);
      expect(weightsOf(rows)).toEqual([]);
    });
  }
});

test.describe("320px", () => {
  test.use({ ...FIX, viewport: SIZES_320 });

  const noSidewaysScroll = async (page: Page) => {
    const { scrollWidth, innerWidth } = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));
    expect(innerWidth).toBe(320);
    expect(scrollWidth).toBeLessThanOrEqual(innerWidth);
  };

  for (const path of ["/", "/features/", "/models/", "/packages/", "/compare/"]) {
    test(`LAND-03: ${path} does not scroll sideways at 320px`, async ({ page }) => {
      await page.goto(path, { waitUntil: "load" });
      await noSidewaysScroll(page);
    });
  }

  type Box = { x: number; y: number; width: number; height: number };
  const boxOf = async (locator: Locator): Promise<Box> => {
    const box = await locator.boundingBox();
    if (box === null) throw new Error("no box");
    return box;
  };
  const overlaps = (a: Box, b: Box) =>
    a.x < b.x + b.width - 0.5 && b.x < a.x + a.width - 0.5 && a.y < b.y + b.height - 0.5 && b.y < a.y + a.height - 0.5;
  const expectDisjoint = (boxes: ReadonlyArray<Box>) => {
    for (const [i, a] of boxes.entries()) for (const b of boxes.slice(i + 1)) expect(overlaps(a, b)).toBe(false);
  };

  test("LAND-01: the hero's h1, lead and three actions wrap without overlap or sideways scroll", async ({ page }) => {
    await page.goto("/", { waitUntil: "load" });
    const parts = [
      page.locator("h1.hero-title"),
      page.locator("p.d2"),
      page.locator(".hero-grid .btn-primary"),
      page.locator(".hero-grid .btn-outline"),
      page.locator(".hero-grid a.mono"),
    ];
    const boxes = await Promise.all(parts.map(boxOf));
    expectDisjoint(boxes);
    for (const box of boxes) expect(box.x + box.width).toBeLessThanOrEqual(320.5);
    await noSidewaysScroll(page);
  });

  test("LAND-01: the hero code panel stays inside the page, whatever its lines hold", async ({ page }) => {
    await page.goto("/", { waitUntil: "load" });
    const panel = await boxOf(page.locator("#hero-walkthrough"));
    expect(panel.x).toBeGreaterThanOrEqual(0);
    expect(panel.x + panel.width).toBeLessThanOrEqual(320.5);
    await noSidewaysScroll(page);
  });

  test("LAND-01: Get started links to /docs/ and Open the playground to /playground/, and both resolve", async ({ page }) => {
    await page.goto("/", { waitUntil: "load" });
    await expect(page.getByRole("link", { name: "Get started" }).first()).toHaveAttribute("href", "/docs/");
    await expect(page.getByRole("link", { name: "Open the playground" }).first()).toHaveAttribute("href", "/playground/");
    for (const href of ["/docs/", "/playground/"]) {
      const response = await page.request.get(href);
      expect(response.status()).toBe(200);
    }
  });

  test("LAND-03: the pause control and the step buttons keep a 44px target and stay clear of the panel chrome", async ({ page }) => {
    await page.goto("/", { waitUntil: "load" });
    const pause = page.locator('[data-pause-for="hero-walkthrough"]');
    await expect(pause).toBeVisible();
    const targets = [await boxOf(pause), ...(await Promise.all((await page.locator(".step-dot").all()).map(boxOf)))];
    for (const box of targets) {
      expect(box.width).toBeGreaterThanOrEqual(44);
      expect(box.height).toBeGreaterThanOrEqual(44);
    }
    // The chrome the pause control sits beside: the three diamonds and the file name.
    const chrome = await Promise.all(
      (await page.locator("#hero-walkthrough > div:nth-child(2) > span").all()).map(boxOf),
    );
    expect(chrome.length).toBeGreaterThanOrEqual(4);
    for (const box of chrome) expect(overlaps(targets[0] as Box, box)).toBe(false);
    expectDisjoint(targets.slice(1));
    const panel = await boxOf(page.locator("#hero-walkthrough"));
    for (const box of targets) expect(box.x + box.width).toBeLessThanOrEqual(panel.x + panel.width + 0.5);
  });

  test("LAND-06: a code line in the panel never wraps mid-token, at 320px and at 1440px", async ({ page }) => {
    for (const width of [320, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/", { waitUntil: "load" });
      const rows = await page.locator(".code-region").evaluateAll((regions) =>
        regions.flatMap((region) =>
          [...region.querySelectorAll(":scope > div")].map((line) => {
            const style = getComputedStyle(line);
            return {
              whiteSpace: style.whiteSpace,
              height: line.getBoundingClientRect().height,
              lineHeight: Number.parseFloat(style.lineHeight),
              text: (line.textContent ?? "").length,
            };
          }),
        ),
      );
      expect(rows.length).toBeGreaterThan(10);
      expect(Math.max(...rows.map((row) => row.text))).toBeGreaterThanOrEqual(40);
      for (const row of rows) {
        expect(row.whiteSpace).toBe("pre");
        if (row.text > 0) expect(row.height).toBeLessThanOrEqual(row.lineHeight + 1);
      }
      if (width === 320) await noSidewaysScroll(page);
    }
  });

  test("LAND-03: every footer link has a 44px target", async ({ page }) => {
    for (const width of [320, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/", { waitUntil: "load" });
      const boxes = await Promise.all((await page.locator(".footer-link").all()).map(boxOf));
      expect(boxes.length).toBeGreaterThan(10);
      for (const box of boxes) {
        expect(box.height).toBeGreaterThanOrEqual(44);
        expect(box.width).toBeGreaterThanOrEqual(44);
      }
      expectDisjoint(boxes);
    }
  });

  test("LAND-03: the model pills wrap across lines without overlap", async ({ page }) => {
    await page.goto("/", { waitUntil: "load" });
    const pills = page.locator(".model-pills .pill");
    await expect(pills).toHaveCount(curatedModels.length);
    const boxes = await Promise.all((await pills.all()).map(boxOf));
    expectDisjoint(boxes);
    expect(new Set(boxes.map((box) => Math.round(box.y))).size).toBeGreaterThan(1);
    for (const box of boxes) expect(box.x + box.width).toBeLessThanOrEqual(320.5);
  });

  test("LAND-03: a long package name stays inside its card at 320px", async ({ page }) => {
    await page.goto("/", { waitUntil: "load" });
    const cards = await page.locator(".pkgcard").all();
    expect(cards.length).toBeGreaterThan(0);
    for (const card of cards) {
      const cardBox = await boxOf(card);
      const link = card.locator("h3 a");
      const linkBox = await boxOf(link);
      expect(linkBox.x + linkBox.width).toBeLessThanOrEqual(cardBox.x + cardBox.width + 0.5);
      expect(await link.evaluate((element) => element.scrollWidth <= element.clientWidth + 1 || getComputedStyle(element).display === "inline")).toBe(true);
    }
    await page.goto("/packages/", { waitUntil: "load" });
    for (const card of await page.locator(".card").all()) {
      const cardBox = await boxOf(card);
      const link = card.locator("h2 a");
      const linkBox = await boxOf(link);
      expect(linkBox.x + linkBox.width).toBeLessThanOrEqual(cardBox.x + cardBox.width + 0.5);
    }
  });
});
