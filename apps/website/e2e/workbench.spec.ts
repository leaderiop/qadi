import { readFileSync } from "node:fs";
import type { Page } from "@playwright/test";
import * as Effect from "effect/Effect";
import { makeDiffSession, runAssertions, runSql, runWhoCan, type SqlDialect } from "../src/playground/engine.js";
import { assertionsView, diffView, presetTexts, sqlView, whoView } from "../src/playground/view.js";
import { expect, test } from "./fixtures.ts";

/**
 * Every tab, for every preset, says what the same call says in Node. The expected text is built with the page's own
 * view functions (`view.js` imports nothing) over the Node engine's outcome, so a difference is either the worker's
 * answer or the page's rendering, and the failure names the tab and the preset.
 */
interface Preset {
  readonly id: string;
  readonly policy: unknown;
  readonly subject: unknown;
  readonly resource: unknown;
  readonly action: string;
  readonly assertions: ReadonlyArray<{ readonly subject: unknown; readonly expect: "Allow" | "Deny" }>;
  readonly subjects: ReadonlyArray<unknown>;
  readonly expect: "Allow" | "Deny";
}

const presets: ReadonlyArray<Preset> = JSON.parse(
  readFileSync(new URL("../src/data/playground-presets.json", import.meta.url), "utf8"),
);
const first = presets[0];
if (first === undefined) throw new Error("the presets file is empty");

const DIALECTS: ReadonlyArray<SqlDialect> = [
  "postgres",
  "mysql",
  "sqlite",
];

const pretty = (value: unknown): string => JSON.stringify(value, null, 2);

/** Opens the page with `preset` chosen and its Result run answered, so the fields hold the preset's four texts. */
const openPreset = async (page: Page, preset: Preset): Promise<void> => {
  await page.goto("/playground/", { waitUntil: "load" });
  if (preset.id !== first.id) await page.locator("#preset").selectOption(preset.id);
  else await page.locator("#run").click();
  await expect(page.locator("#verdict")).toHaveAttribute("data-state", preset.expect.toLowerCase());
};

/** What a status block shows: its state, count or sentence and its mono line. */
const statusOf = (page: Page, id: string) =>
  page.locator(`#${id}`).evaluate((element) => ({
    state: element.getAttribute("data-state") ?? "",
    word: element.querySelector(".word")?.textContent ?? undefined,
    sentence: element.querySelector(".sentence")?.textContent ?? "",
    mono: element.querySelector(".mono")?.textContent ?? undefined,
  }));

test("Assertions: every preset's rows and count line equal assertionsView over runAssertions", async ({ page }) => {
  for (const preset of presets) {
    await openPreset(page, preset);
    await page.locator("#tab-assertions").click();

    const texts = presetTexts(preset);
    const outcome = await Effect.runPromise(
      runAssertions({
        policy: texts.policy,
        resource: texts.resource,
        action: texts.action,
        rows: preset.assertions.map((row) => ({ subject: pretty(row.subject) })),
      }),
    );
    const view = assertionsView(
      preset.assertions.map((row) => row.expect),
      outcome,
    );
    expect(view.rows.length, `Node gave no rows for ${preset.id}`).toBe(preset.assertions.length);
    const expected = {
      state: view.status.state,
      sentence: view.status.sentence,
      rows: view.rows.map((row) => ({ word: row.word, sentence: row.sentence, mono: row.mono })),
    };
    const read = async () => ({
      state: (await statusOf(page, "assertions-status")).state,
      sentence: (await statusOf(page, "assertions-status")).sentence,
      rows: await page.locator("#rows > li .row-result").evaluateAll((results) =>
        results.map((result) => ({
          word: result.querySelector(".word")?.textContent ?? "",
          sentence: result.querySelector(".sentence")?.textContent ?? "",
          mono: result.querySelector(".mono")?.textContent ?? undefined,
        })),
      ),
    });
    await expect.poll(read, { message: `Assertions, preset ${preset.id}` }).toEqual(expected);
  }
});

test("Who can: every preset's count line and rows equal whoView over runWhoCan", async ({ page }) => {
  for (const preset of presets) {
    await openPreset(page, preset);
    await page.locator("#tab-who").click();

    const texts = presetTexts(preset);
    const outcome = await Effect.runPromise(
      runWhoCan({ policy: texts.policy, resource: texts.resource, action: texts.action, subjects: pretty(preset.subjects) }),
    );
    const view = whoView(outcome, texts.action);
    expect(view.rows.length, `Node gave no rows for ${preset.id}`).toBe(preset.subjects.length);
    const expected = {
      sentence: view.status.sentence,
      rows: view.rows.map((row) => ({ id: row.id, word: row.word, where: row.where, mono: row.mono })),
    };
    const read = async () => ({
      sentence: (await statusOf(page, "who-status")).sentence,
      rows: await page.locator("#who-list > li").evaluateAll((items) =>
        items.map((item) => ({
          id: item.querySelector(".who-id")?.textContent ?? "",
          word: item.querySelector(".who-word")?.textContent ?? "",
          where: item.querySelector(".who-where")?.textContent ?? "",
          mono: item.querySelector(".mono")?.textContent ?? undefined,
        })),
      ),
    });
    await expect.poll(read, { message: `Who can, preset ${preset.id}` }).toEqual(expected);
  }
});

test("SQL: every preset compiles to what runSql gives, in each of the three dialects", async ({ page }) => {
  const seen = { compiled: 0, withParams: 0, notCompilable: 0 };
  for (const preset of presets) {
    await openPreset(page, preset);
    await page.locator("#tab-sql").click();

    const texts = presetTexts(preset);
    for (const dialect of DIALECTS) {
      await page.locator("#dialect").selectOption(dialect);
      const outcome = await Effect.runPromise(
        runSql({ policy: texts.policy, subject: texts.subject, action: texts.action, dialect }),
      );
      const view = sqlView(outcome, dialect);
      const message = `SQL, preset ${preset.id}, ${dialect}`;
      if (view.fragment === undefined) {
        seen.notCompilable += 1;
        // Not compilable (or refused): the status says why, and neither panel is shown.
        await expect.poll(() => statusOf(page, "sql-status"), { message }).toEqual({
          state: view.status.state,
          word: view.status.word,
          sentence: view.status.sentence,
          mono: view.status.mono,
        });
        await expect(page.locator("#sql-fragment"), message).toBeHidden();
        await expect(page.locator("#sql-parameters"), message).toBeHidden();
        continue;
      }
      const { fragment } = view;
      seen.compiled += 1;
      if (fragment.params.length > 0) seen.withParams += 1;
      const read = async () => ({
        text: (await page.locator("#sql-text").textContent()) ?? "",
        constant: (await page.locator("#sql-constant").isVisible())
          ? ((await page.locator("#sql-constant").textContent()) ?? "")
          : undefined,
        note: (await page.locator("#sql-params-note").textContent()) ?? "",
        params: await page.locator("#sql-params li").evaluateAll((items) =>
          items.map((item) => ({
            index: Number(item.querySelector(".index")?.textContent ?? "0"),
            value: item.querySelector("code")?.textContent ?? "",
          })),
        ),
      });
      await expect.poll(read, { message }).toEqual({
        text: fragment.text,
        constant: fragment.constant,
        note: fragment.note,
        params: [...fragment.params],
      });
      await expect
        .poll(() => statusOf(page, "sql-status"), { message })
        .toEqual({ state: view.status.state, word: undefined, sentence: view.status.sentence, mono: undefined });
    }
  }
  // The loop is not vacuous: the presets hold compiled fragments, parameterised ones and ones that cannot compile.
  expect(seen.compiled).toBeGreaterThan(0);
  expect(seen.withParams).toBeGreaterThan(0);
  expect(seen.notCompilable).toBeGreaterThan(0);
});

test("Diff: every preset compared with a preset-1 baseline equals diffView over a Node diff session", async ({
  page,
}) => {
  const session = makeDiffSession();
  await Effect.runPromise(session.pin(presetTexts(first)));

  // Run preset 1 and pin it in the page, then compare every preset with it.
  await openPreset(page, first);
  await page.locator("#tab-diff").click();
  await expect(page.locator("#pin-baseline")).toHaveAttribute("aria-disabled", "false");
  await page.locator("#pin-baseline").click();
  await expect(page.locator("#baseline-line")).toHaveText(/^Baseline pinned: Allow\./);

  let withRows = 0;
  for (const [index, preset] of presets.entries()) {
    const outcome = await Effect.runPromise(session.compare(presetTexts(preset)));
    if (outcome._tag !== "Diffed") throw new Error(`preset ${preset.id} did not compare in Node: ${outcome._tag}`);
    const view = diffView(outcome);
    if (view.rows.length > 0) withRows += 1;
    const expected = {
      sentence: view.status.sentence,
      callout: view.callout === undefined ? undefined : `${view.callout.path}${view.callout.rest}`,
      rows: view.rows.map((row) => ({
        line: `${row.path}${row.policyTag}${row.label === undefined ? "" : ` · "${row.label}"`}`,
        sentence: row.sentence,
        mono: [row.before, row.after].filter((text): text is string => text !== undefined),
      })),
    };

    // The first preset is already chosen, so choosing it again fires nothing: run it with the button.
    if (index === 0) await page.locator("#run").click();
    else await page.locator("#preset").selectOption(preset.id);

    const read = async () => ({
      sentence: (await statusOf(page, "diff-status")).sentence,
      callout: (await page.locator("#callout").isVisible()) ? ((await page.locator("#callout").locator(".callout-sentence").textContent()) ?? "") : undefined,
      rows: await page.locator("#diff-rows > li").evaluateAll((items) =>
        items.map((item) => ({
          line: item.querySelector(".line")?.textContent ?? "",
          sentence: item.querySelector(".sentence")?.textContent ?? "",
          mono: [...item.querySelectorAll(".mono")].map((mono) => mono.textContent ?? ""),
        })),
      ),
    });
    await expect.poll(read, { message: `Diff, preset ${preset.id}` }).toEqual(expected);
  }
  expect(withRows).toBeGreaterThan(0);
});
