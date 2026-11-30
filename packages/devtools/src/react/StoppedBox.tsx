"use client";
/**
 * The one box a feed's stop is shown in.
 *
 * Two feeds stop independently, the diagnostics poll and the timeline read, and one box
 * keeps their style, their alert rule and their Restart button from drifting apart. One
 * row per stopped feed states its test-id prefix, its focus target and its copy (`FEEDS`);
 * the notice hands its stop and the dock's notice props; the box owns everything else.
 *
 * **The alert is fixed at mount.** `StoppedBox` is a wrapper that keys `StoppedBody` on
 * the stop (`stoppedKey`), so a second stop is a new mount and a role is never added to a
 * mounted element. The body decides its alert once, at mount, from the ledger it was
 * handed (`announcesStop`), and records its stop at commit, so a render that is thrown
 * away announces nothing. The stack-trace reason after the alert is never part of it.
 *
 * The ledger and the three functions over it are `model/StopLedger.ts` (ADR-QD-201).
 * Package-private: it is in no barrel and so not importable (AGENTS.md §9, ADR-QD-099).
 */
import type { CSSProperties, MouseEvent, ReactElement } from "react";
import { useLayoutEffect, useState } from "react";
import type { DiagnosticsStatus } from "../model/DiagnosticsFeed.ts";
import { announcesStop, stoppedKey, type StopLedger } from "../model/StopLedger.ts";
import type { TimelineStatus } from "../model/TimelineFeed.ts";
import { button, colors, panel, reasonStyle, withAlpha } from "./theme.ts";

/**
 * The ledger a feed's notice reads, and the call that records a stop in it.
 *
 * Both come from one reducer the dock's frame holds per feed, so the ledger outlives every
 * screen. It records only which stop was announced, never what the reading says
 * (AGENTS.md §13).
 */
export interface AnnouncedStops<S> {
  readonly ledger: StopLedger<S>;
  readonly record: (status: S) => void;
}

/** What the dock hands a feed's stop notice. */
export interface StopNoticeProps<S> {
  /** The feed's status, read once by the dock. */
  readonly status: S;
  /** Starts the feed again; it leaves its stop, so the notice is replaced. */
  readonly onRestart: () => void;
  /** The last stop a box of this feed showed, and the call that records one. */
  readonly announced: AnnouncedStops<S>;
}

/** The two feeds that stop. */
type StoppedFeed = "diagnostics" | "timeline";

/** Each stopped feed's status, as the dock hands it to the feed's notice. */
interface StatusOf {
  readonly diagnostics: DiagnosticsStatus;
  readonly timeline: TimelineStatus;
}

/** A feed's stop: the `Stopped` member of its status. */
type StopOf<K extends StoppedFeed> = Extract<StatusOf[K], { readonly _tag: "Stopped" }>;

/** What the box shows for one feed's stop, read from that feed's own stop where it varies. */
interface StoppedFacts<Stop> {
  /** The test-id prefix for `-notice`, `-stopped`, `-reason` and `-restart`. */
  readonly hooks: string;
  /** Where focus goes once Restart removes the button that had it. */
  readonly focusTarget: string;
  /** The alert's lead, in bold before the body. */
  readonly lead: string;
  /** The alert's body after the lead. */
  readonly body: (stop: Stop) => string;
  /** The accessible name of the block the stack-trace reason is shown in. */
  readonly reasonLabel: string;
  /** The Restart button's text. */
  readonly restartLabel: string;
  /** Rendered as `data-sampled` only when it is not `undefined`. */
  readonly sampled: (stop: Stop) => boolean | undefined;
}

const DIAGNOSTICS_BODY_SAMPLED =
  "The sampler failed with an unexpected error and is no longer polling. The reading below is the last one it took and is not updating.";
const DIAGNOSTICS_BODY_UNSAMPLED =
  "The sampler failed with an unexpected error before it took a reading, and is no longer polling. Nothing below was sampled by this dock.";

/**
 * Per feed, the test-id prefix, where focus returns to, and the stop copy.
 *
 * One row per feed, closed over `StoppedFeed` and typed by that feed's own stop, so a
 * third feed is a missing key here (TS2741). The diagnostics row's `body` and `sampled`
 * read its stop's `sampled`, which the timeline's stop does not have, so they cannot be
 * moved to the timeline row. The timeline row's `body` and `sampled` read no stop, and the
 * prefix, the focus target, the lead and the two labels are plain strings, so moving any
 * of them to the other row compiles: `StopNotices.characterisation.test.tsx` pins each
 * row's copy and `data-sampled`.
 */
const FEEDS: { readonly [K in StoppedFeed]: StoppedFacts<StopOf<K>> } = {
  diagnostics: {
    hooks: "qadi-diagnostics",
    focusTarget: "[data-diagnostics-status]",
    lead: "Diagnostics stopped.",
    body: (stop) => (stop.sampled ? DIAGNOSTICS_BODY_SAMPLED : DIAGNOSTICS_BODY_UNSAMPLED),
    reasonLabel: "Why diagnostics stopped",
    restartLabel: "Restart diagnostics",
    sampled: (stop) => stop.sampled,
  },
  timeline: {
    hooks: "qadi-timeline",
    focusTarget: "[data-testid='qadi-dock-body']",
    lead: "Timeline stopped.",
    body: () =>
      "The source failed with an unexpected error and is no longer delivering decisions. What it delivered before it stopped is kept, and nothing new will arrive.",
    reasonLabel: "Why the timeline stopped",
    restartLabel: "Restart timeline",
    sampled: () => undefined,
  },
};

/** What a feed's notice hands the box. */
export interface StoppedBoxProps<K extends StoppedFeed> {
  /** What the dock hands the feed's notice: the status, its restart and the ledger. */
  readonly notice: StopNoticeProps<StatusOf[K]>;
  /** Which feed stopped; its row of `FEEDS` fixes the prefix, the focus target and the copy. */
  readonly feed: K;
  /** The stop the notice read; its reason follows the alert, and is left out when empty. */
  readonly stop: StopOf<K>;
}

const stoppedStyle: CSSProperties = {
  ...panel,
  padding: "8px 12px",
  border: `1px solid ${colors.error}`,
  background: withAlpha(colors.error, 0.12),
  color: colors.text,
};

const restartStyle: CSSProperties = {
  ...button(false),
  color: colors.text,
  border: `1px solid ${colors.error}`,
  marginTop: 8,
};

export const StoppedBox = <K extends StoppedFeed>(props: StoppedBoxProps<K>): ReactElement => (
  <StoppedBody
    key={stoppedKey(props.notice.announced.ledger, props.notice.status)}
    {...props}
  />
);

const StoppedBody = <K extends StoppedFeed>({
  notice: { status, onRestart, announced },
  feed,
  stop,
}: StoppedBoxProps<K>): ReactElement => {
  const facts = FEEDS[feed];
  const sampled = facts.sampled(stop);
  // Decided at mount: a new stop is a new mount (see `stoppedKey`), so a role is never
  // added to a mounted element.
  const [alert] = useState(() => announcesStop(announced.ledger, status));
  useLayoutEffect(() => {
    announced.record(status);
  }, [announced.record, status]);

  // Puts focus back inside the screen, because the button that had it leaves the DOM.
  const restart = (event: MouseEvent<HTMLButtonElement>) => {
    onRestart();
    const target = event.currentTarget.closest(facts.focusTarget);
    if (target instanceof HTMLElement) target.focus();
  };

  return (
    <section data-testid={`${facts.hooks}-notice`} style={stoppedStyle}>
      <div
        role={alert ? "alert" : undefined}
        data-testid={`${facts.hooks}-stopped`}
        data-announce={alert ? "alert" : "none"}
        data-sampled={sampled === undefined ? undefined : String(sampled)}
      >
        <strong style={{ fontWeight: 600, color: colors.error }}>{facts.lead}</strong> {facts.body(stop)}
      </div>
      {stop.reason === "" ? null : (
        <pre data-testid={`${facts.hooks}-reason`} role="group" aria-label={facts.reasonLabel} tabIndex={0} style={reasonStyle}>
          {stop.reason}
        </pre>
      )}
      <button type="button" data-testid={`${facts.hooks}-restart`} style={restartStyle} onClick={restart}>
        {facts.restartLabel}
      </button>
    </section>
  );
};
