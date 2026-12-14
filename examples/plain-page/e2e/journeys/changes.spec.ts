/**
 * J-CHANGES: two marked log points and the Changes tab by keyboard on 5,042 rows, in both builds (DVVER-01; UI-SPEC J-CHANGES).
 *
 * The fixture re-asks one question (`REASKED`, `fixture/Backlog.ts`): decision 40 asks decision 30's question in the same
 * environment and is answered the other way. `m` marks decision 30 as point A and `c` on decision 40 compares, so the Changes
 * tab opens on one changed question. The card's disclosure keeps focus while the two explanations follow it, `Open A in
 * inspector` and `Open B in inspector` each land on the Inspector, and `Clear points` gives focus to the Changes tabpanel.
 * (The page's own differing pair is no such question: the server's row and the client's are two environments, which the
 * diff keeps apart.)
 *
 * Every key goes through `page.keyboard` and is followed by the judge's `step` (`support/Journey.ts`); `finish` closes it.
 *
 * Where the rows sit: backlog record `i` is at `50 i + 45` ms, the page's forty at 1,000 to 1,039 and its pair at 2,000 and
 * 2,001. So decision 30 is data row 70 (`aria-rowindex` 72), after backlog 0 to 29 and the forty, and decision 40 is data
 * row 82 (`aria-rowindex` 84), after the pair.
 */
import type { Page } from "@playwright/test";
import { dockText } from "@qadi/devtools";
import { dock, focusedInDock } from "../dock.ts";
import { REASKED, expect, test } from "../support/Fixture.ts";
import type { Journey } from "../support/Journey.ts";
import { backToSectionTab, focusedRow, isRow, moveToRow, named, onSectionTab, openFromTheHost, pressUntil } from "../support/Open.ts";
import { listenPolitely, tabShown } from "../support/Waits.ts";

/** The `aria-rowindex` of the question's first asking and of its re-asking (see the header). */
const FIRST_ROW = 72;
const AGAIN_ROW = 84;

/** The evaluation id's suffix of a backlog decision. */
const idSuffix = (i: number): string => `-${String(i).padStart(4, "0")}`;

/** Focus is on the dock's own tabpanel (the one `data-focus="panel"` marks). */
const onDockPanel = (page: Page): Promise<void> =>
  expect.poll(async () => (await focusedInDock(page))?.focus, { message: "focus is on the dock's tabpanel" }).toBe("panel");

/** From the Inspector back to the Changes tab's panel: the section tab, ArrowRight to Changes, Tab into its panel. */
const backToChanges = async (page: Page, journey: Journey): Promise<void> => {
  await backToSectionTab(page, journey);
  await pressUntil(page, journey, "ArrowRight", "the Changes tab", async (who) => (await onSectionTab(page)) && (who?.label ?? "").startsWith("Changes"));
  await tabShown(page, /^Changes/);
};

/**
 * `Clear points` sits on the top and right edge of the Changes scroller, and a button Tab reaches is scrolled to that
 * scroller's edge, so its ring (offset 2px outside it) is cut there: a contract the island fails today (ledger L-101, as in
 * the Inspector and Pins scrollers; closed by the fix wave, which removes this excuse). Only that one line of the judge is
 * excused; the rest of every step stands.
 */
const RING_CUT_AT_THE_EDGE = { line: "the ring box against div.qd-changes", ledger: "L-101" };

test.describe("J-CHANGES: two points marked and compared, and the Changes tab by keyboard (DVVER-01)", () => {
  test("m and c open Changes on a changed question; the disclosure keeps focus; Open A and Open B inspect; Clear points focuses the panel", async ({
    page,
    backlog,
  }) => {
    test.setTimeout(60_000);
    const journey = await openFromTheHost(page, backlog);
    journey.excuse(RING_CUT_AT_THE_EDGE);
    const polite = await listenPolitely(page);

    // m on the first asking marks point A; c on the re-asking compares and opens Changes.
    await pressUntil(page, journey, "Tab", "the grid's row", isRow);
    await page.keyboard.press("Control+Home");
    await expect.poll(() => focusedRow(page)).toBe(2);
    await journey.step("Control+Home to the oldest row");
    await moveToRow(page, journey, FIRST_ROW);
    await expect(dock(page).locator(`[role="row"][aria-rowindex="${String(FIRST_ROW)}"] .qd-col-id`)).toContainText(idSuffix(REASKED.first));
    await page.keyboard.press("m");
    await polite.heard(dockText.points.announcements.marked);
    expect(await focusedRow(page), "m leaves focus on the row").toBe(FIRST_ROW);
    await journey.step("m marks point A");
    await journey.scanned("the grid with point A marked");
    await moveToRow(page, journey, AGAIN_ROW);
    await expect(dock(page).locator(`[role="row"][aria-rowindex="${String(AGAIN_ROW)}"] .qd-col-id`)).toContainText(idSuffix(REASKED.again));
    await page.keyboard.press("c");
    await tabShown(page, /^Changes/);
    await onDockPanel(page);
    await journey.step("c compares and opens Changes");
    const card = dock(page).getByTestId("qadi-changed");
    await expect(card).toHaveCount(1);
    await journey.scanned("Changes on one changed question");

    // The disclosure: Enter shows both explanations after it and keeps focus, Space hides them, Enter shows them again.
    await pressUntil(page, journey, "Tab", "the disclosure", named(dockText.changes.disclosure(false)));
    const shown = card.getByRole("button", { name: dockText.changes.disclosure(true), exact: true });
    const hidden = card.getByRole("button", { name: dockText.changes.disclosure(false), exact: true });
    const region = card.getByRole("group", { name: dockText.changes.bothExplanations });
    await page.keyboard.press("Enter");
    await expect(shown).toBeFocused();
    await expect(shown).toHaveAttribute("aria-expanded", "true");
    await expect(region).toBeVisible();
    expect(await shown.getAttribute("aria-controls"), "the disclosure names its region").toBe(await region.getAttribute("id"));
    expect(
      await shown.evaluate((button, id) => {
        const root = button.getRootNode();
        const target = root instanceof ShadowRoot ? root.getElementById(id ?? "") : null;
        return target !== null && (button.compareDocumentPosition(target) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;
      }, await region.getAttribute("id")),
      "the region follows the disclosure",
    ).toBe(true);
    await journey.step("Enter on the disclosure shows both explanations");
    await journey.scanned("Changes with both explanations shown");
    await page.keyboard.press("Space");
    await expect(hidden).toBeFocused();
    await expect(region).toHaveCount(0);
    await journey.step("Space on the disclosure hides them");
    await page.keyboard.press("Enter");
    await expect(shown).toBeFocused();
    await journey.step("Enter on the disclosure shows them again");

    // Open A and Open B each land on the Inspector with that point's row.
    for (const point of ["A", "B"] as const) {
      await pressUntil(page, journey, "Tab", `Open ${point} in inspector`, named(dockText.changes.openInInspector(point)));
      await page.keyboard.press("Enter");
      await tabShown(page, /^Inspector/);
      await onDockPanel(page);
      await expect(dock(page).getByTestId("qadi-inspector-id")).toContainText(idSuffix(point === "A" ? REASKED.first : REASKED.again));
      await journey.step(`Enter on Open ${point} in inspector`);
      await backToChanges(page, journey);
    }

    // Clear points gives focus to the Changes tabpanel, which no longer compares.
    await pressUntil(page, journey, "Tab", "Clear points", named(dockText.changes.clearPoints));
    await page.keyboard.press("Enter");
    await onDockPanel(page);
    await expect(dock(page).getByTestId("qadi-changes-empty")).toBeVisible();
    await journey.step("Enter on Clear points");
    await journey.scanned("Changes with no points to compare");

    await journey.finish();
  });
});
