/**
 * Axe inside the dock's own shadow roots, at WCAG 2.0, 2.1 and 2.2 A and AA (ADR-QD-242, DVISL-04).
 *
 * The scan, its roots, its rule set and the `incomplete` results it accepts are `support/Axe.ts`'s, which every journey
 * calls too: it reads the island and never the hostile page around it, and neither the rule set nor the scope is narrowed
 * to make a state pass. Each state here is scanned in both colour schemes, because the light and the dark token sets each
 * have to meet the contrast rules.
 */
import { expect, test } from "@playwright/test";
import { dock, grid, openDock, showPill } from "./dock.ts";
import { DOCK_ROOT, OVERLAY_ROOT, violationsIn } from "./support/Axe.ts";

for (const colorScheme of ["light", "dark"] as const) {
  test.describe(`axe in the dock's root, ${colorScheme} scheme (DVISL-04)`, () => {
    test.use({ colorScheme });

    test("the collapsed pill has no violation", async ({ page }) => {
      await page.goto("/");
      await showPill(page);
      expect(await violationsIn(page, DOCK_ROOT)).toEqual([]);
    });

    test("the open dock has no violation on any of its eleven tabs", async ({ page }) => {
      await page.goto("/");
      await openDock(page);
      await expect(grid(page)).toBeVisible();
      expect(await violationsIn(page, DOCK_ROOT), "the Log tab").toEqual([]);

      // A decision to inspect, so the Inspector tab has something to show.
      await grid(page).locator('[role="row"]', { hasText: "long-resource-" }).first().focus();
      await page.keyboard.press("Enter");
      const tabs = dock(page).getByRole("tablist", { name: "Qadi devtools sections" }).getByRole("tab");
      await expect(tabs).toHaveCount(11);
      for (let index = 0; index < 11; index += 1) {
        const tab = tabs.nth(index);
        await tab.click();
        await expect(tab).toHaveAttribute("aria-selected", "true");
        expect(await violationsIn(page, DOCK_ROOT), `the ${(await tab.textContent()) ?? "?"} tab`).toEqual([]);
      }
    });

    test("the lens popover, in the overlay's root, has no violation", async ({ page }) => {
      await page.goto("/");
      await openDock(page);
      await dock(page).getByRole("button", { name: "Lens" }).click();
      const marker = page.getByTestId("widget-marker");
      await expect(marker).toBeVisible();
      await marker.click();
      const popover = page.locator('.qd-lens-host .qd-lens-popover[role="dialog"]');
      await expect(popover).toBeVisible();
      expect(await violationsIn(page, OVERLAY_ROOT)).toEqual([]);
      expect(await violationsIn(page, DOCK_ROOT)).toEqual([]);
    });
  });
}

test.describe("what a screen reader is told about a paired row (DVISL-04)", () => {
  test("a paired row says how to reach its partner in its accessible text", async ({ page }) => {
    await page.goto("/");
    await openDock(page);
    const paired = grid(page).locator('[role="row"]', { hasText: "differs" });
    await expect(paired).toHaveCount(2);
    const snapshot = await paired.first().ariaSnapshot();
    expect(snapshot).toContain("Press p to move to the other row of this pair.");
  });
});
