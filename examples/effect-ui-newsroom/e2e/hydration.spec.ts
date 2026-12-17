/**
 * The browser halves of every claim: the adoption window, two requests for the desk, the hidden action, the forged
 * projection, going back after a switch, the fresh branch and the canary.
 *
 * Each has an in-process proof under `test/` (happy-dom, the app's own web handler as the network). These run the
 * production build in Chromium, where the requests a page makes are real, the cookie jar is the browser's, and
 * `pageshow` is the browser's event. The one thing a page lets a test read of itself is `window.newsroomE2e`
 * (`src/client/main.ts`): the client's own message log, because the adoption window is a property of that log and
 * not of the network.
 *
 * A signed-in page is made with `page.request.post("/session", ...)`, which fills the same cookie jar the page uses.
 */
import { expect, test } from "@playwright/test";
import type { BrowserContext, Page } from "@playwright/test";
import { DecisionsRequest, decodeDecisionsAnswer } from "@qadi/core";
import * as Result from "effect/Result";
import * as Schema from "effect/Schema";
import { CANARY, karimPoliticsDraft, nadiaCanaryDraft } from "../src/domain/articles.ts";
import { catalog } from "../src/domain/policies.ts";
import { subjectKeyFromHeader } from "../src/client/SubjectCookie.ts";
import type { Persona } from "../src/domain/users.ts";
import { decideQuiet } from "./support/Waits.ts";

const DRAFT = karimPoliticsDraft;
const ARTICLE = `/articles/${DRAFT.id}`;
const DecideBody = Schema.fromJsonString(DecisionsRequest);

const signIn = async (page: Page, user: Persona): Promise<void> => {
  const answer = await page.request.post("/session", { data: { user } });
  expect(answer.status()).toBe(204);
};

/** The key the server last set in `qadi_subject`, read as the app reads it. */
const subjectKeyIn = async (context: BrowserContext) =>
  subjectKeyFromHeader((await context.cookies()).map((cookie) => `${cookie.name}=${cookie.value}`).join("; "));

/** One `POST /__decide` as the page sent it: the key it asked as, and the policy of each row. */
interface Asked {
  readonly subject: string;
  readonly policies: ReadonlyArray<string>;
}

/** Records every request the page makes to the decisions route. */
const recordDecisions = (page: Page): ReadonlyArray<Asked> => {
  const asked: Array<Asked> = [];
  page.on("request", (request) => {
    if (request.method() !== "POST" || new URL(request.url()).pathname !== "/__decide") return;
    const body = Schema.decodeUnknownSync(DecideBody)(request.postData());
    asked.push({ subject: body.subject, policies: body.rows.map((row) => row.policy.split("#")[0] ?? "") });
  });
  return asked;
};

/** Waits until the client has adopted the page and asked for its re-check, then until its decisions requests are quiet (the dock's stream stays open). */
const settled = async (page: Page): Promise<void> => {
  await page.waitForFunction(() => (window.newsroomE2e?.decisionFetches().length ?? 0) > 0);
  await decideQuiet(page);
};

test.describe("the adoption window", () => {
  test("a seeded page fetches nothing inside the adoption window", async ({ page }) => {
    await signIn(page, "editor");
    await page.goto(ARTICLE);
    await settled(page);

    const fetches = await page.evaluate(() => window.newsroomE2e?.decisionFetches() ?? []);
    // The startup re-check is real (there are fetches), and every one began after the window closed.
    expect(fetches.length).toBeGreaterThan(0);
    expect(fetches.filter((fetch) => fetch.inWindow)).toEqual([]);
  });

  test("the desk re-checks its 200 rows in two requests for editArticle", async ({ page }) => {
    await signIn(page, "editor");
    const asked = recordDecisions(page);
    await page.goto("/");
    await settled(page);

    const edits = asked.filter((call) => call.policies.includes("editArticle"));
    expect(edits).toHaveLength(2);
    expect(edits.map((call) => call.policies.filter((policy) => policy === "editArticle").length)).toEqual([100, 100]);
  });
});

test.describe("the hidden action, served with no JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  for (const [user, path] of [
    ["reporter", `/articles/${nadiaCanaryDraft.id}`],
    ["reader", "/articles/a-099"],
  ] as const) {
    test(`the publish button is absent from the HTML served to a ${user}`, async ({ page }) => {
      await signIn(page, user);
      await page.goto(path);
      await expect(page.locator("h1")).toHaveCount(1);
      await expect(page.getByTestId("publish-button")).toHaveCount(0);
    });
  }

  test("the publish button is in the HTML served to an editor", async ({ page }) => {
    await signIn(page, "editor");
    await page.goto(ARTICLE);
    await expect(page.getByTestId("publish-button")).toBeVisible();
  });
});

test.describe("the hidden action, hydrated", () => {
  for (const [user, path] of [
    ["reporter", `/articles/${nadiaCanaryDraft.id}`],
    ["reader", "/articles/a-099"],
  ] as const) {
    test(`the publish button stays absent for a ${user} once the page is hydrated`, async ({ page }) => {
      await signIn(page, user);
      await page.goto(path);
      await settled(page);
      await expect(page.locator("h1")).toHaveCount(1);
      await expect(page.getByTestId("publish-button")).toHaveCount(0);
    });
  }

  test("the publish button is shown to an editor once the page is hydrated", async ({ page }) => {
    await signIn(page, "editor");
    await page.goto(ARTICLE);
    await settled(page);
    await expect(page.getByTestId("publish-button")).toBeVisible();
  });
});

test.describe("enforcement", () => {
  test("a forged projection allowed by /__decide is refused 403 by both guarded routes", async ({ page, context }) => {
    await signIn(page, "reporter");
    const key = await subjectKeyIn(context);
    expect(key).toBeDefined();
    // The lie: this draft is the reporter's own, and it is published.
    const forged = { id: DRAFT.id, authorId: "nadia", desk: DRAFT.desk, status: "published" };

    const decided = await page.request.post("/__decide", {
      data: { subject: key, rows: [{ id: "r0", policy: catalog.ref("readArticle"), resource: forged }] },
    });
    expect(decided.status()).toBe(200);
    const answer = decodeDecisionsAnswer(await decided.json());
    if (Result.isFailure(answer) || answer.success._tag !== "Answered") throw new Error("not an answered reply");
    expect(answer.success.rows.map((row) => row.answer._tag)).toEqual(["SeededAllow"]);

    expect((await page.request.get(`/api/articles/${DRAFT.id}`)).status()).toBe(403);
    expect((await page.request.post(`/api/articles/${DRAFT.id}/publish`, { data: forged })).status()).toBe(403);
  });
});

test.describe("switching the subject", () => {
  test("going back after a switch shows the new subject's page", async ({ page, context }) => {
    await signIn(page, "editor");
    const asked = recordDecisions(page);
    await page.goto(ARTICLE);
    await settled(page);
    await expect(page.getByTestId("publish-button")).toBeVisible();

    await page.getByRole("link", { name: "Desk", exact: true }).click();
    await expect(page.getByTestId("lede")).toBeVisible();
    await settled(page);

    // Switch to the reporter, in the app, with no reload.
    await page.getByTestId("user-select").selectOption("reporter");
    await page.getByTestId("switch-user").click();
    await expect(page.getByTestId("viewer")).toHaveText("Nadia — Reporter");
    await settled(page);
    const reporterKey = await subjectKeyIn(context);
    expect(reporterKey).toBeDefined();
    const afterSwitch = asked.length;

    await page.goBack();
    await expect(page.getByTestId("withheld")).toBeVisible();
    await settled(page);
    // `settled` cannot wait for this: it passes at once on a same-document navigation, where the load state is already
    // reached and the fetch count is already above zero, so the page's own re-ask is waited for by what it records.
    await expect.poll(() => asked.length).toBeGreaterThan(afterSwitch);
    // The previous subject's publish button is gone, and everything asked since the switch was asked as the new one.
    await expect(page.getByTestId("publish-button")).toHaveCount(0);
    const since = asked.slice(afterSwitch);
    expect(since.length).toBeGreaterThan(0);
    expect(since.every((call) => call.subject === reporterKey)).toBe(true);
  });

  test("going back to a page left open as another subject re-reads the cookie", async ({ page, context }) => {
    await signIn(page, "editor");
    await page.goto(ARTICLE);
    await settled(page);
    await expect(page.getByTestId("publish-button")).toBeVisible();

    // Away, to another page of the app, and a switch made while this one is away.
    await page.goto("/nothing-is-here");
    await signIn(page, "reporter");
    await page.goBack();

    // The page was either restored from the back-forward cache (and `pageshow` re-read the cookie) or rendered again.
    // Either way it is the reporter's: no publish button, and the article is withheld.
    await expect(page.getByTestId("withheld")).toBeVisible();
    await expect(page.getByTestId("publish-button")).toHaveCount(0);
    expect(await subjectKeyIn(context)).toBeDefined();
  });

  test("a pageshow after the cookie changed switches the subject", async ({ page, context }) => {
    await signIn(page, "editor");
    const asked = recordDecisions(page);
    await page.goto(ARTICLE);
    await settled(page);
    await expect(page.getByTestId("publish-button")).toBeVisible();
    const before = asked.length;

    // The cookie changes out of the page's sight, and the browser tells the page it was shown again.
    await signIn(page, "reporter");
    const reporterKey = await subjectKeyIn(context);
    await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true })));

    await expect(page.getByTestId("withheld")).toBeVisible();
    await settled(page);
    await expect.poll(() => asked.length).toBeGreaterThan(before);
    await expect(page.getByTestId("publish-button")).toHaveCount(0);
    const since = asked.slice(before);
    expect(since.length).toBeGreaterThan(0);
    expect(since.every((call) => call.subject === reporterKey)).toBe(true);
  });
});

test.describe("the fresh branch", () => {
  test("a tampered page state renders the app once", async ({ page }) => {
    await signIn(page, "editor");
    // The document comes back with its `#state` replaced by text that is no page state.
    await page.route(
      (url) => url.pathname === ARTICLE,
      async (route) => {
        const response = await route.fetch();
        const tampered = (await response.text()).replace(
          /(<script type="application\/json" id="state">)[\s\S]*?(<\/script>)/,
          "$1this is not the state of any page$2",
        );
        await route.fulfill({ response, body: tampered });
      },
    );
    await page.goto(ARTICLE);
    await expect(page.getByTestId("publish-button")).toBeVisible();
    await settled(page);

    await expect(page.locator("main#content")).toHaveCount(1);
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page.getByTestId("toolbar")).toHaveCount(1);
  });
});

test.describe("the canary", () => {
  test("the canary reaches nothing the browser receives for a reader, and does for the author", async ({ page }) => {
    const canaryPath = `/articles/${nadiaCanaryDraft.id}`;

    // A reader may not read the draft: its body is in no page, response or log.
    await signIn(page, "reader");
    // Each body is read by a promise kept here, so the assertions below wait for every response the page received.
    const pending: Array<Promise<{ readonly url: string; readonly body: string }>> = [];
    page.on("response", (response) => {
      pending.push(response.text().then((body) => ({ url: response.url(), body }), () => ({ url: response.url(), body: "" })));
    });
    await page.goto(canaryPath);
    await settled(page);
    await expect(page.getByTestId("withheld")).toBeVisible();
    expect(await page.content()).not.toContain(CANARY);
    const received = await Promise.all(pending);
    // The replies the check is about were among them: the document and a decisions answer.
    const paths = received.map((answer) => new URL(answer.url).pathname);
    expect(paths).toContain(canaryPath);
    expect(paths).toContain("/__decide");
    expect(received.filter((answer) => answer.body.includes(CANARY))).toEqual([]);
    expect(await page.evaluate(() => window.newsroomE2e?.logText() ?? "")).not.toContain(CANARY);
    await page.removeAllListeners("response");

    // The control: the author reads it, so the check above is not an empty one.
    await signIn(page, "reporter");
    await page.goto(canaryPath);
    await settled(page);
    await expect(page.getByTestId("body")).toContainText(CANARY);
  });
});
