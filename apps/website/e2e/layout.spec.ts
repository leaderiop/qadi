import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures.ts";

/** The width the UI-SPEC's backstops name: the narrowest phone the page promises to fit. */
test.use({ viewport: { width: 320, height: 700 } });

/** The page scrolls sideways when its document is wider than the window. */
const overflowX = (page: Page) =>
  page.evaluate(() => ({ scrollWidth: document.documentElement.scrollWidth, innerWidth: window.innerWidth }));

const expectNoSidewaysScroll = async (page: Page) => {
  const { scrollWidth, innerWidth } = await overflowX(page);
  expect(innerWidth).toBe(320);
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth);
};

/** A policy text the page builds itself, so a 60,000-character string never crosses the protocol. */
type Recipe = { readonly kind: "role"; readonly length: number } | { readonly kind: "allOf"; readonly levels: number };

const setPolicy = (page: Page, recipe: Recipe) =>
  page.evaluate((source) => {
    const element = document.getElementById("policy");
    if (!(element instanceof HTMLTextAreaElement)) throw new Error("#policy is not a textarea");
    element.value =
      source.kind === "role"
        ? `{"_tag":"HasRole","role":"${"a".repeat(source.length)}"}`
        : `${`{"_tag":"AllOf","policies":[`.repeat(source.levels)}{"_tag":"HasRole","role":"editor"}${`],"fieldStrategy":"Intersection"}`.repeat(source.levels)}`;
    element.dispatchEvent(new Event("input", { bubbles: true }));
  }, recipe);

test("the page does not scroll sideways at 320px, and the textareas keep wrap=off", async ({ page }) => {
  await page.goto("/playground/", { waitUntil: "load" });
  await expectNoSidewaysScroll(page);
  for (const id of ["policy", "subject", "resource"]) {
    await expect(page.locator(`#${id}`)).toHaveAttribute("wrap", "off");
  }
});

test("a 60,000-character policy and engine message wrap or scroll inside their own boxes", async ({ page }) => {
  await page.goto("/playground/", { waitUntil: "load" });
  await setPolicy(page, { kind: "role", length: 60_000 });
  await page.locator("#run").click();
  const verdict = page.locator("#verdict");
  await expect(verdict).toHaveAttribute("data-state", "deny");

  await expectNoSidewaysScroll(page);
  // The textarea scrolls inside itself.
  const policy = await page.locator("#policy").evaluate((element) => ({
    scrollWidth: element.scrollWidth,
    clientWidth: element.clientWidth,
  }));
  expect(policy.scrollWidth).toBeGreaterThan(policy.clientWidth);
  // The card's engine text wraps: its computed rules say so and the card has no sideways overflow of its own.
  const engine = await verdict.locator(".engine-text").evaluate((element) => {
    const computed = getComputedStyle(element);
    return { whiteSpace: computed.whiteSpace, overflowWrap: computed.overflowWrap, length: element.textContent?.length ?? 0 };
  });
  expect(engine.whiteSpace).toBe("pre-wrap");
  expect(engine.overflowWrap).toBe("anywhere");
  expect(engine.length).toBeGreaterThan(60_000);
  const card = await verdict.evaluate((element) => ({ scrollWidth: element.scrollWidth, clientWidth: element.clientWidth }));
  expect(card.scrollWidth).toBeLessThanOrEqual(card.clientWidth);
  // The Explanation panel scrolls inside itself for the long line.
  const explanation = await page.locator("#explanation").evaluate((element) => ({
    scrollWidth: element.scrollWidth,
    clientWidth: element.clientWidth,
  }));
  expect(explanation.scrollWidth).toBeGreaterThan(explanation.clientWidth);
});

test("the longest preset title fits the select at 16px without widening the page", async ({ page }) => {
  await page.goto("/playground/", { waitUntil: "load" });
  await page.locator("#preset").selectOption("publish-needs-action");
  await expect(page.locator("#verdict")).toHaveAttribute("data-state", "deny");
  await expect(page.locator("#preset option:checked")).toHaveText("Publishing needs the publish action");
  const select = await page.locator("#preset").evaluate((element) => ({
    right: element.getBoundingClientRect().right,
    fontSize: getComputedStyle(element).fontSize,
    innerWidth: window.innerWidth,
  }));
  expect(select.right).toBeLessThanOrEqual(select.innerWidth);
  expect(select.fontSize).toBe("16px");
  await expectNoSidewaysScroll(page);
});

test("Run policy and Copy link sit side by side, 44px tall and unclipped", async ({ page }) => {
  await page.goto("/playground/", { waitUntil: "load" });
  const boxes = await page.evaluate(() =>
    ["run", "copy"].map((id) => {
      const element = document.getElementById(id);
      if (element === null) throw new Error(`#${id} is missing`);
      const box = element.getBoundingClientRect();
      return {
        id,
        top: box.top,
        height: box.height,
        left: box.left,
        right: box.right,
        scrollWidth: element.scrollWidth,
        clientWidth: element.clientWidth,
        innerWidth: window.innerWidth,
      };
    }),
  );
  const [run, copy] = boxes;
  if (run === undefined || copy === undefined) throw new Error("missing a button");
  expect(Math.abs(run.top - copy.top)).toBeLessThan(1);
  expect(run.right).toBeLessThanOrEqual(copy.left);
  for (const box of boxes) {
    expect(box.height).toBeGreaterThanOrEqual(44);
    expect(box.scrollWidth).toBeLessThanOrEqual(box.clientWidth);
    expect(box.left).toBeGreaterThanOrEqual(0);
    expect(box.right).toBeLessThanOrEqual(box.innerWidth);
  }
  await expectNoSidewaysScroll(page);
});

test("a 64-level AllOf Allow gives a Trace panel capped at 480px, scrollable and focusable", async ({ page }) => {
  await page.goto("/playground/", { waitUntil: "load" });
  await setPolicy(page, { kind: "allOf", levels: 64 });
  await page.locator("#run").click();
  await expect(page.locator("#verdict")).toHaveAttribute("data-state", "allow");

  const trace = page.locator("#trace");
  const box = await trace.evaluate((element) => ({
    height: element.getBoundingClientRect().height,
    scrollHeight: element.scrollHeight,
    clientHeight: element.clientHeight,
  }));
  expect(box.height).toBeLessThanOrEqual(480);
  expect(box.scrollHeight).toBeGreaterThan(box.clientHeight);
  await expect(trace).toHaveAttribute("tabindex", "0");
  await expect(trace).toHaveAttribute("role", "region");
  const heading = ((await page.locator("#trace-h").textContent()) ?? "").trim();
  expect(heading).not.toBe("");
  await expect(trace).toHaveAttribute("aria-label", heading);
  await expectNoSidewaysScroll(page);
});

test("the empty-state line wraps inside both panels at 320px, while real trace text keeps scrolling", async ({ page }) => {
  await page.goto("/playground/", { waitUntil: "load" });
  await page.locator("#policy").fill("");
  await page.locator("#run").click();
  await expect(page.locator("#verdict")).toHaveAttribute("data-state", "refused");
  for (const id of ["explanation", "trace"]) {
    const empty = page.locator(`#${id}`);
    await expect(empty).toHaveText("No decision was made, so there is nothing to show.");
    const box = await empty.evaluate((element) => ({
      scrollWidth: element.scrollWidth,
      clientWidth: element.clientWidth,
    }));
    expect(box.scrollWidth, id).toBeLessThanOrEqual(box.clientWidth);
  }
  await expectNoSidewaysScroll(page);

  // A decision's own text goes back to `white-space: pre`, so a long trace line scrolls inside its box.
  await page.locator("#policy").fill(`{"_tag":"HasRole","role":"${"a".repeat(400)}"}`);
  await page.locator("#run").click();
  await expect(page.locator("#verdict")).toHaveAttribute("data-state", "deny");
  expect(await page.locator("#explanation").evaluate((element) => getComputedStyle(element).whiteSpace)).toBe("pre");
  expect(await page.locator("#trace").evaluate((element) => getComputedStyle(element).whiteSpace)).toBe("pre");
});
