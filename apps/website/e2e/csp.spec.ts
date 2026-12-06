import { readFileSync } from "node:fs";
import { expect, test } from "./fixtures.ts";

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

/**
 * The directive set the playground shipped when the editor landed. The editor's style rules ride on `style-src
 * 'unsafe-inline'`, so a tightening breaks it and a loosening is a decision: either one fails here until this literal
 * and the page change together.
 */
const SHIPPED_CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "script-src-attr 'unsafe-hashes' 'sha256-MhtPZXr7+LpJUY5qtMutB+qWfQtMaPccfe7QXtCcEYc='",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src https://fonts.gstatic.com",
  "img-src 'self' data:",
  "worker-src 'self'",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'self'",
].join("; ");

test.describe("with the code editor loaded", () => {
  test.use({ editorMode: "editor" });

  test("the editor mounts and the policy runs under the unchanged CSP with no violation", async ({ page }) => {
    await page.goto("/playground/", { waitUntil: "load" });
    await page.locator("#policy").focus();
    await expect(page.locator(".cm-editor")).toHaveCount(3);
    await page.locator("#run").click();
    await expect(page.locator("#verdict")).toHaveAttribute("data-state", "allow");

    expect(await page.evaluate(() => window.__cspViolations ?? ["listener missing"])).toEqual([]);
    expect(consoleMessages).toEqual([]);
    await expect(page.locator('meta[http-equiv="Content-Security-Policy"]')).toHaveAttribute("content", SHIPPED_CSP);
  });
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
