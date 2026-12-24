import type { Page } from "@playwright/test";
import type { Locator } from "@playwright/test";
import sharp from "sharp";
import { expectClears, measure } from "./contrast.ts";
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
      'bun add @qadi/promise @qadi/core "effect@^4.0.0"',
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

test.describe("code under a light system theme (LEARN-05)", () => {
  // The docs are dark only, but Starlight still sets `data-theme="light"` from this setting.
  test.use({ colorScheme: "light" });

  test("LEARN-05: every token colour of a code block reaches 4.5:1 on its frame", async ({ page }) => {
    await page.goto("/docs/walkthrough/");
    // One probe per distinct colour the page really paints code with.
    const colours = await page.locator(".expressive-code pre .code span").evaluateAll((spans) => {
      const seen = new Set<string>();
      for (const span of spans) {
        const colour = getComputedStyle(span).color;
        if (span.children.length > 0 || (span.textContent ?? "").trim() === "" || seen.has(colour)) continue;
        span.setAttribute("data-probe", String(seen.size));
        seen.add(colour);
      }
      return seen.size;
    });
    expect(colours).toBeGreaterThan(3);
    const pairs = Array.from({ length: colours }, (_, index) => ({
      name: `token colour ${index}`,
      fg: [`[data-probe="${index}"]`, "color"] as const,
      min: 4.5 as const,
    }));
    expectClears("code, light system theme", await measure(page, pairs));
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
    const block = tabs.locator(':scope > [role="tabpanel"]:not([hidden]) .pkg-install');
    await expect(block.getByRole("tab", { name: "bun" })).toHaveAttribute("aria-selected", "true");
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

test("LEARN-05: at 320px a package page with a wide peer table does not scroll sideways", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 900 });
  // The React page has the widest peer table and the longest install command.
  await page.goto("/docs/packages/react/");
  await expect(page.locator(".pkg-install table")).toBeVisible();
  const [scroll, inner] = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
  expect(scroll).toBe(inner);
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

const UPGRADING = "/docs/reference/upgrading/";

/** The six diff-marker colours `astro.config.mjs` configures (UI-SPEC S9), as written there. */
const DIFF = { insBackground: "#00c0c21a", insBorder: "#00c0c2", insIndicator: "#1ad1d1", delBackground: "#ffffff0a", delBorder: "#7d8086", delIndicator: "#95989f" };

test.describe("Upgrading (LEARN-07, NPMD-02)", () => {
  test("LEARN-07: the 0.13 notice shows once, between the 0.13 and 0.12 headings, and nothing is under 0.12 or 0.11", async ({ page }) => {
    await page.goto(UPGRADING);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Upgrading");
    const versions = await page.locator(".sl-markdown-content h2").evaluateAll((all) => all.map((h) => h.textContent ?? ""));
    expect(versions.filter((text) => /^0\.\d+$/.test(text))).toEqual(["0.13", "0.12", "0.11"]);
    const notices = page.locator(".sl-markdown-content .starlight-aside--caution", { hasText: "Not on npm yet" });
    await expect(notices).toHaveCount(1);
    const order = await notices.evaluate((notice) => {
      const heading = (text: string) => Array.from(document.querySelectorAll(".sl-markdown-content h2")).find((h) => h.textContent === text)!;
      const after = (a: Element, b: Element) => Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
      return [after(heading("0.13"), notice), after(notice, heading("0.12"))];
    });
    expect(order).toEqual([true, true]);
  });

  test("LEARN-07: the right rail lists an h2 and an h3, and every entry is reachable at 1440 by 900", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(UPGRADING);
    const links = page.locator("starlight-toc nav a");
    const depths = await links.evaluateAll((all) => all.map((a) => a.style.getPropertyValue("--depth") || (a.closest("li") as HTMLElement | null)?.style.getPropertyValue("--depth") || ""));
    expect(depths).toContain("0");
    expect(depths).toContain("1");
    const scrolls = await page.locator("starlight-toc").evaluate((toc) => {
      for (let node: Element | null = toc; node !== null; node = node.parentElement) {
        const { overflowY } = getComputedStyle(node);
        if ((overflowY === "auto" || overflowY === "scroll") && node.scrollHeight > node.clientHeight) return true;
      }
      return false;
    });
    expect(scrolls).toBe(true);
    const last = links.last();
    await last.scrollIntoViewIfNeeded();
    await expect(last).toBeInViewport();
  });

  test("LEARN-07: under 72rem the rail is the On this page disclosure, and it lists an h2 and an h3", async ({ page }) => {
    await page.setViewportSize({ width: 800, height: 900 });
    await page.goto(UPGRADING);
    await page.locator("mobile-starlight-toc summary").click();
    const depths = await page.locator("mobile-starlight-toc a").evaluateAll((all) => all.map((a) => a.style.getPropertyValue("--depth") || (a.closest("li") as HTMLElement | null)?.style.getPropertyValue("--depth") || ""));
    expect(depths).toContain("0");
    expect(depths).toContain("1");
  });

  test("LEARN-07: a diff line is teal or neutral, never green or red", async ({ page }) => {
    await page.goto(UPGRADING);
    const read = (kind: "ins" | "del") =>
      page.locator(`.expressive-code .ec-line.${kind}`).first().evaluate((line, kindName) => {
        // A colour as the browser resolves it, so `#00c0c21a` and the computed `rgba(...)` compare.
        const resolve = (value: string, property: "backgroundColor" | "color") => {
          const probe = document.createElement("span");
          probe.style[property] = value;
          document.body.append(probe);
          const resolved = getComputedStyle(probe)[property];
          probe.remove();
          return resolved;
        };
        const code = line.querySelector(".code")!;
        return {
          background: resolve(getComputedStyle(line).backgroundColor, "backgroundColor"),
          border: resolve(getComputedStyle(code).getPropertyValue("--ecLineBrdCol").trim(), "color"),
          indicator: resolve(getComputedStyle(code, "::before").color, "color"),
          kindName,
        };
      }, kind);
    const resolveAll = (values: Array<string>, property: "backgroundColor" | "color") =>
      page.evaluate(
        ([list, name]) =>
          (list as Array<string>).map((value) => {
            const probe = document.createElement("span");
            probe.style[name as "color"] = value;
            document.body.append(probe);
            const resolved = getComputedStyle(probe)[name as "color"];
            probe.remove();
            return resolved;
          }),
        [values, property] as const,
      );
    const [insBackground, insBorder, insIndicator, delBackground, delBorder, delIndicator] = [
      ...(await resolveAll([DIFF.insBackground], "backgroundColor")),
      ...(await resolveAll([DIFF.insBorder, DIFF.insIndicator], "color")),
      ...(await resolveAll([DIFF.delBackground], "backgroundColor")),
      ...(await resolveAll([DIFF.delBorder, DIFF.delIndicator], "color")),
    ];
    const ins = await read("ins");
    const del = await read("del");
    expect([ins.background, ins.border, ins.indicator]).toEqual([insBackground, insBorder, insIndicator]);
    expect([del.background, del.border, del.indicator]).toEqual([delBackground, delBorder, delIndicator]);
  });

  for (const width of [360, 1440]) {
    test(`LEARN-07: the copy buttons are 44px targets at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(UPGRADING);
      const controls = page.locator(".expressive-code .copy button:visible");
      expect(await controls.count()).toBeGreaterThan(0);
      expect(await withoutHitArea44(controls), `at ${width}`).toEqual([]);
    });
  }

  test("LEARN-07: at 320px every heading fits the column and diff blocks scroll inside themselves", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 900 });
    await page.goto(UPGRADING);
    const headings = await page.locator(".sl-markdown-content h2, .sl-markdown-content h3").evaluateAll((all) =>
      all.filter((h) => h.getBoundingClientRect().right > window.innerWidth).map((h) => h.textContent),
    );
    expect(headings).toEqual([]);
    const diffs = page.locator(".expressive-code:has(.ec-line.ins) pre");
    expect(await diffs.count()).toBeGreaterThan(0);
    const overflows = await diffs.evaluateAll((all) => all.map((pre) => getComputedStyle(pre).overflowX));
    expect(overflows.every((overflow) => overflow === "auto" || overflow === "scroll")).toBe(true);
    const [scroll, inner] = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
    expect(scroll).toBe(inner);
  });
});

test.describe("Design records (LEARN-06)", () => {
  test("LEARN-06: Upgrading lists its records sorted by kind then number, each row a 44px link to GitHub", async ({ page }) => {
    await page.goto(UPGRADING);
    const section = page.locator("[data-design-records]");
    await expect(section.getByRole("heading", { name: "Design records", level: 2 })).toBeVisible();
    const ids = await section.locator(".design-record-id").allTextContents();
    expect(ids.length).toBeGreaterThan(10);
    const key = (id: string) => ["ADR", "INV", "BEH"].indexOf(id.slice(0, 3)) * 1000 + Number(id.slice(-3));
    expect(ids).toEqual([...ids].sort((a, b) => key(a) - key(b)));
    expect(new Set(ids).size).toBe(ids.length);
    const hrefs = await section.locator("a").evaluateAll((all) => all.map((a) => (a as HTMLAnchorElement).href));
    expect(hrefs.every((href) => href.startsWith("https://github.com/leaderiop/qadi/blob/main/spec/"))).toBe(true);
    expect(await withoutHitArea44(section.locator("a"))).toEqual([]);
    const heights = await section.locator("a").evaluateAll((all) => all.map((a) => a.getBoundingClientRect().height));
    expect(Math.min(...heights)).toBeGreaterThanOrEqual(44);
  });

  test("LEARN-06: the list is not in the right rail", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(UPGRADING);
    await expect(page.locator('starlight-toc a[href="#design-records"]')).toHaveCount(0);
  });

  test("LEARN-06: at 320 a long title wraps under its id and the page does not scroll sideways", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await page.goto(UPGRADING);
    const rows = page.locator("[data-design-records] a");
    const wrapped = await rows.evaluateAll((all) =>
      all.filter((a) => {
        const [id, title] = Array.from(a.children) as HTMLElement[];
        return title.getBoundingClientRect().top >= id.getBoundingClientRect().bottom - 1;
      }).length,
    );
    expect(wrapped).toBeGreaterThan(0);
    const [scroll, inner] = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
    expect(scroll).toBe(inner);
  });
});

const POLICY_ADT = "/docs/concepts/policy-adt/";

test.describe("Design notes and first-use glossary links (LEARN-06)", () => {
  test("LEARN-06: a Design note has a 2px start line, no icon and a 13px uppercase title", async ({ page }) => {
    await page.goto(POLICY_ADT);
    const notes = page.locator('aside[aria-label="Design note"]');
    expect(await notes.count()).toBe(2);
    const note = notes.first();
    const style = await note.evaluate((aside) => {
      const css = getComputedStyle(aside);
      const title = getComputedStyle(aside.querySelector(".starlight-aside__title") as Element);
      const icon = aside.querySelector(".starlight-aside__icon");
      return {
        width: css.borderInlineStartWidth,
        line: css.borderInlineStartStyle,
        iconShown: icon !== null && getComputedStyle(icon).display !== "none",
        size: title.fontSize,
        transform: title.textTransform,
        weight: title.fontWeight,
      };
    });
    expect(style).toEqual({ width: "2px", line: "solid", iconShown: false, size: "13px", transform: "uppercase", weight: "600" });
  });

  test("LEARN-06: a Design note follows the teaching of its section", async ({ page }) => {
    await page.goto(POLICY_ADT);
    const afterTeaching = await page.locator('aside[aria-label="Design note"]').evaluateAll((all) =>
      all.map((aside) => aside.previousElementSibling?.tagName === "P" || aside.previousElementSibling?.tagName === "FIGURE"),
    );
    expect(afterTeaching).toEqual([true, true]);
  });

  test("LEARN-06: a first-use glossary link is underlined and names an entry the glossary has", async ({ page }) => {
    await page.goto(POLICY_ADT);
    const links = page.locator('.sl-markdown-content a[href^="/docs/reference/glossary/#"]');
    expect(await links.count()).toBeGreaterThan(0);
    const first = links.first();
    expect(await first.evaluate((a) => getComputedStyle(a).textDecorationLine)).toContain("underline");
    const href = await first.getAttribute("href");
    await page.goto(href as string);
    await expect(page.locator(`#${(href as string).split("#")[1]}`)).toHaveCount(1);
  });

  for (const width of [360, 1440]) {
    test(`LEARN-06: the copy buttons beside a Design note are 44px targets at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(POLICY_ADT);
      const controls = page.locator(".expressive-code .copy button:visible");
      expect(await controls.count()).toBeGreaterThan(0);
      expect(await withoutHitArea44(controls), `at ${width}`).toEqual([]);
    });
  }
});

/** The Seal Gold focus ring's colour as the browser resolves it, for comparing with a computed `outline-color`. */
const sealGold = (page: Page) =>
  page.evaluate(() => {
    const probe = document.createElement("span");
    probe.style.color = "var(--qadi-seal-gold)";
    document.body.append(probe);
    const colour = getComputedStyle(probe).color;
    probe.remove();
    return colour;
  });

/** Every character of a diagram's text, measured against the box it starts in and against the drawing itself. */
const readDiagrams = (page: Page) =>
  page.locator(".sl-markdown-content svg[role='img']").evaluateAll((all) =>
    all.map((node) => {
      const svg = node as SVGSVGElement;
      const view = svg.viewBox.baseVal;
      const scale = svg.getBoundingClientRect().width / view.width;
      // Screen rectangles, so a rotated label is measured where it is drawn.
      const drawing = svg.getBoundingClientRect();
      const rects = Array.from(svg.querySelectorAll("rect"), (rect) => rect.getBoundingClientRect());
      const overruns: Array<string> = [];
      let smallest = Number.POSITIVE_INFINITY;
      for (const text of svg.querySelectorAll("text")) {
        smallest = Math.min(smallest, Number.parseFloat(getComputedStyle(text).fontSize) * scale);
        const box = text.getBoundingClientRect();
        const x = box.x + box.width / 2;
        const y = box.y + box.height / 2;
        // A label belongs to the smallest rect holding its middle and must stay inside it; one that belongs to none
        // must stay inside the drawing and off every rect.
        const own = rects
          .filter((r) => x >= r.left && x <= r.right && y >= r.top && y <= r.bottom)
          .sort((a, b) => a.width * a.height - b.width * b.height)[0];
        const inside = (r: DOMRect) => box.left >= r.left - 1 && box.right <= r.right + 1 && box.top >= r.top - 1 && box.bottom <= r.bottom + 1;
        const touches = (r: DOMRect) => box.left < r.right - 1 && box.right > r.left + 1 && box.top < r.bottom - 1 && box.bottom > r.top + 1;
        if (own === undefined ? !inside(drawing) || rects.some(touches) : !inside(own)) {
          overruns.push(`${text.textContent}: ${own === undefined ? "over a box or off the drawing" : "past its box"}`);
        }
      }
      const parent = svg.parentElement as HTMLElement;
      return {
        scale,
        smallest,
        overruns,
        framed: parent.matches('.scroll-frame[tabindex="0"][role="group"][aria-label^="Diagram"]'),
        fills: svg.getBoundingClientRect().width >= Math.min(parent.clientWidth, view.width * 1.3) - 1,
      };
    }),
  );

test.describe("diagrams (136 UI review)", () => {
  for (const width of [360, 1440]) {
    test(`at ${width}px no diagram shrinks below its viewBox, no text leaves its box and the page does not scroll`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      const problems: Array<string> = [];
      let diagrams = 0;
      let smallest = Number.POSITIVE_INFINITY;
      for (const name of CONCEPT_ORDER) {
        await page.goto(`/docs/concepts/${name}/`);
        await page.evaluate(() => document.fonts.ready);
        for (const diagram of await readDiagrams(page)) {
          diagrams += 1;
          smallest = Math.min(smallest, diagram.smallest);
          if (diagram.scale < 0.999) problems.push(`${name}: scaled to ${diagram.scale}`);
          if (!diagram.framed) problems.push(`${name}: not in a named, focusable scroll box`);
          if (!diagram.fills) problems.push(`${name}: leaves column width unused`);
          problems.push(...diagram.overruns.map((overrun) => `${name}: ${overrun}`));
        }
        const [scroll, inner] = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
        if (scroll !== inner) problems.push(`${name}: the page scrolls sideways`);
      }
      console.log(`diagrams at ${width}px: ${diagrams}, smallest rendered text ${smallest.toFixed(2)}px`);
      expect(diagrams).toBeGreaterThanOrEqual(20);
      expect(problems).toEqual([]);
      // 9 is the smallest size the drawings are authored in.
      expect(smallest).toBeGreaterThanOrEqual(width === 360 ? 9 : 9.5);
    });
  }
});

test.describe("the keyboard focus ring (136 UI review)", () => {
  const targets = [
    ["a code block", WALKTHROUGH, "figure.excerpt pre[tabindex]", "figure.excerpt pre"],
    ["a prose link", POLICY_ADT, ".sl-markdown-content p a", ".sl-markdown-content"],
    ["a heading link", POLICY_ADT, ".sl-markdown-content a.sl-anchor-link", ".sl-markdown-content"],
    ["a table's scroll box", "/docs/guides/error-handling/", ".sl-markdown-content .scroll-frame", ".sl-markdown-content"],
    ["a diagram's scroll box", POLICY_ADT, ".sl-markdown-content .scroll-frame", ".sl-markdown-content"],
  ] as const;
  for (const [what, path, selector, behind] of targets) {
    test(`${what} takes the 2px Seal Gold ring at 3:1 or more`, async ({ page }) => {
      await page.setViewportSize({ width: 360, height: 900 });
      await page.goto(path);
      await page.keyboard.press("Tab");
      const target = page.locator(selector).first();
      await target.focus();
      const ring = await target.evaluate((element) => {
        element.setAttribute("data-ring", "");
        const css = getComputedStyle(element);
        return { colour: css.outlineColor, width: css.outlineWidth, style: css.outlineStyle };
      });
      expect(ring).toEqual({ colour: await sealGold(page), width: "2px", style: "solid" });
      // The surface around the ring: the frame's own for code, the page's for everything else.
      const background = behind.endsWith("pre") ? ([behind, "background-color"] as const) : { css: "var(--sl-color-bg)" };
      expectClears(what, await measure(page, [{ name: "focus ring", fg: ["[data-ring]", "outline-color"], bg: background, min: 3 }]));
    });
  }
});

test.describe("flow spacing (136 UI review)", () => {
  test("an excerpt keeps the 16px flow gap from the block above it", async ({ page }) => {
    await page.goto(WALKTHROUGH);
    const gaps = await page.locator("figure.excerpt").evaluateAll((all) =>
      all.map((figure) => figure.getBoundingClientRect().top - (figure.previousElementSibling?.getBoundingClientRect().bottom ?? 0)),
    );
    expect(gaps.length).toBeGreaterThanOrEqual(10);
    expect(Math.min(...gaps)).toBeGreaterThanOrEqual(15.5);
  });

  test("the Design records list keeps 8px from its intro", async ({ page }) => {
    await page.goto(POLICY_ADT);
    const gap = await page.locator("[data-design-records] ul").evaluate((list) =>
      list.getBoundingClientRect().top - (list.previousElementSibling as Element).getBoundingClientRect().bottom,
    );
    expect(gap).toBeGreaterThanOrEqual(7.5);
  });
});

test.describe("the scroll cue (136 UI review)", () => {
  /** How far the pixel at one edge of a scroll box, on its top row, is from the page colour. */
  const edge = async (page: Page, side: "left" | "right") => {
    const box = (await page.locator(".sl-markdown-content .scroll-frame").first().boundingBox())!;
    const at = async (x: number) => {
      const png = await page.screenshot({ clip: { x, y: box.y + 2, width: 1, height: 1 } });
      return [...(await sharp(png).raw().toBuffer()).subarray(0, 3)];
    };
    // The page's own margin, 4px outside the box, is the colour with no cue.
    const [plain, cue] = [await at(box.x - 4), await at(side === "left" ? box.x : box.x + box.width - 1)];
    return Math.max(...cue.map((value, index) => Math.abs(value - (plain[index] ?? 0))));
  };

  for (const [what, path] of [["table", "/docs/guides/error-handling/"], ["diagram", POLICY_ADT]] as const) {
    test(`a ${what} that overflows marks the edge with more behind it, and only that edge`, async ({ page }) => {
      await page.setViewportSize({ width: 360, height: 900 });
      await page.goto(path);
      const frame = page.locator(".sl-markdown-content .scroll-frame").first();
      await frame.evaluate((element) => element.scrollIntoView({ block: "center", behavior: "instant" }));
      expect(await frame.evaluate((element) => element.scrollWidth > element.clientWidth)).toBe(true);
      expect(await edge(page, "right")).toBeGreaterThan(60);
      expect(await edge(page, "left")).toBeLessThan(8);
      await frame.evaluate((element) => (element.scrollLeft = element.scrollWidth));
      expect(await edge(page, "right")).toBeLessThan(8);
      expect(await edge(page, "left")).toBeGreaterThan(60);
    });

    test(`a ${what} that fits draws no cue`, async ({ page }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto(path);
      const frame = page.locator(".sl-markdown-content .scroll-frame").first();
      await frame.evaluate((element) => element.scrollIntoView({ block: "center", behavior: "instant" }));
      expect(await frame.evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(true);
      expect(await edge(page, "right")).toBeLessThan(8);
      expect(await edge(page, "left")).toBeLessThan(8);
    });
  }
});

const DEVTOOLS = "/docs/packages/devtools/";
const SHOWCASE = "/docs/devtools-showcase/";
const figureImages = (page: Page) => page.locator("figure.capture img");

/** Waits until `image` has chosen and decoded a file, then names it. */
const chosenFile = async (image: Locator) => {
  await image.scrollIntoViewIfNeeded();
  await expect.poll(() => image.evaluate((node: HTMLImageElement) => node.complete && node.naturalWidth > 0)).toBe(true);
  return image.evaluate((node: HTMLImageElement) => node.currentSrc.split("/").at(-1) ?? "");
};

test.describe("the devtools story on the package page (DEVX-02)", () => {
  test("DEVX-02: the story is the page's first h2 and its link comes before the server call", async ({ page }) => {
    await page.goto(DEVTOOLS);
    const content = page.locator(".sl-markdown-content");
    await expect(content.locator("h2").first()).toHaveText("Why was this denied?");
    const linkFirst = await content.evaluate((root) => {
      const link = root.querySelector('a[href="/docs/devtools-showcase/"]')!;
      const server = Array.from(root.querySelectorAll("h2")).find((h) => h.textContent?.startsWith("The server call"))!;
      return Boolean(link.compareDocumentPosition(server) & Node.DOCUMENT_POSITION_FOLLOWING);
    });
    expect(linkFirst).toBe(true);
    await expect(content.locator("figure.capture").getByRole("img", { name: /^The Why not view of one denial\./ })).toHaveCount(1);
  });

  test("DEVX-02: the frame has its final size before the image arrives", async ({ page }) => {
    let release = () => {};
    const held = new Promise<void>((resolve) => (release = resolve));
    await page.route("**/*.webp", async (route) => {
      await held;
      await route.continue();
    });
    await page.goto(DEVTOOLS, { waitUntil: "domcontentloaded" });
    const frame = page.locator(".capture-frame");
    await frame.scrollIntoViewIfNeeded();
    const before = await frame.boundingBox();
    expect(before?.height).toBeGreaterThan(400);
    release();
    await chosenFile(figureImages(page));
    expect((await frame.boundingBox())?.height).toBe(before?.height);
  });

  for (const [width, variant] of [[360, "narrow"], [1440, "wide"]] as const) {
    test(`DEVX-02: at ${width}px the ${variant} crop is chosen`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(DEVTOOLS);
      expect(await chosenFile(figureImages(page))).toContain(`-${variant}.`);
    });
  }
});

const STORY_PAGES = [SHOWCASE, DEVTOOLS];

/** Scrolls every capture into view and waits for it to decode, so what is measured after is what a reader sees. */
const settleFigures = async (page: Page) => {
  for (const image of await figureImages(page).all()) await chosenFile(image);
};

/** Each capture's chosen file, its drawn width, and the CSS width the dock drew that crop at (half the file's pixels). */
const drawnCaptures = async (page: Page) => {
  await settleFigures(page);
  return figureImages(page).evaluateAll((all) =>
    (all as Array<HTMLImageElement>).map((image) => {
      const file = image.currentSrc.split("/").at(-1) ?? "";
      const chosen = file.includes("-wide.") ? image.parentElement!.querySelector("source")! : image;
      return { file, drawn: image.getBoundingClientRect().width, cropWidth: Number(chosen.getAttribute("width")) };
    }),
  );
};

test.describe("the capture figures against the UI contract (DEVX-01)", () => {
  for (const width of [320, 360, 768, 1152, 1440]) {
    test(`DEVX-01: at ${width}px no figure is wider than its column and neither page scrolls sideways`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      for (const path of STORY_PAGES) {
        await page.goto(path);
        await settleFigures(page);
        const wider = await page
          .locator("figure.capture")
          .evaluateAll((all) => all.filter((figure) => figure.getBoundingClientRect().width > figure.parentElement!.clientWidth + 0.5).length);
        expect(wider, path).toBe(0);
        const [scroll, inner] = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
        expect(scroll, path).toBe(inner);
      }
    });
  }

  test("DEVX-01: at 320px the longest heading wraps inside its column", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 900 });
    await page.goto(SHOWCASE);
    const heading = page.getByRole("heading", { level: 2, name: "What did the server render, and what did hydration change?" });
    // The heading is an inline box, whose `clientWidth` is 0: its right edge is compared with its column's instead.
    const [lines, past] = await heading.evaluate((node) => [
      node.getBoundingClientRect().height / Number.parseFloat(getComputedStyle(node).lineHeight),
      node.getBoundingClientRect().right - node.parentElement!.getBoundingClientRect().right,
    ]);
    expect(lines).toBeGreaterThan(1.5);
    expect(past).toBeLessThanOrEqual(0.5);
  });

  for (const [width, variant] of [
    [320, "narrow"],
    [360, "narrow"],
    [640, "wide"],
    [768, "wide"],
    [800, "narrow"],
    [960, "wide"],
    [1152, "narrow"],
    [1200, "narrow"],
    [1248, "wide"],
    [1440, "wide"],
  ] as const) {
    test(`DEVX-01: at ${width}px all ten captures are the ${variant} crop, never upscaled, and legible`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(SHOWCASE);
      const captures = await drawnCaptures(page);
      expect(captures).toHaveLength(10);
      expect(captures.filter((one) => !one.file.includes(`-${variant}.`))).toEqual([]);
      expect(captures.filter((one) => one.drawn > one.cropWidth + 0.5)).toEqual([]);
      // The dock's smallest labels are 11px in the crop. At 320px one crop is allowed under 9px (UI-SPEC S2).
      const smallest = Math.min(...captures.map((one) => (one.drawn / one.cropWidth) * 11));
      console.log(`capture text at ${width}px: smallest ${smallest.toFixed(2)}px`);
      if (width >= 360) expect(smallest).toBeGreaterThanOrEqual(9);
    });
  }

  for (const width of [360, 1440]) {
    test(`DEVX-01: at ${width}px a full scroll of the showcase shifts nothing`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(SHOWCASE);
      await page.evaluate(() => document.fonts.ready);
      await page.evaluate(() => {
        const seen = { value: 0 };
        Object.assign(window, { shifted: seen });
        new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) seen.value += (entry as PerformanceEntry & { value: number }).value;
        }).observe({ type: "layout-shift", buffered: true });
      });
      // Two frames after each step, so the browser lays out and can report a shift before the next one.
      const scrollAndPaint = (top: number) =>
        page.evaluate(
          (to) => new Promise((done) => (window.scrollTo(0, to), requestAnimationFrame(() => requestAnimationFrame(done)))),
          top,
        );
      const height = await page.evaluate(() => document.body.scrollHeight);
      for (let y = 0; y < height; y += 450) await scrollAndPaint(y);
      await settleFigures(page);
      await scrollAndPaint(height);
      const shifted = await page.evaluate(() => (window as unknown as { shifted: { value: number } }).shifted.value);
      console.log(`layout shift at ${width}px: ${shifted}`);
      expect(shifted).toBe(0);
    });
  }

  test("DEVX-01: only the armed-fault capture is labelled, above its image", async ({ page }) => {
    await page.goto(SHOWCASE);
    const labelled = page.locator("figure.capture", { has: page.locator(".capture-fault") });
    await expect(labelled).toHaveCount(1);
    await expect(labelled.locator("img")).toHaveAttribute("src", /\/port-fails-narrow\./);
    await expect(labelled.locator(".capture-fault")).toHaveText("Injected fault");
    const before = await labelled.evaluate((figure) =>
      Boolean(figure.querySelector(".capture-fault")!.compareDocumentPosition(figure.querySelector("img")!) & Node.DOCUMENT_POSITION_FOLLOWING),
    );
    expect(before).toBe(true);
  });

  test("DEVX-01: the caption reaches 6.5:1 on the page", async ({ page }) => {
    await page.goto(SHOWCASE);
    const rows = await measure(page, [{ name: "caption", fg: [".capture figcaption", "color"], min: 4.5 }]);
    expectClears("capture", rows);
    expect(rows[0]?.ratio).toBeGreaterThanOrEqual(6.5);
  });

  test("DEVX-01: Getting Started lists the showcase after the example app", async ({ page }) => {
    await page.goto("/docs/");
    const started = (await sidebarGroups(page)).find((group) => group.label === "Getting Started");
    expect(started?.hrefs).toEqual(["/docs/", "/docs/walkthrough/", "/docs/devtools-showcase/"]);
  });
});

test.describe("the captures without scripts (DEVX-01)", () => {
  test.use({ javaScriptEnabled: false });

  test("DEVX-01: with JavaScript off both pages show every figure", async ({ page }) => {
    for (const [path, figures] of [[SHOWCASE, 10], [DEVTOOLS, 1]] as const) {
      await page.goto(path);
      await expect(figureImages(page)).toHaveCount(figures);
      await settleFigures(page);
      for (const image of await figureImages(page).all()) await expect(image).toBeVisible();
    }
  });
});
