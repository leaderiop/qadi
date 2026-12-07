/**
 * What the dock's Log shows of the server's decision log.
 *
 * The page copy at `/edge/double-count` tells a reader to "look for an **Edge**
 * row in the dock's Log" after calling `/api/edge/decide`. Before ARCH-11 the
 * aggregator ingested that record into a ring, the dock read the server only
 * over SSE, and the feed behind SSE never saw an ingested record — so no such
 * row could appear by any path (C10). One decision log is now the sink, the
 * backlog and the live stream, and each frame names its producer.
 */
import { expect, test } from "@playwright/test";
import * as Result from "effect/Result";
import { decodeStoredRecord } from "@qadi/core";
import { TOGGLE_CHORD, dock, filteredRowCount, openDock, pill, renderedRowsFrom } from "./dock.ts";

const as = (user: string) => [{
  name: "qadi-newsroom-user",
  value: user,
  domain: "127.0.0.1",
  path: "/",
}];

test.describe("the server's decision log in the dock", () => {
  test("an Edge-ingested record appears in the dock's Log", async ({ context, page }) => {
    // The chief editor holds `devtools:read`, so `/__decisions` is not refused.
    await context.addCookies(as("hakim"));
    await page.goto("/edge/double-count");
    // A production page draws no pill. Clicking before React hydrates only passes by winning
    // that race, and this test is about what the dock shows, so the chord opens the dock (which
    // takes the page hydrated) and collapses it again, as a reader would.
    await openDock(page);
    await page.keyboard.press(TOGGLE_CHORD);
    await expect(pill(page)).toBeVisible();

    await page.click('[data-testid="edge-call"]');
    await expect(page.getByTestId("edge-result")).toContainText("forward failures 0", {
      timeout: 15_000,
    });

    // Opened after the call: the island collects while collapsed, and an open dock covers the
    // lower half of the page the button sits in.
    await openDock(page);
    await expect.poll(() => renderedRowsFrom(page, "Edge"), { timeout: 5_000 }).toBeGreaterThan(0);
  });

  test("the dock shows server decisions older than any replay window", async ({ context, page, request }) => {
    // Forty server decisions before the dock opens. The feed this replaced
    // replayed 32, so a dock opened late could never show more than that; the
    // log's prelude hands over everything it retained.
    for (let i = 0; i < 40; i += 1) {
      const response = await request.get("/api/articles/the-harbour-contract", {
        headers: { cookie: "qadi-newsroom-user=hakim" },
      });
      expect(response.status()).toBe(200);
    }

    await context.addCookies(as("hakim"));
    await page.goto("/newsroom");
    await openDock(page);
    // The grid renders a window of rows, never all of them, so the count is the one it declares:
    // filtered to the server's half, `aria-rowcount` is the header row and every Server decision.
    await dock(page).getByRole("group", { name: "Environment" }).getByRole("button", { name: "Server" }).click();
    await expect.poll(() => filteredRowCount(page), { timeout: 20_000 }).toBeGreaterThanOrEqual(40);
  });

  test("/api/__decisions/backlog decodes, element by element", async ({ request }) => {
    await request.get("/api/articles/the-harbour-contract", { headers: { cookie: "qadi-newsroom-user=hakim" } });

    const response = await request.get("/api/__decisions/backlog", {
      headers: { cookie: "qadi-newsroom-user=hakim" },
    });
    expect(response.status()).toBe(200);
    const body: unknown = await response.json();
    expect(Array.isArray(body)).toBe(true);
    const elements: ReadonlyArray<unknown> = Array.isArray(body) ? body : [];
    expect(elements.length).toBeGreaterThan(0);
    for (const element of elements) {
      const decoded = decodeStoredRecord(element);
      expect(Result.isSuccess(decoded)).toBe(true);
    }
  });

  test("/api/__decisions/backlog refuses a reader without devtools:read", async ({ request }) => {
    const response = await request.get("/api/__decisions/backlog", {
      headers: { cookie: "qadi-newsroom-user=yasmine" },
    });
    expect(response.status()).toBe(403);
  });
});
