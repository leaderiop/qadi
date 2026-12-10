/**
 * The Access tab's frame through the mounted dock (ADR-QD-248, BEH-QD-1022).
 *
 * The layout's decision is pinned in `test/state/AccessView.test.ts`; these tests pin what the mounted panel paints from it:
 * the tab's place in the list, and the empty card's three sentences, which are the model's words and nothing else.
 */
import { describe, expect, it } from "vitest";
import { hasPermission, permission } from "@qadi/core";
import { matrixText } from "@qadi/devtools";
import { accessDock, askEditOfDoc, one, runMatrix } from "../support/accessFixtures.ts";
import { goTo, openDock } from "../support/fixtures.ts";
import { mountDock, nameOf } from "../support/mountDock.ts";
import type { MountedDock } from "../support/mountDock.ts";
import { inAct } from "./act.ts";

const tabNames = (dock: MountedDock): ReadonlyArray<string> =>
  dock.within.queryAllByRole("tab").map((tab) => nameOf(dock.root, tab));

describe("the Access tab (ADR-QD-248, BEH-QD-1022)", () => {
  it("sits between Pins and Guards", async () => {
    const dock = await inAct(() => mountDock());
    await openDock(dock);

    expect(tabNames(dock).slice(-3)).toEqual(["Pins", "Access", "Guards"]);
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
