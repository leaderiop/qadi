/**
 * Pins that a stop is announced once per stop through the dock, plain and under a StrictMode remount.
 *
 * Every row reads only what the page shows, the text of the root's one alert region and which stop
 * card is on the page, through `mountDock`, so the same rows hold however the island keeps its
 * ledger of announced stops. Ported from `@qadi/devtools`'s `DockFrame.announce.characterisation.test.tsx`,
 * which was held byte for byte: owner row 2 is the dated exception for the mount and query lines, and
 * rows 12 and 13 move the alert from one per stop box to the dock root's one region, which holds the
 * model's one sentence once per stop. The old `data-announce` attribute and `role="alert"` on each box
 * are gone with the boxes: a card is plain text, so what a row reads is the region's text.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Deferred from "effect/Deferred";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Stream from "effect/Stream";
import { vi } from "vitest";
import type { PortCallCollector, Source } from "@qadi/devtools";
import { inAct } from "../dock/act.ts";
import {
  alertCount,
  alertText,
  decisionRecord,
  dyingSource,
  goTo,
  makeCollectorDouble,
  openDock,
  settle,
  stopCard,
  stopCards,
  throwing,
} from "../support/fixtures.ts";
import { mountDock } from "../support/mountDock.ts";
import type { MountedDock } from "../support/mountDock.ts";

/** What the model's two sentences read for a stop of each feed, today's words. */
const TIMELINE_ALERT = "Timeline stopped. The source failed with an unexpected error and is no longer delivering decisions.";

/**
 * A source that dies on every read, and a collector that throws on every sample, each of which can be told to take 30 ms
 * over it from now on.
 *
 * The old dock remounted a stop's box in the commit that showed the new stop, so a second stop was an element of its own.
 * The island's card is plain text and the one alert region is what announces, and a feed that stops again in the very tick
 * it restarted never lets a commit draw the gap between its two stops. A stop that takes 30 ms to come back is what a
 * real source and a real poll do, and it lets the region be read empty between the two.
 */
const stopsAgain = () => {
  const state = { slow: false, calls: 0 };
  const dying = Effect.succeed({
    backlog: [decisionRecord({ evaluationId: "a", at: 100 })],
    live: Stream.die(new Error("boom")),
  });
  const source: Source = { read: Effect.suspend(() => (state.slow ? Effect.delay(dying, "30 millis") : dying)) };
  const blow = Effect.sync((): never => {
    throw new Error("the collector blew up");
  });
  const collector: PortCallCollector = {
    layer: Layer.empty,
    snapshot: Effect.suspend(() => {
      state.calls += 1;
      return state.slow ? Effect.delay(blow, "30 millis") : blow;
    }),
  };
  return { state, source, collector };
};

/**
 * Records every text the root's alert region holds, in order, with the empty text between two
 * announcements kept, so a region that was set once is one entry and a second set is a second.
 */
const watchAlert = (dock: MountedDock) => {
  const seen: Array<string> = [];
  let last = "";
  const take = () => {
    const now = alertText(dock);
    if (now === last) return;
    seen.push(now);
    last = now;
  };
  const observer = new MutationObserver(take);
  observer.observe(dock.root, { childList: true, characterData: true, subtree: true });
  return {
    announced: (): ReadonlyArray<string> => {
      take();
      return seen.filter((text) => text !== "");
    },
    stop: () => observer.disconnect(),
  };
};

/**
 * Records each distinct stop card the page is given, so a card mounted twice is counted twice and
 * a nested node is counted once. A card handed over inside a larger subtree and replaced before
 * the observer reads is seen when it is removed, because an element that goes was first added.
 */
const watchCards = (dock: MountedDock) => {
  const cards = new Set<HTMLElement>();
  const take = (records: ReadonlyArray<MutationRecord>) => {
    for (const record of records) {
      for (const node of [...Array.from(record.addedNodes), ...Array.from(record.removedNodes)]) {
        if (!(node instanceof HTMLElement)) continue;
        for (const element of [node, ...Array.from(node.querySelectorAll<HTMLElement>("[data-testid]"))]) {
          if (element.getAttribute("data-testid") === "qadi-stop-card") cards.add(element);
        }
      }
    }
  };
  const seen = new MutationObserver(take);
  seen.observe(dock.root, { childList: true, subtree: true });
  return {
    count: () => {
      take(seen.takeRecords());
      return cards.size;
    },
    stop: () => seen.disconnect(),
  };
};

/** Mounts a dock and starts watching its alert before anything has rendered. */
const mountWatched = async (options: Parameters<typeof mountDock>[0], strict: boolean) =>
  inAct(() => {
    const dock = mountDock(options, strict);
    return { dock, alerts: watchAlert(dock), cards: watchCards(dock) };
  });

/** The one stop card whose lead is `lead`, once the screen has drawn it: a feed that stops again shows the other's card until then. */
const cardLed = async (dock: MountedDock, lead: string): Promise<HTMLElement> => {
  await inAct(() => vi.waitFor(() => assert.include(stopCards(dock)[0]?.textContent ?? "", lead)));
  return stopCard(dock);
};

/** The diagnostics card, once the poll has stopped and the Services screen has drawn it. */
const diagnosticsCard = (dock: MountedDock): Promise<HTMLElement> => cardLed(dock, "Diagnostics stopped.");

const timelineCard = (dock: MountedDock): Promise<HTMLElement> => cardLed(dock, "Timeline stopped.");

const eachFeedStopIsAnnouncedOnce = async (strict: boolean) => {
  const { collector } = throwing();
  const { dock, alerts } = await mountWatched({ source: dyingSource(), diagnostics: { collector } }, strict);
  await settle();
  await openDock(dock);

  assert.strictEqual(alertText(dock), TIMELINE_ALERT, "the timeline stop on Log, first mount");
  await timelineCard(dock);
  assert.strictEqual(alertCount(dock), 1, "one alert on Log");
  await goTo(dock, "Services");
  await diagnosticsCard(dock);
  assert.strictEqual(alertText(dock), TIMELINE_ALERT, "the diagnostics stop on Services is shown, and the one region keeps the model's one sentence");
  assert.strictEqual(alertCount(dock), 1, "one alert on Services");
  for (let round = 0; round < 2; round++) {
    await goTo(dock, "Log");
    await timelineCard(dock);
    assert.strictEqual(alertText(dock), TIMELINE_ALERT, `Log, revisit ${String(round)}`);
    assert.strictEqual(alertCount(dock), 1, `no second alert on Log, revisit ${String(round)}`);
    await goTo(dock, "Services");
    await diagnosticsCard(dock);
    assert.strictEqual(alertText(dock), TIMELINE_ALERT, `Services, revisit ${String(round)}`);
    assert.strictEqual(alertCount(dock), 1, `no second alert on Services, revisit ${String(round)}`);
  }
  assert.deepStrictEqual(alerts.announced(), [TIMELINE_ALERT], "one announcement per stop the explanation names across the run");
  alerts.stop();
};

const aSecondStopAlertsOnItsOwnFeedOnly = async (strict: boolean) => {
  const { state, source, collector } = stopsAgain();
  const { dock, alerts } = await mountWatched({ source, diagnostics: { collector } }, strict);
  await settle();
  await openDock(dock);
  await goTo(dock, "Services");
  const firstDiagnostics = await diagnosticsCard(dock);

  state.slow = true;
  const before = state.calls;
  const announcedBefore = alerts.announced();
  await inAct(() => dock.within.getByRole("button", "Restart diagnostics").click());
  await inAct(() => vi.waitFor(() => assert.isAbove(state.calls, before)));
  const secondDiagnostics = await diagnosticsCard(dock);
  assert.notStrictEqual(secondDiagnostics, firstDiagnostics, "the second diagnostics stop is a new card");
  assert.deepStrictEqual(alerts.announced(), announcedBefore, "the timeline stop, which the one sentence names, is not announced again");

  await goTo(dock, "Log");
  await timelineCard(dock);
  assert.strictEqual(alertText(dock), TIMELINE_ALERT, "the timeline stop is not announced again");

  await inAct(() => dock.within.getByRole("button", "Restart timeline").click());
  await timelineCard(dock);
  assert.strictEqual(alertText(dock), TIMELINE_ALERT, "the second timeline stop is announced afresh");
  assert.strictEqual(alerts.announced().filter((text) => text === TIMELINE_ALERT).length, 2, "once for each timeline stop");
  assert.strictEqual(alertCount(dock), 1);

  await goTo(dock, "Services");
  await diagnosticsCard(dock);
  assert.strictEqual(alertText(dock), TIMELINE_ALERT, "the diagnostics stop is not announced again");
  alerts.stop();
};

const aCardMountedAgainIsSilentAndKept = async (strict: boolean) => {
  const { state, source } = stopsAgain();
  const { dock, alerts } = await mountWatched({ source }, strict);
  await settle();
  await openDock(dock);
  assert.strictEqual(alertText(dock), TIMELINE_ALERT, "the first mount");
  await timelineCard(dock);
  const announced = alerts.announced().length;

  await goTo(dock, "Roles");
  await goTo(dock, "Log");
  const remounted = await timelineCard(dock);
  assert.strictEqual(alerts.announced().length, announced, "mounted again for the announced stop, and silent");

  await inAct(() => dock.model.timeline.clear());
  await settle();
  assert.strictEqual(stopCards(dock)[0], remounted, "a change that is not a new stop keeps the card");
  assert.strictEqual(alerts.announced().length, announced, "and keeps it silent");

  state.slow = true;
  await inAct(() => dock.within.getByRole("button", "Restart timeline").click());
  const next = await timelineCard(dock);
  assert.notStrictEqual(next, remounted, "the next stop shows a new card");
  assert.strictEqual(alertText(dock), TIMELINE_ALERT, "and announces it");
  assert.strictEqual(alerts.announced().length, announced + 1, "once more, and only once");
  alerts.stop();
};

const aStopWithNoNoticeMountedIsAnnouncedWhereverTheReaderIs = async (strict: boolean) => {
  const timelineGate = Effect.runSync(Deferred.make<void>());
  const late: Source = {
    read: Deferred.await(timelineGate).pipe(
      Effect.map(() => ({ backlog: [], live: Stream.die(new Error("boom")) })),
    ),
  };
  const diagnosticsGate = { open: false };
  const { collector, state } = makeCollectorDouble(() => {
    if (diagnosticsGate.open) throw new Error("the collector blew up");
    return { calls: [], dropped: 0, capacity: 10 };
  });
  const { dock, alerts } = await mountWatched({ source: late, diagnostics: { collector, intervalMillis: 10 } }, strict);
  await openDock(dock);
  await goTo(dock, "Roles");

  const calls = state.calls;
  diagnosticsGate.open = true;
  await inAct(async () => {
    Effect.runSync(Deferred.succeed(timelineGate, undefined));
  });
  await inAct(() => vi.waitFor(() => assert.isAbove(state.calls, calls)));
  await settle();
  assert.strictEqual(stopCards(dock).length, 0, "no stop card on a screen without one");
  assert.strictEqual(
    alerts.announced().filter((text) => text === TIMELINE_ALERT).length,
    1,
    "the stop is announced when it happens, by the root's region, whichever screen is open",
  );

  await goTo(dock, "Log");
  await timelineCard(dock);
  const announced = alerts.announced().length;
  await goTo(dock, "Services");
  await diagnosticsCard(dock);
  await goTo(dock, "Log");
  await timelineCard(dock);
  assert.strictEqual(alerts.announced().length, announced, "silent on every visit");
  assert.strictEqual(alertText(dock), TIMELINE_ALERT);
  alerts.stop();
};

const theCommitThatRecordsAStopDoesNotMountItsCardAgain = async (strict: boolean) => {
  const { collector } = throwing();
  const { dock, alerts, cards } = await mountWatched({ source: dyingSource(), diagnostics: { collector } }, strict);
  await openDock(dock);
  await settle();
  const card = await timelineCard(dock);
  assert.strictEqual(cards.count(), 1, "one card element for the one timeline stop");
  await settle();
  assert.strictEqual(stopCards(dock)[0], card, "the card on the page is the one the stop mounted");
  assert.strictEqual(alertText(dock), TIMELINE_ALERT);

  await goTo(dock, "Services");
  const diagnostics = await diagnosticsCard(dock);
  await settle();
  assert.strictEqual(await diagnosticsCard(dock), diagnostics, "the card on the page is the one the stop mounted");
  assert.strictEqual(cards.count(), 2, "one card element for the one diagnostics stop, besides the timeline's");
  assert.strictEqual(alertText(dock), TIMELINE_ALERT);
  assert.deepStrictEqual(alerts.announced(), [TIMELINE_ALERT]);
  alerts.stop();
  cards.stop();
};

describe("announce once, through the dock", () => {
  it("A1 [plain] each feed stop is announced once and silent on every revisit across tab switches", () => eachFeedStopIsAnnouncedOnce(false));
  it("A1 [StrictMode] each feed stop is announced once and silent on every revisit across tab switches", () => eachFeedStopIsAnnouncedOnce(true));
  it("A2 [plain] a second stop after Restart alerts again on its own feed only", () => aSecondStopAlertsOnItsOwnFeedOnly(false));
  it("A2 [StrictMode] a second stop after Restart alerts again on its own feed only", () => aSecondStopAlertsOnItsOwnFeedOnly(true));
  it("A3 [plain] a box mounted again for the announced stop is silent and kept by a re-render, and the next stop remounts it with the alert", () => aCardMountedAgainIsSilentAndKept(false));
  it("A3 [StrictMode] a box mounted again for the announced stop is silent and kept by a re-render, and the next stop remounts it with the alert", () => aCardMountedAgainIsSilentAndKept(true));
  it("A4 [plain] a stop that happened while no notice was mounted alerts on the first visit to a screen with one, for both feeds", () => aStopWithNoNoticeMountedIsAnnouncedWhereverTheReaderIs(false));
  it("A4 [StrictMode] a stop that happened while no notice was mounted alerts on the first visit to a screen with one, for both feeds", () => aStopWithNoNoticeMountedIsAnnouncedWhereverTheReaderIs(true));
  it("A5 [plain] the commit that records a stop does not mount its box again", () => theCommitThatRecordsAStopDoesNotMountItsCardAgain(false));
  it("A5 [StrictMode] the commit that records a stop does not mount its box again", () => theCommitThatRecordsAStopDoesNotMountItsCardAgain(true));
});
