/**
 * The diagnostics status as the two screens that read it say it, each state alone.
 *
 * Ported from `@qadi/devtools`'s `DiagnosticsNotice.test.tsx`: the notice is the one place a poll's status is worded,
 * so each state, the once-per-stop announcement and the restart's focus handling are pinned here through the Services
 * screen. Owner row 12 makes the announcement one sentence in the dock root's alert region with the rest of the words
 * and the reason in a collapsed block of the card, row 13 moves the announcement from the box to that region, and
 * owner row 2 mounts the island in place of the notice component. A stop with no reason, and the card's own tree, are
 * `test/dock/StoppedBox.test.ts` and `StopNotices.characterisation.test.ts`; the card's look is the stylesheet's, read
 * here from `ISLAND_CSS` where the old rows read an inline style.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import { vi } from "vitest";
import { DiagnosticsStatus } from "@qadi/devtools";
import { ISLAND_CSS } from "../../src/styles/Stylesheet.ts";
import { inAct } from "../dock/act.ts";
import { declarationsOf } from "../styles/cssRule.ts";
import {
  alertCount,
  alertText,
  diagnosticsCard,
  goTo,
  makeCollectorDouble,
  openDock,
  settle,
  sourceOf,
  stopCards,
  throwing,
  watchAlert,
} from "../support/fixtures.ts";
import { mountDock } from "../support/mountDock.ts";
import type { MountedDock } from "../support/mountDock.ts";
import type { PortCallCollector } from "@qadi/devtools";

const STARTING =
  "Waiting for the first sample. Diagnostics has started and has not read anything yet. This screen fills in when the first sample arrives.";
const UNSAMPLED_ALERT =
  "Diagnostics stopped. The sampler failed with an unexpected error before it took a reading, and is no longer polling.";
const SAMPLED_BODY =
  "The sampler failed with an unexpected error and is no longer polling. The reading below is the last one it took and is not updating.";
const UNSAMPLED_BODY =
  "The sampler failed with an unexpected error before it took a reading, and is no longer polling. Nothing below was sampled by this dock.";

const neverBuilt = () => ({ layer: Layer.effectDiscard(Effect.never) });

const statusOf = (dock: MountedDock): string => dock.model.diagnostics.getSnapshot().status._tag;

const untilStatus = (dock: MountedDock, tag: string) => inAct(() => vi.waitFor(() => assert.strictEqual(statusOf(dock), tag)));

const reasonOf = (dock: MountedDock): string => {
  const { status } = dock.model.diagnostics.getSnapshot();
  return DiagnosticsStatus.$is("Stopped")(status) ? status.reason : "";
};

/** A poll over a source that reads fine and delivers nothing, opened on the Services screen. */
const services = async (diagnostics: NonNullable<Parameters<typeof mountDock>[0]>["diagnostics"], source = sourceOf([])) => {
  const dock = await inAct(() => mountDock({ source, diagnostics }));
  await openDock(dock);
  await goTo(dock, "Services");
  return dock;
};

const stoppedAfterSample = (): PortCallCollector =>
  makeCollectorDouble((call) => {
    if (call >= 2) throw new Error("the collector blew up");
    return { calls: [], dropped: 0, capacity: 10 };
  }).collector;

const startingNote = (dock: MountedDock) => dock.root.querySelector("[data-testid=qadi-diagnostics-starting]");

describe("the diagnostics notice", () => {
  it("N1 Off shows no note and no card", async () => {
    const dock = await inAct(() => mountDock());
    await openDock(dock);
    await goTo(dock, "Services");

    assert.strictEqual(statusOf(dock), "Off");
    assert.isNull(startingNote(dock));
    assert.strictEqual(stopCards(dock).length, 0);
  });

  it("N2 Live shows no note and no card", async () => {
    const { collector } = makeCollectorDouble();
    const dock = await services({ collector, intervalMillis: 10 });
    await untilStatus(dock, "Live");

    assert.isNull(startingNote(dock));
    assert.strictEqual(stopCards(dock).length, 0);
  });

  it("N3 Starting is a quiet note with no tint and no button", async () => {
    const dock = await services(neverBuilt());

    const note = startingNote(dock);
    assert.strictEqual(note?.textContent, STARTING);
    // A card of the plain kind, not the amber stop card: no stop class, so no tint, and no Restart button.
    assert.isTrue(note?.classList.contains("qd-card"));
    assert.isFalse(note?.classList.contains("qd-stop"));
    assert.isNull(dock.root.querySelector("[data-testid=qadi-stop-restart]"));
    assert.strictEqual(dock.within.queryAllByRole("button", "Restart diagnostics").length, 0);
  });

  it("N4 a stop after a sample is an amber card carrying the reason verbatim", async () => {
    const dock = await services({ collector: stoppedAfterSample(), intervalMillis: 10 });
    const card = await diagnosticsCard(dock);

    assert.strictEqual(card.querySelector(".qd-stop-text")?.textContent, `Diagnostics stopped. ${SAMPLED_BODY}`);
    assert.strictEqual(dock.root.querySelector("[data-testid=qadi-stop-reason]")?.textContent, reasonOf(dock));
    assert.include(reasonOf(dock), "the collector blew up");
    assert.strictEqual(card.classList.contains("qd-stop"), true);
    assert.strictEqual(declarationsOf(ISLAND_CSS, ".qd-stop").get("border"), "1px solid var(--qd-warn)");
    assert.strictEqual(declarationsOf(ISLAND_CSS, ".qd-stop").get("background"), "var(--qd-warn-tint)");
  });

  it("N5 a stop before any sample says it took no reading", async () => {
    const { collector } = throwing();
    const dock = await services({ collector, intervalMillis: 10 });
    const card = await diagnosticsCard(dock);

    assert.include(card.textContent ?? "", "before it took a reading");
    assert.include(card.textContent ?? "", "Nothing below was sampled by this dock.");
    assert.strictEqual(card.querySelector(".qd-stop-text")?.textContent, `Diagnostics stopped. ${UNSAMPLED_BODY}`);
  });

  it("N7 the reason is a bounded, keyboard-reachable, wrapping block that keeps every line", async () => {
    const reason = Array.from({ length: 200 }, (_, line) => `at frame ${String(line)}`).join("\n");
    const collector: PortCallCollector = {
      layer: Layer.empty,
      snapshot: Effect.sync((): never => {
        throw new Error(reason);
      }),
    };
    const dock = await services({ collector, intervalMillis: 10 });
    await diagnosticsCard(dock);

    const block = dock.root.querySelector<HTMLElement>("[data-testid=qadi-stop-reason]");
    assert.strictEqual(block?.getAttribute("role"), "group");
    assert.strictEqual(block?.getAttribute("aria-label"), "Why diagnostics stopped");
    assert.strictEqual(block?.getAttribute("tabindex"), "0");
    const rule = declarationsOf(ISLAND_CSS, ".qd-stop-reason");
    assert.strictEqual(rule.get("max-height"), "96px");
    assert.strictEqual(rule.get("white-space"), "pre-wrap");
    assert.strictEqual(rule.get("overflow-wrap"), "anywhere");
    assert.strictEqual(rule.get("overflow"), "auto");
    assert.strictEqual(block?.textContent, reasonOf(dock));
    assert.include(block?.textContent ?? "", reason);
  });

  it("N8 restart restarts the poll once and puts focus on the screen's tabpanel", async () => {
    const { collector, state } = throwing();
    const dock = await services({ collector, intervalMillis: 10 });
    await diagnosticsCard(dock);
    const calls = state.calls;

    const restart = dock.within.getByRole("button", "Restart diagnostics");
    assert.strictEqual(restart.getAttribute("type"), "button");
    assert.isNull(restart.getAttribute("aria-pressed"));
    assert.isNull(restart.getAttribute("aria-label"));
    await inAct(() => restart.click());
    await inAct(() => vi.waitFor(() => assert.isAbove(state.calls, calls)));
    await settle();

    // The poll throws on every call and stops at the first, so one restart is one more call.
    assert.strictEqual(state.calls, calls + 1);
    assert.strictEqual(dock.root.activeElement, dock.within.getByRole("tabpanel"));
  });

  it("N9 a stop alerts once, again for a new stop, and a dock mounted a second time still alerts", async () => {
    const calls = { slow: false };
    const collector: PortCallCollector = {
      layer: Layer.empty,
      snapshot: Effect.suspend(() => {
        const blow = Effect.sync((): never => {
          throw new Error("the collector blew up");
        });
        return calls.slow ? Effect.delay(blow, "30 millis") : blow;
      }),
    };
    const dock = await inAct(() => mountDock({ source: sourceOf([]), diagnostics: { collector } }, true));
    const alerts = watchAlert(dock);
    await openDock(dock);
    await goTo(dock, "Services");
    await diagnosticsCard(dock);
    assert.deepStrictEqual(alerts.announced(), [UNSAMPLED_ALERT]);

    await goTo(dock, "Roles");
    await goTo(dock, "Services");
    await diagnosticsCard(dock);
    assert.deepStrictEqual(alerts.announced(), [UNSAMPLED_ALERT], "mounted again for the same stop: silent");

    calls.slow = true;
    await inAct(() => dock.within.getByRole("button", "Restart diagnostics").click());
    await diagnosticsCard(dock);
    assert.deepStrictEqual(alerts.announced(), [UNSAMPLED_ALERT, UNSAMPLED_ALERT], "a new stop announces again");
    alerts.stop();
  });

  it("N10 the screen root names the status", async () => {
    const off = await inAct(() => mountDock());
    await openDock(off);
    await goTo(off, "Services");
    assert.strictEqual(off.root.querySelector("[data-testid=qadi-services]")?.getAttribute("data-diagnostics-status"), "Off");

    const starting = await services(neverBuilt());
    assert.strictEqual(starting.root.querySelector("[data-testid=qadi-services]")?.getAttribute("data-diagnostics-status"), "Starting");

    const { collector } = makeCollectorDouble();
    const live = await services({ collector, intervalMillis: 10 });
    await untilStatus(live, "Live");
    assert.strictEqual(live.root.querySelector("[data-testid=qadi-services]")?.getAttribute("data-diagnostics-status"), "Live");

    const { collector: broken } = throwing();
    const stopped = await services({ collector: broken, intervalMillis: 10 });
    await diagnosticsCard(stopped);
    assert.strictEqual(stopped.root.querySelector("[data-testid=qadi-services]")?.getAttribute("data-diagnostics-status"), "Stopped");
  });

  it("N11 the alert holds the lead and the first sentence only, and the reason is outside the alert", async () => {
    const { collector } = throwing();
    const dock = await services({ collector, intervalMillis: 10 });
    await diagnosticsCard(dock);

    const alert = dock.root.querySelector("[role=alert]");
    const block = dock.root.querySelector("[data-testid=qadi-stop-reason]");
    assert.strictEqual(alert?.textContent, UNSAMPLED_ALERT);
    assert.isFalse(alert?.contains(block ?? alert));
    assert.isNull(block?.closest("[role='alert']"));
    assert.strictEqual(block?.closest("details")?.hasAttribute("open"), false);
  });

  it("N12 a second stop on a mounted screen is a card of its own, and its announcement is present again", async () => {
    const state = { slow: false };
    const collector: PortCallCollector = {
      layer: Layer.empty,
      snapshot: Effect.suspend(() => {
        const blow = Effect.sync((): never => {
          throw new Error("the collector blew up");
        });
        return state.slow ? Effect.delay(blow, "30 millis") : blow;
      }),
    };
    const dock = await services({ collector });
    const alerts = watchAlert(dock);
    const first = await diagnosticsCard(dock);
    assert.deepStrictEqual(alerts.announced(), [UNSAMPLED_ALERT]);

    state.slow = true;
    await inAct(() => dock.within.getByRole("button", "Restart diagnostics").click());
    const second = await diagnosticsCard(dock);

    assert.notStrictEqual(second, first);
    assert.isFalse(first.isConnected);
    assert.strictEqual(alertCount(dock), 1);
    assert.deepStrictEqual(alerts.announced(), [UNSAMPLED_ALERT, UNSAMPLED_ALERT]);
    assert.strictEqual(alertText(dock), UNSAMPLED_ALERT);
    alerts.stop();
  });

  it("N13 the polite region stays mounted, and the Starting note is plain text that comes and goes with the poll", async () => {
    const gate = { open: false };
    const { collector } = makeCollectorDouble((call) => {
      if (gate.open) throw new Error("the collector blew up");
      return { calls: [], dropped: 0, capacity: call };
    });
    const dock = await services({ collector, intervalMillis: 10 });
    const region = dock.root.querySelector("[role=status]");
    assert.isNotNull(region);

    await untilStatus(dock, "Live");
    assert.isNull(startingNote(dock));
    assert.strictEqual(dock.root.querySelector("[role=status]"), region);

    gate.open = true;
    await untilStatus(dock, "Stopped");
    assert.strictEqual(dock.root.querySelector("[role=status]"), region);
    assert.strictEqual(alertCount(dock), 1);

    const dockStarting = await services(neverBuilt());
    assert.strictEqual(startingNote(dockStarting)?.textContent, STARTING);
    assert.strictEqual(alertText(dockStarting), "", "the waiting note is not announced");
  });

  it("N14 the screen's tabpanel shows the ring on keyboard focus, from the one :focus-visible rule", async () => {
    const dock = await services(neverBuilt());
    const panel = dock.within.getByRole("tabpanel");

    await inAct(() => panel.focus());

    assert.strictEqual(dock.root.activeElement, panel);
    assert.strictEqual(declarationsOf(ISLAND_CSS, ":focus-visible").get("outline"), "2px solid var(--qd-accent)");
    assert.strictEqual(declarationsOf(ISLAND_CSS, ":focus-visible").get("outline-offset"), "2px");
  });

  it("N15 the Restart button reads the body colour inside an amber border", async () => {
    const { collector } = throwing();
    const dock = await services({ collector, intervalMillis: 10 });
    await diagnosticsCard(dock);

    const restart = dock.root.querySelector("[data-testid=qadi-stop-restart]");
    assert.isTrue(restart?.classList.contains("qd-button"));
    assert.strictEqual(declarationsOf(ISLAND_CSS, ".qd-stop-restart").get("border-color"), "var(--qd-warn)");
    assert.isFalse(declarationsOf(ISLAND_CSS, ".qd-stop-restart").has("color"), "the text colour is the button's own");
  });
});

