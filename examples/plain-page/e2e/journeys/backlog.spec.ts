/**
 * A 5,000-record backlog arrives over the real stream, the log keeps every row, and each test owns its rows (DVVER-01).
 *
 * The preview serves the backlog the test's `qadi-fixture` cookie asks for (`fixture/Backlog.ts`, set by
 * `support/Fixture.ts`) through the stream's own encoding, so the dock decodes and batches it as it would a server's. The
 * page's 42 records stay beside it. Every backlog time lies outside theirs, so the oldest row is the backlog's first
 * record and the newest its last.
 */
import type { Page } from "@playwright/test";
import { grid, openDock, pill } from "../dock.ts";
import { evaluationIdOf, expect, rowsFor, test } from "../support/Fixture.ts";
import { backlogLoaded } from "../support/Waits.ts";

/** What `/api/__decisions` answered the page's cookies: its headers and the text of its first frames. */
interface RawAnswer {
  readonly contentType: string | null;
  readonly cacheControl: string | null;
  readonly text: string;
}

/**
 * Reads the decisions route from the page as a stream, until its `synced` frame has arrived or two seconds have passed,
 * then lets it go: the route holds the stream open, so a read of the whole body would never end.
 */
const rawAnswer = (page: Page): Promise<RawAnswer> =>
  page.evaluate(async () => {
    const abort = new AbortController();
    // A deadline, not a sleep: the read ends at the `synced` frame, or at two seconds when it never comes.
    const signal = AbortSignal.any([abort.signal, AbortSignal.timeout(2_000)]);
    const response = await fetch("/api/__decisions", { signal });
    const decoder = new TextDecoder();
    let text = "";
    try {
      const reader = response.body?.getReader();
      while (reader !== undefined && !/event: synced\ndata: [^\n]*\n\n/.test(text)) {
        const chunk = await reader.read();
        if (chunk.done) break;
        text += decoder.decode(chunk.value, { stream: true });
      }
    } catch {
      // The deadline's abort: what arrived before it is the answer.
    } finally {
      abort.abort();
    }
    return {
      contentType: response.headers.get("content-type"),
      cacheControl: response.headers.get("cache-control"),
      text,
    };
  });

/** The base answer of the route, byte for byte: no record, one `synced` frame. */
const EMPTY_LOG = 'event: synced\ndata: {"backlog":0}\n\n';

/** Opens the dock: a development page draws its pill at load, so the chord waits for it there. */
const openLoadedDock = async (page: Page): Promise<void> => {
  if (test.info().project.name === "development") await expect(pill(page)).toBeVisible();
  await openDock(page);
};

/** The evaluation ids of the log's oldest and newest rows, read by moving the grid's focus to each end. */
const endIds = async (page: Page, rows: number): Promise<{ readonly first: string; readonly last: string }> => {
  const idOf = (rowindex: number) =>
    grid(page).locator(`[role="row"][aria-rowindex="${String(rowindex)}"] [role="gridcell"].qd-col-id`);
  await grid(page).locator('[role="row"][tabindex="0"]').focus();
  await page.keyboard.press("Control+Home");
  await expect(idOf(2)).toBeVisible();
  const first = (await idOf(2).textContent()) ?? "";
  await page.keyboard.press("Control+End");
  await expect(idOf(rows + 1)).toBeVisible();
  const last = (await idOf(rows + 1).textContent()) ?? "";
  return { first, last };
};

test.describe("a namespaced backlog over the stream (DVVER-01)", () => {
  test("5,000 records load as 5,042 rows, the ends are the generator's records 0 and 4,999, and a second load shows the same", async ({
    page,
    ns,
  }) => {
    await page.goto("/");
    await openLoadedDock(page);
    await backlogLoaded(page, rowsFor(5_000));
    const ends = await endIds(page, rowsFor(5_000));
    expect(ends.first).toContain(evaluationIdOf(ns, 0));
    expect(ends.last).toContain(evaluationIdOf(ns, 4_999));

    const again = await page.context().newPage();
    await again.goto("/");
    await openLoadedDock(again);
    await backlogLoaded(again, rowsFor(5_000));
    expect(await endIds(again, rowsFor(5_000)), "a second load of the same namespace and seed").toEqual(ends);
    await again.close();
  });

  test.describe("the route's raw answer", () => {
    test.use({ backlog: 3 });

    test("the control: with the fixture's cookie it opens on the backlog's frames, then synced", async ({ page, ns }) => {
      await page.goto("/");
      const answer = await rawAnswer(page);
      expect(answer.contentType).toBe("text/event-stream");
      expect(answer.text.startsWith("id: 1.1\nevent: backlog\ndata: ")).toBe(true);
      expect(answer.text).toContain(evaluationIdOf(ns, 2));
      // Three decisions and the obligation record of the first: four frames, counted as the real route counts them.
      expect(answer.text.endsWith('event: synced\ndata: {"backlog":4}\n\n')).toBe(true);
    });

    test("without the cookie it is the base answer: no record, one synced frame", async ({ page }) => {
      await page.context().clearCookies({ name: "qadi-fixture" });
      await page.goto("/");
      const answer = await rawAnswer(page);
      expect(answer).toEqual({ contentType: "text/event-stream", cacheControl: "no-store", text: EMPTY_LOG });
    });

    // A mode outside the closed set leaves the whole cookie unparsed, a backlog of three included (T-128-19).
    for (const value of ["ns:BAD", "ns:t-malformed|backlog:abc|seed:7", "ns:t-mode|backlog:3|seed:7|mode:other"]) {
      test(`with a value outside the grammar (${value}) it is the base answer`, async ({ page }) => {
        await page.context().addCookies([{ name: "qadi-fixture", value, domain: "127.0.0.1", path: "/" }]);
        await page.goto("/");
        const answer = await rawAnswer(page);
        expect(answer).toEqual({ contentType: "text/event-stream", cacheControl: "no-store", text: EMPTY_LOG });
      });
    }
  });

  test.describe("with an empty backlog", () => {
    test.use({ backlog: 0 });

    test("the log shows the page's own 42 rows", async ({ page }) => {
      await page.goto("/");
      await openLoadedDock(page);
      // The page's 42 rows and the header, and not one of the stream's.
      await expect(grid(page)).toHaveAttribute("aria-rowcount", "43");
    });
  });
});
