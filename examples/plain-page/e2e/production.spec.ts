/**
 * The production build loads the dock on demand, and nothing of it before a 200 (ADR-QD-245, DVPRE-03).
 *
 * `vite preview` serves the built page under `style-src 'self'; script-src 'self'` and stands in for a host's
 * devtools routes: `/api/__diagnostics` answers 200 with a reading when the request carries the cookie
 * `qadi-probe=allow`, and 403 without it. The mount is Dormant at load, so every claim here starts from a page
 * that draws nothing.
 */
import { expect, test } from "@playwright/test";
import { dock, dockHost, openDock, pill } from "./dock.ts";

test.describe("the production page loads the dock through the probe (DVPRE-03, ADR-QD-245)", () => {
  test("Dormant at load, and after the cookie and the chord the dock region shows", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("#dock-mount")).toBeAttached();
    // Dormant: the mount point holds nothing, so no pill and no region exist before the probe.
    await expect(page.locator("#dock-mount > *")).toHaveCount(0);
    await expect(dockHost(page)).toHaveCount(0);
    await expect(pill(page)).toHaveCount(0);
    await expect(dock(page)).toHaveCount(0);

    await openDock(page);
  });
});
