/**
 * The toolbar card: who the page is for, and the one polite live region.
 *
 * The label reads the `Viewer` query for the current subject's key, so after a subject switch it is
 * `…` until the new answer arrives and never the previous user's name. `Not signed in` is the answer
 * for core's `anonymous`, a known state. The live region is present and empty until something is
 * announced: the toolbar's own messages (a sign-in, a sign-out, a re-check) arrive with its interactive
 * controls, and the page's (a publish) through the shared `LiveMessage`. The label carries no
 * `data-state`: that attribute marks a decision element, and the label is not a decision.
 */
import * as Schema from "effect/Schema";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import * as EffectHtml from "effect/ui/html";
import { qadiReads } from "@qadi/effect-ui";
import { userOf } from "../domain/users.ts";
import { LiveMessage } from "./Live.ts";
import { viewerEntry } from "./Viewer.ts";

export const Toolbar = EffectHtml.Html.component({
  name: "Toolbar",
  props: Schema.Struct({}),
  model: Schema.Struct({}),
  message: Schema.Never,
  reads: { ...qadiReads, live: LiveMessage },
  queries: { viewer: viewerEntry },
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) =>
    h.div
      .class("toolbar")
      .attr("data-testid", "toolbar")
      .children(
        h.span.class("muted").children("Viewing as"),
        AsyncResult.match(h.queries.viewer, {
          onInitial: () => h.span.attr("data-testid", "viewer").children("…"),
          onFailure: () => h.span.class("muted").attr("data-testid", "viewer").children("Couldn't read the session."),
          onSuccess: ({ value }) =>
            h.span.attr("data-testid", "viewer").children(value === null ? "Not signed in" : userOf(value).label),
        }),
        h.span.attr("role", "status").attr("aria-live", "polite").attr("data-testid", "live").children(h.reads.live),
      ),
});
