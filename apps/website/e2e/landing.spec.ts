import { readFileSync } from "node:fs";
import type { Locator, Page } from "@playwright/test";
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
import { expect, test, withoutHitArea44 } from "./fixtures.ts";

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
  await expect(page.locator(`h2#${labelledBy}`)).toHaveText("Where access rules go wrong");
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

test("LAND-03: section 04's cards reveal in reading order, each a step after the one before", async ({ page }) => {
  await page.goto("/", { waitUntil: "load" });
  const delays = await page.locator("#packages .pkgcard").evaluateAll((cards) => cards.map((card) => parseFloat((card as HTMLElement).style.animationDelay)));
  expect(delays).toHaveLength(curatedPackageNames.length);
  expect(delays).toEqual(delays.map((_, i) => Math.round(i * 7) / 100));
});

test("LAND-05: section 05 shows three categories, the first three situations and a link to /compare/", async ({ page }) => {
  await page.goto("/", { waitUntil: "load" });
  const sits = page.locator("#sits");
  await expect(sits.locator(".sits-group")).toHaveText(groups.map((group) => group.name));
  // Oso is named with the archived qualifier here as on /compare/, where its column says it.
  await expect(sits.locator(".sits-card p")).toContainText([/Oso library \(archived\)/]);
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

test("LAND-01: the h1 states the outcome, carries no fade-in and is never transparent", async ({ page }) => {
  await page.goto("/", { waitUntil: "load" });
  const h1 = page.getByRole("heading", { level: 1 });
  await expect(h1).toHaveText("Write an access rule once. Your API, UI and queries follow it.");
  expect(await h1.getAttribute("class")).not.toContain("hero-in");
  await expect(h1).toHaveCSS("opacity", "1");
  await expect(h1).toHaveCSS("animation-name", "none");
  await expect(page).toHaveTitle("Qadi — Effect-native authorization for TypeScript");
});

test("LAND-01: the lead states the peer range from the facts, and the actions run in order", async ({ page }) => {
  const facts = readFacts(workspaceRoot(process.cwd()));
  await page.goto("/", { waitUntil: "load" });
  const lead = page.locator(".hero-grid p").first();
  await expect(lead).toContainText("Qadi is Effect-native authorization for TypeScript.");
  await expect(lead).toContainText(`effect@${facts.effectPeer} as a peer dependency`);
  // The pre-1.0 clause renders exactly while the version's major is 0.
  if (facts.version.startsWith("0.")) await expect(lead).toContainText("it is pre-1.0, so the API may still move");
  const actions = page.locator(".hero-grid a").filter({ hasText: /Get started|Open the playground|GitHub/ });
  await expect(actions).toHaveText(["Get started", "Open the playground", "GitHub"]);
  const hrefs = await actions.evaluateAll((links) => links.map((a) => a.getAttribute("href")));
  expect(hrefs).toStrictEqual(["/docs/", "/playground/", "https://github.com/leaderiop/qadi"]);
  for (const path of ["/docs/", "/playground/"]) expect((await page.request.get(path)).status()).toBe(200);
  await expect(page.locator("#copy-install")).toBeVisible();
  await expect(page.getByText(facts.version.startsWith("0.") ? `v${facts.version} · pre-1.0` : `v${facts.version} · `)).toBeVisible();
});

const PROBLEMS = [
  "Checks scattered across handlers",
  "Denials nobody can explain",
  "Fields leaking",
  "The UI and the API disagreeing",
];

/** Reads section 01 and requires each statement's link to resolve: an in-page id, or a path and a fragment the target holds. */
const expectProblemsIntact = async (page: Page) => {
  await page.goto("/", { waitUntil: "load" });
  const cards = page.locator("#problem .problem-card");
  await expect(cards.locator("h3")).toHaveText(PROBLEMS);
  await expect(cards.locator("a")).toHaveCount(4);
  const hrefs = await cards.locator("a").evaluateAll((links) => links.map((a) => a.getAttribute("href") ?? ""));
  expect(hrefs).toStrictEqual(["#surfaces", "/playground/", `/features/#${slugOf("Field-level projection")}`, "#surfaces"]);
  for (const href of hrefs) {
    if (href.startsWith("#")) {
      await expect(page.locator(href)).toHaveCount(1);
      continue;
    }
    const [path, fragment] = href.split("#");
    const response = await page.request.get(path ?? "/");
    expect(response.status()).toBe(200);
    if (fragment !== undefined) expect(await response.text()).toContain(`id="${fragment}"`);
  }
};

test.describe("LAND-02: section 01 without scripts", () => {
  test.use({ javaScriptEnabled: false });

  test("holds the four statements in order and every link's target exists", async ({ page }) => {
    await expectProblemsIntact(page);
  });
});

test.describe("LAND-02: section 01 under reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("holds the four statements in order and every link's target exists", async ({ page }) => {
    await expectProblemsIntact(page);
    expect(
      await page.locator("#problem").evaluate((section) => section.getAnimations({ subtree: true }).filter((a) => a.playState === "running").length),
    ).toBe(0);
  });
});

test("LAND-03: section 06 has both chips at rest and no pause control", async ({ page }) => {
  await page.goto("/", { waitUntil: "load" });
  const api = page.locator("#api");
  await expect(api.getByText("reporting: decide · check")).toBeVisible();
  await expect(api.getByText("enforcing: assert · enforce · enforceProjected · filter")).toBeVisible();
  expect(await api.locator("button").count()).toBe(0);
  const before = await api.locator("span", { hasText: /^reporting:/ }).evaluate((el) => getComputedStyle(el).color);
  await page.waitForTimeout(3500);
  expect(await api.locator("span", { hasText: /^reporting:/ }).evaluate((el) => getComputedStyle(el).color)).toBe(before);
});

test("LAND-01: a clipboard that refuses shows copy failed in the button and the status region, and the command stays text", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Clipboard.prototype.writeText = () => Promise.reject(new Error("denied"));
  });
  await page.goto("/", { waitUntil: "load" });
  await page.locator("#copy-install").click();
  await expect(page.locator("#copy-install")).toHaveText("copy failed");
  await expect(page.locator("#copy-install-status")).toHaveText("Copy failed");
  const command = page.getByText("pnpm add @qadi/core effect", { exact: true });
  await expect(command).toBeVisible();
  expect(await command.evaluate((el) => getComputedStyle(el).userSelect)).not.toBe("none");
});

test("LAND-01: a clipboard that accepts receives exactly the command the page shows, and the button says copied", async ({ page }) => {
  await page.addInitScript(() => {
    const received: Array<string> = [];
    Object.assign(window, { received });
    Clipboard.prototype.writeText = (text: string) => {
      received.push(text);
      return Promise.resolve();
    };
  });
  await page.goto("/", { waitUntil: "load" });
  const shown = (await page.locator("#install-cmd").textContent())?.trim();
  expect(shown).toBeTruthy();
  await page.locator("#copy-install").click();
  await expect(page.locator("#copy-install")).toHaveText("copied ✓");
  await expect(page.locator("#copy-install-status")).toHaveText("Install command copied to clipboard");
  expect(await page.evaluate(() => (window as unknown as { received: Array<string> }).received)).toStrictEqual([shown]);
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

// The five tests below locate by structure and visible text, not by hooks the fixes added, so each fails on the page
// before its fix for the reason it names.
test("UI 134: the proof section's bars are percentages of 100 and the step count is a figure with no bar", async ({ page }) => {
  await page.goto("/", { waitUntil: "load" });
  await page.waitForTimeout(1500);
  const rows = await page.locator("#proof .proof-grid > div").evaluateAll((cells) =>
    cells.map((cell) => {
      const track = cell.children[1];
      const fill = track?.firstElementChild;
      return {
        value: cell.querySelectorAll("span")[1]?.textContent ?? "",
        fill: track === undefined || fill == null ? null : fill.getBoundingClientRect().width / track.getBoundingClientRect().width,
      };
    }),
  );
  expect(rows).toHaveLength(3);
  for (const row of rows.slice(0, 2)) expect(row.fill).toBeCloseTo(Number.parseInt(row.value, 10) / 100, 2);
  expect(rows[2]).toMatchObject({ fill: null });
  expect(Number.isInteger(Number(rows[2]?.value))).toBe(true);
});

for (const width of [1440, 390]) {
  test(`UI 134: at ${width}px no package card description is cut off`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/", { waitUntil: "load" });
    const cut = await page.locator("#packages .pkgcard p").evaluateAll((paragraphs) =>
      paragraphs.filter((p) => p.scrollHeight > p.clientHeight).map((p) => p.textContent),
    );
    expect(cut).toStrictEqual([]);
  });
}

test("UI 134: the API table's two call colours are a legend, each chip in the colour of the calls it names", async ({ page }) => {
  await page.goto("/", { waitUntil: "load" });
  const colorOf = (locator: Locator) => locator.first().evaluate((el) => getComputedStyle(el).color);
  const api = page.locator("#api");
  const reporting = await colorOf(api.locator("span", { hasText: /^reporting:/ }));
  const enforcing = await colorOf(api.locator("span", { hasText: /^enforcing:/ }));
  expect(reporting).not.toBe(enforcing);
  const callCell = (call: string) => api.locator(`tr.api-row:has(td:text-is("${call}")) td:first-child`);
  for (const call of ["decide", "check"]) expect(await colorOf(callCell(call))).toBe(reporting);
  for (const call of ["assert", "enforce", "enforceProjected", "filter"]) expect(await colorOf(callCell(call))).toBe(enforcing);
});

test("UI 134: at 1440 the playground link sits under the route and component code, beside the query column", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/", { waitUntil: "load" });
  const columns = page.locator("#surfaces .surface-col");
  const link = await page.locator("#surfaces").getByRole("link", { name: /Open this policy in the playground/ }).boundingBox();
  const route = await columns.nth(0).boundingBox();
  const query = await columns.nth(2).boundingBox();
  if (link === null || route === null || query === null) throw new Error("no box");
  expect(link.x + link.width).toBeLessThanOrEqual(query.x);
  expect(link.y).toBeGreaterThanOrEqual(route.y + route.height - 1);
  expect(link.y + link.height).toBeLessThanOrEqual(query.y + query.height + 1);
});

test("UI 134: at 1440 the status card is only as tall as its text and the actions sit under it, beside the facts", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/", { waitUntil: "load" });
  const text = await page.locator("#status .status-grid > div").nth(0).boundingBox();
  const facts = await page.locator("#status .status-grid > div").nth(1).boundingBox();
  const cta = await page.locator("#status").getByText("Read the source, check the gates yourself").locator("..").boundingBox();
  if (text === null || cta === null || facts === null) throw new Error("no box");
  expect(text.height).toBeLessThan(facts.height - 40);
  expect(cta.y).toBeGreaterThanOrEqual(text.y + text.height);
  expect(cta.x + cta.width).toBeLessThanOrEqual(facts.x);
});

test("UI 134: the rail's dots, the card title links and the model pills each have a 44px hit area", async ({ page }) => {
  // A section still sliding in sits at a fraction of a pixel, which can tip a point into the next row's 44px.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/", { waitUntil: "load" });
  expect(await withoutHitArea44(page.locator(".section-rail-dot"))).toStrictEqual([]);
  expect(await withoutHitArea44(page.locator("#ships .ship-card h3 a"))).toStrictEqual([]);
  expect(await withoutHitArea44(page.locator("#packages .pkgcard h3 a"))).toStrictEqual([]);
  expect(await withoutHitArea44(page.locator("#ships .model-pills a"))).toStrictEqual([]);
});

test.describe("UI 134 at 390px", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("the card title links and the model pills have a 44px hit area, and the rail is gone", async ({ page }) => {
    // As above: measured at rest.
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/", { waitUntil: "load" });
    await expect(page.locator(".section-rail")).toBeHidden();
    expect(await withoutHitArea44(page.locator("#ships .ship-card h3 a"))).toStrictEqual([]);
    expect(await withoutHitArea44(page.locator("#packages .pkgcard h3 a"))).toStrictEqual([]);
    expect(await withoutHitArea44(page.locator("#ships .model-pills a"))).toStrictEqual([]);
  });
});

test("DEVX-02: section 08 ends with one link to the devtools showcase, 44px tall and outside the animated region", async ({
  page,
}) => {
  for (const width of [360, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/", { waitUntil: "load" });
    const section = page.locator("#architecture");
    const link = section.getByRole("link", { name: "See a denial debugged in the devtools", exact: true });
    await expect(link).toHaveAttribute("href", "/docs/devtools-showcase/");
    await expect(section.locator('a[href="/docs/devtools-showcase/"]')).toHaveCount(1);
    expect(await link.evaluate((el) => el.closest("[data-animated-region]") === null)).toBe(true);
    expect((await link.boundingBox())?.height).toBeGreaterThanOrEqual(44);
    // The pause control is the section's last control before the link; the diagram between them takes no focus.
    await section.getByRole("button").last().focus();
    await page.keyboard.press("Tab");
    await expect(link).toBeFocused();
    await expect(link).toHaveCSS("outline-style", "solid");
    await expect(link).toHaveCSS("outline-width", "2px");
  }
});

test("DEVX-02: at 320px the showcase link's arrow follows its text", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await page.goto("/", { waitUntil: "load" });
  const gap = await page.locator('#architecture a[href="/docs/devtools-showcase/"]').evaluate((link) => {
    const arrow = link.querySelector('[aria-hidden="true"]')!;
    const text = document.createTreeWalker(link, NodeFilter.SHOW_TEXT).nextNode()!;
    const range = document.createRange();
    range.selectNodeContents(text);
    const lastLine = [...range.getClientRects()].at(-1)!;
    const box = arrow.getBoundingClientRect();
    return { across: box.left - lastLine.right, sameLine: box.top < lastLine.bottom && box.bottom > lastLine.top };
  });
  expect(gap.sameLine).toBe(true);
  expect(gap.across).toBeLessThanOrEqual(24);
});
