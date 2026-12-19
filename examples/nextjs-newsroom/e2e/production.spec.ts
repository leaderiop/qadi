/**
 * The production build loads the dock on demand, by permission (ADR-QD-245, DVPRE-04).
 *
 * `next start` serves the built page, and the page's own `devtools.routes` answer the chord's probe at
 * `/api/__diagnostics`: 200 for a subject holding `devtools:read` (hakim) and 403 for one without it
 * (yasmine), chosen by the `qadi-newsroom-user` cookie. The dock is Dormant at load, so every claim here
 * starts from a page that holds no shadow root and draws no pill.
 */
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { TOGGLE_CHORD, dock, openDock, pill, shadowHostCount } from "./dock.ts";
import { pageHydrated, quietFor } from "./support/Waits.ts";

const as = (user: string) => [{
  name: "qadi-newsroom-user",
  value: user,
  domain: "127.0.0.1",
  path: "/",
}];

test.describe("the Next production build loads the dock through the probe (DVPRE-04, ADR-QD-245)", () => {
  test("Dormant at load, and after the chord the dock region shows for a subject holding devtools:read", async ({
    context,
    page,
  }) => {
    await context.addCookies(as("hakim"));
    await page.goto("/newsroom");
    await pageHydrated(page);

    // Dormant: no element holds a shadow root, so there is no island host content, no pill and no region.
    expect(await shadowHostCount(page)).toBe(0);
    await expect(pill(page)).toHaveCount(0);
    await expect(dock(page)).toHaveCount(0);

    await openDock(page);
    expect(await shadowHostCount(page)).toBeGreaterThan(0);
  });
});

/** The string the renderer writes into the DOM it builds, which only the dock's own chunk may hold. */
const SENTINEL = "qadi-dock-renderer";

/** The build marker of the sandbox's live controller, which only a development build may carry (INV-QD-501). */
const SANDBOX_LIVE = "qadi-sandbox-live";

/** The Sandbox tab's whole panel in a production build. */
const PRODUCTION_SENTENCE = "The sandbox is available in development builds only.";

/** The diagnostics route the chord probes. */
const PROBE = "/api/__diagnostics";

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

/** Presses the chord until the page's probe has been answered, which a press before hydration does not start. */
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

test.describe("a subject without devtools:read gets no dock (DVPRE-04, ADR-QD-245)", () => {
  test("the chord is refused with a 403 and the region never appears", async ({ context, page }) => {
    await context.addCookies(as("yasmine"));
    const network = watchNetwork(page);
    await page.goto("/newsroom");
    await pageHydrated(page);

    await probeOnce(page, network.probes);

    expect(network.probes.map((probe) => probe.status)).toEqual([403]);
    // The refusal is settled, and a request that was going to follow it has had its time to start.
    await quietFor(page, 300, "a request that would follow the 403 has had its time to start");
    await expect(dock(page)).toHaveCount(0);
    await expect(pill(page)).toHaveCount(0);
    expect(await shadowHostCount(page)).toBe(0);
  });
});

test.describe("what the network and the page's globals see (DVPRE-04, DVPRE-03)", () => {
  test("hakim: no script holds the dock's renderer before the probe's 200, and one does after it", async ({
    context,
    page,
  }) => {
    await context.addCookies(as("hakim"));
    const network = watchNetwork(page);
    await page.goto("/newsroom");
    await pageHydrated(page);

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

  test("yasmine: no script ever holds the dock's renderer, before the probe or after its 403", async ({
    context,
    page,
  }) => {
    await context.addCookies(as("yasmine"));
    const network = watchNetwork(page);
    await page.goto("/newsroom");
    await pageHydrated(page);

    await probeOnce(page, network.probes);
    await quietFor(page, 300, "a request that would follow the 403 has had its time to start");
    const seen = await network.scripts();

    expect(network.probes.map((probe) => probe.status)).toEqual([403]);
    expect(seen.length).toBeGreaterThan(0);
    expect(seen.filter((script) => script.text.includes(SENTINEL)).map((script) => script.url)).toEqual([]);
  });

  test("hakim: the page's global names and symbols are the same after the dock loaded", async ({ context, page }) => {
    await context.addCookies(as("hakim"));
    await page.goto("/newsroom");
    await pageHydrated(page);
    const before = await globals(page);

    await openDock(page);
    const after = await globals(page);

    // A name or symbol the load adds is a finding, named here, and never excluded.
    expect(after.names.filter((name) => !before.names.includes(name))).toEqual([]);
    expect(after.symbols.filter((symbol) => !before.symbols.includes(symbol))).toEqual([]);
    expect(after).toEqual(before);
  });

  test("yasmine: the page's global names and symbols are the same after the probe was refused", async ({
    context,
    page,
  }) => {
    await context.addCookies(as("yasmine"));
    const network = watchNetwork(page);
    await page.goto("/newsroom");
    await pageHydrated(page);
    const before = await globals(page);

    await probeOnce(page, network.probes);
    await quietFor(page, 300, "a request that would follow the 403 has had its time to start");
    const after = await globals(page);

    expect(after.names.filter((name) => !before.names.includes(name))).toEqual([]);
    expect(after.symbols.filter((symbol) => !before.symbols.includes(symbol))).toEqual([]);
    expect(after).toEqual(before);
  });
});

test.describe("a production build holds no sandbox (ADR-QD-248, INV-QD-501, T-126-14)", () => {
  test("hakim: the Sandbox tab's panel holds one sentence and no control, and no script holds the live sandbox's marker", async ({
    context,
    page,
  }) => {
    await context.addCookies(as("hakim"));
    const network = watchNetwork(page);
    await page.goto("/newsroom");
    await pageHydrated(page);
    await openDock(page);
    await dock(page).getByRole("tab", { name: /^Sandbox/ }).click();

    const panel = dock(page).getByRole("tabpanel");
    await expect(panel).toHaveText(PRODUCTION_SENTENCE);
    const sentence = panel.getByTestId("qadi-sandbox-production");
    await expect(sentence).toHaveText(PRODUCTION_SENTENCE);
    // The off module's marker, and no sandbox section of any kind: no button, no field, no heading, no banner.
    await expect(sentence).toHaveAttribute("data-qd-sandbox-build", "off");
    for (const control of ["button", "textbox", "combobox", "checkbox", "heading", "group"] as const) {
      await expect(panel.getByRole(control), `no ${control} in the panel`).toHaveCount(0);
    }
    await expect(page.locator(".qd-banner-host")).toHaveCount(0);

    const seen = await network.scripts();
    expect(seen.filter((script) => script.text.includes(SENTINEL)).length, "the control: the dock's own chunk was read").toBeGreaterThan(0);
    expect(seen.filter((script) => script.text.includes(SANDBOX_LIVE)).map((script) => script.url)).toEqual([]);
  });
});

test.describe("a production build arms no port fault (ADR-QD-248, INV-QD-501, DVEXR-04)", () => {
  test("hakim: no tab of the open dock draws a fault control, each absence read after a control the same tab does draw", async ({
    context,
    page,
  }) => {
    await context.addCookies(as("hakim"));
    await page.goto("/newsroom");
    await pageHydrated(page);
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
