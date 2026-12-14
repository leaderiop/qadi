/**
 * The cross-host pass: every tab of the dock once, by keyboard, through `devtoolsMount`, with the axe scan at each (DVVER-01,
 * DVVER-02; ADR-QD-251; INV-QD-517).
 *
 * The island is one mount whatever the host, and the plain page carries the every-tab journeys; this pass shows the Effect UI
 * wrapper hands the same dock to an Effect UI page, in both of the newsroom's builds. In the `development` project it runs with
 * `effect/ui`'s development checks on, so a check the mounted dock trips fails the journey's console read.
 *
 * The editor, who holds `devtools:read`, opens the politics draft (read, never published) and the dock by the toggle chord: in
 * production the page is Dormant until the chord's probe of the diagnostics route answers 200, in development the eager mount has
 * drawn the pill at load. From the selected Log tab, ArrowRight walks `TAB_ORDER` to Guards, each press judged by `step` and
 * each tab scanned in both schemes. The caller runs `finish`, after whatever its build asserts beyond the pass.
 *
 * Not a spec file: Playwright's `testMatch` takes only `*.spec.ts` and `*.test.ts`.
 */
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { karimPoliticsDraft } from "../../src/domain/articles.ts";
import type { Journey } from "./Journey.ts";
import { startJourney } from "./Journey.ts";
import { TAB_NAMES, TOGGLE_CHORD, dockRegion, onSectionTab, tabShown } from "./Keys.ts";
import { pageAdopted } from "./Waits.ts";

/** The article the pass opens: a draft the editor may read and publish, which the pass only reads. */
export const CROSS_HOST_ARTICLE = `/articles/${karimPoliticsDraft.id}`;

/**
 * Loads the article for the editor with the judge installed, Tabs once into the page, and opens the dock with the chord, focus on
 * the selected Log tab.
 */
export const openByChord = async (page: Page, path: string): Promise<Journey> => {
  const journey = await startJourney(page);
  expect((await page.request.post("/session", { data: { user: "editor" } })).status()).toBe(204);
  await page.goto(path);
  await expect(page.getByTestId("publish-button")).toBeVisible({ timeout: 20_000 });
  const production = test.info().project.name === "chromium";
  if (production) await pageAdopted(page);
  else await expect(page.locator('button[data-focus="pill"]')).toBeVisible({ timeout: 20_000 });

  await page.keyboard.press("Tab");
  await journey.step("the page's first control", { root: "host" });

  // In production the chord's probe and the dock's chunk take their time, and a chord pressed while either is in flight is
  // ignored: the chord is pressed again only while no dock shows, so it never closes the dock it opened.
  await expect(async () => {
    if ((await dockRegion(page).count()) === 0) await page.keyboard.press(TOGGLE_CHORD);
    await expect(dockRegion(page)).toBeVisible({ timeout: 2_000 });
  }).toPass({ timeout: 20_000 });
  await tabShown(page, "Log");
  await onSectionTab(page, "Log");
  await journey.step("the selected Log tab after the chord");
  return journey;
};

/** The pass: the dock opened by the chord, then every section tab by ArrowRight, judged and scanned at each. */
export const crossHostPass = async (page: Page): Promise<Journey> => {
  const journey = await openByChord(page, CROSS_HOST_ARTICLE);
  const [first, ...rest] = TAB_NAMES;
  await journey.scanned(`the ${first ?? ""} tab`);
  for (const name of rest) {
    await page.keyboard.press("ArrowRight");
    await onSectionTab(page, name);
    await journey.step(`ArrowRight to ${name}`);
    await tabShown(page, name);
    await journey.scanned(`the ${name} tab`);
  }
  return journey;
};
