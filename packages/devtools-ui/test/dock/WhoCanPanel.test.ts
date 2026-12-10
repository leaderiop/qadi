/**
 * The Access tab's Who can view, drawn through the real renderer over the model's `whoCan` session (ADR-QD-248, BEH-QD-1027,
 * BEH-QD-1030, DVEXR-02): a granted viewer runs who can end to end, the limits of the answer precede the lists in the
 * document, and each row reads as the model words it.
 */
import { describe, expect, it, vi } from "vitest";
import { makeSubject, permission, permissionKey } from "@qadi/core";
import { dockText, whoCanText } from "@qadi/devtools";
import { inAct } from "./act.ts";
import { accessDock, named, one, press } from "../support/accessFixtures.ts";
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
