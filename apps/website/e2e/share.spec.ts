import { expect, test } from "@playwright/test";

test.use({ permissions: ["clipboard-read", "clipboard-write"] });

test.describe("share link", () => {
  test("a preset is shared as #preset=<id> and opens as that preset", async ({ page, context }) => {
    await page.goto("/playground/", { waitUntil: "load" });
    await page.locator("#preset").selectOption("anonymous-denied");
    await expect(page.locator("#verdict")).toHaveAttribute("data-state", "deny");

    await page.locator("#copy").click();
    await expect(page.locator("#share-status")).toHaveText("Link copied to the clipboard.");
    expect(await page.evaluate(() => location.hash)).toBe("#preset=anonymous-denied");
    const href = await page.evaluate(() => location.href);
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(href);
    await expect(page.locator("#copy")).toHaveText("Copy link");

    const fresh = await context.newPage();
    await fresh.goto(href, { waitUntil: "load" });
    await expect(fresh.locator("#preset")).toHaveValue("anonymous-denied");
    await expect(fresh.locator("#verdict")).toHaveAttribute("data-state", "deny");
    await expect(fresh.locator("#verdict .word")).toHaveText("Deny");
    await expect(fresh.locator("#link-notice")).toBeEmpty();
  });
});
