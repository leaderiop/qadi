/**
 * The Qadi devtools dock in the Effect UI newsroom, in a real browser.
 *
 * The dock is mounted by `devtoolsMount` on one element of the app and draws inside an open shadow root,
 * which Playwright's role and CSS engines pierce. Three claims need an engine and a server: the dock reads the
 * server's decision stream as a subject who holds `devtools:read`, it states the refusal for one who does not,
 * and the Guards tab lists the page's `Can` gates.
 *
 * An Effect UI gate is headless: it has no node of its own, so the lens cannot outline it. The Guards tab
 * therefore lists each one as not locatable, with its reason, and this file asserts that listing and never
 * an outline.
 *
 * A signed-in page is made with `page.request.post("/session", ...)`, which fills the cookie jar the page uses.
 */
import { expect, test } from "@playwright/test";
import type { Locator, Page } from "@playwright/test";
import { karimPoliticsDraft } from "../src/domain/articles.ts";
import type { Persona } from "../src/domain/users.ts";

const ARTICLE = `/articles/${karimPoliticsDraft.id}`;

/** The default toggle chord, pressed by code, which Alt+Shift+Q on macOS does not change. */
const TOGGLE_CHORD = "Alt+Shift+KeyQ";

const signIn = async (page: Page, user: Persona): Promise<void> => {
  expect((await page.request.post("/session", { data: { user } })).status()).toBe(204);
};

/** The collapsed dock's pill: present once the island has mounted, whether or not the dock is open. */
const pill = (page: Page): Locator => page.locator('button[data-focus="pill"]');

/** The open dock. */
const dock = (page: Page): Locator => page.getByRole("region", { name: "Qadi devtools" });

/** Waits for the island to mount, then opens the dock with the toggle chord. */
const openDock = async (page: Page): Promise<void> => {
  await expect(pill(page)).toBeVisible();
  await page.keyboard.press(TOGGLE_CHORD);
  await expect(dock(page)).toBeVisible();
};

test.describe("the dock in the Effect UI newsroom", () => {
  test("the host element is empty on the server and the dock draws after the browser mounts it", async ({ page }) => {
    await signIn(page, "editor");
    const served = await (await page.request.get(ARTICLE)).text();
    // The server's markup carries the bare host element and nothing of the island.
    expect(served).toMatch(/<div data-testid="devtools-host"><\/div>/);
    expect(served).not.toContain("qadi-devtools");

    await page.goto(ARTICLE);
    await expect(pill(page)).toBeVisible();
    // The island's own host lives inside the element the app rendered.
    await expect(page.locator('[data-testid="devtools-host"] > *')).toHaveCount(1);
  });

  test("a subject who holds devtools:read reads the server's decisions in the Log", async ({ page }) => {
    await signIn(page, "editor");
    await page.goto(ARTICLE);
    await expect(page.getByTestId("publish-button")).toBeVisible();
    await openDock(page);

    // The page's startup re-check is a decision the server took and recorded, so the stream carries it.
    const grid = dock(page).getByRole("grid", { name: "Decisions" });
    await expect(grid).toBeVisible();
    await expect(dock(page).locator('[role="rowgroup"] [role="row"] .qd-col-env .qd-tag', { hasText: /^Server$/ }).first()).toBeVisible({
      timeout: 15_000,
    });
  });

  test("a subject without devtools:read reads the Refused explanation, not a blank log", async ({ page }) => {
    await signIn(page, "reporter");
    await page.goto(ARTICLE);
    await openDock(page);
    await expect(dock(page).getByRole("region", { name: "The decision stream refused this viewer (403)." })).toBeVisible({
      timeout: 15_000,
    });
  });

  test("the Guards tab lists each Can as not locatable, with its reason, and the lens draws no box for it", async ({ page }) => {
    await signIn(page, "editor");
    await page.goto(ARTICLE);
    await expect(page.getByTestId("publish-button")).toBeVisible();
    await openDock(page);

    await dock(page).getByRole("tab", { name: "Guards" }).click();
    const instances = dock(page).getByTestId("qadi-instance");
    await expect(instances.first()).toBeVisible({ timeout: 15_000 });
    // Every gate the page mounted is listed, each a `Can`, each with the lens's own reason and none with a node.
    const count = await instances.count();
    expect(count).toBeGreaterThan(0);
    for (let index = 0; index < count; index += 1) {
      const row = instances.nth(index);
      await expect(row).toContainText("Can");
      await expect(row.getByTestId("qadi-instance-unlocatable")).toHaveText("not locatable: headless, it has no node of its own");
    }
    // No question has a guard to point at, so the highlight control says so and stays inert.
    await expect(dock(page).getByTestId("qadi-highlight").first()).toHaveAttribute("aria-disabled", "true");

    // Turning the lens on outlines nothing, because there is nothing to outline.
    await dock(page).getByRole("button", { name: "Lens" }).click();
    await expect(dock(page).getByRole("button", { name: "Lens" })).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator(".qd-lens-host [data-qadi-lens]")).toHaveCount(0);
  });
});
