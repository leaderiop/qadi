/**
 * Coverage on the Policies tab through the mounted dock (ADR-QD-247, DVPOL-05, BEH-QD-1016).
 *
 * The row's layout is pinned in `test/state/CoverageView.test.ts`; these tests pin what the mounted panel paints from
 * it: the overlay on the tree with its words, the toggle that removes all of it, the row under the toolbar, the reset's
 * inline confirmation and where focus goes.
 */
import { describe, expect, it } from "vitest";
import { coverageText, dockText } from "@qadi/devtools";
import { inAct } from "./act.ts";
import { button, press } from "../support/diffFixtures.ts";
import { editorAllowed, one, policiesOver, rowsByPath } from "../support/coverageFixtures.ts";

const words = (row: HTMLElement | undefined): string | undefined => row?.querySelector(".qd-visually-hidden")?.textContent ?? undefined;

describe("coverage on the policy tree (ADR-QD-247, DVPOL-05)", () => {
  // The tracer: from the toggle to a shaded node and a hatched one, each with its words.
  it("Coverage on: the nodes a recorded decision reached are shaded with their words, the branch it never reached is hatched with its words", async () => {
    const dock = await policiesOver([editorAllowed()]);
    await press(button(dock, dockText.coverage.toggle));

    const rows = rowsByPath(dock);
    for (const path of ["$", "$.0", "$.0.0", "$.0.1"]) {
      const row = rows.get(path);
      expect(row?.classList.contains("qd-cov--reached"), path).toBe(true);
      expect(words(row), path).toBe("reached once this session");
      expect(row?.querySelector(".qd-cov-swatch")?.getAttribute("aria-hidden")).toBe("true");
      expect(row?.querySelector("[aria-hidden=true].qd-muted")?.textContent).toBe("×1");
    }
    const never = rows.get("$.1");
    expect(never?.classList.contains("qd-cov--unreached")).toBe(true);
    expect(never?.classList.contains("qd-cov--reached")).toBe(false);
    expect(words(never)).toBe("not reached this session");
    expect(never?.textContent).not.toContain("×");
    // Coverage is not a verdict: the explorer still states none (INV-QD-041).
    expect(dock.root.querySelector("[data-status]")).toBeNull();
    expect(dock.root.querySelector(".qd-node-mark")).toBeNull();
  });

  it("Coverage off: no coverage class, swatch or description remains, and the toggle's pressed state says so", async () => {
    const dock = await policiesOver([editorAllowed()]);
    const toggle = button(dock, dockText.coverage.toggle);
    expect(toggle.getAttribute("aria-pressed")).toBe("false");
    expect(dock.root.querySelector("[class*=qd-cov]")).toBeNull();

    await press(toggle);
    expect(toggle.getAttribute("aria-pressed")).toBe("true");
    expect(dock.root.querySelector(".qd-cov--reached")).not.toBeNull();

    await press(toggle);
    expect(toggle.getAttribute("aria-pressed")).toBe("false");
    expect(dock.root.querySelector("[class*=qd-cov]")).toBeNull();
    expect(dock.root.textContent).not.toContain("reached");
    expect(one(dock, "qadi-coverage")).toBeNull();
  });

  it("the shade and the hatch are classes and the root's custom property: no inline style carries coverage", async () => {
    const dock = await policiesOver([editorAllowed()]);
    await press(button(dock, dockText.coverage.toggle));
    for (const row of rowsByPath(dock).values()) {
      expect(row.getAttribute("style") ?? "").not.toMatch(/background|reached|hatch|gradient/);
      expect(row.querySelector(".qd-cov-swatch")?.getAttribute("style")).toBeNull();
    }
  });

  it("with no decision of the shown policy every node reads unreached and the row says no decision was counted", async () => {
    const dock = await policiesOver([editorAllowed()]);
    // A draft is another revision: nothing this session counted it.
    await inAct(() => {
      dock.model.explorer.editJson(JSON.stringify({ _tag: "HasRole", role: "someone" }));
      dock.model.explorer.load();
    });
    await press(button(dock, dockText.coverage.toggle));
    expect(one(dock, "qadi-coverage-summary")?.textContent).toBe(coverageText.noDecision);
    const rows = [...rowsByPath(dock).values()];
    expect(rows.length).toBeGreaterThan(0);
    for (const row of rows) {
      expect(row.classList.contains("qd-cov--unreached")).toBe(true);
      expect(words(row)).toBe("not reached this session");
    }
  });

  it("the toggle is in the toolbar's own group, between the view group and simplify, and only in the Tree view", async () => {
    const dock = await policiesOver([editorAllowed()]);
    const toggle = button(dock, dockText.coverage.toggle);
    const groups = Array.from(dock.root.querySelectorAll(".qd-explorer-toolbar > .qd-explorer-group"));
    expect(groups.map((group) => group.className.replace("qd-explorer-group ", ""))).toEqual([
      "qd-explorer-views",
      "qd-explorer-coverage",
      "qd-explorer-simplify",
    ]);
    expect(toggle.closest(".qd-explorer-group")?.className).toContain("qd-explorer-coverage");

    await press(button(dock, dockText.diff.json));
    expect(dock.root.querySelector("[data-testid=qadi-coverage-toggle]")).toBeNull();
    await press(button(dock, dockText.diff.tree));
    expect(dock.root.querySelector("[data-testid=qadi-coverage-toggle]")).not.toBeNull();
  });
});
