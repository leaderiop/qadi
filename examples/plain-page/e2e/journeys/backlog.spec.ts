/**
 * A 5,000-record backlog arrives over the real stream and the log keeps every row (DVVER-01).
 *
 * The preview serves the backlog the `qadi-fixture` cookie asks for (`fixture/Backlog.ts`) through the stream's own
 * encoding, so the dock decodes and batches it as it would a server's. The page's 42 records stay beside it.
 */
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { openDock, pill } from "../dock.ts";
import { backlogLoaded } from "../support/Waits.ts";

/** Opens the dock: a development page draws its pill at load, so the chord waits for it there. */
const openLoadedDock = async (page: Page): Promise<void> => {
  if (test.info().project.name === "development") await expect(pill(page)).toBeVisible();
  await openDock(page);
};

test("a 5,000-record backlog over the stream shows 5,042 rows", async ({ page }) => {
  await page
    .context()
    .addCookies([{ name: "qadi-fixture", value: "ns:t-tracer|backlog:5000|seed:7", domain: "127.0.0.1", path: "/" }]);
  await page.goto("/");
  await openLoadedDock(page);
  await backlogLoaded(page, 5_042);
});
