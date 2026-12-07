import type { Page } from "@playwright/test";
import { NAV_LINKS, activeHref } from "../src/data/site-nav.js";
import { pageTitle } from "../src/data/site-pages.js";
import { expect, test } from "./fixtures.ts";

/**
 * One header on every page (SUX-05): the same six links in the same order, the brand to `/`, the page's own link marked
 * current and no other, and a skip link that lands in `main`. It runs in Chromium, Firefox and WebKit (the
 * `CROSS_ENGINE` match in `playwright.config.ts`): keyboard focus and the fragment jump are engine behaviour.
 */
test.use({ viewport: { width: 1440, height: 900 } });

/** The header's page links, not the brand and not the GitHub button. */
const pageLinks = (page: Page) => page.locator("#nav-links > a.navlink");

/** The links' text and target, in document order. */
const linksOf = (page: Page) =>
  pageLinks(page).evaluateAll((anchors) =>
    anchors.map((a) => ({ label: a.textContent?.trim() ?? "", href: a.getAttribute("href") ?? "" })),
  );

/** Everything the header promises on `path`: the list, the brand and which link is current. */
const expectHeader = async (page: Page, path: string) => {
  await page.goto(path, { waitUntil: "load" });
  expect(await linksOf(page), path).toEqual(NAV_LINKS.map(({ href, label }) => ({ label, href })));
  await expect(page.locator(".brand-link").first(), path).toHaveAttribute("href", "/");

  const current = activeHref(path);
  const marked = await pageLinks(page).evaluateAll((anchors) =>
    anchors.filter((a) => a.getAttribute("aria-current") === "page").map((a) => a.getAttribute("href")),
  );
  expect(marked, path).toEqual(current === undefined ? [] : [current]);
};

/**
 * The first Tab lands on the skip link, and following it lands in `main`. WebKit on macOS skips links on a plain Tab
 * (Safari's "Press Tab to highlight each item" is off), so there the key is Option+Tab, which reaches the first link
 * the same way.
 */
const expectSkipLink = async (page: Page, browserName: string) => {
  await page.keyboard.press(browserName === "webkit" && process.platform === "darwin" ? "Alt+Tab" : "Tab");
  const skip = page.getByRole("link", { name: "Skip to content" });
  await expect(skip).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("main#main-content")).toBeFocused();
};

/**
 * The pages that carry the one header: the landing, the docs, a blog post, and the three standalone pages beside
 * `/features/`. `shell` marks those rendered through `SitePage`, whose skip link is this spec's to prove; the docs
 * carry Starlight's own, and the blog joins the shell with its restyle.
 */
const PAGES = [
  { path: "/", shell: true },
  { path: "/docs/", shell: false },
  { path: "/blog/introducing-qadi/", shell: false },
  { path: "/compliance/", shell: true },
  { path: "/playground/", shell: true },
  { path: "/compare/", shell: true },
] as const;

for (const { path, shell } of PAGES) {
  test(`SUX-05: ${path} reads the one link list, the brand to /, and marks only its own link${shell ? ", and its skip link reaches main" : ""}`, async ({
    page,
    browserName,
  }) => {
    await expectHeader(page, path);
    if (shell) await expectSkipLink(page, browserName);
  });
}

for (const [path, maxWidth] of [
  ["/compliance/", 780],
  ["/playground/", 1120],
] as const) {
  test(`SUX-05: the shell's main on ${path} keeps the page's own ${maxWidth}px rule`, async ({ page }) => {
    await page.goto(path, { waitUntil: "load" });
    const main = page.locator("main#main-content");
    await expect(main).toHaveCSS("max-width", `${maxWidth}px`);
    await expect(main).toHaveCSS("box-sizing", "border-box");
    const box = await main.boundingBox();
    expect(box?.width ?? Infinity).toBeLessThanOrEqual(maxWidth);
  });
}

test("SUX-05: /features/ reads the one link list, the brand to /, its own canonical and title, and a skip link that reaches main", async ({
  page,
  browserName,
}) => {
  await expectHeader(page, "/features/");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", "https://qadi.dev/features/");
  await expect(page).toHaveTitle(pageTitle("/features/"));
  await expectSkipLink(page, browserName);
});
