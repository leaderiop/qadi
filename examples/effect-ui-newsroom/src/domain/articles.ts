/**
 * The newsroom's articles: the 200 headlines of `listing.ts`, `a-001` to `a-200`, each with its body.
 *
 * This is the server-held module: the bodies, and {@link CANARY} in one denied draft's, live here and
 * nowhere the browser bundle reaches (`listing.ts` holds the metadata the desk shows).
 *
 * A policy reads an article through {@link attributesOf}, never its body: the
 * canary has to be absent from every projection and decision.
 */
import { karimPoliticsHeadline, listing, longTitleHeadline, nadiaCanaryHeadline, pausePoliticsHeadline } from "./listing.ts";
import type { ArticleStatus, Headline } from "./listing.ts";

export { ARTICLE_STATUSES } from "./listing.ts";
export type { ArticleStatus } from "./listing.ts";

export interface Article extends Headline {
  readonly body: string;
}

/** A sentinel that sits in one denied draft's body and nowhere else. */
export const CANARY = "CANARY-qd119-7e2b91";

export const karimPoliticsDraft: Article = {
  ...karimPoliticsHeadline,
  body: "Karim's draft on the stalled budget talks.",
};

/** The politics draft only `e2e/dev/page-pause.spec.ts` publishes. */
export const pausePoliticsDraft: Article = {
  ...pausePoliticsHeadline,
  body: "Karim's second draft, on the coalition talks.",
};

export const nadiaCanaryDraft: Article = {
  ...nadiaCanaryHeadline,
  body: `Nadia's unpublished draft. ${CANARY}`,
};

export const longTitleArticle: Article = {
  ...longTitleHeadline,
  body: "A published piece with a very long title.",
};

const named: ReadonlyArray<Article> = [karimPoliticsDraft, pausePoliticsDraft, nadiaCanaryDraft, longTitleArticle];

export const buildArticles = (): ReadonlyArray<Article> =>
  listing.map((headline) => named.find((a) => a.id === headline.id) ?? { ...headline, body: `The body of ${headline.id}.` });

export const articles: ReadonlyArray<Article> = buildArticles();

export const findArticle = (id: string): Article | undefined => articles.find((a) => a.id === id);

/** What a policy may read of an article: the attributes, never the body. */
export const attributesOf = (
  article: Article,
): { id: string; authorId: string; desk: string; status: ArticleStatus } => ({
  id: article.id,
  authorId: article.authorId,
  desk: article.desk,
  status: article.status,
});
