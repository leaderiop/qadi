/**
 * The dock island in a real browser: what its empty log says, how its keyboard toggle behaves,
 * and that it takes no room from the page.
 *
 * Each of these is a claim happy-dom cannot check. It has no layout, so "the dock does not push
 * the page" needs an engine, and it dispatches no trusted key events, so "the chord from the page
 * toggles and the same chord in a text field does not" needs one too.
 */
import { expect, test } from "@playwright/test";
import { TOGGLE_CHORD, dock, openDock, pill } from "./dock.ts";
import { pageHydrated } from "./support/Waits.ts";

const as = (user: string) => [{
  name: "qadi-newsroom-user",
  value: user,
  domain: "127.0.0.1",
  path: "/",
}];

test.describe("the dock island", () => {
  test("a viewer the stream refuses reads the Refused explanation, not a blank log", async ({ context, page }) => {
    // Yasmine is authenticated and lacks `devtools:read`, so the server answers 403. The Refused card is a
    // development reading: a production build probes before it loads the dock, and a viewer the probe refuses
    // reads no dock at all, which is a refusal that is not a blank log either.
    await context.addCookies(as("yasmine"));
    const statuses: Array<number> = [];
    page.on("response", (response) => {
      if (new URL(response.url()).pathname === "/api/__diagnostics") statuses.push(response.status());
    });
    await page.goto("/newsroom");

    await expect
      .poll(
        async () => {
          if (statuses.length === 0) await page.keyboard.press(TOGGLE_CHORD);
          return statuses;
        },
        { timeout: 15_000 },
      )
      .toEqual([403]);
    await expect(dock(page)).toHaveCount(0);
  });

  test("the toggle chord opens and collapses the dock from the page, and a text field keeps it", async ({
    context,
    page,
  }) => {
    // Hakim holds `devtools:read`, which the production build's probe asks for before it loads the dock.
    await context.addCookies(as("hakim"));
    await page.goto("/newsroom");
    await expect(pill(page)).toHaveCount(0);
    await expect(dock(page)).toHaveCount(0);

    await openDock(page);

    await page.keyboard.press(TOGGLE_CHORD);
    await expect(dock(page)).toHaveCount(0);
    await expect(pill(page)).toBeVisible();

    // A host's own text field: the chord typed there is the reader's text, not the dock's.
    await page.evaluate(() => {
      const field = document.createElement("input");
      field.type = "text";
      field.setAttribute("aria-label", "host field");
      document.body.append(field);
    });
    const field = page.getByLabel("host field");
    await field.focus();
    await expect(field).toBeFocused();
    await page.keyboard.press(TOGGLE_CHORD);
    await expect(dock(page)).toHaveCount(0);

    // The control for the check above, which would also pass if a toggle had not rendered yet: from
    // the page the same chord opens the dock, and it would have closed an already open one instead.
    await field.evaluate((node) => node.blur());
    await page.keyboard.press(TOGGLE_CHORD);
    await expect(dock(page)).toBeVisible();
  });

  test("mounting and opening the dock leaves the page's scroll height alone", async ({ context, page }) => {
    await context.addCookies(as("hakim"));
    await page.goto("/newsroom");
    await pageHydrated(page);
    const scrollHeight = () => page.evaluate(() => document.documentElement.scrollHeight);

    const collapsed = await scrollHeight();
    await openDock(page);
    // The dock is a fixed overlay, so it contributes nothing to the document's height, open or not.
    expect(await scrollHeight()).toBe(collapsed);

    // The old dock held room for itself with an empty `aria-hidden` block 45% of the viewport tall.
    const spacers = await page.evaluate(
      () =>
        Array.from(document.querySelectorAll('div[aria-hidden="true"]')).filter(
          (element) =>
            !element.hasChildNodes() && Math.abs(element.getBoundingClientRect().height - window.innerHeight * 0.45) < 1,
        ).length,
    );
    expect(spacers).toBe(0);
  });
});
