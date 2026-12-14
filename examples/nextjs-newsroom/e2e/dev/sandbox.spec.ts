/**
 * The devtools sandbox of the development build, in a server-rendered React host (ADR-QD-248, DVEXR-03, DVEXR-04, INV-QD-502).
 *
 * `QadiDevtools` inside the provider hands the island the provider's sandbox seam, so the dock's Sandbox tab decides this page's
 * guards itself in the browser: another subject, a hold. The newsroom's `/newsroom` page guards each article's body by a policy that lets an
 * editor read a draft, so a reader's page shows the draft's body only while the sandbox views the page as an editor. The production
 * build ships none of this: `../production.spec.ts` and `../../test/SandboxBundle.test.ts`.
 *
 * The decisions route is the server's stream of its own decisions; the sandbox never asks it for an answer, so no spec here
 * counts a request to it as a decision the sandbox took.
 *
 * The last case reaches the lens popover's sandbox holds by keyboard alone (DVVER-01; the 128 UI-SPEC's J-LENS row in
 * development with the sandbox on), every key judged by the journey's `step` (`../support/Journey.ts`): only a React host can,
 * because a hold needs a started sandbox and a guard the lens can locate, and the plain page has no binding to start one while the
 * Effect UI newsroom's guards register no element.
 */
import { DECISIONS_ROUTE_PATH } from "@qadi/core";
import { expect, test } from "@playwright/test";
import type { BrowserContext, Locator, Page } from "@playwright/test";
import { dockText } from "@qadi/devtools";
import { devtoolsPath } from "@qadi/http";
import type { Excuse, Journey } from "../support/Journey.ts";
import { startJourney } from "../support/Journey.ts";

/** The default toggle chord, pressed by code, which Alt+Shift+Q on macOS does not change. */
const TOGGLE_CHORD = "Alt+Shift+KeyQ";

const EDITOR = "any subject holding role Editor";
const COOKIE = "qadi-newsroom-user";

/** The open dock. */
const dock = (page: Page): Locator => page.getByRole("region", { name: "Qadi devtools" });

/** The sandbox's banner, drawn on the page's `body` outside the dock. */
const banner = (page: Page): Locator => page.getByRole("region", { name: "Devtools sandbox" });

/** Signs `user` in for the development origin. */
const signIn = async (context: BrowserContext, baseURL: string | undefined, user: string): Promise<void> => {
  if (baseURL === undefined) throw new Error("the project names no baseURL");
  await context.addCookies([{ name: COOKIE, value: user, url: baseURL }]);
};

/** Opens the dock from its pill: the development mount is eager, so the pill is drawn once hydration has run. */
const openedDock = async (page: Page): Promise<void> => {
  const pill = page.locator('button[data-focus="pill"]');
  await expect(pill).toBeVisible({ timeout: 60_000 });
  // By keyboard: `next dev`'s own overlay portal sits over the dock's corner and intercepts a pointer press.
  await pill.focus();
  await page.keyboard.press("Enter");
  await expect(dock(page)).toBeVisible();
};

/** Shows the Sandbox tab. */
const openSandbox = async (page: Page): Promise<Locator> => {
  await dock(page).getByRole("tab", { name: /^Sandbox/ }).click();
  const panel = dock(page).getByTestId("qadi-sandbox");
  await expect(panel).toBeVisible();
  return panel;
};

/** Starts the sandbox as the candidate labelled `subject` on fixtures, from the Sandbox tab. */
const startAs = async (page: Page, subject: string): Promise<void> => {
  await openSandbox(page);
  await dock(page).getByTestId("qadi-sandbox-another").click();
  await dock(page).getByTestId("qadi-sandbox-subject").selectOption({ label: subject });
  await dock(page).getByTestId("qadi-sandbox-start").click();
  await expect(banner(page)).toBeVisible();
};

/** The lens popover the island draws on `body`, outside the dock. */
const popover = (page: Page): Locator => page.locator(".qd-lens-popover");

/**
 * Picks the guard whose marker is `marker` with the lens, by a real click on the middle of the box its contents draw.
 *
 * A guard's marker is `display: contents`, which has no box of its own, so the point is measured the way the lens measures it,
 * through a `Range` over its contents. The lens is turned on once and stays on.
 */
const pick = async (page: Page, marker: Locator): Promise<void> => {
  const lens = dock(page).getByRole("button", { name: "Lens" });
  if ((await lens.getAttribute("aria-pressed")) !== "true") await lens.click();
  await expect(marker).toHaveCount(1);
  // Scrolled to the page's upper half, clear of the dock that covers the bottom of the viewport and of the banner at the top.
  const measure = () =>
    marker.evaluate((node) => {
      const range = document.createRange();
      range.selectNodeContents(node);
      const box = range.getBoundingClientRect();
      return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
    });
  const first = await measure();
  await page.evaluate((by) => window.scrollBy(0, by), first.y - 200);
  const point = await measure();
  await page.mouse.move(point.x, point.y);
  await page.mouse.click(point.x, point.y);
  await expect(popover(page).getByRole("button", { name: "Close guard details" })).toBeVisible();
};

/**
 * Counts the requests the page makes to the server to have a question answered, from before the page's scripts run: the decisions
 * route, and this host's own way of asking, the port routes its re-check reads. The dock's stream of the server's log is not one.
 */
const watchAsks = (page: Page): (() => number) => {
  let seen = 0;
  page.on("request", (request) => {
    const { pathname } = new URL(request.url());
    if (pathname === `/api${DECISIONS_ROUTE_PATH}` || pathname.startsWith("/api/ports/")) seen += 1;
  });
  return () => seen;
};

/** The marker of the guard that holds `inside`, whichever of its branches it renders now. */
const guardOf = (page: Page, inside: Locator): Locator => page.locator("[data-qadi-gate]").filter({ has: inside });

/** The draft's body: the control only an editor, or the draft's author, is shown. */
const draftBody = (page: Page): Locator => page.getByTestId("body-night-shift");

/** What the same guard shows everyone else: the page's own denied sentence, once per article, which carries no test id. */
const bodyDenied = (page: Page): Locator => page.getByText("the body is not available to you").first();

test.describe("the sandbox in the Next newsroom's development dock", () => {
  test("a reader's page shows the editor's control only while the sandbox views it as an editor, and the banner names the subject", async ({ baseURL, context, page }) => {
    await signIn(context, baseURL, "yasmine");
    await page.goto("/newsroom");
    await expect(bodyDenied(page)).toBeVisible({ timeout: 30_000 });
    await expect(draftBody(page)).toHaveCount(0);
    await openedDock(page);

    await startAs(page, EDITOR);
    await expect(draftBody(page)).toBeVisible();
    await expect(banner(page)).toContainText(`as ${EDITOR}`);

    await banner(page).getByRole("button", { name: "Reset sandbox" }).click();
    await expect(banner(page)).toHaveCount(0);
    await expect(draftBody(page)).toHaveCount(0);
    await expect(bodyDenied(page)).toBeVisible();
  });

  test("a hold set from the lens keeps the picked guard pending until the hold is released", async ({ baseURL, context, page }) => {
    await signIn(context, baseURL, "hakim");
    await page.goto("/newsroom");
    await expect(draftBody(page)).toBeVisible({ timeout: 30_000 });
    await openedDock(page);
    await startAs(page, EDITOR);
    await expect(draftBody(page)).toBeVisible();

    await pick(page, guardOf(page, draftBody(page)));
    await popover(page).getByRole("button", { name: "Hold Pending" }).click();
    await expect(page.getByTestId("body-night-shift-pending")).toBeVisible();
    await expect(draftBody(page)).toHaveCount(0);
    await expect(popover(page).getByTestId("qadi-popover-held")).toHaveText("Held Pending.");

    await popover(page).getByRole("button", { name: "Release hold" }).click();
    await expect(draftBody(page)).toBeVisible();
    await expect(page.getByTestId("body-night-shift-pending")).toHaveCount(0);
    await expect(popover(page).getByRole("button", { name: "Hold Pending" })).toBeVisible();
  });

  test("the seed the server rendered never answers for the sandbox subject, and leaving restores it with no request to the decisions route", async ({ baseURL, context, page }) => {
    await signIn(context, baseURL, "hakim");
    const asks = watchAsks(page);
    // The page's own re-check asks the server for the standing attribute; held, the seed stays what the page's guard reads.
    let release: () => void = () => undefined;
    const held = new Promise<void>((resolve) => {
      release = resolve;
    });
    await page.route("**/api/ports/**", async (route) => {
      await held;
      await route.continue();
    });

    await page.goto("/edge/divergent");
    const standing = page.getByTestId("state-standing");
    await expect(standing).toHaveAttribute("data-state", "Allowed");
    await openedDock(page);
    const filing = page.getByTestId("filing");
    await expect(filing).toBeVisible();
    // The guard's marker holds the control while it allows and the sentence while it denies, so it is found by either.
    const guard = page.locator("[data-qadi-gate]").filter({ hasText: /File to the desk|filing is closed/ });

    // One pick, and its popover stays open through the whole run: the lens keeps a pick until another guard is chosen, so the
    // same guard is not picked twice, and the popover follows the guard's decision as it changes under it.
    await pick(page, guard);
    const decision = popover(page).getByTestId("qadi-popover-decision");
    // The seed's id: the guard's own decision, found in the log the dock holds.
    const seeded = await decision.getAttribute("title");
    expect(seeded, "the seeded guard links the server's decision").not.toBeNull();
    expect(seeded?.startsWith("sandbox")).toBe(false);

    // As yourself: the subject the seed was made for, and so the one a seed could be misread as answering for.
    await openSandbox(page);
    await dock(page).getByTestId("qadi-sandbox-yourself").click();
    await dock(page).getByTestId("qadi-sandbox-start").click();
    await expect(banner(page)).toBeVisible();
    const before = asks();

    // The sandbox's own answer, with the sandbox's own id: the seed (Allowed, for the real session) is not read for it.
    await expect(decision).toHaveAttribute("title", /^sandbox/);
    expect(await decision.getAttribute("title"), "the sandboxed guard's decision is not the seed's").not.toBe(seeded);
    await expect(standing).toHaveAttribute("data-state", "Denied");

    // Counted at the press: the claim is the requests from the start to the reset.
    expect(asks(), "requests to the decisions or port routes from the start to the reset").toBe(before);
    await banner(page).getByRole("button", { name: "Reset sandbox" }).click();
    await expect(banner(page)).toHaveCount(0);
    await expect(standing).toHaveAttribute("data-state", "Allowed");
    await expect(decision).toHaveAttribute("title", seeded ?? "");

    // Released, the page's own re-check lands, and it is the server's answer for the revoked standing: the seed was never the last word.
    release();
    await expect(standing).toHaveAttribute("data-state", "Denied", { timeout: 15_000 });
  });
});

/** Where the document's focus is: an island root (the dock's, the lens overlay's, the banner's) or the host page, and what it is on. */
interface Focus {
  readonly root: "dock" | "lens" | "banner" | "host";
  readonly name: string;
  readonly role: string | null;
  readonly testId: string | null;
  readonly sectionTab: boolean;
}

/** Reads the document's focus through the island's roots: the dock's host is the element whose open root holds `.qd-root`. */
const focusOf = (page: Page): Promise<Focus> =>
  page.evaluate(() => {
    const dockHost = Array.from(document.querySelectorAll("div")).find((element) => (element.shadowRoot?.querySelector(".qd-root") ?? null) !== null);
    const roots = [
      ["dock", dockHost?.shadowRoot],
      ["lens", document.querySelector(".qd-lens-host")?.shadowRoot],
      ["banner", document.querySelector(".qd-banner-host")?.shadowRoot],
    ] as const;
    const read = (root: Focus["root"], active: Element | null): Focus => ({
      root,
      name: (active?.getAttribute("aria-label") ?? active?.textContent ?? "").trim(),
      role: active?.getAttribute("role") ?? null,
      testId: active?.getAttribute("data-testid") ?? null,
      sectionTab: active?.closest('[role="tablist"]')?.getAttribute("aria-label") === "Qadi devtools sections",
    });
    for (const [name, root] of roots) {
      const active = root?.activeElement ?? null;
      if (active !== null) return read(name, active);
    }
    return read("host", document.activeElement);
  });

/** Presses `key` until the focus `reached` names, judging each stop in the root focus is in, within `limit` presses. */
const pressTo = async (
  page: Page,
  journey: Journey,
  key: string,
  what: string,
  reached: (focus: Focus) => boolean,
  limit = 40,
  excuse?: Excuse,
): Promise<void> => {
  for (let presses = 1; ; presses += 1) {
    expect(presses, `${what} is reached within ${String(limit)} presses of ${key}`).toBeLessThanOrEqual(limit);
    await page.keyboard.press(key);
    const focus = await focusOf(page);
    await journey.step(`${key} ${String(presses)} towards ${what}`, { root: focus.root, ...(excuse === undefined ? {} : { excuse }) });
    if (reached(focus)) return;
  }
};

/**
 * `Another subject`, pressed while the page's own subject is chosen, draws the start card's refusal line above it ("choose a
 * subject"), which pushes the button it was pressed on past the dock body's bottom edge, and nothing scrolls it back: a contract
 * the island fails today (ledger L-118, found by this case, closed by the fix wave, which removes this excuse). Only that step's
 * out-of-view lines are excused; its other checks, and every other step, stand.
 */
/**
 * The way from the dock to the popover passes `Show sandbox lane`, the Sandbox tab's last control, which Tab scrolls to the dock
 * body's bottom edge, where its ring is cut: the body's `scroll-padding` cannot make room past the end of what it scrolls (ledger
 * L-113, closed by the fix wave, which removes this excuse). Only that line is excused, on the walks that pass it.
 */
const RING_CUT_AT_THE_END = { lines: ["the ring box against div.qd-dock-body"], ledger: "L-113" };

const PUSHED_BELOW_THE_EDGE = {
  lines: ["the border box against the viewport", "the border box against div.qd-dock-body", "the ring box against div.qd-dock-body"],
  ledger: "L-118",
};

test.describe("the lens popover's sandbox holds by keyboard (DVVER-01)", () => {
  // The 128 UI-SPEC's W-1280 (1280 by 800, the default 320 px bottom dock), the width every keyboard journey is judged at.
  test.use({ viewport: { width: 1280, height: 800 } });

  test("the guard picked by keyboard, a sandbox started by keyboard, and Hold Pending and Hold Rechecking each pressed and released in its popover", async ({
    baseURL,
    context,
    page,
  }) => {
    test.setTimeout(180_000);
    await signIn(context, baseURL, "hakim");
    // The page's own re-check reads the revoked standing and turns the guard's control into its denied sentence; held, the guard
    // keeps the server's seed, so it holds a control the keyboard can reach for the lens to pick (the third case above holds it so).
    let release: () => void = () => undefined;
    const held = new Promise<void>((resolve) => {
      release = resolve;
    });
    await page.route("**/api/ports/**", async (route) => {
      await held;
      await route.continue();
    });
    const journey = await startJourney(page);
    await page.goto("/edge/divergent");
    const fileToTheDesk = page.getByRole("button", { name: "File to the desk" });
    await expect(fileToTheDesk).toBeVisible({ timeout: 60_000 });
    await expect(page.locator('button[data-focus="pill"]')).toBeVisible({ timeout: 60_000 });
    await page.keyboard.press("Tab");
    await journey.step("the page's first control", { root: "host" });
    await page.keyboard.press(TOGGLE_CHORD);
    await expect(dock(page)).toBeVisible();
    await expect.poll(async () => (await focusOf(page)).sectionTab).toBe(true);
    await journey.step("the selected tab after the chord");

    // The lens on, then the guard's own control reached by Shift+Tab out of the dock, and Enter on it picks the guard.
    await pressTo(page, journey, "Tab", "Lens", (focus) => focus.root === "dock" && focus.name.endsWith("Lens"));
    await page.keyboard.press("Enter");
    await expect(dock(page).getByRole("button", { name: "Lens" })).toHaveAttribute("aria-pressed", "true");
    await journey.step("Enter on Lens");
    await pressTo(page, journey, "Shift+Tab", "File to the desk", (focus) => focus.root === "host" && focus.name === "File to the desk", 60);
    await page.keyboard.press("Enter");
    await expect(popover(page).getByRole("button", { name: "Close guard details" })).toBeVisible();
    await expect.poll(async () => (await focusOf(page)).root).toBe("lens");
    await journey.step("Enter on the guard's control opens its popover", { root: "lens" });
    // The control: no sandbox yet, so the popover offers no hold.
    await expect(popover(page).getByRole("button", { name: dockText.sandbox.holdPending })).toHaveCount(0);

    // Back into the dock by Shift+Tab, the Sandbox tab by its arrows, and the sandbox started as an editor role.
    await pressTo(page, journey, "Shift+Tab", "the dock's selected tab", (focus) => focus.root === "dock" && focus.sectionTab, 60);
    await pressTo(page, journey, "ArrowRight", "the Sandbox tab", (focus) => focus.sectionTab && focus.name.startsWith(dockText.sandbox.tab), 12);
    await pressTo(page, journey, "Tab", dockText.sandbox.anotherSubject, (focus) => focus.name === dockText.sandbox.anotherSubject);
    await page.keyboard.press("Enter");
    await expect(dock(page).getByTestId("qadi-sandbox-another")).toHaveAttribute("aria-pressed", "true");
    await journey.step(`Enter on ${dockText.sandbox.anotherSubject}`, { excuse: PUSHED_BELOW_THE_EDGE });
    await pressTo(page, journey, "Tab", dockText.sandbox.subject, (focus) => focus.testId === "qadi-sandbox-subject");
    await page.keyboard.type(EDITOR);
    await expect(dock(page).getByTestId("qadi-sandbox-subject").locator("option:checked")).toHaveText(EDITOR);
    await journey.step(`${EDITOR} typed into ${dockText.sandbox.subject}`);
    await pressTo(page, journey, "Shift+Tab", dockText.sandbox.start, (focus) => focus.name === dockText.sandbox.start);
    await page.keyboard.press("Enter");
    await expect(banner(page)).toBeVisible();
    await expect.poll(async () => (await focusOf(page)).testId).toBe("qadi-sandbox-heading");
    await journey.step(`Enter on ${dockText.sandbox.start} focuses the on heading`);

    // The popover, still open on the pick, now offers the holds: each pressed with Enter and released with Release hold.
    for (const [hold, held] of [
      [dockText.sandbox.holdPending, "Held Pending."],
      [dockText.sandbox.holdRechecking, "Held Rechecking."],
    ] as const) {
      await pressTo(page, journey, "Tab", hold, (focus) => focus.root === "lens" && focus.name === hold, 90, RING_CUT_AT_THE_END);
      await page.keyboard.press("Enter");
      await expect(popover(page).getByTestId("qadi-popover-held")).toHaveText(held);
      await journey.step(`Enter on ${hold}`, { root: (await focusOf(page)).root });
      if ((await focusOf(page)).name !== dockText.sandbox.releaseHold) {
        await pressTo(page, journey, "Tab", dockText.sandbox.releaseHold, (focus) => focus.root === "lens" && focus.name === dockText.sandbox.releaseHold, 90, RING_CUT_AT_THE_END);
      }
      await page.keyboard.press("Enter");
      await expect(popover(page).getByTestId("qadi-popover-held")).toHaveCount(0);
      await expect(popover(page).getByRole("button", { name: hold })).toBeVisible();
      await journey.step(`Enter on ${dockText.sandbox.releaseHold} after ${hold}`, { root: (await focusOf(page)).root });
    }
    // This server mounts no who-can route (`src/server/layer.ts` grants remedies and why-not only): the dock's grant probe is
    // answered 404, which is how it learns the grant is absent, and only that failed load is not the journey's console error.
    await journey.finish({ unmounted: [devtoolsPath("whoCan", "/api")] });
    release();
  });
});
