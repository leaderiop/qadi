/**
 * The Guards tab through the real renderer (DVISL-05, DVISL-07, ADR-QD-242, ADR-QD-243).
 *
 * The page is a registry the test writes to and a question the host says was asked. A gate the lens cannot
 * outline (an Effect UI gate, one inside a closed shadow root) is listed with the lens's own reason and is
 * never drawn; the link cases are the model's, and these tests pin only that the tab states its reason.
 */
import * as Effect from "effect/Effect";
import * as Stream from "effect/Stream";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NO_DROPS, hasPermission, permission } from "@qadi/core";
import type { StoredRecord } from "@qadi/core";
import type { Source } from "@qadi/devtools";
import { CLOSED_ROOT_REASON, HEADLESS_REASON } from "../../src/lens/Geometry.ts";
import { gate, gatesProp, skewedState } from "../support/gatesInput.ts";
import { gatePage } from "../support/lensPage.ts";
import { mountDock } from "../support/mountDock.ts";
import { stored } from "../support/timelines.ts";
import { inAct } from "./act.ts";

beforeEach(() => localStorage.clear());

const hosts: Array<HTMLElement> = [];
afterEach(() => {
  for (const host of hosts.splice(0)) host.remove();
});

const sourceOf = (records: ReadonlyArray<StoredRecord>): Source => ({
  read: Effect.succeed({ backlog: records, live: Stream.empty, dropped: Effect.succeed(NO_DROPS) }),
});

const asked = [{ policy: hasPermission(permission("doc", "read")) }];

const element = (): HTMLElement => {
  const node = document.createElement("span");
  document.body.appendChild(node);
  hosts.push(node);
  return node;
};

/** A marker inside a closed shadow root, which the lens may not enter. */
const insideClosedRoot = (): HTMLElement => {
  const host = element();
  const inner = document.createElement("span");
  host.attachShadow({ mode: "closed" }).appendChild(inner);
  return inner;
};

/** A dock open on the Guards tab, over a registry the test fills and `asked` as the questions. */
const openGuards = async (records: ReadonlyArray<StoredRecord> = [], extra: { readonly onInvalidate?: () => void } = {}) => {
  const page = gatePage();
  const dock = await inAct(() =>
    mountDock({ gates: page.registry, questions: () => asked, source: sourceOf(records), ...extra }),
  );
  await inAct(() => vi.waitFor(() => expect(dock.model.dock.getSnapshot().rows.length).toBe(records.length)));
  await inAct(() => dock.within.getByRole("button", /^Qadi devtools/).click());
  await inAct(() => dock.model.dock.setTab("questions"));
  return { page, dock };
};

const panel = (root: ShadowRoot) => {
  const found = root.querySelector<HTMLElement>('[data-testid="qadi-questions"]');
  if (found === null) throw new Error("no Guards tab");
  return found;
};

const byTestId = (scope: ParentNode, id: string): ReadonlyArray<HTMLElement> =>
  Array.from(scope.querySelectorAll<HTMLElement>(`[data-testid="${id}"]`));

describe("the Guards tab, with and without what it reads (DVISL-05)", () => {
  it("says where live guards come from, and that no atom set was handed, when nothing was handed", async () => {
    const dock = await inAct(() => mountDock({ source: sourceOf([]) }));
    await inAct(() => dock.within.getByRole("button", /^Qadi devtools/).click());
    await inAct(() => dock.model.dock.setTab("questions"));
    const tab = panel(dock.root);

    expect(byTestId(tab, "qadi-gates-absent")[0]?.textContent).toContain("atoms.gates, from @qadi/react");
    expect(byTestId(tab, "qadi-questions-absent")[0]?.textContent).toContain("No atom set was handed to the dock");
    expect(byTestId(tab, "qadi-invalidate")).toHaveLength(0);
  });

  it("lists a question, the guards asking it, and how many of them the lens can point at", async () => {
    const { page, dock } = await openGuards();
    await inAct(() => page.register("g1", element(), { state: "Allowed" }));
    await inAct(() => page.register("g2", element(), { state: "Denied", kind: "Cannot" }));
    await inAct(() => Promise.resolve());
    const tab = panel(dock.root);

    expect(byTestId(tab, "qadi-question")).toHaveLength(1);
    expect(byTestId(tab, "qadi-instance").map((row) => row.textContent)).toEqual(expect.arrayContaining([expect.stringContaining("Allowed"), expect.stringContaining("Denied")]));
    expect(byTestId(tab, "qadi-highlight")[0]?.textContent).toBe("highlight 2");
  });

  it("names the hydration block's state, and offers invalidate all only when the host gave one", async () => {
    const invalidate = vi.fn();
    const { dock } = await openGuards([], { onInvalidate: invalidate });
    const tab = panel(dock.root);

    expect(byTestId(tab, "qadi-hydration")).toHaveLength(1);
    const button = byTestId(tab, "qadi-invalidate")[0];
    expect(button?.textContent).toBe("invalidate all");

    await inAct(() => button?.click());

    expect(invalidate).toHaveBeenCalledTimes(1);
    // The host's function is called as the host typed it, with no argument, never with the click's event.
    expect(invalidate).toHaveBeenCalledWith();
  });
});

describe("a guard whose decision the log holds (DVISL-07, ADR-QD-243)", () => {
  it("offers Show decision, which selects its decision in the Log and gives the panel focus", async () => {
    const { page, dock } = await openGuards([stored("e1", 1)]);
    await inAct(() => page.register("g1", element(), { state: "Allowed", decisionId: "e1" }));
    await inAct(() => Promise.resolve());

    await inAct(() => byTestId(panel(dock.root), "qadi-show-decision")[0]?.click());

    expect(dock.model.dock.getSnapshot().tab).toBe("log");
    expect(dock.model.dock.getSnapshot().selection._tag).toBe("Selected");
    expect(dock.root.activeElement).toBe(dock.within.getByRole("tabpanel"));
  });

  it("anchors the grid on the decision Show decision selected: the grid's stop, the row selected, and the tail no longer followed (ledger L-115)", async () => {
    const records = Array.from({ length: 60 }, (_, index) => stored(`e${String(index)}`, index + 1));
    const { page, dock } = await openGuards(records);
    await inAct(() => page.register("g1", element(), { state: "Allowed", decisionId: "e1" }));
    await inAct(() => Promise.resolve());

    await inAct(() => byTestId(panel(dock.root), "qadi-show-decision")[0]?.click());

    // The second oldest of sixty rows: rendered and the grid's one stop, because the grid is anchored on it, not on its tail.
    const selected = dock.root.querySelectorAll<HTMLElement>('[role="grid"] [role="row"][aria-selected="true"]');
    expect(selected).toHaveLength(1);
    expect(selected[0]?.tabIndex).toBe(0);
    expect(selected[0]?.textContent).toContain("e1");
    expect(dock.root.activeElement).toBe(dock.within.getByRole("tabpanel"));
  });

  it("states the model's reason, in plain text with no Show decision, when the log does not hold it", async () => {
    const { page, dock } = await openGuards([stored("e1", 1)]);
    await inAct(() => page.register("g1", element(), { state: "Allowed", decisionId: "from-the-server" }));
    await inAct(() => page.register("g2", element(), { state: "Allowed" }));
    await inAct(() => Promise.resolve());
    const tab = panel(dock.root);

    expect(byTestId(tab, "qadi-show-decision")).toHaveLength(0);
    expect(byTestId(tab, "qadi-instance-no-decision").map((note) => note.textContent)).toEqual([
      "not in this log: evicted or not yet arrived",
      "this gate reported no decision id",
    ]);
  });

  it("states that a failed gate failed, and a gate being re-checked is re-checking, with no decision to show", async () => {
    const { page, dock } = await openGuards();
    await inAct(() => page.register("g1", element(), { state: "Failed" }));
    await inAct(() => page.register("g2", element(), { state: "Rechecking" }));
    await inAct(() => Promise.resolve());

    expect(byTestId(panel(dock.root), "qadi-instance-no-decision").map((note) => note.textContent)).toEqual(["failed", "re-checking"]);
  });
});

describe("a guard the lens cannot outline (DVISL-07)", () => {
  it("lists an Effect UI gate with the lens's reason, disables highlight, and draws no box for it under the lens", async () => {
    const { page, dock } = await openGuards();
    await inAct(() => page.register("ui", undefined, { binding: "effect-ui", state: "Allowed" }));
    await inAct(() => Promise.resolve());
    const tab = panel(dock.root);

    expect(byTestId(tab, "qadi-instance-unlocatable")[0]?.textContent).toBe(HEADLESS_REASON);
    const highlight = byTestId(tab, "qadi-highlight")[0];
    if (highlight === undefined) throw new Error("no highlight button");
    expect(highlight.textContent).toBe("highlight 0");
    expect(highlight.getAttribute("aria-disabled")).toBe("true");
    expect(highlight.getAttribute("title")).toBe("none of these guards has an element to point at");

    await inAct(() => highlight.click());
    await inAct(() => dock.within.getByRole("button", "Lens").click());

    expect(document.body.querySelectorAll(".qd-lens-host").length).toBe(1);
    expect(document.body.querySelector(".qd-lens-host")?.shadowRoot?.querySelectorAll(".qd-lens-box").length).toBe(0);
  });

  it("shows a gate inside a closed shadow root its own reason, never the headless one", async () => {
    const { page, dock } = await openGuards();
    await inAct(() => page.register("closed", insideClosedRoot(), { state: "Allowed" }));
    await inAct(() => Promise.resolve());

    expect(byTestId(panel(dock.root), "qadi-instance-unlocatable")[0]?.textContent).toBe(CLOSED_ROOT_REASON);
  });

  it("does not mark a locatable gate unlocatable, and counts only it in highlight", async () => {
    const { page, dock } = await openGuards();
    await inAct(() => page.register("here", element(), { state: "Allowed" }));
    await inAct(() => page.register("ui", undefined, { binding: "effect-ui" }));
    await inAct(() => Promise.resolve());
    const tab = panel(dock.root);

    expect(byTestId(tab, "qadi-instance-unlocatable")).toHaveLength(1);
    const highlight = byTestId(tab, "qadi-highlight")[0];
    expect(highlight?.textContent).toBe("highlight 1");
    expect(highlight?.hasAttribute("aria-disabled")).toBe(false);
  });
});

describe("the Guards tab names each guard's treatment (INV-QD-006, ADR-QD-242)", () => {
  it("names each guard's treatment, and shows an unknown state as itself", async () => {
    const policy = asked[0]?.policy;
    if (policy === undefined) throw new Error("no policy");
    const dock = await inAct(() =>
      mountDock({
        gates: gatesProp([gate(policy, { id: "a", state: "Failed" }), skewedState(gate(policy, { id: "b" }), "Suspended")]),
        questions: () => asked,
        source: sourceOf([]),
      }),
    );
    await inAct(() => dock.within.getByRole("button", /^Qadi devtools/).click());
    await inAct(() => dock.model.dock.setTab("questions"));

    const states = byTestId(panel(dock.root), "qadi-instance-state");
    expect(states.map((one) => [one.textContent, one.dataset["treatment"]])).toEqual([
      ["Failed", "Error"],
      ["Suspended", "Unrecognised"],
    ]);
  });
});
