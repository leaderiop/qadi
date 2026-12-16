/**
 * What a what-if table says, as strings (ADR-QD-242, DVISL-05, INV-QD-478).
 *
 * Which difference reads as which phrase, which way an edit points, and the two footnotes and the count line are
 * decided here, so the component paints them and a wrong plural or a swapped allowed and denied is a failing test
 * of this file. The traces' own words (`describeTracePath`) are the model's.
 */
import type { TraceDifference, VerdictChanged } from "@qadi/core";
import { describeTracePath, dockText } from "@qadi/devtools";
import type { SimulationEdit, WhatIfReport } from "@qadi/devtools";

/** The kinds of difference, one phrase each, closed over the difference tags. */
// `PolicyTagChanged` is a node's own identity, not its outcome: a rename or a different kind of node at the same position; and
// `ChildCountChanged` is a composite that short-circuited at a different point, which genuinely has fewer children on one side.
const WORDING: { readonly [Tag in TraceDifference["_tag"]]: string } = dockText.views.whatIf.kinds;

/** The kinds of difference a comparison found, each named once, in the order first found. */
export const differenceKinds = (differences: ReadonlyArray<TraceDifference>): string =>
  [...new Set(differences.map((one) => WORDING[one._tag]))].join(", ");

/** The edit's direction as one character and its tooltip, closed over the directions. */
const DIRECTIONS: { readonly [D in SimulationEdit["direction"]]: { readonly mark: string; readonly title: string } } = dockText.views.whatIf.directions;

/** Which way an edit moves the subject's standing. */
export const directionOf = (direction: SimulationEdit["direction"]): { readonly mark: string; readonly title: string } =>
  DIRECTIONS[direction];

const answer = (allowed: boolean): string => (allowed ? dockText.views.whatIf.allowed : dockText.views.whatIf.denied);

/** The node whose verdict turned, with its label when it has one. */
export const flippedText = (flipped: VerdictChanged): string =>
  dockText.views.whatIf.flipped(flipped.policyTag, describeTracePath(flipped.path), answer(flipped.before), answer(flipped.after), flipped.label);

/** An edit that broke the evaluation, never worded like a denial: nothing could be decided. */
export const becameErrorText = (error: { readonly _tag: string }): string => dockText.views.whatIf.becameError(error._tag);

/** Two failures: the same one, or a different one then and now. */
export const stillFailedText = (same: boolean, before: { readonly _tag: string }, after: { readonly _tag: string }): string =>
  same ? dockText.views.whatIf.stillFailed(after._tag) : dockText.views.whatIf.differentFailure(before._tag, after._tag);

/** What a row's verdict was before the edit, shown when it moved. */
export const wasText = (baseline: string): string => dockText.views.whatIf.was(baseline);

/** The footnote for pairs the bounded sweep did not try. */
export const omittedPairsText = (omitted: number): string =>
  dockText.views.whatIf.omittedPairs(omitted);

/** The footnote line for a requirement with no buildable remedy. */
export const skippedRemedyText = (one: { readonly requirement: string; readonly reason: string }): string =>
  `${one.requirement} — ${one.reason}`;

/** `N variations of M evaluations`. */
export const variationCountText = (report: Pick<WhatIfReport, "rows" | "evaluations">): string =>
  dockText.views.whatIf.variationCount(report.rows.length, report.evaluations);
