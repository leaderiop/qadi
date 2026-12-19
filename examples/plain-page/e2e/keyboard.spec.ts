/**
 * The keyboard, and the lens through a host's own shadow root, in a real browser (ADR-QD-242, DVISL-04, DVISL-07).
 *
 * Focus is read through the dock's root: the document's `activeElement` is the island's host, which says nothing
 * about which control holds focus. At every keyboard stop the focused element's computed outline is read, because
 * a stylesheet's text does not say what the browser draws. The lens is pointed at a marker inside a host widget's
 * open shadow root, which the page's own selectors cannot reach and the lens must descend into.
 */
import { expect, test } from "@playwright/test";
import { TOGGLE_CHORD, computed, dock, expectRing, focusedInDock, openDock, pill, showPill } from "./dock.ts";

test.describe("the toggle by code (DVISL-04)", () => {
  test("Alt+Shift+KeyQ opens the dock and collapses it again, and focus follows", async ({ page }) => {
    await page.goto("/");
    await showPill(page);
    await page.keyboard.press(TOGGLE_CHORD);
    await expect(dock(page)).toBeVisible();
    expect(await focusedInDock(page)).toMatchObject({ role: "tab", selected: "true" });

    await page.keyboard.press(TOGGLE_CHORD);
    await expect(dock(page)).toHaveCount(0);
    await expect(pill(page)).toBeVisible();
    expect(await focusedInDock(page)).toMatchObject({ focus: "pill" });
  });

  test("the chord is ignored inside a host input, and works again outside it", async ({ page }) => {
    await page.goto("/");
    await showPill(page);
    await page.getByTestId("host-input").focus();
    await page.keyboard.press(TOGGLE_CHORD);
    await expect(dock(page)).toHaveCount(0);
    await expect(pill(page)).toBeVisible();

    // The control: the same chord from outside the field opens it, so the refusal above was the field's.
    await page.getByTestId("host-input").blur();
    await page.keyboard.press(TOGGLE_CHORD);
    await expect(dock(page)).toBeVisible();
  });
});

/** The label of the tab that holds focus, which a tab states as its own text and its count. */
const focusedTab = async (page: Parameters<typeof focusedInDock>[0]): Promise<string> => {
  const who = await focusedInDock(page);
  expect(who?.role).toBe("tab");
  return who?.label ?? "";
};

test.describe("the tablist, the grid and the ring on every keyboard stop (DVISL-04)", () => {
  test("Tab reaches the pill, Enter opens, the tablist and the grid answer their keys, Enter inspects", async ({ page }) => {
    await page.goto("/");
    await showPill(page);
    // The last focusable thing before the dock in the page's order: Tab goes from it to the pill.
    await page.getByTestId("open-host-dialog").focus();
    await page.keyboard.press("Tab");
    expect(await focusedInDock(page)).toMatchObject({ focus: "pill" });
    await expectRing(page, "the pill");

    await page.keyboard.press("Enter");
    await expect(dock(page)).toBeVisible();
    expect(await focusedTab(page)).toMatch(/^Log/);
    await expectRing(page, "the selected tab after Enter on the pill");

    await page.keyboard.press("ArrowRight");
    expect(await focusedTab(page)).toMatch(/^Inspector/);
    await expect(dock(page).getByRole("tablist", { name: "Qadi devtools sections" }).getByRole("tab", { selected: true })).toHaveText(/^Inspector/);
    await expectRing(page, "the Inspector tab after ArrowRight");
    await page.keyboard.press("ArrowLeft");
    expect(await focusedTab(page)).toMatch(/^Log/);
    await page.keyboard.press("End");
    expect(await focusedTab(page)).toMatch(/^Guards/);
    await page.keyboard.press("Home");
    expect(await focusedTab(page)).toMatch(/^Log/);
    await expectRing(page, "the Log tab after Home");

    // Tab onward, ring at every stop, until focus lands on a row of the grid.
    let stops = 0;
    for (; stops < 40; stops += 1) {
      await page.keyboard.press("Tab");
      const who = await focusedInDock(page);
      expect(who, `Tab stop ${String(stops + 1)} is in the dock`).toBeDefined();
      await expectRing(page, `Tab stop ${String(stops + 1)} (${who?.tag ?? "?"} ${who?.label?.slice(0, 20) ?? ""})`);
      if (who?.role === "row") break;
    }
    const entered = await focusedInDock(page);
    expect(entered?.role, `a row of the grid is reached within ${String(stops + 1)} stops`).toBe("row");

    // The grid follows its newest row and Tab lands on it, so Ctrl+Home goes to the oldest before ArrowDown has room to move
    // (plain Home goes to the first row in view, which leaves room only for as many rows as the view shows).
    await page.keyboard.press("Control+Home");
    const first = await focusedInDock(page);
    expect(first?.role).toBe("row");
    const start = Number(first?.rowindex);
    expect(start).toBeLessThan(Number(entered?.rowindex));
    for (let press = 0; press < 5; press += 1) await page.keyboard.press("ArrowDown");
    const moved = await focusedInDock(page);
    expect(moved?.role).toBe("row");
    expect(Number(moved?.rowindex)).toBe(start + 5);
    await expectRing(page, "the roving row after five ArrowDown");

    await page.keyboard.press("Enter");
    await expect(dock(page).getByRole("tablist", { name: "Qadi devtools sections" }).getByRole("tab", { selected: true })).toHaveText(/^Inspector/);
  });

  test("Escape leaves the lens and returns focus to the Lens toggle, ringed", async ({ page }) => {
    await page.goto("/");
    await openDock(page);
    const lens = dock(page).getByRole("button", { name: "Lens" });
    await lens.focus();
    await page.keyboard.press("Enter");
    await expect(lens).toHaveAttribute("aria-pressed", "true");

    await page.keyboard.press("Escape");
    await expect(lens).toHaveAttribute("aria-pressed", "false");
    expect(await focusedInDock(page)).toMatchObject({ focus: "lens" });
    await expectRing(page, "the Lens toggle after Escape");
  });
});

test.describe("the lens through a host widget's open shadow root (DVISL-07)", () => {
  test("it outlines the marker, takes no pointer, and a pick's popover takes one", async ({ page }) => {
    await page.goto("/");
    await openDock(page);
    const marker = page.getByTestId("widget-marker");
    await expect(marker).toBeVisible();
    // No selector of the page's own reaches the marker: it lives only inside the widget's root.
    expect(await page.evaluate(() => document.querySelector('[data-testid="widget-marker"]'))).toBeNull();

    await dock(page).getByRole("button", { name: "Lens" }).click();
    const box = page.locator(".qd-lens-host [data-qadi-lens]");
    await expect(box).toHaveCount(1);

    // The box overlaps the marker's own rectangle.
    const markerRect = await marker.boundingBox();
    const boxRect = await box.boundingBox();
    expect(markerRect).not.toBeNull();
    expect(boxRect).not.toBeNull();
    if (markerRect === null || boxRect === null) return;
    const overlaps =
      boxRect.x < markerRect.x + markerRect.width &&
      markerRect.x < boxRect.x + boxRect.width &&
      boxRect.y < markerRect.y + markerRect.height &&
      markerRect.y < boxRect.y + boxRect.height;
    expect(overlaps, "the lens box overlaps the marker").toBe(true);

    // An Allowed guard is a solid 2 px outline, and nothing in the overlay takes a pointer.
    expect(await computed(box, "outline-style")).toBe("solid");
    expect(await computed(box, "outline-width")).toBe("2px");
    expect(await computed(box, "pointer-events")).toBe("none");
    expect(await computed(page.locator(".qd-lens-host .qd-lens-overlay"), "pointer-events")).toBe("none");
    // The host element itself computes the initial `auto` and has no area to catch a pointer with: its children are all fixed.
    expect(await page.locator(".qd-lens-host").evaluate((host) => {
      const rect = host.getBoundingClientRect();
      return [rect.width, rect.height];
    })).toEqual([0, 0]);
    expect(await computed(page.locator(".qd-lens-host .qd-lens-legend"), "pointer-events")).toBe("none");

    // A point inside the box answers the host's widget, not a node of the overlay.
    const centre = { x: markerRect.x + markerRect.width / 2, y: markerRect.y + markerRect.height / 2 };
    const hit = await page.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.tagName.toLowerCase(), centre);
    expect(hit).toBe("host-widget");

    // Picking the guard opens the popover, the one element that takes a pointer, in the overlay's root.
    await page.mouse.click(centre.x, centre.y);
    // The container is itself the dialog: it takes `role="dialog"` and its name while a pick is open.
    const popover = page.locator('.qd-lens-host .qd-lens-popover[role="dialog"]');
    await expect(popover).toBeVisible();
    expect(await computed(popover, "pointer-events")).toBe("auto");

    // Placed inside the viewport, and clear of the box it describes.
    const placed = await popover.boundingBox();
    const viewport = page.viewportSize();
    expect(placed).not.toBeNull();
    expect(viewport).not.toBeNull();
    if (placed === null || viewport === null) return;
    expect(placed.x).toBeGreaterThanOrEqual(0);
    expect(placed.y).toBeGreaterThanOrEqual(0);
    expect(placed.x + placed.width).toBeLessThanOrEqual(viewport.width);
    expect(placed.y + placed.height).toBeLessThanOrEqual(viewport.height);
    const covers =
      placed.x < markerRect.x + markerRect.width &&
      markerRect.x < placed.x + placed.width &&
      placed.y < markerRect.y + markerRect.height &&
      markerRect.y < placed.y + placed.height;
    expect(covers, "the popover leaves the marker uncovered").toBe(false);

    // Escape closes it and gives focus back to the toggle.
    await page.keyboard.press("Escape");
    await expect(popover).toHaveCount(0);
    expect(await focusedInDock(page)).toMatchObject({ focus: "lens" });
    await expectRing(page, "the Lens toggle after Escape closes the popover");
  });

  test("the lens box's halo ring is a computed box-shadow, so an outline stays legible over any host colour", async ({ page }) => {
    await page.goto("/");
    await openDock(page);
    await dock(page).getByRole("button", { name: "Lens" }).click();
    const box = page.locator(".qd-lens-host [data-qadi-lens]");
    await expect(box).toHaveCount(1);
    // `inset 0 0 0 1px <surface>`: a 1 px ring in the dock's own surface colour, whatever the page behind it is.
    const surface = await box.evaluate((node) => {
      const probe = document.createElement("span");
      probe.style.setProperty("color", "var(--qd-surface)");
      node.parentNode?.append(probe);
      const colour = getComputedStyle(probe).color;
      probe.remove();
      return colour;
    });
    expect(await computed(box, "box-shadow")).toBe(`${surface} 0px 0px 0px 1px inset`);
  });
});
