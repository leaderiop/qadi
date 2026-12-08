/**
 * The Inspector's Trace sub-view (ADR-QD-246, DVEXP-03, DVEXP-04).
 *
 * It paints `traceLayout`'s value of the record's trace: a summary line, the clock note and a table whose
 * every cell is `traceText`'s, with each bar placed by percentages `state/TraceLayout.ts` computed and written
 * through the CSSOM. A record whose calls are not retained, or an orphan, is one sentence and nothing else:
 * never an empty table, which would read as "no calls". Nothing here computes an offset, a duration or a
 * percentage. Every string reaches the DOM as a text node.
 */
import { useMemo } from "react";
import type { ReactElement } from "react";
import { dockText } from "@qadi/devtools";
import type { DockModel, TimelineEntry } from "@qadi/devtools";
import {
  SEQUENCE_SCROLLER_LABEL,
  TRACE_MODES,
  TRACE_MODE_GROUP_LABEL,
  TRACE_MODE_LABELS,
  traceFor,
  traceLayout,
  traceModeFor,
} from "../../state/TraceLayout.ts";
import type { Arrow, Bar, BarKind, Lanes, SequenceItem, TraceRowView } from "../../state/TraceLayout.ts";
import { useStore } from "../Store.ts";

/** What the Trace view is drawn from. */
export interface TracePanelProps {
  readonly model: DockModel;
  readonly entry: TimelineEntry;
}

/** The column headers, in `traceText`'s row order. */
const HEADERS = dockText.trace.columns;

const BAR_CLASS: Readonly<Record<BarKind, string>> = {
  evaluate: "qd-trace-bar qd-trace-bar--evaluate",
  answered: "qd-trace-bar qd-trace-bar--answered",
  failed: "qd-trace-bar qd-trace-bar--failed",
  interrupted: "qd-trace-bar qd-trace-bar--interrupted",
  inFlight: "qd-trace-bar qd-trace-bar--in-flight",
};

/** Writes a bar's place through the CSSOM, so the page's `style-src` never sees an inline style. */
const placeBar =
  (bar: Bar) =>
  (node: HTMLElement | null): void => {
    node?.style.setProperty("--qd-bar-start", bar.start);
    node?.style.setProperty("--qd-bar-width", bar.width);
  };

/** Writes an arrow's span through the CSSOM. */
const placeArrow =
  (arrow: Arrow) =>
  (node: HTMLElement | null): void => {
    node?.style.setProperty("--qd-from", String(arrow.from));
    node?.style.setProperty("--qd-to", String(arrow.to));
  };

function WaterfallRow({ view }: { readonly view: TraceRowView }): ReactElement {
  const { row, bar, kind } = view;
  return (
    <tr data-testid="qadi-trace-row">
      <td className="qd-wrap">{row.step}</td>
      <td>{row.starts}</td>
      <td>{row.takes}</td>
      <td className={kind === "failed" || kind === "interrupted" ? "qd-ink--error" : undefined}>{row.outcome}</td>
      <td className="qd-trace-track" aria-hidden="true">
        <span className={BAR_CLASS[kind]} ref={placeBar(bar)} />
      </td>
    </tr>
  );
}

function Waterfall({ rows }: { readonly rows: ReadonlyArray<TraceRowView> }): ReactElement {
  return (
    <table className="qd-table qd-trace-table" data-testid="qadi-trace-table">
      <thead>
        <tr>
          {HEADERS.map((header) => (
            <th key={header}>{header}</th>
          ))}
          <th className="qd-trace-track" aria-hidden="true" />
        </tr>
      </thead>
      <tbody>
        {rows.map((view, at) => (
          <WaterfallRow key={at} view={view} />
        ))}
      </tbody>
    </table>
  );
}

/**
 * The sequence: a lane header, then one list item per message. The item's text is the whole sentence, so the list
 * reads without the drawing; the arrow under it is decoration, its head drawn by the stylesheet.
 */
function Sequence({ lanes, items }: { readonly lanes: Lanes; readonly items: ReadonlyArray<SequenceItem> }): ReactElement {
  return (
    <div
      className="qd-trace-sequence"
      role="region"
      aria-label={SEQUENCE_SCROLLER_LABEL}
      tabIndex={0}
      data-testid="qadi-trace-sequence"
      ref={(node) => node?.style.setProperty("--qd-lanes", lanes.columns)}
    >
      <div className="qd-trace-lanes" aria-hidden="true">
        {lanes.names.map((name) => (
          <span key={name}>{name}</span>
        ))}
      </div>
      <ol className="qd-trace-messages">
        {items.map((item, at) => (
          <li key={at} className="qd-trace-message">
            <span className="qd-trace-text">{item.text}</span>
            <span className={`qd-trace-arrow qd-trace-arrow--${item.arrow.kind}`} aria-hidden="true" ref={placeArrow(item.arrow)} />
          </li>
        ))}
      </ol>
    </div>
  );
}

/** The trace of `entry`, or the sentence that says it has none. */
export function TracePanel({ model, entry }: TracePanelProps): ReactElement {
  const log = useStore(model.diagnostics).reading.portCalls;
  const layout = useMemo(() => traceLayout(traceFor(entry, log)), [entry, log]);
  const modes = traceModeFor(model);
  const mode = useStore(modes);
  if (layout._tag === "Sentence") {
    return (
      <section className="qd-insp-panel" data-testid="qadi-trace-sentence">
        <p className="qd-muted qd-insp-lead">{layout.text}</p>
      </section>
    );
  }
  return (
    <div className="qd-trace" data-testid="qadi-trace">
      <div className="qd-segment" role="group" aria-label={TRACE_MODE_GROUP_LABEL}>
        {TRACE_MODES.map((option) => (
          <button
            key={option}
            className={option === mode ? "qd-button qd-button--on" : "qd-button"}
            type="button"
            aria-pressed={option === mode}
            onClick={() => modes.set(option)}
          >
            {TRACE_MODE_LABELS[option]}
          </button>
        ))}
      </div>
      <p className="qd-trace-summary qd-strong" data-testid="qadi-trace-summary">
        {layout.summary}
      </p>
      <p className="qd-muted qd-insp-lead" data-testid="qadi-trace-clock">
        {layout.clockNote}
      </p>
      {mode === "waterfall" ? <Waterfall rows={layout.rows} /> : <Sequence lanes={layout.lanes} items={layout.items} />}
    </div>
  );
}
