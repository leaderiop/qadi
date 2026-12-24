import { expect, test } from "./fixtures.ts";

/** The devtools are shown on the landing and on `/features/`: a capture, what the dock answers and the way to the showcase. */
for (const [path, selector, alt] of [
  ["/", "#devtools", /^The Why not view of another denial\./],
  ["/features/", "section.devtools", /^The Why not view of one denial\./],
] as const) {
  for (const width of [390, 768, 1152, 1440]) {
    test(`${path} shows the devtools capture whole at ${width}px, with a link to the showcase`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(path, { waitUntil: "load" });
      const block = page.locator(selector);
      const image = block.getByRole("img", { name: alt });
      await image.scrollIntoViewIfNeeded();
      await expect(image).toBeVisible();
      await expect.poll(() => image.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);
      // The captures hold 11px labels: drawn at 9px or more, they stay readable.
      const scale = await image.evaluate((img: HTMLImageElement) => img.clientWidth / (img.naturalWidth / 2));
      expect(scale * 11).toBeGreaterThanOrEqual(9);
      await expect(block.getByRole("link", { name: /devtools showcase/ })).toHaveAttribute("href", "/docs/devtools-showcase/");
      expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
    });
  }
}
