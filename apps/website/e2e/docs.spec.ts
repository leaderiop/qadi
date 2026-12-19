import { expect, test, withoutHitArea44 } from "./fixtures.ts";

/**
 * LEARN-05 and NPMD-02 on the docs pages that carry the install block: the package-manager tabs stay in sync across
 * pages, every copy button and tab is a 44px target, no terminal frame draws its window dots, and a keyboard focus on
 * a tab is the Seal Gold ring. Every wait is a web-first `expect`.
 */

const CORE = "/docs/packages/core/";
const PROMISE = "/docs/packages/promise/";

test.describe("the install tabs (LEARN-05)", () => {
  test("LEARN-05: choosing bun on one package page leaves bun selected on another", async ({ page }) => {
    await page.goto(CORE);
    const installTabs = page.locator(".pkg-install");
    await installTabs.getByRole("tab", { name: "bun" }).click();
    await expect(installTabs.getByRole("tab", { name: "bun" })).toHaveAttribute("aria-selected", "true");
    await expect(installTabs.locator('[role="tabpanel"]:not([hidden]) .copy button')).toHaveAttribute(
      "data-code",
      'bun add @qadi/core "effect@^4.0.0"',
    );
    await page.goto(PROMISE);
    const next = page.locator(".pkg-install");
    await expect(next.getByRole("tab", { name: "bun" })).toHaveAttribute("aria-selected", "true");
    await expect(next.locator('[role="tabpanel"]:not([hidden]) .copy button')).toHaveAttribute(
      "data-code",
      'bun add @qadi/promise "effect@^4.0.0"',
    );
  });

  test("LEARN-05: the install block is a group named by its caption", async ({ page }) => {
    await page.goto(CORE);
    await expect(page.getByRole("group", { name: "Install @qadi/core" })).toBeVisible();
  });
});

test.describe("code frames (LEARN-05)", () => {
  test("LEARN-05: the copy button is at least 44 by 44", async ({ page }) => {
    await page.goto(CORE);
    const box = await page.locator(".pkg-install .copy button").first().boundingBox();
    expect(box?.width).toBeGreaterThanOrEqual(44);
    expect(box?.height).toBeGreaterThanOrEqual(44);
  });

  test("LEARN-05: no terminal frame draws its window dots", async ({ page }) => {
    await page.goto(CORE);
    const headers = page.locator(".frame.is-terminal .header");
    expect(await headers.count()).toBeGreaterThan(0);
    const displays = await headers.evaluateAll((all) => all.map((header) => getComputedStyle(header, "::before").display));
    expect(displays.every((display) => display === "none")).toBe(true);
  });

  test("LEARN-05: a keyboard focus on a tab is the Seal Gold ring", async ({ page }) => {
    await page.goto(CORE);
    await page.keyboard.press("Tab");
    const tab = page.locator('.pkg-install [role="tab"][aria-selected="true"]');
    await tab.focus();
    const [ring, gold] = await tab.evaluate((element) => {
      const probe = document.createElement("span");
      probe.style.color = "var(--qadi-seal-gold)";
      document.body.append(probe);
      const colour = getComputedStyle(probe).color;
      probe.remove();
      return [getComputedStyle(element).outlineColor, colour];
    });
    expect(ring).toBe(gold);
  });
});

test.describe("targets of 44px (LEARN-05)", () => {
  for (const width of [360, 1440]) {
    test(`LEARN-05: the tabs and copy buttons of a package page hit-test whole at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      for (const path of [CORE, PROMISE]) {
        await page.goto(path);
        const controls = page.locator('.pkg-install [role="tab"]:visible, .pkg-install .copy button:visible');
        expect(await controls.count()).toBeGreaterThan(0);
        expect(await withoutHitArea44(controls), path).toEqual([]);
      }
    });
  }
});
