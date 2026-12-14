/**
 * The explanation cards a viewer sees when the log has nothing to show, each reached in a real browser and scanned by axe in
 * both schemes and both builds (DVVER-02, INV-QD-517).
 *
 * `?log=empty` mounts the dock with the routes' `url` and no in-page records, so the log shows only what the routes say, and
 * the fixture cookie's `mode:` (`fixture/Backlog.ts`) chooses what they say. Each card's title is the one `@qadi/devtools`'
 * `explanationText` gives its case, read through `explanationShown`, never retyped here.
 */
import type { Page } from "@playwright/test";
import { DockExplanation } from "@qadi/devtools";
import { openDock, pill } from "../dock.ts";
import { scanBoth } from "../support/Axe.ts";
import { expect, test } from "../support/Fixture.ts";
import { explanationShown } from "../support/Waits.ts";

/** Opens the dock on the page at `path`: a development page draws its pill at load, so the chord waits for it there. */
const openAt = async (page: Page, path: string): Promise<void> => {
  await page.goto(path);
  if (test.info().project.name === "development") await expect(pill(page)).toBeVisible();
  await openDock(page);
};

test.describe("the explanation cards, reached and scanned (DVVER-02)", () => {
  test.describe("the decision stream refused", () => {
    test.use({ backlog: 0, mode: "refused" });

    test("a 403 on the decisions route draws the Refused card, which carries no violation", async ({ page }) => {
      await openAt(page, "/?log=empty");
      await explanationShown(page, DockExplanation.Refused({ status: 403 }));
      await scanBoth(page, "the refused card");
    });
  });
});
