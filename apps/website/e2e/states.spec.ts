import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";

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

const first = presets[0];
const publish = presets[5];
if (first === undefined || publish === undefined) throw new Error("the presets file has fewer than six presets");

const firstPolicy = JSON.stringify(first.policy, null, 2);

test.beforeEach(async ({ page }) => {
  // The page's only external requests are the Google Fonts ones; answer them locally so the suite needs no network.
  await page.route("https://fonts.googleapis.com/**", (route) => route.fulfill({ contentType: "text/css", body: "" }));
  await page.route("https://fonts.gstatic.com/**", (route) => route.abort());
});

const activeId = (page: import("@playwright/test").Page) => page.evaluate(() => document.activeElement?.id ?? "");

test.describe("a refusal is marked on its field", () => {
  test("an empty policy is refused on #policy, announced, and cleared by the next run from the keyboard", async ({
    page,
  }) => {
    await page.goto("/playground/", { waitUntil: "load" });
    const policy = page.locator("#policy");
    const verdict = page.locator("#verdict");

    await policy.fill("");
    await page.locator("#run").click();
    await expect(verdict).toHaveAttribute("data-state", "refused");
    await expect(verdict.locator(".word")).toHaveText("Refused");
    await expect(verdict.locator(".detail")).toHaveText("Policy is not valid JSON. Nothing was evaluated.");
    await expect(policy).toHaveAttribute("aria-invalid", "true");
    await expect(policy).toHaveAttribute("aria-describedby", "policy-hint policy-error");
    const error = page.locator("#policy-error");
    await expect(error).toBeVisible();
    const engineText = (await verdict.locator(".engine-text").textContent()) ?? "";
    expect(engineText).not.toBe("");
    expect(await error.textContent()).toBe(`Refused: ${engineText}`);
    // The other three fields stay valid, and a refusal is no decision: both panels say so.
    for (const name of ["subject", "resource", "action"]) {
      await expect(page.locator(`#${name}`)).not.toHaveAttribute("aria-invalid", /.*/);
      await expect(page.locator(`#${name}-error`)).toBeHidden();
    }
    await expect(page.locator("#explanation")).toHaveText("No decision was made, so there is nothing to show.");
    await expect(page.locator("#trace")).toHaveText("No decision was made, so there is nothing to show.");

    // Fix it and run from inside the field: the card, the mark and the error line all clear, and focus stays.
    await policy.fill(firstPolicy);
    await policy.press("Control+Enter");
    await expect(verdict).toHaveAttribute("data-state", "allow");
    await expect(policy).not.toHaveAttribute("aria-invalid", /.*/);
    await expect(policy).toHaveAttribute("aria-describedby", "policy-hint");
    await expect(error).toBeHidden();
    expect(await activeId(page)).toBe("policy");

    // Meta+Enter runs too.
    await policy.fill("");
    await policy.press("Meta+Enter");
    await expect(verdict).toHaveAttribute("data-state", "refused");
    await policy.fill(firstPolicy);
    await policy.press("Meta+Enter");
    await expect(verdict).toHaveAttribute("data-state", "allow");
    expect(await activeId(page)).toBe("policy");
  });

  test("each field's refusal marks that field, and choosing a preset resets all four", async ({ page }) => {
    await page.goto("/playground/", { waitUntil: "load" });
    for (const name of ["subject", "resource"] as const) {
      await page.locator(`#${name}`).fill("{");
      await page.locator("#run").click();
      await expect(page.locator("#verdict")).toHaveAttribute("data-state", "refused");
      await expect(page.locator(`#${name}`)).toHaveAttribute("aria-invalid", "true");
      await expect(page.locator(`#${name}`)).toHaveAttribute("aria-describedby", `${name}-hint ${name}-error`);
      await expect(page.locator(`#${name}-error`)).toBeVisible();
      await page.locator("#preset").selectOption(first.id);
      await expect(page.locator("#verdict")).toHaveAttribute("data-state", "allow");
      await expect(page.locator(`#${name}`)).not.toHaveAttribute("aria-invalid", /.*/);
      await expect(page.locator(`#${name}-error`)).toBeHidden();
    }
  });

  test("the first edit away from the preset switches the select to Custom (edited), and restoring does not switch back", async ({
    page,
  }) => {
    await page.goto("/playground/", { waitUntil: "load" });
    const select = page.locator("#preset");
    await expect(select).toHaveValue(first.id);
    await page.locator("#policy").fill(`${firstPolicy} `);
    await expect(select).toHaveValue("custom");
    await expect(select.locator("option:checked")).toHaveText("Custom (edited)");
    await expect(page.locator("#preset-summary")).toHaveText(
      "Your own input. Copy link puts all four fields into the link.",
    );
    await page.locator("#policy").fill(firstPolicy);
    await expect(select).toHaveValue("custom");
  });

  test("an empty action with a policy that reads the action is Failed with MissingAction, never a Deny", async ({
    page,
  }) => {
    await page.goto("/playground/", { waitUntil: "load" });
    await page.locator("#preset").selectOption(publish.id);
    await expect(page.locator("#verdict")).toHaveAttribute("data-state", "deny");
    await page.locator("#action").fill("");
    await page.locator("#run").click();
    const verdict = page.locator("#verdict");
    await expect(verdict).toHaveAttribute("data-state", "failed");
    await expect(verdict.locator(".word")).toHaveText("Failed");
    await expect(verdict.locator(".detail")).toContainText("MissingAction");
    await expect(verdict.locator(".detail")).toContainText("this is not a Deny");
    await expect(page.locator("#action")).not.toHaveAttribute("aria-invalid", /.*/);
  });

  test("plain Enter in the action input submits, and plain Enter in a textarea does not", async ({ page }) => {
    await page.goto("/playground/", { waitUntil: "load" });
    await page.locator("#policy").fill("");
    await page.locator("#action").press("Enter");
    await expect(page.locator("#verdict")).toHaveAttribute("data-state", "refused");
    await page.locator("#policy").fill(firstPolicy);
    await page.locator("#policy").press("Enter");
    await expect(page.locator("#verdict")).toHaveAttribute("data-state", "refused");
    expect(await activeId(page)).toBe("policy");
  });
});
