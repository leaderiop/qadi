/**
 * The cross-host pass in the production build (DVVER-01, DVVER-02; ADR-QD-251; INV-QD-517).
 *
 * Every tab of the dock once, by keyboard, through `devtoolsMount`, with the axe scan at each (`support/CrossHost.ts`), and then
 * what the production build withholds (128-UI-SPEC "Development-only surfaces", T-128-28): the Log has nine column headers, no
 * `cause` among them, and a row opened in the Inspector by keyboard offers no time-travel pause, and no recorded-page sentence in
 * its place. The three grant probes this server does not mount are answered 404, the dock's designed reading of an absent grant,
 * and only those three failed loads are not counted as the journey's console errors. The development project runs the same pass
 * (`dev/crosshost.spec.ts`), where the tenth column and the pause exist.
 */
import { dockText } from "@qadi/devtools";
import { devtoolsPath } from "@qadi/http";
import { expect, test } from "@playwright/test";
import { crossHostPass } from "./support/CrossHost.ts";
import { dockRegion, focusedInDock, onSectionTab, pressUntil, tabShown } from "./support/Keys.ts";

test.describe("the cross-host pass through devtoolsMount, production (DVVER-01)", () => {
  test("every tab once by keyboard with axe at each, then nine Log columns and no pause control", async ({ page }) => {
    test.setTimeout(90_000);
    const journey = await crossHostPass(page);

    await page.keyboard.press("Home");
    await onSectionTab(page, "Log");
    await journey.step("Home to the Log tab");
    await tabShown(page, "Log");
    const headers = dockRegion(page).getByRole("grid", { name: "Decisions" }).getByRole("columnheader");
    await expect(headers).toHaveCount(9);
    await expect(dockRegion(page).getByRole("columnheader", { name: dockText.joins.cause, exact: true })).toHaveCount(0);

    await pressUntil(page, journey, "Tab", "a row of the grid", (who) => who?.role === "row");
    await page.keyboard.press("Enter");
    await tabShown(page, "Inspector");
    await expect.poll(async () => (await focusedInDock(page))?.role).toBe("tabpanel");
    await journey.step("Enter opens the row in the Inspector");
    const inspector = dockRegion(page).getByRole("tabpanel", { name: "Inspector" });
    // The control: the Inspector shows the row it was opened on.
    await expect(inspector.getByTestId("qadi-inspector-ids")).toBeVisible();
    await expect(dockRegion(page).getByRole("button", { name: dockText.page.pause })).toHaveCount(0);
    await expect(dockRegion(page).getByRole("button", { name: dockText.page.resume })).toHaveCount(0);
    await expect(inspector.getByTestId("qadi-page-unrecorded")).toHaveCount(0);
    await journey.scanned("the Inspector on a row, no pause control");
    // The routes this production server does not mount (`allowInProduction: ["decisions", "diagnostics"]`): the dock asks each
    // grant probe once and is answered 404, which is how it learns the grant is absent.
    await journey.finish({ unmounted: [devtoolsPath("remedies"), devtoolsPath("whoCan"), devtoolsPath("whyNot")] });
  });
});
