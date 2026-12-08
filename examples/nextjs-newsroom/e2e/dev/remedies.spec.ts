/**
 * The remedies grant on the development server (ADR-QD-246, DVEXP-01, DVEXP-02).
 *
 * The production build's route list is `decisions` and `diagnostics` (`allowInProduction`), so `/api/__remedies` is
 * mounted only by `next dev`, which is also where the dock's remedies are proven. Yasmine asks for a route she may not
 * read and is refused, and the server records the denial. Hakim, the chief editor, holds `devtools:remedies`: his dock
 * opens that denial on Why not, and `Verify remedies` ends with a verified row. Leila holds `devtools:read` only, so
 * the server answers her remedies probe 403, and the same denial shows no remedy in her dock.
 *
 * The pages are browsed at `localhost`, whatever host the project's `baseURL` names: `next dev` refuses its own client
 * resources (the HMR socket a development page hydrates behind) to an origin it does not know, and `127.0.0.1` is one
 * it does not, so a page there never hydrates and the dock, which mounts in an effect, never appears.
 */
import { expect, test } from "@playwright/test";
import type { BrowserContext, Page } from "@playwright/test";
import { dock, openDock } from "../dock.ts";

/** The project's origin with `localhost` for its host: the one origin a development page hydrates on. */
const originOf = (baseURL: string | undefined): string => {
  if (baseURL === undefined) throw new Error("the project names no baseURL");
  const url = new URL(baseURL);
  url.hostname = "localhost";
  return url.origin;
};

/**
 * Yasmine asks for the diagnostics route, which `devtools:read` guards: refused, and on record.
 *
 * Not the draft she may not read: that policy reads a relationship and a resource, which a record does not carry, so
 * the dock's replay would not reproduce it and Why not would refuse to verify a remedy (ADR-QD-246's calibration).
 * A permission check replays from the record alone.
 */
const aReaderIsRefused = async (page: Page, origin: string): Promise<void> => {
  const refused = await page.request.get(`${origin}/api/__diagnostics`, {
    headers: { cookie: "qadi-newsroom-user=yasmine" },
  });
  expect(refused.status()).toBe(403);
};

/** Opens the dock as `user` and selects Yasmine's recorded denial: the page's own denied publish is a table no remedy satisfies. */
const inspectTheDenial = async (page: Page, context: BrowserContext, origin: string, user: string) => {
  await context.addCookies([{ name: "qadi-newsroom-user", value: user, url: origin }]);
  await page.goto(`${origin}/newsroom`);
  await openDock(page);
  // The grid draws a window of the log and the hakim page's own decisions fill it, so narrow it to Yasmine's.
  await dock(page).getByLabel("Filter decisions").fill("yasmine");
  const row = dock(page).locator('[role="row"]', { hasText: "DENY" }).first();
  await expect(row).toBeVisible({ timeout: 30_000 });
  await row.click({ timeout: 10_000 });
  await expect(dock(page).getByRole("tab", { name: "Why not", selected: true })).toBeVisible();
  return dock(page).getByRole("tabpanel", { name: "Inspector" });
};

test.describe("the dock's remedies on the Next newsroom's development server", () => {
  test("the chief editor opens a recorded denial on Why not and verifies a remedy that would allow it", async ({ baseURL, context, page }) => {
    const origin = originOf(baseURL);
    await aReaderIsRefused(page, origin);
    const inspector = await inspectTheDenial(page, context, origin, "hakim");

    await expect(inspector.getByTestId("qadi-whynot-summary")).toBeVisible();
    await expect(inspector.getByTestId("qadi-whynot-remedies")).toBeVisible({ timeout: 15_000 });
    // By keyboard: `next dev`'s own overlay portal sits over the dock's corner and intercepts a pointer press.
    await inspector.getByRole("button", { name: "Verify remedies" }).focus();
    await page.keyboard.press("Enter");
    await expect(inspector.getByText("✓ verified: this would allow").first()).toBeVisible({ timeout: 30_000 });
  });

  test("the legal reviewer is refused the remedies probe and sees why the decision was denied, with no remedy", async ({ baseURL, context, page }) => {
    const origin = originOf(baseURL);
    expect((await page.request.get(`${origin}/api/__remedies`, { headers: { cookie: "qadi-newsroom-user=leila" } })).status()).toBe(403);
    await aReaderIsRefused(page, origin);
    const inspector = await inspectTheDenial(page, context, origin, "leila");

    await expect(inspector.getByTestId("qadi-whynot-summary")).toBeVisible();
    await page.waitForTimeout(500);
    await expect(inspector.getByTestId("qadi-whynot-remedies")).toHaveCount(0);
    await expect(dock(page).getByText("Verify remedies")).toHaveCount(0);
  });
});
