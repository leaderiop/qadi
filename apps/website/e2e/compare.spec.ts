import { checkedOn, groups, noteNumbers, rows, tools, whenNotToUse } from "../src/data/compare.js";
import { expect, test } from "./fixtures.ts";

const notes = noteNumbers(rows, tools);

test("LAND-05: the group headers stand in the fixed order, each over its own tools", async ({ page }) => {
  await page.goto("/compare/", { waitUntil: "load" });
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  await expect(page.locator("thead th.group")).toHaveText(groups.map((g) => g.name));
  const spans = await page.locator("thead th.group").evaluateAll((els) => els.map((el) => Number(el.getAttribute("colspan"))));
  expect(spans).toEqual(groups.map((g) => g.tools.length));
  const columns = groups.flatMap((g) => g.tools).map((id) => tools.find((t) => t.id === id)?.column);
  await expect(page.locator("thead th.tool")).toHaveText(columns as string[]);
  for (const tool of tools) {
    await expect(page.locator("thead th.tool").filter({ hasText: tool.column }).getByRole("link")).toHaveAttribute("href", tool.docs);
  }
});

test("LAND-05: every partial and no cell carries a reference whose note exists, and no note stands alone", async ({ page }) => {
  await page.goto("/compare/", { waitUntil: "load" });
  const refs = page.locator("td .fnref");
  await expect(refs).toHaveCount(notes.size);
  const hrefs = await refs.evaluateAll((els) => els.map((el) => el.getAttribute("href")));
  expect(hrefs).toEqual([...notes.values()].map((n) => `#fn-${n}`));
  for (const n of notes.values()) {
    await expect(page.locator(`#fn-${n}`)).toHaveCount(1);
    await expect(page.locator(`#fnref-${n}`)).toHaveAttribute("aria-label", `Note ${n}`);
  }
  await expect(page.locator("ol.notes > li")).toHaveCount(notes.size);
});

test("LAND-05: the date line shows the data's date and links the repository's issues", async ({ page }) => {
  await page.goto("/compare/", { waitUntil: "load" });
  const line = page.locator(".checked-line");
  await expect(line).toContainText(`Checked on ${checkedOn(rows)}.`);
  await expect(line.getByRole("link", { name: "Open an issue" })).toHaveAttribute("href", /\/issues$/);
});

test("LAND-05: every row stays in data order, and at least two are rows where Qadi is not yes", async ({ page }) => {
  await page.goto("/compare/", { waitUntil: "load" });
  const labels = await page.locator("tbody th.row-label").allTextContents();
  expect(labels).toEqual(rows.map((r) => r.label));
  const losses = rows.filter((r) => r.cells["qadi"]?.value !== "yes");
  expect(losses.length).toBeGreaterThanOrEqual(2);
});

test("LAND-05: the last section is When not to use Qadi, with every item and a closing line", async ({ page }) => {
  await page.goto("/compare/", { waitUntil: "load" });
  await expect(page.locator("main h2").last()).toHaveText("When not to use Qadi");
  await expect(page.locator(".not-use > li")).toHaveCount(whenNotToUse.length);
  await expect(page.locator(".closing a")).toHaveText(["Open the playground", "Get started"]);
});

test("LAND-05: no value word takes a colour but Parchment, and the Qadi column is marked by its border", async ({ page }) => {
  await page.goto("/compare/", { waitUntil: "load" });
  const parchment = await page.locator("h1").evaluate((el) => getComputedStyle(el).color);
  const colours = await page.locator(".word").evaluateAll((els) => els.map((el) => getComputedStyle(el).color));
  expect(colours.length).toBeGreaterThan(0);
  expect(new Set(colours)).toEqual(new Set([parchment]));
  const border = await page.locator("tbody td.qadi").first().evaluate((el) => getComputedStyle(el).borderLeftColor);
  const other = await page.locator("tbody td:not(.qadi)").first().evaluate((el) => getComputedStyle(el).borderLeftColor);
  expect(border).not.toBe(other);
});

test("LAND-05: the page repeats no id, holds no check glyph, opens no tab without noopener and runs no animation", async ({ page }) => {
  await page.goto("/compare/", { waitUntil: "load" });
  const ids = await page.locator("[id]").evaluateAll((els) => els.map((el) => el.id));
  expect(new Set(ids).size).toBe(ids.length);
  expect(/[✓✔☑✅]/u.test(await page.locator("body").innerText())).toBe(false);
  const rels = await page.locator("a[target=_blank]").evaluateAll((els) => els.map((el) => el.getAttribute("rel") ?? ""));
  for (const rel of rels) expect(rel).toContain("noopener");
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
});

for (const width of [1280, 1440]) {
  test(`UI 134: at ${width}px the whole table fits its region, with no column cut off and no scroll hint`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/compare/", { waitUntil: "load" });
    const region = page.getByRole("region", { name: "Comparison table, scrolls sideways" });
    const { scrollWidth, clientWidth } = await region.evaluate((el) => ({ scrollWidth: el.scrollWidth, clientWidth: el.clientWidth }));
    expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
    const last = await page.locator("thead th.tool").last().boundingBox();
    const box = await region.boundingBox();
    expect(last).not.toBeNull();
    expect(box).not.toBeNull();
    expect((last?.x ?? 0) + (last?.width ?? 0)).toBeLessThanOrEqual((box?.x ?? 0) + (box?.width ?? 0) + 1);
    await expect(page.locator(".scroll-hint")).toBeHidden();
  });
}

test("UI 134: below 76rem the table still scrolls inside its region, and says so", async ({ page }) => {
  await page.setViewportSize({ width: 1000, height: 900 });
  await page.goto("/compare/", { waitUntil: "load" });
  await expect(page.locator(".scroll-hint")).toBeVisible();
  const region = page.getByRole("region", { name: "Comparison table, scrolls sideways" });
  expect(await region.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeGreaterThan(0);
});

for (const width of [1440, 1000]) {
  test(`UI 134: at ${width}px a column header breaks between words only, so "(archived)" stays whole`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/compare/", { waitUntil: "load" });
    const lines = await page.locator("thead th.tool a").evaluateAll((links) =>
      links.flatMap((link) => {
        const text = link.firstChild;
        if (text === null || text.nodeType !== Node.TEXT_NODE) return [];
        const content = text.textContent ?? "";
        // One client rect per line a word occupies: a word broken across lines yields two or more.
        return content.split(" ").map((word) => {
          const at = content.indexOf(word);
          const range = document.createRange();
          range.setStart(text, at);
          range.setEnd(text, at + word.length);
          return { word, rects: range.getClientRects().length };
        });
      }),
    );
    expect(lines.some((l) => l.word === "(archived)")).toBe(true);
    expect(lines.filter((l) => l.rects !== 1)).toStrictEqual([]);
  });
}

test("UI 134: nothing on /compare/ is set in a weight other than 400 or 600", async ({ page }) => {
  await page.goto("/compare/", { waitUntil: "load" });
  const weights = await page.locator("main *").evaluateAll((els) =>
    els.filter((el) => [...el.childNodes].some((n) => n.nodeType === Node.TEXT_NODE && (n.textContent ?? "").trim() !== "")).map((el) => getComputedStyle(el).fontWeight),
  );
  expect(new Set(weights)).toStrictEqual(new Set(["400", "600"]));
});

test.describe("at 320px", () => {
  test.use({ viewport: { width: 320, height: 700 } });

  test("LAND-05: the page does not scroll sideways, and the table scrolls inside its focusable region", async ({ page }) => {
    await page.goto("/compare/", { waitUntil: "load" });
    const { scrollWidth, innerWidth } = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));
    expect(innerWidth).toBe(320);
    expect(scrollWidth).toBeLessThanOrEqual(innerWidth);

    const region = page.getByRole("region", { name: "Comparison table, scrolls sideways" });
    await region.focus();
    await expect(region).toBeFocused();
    const room = await region.evaluate((el) => el.scrollWidth - el.clientWidth);
    expect(room).toBeGreaterThan(0);
    await region.evaluate((el) => el.scrollTo({ left: 120 }));
    expect(await region.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0);
    await expect(page.locator(".scroll-hint")).toBeVisible();
    expect(await page.locator("tbody th.row-label").first().evaluate((el) => getComputedStyle(el).position)).toBe("sticky");
  });

  test("LAND-05: a when-not-to-use item wraps at 320px", async ({ page }) => {
    await page.goto("/compare/", { waitUntil: "load" });
    const widest = await page.locator(".not-use > li").evaluateAll((els) => Math.max(...els.map((el) => el.scrollWidth - el.clientWidth)));
    expect(widest).toBeLessThanOrEqual(0);
  });
});
