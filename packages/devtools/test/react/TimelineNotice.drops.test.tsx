/**
 * The loss line beside the timeline's stop, as the dock shows it (DVDATA-07).
 *
 * A lossless dock shows nothing new; an exact loss and an unknown gap each read in `describeDrops`'
 * words, on the four timeline tabs and no other, through the real dock.
 */
import { assert, describe, it } from "@effect/vitest";
import { act, render, screen } from "@testing-library/react";
import * as Effect from "effect/Effect";
import * as Stream from "effect/Stream";
import { GapCount } from "@qadi/core";
import { describeDrops, NO_LEDGER, type DropLedger } from "../../src/model/DropLedger.ts";
import { noStops } from "../../src/model/StopLedger.ts";
import { sourceFromRecords, type Source } from "../../src/model/Source.ts";
import { TimelineStatus } from "../../src/model/TimelineFeed.ts";
import { DevtoolsDock } from "../../src/react/DevtoolsDock.tsx";
import { TimelineNotice } from "../../src/react/TimelineNotice.tsx";
import { decisionRecord } from "../helpers.ts";

const settle = async () => {
  await act(async () => {});
  await act(async () => {});
};

const goTo = async (tab: string) => {
  await act(async () => {
    screen.getByRole("button", { name: tab }).click();
  });
};

const line = () => screen.queryByTestId("qadi-timeline-drops");

const exact = (count: number): GapCount => GapCount.Exact({ count });
const handle = { ledger: noStops, record: () => undefined };
const reading = (drops: DropLedger | undefined) => (
  <TimelineNotice status={TimelineStatus.Reading()} onRestart={() => undefined} announced={handle} drops={drops} />
);

const records = [decisionRecord({ evaluationId: "a", at: 100 })];

/** A source whose reconnect gap cannot be sized. */
const gapped: Source = {
  read: Effect.succeed({
    backlog: records,
    live: Stream.never,
    dropped: Effect.succeed({ serverQueue: 3, disconnectGap: GapCount.Unknown() }),
  }),
};

describe("the loss line of the timeline notice", () => {
  it("TD1 a lossless ledger, and no ledger, render nothing", () => {
    const none = render(reading(undefined));
    assert.isNull(line());
    none.unmount();
    render(reading(NO_LEDGER));
    assert.isNull(line());
  });

  it("TD2 an exact loss reads in the words, by stage", () => {
    render(reading({ ...NO_LEDGER, clientRing: exact(6) }));
    assert.strictEqual(line()?.textContent, "6 records lost (client ring 6)");
  });

  it("TD3 an unknown gap reads as at least, never as a zero", () => {
    const ledger: DropLedger = { ...NO_LEDGER, serverQueue: exact(3), disconnectGap: GapCount.Unknown() };
    render(reading(ledger));
    assert.strictEqual(line()?.textContent, describeDrops(ledger));
    assert.include(line()?.textContent ?? "", "at least 3");
    assert.include(line()?.textContent ?? "", "disconnect gap unknown");
  });

  it("TD4 an unknown with nothing known reads as unknown, and a stop still shows its own box", () => {
    const ledger: DropLedger = { ...NO_LEDGER, disconnectGap: GapCount.Unknown() };
    render(
      <TimelineNotice
        status={TimelineStatus.Stopped({ reason: "boom" })}
        onRestart={() => undefined}
        announced={handle}
        drops={ledger}
      />,
    );
    assert.include(line()?.textContent ?? "", "records lost: unknown");
    assert.isNotNull(screen.getByTestId("qadi-timeline-notice"));
  });

  it("TD5 a dock over a source with an unknown gap says so on the four timeline tabs and on no other", async () => {
    render(<DevtoolsDock source={gapped} />);
    await settle();

    for (const tab of ["Log", "Inspector", "Policies", "Simulator"]) {
      await goTo(tab);
      assert.include(line()?.textContent ?? "", "at least 3 records lost", tab);
    }
    for (const tab of ["Roles", "Services", "React"]) {
      await goTo(tab);
      assert.isNull(line(), tab);
    }
  });

  it("TD6 a dock over a source that lost nothing shows no line", async () => {
    render(<DevtoolsDock source={sourceFromRecords(records)} />);
    await settle();

    assert.isNull(line());
  });
});
