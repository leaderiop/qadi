/**
 * The decisions backlog route, on the development server.
 *
 * The production build's route list is `decisions` and `diagnostics` (`allowInProduction`,
 * ADR-QD-245), so `/api/__decisions/backlog` is a 404 there; `next dev` mounts every route.
 * These two specs keep their titles and assertions from `../decision-log.spec.ts`, where they
 * ran before the production list narrowed, and run under the `development` project.
 */
import { expect, test } from "@playwright/test";
import * as Result from "effect/Result";
import { decodeStoredRecord } from "@qadi/core";

test.describe("the server's decision log in the dock", () => {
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
