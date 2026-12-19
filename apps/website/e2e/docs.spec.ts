import type { Page } from "@playwright/test";
import { expect, test, withoutHitArea44 } from "./fixtures.ts";

/**
 * LEARN-05 and NPMD-02 on the docs pages that carry the install block: the package-manager tabs stay in sync across
 * pages, every copy button and tab is a 44px target, no terminal frame draws its window dots, and a keyboard focus on
 * a tab is the Seal Gold ring. Every wait is a web-first `expect`.
 */

const CORE = "/docs/packages/core/";
const PROMISE = "/docs/packages/promise/";

test.describe("the install tabs (LEARN-05)", () => {
  test("LEARN-05: choosing bun on one package page leaves bun selected on another", async ({ page }) => {
    await page.goto(CORE);
    const installTabs = page.locator(".pkg-install");
    await installTabs.getByRole("tab", { name: "bun" }).click();
    await expect(installTabs.getByRole("tab", { name: "bun" })).toHaveAttribute("aria-selected", "true");
    await expect(installTabs.locator('[role="tabpanel"]:not([hidden]) .copy button')).toHaveAttribute(
      "data-code",
      'bun add @qadi/core "effect@^4.0.0"',
    );
    await page.goto(PROMISE);
    const next = page.locator(".pkg-install");
    await expect(next.getByRole("tab", { name: "bun" })).toHaveAttribute("aria-selected", "true");
    await expect(next.locator('[role="tabpanel"]:not([hidden]) .copy button')).toHaveAttribute(
      "data-code",
      'bun add @qadi/promise "effect@^4.0.0"',
    );
  });

  test("LEARN-05: the install block is a group named by its caption", async ({ page }) => {
    await page.goto(CORE);
    await expect(page.getByRole("group", { name: "Install @qadi/core" })).toBeVisible();
  });
});

test.describe("code frames (LEARN-05)", () => {
  test("LEARN-05: the copy button is at least 44 by 44", async ({ page }) => {
    await page.goto(CORE);
    const box = await page.locator(".pkg-install .copy button").first().boundingBox();
    expect(box?.width).toBeGreaterThanOrEqual(44);
    expect(box?.height).toBeGreaterThanOrEqual(44);
  });

  test("LEARN-05: no terminal frame draws its window dots", async ({ page }) => {
    await page.goto(CORE);
    const headers = page.locator(".frame.is-terminal .header");
    expect(await headers.count()).toBeGreaterThan(0);
    const displays = await headers.evaluateAll((all) => all.map((header) => getComputedStyle(header, "::before").display));
    expect(displays.every((display) => display === "none")).toBe(true);
  });

  test("LEARN-05: a keyboard focus on a tab is the Seal Gold ring", async ({ page }) => {
    await page.goto(CORE);
    await page.keyboard.press("Tab");
    const tab = page.locator('.pkg-install [role="tab"][aria-selected="true"]');
    await tab.focus();
    const [ring, gold] = await tab.evaluate((element) => {
      const probe = document.createElement("span");
      probe.style.color = "var(--qadi-seal-gold)";
      document.body.append(probe);
      const colour = getComputedStyle(probe).color;
      probe.remove();
      return [getComputedStyle(element).outlineColor, colour];
    });
    expect(ring).toBe(gold);
  });
});

test.describe("targets of 44px (LEARN-05)", () => {
  for (const width of [360, 1440]) {
    test(`LEARN-05: the tabs and copy buttons of a package page hit-test whole at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      for (const path of [CORE, PROMISE]) {
        await page.goto(path);
        const controls = page.locator('.pkg-install [role="tab"]:visible, .pkg-install .copy button:visible');
        expect(await controls.count()).toBeGreaterThan(0);
        expect(await withoutHitArea44(controls), path).toEqual([]);
      }
    });
  }
});

const QUICKSTART = "/docs/";

/** The quickstart's own outer tab set: the one synced by `api`, whose nested install tabs are not its tabs. */
const apiTabs = (page: Page) => page.locator('starlight-tabs[data-sync-key="api"]');

/** The visible outer panel's quickstart frames: the program, the run command and the output, not the install block's. */
const quickstartFrames = (page: Page) =>
  apiTabs(page).locator(':scope > [role="tabpanel"]:not([hidden]) .expressive-code:not(.pkg-install .expressive-code)');

test.describe("the quickstart (LEARN-01)", () => {
  test("LEARN-01: Effect is selected first, and Left, Right, Home and End move between the two tabs", async ({ page }) => {
    await page.goto(QUICKSTART);
    const tabs = apiTabs(page);
    const effect = tabs.getByRole("tab", { name: "Effect", exact: true });
    const promise = tabs.getByRole("tab", { name: "Promise", exact: true });
    await expect(effect).toHaveAttribute("aria-selected", "true");
    await effect.focus();
    await page.keyboard.press("ArrowRight");
    await expect(promise).toHaveAttribute("aria-selected", "true");
    await expect(promise).toBeFocused();
    await expect(quickstartFrames(page).last()).toContainText("anonymous: Deny");
    await page.keyboard.press("ArrowLeft");
    await expect(effect).toHaveAttribute("aria-selected", "true");
    await page.keyboard.press("End");
    await expect(promise).toHaveAttribute("aria-selected", "true");
    await page.keyboard.press("Home");
    await expect(effect).toHaveAttribute("aria-selected", "true");
  });

  test("LEARN-01: both tabs show the command and the same two printed lines", async ({ page }) => {
    await page.goto(QUICKSTART);
    const tabs = apiTabs(page);
    const printed: Array<string> = [];
    for (const label of ["Effect", "Promise"]) {
      await tabs.getByRole("tab", { name: label, exact: true }).click();
      const frames = quickstartFrames(page);
      await expect(frames).toHaveCount(3);
      await expect(frames.nth(1).locator(".copy button")).toHaveAttribute("data-code", "node --experimental-strip-types quickstart.mts");
      printed.push((await frames.nth(2).locator(".ec-line").allInnerTexts()).join("\n"));
    }
    expect(printed).toEqual(["editor: Allow\nanonymous: Deny", "editor: Allow\nanonymous: Deny"]);
  });

  test("LEARN-01: choosing bun in the Effect tab's install block selects bun in the Promise tab's", async ({ page }) => {
    await page.goto(QUICKSTART);
    const tabs = apiTabs(page);
    await tabs.locator(".pkg-install").first().getByRole("tab", { name: "bun" }).click();
    await tabs.getByRole("tab", { name: "Promise", exact: true }).click();
    const blocks = tabs.locator(':scope > [role="tabpanel"]:not([hidden]) .pkg-install');
    await expect(blocks).toHaveCount(2);
    for (const block of await blocks.all()) {
      await expect(block.getByRole("tab", { name: "bun" })).toHaveAttribute("aria-selected", "true");
    }
  });

  for (const width of [360, 1440]) {
    test(`LEARN-01: the quickstart's tabs and copy buttons are 44px targets at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(QUICKSTART);
      for (const label of ["Effect", "Promise"]) {
        await apiTabs(page).getByRole("tab", { name: label, exact: true }).click();
        const copy = page.locator(".copy button:visible");
        expect(await copy.count()).toBeGreaterThan(0);
        for (const button of await copy.all()) {
          const box = await button.boundingBox();
          expect(box?.width).toBeGreaterThanOrEqual(44);
          expect(box?.height).toBeGreaterThanOrEqual(44);
        }
        const controls = page.locator('starlight-tabs [role="tab"]:visible, .copy button:visible');
        expect(await withoutHitArea44(controls), `${label} at ${width}`).toEqual([]);
      }
    });
  }

  test("LEARN-01: at 320px the page does not scroll sideways", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 900 });
    await page.goto(QUICKSTART);
    for (const label of ["Effect", "Promise"]) {
      await apiTabs(page).getByRole("tab", { name: label, exact: true }).click();
      const [scroll, inner] = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
      expect(scroll, label).toBe(inner);
    }
  });
});

const WALKTHROUGH = "/docs/walkthrough/";
const SOURCE_LINK = /^https:\/\/github\.com\/leaderiop\/qadi\/blob\/main\/examples\/.+#L\d+(?:-L\d+)?$/;

test.describe("the example app (LEARN-02)", () => {
  test("LEARN-02: every excerpt has one GitHub link to the lines it shows", async ({ page }) => {
    await page.goto(WALKTHROUGH);
    const excerpts = page.locator("figure.excerpt");
    expect(await excerpts.count()).toBeGreaterThanOrEqual(10);
    for (const excerpt of await excerpts.all()) {
      const links = excerpt.getByRole("link");
      await expect(links).toHaveCount(1);
      await expect(links).toHaveAttribute("href", SOURCE_LINK);
      await expect(links).toHaveText(/on GitHub$/);
    }
  });

  test("LEARN-02: an excerpt's title is the file and its link names the same file", async ({ page }) => {
    await page.goto(WALKTHROUGH);
    const first = page.locator("figure.excerpt").first();
    await expect(first.locator(".header .title")).toHaveText("examples/nextjs-newsroom/src/domain/permissions.ts");
    await expect(first.getByRole("link")).toHaveAttribute("href", /\/examples\/nextjs-newsroom\/src\/domain\/permissions\.ts#L\d+-L\d+$/);
  });

  for (const width of [360, 1440]) {
    test(`LEARN-02: the walkthrough's links, tabs and copy buttons are 44px targets at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(WALKTHROUGH);
      const controls = page.locator('figure.excerpt a, starlight-tabs [role="tab"]:visible, .copy button:visible');
      expect(await controls.count()).toBeGreaterThan(0);
      expect(await withoutHitArea44(controls), `at ${width}`).toEqual([]);
    });
  }

  test("LEARN-02: at 320px every code frame scrolls inside itself and the page does not scroll sideways", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 900 });
    await page.goto(WALKTHROUGH);
    const overflows = await page.locator("figure.excerpt pre").evaluateAll((all) => all.map((pre) => getComputedStyle(pre).overflowX));
    expect(overflows.length).toBeGreaterThanOrEqual(10);
    expect(overflows.every((overflow) => overflow === "auto" || overflow === "scroll")).toBe(true);
    const [scroll, inner] = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
    expect(scroll).toBe(inner);
  });
});

const CONCEPT_ORDER = [
  "tokens-permissions",
  "roles",
  "policy-adt",
  "matchers",
  "evaluation",
  "enforcement",
  "services-resolvers",
  "field-visibility",
  "rule-tables",
  "obligations",
  "witness-guard",
  "decision-lifecycle",
  "explanation-simplification",
  "predicates",
  "subject-sets",
  "actions-history",
  "signatures",
  "security-labels",
  "custom-predicates",
  "hydration-reactivity",
];

const GUIDE_ORDER = ["error-handling", "testing", "persisting-policies", "multi-tenancy", "performance"];
const MIGRATION_ORDER = ["migrating-from-hand-rolled-checks", "migrating-from-casl", "migrating-from-opa", "faq"];

/** Each top-level sidebar group's label, whether it is open, and its links' hrefs in document order. */
const sidebarGroups = (page: Page) =>
  page.evaluate(() =>
    Array.from(document.querySelectorAll("nav.sidebar ul.top-level > li > details")).map((group) => ({
      label: group.querySelector("summary .large")?.textContent ?? "",
      open: (group as HTMLDetailsElement).open,
      hrefs: Array.from(group.querySelectorAll("a")).map((link) => link.getAttribute("href") ?? ""),
    })),
  );

test.describe("the reading path (LEARN-03, LEARN-04)", () => {
  test("LEARN-03: the sidebar has the five groups in order, Concepts in the teaching order, Guides as written", async ({ page }) => {
    await page.goto("/docs/");
    const groups = await sidebarGroups(page);
    expect(groups.map((group) => group.label)).toEqual(["Getting Started", "Concepts", "Guides", "Packages", "Reference"]);
    const byLabel = new Map(groups.map((group) => [group.label, group]));
    expect(byLabel.get("Concepts")?.hrefs).toEqual(CONCEPT_ORDER.map((name) => `/docs/concepts/${name}/`));
    expect(byLabel.get("Guides")?.hrefs.slice(0, GUIDE_ORDER.length)).toEqual(GUIDE_ORDER.map((name) => `/docs/guides/${name}/`));
    expect(groups.map((group) => [group.label, group.open])).toEqual([
      ["Getting Started", true],
      ["Concepts", false],
      ["Guides", false],
      ["Packages", false],
      ["Reference", true],
    ]);
  });

  test("LEARN-03: the next link of a guide is the next guide in the sidebar", async ({ page }) => {
    await page.goto("/docs/guides/error-handling/");
    await expect(page.locator("a[rel='next']").first()).toHaveAttribute("href", "/docs/guides/testing/");
  });

  test("LEARN-04: the Guides group ends with the three migrations and the FAQ", async ({ page }) => {
    await page.goto("/docs/");
    const guides = (await sidebarGroups(page)).find((group) => group.label === "Guides");
    expect(guides?.hrefs.slice(GUIDE_ORDER.length)).toEqual(MIGRATION_ORDER.map((name) => `/docs/guides/${name}/`));
  });

  for (const width of [360, 1440]) {
    test(`LEARN-04: the migration links on /compare/ reach their guides and are 44px targets at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/compare/");
      const links = page.locator("#comparison .migrate a");
      expect(await links.evaluateAll((all) => all.map((link) => link.getAttribute("href")))).toEqual(
        ["migrating-from-casl", "migrating-from-opa", "migrating-from-hand-rolled-checks"].map((name) => `/docs/guides/${name}/`),
      );
      expect(await withoutHitArea44(links), `at ${width}`).toEqual([]);
      for (const href of await links.evaluateAll((all) => all.map((link) => link.getAttribute("href") ?? ""))) {
        await page.goto(href);
        await expect(page.getByRole("heading", { level: 1 })).toContainText("Migrating from");
      }
    });
  }

  const LONGEST = "Migrating from hand-rolled checks";

  test("LEARN-04: the longest sidebar label wraps inside the sidebar at 800px", async ({ page }) => {
    await page.setViewportSize({ width: 800, height: 900 });
    await page.goto("/docs/guides/migrating-from-hand-rolled-checks/");
    const link = page.locator("nav.sidebar").getByRole("link", { name: LONGEST });
    await expect(link).toBeVisible();
    const sidebar = page.locator("nav.sidebar");
    expect(await sidebar.evaluate((node) => node.scrollWidth <= node.clientWidth)).toBe(true);
    expect(await link.evaluate((node) => node.scrollWidth <= node.clientWidth)).toBe(true);
  });

  test("LEARN-04: the longest sidebar label wraps inside the mobile menu at 320px", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 900 });
    await page.goto("/docs/guides/migrating-from-hand-rolled-checks/");
    await page.getByRole("button", { name: "Menu" }).click();
    const link = page.locator("nav.sidebar").getByRole("link", { name: LONGEST });
    await expect(link).toBeVisible();
    expect(await link.evaluate((node) => node.scrollWidth <= node.clientWidth)).toBe(true);
    const [scroll, inner] = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
    expect(scroll).toBe(inner);
  });

  test("LEARN-04: at 320px a guide's code frames scroll inside themselves and the page does not scroll sideways", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 900 });
    await page.goto("/docs/guides/performance/");
    const overflows = await page.locator(".expressive-code pre").evaluateAll((all) => all.map((pre) => getComputedStyle(pre).overflowX));
    expect(overflows.length).toBeGreaterThanOrEqual(4);
    expect(overflows.every((overflow) => overflow === "auto" || overflow === "scroll")).toBe(true);
    const [scroll, inner] = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
    expect(scroll).toBe(inner);
  });
});
