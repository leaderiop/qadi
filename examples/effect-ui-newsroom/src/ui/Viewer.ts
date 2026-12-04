/**
 * Who the page is for: the `Viewer` query the toolbar's label reads.
 *
 * Its only argument is the current subject's key, read through `qadiReads`, so a subject switch
 * starts a new entry and `dropPrevious` keeps the last subject's label from showing under the new
 * key: a label from another subject is never shown. Its success is the persona (never a subject id)
 * or `null` for core's `anonymous`.
 *
 * The query has no layer here. On the server the page handler answers it for the request's own
 * persona, and in the browser `GET /session` answers it, so neither side can ask the other's question.
 */
import * as Schema from "effect/Schema";
import { Query } from "effect/ui";
import { SubjectKey } from "@qadi/core";
import type { SubjectState } from "@qadi/effect-ui";
import { Persona } from "../domain/users.ts";

/** A viewer that could not be read: the browser's `GET /session` failed. */
export class ViewerUnavailable extends Schema.TaggedError<ViewerUnavailable>()("ViewerUnavailable", {}) {}

export class Viewer extends Query.Service<Viewer>()("newsroom/Viewer", {
  args: { subject: SubjectKey },
  success: Schema.NullOr(Persona),
  error: ViewerUnavailable,
  staleTime: "5 minutes",
  idleTimeToLive: "1 minute",
}) {}

/** The entry a component lists under `queries`: disabled until the subject is known, never restored from history. */
export const viewerEntry = {
  query: Viewer,
  args: ($: { readonly reads: { readonly qadiSubject: SubjectState } }) =>
    $.reads.qadiSubject === undefined ? undefined : { subject: $.reads.qadiSubject.key },
  restore: false,
  dropPrevious: true,
} as const;
