/**
 * What the Guards tab and the pick popover say about one registered guard (ADR-QD-242, DVISL-05,
 * DVISL-07).
 *
 * Both read the same two facts about a guard: the word its state takes, and whether the decision it
 * renders can be shown. The link is the model's (`gateDecisionLink`, ADR-QD-243) and so are its reasons
 * (`gateLinkReason`) and the top of the explanation (`explanationTopOf`); this file only chooses the
 * sentence around each, so the renderer paints strings and decides nothing (INV-QD-478). Every word is a
 * fixed string or a model string: no subject, resource attribute or reason text of an input reaches a
 * line, the resource's id excepted, which is what the Guards tab has always shown.
 */
import * as Data from "effect/Data";
import { GatePolicy } from "@qadi/core";
import type { GateInstance, GateState } from "@qadi/core";
import { displayOfGateState, dockText, entryKey, explanationTopOf, gateDecisionLink, gateLinkReason, whyNot, whyNotText } from "@qadi/devtools";
import type { DisplayState, Timeline, WhyNot } from "@qadi/devtools";
import { Locatability, locatability } from "../lens/Geometry.ts";
import { resourceText, shortEvaluationId } from "./Words.ts";

/** The word a guard's state takes on the lens chip and in the popover: a closed row per state. */
const STATE_WORDS: { readonly [S in GateState]: string } = {
  Allowed: dockText.views.guards.allowed,
  Denied: dockText.views.guards.denied,
  Pending: dockText.views.guards.checking,
  Rechecking: dockText.views.guards.checking,
  Failed: dockText.views.guards.failed,
};

/** `Allowed`, `Denied`, `Checking` or `Failed`. */
export const stateWordOf = (state: GateState): string => STATE_WORDS[state];

export { resourceText };

/** Whether a guard's decision can be shown in the Log, or why not. */
export type DecisionLink = Data.TaggedEnum<{
  /** The log holds the decision under `entryKey`. */
  Linked: { readonly evaluationId: string; readonly entryKey: string };
  /** No decision to show, and the model's words for why. */
  Unlinked: { readonly reason: string };
}>;

export const DecisionLink = Data.taggedEnum<DecisionLink>();

/** The link of `instance` in `timeline`: the model's, with its reason as a plain string. */
export const decisionLinkOf = (instance: GateInstance, timeline: Timeline): DecisionLink => {
  const link = gateDecisionLink(instance, timeline);
  return link._tag === "Linked"
    ? DecisionLink.Linked({ evaluationId: link.evaluationId, entryKey: link.entryKey })
    : DecisionLink.Unlinked({ reason: gateLinkReason(link) ?? dockText.views.guards.noDecisionToShow });
};

/** The popover title's text after the verdict tag: `· kind · binding`. */
export const popoverTitleText = (view: Pick<PopoverView, "kind" | "binding">): string => dockText.views.guards.titleTail(view.kind, view.binding);

/** The popover's decision button: the start of the evaluation id; the whole id is its tooltip. */
export const decisionButtonText = (evaluationId: string): string => dockText.views.guards.decisionButton(shortEvaluationId(evaluationId));

/** The popover's sentence for a guard whose decision the log does not hold. */
export const noDecisionText = (reason: string): string => dockText.views.guards.noDecision(reason);

/** The popover's primary action, so it is never a dead end: the inspector when linked, the Guards tab otherwise. */
export const popoverActionText = (link: DecisionLink): string => (DecisionLink.$is("Linked")(link) ? dockText.views.guards.openInInspector : dockText.views.guards.openInGuards);

/** The popover dialog's accessible name, from the kind of the guard it describes when it still exists. */
export const popoverDialogName = (kind: string | undefined): string => (kind === undefined ? dockText.views.guards.dialog : dockText.views.guards.dialogOf(kind));

/** What the `highlight` button of a question says and does. */
export interface HighlightControl {
  readonly text: string;
  /** The guards to outline; `undefined` when none of them has an element to point at, which disables the button. */
  readonly ids: ReadonlyArray<string> | undefined;
  readonly title: string | undefined;
}

/** The highlight button of the guards currently asking one question: only a guard with an element can be outlined. */
export const highlightControl = (asking: ReadonlyArray<{ readonly id: string; readonly element?: unknown }>): HighlightControl => {
  const ids = asking.filter((one) => Locatability.$is("Locatable")(locatability(one))).map((one) => one.id);
  return {
    text: dockText.guards.highlight(ids.length),
    ids: ids.length === 0 ? undefined : ids,
    title: ids.length === 0 ? dockText.guards.highlightNone : undefined,
  };
};

/** What the popover says under `Why:`. */
export type Why = Data.TaggedEnum<{
  /** The first level of the explanation, and the sentence for the lines it did not show. */
  Lines: { readonly lines: ReadonlyArray<string>; readonly more: string | undefined };
  /** There is no explanation to show, and the sentence says why. */
  Sentence: { readonly text: string };
}>;

export const Why = Data.taggedEnum<Why>();

/** The popover's content, top to bottom. */
export interface PopoverView {
  /** The state the verdict tag is drawn from. */
  readonly tag: DisplayState;
  readonly kind: string;
  readonly binding: string;
  /** `State: Allowed`. */
  readonly state: string;
  /** The policy's name or `inline policy`, then the resource id where there is one. */
  readonly policy: string;
  readonly why: Why;
  /**
   * The one line saying how near the closest alternative came, for a denied gate whose decision is in the log
   * and whose trace shows alternatives; `undefined` otherwise. Never a remedy (DVEXP-01, ADR-QD-246).
   */
  readonly closest: string | undefined;
  /** Its primary action is `Open in inspector` when linked and `Open in Guards` otherwise, so it is never a dead end. */
  readonly link: DecisionLink;
}

/**
 * The closest line of a why-not reading: the closest branch's blocker, else its distance or that it was not fully
 * measured, else the first blocker where no branch is listed; `undefined` where there is nothing to say (an allow, a
 * truncated trace).
 *
 * The branch is `whyNotText.closest`'s, the one the summary leads with, so the popover and Why not agree by construction. The
 * count agrees in number as Why not's branch line does (UI-SPEC zero-one-many): `1 requirement away`, `2 requirements away`.
 */
export const closestLineOf = (view: WhyNot): string | undefined => {
  if (view._tag !== "Denied") return undefined;
  const closest = whyNotText.closest(view);
  if (closest !== undefined) {
    const [held] = closest.blockedBy;
    if (held !== undefined) return dockText.views.guards.closestBlockedBy(whyNotText.blocker(held));
    return closest.measured
      ? dockText.views.guards.closestMeasured(closest.denied.length, closest.label)
      : dockText.views.guards.closestUnmeasured(closest.label);
  }
  const [blocker] = view.blockers;
  return blocker === undefined ? dockText.views.guards.closestNone : dockText.views.guards.closestBlocker(whyNotText.blocker(blocker));
};

/** The sentence for a guard with no explanation to show. */
const noExplanation = (reason: string): Why => Why.Sentence({ text: dockText.views.guards.noExplanation(reason) });

/**
 * The popover for `instance`.
 *
 * `groupLabel` is the name of the group the guard sits in, which for a reference is the reference's own
 * text; a guard holding its policy inline has no name and says so.
 */
export const popoverViewOf = (instance: GateInstance, timeline: Timeline, groupLabel: string | undefined): PopoverView => {
  const link = decisionLinkOf(instance, timeline);
  const entry = DecisionLink.$is("Linked")(link) ? timeline.entries.find((one) => entryKey(one) === link.entryKey) : undefined;
  const top = entry === undefined ? undefined : explanationTopOf(entry);
  const why: Why =
    top !== undefined && top.lines.length > 0
      ? Why.Lines({ lines: top.lines, more: top.more > 0 ? dockText.views.guards.more(top.more) : undefined })
      : instance.state === "Failed"
        ? noExplanation(dockText.views.guards.checkFailed)
        : noExplanation(DecisionLink.$is("Unlinked")(link) ? link.reason : dockText.views.guards.holdsNone);
  const closest = entry === undefined || instance.state !== "Denied" ? undefined : closestLineOf(whyNot(entry));
  const name = GatePolicy.$is("Ref")(instance.policy) && groupLabel !== undefined ? groupLabel : dockText.views.rows.inlinePolicy;
  return {
    tag: displayOfGateState(instance.state),
    kind: instance.kind,
    binding: instance.binding,
    state: dockText.views.guards.state(stateWordOf(instance.state)),
    policy: instance.resource === undefined ? name : `${name} · ${resourceText(instance.resource)}`,
    why,
    closest,
    link,
  };
};
