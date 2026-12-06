/**
 * C5: the same scenario against the development and the production build of the Effect UI `mountEffect` entry.
 *
 * Order: `dev-marker.mjs` first, on the bundles about to be diffed (it writes `dev_build_has_dev_marker` and
 * `prod_build_has_dev_marker`, and exits 1 when they do not differ as C5 needs; the values are written either
 * way, so a failed proof reads as a MISS through the verdict, and the exit is not an error here). Then, per
 * build: load a 5,000-record backlog, switch the dock to a stream the page answers with 403 (a source that ends
 * `Refused { status: 403 }`), run the C4 keyboard path, and capture the root after each step (`inpage.ts`'s
 * `capture`: element counts, roles and names, texts, focus, the two live regions' texts, and the serialised
 * markup) together with the console lines of that step.
 *
 * A difference in roles, names, focus, texts, live regions or element counts is behaviour-changing. A difference
 * only in the serialised markup (a dev-only attribute) or in the console lines is listed and is not.
 */
import { execFileSync } from "node:child_process";
import type { Page } from "@playwright/test";
import type { Captured } from "./inpage.ts";
import { installHelpers } from "./inpage.ts";
import { runKeyboardPath } from "./c4.ts";
import { loadCandidate, ORIGIN } from "./load.ts";

export interface Observed {
  readonly step: string;
  readonly captured: Captured;
  readonly console: ReadonlyArray<string>;
}

export interface Diff {
  readonly step: string;
  readonly field: string;
  readonly development: unknown;
  readonly production: unknown;
  readonly behaviour_changing: boolean;
  readonly explanation: string;
}

const BEHAVIOUR_FIELDS = ["counts", "roles", "texts", "focus", "live"] as const;

/** Runs the scenario against one built bundle and returns what each step showed. */
const scenario = async (page: Page, bundleName: string): Promise<ReadonlyArray<Observed>> => {
  const lines: Array<string> = [];
  page.on("console", (message) => lines.push(`${message.type()}: ${message.text()}`));
  page.on("pageerror", (error) => lines.push(`pageerror: ${error.message}`));
  await loadCandidate(page, bundleName, "?backlog=5000");
  await page.route(`${ORIGIN}refused`, (route) => route.fulfill({ status: 403, contentType: "text/plain", body: "refused" }));
  await page.evaluate(installHelpers);
  await page.locator('[data-focus="pill"]').first().waitFor({ state: "visible", timeout: 30_000 });
  const observed: Array<Observed> = [];
  const observe = async (step: string): Promise<void> => {
    await page.waitForTimeout(300);
    const captured = await page.evaluate(() => window.__h.capture());
    observed.push({ step, captured, console: lines.splice(0) });
  };
  await observe("loaded");
  await page.evaluate((url) => window.__spike.switchToStream(url), `${ORIGIN}refused`);
  await page.waitForTimeout(1000);
  await observe("switched_to_refused_stream");
  await runKeyboardPath(page, observe);
  return observed;
};

const same = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);

export const diffBuilds = (development: ReadonlyArray<Observed>, production: ReadonlyArray<Observed>): ReadonlyArray<Diff> => {
  const diffs: Array<Diff> = [];
  const steps = Math.max(development.length, production.length);
  for (let i = 0; i < steps; i += 1) {
    const dev = development[i];
    const prod = production[i];
    if (dev === undefined || prod === undefined) {
      diffs.push({
        step: (dev ?? prod)?.step ?? `step ${i}`,
        field: "steps",
        development: dev?.step ?? null,
        production: prod?.step ?? null,
        behaviour_changing: true,
        explanation: "one build ran a step the other did not",
      });
      continue;
    }
    for (const field of BEHAVIOUR_FIELDS) {
      if (!same(dev.captured[field], prod.captured[field]))
        diffs.push({
          step: dev.step,
          field,
          development: dev.captured[field],
          production: prod.captured[field],
          behaviour_changing: true,
          explanation: `the ${field} of the root differ after this step`,
        });
    }
    if (!same(dev.captured.html, prod.captured.html))
      diffs.push({
        step: dev.step,
        field: "html",
        development: dev.captured.html,
        production: prod.captured.html,
        behaviour_changing: false,
        explanation: "the serialised markup differs while roles, names, focus, texts and element counts are equal: an attribute only",
      });
    if (!same(dev.console, prod.console))
      diffs.push({
        step: dev.step,
        field: "console",
        development: dev.console,
        production: prod.console,
        behaviour_changing: false,
        explanation: "console lines differ; the console is not part of the page's behaviour",
      });
  }
  return diffs;
};

/** The marker proof, run on the bundles in `dist` that the scenario is about to load. */
export const runMarkerProof = (script: string): number => {
  try {
    execFileSync("node", [script], { stdio: "inherit" });
    return 0;
  } catch (error) {
    // A non-zero exit is a recorded result (the values are written first), never a crash of the run.
    return typeof error === "object" && error !== null && "status" in error && typeof error.status === "number" ? error.status : 1;
  }
};

/** What a step showed, short enough to read: the proof the scenario ran and that a diff of it is not a diff of nothing. */
const summary = (observed: ReadonlyArray<Observed>): ReadonlyArray<unknown> =>
  observed.map(({ step, captured, console: lines }) => ({
    step,
    elements: Object.values(captured.counts).reduce((n, count) => n + count, 0),
    text: captured.texts.slice(0, 140),
    live: captured.live,
    focus: captured.focus === null ? null : `${captured.focus.tag}${captured.focus.role === null ? "" : `[${captured.focus.role}]`} ${captured.focus.text}`,
    console_lines: lines.length,
  }));

export const runC5 = async (
  development: Page,
  production: Page,
): Promise<{ readonly diffs: ReadonlyArray<Diff>; readonly steps: number; readonly trace: ReadonlyArray<unknown> }> => {
  const dev = await scenario(development, "effect-ui-mount-development");
  const prod = await scenario(production, "effect-ui-mount-production");
  return { diffs: diffBuilds(dev, prod), steps: Math.max(dev.length, prod.length), trace: summary(prod) };
};
