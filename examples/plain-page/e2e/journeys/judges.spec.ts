/**
 * The journeys' judge is seen failing: each check of `support/Journey.ts` rejects a fault planted for it (DVVER-01).
 *
 * A judge that never fails passes any page, so each check is first seen to pass on the clean page and then to reject the
 * one fault it exists for: focus dropped to the document's body, the ring taken off the focused element, the focused element
 * moved out of its scroller's box, an inline `<style>` the page's strict policy refuses, and one trusted pointer press. The pointer press below is the only pointer any journey uses.
 * The axe scan's measured contrast over a gradient is seen to accept a tab as drawn and to refuse one planted too faint. Its
 * two edge measurements are seen to accept the cut they exist for and to refuse one with another layer over it, and a node a
 * scroller holds out of view is seen decided in view, and refused there when it is planted too faint.
 * An excuse (`Journey.excuse`, for a failure the ledger holds open) is seen to excuse its one line and leave the rest judged.
 *
 * Each page carries the probe's cookie, as every journey's does: without it the development build's diagnostics read is
 * refused with a 403, which the console reports as an error and `finish` would rightly reject.
 */
import { TOGGLE_CHORD, allowProbe, dock, pill } from "../dock.ts";
import type { Page } from "@playwright/test";
import { DOCK_ROOT, cutByAncestorEdge, cutByScrollEdge, measuredContrast, obscuredIn, violationsIn } from "../support/Axe.ts";
import { expect, test } from "../support/Fixture.ts";
import { startJourney } from "../support/Journey.ts";

test.use({ backlog: 0 });

/** One element a plant creates (with `parent`, the id of its parent or `body`) or restyles (without), styled through the CSSOM. */
interface Planted {
  readonly id: string;
  readonly parent?: string;
  readonly text?: string;
  readonly style: Readonly<Record<string, string>>;
}

/**
 * Plants elements in the page's own document, styled through the CSSOM, which the page's strict policy does not govern. Each
 * property is set `!important` and a created element is a block, over the page's rude reset (`all: unset` and a forced colour,
 * `src/hostile.css`).
 */
const plant = (page: Page, elements: ReadonlyArray<Planted>): Promise<void> =>
  page.evaluate((all) => {
    for (const { id, parent, text, style } of all) {
      let element = document.getElementById(id);
      if (element === null) {
        element = document.createElement(text === undefined ? "div" : "p");
        element.id = id;
        if (text !== undefined) element.textContent = text;
        element.style.setProperty("display", "block", "important");
        (parent === "body" || parent === undefined ? document.body : document.getElementById(parent))?.append(element);
      }
      for (const [name, value] of Object.entries(style)) element.style.setProperty(name, value, "important");
    }
  }, elements);

test.describe("the journey judge rejects what it exists to catch (DVVER-01)", () => {
  test("step rejects focus dropped from the dock to the document's body", async ({ page }) => {
    const journey = await startJourney(page);
    await allowProbe(page);
    await page.goto("/");
    if (test.info().project.name === "development") await expect(pill(page)).toBeVisible();
    await page.keyboard.press(TOGGLE_CHORD);
    await expect(dock(page)).toBeVisible();
    await journey.step("the selected tab, before the fault");

    // The fault: the dock's focused element lets focus go, so the document's body holds it.
    await page.evaluate(() => {
      const active = document.querySelector("#dock-mount > div")?.shadowRoot?.activeElement;
      if (active instanceof HTMLElement) active.blur();
    });
    expect(await page.evaluate(() => document.activeElement === document.body)).toBe(true);
    await expect(journey.step("after the fault")).rejects.toThrow(/focus is on an element of the dock root/);
  });

  test("step rejects a focused element without the ring, and one moved out of its scroller's box", async ({ page }) => {
    const journey = await startJourney(page);
    await allowProbe(page);
    await page.goto("/");
    if (test.info().project.name === "development") await expect(pill(page)).toBeVisible();
    await page.keyboard.press(TOGGLE_CHORD);
    await expect(dock(page)).toBeVisible();
    await journey.step("the selected tab, before the faults");

    // Each fault is written through the CSSOM onto the focused tab, which the page's policy does not govern.
    const plant = (property: string, value: string): Promise<void> =>
      page.evaluate(
        ([name, to]) => {
          const active = document.querySelector("#dock-mount > div")?.shadowRoot?.activeElement;
          if (!(active instanceof HTMLElement)) throw new Error("focus is not in the dock");
          if (to === "") active.style.removeProperty(name);
          else active.style.setProperty(name, to, "important");
        },
        [property, value] as const,
      );
    await plant("outline-style", "none");
    await expect(journey.step("the ring removed")).rejects.toThrow(/outline-style/);
    await plant("outline-style", "");
    await journey.step("the ring restored");

    await plant("translate", "0 -400px");
    await expect(journey.step("the tab moved out of view")).rejects.toThrow(/wholly in view/);
    await plant("translate", "");
    await journey.step("the tab moved back");

    // An excuse names one line and no other: excusing the ring's line still rejects the border box past the same boxes.
    journey.excuse({ line: "the ring box against", ledger: "a planted excuse" });
    await plant("translate", "0 -400px");
    await expect(journey.step("the tab moved out of view, its ring excused")).rejects.toThrow(/the border box against/);
    await plant("translate", "");
    await journey.step("the tab moved back, its ring excused");
  });

  test("the scan measures a tab over the tablist's gradient, and refuses one whose text is planted too faint for it", async ({ page }) => {
    await allowProbe(page);
    await page.goto("/");
    if (test.info().project.name === "development") await expect(pill(page)).toBeVisible();
    await page.keyboard.press(TOGGLE_CHORD);
    await expect(dock(page)).toBeVisible();
    await page.emulateMedia({ colorScheme: "light" });
    // A tab that is not selected leaves its own background transparent, so the tablist's gradient is behind its text.
    const id = await dock(page).locator('[role="tab"][aria-selected="false"]').first().getAttribute("id");
    expect(id, "a tab that is not selected").not.toBeNull();
    const tab = [DOCK_ROOT[0], `#${id ?? ""}`] as const;

    const [drawn] = await measuredContrast(page, [tab]);
    expect(drawn?.needed).toBe(4.5);
    expect(drawn?.worst ?? 0, "the tab as drawn meets 4.5:1 over the gradient").toBeGreaterThanOrEqual(4.5);
    expect(await violationsIn(page, DOCK_ROOT)).toEqual([]);

    // The fault, written through the CSSOM: the tab's text a grey close to the tablist's `--qd-raised`.
    await dock(page).locator(`#${id ?? ""}`).evaluate((node) => {
      if (node instanceof HTMLElement) node.style.setProperty("color", "#c9ced6", "important");
    });
    const [faint] = await measuredContrast(page, [tab]);
    expect(faint?.worst ?? 0, "the planted grey is below 4.5:1").toBeLessThan(4.5);
    const lines = await violationsIn(page, DOCK_ROOT);
    expect(lines.some((line) => line.includes(`#${id ?? ""}`) && line.includes("measured")), lines.join("\n")).toBe(true);
    // The capture put the planted colour back, priority and all.
    expect(await dock(page).locator(`#${id ?? ""}`).evaluate((node) => (node instanceof HTMLElement ? node.style.getPropertyPriority("color") : ""))).toBe(
      "important",
    );
  });

  test("the scroll-edge measurement accepts a node a scroller's edge cuts, and refuses it once another layer covers its part in view", async ({
    page,
  }) => {
    await allowProbe(page);
    await page.goto("/");
    // A 40 px scroller whose node starts 30 px down and is 40 px tall: the scroller's bottom edge cuts it.
    await plant(page, [
      { id: "plant-scroller", parent: "body", style: { position: "fixed", top: "20px", left: "20px", width: "240px", height: "40px", overflow: "auto", "z-index": "2147483646" } },
      { id: "plant-spacer", parent: "plant-scroller", style: { height: "30px" } },
      { id: "plant-cut", parent: "plant-scroller", text: "a line the edge cuts", style: { margin: "0", height: "40px", "font-size": "16px", "line-height": "20px", color: "#000" } },
    ]);
    expect(await cutByScrollEdge(page, [["#plant-cut"]]), "the control: a node only the scroller's edge cuts").toEqual([true]);

    // The fault: another layer over the part of it in view.
    await plant(page, [
      { id: "plant-cover", parent: "body", style: { position: "fixed", top: "50px", left: "20px", width: "240px", height: "10px", background: "#fff", "z-index": "2147483647" } },
    ]);
    expect(await cutByScrollEdge(page, [["#plant-cut"]]), "a node under another layer is not a scroll-edge cut").toEqual([false]);
  });

  test("the ancestor-edge measurement accepts a node only a transparent ancestor's edge cuts, and refuses a drawn ancestor or another layer", async ({
    page,
  }) => {
    await allowProbe(page);
    await page.goto("/");
    // A 20 px box with no overflow of its own, and a node of two lines in it: the box's edge passes between the lines.
    await plant(page, [
      { id: "plant-box", parent: "body", style: { position: "fixed", top: "120px", left: "20px", width: "120px", height: "20px", "z-index": "2147483646" } },
      { id: "plant-edged", parent: "plant-box", text: "one two three four five six seven", style: { margin: "0", width: "120px", "font-size": "16px", "line-height": "20px", color: "#000" } },
    ]);
    expect(await cutByAncestorEdge(page, [["#plant-edged"]]), "the control: only a transparent ancestor's edge passes through it").toEqual([true]);

    // The first fault: the ancestor draws a background, so its lines stand on different colours.
    await plant(page, [{ id: "plant-box", style: { "background-color": "#fff" } }]);
    expect(await cutByAncestorEdge(page, [["#plant-edged"]]), "an ancestor that draws a background is refused").toEqual([false]);
    await plant(page, [{ id: "plant-box", style: { "background-color": "transparent" } }]);
    expect(await cutByAncestorEdge(page, [["#plant-edged"]]), "the control again, the background taken off").toEqual([true]);

    // The second fault: another layer over its second line.
    await plant(page, [
      { id: "plant-over", parent: "body", style: { position: "fixed", top: "140px", left: "20px", width: "120px", height: "20px", background: "#fff", "z-index": "2147483647" } },
    ]);
    expect(await cutByAncestorEdge(page, [["#plant-edged"]]), "a node under another layer is refused").toEqual([false]);
  });

  test("the scan decides a node its scroller holds out of view in view, and refuses it there when it is planted too faint", async ({ page }) => {
    await allowProbe(page);
    await page.goto("/");
    if (test.info().project.name === "development") await expect(pill(page)).toBeVisible();
    await page.keyboard.press(TOGGLE_CHORD);
    await expect(dock(page)).toBeVisible();
    await page.emulateMedia({ colorScheme: "light" });
    // The Roles tab, whose panel holds no grid of its own: the panel is the one scroller the planted line is in.
    await dock(page).getByRole("tab", { name: /^Roles/ }).click();
    await expect(dock(page).getByRole("tabpanel", { name: /^Roles/ })).toBeVisible();
    // A line at the start of the panel, the dock's scroller, in the dock's own ink, scrolled out above its client box but inside
    // the viewport: axe reads a node there (a node past the viewport it does not read at all) and cannot decide it, so the scan
    // scrolls it into view and decides it there.
    const panel = dock(page).locator(".qd-panel").first();
    await panel.evaluate((element) => {
      const far = document.createElement("p");
      far.id = "qd-plant-far";
      far.textContent = "a line the scroller holds out of view";
      const spacer = document.createElement("div");
      // `flex: none`: the panel is a flex column, which would shrink a spacer to nothing.
      spacer.style.setProperty("flex", "none");
      spacer.style.setProperty("height", "2000px");
      element.prepend(far, spacer);
      element.scrollTop = 300;
    });
    const far = dock(page).locator("#qd-plant-far");
    const outAbove = (): Promise<boolean> =>
      far.evaluate((node) => {
        const box = node.getBoundingClientRect();
        const scroller = node.parentElement?.getBoundingClientRect();
        return scroller !== undefined && box.bottom <= scroller.top && box.top >= 0;
      });
    expect(await outAbove(), "the planted line is above the panel's client box and inside the viewport").toBe(true);
    const clean = await violationsIn(page, DOCK_ROOT);
    expect(clean.filter((line) => line.includes("qd-plant-far")), clean.join("\n")).toEqual([]);
    expect(await outAbove(), "the scan put the scroll back").toBe(true);

    // The fault, written through the CSSOM: its text a grey close to the panel's background.
    await far.evaluate((node) => {
      if (node instanceof HTMLElement) node.style.setProperty("color", "#e6e8ec", "important");
    });
    const lines = await violationsIn(page, DOCK_ROOT);
    expect(lines.filter((line) => line.includes("qd-plant-far") && line.includes("in view")), lines.join("\n")).toHaveLength(1);
  });

  test("a gridcell axe words as too short is measured when it is wholly in view, and accepted by its row only when it is covered (H-WR-03)", async ({ page }) => {
    await allowProbe(page);
    await page.goto("/");
    if (test.info().project.name === "development") await expect(pill(page)).toBeVisible();
    await page.keyboard.press(TOGGLE_CHORD);
    await expect(dock(page)).toBeVisible();
    await page.emulateMedia({ colorScheme: "light" });
    await dock(page).getByRole("tab", { name: /^Roles/ }).click();
    await expect(dock(page).getByRole("tabpanel", { name: /^Roles/ })).toBeVisible();
    // A one-character gridcell in the panel, wholly in view and in a grey close to the panel's background: axe will not judge a
    // text this short, and the row for the Log's cells must not accept it by its role.
    const panel = dock(page).locator(".qd-panel").first();
    await panel.evaluate((element) => {
      const cell = document.createElement("p");
      cell.setAttribute("role", "gridcell");
      cell.textContent = "1";
      element.prepend(cell);
    });
    // No id: axe names a node by its id when it has one, and the row under test is the one that names a gridcell by its role.
    const short = dock(page).locator("p[role=\"gridcell\"]");
    const ink = (value: string): Promise<void> =>
      short.evaluate((node, color) => {
        if (node instanceof HTMLElement) node.style.setProperty("color", color, "important");
      }, value);
    const mine = (lines: ReadonlyArray<string>): ReadonlyArray<string> => lines.filter((line) => line.includes("p[role=\"gridcell\"]") && line.includes("color-contrast"));
    await ink("#000000");
    expect(mine(await violationsIn(page, DOCK_ROOT)), "the cell in the dock's ink").toEqual([]);
    await ink("#e6e8ec");
    const faint = mine(await violationsIn(page, DOCK_ROOT));
    expect(faint, "wholly in view, the faint cell is refused by its measured ratio").toHaveLength(1);
    expect(faint[0]).toContain("measured");
    // Covered at its sampled points by another layer, the same cell is not wholly clear, and its row accepts it as it does a Log row
    // under the sticky header.
    await short.evaluate((node) => {
      const cover = document.createElement("div");
      cover.id = "qd-plant-cover";
      const box = node.getBoundingClientRect();
      for (const [name, value] of Object.entries({ position: "fixed", left: `${String(box.left - 20)}px`, top: `${String(box.top - 20)}px`, width: `${String(box.width + 40)}px`, height: `${String(box.height + 40)}px`, background: "#ffffff", "z-index": "2147483000" })) {
        cover.style.setProperty(name, value, "important");
      }
      node.parentElement?.append(cover);
    });
    expect(await obscuredIn(page, [[DOCK_ROOT[0], "p[role=\"gridcell\"]"]]), "the covered cell is obscured").toEqual([true]);
    expect(mine(await violationsIn(page, DOCK_ROOT)), "the covered cell is accepted by its row").toEqual([]);
  });

  test("finish rejects an inline style element the page's policy refuses", async ({ page }) => {
    const journey = await startJourney(page);
    await allowProbe(page);
    await page.goto("/");
    await journey.finish();

    await page.evaluate(() => {
      const style = document.createElement("style");
      style.textContent = "body { color: blue; }";
      document.head.append(style);
    });
    // The violation is reported by an event after the append, so the judge is read until it has heard it.
    await expect(async () => {
      await expect(journey.finish()).rejects.toThrow(/no policy violation/);
    }).toPass();
  });

  test("finish rejects one trusted pointer press", async ({ page }) => {
    const journey = await startJourney(page);
    await allowProbe(page);
    await page.goto("/");
    await journey.finish();

    await page.mouse.click(4, 4);
    // The guard reports through a binding, so the judge is read until the report has arrived.
    await expect(async () => {
      await expect(journey.finish()).rejects.toThrow(/no trusted pointer event/);
    }).toPass();
  });
});
