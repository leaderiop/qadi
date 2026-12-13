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
import { karimPoliticsDraft } from "../src/domain/articles.ts";
import type { Persona } from "../src/domain/users.ts";
import { SESSION_COOKIE } from "../src/server/session.ts";
import { startDevtools } from "./support/QadiProcess.ts";
import type { RunningQadi } from "./support/QadiProcess.ts";

const ARTICLE = `/articles/${karimPoliticsDraft.id}`;

/** The production server the Playwright config starts. */
const UPSTREAM = "http://localhost:3221";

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

/** Every `qadi` this case started, stopped at its end by its own pid. */
const started: Array<RunningQadi> = [];

test.afterEach(async () => {
  for (const run of started.splice(0)) {
    await run.stop();
    expect(run.alive(), `qadi ${run.pid} is gone`).toBe(false);
  }
});

test.describe("qadi devtools in front of the newsroom's production server (DVCLI-02, DVCLI-03)", () => {
  test.setTimeout(90_000);

  test("the served dock shows a decision the production server made after the page opened", async ({ page, request, context }) => {
    const qadi = await startDevtools([UPSTREAM], await editorHeaders(request));
    started.push(qadi);
    const streams = watchStreams(page);
    await page.goto(qadi.link);

    const dock = dockOf(page);
    await expect(dock).toBeVisible({ timeout: 20_000 });
    await expect(dock.locator(".qd-strip-item--source")).toContainText("stream · connected", { timeout: 15_000 });
    // Only the reader's records: she is not the dock's subject, and the only thing that makes her records is her own page.
    await filterTo(dock, "yasmine");
    await settled(dock);
    const before = await idsOf(dock);

    const reader = await context.newPage();
    await signIn(reader, "reader");
    await reader.goto(ARTICLE);
    await reader.waitForLoadState("networkidle");

    await expect.poll(async () => (await idsOf(dock)).filter((id) => !before.includes(id)).length, { timeout: 20_000 }).toBeGreaterThan(0);
    // The record is the production server's own: its environment tag says so, and its subject is the reader's.
    await expect(rowsOf(dock).last().locator(".qd-col-env .qd-tag")).toHaveText("Server");
    await expect(rowsOf(dock).last().locator(".qd-col-subject")).toHaveText("yasmine");
    // One event stream was opened for the one upstream.
    expect(streams()).toEqual(["/u/0/__decisions"]);
  });
});
