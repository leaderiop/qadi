/**
 * The Access tab's Who can view, drawn through the real renderer over the model's `whoCan` session (ADR-QD-248, BEH-QD-1027,
 * BEH-QD-1030, DVEXR-02): a granted viewer runs who can end to end, the limits of the answer precede the lists in the
 * document, and each row reads as the model words it.
 */
import * as Effect from "effect/Effect";
import { afterEach, describe, expect, it, vi } from "vitest";
import { makeSubject, permission, permissionKey } from "@qadi/core";
import { dockText, matrixText, whoCanText } from "@qadi/devtools";
import { inAct } from "./act.ts";
import { accessDock, named, one, press } from "../support/accessFixtures.ts";
import { BUTTON_LABELS } from "../../src/state/WhyNotView.ts";
import { grantedDock } from "../support/grants.ts";
import type { MountedDock } from "../support/mountDock.ts";

/** Writes the question: `edit` of `doc-1` for alice, who may edit, and bob, who may not. */
export const askWhoCan = (dock: MountedDock): Promise<void> =>
  inAct(() => {
    const { draft } = dock.model.matrix.getSnapshot();
    dock.model.matrix.setQuestion({
      ...draft,
      typed: [makeSubject({ id: "alice", permissions: [permissionKey(permission("docs", "edit"))] }), makeSubject({ id: "bob" })],
      actions: ["edit"],
      resources: [{ id: "doc-1" }],
    });
  });

/** Opens the Who can view, asks the question and runs it to a held answer. */
export const runWhoCan = async (dock: MountedDock): Promise<void> => {
  await press(named(dock, dockText.access.whoCanView));
  await askWhoCan(dock);
  await press(one(dock, "qadi-whocan-run-button"));
  await inAct(() => vi.waitFor(() => expect(one(dock, "qadi-whocan-summary")).not.toBeNull()));
};

describe("the Who can view", () => {
  it("runs end to end for a granted viewer and says the limits of the answer before the lists", async () => {
    const dock = await accessDock();
    await runWhoCan(dock);

    const limits = one(dock, "qadi-whocan-limits");
    const allowed = one(dock, "qadi-whocan-allowed");
    const denied = one(dock, "qadi-whocan-denied");
    const failed = one(dock, "qadi-whocan-failed");
    expect(limits?.querySelector(".qd-insp-heading")?.textContent).toBe(whoCanText.limitsHeading);
    for (const list of [allowed, denied, failed]) {
      if (list === null || limits === null) throw new Error("expected the limits panel and the list");
      // DOCUMENT_POSITION_FOLLOWING: the list comes after the limits panel.
      expect(limits.compareDocumentPosition(list) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    }
    // The limits panel is never a disclosure: it holds its heading and its lines, shown.
    expect(limits?.closest("details")).toBeNull();
    expect(limits?.hasAttribute("hidden")).toBe(false);
  });

  it("reads an allowed row as the candidate and the way in, and a denied row as its closest branch", async () => {
    const dock = await accessDock();
    await runWhoCan(dock);

    const sentences = (list: HTMLElement | null) =>
      Array.from(list?.querySelectorAll("[data-testid=qadi-whocan-sentence]") ?? []).map((node) => node.textContent ?? "");
    expect(sentences(one(dock, "qadi-whocan-allowed")).find((text) => text.startsWith("alice"))).toMatch(/^alice \(typed\) — via /);
    expect(sentences(one(dock, "qadi-whocan-denied")).find((text) => text.startsWith("bob"))).toMatch(/^bob \(typed\) — closest: /);
    const { state } = dock.model.whoCan.getSnapshot();
    if (state._tag !== "Held") throw new Error("expected a held answer");
    expect(one(dock, "qadi-whocan-summary")?.textContent).toBe(whoCanText.summary(state.answer));
  });
});

afterEach(() => vi.unstubAllGlobals());

const rowsOf = (dock: MountedDock, list: string): ReadonlyArray<HTMLElement> =>
  Array.from(dock.root.querySelectorAll<HTMLElement>(`[data-testid=qadi-whocan-${list}] [data-testid=qadi-whocan-row]`));

describe("a row's disclosure", () => {
  it("shows the explanation of the decision the row holds, which the row already held when it was shut", async () => {
    const dock = await accessDock();
    await runWhoCan(dock);
    const [bob] = rowsOf(dock, "denied").filter((row) => row.textContent?.includes("bob"));
    const button = bob?.querySelector<HTMLElement>("[data-testid=qadi-whocan-disclosure]") ?? null;
    expect([button?.textContent, bob?.querySelector("[data-testid=qadi-whocan-body]")]).toEqual([whoCanText.disclosure.show, null]);

    await press(button);

    const open = rowsOf(dock, "denied").filter((row) => row.textContent?.includes("bob"))[0];
    expect(open?.querySelector("[data-testid=qadi-matrix-explanation] [data-verdict]")?.getAttribute("data-verdict")).toBe("Deny");
    expect(open?.querySelector("[data-testid=qadi-whocan-disclosure]")?.textContent).toBe(whoCanText.disclosure.hide);
    expect(open?.querySelector("[data-testid=qadi-whocan-disclosure]")?.getAttribute("aria-expanded")).toBe("true");
  });

  it("marks the open row selected with the matrix cell's bar, and sets the candidate in the strong weight (UI review items 5 and 6)", async () => {
    const dock = await accessDock();
    await runWhoCan(dock);
    const bobRow = () => rowsOf(dock, "denied").filter((row) => row.textContent?.includes("bob"))[0];
    expect(bobRow()?.className).not.toContain("qd-whocan-row--selected");

    await press(bobRow()?.querySelector<HTMLElement>("[data-testid=qadi-whocan-disclosure]") ?? null);

    expect(bobRow()?.className).toContain("qd-whocan-row--selected");
    const strong = bobRow()?.querySelector("[data-testid=qadi-whocan-sentence] > .qd-strong");
    expect(strong?.textContent).toContain("bob");
    expect(bobRow()?.querySelector("[data-testid=qadi-whocan-sentence]")?.textContent?.startsWith(strong?.textContent ?? "?")).toBe(true);
  });
});

describe("Open in Simulator on a row seeds the question and evaluates nothing (BEH-QD-1027)", () => {
  it("fills the Simulator with the row's candidate and the view's action and resource, switches to its tab and holds no result", async () => {
    const dock = await accessDock();
    await runWhoCan(dock);
    const [first] = rowsOf(dock, "allowed");

    await press(first?.querySelector<HTMLElement>("[data-testid=qadi-whocan-open]") ?? null);

    const simulator = dock.model.simulation.getSnapshot();
    expect(dock.model.dock.getSnapshot().tab).toBe("simulator");
    expect(dock.root.activeElement).toBe(dock.within.getByRole("tabpanel"));
    expect(simulator.draft.action).toBe("edit");
    expect(simulator.draft.resource).toEqual({ id: "doc-1" });
    expect(simulator.run._tag).toBe("Idle");
  });
});

describe("the lists a run leaves empty and the controls it never offers", () => {
  it("states an empty list in the model's muted sentence, never an empty heading alone", async () => {
    const dock = await accessDock();
    await press(named(dock, dockText.access.whoCanView));
    await inAct(() => {
      const { draft, form } = dock.model.matrix.getSnapshot();
      dock.model.matrix.setQuestion({ ...draft, typed: [makeSubject({ id: "bob" })], off: form.choices.map(({ key }) => key), actions: ["edit"], resources: [{ id: "doc-1" }] });
    });
    await press(one(dock, "qadi-whocan-run-button"));
    await inAct(() => vi.waitFor(() => expect(one(dock, "qadi-whocan-summary")).not.toBeNull()));

    const { state } = dock.model.whoCan.getSnapshot();
    if (state._tag !== "Held") throw new Error("expected a held answer");
    expect(one(dock, "qadi-whocan-allowed-empty")?.textContent).toBe(whoCanText.emptyAllowed(state.answer));
    expect(one(dock, "qadi-whocan-failed-empty")?.textContent).toBe(whoCanText.emptyFailed);
    expect(one(dock, "qadi-whocan-denied-empty")).toBeNull();
    expect(rowsOf(dock, "allowed")).toEqual([]);
  });

  it("offers no copy, export or download of a list, only what a viewer reads", async () => {
    const dock = await accessDock();
    await runWhoCan(dock);
    const view = one(dock, "qadi-whocan");
    const words = Array.from(view?.querySelectorAll("button, a, [role=button]") ?? []).map((node) => node.textContent ?? "");

    expect(words.filter((word) => /copy|export|download|select/i.test(word))).toEqual([]);
    expect(view?.querySelector("a[download], textarea, pre")).toBeNull();
  });

  it("lists a directory subject the host gave, worded as a directory candidate", async () => {
    const dock = await grantedDock({ whoCan: true }, { subjects: { list: () => Effect.succeed([makeSubject({ id: "dora", permissions: [permissionKey(permission("docs", "edit"))] })]) } });
    await inAct(() => vi.waitFor(() => expect(dock.model.matrix.getSnapshot().directoryOffered).toBe(true)));
    await press(one(dock, "qadi-access-directory-load"));
    await inAct(() => vi.waitFor(() => expect(dock.model.matrix.getSnapshot().directory._tag).toBe("Loaded")));
    await press(named(dock, dockText.access.whoCanView));
    await askWhoCan(dock);
    await press(one(dock, "qadi-whocan-run-button"));
    await inAct(() => vi.waitFor(() => expect(one(dock, "qadi-whocan-summary")).not.toBeNull()));

    const sentences = rowsOf(dock, "allowed").map((row) => row.querySelector("[data-testid=qadi-whocan-sentence]")?.textContent ?? "");
    expect(sentences.some((text) => text.startsWith(matrixText.candidate({ _tag: "Directory", subject: makeSubject({ id: "dora" }), seenInLog: false })))).toBe(true);
  });
});

describe("remedies in a denied row's disclosure", () => {
  const openDenied = async (dock: MountedDock): Promise<HTMLElement | undefined> => {
    await runWhoCan(dock);
    const row = rowsOf(dock, "denied").find((one) => one.textContent?.includes("bob"));
    await press(row?.querySelector<HTMLElement>("[data-testid=qadi-whocan-disclosure]") ?? null);
    return rowsOf(dock, "denied").find((one) => one.querySelector("[data-testid=qadi-whocan-body]") !== null);
  };

  it("holds the remedies block for a viewer granted both, in a denied row only, and an allowed row never", async () => {
    const dock = await grantedDock({ whoCan: true, remedies: true });
    const denied = await openDenied(dock);
    expect(denied?.querySelector("[data-testid=qadi-whocan-remedies]")).not.toBeNull();

    const allowed = rowsOf(dock, "allowed")[0];
    await press(allowed?.querySelector<HTMLElement>("[data-testid=qadi-whocan-disclosure]") ?? null);
    expect(rowsOf(dock, "allowed")[0]?.querySelector("[data-testid=qadi-whocan-remedies]")).toBeNull();
  });

  it("stops the verification in flight when its Stop button is pressed (WR-B-03)", async () => {
    const dock = await grantedDock({ whoCan: true, remedies: true });
    await runWhoCan(dock);
    const stop = vi.spyOn(dock.model.whoCan, "stop");
    // A verification in flight: the row reads as running until the session is told to stop.
    let running = true;
    const real = dock.model.whoCan.remediesOf;
    vi.spyOn(dock.model.whoCan, "remediesOf").mockImplementation((candidate) =>
      running ? { key: "bob", progress: { done: 1, total: 3 }, report: undefined } : real(candidate),
    );
    stop.mockImplementation(() => {
      running = false;
    });
    const row = rowsOf(dock, "denied").find((one) => one.textContent?.includes("bob"));
    await press(row?.querySelector<HTMLElement>("[data-testid=qadi-whocan-disclosure]") ?? null);

    const block = one(dock, "qadi-whocan-remedies-run");
    const stopButton = Array.from(block?.querySelectorAll("button") ?? []).find((button) => button.textContent === BUTTON_LABELS.stopVerifying);
    expect(stopButton).toBeDefined();
    await press(stopButton ?? null);

    expect(stop).toHaveBeenCalledTimes(1);
  });

  it("holds no remedy element and no remedy word for a viewer the server refused remedies", async () => {
    const dock = await grantedDock({ whoCan: true, remedies: false });
    const denied = await openDenied(dock);

    expect(denied).toBeDefined();
    expect(one(dock, "qadi-whocan-remedies")).toBeNull();
    expect(dock.root.textContent ?? "").not.toMatch(/remed/i);
  });
});
