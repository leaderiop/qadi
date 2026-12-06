/**
 * The Playwright harness: loads a built candidate into Chromium on an `http` origin (so the
 * island's storage works), opens the dock by its toggle key and reads what the page shows.
 *
 * This file holds the tracer test, "row elements", once per candidate: a smoke count of the row elements the
 * production mount of each candidate renders over a 5,000-record backlog, with no rate and no 10 s run. It
 * is not criterion C1's `row_elements_max`, which only the C1 run writes, under `rate_50` and
 * `rate_500`; the count goes to `notes.tracer_row_elements` so it can never be judged in its place.
 */
import { fileURLToPath } from "node:url";
import { expect, test } from "@playwright/test";
import { mergePartial } from "./partial.mjs";
import { runC1 } from "./c1.ts";
import { runC4 } from "./c4.ts";
import { runC5, runMarkerProof } from "./c5.ts";
import { loadCandidate, ROWS } from "./load.ts";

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

// ---- C1, C4 and C5 -----------------------------------------------------------------------------------------------

/** The candidates C1 measures, on their `mount` route, in production mode (the shipped build). */
const CANDIDATES = [
  { candidate: "effect-ui", bundleName: "effect-ui-mount-production", label: "Effect UI" },
  { candidate: "react", bundleName: "react-mount-production", label: "React" },
] as const;

for (const { candidate, bundleName, label } of CANDIDATES) {
  for (const rate of [50, 500]) {
    test(`C1 ${label}: ${rate} records/s over a 5,000-record backlog, unthrottled`, async ({ page }) => {
      const { measures, raw } = await runC1(page, bundleName, rate, false);
      mergePartial(candidate, `rate_${rate}`, { ...measures });
      mergePartial(candidate, "notes", { [`c1_raw_rate_${rate}`]: raw });
    });
  }

  test(`C1 ${label}: the 4x CPU throttle run, recorded and not judged`, async ({ page }) => {
    const runs: Record<string, unknown> = {};
    for (const rate of [50, 500]) {
      const { measures, raw } = await runC1(page, bundleName, rate, true);
      runs[`rate_${rate}`] = { ...measures, raw };
      // A fresh page per run: the throttle and the sampler belong to one load.
      page = await page.context().newPage();
    }
    // Effect UI's record is a `criteria.json` record; React has no scope for it, so it goes under `notes`.
    if (candidate === "effect-ui") mergePartial(candidate, "cpu_4x", { cpu_throttle_4x: runs });
    else mergePartial(candidate, "notes", { cpu_throttle_4x: runs });
  });
}

const EFFECT_UI_ROUTES = [
  { scope: "mountEffect_in_shadow_root", bundleName: "effect-ui-mount-production", path: ["#app > div", ".qd-root"] },
  { scope: "defineElement_shadow", bundleName: "effect-ui-element-production", path: ["#app > div", "qadi-dock", ".qd-root"] },
] as const;

for (const { scope, bundleName, path } of EFFECT_UI_ROUTES) {
  test(`C4 Effect UI: ${scope}`, async ({ page }) => {
    const { keyboard_path_ok, axe_violations, notes } = await runC4(page, bundleName, path);
    mergePartial("effect-ui", scope, { keyboard_path_ok, axe_violations });
    mergePartial("effect-ui", "notes", { [`c4_${scope}`]: notes });
  });
}

test("C4 React: its one mount route", async ({ page }) => {
  const { keyboard_path_ok, axe_violations, notes } = await runC4(page, "react-mount-production", ["#app > div", ".qd-root"]);
  // React has no `criteria.json` scope (every criterion is judged on Effect UI): its route is a note.
  mergePartial("react", "notes", { c4_route: { keyboard_path_ok, axe_violations, ...notes } });
});

/** The text around the first character two strings differ at, so a markup diff is readable. */
const excerpt = (a: string, b: string): { readonly development: string; readonly production: string } => {
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i += 1;
  const from = Math.max(0, i - 80);
  return { development: a.slice(from, i + 120), production: b.slice(from, i + 120) };
};

test("C5 Effect UI: the development build against the production build on one scenario", async ({ browser }) => {
  // The proof first, on the bundles `spike:build` just wrote; a failed proof is written as its value.
  const exit = runMarkerProof(fileURLToPath(new URL("./dev-marker.mjs", import.meta.url)));
  const development = await browser.newPage();
  const production = await browser.newPage();
  const { diffs, steps, trace } = await runC5(development, production);
  const behaviour = diffs.filter((diff) => diff.behaviour_changing);
  mergePartial("effect-ui", "dev_vs_prod", { behaviour_changing_diffs: behaviour.length });
  mergePartial("effect-ui", "notes", {
    c5_steps: steps,
    c5_production_trace: trace,
    c5_dev_marker_exit: exit,
    c5_diffs: diffs.map((diff) =>
      diff.field === "html" && typeof diff.development === "string" && typeof diff.production === "string"
        ? { ...diff, ...excerpt(diff.development, diff.production) }
        : diff,
    ),
  });
});
