/**
 * The commands the pages issue.
 *
 * `PublishArticle` is the one mutation. It lists `invalidates` as a function that returns the
 * `QadiDecision` query and the `ArticleContent` query: a publish changes what the article says (its
 * status) and what the viewer may do with it, so every decision is asked again and the content is
 * fetched again. `invalidates` is a function of the args and never an array, and it is applied on every
 * exit of a started run, a refusal included. `reactivityKeys` are not used: no `effect/ui` host
 * provides `Reactivity`.
 *
 * Its body is the browser's (`client/start.ts` posts the guarded route). On the server nothing issues
 * a command during a render, so its server layer interrupts.
 */
import * as Schema from "effect/Schema";
import { Command } from "effect/ui";
import { QadiDecision } from "@qadi/effect-ui";
import { ArticleContent } from "./ArticleContent.ts";

/** Why a publish did not happen: the server refused it (403), or it could not be asked or answered. */
export class PublishFailed extends Schema.TaggedError<PublishFailed>()("PublishFailed", {
  reason: Schema.Literals(["Refused", "Unreachable"]),
}) {}

export class PublishArticle extends Command.Service<PublishArticle>()("newsroom/PublishArticle", {
  args: { id: Schema.String },
  success: Schema.Void,
  error: PublishFailed,
  invalidates: () => [QadiDecision, ArticleContent],
}) {}
