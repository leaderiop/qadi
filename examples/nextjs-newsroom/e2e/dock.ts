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

/** The collapsed dock's pill: present once the dock has loaded and collapsed (a production page draws none before). */
export const pill = (page: Page): Locator => page.locator('button[data-focus="pill"]');

/** The open dock. */
export const dock = (page: Page): Locator => page.getByRole("region", { name: "Qadi devtools" });

/** The log's decisions grid, inside the open dock. */
export const grid = (page: Page): Locator => dock(page).getByRole("grid", { name: "Decisions" });

/**
 * Opens the dock with the toggle chord from the page.
 *
 * A production page is Dormant at load: the chord probes the server's diagnostics route and loads the dock
 * only on a 200, and a chord pressed before React has hydrated reaches no listener. So the chord is pressed
 * again while no dock shows; one pressed during a probe or a load is ignored by the mount, and the dock is
 * never open when it is pressed, so it never closes what it opened.
 */
export const openDock = async (page: Page): Promise<void> => {
  await expect(async () => {
    if ((await dock(page).count()) === 0) await page.keyboard.press(TOGGLE_CHORD);
    await expect(dock(page)).toBeVisible({ timeout: 1_500 });
  }).toPass({ timeout: 20_000 });
};

/**
 * How many elements in the page hold a shadow root, the dock's host among them once it has loaded.
 *
 * Next's own `next-route-announcer` holds one from hydration on, so it is not counted: it is the framework's,
 * and none of the dock's.
 */
export const shadowHostCount = (page: Page): Promise<number> =>
  page.evaluate(
    () =>
      Array.from(document.querySelectorAll("*")).filter(
        (element) => element.shadowRoot !== null && element.localName !== "next-route-announcer",
      ).length,
  );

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
