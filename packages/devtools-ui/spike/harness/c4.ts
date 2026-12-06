/**
 * C4: the keyboard-only path and axe, scoped into the dock's open shadow root.
 *
 * The path is the criterion's own: Tab to the pill, Enter opens, arrows across tabs, Tab into the grid,
 * ArrowDown five times, Enter inspects, Escape returns. Each step records what it observed and whether it held,
 * and later steps still run after a failed one (so one miss does not hide the rest). A step holds when the
 * observation the step names is true AND the focused element shows an indicator: a computed outline of at least
 * 2 px that is not `none`.
 *
 * "Escape returns": the dock handles Escape globally only for the lens and its popover (UI-SPEC key reference),
 * so on the Inspector view Escape is not given a meaning of its own; the step holds when it neither traps nor
 * loses focus (focus is still inside the dock, with an indicator, and the dock is still open).
 */
import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import type { Described } from "./inpage.ts";
import { installHelpers } from "./inpage.ts";
import { loadCandidate, ROWS } from "./load.ts";

export interface StepResult {
  readonly name: string;
  readonly ok: boolean;
  readonly detail: string;
  readonly active: Described | null;
}

const hasIndicator = (active: Described | null): boolean =>
  active !== null && active.outlineStyle !== "none" && active.outlineWidth >= 2;

const brief = (active: Described | null): string =>
  active === null
    ? "no active element in the dock"
    : `${active.tag}${active.role === null ? "" : `[role=${active.role}]`}${active.focus === null ? "" : `[data-focus=${active.focus}]`}${active.index === null ? "" : `#${active.index}`} "${active.text}" outline ${active.outlineStyle} ${active.outlineWidth}px`;

/** Runs the path on a page that holds a collapsed dock; `onStep` runs after each step (C5 serialises the root there). */
export const runKeyboardPath = async (
  page: Page,
  onStep: (name: string) => Promise<void> = async () => undefined,
): Promise<ReadonlyArray<StepResult>> => {
  const results: Array<StepResult> = [];
  const active = (): Promise<Described | null> => page.evaluate(() => window.__h.active());
  const settle = (): Promise<void> => page.waitForTimeout(150);
  const selectedTab = (): Promise<string> =>
    page.evaluate(() => {
      const tab = window.__h.active();
      return tab !== null && tab.role === "tab" ? tab.text : "";
    });
  const record = async (name: string, ok: boolean, detail: string): Promise<void> => {
    const now = await active();
    results.push({ name, ok: ok && hasIndicator(now), detail: `${detail}; focus: ${brief(now)}`, active: now });
    await onStep(name);
  };

  await page.keyboard.press("Tab");
  await settle();
  const pill = await active();
  await record("tab_to_pill", pill?.focus === "pill", "the first Tab lands on the pill");

  await page.keyboard.press("Enter");
  await settle();
  const opened = (await page.locator('[role="tablist"]').count()) > 0;
  const landed = await active();
  await record("enter_opens", opened && landed !== null, `the dock opened: ${opened}; focus on a tab (the selected one, per the spec): ${landed?.role === "tab"}`);

  const start = (await active())?.text ?? "";
  const seen: Array<string> = [];
  let tabsOk = landed?.role === "tab";
  for (const key of ["ArrowRight", "ArrowRight", "ArrowLeft", "ArrowLeft"]) {
    await page.keyboard.press(key);
    await settle();
    const now = await active();
    const moved = now?.role === "tab" && now.selected === "true";
    seen.push(now?.text ?? "none");
    tabsOk = tabsOk && moved;
  }
  const endedOn = await selectedTab();
  await record("arrows_across_tabs", tabsOk && endedOn === start, `tabs visited: ${seen.join(", ")}; started on "${start}", ended on "${endedOn}"`);

  let reached = false;
  let presses = 0;
  while (!reached && presses < 14) {
    await page.keyboard.press("Tab");
    presses += 1;
    await settle();
    reached = (await active())?.role === "row";
  }
  await record("tab_into_grid", reached, `reached a grid row after ${presses} Tab presses: ${reached}`);

  const rowFrom = (await active())?.index ?? null;
  for (let i = 0; i < 5; i += 1) {
    await page.keyboard.press("ArrowDown");
    await settle();
  }
  const rowTo = (await active())?.index ?? null;
  await record("arrow_down_x5", rowFrom !== null && rowTo === rowFrom + 5, `row index ${rowFrom} to ${rowTo} (expected ${rowFrom === null ? "n/a" : rowFrom + 5})`);

  await page.keyboard.press("Enter");
  await settle();
  const selected = await page
    .locator('[role="tab"][aria-selected="true"]')
    .first()
    .innerText()
    .catch(() => "");
  await record("enter_inspects", selected.trim().toLowerCase() === "inspector", `the selected tab is "${selected.trim()}"`);

  await page.keyboard.press("Escape");
  await settle();
  const stillOpen = (await page.locator('[role="tablist"]').count()) > 0;
  const kept = await active();
  await record("escape_returns", stillOpen && kept !== null, `the dock is still open: ${stillOpen}`);
  return results;
};

export interface C4Run {
  readonly keyboard_path_ok: boolean;
  readonly axe_violations: number;
  readonly notes: Record<string, unknown>;
}

/** Axe scoped into the dock's root (`path` is the host, then each nested root's element), at WCAG 2.1 A and AA. */
const scan = async (page: Page, path: ReadonlyArray<string>): Promise<{ readonly rules: ReadonlyArray<string>; readonly nodes: number }> => {
  const [first, second, ...rest] = path;
  if (first === undefined || second === undefined) throw new Error("c4: a shadow path names a host and a selector inside it");
  const results = await new AxeBuilder({ page })
    .include({ fromShadowDom: [first, second, ...rest] })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  return { rules: results.violations.map((v) => v.id), nodes: results.violations.reduce((n, v) => n + v.nodes.length, 0) };
};

export const runC4 = async (page: Page, bundleName: string, shadowPath: ReadonlyArray<string>): Promise<C4Run> => {
  const errors = await loadCandidate(page, bundleName, "?backlog=5000");
  await page.evaluate(installHelpers);
  await page.locator('[data-focus="pill"]').first().waitFor({ state: "visible", timeout: 30_000 });
  const scans: Array<{ readonly at: string; readonly rules: ReadonlyArray<string>; readonly nodes: number }> = [];
  scans.push({ at: "collapsed pill", ...(await scan(page, shadowPath)) });
  const steps = await runKeyboardPath(page, async (name) => {
    // The open dock on the Log tab, with the grid showing, and the end of the path on the Inspector.
    if (name === "arrow_down_x5") scans.push({ at: "open dock, log tab, grid focused", ...(await scan(page, shadowPath)) });
    if (name === "escape_returns") scans.push({ at: "open dock, inspector tab", ...(await scan(page, shadowPath)) });
  });
  const rows = await page.locator(ROWS).count();
  return {
    keyboard_path_ok: steps.every((step) => step.ok),
    axe_violations: scans.reduce((n, s) => n + s.rules.length, 0),
    notes: {
      steps: steps.map(({ name, ok, detail }) => ({ name, ok, detail })),
      axe: scans,
      rows_after_path: rows,
      page_errors: errors,
    },
  };
};
