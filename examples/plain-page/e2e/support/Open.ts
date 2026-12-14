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
import type { JSHandle, Locator, Page } from "@playwright/test";
import { TOGGLE_CHORD, allowProbe, dockHost, focusedInDock, pill } from "../dock.ts";
import type { Who } from "../dock.ts";
import { expect, rowsFor, test } from "./Fixture.ts";
import type { Journey } from "./Journey.ts";
import { startJourney } from "./Journey.ts";
import { backlogLoaded, tabShown } from "./Waits.ts";

/** Focus is on the dock's selected tab: the state a toggle chord that opens the dock leaves (BEH-QD-1079). */
export const onSelectedTab = (page: Page): Promise<void> =>
  expect.poll(() => focusedInDock(page)).toMatchObject({ role: "tab", selected: "true" });

/**
 * Loads the page at `path` (its root unless a journey needs one of `main.ts`' query parameters) with the judge installed and Tabs
 * from its start to a host control: the host field first, then the button after it. The chord is pressed from the button, because
 * the island leaves the chord to an editable field (`ToggleKey.ts`).
 */
export const fromTheHost = async (page: Page, path = "/"): Promise<Journey> => {
  const journey = await startJourney(page);
  await allowProbe(page);
  await page.goto(path);
  if (test.info().project.name === "development") await expect(pill(page)).toBeVisible();
  await page.keyboard.press("Tab");
  await expect(page.getByTestId("host-input")).toBeFocused();
  await journey.step("the host field", { root: "host" });
  await page.keyboard.press("Tab");
  await expect(page.getByTestId("mount-dock")).toBeFocused();
  await journey.step("the host button after the field", { root: "host" });
  return journey;
};

/** Opens the dock from the host (the page at `path`) with the chord and waits for the backlog, focus on the selected tab. */
export const openFromTheHost = async (page: Page, backlog: number, path = "/"): Promise<Journey> => {
  const journey = await fromTheHost(page, path);
  await page.keyboard.press(TOGGLE_CHORD);
  await tabShown(page, /^Log/);
  await backlogLoaded(page, rowsFor(backlog));
  await onSelectedTab(page);
  await journey.step("the selected tab after the chord");
  return journey;
};

/**
 * A stop a journey presses past without judging it, because the island fails its contract there today: `when` names the
 * stop, and `ledger` the open row of `128-ui-ledger.md` that records the failure and that the fix wave closes by adding the
 * step back. Focus must still be in the dock at such a stop.
 */
export interface LeftOut {
  readonly when: (who: Who | undefined) => boolean;
  readonly ledger: string;
}

/**
 * Presses `key` until the dock's focused element satisfies `reached`, judging every stop on the way (but a stop `leftOut`
 * names), and fails past `limit` presses. `what` names the target in the step's and the failure's message.
 */
export const pressUntil = async (
  page: Page,
  journey: Journey,
  key: string,
  what: string,
  reached: (who: Who | undefined) => boolean | Promise<boolean>,
  options?: { readonly limit?: number; readonly leftOut?: LeftOut },
): Promise<void> => {
  const limit = options?.limit ?? 30;
  for (let presses = 1; ; presses += 1) {
    expect(presses, `${what} is reached within ${String(limit)} presses of ${key}`).toBeLessThanOrEqual(limit);
    await page.keyboard.press(key);
    const who = await focusedInDock(page);
    const where = `${key} ${String(presses)} towards ${what}`;
    if (options?.leftOut?.when(who) === true) expect(who, `${where}: focus is in the dock (${options.leftOut.ledger})`).toBeDefined();
    else await journey.step(where);
    if (await reached(who)) return;
  }
};

/** Whether `who` is the dock control whose name (its `aria-label`, else its text) is exactly `name`. */
export const named = (name: string) => (who: Who | undefined): boolean => (who?.label ?? "").trim() === name;

/** Whether `target` is the focused element of its shadow root (moved here from the Simulator and Pins journeys). */
export const isFocused = (target: Locator): Promise<boolean> =>
  target.evaluate((node) => {
    const root = node.getRootNode();
    return root instanceof ShadowRoot && root.activeElement === node;
  });

/** Whether `who` is a row of the grid. */
export const isRow = (who: Who | undefined): boolean => who?.role === "row";

/** Whether the dock's focused element is a tab of the dock's own sections (not a tab of a panel's own tablist). */
export const onSectionTab = (page: Page): Promise<boolean> =>
  dockHost(page).evaluate(
    (host) => host.shadowRoot?.activeElement?.closest('[role="tablist"]')?.getAttribute("aria-label") === "Qadi devtools sections",
  );

/** From the dock's selected section tab to the tab whose name starts with `name`, by ArrowRight or ArrowLeft. */
export const toSection = async (page: Page, journey: Journey, key: "ArrowRight" | "ArrowLeft", name: string): Promise<void> => {
  await pressUntil(page, journey, key, `the ${name} tab`, async (who) => (await onSectionTab(page)) && (who?.label ?? "").startsWith(name));
  await tabShown(page, new RegExp(`^${name}`));
};

/** Shift+Tab from inside a tab's panel to the dock's selected section tab. */
export const backToSectionTab = (page: Page, journey: Journey): Promise<void> =>
  pressUntil(page, journey, "Shift+Tab", "the selected section tab", () => onSectionTab(page));

/** The `aria-rowindex` of the row focused in the dock, or `NaN` when focus is not on a row. */
export const focusedRow = async (page: Page): Promise<number> => {
  const who = await focusedInDock(page);
  return who?.role === "row" ? Number(who.rowindex) : Number.NaN;
};

/**
 * Moves the grid's roving row to `target` by PageDown and ArrowDown (or their Up twins), never past it: a page key only while
 * the gap is at least the last page's size. Every press is judged by `judge` (the journey's `step` unless a spec adds to it),
 * and the target is reached within `limit` presses (60 unless a spec crosses a whole log).
 */
export const moveToRow = async (
  page: Page,
  journey: Journey,
  target: number,
  judge: (where: string) => Promise<void> = (where) => journey.step(where),
  limit = 60,
): Promise<void> => {
  let pageStep = 2;
  for (let presses = 1; ; presses += 1) {
    expect(presses, `row ${String(target)} is reached within ${String(limit)} presses`).toBeLessThanOrEqual(limit);
    const at = await focusedRow(page);
    if (at === target) return;
    const gap = target - at;
    const paging = Math.abs(gap) >= pageStep;
    const key = paging ? (gap > 0 ? "PageDown" : "PageUp") : gap > 0 ? "ArrowDown" : "ArrowUp";
    await page.keyboard.press(key);
    await expect.poll(() => focusedRow(page), { message: `${key} moves the roving row from ${String(at)}` }).not.toBe(at);
    if (paging) pageStep = Math.abs((await focusedRow(page)) - at);
    await judge(`${key} towards row ${String(target)}`);
  }
};

/**
 * From focus inside another tab's panel back to the Log grid's tab-stop row: Shift+Tab to the selected section tab, Home to
 * the Log tab (the tablist activates on focus), then Tab into the panel and on to the row.
 */
export const backToLogRow = async (page: Page, journey: Journey): Promise<void> => {
  await backToSectionTab(page, journey);
  await page.keyboard.press("Home");
  await tabShown(page, /^Log/);
  await expect.poll(async () => (await focusedInDock(page))?.label ?? "").toMatch(/^Log/);
  await journey.step("Home to the Log tab");
  await pressUntil(page, journey, "Tab", "the grid's row", isRow);
};

/** The dock's own tabpanel (the one `data-focus="panel"` marks), and its tabbable elements in DOM order, itself first. */
export const tabStops = (page: Page): Promise<JSHandle<ReadonlyArray<HTMLElement>>> =>
  dockHost(page).evaluateHandle((host) => {
    const panel = host.shadowRoot?.querySelector<HTMLElement>('[role="tabpanel"][data-focus="panel"]');
    if (panel === null || panel === undefined) return [];
    const candidates = [panel, ...panel.querySelectorAll<HTMLElement>("a[href], button, input, select, textarea, [tabindex]")];
    return candidates.filter(
      (element) =>
        element.tabIndex >= 0 &&
        element.getAttribute("tabindex") !== "-1" &&
        !element.matches(":disabled") &&
        element.getClientRects().length > 0 &&
        getComputedStyle(element).visibility !== "hidden",
    );
  });

/** Whether the dock's focused element is stop `index` of `stops`. */
export const onStop = (stops: JSHandle<ReadonlyArray<HTMLElement>>, index: number): Promise<boolean> =>
  stops.evaluate((all, at) => {
    const element = all[at];
    const root = element?.getRootNode();
    return root instanceof ShadowRoot && root.activeElement === element;
  }, index);

/** What a stop is called in a step: its accessible name, else its text, else its role. */
export const stopName = (stops: JSHandle<ReadonlyArray<HTMLElement>>, index: number): Promise<string> =>
  stops.evaluate((all, at) => {
    const element = all[at];
    return (element?.getAttribute("aria-label") ?? element?.textContent ?? element?.getAttribute("role") ?? "").trim().slice(0, 40);
  }, index);

/**
 * From the tab whose name starts with `tab` (focus on it), for a tab enumerated rather than listed (moved here from
 * `roles-services.spec.ts` once the Guards journey needed it), Tabs to the tabpanel and then through every collected stop, one Tab
 * each, then once more to the separator. Answers the stops for the spec to press.
 */
export const walkStops = async (page: Page, journey: Journey, tab: string): Promise<JSHandle<ReadonlyArray<HTMLElement>>> => {
  const stops = await tabStops(page);
  const count = await stops.evaluate((all) => all.length);
  expect(count, `the ${tab} tabpanel has at least one stop, itself`).toBeGreaterThanOrEqual(1);
  expect(await stops.evaluate((all) => all[0]?.getAttribute("role")), "the first stop is the tabpanel").toBe("tabpanel");
  // The toolbar's controls lie between the tab and its panel.
  await pressUntil(page, journey, "Tab", `the ${tab} tabpanel`, () => onStop(stops, 0));
  for (let index = 1; index < count; index += 1) {
    await page.keyboard.press("Tab");
    expect(await onStop(stops, index), `Tab reaches stop ${String(index + 1)} of ${String(count)} in DOM order`).toBe(true);
    await journey.step(`Tab to ${await stopName(stops, index)}`);
  }
  await page.keyboard.press("Tab");
  await expect.poll(async () => (await focusedInDock(page))?.role, { message: `the Tab after the ${tab} panel's last stop` }).toBe("separator");
  await journey.step("Tab past the panel's last stop to the separator");
  return stops;
};
