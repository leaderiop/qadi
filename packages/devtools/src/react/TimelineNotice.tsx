"use client";
/**
 * The timeline's stop, stated above the screens that show its entries.
 *
 * A dead read leaves those screens looking live with no action by the reviewer, so the
 * stop is said once, with the way out, over the same box the diagnostics notice renders.
 * There is no polite region: `Reading` is the ordinary state and stays quiet.
 *
 * Beside the stop it states what the read has lost, by stage, in `describeDrops`' words, and
 * only when the total is not an exact zero, so a lossless dock shows nothing more (DVDATA-07).
 * Like the stop, it is a line to read, not an announcement.
 *
 * Package-private: it is in no barrel and so not importable (AGENTS.md §9, ADR-QD-099).
 */
import type { FC, ReactNode } from "react";
import * as Match from "effect/Match";
import { describeDrops, DropTotal, dropTotal, type DropLedger } from "../model/DropLedger.ts";
import type { TimelineStatus } from "../model/TimelineFeed.ts";
import { StoppedBox, type StopNoticeProps } from "./StoppedBox.tsx";
import { colors, font } from "./theme.ts";

/**
 * What the dock hands the timeline notice: the stop's props, and the ledger of what the read lost.
 *
 * The ledger is optional, and an absent one says nothing.
 */
export interface TimelineNoticeProps extends StopNoticeProps<TimelineStatus> {
  readonly drops?: DropLedger | undefined;
}

const noticeOf: (self: TimelineStatus) => (notice: TimelineNoticeProps) => ReactNode =
  Match.type<TimelineStatus>().pipe(
    Match.tagsExhaustive({
      Reading: () => () => null,
      Stopped: (status) => (notice: TimelineNoticeProps) => (
        <div data-testid="qadi-timeline-notice-slot" style={{ padding: "12px 12px 0" }}>
          <StoppedBox notice={notice} feed="timeline" stop={status} />
        </div>
      ),
    }),
  );

/** The loss line: nothing for a ledger that lost nothing, and the words for any other. */
const dropsLineOf = (drops: DropLedger | undefined): ReactNode => {
  if (drops === undefined) return null;
  const total = dropTotal(drops);
  if (DropTotal.$is("Exact")(total) && total.count === 0) return null;
  return (
    <div
      data-testid="qadi-timeline-drops"
      style={{ padding: "12px 12px 0", color: colors.error, fontSize: font.sizeSmall }}
    >
      {describeDrops(drops)}
    </div>
  );
};

export const TimelineNotice: FC<TimelineNoticeProps> = (notice) => (
  <>
    {noticeOf(notice.status)(notice)}
    {dropsLineOf(notice.drops)}
  </>
);
