import { readFileSync } from "node:fs";
import * as Effect from "effect/Effect";
import { runSql } from "../src/playground/engine.js";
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
const DIALECTS = ["postgres", "mysql", "sqlite"] as const;

/** The preset whose policy compiles to a parameterised filter (`"authorId" = $1`). */
const authored = presets[4];
if (authored === undefined) throw new Error("the presets file has fewer than five presets");

const compileInNode = (preset: Preset, dialect: (typeof DIALECTS)[number]) => {
  const texts = presetTexts(preset);
  return Effect.runPromise(
    runSql({ policy: texts.policy, subject: texts.subject, action: texts.action, dialect }),
  );
};

test("the SQL tab shows core's fragment and parameters for the chosen preset, equal to Node in every dialect", async ({
  page,
}) => {
  await page.goto("/playground/", { waitUntil: "load" });
  await page.locator("#preset").selectOption(authored.id);
  await expect(page.locator("#verdict")).toHaveAttribute("data-state", /allow|deny/);
  await page.locator("#tab-sql").click();

  for (const dialect of DIALECTS) {
    const expected = await compileInNode(authored, dialect);
    if (expected._tag !== "Compiled") throw new Error(`preset ${authored.id} does not compile for ${dialect}`);
    await page.locator("#dialect").selectOption(dialect);
    await expect(page.locator("#sql-text")).toHaveText(expected.text);
    // Byte for byte: textContent carries no reformatting, no WHERE and no value.
    expect(await page.locator("#sql-text").evaluate((element) => element.textContent)).toBe(expected.text);
    await expect(page.locator("#sql-params li")).toHaveCount(expected.params.length);
    await expect(page.locator("#sql-params li").first().locator(".index")).toHaveText("1");
    await expect(page.locator("#sql-params li").first().locator("code")).toHaveText(JSON.stringify(expected.params[0]));
  }
  await expect(page.locator("#sql-params li code").first()).toHaveText('"u3"');
});
