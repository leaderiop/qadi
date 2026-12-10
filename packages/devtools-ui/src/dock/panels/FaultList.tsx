/**
 * The port-fault list, one component in every place it appears (ADR-QD-248, BEH-QD-1032, DVEXR-04): inside the Simulator's and the
 * Access tab's `Show port faults` disclosures, and on the Sandbox tab.
 *
 * It and its toggle are drawn only from a run controller's `Armable` arming, which only the development module gives, so a
 * production dock draws neither (INV-QD-501).
 *
 * It paints `faultListView` of the model's one faults store and forwards each press to that store; it holds no fault of its own, so
 * the Simulator, the matrix, who-can and this list can never disagree about which ports are pretended broken (T-126-10). Every
 * word is `dockText.faults`' or `faultsText`'s, which the `dock-panel-words` house rule holds, and every string reaches the DOM as
 * a text node. An armed row takes the warn treatment, and `Slow` stays pressable under a `Live` source, where the run says why it
 * is refused.
 */
import type { ReactElement } from "react";
import type { FaultsSession } from "@qadi/devtools";
import { faultListView, faultsToolbar, setFault } from "../../state/FaultsView.ts";
import { useStore } from "../Store.ts";

const on = (active: boolean): string => (active ? "qd-button qd-button--on" : "qd-button");

/** What the list is drawn from. */
export interface FaultListProps {
  readonly session: FaultsSession;
  /** Whether the run beside the list takes its answers from `Live`, where `Slow` is refused. */
  readonly live: boolean;
  /** The region's id, which the disclosure button names in `aria-controls`. */
  readonly id: string;
}

export function FaultList({ session, live, id }: FaultListProps): ReactElement {
  const view = faultListView(useStore(session), live);
  return (
    <section className="qd-faults" id={id} data-testid="qadi-faults">
      <div className="qd-insp-heading">{view.heading}</div>
      <p className="qd-muted">{view.lead}</p>
      {view.rows.map((row) => (
        <div
          key={row.port}
          className={row.armed ? "qd-fault-row qd-insp-panel qd-insp-panel--error" : "qd-fault-row qd-insp-panel"}
          data-testid="qadi-fault-row"
          data-port={row.port}
          data-armed={row.armed}
        >
          <code className="qd-fault-port">{row.port}</code>
          <span className="qd-fault-segment" role="group" aria-label={row.group}>
            {row.buttons.map((button) => (
              <button
                key={button.text}
                className={on(button.pressed)}
                type="button"
                aria-pressed={button.pressed}
                onClick={() => setFault(session, row.port, button.fault)}
              >
                {button.text}
              </button>
            ))}
          </span>
          {row.duration === undefined ? null : (
            <label className="qd-fault-duration">
              <span className="qd-muted qd-small">{row.duration.label}</span>
              <select
                className="qd-input"
                aria-label={row.duration.name}
                value={String(row.duration.options.findIndex((option) => option.selected))}
                // A position of the list this render drew, which names the fault to arm; this parses nothing.
                onChange={(event) => {
                  const chosen = row.duration?.options[event.target.selectedIndex];
                  if (chosen !== undefined) setFault(session, row.port, chosen.fault);
                }}
              >
                {row.duration.options.map((option, index) => (
                  <option key={option.label} value={String(index)}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
          )}
          <span className={row.armed ? "qd-fault-description qd-ink--error" : "qd-fault-description qd-muted"}>{row.description}</span>
          {row.slowLive === undefined ? null : (
            <p className="qd-fault-live qd-muted" data-testid="qadi-fault-slow-live">
              {row.slowLive}
            </p>
          )}
        </div>
      ))}
    </section>
  );
}

/**
 * The summary of the armed faults (warn while any is armed) and the button that opens or closes the list.
 *
 * The button stays under focus when pressed; the region it controls follows it in the document.
 */
export function FaultsToggle(props: {
  readonly session: FaultsSession;
  readonly open: boolean;
  readonly controls: string;
  readonly onToggle: () => void;
}): ReactElement {
  const { session, open, controls, onToggle } = props;
  const toolbar = faultsToolbar(useStore(session), open);
  return (
    <>
      <span className={toolbar.warn ? "qd-wrap qd-ink--error" : "qd-wrap qd-muted"} data-testid="qadi-faults-summary">
        {toolbar.summary}
      </span>
      <button
        className="qd-button"
        type="button"
        aria-expanded={toolbar.open}
        aria-controls={toolbar.open ? controls : undefined}
        data-testid="qadi-faults-toggle"
        onClick={onToggle}
      >
        {toolbar.toggle}
      </button>
    </>
  );
}
