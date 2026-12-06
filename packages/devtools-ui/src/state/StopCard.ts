/**
 * What a stop card shows of a stopped feed: its words, its way out and the name of its reason block
 * (ADR-QD-242, DVISL-06, owner row 12).
 *
 * The words are the model's: `explanationText` holds the title and body, and `explanationAlert` the one
 * sentence the dock root's alert region announces, once per stop, through the announcer. The card shows the
 * whole of today's card as plain, non-live text beside that sentence, so a sighted reader sees the lead and
 * the kept-records sentence and an assistive technology hears one sentence. The reason is a `Cause.pretty`
 * trace for the host's own process: it is carried for a collapsed block and no text here reads it (T-122-47).
 */
import { DiagnosticsStatus, DockExplanation, StoppedFeed, explanationText } from "@qadi/devtools";

/** One stopped feed's card. */
export interface StopCardView {
  /** Which feed stopped, which says what restarting it means. */
  readonly feed: StoppedFeed;
  /** `Timeline stopped.` or `Diagnostics stopped.`, the card's bold lead. */
  readonly title: string;
  /** The rest of the card's sentence text, today's words. */
  readonly body: string;
  /** The button's text, and the word the model's fix line names it by. */
  readonly restart: string;
  /** The accessible name and summary of the collapsed block that holds the reason. */
  readonly reasonLabel: string;
  /** The stop's reason, empty when the feed gave none, in which case no block is shown. */
  readonly reason: string;
}

const LABELS = {
  timeline: { restart: "Restart timeline", reasonLabel: "Why the timeline stopped" },
  diagnostics: { restart: "Restart diagnostics", reasonLabel: "Why diagnostics stopped" },
} as const;

/** The card a stop explanation asks for; `undefined` for every explanation that is not a stop. */
export const stopCardOf = (explanation: DockExplanation): StopCardView | undefined => {
  if (!DockExplanation.$is("Stopped")(explanation)) return undefined;
  const text = explanationText(explanation);
  if (text === undefined) return undefined;
  const labels = StoppedFeed.$match(explanation.feed, {
    Timeline: () => LABELS.timeline,
    Diagnostics: () => LABELS.diagnostics,
  });
  return { feed: explanation.feed, ...text, ...labels, reason: explanation.reason };
};

/**
 * The card the diagnostics poll's own status asks for, `undefined` unless it stopped.
 *
 * The Services tab reads the poll's status and not the dock's one explanation, which names the timeline's stop
 * first when both feeds stopped; both go through `stopCardOf`, so the words are the model's either way.
 */
export const diagnosticsStopCardOf = (status: DiagnosticsStatus): StopCardView | undefined =>
  DiagnosticsStatus.$is("Stopped")(status)
    ? stopCardOf(DockExplanation.Stopped({ feed: StoppedFeed.Diagnostics({ sampled: status.sampled }), reason: status.reason }))
    : undefined;
