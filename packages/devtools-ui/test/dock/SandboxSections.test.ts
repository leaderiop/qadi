/**
 * Every section of the Sandbox tab, drawn and pressed in the real dock over a stub seam (ADR-QD-248, BEH-QD-1038, DVEXR-03,
 * DVEXR-04): `Decide as`, `Source`, the shared fault list, the held questions, the lane line and the production sentence.
 */
import * as Effect from "effect/Effect";
import * as HashMap from "effect/HashMap";
import * as Scope from "effect/Scope";
import { createElement } from "react";
import { createRoot } from "react-dom/client";
import { describe, expect, it, vi } from "vitest";
import { DecisionRecord, hasRole, makeSubject } from "@qadi/core";
import { SandboxOrigin, TimelineDecision, dockText, sandboxText } from "@qadi/devtools";
import { SandboxPanel } from "../../src/dock/panels/SandboxPanel.tsx";
import { sandboxController } from "../../src/sandbox/SandboxOff.ts";
import { makeLaneSession } from "../../src/state/LaneView.ts";
import { gate, gatesProp } from "../support/gatesInput.ts";
import { goTo, openDock } from "../support/fixtures.ts";
import { mountDock } from "../support/mountDock.ts";
import type { MountedDock } from "../support/mountDock.ts";
import { stubSeam } from "../support/stubSeam.ts";
import { decisionRecord } from "../support/records.ts";
import { inAct } from "./act.ts";
import { startButton } from "../support/sandboxTab.ts";

const aDecision = (): DecisionRecord => {
  const { record } = decisionRecord();
  if (!(record instanceof DecisionRecord)) throw new Error("not a decision record");
  return record;
};

const editor = gate(hasRole("editor"), { id: "g1", resource: { id: "doc-1" } });

const open = async (seam = stubSeam(), withGate = true): Promise<{ dock: MountedDock; stub: ReturnType<typeof stubSeam> }> => {
  const dock = await inAct(() => mountDock({ sandboxSeam: seam.seam, ...(withGate ? { gates: gatesProp([editor]) } : {}) }));
  await openDock(dock);
  await goTo(dock, /^Sandbox/);
  return { dock, stub: seam };
};

const start = async (dock: MountedDock): Promise<void> => {
  await inAct(() => startButton(dock).click());
  await inAct(() => vi.waitFor(() => expect(dock.within.queryByRole("button", dockText.sandbox.reset)).not.toBeNull()));
};

const one = (dock: MountedDock, id: string): HTMLElement => {
  const found = dock.root.querySelector<HTMLElement>(`[data-testid="${id}"]`);
  if (found === null) throw new Error(`no ${id}`);
  return found;
};

describe("Decide as and Source", () => {
  it("presses `Yourself` with the page's own subject in its line, before and after a start", async () => {
    const { dock } = await open(stubSeam(makeSubject({ id: "u1" })));
    const yourself = one(dock, "qadi-sandbox-yourself");

    expect(yourself.textContent).toBe(dockText.sandbox.yourself);
    expect(yourself.getAttribute("aria-pressed")).toBe("true");
    expect(one(dock, "qadi-sandbox-yourself-line").textContent).toContain("u1");
    await start(dock);
    expect(one(dock, "qadi-sandbox-yourself").getAttribute("aria-pressed")).toBe("true");
  });

  it("disables `Yourself` for a subject that is a key only, says why, and refuses a start with the same sentence", async () => {
    const { dock, stub } = await open(stubSeam("KeyOnly"));

    expect(one(dock, "qadi-sandbox-yourself").getAttribute("aria-disabled")).toBe("true");
    expect(one(dock, "qadi-sandbox-yourself-line").textContent).toBe(sandboxText.tab.yourselfUnavailable);
    expect(startButton(dock).getAttribute("aria-disabled")).toBe("true");
    expect(one(dock, "qadi-sandbox-reason").textContent).toBe(sandboxText.tab.startRefusedNoSubject);
    expect(startButton(dock).getAttribute("aria-describedby")).toBe(one(dock, "qadi-sandbox-reason").id);
    // Spaced from the button above it as every empty card spaces its lines (NEW-09).
    expect(one(dock, "qadi-sandbox-reason").className).toBe("qd-card-fix");
    await inAct(() => startButton(dock).click());
    expect(stub.entries.length).toBe(0);
  });

  it("refuses `Start sandbox` under `Another subject` with no subject chosen, says so, and starts nothing; a chosen subject lifts it", async () => {
    const { dock, stub } = await open(stubSeam(makeSubject({ id: "u1" })));

    await inAct(() => one(dock, "qadi-sandbox-another").click());
    expect(startButton(dock).getAttribute("aria-disabled")).toBe("true");
    expect(one(dock, "qadi-sandbox-reason").textContent).toBe(sandboxText.tab.startRefusedNoChoice);
    expect(startButton(dock).getAttribute("aria-describedby")).toBe(one(dock, "qadi-sandbox-reason").id);
    await inAct(() => startButton(dock).click());
    expect(stub.entries.length).toBe(0);
    expect(dock.within.queryByRole("button", dockText.sandbox.reset)).toBeNull();

    await inAct(() => one(dock, "qadi-sandbox-yourself").click());
    expect(startButton(dock).getAttribute("aria-disabled")).toBeNull();
  });

  it("has `Fixtures` pressed, `Snapshot` refused with its reason while nothing is captured, and no Live button (the segments hold `Yourself`, `Another subject`, `Fixtures` and `Snapshot`)", async () => {
    const { dock } = await open();
    const snapshot = one(dock, "qadi-sandbox-source-Snapshot");

    expect(one(dock, "qadi-sandbox-source-Fixtures").getAttribute("aria-pressed")).toBe("true");
    expect(snapshot.getAttribute("aria-disabled")).toBe("true");
    expect(one(dock, "qadi-sandbox-snapshot-why").textContent).toBe(sandboxText.tab.snapshotUnavailable);
    expect(snapshot.getAttribute("aria-describedby")).toBe(one(dock, "qadi-sandbox-snapshot-why").id);
    await inAct(() => snapshot.click());
    expect(snapshot.getAttribute("aria-pressed")).toBe("false");
    expect(one(dock, "qadi-sandbox-no-live").textContent).toBe(sandboxText.tab.noLive);
    expect(dock.root.querySelectorAll("[data-testid=qadi-sandbox-decide] button, [data-testid=qadi-sandbox-source] button").length).toBe(4);
  });
});

describe("faults", () => {
  it("is the model's one fault list: a fault armed in the tab is armed in the model", async () => {
    const { dock } = await open();
    const row = dock.root.querySelector<HTMLElement>("[data-testid=qadi-sandbox] [data-testid=qadi-fault-row][data-port=AttributeResolver]");

    expect(dock.root.querySelector("[data-testid=qadi-sandbox] [data-testid=qadi-faults]")).not.toBeNull();
    expect(HashMap.size(dock.model.faults.getSnapshot())).toBe(0);
    await inAct(() => row?.querySelectorAll("button")[1]?.click());

    expect(row?.getAttribute("data-armed")).toBe("true");
    expect(HashMap.has(dock.model.faults.getSnapshot(), "AttributeResolver")).toBe(true);
  });
});

describe("held questions", () => {
  it("says holds are set while on, before a start, and lists no row", async () => {
    const { dock } = await open();

    expect(one(dock, "qadi-sandbox-holds-line").textContent).toBe(sandboxText.tab.holdsWhileOff);
    expect(dock.root.querySelectorAll("[data-testid=qadi-sandbox-hold]").length).toBe(0);
  });

  it("says there is nothing to hold on a page with no guard", async () => {
    const { dock } = await open(stubSeam(), false);
    await start(dock);

    expect(one(dock, "qadi-sandbox-holds-line").textContent).toBe(sandboxText.tab.noGuard);
  });

  it("lists the guard's question, holds it Pending, Rechecking, and releases it, the pressed segment following the hold", async () => {
    const { dock } = await open();
    await start(dock);
    const row = one(dock, "qadi-sandbox-hold");
    const segment = (id: string) => one(dock, `qadi-sandbox-hold-${id}`);

    expect(row.querySelector("code")?.textContent).toBe("editor · doc-1");
    expect(segment("NotHeld").getAttribute("aria-pressed")).toBe("true");
    await inAct(() => segment("Pending").click());
    expect(segment("Pending").getAttribute("aria-pressed")).toBe("true");
    expect(segment("NotHeld").getAttribute("aria-pressed")).toBe("false");
    await inAct(() => segment("Rechecking").click());
    expect(segment("Rechecking").getAttribute("aria-pressed")).toBe("true");
    await inAct(() => segment("NotHeld").click());
    expect(segment("NotHeld").getAttribute("aria-pressed")).toBe("true");
  });
});

describe("the lane line", () => {
  it("is absent while the lane is empty, counts the decisions after, and `Show sandbox lane` opens the Log on the lane's source", async () => {
    const { dock } = await open();
    expect(dock.root.querySelector("[data-testid=qadi-sandbox-lane]")).toBeNull();

    await inAct(() => {
      dock.model.sandboxLane.append({ entry: new TimelineDecision({ evaluationId: "s1", environment: "Browser", at: 1, decision: aDecision(), obligations: undefined }), origin: new SandboxOrigin({ subjectPhrase: "yourself (u1)", faults: HashMap.empty(), holds: HashMap.empty(), activatedAt: 0, operator: "this page" }) });
    });
    const lane = one(dock, "qadi-sandbox-lane");
    expect(lane.querySelector("span")?.textContent).toBe("1 decision in the sandbox lane.");
    await inAct(() => one(dock, "qadi-sandbox-show-lane").click());

    expect(dock.model.dock.getSnapshot().tab).toBe("log");
    // The press also chooses the Log's source, so the viewer lands on the lane and not on the page's rows.
    expect(dock.within.getByRole("button", /^Sandbox lane/).getAttribute("aria-pressed")).toBe("true");
    expect(dock.within.getByRole("button", "Page").getAttribute("aria-pressed")).toBe("false");
  });
});

describe("a production build", () => {
  it("is one sentence: no heading, no button, no input, no select", async () => {
    const { dock } = await open();
    const off = Effect.runSync(Scope.provide(sandboxController({ model: dock.model, seam: undefined }), Scope.makeUnsafe()));
    const host = document.createElement("div");
    document.body.appendChild(host);
    const react = createRoot(host);
    const lane = Effect.runSync(Scope.provide(makeLaneSession(dock.model.sandboxLane), Scope.makeUnsafe()));
    await inAct(() => react.render(createElement(SandboxPanel, { model: dock.model, sessions: { ...dock.sessions, sandbox: off }, lane, idBase: "x" })));

    expect(host.children.length).toBe(1);
    expect(host.querySelectorAll("p").length).toBe(1);
    expect(host.querySelectorAll("button, input, select, [role=heading]").length).toBe(0);
    expect(host.textContent).toBe(sandboxText.tab.production);
    expect(host.querySelector("p")?.getAttribute("data-qd-sandbox-build")).toBe("off");
    await inAct(() => react.unmount());
    host.remove();
  });
});
