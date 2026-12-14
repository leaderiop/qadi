/**
 * The shell's keyboard journeys on a 5,042-row log, in both builds (DVVER-01; UI-SPEC J-OPEN, J-TABS, J-TOOLBAR, J-MODAL).
 *
 * Every key is pressed through `page.keyboard`, and every press is followed by the journey judge's `step`
 * (`support/Journey.ts`): focus on an element of the root the step names, the island's ring on it, and the element and its
 * ring wholly in view. Each journey ends with `finish`: no policy violation, no console error, no pointer.
 *
 * In production the page is Dormant until the chord's probe of the diagnostics route answers 200, so the probe's cookie is
 * set before the page loads; in development the eager mount draws the pill at load.
 */
import type { Page } from "@playwright/test";
import { dockText } from "@qadi/devtools";
import { TOGGLE_CHORD, allowProbe, computed, dock, focusedInDock, pill } from "../dock.ts";
import { expect, rowsFor, test } from "../support/Fixture.ts";
import type { Journey } from "../support/Journey.ts";
import { startJourney } from "../support/Journey.ts";
import { backlogLoaded, lensOn, tabShown } from "../support/Waits.ts";

/**
 * Each tab's visible name, in the tablist's order (`TAB_ORDER`): the island's own labels, and `dockText`'s where it holds
 * one. A tab's name is followed by its count, so a focused tab is matched by the start of its text.
 */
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

/** The tab the dock opens on, and the one the tablist ends with. */
const FIRST_TAB = TAB_NAMES[0] ?? "";
const LAST_TAB = TAB_NAMES[TAB_NAMES.length - 1] ?? "";

/** `--qd-surface` as each scheme writes it (`styles/Tokens.ts`). */
const SURFACE = { light: "#f7f8fa", dark: "#14161a" } as const;

/** Focus is on the tab named `name`, and that tab is selected: the tablist activates on focus. */
const onTab = (page: Page, name: string): Promise<void> =>
  expect
    .poll(async () => {
      const who = await focusedInDock(page);
      return who?.role === "tab" && who.selected === "true" && (who.label ?? "").startsWith(name);
    }, { message: `focus is on the selected ${name} tab` })
    .toBe(true);

/** Focus is on the dock's button whose accessible name is `name`. */
const onButton = (page: Page, name: string): Promise<void> =>
  expect(dock(page).getByRole("button", { name, exact: true }), `focus is on ${name}`).toBeFocused();

/** The computed `--qd-surface` the open dock is painted with. */
const surface = async (page: Page): Promise<string> => (await computed(dock(page), "--qd-surface")).trim().toLowerCase();

/** Whether the dock's focused element is its tabpanel, or inside it. */
const focusInPanel = (page: Page): Promise<"panel" | "inside" | "outside"> =>
  page.evaluate(() => {
    const active = document.querySelector("#dock-mount > div")?.shadowRoot?.activeElement;
    if (active === null || active === undefined) return "outside";
    if (active.getAttribute("role") === "tabpanel") return "panel";
    return active.closest('[role="tabpanel"]') === null ? "outside" : "inside";
  });

/**
 * Whether the dock element `selector` names can take focus: the element is asked to focus by script and the answer is read
 * back through the dock's root, after which focus is put back where it was. Under a host modal the dock is inert, so it
 * cannot.
 */
const dockTakesFocus = (page: Page, selector: string): Promise<boolean> =>
  page.evaluate((target) => {
    const root = document.querySelector("#dock-mount > div")?.shadowRoot;
    const element = root?.querySelector(target);
    if (root === null || root === undefined || !(element instanceof HTMLElement)) throw new Error(`no ${target} in the dock`);
    const before = document.activeElement;
    element.focus();
    const took = root.activeElement === element;
    if (took && before instanceof HTMLElement) before.focus();
    return took;
  }, selector);

/** Focus is on the dock's selected tab: the state a toggle chord that opens the dock leaves (BEH-QD-1079). */
const onSelectedTab = (page: Page): Promise<void> =>
  expect.poll(() => focusedInDock(page)).toMatchObject({ role: "tab", selected: "true" });

/** Focus is on the collapsed dock's pill. */
const onPill = (page: Page): Promise<void> => expect.poll(() => focusedInDock(page)).toMatchObject({ focus: "pill" });

/**
 * Loads the page with the judge installed and Tabs from its start to a host control: the host field first, then the button
 * after it. The chord is pressed from the button, because the island leaves the chord to an editable field (`ToggleKey.ts`).
 */
const fromTheHost = async (page: Page): Promise<Journey> => {
  const journey = await startJourney(page);
  await allowProbe(page);
  await page.goto("/");
  if (test.info().project.name === "development") await expect(pill(page)).toBeVisible();
  await page.keyboard.press("Tab");
  await expect(page.getByTestId("host-input")).toBeFocused();
  await journey.step("the host field", { root: "host" });
  await page.keyboard.press("Tab");
  await expect(page.getByTestId("mount-dock")).toBeFocused();
  await journey.step("the host button after the field", { root: "host" });
  return journey;
};

/** Opens the dock from the host with the chord and waits for the backlog, focus on the selected tab. */
const openFromTheHost = async (page: Page, backlog: number): Promise<Journey> => {
  const journey = await fromTheHost(page);
  await page.keyboard.press(TOGGLE_CHORD);
  await tabShown(page, /^Log/);
  await backlogLoaded(page, rowsFor(backlog));
  await onSelectedTab(page);
  await journey.step("the selected tab after the chord");
  return journey;
};

test.describe("J-OPEN: the chord opens and collapses the dock, and focus follows (DVVER-01)", () => {
  test("from a host control the chord opens on the selected tab, collapses to the pill, and opens again", async ({ page, backlog }) => {
    const journey = await openFromTheHost(page, backlog);

    await page.keyboard.press(TOGGLE_CHORD);
    await expect(pill(page)).toBeVisible();
    await onPill(page);
    await journey.step("the pill after the chord");

    await page.keyboard.press(TOGGLE_CHORD);
    await tabShown(page, /^Log/);
    await onSelectedTab(page);
    await journey.step("the selected tab after the chord again");

    await journey.finish();
  });
});

test.describe("J-TABS: the tablist reaches every tab by its keys, and Tab leaves it for the toolbar and the panel (DVVER-01)", () => {
  test("ArrowRight reaches every tab, ArrowLeft comes back, Home and End jump, Tab moves on", async ({ page, backlog }) => {
    const journey = await openFromTheHost(page, backlog);
    await onTab(page, FIRST_TAB);

    for (const name of TAB_NAMES.slice(1)) {
      await page.keyboard.press("ArrowRight");
      await onTab(page, name);
      await journey.step(`ArrowRight to ${name}`);
    }
    for (const name of TAB_NAMES.slice(0, -1).reverse()) {
      await page.keyboard.press("ArrowLeft");
      await onTab(page, name);
      await journey.step(`ArrowLeft to ${name}`);
    }
    await page.keyboard.press("End");
    await onTab(page, LAST_TAB);
    await journey.step("End");
    await page.keyboard.press("Home");
    await onTab(page, FIRST_TAB);
    await journey.step("Home");

    // Tab leaves the tablist for the toolbar's next control, then goes on to the tabpanel and into it.
    await page.keyboard.press("Tab");
    expect(await focusedInDock(page)).toMatchObject({ focus: "lens" });
    await journey.step("Tab to the toolbar's Lens");
    let stops = 1;
    while ((await focusInPanel(page)) !== "panel") {
      expect(stops, "the tabpanel is reached within ten stops of the tablist").toBeLessThan(10);
      await page.keyboard.press("Tab");
      stops += 1;
      await journey.step(`Tab stop ${String(stops)} towards the tabpanel`);
    }
    await page.keyboard.press("Tab");
    expect(await focusInPanel(page), "the next Tab goes into the tabpanel").toBe("inside");
    await journey.step("Tab into the tabpanel");

    await journey.finish();
  });
});

test.describe("J-TOOLBAR: every toolbar control and the separator by keyboard (DVVER-01)", () => {
  test("Lens, the theme, the placement and the collapse each answer Enter or Space, and focus stays where the control leaves it", async ({
    page,
    backlog,
  }) => {
    const journey = await openFromTheHost(page, backlog);

    await page.keyboard.press("Tab");
    await onButton(page, "Lens");
    await journey.step("Tab to Lens");
    await page.keyboard.press("Enter");
    await lensOn(page);
    await journey.step("Enter on Lens");
    await page.keyboard.press("Escape");
    await expect(dock(page).getByRole("button", { name: "Lens" })).toHaveAttribute("aria-pressed", "false");
    await onButton(page, "Lens");
    await journey.step("Escape leaves the lens");

    // The theme cycles system, light, dark, system; the page asks for light, so system paints light.
    await page.keyboard.press("Tab");
    await onButton(page, "Theme: system");
    await journey.step("Tab to the theme");
    expect(await surface(page), "system paints the light surface on a light page").toBe(SURFACE.light);
    await page.keyboard.press("Enter");
    await onButton(page, "Theme: light");
    await journey.step("Enter: light");
    expect(await surface(page)).toBe(SURFACE.light);
    await page.keyboard.press("Enter");
    await onButton(page, "Theme: dark");
    await journey.step("Enter: dark");
    expect(await surface(page)).toBe(SURFACE.dark);
    await page.keyboard.press("Space");
    await onButton(page, "Theme: system");
    await journey.step("Space: system");
    expect(await surface(page)).toBe(SURFACE.light);

    // The placement moves the dock and keeps focus on its own control, which now names the other placement.
    await page.keyboard.press("Tab");
    await onButton(page, "Dock to the right");
    await journey.step("Tab to the placement");
    await page.keyboard.press("Enter");
    await onButton(page, "Dock to the bottom");
    await journey.step("Enter: docked right");
    const right = await dock(page).boundingBox();
    const viewport = page.viewportSize();
    expect(right?.width, "the right dock is its default 420 px wide").toBe(420);
    expect(right?.height, "and as tall as the viewport").toBe(viewport?.height);
    await page.keyboard.press("Enter");
    await onButton(page, "Dock to the right");
    await journey.step("Enter: docked at the bottom");
    const bottom = await dock(page).boundingBox();
    expect(bottom?.height, "the bottom dock is its default 320 px tall").toBe(320);
    expect(bottom?.width, "and as wide as the viewport").toBe(viewport?.width);

    await page.keyboard.press("Tab");
    await onButton(page, "Collapse to pill");
    await journey.step("Tab to Collapse to pill");
    await page.keyboard.press("Enter");
    await expect(pill(page)).toBeVisible();
    await onPill(page);
    await journey.step("Enter: collapsed, focus on the pill");
    await page.keyboard.press("Enter");
    await tabShown(page, /^Log/);
    await onTab(page, FIRST_TAB);
    await journey.step("Enter on the pill opens on the selected tab");

    await journey.finish();
  });

  test("the separator moves by 16 px on an arrow and 64 px with Shift, and Home and End reach its bounds", async ({ page, backlog }) => {
    const journey = await openFromTheHost(page, backlog);

    // The Services tab's panel holds no control, so the separator is a few stops from the tablist.
    const services = TAB_NAMES.indexOf("Services");
    for (const name of TAB_NAMES.slice(1, services + 1)) {
      await page.keyboard.press("ArrowRight");
      await onTab(page, name);
      await journey.step(`ArrowRight to ${name}`);
    }
    let stops = 0;
    while ((await focusedInDock(page))?.role !== "separator") {
      expect(stops, "the separator is reached within twelve stops of the tablist").toBeLessThan(12);
      await page.keyboard.press("Tab");
      stops += 1;
      await journey.step(`Tab stop ${String(stops)} towards the separator`);
    }

    const separator = dock(page).getByRole("separator", { name: "Resize dock" });
    const value = async (): Promise<number> => Number(await separator.getAttribute("aria-valuenow"));
    const presses: ReadonlyArray<readonly [string, number]> = [
      ["ArrowUp", 16],
      ["ArrowDown", -16],
      ["Shift+ArrowUp", 64],
      ["Shift+ArrowDown", -64],
    ];
    for (const [key, by] of presses) {
      const before = await value();
      await page.keyboard.press(key);
      await expect(separator).toHaveAttribute("aria-valuenow", String(before + by));
      await journey.step(`${key} on the separator`);
    }
    await page.keyboard.press("Home");
    await expect(separator).toHaveAttribute("aria-valuenow", (await separator.getAttribute("aria-valuemin")) ?? "");
    await journey.step("Home on the separator");
    await page.keyboard.press("End");
    await expect(separator).toHaveAttribute("aria-valuenow", (await separator.getAttribute("aria-valuemax")) ?? "");
    await journey.step("End on the separator");

    await journey.finish();
  });
});

test.describe("J-MODAL: a host modal makes the dock inert, and closing it gives the dock back (DVVER-01, ADR-QD-242 Host modals)", () => {
  test("with the host's dialog open by keyboard the dock takes no focus and the chord moves none, and closing it restores both", async ({
    page,
    backlog,
  }) => {
    const journey = await openFromTheHost(page, backlog);
    await page.keyboard.press(TOGGLE_CHORD);
    await expect(pill(page)).toBeVisible();
    await onPill(page);
    await journey.step("the pill after the chord");

    // The host's dialog button is the last host control before the dock, so Shift+Tab reaches it from the pill.
    await page.keyboard.press("Shift+Tab");
    await expect(page.getByTestId("open-host-dialog")).toBeFocused();
    await journey.step("Shift+Tab to the host's dialog button", { root: "host" });
    await page.keyboard.press("Enter");
    const dialog = page.getByTestId("host-dialog");
    await expect(dialog).toBeVisible();
    expect(await dialog.evaluate((node) => node.matches(":modal")), "the dialog is modal: showModal()").toBe(true);
    await expect(page.getByTestId("close-host-dialog")).toBeFocused();
    await journey.step("Enter opens the modal on its close button", { root: "host" });

    // Tab stays inside the modal: its close button, then the browser's own stop, then the close button again; never the dock.
    for (const press of [1, 2]) {
      await page.keyboard.press("Tab");
      expect(await focusedInDock(page), `Tab ${String(press)} inside the modal does not reach the dock`).toBeUndefined();
    }
    await expect(page.getByTestId("close-host-dialog")).toBeFocused();
    await journey.step("Tab around the modal back to its close button", { root: "host" });
    expect(await dockTakesFocus(page, '[data-focus="pill"]'), "the pill takes no focus under the modal").toBe(false);

    // The chord is a window listener, so it still toggles the dock's state (ADR-QD-242 records it), but the dock it opens
    // is inert under the modal: focus stays on the dialog and no tab can take it. The second chord collapses it again.
    await page.keyboard.press(TOGGLE_CHORD);
    await expect(dock(page)).toHaveCount(1);
    await expect(page.getByTestId("close-host-dialog")).toBeFocused();
    expect(await focusedInDock(page), "the chord moved no focus into the dock").toBeUndefined();
    await journey.step("the chord under the modal leaves focus on the dialog", { root: "host" });
    expect(await dockTakesFocus(page, '[role="tab"][aria-selected="true"]'), "the selected tab takes no focus under the modal").toBe(false);
    await page.keyboard.press(TOGGLE_CHORD);
    await expect(pill(page)).toBeVisible();
    await expect(page.getByTestId("close-host-dialog")).toBeFocused();
    await journey.step("the chord again under the modal leaves focus on the dialog", { root: "host" });

    // The escape is the host's own: close the dialog by keyboard, and the dock answers the chord with focus again.
    await page.keyboard.press("Enter");
    await expect(dialog).toBeHidden();
    await expect(page.getByTestId("open-host-dialog")).toBeFocused();
    await journey.step("Enter closes the modal, focus back on its opener", { root: "host" });
    expect(await dockTakesFocus(page, '[data-focus="pill"]'), "the pill takes focus once the modal has closed").toBe(true);
    await page.keyboard.press(TOGGLE_CHORD);
    await tabShown(page, /^Log/);
    await onSelectedTab(page);
    await journey.step("the chord after the modal opens the dock on the selected tab");
    await page.keyboard.press(TOGGLE_CHORD);
    await expect(pill(page)).toBeVisible();
    await onPill(page);
    await journey.step("the chord again collapses it to the pill");

    await journey.finish();
  });
});
