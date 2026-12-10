/**
 * Locators and gestures for the dock of the development build, shared by the specs under `e2e/dev/` that work the Access and
 * Sandbox tabs.
 *
 * The dock draws in an open shadow root, which Playwright's role and CSS engines pierce. Not a spec file: `testMatch` takes
 * only `*.spec.ts`.
 */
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
