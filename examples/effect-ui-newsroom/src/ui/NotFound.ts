/**
 * The not-found page: the copy a path that matches no route is answered with.
 *
 * It is a component, not a section inline in the root, so it can set its own title below the root's title template.
 * The server only chooses the 404 status; the words live here.
 */
import * as Schema from "effect/Schema";
import { Head } from "effect/ui";
import * as EffectHtml from "effect/ui/html";
import { routes } from "./routes.ts";

export const NotFoundPage = EffectHtml.Html.component({
  name: "NotFoundPage",
  props: Schema.Struct({}),
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  head: () => [Head.title("Not found")],
  view: (h) =>
    h
      .el("section")
      .children(
        h.el("h1").children("Page not found"),
        h.p.children("There is nothing at this address. ", h.a.attr("href", routes.Desk.href()).children("Back to the desk"), "."),
      ),
});
