/**
 * The browser entry: reads the key from the `qadi_subject` cookie and the state from `#state`, then runs the
 * app under the client role's layer, the router for the document's URL and `fetch`.
 *
 * All the decisions are `start.ts`'s; this file only reads the page and runs. A page with no `#app` fails with
 * `MissingContainer` rather than mounting somewhere else, and the failure ends the program.
 */
import * as Data from "effect/Data";
import * as Effect from "effect/Effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as Layer from "effect/Layer";
import * as EffectHtml from "effect/ui/html";
import { routes } from "../ui/routes.ts";
import { SubjectCookie, SubjectCookieBrowser } from "./SubjectCookie.ts";
import { clientLayer, start, stateTextOf } from "./start.ts";

/** The document has no element with id `app`: there is nowhere to run. */
export class MissingContainer extends Data.TaggedError("MissingContainer")<{}> {}

const program = Effect.gen(function* () {
  const container = document.getElementById("app");
  if (container === null) return yield* new MissingContainer();
  const key = yield* Effect.flatMap(SubjectCookie, (cookie) => cookie.read);
  yield* start(container, stateTextOf(document)).pipe(
    Effect.provide(clientLayer({ key, router: EffectHtml.BrowserRouter.layer({ routes }) })),
  );
  return yield* Effect.never;
}).pipe(
  Effect.provide(Layer.mergeAll(SubjectCookieBrowser, FetchHttpClient.layer, EffectHtml.BrowserHost.layer())),
  Effect.scoped,
);

Effect.runFork(program);
