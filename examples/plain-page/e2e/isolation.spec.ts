/**
 * Style isolation, both ways, on a page that resets every element (ADR-QD-242, DVISL-03).
 *
 * The host stylesheet is `* { all: unset; color: red !important; box-sizing: content-box }`, a custom
 * property named like a dock token and a 30 px root. Three claims need an engine: the dock's computed
 * styles equal a reference captured on the same page without the stylesheet, a host element's computed
 * styles are the same before and after the dock mounts, and at a 320 px viewport no panel but the
 * tablist scrolls sideways. The computed values a stylesheet text cannot prove are read here too.
 */
import { expect, test } from "@playwright/test";
import type { Locator, Page } from "@playwright/test";
import { dock, dockHost, grid, openDock, pill, showPill } from "./dock.ts";

/** The properties the dock states for itself and a host could change: text, box model, colour. */
const PROPERTIES = [
  "font-family",
  "font-size",
  "font-weight",
  "color",
  "line-height",
  "box-sizing",
  "background-color",
  "padding-left",
  "border-top-width",
  "display",
] as const;

const read = (locator: Locator): Promise<Record<string, string>> =>
  locator.first().evaluate((node, names) => {
    const style = getComputedStyle(node);
    return Object.fromEntries(names.map((name) => [name, style.getPropertyValue(name)]));
  }, PROPERTIES);

/** The pill, then, once the dock is open, a tab, a grid row and the status strip. */
const readDock = async (page: Page): Promise<Record<string, Record<string, string>>> => {
  await showPill(page);
  const collapsed = await read(pill(page));
  await openDock(page);
  const row = grid(page).locator('[role="row"][aria-rowindex]:not([aria-rowindex="1"])');
  await expect(row.first()).toBeVisible();
  return {
    pill: collapsed,
    tab: await read(dock(page).getByRole("tablist", { name: "Qadi devtools sections" }).getByRole("tab", { selected: true })),
    row: await read(row),
    strip: await read(dock(page).locator(".qd-strip")),
  };
};

test.describe("a hostile host and the dock leave each other's styles alone (DVISL-03)", () => {
  test("the dock's computed styles equal a reference captured without the hostile stylesheet", async ({ page }) => {
    await page.goto("/?hostile=off");
    const reference = await readDock(page);
    // The reference is a real read and not an empty one: the pill has its own 12 px and 36 px-high look.
    expect(reference["pill"]?.["font-size"]).toBe("12px");

    await page.goto("/");
    // The stylesheet is on this page: the host's own heading is reset and carries the forced colour.
    await expect(page.getByTestId("host-heading")).toHaveCSS("color", "rgb(255, 0, 0)");
    await expect(page.getByTestId("host-paragraph")).toHaveCSS("display", "inline");
    expect(await readDock(page)).toEqual(reference);
  });

  test("a host element's computed styles are the same before and after the dock mounts", async ({ page }) => {
    await page.goto("/?mount=button");
    const paragraph = page.getByTestId("host-paragraph");
    const heading = page.getByTestId("host-heading");
    const all = (locator: Locator): Promise<Record<string, string>> =>
      locator.evaluate((node) => {
        const style = getComputedStyle(node);
        return Object.fromEntries(Array.from(style, (name) => [name, style.getPropertyValue(name)]));
      });
    const before = { paragraph: await all(paragraph), heading: await all(heading) };
    expect(before.paragraph["font-size"]).toBe("30px");
    await expect(pill(page)).toHaveCount(0);

    await page.getByTestId("mount-dock").click();
    await openDock(page);
    // Open as well as collapsed: the dock draws, and the page's styles stay as they were.
    expect({ paragraph: await all(paragraph), heading: await all(heading) }).toEqual(before);
    await expect(page.locator("style")).toHaveCount(0);
  });

  test("the pill, the open dock and the bottom separator compute what the stylesheet states", async ({ page }) => {
    await page.goto("/");
    await showPill(page);
    await expect(pill(page)).toHaveCSS("position", "fixed");
    await expect(pill(page)).toHaveCSS("height", "36px");

    await openDock(page);
    await expect(dock(page)).toHaveCSS("position", "fixed");
    await expect(dock(page).getByRole("separator", { name: "Resize dock" })).toHaveCSS("cursor", "ns-resize");
  });
});

/**
 * Elements of the dock's root that scroll sideways (other than the two tablists, which are allowed to) and the dock body's overflow.
 *
 * The Inspector's five sub-views no longer fit 320 px, so its sub-view tablist scrolls in its own box (ADR-QD-247, owner approval
 * of 2026-12-08, the second round's change 5).
 */
const sidewaysScrollers = (page: Page): Promise<{ readonly scrollers: ReadonlyArray<string>; readonly body: { readonly scroll: number; readonly client: number } }> =>
  dockHost(page).evaluate((host) => {
    const root = host.shadowRoot;
    if (root === null) throw new Error("the dock's root is not open");
    const scrollers = Array.from(root.querySelectorAll("*"))
      .filter((node) => node.closest(".qd-tablist") === null && node.closest(".qd-subtabs") === null)
      .filter((node) => ["auto", "scroll"].includes(getComputedStyle(node).overflowX) && node.scrollWidth > node.clientWidth)
      .map((node) => `${node.tagName.toLowerCase()}.${node.className} ${node.scrollWidth} > ${node.clientWidth}`);
    const body = root.querySelector(".qd-dock-body");
    if (body === null) throw new Error("the open dock has no body");
    return { scrollers, body: { scroll: body.scrollWidth, client: body.clientWidth } };
  });

test.describe("at a 320 px viewport nothing but the tablists scroll sideways (DVISL-05)", () => {
  test.use({ viewport: { width: 320, height: 640 } });

  test("on each of the eleven tabs, with a 300-character resource id in the log", async ({ page }) => {
    await page.goto("/");
    await openDock(page);
    const tabs = dock(page).getByRole("tablist", { name: "Qadi devtools sections" }).getByRole("tab");
    await expect(tabs).toHaveCount(11);
    // The log holds records whose resource id is 300 characters, so wrapping is exercised and not assumed.
    await expect(grid(page)).toContainText("long-resource-");
    // Inspecting a row with the long id gives the Inspector a decision to wrap too. By key and not by pointer: at this
    // width the dock's own toolbars leave the grid a sliver that the page's own pointer targets sit over.
    await grid(page).locator('[role="row"]', { hasText: "long-resource-" }).first().focus();
    await page.keyboard.press("Enter");
    await expect(dock(page).getByRole("tablist", { name: "Qadi devtools sections" }).getByRole("tab", { selected: true })).toHaveText(/^Inspector/);

    const names: Array<string> = [];
    for (let index = 0; index < 11; index += 1) {
      const tab = tabs.nth(index);
      await tab.click();
      await expect(tab).toHaveAttribute("aria-selected", "true");
      names.push((await tab.textContent()) ?? "");
      const found = await sidewaysScrollers(page);
      expect(found.scrollers, `${names[index]}: elements scrolling sideways`).toEqual([]);
      expect(found.body.scroll, `${names[index]}: the dock body's scrollWidth`).toBe(found.body.client);
    }
    expect(new Set(names).size).toBe(11);
  });
});
