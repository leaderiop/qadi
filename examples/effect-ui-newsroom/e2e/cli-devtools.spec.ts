/**
 * The newsroom's production server read through `qadi devtools`, in a real browser (DVCLI-02, DVCLI-03; ADR-QD-249, ADR-QD-250).
 *
 * The suite spawns the installed `qadi` bin (`@qadi/cli`'s `workspace:*` link, `support/QadiProcess.ts`) against the production
 * server the Playwright config starts, with the editor's session cookie as the only credential, in the bin's environment alone:
 * the page holds none. It then opens the link the bin printed, so the dock under test is the one `qadi devtools` serves, and a
 * second page makes decisions on the production server while the dock is open.
 *
 * The proxy's promises are about a browser and a server together, so each is read where only both show it: the dock shows a
 * decision the server made after the page opened, the link's secret leaves the address bar, the served dock is the production
 * dock, and no other origin's page can drive the proxy. Every sentence a case expects is `@qadi/devtools`' (`cliText`,
 * `sandboxText`, `dockText`), never read back from the page it judges. The ports are the newsroom's own, 3221 for the production
 * build, and port 0 for everything this suite starts.
 */
import { expect, test } from "@playwright/test";
import type { APIRequestContext, Locator, Page } from "@playwright/test";
import { cliText, dockText, sandboxText } from "@qadi/devtools";
import { devtoolsPath } from "@qadi/http";
import { karimPoliticsDraft } from "../src/domain/articles.ts";
import type { Persona } from "../src/domain/users.ts";
import { SESSION_COOKIE } from "../src/server/session.ts";
import { startEdgeUpstream } from "./support/EdgeUpstream.ts";
import type { EdgeUpstream } from "./support/EdgeUpstream.ts";
import { startJourney } from "./support/Journey.ts";
import type { Journey } from "./support/Journey.ts";
import { TAB_NAMES, TOGGLE_CHORD, tabShown } from "./support/Keys.ts";
import { runDevtools, startDevtools } from "./support/QadiProcess.ts";
import type { RunningQadi } from "./support/QadiProcess.ts";
import { quietFor } from "./support/Waits.ts";

const ARTICLE = `/articles/${karimPoliticsDraft.id}`;

/** The production server the Playwright config starts. */
const UPSTREAM = "http://localhost:3221";

/** The development server it starts beside it: it reports environment `Server` too. */
const DEVELOPMENT_UPSTREAM = "http://localhost:3222";

/** The request header the proxy compares with the link's secret, as `qadi devtools` names it. */
const SESSION_HEADER = "x-qadi-session";

/** The build marker only the live sandbox controller writes into a script (INV-QD-501), and the string only the dock's own chunk holds. */
const SANDBOX_LIVE = "qadi-sandbox-live";
const RENDERER = "qadi-dock-renderer";

/**
 * The policy the served page goes out with, written out here because `@qadi/cli` exports no module: it is `PAGE_HEADERS` of
 * `packages/cli/src/devtools/Page.ts`, which `packages/cli/test/devtools/Serve.test.ts` pins whole over the real router.
 */
const PAGE_CSP =
  "default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; img-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'";

/** The test ids of the port-fault controls, which a production dock draws none of (DVEXR-04). */
const FAULT_CONTROLS = ["qadi-faults-toggle", "qadi-faults-summary", "qadi-faults", "qadi-fault-row", "qadi-strip-reset-faults"] as const;

const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/g;

const signIn = async (page: Page, user: Persona): Promise<void> => {
  expect((await page.request.post("/session", { data: { user } })).status()).toBe(204);
};

/**
 * The `QADI_HEADERS` text that carries the editor's session: the cookie the newsroom's `POST /session` set in a fresh request context.
 *
 * The editor holds `devtools:read`, which every route the proxy forwards to is guarded by.
 */
const editorHeaders = async (request: APIRequestContext): Promise<string> => {
  expect((await request.post("/session", { data: { user: "editor" } })).status()).toBe(204);
  const session = (await request.storageState()).cookies.find((cookie) => cookie.name === SESSION_COOKIE);
  if (session === undefined) throw new Error(`the sign-in set no ${SESSION_COOKIE} cookie`);
  return `Cookie: ${SESSION_COOKIE}=${session.value}`;
};

/** The served dock. */
const dockOf = (page: Page): Locator => page.getByRole("region", { name: "Qadi devtools" });

/** The dock's log rows: the grid is virtualised and follows the newest record, so a filter keeps the rows a case reads few enough to all be drawn. */
const rowsOf = (dock: Locator): Locator => dock.locator('[role="rowgroup"] [role="row"]');

/** Shows only the records that name `text`, through the dock's own filter box. */
const filterTo = (dock: Locator, text: string): Promise<void> => dock.getByRole("textbox", { name: "Filter decisions" }).fill(text);

/** The evaluation ids of the rows drawn: each row's id cell carries its id, and a description after it. */
const idsOf = async (dock: Locator): Promise<ReadonlyArray<string>> =>
  (await rowsOf(dock).locator(".qd-col-id").allInnerTexts()).flatMap((text) => text.match(UUID)?.slice(0, 1) ?? []);

/** Waits until the dock has stopped gaining rows: the backlog has been replayed, so what is counted next was made after. */
const settled = async (dock: Locator): Promise<void> => {
  let last = -1;
  await expect
    .poll(
      async () => {
        const now = await rowsOf(dock).count();
        const same = now === last;
        last = now;
        return same;
      },
      { intervals: [400], timeout: 20_000 },
    )
    .toBe(true);
};

/** The stream requests a page makes, by path: an event stream is a request that asks for `text/event-stream`. */
const watchStreams = (page: Page): (() => ReadonlyArray<string>) => {
  const paths: Array<string> = [];
  page.on("request", (request) => {
    if ((request.headers()["accept"] ?? "").includes("text/event-stream")) paths.push(new URL(request.url()).pathname);
  });
  return () => paths;
};

/** Every script response a page loads from now on, with its text. */
const watchScripts = (page: Page): (() => Promise<ReadonlyArray<{ readonly url: string; readonly text: string }>>) => {
  const scripts: Array<Promise<{ readonly url: string; readonly text: string }>> = [];
  page.on("response", (response) => {
    if (response.request().resourceType() === "script") scripts.push(response.text().then((text) => ({ url: response.url(), text })));
  });
  return () => Promise.all(scripts);
};

/** Opens the link in `page` and waits until the dock shows the stream connected: it has read the proxy's configuration and its first route. */
const openServed = async (page: Page, link: string): Promise<Locator> => {
  await page.goto(link);
  const dock = dockOf(page);
  await expect(dock).toBeVisible({ timeout: 20_000 });
  await expect(dock.locator(".qd-strip-item--source")).toContainText(dockText.strip.stream.connected, { timeout: 15_000 });
  return dock;
};

/**
 * The served dock's host: the island's own element, which the served page mounts on its `body`, beside the hosts the lens overlay
 * and the sandbox banner put there. The keyboard judge and the axe scan read the dock's root through it.
 */
const SERVED_DOCK_HOST = "body > div:not(.qd-lens-host, .qd-banner-host)";

/**
 * The grant probes the newsroom's production server does not mount (`allowInProduction: ["decisions", "diagnostics"]`), as the
 * served dock asks them through the proxy's first upstream: each is answered 404, the dock's designed reading of an absent grant,
 * and only those failed loads are not counted as a journey's console errors.
 */
const UNMOUNTED = [devtoolsPath("remedies", "/u/0"), devtoolsPath("whoCan", "/u/0"), devtoolsPath("whyNot", "/u/0")];

/** What is focused in the served dock's root, read through the root; `undefined` when focus is not in the dock. */
interface Focused {
  readonly role: string | null;
  readonly focus: string | null;
  readonly label: string;
  readonly selected: string | null;
  readonly sectionTab: boolean;
}

const focusedServed = (page: Page): Promise<Focused | undefined> =>
  page.locator(SERVED_DOCK_HOST).evaluate((host) => {
    const active = host.shadowRoot?.activeElement;
    if (active === null || active === undefined) return undefined;
    return {
      role: active.getAttribute("role"),
      focus: active.getAttribute("data-focus"),
      label: (active.getAttribute("aria-label") ?? active.textContent ?? "").trim(),
      selected: active.getAttribute("aria-selected"),
      sectionTab: active.closest('[role="tablist"]')?.getAttribute("aria-label") === "Qadi devtools sections",
    };
  });

/** Focus is on the served dock's selected section tab whose name starts with `name`. */
const onSelectedTab = (page: Page, name: string): Promise<void> =>
  expect
    .poll(
      async () => {
        const who = await focusedServed(page);
        return who?.sectionTab === true && who.selected === "true" && who.label.startsWith(name);
      },
      { message: `focus is on the selected ${name} tab` },
    )
    .toBe(true);

/** Presses `key` until the served dock's focused element satisfies `reached`, judging every stop, and fails past 30 presses. */
const pressUntil = async (page: Page, journey: Journey, key: string, what: string, reached: (who: Focused | undefined) => boolean): Promise<void> => {
  for (let presses = 1; ; presses += 1) {
    expect(presses, `${what} is reached within 30 presses of ${key}`).toBeLessThanOrEqual(30);
    await page.keyboard.press(key);
    const who = await focusedServed(page);
    await journey.step(`${key} ${String(presses)} towards ${what}`);
    if (reached(who)) return;
  }
};

/**
 * Opens the link with the keyboard judge installed, waits for the stream connected, and opens the dock by the chord. The served
 * page opens the dock itself once it has loaded, focus on the selected Log tab, so the chord first closes it to its pill and then
 * opens it again, focus back on the selected Log tab; every stop is judged.
 */
const openByChord = async (page: Page, link: string): Promise<{ readonly journey: Journey; readonly dock: Locator }> => {
  const journey = await startJourney(page, { dockHost: SERVED_DOCK_HOST });
  const dock = await openServed(page, link);
  await onSelectedTab(page, "Log");
  await journey.step("the selected Log tab the served page opened the dock on");
  await page.keyboard.press(TOGGLE_CHORD);
  await expect(dock).toHaveCount(0);
  await expect.poll(async () => (await focusedServed(page))?.focus, { message: "focus is on the pill" }).toBe("pill");
  await journey.step("the chord closes the dock to its pill");
  await page.keyboard.press(TOGGLE_CHORD);
  await expect(dock).toBeVisible();
  await onSelectedTab(page, "Log");
  await journey.step("the chord opens the dock again");
  await tabShown(page, "Log");
  return { journey, dock };
};

/** Every `qadi` this case started, stopped at its end by its own pid. */
const started: Array<RunningQadi> = [];

/** Every edge upstream this case started. */
const edges: Array<EdgeUpstream> = [];

test.afterEach(async () => {
  // The bin first: its stream to an edge upstream is a connection the upstream's close would otherwise wait for.
  for (const run of started.splice(0)) {
    await run.stop();
    expect(run.alive(), `qadi ${run.pid} is gone`).toBe(false);
  }
  for (const edge of edges.splice(0)) await edge.stop();
});

test.describe("qadi devtools in front of the newsroom's production server (DVCLI-02, DVCLI-03)", () => {
  test.setTimeout(90_000);

  test("the served dock shows a decision the production server made after the page opened", async ({ page, request, context }) => {
    const qadi = await startDevtools([UPSTREAM], await editorHeaders(request));
    started.push(qadi);
    const streams = watchStreams(page);
    // Every violation of the page's policy, from the first script on: a blocked script, style or connection would be one.
    await page.addInitScript(() => {
      const seen: Array<string> = [];
      Reflect.set(globalThis, "__qadiCspViolations", seen);
      document.addEventListener("securitypolicyviolation", (event) => seen.push(`${event.effectiveDirective} ${event.blockedURI}`));
    });
    const served = await page.goto(qadi.link);
    expect(served?.headers()["content-security-policy"], "the served page's policy, whole").toBe(PAGE_CSP);

    const dock = dockOf(page);
    await expect(dock).toBeVisible({ timeout: 20_000 });
    await expect(dock.locator(".qd-strip-item--source")).toContainText(dockText.strip.stream.connected, { timeout: 15_000 });
    // Only the reader's records: she is not the dock's subject, and the only thing that makes her records is her own page.
    await filterTo(dock, "yasmine");
    await settled(dock);
    const before = await idsOf(dock);

    const reader = await context.newPage();
    await signIn(reader, "reader");
    await reader.goto(ARTICLE);

    await expect.poll(async () => (await idsOf(dock)).filter((id) => !before.includes(id)).length, { timeout: 20_000 }).toBeGreaterThan(0);
    // The record is the production server's own: its environment tag says so, and its subject is the reader's.
    await expect(rowsOf(dock).last().locator(".qd-col-env .qd-tag")).toHaveText("Server");
    await expect(rowsOf(dock).last().locator(".qd-col-subject")).toHaveText("yasmine");
    // One event stream was opened for the one upstream.
    expect(streams()).toEqual(["/u/0/__decisions"]);
    // The dock rendered, styled and streamed under that policy and broke none of it.
    expect(await page.evaluate(() => Reflect.get(globalThis, "__qadiCspViolations"))).toEqual([]);
  });

  test("the secret leaves the address bar, a reload shows the no-session sentence and reads nothing, and a route without the header is refused", async ({
    page,
    request,
  }) => {
    const qadi = await startDevtools([UPSTREAM], await editorHeaders(request));
    started.push(qadi);
    await openServed(page, qadi.link);

    // The fragment was read once and dropped: neither the bar nor the entry holds the secret.
    expect(page.url()).not.toContain("#s=");
    expect(page.url()).not.toContain(qadi.secret);
    expect(new URL(page.url()).hash).toBe("");

    // A reload has no fragment, so there is no session: the page says so, draws no dock and asks the proxy for nothing.
    // Only what the new document asked counts. Each request is attributed to its document by Chromium's loader id (the project runs
    // Chromium only): until the reload commits, the old document still runs and its in-flight probes (`/u/0/__why-not`) are its own.
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Network.enable");
    const sent: Array<{ readonly loaderId: string; readonly type: string; readonly path: string }> = [];
    cdp.on("Network.requestWillBeSent", (event) =>
      sent.push({ loaderId: event.loaderId, type: event.type ?? "", path: new URL(event.request.url).pathname }),
    );
    await page.reload();
    await expect(page.getByText(cliText.page.noSession)).toBeVisible();
    await quietFor(page, 500, "a request the reloaded document would make to the proxy has had its time to start");
    await expect(dockOf(page)).toHaveCount(0);
    const reloaded = sent.find((made) => made.type === "Document" && made.path === "/");
    expect(reloaded, "the control: the reload's document request was seen").toBeDefined();
    const fromReload = sent.filter((made) => made.loaderId === reloaded?.loaderId);
    expect(fromReload.length, "the control: the reload's document loaded its own files").toBeGreaterThan(1);
    expect(fromReload.map((made) => made.path).filter((path) => path.startsWith("/u/") || path.startsWith("/qadi-cli/"))).toEqual([]);
    await cdp.detach();

    // A request that carries no session header is refused with no body, a request that carries it is served: the refusal is the header's.
    const route = `${qadi.origin}/u/0/__diagnostics`;
    const without = await request.get(route, { failOnStatusCode: false });
    expect([without.status(), await without.text()]).toEqual([403, ""]);
    const wrong = await request.get(route, { headers: { [SESSION_HEADER]: "not-the-secret" }, failOnStatusCode: false });
    expect(wrong.status()).toBe(403);
    expect((await request.get(route, { headers: { [SESSION_HEADER]: qadi.secret } })).status()).toBe(200);
  });

  test("the served dock is the production dock: no sandbox, no time travel, no fault control, no storage written, one stream", async ({
    page,
    request,
  }) => {
    const qadi = await startDevtools([UPSTREAM], await editorHeaders(request));
    started.push(qadi);
    const streams = watchStreams(page);
    const scripts = watchScripts(page);
    const dock = await openServed(page, qadi.link);

    // Nothing is written to page storage by loading the dock, and nothing holds the secret.
    const stored = () =>
      page.evaluate(() => ({
        local: Object.entries(localStorage),
        session: Object.entries(sessionStorage),
        cookie: document.cookie,
      }));
    expect(await stored()).toEqual({ local: [], session: [], cookie: "" });

    // A selected row draws the Inspector, which is where a development build puts its pause: a production dock offers none.
    const row = rowsOf(dock).first();
    await expect(row).toBeVisible();
    await row.click();
    await expect(dock.getByRole("tabpanel", { name: "Inspector" })).toBeVisible();
    await expect(dock.getByRole("button", { name: dockText.page.pause })).toHaveCount(0);
    await expect(dock.getByRole("button", { name: dockText.page.resume })).toHaveCount(0);
    // The Sandbox tab is the one production sentence, and nothing else.
    await dock.getByRole("tab", { name: /^Sandbox/ }).click();
    const panel = dock.getByRole("tabpanel");
    await expect(panel).toHaveText(sandboxText.tab.production);
    await expect(panel.getByTestId("qadi-sandbox-production")).toHaveAttribute("data-qd-sandbox-build", "off");
    for (const control of ["button", "textbox", "combobox", "checkbox", "heading", "group"] as const) {
      await expect(panel.getByRole(control), `no ${control} in the panel`).toHaveCount(0);
    }

    // No script the page loaded holds the live sandbox, and the control shows the dock's own chunk was among them.
    const seen = await scripts();
    expect(seen.filter((script) => script.text.includes(RENDERER)), "the control: the dock's own chunk was read").not.toHaveLength(0);
    expect(seen.filter((script) => script.text.includes(SANDBOX_LIVE)).map((script) => script.url)).toEqual([]);

    // No fault control on any tab.
    const tabs = dock.getByRole("tab");
    const count = await tabs.count();
    expect(count, "the tablist holds more than one tab").toBeGreaterThan(1);
    for (let index = 0; index < count; index += 1) {
      await tabs.nth(index).click();
      await expect(tabs.nth(index)).toHaveAttribute("aria-selected", "true");
      for (const id of FAULT_CONTROLS) await expect(dock.getByTestId(id), `no ${id} on tab ${index + 1}`).toHaveCount(0);
    }

    // A viewer's action may write the dock's own preference; the secret is in no key or value, and the cookie jar is still empty.
    expect(JSON.stringify(await stored())).not.toContain(qadi.secret);
    expect(streams()).toEqual(["/u/0/__decisions"]);
  });

  test("a page on another origin cannot use the proxy: its fetch rejects and the proxy answers it 403 with no CORS header", async ({
    page,
    request,
  }) => {
    const qadi = await startDevtools([UPSTREAM], await editorHeaders(request));
    started.push(qadi);
    const config = `${qadi.origin}/qadi-cli/config`;

    // The newsroom's own page, on 3221, asks for the proxy's configuration: with no header and with the right one, so the secret is not what refuses it.
    await page.goto("/");
    const outcomes = await page.evaluate(
      async ({ url, name, secret }) => {
        const attempt = (headers: Record<string, string>): Promise<string> =>
          fetch(url, { headers }).then(
            () => "resolved",
            () => "rejected",
          );
        return { bare: await attempt({}), withSession: await attempt({ [name]: secret }) };
      },
      { url: config, name: SESSION_HEADER, secret: qadi.secret },
    );
    expect(outcomes).toEqual({ bare: "rejected", withSession: "rejected" });

    // What the proxy itself answers that origin, read outside any browser's CORS check: 403, an empty body, and no CORS header.
    const refused = await request.get(config, {
      headers: { origin: UPSTREAM, [SESSION_HEADER]: qadi.secret },
      failOnStatusCode: false,
    });
    expect([refused.status(), await refused.text()]).toEqual([403, ""]);
    expect(Object.keys(refused.headers()).filter((name) => name.startsWith("access-control-"))).toEqual([]);
  });

  test("two upstreams that report different environments share one dock: the strip lists both and each is streamed once", async ({ page, request }) => {
    const edge = await startEdgeUpstream();
    edges.push(edge);
    const qadi = await startDevtools([UPSTREAM, edge.url], await editorHeaders(request));
    started.push(qadi);
    const streams = watchStreams(page);
    const dock = await openServed(page, qadi.link);

    // The upstreams item says how many there are and whose grants the dock holds, and its description names both, in the order they were given.
    const item = dock.locator(".qd-strip-item--upstreams");
    await expect(item).toContainText(cliText.upstreamsStrip(2));
    await expect(item).toContainText(cliText.upstreamsDescription([UPSTREAM, edge.url]));
    await expect(page).toHaveTitle(cliText.pageTitle(2));

    // One event stream per upstream, each by its own index; a stream opened twice would show here after the dock has settled.
    await expect.poll(() => [...streams()].sort()).toEqual(["/u/0/__decisions", "/u/1/__decisions"]);
    await quietFor(page, 1_000, "a second stream the dock would open for an upstream has had its time to start");
    expect([...streams()].sort()).toEqual(["/u/0/__decisions", "/u/1/__decisions"]);
  });

  test("two upstreams that report the same environment are refused at startup with exit code 2", async ({ request }) => {
    // The production and the development server of this suite both report `Server`.
    const refused = await runDevtools([UPSTREAM, DEVELOPMENT_UPSTREAM], await editorHeaders(request));
    expect(refused.code).toBe(2);
    expect(refused.stderr).toContain(cliText.duplicateEnvironment(1, 2, "Server"));
    // Nothing was served: no link was printed, so there is nothing to open.
    expect(refused.stdout).toBe("");
  });
});

test.describe("qadi devtools by keyboard and axe, the production dock it serves (DVVER-01, DVVER-02; INV-QD-517, INV-QD-518)", () => {
  test("every tab of the served dock once by keyboard from the chord, each stop judged and each tab scanned in both schemes", async ({
    page,
    request,
  }) => {
    test.setTimeout(180_000);
    const qadi = await startDevtools([UPSTREAM], await editorHeaders(request));
    started.push(qadi);
    const { journey, dock } = await openByChord(page, qadi.link);

    // The served dock's sections are the dock's own, every one of them.
    await expect(dock.getByRole("tablist", { name: "Qadi devtools sections" }).getByRole("tab")).toHaveCount(TAB_NAMES.length);
    const [first, ...rest] = TAB_NAMES;
    await journey.scanned(`the ${first ?? ""} tab`);
    for (const name of rest) {
      await page.keyboard.press("ArrowRight");
      await onSelectedTab(page, name);
      await journey.step(`ArrowRight to ${name}`);
      await tabShown(page, name);
      await journey.scanned(`the ${name} tab`);
    }
    await journey.finish({ unmounted: UNMOUNTED });
  });

  test("with two upstreams the strip lists both, and by keyboard the dock offers no pause, the Sandbox tab is its one sentence and no fault control is drawn", async ({
    page,
    request,
  }) => {
    test.setTimeout(180_000);
    const edge = await startEdgeUpstream();
    edges.push(edge);
    const qadi = await startDevtools([UPSTREAM, edge.url], await editorHeaders(request));
    started.push(qadi);
    const scripts = watchScripts(page);
    const { journey, dock } = await openByChord(page, qadi.link);

    // The strip is read, not focused: its upstreams item names how many there are and, in its description, both labels in order.
    const item = dock.locator(".qd-strip-item--upstreams");
    await expect(item).toContainText(cliText.upstreamsStrip(2));
    await expect(item).toContainText(cliText.upstreamsDescription([UPSTREAM, edge.url]));
    await journey.scanned("the Log tab, the strip's upstreams item listing two upstreams");

    // A row opened in the Inspector by keyboard: where a development build puts its pause, a production dock offers none.
    await pressUntil(page, journey, "Tab", "a row of the grid", (who) => who?.role === "row");
    await page.keyboard.press("Enter");
    await tabShown(page, "Inspector");
    await expect.poll(async () => (await focusedServed(page))?.role).toBe("tabpanel");
    await journey.step("Enter opens the row in the Inspector");
    const inspector = dock.getByRole("tabpanel", { name: "Inspector" });
    // The control: the Inspector shows the row it was opened on.
    await expect(inspector.getByTestId("qadi-inspector-ids")).toBeVisible();
    await expect(dock.getByRole("button", { name: dockText.page.pause })).toHaveCount(0);
    await expect(dock.getByRole("button", { name: dockText.page.resume })).toHaveCount(0);
    await journey.scanned("the Inspector on a row, no pause control");

    // Back to the section tabs, and along them to Sandbox: the panel is the one production sentence and nothing else.
    await pressUntil(page, journey, "Shift+Tab", "the selected Inspector tab", (who) => who?.sectionTab === true && who.selected === "true");
    await pressUntil(page, journey, "ArrowRight", "the Sandbox tab", (who) => who?.sectionTab === true && who.label.startsWith(dockText.sandbox.tab));
    await tabShown(page, dockText.sandbox.tab);
    const panel = dock.getByRole("tabpanel");
    await expect(panel).toHaveText(sandboxText.tab.production);
    await expect(panel.getByTestId("qadi-sandbox-production")).toHaveAttribute("data-qd-sandbox-build", "off");
    for (const control of ["button", "textbox", "combobox", "checkbox", "heading", "group"] as const) {
      await expect(panel.getByRole(control), `no ${control} in the panel`).toHaveCount(0);
    }
    await journey.scanned("the Sandbox tab's production sentence");

    // No fault control and no pause anywhere in the dock, and no script the page loaded holds the live sandbox.
    for (const id of FAULT_CONTROLS) await expect(dock.getByTestId(id), `no ${id}`).toHaveCount(0);
    await expect(dock.getByRole("button", { name: dockText.page.pause })).toHaveCount(0);
    const seen = await scripts();
    expect(seen.filter((script) => script.text.includes(RENDERER)), "the control: the dock's own chunk was read").not.toHaveLength(0);
    expect(seen.filter((script) => script.text.includes(SANDBOX_LIVE)).map((script) => script.url)).toEqual([]);
    await journey.finish({ unmounted: UNMOUNTED });
  });
});
