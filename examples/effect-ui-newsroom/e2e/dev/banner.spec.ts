/**
 * The sandbox banner and the Sandbox tab's widths, in a development build that binds the sandbox (ADR-QD-248, BEH-QD-1038,
 * INV-QD-501, T-126-19).
 *
 * Only a host that hands the dock a sandbox can turn it on, so these pins run here and not on the plain page, whose build has
 * none: the banner's place against the dock (UI-SPEC pin 4), its resistance to a host's own `!important` rules, the Log toolbar
 * with the sandbox lane present, and the Sandbox tab's real subject select inside a 280 px side dock.
 */
import { expect, test } from "@playwright/test";
import type { Locator, Page } from "@playwright/test";
import { ARTICLE, banner, bannerHost, dock, openSandbox, openedDock, signIn, startAs, tab } from "./dock.ts";

test.use({ viewport: { width: 1280, height: 800 } });

const EDITOR = "any subject holding role editor";

/** One control row: a `.qd-button`'s minimum height. */
const ONE_LINE = 32;

/** The article page for the editor, the dock open, and the sandbox started as an editor role. */
const sandboxed = async (page: Page): Promise<void> => {
  await signIn(page, "editor");
  await page.goto(ARTICLE);
  await expect(page.getByTestId("publish-button")).toBeVisible({ timeout: 20_000 });
  await openedDock(page);
  await startAs(page, EDITOR);
};

const boxOf = async (locator: Locator): Promise<{ readonly x: number; readonly y: number; readonly width: number; readonly height: number }> => {
  const box = await locator.boundingBox();
  if (box === null) throw new Error("the element has no box");
  return box;
};

/** Places the dock right and drags its separator until it is `width` px wide, which the separator states. */
const placeRight = async (page: Page, width: number): Promise<void> => {
  await dock(page).getByRole("button", { name: "Dock to the right" }).click();
  const separator = dock(page).getByRole("separator", { name: "Resize dock" });
  await expect(separator).toHaveAttribute("aria-orientation", "vertical");
  const at = await boxOf(separator);
  await page.mouse.move(at.x + at.width / 2, at.y + at.height / 2);
  await page.mouse.down();
  await page.mouse.move(1280 - width, at.y + at.height / 2, { steps: 4 });
  await page.mouse.up();
  await expect(separator).toHaveAttribute("aria-valuenow", String(width));
  expect((await boxOf(dock(page))).width, `the dock is ${String(width)} px wide`).toBe(width);
};

/** The elements of `panel` that pass `edge`, outside the grid box's own scroller. */
const pastTheEdge = (panel: Locator, edge: number): Promise<ReadonlyArray<string>> =>
  panel.evaluate((node, right) => {
    const past: Array<string> = [];
    for (const inner of node.querySelectorAll("*")) {
      const rect = inner.getBoundingClientRect();
      if (rect.width === 0 && rect.height === 0) continue;
      if (rect.right > right + 0.5) past.push(`${inner.tagName.toLowerCase()}.${inner.className} right=${String(rect.right)}`);
    }
    return past;
  }, edge);

test.describe("the sandbox banner (UI-SPEC pin 4)", () => {
  test("covers the top edge, and the dock yields to it in the bottom placement at its bound and in the right placement", async ({ page }) => {
    await sandboxed(page);
    const bar = await boxOf(bannerHost(page));
    expect(bar.y, "the banner's top").toBe(0);
    expect(bar.height).toBeGreaterThan(0);
    const foot = bar.y + bar.height;

    // The bottom placement resized to its bound: the separator is dragged to the top of the viewport.
    const separator = dock(page).getByRole("separator", { name: "Resize dock" });
    const grip = await boxOf(separator);
    await page.mouse.move(grip.x + grip.width / 2, grip.y + grip.height / 2);
    await page.mouse.down();
    await page.mouse.move(grip.x + grip.width / 2, 0, { steps: 6 });
    await page.mouse.up();
    const tall = await boxOf(dock(page));
    expect(tall.y, "the dock resized to its bound starts at or below the banner's foot").toBeGreaterThanOrEqual(foot - 0.5);
    expect(tall.height, "and it was resized: the control, taller than the default 320").toBeGreaterThan(320);

    await dock(page).getByRole("button", { name: "Dock to the right" }).click();
    await expect(dock(page).getByRole("separator", { name: "Resize dock" })).toHaveAttribute("aria-orientation", "vertical");
    const right = await boxOf(dock(page));
    expect(right.y, "a side dock starts where the banner ends").toBeCloseTo(foot, 0);
    expect((await boxOf(bannerHost(page))).y, "the banner's top, the dock placed right").toBe(0);
  });

  test("stays visible under a host's own rules: body > * hidden and div transparent, both !important", async ({ page }) => {
    await sandboxed(page);
    await page.addStyleTag({
      content: "body > * { visibility: hidden !important } div { opacity: 0 !important }",
    });

    // The control: the page's own content sits under `body > *`, so the rules do reach what they name.
    await expect(page.getByTestId("publish-button")).toBeHidden();

    const host = bannerHost(page);
    const seen = await host.evaluate((node) => {
      const style = getComputedStyle(node);
      const rect = node.getBoundingClientRect();
      return {
        visibility: style.visibility,
        opacity: style.opacity,
        display: style.display,
        top: rect.top,
        onTop: document.elementFromPoint(rect.left + rect.width / 2, Math.min(rect.top + 4, rect.bottom - 1)) === node,
      };
    });
    expect(seen).toEqual({ visibility: "visible", opacity: "1", display: "block", top: 0, onTop: true });
    await expect(banner(page)).toBeVisible();
    // Its button is reachable through the hostile page, and ends the sandbox.
    await banner(page).getByRole("button", { name: "Reset sandbox" }).click();
    await expect(bannerHost(page)).toHaveCount(0);
  });
});

test.describe("the Log toolbar with the sandbox lane present (UI-SPEC widths)", () => {
  test("is one control row at 1280 by 320, with the source segment in it, in both sources", async ({ page }) => {
    await sandboxed(page);
    await tab(page, /^Log/).click();
    const toolbar = dock(page).locator(".qd-log-toolbar");
    await expect(dock(page).getByTestId("qadi-log-source")).toBeVisible();
    const box = await boxOf(dock(page));
    expect([box.width, box.height], "the default bottom dock").toEqual([1280, 320]);
    const height = (): Promise<number> => toolbar.evaluate((node) => node.getBoundingClientRect().height);
    expect(await height(), "the Page source, no row selected").toBe(ONE_LINE);

    await dock(page).getByRole("grid").getByRole("row").nth(1).click();
    await tab(page, /^Log/).click();
    expect(await height(), "the Page source, a row selected").toBe(ONE_LINE);

    await dock(page).getByTestId("qadi-log-source").getByRole("button", { name: /^Sandbox lane/ }).click();
    expect(await height(), "the Sandbox lane source").toBe(ONE_LINE);
  });
});

test.describe("the Sandbox tab in a 280 px side dock (UI-SPEC widths)", () => {
  test("no element of the tab passes the dock's right edge, with a subject whose name is longer than the dock", async ({ page }) => {
    await signIn(page, "editor");
    await page.goto(ARTICLE);
    await expect(page.getByTestId("publish-button")).toBeVisible({ timeout: 20_000 });
    await openedDock(page);
    await placeRight(page, 280);
    const edge = (await boxOf(dock(page))).x + 280;
    const panel = await openSandbox(page);

    // The real select holds the page's subjects; a typed subject with a long id is its widest option.
    const select = dock(page).getByTestId("qadi-sandbox-subject");
    await dock(page).getByTestId("qadi-sandbox-another").click();
    await select.selectOption({ label: "Type a subject" });
    await dock(page).getByTestId("qadi-sandbox-subject-id").fill(`a-subject-whose-name-is-longer-than-the-whole-280-px-dock-could-hold-${"x".repeat(60)}`);
    const reach = await select.evaluate((node) => node.getBoundingClientRect().right);
    expect(reach, "the real select stays inside the dock").toBeLessThanOrEqual(edge + 0.5);
    expect(await pastTheEdge(panel, edge), "the Sandbox tab, off").toEqual([]);

    await startAs(page, EDITOR);
    expect(await pastTheEdge(panel, edge), "the Sandbox tab, on").toEqual([]);
    expect(await dock(page).getByTestId("qadi-sandbox").evaluate((node) => node.scrollWidth <= node.clientWidth), "the tab never scrolls sideways").toBe(true);
  });
});
