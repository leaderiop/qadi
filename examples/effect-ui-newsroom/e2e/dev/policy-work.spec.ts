/**
 * The policy-work dock of the development build (ADR-QD-247, DVPOL-01 to DVPOL-05).
 *
 * Pins, the exported test, the policy diff, coverage and the remedies grant's limit, each observed in Chromium
 * on the page a host application serves. The dock decides nothing here: every claim is a sentence or a mark the
 * dock draws, found by role or by the test id its component owns.
 *
 * Signing in is `page.request.post("/session", ...)`, which fills the cookie jar the page uses. A pin is kept in
 * the browser's `localStorage` under the eager mount, and each test has its own browser context, so no pin
 * outlives its test.
 */
import { expect, test } from "@playwright/test";
import type { Locator, Page } from "@playwright/test";
import { karimPoliticsDraft } from "../../src/domain/articles.ts";
import type { Persona } from "../../src/domain/users.ts";

const ARTICLE = `/articles/${karimPoliticsDraft.id}`;

const signIn = async (page: Page, user: Persona): Promise<void> => {
  expect((await page.request.post("/session", { data: { user } })).status()).toBe(204);
};

/** The development page's pill, then the open dock. */
const openDock = async (page: Page): Promise<Locator> => {
  await page.goto(ARTICLE);
  return await openedDock(page);
};

/** Opens the dock on the page that is loaded. */
const openedDock = async (page: Page): Promise<Locator> => {
  await expect(page.locator('button[data-focus="pill"]')).toBeVisible({ timeout: 20_000 });
  await page.locator('button[data-focus="pill"]').click();
  const dock = page.getByRole("region", { name: "Qadi devtools" });
  await expect(dock).toBeVisible();
  return dock;
};

/** The panel of a tab, after the tab is pressed. */
const panelOf = async (dock: Locator, tab: string | RegExp, panel: string | RegExp): Promise<Locator> => {
  await dock.getByRole("tab", { name: tab }).click();
  const shown = dock.getByRole("tabpanel", { name: panel });
  await expect(shown).toBeVisible();
  return shown;
};

/** The Simulator, asked whether an editor may publish, and the question pinned. Answers the pin's label. */
const pinEditorPublish = async (dock: Locator): Promise<string> => {
  const simulator = await panelOf(dock, "Simulator", "Simulator");
  await simulator.getByTestId("qadi-simulator-policy").selectOption({ label: "publishArticle" });
  await simulator.getByTestId("qadi-subject-id").fill("omar");
  await simulator.getByLabel("Add roles").fill("editor");
  await simulator.getByLabel("Add roles").press("Enter");
  await simulator.getByTestId("qadi-action").fill("publish");
  await simulator.getByTestId("qadi-simulator-pin").click();
  const pins = await panelOf(dock, /^Pins/, /^Pins/);
  const card = pins.getByTestId("qadi-pin");
  await expect(card).toHaveCount(1);
  return (await card.locator(".qd-strong").first().innerText()).trim();
};

test.describe("policy work in the Effect UI newsroom's development dock", () => {
  test("a pin made in the Simulator survives a page reload", async ({ page }) => {
    await signIn(page, "editor");
    const dock = await openDock(page);
    const label = await pinEditorPublish(dock);
    expect(label).toBe("omar · publish · no resource");

    await page.reload();
    const reopened = await openedDock(page);
    const pins = await panelOf(reopened, /^Pins/, /^Pins/);
    await expect(pins.getByTestId("qadi-pin")).toHaveCount(1);
    await expect(pins.getByTestId("qadi-pin").first()).toContainText(label);
  });
});
