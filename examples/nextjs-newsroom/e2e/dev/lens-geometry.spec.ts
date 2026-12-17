/**
 * The lens geometry claim, in an engine that has layout, on the development server.
 *
 * A production build renders no guard marker (`instrument` is off, ADR-QD-245), so
 * `../lens.spec.ts` can no longer prove that a `Range` over a `display: contents` marker has a
 * box. `next dev` instruments its guards, so this spec carries that claim: the marker generates no
 * box of its own, and a `Range` over its contents, the measurement `@qadi/devtools` makes, does.
 */
import { expect, test } from "@playwright/test";

test("with instrument on, a guard's display: contents marker is located through a Range and has a non-empty box", async ({
  baseURL,
  context,
  page,
}) => {
  if (baseURL === undefined) throw new Error("the project names no baseURL");
  await context.addCookies([{ name: "qadi-newsroom-user", value: "hakim", url: baseURL }]);
  await page.goto("/newsroom");
  await expect(page.getByTestId("body-the-harbour-contract")).toBeVisible();

  const marker = page.locator("[data-qadi-gate]").first();
  await expect(marker).toHaveCount(1);
  expect(await marker.evaluate((node) => getComputedStyle(node).display)).toBe("contents");

  // A `display: contents` element is not a box, so it cannot be measured directly.
  const own = await marker.evaluate((node) => {
    const rect = node.getBoundingClientRect();
    return { width: rect.width, height: rect.height };
  });
  expect(own).toEqual({ width: 0, height: 0 });

  // `boxOf`, run for real: a `Range` over the marker's contents measures through it.
  const measured = await marker.evaluate((node) => {
    const range = document.createRange();
    range.selectNodeContents(node);
    const rect = range.getBoundingClientRect();
    return { width: rect.width, height: rect.height };
  });
  expect(measured.width).toBeGreaterThan(0);
  expect(measured.height).toBeGreaterThan(0);
});
