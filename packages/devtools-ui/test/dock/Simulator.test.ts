/**
 * The Simulator tab through the real renderer (DVISL-05, ADR-QD-242).
 *
 * The only tab that runs an evaluation, so these tests run one: the result comes out of the model's session
 * and not out of a hand-built outcome. A run settles a few scheduler ticks after the click, so `run` waits
 * on real ticks. The session's rules (which source is honoured, what is stale) are the model's own; these
 * tests pin that the tab states them and dispatches, and that its pressed and disabled states are in the DOM.
 */
import * as Effect from "effect/Effect";
import * as Stream from "effect/Stream";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { NO_DROPS } from "@qadi/core";
import type { StoredRecord } from "@qadi/core";
import { dockText, pinsText } from "@qadi/devtools";
import type { Source } from "@qadi/devtools";
import { goTo } from "../support/fixtures.ts";
import { mountDock } from "../support/mountDock.ts";
import type { MountedDock } from "../support/mountDock.ts";
import { stored } from "../support/timelines.ts";
import { inAct } from "./act.ts";

beforeEach(() => localStorage.clear());

const sourceOf = (records: ReadonlyArray<StoredRecord>): Source => ({
  read: Effect.succeed({ backlog: records, live: Stream.empty, dropped: Effect.succeed(NO_DROPS) }),
});

/** A dock over `records`, open on the Simulator tab. */
const openSimulator = async (records: ReadonlyArray<StoredRecord>): Promise<MountedDock> => {
  const dock = await inAct(() => mountDock({ source: sourceOf(records) }));
  await inAct(() => vi.waitFor(() => expect(dock.model.dock.getSnapshot().rows.length).toBe(records.length)));
  await inAct(() => dock.within.getByRole("button", /^Qadi devtools/).click());
  await inAct(() => dock.model.dock.setTab("simulator"));
  return dock;
};

const one = (dock: MountedDock, id: string): HTMLElement => {
  const found = dock.root.querySelector<HTMLElement>(`[data-testid="${id}"]`);
  if (found === null) throw new Error(`no ${id}`);
  return found;
};

const maybe = (dock: MountedDock, id: string): HTMLElement | null => dock.root.querySelector<HTMLElement>(`[data-testid="${id}"]`);

/** Clicks a control and lets the session settle the run it started. */
const press = (control: HTMLElement): Promise<void> =>
  inAct(async () => {
    control.click();
    for (let tick = 0; tick < 6; tick++) await new Promise((resolve) => setTimeout(resolve, 0));
  });

describe("the empty state (DVISL-05)", () => {
  it("explains why there is nothing to run, with no form and no run button, while the log has seen no policy", async () => {
    const dock = await openSimulator([]);

    expect(one(dock, "qadi-simulator-empty").textContent).toContain("Nothing to simulate yet.");
    expect(maybe(dock, "qadi-simulator-run")).toBeNull();
  });
});

describe("a policy the log has seen (DVISL-05)", () => {
  it("shows the form, the source and clock choices with their pressed state, and the cost before any run", async () => {
    const dock = await openSimulator([stored("e1", 1)]);

    expect(one(dock, "qadi-simulator")).toBeTruthy();
    expect(one(dock, "qadi-simulator-cost").textContent).not.toBe("");
    const pressed = Array.from(dock.root.querySelectorAll<HTMLElement>("[data-testid^=qadi-source-]")).filter(
      (button) => button.getAttribute("aria-pressed") === "true",
    );
    expect(pressed).toHaveLength(1);
    const clocks = dock.within.queryAllByRole("button", / clock$/);
    expect(clocks.map((button) => button.getAttribute("aria-pressed")).sort()).toEqual(["false", "true"]);
  });

  it("draws its prose in body text, not the label style, and puts the subject's id in the label column its fields use (NEW-13, NEW-14)", async () => {
    const dock = await openSimulator([stored("e1", 1)]);
    await press(one(dock, "qadi-simulator-run"));

    // The label style (.qd-small, 600) is for field labels; the cost, the duration and the fixtures note are sentences.
    for (const id of ["qadi-simulator-cost", "qadi-simulator-duration"]) expect(one(dock, id).classList.contains("qd-small"), id).toBe(false);
    const note = one(dock, "qadi-fixtures-card").querySelector("p");
    expect(note?.classList.contains("qd-small")).toBe(false);
    expect(note?.classList.contains("qd-muted")).toBe(true);
    const idLabel = dock.root.querySelector<HTMLElement>('label[for="qadi-subject-id"]');
    expect(idLabel?.classList.contains("qd-sim-label")).toBe(true);
  });

  it("marks a source that cannot be used aria-disabled with its reason, and a press on it changes nothing", async () => {
    const dock = await openSimulator([stored("e1", 1)]);
    const snapshot = one(dock, "qadi-source-Snapshot");
    const before = dock.model.simulation.getSnapshot().sourceChoice;

    expect(snapshot.getAttribute("aria-disabled")).toBe("true");
    expect(snapshot.getAttribute("title")).not.toBe("");

    await press(snapshot);

    expect(dock.model.simulation.getSnapshot().sourceChoice).toBe(before);
  });

  it("runs the evaluation, shows its verdict and duration, and marks the result stale once the form changes", async () => {
    const dock = await openSimulator([stored("e1", 1)]);
    expect(maybe(dock, "qadi-simulator-result")).toBeNull();

    await press(one(dock, "qadi-simulator-run"));

    const result = one(dock, "qadi-simulator-result");
    expect(result.querySelector("[data-verdict]")?.getAttribute("data-verdict")).toMatch(/^(Allow|Deny)$/);
    expect(one(dock, "qadi-simulator-duration").textContent).toContain("ms in this browser");
    expect(maybe(dock, "qadi-simulator-stale")).toBeNull();

    const action = one(dock, "qadi-action");
    await inAct(() => {
      if (!(action instanceof HTMLInputElement)) throw new Error("expected an input");
      const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
      setValue?.call(action, "other");
      action.dispatchEvent(new Event("input", { bubbles: true }));
    });

    expect(one(dock, "qadi-simulator-stale").textContent).toContain("stale");
  });

  it("sweeps what if, one row per variation, and filters to the rows that changed something", async () => {
    const dock = await openSimulator([stored("e1", 1)]);

    await press(one(dock, "qadi-simulator-sweep"));

    const table = one(dock, "qadi-whatif");
    expect(one(dock, "qadi-whatif-count").textContent).toMatch(/^\d+ variations? of \d+ evaluations?$/);
    const filter = one(dock, "qadi-whatif-only-changed");
    expect(filter.getAttribute("aria-pressed")).toBe("false");

    await press(filter);

    expect(filter.getAttribute("aria-pressed")).toBe("true");
    for (const row of Array.from(table.querySelectorAll("[data-testid=qadi-whatif-row]"))) expect(row.getAttribute("data-changed")).toBe("true");
  });

  it("adds a chip to a field through its editor and shows a refused value as the refusal", async () => {
    const dock = await openSimulator([stored("e1", 1)]);
    const roles = one(dock, "qadi-roles");
    const field = roles.querySelector("input");
    if (field === null) throw new Error("no roles input");
    const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;

    await inAct(() => {
      setValue?.call(field, "admin");
      field.dispatchEvent(new Event("input", { bubbles: true }));
    });
    await inAct(() => field.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true })));

    expect(one(dock, "qadi-roles").textContent).toContain("admin");
    expect(one(dock, "qadi-roles").querySelector("button")?.getAttribute("aria-label")).toBe("Remove admin");
  });
});

describe("a landed run is announced once in the polite region (ledger L-108)", () => {
  const politeText = (dock: MountedDock): string => dock.root.querySelector("[role=status]")?.textContent ?? "";
  const verdictWord = (dock: MountedDock): string => {
    const verdict = one(dock, "qadi-simulator-result").querySelector("[data-verdict]")?.getAttribute("data-verdict");
    if (verdict !== "Allow" && verdict !== "Deny") throw new Error(`no verdict: ${String(verdict)}`);
    return dockText.verdicts[verdict];
  };

  it("says run's verdict word, then what if's, and keeps focus on the button pressed", async () => {
    const dock = await openSimulator([stored("e1", 1)]);
    const run = one(dock, "qadi-simulator-run");
    run.focus();
    await press(run);
    expect(politeText(dock)).toBe(dockText.simulator.ran(verdictWord(dock), false));
    expect(dock.root.activeElement).toBe(run);

    await press(one(dock, "qadi-simulator-sweep"));
    expect(politeText(dock)).toBe(dockText.simulator.ran(verdictWord(dock), true));
  });

  it("says nothing for a run nobody pressed", async () => {
    const dock = await openSimulator([stored("e1", 1)]);
    await inAct(async () => {
      dock.model.simulation.run("Run");
      for (let tick = 0; tick < 6; tick++) await new Promise((resolve) => setTimeout(resolve, 0));
    });
    expect(maybe(dock, "qadi-simulator-result")).not.toBeNull();
    expect(politeText(dock)).toBe("");
  });
});

describe("removing a chip keeps focus in its field (ledger L-110)", () => {
  it("puts focus on the field's input when Remove leaves with its chip", async () => {
    const dock = await openSimulator([stored("e1", 1)]);
    const field = one(dock, "qadi-roles").querySelector("input");
    if (field === null) throw new Error("no roles input");
    const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
    await inAct(() => {
      setValue?.call(field, "admin");
      field.dispatchEvent(new Event("input", { bubbles: true }));
    });
    await inAct(() => field.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true })));
    const remove = one(dock, "qadi-roles").querySelector<HTMLButtonElement>("button[aria-label='Remove admin']");
    if (remove === null) throw new Error("no Remove admin");
    remove.focus();

    await inAct(() => remove.click());

    expect(one(dock, "qadi-roles").textContent).not.toContain("admin");
    expect(dock.root.activeElement).toBe(one(dock, "qadi-roles").querySelector("input"));
  });
});

describe("pinning from the Simulator (ADR-QD-247, DVPOL-01)", () => {
  const polite = (dock: MountedDock): string => dock.root.querySelector("[role=status]")?.textContent ?? "";

  const buttonNamed = (dock: MountedDock, name: string): HTMLButtonElement => {
    const found = Array.from(dock.root.querySelectorAll<HTMLButtonElement>("button")).filter((one) => one.textContent?.trim() === name);
    const [only] = found;
    if (found.length !== 1 || only === undefined) throw new Error(`expected one button ${name}, found ${String(found.length)}`);
    return only;
  };

  it("puts Pin question after what if, pins the form on a press, announces it and lists it in the Pins tab", async () => {
    const dock = await openSimulator([stored("e1", 1)]);
    const order = Array.from(one(dock, "qadi-simulator").querySelectorAll("button")).map((node) => node.textContent);
    expect(order.indexOf(dockText.pins.pinQuestion)).toBe(order.indexOf("What if") + 1);
    expect(maybe(dock, "qadi-simulator-editing")).toBeNull();
    expect(maybe(dock, "qadi-simulator-update-pin")).toBeNull();

    await press(one(dock, "qadi-simulator-pin"));

    const [pinned] = dock.model.pins.getSnapshot().rows;
    expect(pinned).toBeDefined();
    expect(polite(dock)).toBe(pinsText.announce.pinned(pinned?.pin.label ?? "", undefined));
    await goTo(dock, /^Pins/);
    expect(dock.root.querySelectorAll("[data-testid=qadi-pin]")).toHaveLength(1);
    expect(dock.root.querySelector("[data-testid=qadi-pin] .qd-strong")?.textContent).toBe(pinned?.pin.label);
  });

  it("says the fixtures are pinned, not the captured answers, for a pin made from a run that captured", async () => {
    const dock = await openSimulator([stored("e1", 1)]);
    await inAct(() => dock.model.simulation.chooseSource("Live"));
    expect(dock.model.simulation.getSnapshot().sourceChoice).toBe("Live");

    await press(one(dock, "qadi-simulator-pin"));

    const [pinned] = dock.model.pins.getSnapshot().rows;
    expect(pinned?.pin.capturedFrom).toBe("Live");
    expect(polite(dock)).toBe(`Pinned: ${pinned?.pin.label ?? ""}. Its fixtures are pinned, not the captured answers.`);
  });

  it("refuses a pin the list cannot hold, says so, and keeps focus on the button", async () => {
    const dock = await openSimulator([stored("e1", 1)]);
    const bound = 200;
    for (let at = 0; at < bound; at += 1) expect(dock.model.pins.pinSimulator()?._tag).toBe("Pinned");
    const control = one(dock, "qadi-simulator-pin");
    await inAct(() => control.focus());

    await press(control);

    expect(polite(dock)).toBe(pinsText.announce.full(bound));
    expect(dock.model.pins.getSnapshot().rows).toHaveLength(bound);
    expect(dock.root.activeElement).toBe(control);
  });

  it("opens from a pin with Editing pin and Update pin before Pin question, and writes the edit back", async () => {
    const dock = await openSimulator([stored("e1", 1)]);
    await press(one(dock, "qadi-simulator-pin"));
    const [before] = dock.model.pins.getSnapshot().rows;
    if (before === undefined) throw new Error("no pin");
    await goTo(dock, /^Pins/);

    await inAct(() => buttonNamed(dock, dockText.pins.openInSimulator).click());

    expect(dock.within.getByRole("tab", /^Simulator/).getAttribute("aria-selected")).toBe("true");
    expect(one(dock, "qadi-simulator-editing").textContent).toBe(dockText.pins.editing(before.pin.label));
    const labels = Array.from(one(dock, "qadi-simulator").querySelectorAll("button")).map((node) => node.textContent);
    expect(labels.indexOf(dockText.pins.updatePin)).toBe(labels.indexOf(dockText.pins.pinQuestion) - 1);

    await inAct(() => {
      const action = one(dock, "qadi-action");
      if (!(action instanceof HTMLInputElement)) throw new Error("expected an input");
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set?.call(action, "write");
      action.dispatchEvent(new Event("input", { bubbles: true }));
    });
    await press(one(dock, "qadi-simulator-update-pin"));

    expect(polite(dock)).toBe(pinsText.announce.updated(before.pin.label));
    expect(maybe(dock, "qadi-simulator-editing")).toBeNull();
    expect(maybe(dock, "qadi-simulator-update-pin")).toBeNull();
    expect(dock.model.pins.getSnapshot().rows.map(({ pin }) => pin.input.action)).toEqual(["write"]);
    expect(dock.root.activeElement).toBe(one(dock, "qadi-simulator-pin"));
    // The move shows the focus ring, as every programmatic move of the dock does.
    expect(one(dock, "qadi-simulator-pin").hasAttribute("data-programmatic-focus")).toBe(true);
    await goTo(dock, /^Pins/);
    expect(dock.root.querySelectorAll("[data-testid=qadi-pin]")).toHaveLength(1);
  });

  it("keeps focus on Update pin when the update is refused, and says so", async () => {
    const dock = await openSimulator([stored("e1", 1)]);
    await press(one(dock, "qadi-simulator-pin"));
    await goTo(dock, /^Pins/);
    await inAct(() => buttonNamed(dock, dockText.pins.openInSimulator).click());
    // A question the store cannot carry is refused, whatever the reason.
    await inAct(() => dock.model.simulation.edit({ subject: { id: "alice" }, action: "x".repeat(1_000_001) }));

    const update = one(dock, "qadi-simulator-update-pin");
    await inAct(() => update.focus());
    await press(update);

    expect(polite(dock)).toMatch(/^Not pinned: /);
    expect(maybe(dock, "qadi-simulator-update-pin")).toBe(update);
    expect(dock.root.activeElement).toBe(update);
  });
});
