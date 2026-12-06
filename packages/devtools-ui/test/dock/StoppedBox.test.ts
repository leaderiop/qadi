import { createElement } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DockExplanation, StoppedFeed } from "@qadi/devtools";
import { StoppedBox } from "../../src/dock/panels/StoppedBox.tsx";
import { stopCardOf } from "../../src/state/StopCard.ts";
import type { StopCardView } from "../../src/state/StopCard.ts";
import { inAct } from "./act.ts";

const hosts: Array<{ readonly host: HTMLElement; readonly unmount: () => void }> = [];

afterEach(() => {
  for (const { host, unmount } of hosts.splice(0)) {
    unmount();
    host.remove();
  }
});

/** The card of one stop, drawn alone into a host outside any dock, so a stop with no reason can be drawn. */
const draw = async (view: StopCardView, onRestart: () => void = () => undefined): Promise<HTMLElement> => {
  const host = document.createElement("div");
  document.body.appendChild(host);
  const root = createRoot(host);
  hosts.push({ host, unmount: () => root.unmount() });
  await inAct(() => root.render(createElement(StoppedBox, { view, onRestart })));
  return host;
};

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
    window.addEventListener("error", heard);
    const host = await draw(timeline("boom"), () => {
      calls.restarts += 1;
    });

    await inAct(() => host.querySelector<HTMLElement>("[data-testid=qadi-stop-restart]")?.click());
    window.removeEventListener("error", heard);

    expect(calls.restarts).toBe(1);
    expect(document.activeElement).toBe(document.body);
    expect(failures).toEqual([]);
    expect(quiet.mock.calls.length).toBe(0);
    quiet.mockRestore();
  });
});
