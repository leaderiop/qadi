/**
 * The desk: one table of articles and, per row, whether the viewer may edit it.
 *
 * `DeskTable` asks `editArticle` for every row in one `decisions` entry and reads each row with
 * `decisionAt` and the subject state last, so no view here touches an `AsyncResult`. A cell renders
 * the `Edit` link only for `Allowed`: a row being asked or re-checked is not an allow, so it shows a
 * placeholder, and a failed check says so and offers no link.
 *
 * Rows arrive as props (listing metadata: id, title, desk, status, author), never the article body,
 * so this module imports nothing that holds a body or the canary.
 */
import * as Option from "effect/Option";
import * as Result from "effect/Result";
import * as Schema from "effect/Schema";
import { Head } from "effect/ui";
import type { View } from "effect/ui";
import * as EffectHtml from "effect/ui/html";
import { DecisionOutcome } from "@qadi/core";
import type { DecisionUnavailable } from "@qadi/core";
import { decisionAt, decisions, projectFor, qadiReads } from "@qadi/effect-ui";
import { catalog } from "../domain/policies.ts";
import { routes } from "./routes.ts";

/** What the desk shows of an article: metadata a policy may read, never the body. */
export const ListingRow = Schema.Struct({
  id: Schema.String,
  title: Schema.String,
  desk: Schema.String,
  status: Schema.String,
  authorId: Schema.String,
});
export type ListingRow = typeof ListingRow.Type;

const editArticle = catalog.ref("editArticle");

/** The row cut to the attributes `editArticle` reads (its id, author and desk); none for a refusal, which strings cannot raise. */
const projected = (row: ListingRow) => Result.getSuccess(projectFor(catalog, editArticle, row));

/** `0 articles`, `1 article`, `N articles`. */
export const countLine = (count: number): string => `${count} ${count === 1 ? "article" : "articles"}`;

/** A row still being asked or re-checked: neither is an allow, and neither has settled. */
const isWaiting = (outcome: DecisionOutcome<DecisionUnavailable>): boolean =>
  DecisionOutcome.$match(outcome, {
    Pending: () => true,
    Rechecking: () => true,
    Allowed: () => false,
    Denied: () => false,
    Failed: () => false,
  });

const Rows = Schema.Struct({ rows: Schema.Array(ListingRow) });
const NoModel = Schema.Struct({});

export const DeskTable = EffectHtml.Html.component({
  name: "DeskTable",
  props: Rows,
  model: NoModel,
  message: Schema.Never,
  reads: qadiReads,
  queries: {
    edit: decisions<typeof editArticle, typeof Rows.Type, typeof NoModel.Type>(editArticle, {
      resources: ($) => $.props.rows.flatMap((row) => Option.toArray(projected(row))),
    }),
  },
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) => {
    const rows = h.props.rows;
    // A row that could not be projected has no outcome: it reads as a failed check, never as an allow.
    const asked = rows.map((row) => ({
      row,
      outcome: Option.map(projected(row), (resource) =>
        decisionAt(h.queries.edit, editArticle, resource, h.reads.qadiSubject),
      ),
    }));
    const waiting = (state: "Pending" | "Rechecking"): View.Input<never> =>
      h.span.attr("data-state", state).children("…", h.span.class("sr-only").children("Checking edit access"));
    const cell = (row: ListingRow, outcome: Option.Option<DecisionOutcome<DecisionUnavailable>>): View.Input<never> =>
      Option.match(outcome, {
        onNone: () => h.span.class("muted").attr("data-state", "Failed").children("Check failed"),
        onSome: (read) =>
          DecisionOutcome.$match(read, {
            Allowed: () =>
              h.a
                .attr("href", routes.Article.href({ params: { id: row.id } }))
                .attr("aria-label", `Edit ${row.title}`)
                .attr("data-testid", `row-edit-${row.id}`)
                .attr("data-state", "Allowed")
                .children("Edit"),
            Denied: () =>
              h.span.attr("data-state", "Denied").children(h.span.attr("aria-hidden", "true").children("—"), h.span.class("sr-only").children("Not editable by you")),
            Pending: () => waiting("Pending"),
            Rechecking: () => waiting("Rechecking"),
            Failed: () => h.span.attr("data-state", "Failed").children("Check failed"),
          }),
      });
    const count = h.p.class("muted").attr("data-testid", "count").children(countLine(rows.length));
    if (rows.length === 0) {
      return h.div.children(
        count,
        h.el("section").children(
          h.el("h2").children("No articles on this desk"),
          h.p.children("There is nothing to show. Reload the page to ask again."),
        ),
      );
    }
    return h.div.children(
      count,
      h.div
        .class("table-wrap")
        .attr("role", "region")
        .attr("aria-label", "Articles")
        .attr("tabindex", "0")
        .children(
          h
            .el("table")
            .attr("id", "articles")
            .attr("aria-busy", String(asked.some(({ outcome }) => Option.exists(outcome, isWaiting))))
            .children(
              h.el("caption").attr("class", "sr-only").children("Articles and whether you can edit each one"),
              h
                .el("thead")
                .children(
                  h
                    .el("tr")
                    .children(...["ID", "Title", "Desk", "Status", "Edit"].map((name) => h.el("th").attr("scope", "col").children(name))),
                ),
              h.el("tbody").children(
                ...asked.map(({ row, outcome }) => {
                  return h.el("tr").children(
                    h.el("td").attr("class", "mono").children(row.id),
                    h.el("td").children(row.title),
                    h.el("td").children(row.desk),
                    h.el("td").children(h.span.class("mono").children(row.status)),
                    h.el("td").attr("class", "edit").children(h.span.class("edit-slot").children(cell(row, outcome))),
                  );
                }),
              ),
            ),
        ),
    );
  },
});

/** The desk page's body: its lede, then the table of the rows it is given. */
export const DeskPage = EffectHtml.Html.component({
  name: "DeskPage",
  props: Rows,
  model: NoModel,
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  head: () => [Head.title("Desk")],
  view: (h) =>
    h.div.children(
      h.el("h1").children("The desk"),
      h.p.attr("data-testid", "lede").children(`${countLine(h.props.rows.length)}. The Edit column shows which ones you can change.`),
      DeskTable(h, { props: { rows: h.props.rows } }),
    ),
});
