/**
 * The dock's two joins in the development build, on a real Effect UI host (ADR-QD-249, BEH-QD-1073, BEH-QD-1074,
 * INV-QD-516, DVJOIN-01, DVJOIN-02).
 *
 * The editor opens a draft, opens the dock and presses the publish control. The browser's `PublishArticle` Command sends the
 * guarded `POST`, and the request carries the Command's trace as a `traceparent` header, so the server records its publish
 * decision under that trace. The spec reads the trace id off the request itself and finds the decision by it, which is the
 * only way a row is joined: the `cause` column names `PublishArticle` and its path, the Inspector says it in its `caused by`
 * line, and the Command's own rows are exactly the rows that carry the request's trace.
 *
 * The sentences are `dockText.joins`', never read back from the page they judge. Each test publishes a draft of its own, which
 * no other spec reads, so the spec holds in any order and beside the others; it publishes once per server, and `playwright test`
 * starts a fresh server for each run.
 */
import { CausedBy, dockText } from "@qadi/devtools";
import { expect, test } from "@playwright/test";
import type { Locator, Page, Request } from "@playwright/test";
import { listing } from "../../src/domain/listing.ts";
import { dock, openedDock, signIn } from "./dock.ts";

/** The name the Command logs under, `newsroom/PublishArticle` in `src/ui/Commands.ts`. */
const COMMAND_NAME = "newsroom/PublishArticle";

/** The path of the page instance the control sits in: the article page, under the app root, for the article it shows. */
const pathOf = (id: string): string => `/App/ArticlePage[/articles/${id}]`;

/** A generated draft no other spec reads (`a-002`: the listing makes every fourth article a draft). */
const FIRST_DRAFT = "a-002";

/** One Log row as the join reads it: its place in the grid, its trace, the policy it names, and its `cause` cell and description. */
interface LogRow {
  readonly index: number;
  readonly trace: string;
  readonly policy: string;
  readonly cause: string;
  readonly description: string;
}

/** The Log's body rows now drawn: the grid is virtualised, and a row is addressed by its `aria-rowindex`. */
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
            trace: /trace ([0-9a-f]+)/.exec(id.textContent ?? "")?.[1] ?? "",
            policy: row.querySelector(".qd-col-policy")?.textContent ?? "",
            cause: cause.firstChild?.textContent ?? "",
            description: cause.querySelector(".qd-visually-hidden")?.textContent ?? "",
          },
        ];
      }),
    );

/** The row of a Log whose id cell carries `trace`, selected by its `aria-rowindex`. */
const rowAt = (page: Page, index: number): Locator =>
  dock(page).getByRole("grid", { name: "Decisions" }).locator(`[role="row"][aria-rowindex="${index}"]`);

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

    // The Inspector's line, on the row the cause column named.
    await rowAt(page, decision.index).click();
    const inspector = dock(page).getByRole("tabpanel", { name: "Inspector" });
    await expect(inspector.getByTestId("qadi-inspector-ids")).toContainText(`trace ${trace}`);
    await expect(inspector.getByTestId("qadi-inspector-cause")).toHaveText(dockText.joins.description(command(FIRST_DRAFT)));
    await expect(inspector.getByTestId("qadi-inspector-cause").locator("code")).toHaveText([COMMAND_NAME, pathOf(FIRST_DRAFT)]);

  });
});
