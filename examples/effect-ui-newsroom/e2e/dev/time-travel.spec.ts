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
 * `playwright test` starts a fresh server for each run. It reads only the rows its own actions made: the read by its evaluation
 * id, new on the draft, and the publish by the trace its request carried.
 */
import { dockText } from "@qadi/devtools";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { listing } from "../../src/domain/listing.ts";
import { openByChord } from "../support/CrossHost.ts";
import type { RowReading } from "../support/Keys.ts";
import { dockRegion, drawnRows, focusedInDock, named, pressAcross, pressUntil, tabShown, toRowWith } from "../support/Keys.ts";

/** A generated draft no other spec reads (the listing makes every fourth article a draft). */
const DRAFT = "a-014";

/** The text a paused strip leads with, and the time that follows it. */
const PAUSED_STRIP = /page paused at \d{2}:\d{2}:\d{2}\.\d{3}/;

/** The article's `meta` line as the visitor sees it: a paused page keeps the live copy hidden beside the painted one. */
const meta = (page: Page) => page.locator('[data-testid="meta"]:visible');

test("the editor pauses the page at an earlier row and resumes it, by keyboard alone, with axe on each state", async ({ page }) => {
  test.setTimeout(90_000);
  expect(listing.find((headline) => headline.id === DRAFT)?.status, `${DRAFT} is a draft`).toBe("draft");
  const journey = await openByChord(page, `/articles/${DRAFT}`);
  await expect(meta(page)).toContainText("draft");
  const before = new Set((await drawnRows(page)).filter((row) => row.resource === DRAFT).map((row) => row.id));

  // The first decision: the article read now, while the page shows the draft. It reaches the dock live, stamped with the page's
  // position as it is now, before the publish. It is named by its evaluation id, never by its place: the log holds at most 500
  // records, and once full every new one moves every index.
  expect((await page.request.get(`/api/articles/${DRAFT}`)).status()).toBe(200);
  let read: RowReading | undefined;
  await expect
    .poll(
      async () => {
        read = (await drawnRows(page)).find((row) => row.resource === DRAFT && !before.has(row.id));
        return read !== undefined;
      },
      { timeout: 15_000, message: `a decision on ${DRAFT} the read made reached the Log` },
    )
    .toBe(true);
  const earlier = read?.id ?? "";

  // The second: the publish, pressed with Enter on the page's own control, reached by Shift+Tab out of the dock.
  const publish = page.getByTestId("publish-button");
  await pressAcross(page, journey, "Shift+Tab", "Publish article", () => publish.evaluate((node) => node === document.activeElement));
  const sent = page.waitForRequest((request) => request.method() === "POST" && new URL(request.url()).pathname === `/api/articles/${DRAFT}/publish`);
  await page.keyboard.press("Enter");
  const trace = /^00-([0-9a-f]{32})-/.exec((await sent).headers()["traceparent"] ?? "")?.[1] ?? "";
  await expect(meta(page)).toContainText("published", { timeout: 15_000 });
  await expect
    .poll(async () => (await drawnRows(page)).some((row) => row.trace === trace && row.policy.startsWith("publishArticle")), {
      timeout: 15_000,
      message: "the publish decision reached the Log",
    })
    .toBe(true);
  // The newsroom's own control leaves with the publish (a published article offers none), so the document's focus returns to its
  // body: the host page's behaviour, outside every island root, read here rather than judged as a dock step.
  expect(await page.evaluate(() => document.activeElement === document.body), "focus after the publish control left").toBe(true);

  // Back into the dock, to the Log's grid, and its roving row to the earlier decision by the grid's keys.
  await pressAcross(page, journey, "Tab", "the dock's selected tab", async () => (await focusedInDock(page))?.sectionTab === true);
  await tabShown(page, "Log");
  await pressUntil(page, journey, "Tab", "a row of the grid", (who) => who?.role === "row");
  await toRowWith(page, journey, "the decision before the publish", (row) => row.id === earlier);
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
