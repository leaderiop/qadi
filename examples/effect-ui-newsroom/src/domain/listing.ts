/**
 * The desk's listing: each article's metadata and never its body.
 *
 * Title, desk, status and author are attributes of the resource, and the desk shows exactly these.
 * The page that renders the desk takes this list from here and hands it to `DeskTable` as props.
 *
 * This is the source of the 200 headlines, and it imports nothing that holds a body or the canary:
 * `articles.ts` (server-held, with every body) builds on it, so the browser bundle, which reaches
 * the listing, cannot carry a body. `Catalog.test.ts` pins the articles to these headlines.
 *
 * Staff ids other than `nadia` (`karim`, `lina`, `samir`, `rana`) are no demo user, so a reporter
 * owns some rows and not others. Four headlines are named because later tests aim at them: a draft
 * by `karim` on `politics` (the forged-projection target), a second one the page-pause e2e alone
 * publishes, a draft by `nadia` (whose body alone holds the canary), and a title over 120 characters.
 */
export const ARTICLE_STATUSES = ["published", "draft", "embargoed", "review"] as const;
export type ArticleStatus = (typeof ARTICLE_STATUSES)[number];

// A type alias, not an interface: the desk's props are read as a record, and only an alias is assignable to one.
export type Headline = {
  readonly id: string;
  readonly title: string;
  readonly desk: string;
  readonly status: ArticleStatus;
  readonly authorId: string;
};

export const karimPoliticsHeadline: Headline = {
  id: "a-007",
  title: "Budget talks stall ahead of the vote",
  desk: "politics",
  status: "draft",
  authorId: "karim",
};

/** The same shape as the draft above, for the one e2e spec that publishes it, so no other spec reads a draft that spec changed. */
export const pausePoliticsHeadline: Headline = {
  id: "a-022",
  title: "Coalition talks pause over the budget",
  desk: "politics",
  status: "draft",
  authorId: "karim",
};

export const nadiaCanaryHeadline: Headline = {
  id: "a-042",
  title: "Inside the ministry's contract review",
  desk: "business",
  status: "draft",
  authorId: "nadia",
};

export const longTitleHeadline: Headline = {
  id: "a-099",
  title:
    "An exceptionally long headline that keeps going well past the width any page lays out in one line, to see how every view copes with it",
  desk: "culture",
  status: "published",
  authorId: "lina",
};

const DESKS = ["politics", "business", "culture"] as const;
const AUTHORS = ["nadia", "karim", "lina", "samir", "rana"] as const;
const COUNT = 200;
const named: ReadonlyArray<Headline> = [karimPoliticsHeadline, pausePoliticsHeadline, nadiaCanaryHeadline, longTitleHeadline];

const idAt = (index: number): string => `a-${String(index + 1).padStart(3, "0")}`;

// Periods 3, 4 and 5 share no factor, so desk, status and author vary independently across the 200.
const generated = (index: number): Headline => {
  const id = idAt(index);
  const desk = DESKS[index % DESKS.length] ?? "politics";
  return {
    id,
    title: `Article ${id}: ${desk} desk report`,
    desk,
    status: ARTICLE_STATUSES[index % ARTICLE_STATUSES.length] ?? "draft",
    authorId: AUTHORS[index % AUTHORS.length] ?? "karim",
  };
};

export const listing: ReadonlyArray<Headline> = Array.from(
  { length: COUNT },
  (_, index) => named.find((headline) => headline.id === idAt(index)) ?? generated(index),
);
