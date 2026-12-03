/**
 * The newsroom's articles: 200 deterministic fixtures, `a-001` to `a-200`.
 *
 * Staff ids other than `nadia` (`karim`, `lina`, `samir`, `rana`) are no demo user, so a
 * reporter owns some rows and not others. Three fixtures are named because later
 * tests aim at them: a draft by `karim` on `politics` (the forged-projection target),
 * a draft by `nadia` whose body alone holds {@link CANARY}, and an article whose
 * title is over 120 characters.
 *
 * A policy reads an article through {@link attributesOf}, never its body: the
 * canary has to be absent from every projection and decision.
 */
export const ARTICLE_STATUSES = ["published", "draft", "embargoed", "review"] as const;
export type ArticleStatus = (typeof ARTICLE_STATUSES)[number];

export interface Article {
  readonly id: string;
  readonly title: string;
  readonly desk: string;
  readonly status: ArticleStatus;
  readonly authorId: string;
  readonly body: string;
}

/** A sentinel that sits in one denied draft's body and nowhere else. */
export const CANARY = "CANARY-qd119-7e2b91";

export const karimPoliticsDraft: Article = {
  id: "a-007",
  title: "Budget talks stall ahead of the vote",
  desk: "politics",
  status: "draft",
  authorId: "karim",
  body: "Karim's draft on the stalled budget talks.",
};

export const nadiaCanaryDraft: Article = {
  id: "a-042",
  title: "Inside the ministry's contract review",
  desk: "business",
  status: "draft",
  authorId: "nadia",
  body: `Nadia's unpublished draft. ${CANARY}`,
};

export const longTitleArticle: Article = {
  id: "a-099",
  title:
    "An exceptionally long headline that keeps going well past the width any page lays out in one line, to see how every view copes with it",
  desk: "culture",
  status: "published",
  authorId: "lina",
  body: "A published piece with a very long title.",
};

const DESKS = ["politics", "business", "culture"] as const;
const AUTHORS = ["nadia", "karim", "lina", "samir", "rana"] as const;
const COUNT = 200;
const named: ReadonlyArray<Article> = [karimPoliticsDraft, nadiaCanaryDraft, longTitleArticle];

const idAt = (index: number): string => `a-${String(index + 1).padStart(3, "0")}`;

// Periods 3, 4 and 5 share no factor, so desk, status and author vary independently across the 200.
const generated = (index: number): Article => {
  const id = idAt(index);
  const desk = DESKS[index % DESKS.length] ?? "politics";
  const status = ARTICLE_STATUSES[index % ARTICLE_STATUSES.length] ?? "draft";
  return {
    id,
    title: `Article ${id}: ${desk} desk report`,
    desk,
    status,
    authorId: AUTHORS[index % AUTHORS.length] ?? "karim",
    body: `The body of ${id}.`,
  };
};

export const buildArticles = (): ReadonlyArray<Article> =>
  Array.from({ length: COUNT }, (_, index) => named.find((a) => a.id === idAt(index)) ?? generated(index));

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
