/**
 * What the dock's hydration block counts for one seeded question in a production build.
 *
 * `/edge/divergent` dehydrates one decision, which this client answers once, so the dock counts one re-check and one
 * disagreement. The seed is counted at every run of the provider's state initialiser, and React runs it again when it
 * starts a first render over, as it does on a slow machine, so the seed count is one or more. `next dev` counts at least
 * two (`dev/showcase.spec.ts`), which is why the showcase quotes no count.
 */
import { expect, test } from "@playwright/test";
import { dock, openDock } from "./dock.ts";

test("a production build counts one seeded question at least once, and its re-check and its mismatch exactly once", async ({ baseURL, context, page }) => {
  if (baseURL === undefined) throw new Error("the project names no baseURL");
  await context.addCookies([{ name: "qadi-newsroom-user", value: "hakim", url: baseURL }]);
  await page.goto("/edge/divergent");
  await openDock(page);
  await dock(page).getByRole("tab", { name: /^Guards/ }).click();
  await expect(dock(page).getByTestId("qadi-hydration-rate")).toBeVisible();
  expect(await dock(page).getByTestId("qadi-hydration").innerText()).toMatch(/(?<!\d)[1-9]\d*\s*seeded\s*1\s*re-checked\s*1\s*mismatched/);
});
