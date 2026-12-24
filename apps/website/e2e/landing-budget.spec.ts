import { LANDING_BUDGET } from "../src/data/landing-budget.js";
import { expect, test } from "./fixtures.ts";

/**
 * LAND-03: the landing's page length stays inside the ceilings `landing-budget.js` records. The page is measured with
 * the self-hosted brand faces, the page a reader gets (SUX-03); the ceilings stay those derived from the 2026-12-06
 * stubbed record. A ceiling is never raised to make this pass: the hero code, then spacing, then copy gives way.
 */
const VIEWPORTS = [
  { name: "desktop", width: 1440, height: 900 },
  { name: "mobile", width: 390, height: 844 },
] as const;

for (const { name, width, height } of VIEWPORTS) {
  test(`LAND-03: the landing at ${width}x${height} is at most ${name} ceiling tall`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height });
    await page.goto("/", { waitUntil: "load" });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(1500);
    const scrollHeight = await page.evaluate(() => document.documentElement.scrollHeight);
    testInfo.annotations.push({ type: `scrollHeight ${name}`, description: String(scrollHeight) });
    console.log(`landing-budget ${testInfo.project.name} ${name} ${scrollHeight}`);
    expect(scrollHeight).toBeLessThanOrEqual(LANDING_BUDGET.ceilings[name]);
  });
}
