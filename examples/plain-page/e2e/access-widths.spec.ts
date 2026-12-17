/**
 * The Access tab fits the two docks the UI-SPEC states, in a real browser (ADR-QD-248, BEH-QD-1030, DVEXR-01; review class 25).
 *
 * A stylesheet's text does not say how its items wrap or what a scroll box is left with, so each width is read the way
 * `policies-toolbar.spec.ts` reads the Policies toolbar: 1280×800, the default 320 px bottom dock, `getBoundingClientRect`, and
 * a side dock placed through the toolbar's own control and sized by dragging the separator, which `Resize dock` states in its own
 * `aria-valuenow`. Pins 1 to 3 hold on this page; pin 4 (the sandbox banner) needs a host that binds the sandbox and is the Effect UI
 * newsroom's. The matrix is the one the page's catalogue gives, widened to twelve actions (and, for the tall box, many typed subjects).
 */
import { expect, test } from "@playwright/test";
import type { Locator, Page } from "@playwright/test";
import { accessPanel, addChip, allowProbe, allowWhoCan, dock, openAccess, tab } from "./dock.ts";

test.use({ viewport: { width: 1280, height: 800 } });

/** One control row: a `.qd-button`'s minimum height. */
const ONE_LINE = 32;

/** The grid box's own minimum height, three times the 48 px spacing step. */
const BOX_MIN = 144;

const ACTIONS = ["read", "edit", "create", "delete", "publish", "archive", "share", "comment", "export", "import", "approve", "reject"];

const toolbar = (page: Page) => dock(page).locator(".qd-access-toolbar");

const box = (page: Page) => dock(page).locator(".qd-matrix-scroll");

const height = (page: Page): Promise<number> => toolbar(page).evaluate((node) => node.getBoundingClientRect().height);

/** Opens the Access tab with the catalogue's policy chosen, and asks twelve actions of `doc-1` and (when `subjects` is given) that many typed subjects. */
const ask = async (page: Page, subjects = 0): Promise<void> => {
  await dock(page).getByTestId("qadi-access-policy").selectOption("docEdit");
  for (const action of ACTIONS) await addChip(page, "Add action", action);
  await addChip(page, "Add resource", "doc-1");
  const add = dock(page).getByRole("button", { name: "Add subject", exact: true });
  for (let at = 0; at < subjects; at += 1) await add.click();
};

const runMatrix = async (page: Page): Promise<void> => {
  await dock(page).getByRole("button", { name: "Run matrix" }).click();
  await expect(dock(page).getByTestId("qadi-matrix-summary")).toBeVisible();
  await expect(box(page)).toBeVisible();
};

/** Places the dock right and drags its separator until it is `width` px wide, which the separator states. */
const placeRight = async (page: Page, width: number): Promise<void> => {
  await dock(page).getByRole("button", { name: "Dock to the right" }).click();
  const separator = dock(page).getByRole("separator", { name: "Resize dock" });
  await expect(separator).toHaveAttribute("aria-orientation", "vertical");
  const at = await separator.boundingBox();
  if (at === null) throw new Error("the separator has no box");
  await page.mouse.move(at.x + at.width / 2, at.y + at.height / 2);
  await page.mouse.down();
  await page.mouse.move(1280 - width, at.y + at.height / 2, { steps: 4 });
  await page.mouse.up();
  await expect(separator).toHaveAttribute("aria-valuenow", String(width));
  expect((await dock(page).boundingBox())?.width, `the dock is ${String(width)} px wide`).toBe(width);
};

/**
 * The elements of the Access panel that pass the dock's right edge, outside the grid box: the box clips what it scrolls, so its own
 * edge is what is read, and it is the one horizontal scroller the panel holds.
 */
const pastTheEdge = (panel: Locator, edge: number): Promise<ReadonlyArray<string>> =>
  panel.evaluate((node, right) => {
      const past: Array<string> = [];
      for (const inner of node.querySelectorAll("*")) {
        if (inner.closest(".qd-matrix-scroll") !== null && !inner.classList.contains("qd-matrix-scroll")) continue;
        const rect = inner.getBoundingClientRect();
        if (rect.width === 0 && rect.height === 0) continue;
        if (rect.right > right + 0.5) past.push(`${inner.tagName.toLowerCase()}.${inner.className} right=${String(rect.right)}`);
      }
      return past;
    }, edge);

/** The access panel's scroll box is the only horizontal scroller in the tab's panel: the panel itself never scrolls sideways. */
const panelScrollsSideways = (page: Page): Promise<boolean> =>
  dock(page)
    .getByRole("tabpanel")
    .evaluate((panel) => panel.scrollWidth > panel.clientWidth);

test.describe("the Access tab's widths (UI-SPEC, widths stated)", () => {
  test("pin 1: the Access toolbar is one control row high in the Matrix view and in the Who can view under the grant", async ({ page }) => {
    await allowProbe(page);
    await allowWhoCan(page);
    await page.goto("/");
    await openAccess(page);
    await expect(dock(page).getByRole("button", { name: "Who can", exact: true })).toBeVisible();
    await expect(toolbar(page)).toBeVisible();

    expect(await height(page), "the Matrix view, no question yet").toBe(ONE_LINE);
    await ask(page);
    expect(await height(page), "the Matrix view, a twelve-action question on the line").toBe(ONE_LINE);
    await runMatrix(page);
    expect(await height(page), "the Matrix view, a result held").toBe(ONE_LINE);

    await dock(page).getByRole("button", { name: "Who can", exact: true }).click();
    await expect(dock(page).getByTestId("qadi-whocan-run")).toBeVisible();
    expect(await height(page), "the Who can view").toBe(ONE_LINE);
    await dock(page).getByTestId("qadi-whocan-run-button").click();
    await expect(dock(page).getByTestId("qadi-whocan-summary")).toBeVisible();
    expect(await height(page), "the Who can view, an answer held").toBe(ONE_LINE);
  });

  test("pin 2: a twelve-action matrix scrolls inside a box at least 144 px tall, and the page stays 1280 px wide", async ({ page }) => {
    await allowProbe(page);
    await page.goto("/");
    await openAccess(page);
    await ask(page);
    await runMatrix(page);

    const geometry = await box(page).evaluate((node) => ({
      height: node.getBoundingClientRect().height,
      scrollWidth: node.scrollWidth,
      clientWidth: node.clientWidth,
    }));
    expect(geometry.height, "the box keeps its own minimum height").toBeGreaterThanOrEqual(BOX_MIN);
    // The row-header column is never narrower than 144 px, so a candidate phrase wraps at a word's end (UI review item 1).
    const headWidths = await box(page).locator("th.qd-matrix-rowhead").evaluateAll((nodes) => nodes.map((node) => node.getBoundingClientRect().width));
    expect(headWidths.length, "the matrix has row headers").toBeGreaterThan(0);
    for (const width of headWidths) expect(width, "a row header is at least 144 px wide").toBeGreaterThanOrEqual(BOX_MIN);
    expect(geometry.scrollWidth, "twelve columns do not fit the box, so the box scrolls sideways").toBeGreaterThan(geometry.clientWidth);
    expect(await page.evaluate(() => document.documentElement.scrollWidth), "the page never widens").toBe(1280);
    expect(await panelScrollsSideways(page), "nor does the panel").toBe(false);
  });

  test("pin 3: in a 280 px side dock nothing of the panel passes the dock's right edge, and the corner header stays visible when the box is scrolled right and down", async ({ page }) => {
    await allowProbe(page);
    await page.goto("/");
    await openAccess(page);
    await placeRight(page, 280);
    const edge = (await dock(page).boundingBox())?.x;
    if (edge === undefined) throw new Error("the dock has no box");
    const right = edge + 280;

    // The form open with its twelve action chips and its typed subjects, then the result held.
    await ask(page, 14);
    // The toolbar wraps by group, at most four lines (a group is never split: each child sits whole on one line).
    const rows = await toolbar(page).evaluate((node) => new Set(Array.from(node.children, (child) => Math.round(child.getBoundingClientRect().top))).size);
    expect(rows, "the toolbar wraps by group at 280 px").toBeGreaterThan(1);
    expect(rows, "and takes at most four lines").toBeLessThanOrEqual(4);
    expect(await pastTheEdge(accessPanel(page), right - 60), "the control: the scan sees the elements that reach the panel's right side").not.toEqual([]);
    expect(await pastTheEdge(accessPanel(page), right), "the open question form").toEqual([]);
    expect(await panelScrollsSideways(page), "the open form").toBe(false);
    await runMatrix(page);
    expect(await pastTheEdge(accessPanel(page), right), "the held result").toEqual([]);
    expect(await panelScrollsSideways(page), "the held result").toBe(false);

    const scrolls = await box(page).evaluate((node) => ({ tall: node.scrollHeight > node.clientHeight, wide: node.scrollWidth > node.clientWidth }));
    expect(scrolls, "the matrix is larger than its box both ways").toEqual({ tall: true, wide: true });
    await box(page).evaluate((node) => node.scrollTo({ left: node.scrollWidth, top: node.scrollHeight }));
    const at = await box(page).evaluate((node) => ({ left: node.scrollLeft, top: node.scrollTop }));
    expect(at.left, "scrolled right").toBeGreaterThan(0);
    expect(at.top, "scrolled down").toBeGreaterThan(0);

    const corner = dock(page).getByRole("columnheader", { name: "subject", exact: true });
    const [cornerBox, scrollBox] = await Promise.all([corner.boundingBox(), box(page).boundingBox()]);
    if (cornerBox === null || scrollBox === null) throw new Error("the corner header or the box has no box");
    // Sticky on both axes: the corner is where the box starts, whatever the box has scrolled to.
    expect(cornerBox.x, "the corner's left is the box's").toBeGreaterThanOrEqual(scrollBox.x);
    expect(cornerBox.y, "the corner's top is the box's").toBeGreaterThanOrEqual(scrollBox.y);
    expect(cornerBox.x + cornerBox.width, "the corner's right is within the box").toBeLessThanOrEqual(scrollBox.x + scrollBox.width + 0.5);
    expect(cornerBox.y + cornerBox.height, "the corner's foot is within the box").toBeLessThanOrEqual(scrollBox.y + scrollBox.height + 0.5);
    await expect(corner).toBeInViewport();

    // The corner is what a pointer reaches at its centre, above the headers and cells that scrolled behind it (UI review item 2).
    const topmostIsCorner = await corner.evaluate((node) => {
      const rect = node.getBoundingClientRect();
      const root = node.getRootNode();
      if (!(root instanceof ShadowRoot)) throw new Error("the corner is not in the dock's shadow root");
      const hit = root.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2);
      return hit !== null && node.contains(hit);
    });
    expect(topmostIsCorner, "the corner is the element at its own centre").toBe(true);

    // The controls: the first action's header and the first candidate's row header scrolled away behind the corner, so it is
    // the stickiness that keeps the corner, not a box that never moved.
    const first = await dock(page).getByRole("columnheader", { name: "read", exact: true }).boundingBox();
    expect((first?.x ?? Infinity) + (first?.width ?? 0), "the first action's header has scrolled behind the corner").toBeLessThanOrEqual(cornerBox.x + cornerBox.width + 0.5);
    const top = await dock(page).getByRole("rowheader", { name: "any subject holding role editor", exact: true }).boundingBox();
    expect((top?.y ?? Infinity) + (top?.height ?? 0), "the first candidate's row header has scrolled up behind the header row").toBeLessThanOrEqual(cornerBox.y + cornerBox.height + 0.5);

    // The Sandbox tab at the same width. A production build draws only its sentence, so the subject select that a development
    // build with a binding draws (`.qd-sandbox-select`, the Sandbox tab's width rules) is made here from the dock's own classes
    // inside its root, with an option longer than the panel: the stylesheet's two rules are what keep it inside the dock.
    await tab(page, /^Sandbox/).click();
    const panel = dock(page).getByRole("tabpanel");
    await expect(panel.getByTestId("qadi-sandbox-production")).toBeVisible();
    const selects = await panel.evaluate((node, longest) => {
      const make = (label: HTMLElement): HTMLElement => {
        const text = document.createElement("span");
        text.textContent = "Subject";
        const select = document.createElement("select");
        select.className = "qd-input";
        const option = document.createElement("option");
        option.textContent = longest;
        select.append(option);
        label.append(text, select);
        node.append(label);
        return select;
      };
      const governed = document.createElement("label");
      governed.className = "qd-sandbox-select";
      const bare = document.createElement("label");
      const reach = (select: HTMLElement): number => select.getBoundingClientRect().right;
      const inside = make(governed);
      const outside = make(bare);
      const result = { governed: reach(inside), bare: reach(outside) };
      governed.remove();
      bare.remove();
      return result;
    }, "a subject whose name is longer than the whole 280 px dock could ever hold in one line of text");
    expect(selects.governed, "the select the Sandbox tab's rules govern stays inside the dock").toBeLessThanOrEqual(right + 0.5);
    expect(selects.bare, "the control: the same select without the rules reaches past it").toBeGreaterThan(right);
    expect(await pastTheEdge(panel, right), "the Sandbox tab's panel").toEqual([]);
  });
});
