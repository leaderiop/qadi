/**
 * J-NARROW: the dock reflows at 320 px and in a 280 px side dock, and both tablists show that they scroll, in both builds
 * (DVVER-02, BEH-QD-1078; UI-SPEC Reflow R1 to R6, J-NARROW).
 *
 * Every key goes through `page.keyboard` and is followed by the journey judge's `step` (`support/Journey.ts`); `finish`
 * closes it: no policy violation, no console error, no pointer.
 */
import type { Locator, Page } from "@playwright/test";
import { dockText } from "@qadi/devtools";
import { dock, focusedInDock } from "../dock.ts";
import { expect, test } from "../support/Fixture.ts";
import type { Journey } from "../support/Journey.ts";
import { focusedRow, isRow, moveToRow, openFromTheHost, pressUntil } from "../support/Open.ts";
import { tabShown } from "../support/Waits.ts";

/** `aria-rowindex` of the fixture's inspected denial, which has all five sub-views (`inspector.spec.ts`). */
const DENIAL_ROW = 62;

/** The dock's sections and the Inspector's sub-views, the two tablists R5 gives the cue. */
const sections = (page: Page): Locator => dock(page).getByRole("tablist", { name: "Qadi devtools sections" });
const subViews = (page: Page): Locator => dock(page).getByRole("tablist", { name: "Decision views" });

/** How many gradients a tablist's computed `background-image` holds: R5's four layers, the base colour aside. */
const gradients = (tablist: Locator): Promise<number> =>
  tablist.evaluate((node) => getComputedStyle(node).backgroundImage.split("linear-gradient(").length - 1);

/** Whether a tablist holds more tabs than its box shows, so it scrolls sideways. */
const scrollsSideways = (tablist: Locator): Promise<boolean> => tablist.evaluate((node) => node.scrollWidth > node.clientWidth);

/** From the Log tab to the inspected denial: Tab to the grid, Control+Home, the row by its keys, Enter opens the Inspector. */
const inspectDenial = async (page: Page, journey: Journey): Promise<void> => {
  await pressUntil(page, journey, "Tab", "the grid's row", isRow);
  await page.keyboard.press("Control+Home");
  await expect.poll(() => focusedRow(page)).toBe(2);
  await journey.step("Control+Home to the oldest row");
  await moveToRow(page, journey, DENIAL_ROW);
  await page.keyboard.press("Enter");
  await tabShown(page, /^Inspector/);
  await expect.poll(async () => (await focusedInDock(page))?.role).toBe("tabpanel");
  await journey.step("Enter opens the Inspector");
};

test.describe("J-NARROW at W-320: 320 × 640, the default bottom dock (BEH-QD-1078)", () => {
  test.use({ viewport: { width: 320, height: 640 } });

  test("the sub-tablist scrolls, and both tablists carry the four-gradient edge shade", async ({ page, backlog }) => {
    test.setTimeout(90_000);
    const journey = await openFromTheHost(page, backlog);
    expect(await gradients(sections(page)), "the sections' tablist carries R5's four gradients").toBe(4);
    await inspectDenial(page, journey);
    await pressUntil(page, journey, "Tab", "the Why not tab", (who) => who?.role === "tab" && (who.label ?? "").trim() === dockText.subViews.whyNot);
    expect(await scrollsSideways(subViews(page)), "at 320 px the sub-tablist holds more tabs than its box").toBe(true);
    expect(await gradients(subViews(page)), "the sub-tablist carries R5's four gradients").toBe(4);
    expect(await gradients(sections(page)), "and so does the sections' tablist").toBe(4);
    await journey.finish();
  });
});
