// @vitest-environment happy-dom
/**
 * The desk of EXAPP-03: 200 rows, each one a question to `editArticle`, served already decided for
 * the requesting subject and re-checked after the adoption window in two requests of 100.
 *
 * Everything runs through the app's own handler: the page is the one production serves, the client
 * role hydrates it, and every `/__decide` call is counted at the handler seam by the harness.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Option from "effect/Option";
import * as Schema from "effect/Schema";
import { articles } from "../src/domain/articles.ts";
import { HELD_ARTICLE_IDS } from "../src/domain/policies.ts";
import type { Persona } from "../src/domain/users.ts";
import { makeHarness } from "./support/Harness.ts";

const EDIT_LINK = /data-testid="row-edit-(a-\d{3})"/g;

/** The article ids that carry an `Edit` link in `markup`, in document order. */
const editLinks = (markup: string): ReadonlyArray<string> => Array.from(markup.matchAll(EDIT_LINK), (match) => match[1] ?? "");

const ResourceId = Schema.fromJsonString(Schema.Struct({ id: Schema.String }));

/** The article id a decisions row named, from the text its resource went on the wire as. */
const idOf = (resource: string): string =>
  Option.match(Schema.decodeUnknownOption(ResourceId)(resource), { onNone: () => "", onSome: (row) => row.id });

/** The ids a persona may edit: the rule in plain words (desk, authorship, the hold), not an evaluation of the catalog. */
const editableBy = (persona: Persona): ReadonlyArray<string> =>
  articles
    .filter((article) => !HELD_ARTICLE_IDS.includes(article.id))
    .filter((article) =>
      persona === "editor" ? article.desk === "politics" : persona === "reporter" ? article.authorId === "nadia" : false,
    )
    .map((article) => article.id);

describe("the desk", () => {
  it.live("the desk's 200 rows are re-checked after the window in exactly two /__decide requests for editArticle", () =>
    Effect.gen(function* () {
      const harness = yield* makeHarness();
      const served = yield* harness.serve("/", "editor");
      assert.strictEqual(served.status, 200);

      const seen = yield* harness.hydrate(served, harness.subjectKey());

      assert.deepStrictEqual(seen.problems, []);
      // Nothing is asked inside the window, and the re-check starts only after it.
      assert.strictEqual(seen.callsBeforeAdoption, 0);
      assert.isAbove(seen.fetches.length, 0);
      assert.isTrue(seen.fetches.every((fetch) => !fetch.inWindow));
      // Two requests, 100 rows each, every row for editArticle, every article once.
      const edits = seen.calls.filter((call) => call.policies.includes("editArticle"));
      assert.strictEqual(edits.length, 2, `calls: ${JSON.stringify(seen.calls.map((call) => call.policies.length))}`);
      assert.deepStrictEqual(
        edits.map((call) => call.policies.length),
        [100, 100],
      );
      assert.isTrue(edits.every((call) => call.policies.every((policy) => policy === "editArticle")));
      const asked = edits.flatMap((call) => call.resources.map(idOf));
      assert.deepStrictEqual([...asked].sort(), articles.map((article) => article.id));
    }));

  it.live("an editor's served desk links Edit on the rows they may edit and a dash on the rest", () =>
    Effect.gen(function* () {
      for (const persona of ["editor", "reporter", "reader"] as const) {
        const harness = yield* makeHarness();
        const served = yield* harness.serve("/", persona);
        assert.strictEqual(served.status, 200);
        const expected = editableBy(persona);

        assert.deepStrictEqual([...editLinks(served.html)], [...expected], `${persona}: served`);
        // A denied row says so to a screen reader and shows a dash; it has no link.
        assert.strictEqual(
          (served.html.match(/Not editable by you/g) ?? []).length,
          articles.length - expected.length,
          `${persona}: denied rows`,
        );
        assert.notInclude(served.html, "Checking edit access");

        const seen = yield* harness.hydrate(served, harness.subjectKey());
        assert.deepStrictEqual(seen.problems, []);
        assert.deepStrictEqual([...seen.last.testIds.filter((id) => id.startsWith("row-edit-"))], expected.map((id) => `row-edit-${id}`), `${persona}: hydrated`);
      }
    }));
});
