/**
 * What a what-if table says, as strings (ADR-QD-242, DVISL-05, INV-QD-478).
 *
 * Which difference reads as which phrase, which way an edit points, and the two footnotes and the count line are
 * decided here, so the component paints them and a wrong plural or a swapped allowed and denied is a failing test
 * of this file. The traces' own words (`describeTracePath`) are the model's.
 */
import type { TraceDifference, VerdictChanged } from "@qadi/core";
import { describeTracePath } from "@qadi/devtools";
import type { SimulationEdit, WhatIfReport } from "@qadi/devtools";
import { plural } from "./Words.ts";

/** The kinds of difference, one phrase each, closed over the difference tags. */
const WORDING: { readonly [Tag in TraceDifference["_tag"]]: string } = {
  VerdictChanged: "verdicts",
  ReasonChanged: "reasons",
  UndeterminedChanged: "whether the answer could be established",
  // A node's own identity, not its outcome: a rename or a different kind of node at the same position.
  PolicyTagChanged: "the kind of check",
  LabelChanged: "a label",
  FieldsChanged: "visible fields",
  ObligationsChanged: "obligations",
  // A composite that short-circuited at a different point genuinely has fewer children on one side.
  ChildCountChanged: "the path taken",
};

/** The kinds of difference a comparison found, each named once, in the order first found. */
export const differenceKinds = (differences: ReadonlyArray<TraceDifference>): string =>
  [...new Set(differences.map((one) => WORDING[one._tag]))].join(", ");

/** The edit's direction as one character and its tooltip, closed over the directions. */
const DIRECTIONS: { readonly [D in SimulationEdit["direction"]]: { readonly mark: string; readonly title: string } } = {
  Weaken: { mark: "−", title: "takes something away" },
  Strengthen: { mark: "+", title: "supplies something the policy asks for" },
  Mixed: { mark: "±", title: "both at once" },
};

/** Which way an edit moves the subject's standing. */
export const directionOf = (direction: SimulationEdit["direction"]): { readonly mark: string; readonly title: string } =>
  DIRECTIONS[direction];

const answer = (allowed: boolean): string => (allowed ? "allowed" : "denied");

/** The node whose verdict turned, with its label when it has one. */
export const flippedText = (flipped: VerdictChanged): string =>
  `${flipped.policyTag} at ${describeTracePath(flipped.path)} ${answer(flipped.before)} → ${answer(flipped.after)}${
    flipped.label === undefined ? "" : ` (${flipped.label})`
  }`;

/** An edit that broke the evaluation, never worded like a denial: nothing could be decided. */
export const becameErrorText = (error: { readonly _tag: string }): string => `broke the evaluation — ${error._tag}, so nothing was decided`;

/** Two failures: the same one, or a different one then and now. */
export const stillFailedText = (same: boolean, before: { readonly _tag: string }, after: { readonly _tag: string }): string =>
  same ? `still ${after._tag}` : `a different failure: ${before._tag} then, ${after._tag} now`;

/** What a row's verdict was before the edit, shown when it moved. */
export const wasText = (baseline: string): string => ` was ${baseline}`;

/** The footnote for pairs the bounded sweep did not try. */
export const omittedPairsText = (omitted: number): string =>
  `${String(omitted)} further ${plural(omitted, "pair was", "pairs were")} not tried — the pair count grows quadratically, so the sweep is bounded.`;

/** The footnote line for a requirement with no buildable remedy. */
export const skippedRemedyText = (one: { readonly requirement: string; readonly reason: string }): string =>
  `${one.requirement} — ${one.reason}`;

/** `N variations of M evaluations`. */
export const variationCountText = (report: Pick<WhatIfReport, "rows" | "evaluations">): string =>
  `${String(report.rows.length)} ${plural(report.rows.length, "variation", "variations")} of ${String(report.evaluations)} ${plural(report.evaluations, "evaluation", "evaluations")}`;
