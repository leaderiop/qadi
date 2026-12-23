/**
 * Deciding an article's content on the server.
 *
 * `readFields` is the one place a body is released: it decides `readArticle` against the attributes of
 * the article the server holds, under the request's subject, and projects the article to the fields the
 * decision makes visible. Never against the article itself: a decision's resource is recorded in the log
 * the devtools routes serve, refused decisions included. Both fetchers share it: the page's `ArticleContent` layer
 * (a render, answering `Readable` or `Withheld`) and `GET /api/articles/:id` (answering the fields or
 * 403). A denial is `AccessDenied` and becomes `Withheld`; any other failure is an outage, which the
 * query reports as `ArticleUnavailable`, so a render never turns an outage into a refusal.
 */
import { AccessDenied, CurrentSubject, decide, isAllowed, project } from "@qadi/core";
import type { AuthSubject, StandingEvaluationServices } from "@qadi/core";
import type * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as Schema from "effect/Schema";
import { attributesOf } from "../domain/articles.ts";
import type { Article } from "../domain/articles.ts";
import { policies } from "../domain/policies.ts";
import { announceLayer } from "../ui/Live.ts";
import { PublishArticle, ReadSubjectKey, SignIn, SignOut } from "../ui/Commands.ts";
import { ArticleAnswer, ArticleContent, ArticleFields, ArticleUnavailable } from "../ui/ArticleContent.ts";
import { ArticleStore } from "./store.ts";
import type { ArticleStoreShape } from "./store.ts";

/**
 * The fields `readArticle` makes visible of `article`, or none for an id nobody holds, which is decided
 * as an empty resource. Fails with the enforcement error of a denial or an outage. `readArticle` carries
 * no obligation, so there is none to discharge.
 */
export const readFields = (article: Article | undefined) =>
  decide(policies.readArticle, { resource: article === undefined ? {} : attributesOf(article) }).pipe(
    Effect.flatMap((decision) =>
      isAllowed(decision)
        ? Effect.succeed(Schema.decodeUnknownOption(ArticleFields)(project(decision, { ...article })))
        : Effect.fail(
            new AccessDenied({
              subjectId: decision.subjectId,
              policyTag: policies.readArticle._tag,
              reason: decision.reason,
              trace: decision.trace,
            }),
          ),
    ),
  );

/** What `subject` may read of the article with this id: `Readable`, `Withheld`, or a failure if there is no such article. */
const answerFor = (store: ArticleStoreShape, services: Context.Context<StandingEvaluationServices>, id: string, subject: AuthSubject) =>
  Effect.flatMap(store.find(id), (article) =>
    article === undefined
      ? Effect.fail(new ArticleUnavailable())
      : readFields(article).pipe(
          Effect.provideService(CurrentSubject, subject),
          Effect.provide(services),
          Effect.flatMap(
            Option.match({
              onNone: () => Effect.fail(new ArticleUnavailable()),
              onSome: (fields) => Effect.succeed(ArticleAnswer.Readable({ fields })),
            }),
          ),
          Effect.catchTag("AccessDenied", () => Effect.succeed(ArticleAnswer.Withheld())),
          Effect.mapError(() => new ArticleUnavailable()),
        ),
  );

/**
 * The server role's services for one request's subject: its content answered from the store (and under the
 * standing evaluation services the app provides, which hold no port and no request state), the publish
 * and session commands that are never run during a render (commands are issued by user events, and a render
 * has none, so each interrupts if it is) and the announcer.
 *
 * `beforeContent` is the test hold point: the content fetcher runs it, inside the render, before it
 * answers. The default does nothing.
 */
export const articleServices = (subject: AuthSubject, beforeContent: Effect.Effect<void> = Effect.void) =>
  Layer.mergeAll(
    ArticleContent.toLayer(
      Effect.gen(function* () {
        const store = yield* ArticleStore;
        // The app's own standing services, taken from where the app provides them: a render asks for its content while it holds a 500 ms budget, and building them per fetch or per request spends it.
        const services = yield* Effect.context<StandingEvaluationServices>();
        return ({ id }) => Effect.andThen(beforeContent, answerFor(store, services, id, subject));
      }),
    ),
    PublishArticle.toLayer(() => Effect.interrupt),
    SignIn.toLayer(() => Effect.interrupt),
    SignOut.toLayer(() => Effect.interrupt),
    ReadSubjectKey.toLayer(() => Effect.interrupt),
    announceLayer,
  );
