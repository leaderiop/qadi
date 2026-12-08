import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Stream from "effect/Stream";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NO_DROPS } from "@qadi/core";
import { explanationAlert } from "@qadi/devtools";
import type { PortCallCollector, PortCallLog, Source } from "@qadi/devtools";
import { mountDock } from "../support/mountDock.ts";
import type { MountedDock } from "../support/mountDock.ts";
import { inAct } from "./act.ts";

beforeEach(() => localStorage.clear());
afterEach(() => vi.restoreAllMocks());

// Today's StoppedBox texts, word for word: the lead and the body of each stop.
const TIMELINE_LEAD = "Timeline stopped.";
const TIMELINE_BODY =
  "The source failed with an unexpected error and is no longer delivering decisions. What it delivered before it stopped is kept, and nothing new will arrive.";
const DIAGNOSTICS_LEAD = "Diagnostics stopped.";
const DIAGNOSTICS_SAMPLED =
  "The sampler failed with an unexpected error and is no longer polling. The reading below is the last one it took and is not updating.";
const DIAGNOSTICS_UNSAMPLED =
  "The sampler failed with an unexpected error before it took a reading, and is no longer polling. Nothing below was sampled by this dock.";

/** A source whose read dies with `reason` the first `failures` times, and reads nothing after. */
const dyingSource = (reason: string, failures = Number.POSITIVE_INFINITY): Source => {
  let calls = 0;
  return {
    read: Effect.suspend(() => {
      calls += 1;
      return calls <= failures
        ? Effect.die(new Error(reason))
        : Effect.succeed({ backlog: [], live: Stream.empty, dropped: Effect.succeed(NO_DROPS) });
    }),
  };
};

/** A source that reads fine and delivers nothing, so the diagnostics poll's stop is the dock's only stop. */
const quietSource: Source = {
  read: Effect.succeed({ backlog: [], live: Stream.empty, dropped: Effect.succeed(NO_DROPS) }),
};

const emptyLog: PortCallLog = { calls: [], dropped: 0, capacity: 10 };

/** A collector whose snapshot throws on its `failAt`th call, and answers an empty log before it. */
const collectorFailingAt = (failAt: number): PortCallCollector => {
  let calls = 0;
  return {
    layer: Layer.empty,
    snapshot: Effect.sync(() => {
      calls += 1;
      if (calls >= failAt) throw new Error("the sampler blew up");
      return emptyLog;
    }),
  };
};

const alerts = (dock: MountedDock): ReadonlyArray<Element> => Array.from(dock.root.querySelectorAll("[role=alert]"));

const alertText = (dock: MountedDock): string => alerts(dock)[0]?.textContent ?? "";

const waitForAlert = (dock: MountedDock): Promise<void> =>
  inAct(() => vi.waitFor(() => expect(alertText(dock)).not.toBe("")));

const open = (dock: MountedDock): Promise<void> => inAct(() => dock.within.getByRole("button", /^Qadi devtools/).click());

const card = (dock: MountedDock): HTMLElement => {
  const found = dock.root.querySelector<HTMLElement>("[data-testid=qadi-stop-card]");
  if (found === null) throw new Error("no stop card");
  return found;
};

const wordsOf = (text: string): ReadonlyArray<string> => text.split(/\s+/).filter((word) => word !== "");

/** The text of each text node under `node`, space-separated, so adjacent elements do not run their words together. */
const spokenText = (node: Node): string =>
  node.nodeType === Node.TEXT_NODE ? (node.textContent ?? "") : Array.from(node.childNodes).map(spokenText).join(" ");

/** Mounts a dock that has stopped, waits for the root's alert, and opens it. */
const stoppedDock = async (options: Parameters<typeof mountDock>[0]): Promise<MountedDock> => {
  const dock = await inAct(() => mountDock(options));
  await waitForAlert(dock);
  await open(dock);
  return dock;
};

describe("a stop is announced once, in the root's one alert region (DVISL-06, ADR-QD-242)", () => {
  it("a timeline stop sets the alert to its whole sentence, and the card holds the kept-records sentence, Restart and a collapsed reason", async () => {
    const dock = await stoppedDock({ source: dyingSource("boom") });

    expect(alertText(dock)).toBe("Timeline stopped. The source failed with an unexpected error and is no longer delivering decisions.");
    expect(alertText(dock)).toBe(explanationAlert(dock.model.explanation.getSnapshot()));
    const stop = card(dock);
    expect(stop.textContent).toContain("What it delivered before it stopped is kept, and nothing new will arrive.");
    expect(dock.within.getByRole("button", "Restart timeline")).not.toBeNull();
    const why = stop.querySelector("details");
    expect(why?.open).toBe(false);
    expect(why?.querySelector("summary")?.textContent).toBe("Why the timeline stopped");
    expect(stop.querySelector("pre")?.textContent).toContain("boom");
  });

  it("a diagnostics stop after a sample and one before it set the alert to their own sentences", async () => {
    const sampled = await stoppedDock({ source: quietSource, diagnostics: { collector: collectorFailingAt(2), intervalMillis: 5 } });
    expect(alertText(sampled)).toBe("Diagnostics stopped. The sampler failed with an unexpected error and is no longer polling.");
    expect(alertText(sampled)).toBe(explanationAlert(sampled.model.explanation.getSnapshot()));

    const unsampled = await stoppedDock({ source: quietSource, diagnostics: { collector: collectorFailingAt(1) } });
    expect(alertText(unsampled)).toBe(
      "Diagnostics stopped. The sampler failed with an unexpected error before it took a reading, and is no longer polling.",
    );
    expect(unsampled.within.getByRole("button", "Restart diagnostics")).not.toBeNull();
    expect(card(unsampled).querySelector("summary")?.textContent).toBe("Why diagnostics stopped");
  });

  it("holds exactly one role=alert node in every stop state, the root's, and nothing live in the card", async () => {
    const states: ReadonlyArray<Parameters<typeof mountDock>[0]> = [
      { source: dyingSource("boom") },
      { source: quietSource, diagnostics: { collector: collectorFailingAt(2), intervalMillis: 5 } },
      { source: quietSource, diagnostics: { collector: collectorFailingAt(1) } },
      { source: dyingSource("boom"), diagnostics: { collector: collectorFailingAt(1) } },
    ];
    for (const options of states) {
      const dock = await stoppedDock(options);
      // Both feeds have stopped in the last state, and a poll that stops late still adds no second alert.
      await inAct(() => new Promise((resolve) => setTimeout(resolve, 20)));
      expect(dock.root.querySelectorAll("[role=alert]").length).toBe(1);
      expect(card(dock).contains(alerts(dock)[0] ?? null)).toBe(false);
      expect(card(dock).querySelectorAll("[role=alert], [aria-live]").length).toBe(0);
      expect(card(dock).getAttribute("role")).toBeNull();
      expect(card(dock).getAttribute("aria-live")).toBeNull();
    }
  });

  it("the alert's sentence and the card's own text give every word of today's card for the same stop", async () => {
    const cases = [
      { options: { source: dyingSource("boom") }, today: `${TIMELINE_LEAD} ${TIMELINE_BODY}`, restart: "Restart timeline" },
      {
        options: { source: quietSource, diagnostics: { collector: collectorFailingAt(2), intervalMillis: 5 } },
        today: `${DIAGNOSTICS_LEAD} ${DIAGNOSTICS_SAMPLED}`,
        restart: "Restart diagnostics",
      },
      {
        options: { source: quietSource, diagnostics: { collector: collectorFailingAt(1) } },
        today: `${DIAGNOSTICS_LEAD} ${DIAGNOSTICS_UNSAMPLED}`,
        restart: "Restart diagnostics",
      },
    ];
    for (const { options, today, restart } of cases) {
      const dock = await stoppedDock(options);
      await inAct(() => card(dock).querySelector("details")?.setAttribute("open", ""));
      const present = new Set(wordsOf(`${alertText(dock)} ${spokenText(card(dock))}`));
      for (const word of wordsOf(`${today} ${restart}`)) expect(present.has(word), word).toBe(true);
      expect(card(dock).querySelector("pre")?.textContent?.length).toBeGreaterThan(0);
    }
  });

  it("a second render of the same stop does not announce again", async () => {
    const dock = await stoppedDock({ source: dyingSource("boom") });
    const region = alerts(dock)[0];
    if (region === undefined) throw new Error("no alert");
    const observer = new MutationObserver(() => undefined);
    observer.observe(region, { childList: true, characterData: true, subtree: true });

    await inAct(() => dock.within.getByRole("tab", "Inspector").click());
    await inAct(() => dock.within.getByRole("tab", "Log").click());
    await inAct(() => dock.model.timeline.clear());

    expect(observer.takeRecords().length).toBe(0);
    expect(alertText(dock)).toBe("Timeline stopped. The source failed with an unexpected error and is no longer delivering decisions.");
    observer.disconnect();
  });
});

describe("Restart and the focus ring (DVISL-05, ADR-QD-242)", () => {
  it("starts the feed, empties the alert, and focuses the tabpanel with the ring, which it keeps until blur", async () => {
    const focus = vi.spyOn(HTMLElement.prototype, "focus");
    const dock = await stoppedDock({ source: dyingSource("boom", 1) });
    const panel = dock.within.getByRole("tabpanel");

    // Read inside the click's own task: the attribute is set with the focus and kept until the panel blurs.
    const carried = await inAct(() => {
      dock.within.getByRole("button", "Restart timeline").click();
      return panel.hasAttribute("data-programmatic-focus");
    });

    expect(dock.root.activeElement).toBe(panel);
    const asked = focus.mock.calls.flatMap((args, index) => (focus.mock.contexts[index] === panel ? [args[0]] : []));
    expect(asked).toContainEqual({ focusVisible: true });
    expect(carried).toBe(true);
    await inAct(() => new Promise((resolve) => setTimeout(resolve, 0)));
    expect(panel.hasAttribute("data-programmatic-focus")).toBe(true);
    panel.blur();
    expect(panel.hasAttribute("data-programmatic-focus")).toBe(false);

    expect(dock.root.querySelector("[data-testid=qadi-stop-card]")).toBeNull();
    expect(alertText(dock)).toBe("");
    expect(dock.root.querySelectorAll("[role=alert]").length).toBe(1);
  });

  it("a stop that comes back after Restart is announced again, and the reason block is a tab stop of its own class", async () => {
    const dock = await stoppedDock({ source: dyingSource("boom") });
    const pre = card(dock).querySelector("pre");
    expect(pre?.getAttribute("tabindex")).toBe("0");
    expect(pre?.classList.contains("qd-stop-reason")).toBe(true);
    expect(pre?.getAttribute("aria-label")).toBe("Why the timeline stopped");

    await inAct(() => dock.within.getByRole("button", "Restart timeline").click());
    await inAct(() => vi.waitFor(() => expect(dock.root.querySelector("[data-testid=qadi-stop-card]")).not.toBeNull()));

    expect(alertText(dock)).toBe("Timeline stopped. The source failed with an unexpected error and is no longer delivering decisions.");
    expect(dock.root.querySelectorAll("[role=alert]").length).toBe(1);
  });

  it("the card keeps the rows a feed delivered before it stopped, and says nothing twice", async () => {
    const dock = await stoppedDock({ source: dyingSource("boom") });
    // An empty log under a stop shows the stop card and no second explanation card.
    expect(dock.root.querySelectorAll(".qd-card").length).toBe(0);
    expect(dock.root.querySelectorAll(".qd-notice").length).toBe(0);
    const words = wordsOf(card(dock).textContent ?? "").filter((word) => word === "stopped.");
    expect(words.length).toBe(1);
  });
});
