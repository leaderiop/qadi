// @vitest-environment node
import { EvaluationServicesNone, anonymous, currentSubjectLayer, evaluate } from "@qadi/core";
import type { AuthSubject, Decision } from "@qadi/core";
import { projectFor } from "@qadi/effect-ui";
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Option from "effect/Option";
import {
  ARTICLE_STATUSES,
  CANARY,
  articles,
  attributesOf,
  buildArticles,
  findArticle,
  karimPoliticsDraft,
  longTitleArticle,
  nadiaCanaryDraft,
  pausePoliticsDraft,
} from "../src/domain/articles.ts";
import type { Article } from "../src/domain/articles.ts";
import { catalog } from "../src/domain/policies.ts";
import { userOf } from "../src/domain/users.ts";

type PolicyName = Parameters<typeof catalog.ref>[0];

/** The articles under a legal hold: no one may edit them. */
const HELD: ReadonlyArray<string> = ["a-013", "a-076", "a-131", "a-188"];

const omar = userOf("editor").subject;
const nadia = userOf("reporter").subject;
const yasmine = userOf("reader").subject;
const everyone: ReadonlyArray<readonly [string, AuthSubject]> = [
  ["omar", omar],
  ["nadia", nadia],
  ["yasmine", yasmine],
  ["anonymous", anonymous],
];

const decide = (name: PolicyName, subject: AuthSubject, article?: Article): Effect.Effect<Decision> =>
  evaluate(
    Option.getOrThrow(catalog.resolve(catalog.ref(name))),
    article === undefined ? undefined : { resource: attributesOf(article) },
  ).pipe(
    Effect.provide(currentSubjectLayer(subject)),
    Effect.provide(EvaluationServicesNone),
    Effect.orDie,
  );

const verdicts = (
  name: PolicyName,
  subject: AuthSubject,
): Effect.Effect<ReadonlyArray<readonly [Article, boolean]>> =>
  Effect.forEach(articles, (article) =>
    Effect.map(decide(name, subject, article), (d) => [article, d._tag === "Allow"] as const),
  );

describe("the catalog", () => {
  it.effect("the editor may publish an article and the reporter may not", () =>
    Effect.gen(function* () {
      assert.strictEqual((yield* decide("publishArticle", omar))._tag, "Allow");
      assert.strictEqual((yield* decide("publishArticle", nadia))._tag, "Deny");
    }));

  it.effect("publishArticle allows the editor only", () =>
    Effect.gen(function* () {
      for (const [name, subject] of everyone) {
        const decision = yield* decide("publishArticle", subject);
        assert.strictEqual(decision._tag, name === "omar" ? "Allow" : "Deny", name);
      }
    }));

  it.effect("publishWithSignOff is an obligated allow for the editor only", () =>
    Effect.gen(function* () {
      for (const [name, subject] of everyone) {
        const decision = yield* decide("publishWithSignOff", subject);
        if (name !== "omar") {
          assert.strictEqual(decision._tag, "Deny", name);
          continue;
        }
        assert.strictEqual(decision._tag, "Allow");
        if (decision._tag !== "Allow") return;
        assert.strictEqual(decision.obligations.length, 1);
        assert.deepStrictEqual(
          decision.obligations.map((o) => o.advisory),
          [false],
        );
      }
    }));

  it.effect("editArticle follows the editor's desk and the reporter's own articles, except where a legal hold applies", () =>
    Effect.gen(function* () {
      for (const [name, subject] of everyone) {
        const rows = yield* verdicts("editArticle", subject);
        for (const [article, allowed] of rows) {
          const open =
            name === "omar" ? article.desk === "politics" : name === "nadia" ? article.authorId === "nadia" : false;
          assert.strictEqual(allowed, open && !HELD.includes(article.id), `${name} on ${article.id}`);
        }
      }
      const omarRows = yield* verdicts("editArticle", omar);
      assert.isTrue(omarRows.some(([, allowed]) => allowed));
      assert.isTrue(omarRows.some(([, allowed]) => !allowed));
      const nadiaRows = yield* verdicts("editArticle", nadia);
      assert.isTrue(nadiaRows.some(([, allowed]) => allowed));
    }));

  it.effect("a held article is denied to its author and to its desk's editor", () =>
    Effect.gen(function* () {
      // The oracle is independent of the catalog's own list: the ids the owner-approved hold names.
      const held = HELD.map((id) => findArticle(id));
      assert.isTrue(held.every((article) => article !== undefined));
      // At least one held article would be open without the hold to each of its two kinds of editor.
      assert.isTrue(held.some((article) => article?.authorId === "nadia"));
      assert.isTrue(held.some((article) => article?.desk === "politics"));
      for (const article of held) {
        if (article === undefined) continue;
        for (const [name, subject] of everyone) {
          assert.strictEqual((yield* decide("editArticle", subject, article))._tag, "Deny", `${name} on ${article.id}`);
        }
      }
    }));

  it.effect("each article is its own question to editArticle: the policy reads the id, so no two rows share a projection", () =>
    Effect.sync(() => {
      const projected = articles.map((article) => JSON.stringify(projectFor(catalog, catalog.ref("editArticle"), attributesOf(article))));
      assert.strictEqual(new Set(projected).size, articles.length);
    }));

  it.effect("readArticle shows a published article to everyone and any other to its author and the editor", () =>
    Effect.gen(function* () {
      for (const [name, subject] of everyone) {
        const rows = yield* verdicts("readArticle", subject);
        for (const [article, allowed] of rows) {
          const expected =
            article.status === "published" || name === "omar" || (name === "nadia" && article.authorId === "nadia");
          assert.strictEqual(allowed, expected, `${name} on ${article.id}`);
        }
      }
      const yasmineRows = yield* verdicts("readArticle", yasmine);
      assert.isTrue(yasmineRows.some(([, allowed]) => !allowed));
    }));
});

describe("the fixtures", () => {
  it.effect("the fixtures are deterministic and hold the named articles", () =>
    Effect.sync(() => {
      assert.deepStrictEqual(buildArticles(), buildArticles());
      assert.deepStrictEqual(articles, buildArticles());
      assert.deepStrictEqual(
        articles.map((a) => a.id),
        Array.from({ length: 200 }, (_, i) => `a-${String(i + 1).padStart(3, "0")}`),
      );
      for (const article of articles) assert.strictEqual(findArticle(article.id), article);
      assert.isUndefined(findArticle("a-000"));
      assert.isUndefined(findArticle("a-201"));
      for (const status of ARTICLE_STATUSES) assert.isTrue(articles.some((a) => a.status === status), status);

      assert.strictEqual(findArticle(karimPoliticsDraft.id), karimPoliticsDraft);
      assert.deepStrictEqual(
        [karimPoliticsDraft.status, karimPoliticsDraft.authorId, karimPoliticsDraft.desk],
        ["draft", "karim", "politics"],
      );
      assert.strictEqual(findArticle(pausePoliticsDraft.id), pausePoliticsDraft);
      assert.deepStrictEqual(
        [pausePoliticsDraft.status, pausePoliticsDraft.authorId, pausePoliticsDraft.desk],
        ["draft", "karim", "politics"],
      );
      assert.notStrictEqual(pausePoliticsDraft.id, karimPoliticsDraft.id);
      assert.strictEqual(findArticle(nadiaCanaryDraft.id), nadiaCanaryDraft);
      assert.deepStrictEqual([nadiaCanaryDraft.status, nadiaCanaryDraft.authorId], ["draft", "nadia"]);
      assert.strictEqual(findArticle(longTitleArticle.id), longTitleArticle);
      assert.isAbove(longTitleArticle.title.length, 120);

      const holders = articles.filter((a) => a.body.includes(CANARY));
      assert.deepStrictEqual(holders, [nadiaCanaryDraft]);
      for (const a of articles) {
        for (const field of [a.title, a.desk, a.status, a.authorId]) assert.isFalse(field.includes(CANARY), a.id);
      }
    }));
});
