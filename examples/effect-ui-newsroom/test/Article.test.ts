// @vitest-environment happy-dom
/**
 * The article page of EXAPP-03: its content is decided on the server and reaches the page only as the
 * app's `ArticleContent` answer, `Readable` or `Withheld`, and its actions bar follows the decisions.
 *
 * Everything runs through the app's own handler: the page is the one production serves, the client
 * role hydrates it, and the content fetch and every `/__decide` call reach the real routes.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import { nadiaCanaryDraft } from "../src/domain/articles.ts";
import { makeHarness } from "./support/Harness.ts";

const DRAFT = `/articles/${nadiaCanaryDraft.id}`;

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
