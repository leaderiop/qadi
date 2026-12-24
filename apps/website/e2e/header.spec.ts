import { readdirSync } from "node:fs";
import { chromium, type Page } from "@playwright/test";
import { GITHUB_URL, NAV_LINKS, activeHref } from "../src/data/site-nav.js";
import { pageFacts, pageTitle } from "../src/data/site-pages.js";
import { expectClears, measure } from "./contrast.ts";
import { HEIGHT, WIDTHS, expect, test, withoutHitArea44 } from "./fixtures.ts";

/**
 * One header on every page (SUX-05): the same seven links in the same order, the brand to `/`, the page's own link marked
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

/**
 * Why the header failed at the viewport it is in now, or `undefined` when it holds (D-16): its visible items sit on one
 * row, no two overlap, and neither the bar nor the page scrolls sideways. The items are the brand, each visible page
 * link, the GitHub button, the hamburger, Starlight's menu button and the search control; a hidden item has no box.
 */
const headerFault = (page: Page): Promise<string | undefined> =>
  page.evaluate(() => {
    const items = [
      ...document.querySelectorAll<HTMLElement>(
        "[data-site-brand], [data-nav-link], .nav-github, .nav-toggle, .sl-menu-button, header button[data-open-modal]",
      ),
    ]
      .map((element) => ({ name: (element.textContent || element.getAttribute("aria-label") || element.className).trim(), box: element.getBoundingClientRect() }))
      .filter(({ box }) => box.width > 0 && box.height > 0);
    for (const [index, a] of items.entries()) {
      for (const b of items.slice(index + 1)) {
        const across = Math.min(a.box.right, b.box.right) - Math.max(a.box.left, b.box.left);
        const down = Math.min(a.box.bottom, b.box.bottom) - Math.max(a.box.top, b.box.top);
        if (across > 0.5 && down > 0.5) return `"${a.name}" overlaps "${b.name}"`;
      }
    }
    const brand = items.find(({ name }) => name.startsWith("qadi"));
    const brandMiddle = brand === undefined ? 0 : brand.box.top + brand.box.height / 2;
    for (const { name, box } of items) {
      if (Math.abs(box.top + box.height / 2 - brandMiddle) > 4) return `"${name}" is off the brand's row`;
    }
    const bar = document.querySelector("header");
    if (bar !== null && bar.scrollWidth > bar.clientWidth) return `the bar scrolls sideways (${bar.scrollWidth} over ${bar.clientWidth})`;
    // `clientWidth` is the layout width: `innerWidth` includes a classic scrollbar, which hides an overflow up to its width.
    if (document.documentElement.scrollWidth > document.documentElement.clientWidth) return "the page scrolls sideways";
    return undefined;
  });

test("SUX-05: the header holds one row with a classic scrollbar at the widths it changes layout at", async ({ browserName, baseURL }) => {
  test.skip(browserName !== "chromium", "only Chromium takes the flag, and the other headless engines draw overlay bars");
  // Headless Chromium hides its scrollbars with `--hide-scrollbars`; a browser launched without it gives the page a real bar.
  const browser = await chromium.launch({ ignoreDefaultArgs: ["--hide-scrollbars"] });
  try {
    const page = await browser.newPage({ baseURL: baseURL ?? "" });
    const failing: Array<string> = [];
    for (const path of ["/features/", "/docs/"]) {
      await page.goto(path, { waitUntil: "load" });
      // A styled bar is never an overlay one, whatever the system setting: 17px is a Windows classic bar.
      await page.addStyleTag({ content: "html::-webkit-scrollbar{width:17px}" });
      await page.evaluate(() => document.fonts.ready);
      for (const width of [720, 800, 960, 1280]) {
        await page.setViewportSize({ width, height: HEIGHT });
        await page.evaluate(() => new Promise<void>((done) => requestAnimationFrame(() => done())));
        const bar = await page.evaluate(() => window.innerWidth - document.documentElement.clientWidth);
        expect(bar, `the page takes 17px for a scrollbar at ${width}px on ${path}`).toBe(17);
        const fault = await headerFault(page);
        if (fault !== undefined) failing.push(`${path} ${width} (bar ${bar}px): ${fault}`);
      }
    }
    expect(failing).toEqual([]);
  } finally {
    await browser.close();
  }
});

/** The pages whose controls are measured for a whole 44px hit area. */
const HIT_AREA_PATHS = ["/features/", "/docs/"];

for (const path of ["/features/", "/docs/"]) {
  test(`SUX-05: the header on ${path} holds one row with no overlap at every matrix width`, async ({ page }) => {
    await page.goto(path, { waitUntil: "load" });
    await page.evaluate(() => document.fonts.ready);
    const failing: Array<string> = [];
    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: HEIGHT });
      await page.evaluate(() => new Promise<void>((done) => requestAnimationFrame(() => done())));
      const fault = await headerFault(page);
      if (fault !== undefined) failing.push(`${width}: ${fault}`);
    }
    expect(failing).toEqual([]);
  });

  for (const width of HIT_AREA_PATHS.includes(path) ? [360, 1440] : []) {
    test(`SUX-05: the header's controls on ${path} at ${width}px are whole 44px targets`, async ({ page, browserName }) => {
      await page.setViewportSize({ width, height: HEIGHT });
      await page.goto(path, { waitUntil: "load" });
      await page.keyboard.press(browserName === "webkit" && process.platform === "darwin" ? "Alt+Tab" : "Tab");
      const skip = page.locator(".skip-link:focus, .sl-skip-link:focus");
      await expect(skip).toBeFocused();
      expect((await skip.boundingBox())?.height ?? 0, "the skip link is at least 44px high").toBeGreaterThanOrEqual(44);

      // The standalone menu is closed at 360: open it so its rows are on screen to be measured.
      const toggle = page.locator(".nav-toggle");
      if (await toggle.isVisible()) await toggle.click();
      const targets = page.locator("[data-nav-link]:visible, .nav-github:visible, .nav-toggle:visible, .sl-menu-button:visible");
      expect(await targets.count(), "the header shows controls").toBeGreaterThan(0);
      expect(await withoutHitArea44(targets), "controls without a whole 44px hit area").toStrictEqual([]);
      const narrow = await targets.evaluateAll((elements) => elements.filter((el) => el.getBoundingClientRect().width < 44).map((el) => el.className));
      expect(narrow, "controls under 44px wide").toStrictEqual([]);
    });
  }
}

test("SUX-05: GitHub is an outline button that reads GitHub, and does not lift on hover", async ({ page }) => {
  await page.goto("/features/", { waitUntil: "load" });
  const github = page.locator(".nav-github");
  await expect(github).toHaveText("GitHub");
  await expect(github).toHaveAttribute("aria-label", "GitHub");
  await expect(github).toHaveCSS("border-top-width", "1px");
  await expect(github).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  await github.hover();
  await expect(github).toHaveCSS("transform", "none");

  await page.setViewportSize({ width: 1000, height: HEIGHT });
  await expect(page.locator(".nav-github-word")).toBeHidden();
  await expect(page.getByRole("link", { name: "GitHub", exact: true })).toBeVisible();
});

// The landing loads no `* { box-sizing: border-box }` reset, so a content-box link was 60px wide there and 47px elsewhere,
// and the GitHub button 46px high: the row's rhythm differed on `/` alone.
test("SUX-05: the seven links and the GitHub button measure the same on the landing as on every other page", async ({ page }) => {
  const sizes = async (path: string) => {
    await page.goto(path, { waitUntil: "load" });
    await page.evaluate(() => document.fonts.ready);
    return page.evaluate(() => {
      const size = (el: Element) => {
        const { width, height } = el.getBoundingClientRect();
        return [Math.round(width * 10) / 10, Math.round(height * 10) / 10];
      };
      return [...document.querySelectorAll("#nav-links > a.navlink, #nav-links > a.nav-github")].map(size);
    });
  };
  const reference = await sizes("/compare/");
  expect(reference, "the reference row has the seven links and GitHub").toHaveLength(NAV_LINKS.length + 1);
  for (const path of ["/", "/docs/", "/blog/introducing-qadi/", "/compliance/", "/features/"]) {
    expect(await sizes(path), `${path} measures like /compare/`).toEqual(reference);
  }
});

// The contract is a 68px bar on every page: the landing's was 70 (content-box controls), the docs' 69 (Starlight's border).
for (const width of [390, 1440]) {
  test(`SUX-05: the bar is 68px high on the landing, a standalone page, the docs and the 404 at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: HEIGHT });
    const heights: Record<string, number> = {};
    for (const path of ["/", "/compare/", "/blog/introducing-qadi/", "/docs/", "/docs/concepts/roles/", "/no-such-page/"]) {
      await page.goto(path, { waitUntil: "load" });
      await page.evaluate(() => document.fonts.ready);
      heights[path] = await page.evaluate(() => document.querySelector("header")?.getBoundingClientRect().height ?? 0);
    }
    expect(heights).toEqual({
      "/": 68,
      "/compare/": 68,
      "/blog/introducing-qadi/": 68,
      "/docs/": 68,
      "/docs/concepts/roles/": 68,
      "/no-such-page/": 68,
    });
  });
}

// The brand sat 16px in from the edge on the docs against 20px elsewhere under 45rem, and 24px against 48px from 60rem,
// so the logo moved when a reader went from a docs page to any other.
test("SUX-05: the brand's inset from the edge is the same on the landing, a standalone page, the docs and the 404 at every matrix width", async ({ page }) => {
  const insets: Record<number, Record<string, number>> = {};
  for (const path of ["/", "/compare/", "/docs/", "/no-such-page/"]) {
    await page.goto(path, { waitUntil: "load" });
    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: HEIGHT });
      await page.evaluate(() => new Promise<void>((done) => requestAnimationFrame(() => done())));
      (insets[width] ??= {})[path] = await page.evaluate(() => document.querySelector(".brand-link")?.getBoundingClientRect().left ?? -1);
    }
  }
  const differing = Object.entries(insets).filter(([, byPath]) => new Set(Object.values(byPath)).size > 1);
  expect(differing, "widths at which the pages' brand insets differ").toStrictEqual([]);
  // The tiers themselves: 20px under 45rem, 24px to 60rem, 48px from there.
  expect(Object.values(insets[390] ?? {})).toEqual([20, 20, 20, 20]);
  expect(Object.values(insets[768] ?? {})).toEqual([24, 24, 24, 24]);
  expect(Object.values(insets[1440] ?? {})).toEqual([48, 48, 48, 48]);
});

test.describe("the docs menu at 390px", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  for (const path of ["/docs/", "/docs/concepts/roles/"]) {
    test(`SUX-05: ${path}'s menu ends with the one link list and GitHub, in rows of at least 48px`, async ({ page }) => {
      await page.goto(path, { waitUntil: "load" });
      const button = page.locator(".sl-menu-button");
      const size = await button.boundingBox();
      expect(size?.width ?? 0, "the menu button is at least 44px wide").toBeGreaterThanOrEqual(44);
      expect(size?.height ?? 0, "the menu button is at least 44px high").toBeGreaterThanOrEqual(44);
      await expect(button).toHaveCSS("border-top-width", "1px");
      await button.click();

      const rows = page.locator("[data-menu-link]");
      expect(
        await rows.evaluateAll((anchors) => anchors.map((a) => ({ label: a.textContent?.trim() ?? "", href: a.getAttribute("href") ?? "" }))),
      ).toEqual(NAV_LINKS.map(({ href, label }) => ({ label, href })));
      const github = page.locator("[data-menu-github]");
      await expect(github).toHaveText("GitHub");
      await expect(github).toHaveAttribute("href", GITHUB_URL);
      const heights = await page.locator("[data-menu-link], [data-menu-github]").evaluateAll((a) => a.map((el) => el.getBoundingClientRect().height));
      expect(heights).toHaveLength(NAV_LINKS.length + 1);
      for (const height of heights) expect(height).toBeGreaterThanOrEqual(48);
      const [first, last] = [await rows.last().boundingBox(), await github.boundingBox()];
      expect(last?.y ?? 0, "GitHub follows the six rows").toBeGreaterThan(first?.y ?? Infinity);
      await expect(page.locator('[data-menu-link][aria-current="page"]')).toHaveText("Docs");
      await expect(page.locator('[data-menu-link][aria-current="page"]')).toHaveCount(1);
      await expect(page.locator(".qadi-sidebar-site-nav")).toHaveCount(0);
    });
  }

  // The button grew from 32 to 44px and Starlight's icon stayed 9px from the top left, 5px off the middle.
  test("SUX-05: the docs menu button holds its icon in the middle, closed and open", async ({ page }) => {
    await page.goto("/docs/", { waitUntil: "load" });
    const button = page.locator(".sl-menu-button");
    const offCentre = () =>
      button.evaluate((el) => {
        const icon = [...el.querySelectorAll("svg")].find((svg) => svg.getBoundingClientRect().width > 0);
        if (icon === undefined) throw new Error("the menu button shows no icon");
        const [b, i] = [el.getBoundingClientRect(), icon.getBoundingClientRect()];
        return [i.left + i.width / 2 - (b.left + b.width / 2), i.top + i.height / 2 - (b.top + b.height / 2)].map((n) => Math.abs(n));
      });
    for (const offset of await offCentre()) expect(offset, "the closed icon's centre is the button's").toBeLessThanOrEqual(0.5);
    await button.click();
    await expect(page.locator("#starlight__sidebar")).toBeVisible();
    for (const offset of await offCentre()) expect(offset, "the open (X) icon's centre is the button's").toBeLessThanOrEqual(0.5);
  });

  // The sidebar's current-page rule (a teal bar and a fill) also caught the header rows below it, which mark the current
  // link with an underline; and the rows started at 16px under a sidebar whose words start at 24px.
  test("SUX-05: the menu's current header row has no sidebar bar or fill, and its words start where the sidebar's do", async ({ page }) => {
    await page.goto("/docs/", { waitUntil: "load" });
    await page.locator(".sl-menu-button").click();
    const current = page.locator('[data-menu-link][aria-current="page"]');
    await expect(current).toHaveText("Docs");
    await expect(current).toHaveCSS("box-shadow", "none");
    await expect(current).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
    expect(await current.locator(".menu-label").evaluate((el) => getComputedStyle(el, "::after").height), "the underline is drawn").toBe("1px");
    const wordLeft = (selector: string) =>
      page.evaluate((s) => {
        const el = document.querySelector(s);
        if (el === null) throw new Error(`no ${s}`);
        const range = document.createRange();
        range.selectNodeContents(el);
        return Math.round(range.getBoundingClientRect().left);
      }, selector);
    const sidebar = await wordLeft("#starlight__sidebar ul a");
    expect(sidebar, "the sidebar's words start inside its 16px pane padding").toBeGreaterThan(16);
    expect(await wordLeft("[data-menu-link]"), "the header rows' words start where the sidebar's do").toBe(sidebar);
    expect(await wordLeft("[data-menu-github]")).toBe(sidebar);
  });

  // `toBeVisible()` calls an overflow-clipped element visible, and the docs header's backdrop filter once clipped the 404's
  // panel to a 40px strip, so this reads the panel's box, what a point on each row hits and what the page behind may do.
  test("SUX-05: an unknown path's 404 has a hamburger that opens the one list in a panel down to the viewport's bottom, with the page behind it inert", async ({
    page,
  }) => {
    await page.goto("/no-such-page/", { waitUntil: "load" });
    const toggle = page.locator(".nav-toggle");
    await expect(toggle).toBeVisible();
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    await expect(page.locator("#nav-links [data-nav-link]")).toHaveCount(NAV_LINKS.length);
    await expect(page.getByRole("link", { name: "Playground", exact: true })).toBeVisible();

    const bottom = await page.locator("#nav-links").evaluate((el) => el.getBoundingClientRect().bottom);
    expect(bottom, "the panel reaches the bottom of the viewport").toBe(844);
    const unreached = await page
      .locator("#nav-links [data-nav-link], #nav-links button[data-open-modal], #nav-links .nav-github")
      .evaluateAll((rows) =>
        rows
          .filter((row) => {
            const box = row.getBoundingClientRect();
            const hit = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
            return hit === null || !row.contains(hit);
          })
          .map((row) => (row.textContent ?? "").trim()),
      );
    expect(unreached, "rows a tap at their middle does not reach").toStrictEqual([]);

    await expect(page.locator(".main-frame")).toHaveJSProperty("inert", true);
    await expect(page.locator("html")).toHaveCSS("overflow", "hidden");
    await page.keyboard.press("Escape");
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await expect(page.locator(".main-frame")).toHaveJSProperty("inert", false);
  });

  // The row's rules once selected `.site-nav`, which only the standalone bar carries, so the 404's menu showed Search as a
  // bare bordered icon box with no word and no hairline above it.
  test("SUX-05: the 404's menu shows Search as the same labelled row, under the same hairline, as a standalone page's", async ({ page }) => {
    const searchRow = async (path: string) => {
      await page.goto(path, { waitUntil: "load" });
      await page.locator(".nav-toggle").click();
      return page.evaluate(() => {
        const button = document.querySelector("#nav-links button[data-open-modal]");
        if (button === null) throw new Error("the menu has no Search trigger");
        const box = button.getBoundingClientRect();
        const word = button.querySelector("span");
        const style = getComputedStyle(button);
        return {
          left: box.left,
          width: box.width,
          height: box.height,
          border: style.borderTopWidth,
          fontSize: style.fontSize,
          word: word?.getBoundingClientRect().width ? word.textContent?.trim() : undefined,
          hairline: getComputedStyle(button.closest(".qadi-search") ?? button, "::before").height,
        };
      });
    };
    const reference = await searchRow("/features/");
    expect(reference.word, "the standalone row says Search").toBe("Search");
    expect(reference.height, "the row is at least 48px high").toBeGreaterThanOrEqual(48);
    expect(reference.border, "the row has no border").toBe("0px");
    expect(reference.hairline, "a hairline sits above the row").toBe("1px");
    expect(await searchRow("/no-such-page/")).toEqual(reference);
  });
});

/** Search's trigger and dialog on a page that renders Starlight's `<Search />`. */
const trigger = (page: Page) => page.locator("site-search button[data-open-modal]");
const dialogOf = (page: Page) => page.locator("site-search dialog");
const searchInput = (page: Page) => page.locator("site-search input");

/** Waits for the Pagefind UI to mount, so focus can land in its input, then opens the dialog with the shortcut. */
const openWithShortcut = async (page: Page) => {
  await expect(trigger(page)).toBeEnabled();
  await searchInput(page).waitFor({ state: "attached" });
  await page.keyboard.press("Control+k");
  await expect(dialogOf(page)).toHaveJSProperty("open", true);
};

for (const path of ["/features/", "/docs/"]) {
  test(`SUX-05: Search on ${path} opens with Control+K into its input, finds a page, and Esc returns focus to the trigger`, async ({
    page,
  }) => {
    await page.goto(path, { waitUntil: "load" });
    await expect(trigger(page)).toBeVisible();
    await expect(trigger(page)).toBeEnabled();
    await expect(trigger(page)).toHaveAttribute("aria-keyshortcuts", "Control+K Meta+K");
    await openWithShortcut(page);
    await expect(searchInput(page)).toBeFocused();
    await searchInput(page).fill("roles");
    await expect(page.locator(".pagefind-ui__result-link").first()).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialogOf(page)).toHaveJSProperty("open", false);
    await expect(trigger(page)).toBeFocused();
  });

  test(`SUX-05: ${path}#search opens the dialog and leaves no fragment`, async ({ page }) => {
    await page.goto(`${path}#search`, { waitUntil: "load" });
    await expect(dialogOf(page)).toHaveJSProperty("open", true);
    expect(await page.evaluate(() => location.hash)).toBe("");
    expect(await page.evaluate(() => document.getElementById("search"))).toBeNull();
  });
}

// Pagefind's input has no focus style, so it showed the browser's blue box, and its clear button a 1px teal outline.
test("SUX-05: the focused input and clear button in the search dialog wear the 2px Seal Gold ring at 2px offset on every shell", async ({ page, browserName }) => {
  for (const path of ["/", "/features/", "/docs/"]) {
    await page.goto(path, { waitUntil: "load" });
    await openWithShortcut(page);
    await searchInput(page).fill("roles");
    const ring = () =>
      page.evaluate(() => {
        const gold = document.createElement("i");
        gold.style.color = "oklch(0.75 0.13 80)";
        document.body.append(gold);
        const expected = getComputedStyle(gold).color;
        gold.remove();
        const active = document.activeElement;
        if (active === null) throw new Error("nothing has focus");
        const style = getComputedStyle(active);
        return { control: active.className, style: style.outlineStyle, width: style.outlineWidth, offset: style.outlineOffset, matchesGold: style.outlineColor === expected };
      });
    expect(await ring(), `${path}: the input`).toMatchObject({ style: "solid", width: "2px", offset: "2px", matchesGold: true });
    await page.keyboard.press(browserName === "webkit" && process.platform === "darwin" ? "Alt+Tab" : "Tab");
    const clear = await ring();
    expect(clear.control, `${path}: Tab from the input reaches the clear button`).toContain("search-clear");
    expect(clear, `${path}: the clear button`).toMatchObject({ style: "solid", width: "2px", offset: "2px", matchesGold: true });
  }
});

test("SUX-05: the search dialog computes the same frame, border, input family and result colour on the landing, a standalone page and the docs", async ({
  page,
}) => {
  const seen: Array<{ path: string; surface: string; border: string; family: string; result: string }> = [];
  for (const path of ["/", "/features/", "/docs/"]) {
    await page.goto(path, { waitUntil: "load" });
    await page.evaluate(() => document.fonts.ready);
    await openWithShortcut(page);
    await searchInput(page).fill("roles");
    const result = page.locator(".pagefind-ui__result-link").first();
    await expect(result).toBeVisible();
    seen.push({
      path,
      ...(await page.evaluate(() => {
        const css = (selector: string, property: string) =>
          getComputedStyle(document.querySelector(selector) as Element).getPropertyValue(property);
        return {
          surface: css("site-search dialog", "background-color"),
          border: css("site-search dialog", "border-top-color"),
          family: css("site-search input", "font-family").split(",")[0] ?? "",
          result: css("site-search .pagefind-ui__result-link", "color"),
        };
      })),
    });
  }
  const [first, ...rest] = seen;
  for (const other of rest) {
    expect({ ...other, path: "" }, `${other.path} against ${first?.path}`).toEqual({ ...first, path: "" });
  }
  // The dialog holds the docs' ink-raised, not a transparent default.
  expect(first?.surface).not.toBe("rgba(0, 0, 0, 0)");
});

test("SUX-05: Search is an outline button 44px high, icon-only below 80rem and with the word and hint from 80rem", async ({
  page,
}) => {
  await page.goto("/features/", { waitUntil: "load" });
  await page.setViewportSize({ width: 1000, height: HEIGHT });
  const box = await trigger(page).boundingBox();
  expect(box?.width).toBe(44);
  expect(box?.height).toBe(44);
  await expect(trigger(page).locator("> span")).toBeHidden();
  await expect(trigger(page).locator("> kbd")).toBeHidden();
  await page.setViewportSize({ width: 1440, height: HEIGHT });
  await expect(trigger(page).locator("> span")).toHaveText("Search");
  await expect(trigger(page).locator("> kbd")).toBeVisible();
  await expect(trigger(page)).toHaveCSS("border-top-width", "1px");
  await expect(trigger(page)).toHaveCSS("min-height", "44px");
  for (const path of ["/features/", "/docs/"]) {
    await page.goto(path, { waitUntil: "load" });
    expect(await withoutHitArea44(trigger(page)), `${path} at 1440`).toStrictEqual([]);
  }
});

test("SUX-05: an unreachable index shows the stated error with a way to the docs, and opening again retries and clears it", async ({
  page,
}) => {
  await page.route("**/pagefind/**", (route) => route.abort());
  await page.goto("/features/", { waitUntil: "load" });
  await expect(trigger(page)).toBeEnabled();
  await trigger(page).click();
  const error = page.locator("[data-search-error]");
  await expect(error).toHaveText("Search could not load. Check your connection and try again, or browse the docs.");
  await expect(error).toHaveAttribute("role", "alert");
  await expect(error.getByRole("link", { name: "browse the docs" })).toHaveAttribute("href", "/docs/");
  await expect(trigger(page)).toBeEnabled();

  await page.keyboard.press("Escape");
  await expect(dialogOf(page)).toHaveJSProperty("open", false);
  await page.unroute("**/pagefind/**");
  await trigger(page).click();
  await expect(dialogOf(page)).toHaveJSProperty("open", true);
  await expect(error).toHaveCount(0);
  await searchInput(page).fill("roles");
  await expect(page.locator(".pagefind-ui__result-link").first()).toBeVisible();
});

for (const width of [360, 1440]) {
  test(`SUX-05: a long page title in a result wraps inside the dialog at ${width}px, with no sideways scroll`, async ({ page }) => {
    await page.setViewportSize({ width, height: HEIGHT });
    await page.goto("/docs/", { waitUntil: "load" });
    await openWithShortcut(page);
    await searchInput(page).fill("authorization");
    await expect(page.locator(".pagefind-ui__result-link").first()).toBeVisible();
    const overflow = await page.evaluate(() => {
      const frame = document.querySelector("site-search .dialog-frame");
      const dialog = document.querySelector("site-search dialog");
      // A title is an inline link in some engines, whose `clientWidth` is 0, so its box is read against the frame's.
      const bounds = frame?.getBoundingClientRect();
      const titles = [...document.querySelectorAll(".pagefind-ui__result-link")].filter((el) => {
        const box = el.getBoundingClientRect();
        return bounds === undefined || box.right > bounds.right + 0.5 || box.left < bounds.left - 0.5;
      });
      return {
        titles: titles.map((el) => el.textContent?.trim() ?? ""),
        frame: (frame?.scrollWidth ?? 0) - (frame?.clientWidth ?? 0),
        dialog: (dialog?.scrollWidth ?? 0) - (dialog?.clientWidth ?? 0),
        page: document.documentElement.scrollWidth - window.innerWidth,
      };
    });
    expect(overflow).toEqual({ titles: [], frame: 0, dialog: 0, page: 0 });
  });
}

test("SUX-05: the playground's Search is a link to /docs/#search with no dialog, no hint and no shortcut", async ({ page }) => {
  await page.goto("/playground/", { waitUntil: "load" });
  const link = page.locator("a[data-search-link]");
  await expect(link).toHaveCount(1);
  await expect(link).toHaveAttribute("href", "/docs/#search");
  await expect(link).not.toHaveAttribute("aria-keyshortcuts");
  await expect(page.locator("site-search")).toHaveCount(0);
  await expect(link.locator("kbd")).toHaveCount(0);
  await expect(link).toHaveCSS("min-height", "44px");
  expect(await withoutHitArea44(link), "a whole 44px target").toStrictEqual([]);

  await link.click();
  await expect(page).toHaveURL(/\/docs\/$/);
  await expect(dialogOf(page)).toHaveJSProperty("open", true);
});

test.describe("Search on the docs at 360px", () => {
  test.use({ viewport: { width: 360, height: 900 } });

  test("SUX-05: the trigger is a whole 44px target", async ({ page }) => {
    await page.goto("/docs/", { waitUntil: "load" });
    await expect(trigger(page)).toBeVisible();
    expect(await withoutHitArea44(trigger(page))).toStrictEqual([]);
  });

  test("SUX-05: a standalone page's closed menu holds the trigger, so the shortcut opens no unseen modal", async ({ page }) => {
    await page.goto("/features/", { waitUntil: "load" });
    await expect(trigger(page)).toBeEnabled();
    await page.keyboard.press("Control+k");
    await expect(dialogOf(page)).toHaveJSProperty("open", false);
  });

  test("SUX-05: #search on a standalone page opens the menu first, so the dialog it opens is drawn", async ({ page }) => {
    await page.goto("/features/#search", { waitUntil: "load" });
    await expect(dialogOf(page)).toHaveJSProperty("open", true);
    await expect(page.locator(".nav-toggle")).toHaveAttribute("aria-expanded", "true");
    expect(await page.evaluate(() => location.hash)).toBe("");
    expect((await dialogOf(page).boundingBox())?.height ?? 0, "the dialog has a box").toBeGreaterThan(0);
  });
});

for (const path of ["/", "/features/"]) {
  test(`SUX-05: the header's links on ${path} stay where they are when the search script arrives late`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    let release = () => {};
    const released = new Promise<void>((resolve) => (release = resolve));
    let held = 0;
    // A face that swaps in moves the links a few pixels of its own, so the page keeps its fallback faces.
    await page.route("**/*.woff2", (route) => route.abort());
    await page.route("**/_astro/*.js", async (route) => {
      held += 1;
      await released;
      await route.continue();
    });
    await page.goto(path, { waitUntil: "commit" });
    await expect.poll(() => held).toBeGreaterThan(0);
    const nav = page.locator("#nav-links");
    // The list ends at the bar's right edge, so its links move by as much as it widens; a scrollbar changes no width.
    const width = () => nav.evaluate((node) => Math.round(node.getBoundingClientRect().width));
    await expect(page.locator("#nav-links .nav-github")).toBeVisible();
    const before = await width();
    const trigger = page.locator("site-search button[data-open-modal]");
    release();
    await expect(trigger).toBeVisible();
    await expect(trigger).toBeEnabled();
    expect(await width()).toBe(before);
  });
}

test.describe("#search with a late menu script at 390px", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("SUX-05: #search still opens the menu and the dialog and drops the fragment when SiteNav's chunk arrives after HeaderSearch's", async ({
    page,
  }) => {
    // The two scripts are separate modules that run in order, so a timer queued by the first can fire before the second.
    await page.route("**/_astro/SiteNav.astro_astro_type_script*", async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 800));
      await route.continue();
    });
    await page.goto("/features/#search", { waitUntil: "load" });
    await expect(dialogOf(page)).toHaveJSProperty("open", true);
    await expect(page.locator(".nav-toggle")).toHaveAttribute("aria-expanded", "true");
    expect(await page.evaluate(() => location.hash)).toBe("");
    expect((await dialogOf(page).boundingBox())?.height ?? 0, "the dialog has a box").toBeGreaterThan(0);
  });
});

test.describe("#search before the page has finished loading", () => {
  /** Holds DOMContentLoaded for a second and a half: a module script appended to the page whose body is slow to arrive. */
  const holdDomContentLoaded = async (page: Page) => {
    await page.route("**/_astro/late-probe.js", async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 1500));
      await route.fulfill({ contentType: "text/javascript", body: "" });
    });
    await page.route("**/features/", async (route) => {
      const response = await route.fetch();
      const body = (await response.text()).replace("</body>", '<script type="module" src="/_astro/late-probe.js"></script></body>');
      await route.fulfill({ response, body });
    });
  };

  test("SUX-05: #search opens at DOMContentLoaded, not when the last font arrives", async ({ page }) => {
    await page.route("**/*.woff2", async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 2500));
      await route.continue();
    });
    await page.goto("/features/#search", { waitUntil: "domcontentloaded" });
    await expect(dialogOf(page)).toHaveJSProperty("open", true, { timeout: 1000 });
    expect(await page.evaluate(() => location.hash)).toBe("");
  });

  test("SUX-05: a reader who opened and dismissed Search before the page finished is not shown it again", async ({ page }) => {
    await holdDomContentLoaded(page);
    await page.goto("/features/#search", { waitUntil: "commit" });
    await expect(trigger(page)).toBeEnabled();
    await trigger(page).click();
    await expect(dialogOf(page)).toHaveJSProperty("open", true);
    await page.keyboard.press("Escape");
    await expect(dialogOf(page)).toHaveJSProperty("open", false);
    await page.waitForLoadState("load");
    await expect.poll(() => page.evaluate(() => location.hash)).toBe("");
    await expect(dialogOf(page)).toHaveJSProperty("open", false);
  });

  /** Waits until the guards are listening: the inline script sits before Search, so a defined `site-search` has them. */
  const searchLive = (page: Page) => page.waitForFunction(() => customElements.get("site-search") !== undefined);

  test("SUX-05: a bare modifier before the step is not an action, so the step still opens the dialog", async ({ page }) => {
    await holdDomContentLoaded(page);
    await page.goto("/features/#search", { waitUntil: "commit" });
    await searchLive(page);
    await page.keyboard.press("Shift");
    await page.waitForLoadState("load");
    await expect(dialogOf(page)).toHaveJSProperty("open", true);
    expect(await page.evaluate(() => location.hash)).toBe("");
  });

  test("SUX-05: a Tab before the step is the reader moving through the page, so the step only drops the fragment", async ({ page }) => {
    await holdDomContentLoaded(page);
    await page.goto("/features/#search", { waitUntil: "commit" });
    await searchLive(page);
    await page.keyboard.press("Tab");
    await page.waitForLoadState("load");
    await expect.poll(() => page.evaluate(() => location.hash)).toBe("");
    await expect(dialogOf(page)).toHaveJSProperty("open", false);
  });

  // Starlight's Search is live as soon as its module runs, which can be before HeaderSearch's module arrives.
  for (const path of ["/docs/", "/features/"]) {
    test(`SUX-05: on ${path} a Ctrl+K and Esc before HeaderSearch's module arrives leaves no dialog, drawn or not, open afterwards`, async ({
      page,
    }) => {
      await page.route("**/_astro/HeaderSearch.astro_astro_type_script*", async (route) => {
        await new Promise((resolve) => setTimeout(resolve, 1500));
        await route.continue();
      });
      await page.goto(`${path}#search`, { waitUntil: "commit" });
      await searchLive(page);
      await page.keyboard.press("Control+k");
      // Where the trigger has no box the shortcut opens nothing, so there is never a modal that is not drawn.
      expect(
        await page.evaluate(() => {
          const dialog = document.querySelector("site-search dialog");
          return dialog instanceof HTMLDialogElement && dialog.open && dialog.getClientRects().length === 0;
        }),
        "an open dialog with no box",
      ).toBe(false);
      await page.keyboard.press("Escape");
      await page.waitForLoadState("load");
      await expect.poll(() => page.evaluate(() => location.hash)).toBe("");
      await expect(dialogOf(page)).toHaveJSProperty("open", false);
    });
  }

  test("SUX-05: on /docs/ a click on the trigger and Esc before HeaderSearch's module arrives is not undone by the step", async ({ page }) => {
    await page.route("**/_astro/HeaderSearch.astro_astro_type_script*", async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 1500));
      await route.continue();
    });
    await page.goto("/docs/#search", { waitUntil: "commit" });
    await searchLive(page);
    await expect(trigger(page)).toBeEnabled();
    await trigger(page).click();
    await expect(dialogOf(page)).toHaveJSProperty("open", true);
    await page.keyboard.press("Escape");
    await expect(dialogOf(page)).toHaveJSProperty("open", false);
    await page.waitForLoadState("load");
    await expect.poll(() => page.evaluate(() => location.hash)).toBe("");
    await expect(dialogOf(page)).toHaveJSProperty("open", false);
  });

  test.describe("at 390px", () => {
    test.use({ viewport: { width: 390, height: 844 } });

    test("SUX-05: a reader who opened and closed the menu before the page finished is left with it closed", async ({ page }) => {
      await holdDomContentLoaded(page);
      await page.goto("/features/#search", { waitUntil: "commit" });
      const toggle = page.locator(".nav-toggle");
      await toggle.click();
      await expect(toggle).toHaveAttribute("aria-expanded", "true");
      await toggle.click();
      await expect(toggle).toHaveAttribute("aria-expanded", "false");
      await page.waitForLoadState("load");
      await expect.poll(() => page.evaluate(() => location.hash)).toBe("");
      await expect(toggle).toHaveAttribute("aria-expanded", "false");
      await expect(dialogOf(page)).toHaveJSProperty("open", false);
    });
  });
});

test.describe("the standalone menu at 390px", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  /** The panel's rows in order: the seven links, Search, then GitHub. */
  const rowsOf = (page: Page) => page.locator("#nav-links [data-nav-link], #nav-links button[data-open-modal], #nav-links .nav-github");

  test("SUX-05: the open menu is the seven links, Search and GitHub as rows of at least 48px, with the page behind it inert", async ({
    page,
  }) => {
    await page.goto("/features/", { waitUntil: "load" });
    const toggle = page.locator(".nav-toggle");
    await expect(page.locator("#nav-links")).toBeHidden();
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-expanded", "true");

    const labels = await rowsOf(page).evaluateAll((els) => els.map((el) => (el instanceof HTMLElement ? el.innerText.trim() : "")));
    expect(labels).toEqual([...NAV_LINKS.map(({ label }) => label), "Search", "GitHub"]);
    const boxes = await rowsOf(page).evaluateAll((els) => els.map((el) => el.getBoundingClientRect()).map(({ top, height, width }) => ({ top, height, width })));
    for (const box of boxes) expect(box.height).toBeGreaterThanOrEqual(48);
    expect(boxes.map(({ top }) => top), "the rows run top to bottom").toEqual([...boxes.map(({ top }) => top)].sort((a, b) => a - b));
    expect(boxes[0]?.top ?? 0, "the panel starts below the 68px bar").toBeGreaterThanOrEqual(68);
    for (const box of boxes) expect(box.width, "a full-width row").toBeGreaterThanOrEqual(390 - 40 - 1);

    await expect(page.locator("main")).toHaveJSProperty("inert", true);
    await expect(page.locator("footer").first()).toHaveJSProperty("inert", true);
    await expect(page.locator("html")).toHaveCSS("overflow", "hidden");

    await page.keyboard.press("Escape");
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await expect(toggle).toBeFocused();
    await expect(page.locator("main")).toHaveJSProperty("inert", false);
    await expect(page.locator("html")).not.toHaveCSS("overflow", "hidden");
  });

  test("SUX-05: widening to 45rem closes the menu and frees the page; Search opens its dialog; a link closes the menu", async ({ page }) => {
    await page.goto("/features/", { waitUntil: "load" });
    const toggle = page.locator(".nav-toggle");
    await toggle.click();
    await page.setViewportSize({ width: 800, height: 844 });
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await expect(page.locator("main")).toHaveJSProperty("inert", false);
    await expect(page.locator("#nav-links")).toBeVisible();

    await page.setViewportSize({ width: 390, height: 844 });
    await toggle.click();
    await expect(trigger(page)).toBeEnabled();
    await trigger(page).click();
    await expect(dialogOf(page)).toHaveJSProperty("open", true);
    await page.keyboard.press("Escape");
    await expect(dialogOf(page)).toHaveJSProperty("open", false);
    await expect(toggle, "Esc in the dialog leaves the menu open").toHaveAttribute("aria-expanded", "true");

    await page.getByRole("link", { name: "Compare", exact: true }).click();
    await expect(page).toHaveURL(/\/compare\/$/);
  });

  test("SUX-05: turning a phone to portrait with the search dialog open closes the dialog, so no undrawn modal holds the page", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 844, height: 390 });
    await page.goto("/features/", { waitUntil: "load" });
    await openWithShortcut(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(dialogOf(page)).toHaveJSProperty("open", false);
    await expect(page.locator("site-search dialog:modal")).toHaveCount(0);
    await expect(page.locator(".nav-toggle"), "focus stays in the header, on the menu's toggle").toBeFocused();
  });

  test("SUX-05: a failed index, then a retry from the open menu, reloads into the menu with the dialog open", async ({ page }) => {
    await page.route("**/pagefind/**", (route) => route.abort());
    await page.goto("/features/", { waitUntil: "load" });
    const toggle = page.locator(".nav-toggle");
    await toggle.click();
    await expect(trigger(page)).toBeEnabled();
    await trigger(page).click();
    await expect(page.locator("[data-search-error]")).toHaveCount(1);
    await page.keyboard.press("Escape");
    await expect(dialogOf(page)).toHaveJSProperty("open", false);

    await page.unroute("**/pagefind/**");
    const reloaded = page.waitForEvent("load");
    await trigger(page).click();
    await reloaded;
    // The page reloaded on `#search`, which closed the menu: the script reopens it so the trigger is drawn, then the dialog.
    await expect(dialogOf(page)).toHaveJSProperty("open", true);
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(await page.evaluate(() => location.hash)).toBe("");
    await expect(page.locator("[data-search-error]")).toHaveCount(0);
  });

  test("SUX-05: closing the dialog before the failed probe's retry resolves does not reload the page", async ({ page }) => {
    await page.route("**/pagefind/**", (route) => route.abort());
    let loads = 0;
    page.on("load", () => (loads += 1));
    await page.goto("/features/", { waitUntil: "load" });
    await page.locator(".nav-toggle").click();
    await trigger(page).click();
    await expect(page.locator("[data-search-error]")).toHaveCount(1);
    await page.keyboard.press("Escape");

    // The index answers again, slowly: the dialog opens, the probe asks, and the dialog closes before the answer comes.
    await page.unroute("**/pagefind/**");
    await page.route("**/pagefind/pagefind-entry.json", async (route) => {
      await new Promise((done) => setTimeout(done, 400));
      await route.continue();
    });
    await dialogOf(page).evaluate((dialog) => dialog instanceof HTMLDialogElement && dialog.showModal());
    await page.keyboard.press("Escape");
    await expect(dialogOf(page)).toHaveJSProperty("open", false);
    await page.waitForTimeout(900);
    expect(loads, "the page loaded once and did not reload").toBe(1);
  });
});

/**
 * D-16's check at 360px: on each page the open menu is the one list, the brand goes to `/`, every target is a whole
 * 44px one and Search works. The docs open Starlight's menu (its rows are `[data-menu-link]`) and keep Search in the bar.
 */
test.describe("the menu at 360px", () => {
  test.use({ viewport: { width: 360, height: 900 } });

  for (const { path } of PAGES) {
    test(`SUX-05: at 360 px ${path} reaches the one list, the brand to /, and Search`, async ({ page }) => {
      await page.goto(path, { waitUntil: "load" });
      await expect(page.locator(".brand-link").first()).toHaveAttribute("href", "/");

      const docs = path === "/docs/";
      const toggle = page.locator(docs ? ".sl-menu-button" : ".nav-toggle");
      await toggle.click();
      const rows = page.locator(docs ? "[data-menu-link]" : "#nav-links [data-nav-link]");
      expect(
        await rows.evaluateAll((anchors) => anchors.map((a) => ({ label: a.textContent?.trim() ?? "", href: a.getAttribute("href") ?? "" }))),
      ).toEqual(NAV_LINKS.map(({ href, label }) => ({ label, href })));

      const targets = page.locator(
        docs
          ? "[data-menu-link]:visible, [data-menu-github]:visible, .sl-menu-button:visible"
          : "#nav-links [data-nav-link]:visible, #nav-links .nav-github:visible, #nav-links .qadi-search :is(button, a):visible, .nav-toggle:visible",
      );
      expect(await withoutHitArea44(targets), "targets without a whole 44px hit area").toStrictEqual([]);

      if (path === "/playground/") {
        await expect(page.locator("a[data-search-link]")).toHaveAttribute("href", "/docs/#search");
      } else if (docs) {
        // Starlight's menu sits over the bar's search icon only when closed; close it to reach the trigger.
        await toggle.click();
        await expect(trigger(page)).toBeEnabled();
        await trigger(page).click();
        await expect(dialogOf(page)).toHaveJSProperty("open", true);
      } else {
        await expect(trigger(page)).toBeEnabled();
        await trigger(page).click();
        await expect(dialogOf(page)).toHaveJSProperty("open", true);
      }
    });
  }

  /** The panel at 360x640 and at a height too short to hold it: it scrolls inside itself and the page behind does not. */
  for (const height of [640, 320]) {
    test(`SUX-05: at 360x${height} the open menu scrolls inside itself, the page behind does not, and every row is reachable`, async ({ page }) => {
      await page.setViewportSize({ width: 360, height });
      await page.goto("/features/", { waitUntil: "load" });
      await page.evaluate(() => window.scrollTo(0, 120));
      const before = await page.evaluate(() => window.scrollY);
      expect(before, "the page has scrolled, so a later change would show").toBeGreaterThan(0);
      await page.locator(".nav-toggle").click();

      const panel = page.locator("#nav-links");
      const { scrolls, bottom } = await panel.evaluate((el) => ({ scrolls: el.scrollHeight > el.clientHeight, bottom: el.getBoundingClientRect().bottom }));
      expect(bottom, "the panel reaches the bottom of the viewport").toBe(height);
      const github = page.locator("#nav-links .nav-github");
      const inside = async () => {
        const box = await github.boundingBox();
        return box !== null && box.y >= 0 && box.y + box.height <= height;
      };
      expect(scrolls || (await inside()), "the panel scrolls, or every row fits").toBe(true);

      await page.mouse.move(180, Math.min(height - 20, 200));
      await page.mouse.wheel(0, 600);
      await panel.evaluate((el) => (el.scrollTop = el.scrollHeight));
      expect(await inside(), "scrolled to its end, GitHub is in view").toBe(true);
      expect(await page.evaluate(() => window.scrollY), "the page behind did not scroll").toBe(before);
    });
  }
});

test.describe("without script", () => {
  test.use({ viewport: { width: 390, height: 844 }, javaScriptEnabled: false });

  // The 404 renders through Starlight's shell, not `SitePage`, and it takes the standalone hamburger too (D-16).
  for (const path of ["/features/", "/no-such-page/"]) {
    test(`SUX-05: ${path} under 45rem shows the seven links as a row and no hamburger`, async ({ page }) => {
      await page.goto(path, { waitUntil: "load" });
      await expect(page.locator(".nav-toggle")).toBeHidden();
      const links = page.locator("#nav-links [data-nav-link]");
      await expect(links).toHaveCount(NAV_LINKS.length);
      for (const link of await links.all()) await expect(link).toBeVisible();
      const boxes = await links.evaluateAll((els) => els.map((el) => el.getBoundingClientRect()).map(({ top, right, bottom, left }) => ({ top, right, bottom, left })));
      for (const [index, a] of boxes.entries()) {
        for (const b of boxes.slice(index + 1)) {
          const overlaps = Math.min(a.right, b.right) - Math.max(a.left, b.left) > 0.5 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 0.5;
          expect(overlaps, "no link overlaps another").toBe(false);
        }
      }
      const covered = await links.evaluateAll((els) =>
        els
          .filter((el) => {
            const box = el.getBoundingClientRect();
            const hit = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
            return hit === null || !el.contains(hit);
          })
          .map((el) => (el.textContent ?? "").trim()),
      );
      expect(covered, "links a point at their middle does not reach").toStrictEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), "no sideways scroll").toBe(true);
    });
  }

  test("SUX-05: the 404's wrapped bar does not cover its heading", async ({ page }) => {
    await page.goto("/no-such-page/", { waitUntil: "load" });
    const heading = page.getByRole("heading", { level: 1, name: "Page not found" });
    const covered = await heading.evaluate((el) => {
      const box = el.getBoundingClientRect();
      const hit = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
      return hit === null || !el.contains(hit);
    });
    expect(covered, "the heading's middle is covered by the bar").toBe(false);
  });
});

test.describe("the search index's scope (D-15)", () => {
  test.skip(({ browserName }) => browserName !== "chromium", "the built HTML is engine-independent");

  // `pageFacts` is unit-tested; this pins that the shell renders it: one `data-pagefind-body` on `main` exactly where
  // the registry says the page is indexed, so the landing, the playground and the 404 stay out of the index.
  for (const path of ["/features/", "/models/", "/packages/", "/compare/", "/compliance/", "/blog/introducing-qadi/", "/", "/playground/", "/blog/", "/no-such-page/"]) {
    test(`SUX-05: ${path} carries data-pagefind-body on main only if the registry indexes it`, async ({ request }) => {
      const body = await (await request.get(path, { failOnStatusCode: false })).text();
      const indexed = path === "/no-such-page/" ? false : pageFacts(path).indexed;
      expect(/<main\b[^>]*\bdata-pagefind-body\b/.test(body)).toBe(indexed);
    });
  }
});

test.describe("icons", () => {
  // The assets are static, so one engine proves them; the others would repeat it.
  test.skip(({ browserName }) => browserName !== "chromium", "static assets are engine-independent");

  test("SUX-06: /favicon.svg and /apple-touch-icon.png answer 200 as an SVG and a PNG", async ({ request }) => {
    const svg = await request.get("/favicon.svg");
    expect(svg.status()).toBe(200);
    expect(svg.headers()["content-type"]).toContain("image/svg+xml");
    const touch = await request.get("/apple-touch-icon.png");
    expect(touch.status()).toBe(200);
    expect(touch.headers()["content-type"]).toContain("image/png");
  });

  for (const path of ["/", "/docs/"]) {
    test(`SUX-06: loading ${path} links the SVG icon and the apple-touch icon and never asks for /favicon.ico`, async ({ page }) => {
      const requested: string[] = [];
      page.on("request", (req) => requested.push(new URL(req.url()).pathname));
      await page.goto(path, { waitUntil: "load" });
      expect(requested, "no favicon.ico request").not.toContain("/favicon.ico");
      expect(await page.locator('link[rel~="icon"]').first().getAttribute("href"), "the icon link").toBe("/favicon.svg");
      expect(await page.locator('link[rel="apple-touch-icon"]').getAttribute("href"), "the apple-touch link").toBe("/apple-touch-icon.png");
    });
  }
});

test.describe("the 404", () => {
  const NOT_FOUND = "/no-such-page/";
  const actions = (page: Page) => page.locator(".sl-link-button");

  test("SUX-06: an unknown path says Page not found, offers three actions, and carries the one header and its card", async ({ page }) => {
    await page.goto(NOT_FOUND, { waitUntil: "load" });
    await expect(page.getByRole("heading", { level: 1, name: "Page not found" })).toBeVisible();
    await expect(page.getByText("Nothing is published at this address. The page may have moved, or the link may be mistyped.")).toBeVisible();
    expect(
      await actions(page).evaluateAll((anchors) => anchors.map((a) => ({ label: a.textContent?.trim() ?? "", href: a.getAttribute("href") ?? "" }))),
    ).toEqual([
      { label: "Go to the home page", href: "/" },
      { label: "Open the docs", href: "/docs/" },
      { label: "Search the site", href: "/docs/#search" },
    ]);
    await expect(page.locator(".brand-link").first()).toHaveAttribute("href", "/");
    expect(await linksOf(page)).toEqual(NAV_LINKS.map(({ href, label }) => ({ label, href })));
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute("content", "https://qadi.dev/og/404.png");
    // The three actions are DESIGN.md's buttons: 6px radius, whole 44px targets.
    expect(await actions(page).evaluateAll((a) => a.map((e) => getComputedStyle(e).borderTopLeftRadius))).toEqual(["6px", "6px", "6px"]);
    expect(await withoutHitArea44(actions(page)), "actions without a whole 44px hit area").toStrictEqual([]);
  });

  test.describe("at 360px", () => {
    test.use({ viewport: { width: 360, height: 900 } });

    test("SUX-06: the three actions wrap with no sideways scroll and each keeps a 44px target", async ({ page }) => {
      await page.goto(NOT_FOUND, { waitUntil: "load" });
      await expect(actions(page)).toHaveCount(3);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(await page.evaluate(() => window.innerWidth));
      expect(await withoutHitArea44(actions(page)), "actions without a whole 44px hit area").toStrictEqual([]);
    });
  });

  // Starlight pads a splash hero's top only from 50rem: on a phone the title sat 23px under the bar. The landing's first
  // heading is 48px under it, /compare/'s 66px.
  test("SUX-06: the title is at least 48px under the bar below 50rem, as the tightest other page's is", async ({ page }) => {
    for (const width of [360, 390, 719, 799]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(NOT_FOUND, { waitUntil: "load" });
      const gap = await page.evaluate(
        () => (document.querySelector("h1")?.getBoundingClientRect().top ?? 0) - (document.querySelector("header")?.getBoundingClientRect().bottom ?? 0),
      );
      expect(gap, `the title's distance under the bar at ${width}px`).toBeGreaterThanOrEqual(48);
    }
  });

  test.describe("the search dialog's close button at 390px", () => {
    test.use({ viewport: { width: 390, height: 844 } });

    test("SUX-06: reads Close search, the UI-SPEC's copy, from the site's own i18n entry", async ({ page }) => {
      await page.goto("/docs/#search", { waitUntil: "load" });
      await expect(dialogOf(page)).toHaveJSProperty("open", true);
      await expect(dialogOf(page).locator("button[data-close-modal]")).toHaveText("Close search");
    });
  });
});

// "Close search" is longer than the "Cancel" Starlight sizes its input's right margin for, so the button ran into the input's
// right edge (6px under it on a standalone page, 20px on the docs, whose button also had the browser's own font).
test.describe("the search dialog's close button and input below 50rem", () => {
  for (const width of [360, 390, 719, 799]) {
    test(`SUX-05: the close button clears the input by at least 8px on a standalone page and the docs at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      const gaps: Record<string, { gap: number; width: number }> = {};
      for (const path of ["/features/", "/docs/"]) {
        await page.goto(`${path}#search`, { waitUntil: "load" });
        await expect(dialogOf(page)).toHaveJSProperty("open", true);
        await expect(searchInput(page)).toBeVisible();
        gaps[path] = await page.evaluate(() => {
          const close = document.querySelector("site-search button[data-close-modal]")?.getBoundingClientRect();
          const input = document.querySelector("site-search input")?.getBoundingClientRect();
          if (close === undefined || input === undefined) throw new Error("the dialog has no close button or input");
          return { gap: close.left - input.right, width: close.width };
        });
      }
      for (const [path, { gap }] of Object.entries(gaps)) expect(gap, `${path}: the gap between the input and "Close search"`).toBeGreaterThanOrEqual(8);
      expect(gaps["/features/"]?.width, "one button width on both shells").toBe(gaps["/docs/"]?.width);
    });
  }
});
