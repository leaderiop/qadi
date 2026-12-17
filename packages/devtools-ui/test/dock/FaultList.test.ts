/**
 * The port-fault list through the real renderer (DVEXR-04, BEH-QD-1032, ADR-QD-248): one list in the Simulator's and the Access
 * tab's disclosures, the strip's `faults` item and its `Reset faults`, and the `Under faults` line on a result.
 *
 * The list holds no state, so every assertion reads the model's one faults store, and a segment is driven by a press on the
 * rendered button, never by a call on the store.
 */
import * as Effect from "effect/Effect";
import * as HashMap from "effect/HashMap";
import * as Stream from "effect/Stream";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NO_DROPS, PORT_NAMES, makeSubject, permission, permissionKey } from "@qadi/core";
import type { PortName, StoredRecord } from "@qadi/core";
import { PortFault, dockText, faultsText, matrixText } from "@qadi/devtools";
import type { Source } from "@qadi/devtools";
import { accessDock, askEditOfDoc, askReadOfDoc, gatedCatalogue, gatedPorts, one as accessOne, press as pressElement, runMatrix } from "../support/accessFixtures.ts";
import { grantedDock } from "../support/grants.ts";
import { mountDock } from "../support/mountDock.ts";
import type { MountedDock } from "../support/mountDock.ts";
import { stored } from "../support/timelines.ts";
import { inAct } from "./act.ts";

beforeEach(() => localStorage.clear());
afterEach(() => vi.unstubAllGlobals());

const sourceOf = (records: ReadonlyArray<StoredRecord>): Source => ({
  read: Effect.succeed({ backlog: records, live: Stream.empty, dropped: Effect.succeed(NO_DROPS) }),
});

/** A dock over one logged decision, open on `tab`. */
const openOn = async (tab: "simulator" | "access" | "log"): Promise<MountedDock> => {
  const records = [stored("e1", 1)];
  const dock = await inAct(() => mountDock({ source: sourceOf(records) }));
  await inAct(() => vi.waitFor(() => expect(dock.model.dock.getSnapshot().rows.length).toBe(records.length)));
  await inAct(() => dock.within.getByRole("button", /^Qadi devtools/).click());
  await inAct(() => dock.model.dock.setTab(tab));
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

const rowOf = (dock: MountedDock, port: PortName): HTMLElement => {
  const found = dock.root.querySelector<HTMLElement>(`[data-testid="qadi-fault-row"][data-port="${port}"]`);
  if (found === null) throw new Error(`no fault row for ${port}`);
  return found;
};

const segment = (row: HTMLElement, text: string): HTMLButtonElement => {
  const found = Array.from(row.querySelectorAll("button")).find((button) => button.textContent === text);
  if (found === undefined) throw new Error(`no ${text} button`);
  return found;
};

const armedTag = (dock: MountedDock, port: PortName): string | undefined => {
  for (const [name, fault] of dock.model.faults.getSnapshot()) if (name === port) return fault._tag;
  return undefined;
};

const stripItem = (dock: MountedDock): Element | undefined => dock.root.querySelector(".qd-strip-item--faults") ?? undefined;

describe("arming a fault in the Simulator, end to end", () => {
  it("writes the store from the list, leads the strip with the model's sentence and says it on the result it changed", async () => {
    const dock = await openOn("simulator");
    expect(maybe(dock, "qadi-faults")).toBeNull();
    expect(stripItem(dock)).toBeUndefined();

    await inAct(() => one(dock, "qadi-faults-toggle").click());
    await inAct(() => segment(rowOf(dock, "AttributeResolver"), dockText.faults.fail).click());

    expect(armedTag(dock, "AttributeResolver")).toBe("Fail");
    const strip = stripItem(dock);
    expect(strip?.textContent).toBe(`1 port fault: AttributeResolver fails${dockText.faults.reset}`);
    expect(dock.root.querySelector(".qd-strip-item")).toBe(strip);

    await press(one(dock, "qadi-simulator-run"));

    expect(one(dock, "qadi-simulator-under-faults").textContent).toBe("Under faults: AttributeResolver fails.");
    expect(one(dock, "qadi-simulator-under-faults").className).toContain("qd-ink--error");
  });

  it("words the header from the faults the run was asked under, so a later reset leaves it and marks the result stale", async () => {
    const dock = await openOn("simulator");
    await inAct(() => one(dock, "qadi-faults-toggle").click());
    await inAct(() => segment(rowOf(dock, "AttributeResolver"), dockText.faults.kill).click());
    await press(one(dock, "qadi-simulator-run"));

    await inAct(() => dock.model.faults.reset());

    expect(one(dock, "qadi-simulator-under-faults").textContent).toBe("Under faults: AttributeResolver dies.");
    expect(one(dock, "qadi-simulator-stale").textContent).toContain("stale");
  });

  it("shows no Under faults line on a result that ran with none armed", async () => {
    const dock = await openOn("simulator");

    await press(one(dock, "qadi-simulator-run"));

    expect(maybe(dock, "qadi-simulator-result")).not.toBeNull();
    expect(maybe(dock, "qadi-simulator-under-faults")).toBeNull();
  });

  it("names its list by an id minted from the dock's panel id, which the toggle's aria-controls resolves (IN-B-03)", async () => {
    const dock = await openOn("simulator");
    await inAct(() => one(dock, "qadi-faults-toggle").click());

    const list = one(dock, "qadi-faults");
    expect(one(dock, "qadi-faults-toggle").getAttribute("aria-controls")).toBe(list.id);
    expect(list.id).toBe(`${dock.within.getByRole("tabpanel").id}-simulator-faults`);
    expect(list.id).not.toBe("qadi-simulator-faults");
  });

  it("lists every port in PORT_NAMES order, armed or not", async () => {
    const dock = await openOn("simulator");
    await inAct(() => one(dock, "qadi-faults-toggle").click());

    const rows = Array.from(dock.root.querySelectorAll<HTMLElement>("[data-testid=qadi-fault-row]"));

    expect(rows.map((row) => row.getAttribute("data-port"))).toEqual([...PORT_NAMES]);
    expect(rows).toHaveLength(5);
  });
});

describe("the strip item", () => {
  it("is in Warn while any fault is armed, whatever tab is open, and leaves with the last one", async () => {
    const dock = await openOn("log");
    expect(stripItem(dock)).toBeUndefined();

    await inAct(() => dock.model.faults.arm("RelationshipResolver", PortFault.Fail()));

    expect(stripItem(dock)?.querySelector(".qd-strip-dot")?.className).toContain("qd-strip-dot--warn");
    expect(stripItem(dock)?.textContent).toContain("1 port fault: RelationshipResolver fails");

    await inAct(() => dock.model.faults.disarm("RelationshipResolver"));

    expect(stripItem(dock)).toBeUndefined();
  });
});

/** Opens the Who can view, asks `edit` of `doc-1` for two typed subjects and runs it to a held answer. */
const runWhoCan = async (dock: MountedDock): Promise<void> => {
  const view = Array.from(dock.root.querySelectorAll<HTMLElement>("button")).find((button) => button.textContent === dockText.access.whoCanView);
  await pressElement(view ?? null);
  await inAct(() => {
    const { draft } = dock.model.matrix.getSnapshot();
    dock.model.matrix.setQuestion({
      ...draft,
      typed: [makeSubject({ id: "alice", permissions: [permissionKey(permission("docs", "edit"))] }), makeSubject({ id: "bob" })],
      actions: ["edit"],
      resources: [{ id: "doc-1" }],
    });
  });
  await pressElement(accessOne(dock, "qadi-whocan-run-button"));
  await inAct(() => vi.waitFor(() => expect(accessOne(dock, "qadi-whocan-summary")).not.toBeNull()));
};

/** Chooses `value` in the duration select of a row. */
const choose = (row: HTMLElement, value: string): Promise<void> =>
  inAct(() => {
    const select = row.querySelector("select");
    if (select === null) throw new Error("no duration select");
    const index = Array.from(select.options).findIndex((option) => option.textContent === value);
    select.selectedIndex = index;
    select.dispatchEvent(new Event("change", { bubbles: true }));
  });

const selected = (row: HTMLElement): string | undefined => {
  const select = row.querySelector("select");
  return select?.options[select.selectedIndex]?.textContent ?? undefined;
};

describe("a row, state by state", () => {
  it("leaves one armed fault when Fail is followed by Timeout on a port, and shows the after select at 5 s", async () => {
    const dock = await openOn("simulator");
    await inAct(() => one(dock, "qadi-faults-toggle").click());
    const row = rowOf(dock, "AttributeResolver");

    await inAct(() => segment(row, "Fail").click());
    await inAct(() => segment(row, "Timeout").click());

    expect(HashMap.size(dock.model.faults.getSnapshot())).toBe(1);
    expect(armedTag(dock, "AttributeResolver")).toBe("Timeout");
    expect(row.querySelector("label")?.textContent).toContain("after");
    expect(selected(row)).toBe("5 s");
    expect(row.querySelector(".qd-fault-description")?.textContent).toBe("times out after 5 s");
    expect(row.className).toContain("qd-insp-panel--error");
    expect(rowOf(dock, "RelationshipResolver").className).not.toContain("qd-insp-panel--error");
  });

  it("shows the by select at 2 s for Slow, and re-arms the same port with the duration chosen", async () => {
    const dock = await openOn("simulator");
    await inAct(() => one(dock, "qadi-faults-toggle").click());
    const row = rowOf(dock, "AttributeResolver");

    await inAct(() => segment(row, "Slow").click());
    expect(row.querySelector("label")?.textContent).toContain("by");
    expect(selected(row)).toBe("2 s");
    expect(row.querySelector(".qd-fault-description")?.textContent).toBe("answers 2 s late");

    await choose(row, "10 s");

    expect(selected(row)).toBe("10 s");
    expect(row.querySelector(".qd-fault-description")?.textContent).toBe("answers 10 s late");
    expect(armedTag(dock, "AttributeResolver")).toBe("Slow");
    expect(HashMap.size(dock.model.faults.getSnapshot())).toBe(1);
  });

  it("describes a Fail, a Kill and no fault with the model's words, and None disarms the port", async () => {
    const dock = await openOn("simulator");
    await inAct(() => one(dock, "qadi-faults-toggle").click());
    const row = rowOf(dock, "AttributeResolver");
    const description = () => row.querySelector(".qd-fault-description")?.textContent;
    expect(description()).toBe("answers normally");
    expect(row.querySelector(".qd-fault-description")?.className).toContain("qd-muted");

    await inAct(() => segment(row, "Fail").click());
    expect(description()).toBe("fails at once");
    expect(row.querySelector(".qd-fault-description")?.className).toContain("qd-ink--error");
    expect(row.querySelector("select")).toBeNull();

    await inAct(() => segment(row, "Kill").click());
    expect(description()).toBe("dies with a defect");

    await inAct(() => segment(row, "None").click());
    expect(description()).toBe("answers normally");
    expect(armedTag(dock, "AttributeResolver")).toBeUndefined();
    expect(segment(row, "None").getAttribute("aria-pressed")).toBe("true");
  });

  it("names each segment group `Fault for {port}` and each select by its row, and stays on the pressed segment", async () => {
    const dock = await openOn("simulator");
    await inAct(() => one(dock, "qadi-faults-toggle").click());
    const row = rowOf(dock, "CustomPredicate");
    await inAct(() => segment(row, "Timeout").click());

    expect(row.querySelector("[role=group]")?.getAttribute("aria-label")).toBe("Fault for CustomPredicate");
    expect(row.querySelector("select")?.getAttribute("aria-label")).toBe("Fault for CustomPredicate: after");
    expect(row.querySelector("[role=group]")?.querySelectorAll("button")).toHaveLength(5);
    expect(segment(row, "Timeout").getAttribute("aria-pressed")).toBe("true");
  });
});

describe("the Access tab's faults group", () => {
  it("reads no faults, then a warn count after two are armed from the list it opens, and the Simulator's list is the same store", async () => {
    const dock = await accessDock();
    const summary = () => accessOne(dock, "qadi-faults-summary");
    expect(summary()?.textContent).toBe("no faults");
    expect(summary()?.className).toContain("qd-muted");
    expect(accessOne(dock, "qadi-faults-toggle")?.textContent).toBe("Show port faults");
    expect(accessOne(dock, "qadi-faults")).toBeNull();

    await pressElement(accessOne(dock, "qadi-faults-toggle"));
    expect(accessOne(dock, "qadi-faults-toggle")?.textContent).toBe("Hide port faults");
    expect(accessOne(dock, "qadi-faults-toggle")?.getAttribute("aria-expanded")).toBe("true");
    expect(accessOne(dock, "qadi-faults-toggle")?.getAttribute("aria-controls")).toBe(accessOne(dock, "qadi-faults")?.id);
    expect(dock.root.querySelectorAll("[data-testid=qadi-fault-row]")).toHaveLength(5);

    await inAct(() => segment(rowOf(dock, "AttributeResolver"), "Fail").click());
    await inAct(() => segment(rowOf(dock, "RelationshipResolver"), "Kill").click());

    expect(summary()?.textContent).toBe("2 port faults");
    expect(summary()?.className).toContain("qd-ink--error");
    expect(armedTag(dock, "AttributeResolver")).toBe("Fail");
    expect(armedTag(dock, "RelationshipResolver")).toBe("Kill");

    await inAct(() => dock.model.dock.setTab("simulator"));
    await pressElement(accessOne(dock, "qadi-faults-toggle"));
    expect(segment(rowOf(dock, "AttributeResolver"), "Fail").getAttribute("aria-pressed")).toBe("true");
    expect(segment(rowOf(dock, "RelationshipResolver"), "Kill").getAttribute("aria-pressed")).toBe("true");
  });

  it("keeps the faults group off the empty card, which has no toolbar", async () => {
    const dock = await inAct(() => mountDock());
    await inAct(() => dock.within.getByRole("button", /^Qadi devtools/).click());
    await inAct(() => dock.model.dock.setTab("access"));

    expect(accessOne(dock, "qadi-faults-toggle")).toBeNull();
  });
});

describe("a result produced under faults says so in its header", () => {
  it("heads a matrix result with the warn line the model words, first among its lines", async () => {
    const dock = await accessDock();
    await askEditOfDoc(dock);
    await inAct(() => dock.model.faults.arm("RelationshipResolver", PortFault.Kill()));

    await runMatrix(dock);

    const lines = Array.from(dock.root.querySelectorAll("[data-testid=qadi-matrix-line]"));
    expect(lines[0]?.textContent).toBe("Under faults: RelationshipResolver dies.");
    expect(lines[0]?.className).toContain("qd-ink--error");
    expect(lines.some((line) => /^Measured under: .*faults: RelationshipResolver dies\.$/.test(line.textContent ?? ""))).toBe(true);
  });

  it("heads a matrix result run with no fault without the line", async () => {
    const dock = await accessDock();
    await askEditOfDoc(dock);

    await runMatrix(dock);

    const lines = Array.from(dock.root.querySelectorAll("[data-testid=qadi-matrix-line]")).map((line) => line.textContent ?? "");
    expect(lines.some((line) => line.startsWith("Under faults"))).toBe(false);
  });

  it("heads a who-can answer with the same line, first among its lines", async () => {
    const dock = await grantedDock({ whoCan: true });
    await inAct(() => dock.model.faults.arm("RelationshipResolver", PortFault.Kill()));

    await runWhoCan(dock);

    const lines = Array.from(dock.root.querySelectorAll("[data-testid=qadi-whocan-line]"));
    expect(lines[0]?.textContent).toBe("Under faults: RelationshipResolver dies.");
    expect(lines[0]?.className).toContain("qd-ink--error");
  });
});

describe("Slow under a Live source", () => {
  it("leaves Slow pressable in the Access list, refuses the run with the model's sentence and says why under the row", async () => {
    const { ports } = gatedPorts();
    const dock = await accessDock({ catalogue: gatedCatalogue, ports });
    await askReadOfDoc(dock);
    await pressElement(accessOne(dock, "qadi-access-source-Live"));
    await pressElement(accessOne(dock, "qadi-faults-toggle"));
    const row = rowOf(dock, "AttributeResolver");
    expect(segment(row, "Slow").getAttribute("aria-disabled")).toBeNull();

    await inAct(() => segment(row, "Slow").click());

    expect(segment(row, "Slow").getAttribute("aria-pressed")).toBe("true");
    expect(row.querySelector("[data-testid=qadi-fault-slow-live]")?.textContent).toBe(faultsText.slowLive);
    expect(accessOne(dock, "qadi-access-plan")?.textContent).toBe(
      "Slow replays an answer the dock holds: take a snapshot first, or disarm Slow on AttributeResolver.",
    );
    expect(accessOne(dock, "qadi-access-run-button")?.getAttribute("aria-disabled")).toBe("true");
  });

  it("says nothing under a Slow row while the source is Fixtures", async () => {
    const dock = await accessDock();
    await pressElement(accessOne(dock, "qadi-faults-toggle"));
    await inAct(() => segment(rowOf(dock, "AttributeResolver"), "Slow").click());

    expect(maybe(dock, "qadi-fault-slow-live")).toBeNull();
  });

  it("refuses a Simulator run under Live with the model's sentence, and keeps the fault armed", async () => {
    const { ports } = gatedPorts();
    const records = [stored("e1", 1)];
    const dock = await inAct(() => mountDock({ source: sourceOf(records), ports }));
    await inAct(() => vi.waitFor(() => expect(dock.model.dock.getSnapshot().rows.length).toBe(1)));
    await inAct(() => dock.within.getByRole("button", /^Qadi devtools/).click());
    await inAct(() => dock.model.dock.setTab("simulator"));
    await press(one(dock, "qadi-source-Live"));
    await inAct(() => one(dock, "qadi-faults-toggle").click());
    const row = rowOf(dock, "AttributeResolver");

    await inAct(() => segment(row, "Slow").click());
    await press(one(dock, "qadi-simulator-run"));

    expect(one(dock, "qadi-simulator-refused").textContent).toContain(
      "Slow replays an answer the dock holds: take a snapshot first, or disarm Slow on AttributeResolver",
    );
    expect(row.querySelector("[data-testid=qadi-fault-slow-live]")?.textContent).toBe(faultsText.slowLive);
    expect(armedTag(dock, "AttributeResolver")).toBe("Slow");
  });
});

const resetButton = (dock: MountedDock): HTMLButtonElement => {
  const found = dock.root.querySelector<HTMLButtonElement>("[data-testid=qadi-strip-reset-faults]");
  if (found === null) throw new Error("no Reset faults button");
  return found;
};

/** Every text the polite region takes from now on, in order, so a sentence said twice is seen twice. */
const recordPolite = (dock: MountedDock): { readonly said: ReadonlyArray<string>; readonly stop: () => void } => {
  const region = dock.root.querySelector("[role=status]");
  if (region === null) throw new Error("no polite region");
  const said: Array<string> = [];
  const observer = new MutationObserver(() => said.push(region.textContent ?? ""));
  observer.observe(region, { childList: true, characterData: true, subtree: true });
  return { said, stop: () => observer.disconnect() };
};

describe("Reset faults (DVEXR-04, ADR-QD-248)", () => {
  it("disarms all five faults in one press, with no confirmation, and the strip item leaves", async () => {
    const dock = await openOn("log");
    await inAct(() => {
      for (const port of PORT_NAMES) dock.model.faults.arm(port, PortFault.Kill());
    });
    expect(HashMap.size(dock.model.faults.getSnapshot())).toBe(5);
    expect(stripItem(dock)?.textContent).toContain("5 port faults");

    await inAct(() => resetButton(dock).click());

    expect(HashMap.size(dock.model.faults.getSnapshot())).toBe(0);
    expect(stripItem(dock)).toBeUndefined();
    expect(dock.root.querySelector("dialog, [role=alertdialog]")).toBeNull();
  });

  it("is a button named by the model's label, in the strip's faults item and nowhere else", async () => {
    const dock = await openOn("log");
    await inAct(() => dock.model.faults.arm("AttributeResolver", PortFault.Fail()));

    expect(resetButton(dock).textContent).toBe("Reset faults");
    expect(resetButton(dock).className).toContain("qd-strip-action");
    expect(stripItem(dock)?.contains(resetButton(dock))).toBe(true);
    expect(dock.root.querySelectorAll("[data-testid=qadi-strip-reset-faults]")).toHaveLength(1);
  });

  it("says the model's sentence exactly once in the mount's polite region, with the dock on another tab", async () => {
    const dock = await openOn("log");
    await inAct(() => dock.model.faults.arm("AttributeResolver", PortFault.Fail()));
    const polite = recordPolite(dock);

    await inAct(() => resetButton(dock).click());
    // The region is read after the announcer's beat apart, so a second say would have shown by now.
    await inAct(() => new Promise((resolve) => setTimeout(resolve, 400)));
    polite.stop();

    expect(polite.said.filter((text) => text === faultsText.resetAnnounced)).toHaveLength(1);
    expect(dock.root.querySelector("[role=status]")?.textContent).toBe("Port faults reset. Results measured under them are now stale.");
    expect(dock.root.querySelector("[role=alert]")?.textContent).toBe("");
  });

  it("says nothing when arming or disarming one fault", async () => {
    const dock = await openOn("simulator");
    await inAct(() => one(dock, "qadi-faults-toggle").click());
    const polite = recordPolite(dock);

    await inAct(() => segment(rowOf(dock, "AttributeResolver"), "Fail").click());
    await inAct(() => segment(rowOf(dock, "AttributeResolver"), "None").click());
    polite.stop();

    expect(polite.said).toEqual([]);
  });

  it("marks a held matrix stale, naming port faults, and leaves its Under faults line as it was measured", async () => {
    const dock = await accessDock();
    await askEditOfDoc(dock);
    await inAct(() => dock.model.faults.arm("RelationshipResolver", PortFault.Kill()));
    await runMatrix(dock);
    expect(Array.from(dock.root.querySelectorAll("[data-testid=qadi-matrix-tag]")).map((tag) => tag.textContent)).toEqual([]);

    await inAct(() => resetButton(dock).click());

    expect(Array.from(dock.root.querySelectorAll("[data-testid=qadi-matrix-tag]")).map((tag) => tag.textContent)).toEqual([dockText.matrix.stale]);
    const lines = Array.from(dock.root.querySelectorAll("[data-testid=qadi-matrix-line]")).map((line) => line.textContent);
    expect(lines).toContain(matrixText.stale(["faults"]));
    expect(matrixText.stale(["faults"])).toContain("port faults");
    expect(lines[0]).toBe("Under faults: RelationshipResolver dies.");
  });

  it("moves focus to the current tabpanel when the pressed button leaves with the item", async () => {
    const dock = await openOn("log");
    await inAct(() => dock.model.faults.arm("AttributeResolver", PortFault.Fail()));
    const button = resetButton(dock);
    await inAct(() => button.focus());
    expect(dock.root.activeElement).toBe(button);

    await inAct(() => button.click());

    expect(dock.root.contains(button)).toBe(false);
    expect(dock.root.activeElement?.getAttribute("data-focus")).toBe("panel");
    expect(dock.root.activeElement?.getAttribute("role")).toBe("tabpanel");
  });

  it("leaves a host input focused when the faults are reset from the model while the page holds focus", async () => {
    const dock = await openOn("log");
    const input = document.createElement("input");
    document.body.appendChild(input);
    try {
      await inAct(() => dock.model.faults.arm("AttributeResolver", PortFault.Fail()));
      input.focus();
      expect(document.activeElement).toBe(input);

      await inAct(() => dock.model.faults.reset());

      expect(stripItem(dock)).toBeUndefined();
      expect(document.activeElement).toBe(input);
      expect(dock.root.activeElement).toBeNull();
    } finally {
      input.remove();
    }
  });

  it("leaves focus where it was when the faults are reset from the model while another dock control holds it", async () => {
    const dock = await openOn("log");
    await inAct(() => dock.model.faults.arm("AttributeResolver", PortFault.Fail()));
    const tab = dock.root.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]');
    await inAct(() => tab?.focus());

    await inAct(() => dock.model.faults.reset());

    expect(dock.root.activeElement).toBe(tab);
  });
});
