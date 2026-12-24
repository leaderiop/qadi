import { readFileSync } from "node:fs";
import type { Page } from "@playwright/test";
import * as Effect from "effect/Effect";
import { runSql } from "../src/playground/engine.js";
import { presetTexts } from "../src/playground/view.js";
import { expect, setField, test } from "./fixtures.ts";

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

test("the compiled status names the dialect by the label its select shows, never the engine id", async ({ page }) => {
  await page.goto("/playground/", { waitUntil: "load" });
  await page.locator("#preset").selectOption(authored.id);
  await page.locator("#tab-sql").click();
  for (const dialect of DIALECTS) {
    await page.locator("#dialect").selectOption(dialect);
    const label = (await page.locator(`#dialect option[value="${dialect}"]`).textContent()) ?? "";
    expect(label).not.toBe(dialect);
    await expect(page.locator("#sql-status .sentence")).toHaveText(`Compiled for ${label}. 1 parameter.`);
  }
});

const first = presets[0];
const suspended = presets[3];
if (first === undefined || suspended === undefined) throw new Error("the presets file has fewer than four presets");

/** The colour the page paints a real Deny with, so a state can be shown not to use it. */
const denyColor = (page: Page) =>
  page.evaluate(() => {
    const probe = document.createElement("span");
    probe.style.color = "var(--deny-red)";
    document.body.append(probe);
    const color = getComputedStyle(probe).color;
    probe.remove();
    return color;
  });

const expectNoRed = async (page: Page) => {
  const deny = await denyColor(page);
  const colors = await page.evaluate(() => {
    const mark = document.querySelector("#sql-status svg");
    const word = document.querySelector("#sql-status .word");
    const style = mark === null ? undefined : getComputedStyle(mark);
    return { stroke: style?.stroke, fill: style?.fill, word: word === null ? undefined : getComputedStyle(word).color };
  });
  expect(colors.word).not.toBe(deny);
  expect(colors.stroke).not.toBe(deny);
  expect(colors.fill).not.toBe(deny);
};

/** The fragment and parameters panels, which a refusal must hide. */
const expectNoFragment = async (page: Page) => {
  await expect(page.locator("#sql-fragment")).toBeHidden();
  await expect(page.locator("#sql-parameters")).toBeHidden();
};

test.describe("the SQL tab's states", () => {
  test("a policy that cannot compile is Not compilable with core's tag and message, no fragment and no red", async ({
    page,
  }) => {
    await page.goto("/playground/", { waitUntil: "load" });
    await page.locator("#tab-sql").click();
    const status = page.locator("#sql-status");
    await expect(status).toHaveAttribute("data-state", "not-compilable");
    await expect(status.locator(".word")).toHaveText("Not compilable");
    await expect(status.locator(".sentence")).toHaveText(
      "This policy cannot be compiled to SQL: PolicyNotTranslatable. Qadi refuses rather than approximates, because a wrong filter would return rows the policy denies. Edit the policy and run again.",
    );
    await expect(status.locator(".mono")).toHaveText(
      "the policy restricts visible fields, and a predicate selects rows rather than columns",
    );
    await expectNoFragment(page);
    await expectNoRed(page);
  });

  test("an always-false policy shows FALSE, says so in words beside it, and has no parameters", async ({ page }) => {
    await page.goto("/playground/", { waitUntil: "load" });
    await page.locator("#preset").selectOption(suspended.id);
    await page.locator("#tab-sql").click();
    const expected = await compileInNode(suspended, "postgres");
    if (expected._tag !== "Compiled") throw new Error("the suspended-editor preset does not compile");
    await expect(page.locator("#sql-text")).toHaveText(expected.text);
    expect(expected.text).toBe("FALSE");
    await expect(page.locator("#sql-constant")).toHaveText(
      "This policy compiles to a condition that is always false: no row passes for this subject.",
    );
    await expect(page.locator("#sql-params-note")).toHaveText("No parameters.");
    await expect(page.locator("#sql-params")).toBeHidden();
    await expect(page.locator("#sql-status")).toHaveAttribute("data-state", "answered");
    await expect(page.locator("#sql-status .sentence")).toHaveText("Compiled for PostgreSQL. No parameters.");
  });

  test("an always-true policy shows TRUE and says so in words", async ({ page }) => {
    await page.goto("/playground/", { waitUntil: "load" });
    await setField(page, "policy", '{"_tag":"HasRole","role":"editor"}');
    await page.locator("#tab-sql").click();
    await expect(page.locator("#sql-text")).toHaveText("TRUE");
    await expect(page.locator("#sql-constant")).toHaveText(
      "This policy compiles to a condition that is always true: every row passes for this subject.",
    );
    await expect(page.locator("#sql-params-note")).toHaveText("No parameters.");
  });

  test("an empty policy is Refused as on the Result tab, marks the Policy field, and shows no fragment", async ({
    page,
  }) => {
    await page.goto("/playground/", { waitUntil: "load" });
    await setField(page, "policy", "");
    await page.locator("#tab-sql").click();
    const status = page.locator("#sql-status");
    await expect(status).toHaveAttribute("data-state", "refused");
    await expect(status.locator(".word")).toHaveText("Refused");
    await expect(status.locator(".sentence")).toHaveText("Policy is not valid JSON. Nothing was evaluated.");
    await expect(status.locator(".mono")).not.toBeEmpty();
    await expect(page.locator("#policy")).toHaveAttribute("aria-invalid", "true");
    await expect(page.locator("#policy-error")).toBeVisible();
    await expectNoFragment(page);
    await expectNoRed(page);
  });

  test("three parameters are listed in order as values, and none is written into the text", async ({ page }) => {
    await page.goto("/playground/", { waitUntil: "load" });
    const policy = JSON.stringify({
      _tag: "HasResourceAttribute",
      attribute: "status",
      matcher: { _tag: "In", values: ["alpha-1", "beta-2", "gamma-3"] },
    });
    await setField(page, "policy", policy);
    await page.locator("#tab-sql").click();
    await expect(page.locator("#sql-text")).toHaveText('"status" IN ($1, $2, $3)');
    const rows = page.locator("#sql-params li");
    await expect(rows).toHaveCount(3);
    await expect(rows.locator(".index")).toHaveText(["1", "2", "3"]);
    await expect(rows.locator("code")).toHaveText(['"alpha-1"', '"beta-2"', '"gamma-3"']);
    await expect(page.locator("#sql-params-note")).toHaveText("Numbered in the text as $1, $2, and so on.");
    await expect(page.locator("#sql-status .sentence")).toHaveText("Compiled for PostgreSQL. 3 parameters.");
    expect(await page.locator("#sql-text").textContent()).not.toMatch(/alpha|beta|gamma/);
    // MySQL marks them ?, in this order, with the same three rows.
    await page.locator("#dialect").selectOption("mysql");
    await expect(page.locator("#sql-text")).toHaveText("`status` IN (?, ?, ?)");
    await expect(page.locator("#sql-params-note")).toHaveText("Marked ? in the text, in this order.");
    await expect(page.locator("#sql-status .sentence")).toHaveText("Compiled for MySQL. 3 parameters.");
    await expect(rows).toHaveCount(3);
  });

  test("a 1,000-value In policy keeps the parameters in a capped, focusable region and the page height bounded", async ({
    page,
  }) => {
    const inPolicy = (values: ReadonlyArray<string>) =>
      JSON.stringify({
        _tag: "HasResourceAttribute",
        attribute: "status",
        matcher: { _tag: "In", values },
      });
    const pageHeight = () => page.evaluate(() => document.documentElement.scrollHeight);
    await page.goto("/playground/", { waitUntil: "load" });
    await setField(page, "policy", inPolicy(["alpha-1", "beta-2", "gamma-3"]));
    await page.locator("#tab-sql").click();
    await expect(page.locator("#sql-params li")).toHaveCount(3);
    const small = await pageHeight();

    const values = Array.from({ length: 1_000 }, (_, index) => `value-${String(index).padStart(4, "0")}`);
    await setField(page, "policy", inPolicy(values));
    await page.locator("#run").click();
    await expect(page.locator("#sql-params li")).toHaveCount(1_000);
    const list = page.locator("#sql-params");
    await expect(list).toHaveAttribute("tabindex", "0");
    await expect(list).toHaveAttribute("role", "region");
    await expect(list).toHaveAttribute("aria-label", "Parameters");
    const box = await list.evaluate((element) => ({
      height: element.getBoundingClientRect().height,
      scrollHeight: element.scrollHeight,
      clientHeight: element.clientHeight,
      maxHeight: getComputedStyle(element).maxHeight,
      overflowY: getComputedStyle(element).overflowY,
    }));
    expect(box.maxHeight).toBe("480px");
    expect(box.height).toBeLessThanOrEqual(480);
    expect(["auto", "scroll"]).toContain(box.overflowY);
    expect(box.scrollHeight).toBeGreaterThan(box.clientHeight);
    // Three values to a thousand adds at most the region's own 480px, not 1,000 rows (about 20,000px) to the page.
    expect((await pageHeight()) - small).toBeLessThanOrEqual(480);
    await list.focus();
    await expect(list).toBeFocused();
  });

  test("the hint names the Resource field as unused", async ({ page }) => {
    await page.goto("/playground/", { waitUntil: "load" });
    await page.locator("#tab-sql").click();
    await expect(page.locator("#panel-sql .hint")).toHaveText(
      "Uses the policy, the subject and the action. The Resource field is not used: a predicate answers for rows that are not loaded yet.",
    );
  });

  test("choosing a preset with SQL shown compiles that preset, in the dialect chosen", async ({ page }) => {
    await page.goto("/playground/", { waitUntil: "load" });
    await page.locator("#tab-sql").click();
    await expect(page.locator("#sql-status")).toHaveAttribute("data-state", "not-compilable");
    await page.locator("#dialect").selectOption("sqlite");
    await page.locator("#preset").selectOption(authored.id);
    const expected = await compileInNode(authored, "sqlite");
    if (expected._tag !== "Compiled") throw new Error("the author preset does not compile");
    await expect(page.locator("#sql-text")).toHaveText(expected.text);
    // The authored preset binds one value: the singular, in the dialect chosen.
    expect(expected.params).toHaveLength(1);
    await expect(page.locator("#sql-status .sentence")).toHaveText("Compiled for SQLite. 1 parameter.");
    await expect(page.locator("#sql-fragment")).toBeVisible();
    expect(first.id).not.toBe(authored.id);
  });

  test("the dialect select and the tabs stay enabled while a request runs", async ({ page }) => {
    await page.route("**/_astro/worker-*.js", (route) =>
      route.fulfill({ contentType: "text/javascript", body: 'postMessage({ type: "ready" });' }),
    );
    await page.goto("/playground/", { waitUntil: "load" });
    await page.locator("#tab-sql").click();
    await expect(page.locator("#sql-status")).toHaveAttribute("data-state", "running");
    await expect(page.locator("#dialect")).toBeEnabled();
    for (const name of ["result", "assertions", "diff", "who", "sql"]) {
      await expect(page.locator(`#tab-${name}`)).toBeEnabled();
    }
  });
});
