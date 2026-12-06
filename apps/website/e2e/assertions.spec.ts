import { readFileSync } from "node:fs";
import type { Locator, Page } from "@playwright/test";
import * as Effect from "effect/Effect";
import { runAssertions } from "../src/playground/engine.js";
import { presetTexts } from "../src/playground/view.js";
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
const first = presets[0];
const second = presets[1];
if (first === undefined || second === undefined) throw new Error("the presets file has fewer than two presets");

/** The row cards in the Assertions list, one-based as the legends are. */
const card = (page: Page, number: number): Locator => page.locator("#rows > li").nth(number - 1);
const subjectOf = (page: Page, number: number): Locator => card(page, number).locator("textarea");
const expectedOf = (page: Page, number: number): Locator => card(page, number).locator("select");

/** Opens the Assertions tab with no rows, whatever the preset seeded. */
const openEmpty = async (page: Page): Promise<void> => {
  await page.goto("/playground/", { waitUntil: "load" });
  await page.locator("#tab-assertions").click();
  while ((await page.locator("#rows > li").count()) > 0) {
    await page.locator("#rows > li button.remove-row").first().click();
  }
};

test("rows run against the policy and each is marked from core's decision, equal to Node", async ({ page }) => {
  await openEmpty(page);
  await page.locator("#add-row").click();
  // Add row copies the Subject field and expects Allow.
  await expect(subjectOf(page, 1)).toHaveValue(await page.locator("#subject").inputValue());
  await expect(expectedOf(page, 1)).toHaveValue("Allow");
  await expectedOf(page, 1).selectOption("Deny");
  await page.locator("#add-row").click();
  const anonymous = presetTexts(second).subject;
  await subjectOf(page, 2).fill(anonymous);
  await expectedOf(page, 2).selectOption("Deny");

  await page.locator("#run").click();

  const texts = presetTexts(first);
  const node = await Effect.runPromise(
    runAssertions({
      policy: texts.policy,
      resource: texts.resource,
      action: texts.action,
      rows: [{ subject: texts.subject }, { subject: anonymous }],
    }),
  );
  if (node._tag !== "Asserted") throw new Error(`expected rows, got ${JSON.stringify(node)}`);
  const wanted = ["Deny", "Deny"] as const;
  for (const [index, row] of node.rows.entries()) {
    if (row._tag !== "RowDecided") throw new Error(`row ${index + 1} was not decided`);
    const result = card(page, index + 1).locator(".row-result");
    await expect(result.locator(".word")).toHaveText(row.verdict === wanted[index] ? "Matches" : "Differs");
    await expect(result.locator(".sentence")).toHaveText(`Expected ${wanted[index]}; got ${row.verdict}.`);
  }
  await expect(card(page, 1).locator(".row-result .sentence")).toHaveText("Expected Deny; got Allow.");
  await expect(card(page, 2).locator(".row-result .word")).toHaveText("Matches");
  await expect(page.locator("#assertions-status")).toHaveText("1 of 2 rows match. 1 differs.");
  await expect(page.locator("#assertions-status")).toHaveAttribute("data-state", "answered");
});
