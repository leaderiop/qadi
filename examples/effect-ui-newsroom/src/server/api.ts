/**
 * The two guarded routes: where an article is read and published, decided on what the server holds.
 *
 * `/__decide` answers for the resource a client describes, because that is what a decisions answer
 * is: presentation. These routes are enforcement. Each `loadResource` loads the article from the
 * store by the id in the path, and nothing the request says about the article (its body, a claimed
 * author, a claimed status) is read, so a projection that `/__decide` allowed is refused here. It
 * answers with the article's attributes only, because the resource decided on is recorded in the
 * decision log; the content is read after the Allow.
 *
 * An id nobody holds loads as an empty resource, so the policy decides it like any other: a viewer who
 * may not read or publish gets 403 whether or not the article exists, and an editor, who may, gets
 * 404 from the handler.
 */
import { permission } from "@qadi/core";
import { addGuardedRoute } from "@qadi/http";
import * as Effect from "effect/Effect";
import * as HttpRouter from "effect/http/HttpRouter";
import * as Response from "effect/http/HttpServerResponse";
import * as Option from "effect/Option";
import { attributesOf } from "../domain/articles.ts";
import { policies } from "../domain/policies.ts";
import { readFields } from "./content.ts";
import { HTML_HEADERS } from "./page.ts";
import { ArticleStore } from "./store.ts";

const readPermission = permission("article", "read");
const publishPermission = permission("article", "publish");

/** The path's article id: the one thing a request says about the article that is read. */
const articleId = Effect.map(HttpRouter.params, (params) => params["id"] ?? "");

/** The server-held article for the path's id, or `undefined`. */
const findArticle = Effect.gen(function* () {
  const store = yield* ArticleStore;
  return yield* store.find(yield* articleId);
});

/** What a policy reads of the path's article: its attributes, or an empty resource. */
const loadAttributes = Effect.map(findArticle, (article) => (article === undefined ? {} : attributesOf(article)));

/** `GET /api/articles/:id`: the fields `readArticle` makes visible, 403 for a viewer who may not read it, 404 for an id nobody holds. */
export const readArticleRoute = addGuardedRoute(
  "GET",
  "/api/articles/:id",
  readPermission,
  policies.readArticle,
  () => loadAttributes,
)(() =>
  Effect.map(Effect.flatMap(findArticle, readFields), (fields) =>
    Option.match(fields, {
      onNone: () => Response.empty({ status: 404 }),
      // What a subject may read is that subject's: no shared cache keeps it, and no other cookie is served it.
      onSome: (visible) => Response.setHeaders(Response.jsonUnsafe(visible), HTML_HEADERS),
    }),
  ),
);

/** `POST /api/articles/:id/publish`: 204 for an editor, 403 for anyone else, 404 for an id nobody holds. */
export const publishArticleRoute = addGuardedRoute(
  "POST",
  "/api/articles/:id/publish",
  publishPermission,
  policies.publishArticle,
  () => loadAttributes,
)(() =>
  Effect.gen(function* () {
    const store = yield* ArticleStore;
    return Response.empty({ status: (yield* store.publish(yield* articleId)) ? 204 : 404 });
  }),
);
