import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";

declare global {
  interface Window {
    __cspViolations?: Array<string>;
  }
}

/**
 * The CSP messages Chromium logs to the console for the document. The page's policy is a `<meta>` tag, which
 * governs the document only: a same-origin dedicated worker takes its policy from its own script response
 * headers, so a violation raised inside the worker is neither enforced nor observed here. The worker's own code
 * is held by the claims gate's `[worker-sinks]` scan of the built chunk instead.
 */
const consoleMessages: Array<string> = [];

test.beforeEach(async ({ page }) => {
  consoleMessages.length = 0;
  // An init script is not subject to the page's CSP, so it can listen from the first byte.
  await page.addInitScript(() => {
    const violations: Array<string> = [];
    window.__cspViolations = violations;
    document.addEventListener("securitypolicyviolation", (event) => {
      violations.push(`${event.violatedDirective} ${event.blockedURI}`);
    });
  });
  page.on("console", (message) => {
    if (message.text().includes("Content Security Policy")) consoleMessages.push(message.text());
  });
  // The page's only external requests are the Google Fonts ones; answer them locally so the suite needs no network.
  await page.route("https://fonts.googleapis.com/**", (route) =>
    route.fulfill({ contentType: "text/css", body: "" }),
  );
  await page.route("https://fonts.gstatic.com/**", (route) => route.abort());
});

test("the default scenario runs under the page CSP with no violation, and the fonts swap", async ({ page }) => {
  await page.goto("/playground/", { waitUntil: "load" });
  await page.locator("#run").click();
  await expect(page.locator("#verdict")).toHaveAttribute("data-state", "allow");

  expect(await page.evaluate(() => window.__cspViolations ?? ["listener missing"])).toEqual([]);
  expect(consoleMessages).toEqual([]);
  // HeadFonts' `onload` handler ran under the `script-src-attr` hash.
  await expect(page.locator('link[rel="stylesheet"][href*="fonts.googleapis.com"]')).toHaveAttribute(
    "media",
    "all",
  );
});

test("the built playground page holds no inline script", () => {
  const html = readFileSync(new URL("../dist/playground/index.html", import.meta.url), "utf8");
  const tags = html.match(/<script\b[^>]*>/g) ?? [];
  expect(tags.length).toBeGreaterThan(0);
  expect(tags.filter((tag) => !/\ssrc=/.test(tag))).toEqual([]);
});

test("the shared nav toggle still opens and closes on /compliance/", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto("/compliance/", { waitUntil: "load" });
  const toggle = page.locator(".nav-toggle");
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
});
