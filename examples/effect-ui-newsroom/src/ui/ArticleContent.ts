/**
 * What an article page may show of an article: the `ArticleContent` query.
 *
 * An article's fields and body are never decided by a decisions allow. A decisions allow is what the
 * page shows, asked of a resource the client describes, so it cannot be what releases a body. This
 * query is answered from the article the server holds, narrowed by core's enforcement and `project`
 * under the request's subject, and its answer is a closed union: `Readable` with the fields the
 * subject may see, or `Withheld`, which carries nothing at all (no body, no trace, no reason).
 * A refusal is therefore a typed answer and never a failure, so no failure is dehydrated and no
 * refused body has a path into the page's HTML, its state or the client's log.
 *
 * The two answers come from two places and mean the same thing. On the server the page handler
 * answers from the store (`server/content.ts`); in the browser `GET /api/articles/:id` answers, and a
 * 403 there reads as `Withheld` (`client/start.ts`). Neither module is imported here, so this file
 * holds no article and no canary.
 */
import * as Schema from "effect/Schema";
import { Query, UiSchema } from "effect/ui";
import { SubjectKey } from "@qadi/core";
import type { SubjectState } from "@qadi/effect-ui";

/** The fields a reader may see of an article, as plain strings: the body is one of them. */
export const ArticleFields = Schema.Struct({
  title: Schema.String,
  desk: Schema.String,
  status: Schema.String,
  authorId: Schema.String,
  body: Schema.String,
});
export type ArticleFields = typeof ArticleFields.Type;

/** The closed answer: the fields the subject may read, or nothing. */
export const ArticleAnswer = UiSchema.TaggedEnum({
  Readable: { fields: ArticleFields },
  Withheld: {},
});
export type ArticleAnswer = typeof ArticleAnswer.Type;

/** The content could not be loaded: the server could not answer, or the article does not exist. */
export class ArticleUnavailable extends Schema.TaggedError<ArticleUnavailable>()("ArticleUnavailable", {}) {}

/**
 * The content of one article for the current subject.
 *
 * Its arguments are the article id and the subject's key, read through `qadiReads`, so a subject
 * switch starts a new entry and `dropPrevious` keeps the last subject's body from showing under
 * the new key.
 */
export class ArticleContent extends Query.Service<ArticleContent>()("newsroom/ArticleContent", {
  args: { id: Schema.String, subject: SubjectKey },
  success: ArticleAnswer,
  error: ArticleUnavailable,
  staleTime: "1 minute",
  idleTimeToLive: "1 minute",
}) {}

/** The entry the article page lists under `queries`: disabled until the subject is known, never restored from history. */
export const articleContentEntry = {
  query: ArticleContent,
  args: ($: { readonly props: { readonly id: string }; readonly reads: { readonly qadiSubject: SubjectState } }) =>
    $.reads.qadiSubject === undefined ? undefined : { id: $.props.id, subject: $.reads.qadiSubject.key },
  restore: false,
  dropPrevious: true,
} as const;
