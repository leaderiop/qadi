/**
 * The dock stays operable while the page it sits on is sandboxed, under every fault and two holds (ADR-QD-248,
 * BEH-QD-1038, INV-QD-502): the tabs answer a click and the arrow keys, the strip's Reset control disarms the faults, and
 * the fault list's segments still write the model's one store.
 *
 * The sandbox is started through the run's controller over a stub seam, and everything after is a press on a rendered
 * control, never a call on the store.
 */
import * as Effect from "effect/Effect";
import * as HashMap from "effect/HashMap";
import * as Option from "effect/Option";
import * as Stream from "effect/Stream";
import { describe, expect, it, vi } from "vitest";
import { GatePolicy, NO_DROPS, PORT_NAMES, gateKeyOf, hasRole, permission, role } from "@qadi/core";
import { CandidateSubject, Hold, PortFault, dockText } from "@qadi/devtools";
import type { Source } from "@qadi/devtools";
import { doc } from "../support/askedIn.ts";
import { mountDock } from "../support/mountDock.ts";
import type { MountedDock } from "../support/mountDock.ts";
import { stored } from "../support/timelines.ts";
import { stubSeam } from "../support/stubSeam.ts";
import { inAct } from "./act.ts";

const editorRole = role({ name: "editor", permissions: [permission("docs", "edit")] });
const keyOf = (name: string) => Option.getOrThrow(gateKeyOf(GatePolicy.Body({ policy: hasRole(name) }), doc));

const press = (target: Element, name: string): Promise<boolean> =>
  inAct(() => target.dispatchEvent(new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true })));

const tabsOf = (dock: MountedDock): ReadonlyArray<HTMLElement> => dock.within.queryAllByRole("tab");
const selected = (dock: MountedDock): HTMLElement => {
  const found = tabsOf(dock).find((tab) => tab.getAttribute("aria-selected") === "true");
  if (found === undefined) throw new Error("no tab is selected");
  return found;
};

/** One logged decision, so the dock has a row and the Simulator has something to open on. */
const source: Source = {
  read: Effect.succeed({ backlog: [stored("e1", 1)], live: Stream.empty, dropped: Effect.succeed(NO_DROPS) }),
};

/** A dock over a started sandbox with every port faulted and two questions held, open on its first tab. */
const sandboxedDock = async (): Promise<MountedDock> => {
  const stub = stubSeam();
  const dock = await inAct(() => mountDock({ source, sandboxSeam: stub.seam }));
  await inAct(() => vi.waitFor(() => expect(dock.model.dock.getSnapshot().rows.length).toBe(1)));
  await inAct(() => dock.within.getByRole("button", /^Qadi devtools/).click());
  const { sandbox } = dock.sessions;
  await inAct(() => Effect.runPromise(sandbox.start()));
  await inAct(() => Effect.runPromise(sandbox.setSubject(CandidateSubject.Role({ role: editorRole }))));
  await inAct(() => PORT_NAMES.forEach((port) => dock.model.faults.arm(port, PortFault.Fail())));
  await inAct(() => Effect.runPromise(sandbox.hold(keyOf("editor"), Hold.Pending())));
  await inAct(() => Effect.runPromise(sandbox.hold(keyOf("admin"), Hold.Rechecking())));
  expect(HashMap.size(dock.model.faults.getSnapshot())).toBe(PORT_NAMES.length);
  return dock;
};

describe("the dock under a sandbox with every fault armed and two holds", () => {
  it("moves between tabs by click and by key", async () => {
    const dock = await sandboxedDock();
    const first = selected(dock);

    await inAct(() => tabsOf(dock)[2]?.click());
    expect(selected(dock)).toBe(tabsOf(dock)[2]);

    await press(selected(dock), "ArrowRight");
    expect(selected(dock)).toBe(tabsOf(dock)[3]);
    await press(selected(dock), "Home");
    expect(selected(dock)).toBe(first);
  });

  it("disarms every fault from the strip's Reset control, and the control goes with them", async () => {
    const dock = await sandboxedDock();
    const strip = dock.root.querySelector(".qd-strip-item--faults");
    const reset = Array.from(strip?.querySelectorAll("button") ?? []).find((button) => button.textContent === dockText.faults.reset);
    expect(reset).toBeDefined();

    await inAct(() => reset?.click());

    expect(HashMap.size(dock.model.faults.getSnapshot())).toBe(0);
    expect(dock.root.querySelector(".qd-strip-item--faults")).toBeNull();
  });

  it("writes the one faults store from the list's segments", async () => {
    const dock = await sandboxedDock();
    await inAct(() => dock.model.dock.setTab("simulator"));
    await inAct(() => dock.root.querySelector<HTMLElement>('[data-testid="qadi-faults-toggle"]')?.click());
    const row = dock.root.querySelector<HTMLElement>('[data-testid="qadi-fault-row"][data-port="AttributeResolver"]');
    const none = Array.from(row?.querySelectorAll("button") ?? []).find((button) => button.textContent === dockText.faults.none);
    expect(none).toBeDefined();

    await inAct(() => none?.click());

    expect(HashMap.size(dock.model.faults.getSnapshot())).toBe(PORT_NAMES.length - 1);
  });
});
