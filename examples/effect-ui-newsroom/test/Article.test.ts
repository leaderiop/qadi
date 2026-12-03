// @vitest-environment happy-dom
/**
 * The article page of EXAPP-03: its content is decided on the server and reaches the page only as the
 * app's `ArticleContent` answer, `Readable` or `Withheld`, and its actions bar follows the decisions.
 *
 * Everything runs through the app's own handler: the page is the one production serves, the client
 * role hydrates it, and the content fetch and every `/__decide` call reach the real routes.
 */
import { assert, describe, it } from "@effect/vitest";
import { QadiDecision } from "@qadi/effect-ui";
import * as Effect from "effect/Effect";
import { Query } from "effect/ui";
import { karimPoliticsDraft, nadiaCanaryDraft } from "../src/domain/articles.ts";
import { catalog } from "../src/domain/policies.ts";
import { userOf } from "../src/domain/users.ts";
import { ArticleContent } from "../src/ui/ArticleContent.ts";
import { PublishArticle } from "../src/ui/Commands.ts";
import { makeHarness } from "./support/Harness.ts";

const DRAFT = `/articles/${nadiaCanaryDraft.id}`;
/** A draft the editor (politics desk) may read and publish. */
const POLITICS_DRAFT = `/articles/${karimPoliticsDraft.id}`;
const PUBLISH_BUTTON = '[data-testid="publish-button"]';

describe("the article's content", () => {
  it.live("a withheld article renders the withheld note and no body", () =>
    Effect.gen(function* () {
      const harness = yield* makeHarness();
      // The reader may not read another person's draft.
      const served = yield* harness.serve(DRAFT, "reader");
      const seen = yield* harness.hydrate(served, harness.subjectKey());

      assert.deepStrictEqual(seen.problems, []);
      for (const text of [served.html, seen.last.text]) {
        assert.include(text, "This article is withheld");
        assert.notInclude(text, nadiaCanaryDraft.body);
        assert.notInclude(text, "Loading article");
      }
      // The page has the id and nothing of the article: no meta line, no title.
      assert.include(seen.last.text, `Article ${nadiaCanaryDraft.id}`);
      assert.notInclude(seen.last.text, `${nadiaCanaryDraft.desk} desk`);
      assert.notInclude(seen.last.text, nadiaCanaryDraft.title);
    }),
  );

  it.live("a readable article renders its title, meta line and body", () =>
    Effect.gen(function* () {
      const harness = yield* makeHarness();
      // The reporter wrote it.
      const served = yield* harness.serve(DRAFT, "reporter");
      const seen = yield* harness.hydrate(served, harness.subjectKey());

      assert.deepStrictEqual(seen.problems, []);
      assert.include(served.html, "business desk · draft · by nadia");
      for (const text of [served.html.replaceAll("&#39;", "'"), seen.last.text]) {
        assert.include(text, nadiaCanaryDraft.title);
        assert.include(text, nadiaCanaryDraft.body);
      }
      assert.include(seen.last.text, "business desk · draft · by nadia");
      assert.notInclude(seen.last.text, "This article is withheld");
    }),
  );
});

describe("publishing", () => {
  it.live("the publish button is absent for a reporter and a reader, served and hydrated, and present for an editor", () =>
    Effect.gen(function* () {
      for (const persona of ["editor", "reporter", "reader"] as const) {
        const harness = yield* makeHarness();
        const served = yield* harness.serve(POLITICS_DRAFT, persona);
        const seen = yield* harness.hydrate(served, harness.subjectKey());
        assert.deepStrictEqual(seen.problems, [], persona);

        const allowed = persona === "editor";
        for (const text of [served.html, ...seen.frames.map((frame) => frame.text)]) {
          assert.strictEqual(text.includes("Publish article"), allowed, persona);
        }
        assert.strictEqual(served.html.includes('data-testid="publish-button"'), allowed, persona);
        assert.strictEqual(seen.last.testIds.includes("publish-button"), allowed, persona);
        if (!allowed) {
          // Denied is nothing at all: no placeholder, no text, in the served page or in any client frame once settled.
          assert.notInclude(seen.last.text, "Checking");
          assert.isFalse(seen.last.states.includes("Denied"), persona);
        }
      }
    }),
  );

  it.effect("publishing lists invalidates as a function that covers every decision and the content", () =>
    Effect.gen(function* () {
      const harness = yield* makeHarness();
      const key = yield* harness.keyOf(userOf("editor").subject);
      const publish = PublishArticle.make({ id: karimPoliticsDraft.id });
      assert.isTrue(Query.invalidatesEntry(publish, QadiDecision, { subject: key, policy: catalog.ref("publishArticle") }));
      assert.isTrue(Query.invalidatesEntry(publish, ArticleContent, { id: karimPoliticsDraft.id, subject: key }));
    }),
  );

  it.live("publishing invalidates every decision and the status updates", () =>
    Effect.gen(function* () {
      const harness = yield* makeHarness();
      const served = yield* harness.serve(POLITICS_DRAFT, "editor");
      assert.include(served.html, "politics desk · draft · by karim");
      let before = 0;
      let inFlight: { readonly text: string | null; readonly disabled: boolean | undefined } | undefined;

      const seen = yield* harness.hydrate(served, harness.subjectKey(), (page) =>
        Effect.gen(function* () {
          before = harness.calls().length;
          const release = yield* harness.holdPublish;
          yield* page.click(PUBLISH_BUTTON);
          // The request is held: the button says so and cannot be pressed again.
          const button = yield* page.element(PUBLISH_BUTTON);
          inFlight = { text: button?.textContent ?? null, disabled: button instanceof HTMLButtonElement ? button.disabled : undefined };
          yield* release;
          yield* page.settle;
        }),
      );

      assert.deepStrictEqual(seen.problems, []);
      assert.deepStrictEqual(inFlight, { text: "Publishing…", disabled: true });
      // The status the page shows is the server's, refetched: published now.
      assert.include(seen.last.text, "politics desk · published · by karim");
      assert.include((yield* harness.request(`/api/articles/${karimPoliticsDraft.id}`, { method: "GET" })).body, '"status":"published"');
      // Every decision of the page was asked again after the publish, under the same key.
      const asked = harness.calls().slice(before);
      assert.includeMembers(asked.flatMap((call) => call.policies), ["publishArticle", "publishWithSignOff"]);
      assert.isTrue(asked.every((call) => call.subject === harness.subjectKey()));
      // The one polite live region says so.
      assert.include(seen.last.text, "Published.");
    }),
  );

  it.live("a refused publish shows the refusal and keeps the button", () =>
    Effect.gen(function* () {
      for (const [status, copy] of [
        [403, "The server refused this. You can't publish this article."],
        [500, "Couldn't publish. Check your connection and try again."],
      ] as const) {
        const harness = yield* makeHarness();
        const served = yield* harness.serve(POLITICS_DRAFT, "editor");
        let alert: string | null | undefined;
        const seen = yield* harness.hydrate(served, harness.subjectKey(), (page) =>
          Effect.gen(function* () {
            harness.failPublish(status);
            yield* page.click(PUBLISH_BUTTON);
            alert = (yield* page.element('[role="alert"]'))?.textContent;
          }),
        );
        assert.strictEqual(alert, copy, String(status));
        // The button is as it was, pressable, and the article is not published.
        assert.include(seen.last.testIds, "publish-button");
        assert.include(seen.last.text, "Publish article");
        assert.notInclude(seen.last.text, "Publishing…");
        assert.notInclude(seen.last.text, "Published.");
        assert.include(seen.last.text, "politics desk · draft · by karim");
      }
    }),
  );
});
