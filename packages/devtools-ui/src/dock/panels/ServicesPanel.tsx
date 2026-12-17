/**
 * The Services tab: one card per port, each saying which implementation is behind it, whether anything ever
 * reached it, and what it means if it is defaulted (ADR-QD-242, DVISL-05, DVISL-06).
 *
 * The first two look like one question and are opposite problems: a store that is wired but never consulted and
 * one that is not wired at all both render as an empty screen otherwise. **The word "unwired" appears nowhere for
 * a required port.** Seven of the nine are in `EvaluationServices`, so a program that has not provided them does
 * not run; what a card can truthfully say is *defaulted to a fail-closed implementation*.
 *
 * The cards are the model's `services` store, rendered without a decision of their own (ADR-QD-168): every word,
 * count and tone, `not a port` for a service that is not one included, arrives in the row. The diagnostics poll's
 * status is stated here too: `Starting` as a quiet note, and a stop as the stop card, which is not live. The
 * stop's one sentence is the dock root's alert region's, so a stop is announced once and the stack-trace reason
 * is never part of it.
 *
 * Every string reaches the DOM as a text node.
 */
import * as Match from "effect/Match";
import type { ReactElement, ReactNode } from "react";
import { CallsView, dockText } from "@qadi/devtools";
import type { DockModel, PortCardRow, ServicesView } from "@qadi/devtools";
import { useStore } from "../Store.ts";
import { DiagnosticsNotice } from "./DiagnosticsNotice.tsx";

/** What the services tab is drawn from. */
export interface ServicesPanelProps {
  readonly model: DockModel;
}

/**
 * What a port was actually asked, most recent first.
 *
 * The absent case is stated rather than left blank: a card with no list looks exactly like a port nothing asked, and
 * the two are the difference between a finding and a missing tracer.
 */
const callsOf: (self: CallsView) => ReactNode = Match.type<CallsView>().pipe(
  Match.tagsExhaustive({
    Hidden: () => null,
    Uncollected: () => (
      <div className="qd-muted qd-wrap" data-testid="qadi-calls-uncollected">
        {dockText.panels.services.uncollected.lead} <code>{dockText.panels.services.uncollected.portCalls}</code> {dockText.panels.services.uncollected.from}{" "}
        <code>{dockText.panels.services.uncollected.collect}</code> {dockText.panels.services.uncollected.tail}
      </div>
    ),
    Listed: ({ calls, earlier }) => (
      <div data-testid="qadi-port-calls">
        {calls.map((call) => (
          <div key={call.key} className="qd-port-call" data-testid="qadi-port-call">
            <span className="qd-wrap">{call.text}</span>
            {call.interpreter === undefined ? null : (
              <span className="qd-muted" data-testid="qadi-port-call-interpreter">
                {call.interpreter}
              </span>
            )}
            <span className="qd-muted" data-testid="qadi-port-call-duration">
              {call.duration}
            </span>
          </div>
        ))}
        {earlier === undefined ? null : (
          <div className="qd-muted qd-wrap" data-testid="qadi-port-calls-more">
            {earlier}
          </div>
        )}
      </div>
    ),
  }),
);

function PortCard({ row }: { readonly row: PortCardRow }): ReactElement {
  return (
    <section className="qd-card" data-testid="qadi-port" data-port={row.port} data-defaulted={row.defaulted}>
      <div className="qd-card-head">
        <strong>{row.port}</strong>
        <span data-testid="qadi-port-state">{row.state}</span>
        <span className="qd-muted" data-testid="qadi-port-activity">
          {row.activity}
        </span>
      </div>
      {/* Said for every card, but in its own voice: a defaulted port is paying this cost now, and a wired one is only exposed to it. */}
      <div className={row.tone === "Warning" ? "qd-muted qd-wrap qd-ink--error" : "qd-muted qd-wrap"} data-testid="qadi-port-consequence">
        {row.consequence}
      </div>
      {callsOf(row.calls)}
    </section>
  );
}

/**
 * The cache card, which must not be confused with the record log.
 *
 * `clear` on a `DecisionCache` discards completed decisions so the next question is recomputed; a decision log's
 * `clear` discards the *log of what was decided*. Conflating them would let a reader empty their audit view while
 * meaning to invalidate a cache. **No TTL is offered**, because there is none: the bound is `capacity`, and entries
 * are evicted by insertion order rather than by age.
 */
function CacheCard({ size }: { readonly size: string }): ReactElement {
  return (
    <section className="qd-card" data-testid="qadi-cache-card">
      <div className="qd-card-head">
        <strong>{dockText.panels.services.cacheName}</strong>
        <span data-testid="qadi-cache-size">{size}</span>
      </div>
      <div className="qd-muted qd-wrap">
        {dockText.panels.services.cacheNote}
      </div>
    </section>
  );
}

/**
 * One state of the services view, built once at module scope (AGENTS.md §5a). The first two are not error screens of
 * the panel's own: the metrics below need no wiring at all, so the screen is still useful without it.
 */
const screenOf: (self: ServicesView) => ReactNode = Match.type<ServicesView>().pipe(
  Match.tagsExhaustive({
    Withheld: () => null,
    NotHanded: () => (
      <p className="qd-muted qd-wrap" data-testid="qadi-wiring-absent">
        {dockText.panels.services.notHanded.lead} <code>{dockText.panels.services.notHanded.layer}</code>{dockText.panels.services.notHanded.or}{" "}
        <code>{dockText.panels.services.notHanded.wiring}</code> {dockText.panels.services.notHanded.tail}
      </p>
    ),
    Failed: ({ reason }) => (
      <p className="qd-muted qd-ink--error qd-wrap" data-testid="qadi-wiring-failed">
        {dockText.panels.services.failed(reason)}
      </p>
    ),
    Read: ({ rows, cache }) => (
      <section className="qd-cards" role="region" aria-label={dockText.panels.services.region}>
        <h2 className="qd-heading">{dockText.panels.services.heading}</h2>
        {rows.map((row) => (
          <PortCard key={row.port} row={row} />
        ))}
        <CacheCard size={cache} />
      </section>
    ),
  }),
);

/** The cards of the shown reading, the diagnostics notice above them, and the note on what the counts are. */
export function ServicesPanel({ model }: ServicesPanelProps): ReactElement {
  const view = useStore(model.services);
  const { status } = useStore(model.diagnostics);
  return (
    <div className="qd-services" data-testid="qadi-services" data-diagnostics-status={status._tag}>
      <DiagnosticsNotice model={model} />
      {screenOf(view)}

      <p className="qd-muted qd-wrap" data-testid="qadi-activity-scope">
        {/* Still true, and now only half the story, so it says which half. The counts come from metrics and are process-wide; the
            calls beneath each card come from spans and are the recent ones this reader collected. */}
        {dockText.panels.services.scope}
      </p>
    </div>
  );
}
