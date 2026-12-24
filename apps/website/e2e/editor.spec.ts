import { readFileSync } from "node:fs";
import * as Effect from "effect/Effect";
import { runPlayground } from "../src/playground/engine.js";
import type { Page } from "@playwright/test";
import { expect, setField, test } from "./fixtures.ts";

interface Preset {
  readonly id: string;
  readonly policy: unknown;
  readonly subject: unknown;
  readonly resource: unknown;
  readonly action: string;
  readonly expect: string;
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

/** Shows the Who can tab with its answer written, and returns once the Subjects editor is mounted and focused. */
const openSubjectsEditor = async (page: Page) => {
  await page.goto("/playground/", { waitUntil: "load" });
  await page.locator("#policy").focus();
  await expect(page.locator(".cm-editor")).toHaveCount(3);
  await page.locator("#tab-who").click();
  const editor = editorOf(page, "subjects");
  await expect(editor).toHaveCount(1);
  await expect(page.locator("#who-list > li").first()).toBeVisible();
  await editor.focus();
  await expect(editor).toBeFocused();
  return editor;
};

test.describe("the Subjects editor is the fourth JSON editor", () => {
  test("Esc then Tab and Esc then Shift+Tab leave it, Tab alone indents, another key cancels", async ({ page }) => {
    const editor = await openSubjectsEditor(page);
    await expect(page.locator("#subjects-keys")).toBeVisible();
    await expect(page.locator("#subjects")).toBeHidden();

    // Tab alone is an indent: focus stays and the textarea gains one indent unit.
    const before = await page.locator("#subjects").inputValue();
    await page.keyboard.press("Tab");
    expect(await focusedControl(page)).toBe("subjects-label");
    expect(await page.locator("#subjects").inputValue()).toHaveLength(before.length + 2);

    // Esc, then another key, cancels the escape: the next Tab indents again.
    await page.keyboard.press("Escape");
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("Tab");
    expect(await focusedControl(page)).toBe("subjects-label");
    expect(await page.locator("#subjects").inputValue()).toHaveLength(before.length + 4);

    // Back goes to the selected tab, the control before the field; forward goes to the list region.
    await page.keyboard.press("Escape");
    await page.keyboard.press("Shift+Tab");
    expect(await focusedControl(page)).toBe("tab-who");
    await editor.focus();
    await page.keyboard.press("Escape");
    await page.keyboard.press("Tab");
    expect(await focusedControl(page)).toBe("who-list");
  });

  test("it never mounts while its panel is hidden, and mounts when the panel is first shown", async ({ page }) => {
    await page.goto("/playground/", { waitUntil: "load" });
    await page.locator("#policy").focus();
    await expect(page.locator(".cm-editor")).toHaveCount(3);
    await page.waitForTimeout(300);
    await expect(editorOf(page, "subjects")).toHaveCount(0);
    await expect(page.locator("#subjects-keys")).toBeHidden();
    // Another tab shown does not mount it either.
    await page.locator("#tab-sql").click();
    await page.waitForTimeout(300);
    await expect(editorOf(page, "subjects")).toHaveCount(0);

    await page.locator("#tab-who").click();
    await expect(editorOf(page, "subjects")).toHaveCount(1);
    await expect(page.locator(".cm-editor")).toHaveCount(4);
    await expect(page.locator("#subjects-keys")).toBeVisible();
    await expect(page.locator("#subjects")).toBeHidden();
  });

  test("Control+Enter inside it runs the Result and the tab once each", async ({ page }) => {
    await page.addInitScript(() => {
      const posts: string[] = [];
      Reflect.set(window, "__kinds", posts);
      const original = Worker.prototype.postMessage;
      Object.defineProperty(Worker.prototype, "postMessage", {
        value(this: Worker, ...args: unknown[]) {
          posts.push(String((args[0] as { kind?: unknown } | null)?.kind));
          return Reflect.apply(original, this, args);
        },
      });
    });
    const kinds = () => page.evaluate(() => [...(Reflect.get(window, "__kinds") as string[])]);
    const editor = await openSubjectsEditor(page);
    const before = (await kinds()).length;
    await editor.click();
    await page.keyboard.press("Control+Enter");
    await expect.poll(async () => (await kinds()).length).toBe(before + 2);
    await page.waitForTimeout(300);
    expect((await kinds()).slice(before).sort()).toEqual(["run", "who"]);
  });

  test("a refused list marks the editor, and the textarea keeps the text a run reads", async ({ page }) => {
    const editor = await openSubjectsEditor(page);
    await page.keyboard.press("ControlOrMeta+a");
    await page.keyboard.press("Delete");
    expect(await page.locator("#subjects").inputValue()).toBe("");
    await page.locator("#run").click();
    await expect(page.locator("#subjects-error")).toBeVisible();
    await expect(page.locator("#subjects")).toHaveAttribute("aria-invalid", "true");
    await expect(editor).toHaveAttribute("aria-invalid", "true");
    await expect(editor).toHaveAttribute("aria-describedby", "subjects-hint subjects-keys subjects-error");
    // Editing the list never switches the preset to Custom.
    await expect(page.locator("#preset")).not.toHaveValue("custom");
  });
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

test.describe("the Esc hint sits 4px under its editor box (UI-SPEC xs)", () => {
  for (const width of [1200, 320]) {
    test(`all four hints at ${width} px wide`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/playground/", { waitUntil: "load" });
      await page.locator("#policy").focus();
      await expect(page.locator(".cm-editor")).toHaveCount(3);
      await page.locator("#tab-who").click();
      await expect(page.locator(".cm-editor")).toHaveCount(4);
      for (const field of [...ESCAPES.map((escape) => escape.field), "subjects"]) {
        const gap = await page.locator(`#${field}-keys`).evaluate((hint) => {
          const box = hint.previousElementSibling?.querySelector(".cm-editor");
          if (box === null || box === undefined) return Number.NaN;
          return hint.getBoundingClientRect().top - box.getBoundingClientRect().bottom;
        });
        expect(gap, `${field} hint gap`).toBeCloseTo(4, 0);
      }
    });
  }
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

/** The editor chunk's URL: Vite names it `editor.<hash>.js`, so a test routes the pattern, not a hash. */
const CHUNK = /\/_astro\/editor[.-][^/]*\.js$/;

/** Holds the chunk's request for `millis`, or until the returned `release` is called when `millis` is `undefined`. */
const holdChunk = async (page: Page, millis?: number): Promise<() => void> => {
  let release: () => void = () => undefined;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route(CHUNK, async (route) => {
    await (millis === undefined ? gate : new Promise((resolve) => setTimeout(resolve, millis)));
    await route.continue();
  });
  return release;
};

/** Records every text the status line holds, in order, so a spec can tell "never shown" from "shown and gone". */
const watchStatus = (page: Page) =>
  page.evaluate(() => {
    const seen: string[] = [];
    Reflect.set(window, "__status", seen);
    const line = document.getElementById("editor-status");
    if (line === null) throw new Error("#editor-status is missing");
    new MutationObserver(() => seen.push(line.textContent ?? "")).observe(line, {
      childList: true,
      characterData: true,
      subtree: true,
    });
  });
const statusSeen = (page: Page) => page.evaluate(() => Reflect.get(window, "__status") as string[]);

const NOT_LOADED = "Not loaded The code editor did not load. The plain text boxes stay in use.";

test.describe("the status line and the fallback", () => {
  test("a chunk later than 300 ms says it is loading, and the line clears when it arrives", async ({ page }) => {
    // Held until released, so the assertion never races the 300 ms mark.
    const release = await holdChunk(page);
    await page.goto("/playground/", { waitUntil: "load" });
    await watchStatus(page);
    await page.locator("#policy").focus();
    await expect(page.locator("#editor-status")).toHaveText("Loading the code editor...");
    // The textarea stays usable while the chunk loads.
    await expect(page.locator("#policy")).toBeVisible();
    release();
    await expect(page.locator(".cm-editor")).toHaveCount(3);
    await expect(page.locator("#editor-status")).toHaveText("");
    expect(await statusSeen(page)).toEqual(["Loading the code editor...", ""]);
  });

  test("a chunk that arrives within 100 ms never shows the loading line", async ({ page }) => {
    await holdChunk(page, 100);
    await page.goto("/playground/", { waitUntil: "load" });
    await watchStatus(page);
    await page.locator("#policy").focus();
    await expect(page.locator(".cm-editor")).toHaveCount(3);
    await page.waitForTimeout(500);
    expect(await statusSeen(page)).toEqual([]);
  });

  test("a failed chunk leaves working textareas, says so, and is asked for once more and no more", async ({
    page,
  }) => {
    const requests: string[] = [];
    page.on("request", (request) => {
      if (CHUNK.test(new URL(request.url()).pathname)) requests.push(request.url());
    });
    await page.route(CHUNK, (route) => route.abort());
    await page.goto("/playground/", { waitUntil: "load" });
    await page.locator("#policy").focus();
    await expect(page.locator("#editor-status")).toHaveText(NOT_LOADED);
    await expect(page.locator("#editor-status .label")).toHaveText("Not loaded");
    await expect(page.locator(".cm-editor")).toHaveCount(0);
    for (const { field } of ESCAPES) await expect(page.locator(`#${field}`)).toBeVisible();
    expect(requests).toHaveLength(1);

    // Run, Copy link and a preset choice each work on the textareas.
    await page.locator("#run").click();
    await expect(page.locator("#verdict")).toHaveAttribute("data-state", first.expect.toLowerCase());
    await page.locator("#copy").click();
    await expect(page).toHaveURL(/#/);
    await page.locator("#preset").selectOption(other.id);
    expect(await page.locator("#policy").inputValue()).toBe(texts(other).policy);

    // The next JSON-field focus asks once more; a second failure ends the asking.
    await page.locator("#subject").focus();
    await expect.poll(() => requests.length).toBe(2);
    await expect(page.locator("#editor-status")).toHaveText(NOT_LOADED);
    await page.locator("#resource").focus();
    await page.locator("#policy").focus();
    await page.waitForTimeout(400);
    expect(requests).toHaveLength(2);
    await expect(page.locator(".cm-editor")).toHaveCount(0);
  });

  test("checking the toggle while the chunk is loading cancels the swap", async ({ page }) => {
    const release = await holdChunk(page);
    await page.goto("/playground/", { waitUntil: "load" });
    await page.locator("#policy").focus();
    await expect(page.locator("#editor-status")).toHaveText("Loading the code editor...");
    await page.locator("#plain-editor").check();
    await expect(page.locator("#editor-status")).toHaveText("Using plain text boxes.");
    const arrived = page.waitForResponse((response) => CHUNK.test(new URL(response.url()).pathname));
    release();
    await arrived;
    await page.waitForTimeout(400);
    await expect(page.locator(".cm-editor")).toHaveCount(0);
    await expect(page.locator("#policy")).toBeVisible();
    await expect(page.locator("#editor-status")).toHaveText("Using plain text boxes.");
  });

  test("checking the toggle with focus in an editor shows the textareas and keeps the place", async ({ page }) => {
    await page.goto("/playground/", { waitUntil: "load" });
    await page.locator("#policy").focus();
    await expect(page.locator(".cm-editor")).toHaveCount(3);
    const typed = texts(other).policy;
    await editorOf(page, "policy").fill(typed);
    // A script click keeps focus in the editor, as a keyboard activation of the toggle cannot from inside it.
    await page.evaluate(() => document.getElementById("plain-editor")?.click());
    await expect(page.locator(".cm-editor")).toHaveCount(0);
    await expect(page.locator("#policy")).toBeVisible();
    expect(await page.locator("#policy").inputValue()).toBe(typed);
    expect(await focusedControl(page)).toBe("policy");
    await expect(page.locator("#editor-status")).toHaveText("Using plain text boxes.");

    // Unchecking says the editor is ready, mounts nothing and moves no focus; the next focus mounts it.
    await page.evaluate(() => document.getElementById("plain-editor")?.click());
    await expect(page.locator("#editor-status")).toHaveText("Using the code editor.");
    await expect(page.locator(".cm-editor")).toHaveCount(0);
    expect(await focusedControl(page)).toBe("policy");
    await page.locator("#subject").focus();
    await expect(page.locator(".cm-editor")).toHaveCount(3);
  });
});

test.describe("labels and refusal marks reach the editor", () => {
  test("a click on a field's label focuses its editor", async ({ page }) => {
    await page.goto("/playground/", { waitUntil: "load" });
    await page.locator("#policy").focus();
    await expect(page.locator(".cm-editor")).toHaveCount(3);
    for (const field of ["subject", "resource", "policy"]) {
      await page.locator("#action").focus();
      await page.locator(`#${field}-label`).click();
      await expect(editorOf(page, field)).toBeFocused();
    }
  });

  test("an emptied editor is refused as NotJson, marked on the textarea and on the editor", async ({ page }) => {
    await page.goto("/playground/", { waitUntil: "load" });
    await page.locator("#policy").focus();
    await expect(page.locator(".cm-editor")).toHaveCount(3);
    const editor = editorOf(page, "policy");
    await editor.click();
    await page.keyboard.press("ControlOrMeta+a");
    await page.keyboard.press("Delete");
    expect(await page.locator("#policy").inputValue()).toBe("");
    const expected = await Effect.runPromise(runPlayground({ ...texts(first), policy: "" }));
    if (expected._tag !== "Refused") throw new Error("an empty policy was not refused in Node");

    await page.locator("#run").click();
    await expect(page.locator("#verdict")).toHaveAttribute("data-state", "refused");
    await expect(page.locator("#policy-error")).toBeVisible();
    await expect(page.locator("#policy-error .message")).toHaveText(expected.message);
    await expect(page.locator("#policy")).toHaveAttribute("aria-invalid", "true");
    await expect(editor).toHaveAttribute("aria-invalid", "true");
    await expect(editor).toHaveAttribute("aria-describedby", "policy-hint policy-keys policy-error");

    // A valid run clears the marks on both.
    await editor.fill(texts(first).policy);
    await page.locator("#run").click();
    await expect(page.locator("#verdict")).toHaveAttribute("data-state", first.expect.toLowerCase());
    await expect(editor).not.toHaveAttribute("aria-invalid", /.*/);
    await expect(editor).toHaveAttribute("aria-describedby", "policy-hint policy-keys");
    await expect(page.locator("#policy")).not.toHaveAttribute("aria-invalid", /.*/);
  });

  test("half-typed JSON is the engine's refusal and the editor shows no lint", async ({ page }) => {
    await page.goto("/playground/", { waitUntil: "load" });
    await page.locator("#policy").focus();
    await expect(page.locator(".cm-editor")).toHaveCount(3);
    const half = '{"_tag":';
    await editorOf(page, "policy").fill(half);
    const expected = await Effect.runPromise(runPlayground({ ...texts(first), policy: half }));
    if (expected._tag !== "Refused") throw new Error("half-typed JSON was not refused in Node");
    await page.locator("#run").click();
    await expect(page.locator("#verdict")).toHaveAttribute("data-state", "refused");
    await expect(page.locator("#policy-error .message")).toHaveText(expected.message);
    await expect(page.locator(".cm-lintRange")).toHaveCount(0);
    await expect(page.locator(".cm-lint-marker")).toHaveCount(0);
  });
});

test.describe("a long line wraps inside the editor box (UI review, 320 px)", () => {
  for (const width of [1200, 320]) {
    test(`a 400-character line never scrolls the box sideways at ${width} px wide`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/playground/", { waitUntil: "load" });
      await page.locator("#policy").focus();
      await expect(page.locator(".cm-editor")).toHaveCount(3);
      await setField(page, "policy", JSON.stringify({ _tag: "HasPermission", permission: `doc:${"x".repeat(400)}` }, null, 2));
      const scroller = page.locator(".cm-editor").first().locator(".cm-scroller");
      const metrics = await scroller.evaluate((element) => ({
        scrollWidth: element.scrollWidth,
        clientWidth: element.clientWidth,
        whiteSpace: getComputedStyle(element.querySelector(".cm-content") ?? element).whiteSpace,
      }));
      expect(metrics.whiteSpace).toMatch(/^(pre-wrap|break-spaces)$/);
      expect(metrics.scrollWidth).toBeLessThanOrEqual(metrics.clientWidth);
      // The box keeps its fixed height: the text scrolls inside it, down, and the page does not widen.
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    });
  }
});

test.describe("the editor box is its textarea's box", () => {
  for (const width of [1200, 320]) {
    test(`heights agree within 1 px at ${width} px wide`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/playground/", { waitUntil: "load" });
      await page.locator("#policy").focus();
      await expect(page.locator(".cm-editor")).toHaveCount(3);
      const heights = (selector: string) =>
        page.locator(selector).evaluateAll((elements) => elements.map((element) => element.getBoundingClientRect().height));
      const editors = await heights(".cm-editor");
      await page.evaluate(() => document.getElementById("plain-editor")?.click());
      await expect(page.locator(".cm-editor")).toHaveCount(0);
      const textareas = await heights("#policy, #subject, #resource");
      test.info().annotations.push({ type: `heights at ${width}`, description: `editors ${editors.join(", ")}; textareas ${textareas.join(", ")}` });
      expect(editors).toHaveLength(3);
      expect(textareas).toHaveLength(3);
      for (const [index, height] of editors.entries()) {
        expect(Math.abs(height - (textareas[index] ?? Number.NaN)), `field ${index}`).toBeLessThanOrEqual(1);
      }
    });
  }
});

test("Control+Enter inside each of the three editors posts exactly one worker request", async ({ page }) => {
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
  await page.locator("#run").click();
  await expect(page.locator("#verdict")).toHaveAttribute("data-state", first.expect.toLowerCase());

  for (const { field } of ESCAPES) {
    const count = await posted();
    await editorOf(page, field).click();
    await page.keyboard.press("Control+Enter");
    await expect.poll(posted, { message: `after Control+Enter in ${field}` }).toBe(count + 1);
    await page.waitForTimeout(300);
    expect(await posted(), `after Control+Enter in ${field}, settled`).toBe(count + 1);
  }
});
