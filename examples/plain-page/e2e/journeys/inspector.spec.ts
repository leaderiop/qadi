/**
 * J-INSPECTOR: the Inspector's five sub-views and their controls by keyboard on 5,042 rows, in both builds (DVVER-01;
 * UI-SPEC J-INSPECTOR).
 *
 * Two records of the fixture (`fixture/Backlog.ts`) carry what the journey needs. Decision `INSPECTED_DENIAL` (20) is a
 * denial whose trace never asked its second leaf, so it has all five sub-views and its Why not offers `Evaluate all
 * branches`; decision 0 is the one whose port calls the diagnostics route serves, so its Trace has a sequence to read. Both
 * carry a trace id, so the development build draws the trace-id chip and the production build must not.
 *
 * This journey sets no `qadi-remedies` cookie, so the preview grants no remedies and `Verify remedies` is absent: the model leaves
 * the section out for a viewer without the grant, and the journey asserts that no remedies element exists.
 *
 * `Hide test` belongs to an export opened from a pin, so after `Pin question` the journey opens the Pins tab, `Copy as test`
 * on the pin and `Hide test` back to it. Every key goes through `page.keyboard` and is followed by the judge's `step`.
 *
 * Where the rows sit: backlog record `i` is at `50 i + 45` ms and the page's forty at 1,000 to 1,039, so decision 0 is data
 * row 0 (`aria-rowindex` 2) and decision 20 follows the page's forty, data row 60 (`aria-rowindex` 62).
 */
import type { Locator, Page } from "@playwright/test";
import { dockText, exportTestText, whyNotText } from "@qadi/devtools";
import { dock, dockHost, focusedInDock } from "../dock.ts";
import { INSPECTED_DENIAL, expect, test } from "../support/Fixture.ts";
import type { Excuse, Journey } from "../support/Journey.ts";
import { backToSectionTab, focusedRow, isRow, moveToRow, named, onSectionTab, openFromTheHost, pressUntil } from "../support/Open.ts";
import type { LeftOut } from "../support/Open.ts";
import { listenPolitely, tabShown } from "../support/Waits.ts";

/** The sub-tablist's accessible name and its tabs' names, in tab order. */
const DECISION_VIEWS = "Decision views";
const WHY_NOT = dockText.subViews.whyNot;
const EXPLANATION = dockText.subViews.explanation;
const TRACE = dockText.subViews.trace;
const RAW_JSON = dockText.subViews.rawJson;
const TEST = dockText.exportTest.tab;

/** `aria-rowindex` of decision 0 and of the inspected denial (see the header). */
const DECISION_0 = 2;
const DENIAL_ROW = 62;

/** Each copy's three possible results: the copy ran, whatever the browser allowed. */
const copied = (sentences: { readonly copied: string; readonly unavailable: string; readonly refused: string }): ReadonlyArray<string> => [
  sentences.copied,
  sentences.unavailable,
  sentences.refused,
];

/** The sub-view tab `name` is selected, focused, and its panel is the one shown. */
const onSubView = async (page: Page, name: string): Promise<void> => {
  const tab = dock(page).getByRole("tablist", { name: DECISION_VIEWS }).getByRole("tab", { name, exact: true });
  await expect(tab).toHaveAttribute("aria-selected", "true");
  await expect(tab).toBeFocused();
  const id = await tab.getAttribute("id");
  expect(id, `the ${name} tab has an id`).not.toBeNull();
  await expect(dock(page).locator(`[role="tabpanel"][aria-labelledby="${id ?? ""}"]`)).toBeVisible();
};

/** Presses a key on the sub-tablist and judges the sub-view it lands on. */
const subViewKey = async (page: Page, journey: Journey, key: string, name: string): Promise<void> => {
  await page.keyboard.press(key);
  await onSubView(page, name);
  await journey.step(`${key} to ${name}`);
};

/** Whether `name` is the focused element's exact name. */
const isNamed = (name: string) => named(name);

/**
 * The sub-view's tabpanel: it takes focus (`tabIndex` 0) and is taller than the Inspector's scroller, so its border box and
 * ring lie past the scroller's client box, a contract the island fails today (ledger L-100, which also holds the sequence
 * region and the Test export's block; closed by the fix wave, which judges this stop again). The dock's own tabpanel carries
 * `data-focus="panel"`; the sub-view's carries none.
 */
const SUB_PANEL: LeftOut = { when: (who) => who?.role === "tabpanel" && who.focus === null, ledger: "L-100" };

/**
 * A button focused by Tab is scrolled to its scroller's edge, and its ring (offset 2px outside it) is cut there: neither the
 * Inspector's scroller nor the Pins tab's has `scroll-padding` (128-UI-SPEC Reflow R4), a contract the island fails today
 * (ledger L-101, closed by the fix wave, which removes these excuses). Only that one line of the judge is excused, per
 * scroller; the rest of every step stands.
 */
const RING_CUT_AT_THE_EDGE: ReadonlyArray<Excuse> = [
  { line: "the ring box against div.qd-inspector", ledger: "L-101" },
  { line: "the ring box against div.qd-pins", ledger: "L-101" },
];

/** Opens the dock, Tabs to the grid and moves the roving row to `rowindex`, then Enter opens it in the Inspector. */
const inspectRow = async (page: Page, journey: Journey, rowindex: number): Promise<void> => {
  await pressUntil(page, journey, "Tab", "the grid's row", isRow);
  await page.keyboard.press("Control+Home");
  await expect.poll(() => focusedRow(page)).toBe(DECISION_0);
  await journey.step("Control+Home to the oldest row");
  await moveToRow(page, journey, rowindex);
  await page.keyboard.press("Enter");
  await tabShown(page, /^Inspector/);
  await expect.poll(async () => (await focusedInDock(page))?.role).toBe("tabpanel");
  await journey.step("Enter opens the Inspector");
};

/**
 * Whether the document's selection holds the whole text of `block`: the selection, read while focus is in the island's root,
 * against the block's text. A selection's string drops a `<pre>`'s final line break, so both ends are compared trimmed.
 */
const selectsAll = async (page: Page, block: Locator): Promise<void> => {
  const selected = await dockHost(page).evaluate(() => document.getSelection()?.toString() ?? "");
  const text = (await block.textContent()) ?? "";
  expect(text.trim().length, "the block holds text").toBeGreaterThan(0);
  expect(selected.trimEnd(), "the block's whole text is selected").toBe(text.trimEnd());
};

/**
 * Where the view that a key in the focused element scrolls stands: the focused element itself when it scrolls vertically,
 * else its nearest ancestor in the dock's root that does. `top` is its offset and `max` the most it can scroll.
 */
const viewScroll = (page: Page): Promise<{ readonly top: number; readonly max: number }> =>
  dockHost(page).evaluate((host) => {
    let node: Element | null | undefined = host.shadowRoot?.activeElement;
    while (node instanceof HTMLElement) {
      const overflow = getComputedStyle(node).overflowY;
      if ((overflow === "auto" || overflow === "scroll") && node.scrollHeight > node.clientHeight) {
        return { top: node.scrollTop, max: node.scrollHeight - node.clientHeight };
      }
      node = node.parentElement;
    }
    return { top: 0, max: 0 };
  });

/** Presses `key` in the focused element and waits for its view to scroll down, or to stand at its end already. */
const scrollsDown = async (page: Page, key: string, what: string): Promise<void> => {
  const before = await viewScroll(page);
  await page.keyboard.press(key);
  await expect
    .poll(async () => {
      const after = await viewScroll(page);
      return after.top > before.top || after.top >= after.max - 1;
    }, { message: `${key} scrolls ${what} down, or it is at its end` })
    .toBe(true);
};

test.describe("J-INSPECTOR: the sub-views and their controls by keyboard (DVVER-01)", () => {
  test("a denial: five sub-views by their keys, Evaluate all branches, no remedies without the grant, Raw JSON, Test and a pin's Hide test", async ({
    page,
    backlog,
  }) => {
    test.setTimeout(90_000);
    const journey = await openFromTheHost(page, backlog);
    for (const excuse of RING_CUT_AT_THE_EDGE) journey.excuse(excuse);
    const polite = await listenPolitely(page);
    await inspectRow(page, journey, DENIAL_ROW);
    await expect(dock(page).getByTestId("qadi-inspector-id")).toContainText(`-${String(INSPECTED_DENIAL).padStart(4, "0")}`);

    // Tab from the panel past the record's actions to the sub-tablist, which opens a denial on Why not.
    const reached: Array<string> = [];
    await pressUntil(page, journey, "Tab", "the Why not tab", (who) => {
      reached.push((who?.label ?? "").trim());
      return who?.role === "tab" && (who.label ?? "").trim() === WHY_NOT;
    });
    expect(reached, "Tab reaches replay in simulator").toContain("replay in simulator");
    expect(reached, "Tab reaches Pin question").toContain(dockText.pins.pinQuestion);
    if (test.info().project.name === "development") expect(reached, "the chip's action is reached").toContain(dockText.joins.copyTrace);
    else await expect(dock(page).getByTestId("qadi-inspector-trace-chip"), "no chip in production").toHaveCount(0);
    await onSubView(page, WHY_NOT);
    await journey.scanned(`the denial's ${WHY_NOT} sub-view`);

    // The sub-tablist: ArrowRight through every view, each scanned, ArrowLeft back, End and Home to its ends.
    for (const name of [EXPLANATION, TRACE, RAW_JSON, TEST]) {
      await subViewKey(page, journey, "ArrowRight", name);
      await journey.scanned(`the denial's ${name} sub-view`);
    }
    for (const name of [RAW_JSON, TRACE, EXPLANATION, WHY_NOT]) await subViewKey(page, journey, "ArrowLeft", name);
    await subViewKey(page, journey, "End", TEST);
    await subViewKey(page, journey, "Home", WHY_NOT);

    // Why not: Evaluate all branches runs, and its finished run takes focus to its heading and is announced.
    await pressUntil(page, journey, "Tab", "Evaluate all branches", isNamed("Evaluate all branches"), { leftOut: SUB_PANEL });
    await expect(dock(page).getByTestId("qadi-whynot-unmeasured")).toBeVisible();
    await page.keyboard.press("Enter");
    await polite.heard(whyNotText.evaluatedAnnouncement(1));
    await expect.poll(async () => (await focusedInDock(page))?.tag).toBe("div");
    await expect(dock(page).getByTestId("qadi-whynot-measured").locator(".qd-insp-heading")).toBeFocused();
    await journey.step("Enter on Evaluate all branches, its finished run on its heading");
    await journey.scanned("Evaluate all branches finished");
    await expect(dock(page).getByRole("button", { name: "Verify remedies" }), "no remedies control without the grant").toHaveCount(0);
    await expect(dock(page).getByTestId("qadi-whynot-remedies"), "no remedies section without the grant").toHaveCount(0);

    // Raw JSON: Copy raw JSON announces its result; Select JSON focuses the block with its text selected; the block scrolls.
    await pressUntil(page, journey, "Shift+Tab", "the Why not tab", isNamed(WHY_NOT), { leftOut: SUB_PANEL });
    await subViewKey(page, journey, "End", TEST);
    await subViewKey(page, journey, "ArrowLeft", RAW_JSON);
    await pressUntil(page, journey, "Tab", "Copy raw JSON", isNamed(dockText.rawJson.copyButton), { leftOut: SUB_PANEL });
    await page.keyboard.press("Enter");
    await polite.heard(copied(dockText.rawJson.copy));
    await expect(dock(page).getByRole("button", { name: dockText.rawJson.copyButton })).toBeFocused();
    await journey.step("Enter on Copy raw JSON");
    await page.keyboard.press("Tab");
    await expect(dock(page).getByRole("button", { name: dockText.rawJson.selectButton })).toBeFocused();
    await journey.step("Tab to Select JSON");
    await page.keyboard.press("Enter");
    const block = dock(page).getByTestId("qadi-raw-json-text");
    await expect(block).toBeFocused();
    await selectsAll(page, block);
    await journey.step("Enter on Select JSON, the block focused");
    await journey.scanned("the Raw JSON block focused and selected");
    for (const key of ["ArrowDown", "PageDown"]) {
      await scrollsDown(page, key, "the block");
      await expect(block).toBeFocused();
      await journey.step(`${key} in the block`);
    }

    // Test: Copy as test announces its result; Select test focuses the export with its text selected.
    await pressUntil(page, journey, "Shift+Tab", "the Raw JSON tab", isNamed(RAW_JSON), { leftOut: SUB_PANEL });
    await subViewKey(page, journey, "ArrowRight", TEST);
    // The export is prepared once the view opens; its actions are drawn when it is ready.
    await expect(dock(page).getByTestId("qadi-test-export-copy")).toBeVisible();
    await pressUntil(page, journey, "Tab", "Copy as test", isNamed(dockText.exportTest.copy), { leftOut: SUB_PANEL });
    await page.keyboard.press("Enter");
    await polite.heard(copied({ copied: exportTestText.copyResult("Copied"), unavailable: exportTestText.copyResult("Unavailable"), refused: exportTestText.copyResult("Refused") }));
    await journey.step("Enter on Copy as test");
    await page.keyboard.press("Tab");
    await expect(dock(page).getByRole("button", { name: dockText.exportTest.select })).toBeFocused();
    await journey.step("Tab to Select test");
    await page.keyboard.press("Enter");
    const exported = dock(page).getByTestId("qadi-test-export-text");
    await expect(exported).toBeFocused();
    await selectsAll(page, exported);
    await journey.scanned("the Test panel's export focused and selected");
    // Not judged beyond focus and the selection: the Inspector lets the export's block grow to its text, so focused it lies past
    // the Inspector's scroller and the viewport (ledger L-100, as the sub-view's tabpanel and the sequence region).

    // Pin question, then the pin's export in the Pins tab: Hide test gives focus back to the pin's Copy as test.
    await pressUntil(page, journey, "Shift+Tab", "Pin question", isNamed(dockText.pins.pinQuestion), { leftOut: SUB_PANEL });
    await page.keyboard.press("Enter");
    await expect(dock(page).getByRole("button", { name: dockText.pins.pinQuestion })).toBeFocused();
    await journey.step("Enter on Pin question");
    await backToSectionTab(page, journey);
    await pressUntil(page, journey, "ArrowRight", "the Pins tab", async (who) => (await onSectionTab(page)) && (who?.label ?? "").startsWith(dockText.pins.tab));
    await tabShown(page, new RegExp(`^${dockText.pins.tab}`));
    await pressUntil(page, journey, "Tab", "the pin's Copy as test", isNamed(dockText.pins.copyAsTest));
    await page.keyboard.press("Enter");
    // The export is prepared once the block opens, and its actions are drawn when it is ready: a Tab before then passes it.
    await expect(dock(page).getByTestId("qadi-test-export-hide")).toBeVisible();
    await journey.step("Enter on the pin's Copy as test opens its export");
    await journey.scanned("the pin's export open in the Pins tab");
    await pressUntil(page, journey, "Tab", "Hide test", isNamed(dockText.exportTest.hide), { leftOut: SUB_PANEL });
    await page.keyboard.press("Enter");
    await expect(dock(page).getByTestId("qadi-test-export")).toHaveCount(0);
    await expect.poll(async () => (await focusedInDock(page))?.label?.trim()).toBe(dockText.pins.copyAsTest);
    await journey.step("Enter on Hide test, focus back on Copy as test");

    await journey.finish();
  });

  test("decision 0: the Trace's sequence region by its keys, and the trace-id chip only in development", async ({ page, backlog }) => {
    test.setTimeout(60_000);
    const journey = await openFromTheHost(page, backlog);
    for (const excuse of RING_CUT_AT_THE_EDGE) journey.excuse(excuse);
    const polite = await listenPolitely(page);
    await inspectRow(page, journey, DECISION_0);
    await expect(dock(page).getByTestId("qadi-inspector-id")).toContainText("-0000");

    if (test.info().project.name === "development") {
      // The chip copies the trace id and says where to find it.
      await pressUntil(page, journey, "Tab", "Copy for Effect DevTools", isNamed(dockText.joins.copyTrace), { leftOut: SUB_PANEL });
      await page.keyboard.press("Enter");
      await polite.heard(copied(dockText.joins.copy));
      await expect(dock(page).getByRole("button", { name: dockText.joins.copyTrace })).toBeFocused();
      await journey.step("Enter on Copy for Effect DevTools");
    } else {
      await expect(dock(page).getByTestId("qadi-inspector-trace-chip"), "no chip in production").toHaveCount(0);
      await expect(dock(page).getByTestId("qadi-inspector-ids")).toContainText(dockText.ids.trace);
    }
    await journey.scanned("an allow in the Inspector, its ids shown");

    // An allow opens on Explanation; ArrowRight to Trace, whose view group switches to the sequence.
    await pressUntil(page, journey, "Tab", "the Explanation tab", (who) => who?.role === "tab" && (who.label ?? "").trim() === EXPLANATION, { leftOut: SUB_PANEL });
    await onSubView(page, EXPLANATION);
    await subViewKey(page, journey, "ArrowRight", TRACE);
    await expect(dock(page).getByTestId("qadi-trace")).toBeVisible();
    await pressUntil(page, journey, "Tab", "the Sequence view", isNamed("Sequence"), { leftOut: SUB_PANEL });
    await page.keyboard.press("Space");
    const sequence = dock(page).getByRole("region", { name: "Sequence of port calls" });
    await expect(sequence).toBeVisible();
    await expect(dock(page).getByRole("group", { name: "Trace view" }).getByRole("button", { name: "Sequence" })).toHaveAttribute("aria-pressed", "true");
    await journey.step("Space on Sequence");
    await journey.scanned("the Trace's sequence view");
    // Not judged beyond focus: the region grows with its messages instead of scrolling in a box of its own, so focused it lies
    // past the Inspector's scroller and the viewport, a contract the island fails today (ledger L-100, closed by the fix wave,
    // which judges these steps again).
    await page.keyboard.press("Tab");
    await expect(sequence).toBeFocused();
    for (const key of ["ArrowDown", "PageDown"]) {
      await scrollsDown(page, key, "the sequence");
      await expect(sequence).toBeFocused();
    }

    await journey.finish();
  });
});
