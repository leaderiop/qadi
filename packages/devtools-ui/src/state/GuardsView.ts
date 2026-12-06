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
import type { GateInstance, GateState, Resource } from "@qadi/core";
import { displayOfGateState, entryKey, explanationTopOf, gateDecisionLink, gateLinkReason } from "@qadi/devtools";
import type { DisplayState, Timeline } from "@qadi/devtools";

/** The word a guard's state takes on the lens chip and in the popover: a closed row per state. */
const STATE_WORDS: { readonly [S in GateState]: string } = {
  Allowed: "Allowed",
  Denied: "Denied",
  Pending: "Checking",
  Rechecking: "Checking",
  Failed: "Failed",
};

/** `Allowed`, `Denied`, `Checking` or `Failed`. */
export const stateWordOf = (state: GateState): string => STATE_WORDS[state];

/** A resource as the panel names it: its string id, else the names of its fields. */
export const resourceText = (resource: Resource): string => {
  const id = resource["id"];
  return typeof id === "string" ? id : Object.keys(resource).join(", ");
};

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
    : DecisionLink.Unlinked({ reason: gateLinkReason(link) ?? "no decision to show" });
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
  /** Its primary action is `Open in inspector` when linked and `Open in Guards` otherwise, so it is never a dead end. */
  readonly link: DecisionLink;
}

/** The sentence for a guard with no explanation to show. */
const noExplanation = (reason: string): Why => Why.Sentence({ text: `No explanation: ${reason}.` });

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
      ? Why.Lines({ lines: top.lines, more: top.more > 0 ? `and ${String(top.more)} more in the inspector` : undefined })
      : instance.state === "Failed"
        ? noExplanation("the check failed")
        : noExplanation(DecisionLink.$is("Unlinked")(link) ? link.reason : "this decision holds none");
  const name = GatePolicy.$is("Ref")(instance.policy) && groupLabel !== undefined ? groupLabel : "inline policy";
  return {
    tag: displayOfGateState(instance.state),
    kind: instance.kind,
    binding: instance.binding,
    state: `State: ${stateWordOf(instance.state)}`,
    policy: instance.resource === undefined ? name : `${name} · ${resourceText(instance.resource)}`,
    why,
    link,
  };
};
