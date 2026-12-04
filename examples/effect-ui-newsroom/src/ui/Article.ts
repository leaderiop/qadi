/**
 * The article page: its content, its actions bar and its "Show details" panel.
 *
 * The content (title, meta line and body) is the `ArticleContent` query, decided on the server and
 * never by a decisions allow: `Readable` shows the fields, `Withheld` shows a note and nothing of the
 * article (the page has only its id), and the page imports no article, so no body is in this module.
 *
 * Three decisions are asked here, and each is a `Can` gate, which is `gate` bound to its own result and
 * the shared subject (`render` is `gate`, so no view reads an `AsyncResult` itself):
 *
 * - `publishArticle` has no `denied` arm, so a reporter and a reader get no button, no placeholder
 *   and no text. Pending shows `Checking…`, and a failure shows nothing. The button issues
 *   `PublishArticle`, which invalidates every decision and the content.
 * - `publishWithSignOff` is an allow that owes a binding obligation. It renders only through the
 *   `obligated` arm (the `Needs sign-off` chip); its `allowed` arm is never the chip, because an
 *   obligated allow is not an allow to any reader.
 * - `editArticle` for this article is the late gate. The panel that asks it is mounted only when
 *   opened, so the server render never asks it and the client asks it on its own, after adoption.
 *
 * Every decision element carries a `data-state` so a reader of the markup, and a test, sees the
 * outcome the gate rendered. `RecheckOnAdoption` is not placed here: it is placed once, under the root.
 */
import * as Match from "effect/Match";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import * as Result from "effect/Result";
import * as Schema from "effect/Schema";
import { Command, Head, UiSchema } from "effect/ui";
import type { View } from "effect/ui";
import * as EffectHtml from "effect/ui/html";
import { Can, projectFor, qadiReads } from "@qadi/effect-ui";
import { listing } from "../domain/listing.ts";
import { catalog } from "../domain/policies.ts";
import { articleContentEntry } from "./ArticleContent.ts";
import { PublishArticle } from "./Commands.ts";
import { Announce } from "./Live.ts";
import { routes } from "./routes.ts";

const Message = UiSchema.TaggedEnum({
  ToggledDetails: {},
  ClickedPublish: {},
  Published: {},
  RefusedPublish: {},
  FailedPublish: {},
});

/** Where a publish is: not started, in flight, or ended without a publish and why. */
const PublishState = Schema.Literals(["Idle", "InFlight", "Refused", "Failed"]);

const DETAILS_PANEL = "details-panel";

/** What one arm of a gate renders: any child of this page. */
type Shown = View.Input<typeof Message.Type>;

/** What the content query says, as one closed union: the answer, or that there is none yet or it failed. */
const contentOf = <A extends { readonly _tag: string }>(result: AsyncResult.AsyncResult<A, unknown>) =>
  AsyncResult.match(result, {
    onInitial: () => ({ _tag: "Loading" }) as const,
    onFailure: () => ({ _tag: "Failed" }) as const,
    onSuccess: ({ value }) => value,
  });

export const ArticlePage = EffectHtml.Html.component({
  name: "ArticlePage",
  props: Schema.Struct({ id: Schema.String }),
  model: Schema.Struct({ detailsOpen: Schema.Boolean, publish: PublishState }),
  message: Message,
  reads: qadiReads,
  queries: { content: articleContentEntry },
}).make({
  init: ($) => $.set({ detailsOpen: false, publish: "Idle" }),
  update: {
    ToggledDetails: ($) => $.evolve({ detailsOpen: (open) => !open }),
    // A second press while one is in flight is the same request: ignored.
    ClickedPublish: ($) =>
      $.model.publish === "InFlight"
        ? $.model
        : $.evolve({ publish: "InFlight" }).run(
            PublishArticle.make({ id: $.props.id }).pipe(
              Command.match({
                onSuccess: () => Message.Published(),
                onFailure: (failure) => (failure.reason === "Refused" ? Message.RefusedPublish() : Message.FailedPublish()),
              }),
            ),
          ),
    Published: ($) => $.evolve({ publish: "Idle" }).run(Announce.make({ text: "Published." })),
    RefusedPublish: ($) => $.evolve({ publish: "Refused" }),
    FailedPublish: ($) => $.evolve({ publish: "Failed" }),
  },
  // The title reads only the viewer's own answer: a withheld, loading or failed content is titled by the id alone.
  head: ($) => {
    const content = contentOf($.queries.content);
    return [Head.title(content._tag === "Readable" ? content.fields.title : `Article ${$.props.id}`)];
  },
  view: (h, model) => {
    const content = contentOf(h.queries.content);
    const fields = content._tag === "Readable" ? content.fields : undefined;
    // What a policy reads of the article is its listing metadata: the desk shows the same to everyone, and it holds no body.
    const row = listing.find((candidate) => candidate.id === h.props.id);
    const editResource = projectFor(catalog, catalog.ref("editArticle"), row === undefined ? {} : row);
    return h
      .el("article")
      .children(
        h.a.attr("href", routes.Desk.href()).children("Back to desk"),
        h.el("h1").children(fields === undefined ? `Article ${h.props.id}` : fields.title),
        fields === undefined
          ? null
          : h.p.class("muted").attr("data-testid", "meta").children(`${fields.desk} desk · ${fields.status} · by ${fields.authorId}`),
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
                        .prop("disabled", model.publish === "InFlight")
                        .on("click", Message.ClickedPublish())
                        .children(model.publish === "InFlight" ? "Publishing…" : "Publish article"),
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
        model.publish === "Refused" &&
          h.p.attr("role", "alert").attr("data-testid", "publish-alert").children("The server refused this. You can't publish this article."),
        model.publish === "Failed" &&
          h.p.attr("role", "alert").attr("data-testid", "publish-alert").children("Couldn't publish. Check your connection and try again."),
        Match.value(content).pipe(
          Match.tagsExhaustive({
            Loading: () => h.p.class("muted").attr("data-testid", "content").children("Loading article…"),
            Failed: () =>
              h.p.attr("role", "alert").attr("data-testid", "content").children("Couldn't load this article. Re-check access, or reload the page."),
            Readable: ({ fields: shown }) => h.p.attr("data-testid", "body").children(shown.body),
            Withheld: () =>
              h.div
                .class("withheld")
                .attr("data-testid", "withheld")
                .children(h.el("h2").children("This article is withheld"), h.p.children("You don't have access to its body.")),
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
