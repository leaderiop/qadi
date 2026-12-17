/**
 * The Qadi devtools dock in the Effect UI newsroom, in a real browser, on the production build.
 *
 * The dock is mounted by `devtoolsMount` on one element of the app and draws inside an open shadow root,
 * which Playwright's role and CSS engines pierce. The server runs with the production deployment, so the page's
 * dock is the on-demand one (ADR-QD-245, DVPRE-04): Dormant at load, it asks `/__diagnostics` when the chord is
 * pressed and loads the dock only on a 200, which a subject holding `devtools:read` gets and any other does not.
 * Four claims need an engine and a server: the page is Dormant until the chord, the dock reads the server's
 * decision stream for a subject who holds `devtools:read`, a subject who does not gets no dock and no dock code
 * (DVPRE-03), and the page's globals are the same before the chord and after the load or the refusal.
 *
 * A production server mounts no remedies route (its `allowInProduction` names the decisions and the diagnostics only,
 * ADR-QD-246), so even the editor, who holds the grant, is shown no remedy on a production page.
 *
 * A production build makes no gate registry, so the Guards tab says there is none; an Effect UI gate is headless,
 * and a development build's registry lists each one as not locatable, which `packages/devtools-ui` pins.
 *
 * A signed-in page is made with `page.request.post("/session", ...)`, which fills the cookie jar the page uses.
 */
import { dockText } from "@qadi/devtools";
import { expect, test } from "@playwright/test";
import type { Locator, Page } from "@playwright/test";
import { karimPoliticsDraft } from "../src/domain/articles.ts";
import type { Persona } from "../src/domain/users.ts";
import { REMEDY_STRINGS } from "./remedyStrings.ts";
import { pageAdopted, quietFor } from "./support/Waits.ts";

const ARTICLE = `/articles/${karimPoliticsDraft.id}`;

/** The default toggle chord, pressed by code, which Alt+Shift+Q on macOS does not change. */
const TOGGLE_CHORD = "Alt+Shift+KeyQ";

/** The string the dock's renderer writes into the DOM it builds, which only the dock's own chunk may hold. */
const SENTINEL = "qadi-dock-renderer";

/** The build marker the live sandbox controller writes into the page, which only a development build may carry (INV-QD-501). */
const SANDBOX_LIVE = "qadi-sandbox-live";

/** The Sandbox tab's whole panel in a production build. */
const PRODUCTION_SENTENCE = "The sandbox is available in development builds only.";

/** The diagnostics route the chord probes. */
const PROBE = "/__diagnostics";

const signIn = async (page: Page, user: Persona): Promise<void> => {
  expect((await page.request.post("/session", { data: { user } })).status()).toBe(204);
};

/** The collapsed dock's pill: a production page draws none before the dock has loaded. */
const pill = (page: Page): Locator => page.locator('button[data-focus="pill"]');

/** The open dock. */
const dock = (page: Page): Locator => page.getByRole("region", { name: "Qadi devtools" });

/**
 * Opens the dock with the toggle chord.
 *
 * The page is Dormant at load: the chord probes the diagnostics route and loads the dock on a 200, and a chord
 * pressed before the page has mounted reaches no listener. So the chord is pressed again while no dock shows; one
 * pressed during a probe or a load is ignored, and the dock is never open when it is pressed, so it never closes
 * what it opened.
 */
const openDock = async (page: Page): Promise<void> => {
  await expect(async () => {
    if ((await dock(page).count()) === 0) await page.keyboard.press(TOGGLE_CHORD);
    await expect(dock(page)).toBeVisible({ timeout: 1_500 });
  }).toPass({ timeout: 20_000 });
};

/** How many elements in the page hold a shadow root: the dock's host once it has loaded, and nothing else. */
const shadowHostCount = (page: Page): Promise<number> =>
  page.evaluate(() => Array.from(document.querySelectorAll("*")).filter((element) => element.shadowRoot !== null).length);

interface Seen {
  /** The order the response arrived in, across scripts and probes. */
  readonly order: number;
  readonly url: string;
  readonly text: string;
}

/**
 * Collects every script response body and every probe answer from now on, each with its arrival order,
 * so a claim can say which came before the probe's answer.
 */
const watchNetwork = (page: Page) => {
  let order = 0;
  const scripts: Array<Promise<Seen>> = [];
  const probes: Array<{ readonly order: number; readonly status: number }> = [];
  page.on("response", (response) => {
    const at = (order += 1);
    if (response.request().resourceType() === "script") {
      scripts.push(response.text().then((text) => ({ order: at, url: response.url(), text })));
    }
    if (new URL(response.url()).pathname === PROBE) probes.push({ order: at, status: response.status() });
  });
  return { scripts: () => Promise.all(scripts), probes };
};

/** Presses the chord until the page's probe has been answered, which a press before the page mounted does not start. */
const probeOnce = async (page: Page, probes: ReadonlyArray<unknown>): Promise<void> => {
  await expect
    .poll(
      async () => {
        if (probes.length === 0) await page.keyboard.press(TOGGLE_CHORD);
        return probes.length;
      },
      { timeout: 20_000 },
    )
    .toBeGreaterThan(0);
};

/** The page's own global names and symbols, the second as strings so they compare by value. */
const globals = (page: Page): Promise<{ readonly names: ReadonlyArray<string>; readonly symbols: ReadonlyArray<string> }> =>
  page.evaluate(() => ({
    names: Object.getOwnPropertyNames(window).sort(),
    symbols: Object.getOwnPropertySymbols(window).map(String).sort(),
  }));

test.describe("the dock in the Effect UI newsroom", () => {
  test("the host element is empty on the server and the dock draws after the browser mounts it", async ({ page }) => {
    await signIn(page, "editor");
    const served = await (await page.request.get(ARTICLE)).text();
    // The server's markup carries the bare host element and nothing of the island.
    expect(served).toMatch(/<div data-testid="devtools-host"><\/div>/);
    expect(served).not.toContain("qadi-devtools");

    await page.goto(ARTICLE);
    await expect(page.getByTestId("publish-button")).toBeVisible();
    await pageAdopted(page);
    // Dormant at load: the mount holds the chord listener and nothing else, so the host element is still empty.
    await expect(page.locator('[data-testid="devtools-host"] > *')).toHaveCount(0);

    await openDock(page);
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

  test("a subject without devtools:read gets a 403 from the probe and no dock, not a blank log", async ({ page }) => {
    await signIn(page, "reporter");
    const network = watchNetwork(page);
    await page.goto(ARTICLE);
    await pageAdopted(page);

    await probeOnce(page, network.probes);

    expect(network.probes.map((probe) => probe.status)).toEqual([403]);
    // The refusal is settled, and a load that was going to follow it has had its time to start.
    await quietFor(page, 300, "a load that would follow the 403 has had its time to start");
    await expect(dock(page)).toHaveCount(0);
    await expect(pill(page)).toHaveCount(0);
    expect(await shadowHostCount(page)).toBe(0);
  });

  test("the Guards tab of a production build, which makes no registry, says there is none", async ({ page }) => {
    await signIn(page, "editor");
    await page.goto(ARTICLE);
    await expect(page.getByTestId("publish-button")).toBeVisible();
    await openDock(page);

    await dock(page).getByRole("tab", { name: "Guards" }).click();
    // No registry was handed, so no gate is listed and the strip and the lens toggle state it.
    await expect(dock(page).getByTestId("qadi-instance")).toHaveCount(0);
    await expect(dock(page).getByText("no guard registry").first()).toBeVisible();
    await expect(dock(page).getByRole("button", { name: "Lens" })).toHaveAttribute("aria-disabled", "true");

    // Pressing the disabled toggle does nothing (forced, because Playwright waits for an enabled control otherwise).
    await dock(page).getByRole("button", { name: "Lens" }).click({ force: true });
    await expect(dock(page).getByRole("button", { name: "Lens" })).toHaveAttribute("aria-pressed", "false");
    await expect(page.locator(".qd-lens-host")).toHaveCount(0);
  });
});

test.describe("remedies on the production build (ADR-QD-246)", () => {
  test("the editor's dock, opened on a recorded denial, shows Why not and holds no remedy text", async ({ page }) => {
    // The reader's refused publish is the denial on record.
    await signIn(page, "reader");
    expect((await page.request.post(`/api/articles/${karimPoliticsDraft.id}/publish`)).status()).toBe(403);
    await signIn(page, "editor");
    const probed = page.waitForResponse((response) => new URL(response.url()).pathname === "/__remedies");
    await page.goto(ARTICLE);
    await expect(page.getByTestId("publish-button")).toBeVisible();
    await openDock(page);

    const row = dock(page).locator('[role="row"]', { hasText: /yasmine.*DENY/ }).first();
    await expect(row).toBeVisible({ timeout: 15_000 });
    await row.click();
    await expect(dock(page).getByRole("tab", { name: "Why not", selected: true })).toBeVisible();
    await expect(dock(page).getByTestId("qadi-whynot-summary")).toBeVisible();
    await expect(dock(page).getByTestId("qadi-whynot-remedies")).toHaveCount(0);

    // The probe was answered by no remedies route (production mounts none), so the dock never held the grant.
    expect((await probed).status()).toBe(404);
    const text = await dock(page).evaluate((region) => {
      const root = region.getRootNode();
      return root instanceof ShadowRoot ? (root.textContent ?? "") : (region.textContent ?? "");
    });
    for (const remedy of REMEDY_STRINGS) expect(text, `the production dock holds "${remedy}"`).not.toContain(remedy);
  });
});

test.describe("the page pause on the production build (ADR-QD-246, DVEXP-06)", () => {
  test("the editor's dock, on a selected row, has no Pause page here and no page paused strip item", async ({ page }) => {
    await signIn(page, "editor");
    await page.goto(ARTICLE);
    await expect(page.getByTestId("publish-button")).toBeVisible();
    await openDock(page);

    // A row is selected, so the Inspector's actions row is drawn: it is where the pause would be.
    const row = dock(page).locator('[role="rowgroup"] [role="row"]').first();
    await expect(row).toBeVisible({ timeout: 15_000 });
    await row.click();
    await expect(dock(page).getByRole("tabpanel", { name: "Inspector" })).toBeVisible();

    // Time travel is added by the development build only, so a production dock offers no pause, and says none.
    await expect(dock(page).getByRole("button", { name: "Pause page here" })).toHaveCount(0);
    await expect(dock(page).getByRole("button", { name: "Resume page" })).toHaveCount(0);
    await expect(dock(page).getByText(/page paused/)).toHaveCount(0);
  });
});

test.describe("what the network and the page's globals see on the production build (DVPRE-04, DVPRE-03)", () => {
  test("Dormant at load, with no pill, no region and no shadow root, and the chord then shows the region for the editor", async ({
    page,
  }) => {
    await signIn(page, "editor");
    await page.goto(ARTICLE);
    await pageAdopted(page);

    expect(await shadowHostCount(page)).toBe(0);
    await expect(pill(page)).toHaveCount(0);
    await expect(dock(page)).toHaveCount(0);

    await openDock(page);
    expect(await shadowHostCount(page)).toBeGreaterThan(0);
  });

  test("editor: no script holds the dock's renderer before the probe's 200, and one does after it", async ({ page }) => {
    await signIn(page, "editor");
    const network = watchNetwork(page);
    await page.goto(ARTICLE);
    await pageAdopted(page);

    await openDock(page);
    const seen = await network.scripts();

    const answered = network.probes.filter((probe) => probe.status === 200);
    expect(answered.length).toBeGreaterThan(0);
    const firstAnswer = Math.min(...answered.map((probe) => probe.order));
    const holders = (scripts: ReadonlyArray<Seen>) => scripts.filter((script) => script.text.includes(SENTINEL));

    // Not vacuous: scripts did load before the answer, and at least one holds the renderer after it.
    expect(seen.filter((script) => script.order < firstAnswer).length).toBeGreaterThan(0);
    expect(holders(seen.filter((script) => script.order < firstAnswer)).map((script) => script.url)).toEqual([]);
    expect(holders(seen.filter((script) => script.order > firstAnswer)).length).toBeGreaterThan(0);
  });

  test("reporter: no script ever holds the dock's renderer, before the probe or after its 403", async ({ page }) => {
    await signIn(page, "reporter");
    const network = watchNetwork(page);
    await page.goto(ARTICLE);
    await pageAdopted(page);

    await probeOnce(page, network.probes);
    await quietFor(page, 300, "a load that would follow the 403 has had its time to start");
    const seen = await network.scripts();

    expect(network.probes.map((probe) => probe.status)).toEqual([403]);
    expect(seen.length).toBeGreaterThan(0);
    expect(seen.filter((script) => script.text.includes(SENTINEL)).map((script) => script.url)).toEqual([]);
  });

  test("editor: the page's global names and symbols are the same after the dock loaded", async ({ page }) => {
    await signIn(page, "editor");
    await page.goto(ARTICLE);
    await pageAdopted(page);
    const before = await globals(page);

    await openDock(page);
    const after = await globals(page);

    // A name or symbol the load adds is a finding, named here, and never excluded.
    expect(after.names.filter((name) => !before.names.includes(name))).toEqual([]);
    expect(after.symbols.filter((symbol) => !before.symbols.includes(symbol))).toEqual([]);
    expect(after).toEqual(before);
  });

  test("reporter: the page's global names and symbols are the same after the probe was refused", async ({ page }) => {
    await signIn(page, "reporter");
    const network = watchNetwork(page);
    await page.goto(ARTICLE);
    await pageAdopted(page);
    const before = await globals(page);

    await probeOnce(page, network.probes);
    await quietFor(page, 300, "a load that would follow the 403 has had its time to start");
    const after = await globals(page);

    expect(after.names.filter((name) => !before.names.includes(name))).toEqual([]);
    expect(after.symbols.filter((symbol) => !before.symbols.includes(symbol))).toEqual([]);
    expect(after).toEqual(before);
  });
});

test.describe("the production build holds no sandbox (ADR-QD-248, INV-QD-501, T-126-14)", () => {
  test("editor: the Sandbox tab's panel is the one production sentence, with no control and no banner", async ({ page }) => {
    await signIn(page, "editor");
    await page.goto(ARTICLE);
    await pageAdopted(page);
    await openDock(page);
    await dock(page).getByRole("tab", { name: /^Sandbox/ }).click();

    const panel = dock(page).getByRole("tabpanel");
    await expect(panel).toHaveText(PRODUCTION_SENTENCE);
    const sentence = panel.getByTestId("qadi-sandbox-production");
    await expect(sentence).toHaveText(PRODUCTION_SENTENCE);
    // The off module's marker, and no section of the sandbox of any kind.
    await expect(sentence).toHaveAttribute("data-qd-sandbox-build", "off");
    for (const control of ["button", "textbox", "combobox", "checkbox", "heading", "group"] as const) {
      await expect(panel.getByRole(control), `no ${control} in the panel`).toHaveCount(0);
    }
    await expect(page.locator(".qd-banner-host")).toHaveCount(0);
  });

  test("editor: no script response holds the live sandbox's marker and no live sandbox module is requested, the dock's own chunk read", async ({ page }) => {
    await signIn(page, "editor");
    const network = watchNetwork(page);
    await page.goto(ARTICLE);
    await pageAdopted(page);
    await openDock(page);
    // Collected after the dock has loaded and the Sandbox tab is shown, so the chunk that holds the dock is among those read.
    await dock(page).getByRole("tab", { name: /^Sandbox/ }).click();
    await expect(dock(page).getByTestId("qadi-sandbox-production")).toBeVisible();

    const seen = await network.scripts();
    expect(seen.filter((script) => script.text.includes(SENTINEL)), "the control: the dock's own chunk was read").not.toHaveLength(0);
    expect(seen.filter((script) => script.text.includes(SANDBOX_LIVE)).map((script) => script.url)).toEqual([]);
    expect(seen.filter((script) => /SandboxLive|SandboxSeamLive/.test(script.url)).map((script) => script.url)).toEqual([]);
  });
});

test.describe("the production build arms no port fault (ADR-QD-248, INV-QD-501, DVEXR-04)", () => {
  test("editor: no tab of the open dock draws a fault control, each absence read after a control the same tab does draw", async ({ page }) => {
    await signIn(page, "editor");
    await page.goto(ARTICLE);
    await pageAdopted(page);
    await openDock(page);

    /** Every control of the port-fault disclosure, the list and the strip's reset, by test id and by name. */
    const faultControls = () => [
      ...["qadi-faults-toggle", "qadi-faults-summary", "qadi-faults", "qadi-fault-row", "qadi-strip-reset-faults"].map((id) => dock(page).getByTestId(id)),
      dock(page).getByRole("button", { name: /port faults/i }),
    ];
    const findNoFaultControl = async (where: string): Promise<void> => {
      for (const control of faultControls()) await expect(control, `no fault control on ${where}`).toHaveCount(0);
    };

    await dock(page).getByRole("tab", { name: /^Simulator/ }).click();
    await expect(dock(page).getByTestId("qadi-simulator-policy")).toBeVisible();
    await findNoFaultControl("the Simulator tab");

    await dock(page).getByRole("tab", { name: /^Access/ }).click();
    await expect(dock(page).getByTestId("qadi-access-toolbar")).toBeVisible();
    await findNoFaultControl("the Access tab");

    const tabs = dock(page).getByRole("tab");
    const count = await tabs.count();
    expect(count, "the tablist holds more than one tab").toBeGreaterThan(1);
    for (let index = 0; index < count; index += 1) {
      const each = tabs.nth(index);
      await each.click();
      await expect(each).toHaveAttribute("aria-selected", "true");
      await findNoFaultControl(`tab ${index + 1} of ${count}`);
    }
  });
});

/** The build marker the live joins module writes into the page, which only a development build may carry (INV-QD-516). */
const JOINS_LIVE = "qadi-joins-live";

test.describe("the production build holds no joins (DVJOIN-01, DVJOIN-02, BEH-QD-1073, BEH-QD-1074)", () => {
  test("editor: the Log has nine columns, a selected row's Inspector has no caused-by line and no chip, and no script holds the live joins' marker", async ({ page }) => {
    await signIn(page, "editor");
    const network = watchNetwork(page);
    await page.goto(ARTICLE);
    await pageAdopted(page);
    await openDock(page);

    // The Log in a production dock: the header is phase 124's nine columns, with no `cause` column after the policy.
    const grid = dock(page).getByRole("grid", { name: "Decisions" });
    await expect(grid).toBeVisible();
    await expect(grid.getByRole("columnheader")).toHaveCount(9);
    await expect(grid.getByRole("columnheader", { name: dockText.joins.cause, exact: true })).toHaveCount(0);

    // A selected row opens the Inspector; its ids line is the control that the lines under it are absent from where they could be drawn.
    const row = dock(page).locator('[role="rowgroup"] [role="row"] .qd-col-env .qd-tag', { hasText: /^Server$/ }).first();
    await expect(row).toBeVisible({ timeout: 15_000 });
    await row.click();
    const inspector = dock(page).getByRole("tabpanel", { name: "Inspector" });
    await expect(inspector.getByTestId("qadi-inspector-ids")).toBeVisible();
    await expect(inspector.getByTestId("qadi-inspector-cause")).toHaveCount(0);
    await expect(inspector.getByTestId("qadi-inspector-trace-chip")).toHaveCount(0);
    await expect(inspector.getByRole("button", { name: dockText.joins.copyTrace })).toHaveCount(0);
    await expect(dock(page).getByRole("button", { name: dockText.joins.copyTrace })).toHaveCount(0);

    const seen = await network.scripts();
    expect(seen.filter((script) => script.text.includes(SENTINEL)), "the control: the dock's own chunk was read").not.toHaveLength(0);
    expect(seen.filter((script) => script.text.includes(JOINS_LIVE)).map((script) => script.url)).toEqual([]);
    expect(seen.filter((script) => /JoinsLive|TimeTravelLive/.test(script.url)).map((script) => script.url)).toEqual([]);
  });
});
