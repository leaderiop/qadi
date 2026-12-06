import type { Page } from "@playwright/test";
import { arch } from "../src/data/landing-content.js";
import { expect, test } from "./fixtures.ts";

/**
 * LAND-03: the landing's two moving regions are server-rendered, each has one pause control, and neither moves
 * under reduced motion. The spec runs against the built page, so it reads what a visitor with and without scripts gets.
 */

const archControl = (page: Page) => page.locator('[data-pause-for="arch-scenarios"]');

test.describe("without scripts", () => {
  test.use({ javaScriptEnabled: false });

  test("LAND-03: the architecture trace is in the HTML in full and its pause control stays hidden", async ({ page }) => {
    await page.goto("/", { waitUntil: "load" });
    await expect(page.locator("#arch-trace [data-arch-line]")).toHaveText(arch[0].trace.map(([text]) => text));
    await expect(page.locator("#arch-caption")).toHaveText(arch[0].caps[arch[0].caps.length - 1] ?? "");
    await expect(page.locator("#arch-diagram")).toContainText(arch[0].svc2[0]);
    await expect(archControl(page)).toBeHidden();
    await expect(archControl(page)).toHaveAttribute("hidden", "");
  });
});

test.describe("with reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("LAND-03: the architecture starts paused with the whole scenario shown, and the control reads Play", async ({ page }) => {
    await page.goto("/", { waitUntil: "load" });
    const control = page.getByRole("button", { name: "Play the decision scenarios" });
    await expect(control).toBeVisible();
    await expect(control).toHaveText("Play");
    const region = page.locator("#arch-region");
    await region.scrollIntoViewIfNeeded();
    const before = await region.innerText();
    await page.waitForTimeout(6000);
    expect(await region.innerText()).toBe(before);
    await expect(page.locator("#arch-trace [data-arch-line]")).toHaveText(arch[0].trace.map(([text]) => text));
  });

  test("LAND-03: a pin still switches the scenario, in full, while paused", async ({ page }) => {
    await page.goto("/", { waitUntil: "load" });
    await page.getByRole("button", { name: `Pin scenario: ${arch[1].label}` }).click();
    await expect(page.locator("#arch-trace [data-arch-line]")).toHaveText(arch[1].trace.map(([text]) => text));
    await expect(page.locator("#arch-caption")).toHaveText(arch[1].caps[arch[1].caps.length - 1] ?? "");
  });
});

test.describe("with motion allowed", () => {
  test.use({ reducedMotion: "no-preference" });

  test("LAND-03: the pause control renames itself, keeps focus and never carries aria-pressed", async ({ page }) => {
    await page.goto("/", { waitUntil: "load" });
    const control = page.getByRole("button", { name: "Pause the decision scenarios" });
    await expect(control).toBeVisible();
    await expect(control).toHaveText("Pause");
    await control.focus();
    await page.keyboard.press("Space");
    const paused = page.getByRole("button", { name: "Play the decision scenarios" });
    await expect(paused).toHaveText("Play");
    await expect(paused).toBeFocused();
    await expect(paused).not.toHaveAttribute("aria-pressed");
    await page.keyboard.press("Enter");
    await expect(page.getByRole("button", { name: "Pause the decision scenarios" })).toBeFocused();
  });

  test("LAND-03: the trace and caption announce themselves only after a pin, and the pins carry aria-pressed", async ({ page }) => {
    await page.goto("/", { waitUntil: "load" });
    const trace = page.locator("#arch-trace");
    const caption = page.locator("#arch-caption");
    await expect(trace).not.toHaveAttribute("aria-live");
    await expect(caption).not.toHaveAttribute("aria-live");
    const pin = page.getByRole("button", { name: `Pin scenario: ${arch[1].label}` });
    await expect(pin).toHaveAttribute("aria-pressed", "false");
    await pin.click();
    await expect(pin).toHaveAttribute("aria-pressed", "true");
    await expect(trace).toHaveAttribute("aria-live", "polite");
    await expect(caption).toHaveAttribute("aria-live", "polite");
    await pin.click();
    await expect(pin).toHaveAttribute("aria-pressed", "false");
    await expect(trace).not.toHaveAttribute("aria-live");
  });
});
