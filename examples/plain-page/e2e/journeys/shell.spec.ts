/**
 * The shell's keyboard journeys on a 5,042-row log, in both builds (DVVER-01; UI-SPEC J-OPEN).
 *
 * Every key is pressed through `page.keyboard`, and every press is followed by the journey judge's `step`
 * (`support/Journey.ts`): focus on an element of the root the step names, the island's ring on it, and the element and its
 * ring wholly in view. Each journey ends with `finish`: no policy violation, no console error, no pointer.
 *
 * In production the page is Dormant until the chord's probe of the diagnostics route answers 200, so the probe's cookie is
 * set before the page loads; in development the eager mount draws the pill at load.
 */
import type { Page } from "@playwright/test";
import { TOGGLE_CHORD, allowProbe, focusedInDock, pill } from "../dock.ts";
import { expect, rowsFor, test } from "../support/Fixture.ts";
import type { Journey } from "../support/Journey.ts";
import { startJourney } from "../support/Journey.ts";
import { backlogLoaded, tabShown } from "../support/Waits.ts";

/** Focus is on the dock's selected tab: the state a toggle chord that opens the dock leaves (BEH-QD-1079). */
const onSelectedTab = (page: Page): Promise<void> =>
  expect.poll(() => focusedInDock(page)).toMatchObject({ role: "tab", selected: "true" });

/** Focus is on the collapsed dock's pill. */
const onPill = (page: Page): Promise<void> => expect.poll(() => focusedInDock(page)).toMatchObject({ focus: "pill" });

/**
 * Loads the page with the judge installed and Tabs from its start to a host control: the host field first, then the button
 * after it. The chord is pressed from the button, because the island leaves the chord to an editable field (`ToggleKey.ts`).
 */
const fromTheHost = async (page: Page): Promise<Journey> => {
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
const openFromTheHost = async (page: Page, backlog: number): Promise<Journey> => {
  const journey = await fromTheHost(page);
  await page.keyboard.press(TOGGLE_CHORD);
  await tabShown(page, /^Log/);
  await backlogLoaded(page, rowsFor(backlog));
  await onSelectedTab(page);
  await journey.step("the selected tab after the chord");
  return journey;
};

test.describe("J-OPEN: the chord opens and collapses the dock, and focus follows (DVVER-01)", () => {
  test("from a host control the chord opens on the selected tab, collapses to the pill, and opens again", async ({ page, backlog }) => {
    const journey = await openFromTheHost(page, backlog);

    await page.keyboard.press(TOGGLE_CHORD);
    await expect(pill(page)).toBeVisible();
    await onPill(page);
    await journey.step("the pill after the chord");

    await page.keyboard.press(TOGGLE_CHORD);
    await tabShown(page, /^Log/);
    await onSelectedTab(page);
    await journey.step("the selected tab after the chord again");

    await journey.finish();
  });
});
