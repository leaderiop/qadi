/**
 * Counts what the dock draws around polls, through `mountDock` and a `MutationObserver` on its root.
 *
 * Ported from `@qadi/devtools`'s `DockFrame.renders.test.tsx`. That file counted React commits through a `Profiler`
 * wrapped around the dock, and the island's root is the island's own `createRoot`, so no host can wrap one: owner
 * row 2 makes the count what a reader can see, the DOM mutations under the root. R1 is the claim: a poll that moves
 * only the reading, the status staying `Live`, changes nothing the page shows. R2 is the control that keeps the
 * counter honest: a poll that stops the feed changes the page, so R1's zero is not a blind count. R3 pins that the
 * hydration block follows the model's store alone.
 */
import { assert, describe, it } from "@effect/vitest";
import { vi } from "vitest";
import { inAct } from "../dock/act.ts";
import { goTo, makeCollectorDouble, openDock, settle } from "../support/fixtures.ts";
import { mountDock } from "../support/mountDock.ts";
import type { MountedDock } from "../support/mountDock.ts";

/** A call log holding one resolved attribute read for `attribute`. */
const logOf = (attribute: string) => ({
  calls: [
    {
      _tag: "AttributeResolver" as const,
      span: "qadi.attribute",
      traceId: "trace-1",
      spanId: "span-1",
      interpreter: undefined,
      at: 1,
      durationMillis: 1,
      subjectId: "alice",
      attribute,
      resolved: true,
    },
  ],
  dropped: 0,
  capacity: 200,
});

/** Counts the mutations under the dock's root, however many nodes each one moves. */
const mutations = (dock: MountedDock) => {
  const seen = { count: 0 };
  const observer = new MutationObserver((records) => {
    seen.count += records.length;
  });
  observer.observe(dock.root, { childList: true, characterData: true, attributes: true, subtree: true });
  return { seen, stop: () => observer.disconnect(), flush: () => observer.takeRecords().length };
};

const untilCalls = (state: { readonly calls: number }, calls: number) =>
  inAct(() => vi.waitFor(() => assert.isAtLeast(state.calls, calls)));

const countsOf = (seeded: number) => ({ dehydrated: 0, seeded, rechecked: 0, mismatched: 0, drops: [] });

describe("the dock's commits around polls", () => {
  it("R1 a poll that moves only the reading, the status staying Live, changes nothing under the dock", async () => {
    const { state, collector } = makeCollectorDouble((call) => logOf(String(call)));
    const dock = await inAct(() => mountDock({ diagnostics: { collector, intervalMillis: 10 } }));
    await untilCalls(state, 2);
    await settle();
    const watch = mutations(dock);
    const from = state.calls;

    await untilCalls(state, from + 3);
    await settle();

    assert.strictEqual(watch.seen.count + watch.flush(), 0, "mutations after the status settled on Live");
    watch.stop();
  });

  it("R2 a poll that stops the feed changes the dock, so the count is not blind", async () => {
    const stop = { now: false };
    const { state, collector } = makeCollectorDouble((call) => {
      if (stop.now) throw new Error("the collector blew up");
      return logOf(String(call));
    });
    const dock = await inAct(() => mountDock({ diagnostics: { collector, intervalMillis: 10 } }));
    await openDock(dock);
    await goTo(dock, "Services");
    await untilCalls(state, 2);
    await settle();
    const watch = mutations(dock);

    stop.now = true;
    await inAct(() => vi.waitFor(() => assert.isAbove(watch.seen.count + watch.flush(), 0)));
    watch.stop();
  });

  it("R3 counts handed to a mounted dock reach the open hydration block, and later counts replace them", async () => {
    const dock = await inAct(() => mountDock({ diagnostics: {} }));
    await settle();
    await openDock(dock);
    await goTo(dock, "Guards");

    await inAct(() => dock.handle.configure({ diagnostics: {}, reading: { hydration: countsOf(7) } }));
    await inAct(() =>
      vi.waitFor(() => assert.include(dock.root.querySelector("[data-testid=qadi-hydration-seeded]")?.textContent ?? "", "7")),
    );

    await inAct(() => dock.handle.configure({ diagnostics: {}, reading: { hydration: countsOf(9) } }));
    await inAct(() =>
      vi.waitFor(() => assert.include(dock.root.querySelector("[data-testid=qadi-hydration-seeded]")?.textContent ?? "", "9")),
    );
  });
});
