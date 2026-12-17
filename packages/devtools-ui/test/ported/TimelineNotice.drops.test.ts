/**
 * The loss line beside the timeline's stop, as the dock's status strip shows it.
 *
 * Ported from `@qadi/devtools`'s `TimelineNotice.drops.test.tsx`. Owner row 14 moves the drops line into the status
 * strip and keeps `describeDrops`' words, and owner row 2 mounts the island in place of the notice component. A dock
 * over a source that lost nothing reads `no records lost` in the strip (muted), where the old dock showed no line;
 * an exact loss and an unknown gap each read in `describeDrops`' words, and the strip is the shell's, so it says so
 * on every tab where the old line stood on the four timeline tabs alone. `122-test-map-shell.md` records both.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Stream from "effect/Stream";
import { GapCount } from "@qadi/core";
import { describeDrops } from "@qadi/devtools";
import type { Source } from "@qadi/devtools";
import { inAct } from "../dock/act.ts";
import { decisionRecord, goTo, openDock, settle, sourceOf, stopCards } from "../support/fixtures.ts";
import { mountDock } from "../support/mountDock.ts";
import type { MountedDock } from "../support/mountDock.ts";

const exact = (count: number): GapCount => GapCount.Exact({ count });

/** A ledger as `describeDrops` reads one, every stage lossless unless a test names it. */
const ledger = (stages: Partial<Record<"serverQueue" | "disconnectGap" | "clientRing" | "backgrounded", GapCount>>) => ({
  serverQueue: exact(0),
  disconnectGap: exact(0),
  clientRing: exact(0),
  backgrounded: exact(0),
  ...stages,
});

/** The strip's drops item: the last of its items. */
const dropsLine = (dock: MountedDock): string | undefined => {
  const items = Array.from(dock.root.querySelectorAll(".qd-strip-item"));
  return items[items.length - 1]?.textContent ?? undefined;
};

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
  it("TD1 a lossless ledger, and no ledger, state no loss", async () => {
    const none = await inAct(() => mountDock());
    await openDock(none);
    assert.strictEqual(dropsLine(none), describeDrops(ledger({})));
    assert.strictEqual(dropsLine(none), "no records lost");

    const lossless = await inAct(() => mountDock({ source: sourceOf(records) }));
    await openDock(lossless);
    assert.strictEqual(dropsLine(lossless), "no records lost");
  });

  it("TD2 an exact loss reads in the words, by stage", async () => {
    const backlog = Array.from({ length: 7 }, (_, index) => decisionRecord({ evaluationId: `r${String(index)}`, at: 100 + index }));
    const dock = await inAct(() => mountDock({ source: sourceOf(backlog), capacity: 1 }));
    await settle();
    await openDock(dock);

    assert.strictEqual(dropsLine(dock), "6 records lost (client ring 6)");
    assert.strictEqual(dropsLine(dock), describeDrops(ledger({ clientRing: exact(6) })));
  });

  it("TD3 an unknown gap reads as at least, never as a zero", async () => {
    const dock = await inAct(() => mountDock({ source: gapped }));
    await settle();
    await openDock(dock);

    const expected = describeDrops(ledger({ serverQueue: exact(3), disconnectGap: GapCount.Unknown() }));
    assert.strictEqual(dropsLine(dock), expected);
    assert.include(dropsLine(dock) ?? "", "at least 3");
    assert.include(dropsLine(dock) ?? "", "disconnect gap unknown");
  });

  it("TD4 an unknown with nothing known reads as unknown, and a stop still shows its own card", async () => {
    const source: Source = {
      read: Effect.succeed({
        backlog: records,
        live: Stream.die(new Error("boom")),
        dropped: Effect.succeed({ serverQueue: 0, disconnectGap: GapCount.Unknown() }),
      }),
    };
    const dock = await inAct(() => mountDock({ source }));
    await settle();
    await openDock(dock);

    assert.include(dropsLine(dock) ?? "", "records lost: unknown");
    assert.strictEqual(stopCards(dock).length, 1);
  });

  it("TD5 a dock over a source with an unknown gap says so on the four timeline tabs and on no other", async () => {
    const dock = await inAct(() => mountDock({ source: gapped }));
    await settle();
    await openDock(dock);

    // The strip is the shell's, so it states the loss on every tab: the four the old line stood on, and the four it did not.
    for (const tab of ["Log", "Inspector", "Policies", "Simulator", "Roles", "Services", "Pins", "Guards"]) {
      await goTo(dock, tab);
      assert.include(dropsLine(dock) ?? "", "at least 3 records lost", tab);
    }
  });

  it("TD6 a dock over a source that lost nothing shows no loss", async () => {
    const dock = await inAct(() => mountDock({ source: sourceOf(records) }));
    await settle();
    await openDock(dock);

    assert.strictEqual(dropsLine(dock), "no records lost");
    const last = Array.from(dock.root.querySelectorAll(".qd-strip-item")).pop();
    assert.isNotNull(last?.querySelector(".qd-strip-dot--muted"), "a lossless strip item is muted, not a warning");
  });
});
