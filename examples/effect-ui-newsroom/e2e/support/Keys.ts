/**
 * How a newsroom keyboard journey reads the dock and moves through it: the focused element read through the dock's root, a key
 * pressed until focus reaches a named element, and the tablist's sections in their order.
 *
 * The plain page keeps the same helpers in its `dock.ts`, `support/Open.ts` and `support/Waits.ts`; these are their newsroom
 * copies, because the examples share no package.
 *
 * Not a spec file: Playwright's `testMatch` takes only `*.spec.ts` and `*.test.ts`.
 */
import { dockText } from "@qadi/devtools";
import { expect } from "@playwright/test";
import type { Locator, Page } from "@playwright/test";
import type { Journey } from "./Journey.ts";
import { DOCK_HOST } from "./Journey.ts";

/** The default toggle chord, pressed by code, which Alt+Shift+Q on macOS does not change. */
export const TOGGLE_CHORD = "Alt+Shift+KeyQ";

/**
 * Each section tab's visible name, in the tablist's order (`TAB_ORDER`): the island's own labels, and `dockText`'s where it holds
 * one. A tab's name is followed by its count, so a tab is matched by the start of its text.
 */
export const TAB_NAMES: ReadonlyArray<string> = [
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

/** The island's host for the dock. */
export const dockHost = (page: Page): Locator => page.locator(DOCK_HOST);

/** The open dock. */
export const dockRegion = (page: Page): Locator => page.getByRole("region", { name: "Qadi devtools" });

/** What the element focused inside the dock's root is. */
export interface Who {
  readonly tag: string;
  readonly role: string | null;
  readonly label: string | null;
  readonly testId: string | null;
  readonly rowindex: string | null;
  readonly selected: string | null;
  /** Whether it is a tab of the dock's own sections (not of a panel's own tablist). */
  readonly sectionTab: boolean;
}

/** The element focused inside the dock's root, read through the root; `undefined` when focus is not in the dock. */
export const focusedInDock = (page: Page): Promise<Who | undefined> =>
  dockHost(page).evaluate((host) => {
    const active = host.shadowRoot?.activeElement;
    if (active === null || active === undefined) return undefined;
    return {
      tag: active.tagName.toLowerCase(),
      role: active.getAttribute("role"),
      label: active.getAttribute("aria-label") ?? active.textContent,
      testId: active.getAttribute("data-testid"),
      rowindex: active.getAttribute("aria-rowindex"),
      selected: active.getAttribute("aria-selected"),
      sectionTab: active.closest('[role="tablist"]')?.getAttribute("aria-label") === "Qadi devtools sections",
    };
  });

/** Whether `who` is the dock control whose name (its `aria-label`, else its text) is exactly `name`. */
export const named = (name: string) => (who: Who | undefined): boolean => (who?.label ?? "").trim() === name;

/** Focus is on the dock's selected section tab whose name starts with `name`. */
export const onSectionTab = (page: Page, name: string): Promise<void> =>
  expect
    .poll(
      async () => {
        const who = await focusedInDock(page);
        return who?.sectionTab === true && who.selected === "true" && (who.label ?? "").startsWith(name);
      },
      { message: `focus is on the selected ${name} tab` },
    )
    .toBe(true);

/** The section tab whose name starts with `name` is selected, and its panel is shown. */
export const tabShown = async (page: Page, name: string): Promise<void> => {
  const shown = dockRegion(page).getByRole("tab", { name: new RegExp(`^${name}`) });
  await expect(shown).toHaveAttribute("aria-selected", "true");
  const panel = await shown.getAttribute("aria-controls");
  expect(panel, "the selected tab names its panel").not.toBeNull();
  await expect(dockRegion(page).locator(`[role="tabpanel"][id="${panel ?? ""}"]`)).toBeVisible();
};

/**
 * Presses `key` until the dock's focused element satisfies `reached`, judging every stop on the way, and fails past `limit`
 * presses. `what` names the target in the step's and the failure's message.
 */
export const pressUntil = async (
  page: Page,
  journey: Journey,
  key: string,
  what: string,
  reached: (who: Who | undefined) => boolean | Promise<boolean>,
  limit = 30,
): Promise<void> => {
  for (let presses = 1; ; presses += 1) {
    expect(presses, `${what} is reached within ${String(limit)} presses of ${key}`).toBeLessThanOrEqual(limit);
    await page.keyboard.press(key);
    const who = await focusedInDock(page);
    await journey.step(`${key} ${String(presses)} towards ${what}`);
    if (await reached(who)) return;
  }
};

/** From the dock's selected section tab to the tab whose name starts with `name`, by ArrowRight or ArrowLeft, every press judged. */
export const toSection = async (page: Page, journey: Journey, key: "ArrowRight" | "ArrowLeft" | "Home" | "End", name: string): Promise<void> => {
  await pressUntil(page, journey, key, `the ${name} tab`, (who) => who?.sectionTab === true && (who.label ?? "").startsWith(name), 12);
  await tabShown(page, name);
};

/** Shift+Tab from inside a tab's panel to the dock's selected section tab. */
export const backToSectionTab = (page: Page, journey: Journey): Promise<void> =>
  pressUntil(page, journey, "Shift+Tab", "the selected section tab", (who) => who?.sectionTab === true);

/** Whether `target` is the focused element of its shadow root. */
export const isFocused = (target: Locator): Promise<boolean> =>
  target.evaluate((node) => {
    const root = node.getRootNode();
    return root instanceof ShadowRoot && root.activeElement === node;
  });

/** The `aria-rowindex` of the row focused in the dock, or `NaN` when focus is not on a row. */
export const focusedRow = async (page: Page): Promise<number> => {
  const who = await focusedInDock(page);
  return who?.role === "row" ? Number(who.rowindex) : Number.NaN;
};

/**
 * Moves the grid's roving row to `target` by ArrowDown or ArrowUp, every press judged, within `limit` presses. The newsroom's
 * log holds at most 500 rows, of which a journey's own are a handful, so it never pages.
 */
export const moveToRow = async (page: Page, journey: Journey, target: number, limit = 120): Promise<void> => {
  for (let presses = 1; ; presses += 1) {
    const at = await focusedRow(page);
    if (at === target) return;
    expect(presses, `row ${String(target)} is reached within ${String(limit)} presses`).toBeLessThanOrEqual(limit);
    const key = target > at ? "ArrowDown" : "ArrowUp";
    await page.keyboard.press(key);
    await expect.poll(() => focusedRow(page), { message: `${key} moves the roving row from ${String(at)}` }).not.toBe(at);
    await journey.step(`${key} towards row ${String(target)}`);
  }
};
