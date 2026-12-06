/**
 * Every string, test id, focus target, role and aria label of both stop cards, as they render.
 *
 * Ported from `@qadi/devtools`'s `StopNotices.characterisation.test.tsx`, which was held as the commit that created it
 * wrote it. Owner row 12 is the dated exception: a stop's `role="alert"` holds one sentence and the reason sits in a
 * collapsed block, so what the old file read from each box's own alert is read here from the dock root's one alert
 * region (the model's sentence) and from the card (the rest of today's words, plain text, and the reason in a `details`
 * block the card closes). Owner row 2 mounts the island in place of rendering a notice with props. A stop with no reason
 * is drawn from a view in `test/dock/StoppedBox.test.ts`, because no source or poll can make one: the model's reasons
 * are `Cause.pretty` text, which is never empty.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import { vi } from "vitest";
import { DiagnosticsStatus } from "@qadi/devtools";
import type { PortCallCollector } from "@qadi/devtools";
import { inAct } from "../dock/act.ts";
import {
  alertCount,
  alertText,
  diagnosticsCard,
  dyingSource,
  goTo,
  makeCollectorDouble,
  openDock,
  settle,
  stopCards,
  stopsAgain,
  throwing,
  sourceOf,
  timelineCard,
  watchAlert,
} from "../support/fixtures.ts";
import { mountDock } from "../support/mountDock.ts";
import type { MountedDock } from "../support/mountDock.ts";

const DIAGNOSTICS_LEAD = "Diagnostics stopped.";
const DIAGNOSTICS_SAMPLED =
  "The sampler failed with an unexpected error and is no longer polling. The reading below is the last one it took and is not updating.";
const DIAGNOSTICS_UNSAMPLED =
  "The sampler failed with an unexpected error before it took a reading, and is no longer polling. Nothing below was sampled by this dock.";
const DIAGNOSTICS_RESTART = "Restart diagnostics";
const STARTING =
  "Waiting for the first sample. Diagnostics has started and has not read anything yet. This screen fills in when the first sample arrives.";
const TIMELINE_LEAD = "Timeline stopped.";
const TIMELINE_BODY =
  "The source failed with an unexpected error and is no longer delivering decisions. What it delivered before it stopped is kept, and nothing new will arrive.";
const TIMELINE_RESTART = "Restart timeline";
const TIMELINE_ALERT = "Timeline stopped. The source failed with an unexpected error and is no longer delivering decisions.";
const DIAGNOSTICS_ALERT_SAMPLED = "Diagnostics stopped. The sampler failed with an unexpected error and is no longer polling.";
const DIAGNOSTICS_ALERT_UNSAMPLED =
  "Diagnostics stopped. The sampler failed with an unexpected error before it took a reading, and is no longer polling.";

/** One element as the card renders it; `null` where it does not carry the attribute. */
interface Rendered {
  readonly tag: string;
  readonly testid: string | null;
  readonly role: string | null;
  readonly ariaLabel: string | null;
  readonly tabindex: string | null;
  readonly announce: string | null;
  readonly sampled: string | null;
  readonly text: string | null;
}

const READ = ["data-testid", "role", "aria-label", "tabindex", "data-announce", "data-sampled"];

/** The card itself and every element under it that carries one of the attributes read, in document order. */
const collect = (card: HTMLElement): ReadonlyArray<Rendered> =>
  [card, ...Array.from(card.querySelectorAll("*"))]
    .filter((element) => READ.some((name) => element.hasAttribute(name)))
    .map((element) => ({
      tag: element.tagName.toLowerCase(),
      testid: element.getAttribute("data-testid"),
      role: element.getAttribute("role"),
      ariaLabel: element.getAttribute("aria-label"),
      tabindex: element.getAttribute("tabindex"),
      announce: element.getAttribute("data-announce"),
      sampled: element.getAttribute("data-sampled"),
      text: element.textContent,
    }));

const bare = { role: null, ariaLabel: null, tabindex: null, announce: null, sampled: null } as const;

/**
 * The three elements of a stop card that carry an attribute read, with the reason the model holds: the card, the
 * Restart button and the labelled reason block, in the order the card draws them (words, Restart, then the collapsed reason).
 */
const stopCardTree = (lead: string, body: string, restart: string, reasonLabel: string, reason: string): ReadonlyArray<Rendered> => [
  { ...bare, tag: "section", testid: "qadi-stop-card", text: `${lead} ${body}${restart}${reasonLabel}${reason}` },
  { ...bare, tag: "button", testid: "qadi-stop-restart", text: restart },
  { ...bare, tag: "pre", testid: "qadi-stop-reason", role: "group", ariaLabel: reasonLabel, tabindex: "0", text: reason },
];

const timelineReason = (dock: MountedDock): string => {
  const explanation = dock.model.explanation.getSnapshot();
  return explanation._tag === "Stopped" ? explanation.reason : "";
};

const diagnosticsReason = (dock: MountedDock): string => {
  const { status } = dock.model.diagnostics.getSnapshot();
  return DiagnosticsStatus.$is("Stopped")(status) ? status.reason : "";
};

/** A poll that answers once and throws on every call after, so the stop follows a sample. */
const sampledThenThrowing = () =>
  makeCollectorDouble((call) => {
    if (call >= 2) throw new Error("the collector blew up");
    return { calls: [], dropped: 0, capacity: 10 };
  });

/** A diagnostics layer that never finishes building, so the poll stays `Starting`. */
const neverBuilt = () => ({ layer: Layer.effectDiscard(Effect.never) });

/** The poll's status tag, once it holds `tag`. */
const untilStatus = (dock: MountedDock, tag: string) =>
  inAct(() => vi.waitFor(() => assert.strictEqual(dock.model.diagnostics.getSnapshot().status._tag, tag)));

/** A dock with a poll that has stopped, its Services screen open and its card drawn. */
const stoppedPoll = async (collector: PortCallCollector) => {
  const dock = await inAct(() => mountDock({ source: sourceOf([]), diagnostics: { collector, intervalMillis: 10 } }));
  await untilStatus(dock, "Stopped");
  await openDock(dock);
  await goTo(dock, "Services");
  const card = await diagnosticsCard(dock);
  return { dock, card };
};

describe("the diagnostics card as it renders", () => {
  it("Off renders no note, no card and no announcement", async () => {
    const dock = await inAct(() => mountDock());
    await settle();
    await openDock(dock);
    await goTo(dock, "Services");

    assert.strictEqual(dock.model.diagnostics.getSnapshot().status._tag, "Off");
    assert.isNull(dock.root.querySelector("[data-testid=qadi-diagnostics-starting]"));
    assert.strictEqual(stopCards(dock).length, 0);
    assert.strictEqual(alertText(dock), "");
  });

  it("Starting renders the waiting copy as plain text, with no card", async () => {
    const dock = await inAct(() => mountDock({ diagnostics: neverBuilt() }));
    await settle();
    await openDock(dock);
    await goTo(dock, "Services");

    assert.strictEqual(dock.root.querySelector("[data-testid=qadi-diagnostics-starting]")?.textContent, STARTING);
    assert.strictEqual(stopCards(dock).length, 0);
    assert.strictEqual(alertText(dock), "");
  });

  it("Live renders no note, no card and no announcement", async () => {
    const { collector } = makeCollectorDouble();
    const dock = await inAct(() => mountDock({ diagnostics: { collector, intervalMillis: 10 } }));
    await untilStatus(dock, "Live");
    await openDock(dock);
    await goTo(dock, "Services");

    assert.isNull(dock.root.querySelector("[data-testid=qadi-diagnostics-starting]"));
    assert.strictEqual(stopCards(dock).length, 0);
    assert.strictEqual(alertText(dock), "");
  });

  it("a sampled stop with a reason renders the card, the alert's sentence and the collapsed reason block", async () => {
    const { collector } = sampledThenThrowing();
    const { dock, card } = await stoppedPoll(collector);

    assert.deepStrictEqual(
      collect(card),
      stopCardTree(DIAGNOSTICS_LEAD, DIAGNOSTICS_SAMPLED, DIAGNOSTICS_RESTART, "Why diagnostics stopped", diagnosticsReason(dock)),
    );
    assert.include(diagnosticsReason(dock), "the collector blew up");
    assert.strictEqual(alertText(dock), DIAGNOSTICS_ALERT_SAMPLED);
    assert.strictEqual(alertCount(dock), 1);
    assert.isNull(card.querySelector("details")?.getAttribute("open"));
  });

  it("an unsampled stop with a reason renders the card, the alert's sentence and the collapsed reason block", async () => {
    const { collector } = throwing();
    const { dock, card } = await stoppedPoll(collector);

    assert.deepStrictEqual(
      collect(card),
      stopCardTree(DIAGNOSTICS_LEAD, DIAGNOSTICS_UNSAMPLED, DIAGNOSTICS_RESTART, "Why diagnostics stopped", diagnosticsReason(dock)),
    );
    assert.strictEqual(alertText(dock), DIAGNOSTICS_ALERT_UNSAMPLED);
    assert.strictEqual(alertCount(dock), 1);
  });

  it("Restart puts focus on the tabpanel, the screen the diagnostics status belongs to", async () => {
    const { collector, state } = throwing();
    const { dock } = await stoppedPoll(collector);
    const calls = state.calls;

    await inAct(() => dock.within.getByRole("button", DIAGNOSTICS_RESTART).click());
    await inAct(() => vi.waitFor(() => assert.isAbove(state.calls, calls)));

    assert.strictEqual(dock.root.activeElement, dock.within.getByRole("tabpanel"));
    assert.isNotNull(dock.root.querySelector("[data-testid=qadi-services]")?.getAttribute("data-diagnostics-status"));
  });

  it("a second mount of the same diagnostics stop announces nothing", async () => {
    const { collector } = throwing();
    const { dock } = await stoppedPoll(collector);
    const alerts = watchAlert(dock);
    const announced = alerts.announced().length;

    await goTo(dock, "Roles");
    await goTo(dock, "Services");
    await diagnosticsCard(dock);

    assert.strictEqual(alerts.announced().length, announced);
    assert.strictEqual(alertText(dock), DIAGNOSTICS_ALERT_UNSAMPLED);
    alerts.stop();
  });
});

describe("the timeline card as it renders", () => {
  it("Reading renders no card and no announcement", async () => {
    const dock = await inAct(() => mountDock({ source: sourceOf([]) }));
    await settle();
    await openDock(dock);

    assert.strictEqual(stopCards(dock).length, 0);
    assert.strictEqual(alertText(dock), "");
  });

  it("a stop with a reason renders the card, the alert's sentence and the collapsed reason block", async () => {
    const dock = await inAct(() => mountDock({ source: dyingSource() }));
    await settle();
    await openDock(dock);
    const card = await timelineCard(dock);

    assert.deepStrictEqual(
      collect(card),
      stopCardTree(TIMELINE_LEAD, TIMELINE_BODY, TIMELINE_RESTART, "Why the timeline stopped", timelineReason(dock)),
    );
    assert.include(timelineReason(dock), "boom");
    assert.strictEqual(alertText(dock), TIMELINE_ALERT);
    assert.strictEqual(alertCount(dock), 1);
  });

  it("Restart puts focus on the tabpanel", async () => {
    const { source, state } = stopsAgain();
    const dock = await inAct(() => mountDock({ source }));
    await settle();
    await openDock(dock);
    await timelineCard(dock);
    state.slow = true;

    await inAct(() => dock.within.getByRole("button", TIMELINE_RESTART).click());

    assert.strictEqual(dock.root.activeElement, dock.within.getByRole("tabpanel"));
  });

  it("a second mount of the same timeline stop announces nothing", async () => {
    const dock = await inAct(() => mountDock({ source: dyingSource() }));
    const alerts = watchAlert(dock);
    await settle();
    await openDock(dock);
    await timelineCard(dock);
    const announced = alerts.announced().length;

    await goTo(dock, "Roles");
    await goTo(dock, "Log");
    await timelineCard(dock);

    assert.strictEqual(alerts.announced().length, announced);
    assert.deepStrictEqual(alerts.announced(), [TIMELINE_ALERT]);
    alerts.stop();
  });
});
