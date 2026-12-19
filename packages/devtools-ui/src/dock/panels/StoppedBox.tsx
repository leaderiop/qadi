/**
 * The card a stopped feed is shown in: its words, `Restart` and the reason, collapsed (ADR-QD-242, DVISL-05,
 * DVISL-06).
 *
 * The card is **not live**: it carries no `role="alert"` and no `aria-live`, on itself or anything inside it.
 * The dock root holds the one alert region, present and empty from mount, and the announcer sets it to the
 * model's one sentence once per stop (`explanationAlert`), so a stop is announced once and the stack-trace
 * reason is never part of what is read out. The reason sits in a `details` block closed by default, and its
 * `pre` is a tab stop the focus ring reaches (`tabindex="0"`).
 *
 * `Restart` starts the feed again and puts focus back inside the panel, because the button that had it leaves
 * the DOM: programmatic focus with the ring (`focusWithRing`). Every string reaches the DOM as a text node.
 */
import type { ReactElement } from "react";
import type { StopCardView } from "../../state/StopCard.ts";
import { focusWithRing } from "../../Focus.ts";

/** What the card is drawn from. */
export interface StoppedBoxProps {
  readonly view: StopCardView;
  /** Starts the stopped feed again; it leaves its stop, so the card is replaced. */
  readonly onRestart: () => void;
}

/** The stop card of one feed. */
export function StoppedBox({ view, onRestart }: StoppedBoxProps): ReactElement {
  return (
    <section className="qd-stop" data-testid="qadi-stop-card">
      <p className="qd-stop-text">
        <strong className="qd-stop-lead">{view.title}</strong> {view.body}
      </p>
      <button
        className="qd-button qd-stop-restart"
        type="button"
        data-testid="qadi-stop-restart"
        onClick={(event) => {
          const panel = event.currentTarget.closest<HTMLElement>('[data-focus="panel"]');
          onRestart();
          if (panel !== null) focusWithRing(panel);
        }}
      >
        {view.restart}
      </button>
      {view.reason !== "" && (
        <details className="qd-stop-why">
          <summary className="qd-stop-summary">{view.reasonLabel}</summary>
          <pre className="qd-stop-reason qd-wrap" data-testid="qadi-stop-reason" role="group" aria-label={view.reasonLabel} tabIndex={0}>
            {view.reason}
          </pre>
        </details>
      )}
    </section>
  );
}
