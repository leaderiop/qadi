/**
 * The Policies tab's explorer toolbar is one line in the default bottom dock at a 1280 px viewport, and its reason stays
 * beside its button in a narrow side dock (ADR-QD-247, DVPOL-03, DVPOL-05).
 *
 * The toolbar holds three groups, and the `Diff` reason belongs to the view group, so a wrapped toolbar costs the policy a
 * second 32 px line and can strand the reason from the button it explains (124's top review blocker). The height is read
 * in a real browser because a stylesheet's text does not say how its items wrap: with no draft (the reason shown), with a
 * draft held (the reason gone), and with coverage on. The draft is held through the JSON view, because this page's one
 * policy has nothing for `simplify` to rewrite. The side dock is placed through the toolbar's own placement control and
 * sized by dragging the separator, which `Resize dock` states in its own `aria-valuenow`.
 */
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { dock, openDock } from "./dock.ts";

test.use({ viewport: { width: 1280, height: 800 } });

/** One control row: a `.qd-button`'s minimum height. */
const ONE_LINE = 32;

const REASON = "Needs a draft or a second revision.";

const toolbar = (page: Page) => dock(page).locator(".qd-explorer-toolbar");

const height = (page: Page): Promise<number> => toolbar(page).evaluate((node) => node.getBoundingClientRect().height);

/** Opens the dock on the Policies tab, whose tree is the explorer's default view. */
const openPolicies = async (page: Page): Promise<void> => {
  await page.goto("/");
  await openDock(page);
  await dock(page).getByRole("tab", { name: /^Policies/ }).click();
  await expect(toolbar(page)).toBeVisible();
};

/** Holds a draft: the shown policy's JSON with its action changed, loaded from the JSON view, then back to the tree. */
const holdDraft = async (page: Page): Promise<void> => {
  await dock(page).getByRole("button", { name: "JSON", exact: true }).click();
  const json = dock(page).getByRole("textbox", { name: "Policy JSON" });
  const text = await json.inputValue();
  expect(text, "the page's policy asks doc:read").toContain("read");
  await json.fill(text.replaceAll("read", "write"));
  await dock(page).getByRole("button", { name: "load", exact: true }).click();
  await dock(page).getByRole("button", { name: "Tree", exact: true }).click();
  await expect(dock(page).getByRole("button", { name: "Diff", exact: true })).not.toHaveAttribute("aria-disabled", "true");
};

test.describe("the Policies toolbar in the bottom dock (BEH-QD-1009, BEH-QD-1016)", () => {
  test("is one control row high with no draft, with a draft held and with coverage on, and the reason sits on the segment's own line", async ({
    page,
  }) => {
    await openPolicies(page);

    expect(await height(page), "no draft").toBe(ONE_LINE);
    const reason = toolbar(page).locator(".qd-explorer-reason");
    await expect(reason).toHaveText(REASON);
    const diff = dock(page).getByRole("button", { name: "Diff", exact: true });
    const [button, reasonBox] = await Promise.all([diff.boundingBox(), reason.boundingBox()]);
    // The reason lies within the Diff segment's row and starts to the right of the button.
    expect(reasonBox?.y).toBeGreaterThanOrEqual((button?.y ?? Infinity) - 1);
    expect((reasonBox?.y ?? Infinity) + (reasonBox?.height ?? Infinity)).toBeLessThanOrEqual((button?.y ?? 0) + (button?.height ?? 0) + 1);
    expect(reasonBox?.x).toBeGreaterThan((button?.x ?? Infinity) + (button?.width ?? 0));

    const coverage = dock(page).getByRole("button", { name: "Coverage", exact: true });
    await coverage.click();
    await expect(coverage).toHaveAttribute("aria-pressed", "true");
    await expect(dock(page).getByTestId("qadi-coverage")).toBeVisible();
    expect(await height(page), "coverage on, no draft").toBe(ONE_LINE);
    await coverage.click();

    await holdDraft(page);
    await expect(reason).toHaveCount(0);
    expect(await height(page), "a draft held").toBe(ONE_LINE);

    await coverage.click();
    await expect(dock(page).getByTestId("qadi-coverage")).toBeVisible();
    expect(await height(page), "a draft held and coverage on").toBe(ONE_LINE);
  });

  test.describe("with the dock placed right at 280 px", () => {
    test("the reason is under the segment, within the view group", async ({ page }) => {
      await openPolicies(page);
      await dock(page).getByRole("button", { name: "Dock to the right" }).click();
      const separator = dock(page).getByRole("separator", { name: "Resize dock" });
      await expect(separator).toHaveAttribute("aria-orientation", "vertical");
      // Dragging to x = 1280 - 280 sizes the dock to exactly 280 (the pointer's distance from the right edge).
      const at = await separator.boundingBox();
      if (at === null) throw new Error("the separator has no box");
      await page.mouse.move(at.x + at.width / 2, at.y + at.height / 2);
      await page.mouse.down();
      await page.mouse.move(1280 - 280, at.y + at.height / 2, { steps: 4 });
      await page.mouse.up();
      await expect(separator).toHaveAttribute("aria-valuenow", "280");
      expect((await dock(page).boundingBox())?.width, "the dock is 280 px wide").toBe(280);

      const reason = toolbar(page).locator(".qd-explorer-reason");
      await expect(reason).toHaveText(REASON);
      const [segment, group, reasonBox] = await Promise.all([
        toolbar(page).locator(".qd-explorer-views .qd-segment").boundingBox(),
        toolbar(page).locator(".qd-explorer-views").boundingBox(),
        reason.boundingBox(),
      ]);
      expect(reasonBox?.y, "the reason's top is at or below the segment's bottom").toBeGreaterThanOrEqual((segment?.y ?? Infinity) + (segment?.height ?? Infinity) - 1);
      expect(reasonBox?.x, "the reason starts within the view group").toBeGreaterThanOrEqual((group?.x ?? Infinity) - 1);
      expect(reasonBox?.x, "the reason starts within the view group").toBeLessThanOrEqual((group?.x ?? 0) + (group?.width ?? 0));
    });
  });
});
