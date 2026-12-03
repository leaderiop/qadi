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
  literal,
  obligation,
  obliged,
  resource,
  subjectId,
} from "@qadi/core";

const wroteIt = hasResourceAttribute("authorId", eq(subjectId()));

export const catalog = definePolicies({
  /** Published, or you wrote it, or you edit. */
  readArticle: anyOf([hasResourceAttribute("status", eq(literal("published"))), wroteIt, hasRole("editor")]),
  /** The row decision: you wrote it, or you are an editor on its desk. */
  editArticle: anyOf([wroteIt, allOf([hasRole("editor"), hasAttribute("desk", eq(resource("desk")))])]),
  /** Editors only: the action a reporter and a reader never see. */
  publishArticle: hasRole("editor"),
  /** An editor's allow that carries a binding obligation, so it is never shown as a plain allow. */
  publishWithSignOff: obliged(obligation("publication-sign-off"), hasRole("editor")),
});
