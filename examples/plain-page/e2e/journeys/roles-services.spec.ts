/**
 * J-ROLES and J-SERVICES: the Roles and Services tabs by keyboard on 5,042 rows, in both builds (DVVER-01; UI-SPEC J-ROLES,
 * J-SERVICES).
 *
 * Both are enumerated rather than listed, because what they draw comes from the page: the journey collects the tabpanel's
 * tabbable elements in DOM order through the dock's root (`tabindex` not `-1`, not disabled, drawn), the tabpanel itself first,
 * and Tabs through them, requiring at each press that focus is on exactly the next one. The next Tab after the last leaves the
 * panel for the dock's separator, so no stop is skipped and none is extra. A list that collected nothing would pass vacuously,
 * so each holds at least the tabpanel.
 *
 * The page's catalogue declares two roles, `editor` and `reader`, so the Roles tab draws a chip for each: Enter on the second
 * shows that role and keeps focus on its chip, and Space on the first shows it again. The Services tab draws no control (its
 * `Wired services` region holds cards only, and the page, which hands no layer, gets the sentence that says so in its place),
 * so its tabpanel is the one stop.
 *
 * Every key goes through `page.keyboard` and is followed by the judge's `step` (`support/Journey.ts`); `finish` closes it.
 */
import type { JSHandle, Page } from "@playwright/test";
import { dock, dockHost, focusedInDock } from "../dock.ts";
import { expect, test } from "../support/Fixture.ts";
import type { Journey } from "../support/Journey.ts";
import { openFromTheHost, pressUntil, toSection } from "../support/Open.ts";

/** The dock's own tabpanel (the one `data-focus="panel"` marks), and its tabbable elements in DOM order, itself first. */
const tabStops = (page: Page): Promise<JSHandle<ReadonlyArray<HTMLElement>>> =>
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
const onStop = (stops: JSHandle<ReadonlyArray<HTMLElement>>, index: number): Promise<boolean> =>
  stops.evaluate((all, at) => {
    const element = all[at];
    const root = element?.getRootNode();
    return root instanceof ShadowRoot && root.activeElement === element;
  }, index);

/** What a stop is called in a step: its accessible name, else its text, else its role. */
const stopName = (stops: JSHandle<ReadonlyArray<HTMLElement>>, index: number): Promise<string> =>
  stops.evaluate((all, at) => {
    const element = all[at];
    return (element?.getAttribute("aria-label") ?? element?.textContent ?? element?.getAttribute("role") ?? "").trim().slice(0, 40);
  }, index);

/**
 * From the tab whose name starts with `tab` (focus on it), Tabs to the tabpanel and then through every collected stop, one Tab
 * each, then once more to the separator. Answers the stops for the spec to press.
 */
const walkStops = async (page: Page, journey: Journey, tab: string): Promise<JSHandle<ReadonlyArray<HTMLElement>>> => {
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

test.describe("J-ROLES and J-SERVICES: the enumerated tabs by keyboard (DVVER-01)", () => {
  test("J-ROLES: every stop of the Roles tabpanel once in DOM order; Enter and Space on a role chip show that role and keep focus", async ({
    page,
    backlog,
  }) => {
    const journey = await openFromTheHost(page, backlog);
    await toSection(page, journey, "ArrowRight", "Roles");

    const chips = dock(page).getByTestId("qadi-role-chip");
    await expect(chips).toHaveText(["editor", "reader"]);
    const stops = await walkStops(page, journey, "Roles");
    // With more than one role the stops are the tabpanel and one chip per role, in the catalogue's order.
    expect(await stops.evaluate((all) => all.slice(1).map((element) => element.dataset["testid"])), "the stops after the tabpanel").toEqual([
      "qadi-role-chip",
      "qadi-role-chip",
    ]);

    // Back to the second chip, then Enter shows the reader role and keeps focus on its chip; Space on the first shows the editor.
    const shown = dock(page).getByTestId("qadi-role-counts").locator("strong");
    await expect(shown).toHaveText("editor");
    await page.keyboard.press("Shift+Tab");
    expect(await onStop(stops, 2), "Shift+Tab from the separator is on the last chip").toBe(true);
    await journey.step("Shift+Tab to the reader chip");
    // The chosen chip is read from its class: a chip carries no `aria-pressed` today (ledger L-107, closed by the fix wave, which
    // asserts it here).
    await page.keyboard.press("Enter");
    await expect(shown).toHaveText("reader");
    expect(await onStop(stops, 2), "Enter keeps focus on the reader chip").toBe(true);
    await expect(chips.nth(1)).toHaveClass(/qd-button--on/);
    await expect(chips.nth(0)).not.toHaveClass(/qd-button--on/);
    await journey.step("Enter on the reader chip");
    await page.keyboard.press("Shift+Tab");
    expect(await onStop(stops, 1), "Shift+Tab is on the editor chip").toBe(true);
    await journey.step("Shift+Tab to the editor chip");
    await page.keyboard.press("Space");
    await expect(shown).toHaveText("editor");
    expect(await onStop(stops, 1), "Space keeps focus on the editor chip").toBe(true);
    await expect(chips.nth(0)).toHaveClass(/qd-button--on/);
    await journey.step("Space on the editor chip");

    await journey.finish();
  });

  test("J-SERVICES: the Services tabpanel is the one stop, and the next Tab leaves it for the separator", async ({ page, backlog }) => {
    const journey = await openFromTheHost(page, backlog);
    await toSection(page, journey, "ArrowRight", "Services");
    // The page hands the dock no layer, so the panel says so where its `Wired services` region of cards would be; neither draws
    // a control, and the walk below holds for whichever is drawn.
    await expect(dock(page).getByTestId("qadi-services")).toBeVisible();
    await expect(dock(page).getByTestId("qadi-wiring-absent")).toBeVisible();
    const stops = await walkStops(page, journey, "Services");
    expect(await stops.evaluate((all) => all.length), "the Services tabpanel holds no control").toBe(1);

    await journey.finish();
  });
});
