/**
 * The production build loads the dock on demand, by permission (ADR-QD-245, DVPRE-04).
 *
 * `next start` serves the built page, and the page's own `devtools.routes` answer the chord's probe at
 * `/api/__diagnostics`: 200 for a subject holding `devtools:read` (hakim) and 403 for one without it
 * (yasmine), chosen by the `qadi-newsroom-user` cookie. The dock is Dormant at load, so every claim here
 * starts from a page that holds no shadow root and draws no pill.
 */
import { expect, test } from "@playwright/test";
import { TOGGLE_CHORD, dock, openDock, pill, shadowHostCount } from "./dock.ts";

const as = (user: string) => [{
  name: "qadi-newsroom-user",
  value: user,
  domain: "127.0.0.1",
  path: "/",
}];

test.describe("the Next production build loads the dock through the probe (DVPRE-04, ADR-QD-245)", () => {
  test("Dormant at load, and after the chord the dock region shows for a subject holding devtools:read", async ({
    context,
    page,
  }) => {
    await context.addCookies(as("hakim"));
    await page.goto("/newsroom");
    await page.waitForLoadState("networkidle");

    // Dormant: no element holds a shadow root, so there is no island host content, no pill and no region.
    expect(await shadowHostCount(page)).toBe(0);
    await expect(pill(page)).toHaveCount(0);
    await expect(dock(page)).toHaveCount(0);

    await openDock(page);
    expect(await shadowHostCount(page)).toBeGreaterThan(0);
  });
});

// The chord, for the cases the tasks below add.
void TOGGLE_CHORD;
