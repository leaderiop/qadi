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

/** `test` with the font hosts stubbed for every spec, so the suite needs no network. */
export const test = base.extend<{ fontHosts: void }>({
  fontHosts: [
    async ({ context }, use) => {
      await stubFontHosts(context);
      await use();
    },
    { auto: true },
  ],
});
