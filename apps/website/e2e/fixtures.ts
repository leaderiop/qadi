import { expect, test as base, type BrowserContext, type Locator, type Page } from "@playwright/test";

export { expect };

/**
 * The text of every element `locator` matches whose 44px hit area is not whole: a point 21px above or below its
 * centre must still land on it (or something inside it). A pseudo-element hit area counts, a bounding box would not,
 * so this reads what a finger or a pointer would really reach, whatever grew the area. Hit testing snaps a point to a
 * whole pixel, so 21 is the offset that cannot round into a neighbour's half of a 44px pitch; a 34px pill fails it.
 */
export const withoutHitArea44 = (locator: Locator): Promise<Array<string>> =>
  locator.evaluateAll((elements) =>
    elements.flatMap((element) => {
      element.scrollIntoView({ block: "center", behavior: "instant" });
      const box = element.getBoundingClientRect();
      const x = box.left + box.width / 2;
      const y = box.top + box.height / 2;
      const whole = [-21, 21].every((offset) => {
        const hit = document.elementFromPoint(x, y + offset);
        return hit !== null && element.contains(hit);
      });
      return whole ? [] : [(element.textContent || element.getAttribute("aria-label") || "").trim()];
    }),
  );

/** The schemes whose requests leave the browser; `data:` and `blob:` never do. */
const NETWORK_SCHEMES = new Set(["http:", "https:", "ws:", "wss:"]);

/**
 * Records, without intercepting, every request `context` makes to a host other than `origin`'s, and returns the live
 * array of their URLs. A listener, not a route: a route pauses every request, and the cold-start gate times a page
 * against a budget. A spec that opens its own context (the cold-start gate) calls this on that context and expects
 * the array empty at the end (SUX-04, SUX-05).
 */
export const recordForeignRequests = (context: BrowserContext, origin: string): Array<string> => {
  const own = new URL(origin).host;
  const foreign: Array<string> = [];
  context.on("request", (request) => {
    const url = new URL(request.url());
    if (NETWORK_SCHEMES.has(url.protocol) && url.host !== own) foreign.push(url.href);
  });
  return foreign;
};

/**
 * Which editor a spec drives. `plain` checks the page's "Plain text editor" toggle as soon as the document is parsed,
 * before any focus, so the editor chunk is never requested and every field stays a textarea; `editor` leaves the page
 * as a visitor finds it.
 */
export type EditorMode = "plain" | "editor";

/** The mode each context runs in, recorded by the `editorSetup` fixture so a helper reads the option and never guesses. */
const modes = new WeakMap<BrowserContext, EditorMode>();

const modeOf = (page: Page): EditorMode => {
  const mode = modes.get(page.context());
  if (mode === undefined) throw new Error("no editor mode is recorded for this page: take `test` from fixtures.ts");
  return mode;
};

/** `test` with every spec failing on a request to a host other than the preview server, and plain text editing by default. */
export const test = base.extend<{ ownOrigin: void; editorMode: EditorMode; editorSetup: void }>({
  ownOrigin: [
    async ({ context, baseURL }, use) => {
      if (baseURL === undefined) throw new Error("no baseURL is configured: the own-origin fixture needs the preview server's");
      const foreign = recordForeignRequests(context, baseURL);
      await use();
      expect(foreign, "requests to a host other than the preview server").toEqual([]);
    },
    { auto: true },
  ],
  editorMode: ["plain", { option: true }],
  editorSetup: [
    async ({ context, editorMode }, use) => {
      modes.set(context, editorMode);
      if (editorMode === "plain") {
        await context.addInitScript(() => {
          document.addEventListener("DOMContentLoaded", () => document.getElementById("plain-editor")?.click());
        });
      }
      await use();
    },
    { auto: true },
  ],
});

/** The JSON fields a visitor edits, each a textarea that an editor may sit over. */
export type JsonField = "policy" | "subject" | "resource" | "subjects";

/** The three JSON fields of the input column, which a run reads; the Subjects field belongs to the Who can tab. */
export type InputField = Exclude<JsonField, "subjects">;

/** Shows the Who can tab when `field` is the Subjects field and its panel is hidden, so the field can be reached. */
const reveal = async (page: Page, field: JsonField): Promise<void> => {
  if (field === "subjects" && !(await page.locator("#panel-who").isVisible())) await page.locator("#tab-who").click();
};

/** A mounted editor's editable element, found by the label it points at. */
const contentOf = (page: Page, field: JsonField) => page.locator(`.cm-content[aria-labelledby="${field}-label"]`);

/**
 * Puts keyboard focus where a visitor types in `field`: the textarea in plain mode, and in editor mode the editor's
 * content element, waiting for the chunk to load and mount when this is the first focus of a JSON field.
 */
export const focusField = async (page: Page, field: JsonField): Promise<void> => {
  await reveal(page, field);
  if (modeOf(page) === "plain") {
    await page.locator(`#${field}`).focus();
    return;
  }
  const content = contentOf(page, field);
  if ((await content.count()) === 0) await page.locator(`#${field}`).focus();
  await content.waitFor();
  await content.focus();
};

/** The text a run, a share and a preset read: the textarea's value, which the editor mirrors into in both modes. */
export const getField = (page: Page, field: JsonField): Promise<string> => page.locator(`#${field}`).inputValue();

/**
 * Replaces the whole text of `field` the way a visitor would. Plain mode fills the textarea. Editor mode focuses the
 * editor, selects everything and delivers `text` as one paste, a single transaction whatever its length, so a
 * megabyte-long vector is one change and not a million key events; it then requires the textarea to equal `text`, so
 * a helper that bypassed the editor could not pass.
 */
export const setField = async (page: Page, field: JsonField, text: string): Promise<void> => {
  await reveal(page, field);
  if (modeOf(page) === "plain") {
    await page.locator(`#${field}`).fill(text);
    return;
  }
  await focusField(page, field);
  await page.keyboard.press("ControlOrMeta+a");
  await contentOf(page, field).evaluate((element, value) => {
    const data = new DataTransfer();
    data.setData("text/plain", value);
    element.dispatchEvent(new ClipboardEvent("paste", { clipboardData: data, bubbles: true, cancelable: true }));
  }, text);
  await expect(page.locator(`#${field}`)).toHaveValue(text);
};

/** The name of the control holding focus: its id, or for an editor's content element the field its label names. */
export const activeName = (page: Page): Promise<string> =>
  page.evaluate(() => {
    const active = document.activeElement;
    if (active === null) return "";
    if (active.classList.contains("cm-content")) return (active.getAttribute("aria-labelledby") ?? "").replace(/-label$/, "");
    return active.id;
  });
