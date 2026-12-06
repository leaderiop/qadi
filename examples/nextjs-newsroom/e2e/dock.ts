/**
 * Locators and gestures for the dock island, shared by the specs.
 *
 * The dock draws inside an open shadow root, and Playwright's CSS and role engines pierce open
 * shadow roots, so nothing here needs a custom engine. A spec reads the dock by role, by the
 * grid's own attributes, and by the few class names the island's stylesheet owns; the host's own
 * markup (`data-testid`) is untouched and stays in the page's light DOM.
 *
 * Not a spec file: Playwright's `testMatch` takes only `*.spec.ts` and `*.test.ts`.
 */
import { expect } from "@playwright/test";
import type { Locator, Page } from "@playwright/test";

/** The default toggle chord, pressed by code, which Alt+Shift+Q on macOS does not change. */
export const TOGGLE_CHORD = "Alt+Shift+KeyQ";

/** The collapsed dock's pill: present once the island has mounted, whether or not the dock is open. */
export const pill = (page: Page): Locator => page.locator('button[data-focus="pill"]');

/** The open dock. */
export const dock = (page: Page): Locator => page.getByRole("region", { name: "Qadi devtools" });

/** The log's decisions grid, inside the open dock. */
export const grid = (page: Page): Locator => dock(page).getByRole("grid", { name: "Decisions" });

/** Waits for the island to mount, then opens the dock with the toggle chord from the page. */
export const openDock = async (page: Page): Promise<void> => {
  await expect(pill(page)).toBeVisible();
  await page.keyboard.press(TOGGLE_CHORD);
  await expect(dock(page)).toBeVisible();
};

/** The log rows rendered now whose environment badge reads `environment`; the grid renders a window, not every row. */
export const renderedRowsFrom = (page: Page, environment: string): Promise<number> =>
  dock(page)
    .locator('[role="rowgroup"] [role="row"] .qd-col-env .qd-tag', {
      hasText: new RegExp(`^${environment}$`),
    })
    .count();

/** How many decisions the filtered log holds, rendered or not: the grid's `aria-rowcount` less its header row. */
export const filteredRowCount = async (page: Page): Promise<number> => {
  const declared = await grid(page).getAttribute("aria-rowcount");
  return declared === null ? 0 : Number(declared) - 1;
};
