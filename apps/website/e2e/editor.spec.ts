import { readFileSync } from "node:fs";
import * as Effect from "effect/Effect";
import { runPlayground } from "../src/playground/engine.js";
import type { Page } from "@playwright/test";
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

/** The text the page puts in a field for a preset: JSON values pretty-printed, the action as written. */
const texts = (preset: Preset) => ({
  policy: JSON.stringify(preset.policy, null, 2),
  subject: JSON.stringify(preset.subject, null, 2),
  resource: JSON.stringify(preset.resource, null, 2),
  action: preset.action,
});

const first = presets[0];
/** A preset whose policy differs from the first's, so typing it is an edit the page notices. */
const other = presets.find((preset) => JSON.stringify(preset.policy) !== JSON.stringify(first?.policy));
if (first === undefined || other === undefined) throw new Error("editor.spec: no two presets hold different policies");

test.use({ editorMode: "editor" });

test("the editor chunk loads on the first JSON-field focus, never at page load", async ({ page }) => {
  const scripts: string[] = [];
  page.on("request", (request) => {
    const path = new URL(request.url()).pathname;
    if (path.startsWith("/_astro/") && path.endsWith(".js")) scripts.push(path);
  });
  await page.goto("/playground/", { waitUntil: "load" });
  await page.waitForTimeout(2_000);
  expect(scripts.filter((path) => /\/editor[.-]/.test(path))).toEqual([]);
  await expect(page.locator(".cm-editor")).toHaveCount(0);

  await page.locator("#policy").focus();
  await expect(page.locator(".cm-editor")).toHaveCount(3);
  expect(scripts.filter((path) => /\/editor[.-]/.test(path))).toHaveLength(1);
  await expect(page.locator("#policy")).toBeHidden();
});

test("an edit in the editor is mirrored into the textarea and runs the same as in Node", async ({ page }) => {
  await page.goto("/playground/", { waitUntil: "load" });
  await page.locator("#policy").focus();
  await expect(page.locator(".cm-editor")).toHaveCount(3);

  const policy = texts(other).policy;
  await page.locator(".cm-content").first().fill(policy);
  expect(await page.locator("#policy").inputValue()).toBe(policy);
  await expect(page.locator("#preset")).toHaveValue("custom");

  const expected = await Effect.runPromise(runPlayground({ ...texts(first), policy }));
  if (expected._tag !== "Decided") throw new Error("another preset's policy did not decide against the first preset's input in Node");
  await page.locator("#run").click();
  await expect(page.locator("#verdict")).toHaveAttribute("data-state", expected.verdict.toLowerCase());
  expect(await page.locator("#explanation").textContent()).toBe(expected.explanation);
});

test("Control+Enter and Meta+Enter inside an editor each submit once and add no blank line", async ({ page }) => {
  await page.addInitScript(() => {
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
  const posted = () => page.evaluate(() => (Reflect.get(window, "__posts") as unknown[]).length);
  await page.goto("/playground/", { waitUntil: "load" });
  await page.locator("#policy").focus();
  await expect(page.locator(".cm-editor")).toHaveCount(3);

  // Warm the worker with one run, so every later submit posts at once and a second submit cannot hide in the queue.
  await page.locator("#run").click();
  await expect(page.locator("#verdict")).toHaveAttribute("data-state", "allow");
  const before = await page.locator("#policy").inputValue();

  for (const [index, chord] of ["Control+Enter", "Meta+Enter"].entries()) {
    const count = await posted();
    await page.locator(".cm-content").first().click();
    await page.keyboard.press(chord);
    await expect.poll(posted).toBe(count + 1);
    // A second, stray submit would arrive within a frame or two; give it the time and count again.
    await page.waitForTimeout(300);
    expect(await posted()).toBe(count + 1);
    expect(await page.locator("#policy").inputValue(), `after ${chord} (${index})`).toBe(before);
  }
});

/** The id of the control holding focus: an editor's content element is named by the field label it carries. */
const focusedControl = (page: Page) =>
  page.evaluate(() => {
    const active = document.activeElement;
    return active?.getAttribute("aria-labelledby") ?? active?.id ?? "";
  });

/** The editor's content element for a field, found by the label it points at. */
const editorOf = (page: Page, field: string) => page.locator(`[aria-labelledby="${field}-label"]`);

/** The JSON fields in page order, with the control Esc then Tab reaches and the one Esc then Shift+Tab reaches. */
const ESCAPES = [
  { field: "policy", next: "subject-label", previous: "plain-editor" },
  { field: "subject", next: "resource-label", previous: "policy-label" },
  { field: "resource", next: "action", previous: "subject-label" },
] as const;

test.describe("Esc then Tab leaves each JSON editor", () => {
  for (const { field, next, previous } of ESCAPES) {
    test(`${field}: Esc then Tab and Esc then Shift+Tab leave, Tab alone indents, another key cancels`, async ({
      page,
    }) => {
      await page.goto("/playground/", { waitUntil: "load" });
      await page.locator(`#${field}`).focus();
      await expect(page.locator(".cm-editor")).toHaveCount(3);
      const editor = editorOf(page, field);
      await expect(editor).toBeFocused();
      await expect(page.locator(`#${field}-keys`)).toBeVisible();

      // Tab alone is an indent: focus stays and the textarea gains one indent unit.
      const before = await page.locator(`#${field}`).inputValue();
      await page.keyboard.press("Tab");
      expect(await focusedControl(page)).toBe(`${field}-label`);
      expect(await page.locator(`#${field}`).inputValue()).toHaveLength(before.length + 2);

      // Esc, then another key, cancels the escape: the next Tab indents again.
      await page.keyboard.press("Escape");
      await page.keyboard.press("ArrowRight");
      await page.keyboard.press("Tab");
      expect(await focusedControl(page)).toBe(`${field}-label`);
      expect(await page.locator(`#${field}`).inputValue()).toHaveLength(before.length + 4);

      await page.keyboard.press("Escape");
      await page.keyboard.press("Shift+Tab");
      expect(await focusedControl(page)).toBe(previous);

      await editor.focus();
      await page.keyboard.press("Escape");
      await page.keyboard.press("Tab");
      expect(await focusedControl(page)).toBe(next);
    });
  }
});

test("the Esc hints show while their editor is mounted and hide when it is not", async ({ page }) => {
  await page.goto("/playground/", { waitUntil: "load" });
  for (const { field } of ESCAPES) await expect(page.locator(`#${field}-keys`)).toBeHidden();
  await page.locator("#policy").focus();
  await expect(page.locator(".cm-editor")).toHaveCount(3);
  for (const { field } of ESCAPES) await expect(page.locator(`#${field}-keys`)).toBeVisible();
  await page.evaluate(() => document.getElementById("plain-editor")?.click());
  await expect(page.locator(".cm-editor")).toHaveCount(0);
  for (const { field } of ESCAPES) await expect(page.locator(`#${field}-keys`)).toBeHidden();
});

test.describe("plain text mode", () => {
  test.use({ editorMode: "plain" });

  test("no Esc hint is shown and no editor is requested", async ({ page }) => {
    await page.goto("/playground/", { waitUntil: "load" });
    await page.locator("#policy").focus();
    await page.waitForTimeout(300);
    await expect(page.locator(".cm-editor")).toHaveCount(0);
    for (const { field } of ESCAPES) await expect(page.locator(`#${field}-keys`)).toBeHidden();
  });
});
