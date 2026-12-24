/**
 * What the dock's hydration block counts for one seeded question in a production build.
 *
 * `/edge/divergent` dehydrates one decision, so the dock counts one seed, one re-check and one disagreement, however
 * often React runs the provider's state initialiser for that first render (ADR-QD-256). `dev/showcase.spec.ts` holds
 * the development build, which runs it twice, to the same counts.
 */
import { expect, test } from "@playwright/test";
import { dock, openDock } from "./dock.ts";

test("a production build counts one seeded question once", async ({ baseURL, context, page }) => {
  if (baseURL === undefined) throw new Error("the project names no baseURL");
  await context.addCookies([{ name: "qadi-newsroom-user", value: "hakim", url: baseURL }]);
  await page.goto("/edge/divergent");
  await openDock(page);
  await dock(page).getByRole("tab", { name: /^Guards/ }).click();
  await expect(dock(page).getByTestId("qadi-hydration-rate")).toBeVisible();
  expect(await dock(page).getByTestId("qadi-hydration").innerText()).toMatch(/(?<!\d)1\s*seeded\s*1\s*re-checked\s*1\s*mismatched/);
});
