import {
  features,
  modelCount,
  modelGlossary,
  modelsExcluded,
  modelsShipped,
  modelsWiring,
  packages,
  slugOf,
} from "../src/data/landing-content.js";
import { readFacts, workspaceRoot } from "../../../scripts/lib/website-facts.mjs";
import { expect, test, withoutHitArea44 } from "./fixtures.ts";

const facts = readFacts(workspaceRoot(process.cwd()));
const released = new Map(facts.packages.map((p) => [p.name, p.released]));

test("LAND-03: /packages/ lists every package in declared order, each linking its docs page", async ({ page }) => {
  await page.goto("/packages/", { waitUntil: "load" });
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  const names = page.locator("main h2");
  await expect(names).toHaveText(packages.map((p) => p.name));
  for (const [i, pkg] of packages.entries()) {
    await expect(names.nth(i).getByRole("link")).toHaveAttribute("href", pkg.href);
  }
});

test("UI 134: each package name on /packages/ has a 44px hit area", async ({ page }) => {
  await page.goto("/packages/", { waitUntil: "load" });
  expect(await withoutHitArea44(page.locator("main h2 a"))).toStrictEqual([]);
});

test("LAND-03: /packages/ marks 'not yet on npm' exactly on the packages the facts report unreleased", async ({ page }) => {
  await page.goto("/packages/", { waitUntil: "load" });
  for (const pkg of packages) {
    const card = page.locator("main li").filter({ has: page.getByRole("heading", { name: pkg.name, exact: true }) });
    await expect(card.getByText("not yet on npm"), pkg.name).toHaveCount(released.get(pkg.name) === true ? 0 : 1);
  }
});

test("LAND-03: /packages/ runs no animation", async ({ page }) => {
  await page.goto("/packages/", { waitUntil: "load" });
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
});

test("LAND-03: the /packages/ lede counts come from the facts", async ({ page }) => {
  await page.goto("/packages/", { waitUntil: "load" });
  // The page lists them in the cards' declared order, not the facts' directory order.
  const unreleased = packages.filter((p) => released.get(p.name) !== true).map((p) => p.name);
  const releasedCount = facts.packages.length - unreleased.length;
  const verb = unreleased.length === 1 ? "is" : "are";
  const tail = unreleased.length > 0 ? `; ${unreleased.join(", ")} ${verb} not yet` : "";
  await expect(page.locator("main .lede")).toHaveText(
    `${facts.packages.length} packages at ${facts.version}. ${releasedCount} are on npm${tail}. The libraries peer on effect@${facts.effectPeer}, unless a card names another range.`,
  );
});

test("LAND-03: an install line appears exactly on released packages, a peer line exactly on the exceptions", async ({
  page,
}) => {
  await page.goto("/packages/", { waitUntil: "load" });
  // A bin-only application (the CLI) has no peers.
  const exceptions = new Map(
    facts.packages.filter((p) => !p.binOnly && p.effectPeer !== facts.effectPeer).map((p) => [p.name, p]),
  );
  for (const pkg of packages) {
    const card = page.locator("main li").filter({ has: page.getByRole("heading", { name: pkg.name, exact: true }) });
    const install = card.locator(".install");
    if (released.get(pkg.name) === true) {
      await expect(install, pkg.name).toHaveText(`pnpm add ${pkg.name}`);
    } else {
      await expect(install, pkg.name).toHaveCount(0);
    }
    const peer = exceptions.get(pkg.name);
    if (peer === undefined) {
      await expect(card.locator(".peer"), pkg.name).toHaveCount(0);
    } else {
      await expect(card.locator(".peer"), pkg.name).toHaveText(`peers on effect@${peer.effectPeer}`);
    }
  }
});

const CHECK_GLYPHS = /[✅☑✓✔\u{1F5F8}\u{1F5F9}]/u;

test("LAND-03: /features/ lists every feature in data order, each card anchored by the slug of its title", async ({ page }) => {
  await page.goto("/features/", { waitUntil: "load" });
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  const cards = page.locator("main .card.feature");
  await expect(cards).toHaveCount(features.length);
  await expect(cards.locator("h2")).toHaveText(features.map((f) => f.title));
  expect(await cards.evaluateAll((els) => els.map((el) => el.id))).toEqual(features.map((f) => slugOf(f.title)));
  for (const [i, feature] of features.entries()) {
    await expect(cards.nth(i).locator(".demo"), feature.title).toHaveText(feature.demo);
    await expect(cards.nth(i).locator(".chip"), feature.title).toHaveText(feature.api);
  }
});

test("LAND-03: the /features/ lede counts from the data and the page holds no check glyph, no repeated id and no animation", async ({
  page,
}) => {
  await page.goto("/features/", { waitUntil: "load" });
  await expect(page.locator("main .lede")).toHaveText(`${features.length} features, each implemented, wired and tested.`);
  expect(CHECK_GLYPHS.test(await page.locator("body").innerText())).toBe(false);
  const ids = await page.locator("[id]").evaluateAll((els) => els.map((el) => el.id));
  expect(new Set(ids).size).toBe(ids.length);
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
});

test("LAND-03: /features/ leads with the three principles", async ({ page }) => {
  await page.goto("/features/", { waitUntil: "load" });
  await expect(page.locator("main .principles .principle-title")).toHaveText([
    "failure ≠ denial",
    "defaults fail closed",
    "determinism is a feature",
  ]);
});

const bare = (label: string) => label.replace(/\*$/, "");
const groups = [
  { name: "shipped", labels: modelsShipped },
  { name: "wiring recipe", labels: modelsWiring },
  { name: "excluded by design", labels: modelsExcluded },
];

test("LAND-03: /models/ lists three groups whose counts are the arrays' lengths, every model once under its slug", async ({
  page,
}) => {
  await page.goto("/models/", { waitUntil: "load" });
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  await expect(page.locator("main .lede")).toHaveText(
    `${modelCount} models: adopted, wired with your own resolver, or explicitly declined.`,
  );
  await expect(page.locator("main .group-title")).toHaveText(groups.map((g) => `${g.name} (${g.labels.length})`));
  const sections = page.locator("main .model-group");
  for (const [i, group] of groups.entries()) {
    const terms = sections.nth(i).locator("dt");
    await expect(terms, group.name).toHaveText(group.labels);
    expect(await terms.evaluateAll((els) => els.map((el) => el.id)), group.name).toEqual(
      group.labels.map((l) => slugOf(bare(l))),
    );
    await expect(sections.nth(i).locator("dd"), group.name).toHaveText(group.labels.map((l) => modelGlossary[bare(l)] ?? ""));
  }
});

test("LAND-03: /models/ holds the static role DAG under an id no model uses, with its roles sample", async ({ page }) => {
  await page.goto("/models/", { waitUntil: "load" });
  const slugs = [...modelsShipped, ...modelsWiring, ...modelsExcluded].map((l) => slugOf(bare(l)));
  expect(slugs).not.toContain("role-dag-diagram");
  await expect(page.locator("#role-dag-diagram")).toHaveCount(1);
  await expect(page.locator("#rbac-role-dag")).toHaveCount(1);
  await expect(page.locator("#role-dag-diagram .dag-svg-wrap")).toHaveAttribute("tabindex", "0");
  await expect(page.locator("#role-dag-diagram .roles-code")).toHaveAttribute("aria-label", "Role definitions");
  await expect(page.locator("#role-dag-diagram .roles-code")).toContainText('const admin    = role({ name: "admin"');
  await expect(page.getByRole("link", { name: "Models reference" })).toHaveAttribute("href", "/docs/reference/models/");
  expect(await page.locator("animateMotion").count()).toBe(0);
});

test("LAND-03: /models/ holds no check glyph, no repeated id and no running animation", async ({ page }) => {
  await page.goto("/models/", { waitUntil: "load" });
  expect(CHECK_GLYPHS.test(await page.locator("body").innerText())).toBe(false);
  const ids = await page.locator("[id]").evaluateAll((els) => els.map((el) => el.id));
  expect(new Set(ids).size).toBe(ids.length);
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
});

test.describe("at 320px", () => {
  test.use({ viewport: { width: 320, height: 700 } });

  test("LAND-03: /features/ does not scroll sideways", async ({ page }) => {
    await page.goto("/features/", { waitUntil: "load" });
    const { scrollWidth, innerWidth } = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));
    expect(innerWidth).toBe(320);
    expect(scrollWidth).toBeLessThanOrEqual(innerWidth);
  });

  test("LAND-03: /models/ does not scroll sideways and the DAG scrolls inside its own region", async ({ page }) => {
    await page.goto("/models/", { waitUntil: "load" });
    const { scrollWidth, innerWidth } = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));
    expect(innerWidth).toBe(320);
    expect(scrollWidth).toBeLessThanOrEqual(innerWidth);
    const region = await page
      .locator(".dag-svg-wrap")
      .evaluate((el) => ({ client: el.clientWidth, scroll: el.scrollWidth, overflowX: getComputedStyle(el).overflowX }));
    expect(region.overflowX).toBe("auto");
    expect(region.scroll).toBeGreaterThan(region.client);
  });

  test("LAND-03: /packages/ does not scroll sideways and no card is wider than the viewport", async ({ page }) => {
    await page.goto("/packages/", { waitUntil: "load" });
    const { scrollWidth, innerWidth } = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));
    expect(innerWidth).toBe(320);
    expect(scrollWidth).toBeLessThanOrEqual(innerWidth);
    const widths = await page
      .locator("main .card")
      .evaluateAll((cards) => cards.map((c) => c.getBoundingClientRect().width));
    expect(widths).toHaveLength(packages.length);
    for (const width of widths) expect(width).toBeLessThanOrEqual(320);
  });
});
