/**
 * The one catalog the server render, the decisions route and the guarded routes share.
 *
 * Every policy reads subject roles and attributes and resource attributes (`authorId`,
 * `desk`, `status`), and no port. The whole decision therefore lives in what a
 * projection carries, so a forged projection is meaningful (it can claim a draft is the
 * reporter's), and the server's `EvaluationServicesNone` answers as the route's
 * standing services do.
 */
import {
  allOf,
  anyOf,
  definePolicies,
  eq,
  hasAttribute,
  hasResourceAttribute,
  hasRole,
  inArray,
  literal,
  not,
  obligation,
  obliged,
  resource,
  subjectId,
} from "@qadi/core";

const wroteIt = hasResourceAttribute("authorId", eq(subjectId()));

/**
 * The articles under a legal hold: no one may edit them, whoever they are.
 *
 * It is a real rule that reads the article's `id`, so `editArticle` projects every row of the desk to
 * its own question (the binding keys a decision on the resource as the policy reads it). Without it
 * `editArticle` reads only `authorId` and `desk`, 15 distinct pairs among 200 articles, and the desk
 * would ask 15 questions and not 200 (owner decision D-16a).
 */
export const HELD_ARTICLE_IDS: ReadonlyArray<string> = ["a-013", "a-076", "a-131", "a-188"];

/** The policies by name: the catalog's own entries, which the guarded routes evaluate directly. */
export const policies = {
  /** Published, or you wrote it, or you edit. */
  readArticle: anyOf([hasResourceAttribute("status", eq(literal("published"))), wroteIt, hasRole("editor")]),
  /** The row decision: you wrote it, or you are an editor on its desk, and the article is not under a legal hold. */
  editArticle: allOf([
    not(hasResourceAttribute("id", inArray(HELD_ARTICLE_IDS))),
    anyOf([wroteIt, allOf([hasRole("editor"), hasAttribute("desk", eq(resource("desk")))])]),
  ]),
  /** Editors only: the action a reporter and a reader never see. */
  publishArticle: hasRole("editor"),
  /** An editor's allow that carries a binding obligation, so it is never shown as a plain allow. */
  publishWithSignOff: obliged(obligation("publication-sign-off"), hasRole("editor")),
};

export const catalog = definePolicies(policies);
