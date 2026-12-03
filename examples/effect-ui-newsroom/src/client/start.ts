/**
 * Starting the app in a browser: the client role's layer, and the one branch on the page state.
 *
 * The key the registry is seeded with is a parameter and never read from the page: it is the
 * `qadi_subject` cookie the server set, read by the browser entry (`main.ts`), so a page rendered
 * for one subject and opened by another asks as the second, whatever the markup says. An absent key
 * is an undefined subject state, which every gate reads as `Pending` and which asks nothing.
 *
 * `start` is the branch as the docs state it: hydrate with the state on `Adopt`, and on `Fresh`
 * empty the container first and mount, because `mountEffect` appends to its container and does not
 * adopt what is there, so without `replaceChildren` the page renders twice.
 */
import { DECISIONS_ROUTE_PATH } from "@qadi/core";
import type { SubjectKey } from "@qadi/core";
import { decisionLayer, readPageState, remoteEvaluation, subjectInitialValue } from "@qadi/effect-ui";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { Router } from "effect/ui";
import * as EffectHtml from "effect/ui/html";
import { catalog } from "../domain/policies.ts";
import { App } from "../ui/App.ts";
import { routes } from "../ui/routes.ts";

/** What the client's layer is built from: the key the server set, and the host's router. */
export interface ClientOptions {
  readonly key: SubjectKey | undefined;
  readonly router: Layer.Layer<Router.Services>;
}

/**
 * The client role's environment: a registry holding the cookie's key, decisions asked of the
 * decisions route through the host's `HttpClient`, and the host's router.
 */
export const clientLayer = ({ key, router }: ClientOptions) =>
  decisionLayer(catalog, { role: "client", evaluate: remoteEvaluation({ url: DECISIONS_ROUTE_PATH }) }).pipe(
    Layer.provideMerge(
      AtomRegistry.layerOptions({
        initialValues: [subjectInitialValue(key === undefined ? undefined : { key, subject: Option.none() })],
      }),
    ),
    Layer.provideMerge(router),
  );

/** Reads the embedded page state, then adopts the server's render or mounts fresh. */
export const start = (container: Element, stateText: string) =>
  Effect.gen(function* () {
    const reading = yield* readPageState(stateText);
    return yield* reading._tag === "Adopt"
      ? EffectHtml.HtmlHydrate.hydrateEffect(App, Router.props(routes), container, reading.state)
      : Effect.suspend(() => {
          container.replaceChildren();
          return EffectHtml.BrowserHost.mountEffect(App, Router.props(routes), container);
        });
  });
