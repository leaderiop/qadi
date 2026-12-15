/**
 * The narrow layout: at 375px nothing scrolls the page sideways, a long title is shown whole, and the toolbar's
 * controls all sit inside the viewport.
 *
 * Each is a backstop for a rule of the UI contract (titles wrap and are never truncated, the toolbar wraps, long
 * words wrap with `overflow-wrap: anywhere`, one column with 16px gutters). A real engine is where layout is
 * measured; happy-dom has none.
 */
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { longTitleArticle, nadiaCanaryDraft } from "../src/domain/articles.ts";
import type { Persona } from "../src/domain/users.ts";
import { decideQuiet } from "./support/Waits.ts";

test.use({ viewport: { width: 375, height: 812 } });

const signIn = async (page: Page, user: Persona): Promise<void> => {
  expect((await page.request.post("/session", { data: { user } })).status()).toBe(204);
};

/** The client has adopted the page and asked for its re-check, and its decisions requests are quiet (the dock's stream stays open). */
const settled = async (page: Page): Promise<void> => {
  await page.waitForFunction(() => (window.newsroomE2e?.decisionFetches().length ?? 0) > 0);
  await decideQuiet(page);
};

/** How far the page is wider than the window: positive is a sideways scroll. */
const overflowOf = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);

test("at 375px no page scrolls sideways", async ({ page }) => {
  const pages: ReadonlyArray<readonly [Persona, string]> = [
    ["editor", "/"],
    ["editor", `/articles/${longTitleArticle.id}`],
    // The canary draft as its author: a body that is one unbroken token after a sentence.
    ["reporter", `/articles/${nadiaCanaryDraft.id}`],
    ["editor", "/nothing-is-here"],
  ];
  for (const [user, path] of pages) {
    await signIn(page, user);
    await page.goto(path);
    if (path !== "/nothing-is-here") await settled(page);
    expect(await overflowOf(page), `${user} at ${path}`).toBeLessThanOrEqual(0);
  }
});

test("a long title is shown whole, on the desk and on its page", async ({ page }) => {
  await signIn(page, "editor");

  await page.goto("/");
  await settled(page);
  const cell = page.getByRole("cell", { name: longTitleArticle.title, exact: true });
  await expect(cell).toHaveText(longTitleArticle.title);
  expect(await cell.evaluate((element) => getComputedStyle(element).textOverflow)).not.toBe("ellipsis");
  // The table is wider than the window and scrolls inside its own focusable region, never the page.
  const region = page.getByRole("region", { name: "Articles" });
  expect(await region.evaluate((element) => getComputedStyle(element).overflowX)).toBe("auto");
  expect(await overflowOf(page)).toBeLessThanOrEqual(0);

  await page.goto(`/articles/${longTitleArticle.id}`);
  await settled(page);
  const heading = page.getByRole("heading", { level: 1 });
  await expect(heading).toHaveText(longTitleArticle.title);
  expect(await heading.evaluate((element) => getComputedStyle(element).textOverflow)).not.toBe("ellipsis");
  // Whole means wrapped onto lines: the heading is taller than one line, and inside the window.
  const box = await heading.boundingBox();
  expect(box?.height ?? 0).toBeGreaterThan(40);
  expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(375);
});

test("the toolbar wraps and every control is inside the viewport", async ({ page }) => {
  await signIn(page, "editor");
  await page.goto("/");
  await settled(page);

  const toolbar = page.getByTestId("toolbar");
  expect(await toolbar.evaluate((element) => getComputedStyle(element).flexWrap)).toBe("wrap");
  for (const id of ["viewer", "user-select", "switch-user", "sign-out", "recheck"]) {
    const control = page.getByTestId(id);
    await expect(control).toBeVisible();
    const box = await control.boundingBox();
    expect(box?.x ?? -1, id).toBeGreaterThanOrEqual(0);
    expect((box?.x ?? 0) + (box?.width ?? 0), id).toBeLessThanOrEqual(375);
  }
});

test("the desk's header row stays at the top of its region while the rows scroll inside it", async ({ page }) => {
  await signIn(page, "editor");
  await page.goto("/");
  await settled(page);

  const region = page.getByRole("region", { name: "Articles" });
  await page.locator("tbody tr").nth(150).scrollIntoViewIfNeeded();
  expect(await region.evaluate((element) => element.scrollTop)).toBeGreaterThan(1000);
  const regionBox = await region.boundingBox();
  const headerBox = await page.locator("th").first().boundingBox();
  expect(Math.abs((headerBox?.y ?? -100) - (regionBox?.y ?? 100))).toBeLessThanOrEqual(1);
});

test.describe("at 1280px", () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test("the desk's header row stays at the top while its 200 rows scroll", async ({ page }) => {
    await signIn(page, "editor");
    await page.goto("/");
    await settled(page);

    const header = page.locator("th").first();
    await page.locator("tbody tr").nth(150).scrollIntoViewIfNeeded();
    expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(1000);
    const box = await header.boundingBox();
    expect(Math.abs(box?.y ?? -100)).toBeLessThanOrEqual(1);
  });

  test("a desk cell has the 8px padding of the spacing scale", async ({ page }) => {
    await signIn(page, "editor");
    await page.goto("/");
    await settled(page);

    const cell = page.locator("tbody td").first();
    const padding = await cell.evaluate((element) => {
      const style = getComputedStyle(element);
      return [style.paddingTop, style.paddingBottom];
    });
    expect(padding).toEqual(["8px", "8px"]);
  });

  test("an enabled button changes its background under the pointer", async ({ page }) => {
    await signIn(page, "editor");
    await page.goto("/");
    await settled(page);

    const button = page.getByRole("button", { name: "Re-check access" });
    const background = () => button.evaluate((element) => getComputedStyle(element).backgroundColor);
    const before = await background();
    await button.hover();
    expect(await background()).not.toBe(before);
  });
});
