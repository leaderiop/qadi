/**
 * J-ACCESS: the Access tab by keyboard under the who-can grant, in both builds (DVVER-01; UI-SPEC J-ACCESS; 126 deferred: keyboard on
 * the Access tab).
 *
 * The journey sets the `qadi-who-can` cookie before load, so the preview's who-can route answers its exact 204 and the tab offers
 * `Who can`. From the tabpanel it Tabs through the toolbar in DOM order: the group `Access view` (`Matrix`, `Who can`), the source
 * group (`Fixtures`, and `Snapshot` and `Live`, unavailable on this page), `Show port faults` in development (absent in production),
 * and the question's disclosure, pressed to `Edit question` and back. In the form it chooses `docEdit` in the `Policy` select by
 * typing its name, reaches the declared roles and the typed-subject buttons, and adds two actions (`read`, `edit`) and two
 * resources (`doc-1`, `doc-2`) by typing each and pressing Enter. `Run matrix` ends with focus on the run's summary heading. Then the
 * group `Matrix axes`, and the grid named by `dockText.matrix.gridName`: Arrows, Home, End, Ctrl+Home and Ctrl+End, each followed
 * by a read that the roving cell lies wholly inside `.qd-matrix-scroll` and never under the sticky header row or the sticky row
 * headers; Enter and Space select a cell, and its pane's `Open in Simulator` lands on the Simulator's tabpanel.
 *
 * Back on Access, `Who can` opens its view, `Run who can` ends on its summary heading, and a row's disclosure opens and closes. A run
 * of three candidates ends within one chunk, so a stop needs a held run: in development a `Slow` fault armed on the attribute port
 * holds the matrix and the who-can run, and the strip's `Reset faults` disarms it; in production, which has no fault, the page's
 * animation frames are held (`support/Frames.ts`), so the run waits after its one chunk. In both builds `Stop matrix` and
 * `Stop who can` are pressed, each giving focus back to its run button (ledger L-114).
 *
 * Every key goes through `page.keyboard` and is followed by the judge's `step` (`support/Journey.ts`); `finish` closes it.
 */
import type { Locator, Page } from "@playwright/test";
import { dockText } from "@qadi/devtools";
import { allowWhoCan, dock, focusedInDock } from "../dock.ts";
import { expect, test } from "../support/Fixture.ts";
import type { Journey } from "../support/Journey.ts";
import { backToSectionTab, isFocused, named, openFromTheHost, pressUntil, toSection } from "../support/Open.ts";
import { holdFrames } from "../support/Frames.ts";
import { tabShown } from "../support/Waits.ts";

test.use({ backlog: 0 });

/** `docEdit` reads as its own shape in the grid's name, not as the catalogue's name for it (as `access.spec.ts` reads it). */
const DOC_EDIT_LABEL = "any of (2)";

const button = (scope: Locator, name: string): Locator => scope.getByRole("button", { name, exact: true });

/** Tab once, and the dock's focus is on `target`. */
const tabTo = async (page: Page, journey: Journey, target: Locator, what: string): Promise<void> => {
  await page.keyboard.press("Tab");
  await expect(target, `Tab reaches ${what}`).toBeFocused();
  await journey.step(`Tab to ${what}`);
};

/** Types `text` into the focused chip input and presses Enter: the chip is added and the input keeps focus, empty. */
const addChip = async (page: Page, journey: Journey, input: Locator, text: string): Promise<void> => {
  await page.keyboard.type(text);
  await page.keyboard.press("Enter");
  await expect(input).toHaveValue("");
  await expect(input).toBeFocused();
  await expect(button(dock(page), dockText.fields.remove(text))).toHaveCount(1);
  await journey.step(`Enter adds the ${text} chip`);
};

/**
 * Where the grid's focused element stands against its box and the sticky headers: wholly inside `.qd-matrix-scroll`'s client box;
 * a body cell below the header row and right of the row headers; a column header right of the corner; a row header below it.
 */
const stickyReading = (page: Page): Promise<ReadonlyArray<string>> =>
  dock(page)
    .locator(".qd-matrix-scroll")
    .evaluate((scroll) => {
      const root = scroll.getRootNode();
      if (!(root instanceof ShadowRoot)) return ["the box is not in the dock's root"];
      const active = root.activeElement;
      if (active === null || !scroll.contains(active)) return ["focus is not inside .qd-matrix-scroll"];
      const corner = scroll.querySelector(".qd-matrix-corner");
      if (corner === null) return ["the grid has no corner header"];
      const slack = 0.5;
      const box = active.getBoundingClientRect();
      const frame = scroll.getBoundingClientRect();
      const client = {
        left: frame.left + scroll.clientLeft,
        top: frame.top + scroll.clientTop,
        right: frame.left + scroll.clientLeft + scroll.clientWidth,
        bottom: frame.top + scroll.clientTop + scroll.clientHeight,
      };
      const head = corner.getBoundingClientRect();
      const role = active.getAttribute("role");
      const at = `${role ?? active.tagName.toLowerCase()} "${(active.getAttribute("aria-label") ?? active.textContent ?? "").trim().slice(0, 40)}"`;
      const problems: Array<string> = [];
      if (box.left < client.left - slack || box.top < client.top - slack || box.right > client.right + slack || box.bottom > client.bottom + slack) {
        problems.push(`${at} is not wholly inside .qd-matrix-scroll`);
      }
      const isCorner = active === corner;
      if (!isCorner && role !== "rowheader" && box.left < head.right - slack) problems.push(`${at} is under the sticky row headers`);
      if (!isCorner && role !== "columnheader" && box.top < head.bottom - slack) problems.push(`${at} is under the sticky header row`);
      return problems;
    });

/** `key` in the grid: the roving cell moves (or stays at an edge), is judged, and stands clear of the sticky headers. */
const gridKey = async (page: Page, journey: Journey, key: string, expected: { readonly role: string; readonly label?: string }): Promise<void> => {
  await page.keyboard.press(key);
  await expect.poll(async () => (await focusedInDock(page))?.role, { message: `${key} in the grid` }).toBe(expected.role);
  if (expected.label !== undefined) await expect.poll(async () => (await focusedInDock(page))?.label ?? "").toBe(expected.label);
  await journey.step(`${key} in the grid`);
  expect(await stickyReading(page), `${key}: the roving cell is wholly in view and never under a sticky header`).toEqual([]);
};

/** In development: opens the port faults' list if it is closed, and arms `Slow` on the attribute port, by keyboard from the toggle. */
const armSlow = async (page: Page, journey: Journey, panel: Locator): Promise<void> => {
  const show = button(panel, dockText.access.faults.toggle(false));
  const hide = button(panel, dockText.access.faults.toggle(true));
  if ((await hide.count()) === 0) {
    await pressUntil(page, journey, "Shift+Tab", dockText.access.faults.toggle(false), () => isFocused(show), { limit: 60 });
    await page.keyboard.press("Enter");
    await expect(hide).toBeFocused();
    await expect(hide).toHaveAttribute("aria-expanded", "true");
    await journey.step(`Enter on ${dockText.access.faults.toggle(false)}`);
  } else {
    await pressUntil(page, journey, "Shift+Tab", dockText.access.faults.toggle(true), () => isFocused(hide), { limit: 60 });
  }
  const slow = button(panel.getByRole("group", { name: dockText.faults.group("AttributeResolver"), exact: true }), dockText.faults.slow);
  await pressUntil(page, journey, "Tab", "the attribute port's Slow", () => isFocused(slow));
  await page.keyboard.press("Enter");
  await expect(slow).toHaveAttribute("aria-pressed", "true");
  await journey.step("Enter on Slow for AttributeResolver");
};

/** In development: the strip's `Reset faults` disarms every fault and hands focus to the tabpanel. */
const resetFaults = async (page: Page, journey: Journey): Promise<void> => {
  await pressUntil(page, journey, "Shift+Tab", dockText.faults.reset, named(dockText.faults.reset), { limit: 80 });
  await page.keyboard.press("Enter");
  await expect(button(dock(page), dockText.faults.reset)).toHaveCount(0);
  await expect.poll(async () => (await focusedInDock(page))?.role, { message: `focus after ${dockText.faults.reset}` }).toBe("tabpanel");
  await journey.step(`Enter on ${dockText.faults.reset}`);
};

/** A held run (under `Slow` in development, its frames held in production): Enter on `run`, Tab to `stop`, Enter; focus goes back to `run`. */
const runAndStop = async (
  page: Page,
  journey: Journey,
  run: Locator,
  stop: Locator,
  runName: string,
  stopName: string,
  held: string,
): Promise<void> => {
  await page.keyboard.press("Enter");
  await expect(stop).toBeVisible();
  await journey.step(`Enter on ${runName} ${held}`);
  await tabTo(page, journey, stop, stopName);
  await page.keyboard.press("Enter");
  await expect(stop).toHaveCount(0);
  await expect(run).toBeFocused();
  await journey.step(`Enter on ${stopName} gives focus back to ${runName}`);
};

test.describe("J-ACCESS: the Access tab by keyboard under the who-can grant (DVVER-01)", () => {
  test("the toolbar, the form, Run matrix to its heading, the grid's keys clear of its sticky headers, Open in Simulator, Who can and its rows; the stops in both builds", async ({
    page,
    backlog,
  }) => {
    test.setTimeout(90_000);
    const development = test.info().project.name === "development";
    await allowWhoCan(page);
    const journey = await openFromTheHost(page, backlog);

    await toSection(page, journey, "ArrowRight", "Access");
    await pressUntil(page, journey, "Tab", "the Access tabpanel", (who) => who?.role === "tabpanel");
    const panel = dock(page).getByTestId("qadi-access");

    // The toolbar: the views, the sources, the faults disclosure (development only) and the question's disclosure.
    const views = panel.getByRole("group", { name: "Access view", exact: true });
    const matrixView = button(views, "Matrix");
    const whoCanView = button(views, "Who can");
    await tabTo(page, journey, matrixView, "Matrix");
    await expect(matrixView).toHaveAttribute("aria-pressed", "true");
    await tabTo(page, journey, whoCanView, "Who can");
    await expect(whoCanView).toHaveAttribute("aria-pressed", "false");
    const sources = panel.getByRole("group", { name: "Source", exact: true });
    await tabTo(page, journey, button(sources, "Fixtures"), "Fixtures");
    for (const source of ["Snapshot", "Live"]) {
      await tabTo(page, journey, button(sources, source), source);
      await expect(button(sources, source)).toHaveAttribute("aria-disabled", "true");
    }
    const showFaults = dockText.access.faults.toggle(false);
    if (development) {
      await tabTo(page, journey, button(panel, showFaults), showFaults);
      await expect(button(panel, showFaults)).toHaveAttribute("aria-expanded", "false");
    } else {
      // A production dock draws no fault control (128-UI-SPEC Development-only surfaces, T-128-15).
      await expect(button(panel, showFaults)).toHaveCount(0);
      await expect(panel.getByTestId("qadi-faults-toggle")).toHaveCount(0);
    }
    const hideQuestion = button(panel, "Hide question");
    const editQuestion = button(panel, "Edit question");
    await tabTo(page, journey, hideQuestion, "Hide question");
    await page.keyboard.press("Enter");
    await expect(editQuestion).toBeFocused();
    await expect(editQuestion).toHaveAttribute("aria-expanded", "false");
    await expect(panel.getByTestId("qadi-access-form")).toHaveCount(0);
    await journey.step("Enter on Hide question");
    await page.keyboard.press("Enter");
    await expect(hideQuestion).toBeFocused();
    await expect(hideQuestion).toHaveAttribute("aria-expanded", "true");
    await journey.step("Enter on Edit question");

    // The form: docEdit by type-ahead, the declared roles, the typed-subject buttons, two actions and two resources by Enter.
    const policy = panel.getByRole("combobox", { name: "Policy", exact: true });
    await tabTo(page, journey, policy, "Policy");
    await page.keyboard.type("docEdit");
    await expect(policy.locator("option:checked")).toHaveText("docEdit");
    await expect(policy).toBeFocused();
    await journey.step("docEdit typed into Policy");
    const roles = panel.getByRole("group", { name: "Declared roles", exact: true });
    for (const role of ["editor", "reader", "No role"]) {
      await tabTo(page, journey, button(roles, role), role);
      await expect(button(roles, role)).toHaveAttribute("aria-pressed", "true");
    }
    await tabTo(page, journey, button(panel, "Add subject"), "Add subject");
    await tabTo(page, journey, button(panel, "Add the Simulator's subject"), "Add the Simulator's subject");
    const addAction = panel.getByRole("textbox", { name: "Add action", exact: true });
    await tabTo(page, journey, addAction, "Add action");
    await addChip(page, journey, addAction, "read");
    await addChip(page, journey, addAction, "edit");
    const addResource = panel.getByRole("textbox", { name: "Add resource", exact: true });
    await pressUntil(page, journey, "Tab", "Add resource", () => isFocused(addResource));
    await addChip(page, journey, addResource, "doc-1");
    await addChip(page, journey, addResource, "doc-2");
    await expect(panel.getByTestId("qadi-access-plan")).toHaveText(
      "Run: 3 candidates × 2 actions × 2 resources = 12 evaluations, no I/O. Source: fixtures, because no snapshot is held.",
    );

    // Run matrix: first held (under Slow in development, its frames held in production) and stopped; then a run to its summary heading.
    const runMatrix = panel.getByTestId("qadi-access-run-button");
    const stopMatrix = button(panel, dockText.matrix.stop);
    if (development) {
      await armSlow(page, journey, panel);
      await pressUntil(page, journey, "Tab", dockText.matrix.run(false), () => isFocused(runMatrix), { limit: 60 });
      await runAndStop(page, journey, runMatrix, stopMatrix, dockText.matrix.run(false), dockText.matrix.stop, "under Slow");
      await resetFaults(page, journey);
    } else {
      await pressUntil(page, journey, "Tab", dockText.matrix.run(false), () => isFocused(runMatrix), { limit: 60 });
      const frames = await holdFrames(page);
      await runAndStop(page, journey, runMatrix, stopMatrix, dockText.matrix.run(false), dockText.matrix.stop, "with its frames held");
      await frames.release();
    }
    // The stop gave focus back to Run matrix in production; in development Reset faults gave it to the tabpanel.
    if (development) await pressUntil(page, journey, "Tab", dockText.matrix.run(false), () => isFocused(runMatrix), { limit: 60 });
    await expect(runMatrix).toBeFocused();
    await expect(runMatrix).toHaveText(dockText.matrix.run(false));
    await page.keyboard.press("Enter");
    const summary = panel.getByTestId("qadi-matrix-summary");
    await expect(summary).toHaveText("12 cells: 4 allowed, 8 denied.");
    await expect(summary).toBeFocused();
    await expect(stopMatrix).toHaveCount(0);
    await journey.step("Enter on Run matrix ends on its summary heading");
    await journey.scanned("the matrix finished");

    // The group Matrix axes, then the grid by its keys.
    const axes = panel.getByRole("group", { name: dockText.matrix.axesGroup, exact: true });
    await tabTo(page, journey, button(axes, dockText.matrix.actionsAxis), dockText.matrix.actionsAxis);
    await expect(button(axes, dockText.matrix.actionsAxis)).toHaveAttribute("aria-pressed", "true");
    await tabTo(page, journey, button(axes, dockText.matrix.fieldsAxis), dockText.matrix.fieldsAxis);
    const grid = panel.getByRole("grid", { name: dockText.matrix.gridName(DOC_EDIT_LABEL, "doc-1"), exact: true });
    await expect(grid).toHaveCount(1);
    await pressUntil(page, journey, "Tab", "the grid's roving cell", (who) => who?.role === "gridcell");
    expect(await stickyReading(page), "Tab into the grid").toEqual([]);
    await gridKey(page, journey, "ArrowRight", { role: "gridcell" });
    await gridKey(page, journey, "ArrowDown", { role: "gridcell" });
    await gridKey(page, journey, "ArrowLeft", { role: "gridcell" });
    await gridKey(page, journey, "Home", { role: "rowheader" });
    await gridKey(page, journey, "End", { role: "gridcell" });
    await gridKey(page, journey, "ArrowUp", { role: "gridcell" });
    await gridKey(page, journey, "Control+Home", { role: "columnheader", label: dockText.matrix.corner });
    await gridKey(page, journey, "ArrowRight", { role: "columnheader" });
    await gridKey(page, journey, "Control+End", { role: "gridcell" });
    await journey.scanned("the matrix grid scrolled to its last cell");
    await page.keyboard.press("Enter");
    const cells = grid.getByRole("gridcell");
    await expect(cells.last()).toHaveAttribute("aria-selected", "true");
    await journey.step("Enter selects the last cell");
    await gridKey(page, journey, "ArrowLeft", { role: "gridcell" });
    await page.keyboard.press("Space");
    await expect(grid.locator('[role="gridcell"][aria-selected="true"]')).toHaveCount(1);
    await expect(cells.last()).toHaveAttribute("aria-selected", "false");
    await journey.step("Space selects the cell before it");
    await expect(panel.getByTestId("qadi-matrix-pane-title")).toContainText("read");
    await journey.scanned("a matrix cell selected, its pane shown");

    // Open in Simulator: the pane's button lands on the Simulator's tabpanel.
    const open = button(panel, "Open in Simulator");
    await pressUntil(page, journey, "Tab", "Open in Simulator", () => isFocused(open));
    await page.keyboard.press("Enter");
    await tabShown(page, /^Simulator/);
    await expect.poll(async () => (await focusedInDock(page))?.role, { message: "focus after Open in Simulator" }).toBe("tabpanel");
    await journey.step("Enter on Open in Simulator lands on the Simulator's tabpanel");

    // Back to Access and on to Who can: its run ends on its heading, and a row's disclosure opens and closes.
    await backToSectionTab(page, journey);
    await toSection(page, journey, "ArrowRight", "Access");
    await pressUntil(page, journey, "Tab", "Who can", () => isFocused(whoCanView));
    await page.keyboard.press("Enter");
    await expect(whoCanView).toHaveAttribute("aria-pressed", "true");
    await expect(whoCanView).toBeFocused();
    await journey.step("Enter on Who can");
    const whoCan = dock(page).getByTestId("qadi-whocan");
    const runWhoCan = whoCan.getByTestId("qadi-whocan-run-button");
    const stopWhoCan = button(whoCan, dockText.whoCan.stop);
    await pressUntil(page, journey, "Tab", dockText.whoCan.run(false), () => isFocused(runWhoCan), { limit: 60 });
    await expect(runWhoCan).toHaveText(dockText.whoCan.run(false));
    await page.keyboard.press("Enter");
    const whoSummary = whoCan.getByTestId("qadi-whocan-summary");
    await expect(whoSummary).toBeVisible();
    await expect(whoSummary).toBeFocused();
    await expect(stopWhoCan).toHaveCount(0);
    await journey.step("Enter on Run who can ends on its summary heading");
    await journey.scanned("who can finished");
    const disclosure = whoCan.getByTestId("qadi-whocan-disclosure").first();
    await pressUntil(page, journey, "Tab", "the first row's disclosure", () => isFocused(disclosure), { limit: 40 });
    await expect(disclosure).toHaveAttribute("aria-expanded", "false");
    await page.keyboard.press("Enter");
    await expect(disclosure).toHaveAttribute("aria-expanded", "true");
    await expect(disclosure).toBeFocused();
    await journey.step("Enter opens the row");
    await journey.scanned("a who-can row open");
    await page.keyboard.press("Space");
    await expect(disclosure).toHaveAttribute("aria-expanded", "false");
    await expect(disclosure).toBeFocused();
    await journey.step("Space closes the row");

    // A second who-can run, held (under Slow in development, its frames held in production) and stopped.
    if (development) {
      await armSlow(page, journey, panel);
      await pressUntil(page, journey, "Tab", dockText.whoCan.run(false), () => isFocused(runWhoCan), { limit: 60 });
      await runAndStop(page, journey, runWhoCan, stopWhoCan, dockText.whoCan.run(false), dockText.whoCan.stop, "under Slow");
      await resetFaults(page, journey);
    } else {
      await pressUntil(page, journey, "Shift+Tab", dockText.whoCan.run(false), () => isFocused(runWhoCan), { limit: 60 });
      const frames = await holdFrames(page);
      await runAndStop(page, journey, runWhoCan, stopWhoCan, dockText.whoCan.run(false), dockText.whoCan.stop, "with its frames held");
      await frames.release();
    }

    await journey.finish();
  });
});
