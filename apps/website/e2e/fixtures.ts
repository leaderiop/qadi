import { test as base, type BrowserContext } from "@playwright/test";

export { expect } from "@playwright/test";

/**
 * Answers the Google Fonts hosts locally. They are the pages' only external requests, and an unanswered
 * stylesheet preload holds the `load` event, so a spec that reaches them depends on the runner's network.
 * A spec that opens its own context (the cold-start gate) calls this on that context.
 */
export const stubFontHosts = async (context: BrowserContext): Promise<void> => {
  await context.route("https://fonts.googleapis.com/**", (route) => route.fulfill({ contentType: "text/css", body: "" }));
  await context.route("https://fonts.gstatic.com/**", (route) => route.abort());
};

/**
 * Which editor a spec drives. `plain` checks the page's "Plain text editor" toggle as soon as the document is parsed,
 * before any focus, so the editor chunk is never requested and every field stays a textarea; `editor` leaves the page
 * as a visitor finds it.
 */
export type EditorMode = "plain" | "editor";

/** `test` with the font hosts stubbed for every spec, so the suite needs no network, and plain text editing by default. */
export const test = base.extend<{ fontHosts: void; editorMode: EditorMode; editorSetup: void }>({
  fontHosts: [
    async ({ context }, use) => {
      await stubFontHosts(context);
      await use();
    },
    { auto: true },
  ],
  editorMode: ["plain", { option: true }],
  editorSetup: [
    async ({ context, editorMode }, use) => {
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
