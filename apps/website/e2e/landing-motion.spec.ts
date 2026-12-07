import type { Page } from "@playwright/test";
import { LANDING_BUDGET } from "../src/data/landing-budget.js";
import { arch, lines, stepInfo } from "../src/data/landing-content.js";
import { expect, test } from "./fixtures.ts";

/**
 * LAND-03: the landing's two moving regions are server-rendered, each has one pause control, and neither moves
 * under reduced motion. The spec runs against the built page, so it reads what a visitor with and without scripts gets.
 */

const archControl = (page: Page) => page.locator('[data-pause-for="arch-scenarios"]');
const heroControl = (page: Page) => page.locator('[data-pause-for="hero-walkthrough"]');

/** The hero listing as the data states it, one string per source line. */
const heroLines = lines.map((line) => line.t.map(([text]) => text).join(""));
const litCount = (step: number) => lines.filter((line) => line.s === step).length;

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

test.describe("without scripts, the hero", () => {
  test.use({ javaScriptEnabled: false });

  test("LAND-01: the hero listing and the first step's caption are in the HTML, with no caret", async ({ page }) => {
    await page.goto("/", { waitUntil: "load" });
    await expect(page.locator(".hero-code .line")).toHaveCount(lines.length);
    expect(await page.locator(".hero-code .line").allTextContents()).toStrictEqual(heroLines);
    await expect(page.locator("#cap-title")).toHaveText(stepInfo[0].title);
    await expect(page.locator("#cap-body")).toHaveText(stepInfo[0].body);
    await expect(page.locator(".hero-code .line[data-lit]")).toHaveCount(litCount(1));
    await expect(page.locator('[style*="blink"]')).toHaveCount(0);
    await expect(heroControl(page)).toBeHidden();
  });
});

/** The animations still running on the page that never end. */
const endless = (page: Page) =>
  page.evaluate(() => document.getAnimations().filter((animation) => animation.effect?.getComputedTiming().iterations === Infinity).length);

test.describe("the landing's motion budget", () => {
  test.use({ reducedMotion: "no-preference" });

  test("LAND-03: exactly the named regions exist, each with one pause control", async ({ page }) => {
    await page.goto("/", { waitUntil: "load" });
    const names = await page.locator("[data-animated-region]").evaluateAll((els) => els.map((el) => el.getAttribute("data-animated-region")));
    expect(names).toStrictEqual([...LANDING_BUDGET.regions]);
    for (const name of LANDING_BUDGET.regions) await expect(page.locator(`[data-pause-for="${name}"]`)).toHaveCount(1);
  });

  test("LAND-03: no animation runs forever at load or six seconds later", async ({ page }) => {
    await page.goto("/", { waitUntil: "load" });
    expect(await endless(page)).toBe(0);
    await page.waitForTimeout(6000);
    expect(await endless(page)).toBe(0);
  });
});

test.describe("with reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("LAND-03: both controls read Play and nothing runs forever", async ({ page }) => {
    await page.goto("/", { waitUntil: "load" });
    for (const name of LANDING_BUDGET.regions) await expect(page.locator(`[data-pause-for="${name}"]`)).toHaveText("Play");
    expect(await endless(page)).toBe(0);
  });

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

  test("LAND-03: the hero walkthrough starts paused on step 1 and the control reads Play", async ({ page }) => {
    await page.goto("/", { waitUntil: "load" });
    await expect(page.getByRole("button", { name: "Play the code walkthrough" })).toHaveText("Play");
    await page.locator("#hero-walkthrough").scrollIntoViewIfNeeded();
    await page.waitForTimeout(6000);
    await expect(page.locator("#cap-title")).toHaveText(stepInfo[0].title);
    await expect(page.locator(".hero-code .line[data-lit]")).toHaveCount(litCount(1));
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

  test("LAND-03: turning reduced motion on while the page is open pauses both regions", async ({ page }) => {
    await page.goto("/", { waitUntil: "load" });
    for (const name of LANDING_BUDGET.regions) await expect(page.locator(`[data-pause-for="${name}"]`)).toHaveText("Pause");
    await page.emulateMedia({ reducedMotion: "reduce" });
    for (const name of LANDING_BUDGET.regions) await expect(page.locator(`[data-pause-for="${name}"]`)).toHaveText("Play");
    // Turning it off again leaves them paused: pressing play is the visitor's choice.
    await page.emulateMedia({ reducedMotion: "no-preference" });
    for (const name of LANDING_BUDGET.regions) await expect(page.locator(`[data-pause-for="${name}"]`)).toHaveText("Play");
  });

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

  test("LAND-03: a click on each pause control pauses its region and a second click resumes it", async ({ page }) => {
    await page.goto("/", { waitUntil: "load" });
    for (const name of LANDING_BUDGET.regions) {
      const control = page.locator(`[data-pause-for="${name}"]`);
      await expect(control).toHaveText("Pause");
      await control.click();
      await expect(control).toHaveText("Play");
      await control.click();
      await expect(control).toHaveText("Pause");
    }
  });

  test("LAND-03: pressing a step lights it, pauses the walkthrough and leaves the control without aria-pressed", async ({ page }) => {
    await page.goto("/", { waitUntil: "load" });
    await expect(page.getByRole("button", { name: "Pause the code walkthrough" })).toHaveText("Pause");
    const step3 = page.getByRole("button", { name: `Go to step 3: ${stepInfo[2].title}` });
    await step3.click();
    await expect(step3).toHaveAttribute("aria-current", "step");
    await expect(page.locator(".step-dot[aria-current]")).toHaveCount(1);
    await expect(page.locator("#cap-title")).toHaveText(stepInfo[2].title);
    await expect(page.locator(".hero-code .line[data-lit]")).toHaveCount(litCount(3));
    const paused = page.getByRole("button", { name: "Play the code walkthrough" });
    await expect(paused).toHaveText("Play");
    await expect(paused).not.toHaveAttribute("aria-pressed");
    await expect(page.locator("#cap-body")).not.toHaveAttribute("aria-live");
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
