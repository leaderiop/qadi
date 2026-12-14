/**
 * J-GUARDS: the Guards tab by keyboard, enumerated, in both builds (DVVER-01; UI-SPEC J-GUARDS).
 *
 * The page is loaded with `gate=linked` (`src/main.ts`), which registers a second guard, a `Cannot` over the host's `Linked action`
 * button linked to the page's record `ev-1`, and hands the dock the question both guards ask and an invalidate. The tab then draws
 * the three kinds of control `QuestionsPanel.tsx` has: `highlight 2` on the question (both guards have an element), `Show decision`
 * on the linked guard (the widget's guard reports no decision id and says so in plain text) and `invalidate all`.
 *
 * Its controls come from the page, so the journey enumerates them as J-ROLES does (`walkStops`, `support/Open.ts`): the tabpanel's
 * tabbable elements collected in DOM order through the dock's root, each reached by exactly one Tab, the next Tab on the separator.
 * No stop is a `note`, and no `note` the panel draws is tabbable. Then, back by Shift+Tab: `invalidate all` calls the page's
 * invalidate and keeps focus; `highlight 2` keeps focus; and `Show decision` lands on the Log's tabpanel with the `ev-1` row
 * selected. The Log keeps following its tail, so the selected row is neither in view nor the grid's stop (ledger L-115): the
 * journey reaches it by the grid's keys (Control+Home, then ArrowDown) and reads its `aria-selected` there.
 *
 * Every key goes through `page.keyboard` and is followed by the judge's `step` (`support/Journey.ts`); `finish` closes it.
 */
import type { Locator, Page } from "@playwright/test";
import { dock, focusedInDock, grid } from "../dock.ts";
import { expect, test } from "../support/Fixture.ts";
import type { Journey } from "../support/Journey.ts";
import { focusedRow, isFocused, isRow, moveToRow, openFromTheHost, pressUntil, toSection, walkStops } from "../support/Open.ts";
import { tabShown } from "../support/Waits.ts";

test.use({ backlog: 0 });

/** The page with its linked guard, the question asked and an invalidate (`src/main.ts`). */
const LINKED_PAGE = "/?gate=linked";

/** The page's record the linked guard renders. */
const LINKED_DECISION = "ev-1";

const button = (scope: Locator, name: string): Locator => scope.getByRole("button", { name, exact: true });

/** Shift+Tab once, and the dock's focus is on `target`. */
const backTo = async (page: Page, journey: Journey, target: Locator, what: string): Promise<void> => {
  await page.keyboard.press("Shift+Tab");
  await expect(target, `Shift+Tab reaches ${what}`).toBeFocused();
  await journey.step(`Shift+Tab to ${what}`);
};

test.describe("J-GUARDS: the Guards tab by keyboard, enumerated (DVVER-01)", () => {
  test("every stop once in DOM order and no note among them; invalidate all, highlight 2, and Show decision landing on the linked row", async ({
    page,
    backlog,
  }) => {
    const journey = await openFromTheHost(page, backlog, LINKED_PAGE);
    await toSection(page, journey, "ArrowLeft", "Guards");
    const panel = dock(page).getByTestId("qadi-questions");
    // The question is read on the model's interval: the enumeration waits until the tab has drawn it and its two guards.
    const highlight = button(panel, "highlight 2");
    const show = button(panel, "Show decision");
    const invalidate = button(panel, "invalidate all");
    await expect(highlight).toBeVisible();
    await expect(panel.getByTestId("qadi-instance")).toHaveCount(2);
    await expect(show).toHaveCount(1);
    await expect(panel.getByTestId("qadi-instance-no-decision")).toHaveText("this gate reported no decision id");
    await journey.scanned("the Guards tab with its question and two guards");

    const stops = await walkStops(page, journey, "Guards");
    const names = await stops.evaluate((all) => all.map((element) => (element.getAttribute("aria-label") ?? element.textContent ?? "").trim()));
    expect(names.slice(1), "the Guards tabpanel's stops after itself, in DOM order").toEqual(["highlight 2", "Show decision", "invalidate all"]);
    expect(await stops.evaluate((all) => all.filter((element) => element.closest('[role="note"]') !== null).length), "no stop is a note").toBe(0);
    expect(
      await panel.evaluate((node) =>
        [...node.querySelectorAll<HTMLElement>('[role="note"]')].filter((note) => note.tabIndex >= 0 || note.querySelector("button, a[href], input, select, textarea, [tabindex]") !== null).length,
      ),
      "no note the panel draws is tabbable or holds a control",
    ).toBe(0);

    // invalidate all: the page's invalidate runs, and focus stays.
    await backTo(page, journey, invalidate, "invalidate all");
    await page.keyboard.press("Enter");
    await expect(page.getByTestId("linked-action")).toHaveAttribute("data-invalidated", "1");
    await expect(invalidate).toBeFocused();
    await journey.step("Enter on invalidate all");

    // highlight 2: both guards have an element, so it is not disabled, and focus stays.
    await pressUntil(page, journey, "Shift+Tab", "highlight 2", () => isFocused(highlight));
    await expect(highlight).not.toHaveAttribute("aria-disabled", "true");
    await page.keyboard.press("Enter");
    await expect(highlight).toBeFocused();
    await journey.step("Enter on highlight 2");
    await journey.scanned("two guards highlighted");

    // Show decision: the Log's tabpanel, with the linked record's row selected.
    await page.keyboard.press("Tab");
    await expect(show).toBeFocused();
    await journey.step("Tab to Show decision");
    await page.keyboard.press("Enter");
    await tabShown(page, /^Log/);
    await expect.poll(async () => (await focusedInDock(page))?.role, { message: "focus after Show decision" }).toBe("tabpanel");
    await journey.step("Enter on Show decision lands on the Log's tabpanel");
    await journey.scanned("the Log with the linked record's row selected");
    // The row is selected, but the grid still follows its tail and its stop stays on the newest row, so the selected row is neither
    // in view nor the stop (ledger L-115). The journey reaches it by the grid's own keys and reads it there.
    await pressUntil(page, journey, "Tab", "the grid's row", isRow);
    expect((await focusedInDock(page))?.label ?? "", "the grid's stop after Show decision is not the linked row (L-115)").not.toContain(LINKED_DECISION);
    await page.keyboard.press("Control+Home");
    await expect.poll(() => focusedRow(page), { message: "Control+Home moves the stop to the oldest row" }).toBe(2);
    await journey.step("Control+Home to the oldest row");
    await moveToRow(page, journey, 3);
    const linkedRow = grid(page).locator('[role="row"][aria-rowindex="3"]');
    await expect(linkedRow).toContainText(LINKED_DECISION);
    await expect(linkedRow).toHaveAttribute("aria-selected", "true");
    await expect(grid(page).locator('[role="row"][aria-selected="true"]')).toHaveCount(1);

    await journey.finish();
  });
});
