/**
 * The root component: the routed page under one `RecheckOnAdoption`.
 *
 * `RecheckOnAdoption` is placed here once and never per page: the startup re-check is one event of
 * the whole hydrated app (the end of the adoption window), and a second placement would be a second
 * cause for the same re-check. It does nothing on a server render.
 *
 * The page frame is the same on every route, 404 included: a skip link, the nav, the toolbar and one
 * `<main id="content">` holding the page's single `h1`. The 404 copy lives here, in the UI, and the
 * server only chooses the status.
 *
 * The root holds the route: the first one arrives through props (`Router.props(routes)` on both
 * sides, which is how the server and the browser agree without shipping it) and every later change
 * arrives as a message, so navigation is in the message log.
 */
import * as Schema from "effect/Schema";
import { Head, Router, UiSchema } from "effect/ui";
import * as EffectHtml from "effect/ui/html";
import { RecheckOnAdoption } from "@qadi/effect-ui";
import { listing } from "../domain/listing.ts";
import { ArticlePage } from "./Article.ts";
import { DeskPage } from "./Desk.ts";
import { routes } from "./routes.ts";
import { Toolbar } from "./Toolbar.ts";

const Message = UiSchema.TaggedEnum({ ChangedRoute: { route: routes } });

export const App = EffectHtml.Html.component({
  name: "App",
  props: Schema.Struct({ route: routes }),
  model: Schema.Struct({ route: routes }),
  message: Message,
}).make({
  init: ($) => ({ route: $.props.route }),
  update: (_, message) => Message.match(message, { ChangedRoute: ({ route }) => ({ route }) }),
  subscriptions: ({ model }) => [Router.subscription(routes, model.route, (route) => Message.ChangedRoute({ route }))],
  // The whole title, not a template: a template wraps only a title set below the component that holds it.
  head: ($) => [
    Head.title(
      `${routes.match($.model.route, {
        Desk: () => "Desk",
        Article: (article) => `Article ${article.params.id}`,
        NotFound: () => "Not found",
      })} — Qadi newsroom (Effect UI)`,
    ),
  ],
  view: (h, { route }) =>
    h.div.class("page").children(
      RecheckOnAdoption(h, { props: {} }),
      h.a.class("skip").attr("href", "#content").children("Skip to content"),
      h
        .el("header")
        .children(
          h.nav
            .class("nav")
            .attr("aria-label", "Main")
            .children(
              route._tag === "Desk"
                ? h.a.attr("href", routes.Desk.href()).attr("aria-current", "page").children("Desk")
                : h.a.attr("href", routes.Desk.href()).children("Desk"),
            ),
        ),
      Toolbar(h, {}),
      h
        .el("main")
        .attr("id", "content")
        .children(
          // Keyed by the printed path, so a new path mounts a fresh page and never reuses the old one's state.
          routes.match(route, {
            Desk: () => DeskPage(h, { props: { rows: listing } }),
            Article: (article) => ArticlePage(h, { key: routes.printPath(article), props: { id: article.params.id } }),
            NotFound: () =>
              h
                .el("section")
                .children(
                  h.el("h1").children("Page not found"),
                  h.p.children("There is nothing at this address. ", h.a.attr("href", routes.Desk.href()).children("Back to the desk"), "."),
                ),
          }),
        ),
    ),
});
