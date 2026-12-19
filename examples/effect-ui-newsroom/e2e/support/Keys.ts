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

/** Presses `key` until `reached` holds, judging each stop in the root focus is in: the dock's, or the host page's. */
export const pressAcross = async (page: Page, journey: Journey, key: string, what: string, reached: () => Promise<boolean>): Promise<void> => {
  for (let presses = 1; ; presses += 1) {
    expect(presses, `${what} is reached within 30 presses of ${key}`).toBeLessThanOrEqual(30);
    await page.keyboard.press(key);
    await journey.step(`${key} ${String(presses)} towards ${what}`, { root: (await focusedInDock(page)) === undefined ? "host" : "dock" });
    if (await reached()) return;
  }
};

/** One Log row as a journey names it: its evaluation id, the trace its id cell's description carries, and three of its cells. */
export interface RowReading {
  readonly id: string;
  readonly trace: string;
  readonly action: string;
  readonly resource: string;
  readonly policy: string;
}

/** The Log's body rows now drawn (the grid is virtualised), each read as a {@link RowReading}. */
export const drawnRows = (page: Page): Promise<ReadonlyArray<RowReading>> =>
  dockRegion(page)
    .getByRole("grid", { name: "Decisions" })
    .locator('[role="row"][aria-rowindex]')
    .evaluateAll((rows) =>
      rows.flatMap((row) => {
        const idCell = row.querySelector(".qd-col-id");
        if (idCell === null) return [];
        return [
          {
            // The id cell's own text, its description span aside; the trace is in that description.
            id: idCell.firstChild?.textContent ?? "",
            trace: /trace ([0-9a-f]+)/.exec(idCell.textContent ?? "")?.[1] ?? "",
            action: row.querySelector(".qd-col-action")?.textContent ?? "",
            resource: row.querySelector(".qd-col-resource")?.textContent ?? "",
            policy: row.querySelector(".qd-col-policy")?.textContent ?? "",
          },
        ];
      }),
    );

/** The row focused in the grid, read as {@link drawnRows} reads one; `undefined` when focus is not on a row. */
export const focusedRowReading = (page: Page): Promise<RowReading | undefined> =>
  dockHost(page).evaluate((host) => {
    const row = host.shadowRoot?.activeElement;
    if (row === null || row === undefined || row.getAttribute("role") !== "row") return undefined;
    const idCell = row.querySelector(".qd-col-id");
    return {
      id: idCell?.firstChild?.textContent ?? "",
      trace: /trace ([0-9a-f]+)/.exec(idCell?.textContent ?? "")?.[1] ?? "",
      action: row.querySelector(".qd-col-action")?.textContent ?? "",
      resource: row.querySelector(".qd-col-resource")?.textContent ?? "",
      policy: row.querySelector(".qd-col-policy")?.textContent ?? "",
    };
  });

/**
 * From focus on a row of the grid, Control+End to the newest row, then ArrowUp until the focused row is the one `wanted` names,
 * every press judged. A row is found by what it holds and never by its index: the newsroom's log holds at most 500 records, and
 * once it is full every new record moves every row's index, while the page asks a decision every two seconds.
 */
export const toRowWith = async (page: Page, journey: Journey, what: string, wanted: (row: RowReading) => boolean, limit = 100): Promise<void> => {
  await page.keyboard.press("Control+End");
  await expect.poll(async () => (await focusedInDock(page))?.role).toBe("row");
  await journey.step("Control+End to the newest row");
  for (let presses = 1; ; presses += 1) {
    const at = await focusedRowReading(page);
    if (at !== undefined && wanted(at)) return;
    expect(presses, `${what} is reached within ${String(limit)} presses of ArrowUp`).toBeLessThanOrEqual(limit);
    const from = at?.id;
    await page.keyboard.press("ArrowUp");
    await expect.poll(async () => (await focusedRowReading(page))?.id, { message: `ArrowUp moves the roving row from ${from ?? "nothing"}` }).not.toBe(from);
    await journey.step(`ArrowUp ${String(presses)} towards ${what}`);
  }
};
