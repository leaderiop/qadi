/**
 * Each project serves its own build (ADR-QD-251, INV-QD-501).
 *
 * `development` is served `dist-dev`, built under the `development` condition: the eager mount draws the pill at load with
 * no probe, and a script the page loaded holds the live sandbox's marker. `production` is served `dist`: the mount point
 * stays empty until the probe answers, and no script the page loaded holds that marker. A project that served the other
 * build fails here first, before any journey reads a claim off the wrong bundle.
 */
import type { Page } from "@playwright/test";
import { pill } from "../dock.ts";
import { expect, test } from "../support/Fixture.ts";
import { dockDormant } from "../support/Waits.ts";

/** The build marker of the sandbox's live controller, which only a development build carries (INV-QD-501). */
const SANDBOX_LIVE = "qadi-sandbox-live";

/** The text of every script response the page has received so far, read once the caller has waited for what it shows. */
const collectScripts = (page: Page): (() => Promise<ReadonlyArray<string>>) => {
  const seen: Array<Promise<string>> = [];
  page.on("response", (response) => {
    if (response.request().resourceType() === "script") seen.push(response.text());
  });
  return () => Promise.all(seen);
};

test.describe("each project serves its own build (ADR-QD-251, INV-QD-501)", () => {
  // What the page loaded is the claim here, not a backlog: the stream serves none.
  test.use({ backlog: 0 });

  test("the development build draws the pill at load and carries the live sandbox; the production build is dormant and does not", async ({ page }) => {
    const scripts = collectScripts(page);
    await page.goto("/");

    if (test.info().project.name === "development") {
      await expect(pill(page), "the eager mount draws the pill with no probe").toBeVisible();
      const loaded = await scripts();
      expect(loaded.length, "the control: the page's scripts were read").toBeGreaterThan(0);
      expect(loaded.filter((text) => text.includes(SANDBOX_LIVE))).not.toHaveLength(0);
    } else {
      await dockDormant(page);
      const loaded = await scripts();
      expect(loaded.length, "the control: the page's scripts were read").toBeGreaterThan(0);
      expect(loaded.filter((text) => text.includes(SANDBOX_LIVE))).toHaveLength(0);
    }
  });
});
