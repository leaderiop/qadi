/**
 * Locators and gestures for the dock of the development build, shared by the specs under `e2e/dev/` that work the Access and
 * Sandbox tabs.
 *
 * The dock draws in an open shadow root, which Playwright's role and CSS engines pierce. Not a spec file: `testMatch` takes
 * only `*.spec.ts`.
 */
import { DECISIONS_ROUTE_PATH } from "@qadi/core";
import { expect } from "@playwright/test";
import type { Locator, Page } from "@playwright/test";
import { karimPoliticsDraft } from "../../src/domain/articles.ts";
import type { Persona } from "../../src/domain/users.ts";

/** The draft article whose page holds the guarded controls the specs read: its publish control and its `Your access` row. */
export const ARTICLE = `/articles/${karimPoliticsDraft.id}`;

/** Signs `user` in: the request fills the cookie jar the page uses. */
export const signIn = async (page: Page, user: Persona): Promise<void> => {
  expect((await page.request.post("/session", { data: { user } })).status()).toBe(204);
};

/** The open dock. */
export const dock = (page: Page): Locator => page.getByRole("region", { name: "Qadi devtools" });

/** The development page's pill, pressed, and the open dock. */
export const openDock = async (page: Page): Promise<Locator> => {
  await page.goto(ARTICLE);
  return await openedDock(page);
};

/** Opens the dock on the page that is loaded. */
export const openedDock = async (page: Page): Promise<Locator> => {
  await expect(page.locator('button[data-focus="pill"]')).toBeVisible({ timeout: 20_000 });
  await page.locator('button[data-focus="pill"]').click();
  await expect(dock(page)).toBeVisible();
  return dock(page);
};

/** The open dock's tab, found by its name's start (a tab may carry a count). */
export const tab = (page: Page, name: RegExp): Locator => dock(page).getByRole("tab", { name });

/** The Access tab's panel, after the tab is pressed. */
export const openAccess = async (page: Page): Promise<Locator> => {
  await tab(page, /^Access/).click();
  const panel = dock(page).getByTestId("qadi-access");
  await expect(panel).toBeVisible();
  return panel;
};

/** The Sandbox tab's panel, after the tab is pressed. */
export const openSandbox = async (page: Page): Promise<Locator> => {
  await tab(page, /^Sandbox/).click();
  const panel = dock(page).getByTestId("qadi-sandbox");
  await expect(panel).toBeVisible();
  return panel;
};

/** Types `text` into the Access form's chip input labelled `label` and presses Enter in it. */
export const addChip = async (page: Page, label: "Add action" | "Add resource", text: string): Promise<void> => {
  const input = dock(page).getByRole("textbox", { name: label, exact: true });
  await input.fill(text);
  await input.press("Enter");
};

/** The cookie-less read of both Web Storage areas of the page, as text: what a run is compared with before and after. */
export const storagesOf = (page: Page): Promise<{ readonly local: ReadonlyArray<readonly [string, string | null]>; readonly session: ReadonlyArray<readonly [string, string | null]> }> =>
  page.evaluate(() => {
    const entries = (area: Storage): ReadonlyArray<readonly [string, string | null]> =>
      Array.from({ length: area.length }, (_, index) => area.key(index) ?? "")
        .sort()
        .map((key) => [key, area.getItem(key)] as const);
    return { local: entries(localStorage), session: entries(sessionStorage) };
  });

/** The banner's region, drawn on the page's `body` outside the dock. */
export const banner = (page: Page): Locator => page.getByRole("region", { name: "Devtools sandbox" });

/** The banner's host element, whose box is what covers the page's top edge. */
export const bannerHost = (page: Page): Locator => page.locator(".qd-banner-host");

/**
 * Starts the sandbox as `subject` (the label of a candidate in the Sandbox tab's `Subject` select) on fixtures, from the
 * Sandbox tab. The newsroom's page knows its subject by key only, so `Yourself` is unavailable and a subject is always chosen.
 */
export const startAs = async (page: Page, subject: string): Promise<void> => {
  await openSandbox(page);
  await dock(page).getByTestId("qadi-sandbox-another").click();
  await dock(page).getByTestId("qadi-sandbox-subject").selectOption({ label: subject });
  await dock(page).getByTestId("qadi-sandbox-start").click();
  await expect(banner(page)).toBeVisible();
};

/** Counts the requests the page makes to the decisions route, from before the page's scripts run. */
export const watchDecisions = (page: Page): (() => number) => {
  let seen = 0;
  page.on("request", (request) => {
    if (new URL(request.url()).pathname === DECISIONS_ROUTE_PATH) seen += 1;
  });
  return () => seen;
};

/** The `Your access` row of the article page: what the `edit` gate renders now. */
export const editAnswer = (page: Page): Locator => page.locator("dl dd");
