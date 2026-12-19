/**
 * The explaining dock of the development build (ADR-QD-246, DVEXP-01, DVEXP-02).
 *
 * A reader's publish is refused and recorded by the server. The editor, who holds `devtools:remedies`, opens the dock
 * on that denial: it opens on Why not, and `Verify remedies` ends with a verified remedy. The auditor holds
 * `devtools:read` and nothing else, so the server answers its remedies probe 403, and its dock shows why the decision
 * was denied and no remedy anywhere: not in Why not and not in the Simulator.
 *
 * Signing in is `page.request.post("/session", ...)`, which fills the cookie jar the page uses; a second sign-in
 * replaces the first, so one page-less request context holds the reader's attempt and the viewer's page is signed in
 * after it.
 */
import { expect, test } from "@playwright/test";
import type { Locator, Page } from "@playwright/test";
import { karimPoliticsDraft } from "../../src/domain/articles.ts";
import type { Persona } from "../../src/domain/users.ts";
import { REMEDY_STRINGS } from "../remedyStrings.ts";

const ARTICLE = `/articles/${karimPoliticsDraft.id}`;

const signIn = async (page: Page, user: Persona): Promise<void> => {
  expect((await page.request.post("/session", { data: { user } })).status()).toBe(204);
};

/** The reader attempts the publish only an editor may make: the server refuses it and records the denial. */
const readerIsRefused = async (page: Page): Promise<void> => {
  await signIn(page, "reader");
  expect((await page.request.post(`/api/articles/${karimPoliticsDraft.id}/publish`)).status()).toBe(403);
};

/** The development page's pill, then the open dock. */
const openDock = async (page: Page): Promise<Locator> => {
  await page.goto(ARTICLE);
  await expect(page.locator('button[data-focus="pill"]')).toBeVisible({ timeout: 20_000 });
  await page.locator('button[data-focus="pill"]').click();
  const dock = page.getByRole("region", { name: "Qadi devtools" });
  await expect(dock).toBeVisible();
  return dock;
};

/** Selects the recorded denial of the reader's publish: the reader's first DENY row of the Log. */
const selectDenial = async (dock: Locator): Promise<Locator> => {
  const row = dock.locator('[role="row"]', { hasText: /yasmine.*DENY/ }).first();
  await expect(row).toBeVisible({ timeout: 15_000 });
  await row.click();
  return dock.getByRole("tabpanel", { name: "Inspector" });
};

/** The text of the dock's whole shadow root, which `textContent` of the host does not reach. */
const dockText = (dock: Locator): Promise<string> =>
  dock.evaluate((region) => {
    const root = region.getRootNode();
    return root instanceof ShadowRoot ? (root.textContent ?? "") : (region.textContent ?? "");
  });

test.describe("the explaining dock on the Effect UI newsroom's development build", () => {
  test("the editor opens a recorded denial on Why not and verifies a remedy that would allow it", async ({ page }) => {
    await readerIsRefused(page);
    await signIn(page, "editor");
    const dock = await openDock(page);
    const inspector = await selectDenial(dock);

    // A denial opens on Why not, with its summary.
    await expect(dock.getByRole("tab", { name: "Why not", selected: true })).toBeVisible();
    await expect(inspector.getByTestId("qadi-whynot-summary")).toBeVisible();

    // The editor holds the remedies grant, so the section is there and a run ends with a verified row.
    await expect(inspector.getByTestId("qadi-whynot-remedies")).toBeVisible({ timeout: 15_000 });
    await inspector.getByRole("button", { name: "Verify remedies" }).click();
    await expect(inspector.getByText("✓ verified: this would allow").first()).toBeVisible({ timeout: 20_000 });
  });

  test("the auditor sees why the decision was denied and no remedy, in Why not or in the Simulator", async ({ page }) => {
    await readerIsRefused(page);
    await signIn(page, "auditor");
    // The server's own answer to the dock's probe: the reader-only viewer is refused.
    expect((await page.request.get("/__remedies")).status()).toBe(403);
    // The dock's own probe is the one answered 403 before the absence is asserted.
    const probed = page.waitForResponse((response) => new URL(response.url()).pathname === "/__remedies");
    const dock = await openDock(page);
    const inspector = await selectDenial(dock);

    await expect(dock.getByRole("tab", { name: "Why not", selected: true })).toBeVisible();
    await expect(inspector.getByTestId("qadi-whynot-summary")).toBeVisible();
    await expect(inspector.getByTestId("qadi-whynot-measured")).toBeVisible();
    expect((await probed).status()).toBe(403);
    await expect(inspector.getByTestId("qadi-whynot-remedies")).toHaveCount(0);
    const inWhyNot = await dockText(dock);
    for (const text of REMEDY_STRINGS) expect(inWhyNot, `Why not holds "${text}"`).not.toContain(text);

    // The Simulator: a what-if run adds no remedy either.
    await dock.getByRole("tab", { name: "Simulator" }).click();
    const simulator = dock.getByRole("tabpanel", { name: "Simulator" });
    await expect(simulator).toBeVisible();
    await simulator.getByTestId("qadi-simulator-sweep").click();
    await expect(simulator.getByTestId("qadi-whatif")).toBeVisible();
    const inSimulator = await dockText(dock);
    for (const text of REMEDY_STRINGS) expect(inSimulator, `the Simulator holds "${text}"`).not.toContain(text);
  });
});
