/**
 * J-LOG: the Log tab by keyboard on 5,042 rows, in both builds (DVVER-01; UI-SPEC J-LOG).
 *
 * The grid is one tab stop; its keys move the roving row to both ends of the log, and after every key the dock's root holds
 * at most 100 row elements (the window `gridWindow` renders, F1's row bound). `p` on the page's differing pair opens its
 * partner, Enter opens the Inspector, and the toolbar's filter, segments and point buttons are reached and operated; a filter
 * that matches nothing offers `Clear filters`, which restores the rows.
 *
 * The journey is three tests by stage, each on its own page: the grid's keys to both ends, `p`, Enter and the point buttons,
 * and the segments and the filter. Every key goes through `page.keyboard` and is followed by the judge's `step`
 * (`support/Journey.ts`); `finish` closes each. J-AT reads the oldest row's id cell and its resource cell, whose redaction erased the resource id, in Chromium's accessibility
 * tree: each description sentence once (BEH-QD-1077).
 *
 * Where the page's own records sit among the backlog's: backlog record `i` is at `50 i + 45` ms, the page's forty at 1,000 to
 * 1,039 and its pair at 2,000 and 2,001 (`src/main.ts`, `fixture/Backlog.ts`). So the oldest rows are backlog 0 to 19, then
 * the page's forty, then backlog 20 to 39, then the pair: its server row is data row 80, `aria-rowindex` 82.
 */
import type { Page } from "@playwright/test";
import { dockText } from "@qadi/devtools";
import { dock, dockHost, focusedInDock, grid } from "../dock.ts";
import { expect, rowsFor, test } from "../support/Fixture.ts";
import type { Journey } from "../support/Journey.ts";
import { backToLogRow, focusedRow, isRow, moveToRow, named, openFromTheHost, pressUntil } from "../support/Open.ts";
import { backlogLoaded, listenPolitely, tabShown } from "../support/Waits.ts";

/** F1's row bound: the most `[role="row"]` elements the dock's root may hold at any step. */
const ROW_BOUND = 100;

/** The pair's server row: its `aria-rowindex` (see the header). */
const PAIR_SERVER = 82;

/** How many row elements the dock's root holds. */
const rowElements = (page: Page): Promise<number> =>
  dockHost(page).evaluate((host) => host.shadowRoot?.querySelectorAll('[role="row"]').length ?? 0);

/** Judges the step, then holds the row bound. */
const judged = async (page: Page, journey: Journey, where: string): Promise<void> => {
  await journey.step(where);
  expect(await rowElements(page), `${where}: at most ${String(ROW_BOUND)} row elements in the dock's root`).toBeLessThanOrEqual(ROW_BOUND);
};

/** Presses a grid key and waits for the roving row to answer `expected` (a row index, or a test of one). */
const gridKey = async (
  page: Page,
  journey: Journey,
  key: string,
  expected: number | ((row: number) => boolean),
): Promise<number> => {
  await page.keyboard.press(key);
  if (typeof expected === "number") await expect.poll(() => focusedRow(page), { message: `${key} focuses row ${String(expected)}` }).toBe(expected);
  else await expect.poll(async () => expected(await focusedRow(page)), { message: `${key} moves the roving row as it should` }).toBe(true);
  await judged(page, journey, key);
  return focusedRow(page);
};

/**
 * J-AT: a cell of the row at `rowindex` (its id cell unless `column` says otherwise), as Chromium's accessibility tree holds it
 * (CDP `Accessibility.getFullAXTree`). Answers the cell's description sentence, read from the span its `aria-describedby`
 * names, how many times a reader reaching the cell meets it in the cell's name and description together, and whether the cell
 * carries a `title`.
 */
const idCellInTheTree = async (
  page: Page,
  rowindex: number,
  column: "id" | "resource" = "id",
): Promise<{ readonly sentence: string; readonly reads: number; readonly description: string; readonly titled: boolean }> => {
  const { sentence, titled } = await dockHost(page).evaluate(
    (host, [at, col]) => {
    const cell = host.shadowRoot?.querySelector(`[role="row"][aria-rowindex="${String(at)}"] .qd-col-${col}`);
    const described = cell?.getAttribute("aria-describedby") ?? "";
    return {
      sentence: described === "" ? "" : (host.shadowRoot?.getElementById(described)?.textContent ?? ""),
      titled: cell?.hasAttribute("title") ?? false,
    };
    },
    [rowindex, column] as const,
  );
  const cdp = await page.context().newCDPSession(page);
  try {
    const found = await cdp.send("Runtime.evaluate", {
      expression: `document.querySelector("#dock-mount > div")?.shadowRoot?.querySelector('[role="row"][aria-rowindex="${String(rowindex)}"] .qd-col-${column}')`,
    });
    const objectId = found.result.objectId;
    if (objectId === undefined) throw new Error(`no ${column} cell in row ${String(rowindex)}`);
    const { node } = await cdp.send("DOM.describeNode", { objectId });
    const { nodes } = await cdp.send("Accessibility.getFullAXTree");
    const cell = nodes.find((candidate) => candidate.backendDOMNodeId === node.backendNodeId);
    if (cell === undefined) throw new Error(`the ${column} cell of row ${String(rowindex)} is not in the accessibility tree`);
    const name = String(cell.name?.value ?? "");
    const description = String(cell.description?.value ?? "");
    const reads = sentence === "" ? 0 : `${name}\n${description}`.split(sentence).length - 1;
    return { sentence, reads, description, titled };
  } finally {
    await cdp.detach();
  }
};

/** Opens the dock from the host and Tabs from the selected tab into the grid, every stop judged; answers the names reached. */
const toGrid = async (page: Page, backlog: number): Promise<{ readonly journey: Journey; readonly reached: ReadonlyArray<string> }> => {
  const journey = await openFromTheHost(page, backlog);
  const reached: Array<string> = [];
  await pressUntil(page, journey, "Tab", "the grid's row", (who) => {
    reached.push((who?.label ?? "").trim());
    return isRow(who);
  });
  return { journey, reached };
};

/** The row at `rowindex` is the selected one. */
const selectedRow = (page: Page, rowindex: number): Promise<void> =>
  expect(grid(page).locator(`[role="row"][aria-rowindex="${String(rowindex)}"]`)).toHaveAttribute("aria-selected", "true");

test.describe("J-LOG: the grid, its keys and its toolbar by keyboard on 5,042 rows (DVVER-01)", () => {
  test("the grid is one stop, and its keys reach both ends and the middle under the row bound; J-AT reads the oldest row's described cells", async ({
    page,
    backlog,
  }) => {
    test.setTimeout(60_000);
    const rows = rowsFor(backlog);
    const { journey, reached } = await toGrid(page, backlog);

    // Nine columns in production, where no join gives the grid its cause column; the development page hands no join either.
    await expect(grid(page).getByRole("columnheader")).toHaveCount(9);

    // The toolbar's controls are on the way from the selected tab to the grid.
    for (const name of ["Filter decisions", "All", "Any", "Allow", "Deny", dockText.points.markLabel(false), dockText.points.compareLabel]) {
      expect(reached, `Tab reaches ${name} on its way to the grid`).toContain(name);
    }
    // Following the newest row, the grid's one tab stop is the last row.
    expect(await focusedRow(page)).toBe(rows + 1);
    await expect(grid(page).locator('[role="row"][tabindex="0"]')).toHaveCount(1);
    expect(await rowElements(page)).toBeLessThanOrEqual(ROW_BOUND);

    // One stop: Shift+Tab leaves the grid for the toolbar, and Tab comes back to the same row.
    await page.keyboard.press("Shift+Tab");
    await expect.poll(async () => (await focusedInDock(page))?.label?.trim()).toBe(dockText.points.compareLabel);
    await journey.step("Shift+Tab leaves the grid");
    await gridKey(page, journey, "Tab", rows + 1);
    await journey.scanned("the grid following its newest row, that row focused");

    // The keys: one row, a page, the window's ends, the log's ends.
    const last = rows + 1;
    await gridKey(page, journey, "ArrowUp", last - 1);
    await gridKey(page, journey, "ArrowDown", last);
    const paged = await gridKey(page, journey, "PageUp", (row) => row < last - 1);
    const pageStep = last - paged;
    await gridKey(page, journey, "PageDown", last);
    await gridKey(page, journey, "Home", (row) => row < last && row >= last - ROW_BOUND);
    await gridKey(page, journey, "End", (row) => row > paged && row <= last);
    await gridKey(page, journey, "Control+Home", 2);
    await journey.scanned("the grid at its oldest row, that row focused");
    // J-AT: the focused oldest row is backlog decision 0, which carries a trace: its id cell's sentence is read once, as the
    // cell's description, and no `title` repeats it (BEH-QD-1077).
    const idCell = await idCellInTheTree(page, 2);
    expect(idCell.sentence, "the control: the oldest row's id cell has a description").toMatch(/^trace \S+ · span \S+$/);
    expect(idCell.description, "the id cell's description is its sentence").toBe(idCell.sentence);
    expect(idCell.reads, "the id cell's sentence is read once in Chromium's tree").toBe(1);
    expect(idCell.titled, "the id cell carries no title").toBe(false);
    // Its resource id was erased: the erased mark's sentence is the resource cell's description, read once, never on the mark.
    const resourceCell = await idCellInTheTree(page, 2, "resource");
    expect(resourceCell.sentence, "the control: the oldest row's resource cell has a description").toContain("resource id");
    expect(resourceCell.description, "the resource cell's description is the erased mark's sentence").toBe(resourceCell.sentence);
    expect(resourceCell.reads, "the erased mark's sentence is read once in Chromium's tree").toBe(1);
    expect(resourceCell.titled, "the resource cell carries no title").toBe(false);
    await gridKey(page, journey, "ArrowDown", 3);
    await gridKey(page, journey, "PageDown", 3 + pageStep);
    await gridKey(page, journey, "PageUp", 3);
    // The middle of the log, row 2,521 of 5,042 (aria-rowindex 2,522), by PageDown, every press judged; then its end.
    await moveToRow(page, journey, rows / 2 + 1, (where) => judged(page, journey, where), 1_000);
    await journey.scanned("the grid with its roving row at the middle, row 2,521");
    await gridKey(page, journey, "Control+End", last);
    await journey.scanned("the grid at its end after Control+End");
    await gridKey(page, journey, "Control+Home", 2);

    await journey.finish();
  });

  test("p on the page's differing pair opens its partner, Enter inspects the focused row, and the point buttons act on the selected row", async ({
    page,
    backlog,
  }) => {
    test.setTimeout(60_000);
    const { journey } = await toGrid(page, backlog);
    const polite = await listenPolitely(page);
    await gridKey(page, journey, "Control+Home", 2);

    // `p` on the server row of the page's differing pair opens its partner, the client row, in the Inspector.
    await moveToRow(page, journey, PAIR_SERVER, (where) => judged(page, journey, where));
    await expect(grid(page).locator(`[role="row"][aria-rowindex="${String(PAIR_SERVER)}"] .qd-col-id`)).toContainText("ev-pair");
    await expect(grid(page).locator(`[role="row"][aria-rowindex="${String(PAIR_SERVER + 1)}"] .qd-col-id`)).toContainText("ev-pair");
    await page.keyboard.press("p");
    await tabShown(page, /^Inspector/);
    await expect.poll(async () => (await focusedInDock(page))?.role).toBe("tabpanel");
    await journey.step("p opens the pair partner in the Inspector");
    await journey.scanned("the Inspector on the pair partner");
    await backToLogRow(page, journey);
    // The roving row moved to the partner with the selection.
    expect(await focusedRow(page), "the grid's tab stop is the partner").toBe(PAIR_SERVER + 1);
    await selectedRow(page, PAIR_SERVER + 1);
    await journey.scanned("the grid with the pair partner selected and focused");

    // Enter opens the focused row in the Inspector; ArrowUp first, so it is the other row of the pair.
    await gridKey(page, journey, "ArrowUp", PAIR_SERVER);
    await page.keyboard.press("Enter");
    await tabShown(page, /^Inspector/);
    await expect.poll(async () => (await focusedInDock(page))?.role).toBe("tabpanel");
    await journey.step("Enter opens the Inspector");
    await backToLogRow(page, journey);
    await selectedRow(page, PAIR_SERVER);

    // The point buttons act on the selected row: Compare with A has no point A yet, Mark marks the row and clears it again.
    await page.keyboard.press("Shift+Tab");
    const compare = dock(page).getByRole("button", { name: dockText.points.compareLabel, exact: true });
    await expect(compare).toBeFocused();
    await journey.step("Shift+Tab to Compare with A");
    await expect(compare).toHaveAttribute("aria-disabled", "true");
    await page.keyboard.press("Enter");
    await expect(compare).toBeFocused();
    await expect(dock(page).getByText(dockText.points.reasons.needsA)).toBeVisible();
    await journey.step("Enter on Compare with A without a point A does nothing");
    await page.keyboard.press("Shift+Tab");
    const mark = dock(page).getByRole("button", { name: dockText.points.markLabel(false), exact: true });
    await expect(mark).toBeFocused();
    await journey.step("Shift+Tab to Mark as point A");
    await page.keyboard.press("Enter");
    await polite.heard(dockText.points.announcements.marked);
    const clear = dock(page).getByRole("button", { name: dockText.points.markLabel(true), exact: true });
    await expect(clear).toBeFocused();
    await journey.step("Enter marks point A");
    await journey.scanned("point A marked");
    await page.keyboard.press("Space");
    await polite.heard(dockText.points.announcements.cleared);
    await expect(mark).toBeFocused();
    await journey.step("Space clears point A");

    await journey.finish();
  });

  test("the segments narrow the rows and restore them, and a filter matching nothing offers Clear filters, which restores them", async ({
    page,
    backlog,
  }) => {
    test.setTimeout(60_000);
    const rows = rowsFor(backlog);
    const { journey } = await toGrid(page, backlog);

    // The segments: Deny narrows the rows and Any restores them; one environment narrows them and All restores them.
    await pressUntil(page, journey, "Shift+Tab", "the Verdict segment's Deny", named("Deny"));
    await page.keyboard.press("Space");
    await expect(dock(page).getByRole("group", { name: "Verdict" }).getByRole("button", { name: "Deny", exact: true })).toHaveAttribute("aria-pressed", "true");
    await expect.poll(async () => Number(await grid(page).getAttribute("aria-rowcount"))).toBeLessThan(rows + 1);
    await journey.step("Space on Deny");
    await journey.scanned("the Verdict segment on Deny");
    await pressUntil(page, journey, "Shift+Tab", "the Verdict segment's Any", named("Any"));
    await page.keyboard.press("Space");
    await backlogLoaded(page, rows);
    await journey.step("Space on Any");
    await page.keyboard.press("Shift+Tab");
    const environment = dock(page).getByRole("group", { name: "Environment" }).getByRole("button");
    await expect(environment.last()).toBeFocused();
    await journey.step("Shift+Tab to the last environment");
    await page.keyboard.press("Enter");
    await expect(environment.last()).toHaveAttribute("aria-pressed", "true");
    await expect.poll(async () => Number(await grid(page).getAttribute("aria-rowcount"))).toBeLessThan(rows + 1);
    await journey.step("Enter on one environment");
    await pressUntil(page, journey, "Shift+Tab", "the Environment segment's All", named("All"));
    await page.keyboard.press("Enter");
    await backlogLoaded(page, rows);
    await journey.step("Enter on All");

    // A filter that matches nothing offers Clear filters, which restores the rows.
    await pressUntil(page, journey, "Shift+Tab", "the filter", named("Filter decisions"));
    for (const key of "no-such-decision") {
      await page.keyboard.press(key);
      await journey.step(`typing ${key} in the filter`);
    }
    await expect(grid(page)).toHaveCount(0);
    await journey.scanned("a filter matching nothing");
    await pressUntil(page, journey, "Tab", "Clear filters", named("Clear filters"));
    await page.keyboard.press("Enter");
    await backlogLoaded(page, rows);
    // The button leaves with the filtered-empty card, and focus goes to the filter it emptied (ledger L-99).
    await expect(dock(page).getByRole("textbox", { name: "Filter decisions" })).toBeFocused();
    await journey.step("Enter on Clear filters");
    await journey.scanned("the rows restored by Clear filters");

    await journey.finish();
  });
});
