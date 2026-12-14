/**
 * J-FC: the dock under forced colours by keyboard, in both builds (DVVER-02, BEH-QD-1076, INV-QD-519; UI-SPEC J-FC).
 *
 * The page is put in forced colours before it loads (`page.emulateMedia({ forcedColors: "active" })`), and the journey reads
 * the computed style of each Table A state it reaches: every property the state's forced-colours rule sets, a system colour
 * keyword read as the colour a probe element in the dock's root computes for it (the probe opts out of forcing, so it holds
 * the keyword's colour as written). A stylesheet's text does not say what the platform's forcing keeps; this reading does,
 * and it is the arbiter of Table A (128-UI-SPEC "J-FC is the arbiter").
 *
 * Every key goes through `page.keyboard` and is followed by the judge's `step` (`support/Journey.ts`), whose ring check reads
 * the computed system `Highlight` while the page is in forced colours; `finish` closes it.
 */
import type { Locator, Page } from "@playwright/test";
import { dockHost, focusedInDock } from "../dock.ts";
import { expect, test } from "../support/Fixture.ts";
import { backToLogRow, focusedRow, isRow, openFromTheHost, pressUntil } from "../support/Open.ts";
import { tabShown } from "../support/Waits.ts";

// Forty decisions keep the page's differing pair the log's last two rows and decision 0 its oldest.
test.use({ backlog: 40 });

/** The system colour keywords Table A's rules name. */
const SYSTEM_COLOURS = ["Highlight", "HighlightText", "Canvas", "CanvasText", "GrayText"] as const;

/** What a forced-colours rule draws: computed property names and their values, a system colour named by its keyword. */
type Drawing = Readonly<Record<string, string>>;

/** The colour each system keyword computes to in the dock's root, read from a probe that opts out of forcing. */
const systemColours = (page: Page): Promise<Readonly<Record<string, string>>> =>
  dockHost(page).evaluate((host, keywords) => {
    const root = host.shadowRoot;
    if (root === null) throw new Error("the dock host has no open root");
    const colours: Record<string, string> = {};
    for (const keyword of keywords) {
      const probe = document.createElement("span");
      probe.style.setProperty("color", keyword);
      probe.style.setProperty("forced-color-adjust", "none");
      root.append(probe);
      colours[keyword] = getComputedStyle(probe).color;
      probe.remove();
    }
    return colours;
  }, SYSTEM_COLOURS);

/** Asserts `target` computes each property of `rule`, a system keyword read as its colour, and records what it read. */
const expectDrawn = async (
  target: Locator,
  rule: Drawing,
  colours: Readonly<Record<string, string>>,
  where: string,
): Promise<void> => {
  const read = await target.evaluate(
    (node, names) => Object.fromEntries(names.map((name) => [name, getComputedStyle(node).getPropertyValue(name)])),
    Object.keys(rule),
  );
  test.info().annotations.push({ type: "forced colours read", description: `${where}: ${JSON.stringify(read)}` });
  expect(read, `${where} is drawn as its Table A row says under forced colours`).toEqual(
    Object.fromEntries(Object.entries(rule).map(([name, value]) => [name, colours[value] ?? value])),
  );
};

/** Table A, selected log row: `border-left: 3px solid Highlight`. */
const SELECTED_ROW: Drawing = { "border-left-style": "solid", "border-left-width": "3px", "border-left-color": "Highlight" };

test.describe("J-FC: under forced colours every Table A state the journey reaches is drawn as its row says (DVVER-02, BEH-QD-1076)", () => {
  test("the selected row's bar and the ring are Highlight", async ({ page, backlog }) => {
    await page.emulateMedia({ forcedColors: "active" });
    const journey = await openFromTheHost(page, backlog);
    expect(await page.evaluate(() => matchMedia("(forced-colors: active)").matches), "the page is in forced colours").toBe(true);
    const colours = await systemColours(page);

    // Tab into the grid, Enter selects the row and opens the Inspector, and the way back leaves it focused and selected.
    await pressUntil(page, journey, "Tab", "the grid's row", isRow);
    const row = await focusedRow(page);
    await page.keyboard.press("Enter");
    await tabShown(page, /^Inspector/);
    await expect.poll(async () => (await focusedInDock(page))?.role).toBe("tabpanel");
    await journey.step("Enter selects the row and opens the Inspector");
    await backToLogRow(page, journey);
    expect(await focusedRow(page), "the way back lands on the selected row").toBe(row);
    const selected = dockHost(page).locator(`[role="row"][aria-rowindex="${String(row)}"]`);
    await expect(selected).toHaveAttribute("aria-selected", "true");
    await expectDrawn(selected, SELECTED_ROW, colours, "the selected row");

    await journey.finish();
  });
});
