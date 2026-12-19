/**
 * What announces a stop, what a Restart reaches, and what a stop costs in commits.
 *
 * Ported from `@qadi/devtools`'s `useStopNotice.test.tsx`, which pinned the hook that handed each notice its stop
 * and its ledger of announced stops. The island has no hook: `Announcer` reads the model's explanation outside any
 * render and the stop card draws from the model's own store, so owner row 2 reads each rule where it now lives,
 * through `mountDock`. A render that is thrown away cannot announce here because no render announces, and a restart
 * reaches the feed the dock holds now because the card asks the model for it.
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
  openDock,
  settle,
  stopCards,
  stopsAgain,
  timelineCard,
  watchAlert,
} from "../support/fixtures.ts";
import { mountDock } from "../support/mountDock.ts";

const TIMELINE_ALERT = "Timeline stopped. The source failed with an unexpected error and is no longer delivering decisions.";

/** A source that dies on every read and counts the reads. */
const countingDying = () => {
  const counts = { reads: 0 };
  const source: Source = {
    read: Effect.sync(() => {
      counts.reads += 1;
      return { backlog: [decisionRecord({ evaluationId: "a", at: 100 })], live: Stream.die(new Error("boom")) };
    }),
  };
  return { counts, source };
};

/** The number of batches of changes the dock's root received, which is what a reader sees as repaints. */
const batches = (mount: () => Promise<unknown>) => async (): Promise<number> => {
  const seen = { count: 0 };
  const observer = new MutationObserver(() => {
    seen.count += 1;
  });
  observer.observe(document.body, { childList: true, characterData: true, attributes: true, subtree: true });
  await mount();
  await settle();
  observer.disconnect();
  return seen.count;
};

describe("the stop notice hook", () => {
  it("H1 a render that is thrown away announces nothing, so the stop alerts when it is first shown", async () => {
    // No render announces: a stop is announced by the dock root's region as soon as the model holds it, with every
    // screen closed and no card ever drawn, and drawing the card afterwards says nothing more.
    const { source } = stopsAgain();
    const dock = await inAct(() => mountDock({ source }));
    const alerts = watchAlert(dock);
    await settle();
    assert.strictEqual(stopCards(dock).length, 0, "the dock is collapsed: no card has been drawn");
    assert.strictEqual(alertText(dock), TIMELINE_ALERT, "and the stop is announced anyway");

    await openDock(dock);
    await timelineCard(dock);
    assert.deepStrictEqual(alerts.announced(), [TIMELINE_ALERT], "drawing the card announces nothing more");
    alerts.stop();
  });

  it("H2 a notice follows its feed restart while the status stays the same stop", async () => {
    const first = countingDying();
    const second = countingDying();
    const dock = await inAct(() => mountDock({ source: first.source }));
    await settle();
    await openDock(dock);
    await timelineCard(dock);

    await inAct(() => dock.handle.configure({ source: second.source }));
    await settle();
    await timelineCard(dock);
    const firstReads = first.counts.reads;
    const secondReads = second.counts.reads;
    await inAct(() => dock.within.getByRole("button", "Restart timeline").click());
    await inAct(() => vi.waitFor(() => assert.isAbove(second.counts.reads, secondReads)));

    assert.strictEqual(first.counts.reads, firstReads, "the Restart reaches the feed of the source the dock holds now");
  });

  it("H3 the notice is one value across a re-render that changes nothing it holds, and a new value for a new stop", async () => {
    const { state, source } = stopsAgain();
    const dock = await inAct(() => mountDock({ source }));
    await settle();
    const stop = dock.model.explanation.getSnapshot();

    await inAct(() => dock.model.timeline.clear());
    await settle();
    assert.strictEqual(dock.model.explanation.getSnapshot(), stop, "the same stop and nothing else changed give the same value");

    state.slow = true;
    await openDock(dock);
    await inAct(() => dock.within.getByRole("button", "Restart timeline").click());
    await inAct(() => vi.waitFor(() => assert.notStrictEqual(dock.model.explanation.getSnapshot(), stop)));
    await timelineCard(dock);
    assert.deepStrictEqual(dock.model.explanation.getSnapshot(), stop, "a new stop equal in its fields is a new value");
  });

  it("C1 a newly shown stop adds at most one commit over a live source", async () => {
    const live = await batches(() => inAct(() => mountDock({ source: { read: Effect.succeed({ backlog: [decisionRecord({ evaluationId: "a", at: 100 })], live: Stream.never }) } })))();
    const stopped = await batches(() => inAct(() => mountDock({ source: countingDying().source })))();

    assert.isAtLeast(live, 1);
    assert.isAtMost(stopped - live, 1, `batches over a live source: ${String(live)}, with a stop shown: ${String(stopped)}`);
  });
});
