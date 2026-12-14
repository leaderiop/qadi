/**
 * A 5,000-record backlog arrives over the real stream, the log keeps every row, and each test owns its rows (DVVER-01).
 *
 * The preview serves the backlog the test's `qadi-fixture` cookie asks for (`fixture/Backlog.ts`, set by
 * `support/Fixture.ts`) through the stream's own encoding, so the dock decodes and batches it as it would a server's. The
 * page's 42 records stay beside it. Every backlog time lies outside theirs, so the oldest row is the backlog's first
 * record and the newest its last.
 */
import type { Page } from "@playwright/test";
import { grid, openDock, pill } from "../dock.ts";
import { evaluationIdOf, expect, rowsFor, test } from "../support/Fixture.ts";
import { backlogLoaded } from "../support/Waits.ts";

/** Opens the dock: a development page draws its pill at load, so the chord waits for it there. */
const openLoadedDock = async (page: Page): Promise<void> => {
  if (test.info().project.name === "development") await expect(pill(page)).toBeVisible();
  await openDock(page);
};

/** The evaluation ids of the log's oldest and newest rows, read by moving the grid's focus to each end. */
const endIds = async (page: Page, rows: number): Promise<{ readonly first: string; readonly last: string }> => {
  const idOf = (rowindex: number) =>
    grid(page).locator(`[role="row"][aria-rowindex="${String(rowindex)}"] [role="gridcell"].qd-col-id`);
  await grid(page).locator('[role="row"][tabindex="0"]').focus();
  await page.keyboard.press("Control+Home");
  await expect(idOf(2)).toBeVisible();
  const first = (await idOf(2).textContent()) ?? "";
  await page.keyboard.press("Control+End");
  await expect(idOf(rows + 1)).toBeVisible();
  const last = (await idOf(rows + 1).textContent()) ?? "";
  return { first, last };
};

test.describe("a namespaced backlog over the stream (DVVER-01)", () => {
  test("5,000 records load as 5,042 rows, the ends are the generator's records 0 and 4,999, and a second load shows the same", async ({
    page,
    ns,
  }) => {
    await page.goto("/");
    await openLoadedDock(page);
    await backlogLoaded(page, rowsFor(5_000));
    const ends = await endIds(page, rowsFor(5_000));
    expect(ends.first).toContain(evaluationIdOf(ns, 0));
    expect(ends.last).toContain(evaluationIdOf(ns, 4_999));

    const again = await page.context().newPage();
    await again.goto("/");
    await openLoadedDock(again);
    await backlogLoaded(again, rowsFor(5_000));
    expect(await endIds(again, rowsFor(5_000)), "a second load of the same namespace and seed").toEqual(ends);
    await again.close();
  });

  test.describe("with an empty backlog", () => {
    test.use({ backlog: 0 });

    test("the log shows the page's own 42 rows", async ({ page }) => {
      await page.goto("/");
      await openLoadedDock(page);
      // The page's 42 rows and the header, and not one of the stream's.
      await expect(grid(page)).toHaveAttribute("aria-rowcount", "43");
    });
  });
});
