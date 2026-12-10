/**
 * The Sandbox tab, started from its own button over a stub seam (ADR-QD-248, BEH-QD-1038, DVEXR-03): the tab, the off card,
 * `Start sandbox`, the on heading that takes focus, the strip's leading item, the tab's `on` count and the announcement.
 *
 * Everything after the dock is open is a press on a rendered control, and what is read is the DOM the viewer sees.
 */
import * as Effect from "effect/Effect";
import * as Stream from "effect/Stream";
import { describe, expect, it, vi } from "vitest";
import { NO_DROPS, makeSubject } from "@qadi/core";
import { dockText, sandboxText } from "@qadi/devtools";
import type { Source } from "@qadi/devtools";
import { mountDock } from "../support/mountDock.ts";
import type { MountedDock } from "../support/mountDock.ts";
import { politeLog } from "../support/politeLog.ts";
import { stubSeam } from "../support/stubSeam.ts";
import type { StubSeam } from "../support/stubSeam.ts";
import { stored } from "../support/timelines.ts";
import { inAct } from "./act.ts";

const source: Source = {
  read: Effect.succeed({ backlog: [stored("e1", 1)], live: Stream.empty, dropped: Effect.succeed(NO_DROPS) }),
};

/** A dock over a stub seam, open on its Sandbox tab. */
export const openSandboxTab = async (stub: StubSeam = stubSeam()): Promise<{ readonly dock: MountedDock; readonly stub: StubSeam }> => {
  const dock = await inAct(() => mountDock({ source, sandboxSeam: stub.seam }));
  await inAct(() => vi.waitFor(() => expect(dock.model.dock.getSnapshot().rows.length).toBe(1)));
  await inAct(() => dock.within.getByRole("button", /^Qadi devtools/).click());
  await inAct(() => dock.within.getByRole("tab", /^Sandbox/).click());
  return { dock, stub };
};

export const startButton = (dock: MountedDock): HTMLElement => dock.within.getByRole("button", dockText.sandbox.start);

describe("the Sandbox tab, started from its own button", () => {
  it("is the eleventh tab, after Access and before Guards, with no count while the sandbox is off", async () => {
    const { dock } = await openSandboxTab();
    const tabs = dock.within.queryAllByRole("tab");

    expect(tabs.map((tab) => tab.textContent)).toEqual([
      "Log 1",
      "Inspector",
      "Changes",
      "Policies",
      "Roles",
      "Services",
      "Simulator",
      "Pins",
      "Access",
      "Sandbox",
      "Guards",
    ]);
    expect(dock.within.getByRole("tab", /^Sandbox/).querySelector(".qd-tab-count")).toBeNull();
  });

  it("draws the off card with its title, its body and `Start sandbox`", async () => {
    const { dock } = await openSandboxTab();

    expect(dock.within.getByRole("heading", sandboxText.tab.offTitle)).toBeDefined();
    expect(dock.root.querySelector("[data-testid=qadi-sandbox-off] .qd-card-body")?.textContent).toBe(sandboxText.tab.offBody);
    expect(startButton(dock).getAttribute("aria-disabled")).toBeNull();
    expect(dock.within.queryByRole("button", dockText.sandbox.reset)).toBeNull();
  });

  it("starts the sandbox: the on heading takes focus, the strip leads with a warn item, the tab says `on`, and the start is said once", async () => {
    const { dock, stub } = await openSandboxTab(stubSeam(makeSubject({ id: "u1" })));
    const log = politeLog(dock);

    const button = startButton(dock);
    await inAct(() => button.focus());
    await inAct(() => button.click());
    await inAct(() => vi.waitFor(() => expect(dock.within.queryByRole("heading", sandboxText.tab.onHeading)).not.toBeNull()));

    const heading = dock.within.getByRole("heading", sandboxText.tab.onHeading);
    expect(dock.root.activeElement).toBe(heading);
    expect(heading.getAttribute("tabindex")).toBe("-1");
    expect(stub.entries.length).toBe(1);

    const first = dock.root.querySelector(".qd-strip-item");
    expect(first?.classList.contains("qd-strip-item--sandbox")).toBe(true);
    expect(first?.textContent).toBe("sandbox · as yourself (u1), on fixtures");
    expect(first?.querySelector(".qd-strip-dot")?.classList.contains("qd-strip-dot--warn")).toBe(true);

    const count = dock.within.getByRole("tab", /^Sandbox/).querySelector(".qd-tab-count");
    expect(count?.textContent).toBe("on");
    expect(count?.getAttribute("aria-hidden")).toBe("true");

    expect(dock.root.querySelector("[data-testid=qadi-sandbox-detail]")?.textContent).toBe("As yourself (u1), on fixtures");
    expect(dock.within.getByRole("button", dockText.sandbox.reset)).toBeDefined();
    expect(log.said).toEqual(["Sandbox on: this page is decided by devtools as yourself (u1)."]);
    log.stop();
  });

  it("writes the controller's build into the page, so the live module's sentinel survives a minifier", async () => {
    const { dock } = await openSandboxTab();

    expect(dock.root.querySelector("[data-testid=qadi-sandbox]")?.getAttribute("data-qd-sandbox-build")).toBe("qadi-sandbox-live");
  });
});
