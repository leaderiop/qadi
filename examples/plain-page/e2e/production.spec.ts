/**
 * The production build loads the dock on demand, and nothing of it before a 200 (ADR-QD-245, DVPRE-03).
 *
 * `vite preview` serves the built page under `style-src 'self'; script-src 'self'` and stands in for a host's
 * devtools routes: `/api/__diagnostics` answers 200 with a reading when the request carries the cookie
 * `qadi-probe=allow`, and 403 without it. The mount is Dormant at load, so every claim here starts from a page
 * that draws nothing.
 */
import { dockText } from "@qadi/devtools";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { TOGGLE_CHORD, allowProbe, dock, dockHost, focusedInDock, openDock, pill, tab, watchPolicy } from "./dock.ts";
import { quietFor } from "./support/Waits.ts";

/** The string the renderer writes into the DOM it builds, which only the dock's own chunk may hold. */
const SENTINEL = "qadi-dock-renderer";

/** The build marker of the sandbox's live controller, which only a development build may carry (INV-QD-501). */
const SANDBOX_LIVE = "qadi-sandbox-live";

/** The Sandbox tab's whole panel in a production build. */
const PRODUCTION_SENTENCE = "The sandbox is available in development builds only.";

test.describe("the production page loads the dock through the probe (DVPRE-03, ADR-QD-245)", () => {
  test("Dormant at load, and after the cookie and the chord the dock region shows", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("#dock-mount")).toBeAttached();
    // Dormant: the mount point holds nothing, so no pill and no region exist before the probe.
    await expect(page.locator("#dock-mount > *")).toHaveCount(0);
    await expect(dockHost(page)).toHaveCount(0);
    await expect(pill(page)).toHaveCount(0);
    await expect(dock(page)).toHaveCount(0);

    await openDock(page);
  });
});

/** `#1c1f26`, the dark set's `--qd-raised`, as the browser computes it. */
const DARK_RAISED = "rgb(28, 31, 38)";

/** Every script response the page receives, with its text, read after the page has settled. */
const collectScripts = (page: Page): (() => Promise<ReadonlyArray<{ readonly url: string; readonly text: string }>>) => {
  const seen: Array<Promise<{ readonly url: string; readonly text: string }>> = [];
  page.on("response", (response) => {
    if (response.request().resourceType() === "script") {
      seen.push(response.text().then((text) => ({ url: response.url(), text })));
    }
  });
  return () => Promise.all(seen);
};

/** Holds the diagnostics probe until `release` is called, and says when it has arrived. */
const holdProbe = async (page: Page): Promise<{ readonly arrived: Promise<void>; readonly release: () => void }> => {
  let release: () => void = () => {};
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  let arrive: () => void = () => {};
  const arrived = new Promise<void>((resolve) => {
    arrive = resolve;
  });
  await page.route("**/api/__diagnostics", async (route) => {
    arrive();
    await gate;
    await route.continue();
  });
  return { arrived, release };
};

/** Removes constructed stylesheets from every root, so the island's `<style>` fallback is the only way to style. */
const withoutAdoptedSheets = async (page: Page): Promise<void> => {
  await page.addInitScript(() => {
    Reflect.deleteProperty(ShadowRoot.prototype, "adoptedStyleSheets");
    Reflect.deleteProperty(Document.prototype, "adoptedStyleSheets");
  });
};

test.describe("the dock under style-src 'self' after a probe (DVPRE-03, ADR-QD-245)", () => {
  test.use({ colorScheme: "dark" });

  test("case 1, a 200: the lazily loaded dock renders styled with no violation and no console error", async ({ page }) => {
    const policy = await watchPolicy(page);
    const response = await page.goto("/");
    expect(response?.headers()["content-security-policy"]).toBe("style-src 'self'; script-src 'self'");

    await openDock(page);
    await expect(dock(page)).toHaveCSS("position", "fixed");
    await expect(dock(page).locator(".qd-toolbar")).toHaveCSS("background-color", DARK_RAISED);
    expect(await policy.violations()).toEqual([]);
    expect(policy.errors).toEqual([]);
  });

  test("case 1, a 403: nothing is on screen, no chunk is requested and no violation fires", async ({ page }) => {
    const policy = await watchPolicy(page);
    const scripts: Array<string> = [];
    page.on("request", (request) => {
      if (request.resourceType() === "script") scripts.push(request.url());
    });
    await page.goto("/");
    const atLoad = [...scripts];

    const answered = page.waitForResponse("**/api/__diagnostics");
    await page.keyboard.press(TOGGLE_CHORD);
    expect((await answered).status()).toBe(403);
    // A chord is ignored until the mount has settled its outcome, so a second probe being answered shows the refusal
    // returned it to Dormant: a refusal that went on to ask for the chunk would leave it Loading, and no second probe
    // would follow.
    await expect(async () => {
      const again = page.waitForResponse("**/api/__diagnostics", { timeout: 1_000 });
      await page.keyboard.press(TOGGLE_CHORD);
      expect((await again).status()).toBe(403);
    }).toPass();

    expect(scripts, "no script was requested after the refusal").toEqual(atLoad);
    await expect(page.locator("#dock-mount > *")).toHaveCount(0);
    await expect(dock(page)).toHaveCount(0);
    expect(await policy.violations()).toEqual([]);
  });

  test("the lens overlay from the lazily loaded chunk renders styled with no violation (backstop)", async ({ page }) => {
    const policy = await watchPolicy(page);
    await page.goto("/");
    await openDock(page);
    await dock(page).getByRole("button", { name: "Lens" }).click();

    const box = page.locator(".qd-lens-host [data-qadi-lens]");
    await expect(box).toHaveCount(1);
    await expect(box).toHaveCSS("outline-style", "solid");
    await expect(page.locator(".qd-lens-legend")).toBeVisible();
    await expect(page.locator(".qd-lens-legend")).toHaveCSS("background-color", DARK_RAISED);
    expect(await policy.violations()).toEqual([]);
    expect(policy.errors).toEqual([]);
  });
});

test.describe("the <style> fallback under a nonce policy, and the limit without one (DVPRE-03, ADR-QD-245)", () => {
  test.use({ colorScheme: "dark" });

  test("case 2, a nonce policy: with adoptedStyleSheets removed the <style nonce> fallback styles the dock, with no violation", async ({ page }) => {
    const policy = await watchPolicy(page);
    await withoutAdoptedSheets(page);
    const response = await page.goto("/?csp=nonce");
    expect(response?.headers()["content-security-policy"]).toMatch(/^style-src 'nonce-[0-9a-f-]{36}'; script-src 'self'$/);
    const again = await page.request.get("/?csp=nonce");
    expect(again.headers()["content-security-policy"], "a fresh nonce for each response").not.toBe(
      response?.headers()["content-security-policy"],
    );
    expect(await page.evaluate(() => "adoptedStyleSheets" in ShadowRoot.prototype), "the control: no constructed sheets").toBe(false);

    await openDock(page);
    // The sheet is the fallback's `<style>`, and it carries the nonce the page's script was given.
    expect(await dockHost(page).evaluate((host) => host.shadowRoot?.querySelector("style")?.nonce ?? "")).not.toBe("");
    await expect(dock(page)).toHaveCSS("position", "fixed");
    await expect(dock(page).locator(".qd-toolbar")).toHaveCSS("background-color", DARK_RAISED);
    expect(await policy.violations()).toEqual([]);
    expect(policy.errors).toEqual([]);
  });

  test("case 3, the documented limit: without a nonce, a root without adoptedStyleSheets gets one style-src-elem violation and an unstyled dock", async ({ page }) => {
    const policy = await watchPolicy(page);
    await withoutAdoptedSheets(page);
    await page.goto("/");
    await openDock(page);

    await expect.poll(() => policy.violations()).toHaveLength(1);
    expect((await policy.violations())[0]).toMatch(/^style-src-elem /);
    // The stylesheet is what makes the region fixed and the toolbar raised; refused, neither holds.
    await expect(dock(page)).toHaveCSS("position", "static");
    await expect(dock(page).locator(".qd-toolbar")).not.toHaveCSS("background-color", DARK_RAISED);
  });
});

test.describe("focus after a lazy open (DVPRE-03, ADR-QD-245)", () => {
  test("after chord, 200 and load, focus stays on a host field the viewer moved to during the probe", async ({ page }) => {
    await page.goto("/");
    await allowProbe(page);
    const probe = await holdProbe(page);
    await page.keyboard.press(TOGGLE_CHORD);
    await probe.arrived;
    await page.getByTestId("host-input").focus();
    probe.release();

    await expect(dock(page)).toBeVisible();
    await expect(page.getByTestId("host-input")).toBeFocused();
    expect(await focusedInDock(page)).toBeUndefined();
  });

  test("after chord, 200 and load, focus is on the selected tab when it was not moved", async ({ page }) => {
    await page.goto("/");
    await allowProbe(page);
    const probe = await holdProbe(page);
    await page.keyboard.press(TOGGLE_CHORD);
    await probe.arrived;
    probe.release();

    await expect(dock(page)).toBeVisible();
    await expect.poll(() => focusedInDock(page)).toMatchObject({ role: "tab", selected: "true" });
  });
});

test.describe("what the network and the page's globals see (DVPRE-03, ADR-QD-245)", () => {
  test("no script response holds the renderer before the probe's 200, exactly one after it", async ({ page }) => {
    const scripts = collectScripts(page);
    await page.goto("/");
    await allowProbe(page);
    const probe = await holdProbe(page);
    await page.keyboard.press(TOGGLE_CHORD);
    await probe.arrived;
    const before = await scripts();
    expect(before.length, "the entry and its static chunks were read").toBeGreaterThan(0);
    expect(before.filter((script) => script.text.includes(SENTINEL))).toEqual([]);

    probe.release();
    await expect(dock(page)).toBeVisible();
    expect((await scripts()).filter((script) => script.text.includes(SENTINEL))).toHaveLength(1);
  });

  test("after a 403 no script response ever holds the renderer", async ({ page }) => {
    const scripts = collectScripts(page);
    await page.goto("/");
    const answered = page.waitForResponse("**/api/__diagnostics");
    await page.keyboard.press(TOGGLE_CHORD);
    expect((await answered).status()).toBe(403);
    await quietFor(page, 300, "a load that would follow the 403 has had its time to start");
    const all = await scripts();
    expect(all.length).toBeGreaterThan(0);
    expect(all.filter((script) => script.text.includes(SENTINEL))).toEqual([]);
  });

  test("the page's own global property names and symbols are the same before the chord and after the dock loads", async ({ page }) => {
    await page.goto("/");
    const globals = () =>
      page.evaluate(() => ({
        names: Object.getOwnPropertyNames(window).sort(),
        symbols: Object.getOwnPropertySymbols(window).map(String).sort(),
      }));
    const before = await globals();
    expect(before.names.length).toBeGreaterThan(100);

    await openDock(page);
    expect(await globals()).toEqual(before);
  });
});

test.describe("a production build holds no sandbox (ADR-QD-248, INV-QD-501, T-126-14)", () => {
  test("the Sandbox tab's panel holds one sentence and no control", async ({ page }) => {
    await page.goto("/");
    await openDock(page);
    await tab(page, /^Sandbox/).click();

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
    await expect(tab(page, /^Sandbox/)).toHaveText("Sandbox");
  });

  test("no script response holds the live sandbox's marker, with the dock open and the Sandbox tab shown", async ({ page }) => {
    const scripts = collectScripts(page);
    await page.goto("/");
    await openDock(page);
    await tab(page, /^Sandbox/).click();
    await expect(dock(page).getByTestId("qadi-sandbox-production")).toBeVisible();

    const all = await scripts();
    expect(all.filter((script) => script.text.includes(SENTINEL)), "the control: the dock's own chunk was read").toHaveLength(1);
    expect(all.filter((script) => script.text.includes(SANDBOX_LIVE)).map((script) => script.url)).toEqual([]);
  });
});

test.describe("a production build arms no port fault (ADR-QD-248, INV-QD-501, DVEXR-04)", () => {
  test("no tab of the open dock draws a fault control, each absence read after a control the same tab does draw", async ({ page }) => {
    await page.goto("/");
    await openDock(page);

    /** Every control of the port-fault disclosure, the list and the strip's reset, by test id and by name. */
    const faultControls = () => [
      ...["qadi-faults-toggle", "qadi-faults-summary", "qadi-faults", "qadi-fault-row", "qadi-strip-reset-faults"].map((id) => dock(page).getByTestId(id)),
      dock(page).getByRole("button", { name: /port faults/i }),
    ];
    const findNoFaultControl = async (where: string): Promise<void> => {
      for (const control of faultControls()) await expect(control, `no fault control on ${where}`).toHaveCount(0);
    };

    await tab(page, /^Simulator/).click();
    await expect(dock(page).getByTestId("qadi-simulator-policy")).toBeVisible();
    await findNoFaultControl("the Simulator tab");

    await tab(page, /^Access/).click();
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

/** The Log's decisions grid, inside the open dock. */
const decisions = (page: Page) => dock(page).getByRole("grid", { name: "Decisions" });

test.describe("a production build holds no joins (DVJOIN-01, DVJOIN-02, BEH-QD-1073, BEH-QD-1074)", () => {
  test("the Log has nine columns, a selected row's Inspector has no caused-by line and no chip, and no script holds the live joins' marker", async ({ page }) => {
    const scripts = collectScripts(page);
    await page.goto("/");
    await openDock(page);

    // The Log in a production dock: the header is phase 124's nine columns, with no `cause` column after the policy.
    await expect(decisions(page).getByRole("columnheader")).toHaveCount(9);
    await expect(decisions(page).getByRole("columnheader", { name: dockText.joins.cause, exact: true })).toHaveCount(0);

    // A selected row opens the Inspector; its ids line is the control that the lines under it are absent from where they could be drawn.
    await decisions(page).getByRole("row").nth(1).click();
    const inspector = dock(page).getByRole("tabpanel", { name: "Inspector" });
    await expect(inspector.getByTestId("qadi-inspector-ids")).toBeVisible();
    await expect(inspector.getByTestId("qadi-inspector-cause")).toHaveCount(0);
    await expect(inspector.getByTestId("qadi-inspector-trace-chip")).toHaveCount(0);
    await expect(dock(page).getByRole("button", { name: dockText.joins.copyTrace })).toHaveCount(0);

    const all = await scripts();
    expect(all.filter((script) => script.text.includes(SENTINEL)), "the control: the dock's own chunk was read").toHaveLength(1);
    expect(all.filter((script) => script.text.includes(JOINS_LIVE)).map((script) => script.url)).toEqual([]);
  });
});
