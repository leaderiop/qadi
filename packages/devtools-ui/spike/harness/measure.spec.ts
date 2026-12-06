/**
 * The Playwright harness: loads a built candidate into Chromium on an `http` origin (so the
 * island's storage works), opens the dock by its toggle key and reads what the page shows.
 *
 * This file holds the tracer test, "row elements", once per candidate: a smoke count of the row elements the
 * production mount of each candidate renders over a 5,000-record backlog, with no rate and no 10 s run. It
 * is not criterion C1's `row_elements_max`, which only the C1 run writes, under `rate_50` and
 * `rate_500`; the count goes to `notes.tracer_row_elements` so it can never be judged in its place.
 */
import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { mergePartial } from "./partial.mjs";

const ORIGIN = "http://spike.test/";
const pageHtml = readFileSync(new URL("./page.html", import.meta.url), "utf8");

/** A built bundle, by name: `<candidate>-<route>-<mode>`. */
const bundle = (name: string): string => readFileSync(new URL(`../dist/${name}.js`, import.meta.url), "utf8");

/** The data rows the grid renders: a header row carries no `data-index`. */
export const ROWS = '[role="row"][data-index]';

/** Loads `name` into a fresh page and returns once the page has run it. Errors the page throws fail the test. */
export const loadCandidate = async (page: Page, name: string, query = ""): Promise<ReadonlyArray<string>> => {
  const errors: Array<string> = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.route(`${ORIGIN}**`, (route) => route.fulfill({ contentType: "text/html", body: pageHtml }));
  await page.goto(`${ORIGIN}${query}`);
  await page.addScriptTag({ type: "module", content: bundle(name) });
  return errors;
};

/** The candidates whose production mount the smoke test loads, by the name `partial-<candidate>.json` and the bundle carry. */
const SMOKE = [
  { candidate: "effect-ui", bundleName: "effect-ui-mount-production", label: "Effect UI" },
  { candidate: "react", bundleName: "react-mount-production", label: "React" },
] as const;

for (const { candidate, bundleName, label } of SMOKE) {
  test(`row elements: the production ${label} mount renders a bounded set of rows over a 5,000-record backlog`, async ({ page }) => {
    const errors = await loadCandidate(page, bundleName, "?backlog=5000");
    await page.keyboard.press("Alt+Shift+KeyQ");
    const rows = page.locator(ROWS);
    await expect(rows.first()).toBeVisible({ timeout: 30_000 });
    // The grid has scrolled to the tail by now; give the grid a few frames to settle.
    await page.waitForTimeout(500);
    const count = await rows.count();
    mergePartial(candidate, "notes", { tracer_row_elements: count, tracer_page_errors: [...errors] });
    expect(errors).toEqual([]);
    expect(count).toBeGreaterThan(0);
  });
}
