import { readdirSync } from "node:fs";
import type { Page } from "@playwright/test";
import { NAV_LINKS, activeHref } from "../src/data/site-nav.js";
import { pageTitle } from "../src/data/site-pages.js";
import { expectClears, measure } from "./contrast.ts";
import { expect, test, withoutHitArea44 } from "./fixtures.ts";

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
 * carry Starlight's own.
 */
const PAGES = [
  { path: "/", shell: true },
  { path: "/docs/", shell: false },
  { path: "/blog/introducing-qadi/", shell: true },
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

/**
 * The first family of `selector`'s computed `font-family` must start with the family of a loaded `FontFace` whose family
 * starts with `brand` (and not `not`). A loaded face is the proof: `document.fonts.check` answers true for a family that
 * does not exist.
 */
const brandFaceOf = (page: Page, selector: string, brand: string, not = "\u0000") =>
  page
    .locator(selector)
    .first()
    .evaluate(
      async (element, [wanted, excluded]) => {
        await document.fonts.ready;
        const unquote = (value: string) => value.replaceAll('"', "").replaceAll("'", "");
        const face = [...document.fonts].find((f) => {
          const family = unquote(f.family);
          return f.status === "loaded" && family.startsWith(wanted ?? "") && !family.startsWith(excluded ?? "");
        });
        const first = unquote(getComputedStyle(element).fontFamily.split(",")[0] ?? "");
        return { face: face === undefined ? undefined : unquote(face.family), first };
      },
      [brand, not] as const,
    );

const expectBrandFace = async (page: Page, selector: string, brand: string, not?: string) => {
  const { face, first } = await brandFaceOf(page, selector, brand, not);
  expect(face, `a loaded ${brand} FontFace for ${selector}`).toBeDefined();
  expect(first.startsWith(face ?? "\u0000"), `${selector} computes "${first}", the loaded face is "${face}"`).toBe(true);
};

test("SUX-05: a blog post's body, h1, h2 and code are set in loaded brand faces", async ({ page }) => {
  await page.goto("/blog/introducing-qadi/", { waitUntil: "load" });
  await expectBrandFace(page, ".qadi-post-body p", "IBM Plex Sans", "IBM Plex Sans Arabic");
  await expectBrandFace(page, "h1", "Marcellus");
  await expectBrandFace(page, ".qadi-post-body h2", "Marcellus");
  await expectBrandFace(page, ".qadi-post-body :not(pre) > code", "IBM Plex Mono");
  await expectBrandFace(page, ".qadi-post-body pre code", "IBM Plex Mono");
});

test.describe("a blog post at 360px", () => {
  test.use({ viewport: { width: 360, height: 900 } });

  test("SUX-05: a post's title, prose, inline code and code blocks fit the column", async ({ page }) => {
    await page.goto("/blog/introducing-qadi/", { waitUntil: "load" });
    await page.evaluate(() => document.fonts.ready);
    const { scroll, inner, blocks } = await page.evaluate(() => ({
      scroll: document.documentElement.scrollWidth,
      inner: window.innerWidth,
      blocks: [...document.querySelectorAll(".qadi-post pre")].map((pre) => ({
        fits: pre.scrollWidth <= pre.clientWidth,
        overflow: getComputedStyle(pre).overflowX,
      })),
    }));
    expect(scroll, "the page does not scroll sideways").toBe(inner);
    expect(blocks.length, "the post has code blocks").toBeGreaterThan(0);
    for (const block of blocks) expect(block.fits || ["auto", "scroll"].includes(block.overflow)).toBe(true);
  });
});

test("SUX-05: /blog/ lists one whole-row link per post, with tag pills, 44px targets and 4.5:1 text", async ({ page }) => {
  await page.goto("/blog/", { waitUntil: "load" });
  const posts = readdirSync(new URL("../src/content/blog/", import.meta.url)).filter((name) => name.endsWith(".md"));
  const rows = page.locator(".qadi-post-row");
  await expect(rows).toHaveCount(posts.length);
  expect(await withoutHitArea44(rows), "every row is a 44px-tall link").toStrictEqual([]);
  expect(await withoutHitArea44(page.locator(".blog-footer a")), "RSS is 44px tall").toStrictEqual([]);
  await expect(page.locator(".qadi-post-tags .pill").first()).toBeVisible();
  await expectBrandFace(page, ".qadi-post-row-title", "Marcellus");
  expectClears(
    "blog index",
    await measure(page, [
      { name: "date", fg: [".qadi-post-date", "color"], min: 4.5 },
      { name: "title", fg: [".qadi-post-row-title", "color"], min: 4.5 },
      { name: "description", fg: [".qadi-post-row-desc", "color"], min: 4.5 },
      { name: "tag", fg: [".qadi-post-tags .pill", "color"], min: 4.5 },
      { name: "eyebrow", fg: [".eyebrow", "color"], min: 4.5 },
      { name: "footer", fg: [".blog-footer span", "color"], min: 4.5 },
    ]),
  );
});

test("SUX-05: a docs code block is set in a loaded IBM Plex Mono face", async ({ page }) => {
  await page.goto("/docs/", { waitUntil: "load" });
  // The text is in the `code` element; the `pre` around it keeps the user agent's own `monospace`.
  await expectBrandFace(page, ".expressive-code pre code", "IBM Plex Mono");
});

test("SUX-05: a post's meta, back link, prose, h1 and footer clear 4.5:1", async ({ page }) => {
  await page.goto("/blog/introducing-qadi/", { waitUntil: "load" });
  const code = ".qadi-post-body :not(pre) > code";
  expect(await withoutHitArea44(page.locator(".qadi-back-link, .blog-footer a")), "back and RSS links are 44px").toStrictEqual([]);
  expectClears(
    "blog post",
    await measure(page, [
      { name: "meta", fg: [".qadi-post-meta", "color"], min: 4.5 },
      { name: "back link", fg: [".qadi-back-link", "color"], min: 4.5 },
      { name: "prose", fg: [".qadi-post-body p", "color"], min: 4.5 },
      { name: "prose link", fg: [".qadi-post-body p a", "color"], min: 4.5 },
      { name: "h1", fg: [".qadi-post-title", "color"], min: 4.5 },
      { name: "h2", fg: [".qadi-post-body h2", "color"], min: 4.5 },
      { name: "inline code", fg: [code, "color"], bg: [code, "background-color"], min: 4.5 },
      { name: "footer", fg: [".blog-footer span", "color"], min: 4.5 },
      { name: "RSS", fg: [".blog-footer a", "color"], min: 4.5 },
    ]),
  );
});
