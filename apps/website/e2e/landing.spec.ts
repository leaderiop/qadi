import { readFileSync } from "node:fs";
import * as Effect from "effect/Effect";
import { runSql } from "../src/playground/engine.js";
import { presetTexts } from "../src/playground/view.js";
import { countWord, groups, whenNotToUse } from "../src/data/compare.js";
import {
  curatedFeatures,
  curatedModels,
  curatedPackageNames,
  features as allFeatures,
  modelCount,
  pageSections,
  slugOf,
  surfacePresetId,
} from "../src/data/landing-content.js";
import { readFacts, workspaceRoot } from "../../../scripts/lib/website-facts.mjs";
import { expect, test } from "./fixtures.ts";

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
const surfacePreset = presets.find((preset) => preset.id === surfacePresetId);
if (surfacePreset === undefined) throw new Error(`no preset ${surfacePresetId}`);

/** The engine's own answer for the panel's preset, computed in Node. */
const engineAnswer = async () => {
  const texts = presetTexts(surfacePreset);
  const outcome = await Effect.runPromise(
    runSql({ policy: texts.policy, subject: texts.subject, action: texts.action, dialect: "postgres" }),
  );
  if (outcome._tag !== "Compiled") throw new Error(`the preset did not compile: ${outcome._tag}`);
  return outcome;
};

test("LAND-06: section 02 holds the policy and three labelled, focusable code columns", async ({ page }) => {
  await page.goto("/", { waitUntil: "load" });
  const panel = page.locator("#surfaces");
  await expect(panel.getByRole("heading", { level: 2 })).toHaveText("Write the rule once");
  await expect(panel).toContainText(`policy · ${surfacePresetId}`);
  for (const label of ["route · @qadi/http", "component · @qadi/react", "query · @qadi/core, @qadi/predicate-sql"]) {
    await expect(panel).toContainText(label);
  }
  for (const name of ["Policy", "Route guard code", "Component code", "Query code"]) {
    const region = panel.getByRole("region", { name });
    await expect(region).toHaveAttribute("tabindex", "0");
  }
  await expect(panel.getByRole("region", { name: "Policy" })).toContainText("editOwnDraft");
  await expect(panel.getByRole("region", { name: "Route guard code" })).toContainText("addGuardedRoute(");
  await expect(panel.getByRole("region", { name: "Component code" })).toContainText("<Can");
  await expect(panel.getByRole("region", { name: "Query code" })).toContainText("compileSql(");
});

test("LAND-06: the fragment and its parameters on the page are the engine's answer for the preset", async ({ page }) => {
  const answer = await engineAnswer();
  await page.goto("/", { waitUntil: "load" });
  await expect(page.locator("#surface-sql-text")).toHaveText(answer.text);
  const params = await page.locator("#surface-sql-params li").allTextContents();
  expect(params).toStrictEqual(answer.params.map((value) => JSON.stringify(value)));
  // The values travel beside the text and are never written into it.
  for (const value of answer.params) expect(answer.text).not.toContain(String(value));
});

test("LAND-06: the panel's link opens the playground on the same preset", async ({ page }) => {
  await page.goto("/", { waitUntil: "load" });
  await page.locator("#surfaces").getByRole("link", { name: "Open this policy in the playground" }).click();
  await expect(page).toHaveURL(new RegExp(`/playground/#preset=${surfacePresetId}$`));
  await expect(page.locator("#preset")).toHaveValue(surfacePresetId);
});

test("LAND-06: at 320 px nothing of section 02 is wider than the window and a code block scrolls inside itself", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto("/", { waitUntil: "load" });
  const widths = await page.locator("#surfaces").evaluate((section) => {
    const outside = [...section.querySelectorAll("*")].filter((el) => el.closest(".code-region") === null);
    return {
      overflowing: outside.filter((el) => el.getBoundingClientRect().right > window.innerWidth).map((el) => el.tagName),
      regions: [...section.querySelectorAll(".code-region")].map((el) => ({
        client: el.clientWidth,
        scroll: el.scrollWidth,
      })),
    };
  });
  expect(widths.overflowing).toStrictEqual([]);
  for (const region of widths.regions) expect(region.client).toBeLessThanOrEqual(320);
  expect(widths.regions.some((region) => region.scroll > region.client)).toBe(true);
});

test("LAND-04: section 04 says no Effect knowledge is needed and still states the peer range", async ({ page }) => {
  const facts = readFacts(workspaceRoot(process.cwd()));
  await page.goto("/", { waitUntil: "load" });
  const callout = page.locator("#packages #promise-path");
  await expect(callout.getByRole("heading", { level: 3 })).toHaveText("No Effect knowledge needed");
  await expect(callout).toContainText(`effect@${facts.effectPeer} is still a peer dependency you install`);
  await expect(callout).toContainText("A denial resolves; a failure rejects.");
  const sample = callout.getByRole("region", { name: "Promise sample" });
  await expect(sample).toHaveAttribute("tabindex", "0");
  await expect(sample).toContainText("makeQadi(EvaluationServicesNone)");
  const docs = callout.getByRole("link", { name: /@qadi\/promise docs/ });
  await expect(docs).toHaveAttribute("href", "/docs/packages/promise/");
  await docs.click();
  await expect(page).toHaveURL(/\/docs\/packages\/promise\/$/);
});

test("LAND-04: at 320 px the Promise callout stacks and its code scrolls inside itself", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto("/", { waitUntil: "load" });
  const callout = page.locator("#promise-path");
  const [text, code] = await callout.evaluate((el) => [...el.children].map((child) => child.getBoundingClientRect()));
  expect(code?.top).toBeGreaterThanOrEqual(text?.bottom ?? Infinity);
  const box = await callout.locator(".code-region").evaluate((el) => ({ client: el.clientWidth, scroll: el.scrollWidth }));
  expect(box.client).toBeLessThanOrEqual(320);
  expect(box.scroll).toBeGreaterThan(box.client);
});

test("LAND-02: the proof section tells the one-Schema story and links the post, which resolves", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/", { waitUntil: "load" });
  const proof = page.locator("#proof");
  await expect(proof.getByRole("heading", { level: 3, name: "Why one Schema" })).toBeVisible();
  const link = proof.getByRole("link", { name: "Read the full story" });
  await expect(link).toHaveAttribute("href", "/blog/introducing-qadi/");
  expect((await page.request.get("/blog/introducing-qadi/")).status()).toBe(200);
  expect((await proof.locator(".why-schema").boundingBox())?.height).toBeLessThanOrEqual(220);
});

test("LAND-02: the status section closes with Get started, Open the playground and GitHub, in that order", async ({ page }) => {
  await page.goto("/", { waitUntil: "load" });
  const hrefs = await page.locator("#status a").evaluateAll((links) => links.map((a) => a.getAttribute("href")));
  expect(hrefs.slice(-3)).toStrictEqual(["/docs/", "/playground/", "https://github.com/leaderiop/qadi"]);
  expect((await page.locator("#status a").allTextContents()).slice(-3)).toStrictEqual(["Get started", "Open the playground", "GitHub"]);
});

test("LAND-03: no section divider and no watermark star runs an animation", async ({ page }) => {
  await page.goto("/", { waitUntil: "load" });
  expect(await page.locator(".section-divider").count()).toBeGreaterThan(0);
  const running = await page.evaluate(
    () =>
      document
        .getAnimations()
        .map((animation) => (animation.effect instanceof KeyframeEffect ? animation.effect.target : null))
        .filter((target) => target?.closest(".section-divider, #status svg") != null).length,
  );
  expect(running).toBe(0);
});

test("LAND-03: section 01 is a landmark labelled by its h2, with its eyebrow at weight 600", async ({ page }) => {
  await page.goto("/", { waitUntil: "load" });
  const section = page.locator("section#problem");
  await expect(section).toHaveCount(1);
  const labelledBy = await section.getAttribute("aria-labelledby");
  expect(labelledBy).not.toBeNull();
  await expect(page.locator(`h2#${labelledBy}`)).toHaveText("Two representations of one thing will drift");
  const eyebrow = section.locator(".eyebrow");
  await expect(eyebrow).toHaveText("01 · the problem");
  await expect(eyebrow).toHaveCSS("font-weight", "600");
});

test("LAND-03: every pageSections entry is a landmark in order, labelled by an h2, and the rail lists the same ids", async ({
  page,
}) => {
  await page.goto("/", { waitUntil: "load" });
  const landmarks = await page.locator("section.landing-section").evaluateAll((sections) =>
    sections.map((section) => ({
      id: section.id,
      eyebrow: section.querySelector(".eyebrow")?.textContent ?? null,
      label: document.getElementById(section.getAttribute("aria-labelledby") ?? "")?.tagName ?? null,
    })),
  );
  expect(landmarks).toStrictEqual(
    pageSections.map(({ id, n, title }) => ({ id, eyebrow: `${n} · ${title}`, label: "H2" })),
  );
  const rail = await page.locator(".section-rail-dot").evaluateAll((dots) => dots.map((dot) => dot.getAttribute("data-section")));
  expect(rail).toStrictEqual(pageSections.map(({ id }) => id));
});

test("LAND-03: section 03 shows the curated features and models in order, every demo visible, no card focusable", async ({
  page,
}) => {
  await page.goto("/", { waitUntil: "load" });
  const ships = page.locator("#ships");
  await expect(ships.locator(".ship-card h3")).toHaveText(curatedFeatures.map((feature) => feature.title));
  await expect(ships.locator(".ship-demo")).toHaveText(curatedFeatures.map((feature) => feature.demo));
  for (const demo of await ships.locator(".ship-demo").all()) await expect(demo).toBeVisible();
  expect(await ships.locator(".ship-card[tabindex], .ship-card [tabindex]").count()).toBe(0);
  await expect(ships.locator(".ship-card h3 a").first()).toHaveAttribute("href", `/features/#${slugOf(curatedFeatures[0].title)}`);
  await expect(ships.locator(".model-pills a")).toHaveText(curatedModels);
  const hrefs = await ships.locator(".model-pills a").evaluateAll((links) => links.map((a) => a.getAttribute("href")));
  expect(hrefs).toStrictEqual(curatedModels.map((label) => `/models/#${slugOf(label.replace(/\*$/, ""))}`));
  expect(await ships.locator("button").count()).toBe(0);
});

test("LAND-03: the two All N links of section 03 carry the arrays' lengths and their index pages' targets", async ({ page }) => {
  await page.goto("/", { waitUntil: "load" });
  const ships = page.locator("#ships");
  const features = ships.getByRole("link", { name: /^All \d+ features/ });
  const models = ships.getByRole("link", { name: /^All \d+ models/ });
  await expect(features).toHaveText(new RegExp(`^All ${allFeatures.length} features`));
  await expect(features).toHaveAttribute("href", "/features/");
  await expect(models).toHaveText(new RegExp(`^All ${modelCount} models`));
  await expect(models).toHaveAttribute("href", "/models/");
  await features.click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Features");
});

test("LAND-03: section 04 shows the five packages in order, 'not yet on npm' exactly where the facts say so", async ({ page }) => {
  const facts = readFacts(workspaceRoot(process.cwd()));
  const unreleased = new Set(facts.packages.filter((p) => !p.released).map((p) => p.name));
  await page.goto("/", { waitUntil: "load" });
  const packages = page.locator("#packages");
  await expect(packages.locator(".pkgcard h3")).toHaveText(curatedPackageNames);
  for (const name of curatedPackageNames) {
    const card = packages.locator(".pkgcard", { has: page.getByRole("link", { name, exact: true }) });
    await expect(card.getByText("not yet on npm")).toHaveCount(unreleased.has(name) ? 1 : 0);
  }
  expect(await packages.locator("button").count()).toBe(0);
  const all = packages.getByRole("link", { name: /^All \d+ packages/ });
  await expect(all).toHaveText(new RegExp(`^All ${facts.packages.length} packages`));
  await expect(all).toHaveAttribute("href", "/packages/");
});

test("LAND-05: section 05 shows three categories, the first three situations and a link to /compare/", async ({ page }) => {
  await page.goto("/", { waitUntil: "load" });
  const sits = page.locator("#sits");
  await expect(sits.locator(".sits-group")).toHaveText(groups.map((group) => group.name));
  await expect(sits.locator(".not-fit > li > p:first-child")).toHaveText(whenNotToUse.slice(0, 3).map((item) => item.situation));
  const compare = sits.getByRole("link", { name: `Compare all ${countWord(groups.flatMap((group) => group.tools).length - 1)} tools` });
  await expect(compare).toHaveAttribute("href", "/compare/");
  await compare.click();
  await expect(page).toHaveURL(/\/compare\/$/);
});

test("LAND-03: the footer's explore anchors name sections that exist and its site links resolve", async ({ page }) => {
  await page.goto("/", { waitUntil: "load" });
  const footer = page.locator("footer");
  const explore = await footer.locator('a[href^="#"]').evaluateAll((links) => links.map((a) => a.getAttribute("href") ?? ""));
  expect(explore).toStrictEqual(["#status", "#problem", "#surfaces", "#packages", "#architecture", "#proof"]);
  for (const href of explore) await expect(page.locator(href)).toHaveCount(1);
  const site = await footer.locator('a[href^="/"]').evaluateAll((links) => links.map((a) => a.getAttribute("href") ?? ""));
  expect(site).toStrictEqual(["/docs/", "/features/", "/models/", "/packages/", "/compare/", "/blog/", "/compliance/"]);
  for (const href of site) expect((await page.request.get(href)).status()).toBe(200);
});

test("LAND-03: the landing logs no console error and raises no page error on load", async ({ page }) => {
  const problems: Array<string> = [];
  page.on("console", (message) => {
    if (message.type() === "error") problems.push(message.text());
  });
  page.on("pageerror", (error) => problems.push(error.message));
  await page.goto("/", { waitUntil: "load" });
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await page.waitForTimeout(500);
  expect(problems).toStrictEqual([]);
});
