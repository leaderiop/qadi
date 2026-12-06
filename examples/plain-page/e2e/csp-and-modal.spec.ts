/**
 * The dock under the page's strict style policy, and beside a host modal (ADR-QD-242, DVISL-03).
 *
 * `vite preview` serves every response with `style-src 'self'; script-src 'self'`. A dock that styled
 * itself with an inline `<style>` or a `style` attribute string would render bare; the island adopts one
 * constructed stylesheet and writes its geometry through the CSSOM, and neither is governed by the policy.
 */
import { expect, test } from "@playwright/test";
import type { Locator, Page } from "@playwright/test";
import { TOGGLE_CHORD, dock, openDock, pill } from "./dock.ts";

/** `#1c1f26`, the dark set's `--qd-raised`, as the browser computes it. */
const DARK_RAISED = "rgb(28, 31, 38)";

/** Records every policy violation the page reports, and every console error, from before the page's scripts run. */
const watchPolicy = async (page: Page): Promise<{ readonly violations: () => Promise<ReadonlyArray<string>>; readonly errors: ReadonlyArray<string> }> => {
  const errors: Array<string> = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  await page.addInitScript(() => {
    const seen: Array<string> = [];
    Reflect.set(window, "__violations", seen);
    document.addEventListener("securitypolicyviolation", (event) => {
      seen.push(`${event.violatedDirective} ${event.blockedURI} ${event.sourceFile}`);
    });
  });
  return {
    violations: () => page.evaluate(() => {
      const seen: unknown = Reflect.get(window, "__violations");
      return Array.isArray(seen) ? seen.map(String) : [];
    }),
    errors,
  };
};

test.describe("the dock under style-src 'self' (DVISL-03, ADR-QD-242)", () => {
  test.use({ colorScheme: "dark" });

  test("the page is served under the policy, and the pill renders styled with no violation", async ({ page }) => {
    const policy = await watchPolicy(page);
    const response = await page.goto("/");
    expect(response?.headers()["content-security-policy"]).toBe("style-src 'self'; script-src 'self'");

    await expect(pill(page)).toBeVisible();
    // Styled: the dark `--qd-raised`, set by the adopted sheet, and not the browser's button grey.
    await expect(pill(page)).toHaveCSS("background-color", DARK_RAISED);
    expect(await policy.violations()).toEqual([]);
    expect(policy.errors).toEqual([]);
  });

  test("the policy bites: an inline style element is refused, so a clean run is not vacuous", async ({ page }) => {
    const policy = await watchPolicy(page);
    await page.goto("/");
    await expect(pill(page)).toBeVisible();
    await page.evaluate(() => {
      const style = document.createElement("style");
      style.textContent = "body { color: blue; }";
      document.head.append(style);
    });
    await expect.poll(() => policy.violations()).toHaveLength(1);
  });

  test("the open dock and the lens overlay render styled under the policy", async ({ page }) => {
    const policy = await watchPolicy(page);
    await page.goto("/");
    await openDock(page);
    await expect(dock(page)).toHaveCSS("position", "fixed");
    await expect(dock(page).locator(".qd-toolbar")).toHaveCSS("background-color", DARK_RAISED);
    // The dock's size is a custom property written through the CSSOM: a bare dock would have no height.
    const box = await dock(page).boundingBox();
    expect(box?.height ?? 0).toBeGreaterThan(100);

    await dock(page).getByRole("button", { name: "Lens" }).click();
    const overlayBox = page.locator(".qd-lens-host [data-qadi-lens]").first();
    await expect(overlayBox).toBeAttached();
    await expect(overlayBox).toHaveCSS("outline-style", "solid");
    await expect(page.locator(".qd-lens-legend")).toBeVisible();
    await expect(page.locator(".qd-lens-legend")).toHaveCSS("background-color", DARK_RAISED);

    expect(await policy.violations()).toEqual([]);
    expect(policy.errors).toEqual([]);
  });
});

/** The tag of the element a pointer at `point` would reach: what the document hit-tests there. */
const hitAt = (page: Page, point: { readonly x: number; readonly y: number }): Promise<string | undefined> =>
  page.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.tagName.toLowerCase(), point);

const centreOf = async (locator: Locator): Promise<{ readonly x: number; readonly y: number }> => {
  const box = await locator.boundingBox();
  if (box === null) throw new Error("the element has no box");
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
};

test.describe("a host modal dialog beside the dock (ADR-QD-242 addendum, Host modals)", () => {
  test("showModal() puts the dock behind the dialog's backdrop and out of reach; closing the dialog gives it back", async ({ page }) => {
    await page.goto("/");
    await expect(pill(page)).toBeVisible();
    const pillCentre = await centreOf(pill(page));
    expect(await hitAt(page, pillCentre), "before the dialog, the point is the dock's").toBe("div");

    await page.getByTestId("open-host-dialog").click();
    await expect(page.getByTestId("host-dialog")).toBeVisible();
    expect(await page.getByTestId("host-dialog").evaluate((node) => node.matches(":modal"))).toBe(true);

    // The pill is under the dialog's backdrop: the point hits the dialog, and a click there opens nothing.
    expect(await hitAt(page, pillCentre)).toBe("dialog");
    await page.mouse.click(pillCentre.x, pillCentre.y);
    await expect(dock(page)).toHaveCount(0);

    // The chord is a window listener and still toggles the dock's state from inside the dialog, but the open dock
    // is drawn under the backdrop and takes no pointer: the dialog is what a point on its tab hits.
    await page.keyboard.press(TOGGLE_CHORD);
    await expect(dock(page)).toHaveCount(1);
    const inspector = dock(page).getByRole("tab", { name: /^Inspector/ });
    const inspectorCentre = await centreOf(inspector);
    expect(await hitAt(page, inspectorCentre)).toBe("dialog");
    await page.mouse.click(inspectorCentre.x, inspectorCentre.y);
    await expect(inspector).toHaveAttribute("aria-selected", "false");

    // The escape is the host's own: close the dialog and the dock is operable again.
    await page.getByTestId("close-host-dialog").click();
    await expect(page.getByTestId("host-dialog")).toBeHidden();
    expect(await hitAt(page, inspectorCentre)).not.toBe("dialog");
    await inspector.click();
    await expect(inspector).toHaveAttribute("aria-selected", "true");
  });
});
