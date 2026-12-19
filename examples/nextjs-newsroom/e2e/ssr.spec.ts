/**
 * What the server sent, before any JavaScript ran.
 *
 * Every assertion in this file reads the **served HTML**. Nothing waits for
 * hydration, nothing polls, and nothing races — which is what makes "no flash" a
 * testable claim rather than a hopeful one. A test that asserted the same thing
 * after hydration would pass on a page with a flash and prove nothing.
 */
import { expect, test } from "@playwright/test";
import type { APIRequestContext } from "@playwright/test";
import { TOGGLE_CHORD, dock, filteredRowCount, openDock } from "./dock.ts";
import { quietFor } from "./support/Waits.ts";

const as = (user: string) => [{
  name: "qadi-newsroom-user",
  value: user,
  domain: "127.0.0.1",
  path: "/",
}];

/**
 * The raw bytes, with no browser in the way. The `request` fixture resolves a path against the project's
 * `baseURL`, so a run on another port asks that port and never a server this file did not start.
 */
const served = async (request: APIRequestContext, path: string, user: string): Promise<string> => {
  const response = await request.get(path, { headers: { cookie: `qadi-newsroom-user=${user}` } });
  expect(response.status()).toBe(200);
  return response.text();
};

const states = (html: string): Record<string, number> => {
  const counts: Record<string, number> = {};
  for (const match of html.matchAll(/data-state="([A-Za-z]+)"/g)) {
    const key = match[1] ?? "";
    counts[key] = (counts[key] ?? 0) + 1;
  }
  return counts;
};

test.describe("seeded server rendering", () => {
  test("the newsroom serves settled guards and no pending ones", async ({ request }) => {
    const html = await served(request, "/newsroom", "omar");
    const counts = states(html);

    expect(counts["Pending"]).toBeUndefined();
    expect(counts["Rechecking"]).toBeUndefined();
    expect((counts["Allowed"] ?? 0) + (counts["Denied"] ?? 0)).toBeGreaterThan(5);
  });

  test("the same page for a Reader is settled too, and differently", async ({ request }) => {
    const html = await served(request, "/newsroom", "yasmine");
    const counts = states(html);

    expect(counts["Pending"]).toBeUndefined();
    expect(counts["Denied"] ?? 0).toBeGreaterThan(counts["Allowed"] ?? 0);
  });

  test("the unseeded page serves pending guards — the flash, for contrast", async ({ request }) => {
    const html = await served(request, "/spa", "omar");
    const counts = states(html);

    // The point of the control. Same guards, same subject, nothing seeded.
    expect(counts["Pending"] ?? 0).toBeGreaterThan(0);
  });
});

test.describe("what crosses to the browser", () => {
  test("a Reader is never sent a source contact", async ({ request }) => {
    const html = await served(request, "/newsroom", "yasmine");

    // Not "is hidden" — is absent. A guard chooses what to render; a prop
    // crosses before anything is rendered, which is how this leaked once.
    expect(html).not.toContain("port authority clerk");
    expect(html).not.toContain("Do not name the clerk");
  });

  test("an Editor is sent it, because they are entitled to it", async ({ request }) => {
    const html = await served(request, "/newsroom", "omar");
    expect(html).toContain("port authority clerk");
  });

  test("a denial's reason is withheld unless the page asks", async ({ request }) => {
    const html = await served(request, "/edge/leakage", "yasmine");

    // The default payload carries a tagged `Withheld` where a denial's reason
    // would be, with no invented stand-in sentence; the opt-in one, which this
    // page also prints, names the branch that refused (BEH-QD-147).
    expect(html).toContain("Withheld");
    // `\b`, because "dehydrated" is ordinary prose on this page.
    expect(html).not.toMatch(/\bhydrated\b/);
    expect(html).toContain("may read this article");
  });
});

test.describe("the guarded devtools routes", () => {
  test("refuse an anonymous reader", async ({ request }) => {
    const response = await request.get("/api/__decisions");
    expect(response.status()).toBe(403);
  });

  test("refuse an authenticated reader without the permission", async ({ request }) => {
    const response = await request.get("/api/__decisions", {
      headers: { cookie: "qadi-newsroom-user=yasmine" },
    });
    // Authenticated and still refused, so the guard is a policy decision rather
    // than a credential check.
    expect(response.status()).toBe(403);
  });

  test("stream to a reader the policy permits", async ({ baseURL }) => {
    if (baseURL === undefined) throw new Error("the project names no baseURL");
    // `fetch`, not the `request` fixture: a stream has no end to wait for, and the
    // fixture reads a body whole. The origin is still the project's own.
    const controller = new AbortController();
    const response = await fetch(new URL("/api/__decisions", baseURL), {
      headers: { cookie: "qadi-newsroom-user=hakim" },
      signal: controller.signal,
    });

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("text/event-stream");
    // Without this a proxy buffers the stream into oblivion and the feed appears
    // to hang rather than to work slowly.
    expect(response.headers.get("x-accel-buffering")).toBe("no");
    controller.abort();
  });
});

test.describe("the proxy is not a security boundary", () => {
  test("a forged x-middleware-subrequest changes nothing", async ({ request }) => {
    const plain = await request.get("/api/articles/night-shift", {
      headers: { cookie: "qadi-newsroom-user=yasmine" },
    });
    const forged = await request.get("/api/articles/night-shift", {
      headers: {
        cookie: "qadi-newsroom-user=yasmine",
        "x-middleware-subrequest": "middleware:middleware:middleware",
      },
    });

    expect(plain.status()).toBe(403);
    expect(forged.status()).toBe(403);
  });

  test("a claimed identity changes nothing", async ({ request }) => {
    const claimed = await request.get("/api/articles/night-shift", {
      headers: { cookie: "qadi-newsroom-user=yasmine", "x-claimed-user": "hakim" },
    });
    expect(claimed.status()).toBe(403);
  });

  test("the cookie is what decides", async ({ request }) => {
    const editor = await request.get("/api/articles/night-shift", {
      headers: { cookie: "qadi-newsroom-user=omar" },
    });
    expect(editor.status()).toBe(200);
  });
});

test.describe("the port endpoints answer only about the session", () => {
  test("a question about another subject is refused, not answered about the cookie", async ({ request }) => {
    const response = await request.post("/api/ports/AttributeResolver", {
      headers: { cookie: "qadi-newsroom-user=yasmine" },
      data: { subjectId: "hakim", attribute: "clearance" },
    });
    const body = await response.text();

    // A 403 and no data: neither Hakim's clearance nor Yasmine's under Hakim's name.
    expect(response.status()).toBe(403);
    expect(body).not.toContain('"level"');
    expect(JSON.parse(body)).toEqual({ _tag: "Refused", reason: "SubjectMismatch" });
  });
});

test.describe("the browser half", () => {
  test("a seeded allow is replaced by this client's own denial", async ({ context, page, request }) => {
    // The seed is asserted against the **served bytes**, not against the page
    // after hydration: the HTML carries the server's allow, and the browser's
    // first frames and this client's first check read that same seed (ADR-QD-039).
    // Allowed → Denied is the whole sequence, and only the first is in the HTML.
    const html = await served(request, "/edge/divergent", "omar");
    expect(html).toContain('data-testid="state-standing" data-state="Allowed"');

    await context.addCookies(as("omar"));
    await page.goto("/edge/divergent");

    // Re-checked: the standing was revoked between that render and this.
    await expect(page.getByTestId("state-standing")).toHaveAttribute("data-state", "Denied", {
      timeout: 15_000,
    });

    // The two-step sequence, recorded per render rather than polled — the seed
    // stays visible until this client's own answer replaces it, with no pending
    // state between.
    await expect(page.getByTestId("seen-sequence")).toHaveAttribute(
      "data-seen",
      "Success(SeededAllow),Success(Deny)",
    );
  });

  test("a copy of the atom set seeds the same questions", async ({ context, page }) => {
    await context.addCookies(as("omar"));
    await page.goto("/edge/wrapped-atoms");

    await expect(page.getByTestId("registered-count")).toHaveText("1");
    await expect(page.getByTestId("copy-count")).toHaveText("1");
    await expect(page.getByTestId("wrapped-drops")).toContainText("none");
  });

  test("a payload for another subject is refused whole", async ({ context, page }) => {
    await context.addCookies(as("omar"));
    await page.goto("/edge/wrong-subject");

    await expect(page.getByTestId("drops-wrong-subject")).toContainText("PayloadSubjectMismatch");
  });

  test("three undecodable entries are reported once", async ({ context, page }) => {
    await context.addCookies(as("omar"));
    await page.goto("/edge/version-skew");

    const drops = page.getByTestId("drops-version-skew");
    await expect(drops).toContainText("UndecodablePolicy");
    await expect(drops).toContainText("× 3");
    // One line, not three.
    await expect(drops.locator("li")).toHaveCount(1);
  });

  test("an action re-authorizes whatever the button looked like", async ({ context, page }) => {
    await context.addCookies(as("yasmine"));
    await page.goto("/edge/action");

    const button = page.getByTestId("publish-button-the-harbour-contract");
    await expect(button).toHaveAttribute("data-allowed", "false");
    await button.click();

    const outcome = page.getByTestId("publish-outcome-the-harbour-contract");
    await expect(outcome).toHaveAttribute("data-ok", "false");
    // A refusal, and it says which rule refused — not a generic 403.
    await expect(outcome).toContainText("refused:");
  });
});

/**
 * What the browser found, and what can actually be pinned here.
 *
 * Both of these failed in front of a person after passing their unit tests,
 * which is the argument for having driven the app at all. Only one is a
 * regression guard: the other reproduced solely under `next dev`, and this suite
 * runs a production build, so it stays green on the broken version. Its comment
 * says so rather than letting the green tick imply otherwise.
 *
 * A third candidate was dropped entirely — see the README's open items. It
 * asserted a cause that measurement did not support, and passed for an unrelated
 * reason, which is worse than having no test at all.
 */
test.describe("regressions found by driving the app", () => {
  /** Switching to another user, and the control agreeing that it happened. */
  const switchTo = async (page: import("@playwright/test").Page, user: string) => {
    await page.selectOption("select[name=user]", user);
    await page.click("form button[type=submit]");
  };

  /**
   * **This does not guard the bug it was written for**, and saying so is the
   * point of the comment.
   *
   * The switcher reported the wrong user in `next dev` and never in
   * `next start` — measured both ways, with and without the `key` that fixes it.
   * This suite runs against a production build, so it would pass on the broken
   * version, and it did: removing the fix left it green.
   *
   * It is kept because it asserts something true and cheap — that switching
   * changes both the control and the decisions under it — and because a reader
   * who finds the `key` in `Shell.tsx` and looks for its test should find this
   * and the reason it is not one.
   */
  test("the user switcher reports the user it switched to", async ({ context, page }) => {
    await context.addCookies(as("yasmine"));
    await page.goto("/newsroom");

    await switchTo(page, "omar");

    await expect(page.locator("select[name=user]")).toHaveValue("omar", { timeout: 15_000 });
    await expect(page.getByTestId("state-read:the-harbour-contract"))
      .toHaveAttribute("data-state", "Allowed");
  });

  test("the server feed connects after switching to a subject who may read it", async ({
    context,
    page,
  }) => {
    // `/__decisions` is guarded, so the EventSource is authorized as whoever
    // held the session when it opened. Built once at module scope, a refusal was
    // never retried and switching to a permitted subject left the panel with the
    // browser's own decisions and none of the server's.
    //
    // A production build probes before it loads the dock, so a subject without `devtools:read` reads no dock
    // and no refused note: the chord is answered 403 and nothing loads.
    await context.addCookies(as("yasmine"));
    const statuses: Array<number> = [];
    page.on("response", (response) => {
      if (new URL(response.url()).pathname === "/api/__diagnostics") statuses.push(response.status());
    });
    await page.goto("/newsroom");
    await expect
      .poll(
        async () => {
          if (statuses.length === 0) await page.keyboard.press(TOGGLE_CHORD);
          return statuses;
        },
        { timeout: 15_000 },
      )
      .toEqual([403]);
    await expect(dock(page)).toHaveCount(0);

    await switchTo(page, "hakim");

    await expect(page.locator("select[name=user]")).toHaveValue("hakim", { timeout: 15_000 });
    // The grid renders a window of rows, so the Server half is counted the way the grid declares it:
    // filtered to Server, `aria-rowcount` is the header row and every Server decision.
    await openDock(page);
    await dock(page).getByRole("group", { name: "Environment" }).getByRole("button", { name: "Server" }).click();
    await expect.poll(() => filteredRowCount(page), { timeout: 20_000 }).toBeGreaterThan(0);
  });

  test("a disagreement with the seed is announced", async ({ context, page }) => {
    // `/edge/divergent`'s verdict changes from its seed, and for a while nothing
    // said so. The seed is a dependency of the decision atom and nothing mounts
    // it, so a registry could drop its value — and whether the disagreement was
    // reported became a fact about registry lifetime rather than the decision.
    await context.addCookies(as("omar"));
    await page.goto("/edge/divergent");

    await expect(page.getByTestId("state-standing")).toHaveAttribute("data-state", "Denied", {
      timeout: 15_000,
    });
    await expect(page.getByTestId("mismatch-report")).toContainText("disagreements reported: 1");
  });

  test("invalidating re-asks the ports", async ({ context, page }) => {
    // Counted at the network, because the symptom was absence: the atoms really
    // were discarded and really were recomputed, and a `DecisionCache` in the
    // layer answered the recomputation, so nothing was ever asked again.
    await context.addCookies(as("hakim"));
    await page.goto("/edge/invalidate");
    await expect(page.getByTestId("safe-standing (over HTTP)"))
      .toHaveAttribute("data-state", "Allow", { timeout: 15_000 });

    let portCalls = 0;
    page.on("request", (request) => {
      if (request.url().includes("/api/ports/AttributeResolver")) portCalls += 1;
    });
    // Settle first, so nothing in flight is counted as a consequence of the click.
    await quietFor(page, 1_500, "the port requests the page's own load started have been answered, so none is counted as the click's");
    portCalls = 0;

    await page.click('[data-testid="invalidate"]');

    await expect.poll(() => portCalls, { timeout: 15_000 }).toBeGreaterThan(0);
  });
});
