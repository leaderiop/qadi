/**
 * The page pause of the development build, on a real Effect UI host (ADR-QD-246, DVEXP-06, BEH-QD-992, INV-QD-489).
 *
 * The editor opens the dock, publishes the politics draft, selects a decision row recorded before the publish and presses
 * `Pause page here`: the page paints the article as it was, the strip leads with `page paused at`, the lens is disabled,
 * and nothing the painted copy shows can act: no request leaves the page from the pause to the resume, whatever is
 * clicked. `Resume page` brings the live page back, showing the publish.
 *
 * This spec publishes the draft on the development server, so it runs after the specs that read the same draft's denial
 * (Playwright runs a project's files in name order, and one worker).
 */
import { DECISIONS_ROUTE_PATH } from "@qadi/core";
import { expect, test } from "@playwright/test";
import type { Locator, Page } from "@playwright/test";
import { karimPoliticsDraft } from "../../src/domain/articles.ts";

const ARTICLE = `/articles/${karimPoliticsDraft.id}`;

/** The text a paused strip leads with, and the time that follows it. */
const PAUSED_STRIP = /page paused at \d{2}:\d{2}:\d{2}\.\d{3}/;

/** The article's `meta` line as the visitor sees it: a paused page keeps the live copy hidden beside the painted one. */
const meta = (page: Page): Locator => page.locator('[data-testid="meta"]:visible');

const openDock = async (page: Page): Promise<Locator> => {
  await page.locator('button[data-focus="pill"]').click();
  const dock = page.getByRole("region", { name: "Qadi devtools" });
  await expect(dock).toBeVisible();
  return dock;
};

test("the editor pauses the page at a row before the publish, nothing acts while it is paused, and Resume brings the live page back", async ({
  page,
}) => {
  expect((await page.request.post("/session", { data: { user: "editor" } })).status()).toBe(204);
  await page.goto(ARTICLE);
  await expect(page.getByTestId("publish-button")).toBeVisible({ timeout: 20_000 });
  await expect(page.locator('button[data-focus="pill"]')).toBeVisible({ timeout: 20_000 });
  await expect(meta(page)).toContainText("draft");
  const dock = await openDock(page);

  // The Log is a virtualised grid: its `aria-rowcount` counts the header, and a row is addressed by its `aria-rowindex`.
  const grid = dock.getByRole("grid");
  const rowCount = async (): Promise<number> => Number(await grid.getAttribute("aria-rowcount"));
  // The Log is quiet once the count holds still: the page's own decisions arrive for a moment after it loads.
  const quiet = async (): Promise<number> => {
    let last = -1;
    await expect
      .poll(
        async () => {
          const now = await rowCount();
          const held = now === last && now > 1;
          last = now;
          return held;
        },
        { timeout: 20_000, intervals: [750] },
      )
      .toBe(true);
    return last;
  };
  const known = await quiet();

  // A decision the server records now, while the page shows the draft: it reaches the dock live, so the dock stamps it
  // with the page's position as it is now, before the publish.
  expect((await page.request.get(`/api/articles/${karimPoliticsDraft.id}`)).status()).toBe(200);
  await expect.poll(rowCount, { timeout: 15_000 }).toBeGreaterThan(known);
  const recorded = await quiet();

  // The publish: the page shows it, and the decisions it invalidates add rows to the Log after the one above.
  await page.getByTestId("publish-button").click();
  await expect(meta(page)).toContainText("published", { timeout: 15_000 });
  await expect.poll(rowCount, { timeout: 15_000 }).toBeGreaterThan(recorded);

  await dock.locator(`[role="row"][aria-rowindex="${known + 1}"]`).click();
  const inspector = dock.getByRole("tabpanel", { name: "Inspector" });
  const pause = inspector.getByRole("button", { name: "Pause page here" });
  await expect(pause).toBeVisible();

  const requests: Array<string> = [];
  // The dock's own reads of the server's devtools routes (`/__decisions`, `/__remedies`, …) are the dock's, not the page's;
  // the decisions route the page asks (`/__decide`) is the page's.
  page.on("request", (request) => {
    const { pathname } = new URL(request.url());
    if (pathname === DECISIONS_ROUTE_PATH || !pathname.startsWith("/__")) requests.push(`${request.method()} ${request.url()}`);
  });
  await pause.click();

  // The painted copy shows the draft; the strip leads with the pause; the lens is disabled.
  await expect(meta(page)).toContainText("draft", { timeout: 10_000 });
  await expect(meta(page)).not.toContainText("published");
  await expect(dock.getByTestId("qadi-strip-resume")).toBeVisible();
  await expect(dock.getByText(PAUSED_STRIP)).toBeVisible();
  await expect(dock.locator('button[data-focus="lens"]')).toHaveAttribute("aria-disabled", "true");

  // Nothing acts: a person clicks the painted copy where its publish control and its article are, with the real mouse, and
  // no request leaves the page.
  let clicked = 0;
  for (const target of [page.locator('[data-testid="publish-button"]:visible'), page.locator("article:visible")]) {
    const box = await target.first().boundingBox();
    if (box === null) continue;
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    clicked += 1;
  }
  expect(clicked, "the painted copy was clicked").toBeGreaterThan(0);
  await page.waitForTimeout(1_000);
  expect(requests, "requests from the pause to the resume").toEqual([]);

  // Resume: the live page is back, showing the publish, and the dock says so.
  await dock.getByTestId("qadi-strip-resume").click();
  await expect(meta(page)).toContainText("published", { timeout: 10_000 });
  await expect(dock.getByText(PAUSED_STRIP)).toHaveCount(0);
  await expect(page.getByText("Page resumed.")).toBeAttached();
});
