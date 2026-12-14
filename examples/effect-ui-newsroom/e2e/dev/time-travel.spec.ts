/**
 * The time-travel pause by keyboard, in the development build (DVVER-01, DVVER-02, DVEXP-06; ADR-QD-246, ADR-QD-251;
 * BEH-QD-992, INV-QD-489).
 *
 * `page-pause.spec.ts` pins what the pause does, with a pointer; this journey reaches and releases it with the keyboard alone,
 * every key judged by `step` and every state scanned by axe in both schemes. The editor opens a draft of its own and the dock by
 * the chord, makes two decisions by its own actions (the article read while the page shows the draft, then the publish, pressed
 * with Enter), reaches the earlier row by the grid's keys, opens it with Enter, Tabs to `Pause page here` and presses Enter: the
 * page paints the draft again and the strip leads with the pause. `Resume page` (`dockText.page`), pressed with Enter, brings
 * the live page back, showing the publish, and the polite region says so.
 *
 * The draft, `a-014`, is one no other spec reads, so the journey holds in any order; it publishes once per server, and
 * `playwright test` starts a fresh server for each run. It reads only the rows its own actions made, by their place after the
 * count it read before them.
 */
import { dockText } from "@qadi/devtools";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { listing } from "../../src/domain/listing.ts";
import { openByChord } from "../support/CrossHost.ts";
import type { Journey } from "../support/Journey.ts";
import { dockRegion, focusedInDock, focusedRow, moveToRow, named, pressUntil, tabShown } from "../support/Keys.ts";

/** A generated draft no other spec reads (the listing makes every fourth article a draft). */
const DRAFT = "a-014";

/** The text a paused strip leads with, and the time that follows it. */
const PAUSED_STRIP = /page paused at \d{2}:\d{2}:\d{2}\.\d{3}/;

const grid = (page: Page) => dockRegion(page).getByRole("grid", { name: "Decisions" });

/** The article's `meta` line as the visitor sees it: a paused page keeps the live copy hidden beside the painted one. */
const meta = (page: Page) => page.locator('[data-testid="meta"]:visible');

/** The Log's `aria-rowcount`, which counts the header. */
const rowCount = async (page: Page): Promise<number> => Number(await grid(page).getAttribute("aria-rowcount"));

/** The Log is quiet once its count holds still: the page's own decisions arrive for a moment after an action. */
const quiet = async (page: Page): Promise<number> => {
  let last = -1;
  await expect
    .poll(
      async () => {
        const now = await rowCount(page);
        const held = now === last && now > 1;
        last = now;
        return held;
      },
      { timeout: 20_000, intervals: [750] },
    )
    .toBe(true);
  return last;
};

/** Whether the document's focus is in the dock's root. */
const inDock = async (page: Page): Promise<boolean> => (await focusedInDock(page)) !== undefined;

/** Presses `key` until `reached` holds, judging each stop in the root focus is in: the dock's, or the host page's. */
const pressAcross = async (page: Page, journey: Journey, key: string, what: string, reached: () => Promise<boolean>): Promise<void> => {
  for (let presses = 1; ; presses += 1) {
    expect(presses, `${what} is reached within 30 presses of ${key}`).toBeLessThanOrEqual(30);
    await page.keyboard.press(key);
    await journey.step(`${key} ${String(presses)} towards ${what}`, { root: (await inDock(page)) ? "dock" : "host" });
    if (await reached()) return;
  }
};

test("the editor pauses the page at an earlier row and resumes it, by keyboard alone, with axe on each state", async ({ page }) => {
  test.setTimeout(90_000);
  expect(listing.find((headline) => headline.id === DRAFT)?.status, `${DRAFT} is a draft`).toBe("draft");
  const journey = await openByChord(page, `/articles/${DRAFT}`);
  await expect(meta(page)).toContainText("draft");
  const known = await quiet(page);

  // The first decision: the article read now, while the page shows the draft. It reaches the dock live, stamped with the page's
  // position as it is now, before the publish.
  expect((await page.request.get(`/api/articles/${DRAFT}`)).status()).toBe(200);
  await expect.poll(() => rowCount(page), { timeout: 15_000 }).toBeGreaterThan(known);
  const recorded = await quiet(page);

  // The second: the publish, pressed with Enter on the page's own control, reached by Shift+Tab out of the dock.
  const publish = page.getByTestId("publish-button");
  await pressAcross(page, journey, "Shift+Tab", "Publish article", () => publish.evaluate((node) => node === document.activeElement));
  await page.keyboard.press("Enter");
  await expect(meta(page)).toContainText("published", { timeout: 15_000 });
  await expect.poll(() => rowCount(page), { timeout: 15_000 }).toBeGreaterThan(recorded);
  // The newsroom's own control leaves with the publish (a published article offers none), so the document's focus returns to its
  // body: the host page's behaviour, outside every island root, read here rather than judged as a dock step.
  expect(await page.evaluate(() => document.activeElement === document.body), "focus after the publish control left").toBe(true);

  // Back into the dock, to the Log's grid, and its roving row to the first decision: rows are numbered from the header's 1.
  await pressAcross(page, journey, "Tab", "the dock's selected tab", async () => (await focusedInDock(page))?.sectionTab === true);
  await tabShown(page, "Log");
  await pressUntil(page, journey, "Tab", "a row of the grid", (who) => who?.role === "row");
  const target = known + 1;
  // The nearer end first, by Control+End (the last row is the count's own index) or Control+Home (row 2), then the arrows.
  const last = await rowCount(page);
  const at = await focusedRow(page);
  const [key, end] = last - target < target - 2 ? (["Control+End", last] as const) : (["Control+Home", 2] as const);
  if (Math.abs(end - target) < Math.abs(at - target)) {
    await page.keyboard.press(key);
    await expect.poll(() => focusedRow(page)).toBe(end);
    await journey.step(`${key} to row ${String(end)}`);
  }
  await moveToRow(page, journey, target);
  await journey.scanned("the grid, its roving row on the decision before the publish");

  // Enter opens the row in the Inspector; Tab to Pause page here, Enter.
  await page.keyboard.press("Enter");
  await tabShown(page, "Inspector");
  await expect.poll(async () => (await focusedInDock(page))?.role).toBe("tabpanel");
  await journey.step("Enter opens the row in the Inspector");
  await pressUntil(page, journey, "Tab", dockText.page.pause, named(dockText.page.pause));
  await page.keyboard.press("Enter");

  // Paused: the painted copy shows the draft, the strip leads with the pause, and the lens is disabled.
  await expect(meta(page)).toContainText("draft", { timeout: 10_000 });
  await expect(meta(page)).not.toContainText("published");
  await expect(dockRegion(page).getByText(PAUSED_STRIP)).toBeVisible();
  await expect(dockRegion(page).locator('button[data-focus="lens"]')).toHaveAttribute("aria-disabled", "true");
  await journey.step(`Enter on ${dockText.page.pause}`);
  await journey.scanned("the page paused at the earlier row");

  // Resume: Tab (or stay) to Resume page, Enter; the live page is back and the polite region says so.
  if (!named(dockText.page.resume)(await focusedInDock(page))) {
    await pressUntil(page, journey, "Tab", dockText.page.resume, named(dockText.page.resume));
  }
  await page.keyboard.press("Enter");
  await expect(meta(page)).toContainText("published", { timeout: 10_000 });
  await expect(dockRegion(page).getByText(PAUSED_STRIP)).toHaveCount(0);
  await expect(page.getByText(dockText.page.resumed)).toBeAttached();
  await journey.step(`Enter on ${dockText.page.resume}`);
  await journey.scanned("the page resumed");
  await journey.finish();
});
