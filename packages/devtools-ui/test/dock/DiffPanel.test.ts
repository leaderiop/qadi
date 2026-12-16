/**
 * The Diff view of the Policies tab through the mounted dock (ADR-QD-247, DVPOL-03, BEH-QD-1009).
 *
 * The layout's decisions are pinned in `test/state/DiffView.test.ts`; these tests pin what the mounted panel paints from
 * them, the commands it forwards, where focus goes and what it announces.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { anyOf, hasRole, labeled } from "@qadi/core";
import { dockText, policyDiffText } from "@qadi/devtools";
import { inAct } from "./act.ts";
import { button, holdDraft, loaded, one, policiesDock, press, runDiff, widened } from "../support/diffFixtures.ts";
import { decisionRecord, goTo, mountOpen } from "../support/fixtures.ts";
import type { MountedDock } from "../support/mountDock.ts";

afterEach(() => vi.unstubAllGlobals());

/** Holds every animation frame the diff's chunked run asks for until the test releases them. */
const holdFrames = () => {
  const held = new Map<number, FrameRequestCallback>();
  let next = 1;
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback): number => {
    const id = next;
    next += 1;
    held.set(id, callback);
    return id;
  });
  vi.stubGlobal("cancelAnimationFrame", (id: number): void => void held.delete(id));
  return {
    release: (): Promise<void> =>
      inAct(() => {
        for (const [id, callback] of held) {
          held.delete(id);
          callback(0);
        }
      }),
  };
};

const polite = (dock: MountedDock): string => dock.root.querySelector("[role=status]")?.textContent ?? "";

/** A dock with the draft held, the Diff view open and the diff session's frames held. */
const heldRun = async () => {
  const dock = await policiesDock();
  await holdDraft(dock, widened);
  await press(button(dock, dockText.diff.diff));
  return { dock, frames: holdFrames() };
};

describe("the Diff view (ADR-QD-247, DVPOL-03)", () => {
  // The tracer: from the segment to a widening whose two explanations are open.
  it("a draft that lets a pinned subject in: Diff, Run the diff, one widening with the summary focused, and both explanations", async () => {
    const dock = await policiesDock();
    await holdDraft(dock, widened);

    await press(button(dock, dockText.diff.diff));
    expect(button(dock, dockText.diff.diff).getAttribute("aria-pressed")).toBe("true");
    expect(one(dock, "qadi-diff-base")?.textContent).toContain("Comparing the draft (pasted) with docsEdit#");
    expect(one(dock, "qadi-diff-plan")?.textContent).toContain("no I/O.");

    await press(button(dock, dockText.diff.run));
    await inAct(() => vi.waitFor(() => expect(one(dock, "qadi-diff-summary")).not.toBeNull()));

    const state = dock.model.policyDiff.getSnapshot();
    if (state._tag !== "Done") throw new Error(`expected Done, read ${state._tag}`);
    const summary = one(dock, "qadi-diff-summary");
    expect(summary?.textContent).toBe(policyDiffText.summary({ widenings: 1, narrowings: 0, failures: 0, evaluated: state.diff.evaluated }));
    expect(summary?.textContent).toMatch(/^1 widening, 0 narrowings and 0 failures among \d+ questions?\.$/);
    expect(dock.root.activeElement).toBe(summary);

    const [row] = Array.from(dock.root.querySelectorAll<HTMLElement>("[data-testid=qadi-diff-row]"));
    expect(row?.textContent).toContain("Newly allowed: read on no resource, through ");
    expect(row?.textContent).toContain("Reaches carol (Simulator) and any subject holding role contractor.");

    await press(button(dock, dockText.diff.explanations(false)));
    const columns = Array.from(dock.root.querySelectorAll<HTMLElement>("[data-testid=qadi-diff-column]"));
    expect(columns.map((column) => column.querySelector(".qd-compare-head")?.textContent)).toEqual([dockText.diff.loaded, dockText.diff.draft]);
    expect(columns.every((column) => column.querySelector("[data-testid=qadi-node]") !== null)).toBe(true);
    // The loaded side denied carol and the draft allowed her: each tree is its own policy's trace.
    expect(columns[0]?.querySelector("[data-status=Denied]")).not.toBeNull();
    expect(columns[1]?.querySelector("[data-status=Allowed]")).not.toBeNull();
  });

  it("while Diff is unavailable the segment names why beside it and does nothing when pressed", async () => {
    const dock = await policiesDock();
    const diff = button(dock, dockText.diff.diff);
    const reason = one(dock, "qadi-diff-reason");

    expect(diff.getAttribute("aria-disabled")).toBe("true");
    expect(reason?.textContent).toBe(dockText.diff.unavailable.visible);
    // The reason, then how to make Diff available, one description carrier and no `title` (P-IN-05).
    const [first, second, ...rest] = (diff.getAttribute("aria-describedby") ?? "").split(" ");
    expect(first).toBe(reason?.id);
    expect(rest).toEqual([]);
    const remedy = dock.root.getElementById(second ?? "");
    expect(remedy?.textContent).toBe(dockText.diff.unavailable.remedy);
    expect(remedy?.getAttribute("aria-hidden")).toBe("true");
    expect(remedy?.classList.contains("qd-visually-hidden")).toBe(true);
    expect(diff.hasAttribute("title")).toBe(false);
    // The reason sits in the segment's own group, so a narrow toolbar cannot wrap it away from its button.
    expect(reason?.parentElement).toBe(diff.closest(".qd-explorer-group"));
    await press(diff);
    expect(diff.getAttribute("aria-pressed")).toBe("false");
    expect(one(dock, "qadi-diff")).toBeNull();

    await holdDraft(dock, widened);
    expect(diff.getAttribute("aria-disabled")).toBeNull();
    expect(diff.getAttribute("title")).toBeNull();
    expect(one(dock, "qadi-diff-reason")).toBeNull();
  });

  it("keeps the simplify sentence's whole text in its title, in a group of its own", async () => {
    const dock = await policiesDock();
    const sentence = one(dock, "qadi-simplify-effect");
    expect(sentence?.getAttribute("title")).toBe(sentence?.textContent);
    expect(sentence?.closest(".qd-explorer-group")).not.toBe(button(dock, dockText.diff.diff).closest(".qd-explorer-group"));
  });

  it("Identical says there is nothing to compare and offers no run", async () => {
    const dock = await policiesDock();
    await holdDraft(dock, widened);
    await press(button(dock, dockText.diff.diff));
    await holdDraft(dock, loaded);

    expect(one(dock, "qadi-diff-identical")?.textContent).toBe(policyDiffText.identical);
    expect(one(dock, "qadi-diff-run")).toBeNull();
    expect(one(dock, "qadi-diff-plan")).toBeNull();
  });

  it("Running says how far it got with the run disabled and a stop; Stop the diff returns focus to the run and announces the cancel", async () => {
    const { dock } = await heldRun();
    const run = button(dock, dockText.diff.run);
    await press(run);
    // The chunk runs, states its count and waits on the held frame.
    const finished = () => {
      const now = dock.model.policyDiff.getSnapshot();
      return now._tag === "Running" && now.done > 0 ? now : undefined;
    };
    await inAct(() => vi.waitFor(() => expect(finished()).toBeDefined()));
    const state = finished();
    if (state === undefined) throw new Error("expected a Running diff with a finished chunk");
    expect(one(dock, "qadi-diff-status")?.textContent).toBe(policyDiffText.running(state.done, state.total));
    expect(run.getAttribute("aria-disabled")).toBe("true");
    expect(one(dock, "qadi-diff-plan")).toBeNull();
    await press(run);
    expect(dock.model.policyDiff.getSnapshot()._tag).toBe("Running");

    await press(button(dock, dockText.diff.stop));
    expect(dock.model.policyDiff.getSnapshot()._tag).toBe("Cancelled");
    expect(one(dock, "qadi-diff-status")?.textContent).toBe(policyDiffText.cancelled(state.done, state.total));
    // The pairs that finished are read at the stop, so the partial lists are there with the counts.
    expect(one(dock, "qadi-diff-widenings")).not.toBeNull();
    expect(dock.root.activeElement).toBe(button(dock, dockText.diff.run));
    expect(polite(dock)).toBe(policyDiffText.cancelledAnnouncement);

    const tags = Array.from(dock.root.querySelectorAll(".qd-diff-partial")).map((tag) => tag.textContent);
    expect(tags).toEqual([policyDiffText.partial, policyDiffText.partial, policyDiffText.partial]);
    expect(one(dock, "qadi-diff-limits")).not.toBeNull();
  });

  it("a diff that ends after focus left its panel leaves focus where it went, and is still announced (ledger L-105)", async () => {
    const { dock, frames } = await heldRun();
    button(dock, dockText.diff.run).focus();
    await press(button(dock, dockText.diff.run));
    const section = dock.within.getByRole("tab", /^Policies/);
    section.focus();
    expect(dock.root.activeElement).toBe(section);

    await inAct(() =>
      vi.waitFor(async () => {
        await frames.release();
        expect(dock.model.policyDiff.getSnapshot()._tag).toBe("Done");
      }),
    );

    expect(one(dock, "qadi-diff-summary")).not.toBeNull();
    expect(dock.root.activeElement).toBe(section);
    expect(polite(dock)).toBe(one(dock, "qadi-diff-summary")?.textContent);
  });

  it("a diff that ends after its panel unmounted is still announced as its summary, once", async () => {
    const { dock, frames } = await heldRun();
    await press(button(dock, dockText.diff.run));
    await goTo(dock, /^Pins/);
    expect(one(dock, "qadi-diff")).toBeNull();
    expect(polite(dock)).toBe("");

    await inAct(() =>
      vi.waitFor(async () => {
        await frames.release();
        expect(dock.model.policyDiff.getSnapshot()._tag).toBe("Done");
      }),
    );

    const state = dock.model.policyDiff.getSnapshot();
    if (state._tag !== "Done") throw new Error(`expected Done, read ${state._tag}`);
    expect(polite(dock)).toBe(policyDiffText.summary({ widenings: 1, narrowings: 0, failures: 0, evaluated: state.diff.evaluated }));
  });

  it("a run another caller started owes no announcement: only a press on Run the diff does", async () => {
    const dock = await policiesDock();
    await holdDraft(dock, widened);
    await press(button(dock, dockText.diff.diff));
    await inAct(() => dock.model.policyDiff.run());
    await inAct(() => vi.waitFor(() => expect(dock.model.policyDiff.getSnapshot()._tag).toBe("Done")));

    expect(polite(dock)).toBe("");
  });

  it("RunFailed says the diff could not finish, keeps the run enabled and announces it", async () => {
    const dock = await policiesDock();
    await holdDraft(dock, widened);
    await press(button(dock, dockText.diff.diff));
    vi.stubGlobal("requestAnimationFrame", (): number => {
      throw new Error("no frames");
    });

    await press(button(dock, dockText.diff.run));
    await inAct(() => vi.waitFor(() => expect(dock.model.policyDiff.getSnapshot()._tag).toBe("RunFailed")));

    expect(one(dock, "qadi-diff-status")?.textContent).toBe(policyDiffText.runFailed("Defect"));
    expect(button(dock, dockText.diff.run).getAttribute("aria-disabled")).toBeNull();
    expect(one(dock, "qadi-diff-summary")).toBeNull();
    expect(polite(dock)).toBe(policyDiffText.runFailed("Defect"));
  });

  it("a finished run is announced as its summary, and the limits stay under the lists", async () => {
    const dock = await policiesDock();
    await holdDraft(dock, widened);
    await runDiff(dock);

    expect(polite(dock)).toBe(one(dock, "qadi-diff-summary")?.textContent);
    expect(one(dock, "qadi-diff-limits")?.querySelector(".qd-insp-heading")?.textContent).toBe(policyDiffText.limitsHeading);
    // The plan is said before the run and never after it.
    expect(one(dock, "qadi-diff-plan")).toBeNull();
  });

  it("a result whose questions moved since it ran says how many, keeps its lists, and leaves the run enabled for a re-run", async () => {
    const dock = await policiesDock();
    await holdDraft(dock, widened);
    await runDiff(dock);
    expect(one(dock, "qadi-diff-stale")).toBeNull();

    await inAct(() => dock.model.simulation.edit({ subject: { id: "dave", roles: ["contractor"] }, action: "write" }));

    const state = dock.model.policyDiff.getSnapshot();
    if (state._tag !== "Done") throw new Error(`expected a kept result, read ${state._tag}`);
    expect(state.stale).toBeGreaterThan(0);
    expect(one(dock, "qadi-diff-stale")?.textContent).toBe(policyDiffText.stale(state.stale));
    expect(one(dock, "qadi-diff-widenings")).not.toBeNull();
    expect(button(dock, dockText.diff.run).getAttribute("aria-disabled")).toBeNull();

    // A re-run reads the current questions and the line goes.
    await press(button(dock, dockText.diff.run));
    await inAct(() => vi.waitFor(() => expect(dock.model.policyDiff.getSnapshot()).toMatchObject({ _tag: "Done", stale: 0 })));
    expect(one(dock, "qadi-diff-stale")).toBeNull();
  });

  it("shows the changed nodes behind a disclosure with its note", async () => {
    const dock = await policiesDock();
    await holdDraft(dock, widened);
    await runDiff(dock);
    const state = dock.model.policyDiff.getSnapshot();
    if (state._tag !== "Done") throw new Error(`expected Done, read ${state._tag}`);

    const nodes = one(dock, "qadi-diff-nodes");
    expect(nodes?.querySelector("button")?.textContent).toBe(dockText.diff.changedNodes(false, state.diff.structural.length));
    expect(nodes?.querySelector("ul")).toBeNull();
    await press(button(dock, dockText.diff.changedNodes(false, state.diff.structural.length)));
    expect(nodes?.querySelectorAll("li").length).toBe(state.diff.structural.length);
    expect(nodes?.textContent).toContain(policyDiffText.changedNodesNote);
  });

  it("dropping the draft while Diff is shown returns the view to Tree and focus to the tabpanel", async () => {
    const dock = await policiesDock();
    await holdDraft(dock, widened);
    await press(button(dock, dockText.diff.diff));
    await inAct(() => button(dock, dockText.diff.run).focus());
    expect(dock.root.activeElement).toBe(button(dock, dockText.diff.run));

    await inAct(() => dock.model.explorer.choose(loaded));

    expect(button(dock, dockText.diff.tree).getAttribute("aria-pressed")).toBe("true");
    expect(one(dock, "qadi-diff")).toBeNull();
    expect(dock.root.activeElement).toBe(dock.root.querySelector("[role=tabpanel]"));
  });

  it("a Diff view that leaves on its own does not take the focus the host page holds", async () => {
    const dock = await policiesDock();
    await holdDraft(dock, widened);
    await press(button(dock, dockText.diff.diff));
    const field = document.createElement("input");
    document.body.appendChild(field);
    try {
      await inAct(() => field.focus());
      expect(document.activeElement).toBe(field);

      // Dropping the draft returns the view to Tree with nobody pressing anything in the dock.
      await inAct(() => dock.model.explorer.choose(loaded));

      expect(one(dock, "qadi-diff")).toBeNull();
      expect(document.activeElement).toBe(field);
    } finally {
      field.remove();
    }
  });

  it("two revisions of one name list the earlier ones newest first, and choosing one returns to its plan", async () => {
    const revision = (role: string) => labeled("docs.edit", anyOf([hasRole("editor"), hasRole(role)]));
    const records = [
      decisionRecord({ evaluationId: "r1", at: 1, policy: revision("a") }),
      decisionRecord({ evaluationId: "r2", at: 2, policy: revision("b") }),
      decisionRecord({ evaluationId: "r3", at: 3, policy: revision("c") }),
    ];
    const dock = await mountOpen(records);
    await goTo(dock, /^Policies/);
    // The rail names one label three times, so each row carries its own short revision under the name (NEW-15).
    const lines = Array.from(dock.root.querySelectorAll("[data-testid=qadi-policy-rail-item]")).map(
      (item) => item.querySelector("[data-testid=qadi-policy-rail-revision]")?.textContent,
    );
    expect(lines).toHaveLength(3);
    expect(lines.every((line) => line !== undefined && /^#[0-9a-f]{8}$/.test(line))).toBe(true);
    expect(new Set(lines).size).toBe(3);
    await inAct(() => dock.model.explorer.choose(revision("c")));
    await press(button(dock, dockText.diff.diff));

    const planned = dock.model.policyDiff.getSnapshot();
    if (planned._tag !== "Planned" || planned.base._tag !== "Revisions") throw new Error("expected a planned revisions diff");
    const { earlier, older, name } = planned.base;
    expect(earlier.length).toBe(2);
    const select = one(dock, "qadi-diff-compare");
    if (!(select instanceof HTMLSelectElement)) throw new Error("expected the Compare with select");
    expect(Array.from(select.options).map((option) => option.value)).toEqual(earlier);
    expect(Array.from(select.options).map((option) => option.textContent)).toEqual(earlier.map((hash) => `${name}#${hash}`));
    expect(select.value).toBe(older);
    expect(select.closest("label")?.textContent).toContain(dockText.diff.compareWith);

    const other = earlier.find((hash) => hash !== older) ?? "";
    await inAct(() => {
      Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "value")?.set?.call(select, other);
      select.dispatchEvent(new Event("change", { bubbles: true }));
    });
    const chosen = dock.model.policyDiff.getSnapshot();
    expect(chosen._tag).toBe("Planned");
    expect(chosen._tag === "Planned" && chosen.base._tag === "Revisions" ? chosen.base.older : "").toBe(other);
    expect(one(dock, "qadi-diff-base")?.textContent).toContain(`the earlier revision ${name}#${other}`);
  });

  it("a row reaching more than eight subjects names eight and how many more, and Show all names the rest", async () => {
    const dock = await policiesDock();
    await inAct(() => {
      for (let index = 0; index < 9; index += 1) {
        dock.model.simulation.edit({ subject: { id: `s${String(index)}`, roles: ["contractor"] }, action: "read" });
        dock.model.pins.pinSimulator();
      }
    });
    await holdDraft(dock, widened);
    await runDiff(dock);

    const affected = one(dock, "qadi-diff-affected");
    const total = Number(/^Show all (\d+) subjects$/.exec(affected?.querySelector("button")?.textContent ?? "")?.[1]);
    expect(total).toBeGreaterThan(8);
    expect(affected?.querySelector("span")?.textContent).toContain(`and ${String(total - 8)} more.`);
    expect(affected?.querySelector("button")?.getAttribute("aria-expanded")).toBe("false");

    await press(button(dock, dockText.diff.subjects(false, total)));
    expect(affected?.querySelector("span")?.textContent).not.toContain(" more.");
    expect(affected?.querySelector("button")?.textContent).toBe(dockText.diff.subjects(true, total));
    expect(affected?.querySelector("button")?.getAttribute("aria-expanded")).toBe("true");
  });
});
