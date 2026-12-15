/**
 * J-FC: the dock under forced colours by keyboard, in both builds (DVVER-02, BEH-QD-1076, INV-QD-519; UI-SPEC J-FC).
 *
 * The page is put in forced colours before it loads (`page.emulateMedia({ forcedColors: "active" })`), and the journey walks
 * J-TABS and the states the Log and the Inspector show, reading the computed style of each Table A state it reaches: the
 * selected and the unselected tabs, the pressed buttons, each verdict tag and status dot tone in view, the separator and the
 * Policies rail's selected policy on every tab; a differing row, the selected row, the trace bars of decision 0's port calls and the focused separator on the
 * way. Each reading is compared with a probe element in the same root given the Table A rule's declarations and
 * `forced-color-adjust: none`, so the probe holds the rule's system colours as written. A stylesheet's text does not say
 * what the platform's forcing keeps; this reading does, and it is the arbiter of Table A (128-UI-SPEC "J-FC is the arbiter").
 *
 * Every key goes through `page.keyboard` and is followed by the judge's `step` (`support/Journey.ts`), whose ring check reads
 * the computed system `Highlight` while the page is in forced colours; `finish` closes it.
 *
 * Where the rows sit (as `log.spec.ts` and `inspector.spec.ts` read them): with forty backlog decisions, decision 0 is the
 * oldest row (`aria-rowindex` 2) and the page's differing pair the newest two.
 */
import type { Locator, Page } from "@playwright/test";
import { dockText } from "@qadi/devtools";
import { dock, dockHost, focusedInDock } from "../dock.ts";
import { expect, test } from "../support/Fixture.ts";
import type { Journey } from "../support/Journey.ts";
import { backToLogRow, focusedRow, isRow, onSectionTab, openFromTheHost, pressUntil } from "../support/Open.ts";
import { tabShown } from "../support/Waits.ts";

// Forty decisions keep the page's differing pair the log's last two rows and decision 0 its oldest.
test.use({ backlog: 40 });

/** A Table A rule as computed longhands: what the state's forced-colours rule sets, a system colour by its keyword. */
type Drawing = Readonly<Record<string, string>>;

const SELECTED_ROW: Drawing = { "border-left-style": "solid", "border-left-width": "3px", "border-left-color": "Highlight" };
const DIFFERING_ROW: Drawing = { "border-left-style": "dashed", "border-left-width": "3px", "border-left-color": "CanvasText" };
const PRESSED: Drawing = {
  "forced-color-adjust": "none",
  "background-color": "Highlight",
  color: "HighlightText",
  "border-top-color": "Highlight",
  "border-left-color": "Highlight",
};
const TAB: Drawing = { "border-bottom-style": "solid", "border-bottom-width": "2px", "border-bottom-color": "Canvas" };
const TAB_SELECTED: Drawing = { ...TAB, "border-bottom-color": "Highlight" };
const SEPARATOR: Drawing = { "forced-color-adjust": "none", "background-color": "CanvasText" };
const SEPARATOR_ACTIVE: Drawing = { "forced-color-adjust": "none", "background-color": "Highlight" };

/** A frame of `width`, `style` and `colour` on every side, read on its top edge. */
const frame = (width: string, style: string, colour: string): Drawing => ({
  "border-top-width": width,
  "border-top-style": style,
  "border-top-color": colour,
});

/** Each verdict tag's Table A rule, by its tone class. */
const VERDICT: Readonly<Record<string, Drawing>> = {
  "qd-verdict--allow": frame("1px", "solid", "CanvasText"),
  "qd-verdict--deny": { "forced-color-adjust": "none", "background-color": "CanvasText", color: "Canvas", "border-top-color": "CanvasText" },
  "qd-verdict--error": frame("1px", "dashed", "CanvasText"),
  "qd-verdict--none": frame("1px", "dotted", "GrayText"),
};

/** Each status dot tone's Table A rule, by its class. */
const DOT_RING: Drawing = { "forced-color-adjust": "none", "background-color": "Canvas", "border-top-color": "GrayText" };
const DOT: Readonly<Record<string, Drawing>> = {
  "qd-strip-dot--healthy": { "forced-color-adjust": "none", "background-color": "CanvasText", "border-top-color": "CanvasText" },
  "qd-strip-dot--warn": { "forced-color-adjust": "none", "background-color": "Canvas", ...frame("2px", "solid", "CanvasText") },
  "qd-strip-dot--absent": {
    "forced-color-adjust": "none",
    "background-color": "CanvasText",
    "border-top-color": "CanvasText",
    "border-top-left-radius": "0px",
  },
  "qd-strip-dot--not-handed": DOT_RING,
  "qd-strip-dot--muted": DOT_RING,
};

/** Each trace bar's Table A rule, by its outcome class. */
const BAR: Readonly<Record<string, Drawing>> = {
  "qd-trace-bar--evaluate": { "forced-color-adjust": "none", "background-color": "GrayText" },
  "qd-trace-bar--answered": { "forced-color-adjust": "none", "background-color": "CanvasText" },
  "qd-trace-bar--failed": {
    "forced-color-adjust": "none",
    ...frame("1px", "solid", "CanvasText"),
    "background-image": "repeating-linear-gradient(135deg, CanvasText 0 1px, Canvas 1px var(--qd-space-xs))",
  },
  "qd-trace-bar--interrupted": { "forced-color-adjust": "none", "background-color": "Canvas", ...frame("1px", "solid", "CanvasText") },
  "qd-trace-bar--in-flight": { "forced-color-adjust": "none", "background-color": "Canvas", ...frame("1px", "dashed", "CanvasText") },
};

/**
 * Asserts every element `target` finds is drawn as `rule` says, and answers how many it read.
 *
 * The expected values are a probe's: a `span` appended to the first element's root, given `rule`'s declarations through the
 * CSSOM and `forced-color-adjust: none`, so each system keyword computes to its colour as written and each length and style
 * to its computed form. What was read is recorded on the test's annotations.
 */
const expectDrawn = async (target: Locator, rule: Drawing, where: string): Promise<number> => {
  const { expected, read } = await target.evaluateAll((nodes, declarations) => {
    const names = Object.keys(declarations);
    const readOf = (node: Element): Record<string, string> => {
      const style = getComputedStyle(node);
      return Object.fromEntries(names.map((name) => [name, style.getPropertyValue(name)]));
    };
    const root = nodes[0]?.getRootNode();
    if (!(root instanceof ShadowRoot)) return { expected: {}, read: [] };
    const probe = document.createElement("span");
    probe.style.setProperty("forced-color-adjust", "none");
    for (const [name, value] of Object.entries(declarations)) probe.style.setProperty(name, value);
    root.append(probe);
    const fromProbe = readOf(probe);
    probe.remove();
    return { expected: fromProbe, read: nodes.map(readOf) };
  }, rule);
  const distinct = [...new Set(read.map((reading) => JSON.stringify(reading)))];
  if (read.length > 0) {
    test.info().annotations.push({ type: "forced colours read", description: `${where} (${String(read.length)}): ${distinct.join(" ")}` });
    expect(distinct, `${where} is drawn as its Table A row says under forced colours`).toEqual([JSON.stringify(expected)]);
  }
  return read.length;
};

/** The least contrast a pressed button's label must hold against its fill, read from the pixels (WCAG 1.4.11's 3:1). */
const LABEL_INK = 3;

/**
 * Asserts the label of every pressed button wholly in view is drawn, read from a capture of its line box, and answers how many
 * it read (ledger L-119).
 *
 * A computed style cannot see what forcing paints behind text: with `forced-color-adjust` left `auto`, Chromium draws a `Canvas`
 * backplate behind the `HighlightText` ink and the word vanishes into it, while every computed colour still reads as its Table A
 * row says. So the capture is decoded in the page (as `support/Axe.ts`'s measured rule decodes it), the box's most common
 * colour is taken as the fill the label sits on, and some pixel of the label must stand `LABEL_INK` from it.
 */
const expectPressedLegible = async (page: Page, where: string): Promise<number> => {
  const labels = await dockHost(page)
    .locator('.qd-button[aria-pressed="true"], .qd-button.qd-button--on')
    .evaluateAll((buttons) =>
      buttons.flatMap((button) => {
        const root = button.getRootNode();
        const range = document.createRange();
        range.selectNodeContents(button);
        const box = range.getBoundingClientRect();
        const middle = root instanceof ShadowRoot ? root.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2) : null;
        const inView = box.width > 0 && box.top >= 0 && box.left >= 0 && box.bottom <= innerHeight && box.right <= innerWidth;
        return inView && middle !== null && button.contains(middle)
          ? [{ name: (button.textContent ?? "").trim(), x: Math.floor(box.x), y: Math.floor(box.y), width: Math.ceil(box.width), height: Math.ceil(box.height) }]
          : [];
      }),
    );
  for (const { name, ...clip } of labels) {
    const shot = await page.screenshot({ scale: "css", type: "png", clip });
    const ink = await page.evaluate(async (png) => {
      const bytes = Uint8Array.from(atob(png), (char) => char.charCodeAt(0));
      const bitmap = await createImageBitmap(new Blob([bytes], { type: "image/png" }));
      const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
      const context = canvas.getContext("2d");
      if (context === null) throw new Error("no 2d context to read the capture");
      context.drawImage(bitmap, 0, 0);
      const pixels = context.getImageData(0, 0, bitmap.width, bitmap.height).data;
      const channel = (value: number): number => {
        const c = value / 255;
        return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
      };
      const counts = new Map<number, number>();
      for (let at = 0; at < pixels.length; at += 4) {
        const key = ((pixels[at] ?? 0) << 16) | ((pixels[at + 1] ?? 0) << 8) | (pixels[at + 2] ?? 0);
        counts.set(key, (counts.get(key) ?? 0) + 1);
      }
      const fill = [...counts].reduce((most, entry) => (entry[1] > most[1] ? entry : most))[0];
      const luminance = (key: number): number => 0.2126 * channel((key >> 16) & 255) + 0.7152 * channel((key >> 8) & 255) + 0.0722 * channel(key & 255);
      const back = luminance(fill);
      return Math.max(...[...counts.keys()].map((key) => (Math.max(luminance(key), back) + 0.05) / (Math.min(luminance(key), back) + 0.05)));
    }, shot.toString("base64"));
    test.info().annotations.push({ type: "pressed label ink", description: `${where}: ${name} ${ink.toFixed(2)}:1` });
    expect(ink, `${where}: the pressed ${name}'s label is drawn on its fill, not lost in a backplate`).toBeGreaterThanOrEqual(LABEL_INK);
  }
  return labels.length;
};

/** Reads each class of `rules` that is in the dock, and answers the classes it found. */
const expectEachDrawn = async (page: Page, rules: Readonly<Record<string, Drawing>>, where: string): Promise<ReadonlyArray<string>> => {
  const found: Array<string> = [];
  for (const [name, rule] of Object.entries(rules)) {
    if ((await expectDrawn(dockHost(page).locator(`.${name}`), rule, `${where}: .${name}`)) > 0) found.push(name);
  }
  return found;
};

/** What every tab shows under forced colours: its tabs, its pressed buttons, its verdict tags, the strip's dots, the separator. */
const expectShell = async (page: Page, where: string, seen: Set<string>): Promise<number> => {
  const host = dockHost(page);
  expect(await expectDrawn(host.locator('.qd-tab[aria-selected="true"]'), TAB_SELECTED, `${where}: the selected tab`)).toBeGreaterThan(0);
  expect(await expectDrawn(host.locator('.qd-tab:not([aria-selected="true"])'), TAB, `${where}: an unselected tab`)).toBeGreaterThan(0);
  await expectDrawn(host.locator('.qd-button[aria-pressed="true"], .qd-button.qd-button--on'), PRESSED, `${where}: a pressed button`);
  const legible = await expectPressedLegible(page, where);
  for (const name of await expectEachDrawn(page, VERDICT, where)) seen.add(name);
  for (const name of await expectEachDrawn(page, DOT, where)) seen.add(name);
  await expectDrawn(host.locator(".qd-separator:not(:focus-visible)"), SEPARATOR, `${where}: the separator`);
  if ((await expectDrawn(host.locator(".qd-rail-item--selected"), SELECTED_ROW, `${where}: the selected rail policy`)) > 0) {
    seen.add("qd-rail-item--selected");
  }
  return legible;
};

/** The tabs of the dock's own sections, by their visible names, in the tablist's order. */
const sectionTabs = (page: Page): Promise<ReadonlyArray<string>> =>
  dock(page).getByRole("tablist", { name: "Qadi devtools sections" }).getByRole("tab").allTextContents();

/** Focus is on the selected section tab whose name is `name`. */
const onTab = (page: Page, name: string): Promise<void> =>
  expect
    .poll(async () => {
      const who = await focusedInDock(page);
      return who?.role === "tab" && who.selected === "true" && (who.label ?? "") === name && (await onSectionTab(page));
    }, { message: `focus is on the selected ${name} tab` })
    .toBe(true);

/** Presses `key` and judges the sub-view tab `name` it lands on. */
const subViewKey = async (page: Page, journey: Journey, key: string, name: string): Promise<void> => {
  await page.keyboard.press(key);
  const tab = dock(page).getByRole("tablist", { name: "Decision views" }).getByRole("tab", { name, exact: true });
  await expect(tab).toHaveAttribute("aria-selected", "true");
  await expect(tab).toBeFocused();
  await journey.step(`${key} to ${name}`);
};

test.describe("J-FC: under forced colours every Table A state the journey reaches is drawn as its row says (DVVER-02, BEH-QD-1076)", () => {
  test("J-TABS, a differing row, decision 0's trace bars, the selected row and the separator, each as Table A says, the ring Highlight", async ({
    page,
    backlog,
  }) => {
    test.setTimeout(60_000);
    await page.emulateMedia({ forcedColors: "active" });
    const journey = await openFromTheHost(page, backlog);
    expect(await page.evaluate(() => matchMedia("(forced-colors: active)").matches), "the page is in forced colours").toBe(true);
    const seen = new Set<string>();

    // J-TABS: every tab by ArrowRight and back by ArrowLeft, End and Home; each tab's shell read as it is shown.
    const tabs = await sectionTabs(page);
    expect(tabs.length, "the dock has its eleven sections").toBe(11);
    const [first = "", ...rest] = tabs;
    let labelsRead = await expectShell(page, `the ${first} tab`, seen);
    for (const name of rest) {
      await page.keyboard.press("ArrowRight");
      await onTab(page, name);
      await journey.step(`ArrowRight to ${name}`);
      labelsRead += await expectShell(page, `the ${name} tab`, seen);
    }
    expect(labelsRead, "a pressed button's label was in view and read from its pixels").toBeGreaterThan(0);
    for (const name of tabs.slice(0, -1).reverse()) {
      await page.keyboard.press("ArrowLeft");
      await onTab(page, name);
      await journey.step(`ArrowLeft to ${name}`);
    }
    await page.keyboard.press("End");
    await onTab(page, tabs.at(-1) ?? "");
    await journey.step("End");
    await page.keyboard.press("Home");
    await onTab(page, first);
    await journey.step("Home");
    await tabShown(page, /^Log/);

    // Tab on through the toolbar and the Log's controls to the grid, whose tab stop is the newest row: the pair's client row.
    await pressUntil(page, journey, "Tab", "the grid's row", isRow);
    const differs = dockHost(page).locator(".qd-row--differs:not(.qd-row--selected)");
    expect(await expectDrawn(differs, DIFFERING_ROW, "a differing row"), "the page's pair rows are in view").toBeGreaterThan(0);

    // Decision 0: Control+Home, Enter selects it and opens the Inspector, whose Trace draws a bar per port call.
    await page.keyboard.press("Control+Home");
    await expect.poll(() => focusedRow(page)).toBe(2);
    await journey.step("Control+Home to decision 0");
    await page.keyboard.press("Enter");
    await tabShown(page, /^Inspector/);
    await expect.poll(async () => (await focusedInDock(page))?.role).toBe("tabpanel");
    await journey.step("Enter selects decision 0 and opens the Inspector");
    await expectShell(page, "the Inspector on decision 0", seen);
    // Decision 0 is traced, so in development, where the joins are live, the Inspector draws its trace chip: the chip's copy
    // button keeps its 1px border as CanvasText, so it still reads as a control (127-UI-SPEC Color, ledger L-95).
    if (test.info().project.name === "development") {
      const chip = dockHost(page).locator('[data-testid="qadi-trace-copy"]');
      expect(await expectDrawn(chip, frame("1px", "solid", "CanvasText"), "the trace chip's copy button"), "decision 0's trace chip is drawn").toBe(1);
    } else await expect(dock(page).getByTestId("qadi-inspector-trace-chip"), "no chip in production").toHaveCount(0);
    const explanation = dockText.subViews.explanation;
    await pressUntil(page, journey, "Tab", "the Explanation tab", (who) => who?.role === "tab" && (who.label ?? "").trim() === explanation);
    await subViewKey(page, journey, "ArrowRight", dockText.subViews.trace);
    await expect(dock(page).getByTestId("qadi-trace-table")).toBeVisible();
    const bars = await expectEachDrawn(page, BAR, "the Trace of decision 0");
    expect(bars.length, "decision 0's trace draws at least one bar").toBeGreaterThan(0);
    for (const name of bars) seen.add(name);

    // Back to the Log: the selected row is focused, its bar Highlight under the Highlight ring.
    await backToLogRow(page, journey);
    expect(await focusedRow(page), "the way back lands on decision 0").toBe(2);
    const selected = dockHost(page).locator('[role="row"][aria-rowindex="2"]');
    await expect(selected).toHaveAttribute("aria-selected", "true");
    expect(await expectDrawn(selected, SELECTED_ROW, "the selected row")).toBe(1);

    // On to the separator: Highlight while it is focused.
    await pressUntil(page, journey, "Tab", "the separator", (who) => who?.role === "separator", { limit: 10 });
    expect(await expectDrawn(dockHost(page).locator(".qd-separator"), SEPARATOR_ACTIVE, "the focused separator")).toBe(1);
    await pressUntil(page, journey, "Shift+Tab", "the grid's row", isRow, { limit: 10 });
    expect(await expectDrawn(dockHost(page).locator(".qd-separator"), SEPARATOR, "the separator after focus left it")).toBe(1);

    test.info().annotations.push({ type: "forced colours tones in view", description: [...seen].sort().join(" ") });
    for (const name of ["qd-verdict--allow", "qd-verdict--deny", "qd-strip-dot--healthy", "qd-rail-item--selected"]) {
      expect(seen.has(name), `.${name} was in view and read`).toBe(true);
    }
    await journey.finish();
  });
});
