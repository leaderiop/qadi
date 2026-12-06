import { createElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DockExplanation, StoppedFeed } from "@qadi/devtools";
import { StoppedBox } from "../../src/dock/panels/StoppedBox.tsx";
import { stopCardOf } from "../../src/state/StopCard.ts";
import type { StopCardView } from "../../src/state/StopCard.ts";
import { inAct } from "./act.ts";
import { drawAlone } from "./draw.ts";

// What a test installs on the window or the console is undone after it, whether or not its body reached the end.
const listening = new AbortController();

afterEach(() => {
  vi.restoreAllMocks();
  listening.abort();
});

/** The card of one stop, drawn alone into a host outside any dock, so a stop with no reason can be drawn. */
const draw = (view: StopCardView, onRestart: () => void = () => undefined): Promise<HTMLElement> =>
  drawAlone(createElement(StoppedBox, { view, onRestart }));

const timeline = (reason: string): StopCardView => {
  const card = stopCardOf(DockExplanation.Stopped({ feed: StoppedFeed.Timeline(), reason }));
  if (card === undefined) throw new Error("no card");
  return card;
};

const diagnostics = (sampled: boolean, reason: string): StopCardView => {
  const card = stopCardOf(DockExplanation.Stopped({ feed: StoppedFeed.Diagnostics({ sampled }), reason }));
  if (card === undefined) throw new Error("no card");
  return card;
};

describe("the stop card drawn from a view (DVISL-06, ADR-QD-242)", () => {
  it("draws no reason block for a stop that gave no reason, and still draws the words and Restart", async () => {
    for (const view of [timeline(""), diagnostics(true, ""), diagnostics(false, "")]) {
      const host = await draw(view);

      expect(host.querySelector("[data-testid=qadi-stop-reason]")).toBeNull();
      expect(host.querySelector("details")).toBeNull();
      expect(host.querySelector(".qd-stop-text")?.textContent).toBe(`${view.title} ${view.body}`);
      expect(host.querySelector("[data-testid=qadi-stop-restart]")?.textContent).toBe(view.restart);
    }
  });

  it("is plain text: nothing in it is live, whatever the reason", async () => {
    const host = await draw(diagnostics(true, "Error: boom"));

    expect(host.querySelectorAll("[role=alert], [role=status], [aria-live]").length).toBe(0);
    expect(host.querySelector("[data-testid=qadi-stop-reason]")?.textContent).toBe("Error: boom");
  });

  it("runs Restart once and moves no focus when it stands outside a tabpanel", async () => {
    const calls = { restarts: 0 };
    const quiet = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const failures: Array<unknown> = [];
    const heard = (event: ErrorEvent) => {
      failures.push(event.error);
    };
    window.addEventListener("error", heard, { signal: listening.signal });
    const host = await draw(timeline("boom"), () => {
      calls.restarts += 1;
    });

    await inAct(() => host.querySelector<HTMLElement>("[data-testid=qadi-stop-restart]")?.click());
    listening.abort();

    expect(calls.restarts).toBe(1);
    expect(document.activeElement).toBe(document.body);
    expect(failures).toEqual([]);
    expect(quiet.mock.calls.length).toBe(0);
  });
});
