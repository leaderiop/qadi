/**
 * The dock's two joins in the development build, on a real Effect UI host (ADR-QD-249, BEH-QD-1073, BEH-QD-1074,
 * INV-QD-516, DVJOIN-01, DVJOIN-02).
 *
 * The editor opens a draft, opens the dock and presses the publish control. The browser's `PublishArticle` Command sends the
 * guarded `POST`, and the request carries the Command's trace as a `traceparent` header, so the server records its publish
 * decision under that trace. The spec reads the trace id off the request itself and finds the decision by it, which is the
 * only way a row is joined: the `cause` column names `PublishArticle` and its path, the Inspector says it in its `caused by`
 * line, and the Command's own rows are exactly the rows that carry the request's trace. A decision the page asked for after
 * the publish ended, under a trace of its own, reads `none recorded`, and no state of the join is blank or says `no cause`.
 *
 * The last describe reads the same join by keyboard alone (DVVER-01, DVVER-02): the publish decision's row reached by the grid's
 * keys, its cause cell's description sentence read once in Chromium's accessibility tree (one carrier, BEH-QD-1077), the
 * Inspector's `caused by` line after Enter, axe at each state, and the Log's ten column headers whole at 720, 800 and 900 px
 * (BEH-QD-1078).
 *
 * The sentences are `dockText.joins`', never read back from the page they judge. Each test publishes a draft of its own, which
 * no other spec reads, so the spec holds in any order and beside the others; it publishes once per server, and `playwright test`
 * starts a fresh server for each run.
 */
import { CausedBy, dockText } from "@qadi/devtools";
import { expect, test } from "@playwright/test";
import type { Locator, Page, Request } from "@playwright/test";
import { listing } from "../../src/domain/listing.ts";
import { CROSS_HOST_ARTICLE, openByChord } from "../support/CrossHost.ts";
import { DOCK_HOST } from "../support/Journey.ts";
import { focusedInDock, focusedRowReading, onSectionTab, pressAcross, pressUntil, tabShown, toRowWith } from "../support/Keys.ts";
import { dock, openedDock, signIn } from "./dock.ts";

/** The name the Command logs under, `newsroom/PublishArticle` in `src/ui/Commands.ts`. */
const COMMAND_NAME = "newsroom/PublishArticle";

/** The path of the page instance the control sits in: the article page, under the app root, for the article it shows. */
const pathOf = (id: string): string => `/App/ArticlePage[/articles/${id}]`;

/**
 * Four generated drafts no other spec reads, one per test that publishes (`a-002`, `a-006`, `a-010`, `a-018`: the listing makes
 * every fourth article a draft, and `a-014` is the time-travel journey's).
 */
const FIRST_DRAFT = "a-002";
const SECOND_DRAFT = "a-006";
const THIRD_DRAFT = "a-010";
const KEYBOARD_DRAFT = "a-018";

/**
 * One Log row as the join reads it: its place in the grid, its evaluation id, its trace, the policy it names, and its `cause`
 * cell and description.
 */
interface LogRow {
  readonly index: number;
  readonly evaluationId: string;
  readonly trace: string;
  readonly policy: string;
  readonly cause: string;
  readonly description: string;
}

/** The Log's body rows now drawn: the grid is virtualised, so only these are in the document. */
const readRows = (page: Page): Promise<ReadonlyArray<LogRow>> =>
  dock(page)
    .getByRole("grid", { name: "Decisions" })
    .locator('[role="row"]')
    .evaluateAll((rows) =>
      rows.flatMap((row) => {
        const id = row.querySelector(".qd-col-id");
        const cause = row.querySelector(".qd-col-cause");
        if (id === null || cause === null) return [];
        return [
          {
            index: Number(row.getAttribute("aria-rowindex")),
            // The id cell's own text: the point tag and the hidden description are elements, the id is its text node.
            evaluationId: Array.from(id.childNodes)
              .filter((node) => node.nodeType === Node.TEXT_NODE)
              .map((node) => node.textContent ?? "")
              .join("")
              .trim(),
            trace: /trace ([0-9a-f]+)/.exec(id.textContent ?? "")?.[1] ?? "",
            policy: row.querySelector(".qd-col-policy")?.textContent ?? "",
            cause: cause.firstChild?.textContent ?? "",
            description: cause.querySelector(".qd-visually-hidden")?.textContent ?? "",
          },
        ];
      }),
    );

/**
 * The Log row of `row`'s decision, found by its evaluation id rather than its `aria-rowindex`: a row's index moves once the
 * log is full and drops its oldest record, its evaluation id does not.
 */
const rowOf = (page: Page, row: LogRow): Locator =>
  dock(page)
    .getByRole("grid", { name: "Decisions" })
    .locator('[role="row"]')
    .filter({ has: page.locator(".qd-col-id", { hasText: row.evaluationId }) });

/** The trace id a request carries in its W3C `traceparent` header: the Command's, since the browser sets it for the request. */
const traceOf = (request: Request): string => {
  const traceparent = request.headers()["traceparent"] ?? "";
  const match = /^00-([0-9a-f]{32})-[0-9a-f]{16}-0[01]$/.exec(traceparent);
  if (match?.[1] === undefined) throw new Error(`the publish request carries no W3C traceparent: ${JSON.stringify(request.headers())}`);
  return match[1];
};

/** What the publish of `id` made: its request's trace id, and the row of the server's publish decision under that trace. */
interface Published {
  readonly trace: string;
  readonly decision: LogRow;
}

/**
 * Signs the editor in, opens `id`'s page and the dock, presses `Publish article` and waits for the server's publish
 * decision to reach the Log. The decision is the row under the request's trace whose policy is `publishArticle`.
 */
const publish = async (page: Page, id: string): Promise<Published> => {
  expect(listing.find((headline) => headline.id === id)?.status, `${id} is a draft`).toBe("draft");
  await signIn(page, "editor");
  await page.goto(`/articles/${id}`);
  await expect(page.getByTestId("publish-button")).toBeVisible({ timeout: 20_000 });
  await openedDock(page);

  const sent = page.waitForRequest((request) => request.method() === "POST" && new URL(request.url()).pathname === `/api/articles/${id}/publish`);
  await page.getByTestId("publish-button").click();
  const trace = traceOf(await sent);
  await expect(page.locator('[data-testid="meta"]:visible')).toContainText("published", { timeout: 15_000 });

  let decision: LogRow | undefined;
  await expect
    .poll(
      async () => {
        decision = (await readRows(page)).find((row) => row.trace === trace && row.policy.startsWith("publishArticle"));
        return decision !== undefined;
      },
      { timeout: 20_000, message: "the server's publish decision reached the Log under the request's trace" },
    )
    .toBe(true);
  if (decision === undefined) throw new Error("unreachable: the poll holds");
  return { trace, decision };
};

const command = (id: string) => CausedBy.Command({ name: COMMAND_NAME, path: pathOf(id) });

test.describe("the caused-by join in the development build (DVJOIN-02, BEH-QD-1074)", () => {
  test("the editor's publish decision is caused by the PublishArticle Command, in the cause column and the Inspector's line, by trace and by nothing else", async ({
    page,
  }) => {
    const { trace, decision } = await publish(page, FIRST_DRAFT);

    expect(decision.cause).toBe(dockText.joins.cell(command(FIRST_DRAFT)));
    expect(decision.description).toBe(dockText.joins.description(command(FIRST_DRAFT)));
    await expect(dock(page).getByRole("columnheader", { name: dockText.joins.cause, exact: true })).toBeVisible();

    // By trace and nothing else: every row the Command's name is on carries the request's trace, whatever its time. Read while the
    // Log is the open tab, before a selected row opens the Inspector in its place.
    const named = (await readRows(page)).filter((row) => row.cause.startsWith(COMMAND_NAME));
    expect(named.length).toBeGreaterThan(0);
    expect(named.filter((row) => row.trace !== trace).map((row) => row.index)).toEqual([]);
    // And the converse, so "exactly" holds both ways: every row under the request's trace names the Command, none reads `none recorded`.
    const traced = (await readRows(page)).filter((row) => row.trace === trace);
    expect(traced.length).toBeGreaterThan(0);
    expect(traced.filter((row) => row.cause !== dockText.joins.cell(command(FIRST_DRAFT))).map((row) => row.index)).toEqual([]);

    // The Inspector's line, on the row the cause column named.
    await rowOf(page, decision).click();
    const inspector = dock(page).getByRole("tabpanel", { name: "Inspector" });
    await expect(inspector.getByTestId("qadi-inspector-ids")).toContainText(`trace ${trace}`);
    await expect(inspector.getByTestId("qadi-inspector-cause")).toHaveText(dockText.joins.description(command(FIRST_DRAFT)));
    await expect(inspector.getByTestId("qadi-inspector-cause").locator("code")).toHaveText([COMMAND_NAME, pathOf(FIRST_DRAFT)]);

  });

  test("a decision the page asked for after the publish, under a trace of its own, reads none recorded: never blank and never no cause", async ({
    page,
  }) => {
    const { trace, decision } = await publish(page, SECOND_DRAFT);
    const none = CausedBy.NoCommandRecorded();

    // The invalidated queries ask again once the Command has run, each under a trace of its own, so each is a miss.
    let later: ReadonlyArray<LogRow> = [];
    await expect
      .poll(
        async () => {
          later = (await readRows(page)).filter((row) => row.index > decision.index && row.trace !== trace);
          return later.length;
        },
        { timeout: 20_000, message: "a decision after the publish, under another trace, reached the Log" },
      )
      .toBeGreaterThan(0);
    for (const row of later) {
      expect(row.cause, `row ${row.index} after the publish`).toBe(dockText.joins.cell(none));
      expect(row.description).toBe(dockText.joins.description(none));
    }

    const first = later[0];
    if (first === undefined) throw new Error("unreachable: the poll holds");
    await rowOf(page, first).click();
    await expect(dock(page).getByRole("tabpanel", { name: "Inspector" }).getByTestId("qadi-inspector-cause")).toHaveText(
      dockText.joins.description(none),
    );

    // No cell of the column is blank, and no cell or line anywhere on the page says `no cause`.
    for (const row of await readRows(page)) expect(row.cause, `row ${row.index} has a cause cell`).not.toBe("");
    await expect(page.getByText(/no cause/i)).toHaveCount(0);
  });
});

test.describe("the trace chip in the development build (DVJOIN-01, BEH-QD-1073)", () => {
  test("Copy for Effect DevTools puts the row's trace id on the clipboard, which is the request's trace, and announces Copied", async ({
    page,
    context,
  }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    const { trace, decision } = await publish(page, THIRD_DRAFT);

    await rowOf(page, decision).click();
    const inspector = dock(page).getByRole("tabpanel", { name: "Inspector" });
    // The row's own trace id, read from the Inspector's ids line, is the one the request carried.
    const ids = (await inspector.getByTestId("qadi-inspector-ids").textContent()) ?? "";
    const shown = /trace ([0-9a-f]{32})/.exec(ids)?.[1];
    expect(shown).toBe(trace);

    await inspector.getByRole("button", { name: dockText.joins.copyTrace, exact: true }).click();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(shown);
    await expect(inspector.getByTestId("qadi-trace-result")).toHaveText(dockText.joins.copy.copied);
    await expect(page.getByRole("status").filter({ hasText: dockText.joins.copy.copied })).toHaveCount(1);
    // The fallback is shown after a refusal only.
    await expect(inspector.getByRole("button", { name: dockText.joins.selectTrace })).toHaveCount(0);
  });
});

/**
 * The cause cell of the focused row in Chromium's accessibility tree: the sentence its `aria-describedby` names, how many times
 * a reader reaching the cell meets it in the cell's name and description together, its description, and whether the cell carries
 * a `title` (the plain page's `idCellInTheTree`, for the cause cell, which only this host's development build draws).
 */
const causeCellInTheTree = async (
  page: Page,
): Promise<{ readonly sentence: string; readonly reads: number; readonly description: string; readonly titled: boolean }> => {
  const selector = '[role="row"]:focus .qd-col-cause';
  const { sentence, titled } = await page.locator(DOCK_HOST).evaluate(
    (host, cellSelector) => {
      const cell = host.shadowRoot?.querySelector(cellSelector);
      const described = cell?.getAttribute("aria-describedby") ?? "";
      return {
        sentence: described === "" ? "" : (host.shadowRoot?.getElementById(described)?.textContent ?? ""),
        titled: cell?.hasAttribute("title") ?? false,
      };
    },
    selector,
  );
  const cdp = await page.context().newCDPSession(page);
  try {
    const found = await cdp.send("Runtime.evaluate", {
      expression: `document.querySelector(${JSON.stringify(DOCK_HOST)})?.shadowRoot?.querySelector(${JSON.stringify(selector)})`,
    });
    const objectId = found.result.objectId;
    if (objectId === undefined) throw new Error("no cause cell in the focused row");
    const { node } = await cdp.send("DOM.describeNode", { objectId });
    const { nodes } = await cdp.send("Accessibility.getFullAXTree");
    const cell = nodes.find((candidate) => candidate.backendDOMNodeId === node.backendNodeId);
    if (cell === undefined) throw new Error("the focused row's cause cell is not in the accessibility tree");
    const name = String(cell.name?.value ?? "");
    const description = String(cell.description?.value ?? "");
    const reads = sentence === "" ? 0 : `${name}\n${description}`.split(sentence).length - 1;
    return { sentence, reads, description, titled };
  } finally {
    await cdp.detach();
  }
};

/** Every column header of the Log whose text its own box does not wholly show: `scrollWidth` past `clientWidth`. */
const cutHeaders = (page: Page): Promise<ReadonlyArray<string>> =>
  dock(page)
    .getByRole("grid", { name: "Decisions" })
    .getByRole("columnheader")
    .evaluateAll((headers) =>
      headers.filter((header) => header.scrollWidth > header.clientWidth).map((header) => `${header.textContent ?? ""} (${String(header.scrollWidth)} > ${String(header.clientWidth)})`),
    );

test.describe("the caused-by join by keyboard (DVVER-01, DVVER-02; BEH-QD-1074, BEH-QD-1077, BEH-QD-1078)", () => {
  test("the publish decision's row reached by the grid's keys: its cause cell read once in Chromium's tree, the caused by line after Enter, axe at each", async ({
    page,
  }) => {
    test.setTimeout(90_000);
    expect(listing.find((headline) => headline.id === KEYBOARD_DRAFT)?.status, `${KEYBOARD_DRAFT} is a draft`).toBe("draft");
    const journey = await openByChord(page, `/articles/${KEYBOARD_DRAFT}`);

    // The publish, pressed with Enter on the page's own control, reached by Shift+Tab out of the dock.
    const button = page.getByTestId("publish-button");
    await pressAcross(page, journey, "Shift+Tab", "Publish article", () => button.evaluate((node) => node === document.activeElement));
    const sent = page.waitForRequest(
      (request) => request.method() === "POST" && new URL(request.url()).pathname === `/api/articles/${KEYBOARD_DRAFT}/publish`,
    );
    await page.keyboard.press("Enter");
    const trace = traceOf(await sent);
    await expect(page.locator('[data-testid="meta"]:visible')).toContainText("published", { timeout: 15_000 });
    // The newsroom's own control leaves with the publish, so the document's focus returns to its body: the host page's behaviour,
    // outside every island root, read here rather than judged as a dock step.
    expect(await page.evaluate(() => document.activeElement === document.body), "focus after the publish control left").toBe(true);

    let decision: LogRow | undefined;
    await expect
      .poll(
        async () => {
          decision = (await readRows(page)).find((row) => row.trace === trace && row.policy.startsWith("publishArticle"));
          return decision !== undefined;
        },
        { timeout: 20_000, message: "the server's publish decision reached the Log under the request's trace" },
      )
      .toBe(true);
    if (decision === undefined) throw new Error("unreachable: the poll holds");

    // Back into the dock and its grid, the roving row on the publish decision.
    await pressAcross(page, journey, "Tab", "the dock's selected tab", async () => (await focusedInDock(page))?.sectionTab === true);
    await tabShown(page, "Log");
    await pressUntil(page, journey, "Tab", "a row of the grid", (who) => who?.role === "row");
    // Found by the request's trace and its policy, never by its place: once the log holds 500 records every new one moves every index.
    await toRowWith(page, journey, "the publish decision", (row) => row.trace === trace && row.policy.startsWith("publishArticle"));
    expect((await focusedRowReading(page))?.trace).toBe(trace);
    const focusedCause = dock(page).locator('[role="row"]:focus .qd-col-cause');
    await expect(focusedCause).toContainText(dockText.joins.cell(command(KEYBOARD_DRAFT)));

    // J-AT: the cause cell's sentence is read once, as the cell's description, and no `title` repeats it (BEH-QD-1077).
    const cause = await causeCellInTheTree(page);
    expect(cause.sentence, "the control: the cause cell is described by the Command's sentence").toBe(dockText.joins.description(command(KEYBOARD_DRAFT)));
    expect(cause.description, "the cause cell's description is its sentence").toBe(cause.sentence);
    expect(cause.reads, "the cause cell's sentence is read once in Chromium's tree").toBe(1);
    expect(cause.titled, "the cause cell carries no title").toBe(false);
    await journey.scanned("the grid, its roving row on the publish decision");

    // Enter opens the row in the Inspector, whose `caused by` line names the Command.
    await page.keyboard.press("Enter");
    await tabShown(page, "Inspector");
    await expect.poll(async () => (await focusedInDock(page))?.role).toBe("tabpanel");
    await journey.step("Enter opens the publish decision in the Inspector");
    const inspector = dock(page).getByRole("tabpanel", { name: "Inspector" });
    await expect(inspector.getByTestId("qadi-inspector-ids")).toContainText(`trace ${trace}`);
    await expect(inspector.getByTestId("qadi-inspector-cause")).toHaveText(dockText.joins.description(command(KEYBOARD_DRAFT)));
    await journey.scanned("the Inspector's caused by line");
    await journey.finish();
  });

  test("at 720, 800 and 900 px every one of the Log's ten column headers reads whole (R6)", async ({ page }) => {
    const journey = await openByChord(page, CROSS_HOST_ARTICLE);
    await onSectionTab(page, "Log");
    await expect(dock(page).getByRole("grid", { name: "Decisions" }).getByRole("columnheader")).toHaveCount(10);
    for (const width of [720, 800, 900]) {
      await page.setViewportSize({ width, height: 800 });
      await expect.poll(() => dock(page).evaluate((node) => node.getBoundingClientRect().width), { message: `the dock is ${String(width)} px wide` }).toBe(width);
      expect(await cutHeaders(page), `the Log's ten headers at ${String(width)} px`).toEqual([]);
      await journey.step(`the selected Log tab at ${String(width)} px`);
    }
    await journey.finish();
  });
});
