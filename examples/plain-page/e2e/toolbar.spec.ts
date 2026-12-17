/**
 * The Log's toolbar fits one line in the default bottom dock at a 1280 px viewport (BEH-QD-988, ADR-QD-246).
 *
 * A wrapped toolbar costs a second 32 px line and leaves the grid about four rows, and it can strand a button's reason
 * on the line away from the button it explains. The height is read in a real browser because a stylesheet's text does not
 * say how its items wrap: with no row selected, so both buttons are disabled and the shared reason is shown, with a row
 * selected and no point A, and with a point A marked so the compare button has a row of its own to act on.
 */
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { dock, grid, openDock } from "./dock.ts";

test.use({ viewport: { width: 1280, height: 800 } });

const toolbar = (page: Page) => dock(page).locator(".qd-log-toolbar");

/** One control row: a `.qd-button`'s minimum height. */
const ONE_LINE = 32;

const height = (page: Page): Promise<number> => toolbar(page).evaluate((node) => node.getBoundingClientRect().height);

test.describe("the Log toolbar in the bottom dock (BEH-QD-988)", () => {
  test("is one control row high whether a row is selected or not, and the reason shares the line", async ({ page }) => {
    await page.goto("/");
    await openDock(page);

    expect(await height(page), "no row selected").toBe(ONE_LINE);
    const reason = toolbar(page).locator(".qd-points-reason");
    await expect(reason).toHaveText("Select a row first.");
    const [button, reasonBox] = await Promise.all([
      toolbar(page).getByRole("button", { name: "Compare with A" }).boundingBox(),
      reason.boundingBox(),
    ]);
    // The reason sits on the buttons' own line, to the right of both.
    expect(reasonBox?.y).toBeGreaterThanOrEqual(button?.y ?? Infinity);
    expect((reasonBox?.y ?? Infinity) + (reasonBox?.height ?? Infinity)).toBeLessThanOrEqual((button?.y ?? 0) + (button?.height ?? 0));
    expect(reasonBox?.x).toBeGreaterThan((button?.x ?? Infinity) + (button?.width ?? 0));

    await grid(page).getByRole("row").nth(1).click();
    await dock(page).getByRole("tab", { name: /^Log/ }).click();
    expect(await height(page), "a row selected").toBe(ONE_LINE);
    await expect(reason).toHaveText("Mark point A first.");

    await toolbar(page).getByRole("button", { name: "Mark as point A" }).click();
    expect(await height(page), "point A marked").toBe(ONE_LINE);
    await expect(reason).toHaveText("Select another row.");
  });
});
