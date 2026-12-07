import type { Page } from "@playwright/test";
import { PART11_SOURCE, anchorOf, disclosures, rows } from "../src/data/part11.js";
import { expectClears, measure, type Pair } from "./contrast.ts";
import { expect, test } from "./fixtures.ts";

/**
 * LAND-07 on `/compliance/`: the Part 11 table is a stacked card per row at narrow widths and a real table from 48rem,
 * every control renders, its disclosures and count line sit above it, and the page carries no check mark, no verdict
 * green and no Deny red. Every check reads the built page; the contrast pairs are the section's, the two labels the page
 * shared with it and the callout and not-list recoloured from red to Seal Gold.
 */

const SIZES_320 = { width: 320, height: 700 } as const;
const body: Pair["fg"] = ["body", "background-color"];
const CARD: Pair["fg"] = { css: "var(--bg-card)" };

const noSidewaysScroll = async (page: Page, width: number) => {
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  expect(innerWidth).toBe(width);
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth);
};

/** The y of the bottom of the element above and of the top of the one below, so "above" is a measurement. */
const edges = async (page: Page, selector: string) => {
  const box = await page.locator(selector).first().boundingBox();
  if (box === null) throw new Error(`no box for ${selector}`);
  return { top: box.y, bottom: box.y + box.height };
};

const expectAboveTable = async (page: Page) => {
  const table = await edges(page, "table.p11");
  const disclosure = await edges(page, ".disclosures");
  const count = await edges(page, ".p11-count");
  expect(disclosure.bottom).toBeLessThanOrEqual(count.top);
  expect(count.bottom).toBeLessThanOrEqual(table.top);
  await expect(page.locator(".disclosures li")).toHaveCount(disclosures.length);
};

test.describe("320px", () => {
  test.use({ viewport: SIZES_320 });

  test("LAND-07: each Part 11 row is a stacked card, all of them render, and the page does not scroll sideways", async ({ page }) => {
    await page.goto("/compliance/", { waitUntil: "load" });
    await noSidewaysScroll(page, 320);
    const rowEls = page.locator("table.p11 tr[id^='part11-']");
    await expect(rowEls).toHaveCount(rows.length);
    // Every body row but a subpart header is one of them, so a row with no id is counted too.
    await expect(page.locator("table.p11 tbody tr:not(.p11-subpart)")).toHaveCount(rows.length);
    for (const row of rows) {
      const el = page.locator(`#${anchorOf(row.ref)}`);
      await expect(el, row.ref).toBeVisible();
      expect(await el.evaluate((node) => getComputedStyle(node).display), row.ref).toBe("block");
      // The row's cells stack: the supports block sits below the control, the provide block below that.
      const control = await edges(page, `#${anchorOf(row.ref)} th.p11-control`);
      const supports = await edges(page, `#${anchorOf(row.ref)} td.p11-supports`);
      const provide = await edges(page, `#${anchorOf(row.ref)} td.p11-provide`);
      expect(control.bottom, row.ref).toBeLessThanOrEqual(supports.top);
      expect(supports.bottom, row.ref).toBeLessThanOrEqual(provide.top);
      // Each cell carries its own visible label, a text node and not generated content.
      await expect(page.locator(`#${anchorOf(row.ref)} td.p11-supports .p11-label`)).toBeVisible();
      await expect(page.locator(`#${anchorOf(row.ref)} td.p11-provide .p11-label`)).toBeVisible();
    }
  });

  test("LAND-07: the disclosures and the count line sit above the table, and stay readable", async ({ page }) => {
    await page.goto("/compliance/", { waitUntil: "load" });
    await expectAboveTable(page);
    for (const selector of [".disclosures", ".p11-count", ".disclosures li"]) {
      const boxes = await page.locator(selector).evaluateAll((els) =>
        els.map((el) => {
          const r = el.getBoundingClientRect();
          return { left: r.left, right: r.right, overflows: el.scrollWidth > el.clientWidth + 1 };
        }),
      );
      for (const box of boxes) {
        expect(box.left).toBeGreaterThanOrEqual(0);
        expect(box.right).toBeLessThanOrEqual(320.5);
        expect(box.overflows).toBe(false);
      }
    }
  });

  test("LAND-07: the header row is kept for assistive technology and not shown", async ({ page }) => {
    await page.goto("/compliance/", { waitUntil: "load" });
    const box = await page.locator(".p11-head").boundingBox();
    expect(box === null || (box.width <= 1 && box.height <= 1)).toBe(true);
    await expect(page.locator(".p11-head th")).toHaveText(["Control", "Qadi supports", "You provide"]);
    await expect(page.locator("table.p11 > caption")).toBeVisible();
  });
});

test.describe("1440px and the 48rem boundary", () => {
  test("LAND-07: the table has three columns at 1440, with the disclosures above it", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/compliance/", { waitUntil: "load" });
    await noSidewaysScroll(page, 1440);
    await expectAboveTable(page);
    expect(await page.locator("table.p11").evaluate((node) => getComputedStyle(node).display)).toBe("table");
    const first = rows[0];
    if (first === undefined) throw new Error("no row");
    const id = anchorOf(first.ref);
    const control = await page.locator(`#${id} th.p11-control`).boundingBox();
    const supports = await page.locator(`#${id} td.p11-supports`).boundingBox();
    const provide = await page.locator(`#${id} td.p11-provide`).boundingBox();
    if (control === null || supports === null || provide === null) throw new Error("no cell box");
    expect(supports.x).toBeGreaterThan(control.x + control.width - 1);
    expect(provide.x).toBeGreaterThan(supports.x + supports.width - 1);
    expect(Math.abs(supports.y - control.y)).toBeLessThan(2);
    // The stacked-card labels are for the narrow layout only.
    await expect(page.locator(".p11-label").first()).toBeHidden();
  });

  for (const [width, display] of [
    [767, "block"],
    [768, "table"],
  ] as const) {
    test(`LAND-07: at ${width}px the table is ${display === "table" ? "a table" : "stacked cards"}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/compliance/", { waitUntil: "load" });
      expect(await page.locator("table.p11").evaluate((node) => getComputedStyle(node).display)).toBe(display);
      await noSidewaysScroll(page, width);
    });
  }
});

for (const size of [{ width: 1440, height: 900 }, SIZES_320]) {
  test(`UI 134: at ${size.width}px the Part 11 section's text is on its 15, 13 and 12px scale`, async ({ page }) => {
    await page.setViewportSize(size);
    await page.goto("/compliance/", { waitUntil: "load" });
    const sizes = await page.locator("#part11 *:not(h2)").evaluateAll((els) =>
      els
        .filter((el) => [...el.childNodes].some((n) => n.nodeType === Node.TEXT_NODE && (n.textContent ?? "").trim() !== ""))
        .map((el) => getComputedStyle(el).fontSize),
    );
    expect(sizes.length).toBeGreaterThan(100);
    expect(new Set(sizes)).toStrictEqual(new Set(["15px", "13px", "12px"]));
  });
}

test("UI 134: nothing on /compliance/ is set in a weight other than 400 or 600, headings included", async ({ page }) => {
  await page.goto("/compliance/", { waitUntil: "load" });
  const weights = await page.locator("main *").evaluateAll((els) =>
    els
      .filter((el) => [...el.childNodes].some((n) => n.nodeType === Node.TEXT_NODE && (n.textContent ?? "").trim() !== ""))
      .map((el) => getComputedStyle(el).fontWeight),
  );
  expect(new Set(weights)).toStrictEqual(new Set(["400", "600"]));
});

test("UI 134: from 64rem the Part 11 table is wider than the reading column and stays inside the window", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/compliance/", { waitUntil: "load" });
  const wide = await page.locator("table.p11").boundingBox();
  const column = await page.locator("main").boundingBox();
  if (wide === null || column === null) throw new Error("no box");
  expect(wide.width).toBeGreaterThan(1000);
  expect(wide.x).toBeGreaterThanOrEqual(48);
  await noSidewaysScroll(page, 1440);
  expect(column.width).toBeLessThanOrEqual(780);
  for (const width of [1024, 1100]) {
    await page.setViewportSize({ width, height: 900 });
    await noSidewaysScroll(page, width);
    const box = await page.locator("table.p11").boundingBox();
    expect((box?.x ?? -1) >= 0 && (box?.x ?? 0) + (box?.width ?? 0) <= width).toBe(true);
  }
});

test.describe("the page's own words and tokens", () => {
  test("LAND-07: the sections are numbered 01 to 05 and Part 11 is 03", async ({ page }) => {
    await page.goto("/compliance/", { waitUntil: "load" });
    await expect(page.locator("main h2 .section-number")).toHaveText(["01", "02", "03", "04", "05"]);
    await expect(page.locator("#part11 h2")).toHaveText("03 21 CFR Part 11 controls");
    await expect(page.locator("main h2").nth(3)).toContainText("What this explicitly is not");
    await expect(page.getByText("Not 21 CFR Part 11 support out of the box.")).toHaveCount(1);
  });

  test("LAND-07: the caption names the eCFR URL and the date, and every id on the page is unique", async ({ page }) => {
    await page.goto("/compliance/", { waitUntil: "load" });
    const caption = page.locator("table.p11 > caption");
    await expect(caption).toContainText(PART11_SOURCE.upToDate);
    await expect(caption.getByRole("link", { name: PART11_SOURCE.url })).toHaveAttribute("href", PART11_SOURCE.url);
    const duplicates = await page.evaluate(() => {
      const seen = new Map<string, number>();
      for (const el of document.querySelectorAll("[id]")) seen.set(el.id, (seen.get(el.id) ?? 0) + 1);
      return [...seen].filter(([, n]) => n > 1).map(([id]) => id);
    });
    expect(duplicates).toEqual([]);
  });

  test("LAND-07: no check glyph, no Allow Green, no Deny red and no --danger anywhere on the page", async ({ page }) => {
    await page.goto("/compliance/", { waitUntil: "load" });
    const html = await page.content();
    const hrefs = await page.evaluate(() => [...document.querySelectorAll("link[rel=stylesheet]")].map((l) => (l as HTMLLinkElement).href));
    const sheets = await Promise.all(hrefs.map(async (href) => (await page.request.get(href)).text()));
    const everything = [html, ...sheets].join("\n");
    // The check marks as code points (a numeric reference or a CSS escape paints the same mark), and as generated content.
    expect(everything.match(/[✅☑✓✔\u{1F5F8}\u{1F5F9}]/gu) ?? []).toEqual([]);
    expect(everything.match(/&#(?:x0*(?:2705|2611|2713|2714|1f5f8|1f5f9)|0*(?:9989|9745|10003|10004|128504|128505))\b/gi) ?? []).toEqual([]);
    expect(everything.match(/\\0*(?:2705|2611|2713|2714|1f5f8|1f5f9)(?![0-9a-f])/gi) ?? []).toEqual([]);
    const generated = await page.evaluate(() =>
      [...document.querySelectorAll("body, body *")].flatMap((el) =>
        ["::before", "::after"].map((pseudo) => getComputedStyle(el, pseudo).content).filter((content) => /[✅☑✓✔\u{1F5F8}\u{1F5F9}]/u.test(content)),
      ),
    );
    expect(generated).toEqual([]);
    expect(everything.includes("var(--danger)")).toBe(false);
    expect(everything.includes("--danger")).toBe(false);
    // The built CSS spells colours as `oklch(75% .14 150)`, so the tokens are judged as painted colours, not as text: every
    // element's computed colours, and its pseudo-elements', are resolved to sRGB and compared with the two tokens.
    const painted = await page.evaluate(() => {
      const canvas = document.createElement("canvas");
      canvas.width = 1;
      canvas.height = 1;
      const context = canvas.getContext("2d", { willReadFrequently: true });
      if (context === null) throw new Error("no 2d context");
      const rgba = (css: string) => {
        context.clearRect(0, 0, 1, 1);
        context.fillStyle = css;
        context.fillRect(0, 0, 1, 1);
        return [...context.getImageData(0, 0, 1, 1).data];
      };
      const near = (a: number[], b: number[]) => [0, 1, 2].every((i) => Math.abs((a[i] ?? 0) - (b[i] ?? 0)) <= 8);
      const tokens = { allow: rgba("oklch(0.75 0.14 150)"), deny: rgba("oklch(0.65 0.16 25)") };
      const props = ["color", "backgroundColor", "borderTopColor", "borderRightColor", "borderBottomColor", "borderLeftColor", "outlineColor", "textDecorationColor", "fill", "stroke"] as const;
      const hits: string[] = [];
      for (const el of document.querySelectorAll("body, body *")) {
        for (const pseudo of [null, "::before", "::after"]) {
          const style = getComputedStyle(el, pseudo);
          for (const prop of props) {
            const css = style[prop];
            if (css === "" || css === "none") continue;
            const value = rgba(css);
            if (value[3] === 0) continue;
            for (const [name, token] of Object.entries(tokens)) {
              if (near(value, token)) hits.push(`${name}: <${el.tagName.toLowerCase()}${el.id === "" ? "" : `#${el.id}`}>${pseudo ?? ""} ${prop} ${css}`);
            }
          }
        }
      }
      return hits;
    });
    expect(painted).toEqual([]);
  });
});

test.describe("contrast", () => {
  test("LAND-07: the Part 11 section's pairs, the recoloured callout and dashes and the shared labels clear their bars", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/compliance/", { waitUntil: "load" });
    const id = anchorOf(rows[0]?.ref ?? "");
    expectClears("/compliance/ Part 11", await measure(page, [
      { name: "section lede", fg: ["#part11 .section-lede", "color"], min: 4.5 },
      { name: "disclosures label on its card", fg: [".disclosures-label", "color"], min: 4.5 },
      { name: "disclosure text on its card", fg: [".disclosures li", "color"], min: 4.5 },
      { name: "disclosure lead on its card", fg: [".disclosures li strong", "color"], min: 4.5 },
      { name: "disclosures border (non-text)", fg: [".disclosures", "border-top-color"], min: 3 },
      { name: "count line", fg: [".p11-count", "color"], min: 4.5 },
      { name: "caption", fg: ["table.p11 > caption", "color"], min: 4.5 },
      { name: "caption link", fg: ["table.p11 > caption a", "color"], min: 4.5 },
      { name: "column header on its band", fg: [".p11-head th", "color"], min: 4.5 },
      { name: "subpart row", fg: [".p11-subpart th", "color"], min: 4.5 },
      { name: "section number in the control cell", fg: [`#${id} .p11-ref`, "color"], min: 4.5 },
      { name: "title in the control cell", fg: [`#${id} .p11-title`, "color"], min: 4.5 },
      { name: "editorial note in the control cell", fg: [`#${id} .p11-editorial`, "color"], min: 4.5 },
      { name: "supports cell", fg: [`#${id} td.p11-supports`, "color"], min: 4.5 },
      { name: "provide cell", fg: [`#${id} td.p11-provide`, "color"], min: 4.5 },
      { name: "code in a supports cell", fg: ["td.p11-supports code", "color"], layers: [["td.p11-supports code", "background-color"], ["td.p11-supports", "background-color"]], min: 4.5 },
      { name: "does-not-address diamond (non-text)", fg: [".p11-diamond", "color"], layers: [["td.p11-supports", "background-color"]], min: 3 },
    ]));
    // The stacked card's own labels are measured where they are shown.
    await page.setViewportSize(SIZES_320);
    expectClears("/compliance/ Part 11 at 320", await measure(page, [
      { name: "stacked label on its card", fg: [`#${id} .p11-label`, "color"], layers: [[`#${id}`, "background-color"], body], min: 4.5 },
      { name: "supports text on the stacked card", fg: [`#${id} td.p11-supports .p11-body`, "color"], layers: [[`#${id}`, "background-color"], body], min: 4.5 },
    ]));
  });

  test("LAND-07: the page's other labels clear 4.5:1, the recoloured callout and dashes and the column labels of the invariants table", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/compliance/", { waitUntil: "load" });
    expectClears("/compliance/ page", await measure(page, [
      { name: "invariants table label on --bg", fg: [".inv-table th", "color"], layers: [body], min: 4.5 },
      { name: "invariants table label on --bg-card", fg: [".inv-table th", "color"], layers: [CARD, body], min: 4.5 },
      { name: "not-list dash (gold)", fg: [".not-list .glyph", "color"], min: 4.5 },
      { name: "callout label", fg: [".callout-warn .callout-label", "color"], min: 4.5 },
      { name: "callout border (non-text)", fg: [".callout-warn", "border-top-color"], min: 3 },
      { name: "design principle note", fg: [".principle .mono", "color"], min: 4.5 },
      { name: "evidence stat label", fg: [".stat .label", "color"], min: 4.5 },
      { name: "measured line", fg: [".measured-line", "color"], min: 4.5 },
      { name: "footer", fg: ["footer.site-footer", "color"], min: 4.5 },
    ]));
  });
});
