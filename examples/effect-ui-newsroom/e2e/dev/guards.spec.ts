/**
 * The Guards tab of the development build (DVPRE-04).
 *
 * `import.meta.env.DEV` is true only here, so this is the one build that hands `devtoolsMount` the gate registry and
 * mounts the dock eagerly: the pill shows at load with no chord, and each `Can` on the page is listed as a guard that
 * cannot be located, because an Effect UI gate is headless (it draws no marker element).
 */
import { expect, test } from "@playwright/test";
import { karimPoliticsDraft } from "../../src/domain/articles.ts";

test("the development page shows the pill at load and lists each Can as not locatable", async ({ page }) => {
  expect((await page.request.post("/session", { data: { user: "editor" } })).status()).toBe(204);
  await page.goto(`/articles/${karimPoliticsDraft.id}`);
  await expect(page.getByTestId("publish-button")).toBeVisible();

  // Eager: no chord was pressed.
  await expect(page.locator('button[data-focus="pill"]')).toBeVisible({ timeout: 20_000 });
  await page.locator('button[data-focus="pill"]').click();
  const dock = page.getByRole("region", { name: "Qadi devtools" });
  await expect(dock).toBeVisible();
  await dock.getByRole("tab", { name: "Guards" }).click();

  await expect(dock.getByText("no guard registry")).toHaveCount(0);
  const rows = dock.getByTestId("qadi-instance");
  await expect(rows.first()).toBeVisible();
  const unlocatable = dock.getByTestId("qadi-instance-unlocatable");
  await expect(unlocatable).toHaveCount(await rows.count());
  await expect(unlocatable.first()).not.toHaveText("");
});
