/**
 * J-NARROW: the dock reflows at 320 px and in a 280 px side dock, and both tablists show that they scroll, in both builds
 * (DVVER-02, BEH-QD-1078; UI-SPEC Reflow R1 to R5, J-NARROW).
 *
 * At each width the journey walks, by keyboard alone, every tab of J-TABS, the Log's grid to the inspected denial, the
 * Inspector's sub-tablist and its `Test` toolbar, the Pins card that `Pin question` makes, and the Access matrix's grid. Every
 * key is followed by the judge's `step` (focus visible and wholly in view, its ring never cut: R2 and R3) and by
 * `noSidewaysScroll` (R1). W-280 is reached by keyboard too: `Dock to the right`, then the separator's Home and its arrows to
 * 280 px, read from `aria-valuenow`. `finish` closes each walk: no policy violation, no console error, no pointer.
 */
import type { Locator, Page } from "@playwright/test";
import { dockText } from "@qadi/devtools";
import { dock, focusedInDock } from "../dock.ts";
import { expect, test } from "../support/Fixture.ts";
import type { Journey } from "../support/Journey.ts";
import { noSidewaysScroll } from "../support/Journey.ts";
import { backToSectionTab, focusedRow, isFocused, isRow, moveToRow, named, onSectionTab, openFromTheHost, pressUntil, toSection, walkStops } from "../support/Open.ts";
import { tabShown } from "../support/Waits.ts";

/** `aria-rowindex` of the fixture's inspected denial, which has all five sub-views (`inspector.spec.ts`). */
const DENIAL_ROW = 62;

/** The sections in the tablist's order (`TAB_ORDER`), matched by the start of a tab's name, which its count follows. */
const TAB_NAMES: ReadonlyArray<string> = [
  "Log",
  "Inspector",
  "Changes",
  "Policies",
  "Roles",
  "Services",
  "Simulator",
  dockText.pins.tab,
  dockText.access.tab,
  dockText.sandbox.tab,
  "Guards",
];

/** The Inspector's sub-views in tab order. */
const SUB_VIEWS = [dockText.subViews.whyNot, dockText.subViews.explanation, dockText.subViews.trace, dockText.subViews.rawJson, dockText.exportTest.tab];

/** The dock's sections and the Inspector's sub-views, the two tablists R5 gives the cue. */
const sections = (page: Page): Locator => dock(page).getByRole("tablist", { name: "Qadi devtools sections" });
const subViews = (page: Page): Locator => dock(page).getByRole("tablist", { name: "Decision views" });

/** How many gradients a tablist's computed `background-image` holds: R5's four layers, the base colour aside. */
const gradients = (tablist: Locator): Promise<number> =>
  tablist.evaluate((node) => getComputedStyle(node).backgroundImage.split("linear-gradient(").length - 1);

/** Whether a tablist holds more tabs than its box shows, so it scrolls sideways. */
const scrollsSideways = (tablist: Locator): Promise<boolean> => tablist.evaluate((node) => node.scrollWidth > node.clientWidth);

const button = (scope: Locator, name: string): Locator => scope.getByRole("button", { name, exact: true });

/** The journey's judge with R1 added after every step. */
const narrowed = (page: Page, journey: Journey): Journey => ({
  ...journey,
  step: async (where, options) => {
    await journey.step(where, options);
    await noSidewaysScroll(page, where);
  },
});

/** Presses `key` and judges where it lands, focus on the tab named `name`, selected (the tablist activates on focus). */
const sectionKey = async (page: Page, journey: Journey, key: string, name: string): Promise<void> => {
  await page.keyboard.press(key);
  await expect
    .poll(async () => {
      const who = await focusedInDock(page);
      return (await onSectionTab(page)) && who?.selected === "true" && (who.label ?? "").startsWith(name);
    }, { message: `${key}: focus is on the selected ${name} tab` })
    .toBe(true);
  await tabShown(page, new RegExp(`^${name}`));
  await journey.step(`${key} to ${name}`);
};

/** J-TABS at this width: ArrowRight through every section, End and Home. Focus starts on the Log tab and ends there. */
const everyTab = async (page: Page, journey: Journey): Promise<void> => {
  for (const name of TAB_NAMES.slice(1)) await sectionKey(page, journey, "ArrowRight", name);
  await sectionKey(page, journey, "Home", TAB_NAMES[0] ?? "");
  await sectionKey(page, journey, "End", TAB_NAMES[TAB_NAMES.length - 1] ?? "");
  await sectionKey(page, journey, "Home", TAB_NAMES[0] ?? "");
};

/** J-LOG's grid: Tab to its row, Control+End and Control+Home, then the inspected denial, and Enter opens the Inspector. */
const logGrid = async (page: Page, journey: Journey): Promise<void> => {
  await pressUntil(page, journey, "Tab", "the grid's row", isRow);
  await page.keyboard.press("Control+End");
  await expect.poll(() => focusedRow(page)).toBeGreaterThan(DENIAL_ROW);
  await journey.step("Control+End to the newest row");
  await page.keyboard.press("Control+Home");
  await expect.poll(() => focusedRow(page)).toBe(2);
  await journey.step("Control+Home to the oldest row");
  await moveToRow(page, journey, DENIAL_ROW);
  await page.keyboard.press("Enter");
  await tabShown(page, /^Inspector/);
  await expect.poll(async () => (await focusedInDock(page))?.role).toBe("tabpanel");
  await journey.step("Enter opens the Inspector");
};

/**
 * J-INSPECTOR's sub-tablist and `Test` toolbar: Tab to the sub-tablist, its keys through every sub-view, Tab across the export's
 * `Copy as test` and `Select test`, then `Pin question` pins the denial for the Pins card.
 */
const inspector = async (page: Page, journey: Journey, w320: boolean): Promise<void> => {
  await pressUntil(page, journey, "Tab", "the Why not tab", (who) => who?.role === "tab" && (who.label ?? "").trim() === SUB_VIEWS[0]);
  if (w320) expect(await scrollsSideways(subViews(page)), "at 320 px the sub-tablist holds more tabs than its box").toBe(true);
  expect(await gradients(subViews(page)), "the sub-tablist carries R5's four gradients").toBe(4);
  expect(await gradients(sections(page)), "and so does the sections' tablist").toBe(4);
  for (const name of SUB_VIEWS.slice(1)) {
    await page.keyboard.press("ArrowRight");
    await expect(subViews(page).getByRole("tab", { name, exact: true })).toBeFocused();
    await journey.step(`ArrowRight to ${name}`);
  }
  await page.keyboard.press("Home");
  await expect(subViews(page).getByRole("tab", { name: SUB_VIEWS[0] ?? "", exact: true })).toBeFocused();
  await journey.step("Home on the sub-tablist");
  await page.keyboard.press("End");
  await expect(subViews(page).getByRole("tab", { name: dockText.exportTest.tab, exact: true })).toBeFocused();
  await journey.step("End on the sub-tablist");
  // The export is prepared once the view opens; its actions are drawn when it is ready.
  await expect(dock(page).getByTestId("qadi-test-export-copy")).toBeVisible();
  await pressUntil(page, journey, "Tab", "Copy as test", named(dockText.exportTest.copy));
  await page.keyboard.press("Tab");
  await expect(button(dock(page), dockText.exportTest.select)).toBeFocused();
  await journey.step("Tab to Select test");
  await pressUntil(page, journey, "Shift+Tab", "Pin question", named(dockText.pins.pinQuestion));
  await page.keyboard.press("Enter");
  await expect(button(dock(page), dockText.pins.pinQuestion)).toBeFocused();
  await journey.step("Enter on Pin question");
};

/** J-PINS' card: the Pins tab's every stop in DOM order, from the tab to the separator. */
const pinsCard = async (page: Page, journey: Journey): Promise<void> => {
  await backToSectionTab(page, journey);
  await toSection(page, journey, "ArrowRight", dockText.pins.tab);
  await expect(dock(page).getByRole("button", { name: dockText.pins.removePin })).toHaveCount(1);
  await walkStops(page, journey, dockText.pins.tab);
};

/** J-ACCESS' grid: a two-action question typed into the form, `Run matrix` to its summary, then the grid by its keys. */
const accessGrid = async (page: Page, journey: Journey): Promise<void> => {
  await backToSectionTab(page, journey);
  await toSection(page, journey, "ArrowRight", dockText.access.tab);
  const panel = dock(page).getByTestId("qadi-access");
  const policy = panel.getByRole("combobox", { name: "Policy", exact: true });
  await pressUntil(page, journey, "Tab", "Policy", () => isFocused(policy));
  await page.keyboard.type("docEdit");
  await expect(policy.locator("option:checked")).toHaveText("docEdit");
  await journey.step("docEdit typed into Policy");
  for (const [field, chips] of [["Add action", ["read", "edit"]], ["Add resource", ["doc-1"]]] as const) {
    const input = panel.getByRole("textbox", { name: field, exact: true });
    await pressUntil(page, journey, "Tab", field, () => isFocused(input));
    for (const chip of chips) {
      await page.keyboard.type(chip);
      await page.keyboard.press("Enter");
      await expect(button(dock(page), dockText.fields.remove(chip))).toHaveCount(1);
      await expect(input).toBeFocused();
      await journey.step(`Enter adds the ${chip} chip`);
    }
  }
  const run = panel.getByTestId("qadi-access-run-button");
  await pressUntil(page, journey, "Tab", dockText.matrix.run(false), () => isFocused(run), { limit: 60 });
  await page.keyboard.press("Enter");
  await expect(panel.getByTestId("qadi-matrix-summary")).toBeFocused();
  await journey.step("Enter on Run matrix ends on its summary heading");
  await pressUntil(page, journey, "Tab", "the grid's roving cell", (who) => who?.role === "gridcell");
  for (const key of ["ArrowRight", "ArrowDown", "End", "Home", "Control+End", "Control+Home"]) {
    await page.keyboard.press(key);
    await expect.poll(async () => (await focusedInDock(page))?.role, { message: `${key} in the grid` }).toMatch(/^(gridcell|rowheader|columnheader)$/);
    await journey.step(`${key} in the matrix grid`);
  }
};

/** The walk both widths take, from focus on the Log tab with the dock at its width. */
const walk = async (page: Page, journey: Journey, w320: boolean): Promise<void> => {
  expect(await gradients(sections(page)), "the sections' tablist carries R5's four gradients").toBe(4);
  expect(await scrollsSideways(sections(page)), "eleven tabs do not fit the dock").toBe(true);
  await everyTab(page, journey);
  await logGrid(page, journey);
  await inspector(page, journey, w320);
  await pinsCard(page, journey);
  await accessGrid(page, journey);
  await journey.finish();
};

test.describe("J-NARROW at W-320: 320 × 640, the default bottom dock (BEH-QD-1078)", () => {
  test.use({ viewport: { width: 320, height: 640 } });

  test("every tab, the Log's grid, the Inspector's sub-tablist and Test toolbar, a Pins card and the Access grid, with no sideways scroll", async ({
    page,
    backlog,
  }) => {
    test.setTimeout(120_000);
    const journey = narrowed(page, await openFromTheHost(page, backlog));
    await noSidewaysScroll(page, "the dock opened at 320 px");
    await walk(page, journey, true);
  });
});

test.describe("J-NARROW at W-280: 1280 × 800, the dock moved right and sized to 280 px by keyboard (BEH-QD-1078)", () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test("the same walk in a 280 px side dock, reached by Dock to the right and the separator's keys", async ({ page, backlog }) => {
    test.setTimeout(120_000);
    const journey = await openFromTheHost(page, backlog);
    const placement = button(dock(page), "Dock to the right");
    await pressUntil(page, journey, "Tab", "Dock to the right", () => isFocused(placement));
    await page.keyboard.press("Enter");
    await expect(button(dock(page), "Dock to the bottom")).toBeFocused();
    await journey.step("Enter: docked right");

    // The separator closes the dock's tab order; Home takes it to its least size, then 64 px and 16 px steps to 280 px.
    const separator = dock(page).getByRole("separator", { name: "Resize dock" });
    await pressUntil(page, journey, "Tab", "the separator", (who) => who?.role === "separator", { limit: 40 });
    await page.keyboard.press("Home");
    await expect(separator).toHaveAttribute("aria-valuenow", (await separator.getAttribute("aria-valuemin")) ?? "");
    await journey.step("Home on the separator");
    for (const key of ["Shift+ArrowLeft", "Shift+ArrowLeft", "ArrowLeft", "ArrowLeft"]) {
      const before = Number(await separator.getAttribute("aria-valuenow"));
      await page.keyboard.press(key);
      await expect(separator).not.toHaveAttribute("aria-valuenow", String(before));
      await journey.step(`${key} on the separator`);
    }
    await expect(separator).toHaveAttribute("aria-valuenow", "280");
    expect((await dock(page).boundingBox())?.width, "the dock is 280 px wide").toBe(280);

    const narrow = narrowed(page, journey);
    await noSidewaysScroll(page, "the dock sized to 280 px");
    await backToSectionTab(page, narrow);
    await sectionKey(page, narrow, "Home", TAB_NAMES[0] ?? "");
    await walk(page, narrow, false);
  });
});

/** A header cell's text and the box it has: R6 reads that the text needs no more than the box. */
interface HeaderReading {
  readonly text: string;
  readonly scrollWidth: number;
  readonly clientWidth: number;
}

/** Each shown column's header left edge minus its first body cell's, by column class: one row template means every difference is 0. */
const headerOffsets = (page: Page): Promise<ReadonlyArray<{ readonly column: string; readonly offset: number }>> =>
  dock(page)
    .getByRole("grid", { name: "Decisions" })
    .evaluate((grid) =>
      Array.from(grid.querySelectorAll<HTMLElement>('[role="columnheader"]'))
        .filter((cell) => cell.getClientRects().length > 0)
        .flatMap((header) => {
          const column = Array.from(header.classList).find((name) => name.startsWith("qd-col-")) ?? "";
          const body = grid.querySelector<HTMLElement>(`.qd-row--body [role="gridcell"].${column}`);
          return body === null ? [] : [{ column, offset: header.getBoundingClientRect().left - body.getBoundingClientRect().left }];
        }),
    );

/** The Log grid's shown column headers (a hidden column's is not drawn), in order. */
const logHeaders = (page: Page): Promise<ReadonlyArray<HeaderReading>> =>
  dock(page)
    .getByRole("grid", { name: "Decisions" })
    .evaluate((grid) =>
      Array.from(grid.querySelectorAll<HTMLElement>('[role="columnheader"]'))
        .filter((cell) => cell.getClientRects().length > 0)
        .map((cell) => ({ text: (cell.textContent ?? "").trim(), scrollWidth: cell.scrollWidth, clientWidth: cell.clientWidth })),
    );

test.describe("W-LOG: the Log's nine column headers read whole and sit over their columns at 720, 800, 900 and 1280 px (BEH-QD-1078, R6)", () => {
  // A measurement of the header row, whose tracks do not depend on the rows: the page's own 42 records are enough.
  test.use({ viewport: { width: 720, height: 800 }, backlog: 0 });

  test("every shown header's text fits its cell, and its left edge is its column's, at each width", async ({ page, backlog }) => {
    const journey = await openFromTheHost(page, backlog);
    for (const width of [720, 800, 900, 1280]) {
      await page.setViewportSize({ width, height: 800 });
      await expect.poll(async () => (await dock(page).boundingBox())?.width, { message: `the bottom dock follows the ${String(width)} px viewport` }).toBe(width);
      const headers = await logHeaders(page);
      test.info().annotations.push({
        type: `W-LOG ${String(width)} px`,
        description: headers.map((header) => `${header.text} ${String(header.clientWidth)}/${String(header.scrollWidth)}`).join(", "),
      });
      expect(headers.map((header) => header.text), `${String(width)} px: nine columns, no cause column on this page`).toHaveLength(9);
      for (const header of headers) {
        expect(header.scrollWidth, `${String(width)} px: the ${header.text} header's text fits its cell`).toBeLessThanOrEqual(header.clientWidth);
      }
      // One policy track on every row (owner approval 11): the header's columns sit over the body's, to the pixel.
      const offsets = await headerOffsets(page);
      expect(offsets.map((entry) => entry.column), `${String(width)} px: every shown column has a body cell to compare`).toHaveLength(9);
      for (const { column, offset } of offsets) {
        expect(Math.abs(offset), `${String(width)} px: the ${column} header's left edge is its body column's`).toBeLessThanOrEqual(1);
      }
    }
    await journey.finish();
  });
});

test.describe("W-1280: the Log in the default 320 px bottom dock (BEH-QD-1078; 124's toolbar)", () => {
  // A measurement of the toolbar and of four whole rows: the page's own 42 records fill the grid past four.
  test.use({ viewport: { width: 1280, height: 800 }, backlog: 0 });

  test("the Log toolbar is one control row, and the grid shows at least four whole rows", async ({ page, backlog }) => {
    const journey = await openFromTheHost(page, backlog);
    const toolbar = dock(page).locator(".qd-log-toolbar");
    // Read as `policies-toolbar.spec.ts` reads its toolbar: every control's top lies within the first control's height.
    const tops = await toolbar.evaluate((node) =>
      Array.from(node.children)
        .map((child) => child.getBoundingClientRect())
        .filter((rect) => rect.width > 0 && rect.height > 0)
        .map((rect) => ({ top: rect.top, height: rect.height })),
    );
    const first = tops[0];
    expect(first, "the toolbar has controls").toBeDefined();
    for (const control of tops) {
      expect(control.top, "each control starts on the first control's row").toBeGreaterThanOrEqual((first?.top ?? 0) - 0.5);
      expect(control.top, "each control starts on the first control's row").toBeLessThan((first?.top ?? 0) + (first?.height ?? 0));
    }
    const whole = await dock(page)
      .getByRole("grid", { name: "Decisions" })
      .evaluate((grid) => {
        const box = grid.getBoundingClientRect();
        const header = grid.querySelector('[role="row"]')?.getBoundingClientRect();
        const top = header === undefined ? box.top : header.bottom;
        const bottom = box.top + grid.clientTop + grid.clientHeight;
        return Array.from(grid.querySelectorAll(".qd-row--body"))
          .map((row) => row.getBoundingClientRect())
          .filter((rect) => rect.top >= top - 0.5 && rect.bottom <= bottom + 0.5).length;
      });
    expect(whole, "at least four whole rows below the header").toBeGreaterThanOrEqual(4);
    await journey.finish();
  });
});
