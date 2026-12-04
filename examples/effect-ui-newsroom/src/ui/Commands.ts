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
import { SubjectKey } from "@qadi/core";
import * as Schema from "effect/Schema";
import { Command } from "effect/ui";
import { QadiDecision } from "@qadi/effect-ui";
import { Persona } from "../domain/users.ts";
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

/** Why the session did not change: the server refused or could not be reached, or it set no key the browser can read. */
export class SessionFailed extends Schema.TaggedError<SessionFailed>()("SessionFailed", {}) {}

/**
 * Signs in as a persona. Its success is the key the server set in `qadi_subject` once it answered, read
 * back from the cookie: the browser never makes a key. A page then runs `SetSubject` with it.
 */
export class SignIn extends Command.Service<SignIn>()("newsroom/SignIn", {
  args: { user: Persona },
  success: SubjectKey,
  error: SessionFailed,
}) {}

/**
 * Signs out. The server clears both cookies and the browser then asks it for the key of the subject with
 * no session (`anonymous`'s), which is the success: a signed-out visitor is a known subject, not a missing one.
 */
export class SignOut extends Command.Service<SignOut>()("newsroom/SignOut", {
  args: {},
  success: SubjectKey,
  error: SessionFailed,
}) {}

/**
 * Reads the key `qadi_subject` holds now, asking the server to set it first when the cookie is gone (another tab
 * signed out). What a page does when it wakes up: the root compares the answer with the key it asks under.
 */
export class ReadSubjectKey extends Command.Service<ReadSubjectKey>()("newsroom/ReadSubjectKey", {
  args: {},
  success: SubjectKey,
  error: SessionFailed,
}) {}
