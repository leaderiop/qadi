/**
 * J-PINS: the Pins tab by keyboard on 5,042 rows, in both builds (DVVER-01; UI-SPEC J-PINS; 125 VERIFICATION deferred 3).
 *
 * The first test pins three questions from the Simulator (its own `action` typed for each, so the three differ), opens the Pins
 * tab and walks a card: the expectation group's `None`, `Allow` and `Deny`, the tally read after each; `Rename pin`, its
 * `Pin label` saved by Enter and kept by Escape (with `Save label` and `Keep old label` reached between), each returning focus to
 * `Rename pin`; `Open in Simulator`, which lands on the Simulator with `Update pin`; `Copy as test`, whose export copies with its
 * result said; and `Export pins`. Then `Remove pin` three times: on the first card focus moves to the next card, on the last to
 * the previous one, and on the only one to the tabpanel.
 *
 * `Clear stored pins` is drawn only above a store the dock could not read, so the second test puts text no pin list decodes
 * under the pins key before the page loads (in both storages: the development mount keeps pins in `localStorage`, the on-demand
 * mount in `sessionStorage`). Its first press asks, with focus on `Keep stored pins` (the safe default, asserted before anything
 * else is pressed), and Enter there keeps the stored text and gives focus back to `Clear stored pins`. The confirming `Clear
 * stored pins` is never pressed.
 *
 * A button Tab focuses in the Pins tab is scrolled to the edge of `.qd-pins`, whose ring is cut there (ledger L-101, excused from
 * the judge's one line that reads it). Every key goes through `page.keyboard` and is followed by the judge's `step`
 * (`support/Journey.ts`); `finish` closes it.
 */
import type { Locator, Page } from "@playwright/test";
import { dockText, exportTestText, pinsText } from "@qadi/devtools";
import { dock, focusedInDock } from "../dock.ts";
import { expect, test } from "../support/Fixture.ts";
import type { Journey } from "../support/Journey.ts";
import { backToSectionTab, isFocused, openFromTheHost, pressUntil, toSection } from "../support/Open.ts";
import { listenPolitely } from "../support/Waits.ts";

/** The island's page-storage key for pins (`PinStorage.ts`). */
const PINS_KEY = "qadi:devtools-ui:pins";

/** Text no pin list decodes. */
const UNREADABLE = "{";

/** The Pins scroller cuts a focused button's ring at its edge (ledger L-101, closed by the fix wave, which removes this excuse). */
const RING_CUT_AT_THE_EDGE = { line: "the ring box against div.qd-pins", ledger: "L-101" };

const pins = dockText.pins;
const button = (scope: Locator, name: string): Locator => scope.getByRole("button", { name, exact: true });


/** Presses `key` until `target` has focus, judging every stop. */
const reach = (page: Page, journey: Journey, key: string, target: Locator, what: string): Promise<void> =>
  pressUntil(page, journey, key, what, () => isFocused(target), { limit: 40 });

/** `key` on the focused `target`, which keeps focus. */
const press = async (page: Page, journey: Journey, key: string, target: Locator, what: string): Promise<void> => {
  await page.keyboard.press(key);
  await expect(target, `${key} on ${what} keeps focus`).toBeFocused();
  await journey.step(`${key} on ${what}`);
};

/** The tally of the three pins with the first one's expectation failing, holding, or none set. */
const TALLY = {
  fails: pinsText.tally({ passed: 0, failed: 1, pending: 0, unresolved: 0, unasserted: 2 }),
  holds: pinsText.tally({ passed: 1, failed: 0, pending: 0, unresolved: 0, unasserted: 2 }),
  none: pinsText.tally({ passed: 0, failed: 0, pending: 0, unresolved: 0, unasserted: 3 }),
};

/** Each copy's three possible results: the copy ran, whatever the browser allowed. */
const COPIED = [exportTestText.copyResult("Copied"), exportTestText.copyResult("Unavailable"), exportTestText.copyResult("Refused")];

test.describe("J-PINS: the Pins tab by keyboard (DVVER-01)", () => {
  test("three questions pinned; a card's expectation, rename, Open in Simulator, Copy as test and Export pins; Remove pin to the next card, the previous and the tabpanel", async ({
    page,
    backlog,
  }) => {
    test.setTimeout(90_000);
    const journey = await openFromTheHost(page, backlog);
    journey.excuse(RING_CUT_AT_THE_EDGE);
    // The Simulator's scroller cuts a focused control's ring too (ledger L-111, as J-SIM excuses it).
    journey.excuse({ line: "the ring box against div.qd-sim", ledger: "L-111" });
    const polite = await listenPolitely(page);

    // Three questions pinned from the Simulator: the action typed, then Pin question, for each.
    await toSection(page, journey, "ArrowRight", "Simulator");
    const pinQuestion = button(dock(page), pins.pinQuestion);
    const action = dock(page).getByRole("textbox", { name: "action", exact: true });
    for (const verb of ["read", "edit", "share"]) {
      await reach(page, journey, "Tab", action, "action");
      await page.keyboard.press("ControlOrMeta+A");
      await page.keyboard.type(verb);
      await expect(action).toHaveValue(verb);
      await journey.step(`${verb} typed into action`);
      await reach(page, journey, "Shift+Tab", pinQuestion, pins.pinQuestion);
      await press(page, journey, "Enter", pinQuestion, pins.pinQuestion);
    }

    await backToSectionTab(page, journey);
    await toSection(page, journey, "ArrowRight", pins.tab);
    const cards = dock(page).getByTestId("qadi-pin");
    await expect(cards).toHaveCount(3);
    await journey.scanned("the Pins tab with three cards");
    const tally = dock(page).locator(".qd-pins-tally");
    const first = cards.first();

    // The expectation group: each pin is denied (the subject holds no doc:read), so Allow fails, Deny holds and None asserts nothing.
    const expectation = first.getByRole("group", { name: pins.expectation, exact: true });
    const none = button(expectation, pins.none);
    await reach(page, journey, "Tab", none, `the first card's ${pins.none}`);
    await expect(none).toHaveAttribute("aria-pressed", "true");
    await expect(tally).toHaveText(TALLY.none);
    await reach(page, journey, "Tab", button(expectation, pins.allow), pins.allow);
    await press(page, journey, "Enter", button(expectation, pins.allow), pins.allow);
    await expect(button(expectation, pins.allow)).toHaveAttribute("aria-pressed", "true");
    await expect(tally).toHaveText(TALLY.fails);
    await journey.scanned("a pin whose expectation fails");
    await reach(page, journey, "Tab", button(expectation, pins.deny), pins.deny);
    await press(page, journey, "Space", button(expectation, pins.deny), pins.deny);
    await expect(button(expectation, pins.deny)).toHaveAttribute("aria-pressed", "true");
    await expect(tally).toHaveText(TALLY.holds);
    await reach(page, journey, "Shift+Tab", none, pins.none);
    await press(page, journey, "Enter", none, pins.none);
    await expect(tally).toHaveText(TALLY.none);
    await reach(page, journey, "Tab", button(expectation, pins.deny), pins.deny);
    await press(page, journey, "Enter", button(expectation, pins.deny), pins.deny);
    await expect(tally).toHaveText(TALLY.holds);

    // Rename pin: Enter saves, Escape keeps, and each gives focus back to Rename pin.
    const rename = button(first, pins.renamePin);
    const label = first.getByRole("textbox", { name: pins.pinLabel, exact: true });
    await reach(page, journey, "Tab", rename, pins.renamePin);
    await page.keyboard.press("Enter");
    await expect(label).toBeFocused();
    await journey.step(`Enter on ${pins.renamePin}`);
    await journey.scanned("the label editor open");
    await page.keyboard.type("first question");
    await page.keyboard.press("Enter");
    await expect(rename).toBeFocused();
    await expect(first.locator(".qd-strong").first()).toHaveText("first question");
    await polite.heard(pinsText.announce.renamed("first question"));
    await journey.step("Enter saves the label");
    await page.keyboard.press("Enter");
    await expect(label).toBeFocused();
    await expect(label).toHaveValue("first question");
    await journey.step(`Enter on ${pins.renamePin} again`);
    await page.keyboard.type("not kept");
    await journey.step("a label typed");
    for (const name of [pins.saveLabel, pins.keepOldLabel]) {
      await page.keyboard.press("Tab");
      await expect(button(first, name)).toBeFocused();
      await journey.step(`Tab to ${name}`);
    }
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Shift+Tab");
    await expect(label).toBeFocused();
    await journey.step(`Shift+Tab back to ${pins.pinLabel}`);
    await page.keyboard.press("Escape");
    await expect(rename).toBeFocused();
    await expect(first.locator(".qd-strong").first()).toHaveText("first question");
    await journey.step("Escape keeps the old label");

    // Open in Simulator: the Simulator holds the pin's question, with Update pin.
    await reach(page, journey, "Shift+Tab", button(first, pins.openInSimulator), pins.openInSimulator);
    await page.keyboard.press("Enter");
    await expect(dock(page).getByRole("tab", { name: /^Simulator/ })).toHaveAttribute("aria-selected", "true");
    await expect.poll(async () => (await focusedInDock(page))?.role).toBe("tabpanel");
    await expect(dock(page).getByTestId("qadi-simulator-editing")).toHaveText(pins.editing("first question"));
    await journey.step(`Enter on ${pins.openInSimulator}`);
    await reach(page, journey, "Tab", button(dock(page), pins.updatePin), pins.updatePin);

    // Back to the Pins tab: Copy as test opens the card's export, whose copy says its result, and Hide test gives focus back.
    await backToSectionTab(page, journey);
    await toSection(page, journey, "ArrowRight", pins.tab);
    // The card's own `Copy as test`, not the export block's button of the same name below it.
    const copy = first.getByTestId("qadi-pin-copy");
    await reach(page, journey, "Tab", copy, `the first card's ${pins.copyAsTest}`);
    await press(page, journey, "Enter", copy, pins.copyAsTest);
    const block = first.getByTestId("qadi-test-export");
    await expect(block.getByTestId("qadi-test-export-hide")).toBeVisible();
    const blockCopy = block.getByTestId("qadi-test-export-copy");
    await reach(page, journey, "Tab", blockCopy, `the export's ${dockText.exportTest.copy}`);
    await page.keyboard.press("Enter");
    await polite.heard(COPIED);
    await journey.step(`Enter on the export's ${dockText.exportTest.copy}`);
    await reach(page, journey, "Tab", block.getByTestId("qadi-test-export-hide"), dockText.exportTest.hide);
    await page.keyboard.press("Enter");
    await expect(block).toHaveCount(0);
    await expect(copy).toBeFocused();
    await journey.step(`Enter on ${dockText.exportTest.hide}`);

    // Export pins: the suite's export under the header, and Hide test back to Export pins.
    const exportPins = dock(page).getByTestId("qadi-pins-export");
    await reach(page, journey, "Shift+Tab", exportPins, pins.exportPins);
    await expect(exportPins).not.toHaveAttribute("aria-disabled", "true");
    await press(page, journey, "Enter", exportPins, pins.exportPins);
    const suite = dock(page).getByTestId("qadi-test-export");
    // The export is prepared once the block opens; its actions are drawn when it is ready.
    await expect(suite.getByTestId("qadi-test-export-hide")).toBeVisible();
    await reach(page, journey, "Tab", suite.getByTestId("qadi-test-export-hide"), dockText.exportTest.hide);
    await page.keyboard.press("Enter");
    await expect(suite).toHaveCount(0);
    await expect(exportPins).toBeFocused();
    await journey.step(`Enter on ${dockText.exportTest.hide} under the header`);

    // Remove pin: the first card's moves focus to the next card, the last card's to the previous, and the only one's to the tabpanel.
    const secondLabel = (await cards.nth(1).locator(".qd-strong").first().textContent()) ?? "";
    await reach(page, journey, "Tab", button(first, pins.removePin), `the first card's ${pins.removePin}`);
    await page.keyboard.press("Enter");
    await expect(cards).toHaveCount(2);
    await expect(cards.first().locator(".qd-strong").first()).toHaveText(secondLabel);
    await expect(cards.first()).toBeFocused();
    await polite.heard(pinsText.announce.removed("first question"));
    await journey.step(`Enter on the first card's ${pins.removePin}: focus on the next card`);
    const firstLabel = (await cards.first().locator(".qd-strong").first().textContent()) ?? "";
    await reach(page, journey, "Tab", button(cards.last(), pins.removePin), `the last card's ${pins.removePin}`);
    await page.keyboard.press("Enter");
    await expect(cards).toHaveCount(1);
    await expect(cards.first().locator(".qd-strong").first()).toHaveText(firstLabel);
    await expect(cards.first()).toBeFocused();
    await journey.step(`Enter on the last card's ${pins.removePin}: focus on the previous card`);
    await reach(page, journey, "Tab", button(cards.first(), pins.removePin), `the only card's ${pins.removePin}`);
    await page.keyboard.press("Enter");
    await expect(cards).toHaveCount(0);
    await expect.poll(async () => (await focusedInDock(page))?.role).toBe("tabpanel");
    await journey.step(`Enter on the only card's ${pins.removePin}: focus on the tabpanel`);

    await journey.finish();
  });

  test("Clear stored pins over a store the dock could not read: the first press focuses Keep stored pins, and Enter there keeps the store", async ({
    page,
    backlog,
  }) => {
    await page.addInitScript(
      ({ key, text }) => {
        localStorage.setItem(key, text);
        sessionStorage.setItem(key, text);
      },
      { key: PINS_KEY, text: UNREADABLE },
    );
    const journey = await openFromTheHost(page, backlog);
    journey.excuse(RING_CUT_AT_THE_EDGE);
    await toSection(page, journey, "ArrowRight", pins.tab);
    const refusal = dock(page).getByTestId("qadi-pins-refusal");
    await expect(refusal).toBeVisible();
    await journey.scanned("the Pins tab refusing a store it could not read");

    const clear = button(refusal, pins.clearStored);
    await reach(page, journey, "Tab", clear, pins.clearStored);
    await page.keyboard.press("Enter");
    // The safe default first: focus on Keep stored pins, the confirming Clear beside it never pressed.
    const keep = button(refusal, pins.keepStored);
    await expect(keep).toBeFocused();
    await expect(refusal).toContainText(pins.clearConfirm);
    await journey.step(`Enter on ${pins.clearStored}: focus on ${pins.keepStored}`);
    await journey.scanned(`${pins.clearStored} asking, ${pins.keepStored} focused`);
    await page.keyboard.press("Enter");
    await expect(clear).toBeFocused();
    await expect(refusal).not.toContainText(pins.clearConfirm);
    await journey.step(`Enter on ${pins.keepStored}: focus back on ${pins.clearStored}`);
    const stored = await page.evaluate((key) => [localStorage.getItem(key), sessionStorage.getItem(key)], PINS_KEY);
    expect(stored, "Keep stored pins left the stored text as it was").toEqual([UNREADABLE, UNREADABLE]);

    await journey.finish();
  });
});
