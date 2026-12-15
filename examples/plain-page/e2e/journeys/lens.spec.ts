/**
 * J-LENS: the lens by keyboard over the hostile page, in both builds (DVVER-01; UI-SPEC J-LENS, its rows for 123 item 2 and 125
 * VERIFICATION 2; 122's lens over arbitrary hosts).
 *
 * The page is loaded with `gate=linked` (`src/main.ts`): a `Cannot` guard over the host's `Linked action` button, linked to the
 * page's record `ev-1`, beside the `Can` guard over the marker inside the host widget's own open shadow root. `Lens` in the toolbar
 * turns `aria-pressed="true"` and the overlay draws a box over each guard, whose `--qd-x`, `--qd-y`, `--qd-w` and `--qd-h` equal the
 * guarded element's `getBoundingClientRect` within one CSS pixel (123 item 2), read in both builds because the lens is the same in
 * each. Shift+Tab leaves the dock for the page; Enter on `Linked action` is the keyboard's click, which the lens places by the element
 * it was made on (`gateIdOfClick`), so it picks that guard and opens the popover `dialog` named `Guard: Cannot` (`popoverDialogName`,
 * `state/GuardsView.ts`, not exported) with focus on the dialog container. Its buttons in tab order are the decision link `Decision
 * ev-1`, then the actions row the contract names: `Open in inspector`, `Pin question` and `Close guard details` (the close button's
 * literal `aria-label` in `src/dock/Popover.tsx`). No sandbox hold is drawn in either build: production has no sandbox, and the plain
 * page's development dock refuses to start one, since `mountDevtools` hands no binding's seam (L-112); the hold buttons on a started
 * sandbox are ledger L-116.
 *
 * A pick ends picking (the session is idle with its pick, `LensSession`), so the first Escape closes the popover, gives focus back
 * to `Lens` and leaves the lens drawn nowhere; the second finds nothing left to leave and keeps focus there. Escape while picking
 * leaves the lens with focus on `Lens`. Then the popover again, and `Open in inspector` lands on the Inspector tabpanel.
 *
 * A second test picks the widget's guard inside the page's own shadow root by keyboard: under `widget=button` the marker holds a
 * button (`src/HostWidget.ts`), which Tab reaches inside the root, and Enter on it opens `Guard: Can` with `Open in Guards` and
 * `Close guard details`, the guard being unlinked.
 *
 * Every key goes through `page.keyboard` and is followed by the judge's `step` (`support/Journey.ts`); `finish` closes it.
 */
import type { Locator, Page } from "@playwright/test";
import { dockText } from "@qadi/devtools";
import { TOGGLE_CHORD, allowProbe, dock, focusedInDock, pill } from "../dock.ts";
import { expect, rowsFor, test } from "../support/Fixture.ts";
import type { Journey } from "../support/Journey.ts";
import { startJourney } from "../support/Journey.ts";
import { onSelectedTab, openFromTheHost, pressUntil } from "../support/Open.ts";
import { backlogLoaded, lensOn, tabShown } from "../support/Waits.ts";

test.use({ backlog: 0 });

/** The page with its linked guard (`src/main.ts`). */
const LINKED_PAGE = "/?gate=linked";

/** The page whose widget marker holds a button (`src/main.ts`, `src/HostWidget.ts`). */
const WIDGET_PAGE = "/?widget=button";

/** The hold controls a started sandbox adds to the popover; none is drawn on this page. */
const HOLDS = [dockText.sandbox.holdPending, dockText.sandbox.holdRechecking, dockText.sandbox.releaseHold];

const lensToggle = (page: Page): Locator => dock(page).getByRole("button", { name: "Lens", exact: true });
const lensHost = (page: Page): Locator => page.locator(".qd-lens-host");
const popover = (page: Page): Locator => page.locator('.qd-lens-host .qd-lens-popover[role="dialog"]');

/**
 * The host page's focused element, named by its `data-testid` and, inside a host's shadow root, by the host's and then its tag
 * (`host-widget > button`); `undefined` when focus is on nothing or in an island.
 */
const hostFocus = (page: Page): Promise<string | undefined> =>
  page.evaluate(() => {
    let active = document.activeElement;
    if (active === null || active === document.body || active.closest("#dock-mount, .qd-lens-host, .qd-banner-host") !== null) return undefined;
    const path: Array<string> = [];
    for (;;) {
      path.push(active.getAttribute("data-testid") ?? active.tagName.toLowerCase());
      const inner: Element | null | undefined = active.shadowRoot?.activeElement;
      if (inner === null || inner === undefined) return path.join(" > ");
      active = inner;
    }
  });

/** The lens root's focused element: its role and its accessible name (its `aria-label`, else its text). */
const focusedInLens = (page: Page): Promise<{ readonly role: string | null; readonly name: string } | undefined> =>
  lensHost(page).evaluate((host) => {
    const active = host.shadowRoot?.activeElement;
    return active === null || active === undefined
      ? undefined
      : { role: active.getAttribute("role"), name: (active.getAttribute("aria-label") ?? active.textContent ?? "").trim() };
  });

/** Shift+Tab from the dock into the page until `target` (a {@link hostFocus} name) has focus, judging each stop in its root. */
const backIntoThePage = async (page: Page, journey: Journey, target: string): Promise<void> => {
  for (let presses = 1; ; presses += 1) {
    expect(presses, `${target} is reached within 10 presses of Shift+Tab`).toBeLessThanOrEqual(10);
    await page.keyboard.press("Shift+Tab");
    const where = `Shift+Tab ${String(presses)} towards ${target}`;
    const inDock = (await focusedInDock(page)) !== undefined;
    await journey.step(where, inDock ? undefined : { root: "host" });
    if (!inDock && (await hostFocus(page)) === target) return;
  }
};

/** From the dock's selected tab, Tab to `Lens` and turn it on with Enter: the overlay is drawn and focus stays on the toggle. */
const turnLensOn = async (page: Page, journey: Journey): Promise<void> => {
  // Its text carries an `aria-hidden` glyph, so it is found by its `data-focus`.
  await pressUntil(page, journey, "Tab", "Lens", (who) => who?.focus === "lens");
  await page.keyboard.press("Enter");
  await lensOn(page);
  await expect.poll(async () => (await focusedInDock(page))?.focus, { message: "Enter on Lens keeps focus on it" }).toBe("lens");
  await journey.step("Enter on Lens");
};

/** Enter on the focused guarded element: the popover named `name` opens with focus on its container. */
const pickByEnter = async (page: Page, journey: Journey, name: string): Promise<void> => {
  await page.keyboard.press("Enter");
  await expect(popover(page)).toBeVisible();
  await expect(popover(page)).toHaveAttribute("aria-label", name);
  await expect(lensHost(page).getByRole("dialog", { name, exact: true })).toHaveCount(1);
  await expect.poll(() => focusedInLens(page), { message: "focus is on the dialog container" }).toEqual({ role: "dialog", name });
  await journey.step(`Enter picks ${name}`, { root: "lens" });
};

/** Tabs through the popover's buttons from its container, judging each stop, and answers their names in tab order. */
const popoverButtons = async (page: Page, journey: Journey): Promise<ReadonlyArray<string>> => {
  const count = await popover(page).getByRole("button").count();
  const names: Array<string> = [];
  for (let index = 0; index < count; index += 1) {
    await page.keyboard.press("Tab");
    const who = await focusedInLens(page);
    expect(who, `Tab ${String(index + 1)} stays in the popover`).toBeDefined();
    names.push(who?.name ?? "");
    await journey.step(`Tab to the popover's ${who?.name ?? "?"}`, { root: "lens" });
  }
  return names;
};

/** Escape on the popover: it closes, focus is back on `Lens`, and the lens is drawn nowhere (the pick ended picking). */
const escapeToLens = async (page: Page, journey: Journey, what: string): Promise<void> => {
  await page.keyboard.press("Escape");
  await expect(popover(page)).toHaveCount(0);
  await expect(lensHost(page)).toHaveCount(0);
  await expect(lensToggle(page)).toHaveAttribute("aria-pressed", "false");
  await expect.poll(async () => (await focusedInDock(page))?.focus, { message: `${what}: focus is back on Lens` }).toBe("lens");
  await journey.step(what);
};

/** The overlay's box for guard `id` against the guarded element's own rectangle, each of its four properties within 1 px. */
const expectBoxOver = async (page: Page, id: string, element: Locator): Promise<void> => {
  const box = lensHost(page).locator(`[data-qadi-lens="${id}"]`);
  await expect(box).toHaveCount(1);
  const drawn = await box.evaluate((node) =>
    ["--qd-x", "--qd-y", "--qd-w", "--qd-h"].map((name) => (node instanceof HTMLElement ? parseFloat(node.style.getPropertyValue(name)) : Number.NaN)),
  );
  const rect = await element.evaluate((node) => {
    const own = node.getBoundingClientRect();
    return [own.left, own.top, own.width, own.height];
  });
  ["--qd-x", "--qd-y", "--qd-w", "--qd-h"].forEach((name, index) => {
    expect(Math.abs((drawn[index] ?? Number.NaN) - (rect[index] ?? Number.NaN)), `${id}'s ${name} is within 1 px of its element`).toBeLessThanOrEqual(1);
  });
};

/** The shown legend's chip covers no outlined box: it leaves the top centre when a guard lies under it there (NEW-17). */
const expectLegendClear = async (page: Page): Promise<void> => {
  const covered = await lensHost(page).evaluate((host) => {
    const root = host.shadowRoot;
    const legend = root?.querySelector(".qd-lens-legend");
    if (root === null || root === undefined || !(legend instanceof HTMLElement) || legend.hidden) return ["no legend shown"];
    const chip = legend.getBoundingClientRect();
    return Array.from(root.querySelectorAll<HTMLElement>(".qd-lens-box"))
      .filter((box) => {
        const rect = box.getBoundingClientRect();
        return rect.left < chip.right && chip.left < rect.right && rect.top < chip.bottom && chip.top < rect.bottom;
      })
      .map((box) => box.getAttribute("data-qadi-lens") ?? "?");
  });
  expect(covered, "the boxes the lens legend covers").toEqual([]);
};

test.describe("J-LENS: the lens by keyboard over the hostile page (DVVER-01)", () => {
  test("Lens on, the boxes over both guards, a linked gate picked by Enter, the popover's order, Escape twice, and Open in inspector", async ({
    page,
    backlog,
  }) => {
    const journey = await openFromTheHost(page, backlog, LINKED_PAGE);
    await turnLensOn(page, journey);

    // 123 item 2: each box sits on its guard, the host's button and the marker inside the widget's shadow root.
    await expectBoxOver(page, "linked-action", page.getByTestId("linked-action"));
    await expectBoxOver(page, "widget-action", page.getByTestId("widget-marker"));
    await expectLegendClear(page);
    await journey.scanned("the lens on over both guards");

    await backIntoThePage(page, journey, "linked-action");
    await pickByEnter(page, journey, "Guard: Cannot");
    await journey.scanned("the popover open on the linked gate");
    const names = await popoverButtons(page, journey);
    expect(names, "the popover's buttons in tab order").toEqual(["Decision ev-1", "Open in inspector", dockText.pins.pinQuestion, "Close guard details"]);
    expect(
      await popover(page).locator(".qd-popover-actions button").evaluateAll((all) => all.map((one) => (one.getAttribute("aria-label") ?? one.textContent ?? "").trim())),
      "the actions row: the primary, Pin question, then Close",
    ).toEqual(["Open in inspector", dockText.pins.pinQuestion, "Close guard details"]);
    for (const hold of HOLDS) expect(names, `no ${hold} without a started sandbox`).not.toContain(hold);

    await escapeToLens(page, journey, "the first Escape closes the popover");
    await page.keyboard.press("Escape");
    await expect(lensToggle(page)).toHaveAttribute("aria-pressed", "false");
    await expect(lensHost(page)).toHaveCount(0);
    await expect.poll(async () => (await focusedInDock(page))?.focus, { message: "the second Escape keeps focus on Lens" }).toBe("lens");
    await journey.step("the second Escape leaves the lens off");

    // Escape while picking leaves the lens.
    await page.keyboard.press("Enter");
    await lensOn(page);
    await journey.step("Enter on Lens again");
    await page.keyboard.press("Escape");
    await expect(lensToggle(page)).toHaveAttribute("aria-pressed", "false");
    await expect(lensHost(page)).toHaveCount(0);
    await expect.poll(async () => (await focusedInDock(page))?.focus, { message: "Escape while picking keeps focus on Lens" }).toBe("lens");
    await journey.step("Escape while picking leaves the lens");

    // Open in inspector: the Inspector's tabpanel.
    await page.keyboard.press("Enter");
    await lensOn(page);
    await journey.step("Enter on Lens to pick again");
    await backIntoThePage(page, journey, "linked-action");
    await pickByEnter(page, journey, "Guard: Cannot");
    await page.keyboard.press("Tab");
    await expect.poll(() => focusedInLens(page)).toEqual({ role: null, name: "Decision ev-1" });
    await journey.step("Tab to Decision ev-1", { root: "lens" });
    await page.keyboard.press("Tab");
    await expect.poll(() => focusedInLens(page)).toEqual({ role: null, name: "Open in inspector" });
    await journey.step("Tab to Open in inspector", { root: "lens" });
    await page.keyboard.press("Enter");
    await expect(popover(page)).toHaveCount(0);
    await tabShown(page, /^Inspector/);
    await expect.poll(async () => (await focusedInDock(page))?.role, { message: "focus after Open in inspector" }).toBe("tabpanel");
    await journey.step("Enter on Open in inspector lands on the Inspector's tabpanel");

    await journey.finish();
  });

  test("the guard inside the widget's open shadow root, reached by Tab and picked by Enter", async ({ page, backlog }) => {
    const journey = await startJourney(page);
    await allowProbe(page);
    await page.goto(WIDGET_PAGE);
    if (test.info().project.name === "development") await expect(pill(page)).toBeVisible();
    // The widget's button sits between the host field and the mount button, inside the widget's own root.
    for (const stop of ["host-input", "host-widget > button", "mount-dock"]) {
      await page.keyboard.press("Tab");
      await expect.poll(() => hostFocus(page)).toBe(stop);
      await journey.step(`Tab to ${stop}`, { root: "host" });
    }
    await page.keyboard.press(TOGGLE_CHORD);
    await tabShown(page, /^Log/);
    await backlogLoaded(page, rowsFor(backlog));
    await onSelectedTab(page);
    await journey.step("the selected tab after the chord");

    await turnLensOn(page, journey);
    await backIntoThePage(page, journey, "host-widget > button");
    await pickByEnter(page, journey, "Guard: Can");
    expect(await popoverButtons(page, journey), "an unlinked guard's buttons in tab order").toEqual(["Open in Guards", "Close guard details"]);
    await escapeToLens(page, journey, "Escape closes the popover");

    await journey.finish();
  });
});
