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
import { editorAllowed, one, policiesOver, rowsByPath, wide, wideAllowed } from "../support/coverageFixtures.ts";
import { decisionRecord } from "../support/records.ts";
import { canRead } from "../support/pinFixtures.ts";
import { mountDock } from "../support/mountDock.ts";
import { goTo, openDock } from "../support/fixtures.ts";
import { pinOne } from "../support/pinFixtures.ts";
import { vi } from "vitest";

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

  it("with no decision of the shown policy every node reads unreached and the row says a draft serves none", async () => {
    const dock = await policiesOver([editorAllowed()]);
    // A draft serves no decisions, and the row says so rather than that none was counted.
    await inAct(() => {
      dock.model.explorer.editJson(JSON.stringify({ _tag: "HasRole", role: "someone" }));
      dock.model.explorer.load();
    });
    await press(button(dock, dockText.coverage.toggle));
    expect(one(dock, "qadi-coverage-summary")?.textContent).toBe(coverageText.draft);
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

const polite = (dock: Awaited<ReturnType<typeof policiesOver>>): string => dock.root.querySelector("[role=status]")?.textContent ?? "";

describe("the coverage row (ADR-QD-247, DVPOL-05)", () => {
  it("sits under the toolbar while the toggle is on, with the source, the reset and the summary in the contract's words", async () => {
    const dock = await policiesOver([editorAllowed()]);
    expect(one(dock, "qadi-coverage")).toBeNull();
    await press(button(dock, dockText.coverage.toggle));

    const row = one(dock, "qadi-coverage");
    expect(row?.previousElementSibling?.classList.contains("qd-explorer-toolbar")).toBe(true);
    const group = dock.within.getByRole("group", dockText.coverage.sourceGroup);
    expect(Array.from(group.querySelectorAll("button")).map((one) => [one.textContent, one.getAttribute("aria-pressed")])).toEqual([
      [dockText.coverage.recorded, "true"],
      [dockText.coverage.pins, "false"],
    ]);
    expect(one(dock, "qadi-coverage-summary")?.textContent).toMatch(
      /^This session: 4 of 5 nodes of .+ reached by 1 decision since \d\d:\d\d:\d\d\.\d{3}\.$/,
    );
    expect(button(dock, dockText.coverage.reset)).toBeTruthy();
    // Nothing was lost, so there is no drops line.
    expect(one(dock, "qadi-coverage-drops")).toBeNull();
  });

  it("Reset coverage asks first, with focus on Keep coverage counts; keeping returns to the button and counts stay", async () => {
    const dock = await policiesOver([editorAllowed()]);
    await press(button(dock, dockText.coverage.toggle));
    await press(button(dock, dockText.coverage.reset));

    expect(one(dock, "qadi-coverage-confirm")?.textContent).toMatch(/^Reset coverage\? The counts since .+ are discarded and cannot be rebuilt from the log\.$/);
    const keep = button(dock, dockText.coverage.keep);
    expect(dock.root.activeElement).toBe(keep);
    expect(button(dock, dockText.coverage.reset).classList.contains("qd-button--destructive")).toBe(true);

    await press(keep);
    expect(one(dock, "qadi-coverage-confirm")).toBeNull();
    expect(dock.root.activeElement).toBe(button(dock, dockText.coverage.reset));
    expect(dock.model.coverage.getSnapshot()._tag).toBe("Counted");
    expect(rowsByPath(dock).get("$.0.0")?.classList.contains("qd-cov--reached")).toBe(true);
  });

  it("confirming resets the window, announces `Coverage reset.`, hands focus to the tabpanel and reads every node unreached", async () => {
    const dock = await policiesOver([editorAllowed()]);
    await press(button(dock, dockText.coverage.toggle));
    await press(button(dock, dockText.coverage.reset));
    await press(dock.within.getByRole("button", dockText.coverage.reset));

    expect(dock.model.coverage.getSnapshot()._tag).toBe("NoDecision");
    expect(polite(dock)).toBe(coverageText.reset.done);
    expect(dock.root.activeElement).toBe(dock.within.getByRole("tabpanel", "Policies"));
    expect(one(dock, "qadi-coverage-summary")?.textContent).toBe(coverageText.noDecision);
    // Reset has nothing left to discard.
    expect(Array.from(dock.root.querySelectorAll("button")).some((one) => one.textContent === dockText.coverage.reset)).toBe(false);
    for (const row of rowsByPath(dock).values()) expect(row.classList.contains("qd-cov--unreached")).toBe(true);
  });

  it("Asserted pins reads the pins' last runs, has no reset and says so when no asserted pin asks about the policy", async () => {
    const dock = await policiesOver([editorAllowed()]);
    await press(button(dock, dockText.coverage.toggle));
    await press(button(dock, dockText.coverage.pins));

    expect(button(dock, dockText.coverage.pins).getAttribute("aria-pressed")).toBe("true");
    expect(one(dock, "qadi-coverage-summary")?.textContent).toBe(coverageText.noPin);
    expect(Array.from(dock.root.querySelectorAll("button")).some((one) => one.textContent === dockText.coverage.reset)).toBe(false);
    for (const row of rowsByPath(dock).values()) expect(words(row)).toBe("not reached by any asserted pin");
  });

  it("an asserted pin on the shown policy reaches its nodes, and the words say pins and not decisions", async () => {
    const dock = await inAct(() => mountDock({ catalogue: { policies: { canRead } } }));
    await openDock(dock);
    const made = pinOne(dock.model);
    if (made?._tag !== "Pinned") throw new Error("the pin was refused");
    await inAct(() => dock.model.pins.expect(made.pin.id, "Allow"));
    await inAct(() => vi.waitFor(() => expect(dock.model.pins.getSnapshot().rows.every(({ badge }) => badge._tag !== "Pending")).toBe(true)));
    await goTo(dock, /^Policies/);
    await press(button(dock, dockText.coverage.toggle));
    await press(button(dock, dockText.coverage.pins));

    expect(one(dock, "qadi-coverage-summary")?.textContent).toMatch(/^The asserted pins reach 1 of 1 node of .+\.$/);
    expect(words(rowsByPath(dock).get("$"))).toBe("reached by 1 asserted pin");
    expect(rowsByPath(dock).get("$")?.querySelector("[aria-hidden=true].qd-muted")?.textContent).toBe("×1");
  });

  it("the Pins source does not outlive the toggle: turning Coverage off, or leaving the tab, reads the recorded window again", async () => {
    const dock = await policiesOver([editorAllowed()]);
    await press(button(dock, dockText.coverage.toggle));
    await press(button(dock, dockText.coverage.pins));
    expect(dock.model.coverage.getSnapshot().source).toBe("Pins");
    await press(button(dock, dockText.coverage.toggle));
    expect(dock.model.coverage.getSnapshot().source).toBe("Recorded");

    await press(button(dock, dockText.coverage.toggle));
    await press(button(dock, dockText.coverage.pins));
    await goTo(dock, "Roles");
    expect(dock.model.coverage.getSnapshot().source).toBe("Recorded");
  });

  it("a revision that dropped nodes at the bound says so in a warn line, and its untracked nodes carry no mark", async () => {
    const dock = await policiesOver([wideAllowed()]);
    await press(button(dock, dockText.coverage.toggle));

    expect(wide).toBeDefined();
    const line = one(dock, "qadi-coverage-bounded");
    expect(line?.textContent).toBe(coverageText.bounded(2, 2000));
    expect(line?.classList.contains("qd-ink--error")).toBe(true);
    expect(rowsByPath(dock).size).toBe(2002);
    const marked = Array.from(rowsByPath(dock).values()).filter((row) => row.querySelector(".qd-cov-swatch") !== null);
    expect(marked).toHaveLength(2000);
  });

  it("records the ring lost add a drops line that says `this session` and that their nodes may read unreached", async () => {
    const first = decisionRecord({ evaluationId: "ev-a", at: 1_000 });
    const second = decisionRecord({ evaluationId: "ev-b", at: 1_001 });
    const third = decisionRecord({ evaluationId: "ev-c", at: 1_002 });
    const dock = await policiesOver([first, second, third], { capacity: 1 }, 1);
    await press(button(dock, dockText.coverage.toggle));

    const line = one(dock, "qadi-coverage-drops")?.textContent ?? "";
    expect(line).toMatch(/lost this session; their nodes may read unreached\.$/);
    expect(line).toMatch(/^2 records/);
  });
});
