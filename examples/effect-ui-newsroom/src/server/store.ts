/**
 * The server-held articles: the one place an article's body lives at runtime.
 *
 * Built with the app layer, so each app holds its own store, seeded from the domain fixtures. Every
 * decision about an article is taken against what this store holds and never against anything a
 * client sent about it: the guarded routes load the article here by id, and the page's content query
 * reads it here. `publish` is the one write.
 */
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Ref from "effect/Ref";
import { buildArticles } from "../domain/articles.ts";
import type { Article } from "../domain/articles.ts";

export interface ArticleStoreShape {
  /** The article with this id, or `undefined` for an id nobody holds. */
  readonly find: (id: string) => Effect.Effect<Article | undefined>;
  /** Marks the article published; `false` for an id nobody holds. */
  readonly publish: (id: string) => Effect.Effect<boolean>;
}

export class ArticleStore extends Context.Service<ArticleStore, ArticleStoreShape>()("newsroom/ArticleStore") {}

/** A store seeded with the 200 fixtures, held in a `Ref` for the life of the layer. */
export const ArticleStoreLive: Layer.Layer<ArticleStore> = Layer.effect(
  ArticleStore,
  Effect.gen(function* () {
    const held = yield* Ref.make<ReadonlyArray<Article>>(buildArticles());
    return {
      find: (id) => Effect.map(Ref.get(held), (all) => all.find((article) => article.id === id)),
      publish: (id) =>
        Ref.modify(held, (all) =>
          all.some((article) => article.id === id)
            ? [true, all.map((article) => (article.id === id ? { ...article, status: "published" } : article))]
            : [false, all],
        ),
    };
  }),
);
