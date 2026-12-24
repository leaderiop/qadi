import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures.ts";

/** PLAY-01: the playground is reachable from the site navigation, which every page shares. */

const LABELS = ["Home", "Docs", "Playground", "Devtools", "Compare", "Blog", "Compliance"] as const;

const navLink = (page: Page, name: string) =>
  page.locator("#nav-links").getByRole("link", { name, exact: true });

const openMenu = async (page: Page) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto("/compliance/", { waitUntil: "load" });
  await page.locator(".nav-toggle").click();
  await expect(page.locator(".nav-toggle")).toHaveAttribute("aria-expanded", "true");
};

test("the Playground nav link reaches the playground from the mobile menu and the docs header", async ({ page }) => {
  await openMenu(page);
  await navLink(page, "Playground").click();
  await expect(page).toHaveURL(/\/playground\/$/);
  await expect(page.locator("h1")).toHaveText("Evaluate a policy");

  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/docs/", { waitUntil: "load" });
  await navLink(page, "Playground").click();
  await expect(page).toHaveURL(/\/playground\/$/);
  await expect(page.locator("h1")).toHaveText("Evaluate a policy");
});

test("seven nav links fit inside the 320 px mobile menu without clipping", async ({ page }) => {
  await openMenu(page);
  for (const label of LABELS) {
    const link = navLink(page, label);
    await expect(link).toBeVisible();
    const box = await link.boundingBox();
    expect(box, label).not.toBeNull();
    expect(box?.x ?? -1, label).toBeGreaterThanOrEqual(0);
    expect((box?.x ?? 0) + (box?.width ?? 0), label).toBeLessThanOrEqual(320);
  }
  const links = await page.evaluate(() => {
    const el = document.getElementById("nav-links");
    return { scroll: el?.scrollWidth ?? 0, client: el?.clientWidth ?? 0 };
  });
  expect(links.scroll).toBeLessThanOrEqual(links.client);
  // Polled: opening the menu locks the body's scroll a frame after the click.
  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth))
    .toBeLessThanOrEqual(0);
});

for (const [path, own] of [
  ["/playground/", "Playground"],
  ["/docs/devtools-showcase/", "Devtools"],
  ["/compare/", "Compare"],
  ["/blog/", "Blog"],
  ["/compliance/", "Compliance"],
] as const) {
  test(`${path} marks only its own nav entry, each a plain text label`, async ({ page }) => {
    await page.goto(path, { waitUntil: "load" });
    for (const label of LABELS) {
      const link = navLink(page, label);
      await expect(link).toHaveText(label);
      await expect(link.locator("svg, img")).toHaveCount(0);
      if (label === own) {
        await expect(link).toHaveAttribute("aria-current", "page");
        await expect(link).toHaveClass(/\bnav-active\b/);
      } else {
        await expect(link).not.toHaveAttribute("aria-current", /.*/);
        await expect(link).not.toHaveClass(/\bnav-active\b/);
      }
    }
  });
}
