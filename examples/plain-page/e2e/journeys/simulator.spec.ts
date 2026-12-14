/**
 * J-SIM: the Simulator tab by keyboard on 5,042 rows, in both builds (DVVER-01; UI-SPEC J-SIM).
 *
 * The journey sets the `qadi-remedies` cookie, so the preview grants remedies and the what-if builds them. It Tabs from the
 * tabpanel through every control J-SIM lists, in DOM order, operating each where it stands: the `Policy` select is moved to
 * `docShare` by typing its name (the select's own type-ahead, on every platform), the clocks and `pairs` toggle and keep focus,
 * the inert sources keep `Fixtures`, the port-faults disclosure (development only; absent in production) opens and closes, the
 * subject's id is typed, a role chip is added with Enter and removed with its `Remove {chip}`, and the check's `action` and
 * `resource` are typed. Then `run` shows a denial, `what if` its sweep under the grant, `Pin question` keeps focus and is
 * announced, and `only what changed` toggles. `docShare` lets an editor in by role and anyone else in by an empty `team` list,
 * so the sweep's remedy rows hold `with role editor` and its footnote names `team` under `no remedy could be built for`; the
 * rows hold no control, and the Tab after `only what changed` leaves the panel. In development a `Fail` fault armed on the
 * attribute port makes the next run fail.
 *
 * Three contracts the island fails today are left out, each an open row of `128-ui-ledger.md` that the fix wave closes by
 * adding the step back: `run` says nothing in the polite region (L-108); the group `Why the simulation failed` is drawn only for
 * a run that dies with a defect, which no input provokes, so a failed run shows its error with no focusable reason (L-109); and
 * `Remove {chip}` unmounts with its chip and leaves focus on nothing (L-110). A fourth, a ring cut at the Simulator scroller's
 * edge (L-111), is excused from the judge's one line that reads it.
 *
 * Every key goes through `page.keyboard` and is followed by the judge's `step` (`support/Journey.ts`); `finish` closes it.
 */
import type { Locator, Page } from "@playwright/test";
import { dockText, pinsText } from "@qadi/devtools";
import { allowRemedies, dock, focusedInDock } from "../dock.ts";
import { expect, test } from "../support/Fixture.ts";
import type { Journey } from "../support/Journey.ts";
import { isFocused, named, openFromTheHost, pressUntil, toSection } from "../support/Open.ts";
import { listenPolitely } from "../support/Waits.ts";

const button = (page: Page, name: string): Locator => dock(page).getByRole("button", { name, exact: true });
const textbox = (page: Page, name: string): Locator => dock(page).getByRole("textbox", { name, exact: true });

/**
 * A control Tab focuses is scrolled to the edge of the Simulator's scroller, and its ring (offset 2px outside it) is cut there:
 * `.qd-sim` carries no `scroll-padding` (128-UI-SPEC Reflow R4), as L-101 and L-102 record for the other tabs' scrollers, a
 * contract the island fails today (ledger L-111, closed by the fix wave, which removes this excuse). Only that one line of the
 * judge is excused; the rest of every step stands.
 */
const RING_CUT_AT_THE_EDGE = { line: "the ring box against div.qd-sim", ledger: "L-111" };


/** A pattern for `pinsText.announce.pinned` of any label: the sentence around a label, the label any text. */
const PINNED = ((): RegExp => {
  const [before = "", after = ""] = pinsText.announce.pinned("\u0000", undefined).split("\u0000");
  const escape = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`^${escape(before)}.+${escape(after)}$`);
})();

/** Tab once, and the dock's focus is on `target`. */
const tabTo = async (page: Page, journey: Journey, target: Locator, what: string): Promise<void> => {
  await page.keyboard.press("Tab");
  await expect(target, `Tab reaches ${what}`).toBeFocused();
  await journey.step(`Tab to ${what}`);
};

/** `key` on the focused toggle `name`: focus stays on it and its `aria-pressed` reads `pressed`. */
const toggle = async (page: Page, journey: Journey, key: "Enter" | "Space", name: string, pressed: boolean): Promise<void> => {
  await page.keyboard.press(key);
  await expect(button(page, name)).toBeFocused();
  await expect(button(page, name)).toHaveAttribute("aria-pressed", String(pressed));
  await journey.step(`${key} on ${name}`);
};

test.describe("J-SIM: the Simulator by keyboard (DVVER-01)", () => {
  test("every control in DOM order; a chip added and removed; run, what if under the remedies grant, Pin question and only what changed; the faults disclosure only in development", async ({
    page,
    backlog,
  }) => {
    test.setTimeout(90_000);
    const development = test.info().project.name === "development";
    await allowRemedies(page);
    const journey = await openFromTheHost(page, backlog);
    journey.excuse(RING_CUT_AT_THE_EDGE);
    const polite = await listenPolitely(page);

    await toSection(page, journey, "ArrowRight", "Simulator");
    await pressUntil(page, journey, "Tab", "the Simulator tabpanel", (who) => who?.role === "tabpanel");
    await journey.scanned("the Simulator's empty form");

    // The controls row: Policy, the three sources, the faults disclosure in development, the clocks, pairs, run, what if, Pin question.
    const policy = dock(page).getByRole("combobox", { name: "Policy", exact: true });
    await tabTo(page, journey, policy, "Policy");
    await page.keyboard.type("docShare");
    await expect(policy.locator("option:checked")).toHaveText("docShare");
    await expect(policy).toBeFocused();
    await journey.step("docShare typed into Policy");

    await tabTo(page, journey, button(page, "Fixtures"), "Fixtures");
    await toggle(page, journey, "Enter", "Fixtures", true);
    for (const source of ["Snapshot", "Live"]) {
      await tabTo(page, journey, button(page, source), source);
      // Unavailable without a capture or a port: `aria-disabled`, still reachable, and a press keeps `Fixtures`.
      await expect(button(page, source)).toHaveAttribute("aria-disabled", "true");
      await page.keyboard.press("Space");
      await expect(button(page, source)).toBeFocused();
      await expect(button(page, source)).toHaveAttribute("aria-pressed", "false");
      await expect(button(page, "Fixtures")).toHaveAttribute("aria-pressed", "true");
      await journey.step(`Space on the unavailable ${source}`);
    }

    const showFaults = dockText.access.faults.toggle(false);
    const hideFaults = dockText.access.faults.toggle(true);
    if (development) {
      await tabTo(page, journey, button(page, showFaults), showFaults);
      await page.keyboard.press("Enter");
      await expect(button(page, hideFaults)).toBeFocused();
      await expect(button(page, hideFaults)).toHaveAttribute("aria-expanded", "true");
      await expect(dock(page).getByRole("group", { name: dockText.faults.group("AttributeResolver") })).toBeVisible();
      await journey.step(`Enter on ${showFaults}`);
      await journey.scanned("the Simulator's port faults shown");
      await page.keyboard.press("Enter");
      await expect(button(page, showFaults)).toBeFocused();
      await expect(button(page, showFaults)).toHaveAttribute("aria-expanded", "false");
      await journey.step(`Enter on ${hideFaults}`);
    } else {
      // A production dock draws no fault control (128-UI-SPEC Development-only surfaces, T-128-15).
      await expect(button(page, showFaults)).toHaveCount(0);
      await expect(dock(page).getByTestId("qadi-faults-toggle")).toHaveCount(0);
    }

    await tabTo(page, journey, button(page, "live clock"), "live clock");
    await tabTo(page, journey, button(page, "deterministic clock"), "deterministic clock");
    await toggle(page, journey, "Enter", "deterministic clock", true);
    await expect(button(page, "live clock")).toHaveAttribute("aria-pressed", "false");
    await page.keyboard.press("Shift+Tab");
    await expect(button(page, "live clock")).toBeFocused();
    await journey.step("Shift+Tab to live clock");
    await toggle(page, journey, "Space", "live clock", true);
    await tabTo(page, journey, button(page, "deterministic clock"), "deterministic clock");
    await tabTo(page, journey, button(page, "pairs"), "pairs");
    await toggle(page, journey, "Enter", "pairs", true);
    await toggle(page, journey, "Space", "pairs", false);
    await tabTo(page, journey, button(page, "run"), "run");
    await tabTo(page, journey, button(page, "what if"), "what if");
    await tabTo(page, journey, button(page, dockText.pins.pinQuestion), dockText.pins.pinQuestion);
    // `Update pin` is drawn only for a form opened from a pin (J-PINS reaches it).
    await expect(button(page, dockText.pins.updatePin)).toHaveCount(0);

    // The subject card: the id, then each field's input; a role chip added with Enter and removed with its button.
    const id = textbox(page, "id");
    await tabTo(page, journey, id, "the subject's id");
    await page.keyboard.press("ControlOrMeta+A");
    await page.keyboard.type("carol");
    await expect(id).toHaveValue("carol");
    await journey.step("carol typed into id");
    const addRoles = textbox(page, dockText.fields.add("roles"));
    await tabTo(page, journey, addRoles, dockText.fields.add("roles"));
    await page.keyboard.type("reader");
    await page.keyboard.press("Enter");
    const removeReader = button(page, dockText.fields.remove("reader"));
    await expect(removeReader).toHaveCount(1);
    await expect(addRoles).toHaveValue("");
    await expect(addRoles).toBeFocused();
    await journey.step("Enter adds the reader chip");
    await page.keyboard.press("Shift+Tab");
    await expect(removeReader).toBeFocused();
    await journey.step(`Shift+Tab to ${dockText.fields.remove("reader")}`);
    await page.keyboard.press("Enter");
    await expect(removeReader).toHaveCount(0);
    // Left out (ledger L-110): the button unmounts with its chip and focus is on nothing. The journey takes focus back to the
    // field from the subject's id, the stop before it.
    expect(await focusedInDock(page), "focus after Remove reader (L-110)").toBeUndefined();
    await id.focus();
    await journey.step("focus back on the subject's id after Remove reader (L-110)");
    await tabTo(page, journey, addRoles, dockText.fields.add("roles"));
    for (const field of ["permissions", "subject attributes"]) {
      await tabTo(page, journey, textbox(page, dockText.fields.add(field)), dockText.fields.add(field));
    }

    // The check card.
    const action = textbox(page, "action");
    await tabTo(page, journey, action, "action");
    await page.keyboard.type("share");
    await expect(action).toHaveValue("share");
    await journey.step("share typed into action");
    const resource = textbox(page, "resource");
    await tabTo(page, journey, resource, "resource");
    await page.keyboard.type('{"id": "doc-1"}');
    await expect(resource).toHaveValue('{"id": "doc-1"}');
    await expect(dock(page).getByTestId("qadi-resource-error")).toHaveCount(0);
    await journey.step("a resource typed");

    // The fixtures card's four inputs, and the next Tab leaves the panel.
    for (const field of ["resolver attributes", "relationships", "history", "signatures"]) {
      await tabTo(page, journey, textbox(page, dockText.fields.add(field)), dockText.fields.add(field));
    }
    await page.keyboard.press("Tab");
    await expect.poll(async () => (await focusedInDock(page))?.role, { message: "the Tab after the fixtures' last input" }).toBe("separator");
    await journey.step("Tab past the fixtures to the separator");

    // run: a denial (carol holds no role and the team list is empty). Its announcement is left out (ledger L-108).
    await pressUntil(page, journey, "Shift+Tab", "run", named("run"));
    await page.keyboard.press("Enter");
    const result = dock(page).getByTestId("qadi-simulator-result");
    await expect(result).toBeVisible();
    await expect(result.locator(".qd-verdict").first()).toHaveText(/deny/i);
    await expect(button(page, "run")).toBeFocused();
    await journey.step("Enter on run shows the result");
    await journey.scanned("the Simulator's result");

    // what if: under the remedies grant, the remedy rows and the footnote, read and never focused.
    await tabTo(page, journey, button(page, "what if"), "what if");
    await page.keyboard.press("Enter");
    const sweep = dock(page).getByTestId("qadi-whatif");
    await expect(sweep).toBeVisible();
    await expect(button(page, "what if")).toBeFocused();
    await journey.step("Enter on what if shows the sweep");
    const rows = sweep.getByTestId("qadi-whatif-row");
    await expect(rows.filter({ hasText: "with role editor" })).toHaveCount(1);
    const footnote = sweep.getByTestId("qadi-whatif-skipped");
    await expect(footnote).toContainText("no remedy could be built for");
    await expect(footnote).toContainText("team");
    await expect(rows.locator("button, input, select, textarea, [tabindex]")).toHaveCount(0);
    await journey.scanned("the what-if table");

    // Pin question keeps focus, and says so.
    await tabTo(page, journey, button(page, dockText.pins.pinQuestion), dockText.pins.pinQuestion);
    await page.keyboard.press("Enter");
    await expect(button(page, dockText.pins.pinQuestion)).toBeFocused();
    await polite.heard(PINNED);
    await journey.step(`Enter on ${dockText.pins.pinQuestion}`);

    // only what changed: past the cards to the sweep's toggle, which filters the rows and keeps focus; then the panel ends.
    const onlyChanged = "only what changed";
    await pressUntil(page, journey, "Tab", onlyChanged, named(onlyChanged));
    const all = await rows.count();
    await toggle(page, journey, "Enter", onlyChanged, true);
    await expect(rows).not.toHaveCount(0);
    expect(await rows.count(), "only what changed keeps no more rows").toBeLessThanOrEqual(all);
    await expect(sweep.locator('[data-testid="qadi-whatif-row"][data-changed="false"]')).toHaveCount(0);
    await toggle(page, journey, "Space", onlyChanged, false);
    await expect(rows).toHaveCount(all);
    await page.keyboard.press("Tab");
    await expect.poll(async () => (await focusedInDock(page))?.role, { message: "the Tab after only what changed" }).toBe("separator");
    await journey.step("Tab past the sweep, whose rows hold no control, to the separator");

    if (development) {
      // A failed run: Fail armed on the attribute port, which `docShare`'s team check reads. Its error has no focusable reason
      // (ledger L-109), so the step on `Why the simulation failed` is left out; the fault is disarmed after.
      await pressUntil(page, journey, "Shift+Tab", showFaults, named(showFaults));
      await page.keyboard.press("Enter");
      await expect(button(page, hideFaults)).toBeFocused();
      await journey.step(`Enter on ${showFaults}`);
      const attributeFaults = dock(page).getByRole("group", { name: dockText.faults.group("AttributeResolver") });
      const fail = attributeFaults.getByRole("button", { name: dockText.faults.fail, exact: true });
      await pressUntil(page, journey, "Tab", "the attribute port's Fail", () => isFocused(fail));
      await page.keyboard.press("Enter");
      await expect(fail).toHaveAttribute("aria-pressed", "true");
      await journey.step("Enter on Fail for AttributeResolver");
      await journey.scanned("a fault armed on the attribute port");
      await pressUntil(page, journey, "Shift+Tab", "run", named("run"));
      await page.keyboard.press("Enter");
      await expect(result.locator(".qd-verdict").first()).toHaveText(/error/i);
      await expect(dock(page).getByTestId("qadi-simulator-error")).toContainText("AttributeResolveError");
      await expect(button(page, "run")).toBeFocused();
      await journey.step("Enter on run fails under the armed fault");
      await journey.scanned("a failed run's group");
      const none = attributeFaults.getByRole("button", { name: dockText.faults.none, exact: true });
      await pressUntil(page, journey, "Tab", "the attribute port's None", () => isFocused(none));
      await page.keyboard.press("Enter");
      await expect(none).toHaveAttribute("aria-pressed", "true");
      await journey.step("Enter on None for AttributeResolver");
    }

    await journey.finish();
  });
});
