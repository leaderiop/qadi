import { readFileSync } from "node:fs";
import { expect, focusField, getField, setField, test } from "./fixtures.ts";
import * as Effect from "effect/Effect";
import { EFFECT_FINGERPRINTS } from "../../../scripts/lib/website-bundle.mjs";
import { CHANGESET_FOLDER_URL, readFacts, workspaceRoot } from "../../../scripts/lib/website-facts.mjs";
import { runPlayground } from "../src/playground/engine.js";

interface Preset {
  readonly id: string;
  readonly title: string;
  readonly policy: unknown;
  readonly subject: unknown;
  readonly resource: unknown;
  readonly action: string;
  readonly expect: "Allow" | "Deny";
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

/** Exact text, with no whitespace normalising: a trace is compared character for character. */
const textOf = async (page: import("@playwright/test").Page, selector: string): Promise<string> =>
  (await page.locator(selector).textContent()) ?? "";

test("each preset's browser result equals the same run in Node", async ({ page }) => {
  await page.goto("/playground/", { waitUntil: "load" });
  // With the editor, mount it first so every preset fill below goes through it.
  await focusField(page, "policy");

  const options =await page.locator("#preset option:not([hidden])").allTextContents();
  expect(options).toEqual(presets.map((preset) => preset.title));
  await expect(page.locator("#preset")).toHaveValue(presets[0]?.id ?? "");

  for (const [index, preset] of presets.entries()) {
    const expected = await Effect.runPromise(runPlayground(texts(preset)));
    if (expected._tag !== "Decided") throw new Error(`preset ${preset.id} did not decide in Node`);
    expect(expected.verdict).toBe(preset.expect);

    // The first preset is already selected, so choosing it again fires nothing: run it with the button.
    if (index === 0) await page.locator("#run").click();
    else await page.locator("#preset").selectOption(preset.id);
    await expect(page.locator("#verdict")).toHaveAttribute("data-state", expected.verdict.toLowerCase());

    expect(await textOf(page, "#verdict .word")).toBe(expected.verdict);
    expect(await textOf(page, "#explanation")).toBe(expected.explanation);
    expect(await textOf(page, "#trace")).toBe(expected.trace);
    if (expected.visibleFields !== undefined && expected.visibleFields.length > 0) {
      expect(await textOf(page, "#visible-fields")).toBe(expected.visibleFields.join(", "));
    } else {
      await expect(page.locator("#visible-row")).toBeHidden();
    }
    if (expected.reason !== undefined) {
      expect(await textOf(page, "#verdict .engine-text")).toBe(`Reason: ${expected.reason}`);
    }
    // The fields hold exactly what the preset loads.
    expect(await getField(page, "policy")).toBe(texts(preset).policy);
    expect(await page.locator("#action").inputValue()).toBe(preset.action);
  }
});

test("the pre-rendered default equals a live run of the same preset", async ({ page }) => {
  await page.goto("/playground/", { waitUntil: "load" });
  const snapshot = async () => ({
    state: await page.locator("#verdict").getAttribute("data-state"),
    word: await textOf(page, "#verdict .word"),
    explanation: await textOf(page, "#explanation"),
    trace: await textOf(page, "#trace"),
    visible: await textOf(page, "#visible-fields"),
  });
  const built = await snapshot();
  await expect(page.locator("#verdict .caption")).toHaveText("Computed when this page was built.");

  await page.locator("#run").click();
  await expect(page.locator("#verdict .caption")).toBeHidden();
  await expect(page.locator("#verdict")).toHaveAttribute("data-state", "allow");
  expect(await snapshot()).toEqual(built);
});

test("an advisory obligation is marked in the Obligations row, a required one is not", async ({ page }) => {
  await page.goto("/playground/", { waitUntil: "load" });
  const policy = {
    _tag: "Obliged",
    obligation: { id: "audit-log", attributes: {}, advisory: true },
    policy: {
      _tag: "Obliged",
      obligation: { id: "notify-owner", attributes: {}, advisory: false },
      policy: { _tag: "HasRole", role: "editor" },
    },
  };
  await setField(page, "policy", JSON.stringify(policy));
  await page.locator("#run").click();
  await expect(page.locator("#verdict")).toHaveAttribute("data-state", "allow");
  await expect(page.locator("#obligations-row")).toBeVisible();
  await expect(page.locator("#obligations")).toHaveText("audit-log (advisory), notify-owner");
});

test("the worker answers a request it cannot read with a defect, which the page shows as Crashed", async ({ page }) => {
  await page.goto("/playground/", { waitUntil: "load" });
  const started = page.waitForEvent("worker");
  await page.locator("#run").click();
  const workerUrl = (await started).url();
  await expect(page.locator("#verdict")).toHaveAttribute("data-state", "allow");

  // A second worker from the same chunk, so the test speaks to the real guard directly.
  const replies = await page.evaluate(async (url) => {
    const probe = new Worker(url, { type: "module" });
    const received: Array<unknown> = [];
    const reply = () =>
      new Promise<unknown>((resolve) => probe.addEventListener("message", (event) => resolve(event.data), { once: true }));
    await reply();
    for (const request of [{ id: 7, input: 5 }, "junk"]) {
      const answer = reply();
      probe.postMessage(request);
      received.push(await answer);
    }
    probe.terminate();
    return received;
  }, workerUrl);
  expect(replies).toEqual([
    { type: "defect", id: 7, message: "The worker received a request it could not read." },
    { type: "defect", message: "The worker received a request it could not read." },
  ]);
});

test("no worker starts before the first interaction", async ({ page }) => {
  const workers: Array<string> = [];
  page.on("worker", (worker) => workers.push(worker.url()));
  await page.goto("/playground/", { waitUntil: "load" });
  await page.waitForTimeout(2_000);
  expect(workers).toEqual([]);
});

test("the notes line shows the facts' version and pending count", async ({ page }) => {
  const facts = readFacts(workspaceRoot(process.cwd()));
  await page.goto("/playground/", { waitUntil: "load" });
  const line = page.locator(".notes li").first();
  const text = ((await line.textContent()) ?? "").replace(/\s+/g, " ").trim();
  expect(text).toContain("This page evaluates @qadi/core built from main.");
  await expect(page.locator("#trace-h")).toHaveText("Trace · developer view");
  await expect(page.locator("#trace")).toHaveAttribute("aria-label", "Trace · developer view");
  if (facts.pendingChanges === 0) {
    expect(text).toContain(`main matches npm ${facts.version}.`);
    await expect(line.locator("a")).toHaveCount(0);
  } else {
    const noun = facts.pendingChanges === 1 ? "pending change" : "pending changes";
    expect(text).toContain(`The last npm release is ${facts.version};`);
    const link = line.locator("a");
    await expect(link).toHaveAttribute("href", CHANGESET_FOLDER_URL);
    expect(((await link.textContent()) ?? "").replace(/\s+/g, " ").trim()).toBe(`${facts.pendingChanges} ${noun}`);
    expect(text).toContain("will ship in the next release.");
  }
});

test("the landing page starts no worker and loads no script holding Effect", async ({ page }) => {
  const workers: Array<string> = [];
  const bodies: Array<Promise<{ readonly url: string; readonly body: string }>> = [];
  page.on("worker", (worker) => workers.push(worker.url()));
  page.on("response", (response) => {
    const path = new URL(response.url()).pathname;
    if (path.includes("/_astro/") && path.endsWith(".js")) {
      bodies.push(response.text().then((body) => ({ url: response.url(), body })));
    }
  });
  await page.goto("/", { waitUntil: "load" });
  await page.waitForLoadState("networkidle");
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await page.waitForTimeout(1_000);
  const scripts = await Promise.all(bodies);
  console.log(`landing: read ${scripts.length} _astro scripts`);
  expect(scripts.length).toBeGreaterThan(0);
  expect(workers).toEqual([]);
  expect(
    scripts.filter((script) => EFFECT_FINGERPRINTS.some((fingerprint) => script.body.includes(fingerprint))).map((script) => script.url),
  ).toEqual([]);
});
