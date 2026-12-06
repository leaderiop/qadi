import { packages } from "../src/data/landing-content.js";
import { readFacts, workspaceRoot } from "../../../scripts/lib/website-facts.mjs";
import { expect, test } from "./fixtures.ts";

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

test("LAND-03: /packages/ marks 'not yet on npm' exactly on the packages the facts report unreleased", async ({ page }) => {
  await page.goto("/packages/", { waitUntil: "load" });
  for (const pkg of packages) {
    const card = page.locator("main li").filter({ has: page.getByRole("heading", { name: pkg.name }) });
    await expect(card.getByText("not yet on npm"), pkg.name).toHaveCount(released.get(pkg.name) === true ? 0 : 1);
  }
});

test("LAND-03: /packages/ runs no animation", async ({ page }) => {
  await page.goto("/packages/", { waitUntil: "load" });
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
});
