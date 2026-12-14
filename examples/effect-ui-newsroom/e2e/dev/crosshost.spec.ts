/**
 * The cross-host pass in the development build (DVVER-01, DVVER-02; ADR-QD-251; INV-QD-517).
 *
 * Every tab of the dock once, by keyboard, through `devtoolsMount`, with the axe scan at each (`support/CrossHost.ts`). Here
 * `effect/ui`'s development checks run with the dock mounted, so a check it trips is a console error, and `finish` refuses one.
 * The Log has its tenth column, `cause`, which the production pass (`../crosshost.spec.ts`) counts absent.
 */
import { dockText } from "@qadi/devtools";
import { expect, test } from "@playwright/test";
import { crossHostPass } from "../support/CrossHost.ts";
import { dockRegion, onSectionTab, tabShown } from "../support/Keys.ts";

test.describe("the cross-host pass through devtoolsMount, development (DVVER-01)", () => {
  test("every tab once by keyboard with axe at each, effect/ui's development checks on, and ten Log columns", async ({ page }) => {
    test.setTimeout(90_000);
    const journey = await crossHostPass(page);

    await page.keyboard.press("Home");
    await onSectionTab(page, "Log");
    await journey.step("Home to the Log tab");
    await tabShown(page, "Log");
    await expect(dockRegion(page).getByRole("grid", { name: "Decisions" }).getByRole("columnheader")).toHaveCount(10);
    await expect(dockRegion(page).getByRole("columnheader", { name: dockText.joins.cause, exact: true })).toHaveCount(1);
    await journey.finish();
  });
});
