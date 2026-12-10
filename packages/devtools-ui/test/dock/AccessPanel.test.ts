/**
 * The Access tab's frame through the mounted dock (ADR-QD-248, BEH-QD-1022).
 *
 * The layout's decision is pinned in `test/state/AccessView.test.ts`; these tests pin what the mounted panel paints from it:
 * the tab's place in the list, and the empty card's three sentences, which are the model's words and nothing else.
 */
import { describe, expect, it } from "vitest";
import { hasPermission, permission } from "@qadi/core";
import { matrixText } from "@qadi/devtools";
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
