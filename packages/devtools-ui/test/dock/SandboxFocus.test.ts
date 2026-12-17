/**
 * Reset and every end, from the tab (ADR-QD-248, BEH-QD-1038, DVEXR-03): where focus goes (rule F1), what is said once, and
 * what the strip and the tab's count read after each end.
 */
import * as Effect from "effect/Effect";
import { describe, expect, it, vi } from "vitest";
import { makeSubject } from "@qadi/core";
import { CandidateSubject, Grant, dockText, grantsOf, sandboxText } from "@qadi/devtools";
import { goTo, openDock } from "../support/fixtures.ts";
import { mountDock } from "../support/mountDock.ts";
import type { MountedDock } from "../support/mountDock.ts";
import { politeLog } from "../support/politeLog.ts";
import { stubSeam } from "../support/stubSeam.ts";
import type { StubSeam } from "../support/stubSeam.ts";
import { choose, pressAnother, startSandbox, subjectSelect, viewAsDock } from "../support/subjectSelect.ts";
import { inAct } from "./act.ts";
import { startButton } from "../support/sandboxTab.ts";

const started = async (): Promise<{ dock: MountedDock; stub: StubSeam }> => {
  const stub = stubSeam();
  const dock = await inAct(() => mountDock({ sandboxSeam: stub.seam }));
  await openDock(dock);
  await goTo(dock, /^Sandbox/);
  await inAct(() => startButton(dock).click());
  await inAct(() => vi.waitFor(() => expect(dock.within.queryByRole("button", dockText.sandbox.reset)).not.toBeNull()));
  return { dock, stub };
};

const stripIds = (dock: MountedDock): ReadonlyArray<string> =>
  Array.from(dock.root.querySelectorAll(".qd-strip-item")).map((item) => item.className.replace(/.*qd-strip-item--(\S+).*/, "$1"));

const off = (dock: MountedDock): void => {
  expect(dock.within.queryByRole("button", dockText.sandbox.start)).not.toBeNull();
  expect(dock.root.querySelector(".qd-strip-item--sandbox")).toBeNull();
  expect(dock.within.getByRole("tab", /^Sandbox/).querySelector(".qd-tab-count")).toBeNull();
};

describe("Reset sandbox", () => {
  it("ends the sandbox, moves focus to `Start sandbox` when Reset held it, and says the reset once", async () => {
    const { dock, stub } = await started();
    const log = politeLog(dock);
    const reset = dock.within.getByRole("button", dockText.sandbox.reset);
    await inAct(() => reset.focus());
    await inAct(() => reset.click());
    await inAct(() => vi.waitFor(() => expect(dock.within.queryByRole("button", dockText.sandbox.start)).not.toBeNull()));

    expect(dock.root.activeElement).toBe(startButton(dock));
    expect(stub.leaves()).toBeGreaterThan(0);
    expect(log.said).toEqual([sandboxText.resetAnnounced]);
    off(dock);
    log.stop();
  });

  it("leaves focus alone when Reset did not hold it", async () => {
    const { dock } = await started();
    await inAct(() => dock.within.getByRole("button", dockText.sandbox.reset).click());
    await inAct(() => vi.waitFor(() => expect(dock.within.queryByRole("button", dockText.sandbox.start)).not.toBeNull()));

    expect(dock.root.activeElement).not.toBe(startButton(dock));
  });
});

describe("an end the dock did not cause", () => {
  it("says the end once, clears the strip and the count, and leaves a host input focused", async () => {
    const { dock, stub } = await started();
    const input = document.createElement("input");
    document.body.appendChild(input);
    input.focus();
    const log = politeLog(dock);

    await inAct(() => stub.endByPage());
    await inAct(() => vi.waitFor(() => expect(dock.within.queryByRole("button", dockText.sandbox.start)).not.toBeNull()));

    expect(document.activeElement).toBe(input);
    expect(log.said).toEqual([sandboxText.endedAnnounced]);
    off(dock);
    log.stop();
    input.remove();
  });
});

describe("an end the binding made just before the page's subject changed (WR-B-01)", () => {
  const regionText = (dock: MountedDock): string => dock.root.querySelector("[role=status]")?.textContent ?? "";

  it("is said once by the region of the dock that replaces the one whose region went with it", async () => {
    const { dock, stub } = await started();
    const said: Array<string> = [];
    // Watches the root, not a region, and only the regions that replace the first: that region goes with the old run, and the sentence is owed in the next.
    const original = dock.root.querySelector("[role=status]");
    let previous = "";
    const observer = new MutationObserver(() => {
      const current = dock.root.querySelector("[role=status]");
      const text = current === original ? "" : (current?.textContent ?? "");
      if (text !== "" && text !== previous) said.push(text);
      previous = text;
    });
    observer.observe(dock.root, { childList: true, characterData: true, subtree: true });

    // The binding ends its override, then the host's re-render hands the dock the next subject's key: an Effect UI page's subject change.
    await inAct(() => stub.endByPage());
    await inAct(() => dock.handle.configure({ subjectKey: "second", sandboxSeam: stub.seam }));
    await inAct(() => vi.waitFor(() => expect(regionText(dock)).toBe(sandboxText.endedAnnounced)));
    await inAct(async () => new Promise((resolve) => setTimeout(resolve, 60)));
    observer.disconnect();

    expect(said).toEqual([sandboxText.endedAnnounced]);
  });

  it("says the end the binding announced, a withdrawn grant's sentence included, and not the generic one", async () => {
    const { dock, stub } = await started();
    dock.model.configure({ grants: grantsOf((capability) => (capability === "whoCan" ? Grant.Granted() : Grant.NotGranted())) });
    await inAct(() => Effect.runPromise(dock.sessions.sandbox.setSubject(CandidateSubject.Directory({ subject: makeSubject({ id: "dana" }), seenInLog: false }))));

    // The grant goes, the controller ends the sandbox saying so, and the page's next subject rebuilds the dock before that is heard.
    await inAct(() => dock.model.configure({}));
    await inAct(() => dock.handle.configure({ subjectKey: "second", sandboxSeam: stub.seam }));
    await inAct(() => vi.waitFor(() => expect(regionText(dock)).not.toBe("")));

    expect(regionText(dock)).toBe(sandboxText.withdrawnAnnounced);
  });

  it("is not carried once its sentence has stood for a polite interval: a later change of subject says nothing", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    try {
      const { dock, stub } = await started();
      await inAct(() => stub.endByPage());
      await inAct(async () => {
        await vi.advanceTimersByTimeAsync(3_100);
      });
      await inAct(() => dock.handle.configure({ subjectKey: "second", sandboxSeam: stub.seam }));
      await inAct(async () => {
        await vi.advanceTimersByTimeAsync(100);
      });

      expect(regionText(dock)).not.toBe(sandboxText.endedAnnounced);
    } finally {
      vi.useRealTimers();
    }
  });
});

describe("a who-can grant withdrawn from a sandbox deciding as a directory subject", () => {
  it("says so once, ends the sandbox, and leaves a host input focused", async () => {
    const { dock, stub } = await started();
    dock.model.configure({ grants: grantsOf((capability) => (capability === "whoCan" ? Grant.Granted() : Grant.NotGranted())) });
    await inAct(() => Effect.runPromise(dock.sessions.sandbox.setSubject(CandidateSubject.Directory({ subject: makeSubject({ id: "dana" }), seenInLog: false }))));
    expect(stub.leaves()).toBe(0);
    const input = document.createElement("input");
    document.body.appendChild(input);
    input.focus();
    const log = politeLog(dock);

    await inAct(() => dock.model.configure({}));
    await inAct(() => vi.waitFor(() => expect(dock.within.queryByRole("button", dockText.sandbox.start)).not.toBeNull()));

    expect(document.activeElement).toBe(input);
    expect(log.said).toEqual([sandboxText.withdrawnAnnounced]);
    expect(stub.leaves()).toBeGreaterThan(0);
    off(dock);
    log.stop();
    input.remove();
  });
});

describe("the strip", () => {
  it("leads with the sandbox item, before an armed fault and the rest, and drops it on an end", async () => {
    const { dock, stub } = await started();
    const row = dock.root.querySelector<HTMLElement>("[data-testid=qadi-sandbox] [data-testid=qadi-fault-row][data-port=AttributeResolver]");
    await inAct(() => row?.querySelectorAll("button")[1]?.click());

    const ids = stripIds(dock);
    expect(ids.slice(0, 2)).toEqual(["sandbox", "faults"]);
    expect(ids.indexOf("sandbox")).toBeLessThan(ids.indexOf("faults"));

    await inAct(() => stub.endByPage());
    expect(stripIds(dock)).not.toContain("sandbox");
  });
});

describe("choosing another subject (rule F1)", () => {
  it("keeps focus on the select after a switch the viewer made, and on the same element", async () => {
    const { dock, stub } = await viewAsDock();
    await startSandbox(dock);
    await pressAnother(dock);
    const select = subjectSelect(dock);
    await inAct(() => select.focus());
    expect(dock.root.activeElement).toBe(select);

    await choose(dock, "a subject with no role");
    await inAct(() => vi.waitFor(() => expect(stub.entries.length).toBe(2)));

    expect(subjectSelect(dock)).toBe(select);
    expect(dock.root.activeElement).toBe(select);
  });

  it("leaves a host input focused when the dock rebuilds the sandbox: the page's subject ended it and the dock started it again", async () => {
    const { dock, stub } = await started();
    const input = document.createElement("input");
    document.body.appendChild(input);
    input.focus();

    await inAct(() => stub.endByPage());
    await inAct(() => vi.waitFor(() => expect(dock.within.queryByRole("button", dockText.sandbox.start)).not.toBeNull()));
    await inAct(() => Effect.runPromise(dock.sessions.sandbox.start()));
    await inAct(() => vi.waitFor(() => expect(dock.within.queryByRole("button", dockText.sandbox.reset)).not.toBeNull()));

    expect(stub.entries.length).toBe(2);
    expect(document.activeElement).toBe(input);
    input.remove();
  });

  it("leaves a host input focused through a switch made from outside the panel", async () => {
    const { dock, stub } = await started();
    const input = document.createElement("input");
    document.body.appendChild(input);
    input.focus();

    await inAct(() => Effect.runPromise(dock.sessions.sandbox.setSubject(CandidateSubject.NoRole())));
    await inAct(() => vi.waitFor(() => expect(stub.entries.length).toBe(2)));

    expect(document.activeElement).toBe(input);
    input.remove();
  });
});
