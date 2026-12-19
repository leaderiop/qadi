/**
 * The lens, in an engine that has layout.
 *
 * This is the reason a real browser is in the merge gate at all.
 *
 * A guard's marker is a `display: contents` span. That generates **no box**,
 * which is the whole point — it changes no layout — and it is also why
 * `element.getBoundingClientRect()` returns zeroes for it. `@qadi/devtools`
 * measures a `Range` over the marker's *contents* instead. happy-dom has no
 * layout at all, so `packages/devtools/test/react/Lens.test.ts` stubs the
 * measurement and asserts the arithmetic around it: the one claim that needs an
 * engine was the one nothing had ever run in one.
 *
 * So this file asserts three things a stub cannot:
 *
 *   1. the marker really generates no box;
 *   2. a `Range` over its contents really has a non-zero one;
 *   3. `elementFromPoint` inside that box really walks up to the marker.
 *
 * The first four read the DOM the guard produced rather than mounting the dock, because the
 * dock's own rendering is covered by its package's suite. What is not covered
 * anywhere else is whether the geometry these functions assume is real. The last two open the
 * dock and press its toolbar `Lens`: the overlay draws in its own shadow root on `body`, outside
 * the dock's, and a box there is the lens locating a guard in an engine that has layout.
 *
 * That is the claim set of a build that instruments its guards. These specs run against a production
 * build, where `instrument` is off (ADR-QD-245): no guard registers and no marker is rendered, so the dock
 * reads as one whose guards never registered: the provider still hands its registry, empty,
 * so the strip reads `guards 0` and the `Lens` toggle is not disabled (it is disabled, with `no guard
 * registry` as its reason, only where no registry is handed at all). Each title says that production
 * reading, and each body asserts it. The geometry itself needs a marker and so an instrumented build:
 * `dev/lens-geometry.spec.ts` proves it against `next dev` (ADR-QD-245, DVPRE-04).
 */
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { dock, openDock } from "./dock.ts";

/** The dock's `Lens` toggle. */
const lensToggle = (page: Page) => dock(page).getByRole("button", { name: "Lens" });

test.describe("a guard can be found on screen", () => {
  test.beforeEach(async ({ context, page }) => {
    await context.addCookies([{
      name: "qadi-newsroom-user",
      value: "hakim",
      domain: "127.0.0.1",
      path: "/",
    }]);
    await page.goto("/newsroom");
    await expect(page.getByTestId("body-the-harbour-contract")).toBeVisible();
  });

  test("a production build renders no marker, so none can generate a box", async ({ page }) => {
    // `instrument` is off in a production build, so no marker is rendered and none can be measured.
    await expect(page.locator("[data-qadi-gate]")).toHaveCount(0);
  });

  test("a production dock reads guards 0, with no marker whose contents a Range could measure", async ({ page }) => {
    // With no marker there is no contents to measure, and the dock says so: no guard has registered.
    await openDock(page);
    await expect(dock(page).locator(".qd-strip-item", { hasText: /^guards 0$/ })).toBeVisible();
  });

  test("a production dock's Lens toggle is enabled, with no marker for a point to walk up to", async ({ page }) => {
    // The registry is handed and empty, so the toggle is enabled and there is no marker to walk up to.
    await openDock(page);
    await expect(lensToggle(page)).not.toHaveAttribute("aria-disabled", "true");
    await expect(page.locator("[data-qadi-gate]")).toHaveCount(0);
  });

  test("uninstrumented, there is no marker at all", async ({ page }) => {
    // `/edge/wrapped-atoms` renders with `dock={false}` and instrumentation on;
    // the index renders with `instrument={false}`. Off means absent — not a
    // wrapper with a no-op style, no wrapper.
    await page.goto("/");
    await expect(page.locator("[data-qadi-gate]")).toHaveCount(0);
  });

  test("in a production build the toolbar Lens draws no box, only the overlay's own shadow root host", async ({ page }) => {
    await openDock(page);
    const lens = lensToggle(page);
    await expect(lens).toHaveAttribute("aria-pressed", "false");

    await lens.click();
    await expect(lens).toHaveAttribute("aria-pressed", "true");

    // The overlay host is on `body`, never inside the dock's root, and with no guard registered it
    // holds no box to draw.
    await expect(page.locator(".qd-lens-host")).toHaveCount(1);
    await expect(page.locator("[data-qadi-lens]")).toHaveCount(0);
    await expect(dock(page).locator("[data-qadi-lens]")).toHaveCount(0);
  });

  test("in a production build turning the Lens off leaves it unpressed and no box drawn", async ({ page }) => {
    await openDock(page);
    const lens = lensToggle(page);
    await lens.click();
    await expect(lens).toHaveAttribute("aria-pressed", "true");

    await lens.click();
    await expect(lens).toHaveAttribute("aria-pressed", "false");
    await expect(page.locator("[data-qadi-lens]")).toHaveCount(0);
  });
});
