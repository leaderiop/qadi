/**
 * The timeline's stop, as the dock shows it.
 *
 * Ported from `@qadi/devtools`'s `TimelineNotice.test.tsx`. Owner row 2 mounts the island in place of the old React dock
 * and the notice component, row 4 reads tabs by role `tab`, row 5 names the guards tab `Guards`, row 12 makes the
 * alert one sentence in the dock root's one region with the rest of the words and the reason in the card, and row 13
 * moves the alert from the box to that region: a stop is announced when it happens, whichever screen is open, and a
 * card drawn after it says nothing. TN2's placement holds the old dock's four timeline screens (the owner approved the
 * card above Inspector, Policies and Simulator, 2026-12-06); TN11's focus rule and TN14 and TN15's ledger rules are
 * listed in `122-test-map-shell.md` against the island test that holds them.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Deferred from "effect/Deferred";
import * as Effect from "effect/Effect";
import * as Stream from "effect/Stream";
import type { Source } from "@qadi/devtools";
import { ISLAND_CSS } from "../../src/styles/Stylesheet.ts";
import { inAct } from "../dock/act.ts";
import { declarationsOf } from "../styles/cssRule.ts";
import {
  alertCount,
  alertText,
  decisionRecord,
  dyingSource,
  goTo,
  openDock,
  settle,
  sourceOf,
  stopCards,
  stopsAgain,
  timelineCard,
  watchAlert,
} from "../support/fixtures.ts";
import { mountDock } from "../support/mountDock.ts";

const TIMELINE_ALERT = "Timeline stopped. The source failed with an unexpected error and is no longer delivering decisions.";
const STOPPED_BODY =
  "The source failed with an unexpected error and is no longer delivering decisions. What it delivered before it stopped is kept, and nothing new will arrive.";

const TABS = ["Log", "Inspector", "Policies", "Roles", "Services", "Simulator", "Pins", "Guards"] as const;

/** Dies on its first read; every later read delivers its backlog and stays open. */
const flaky = (): Source => {
  let reads = 0;
  return {
    read: Effect.sync(() => {
      reads += 1;
      return reads === 1
        ? { backlog: [decisionRecord({ evaluationId: "a", at: 100 })], live: Stream.die(new Error("boom")) }
        : { backlog: [decisionRecord({ evaluationId: "a", at: 100 })], live: Stream.never };
    }),
  };
};

describe("the timeline notice", () => {
  it("TN1 a living source shows no card on any tab", async () => {
    const dock = await inAct(() => mountDock({ source: sourceOf([decisionRecord({ evaluationId: "a", at: 100 })]) }));
    await settle();
    await openDock(dock);

    for (const tab of TABS) {
      await goTo(dock, tab);
      assert.strictEqual(stopCards(dock).length, 0, tab);
    }
    assert.strictEqual(alertText(dock), "");
  });

  it("TN2 a stop shows the card above the four timeline screens and nowhere else", async () => {
    const dock = await inAct(() => mountDock({ source: dyingSource() }));
    await settle();
    await openDock(dock);
    await timelineCard(dock);

    for (const tab of ["Log", "Inspector", "Policies", "Simulator"] as const) {
      await goTo(dock, tab);
      assert.strictEqual(stopCards(dock).length, 1, tab);
      assert.strictEqual(alertCount(dock), 1, `${tab} keeps the root's one alert`);
      assert.isNull(dock.root.querySelector("[data-testid=qadi-stop-card] [role=alert]"), tab);
    }
    // Above the screen: the first thing in the tabpanel on the three screens the shell draws it for.
    for (const tab of ["Inspector", "Policies", "Simulator"] as const) {
      await goTo(dock, tab);
      assert.strictEqual(dock.within.getByRole("tabpanel").firstElementChild, stopCards(dock)[0], tab);
    }
    for (const tab of ["Roles", "Services", "Pins", "Guards"] as const) {
      await goTo(dock, tab);
      assert.strictEqual(stopCards(dock).length, 0, tab);
      assert.strictEqual(alertCount(dock), 1, `${tab} keeps the root's one alert`);
    }
    assert.strictEqual(alertText(dock), TIMELINE_ALERT);
  });

  it("TN2 the card above a screen restarts the timeline, and is silent", async () => {
    const dock = await inAct(() => mountDock({ source: flaky() }));
    const alerts = watchAlert(dock);
    await settle();
    await openDock(dock);
    await timelineCard(dock);
    await goTo(dock, "Simulator");
    assert.deepStrictEqual(alerts.announced(), [TIMELINE_ALERT]);

    await inAct(() => dock.within.getByRole("button", "Restart timeline").click());
    await settle();

    assert.strictEqual(stopCards(dock).length, 0);
    assert.deepStrictEqual(alerts.announced(), [TIMELINE_ALERT]);
    alerts.stop();
  });

  it("TN3 the notice says what stopped, why, and how to start it again", async () => {
    const dock = await inAct(() => mountDock({ source: dyingSource() }));
    await settle();
    await openDock(dock);
    const card = await timelineCard(dock);

    const alert = dock.root.querySelector("[role=alert]");
    assert.strictEqual(alert?.textContent, TIMELINE_ALERT);
    assert.strictEqual(card.querySelector(".qd-stop-text")?.textContent, `Timeline stopped. ${STOPPED_BODY}`);
    const reason = dock.within.getByRole("group", "Why the timeline stopped");
    assert.include(reason.textContent ?? "", "boom");
    assert.isFalse(alert?.contains(reason));
    assert.isNotNull(dock.within.getByRole("button", "Restart timeline"));
  });

  it("TN4 a stop alerts once, and a move between tabs keeps the same announcement", async () => {
    const dock = await inAct(() => mountDock({ source: dyingSource() }));
    const alerts = watchAlert(dock);
    await settle();
    await openDock(dock);
    await timelineCard(dock);
    assert.strictEqual(alertText(dock), TIMELINE_ALERT);

    await goTo(dock, "Inspector");
    assert.strictEqual(alertText(dock), TIMELINE_ALERT);

    await goTo(dock, "Roles");
    await goTo(dock, "Log");
    await timelineCard(dock);
    assert.strictEqual(alertCount(dock), 1);
    assert.deepStrictEqual(alerts.announced(), [TIMELINE_ALERT]);
    alerts.stop();
  });

  it("TN5 restart reads again, removes the notice and puts focus on the tabpanel", async () => {
    const dock = await inAct(() => mountDock({ source: flaky() }));
    await settle();
    await openDock(dock);
    await timelineCard(dock);

    await inAct(() => dock.within.getByRole("button", "Restart timeline").click());
    await settle();

    assert.strictEqual(stopCards(dock).length, 0);
    assert.strictEqual(dock.root.activeElement, dock.within.getByRole("tabpanel"));
  });

  it("TN6 a second stop after a restart alerts again", async () => {
    const { source, state } = stopsAgain();
    const dock = await inAct(() => mountDock({ source }));
    const alerts = watchAlert(dock);
    await settle();
    await openDock(dock);
    await timelineCard(dock);
    assert.strictEqual(alertText(dock), TIMELINE_ALERT);

    state.slow = true;
    await inAct(() => dock.within.getByRole("button", "Restart timeline").click());
    await timelineCard(dock);

    assert.strictEqual(alertText(dock), TIMELINE_ALERT);
    assert.strictEqual(alerts.announced().length, 2);
    alerts.stop();
  });

  it("TN7 a stop on a dock mounted a second time still alerts", async () => {
    const dock = await inAct(() => mountDock({ source: dyingSource() }, true));
    await settle();
    await openDock(dock);

    await timelineCard(dock);
    assert.strictEqual(alertText(dock), TIMELINE_ALERT);
  });

  it("TN8 a stop first seen on services is announced when it happens, and the card is there and silent on the Log", async () => {
    const gate = Effect.runSync(Deferred.make<void>());
    const late: Source = {
      read: Deferred.await(gate).pipe(Effect.map(() => ({ backlog: [], live: Stream.die(new Error("boom")) }))),
    };
    const dock = await inAct(() => mountDock({ source: late }));
    const alerts = watchAlert(dock);
    await openDock(dock);
    await goTo(dock, "Services");

    await inAct(async () => {
      Effect.runSync(Deferred.succeed(gate, undefined));
    });
    await settle();
    assert.strictEqual(stopCards(dock).length, 0);
    assert.deepStrictEqual(alerts.announced(), [TIMELINE_ALERT]);

    await goTo(dock, "Log");
    await timelineCard(dock);
    assert.deepStrictEqual(alerts.announced(), [TIMELINE_ALERT]);
    alerts.stop();
  });

  it("TN9 the tabpanel is a focus target with the dock's own ring", async () => {
    const dock = await inAct(() => mountDock({ source: sourceOf([]) }));
    await settle();
    await openDock(dock);

    const panel = dock.within.getByRole("tabpanel");
    assert.strictEqual(panel.getAttribute("tabindex"), "0");
    await inAct(() => panel.focus());
    assert.strictEqual(dock.root.activeElement, panel);
    // The ring is the stylesheet's one token, drawn on :focus-visible.
    assert.strictEqual(declarationsOf(ISLAND_CSS, ":focus-visible").get("outline"), "2px solid var(--qd-accent)");
    assert.strictEqual(declarationsOf(ISLAND_CSS, ":focus-visible").get("outline-offset"), "2px");
  });

  it("TN10 a dock mounted again after being hidden rebuilds at Reading and alerts afresh on a new stop", async () => {
    const first = await inAct(() => mountDock({ source: dyingSource() }));
    await settle();
    assert.strictEqual(alertText(first), TIMELINE_ALERT);

    await inAct(() => first.handle.unmount());
    const second = await inAct(() => mountDock({ source: dyingSource() }));
    const alerts = watchAlert(second);
    await settle();

    assert.strictEqual(alertText(second), TIMELINE_ALERT);
    assert.deepStrictEqual(alerts.announced(), [TIMELINE_ALERT]);
    alerts.stop();
  });

  it("TN12 a stop is drawn with its spacing, a bold lead and no sampled attribute", async () => {
    const dock = await inAct(() => mountDock({ source: dyingSource() }));
    await settle();
    await openDock(dock);
    const card = await timelineCard(dock);

    // The spacing and the weight are the stylesheet's, and the lead is the one strong element of the card.
    assert.strictEqual(declarationsOf(ISLAND_CSS, ".qd-stop").get("padding"), "var(--qd-space-sm) var(--qd-space-md)");
    assert.strictEqual(declarationsOf(ISLAND_CSS, ".qd-stop-lead").get("font-weight"), "600");
    const lead = card.querySelector("strong.qd-stop-lead");
    assert.strictEqual(lead?.textContent, "Timeline stopped.");
    assert.isFalse(card.hasAttribute("data-sampled"));
    assert.isNull(card.querySelector("[data-sampled]"));
  });

  it("TN13 the tabpanel draws no ring for a focus that is not focus-visible", async () => {
    const dock = await inAct(() => mountDock({ source: sourceOf([]) }));
    await settle();
    await openDock(dock);

    // The ring is on :focus-visible and on the programmatic-focus attribute alone: no bare :focus rule draws one.
    assert.isFalse(declarationsOf(ISLAND_CSS, ":focus").has("outline"));
    const panel = dock.within.getByRole("tabpanel");
    await inAct(() => panel.focus());
    assert.isFalse(panel.hasAttribute("data-programmatic-focus"), "a plain focus is not the fallback attribute's");
  });
});
