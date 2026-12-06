/**
 * Pins the dock's two stop notices: each feed's stop is announced once, on its own history.
 *
 * Ported from `@qadi/devtools`'s `DockFrame.stops.characterisation.test.tsx`, which was held byte for byte: owner
 * row 2 is the dated exception for the mount and query lines, and rows 12 and 13 move the announcement from each
 * stop box's own alert to the dock root's one region, which holds the model's one sentence once per stop. A row
 * reads only what the page shows (the region, the cards, the reads and calls a Restart makes) through `mountDock`,
 * so it holds however the island keeps the two feeds' histories.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Stream from "effect/Stream";
import { vi } from "vitest";
import type { Source } from "@qadi/devtools";
import { inAct } from "../dock/act.ts";
import {
  alertText,
  decisionRecord,
  goTo,
  openDock,
  settle,
  stopCards,
  throwing,
  watchAlert,
} from "../support/fixtures.ts";
import { mountDock } from "../support/mountDock.ts";
import type { MountedDock } from "../support/mountDock.ts";

const TIMELINE_ALERT = "Timeline stopped. The source failed with an unexpected error and is no longer delivering decisions.";

/** A source whose read succeeds, then dies, and counts its reads. */
const dyingSource = () => {
  const counts = { reads: 0 };
  const source: Source = {
    read: Effect.sync(() => {
      counts.reads += 1;
      return {
        backlog: [decisionRecord({ evaluationId: "a", at: 100 })],
        live: Stream.die(new Error("boom")),
      };
    }),
  };
  return { counts, source };
};

const cardLed = async (dock: MountedDock, lead: string): Promise<HTMLElement> => {
  await inAct(() => vi.waitFor(() => assert.include(stopCards(dock)[0]?.textContent ?? "", lead)));
  const [card] = stopCards(dock);
  if (card === undefined) throw new Error("no stop card");
  return card;
};

const timelineBox = (dock: MountedDock) => cardLed(dock, "Timeline stopped.");
const diagnosticsBox = (dock: MountedDock) => cardLed(dock, "Diagnostics stopped.");

describe("the dock's two stop notices", () => {
  it("DS1 a diagnostics stop and a timeline stop are each announced once, across tab switches between their screens", async () => {
    const { source } = dyingSource();
    const { collector } = throwing();
    const dock = await inAct(() => mountDock({ source, diagnostics: { collector } }));
    const alerts = watchAlert(dock);
    await settle();
    await openDock(dock);

    await timelineBox(dock);
    await goTo(dock, "Services");
    await diagnosticsBox(dock);
    await goTo(dock, "Log");
    await timelineBox(dock);
    await goTo(dock, "Services");
    await diagnosticsBox(dock);

    // The one region holds the model's one sentence, which names the timeline stop; the diagnostics stop is not a second one.
    assert.deepStrictEqual(alerts.announced(), [TIMELINE_ALERT]);
    assert.strictEqual(alertText(dock), TIMELINE_ALERT);
    alerts.stop();
  });

  it("DS2 a second stop of one feed is a card of its own, and the other stop is not announced again", async () => {
    const { source } = dyingSource();
    const { collector, state } = throwing();
    const dock = await inAct(() => mountDock({ source, diagnostics: { collector } }));
    const alerts = watchAlert(dock);
    await settle();
    await openDock(dock);
    await timelineBox(dock);
    await goTo(dock, "Services");
    await diagnosticsBox(dock);
    await goTo(dock, "Log");
    await timelineBox(dock);
    await goTo(dock, "Services");
    await diagnosticsBox(dock);
    const announced = alerts.announced().length;

    const before = state.calls;
    await inAct(() => dock.within.getByRole("button", "Restart diagnostics").click());
    await inAct(() => vi.waitFor(() => assert.isAbove(state.calls, before)));
    await diagnosticsBox(dock);
    assert.isAtLeast(stopCards(dock).length, 1);

    await goTo(dock, "Log");
    await timelineBox(dock);
    assert.strictEqual(alerts.announced().length, announced, "the timeline stop is not announced again");
    alerts.stop();
  });

  it("DS3 after a dock is mounted again, Restart on each notice restarts the rebuilt feed of its own kind", async () => {
    const { counts, source } = dyingSource();
    const { collector, state } = throwing();
    const dock = await inAct(() => mountDock({ source, diagnostics: { collector } }, true));
    await settle();
    await openDock(dock);
    await timelineBox(dock);
    await goTo(dock, "Services");
    await diagnosticsBox(dock);
    await goTo(dock, "Log");

    const reads = counts.reads;
    const calls = state.calls;
    await timelineBox(dock);
    await inAct(() => dock.within.getByRole("button", "Restart timeline").click());
    await inAct(() => vi.waitFor(() => assert.isAbove(counts.reads, reads)));
    await settle();
    assert.strictEqual(state.calls, calls, "the timeline Restart calls no collector");

    const readsAfter = counts.reads;
    await goTo(dock, "Services");
    await diagnosticsBox(dock);
    await inAct(() => dock.within.getByRole("button", "Restart diagnostics").click());
    await inAct(() => vi.waitFor(() => assert.isAbove(state.calls, calls)));
    await settle();
    assert.strictEqual(counts.reads, readsAfter, "the diagnostics Restart reads no source");
  });
});
