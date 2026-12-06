/** Loading a built candidate into Chromium on an `http` origin (so the island's storage works), shared by every measurement. */
import { readFileSync } from "node:fs";
import type { Page } from "@playwright/test";

export const ORIGIN = "http://spike.test/";
const pageHtml = readFileSync(new URL("./page.html", import.meta.url), "utf8");

/** A built bundle, by name: `<candidate>-<route>-<mode>`. */
const bundle = (name: string): string => readFileSync(new URL(`../dist/${name}.js`, import.meta.url), "utf8");

/** The data rows the grid renders: a header row carries no `data-index`. */
export const ROWS = '[role="row"][data-index]';

/** Loads `name` into a fresh page and returns once the page has run it. Errors the page throws are collected, not thrown. */
export const loadCandidate = async (page: Page, name: string, query = ""): Promise<Array<string>> => {
  const errors: Array<string> = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.route(`${ORIGIN}**`, (route) => route.fulfill({ contentType: "text/html", body: pageHtml }));
  await page.goto(`${ORIGIN}${query}`);
  await page.addScriptTag({ type: "module", content: bundle(name) });
  return errors;
};

/** Opens the dock by its toggle key and waits for the log's first row. */
export const openDock = async (page: Page): Promise<void> => {
  await page.keyboard.press("Alt+Shift+KeyQ");
  await page.locator(ROWS).first().waitFor({ state: "visible", timeout: 30_000 });
  // The grid has scrolled to the tail by now; give it a few frames to settle.
  await page.waitForTimeout(500);
};

/** The nearest-rank 95th percentile, or `undefined` for no samples (an absent measure is a MISS, never a made-up number). */
export const p95 = (xs: ReadonlyArray<number>): number | undefined => {
  if (xs.length === 0) return undefined;
  const sorted = [...xs].sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.ceil(0.95 * sorted.length) - 1)];
};
