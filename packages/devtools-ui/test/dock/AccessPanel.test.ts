/**
 * The Access tab's frame through the mounted dock (ADR-QD-248, BEH-QD-1022).
 *
 * The layout's decision is pinned in `test/state/AccessView.test.ts`; these tests pin what the mounted panel paints from it:
 * the tab's place in the list, and the empty card's three sentences, which are the model's words and nothing else.
 */
import { describe, expect, it } from "vitest";
import { hasPermission, permission } from "@qadi/core";
import { dockText, matrixText } from "@qadi/devtools";
import { accessDock, askEditOfDoc, askReadOfDoc, gatedCatalogue, gatedPorts, named, one, press, runMatrix } from "../support/accessFixtures.ts";
import { goTo, openDock } from "../support/fixtures.ts";
import { mountDock, nameOf } from "../support/mountDock.ts";
import type { MountedDock } from "../support/mountDock.ts";
import { inAct } from "./act.ts";

const tabNames = (dock: MountedDock): ReadonlyArray<string> =>
  dock.within.queryAllByRole("tab").map((tab) => nameOf(dock.root, tab));

describe("the Access tab (ADR-QD-248, BEH-QD-1022)", () => {
  it("sits between Pins and Sandbox", async () => {
    const dock = await inAct(() => mountDock());
    await openDock(dock);

    expect(tabNames(dock).slice(-4)).toEqual(["Pins", "Access", "Sandbox", "Guards"]);
  });

  it("says in its three sentences that there is no policy to ask about, with no toolbar and no grid", async () => {
    const dock = await inAct(() => mountDock());
    await openDock(dock);
    await goTo(dock, /^Access/);

    const panel = dock.within.getByRole("tabpanel", "Access");
    const card = panel.querySelector("[data-testid=qadi-access-empty]");
    expect(card?.querySelector(".qd-card-title")?.textContent).toBe("No policy to ask about.");
    expect(card?.querySelector(".qd-card-body")?.textContent).toBe(matrixText.empty.body);
    expect(card?.querySelector(".qd-card-fix")?.textContent).toBe(matrixText.empty.fix);
    expect(card?.className).toContain("qd-card--empty");
    expect(panel.querySelector("table, [role=grid], [role=toolbar], button")).toBeNull();
  });

  it("draws no empty card once the catalogue names a policy", async () => {
    const dock = await inAct(() =>
      mountDock({ catalogue: { policies: { read: hasPermission(permission("doc", "read")) }, roles: [] } }),
    );
    await openDock(dock);
    await goTo(dock, /^Access/);

    expect(dock.within.getByRole("tabpanel", "Access").querySelector("[data-testid=qadi-access-empty]")).toBeNull();
  });
});

describe("the Matrix view's tracer: ask, read the cost, run, read the summary (ADR-QD-248, BEH-QD-1030, DVEXR-01)", () => {
  it("fills the question, states the cost before the button, and a press holds 2 cells with what they were measured under", async () => {
    const dock = await accessDock();
    await askEditOfDoc(dock);

    const plan = one(dock, "qadi-access-plan");
    const run = one(dock, "qadi-access-run-button");
    expect(plan?.textContent).toBe(
      "Run: 2 candidates × 1 action × 1 resource = 2 evaluations, no I/O. Source: fixtures, because no snapshot is held.",
    );
    // The cost is read before the button that incurs it, never after it.
    expect(plan !== null && run !== null && (plan.compareDocumentPosition(run) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0).toBe(true);
    expect(one(dock, "qadi-access-question")?.textContent).toBe("Matrix for docsEdit on doc-1");
    // Nothing is evaluated until the press.
    expect(one(dock, "qadi-matrix-summary")).toBeNull();
    expect(one(dock, "qadi-access-no-result")?.textContent).toBe(matrixText.noResult);

    await runMatrix(dock);

    expect(one(dock, "qadi-matrix-summary")?.textContent).toBe("2 cells: 1 allowed, 1 denied.");
    const lines = Array.from(dock.root.querySelectorAll("[data-testid=qadi-matrix-line]")).map((line) => line.textContent);
    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatch(/^Measured under: fixtures, run at \d\d:\d\d:\d\d, no faults\.$/);
    expect(one(dock, "qadi-access-no-result")).toBeNull();
  });
});

describe("the run row and the result head in each state (ADR-QD-248, BEH-QD-1030)", () => {
  const sentence = (dock: MountedDock, id: string): string => one(dock, id)?.textContent ?? "";

  it("states what is missing, disables the run button and describes it with that sentence, inside the dock's own root", async () => {
    const dock = await accessDock();

    expect(sentence(dock, "qadi-access-plan")).toBe(matrixText.notReady(["action", "resource"]));
    const run = one(dock, "qadi-access-run-button");
    expect(run?.getAttribute("aria-disabled")).toBe("true");
    const describedBy = run?.getAttribute("aria-describedby") ?? "";
    expect(describedBy).not.toBe("");
    expect(dock.root.getElementById(describedBy)).toBe(one(dock, "qadi-access-plan"));

    // A press on a disabled button asks for nothing.
    await press(run);
    expect(dock.model.matrix.getSnapshot().state._tag).toBe("Idle");
  });

  it("refuses a question too large to run, in the plan sentence, and disables the button", async () => {
    const dock = await accessDock();
    await inAct(() => {
      const { draft } = dock.model.matrix.getSnapshot();
      dock.model.matrix.setQuestion({ ...draft, actions: ["read"], resources: Array.from({ length: 2001 }, (_, at) => ({ id: `r${String(at)}` })) });
    });

    expect(sentence(dock, "qadi-access-plan")).toContain("evaluations; the dock runs at most 2,000.");
    expect(one(dock, "qadi-access-plan")?.className).toContain("qd-ink--error");
    expect(one(dock, "qadi-access-run-button")?.getAttribute("aria-disabled")).toBe("true");
  });

  it("marks `Live` aria-disabled with the model's reason when the host gave no ports, and choosing it changes nothing", async () => {
    const dock = await accessDock();
    const live = one(dock, "qadi-access-source-Live");

    expect(live?.getAttribute("aria-disabled")).toBe("true");
    expect(live?.getAttribute("title")).not.toBe("");
    await press(live);
    expect(dock.model.matrix.getSnapshot().source.chosen).toBe("Fixtures");
    expect(one(dock, "qadi-access-source-Fixtures")?.getAttribute("aria-pressed")).toBe("true");
    expect(live?.getAttribute("aria-pressed")).toBe("false");
  });

  it("offers `Run matrix live` with the port-call plan once Live is chosen, and holds the form open until a run starts", async () => {
    const { ports } = gatedPorts();
    const dock = await accessDock({ catalogue: gatedCatalogue, ports });
    await askReadOfDoc(dock);
    await press(one(dock, "qadi-access-source-Live"));

    expect(one(dock, "qadi-access-source-Live")?.getAttribute("aria-pressed")).toBe("true");
    expect(one(dock, "qadi-access-run-button")?.textContent).toBe(dockText.matrix.run(true));
    expect(sentence(dock, "qadi-access-plan")).toMatch(/^Run live: 1 candidate × 1 action × 1 resource = 1 evaluation\. It reaches the host's ports: at most \d+ port calls?\.$/);
    expect(one(dock, "qadi-access-form")).not.toBeNull();
  });

  it("shows the progress and `Stop matrix` while running, then a stopped run's sentence with the `partial` tag; the form closes with the run and `Edit question` reopens it", async () => {
    const { ports } = gatedPorts();
    const dock = await accessDock({ catalogue: gatedCatalogue, ports });
    await askReadOfDoc(dock);
    await press(one(dock, "qadi-access-source-Live"));
    await press(one(dock, "qadi-access-run-button"));

    expect(one(dock, "qadi-access-form")).toBeNull();
    expect(sentence(dock, "qadi-access-progress")).toBe(matrixText.running({ done: 0, total: 1 }));
    expect(one(dock, "qadi-access-run-button")?.getAttribute("aria-disabled")).toBe("true");
    expect(one(dock, "qadi-access-run-button")?.getAttribute("aria-describedby")).toBe(one(dock, "qadi-access-progress")?.id);

    await press(one(dock, "qadi-access-stop"));

    expect(one(dock, "qadi-access-stop")).toBeNull();
    expect(sentence(dock, "qadi-access-outcome")).toBe(matrixText.stopped({ done: 0, total: 1 }));
    expect(Array.from(dock.root.querySelectorAll("[data-testid=qadi-matrix-tag]")).map((tag) => tag.textContent)).toEqual([dockText.matrix.partial]);
    // The choice of Live was for that run, and a stopped Live run answers for its source as a finished one does, so it is not stale.
    expect(Array.from(dock.root.querySelectorAll("[data-testid=qadi-matrix-line]")).map((line) => line.textContent)).not.toContain(matrixText.stale(["source"]));
    expect(one(dock, "qadi-access-form")).toBeNull();
    // The stopped result draws its grid: the one cell the run never reached reads not run, and a press selects nothing.
    const cells = Array.from(dock.root.querySelectorAll("[role=gridcell]"));
    expect(cells.map((cell) => cell.querySelector(".qd-matrix-mark")?.textContent)).toEqual([matrixText.cell({ _tag: "NotRun" }).tag]);
    expect(cells[0]?.getAttribute("aria-disabled")).toBe("true");
    await press(dock.root.querySelector<HTMLElement>("[role=gridcell]"));
    expect(cells[0]?.getAttribute("aria-selected")).toBe("false");
    expect(one(dock, "qadi-matrix-pane-none")).not.toBeNull();

    await press(named(dock, dockText.access.editQuestion(false)));
    expect(one(dock, "qadi-access-form")).not.toBeNull();
    expect(named(dock, dockText.access.editQuestion(true)).getAttribute("aria-expanded")).toBe("true");
  });

  it("marks a held result stale, with its tag and line, once the question moves on, and states no incomplete line for a fully answered one", async () => {
    const dock = await accessDock();
    await askEditOfDoc(dock);
    await runMatrix(dock);
    expect(dock.root.querySelectorAll("[data-testid=qadi-matrix-tag]").length).toBe(0);

    await inAct(() => {
      const { draft } = dock.model.matrix.getSnapshot();
      dock.model.matrix.setQuestion({ ...draft, actions: [...draft.actions, "read"] });
    });

    const tags = Array.from(dock.root.querySelectorAll("[data-testid=qadi-matrix-tag]")).map((tag) => tag.textContent);
    expect(tags).toEqual([dockText.matrix.stale]);
    const lines = Array.from(dock.root.querySelectorAll("[data-testid=qadi-matrix-line]")).map((line) => line.textContent);
    expect(lines.at(-1)).toBe(matrixText.stale(["question"]));
    expect(lines.some((line) => line?.includes("incomplete"))).toBe(false);
  });
});
