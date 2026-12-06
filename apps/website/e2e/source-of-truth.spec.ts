import { readFileSync } from "node:fs";
import type { Page } from "@playwright/test";
import { expect, focusField, getField, setField, test, type InputField, type JsonField } from "./fixtures.ts";

/**
 * The textarea is the one source of truth: a run, a share and a preset read it, and the editor, when there is one,
 * writes it before any of them reads (PLAY-10). Each case runs in the plain project and in the editor project.
 */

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

/** The text the page puts in a field for a preset: JSON values pretty-printed, the action as written. */
const texts = (preset: Preset) => ({
  policy: JSON.stringify(preset.policy, null, 2),
  subject: JSON.stringify(preset.subject, null, 2),
  resource: JSON.stringify(preset.resource, null, 2),
  action: preset.action,
});

const FIELDS: ReadonlyArray<InputField> = ["policy", "subject", "resource"];
const first = presets[0];
const fourth = presets[3];
if (first === undefined || fourth === undefined) throw new Error("the presets file has fewer than four presets");

test.use({ permissions: ["clipboard-read", "clipboard-write"] });

/** Records every request the page posts to a worker, so a test reads exactly what a run sent. */
const recordPosts = (page: Page) =>
  page.addInitScript(() => {
    const posts: unknown[] = [];
    Reflect.set(window, "__posts", posts);
    const original = Worker.prototype.postMessage;
    Object.defineProperty(Worker.prototype, "postMessage", {
      value(this: Worker, ...args: unknown[]) {
        posts.push(args[0]);
        return Reflect.apply(original, this, args);
      },
    });
  });

const lastInput = (page: Page) =>
  page.evaluate(() => {
    const posts = Reflect.get(window, "__posts") as Array<{ input?: unknown }>;
    return posts.at(-1)?.input;
  });

for (const field of FIELDS) {
  test(`a run read straight after an edit of ${field} posts exactly the edited text`, async ({ page }) => {
    await recordPosts(page);
    await page.goto("/playground/", { waitUntil: "load" });
    const base = texts(first);
    // Trailing blank lines keep the text valid JSON and make it differ from the preset's.
    const edited = `${base[field]}\n\n`;

    await setField(page, field, edited);
    await page.locator("#run").click();

    await expect.poll(() => lastInput(page)).toEqual({ ...base, [field]: edited });
  });
}

test("a link built straight after editing all three fields opens with the same three texts", async ({
  page,
  context,
}) => {
  await page.goto("/playground/", { waitUntil: "load" });
  const base = texts(fourth);
  const edited = { policy: `${base.policy}\n`, subject: `${base.subject}\n\n`, resource: `${base.resource}\n\n\n` };

  for (const field of FIELDS) await setField(page, field, edited[field]);
  await page.locator("#copy").click();
  await expect.poll(() => page.evaluate(() => location.hash)).toMatch(/^#v1\./);
  const href = await page.evaluate(() => location.href);

  const fresh = await context.newPage();
  await fresh.goto(href, { waitUntil: "load" });
  for (const field of FIELDS) expect(await getField(fresh, field)).toBe(edited[field]);
  await fresh.close();
});

/** What a mounted editor shows for a field, read from its lines: one text per mounted editor, none when it is not mounted. */
const editorLines = (page: Page, field: JsonField) =>
  page
    .locator(`.cm-content[aria-labelledby="${field}-label"]`)
    .evaluateAll((elements) => elements.map((element) => Array.from(element.querySelectorAll(".cm-line"), (line) => line.textContent ?? "").join("\n")));

test("choosing a preset fills every textarea, and the editor shows the same text", async ({ page, editorMode }) => {
  await page.goto("/playground/", { waitUntil: "load" });
  // Mount the editors first, so the fill below goes through them.
  await focusField(page, "policy");
  await page.locator("#preset").selectOption(fourth.id);

  const expected = texts(fourth);
  for (const field of FIELDS) {
    expect(await getField(page, field)).toBe(expected[field]);
    if (editorMode === "editor") await expect.poll(() => editorLines(page, field)).toEqual([expected[field]]);
    else expect(await editorLines(page, field)).toEqual([]);
  }
  await expect(page.locator("#action")).toHaveValue(fourth.action);
});
