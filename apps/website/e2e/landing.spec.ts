import { readFileSync } from "node:fs";
import * as Effect from "effect/Effect";
import { runSql } from "../src/playground/engine.js";
import { presetTexts } from "../src/playground/view.js";
import { surfacePresetId } from "../src/data/landing-content.js";
import { expect, test } from "./fixtures.ts";

interface Preset {
  readonly id: string;
  readonly policy: unknown;
  readonly subject: unknown;
  readonly resource: unknown;
  readonly action: string;
}

const presets: ReadonlyArray<Preset> = JSON.parse(
  readFileSync(new URL("../src/data/playground-presets.json", import.meta.url), "utf8"),
);
const surfacePreset = presets.find((preset) => preset.id === surfacePresetId);
if (surfacePreset === undefined) throw new Error(`no preset ${surfacePresetId}`);

/** The engine's own answer for the panel's preset, computed in Node. */
const engineAnswer = async () => {
  const texts = presetTexts(surfacePreset);
  const outcome = await Effect.runPromise(
    runSql({ policy: texts.policy, subject: texts.subject, action: texts.action, dialect: "postgres" }),
  );
  if (outcome._tag !== "Compiled") throw new Error(`the preset did not compile: ${outcome._tag}`);
  return outcome;
};

test("LAND-06: section 02 holds the policy and three labelled, focusable code columns", async ({ page }) => {
  await page.goto("/", { waitUntil: "load" });
  const panel = page.locator("#surfaces");
  await expect(panel.getByRole("heading", { level: 2 })).toHaveText("Write the rule once");
  await expect(panel).toContainText(`policy · ${surfacePresetId}`);
  for (const label of ["route · @qadi/http", "component · @qadi/react", "query · @qadi/core, @qadi/predicate-sql"]) {
    await expect(panel).toContainText(label);
  }
  for (const name of ["Policy", "Route guard code", "Component code", "Query code"]) {
    const region = panel.getByRole("region", { name });
    await expect(region).toHaveAttribute("tabindex", "0");
  }
  await expect(panel.getByRole("region", { name: "Policy" })).toContainText("editOwnDraft");
  await expect(panel.getByRole("region", { name: "Route guard code" })).toContainText("addGuardedRoute(");
  await expect(panel.getByRole("region", { name: "Component code" })).toContainText("<Can");
  await expect(panel.getByRole("region", { name: "Query code" })).toContainText("compileSql(");
});

test("LAND-06: the fragment and its parameters on the page are the engine's answer for the preset", async ({ page }) => {
  const answer = await engineAnswer();
  await page.goto("/", { waitUntil: "load" });
  await expect(page.locator("#surface-sql-text")).toHaveText(answer.text);
  const params = await page.locator("#surface-sql-params li").allTextContents();
  expect(params).toStrictEqual(answer.params.map((value) => JSON.stringify(value)));
  // The values travel beside the text and are never written into it.
  for (const value of answer.params) expect(answer.text).not.toContain(String(value));
});

test("LAND-06: the panel's link opens the playground on the same preset", async ({ page }) => {
  await page.goto("/", { waitUntil: "load" });
  await page.locator("#surfaces").getByRole("link", { name: "Open this policy in the playground" }).click();
  await expect(page).toHaveURL(new RegExp(`/playground/#preset=${surfacePresetId}$`));
  await expect(page.locator("#preset")).toHaveValue(surfacePresetId);
});

test("LAND-06: at 320 px nothing of section 02 is wider than the window and a code block scrolls inside itself", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto("/", { waitUntil: "load" });
  const widths = await page.locator("#surfaces").evaluate((section) => {
    const outside = [...section.querySelectorAll("*")].filter((el) => el.closest(".code-region") === null);
    return {
      overflowing: outside.filter((el) => el.getBoundingClientRect().right > window.innerWidth).map((el) => el.tagName),
      regions: [...section.querySelectorAll(".code-region")].map((el) => ({
        client: el.clientWidth,
        scroll: el.scrollWidth,
      })),
    };
  });
  expect(widths.overflowing).toStrictEqual([]);
  for (const region of widths.regions) expect(region.client).toBeLessThanOrEqual(320);
  expect(widths.regions.some((region) => region.scroll > region.client)).toBe(true);
});
