/**
 * How a keyboard journey opens the dock (from the page's start, by Tab and the toggle chord, with the judge installed) and
 * moves through it: a key pressed until focus reaches a named element, and the way back to a Log row from another tab.
 *
 * Shared by the journeys under `e2e/journeys/` (moved here from `shell.spec.ts` once a second spec needed it). In production
 * the page is Dormant until the chord's probe of the diagnostics route answers 200, so the probe's cookie is set before the
 * page loads; in development the eager mount draws the pill at load.
 *
 * Not a spec file: Playwright's `testMatch` takes only `*.spec.ts` and `*.test.ts`.
 */
import type { Page } from "@playwright/test";
import { TOGGLE_CHORD, allowProbe, focusedInDock, pill } from "../dock.ts";
import type { Who } from "../dock.ts";
import { expect, rowsFor, test } from "./Fixture.ts";
import type { Journey } from "./Journey.ts";
import { startJourney } from "./Journey.ts";
import { backlogLoaded, tabShown } from "./Waits.ts";

/** Focus is on the dock's selected tab: the state a toggle chord that opens the dock leaves (BEH-QD-1079). */
export const onSelectedTab = (page: Page): Promise<void> =>
  expect.poll(() => focusedInDock(page)).toMatchObject({ role: "tab", selected: "true" });

/**
 * Loads the page with the judge installed and Tabs from its start to a host control: the host field first, then the button
 * after it. The chord is pressed from the button, because the island leaves the chord to an editable field (`ToggleKey.ts`).
 */
export const fromTheHost = async (page: Page): Promise<Journey> => {
  const journey = await startJourney(page);
  await allowProbe(page);
  await page.goto("/");
  if (test.info().project.name === "development") await expect(pill(page)).toBeVisible();
  await page.keyboard.press("Tab");
  await expect(page.getByTestId("host-input")).toBeFocused();
  await journey.step("the host field", { root: "host" });
  await page.keyboard.press("Tab");
  await expect(page.getByTestId("mount-dock")).toBeFocused();
  await journey.step("the host button after the field", { root: "host" });
  return journey;
};

/** Opens the dock from the host with the chord and waits for the backlog, focus on the selected tab. */
export const openFromTheHost = async (page: Page, backlog: number): Promise<Journey> => {
  const journey = await fromTheHost(page);
  await page.keyboard.press(TOGGLE_CHORD);
  await tabShown(page, /^Log/);
  await backlogLoaded(page, rowsFor(backlog));
  await onSelectedTab(page);
  await journey.step("the selected tab after the chord");
  return journey;
};

/**
 * Presses `key` until the dock's focused element satisfies `reached`, judging every stop on the way, and fails past `limit`
 * presses. `what` names the target in the step's and the failure's message.
 */
export const pressUntil = async (
  page: Page,
  journey: Journey,
  key: string,
  what: string,
  reached: (who: Who | undefined) => boolean,
  limit = 30,
): Promise<void> => {
  for (let presses = 1; ; presses += 1) {
    expect(presses, `${what} is reached within ${String(limit)} presses of ${key}`).toBeLessThanOrEqual(limit);
    await page.keyboard.press(key);
    await journey.step(`${key} ${String(presses)} towards ${what}`);
    if (reached(await focusedInDock(page))) return;
  }
};

/** Whether `who` is the dock control whose name (its `aria-label`, else its text) is exactly `name`. */
export const named = (name: string) => (who: Who | undefined): boolean => (who?.label ?? "").trim() === name;

/** Whether `who` is a row of the grid. */
export const isRow = (who: Who | undefined): boolean => who?.role === "row";

/**
 * From focus inside another tab's panel back to the Log grid's tab-stop row: Shift+Tab to the selected tab, Home to the Log
 * tab (the tablist activates on focus), then Tab into the panel and on to the row.
 */
export const backToLogRow = async (page: Page, journey: Journey): Promise<void> => {
  await pressUntil(page, journey, "Shift+Tab", "the selected tab", (who) => who?.role === "tab" && who.selected === "true");
  await page.keyboard.press("Home");
  await tabShown(page, /^Log/);
  await expect.poll(async () => (await focusedInDock(page))?.label ?? "").toMatch(/^Log/);
  await journey.step("Home to the Log tab");
  await pressUntil(page, journey, "Tab", "the grid's row", isRow);
};
