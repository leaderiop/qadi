/**
 * The article page: its actions bar and its "Show details" panel.
 *
 * Three decisions are asked here, and each is a `Can` gate, which is `gate` bound to its own result and
 * the shared subject (`render` is `gate`, so no view reads an `AsyncResult` itself):
 *
 * - `publishArticle` has no `denied` arm, so a reporter and a reader get no button, no placeholder
 *   and no text. Pending shows `Checking…`, and a failure shows nothing.
 * - `publishWithSignOff` is an allow that owes a binding obligation. It renders only through the
 *   `obligated` arm (the `Needs sign-off` chip); its `allowed` arm is never the chip, because an
 *   obligated allow is not an allow to any reader.
 * - `editArticle` for this article is the late gate. The panel that asks it is mounted only when
 *   opened, so the server render never asks it and the client asks it on its own, after adoption.
 *
 * Every decision element carries a `data-state` so a reader of the markup, and a test, sees the
 * outcome the gate rendered. `RecheckOnAdoption` is not placed here: it is placed once, under the root.
 */
import * as Result from "effect/Result";
import * as Schema from "effect/Schema";
import { UiSchema } from "effect/ui";
import type { View } from "effect/ui";
import * as EffectHtml from "effect/ui/html";
import { Can, projectFor } from "@qadi/effect-ui";
import { attributesOf, findArticle } from "../domain/articles.ts";
import { catalog } from "../domain/policies.ts";

const Message = UiSchema.TaggedEnum({ ToggledDetails: {} });

const DETAILS_PANEL = "details-panel";

/** What one arm of a gate renders: any child of this page. */
type Shown = View.Input<typeof Message.Type>;

export const ArticlePage = EffectHtml.Html.component({
  name: "ArticlePage",
  props: Schema.Struct({ id: Schema.String }),
  model: Schema.Struct({ detailsOpen: Schema.Boolean }),
  message: Message,
}).make({
  init: ($) => $.set({ detailsOpen: false }),
  update: {
    ToggledDetails: ($) => $.evolve({ detailsOpen: (open) => !open }),
  },
  view: (h, model) => {
    const article = findArticle(h.props.id);
    // What a policy reads of the article: its attributes, never its body.
    const editResource = projectFor(catalog, catalog.ref("editArticle"), article === undefined ? {} : attributesOf(article));
    return h
      .el("article")
      .children(
        h.el("h1").children(`Article ${h.props.id}`),
        h.div.class("actions")
          .children(
            Can(h, {
              key: "publish",
              props: { policy: catalog.ref("publishArticle") },
              view: ({ render }) =>
                h.el("span").children(
                  render<Shown>({
                    allowed: () =>
                      h
                        .el("button")
                        .attr("type", "button")
                        .attr("data-testid", "publish-button")
                        .attr("data-state", "Allowed")
                        .children("Publish article"),
                    pending: () =>
                      h.span.class("muted").attr("data-testid", "checking").attr("data-state", "Pending").children("Checking…"),
                  }) ?? "",
                ),
            }),
            Can(h, {
              key: "signoff",
              props: { policy: catalog.ref("publishWithSignOff") },
              view: ({ render }) =>
                h.el("span").children(
                  render<Shown>({
                    // Never the chip: an obligated allow reaches the `obligated` arm, not this one.
                    allowed: () => "",
                    obligated: () =>
                      h.span.class("signoff")
                        .children(
                          h.span.class("chip").attr("data-testid", "signoff-chip").attr("data-state", "Obligated").children("Needs sign-off"),
                          h.p.class("muted").children("Publishing this article needs a second editor to sign off."),
                        ),
                  }) ?? "",
                ),
            }),
          ),
        h
          .el("button")
          .attr("type", "button")
          .attr("data-testid", "details-toggle")
          .attr("aria-expanded", String(model.detailsOpen))
          .attr("aria-controls", DETAILS_PANEL)
          .on("click", Message.ToggledDetails())
          .children(model.detailsOpen ? "Hide details" : "Show details"),
        // Mounted only when open: the server never renders it, so its decision is asked by the client alone.
        model.detailsOpen &&
          Result.isSuccess(editResource) &&
          h
            .el("section")
            .attr("id", DETAILS_PANEL)
            .children(
              h.el("h2").children("Your access"),
              h
                .el("dl")
                .children(
                  h.el("dt").children("Edit this article"),
                  Can(h, {
                    key: "edit",
                    props: { policy: catalog.ref("editArticle"), resource: editResource.success },
                    view: ({ render }) =>
                      h.el("dd").children(
                        render({
                          allowed: () => "Yes",
                          denied: () => "No",
                          pending: () => "Checking…",
                          failed: () => "Couldn't check",
                        }) ?? "",
                      ),
                  }),
                ),
            ),
      );
  },
});
