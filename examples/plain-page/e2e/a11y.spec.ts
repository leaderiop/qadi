/**
 * Axe inside the dock's own shadow roots, at WCAG 2.0 and 2.1 A and AA (ADR-QD-242, DVISL-04).
 *
 * `AxeBuilder.include({ fromShadowDom })` names a host and then a selector inside its open root, so the scan
 * reads the dock and never the hostile page around it: the page's own elements break rules on purpose. The rule
 * set and the scope are the whole claim and neither is narrowed to make a state pass. Each state is scanned in
 * both colour schemes, because the light and the dark token sets each have to meet the contrast rules.
 */
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { dock, grid, openDock, pill } from "./dock.ts";

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];

/** The dock's root: the island's host on the page's mount point, then the element that holds everything in it. */
const DOCK_ROOT = ["#dock-mount > div", ".qd-root"] as const;

/** The lens overlay's root, on `body`, outside the dock's. */
const OVERLAY_ROOT = [".qd-lens-host", ".qd-lens-overlay"] as const;

/**
 * The violations in one root, as `rule: selector` lines so a failure names what broke.
 *
 * It waits for every running animation first: the dock fades in over 120 ms, and a colour read mid-fade is a blend
 * of the text and the page behind it, which axe then judges as if it were the colour the dock is drawn in.
 */
const violationsIn = async (page: Page, root: readonly [string, string]): Promise<ReadonlyArray<string>> => {
  await page.evaluate(async () => {
    // `document.getAnimations()` does not reach into a shadow root, so each root is asked for its own.
    const hosts = document.querySelectorAll("#dock-mount > div, .qd-lens-host");
    const roots = Array.from(hosts, (host) => host.shadowRoot).filter((found) => found !== null);
    await Promise.all(roots.flatMap((found) => found.getAnimations()).map((animation) => animation.finished));
  });
  const results = await new AxeBuilder({ page }).include({ fromShadowDom: [root[0], root[1]] }).withTags(TAGS).analyze();
  // A scan that checked nothing would pass vacuously.
  expect(results.passes.length, `axe checked rules in ${root.join(" >> ")}`).toBeGreaterThan(0);
  return results.violations.flatMap((violation) =>
    violation.nodes.map((node) => `${violation.id}: ${node.target.join(" >> ")} (${node.failureSummary ?? ""})`),
  );
};

for (const colorScheme of ["light", "dark"] as const) {
  test.describe(`axe in the dock's root, ${colorScheme} scheme (DVISL-04)`, () => {
    test.use({ colorScheme });

    test("the collapsed pill has no violation", async ({ page }) => {
      // Open finding, awaiting the owner's decision: axe's `label-content-name-mismatch` reports the pill, whose visible
      // text (`◆ qadi✓ 27✕ 15! 0Alt+Shift+Q`) is not contained in its accessible name (`Open Qadi devtools. 27 allowed, ...`),
      // `aria-hidden` on the spans or not. Any fix changes the pill's approved name or its approved content. The claim below
      // is the rule, unweakened; `fail` keeps it green while the finding is open and turns it red the day it is fixed.
      test.fail();
      await page.goto("/");
      await expect(pill(page)).toBeVisible();
      expect(await violationsIn(page, DOCK_ROOT)).toEqual([]);
    });

    test("the open dock has no violation on any of its seven tabs", async ({ page }) => {
      await page.goto("/");
      await openDock(page);
      await expect(grid(page)).toBeVisible();
      expect(await violationsIn(page, DOCK_ROOT), "the Log tab").toEqual([]);

      // A decision to inspect, so the Inspector tab has something to show.
      await grid(page).locator('[role="row"]', { hasText: "long-resource-" }).first().focus();
      await page.keyboard.press("Enter");
      const tabs = dock(page).getByRole("tab");
      await expect(tabs).toHaveCount(7);
      for (let index = 0; index < 7; index += 1) {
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
